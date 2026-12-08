
package com.laviab.backend.service.customer;

import com.laviab.backend.entity.Order;
import com.laviab.backend.entity.OrderPaymentRefund;
import com.laviab.backend.entity.RefundAllocation;
import com.laviab.backend.enums.RefundAllocationStatus;
import com.laviab.backend.enums.RefundLegStatus;
import com.laviab.backend.repository.OrderPaymentRefundRepository;
import com.laviab.backend.repository.OrderRepository;
import com.laviab.backend.repository.RefundAllocationRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.math.BigDecimal;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

@Service
public class PaymentRefundService {

    private static final Logger LOGGER =
            LoggerFactory.getLogger(PaymentRefundService.class);

    private static final String PROCESSING = "PROCESSING";

    private static final int MAX_BATCH_SIZE = 20;

    private static final Duration PROCESSING_TIMEOUT =
            Duration.ofMinutes(3);

    private final OrderPaymentRefundRepository refundRepository;
    private final OrderRepository orderRepository;
    private final RefundAllocationRepository allocationRepository;
    private final JsonMapper jsonMapper;
    private final TransactionTemplate transactionTemplate;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1)
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    @Value("${razorpay.base-url:https://api.razorpay.com/v1}")
    private String baseUrl = "https://api.razorpay.com/v1";

    @Value("${razorpay.key-id:}")
    private String keyId;

    @Value("${razorpay.key-secret:}")
    private String keySecret;

    public PaymentRefundService(
            OrderPaymentRefundRepository refundRepository,
            OrderRepository orderRepository,
            RefundAllocationRepository allocationRepository,
            JsonMapper jsonMapper,
            PlatformTransactionManager transactionManager
    ) {
        this.refundRepository = refundRepository;
        this.orderRepository = orderRepository;
        this.allocationRepository = allocationRepository;
        this.jsonMapper = jsonMapper;
        this.transactionTemplate =
                new TransactionTemplate(transactionManager);
    }

    /*
     * Backward-compatible method for existing callers.
     *
     * Repeated calls for the same legacy cancellation decision
     * resolve to the same idempotency key.
     */
    public OrderPaymentRefund queueRefund(
            Order order,
            String paymentId,
            BigDecimal amount,
            String reason
    ) {
        String idempotencyKey = UUID.nameUUIDFromBytes(
                (
                        "LEGACY-REFUND:"
                                + order.getId()
                                + ":"
                                + paymentId
                                + ":"
                                + amount.stripTrailingZeros().toPlainString()
                                + ":"
                                + (reason == null ? "" : reason.trim())
                ).getBytes(StandardCharsets.UTF_8)
        ).toString();

        return queueRefund(
                order,
                paymentId,
                amount,
                reason,
                null,
                idempotencyKey
        );
    }

    /*
     * Preferred method for refund allocations.
     *
     * Supply the allocation and a stable idempotency key.
     */
    public OrderPaymentRefund queueRefund(
            Order order,
            String paymentId,
            BigDecimal amount,
            String reason,
            RefundAllocation allocation,
            String idempotencyKey
    ) {
        return transactionTemplate.execute(transaction -> {

            if (order == null || order.getId() == null) {
                throw new IllegalArgumentException(
                        "A persisted order is required"
                );
            }

            if (paymentId == null || paymentId.isBlank()) {
                throw new IllegalArgumentException(
                        "Razorpay payment ID is required"
                );
            }

            if (amount == null || amount.signum() <= 0) {
                throw new IllegalArgumentException(
                        "Refund amount must be greater than zero"
                );
            }

            long amountInPaise;

            try {
                amountInPaise = amount
                        .movePointRight(2)
                        .longValueExact();
            } catch (ArithmeticException ex) {
                throw new IllegalArgumentException(
                        "Refund amount must be in whole paise",
                        ex
                );
            }

            if (idempotencyKey == null || idempotencyKey.isBlank()) {
                throw new IllegalArgumentException(
                        "Refund idempotency key is required"
                );
            }

            if (idempotencyKey.length() > 36) {
                throw new IllegalArgumentException(
                        "Refund idempotency key cannot exceed 36 characters"
                );
            }

            var existing = refundRepository.findByIdempotencyKey(
                    idempotencyKey
            );

            if (existing.isPresent()) {
                OrderPaymentRefund saved = existing.get();

                if (!saved.getOrder().getId().equals(order.getId())
                        || !saved.getRazorpayPaymentId().equals(paymentId)
                        || saved.getAmount().compareTo(amount) != 0) {

                    throw new IllegalStateException(
                            "Idempotency key was already used for a different refund"
                    );
                }

                return saved;
            }

            OrderPaymentRefund refund = new OrderPaymentRefund();

            refund.setOrder(order);
            refund.setRefundAllocation(allocation);
            refund.setRazorpayPaymentId(paymentId);
            refund.setIdempotencyKey(idempotencyKey);
            refund.setAmount(amount);
            refund.setCurrency("INR");
            refund.setReason(
                    reason == null || reason.isBlank()
                            ? "Order refund"
                            : truncate(reason)
            );
            refund.setStatus(OrderPaymentRefund.PENDING);
            refund.setAttemptCount(0);

            return refundRepository.save(refund);
        });
    }

    /*
     * Finds pending refunds and stale PROCESSING records.
     * Stale records are recovered after a server interruption.
     */
    public List<Long> findPendingRefundIds() {

        LocalDateTime staleBefore =
                LocalDateTime.now().minus(PROCESSING_TIMEOUT);

        List<Long> ids = new ArrayList<>();

        refundRepository
                .findTop20ByStatusOrderByUpdatedAtAsc(
                        OrderPaymentRefund.PENDING
                )
                .stream()
                .map(OrderPaymentRefund::getId)
                .forEach(ids::add);

        refundRepository
                .findTop20ByStatusAndUpdatedAtBeforeOrderByUpdatedAtAsc(
                        PROCESSING,
                        staleBefore
                )
                .stream()
                .map(OrderPaymentRefund::getId)
                .filter(id -> !ids.contains(id))
                .forEach(ids::add);

        return ids.stream()
                .limit(MAX_BATCH_SIZE)
                .toList();
    }

    /*
     * Step 1: Claim the refund in a short transaction.
     * Step 2: Call Razorpay without holding a DB transaction.
     * Step 3: Save the gateway response in a new transaction.
     */
    public void processPendingRefund(Long refundId) {

        RefundWork work = claimRefund(refundId);

        if (work == null) {
            return;
        }

        if (keyId == null || keyId.isBlank()
                || keySecret == null || keySecret.isBlank()) {

            markRetryable(
                    refundId,
                    "Razorpay credentials are not configured"
            );
            return;
        }

        try {
            HttpRequest request = work.razorpayRefundId() == null
                    ? createRefundRequest(work)
                    : fetchRefundRequest(work.razorpayRefundId());

            HttpResponse<String> response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString()
            );

            if (response.statusCode() < 200
                    || response.statusCode() >= 300) {

                String error = "Razorpay returned HTTP "
                        + response.statusCode()
                        + ": "
                        + response.body();

                if (response.statusCode() == 409
                        || response.statusCode() == 429
                        || response.statusCode() >= 500
                        || work.razorpayRefundId() != null) {

                    markRetryable(refundId, error);
                } else {
                    markFailed(refundId, error);
                }

                return;
            }

            JsonNode gatewayRefund =
                    jsonMapper.readTree(response.body());

            processGatewayResponse(refundId, work, gatewayRefund);

        } catch (InterruptedException ex) {

            Thread.currentThread().interrupt();

            markRetryable(
                    refundId,
                    "Razorpay request was interrupted"
            );

        } catch (IOException | JacksonException ex) {

            /*
             * The request might have reached Razorpay even if
             * the application did not receive its response.
             *
             * Retry using the same idempotency key.
             */
            markRetryable(refundId, ex.getMessage());

        } catch (Exception ex) {

            LOGGER.error(
                    "Unexpected refund processing error for refund {}",
                    refundId,
                    ex
            );

            markRetryable(refundId, ex.getMessage());
        }
    }

    private RefundWork claimRefund(Long refundId) {

        return transactionTemplate.execute(transaction -> {

            OrderPaymentRefund refund =
                    refundRepository.findByIdForUpdate(refundId)
                            .orElse(null);

            if (refund == null) {
                return null;
            }

            String status = refund.getStatus();

            boolean pending =
                    OrderPaymentRefund.PENDING.equals(status);

            boolean staleProcessing =
                    PROCESSING.equals(status)
                            && refund.getUpdatedAt() != null
                            && refund.getUpdatedAt().isBefore(
                                    LocalDateTime.now()
                                            .minus(PROCESSING_TIMEOUT)
                            );

            if (!pending && !staleProcessing) {
                return null;
            }

            refund.setStatus(PROCESSING);
            refund.setAttemptCount(refund.getAttemptCount() + 1);
            refund.setLastError(null);

            refundRepository.save(refund);

            return new RefundWork(
                    refund.getId(),
                    refund.getOrder().getId(),
                    refund.getRazorpayPaymentId(),
                    refund.getRazorpayRefundId(),
                    refund.getIdempotencyKey(),
                    refund.getAmount(),
                    refund.getCurrency(),
                    refund.getReason()
            );
        });
    }

    private void processGatewayResponse(
            Long refundId,
            RefundWork work,
            JsonNode gatewayRefund
    ) {
        String gatewayRefundId =
                gatewayRefund.path("id").asString();

        String paymentId =
                gatewayRefund.path("payment_id").asString();

        long gatewayAmount =
                gatewayRefund.path("amount").asLong(-1);

        long requestedAmount = work.amount()
                .movePointRight(2)
                .longValueExact();

        String gatewayCurrency =
                gatewayRefund.path("currency").asString();

        if (gatewayRefundId.isBlank()
                || !work.paymentId().equals(paymentId)
                || requestedAmount != gatewayAmount
                || (!gatewayCurrency.isBlank()
                    && !work.currency().equals(gatewayCurrency))) {

            markRetryable(
                    refundId,
                    "Razorpay response did not match the requested refund"
            );
            return;
        }

        String gatewayStatus =
                gatewayRefund.path("status").asString();

        transactionTemplate.executeWithoutResult(transaction -> {

            OrderPaymentRefund refund =
                    refundRepository.findByIdForUpdate(refundId)
                            .orElse(null);

            if (refund == null
                    || !PROCESSING.equals(refund.getStatus())) {
                return;
            }

            refund.setRazorpayRefundId(gatewayRefundId);
            refund.setLastError(null);

            switch (gatewayStatus) {

                case "processed" -> {
                    refund.setStatus(
                            OrderPaymentRefund.PROCESSED
                    );

                    updateOrderPaymentStatus(
                            refund.getOrder().getId(),
                            refund.getRazorpayPaymentId()
                    );

                    syncAllocationStatus(
                            refund,
                            RefundLegStatus.PROCESSED,
                            null
                    );
                }

                case "pending" -> {
                    /*
                     * The refund exists at Razorpay but is not
                     * completed. The next worker run will GET
                     * its current status using the refund ID.
                     */
                    refund.setStatus(
                            OrderPaymentRefund.PENDING
                    );
                }

                case "failed" -> {
                    refund.setStatus(
                            OrderPaymentRefund.FAILED
                    );

                    String reason = "Razorpay marked the refund as failed";
                    refund.setLastError(reason);

                    syncAllocationStatus(
                            refund,
                            RefundLegStatus.FAILED,
                            reason
                    );
                }

                default -> {
                    refund.setStatus(
                            OrderPaymentRefund.PENDING
                    );

                    refund.setLastError(
                            "Unknown Razorpay refund status: "
                                    + gatewayStatus
                    );
                }
            }

            refundRepository.save(refund);
        });
    }

    /*
     * Only mark the order fully refunded after the sum of
     * processed Razorpay refunds reaches the Razorpay contribution.
     */
    private void updateOrderPaymentStatus(
            Long orderId,
            String paymentId
    ) {
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElse(null);

        if (order == null || order.getRazorpayAmount() == null) {
            return;
        }

        BigDecimal processedAmount = refundRepository
                .findByOrder_IdOrderByCreatedAtAsc(orderId)
                .stream()
                .filter(refund ->
                        OrderPaymentRefund.PROCESSED.equals(
                                refund.getStatus()
                        )
                )
                .filter(refund ->
                        paymentId.equals(refund.getRazorpayPaymentId())
                )
                .map(OrderPaymentRefund::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        if (processedAmount.compareTo(
                order.getRazorpayAmount()
        ) >= 0) {

            order.setPaymentStatus("REFUNDED");
            orderRepository.save(order);
        }
    }

    private HttpRequest createRefundRequest(RefundWork work) {

        long amountInPaise = work.amount()
                .movePointRight(2)
                .longValueExact();

        var notes = jsonMapper.createObjectNode()
                .put("order_id", work.orderId().toString())
                .put("refund_reason", truncate(work.reason()))
                .put("internal_refund_id",
                        work.id() == null ? "" : work.id().toString());

        var body = jsonMapper.createObjectNode()
                .put("amount", amountInPaise)
                .put("receipt", work.idempotencyKey());
        body.set("notes", notes);

        String payload = jsonMapper.writeValueAsString(body);

        return HttpRequest.newBuilder(
                        URI.create(
                                baseUrl + "/payments/"
                                        + encodePathSegment(work.paymentId())
                                        + "/refund"
                        ))
                .timeout(Duration.ofSeconds(30))
                .header("Authorization", basicAuthorization())
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload))
                .build();
    }

    private HttpRequest fetchRefundRequest(String refundId) {

        return HttpRequest.newBuilder(
                        URI.create(
                                baseUrl + "/refunds/"
                                        + encodePathSegment(refundId)
                        ))
                .timeout(Duration.ofSeconds(30))
                .header("Authorization", basicAuthorization())
                .GET()
                .build();
    }

    private void markRetryable(Long refundId, String message) {

        transactionTemplate.executeWithoutResult(transaction -> {

            OrderPaymentRefund refund =
                    refundRepository.findByIdForUpdate(refundId)
                            .orElse(null);

            if (refund == null
                    || !PROCESSING.equals(refund.getStatus())) {
                return;
            }

            refund.setStatus(OrderPaymentRefund.PENDING);
            refund.setLastError(truncate(
                    message == null || message.isBlank()
                            ? "Refund will be retried"
                            : message
            ));

            refundRepository.save(refund);
        });

        LOGGER.warn(
                "Razorpay refund {} will be retried: {}",
                refundId,
                message
        );
    }

    private void markFailed(Long refundId, String message) {

        transactionTemplate.executeWithoutResult(transaction -> {

            OrderPaymentRefund refund =
                    refundRepository.findByIdForUpdate(refundId)
                            .orElse(null);

            if (refund == null
                    || !PROCESSING.equals(refund.getStatus())) {
                return;
            }

            refund.setStatus(OrderPaymentRefund.FAILED);
            refund.setLastError(truncate(message));

            refundRepository.save(refund);

            syncAllocationStatus(
                    refund,
                    RefundLegStatus.FAILED,
                    message
            );
        });

        LOGGER.error(
                "Razorpay refund {} failed permanently: {}",
                refundId,
                message
        );
    }

    private void syncAllocationStatus(
            OrderPaymentRefund refund,
            RefundLegStatus razorpayLegStatus,
            String failureReason
    ) {
        if (refund.getRefundAllocation() == null
                || refund.getRefundAllocation().getId() == null) {
            return;
        }

        RefundAllocation allocation = allocationRepository
                .findByIdForUpdate(refund.getRefundAllocation().getId())
                .orElse(null);

        if (allocation == null) {
            return;
        }

        allocation.setRazorpayStatus(razorpayLegStatus);

        if (razorpayLegStatus == RefundLegStatus.FAILED) {
            allocation.setFailureReason(truncate(failureReason));
        } else if (razorpayLegStatus == RefundLegStatus.PROCESSED) {
            allocation.setFailureReason(null);
        }

        boolean walletDone =
                allocation.getWalletStatus() == RefundLegStatus.NOT_REQUIRED
                        || allocation.getWalletStatus() == RefundLegStatus.PROCESSED;

        boolean razorpayDone =
                allocation.getRazorpayStatus() == RefundLegStatus.NOT_REQUIRED
                        || allocation.getRazorpayStatus() == RefundLegStatus.PROCESSED;

        boolean manualDone =
                allocation.getManualStatus() == RefundLegStatus.NOT_REQUIRED
                        || allocation.getManualStatus() == RefundLegStatus.PROCESSED;

        boolean anyProcessed =
                allocation.getWalletStatus() == RefundLegStatus.PROCESSED
                        || allocation.getRazorpayStatus() == RefundLegStatus.PROCESSED
                        || allocation.getManualStatus() == RefundLegStatus.PROCESSED;

        boolean anyFailed =
                allocation.getWalletStatus() == RefundLegStatus.FAILED
                        || allocation.getRazorpayStatus() == RefundLegStatus.FAILED
                        || allocation.getManualStatus() == RefundLegStatus.FAILED;

        if (walletDone && razorpayDone && manualDone) {
            allocation.setAllocationStatus(RefundAllocationStatus.PROCESSED);
            allocation.setProcessedAt(LocalDateTime.now());
        } else if (anyFailed) {
            allocation.setAllocationStatus(
                    anyProcessed
                            ? RefundAllocationStatus.PARTIALLY_PROCESSED
                            : RefundAllocationStatus.FAILED
            );
        } else if (anyProcessed) {
            allocation.setAllocationStatus(
                    RefundAllocationStatus.PARTIALLY_PROCESSED
            );
        } else {
            allocation.setAllocationStatus(RefundAllocationStatus.PROCESSING);
        }

        allocationRepository.save(allocation);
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

        String normalized = value.trim();

        return normalized.length() <= 1000
                ? normalized
                : normalized.substring(0, 1000);
    }

    private record RefundWork(
            Long id,
            Long orderId,
            String paymentId,
            String razorpayRefundId,
            String idempotencyKey,
            BigDecimal amount,
            String currency,
            String reason
    ) {
    }
}
