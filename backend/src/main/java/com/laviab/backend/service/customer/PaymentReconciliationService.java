package com.laviab.backend.service.customer;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.List;

@Service
public class PaymentReconciliationService {

    private static final Logger LOGGER =
            LoggerFactory.getLogger(PaymentReconciliationService.class);

    private final JdbcTemplate jdbcTemplate;
    private final JsonMapper jsonMapper;
    private final OrderRazorpayPaymentService paymentService;
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    @Value("${razorpay.base-url:https://api.razorpay.com/v1}")
    private String baseUrl;

    @Value("${razorpay.key-id:}")
    private String keyId;

    @Value("${razorpay.key-secret:}")
    private String keySecret;

    public PaymentReconciliationService(
            JdbcTemplate jdbcTemplate,
            JsonMapper jsonMapper,
            OrderRazorpayPaymentService paymentService
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.jsonMapper = jsonMapper;
        this.paymentService = paymentService;
    }

    @Transactional
    public List<Long> claimDueOrderIds() {
        jdbcTemplate.update(
                """
                INSERT IGNORE INTO order_payment_reconciliations (
                    order_id,
                    reconciliation_status,
                    attempt_count,
                    next_attempt_at,
                    created_at
                )
                SELECT
                    o.id,
                    'PENDING',
                    0,
                    CURRENT_TIMESTAMP(6),
                    CURRENT_TIMESTAMP(6)
                FROM orders o
                WHERE o.order_status = 'CANCELLED'
                  AND o.payment_status = 'FAILED'
                  AND o.payment_method = 'RAZORPAY'
                  AND o.razorpay_order_id IS NOT NULL
                """
        );

        List<Long> ids = jdbcTemplate.query(
                """
                SELECT id
                FROM order_payment_reconciliations
                WHERE reconciliation_status = 'PENDING'
                  AND next_attempt_at <= CURRENT_TIMESTAMP(6)
                ORDER BY next_attempt_at, id
                LIMIT 20
                FOR UPDATE SKIP LOCKED
                """,
                (rs, rowNum) -> rs.getLong("id")
        );

        for (Long id : ids) {
            jdbcTemplate.update(
                    """
                    UPDATE order_payment_reconciliations
                    SET attempt_count = attempt_count + 1,
                        last_attempt_at = CURRENT_TIMESTAMP(6),
                        next_attempt_at = DATE_ADD(
                            CURRENT_TIMESTAMP(6),
                            INTERVAL 15 MINUTE
                        )
                    WHERE id = ?
                    """,
                    id
            );
        }

        return ids;
    }

    public void reconcileOrder(Long reconciliationId) {
        ReconciliationCandidate candidate = findCandidate(reconciliationId);
        if (candidate == null) {
            return;
        }

        if (keyId == null || keyId.isBlank()
                || keySecret == null || keySecret.isBlank()) {
            recordRetryableFailure(
                    reconciliationId,
                    "Razorpay is not configured"
            );
            return;
        }

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(
                        baseUrl + "/orders/"
                                + encodePathSegment(candidate.razorpayOrderId)
                                + "/payments"
                ))
                .timeout(Duration.ofSeconds(15))
                .header("Authorization", basicAuthorization())
                .GET()
                .build();

        HttpResponse<String> response;
        try {
            response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString()
            );
        } catch (IOException ex) {
            recordRetryableFailure(
                    reconciliationId,
                    "Razorpay payment lookup failed: " + ex.getMessage()
            );
            return;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            recordRetryableFailure(
                    reconciliationId,
                    "Razorpay payment lookup was interrupted"
            );
            return;
        }

        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            recordRetryableFailure(
                    reconciliationId,
                    "Razorpay payment lookup returned HTTP "
                            + response.statusCode()
            );
            return;
        }

        JsonNode payments;
        try {
            JsonNode responseBody = jsonMapper.readTree(response.body());
            payments = responseBody == null
                    ? null
                    : responseBody.path("items");
        } catch (JacksonException ex) {
            recordRetryableFailure(
                    reconciliationId,
                    "Razorpay returned invalid payment lookup data"
            );
            return;
        }

        if (payments == null || !payments.isArray()) {
            recordRetryableFailure(
                    reconciliationId,
                    "Razorpay payment lookup did not include a payment list"
            );
            return;
        }

        boolean foundCapturedPayment = false;
        for (JsonNode payment : payments) {
            if (!"captured".equals(payment.path("status").asString())) {
                continue;
            }

            String paymentId = payment.path("id").asString();
            if (paymentId.isBlank()) {
                recordRetryableFailure(
                        reconciliationId,
                        "Razorpay returned a captured payment without an ID"
                );
                return;
            }

            try {
                boolean reconciled = paymentService.reconcileCapturedCancelledOrder(
                        candidate.orderNumber,
                        paymentId,
                        candidate.razorpayOrderId
                );
                if (!reconciled) {
                    recordRetryableFailure(
                            reconciliationId,
                            "Order is no longer eligible for captured-payment reconciliation"
                    );
                    return;
                }
                foundCapturedPayment = true;
            } catch (ResponseStatusException ex) {
                recordRetryableFailure(
                        reconciliationId,
                        "Captured payment reconciliation failed: "
                                + ex.getReason()
                );
                return;
            }
        }

        if (foundCapturedPayment) {
            markResolved(reconciliationId);
        } else {
            recordNoCapturedPayment(reconciliationId);
        }
    }

    @Transactional
    public void recordRetryableFailure(
            Long reconciliationId,
            String message
    ) {
        int attempts = jdbcTemplate.queryForObject(
                """
                SELECT attempt_count
                FROM order_payment_reconciliations
                WHERE id = ?
                """,
                Integer.class,
                reconciliationId
        );
        long delayMinutes = Math.min(60, 1L << Math.min(attempts, 6));
        jdbcTemplate.update(
                """
                UPDATE order_payment_reconciliations
                SET next_attempt_at = DATE_ADD(
                        CURRENT_TIMESTAMP(6),
                        INTERVAL %d MINUTE
                    ),
                    last_error = ?,
                    reconciliation_status = 'PENDING'
                WHERE id = ?
                  AND reconciliation_status = 'PENDING'
                """.formatted(delayMinutes),
                truncate(message),
                reconciliationId
        );
        LOGGER.warn(
                "Payment reconciliation {} will retry: {}",
                reconciliationId,
                message
        );
    }

    @Transactional
    public void recordNoCapturedPayment(Long reconciliationId) {
        int attempts = jdbcTemplate.queryForObject(
                """
                SELECT attempt_count
                FROM order_payment_reconciliations
                WHERE id = ?
                """,
                Integer.class,
                reconciliationId
        );
        long delayMinutes = Math.min(60, 1L << Math.min(attempts, 6));
        jdbcTemplate.update(
                """
                UPDATE order_payment_reconciliations
                SET next_attempt_at = DATE_ADD(
                        CURRENT_TIMESTAMP(6),
                        INTERVAL %d MINUTE
                    ),
                    last_error = NULL
                WHERE id = ?
                  AND reconciliation_status = 'PENDING'
                """.formatted(delayMinutes),
                reconciliationId
        );
    }

    @Transactional
    public void markResolved(Long reconciliationId) {
        jdbcTemplate.update(
                """
                UPDATE order_payment_reconciliations
                SET reconciliation_status = 'RESOLVED',
                    resolved_at = CURRENT_TIMESTAMP(6),
                    last_error = NULL
                WHERE id = ?
                  AND reconciliation_status = 'PENDING'
                """,
                reconciliationId
        );
    }

    private ReconciliationCandidate findCandidate(Long reconciliationId) {
        List<ReconciliationCandidate> candidates = jdbcTemplate.query(
                """
                SELECT o.order_number, o.razorpay_order_id
                FROM order_payment_reconciliations r
                JOIN orders o ON o.id = r.order_id
                WHERE r.id = ?
                  AND r.reconciliation_status = 'PENDING'
                """,
                (rs, rowNum) -> new ReconciliationCandidate(
                        rs.getString("order_number"),
                        rs.getString("razorpay_order_id")
                ),
                reconciliationId
        );
        return candidates.isEmpty() ? null : candidates.get(0);
    }

    private String basicAuthorization() {
        String credentials = keyId + ":" + keySecret;
        return "Basic " + Base64.getEncoder().encodeToString(
                credentials.getBytes(StandardCharsets.UTF_8)
        );
    }

    private String encodePathSegment(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8)
                .replace("+", "%20");
    }

    private String truncate(String value) {
        if (value == null) {
            return null;
        }
        return value.length() <= 1000 ? value : value.substring(0, 1000);
    }

    private record ReconciliationCandidate(
            String orderNumber,
            String razorpayOrderId
    ) {
    }
}
