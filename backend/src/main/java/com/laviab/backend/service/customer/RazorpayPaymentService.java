package com.laviab.backend.service.customer;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import com.laviab.backend.dto.request.VerifyPaymentRequest;
import com.laviab.backend.dto.response.PaymentOrderResponse;
import com.laviab.backend.dto.response.PaymentVerificationResponse;
import com.laviab.backend.entity.CompetitionRegistration;
import com.laviab.backend.entity.RegistrationPayment;
import com.laviab.backend.enums.PaymentStatus;
import com.laviab.backend.exception.ResourceNotFoundException;
import com.laviab.backend.repository.CompetitionRegistrationRepository;
import com.laviab.backend.repository.RegistrationPaymentRepository;
import com.laviab.backend.service.notification.CompetitionConfirmation;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;

@Service
public class RazorpayPaymentService {
    private final CompetitionRegistrationRepository registrationRepository;
    private final RegistrationPaymentRepository paymentRepository;
    private final JsonMapper objectMapper;
    private final ApplicationEventPublisher eventPublisher;
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(java.time.Duration.ofSeconds(10))
            .build();

    @Value("${razorpay.base-url:https://api.razorpay.com/v1}") private String baseUrl;
    @Value("${razorpay.key-id:}") private String keyId;
    @Value("${razorpay.key-secret:}") private String keySecret;
    @Value("${razorpay.webhook-secret:}") private String webhookSecret;

    public RazorpayPaymentService(CompetitionRegistrationRepository registrationRepository,
                                 RegistrationPaymentRepository paymentRepository,
                                 JsonMapper objectMapper,
                                 ApplicationEventPublisher eventPublisher) {
        this.registrationRepository = registrationRepository;
        this.paymentRepository = paymentRepository;
        this.objectMapper = objectMapper;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public PaymentOrderResponse createOrder(String registrationNo) {
        requireCredentials(false);
        CompetitionRegistration registration = findRegistration(registrationNo);
        BigDecimal amount = registration.getAmount();
        if (amount == null || amount.signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This registration does not require a payment");
        }
        if (paymentRepository.findFirstByRegistration_IdAndStatusOrderByCreatedAtDesc(
                registration.getId(), PaymentStatus.PAID).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This registration has already been paid");
        }
        long amountInPaise;
        try {
            amountInPaise = amount.movePointRight(2).longValueExact();
        } catch (ArithmeticException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Registration amount must be in whole paise");
        }

        Optional<RegistrationPayment> existing = paymentRepository
                .findFirstByRegistration_IdAndStatusOrderByCreatedAtDesc(registration.getId(), PaymentStatus.PENDING);
        if (existing.isPresent()) {
            RegistrationPayment payment = existing.get();
            return orderResponse(registration, payment.getRazorpayOrderId(), amount, amountInPaise);
        }

        try {
            String payload = objectMapper.createObjectNode()
                    .put("amount", amountInPaise)
                    .put("currency", "INR")
                    .put("receipt", registration.getRegistrationNo())
                    .set("notes", objectMapper.createObjectNode()
                            .put("registration_no", registration.getRegistrationNo())
                            .put("registration_id", registration.getId().toString()))
                    .toString();
            HttpRequest request = HttpRequest.newBuilder(URI.create(baseUrl + "/orders"))
                    .timeout(java.time.Duration.ofSeconds(20))
                    .header("Authorization", "Basic " + Base64.getEncoder().encodeToString(
                            (keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8)))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Razorpay could not create the payment order");
            }
            String orderId = objectMapper.readTree(response.body()).path("id").asString();
            if (orderId.isBlank()) throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Razorpay returned an invalid order");

            RegistrationPayment payment = new RegistrationPayment();
            payment.setRegistration(registration);
            payment.setRazorpayOrderId(orderId);
            payment.setAmount(amount);
            payment.setCurrency("INR");
            payment.setStatus(PaymentStatus.PENDING);
            paymentRepository.save(payment);
            return orderResponse(registration, orderId, amount, amountInPaise);
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Unable to create Razorpay order", ex);
        }
    }

    @Transactional
    public PaymentVerificationResponse verifyCheckout(String registrationNo, VerifyPaymentRequest request) {
        requireCredentials(false);
        RegistrationPayment payment = paymentRepository.findByRazorpayOrderIdForUpdate(request.getRazorpayOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Payment order not found"));
        if (!payment.getRegistration().getRegistrationNo().equals(registrationNo)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Order does not belong to this registration");
        }
        String data = request.getRazorpayOrderId() + "|" + request.getRazorpayPaymentId();
        if (!constantTimeEquals(hmacHex(keySecret, data), request.getRazorpaySignature())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Razorpay payment signature");
        }
        verifyCapturedPayment(request.getRazorpayPaymentId(), request.getRazorpayOrderId(), payment);
        markPaid(payment, request.getRazorpayPaymentId());
        return new PaymentVerificationResponse(registrationNo, payment.getStatus().name());
    }

    @Transactional
    public void handleWebhook(String rawBody, String signature) {
        requireCredentials(true);
        if (signature == null || !constantTimeEquals(hmacHex(webhookSecret, rawBody), signature)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Razorpay webhook signature");
        }
        try {
            JsonNode root = objectMapper.readTree(rawBody);
            String event = root.path("event").asString();
            JsonNode paymentEntity = root.path("payload").path("payment").path("entity");
            String paymentId = paymentEntity.path("id").asString();
            String orderId = paymentEntity.path("order_id").asString();
            if ("payment.captured".equals(event) || "order.paid".equals(event)) {
                if (orderId.isBlank()) orderId = root.path("payload").path("order").path("entity").path("id").asString();
                String finalOrderId = orderId;
                if (!finalOrderId.isBlank()) paymentRepository.findByRazorpayOrderIdForUpdate(finalOrderId).ifPresent(payment -> {
                    JsonNode entity = "order.paid".equals(event)
                            ? root.path("payload").path("order").path("entity") : paymentEntity;
                    long paidAmount = entity.path("amount").asLong(-1);
                    String currency = entity.path("currency").asString();
                    if (paidAmount == payment.getAmount().movePointRight(2).longValueExact()
                            && "INR".equals(currency)) {
                        markPaid(payment, paymentId.isBlank() ? null : paymentId);
                    }
                });
            } else if ("payment.failed".equals(event) && !orderId.isBlank()) {
                paymentRepository.findByRazorpayOrderId(orderId).ifPresent(payment -> {
                    if (payment.getStatus() == PaymentStatus.PENDING) payment.setStatus(PaymentStatus.FAILED);
                });
            }
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Razorpay webhook payload", ex);
        }
    }

    private void markPaid(RegistrationPayment payment, String paymentId) {
        if (payment.getStatus() == PaymentStatus.PAID) {
            if ((payment.getRazorpayPaymentId() == null || payment.getRazorpayPaymentId().isBlank())
                    && paymentId != null && !paymentId.isBlank()) {
                payment.setRazorpayPaymentId(paymentId);
            }
            payment.getRegistration().setStatus("CONFIRMED");
            return;
        }
        if (paymentId != null && !paymentId.isBlank()) payment.setRazorpayPaymentId(paymentId);
        payment.setStatus(PaymentStatus.PAID);
        CompetitionRegistration registration = payment.getRegistration();
        registration.setStatus("CONFIRMED");
        eventPublisher.publishEvent(new CompetitionConfirmation(
                registration.getApplicantName(),
                registration.getEmail(),
                registration.getCompetition().getName(),
                registration.getRegistrationNo(),
                payment.getAmount(),
                paymentId
        ));
    }

    private void verifyCapturedPayment(String paymentId, String expectedOrderId, RegistrationPayment expected) {
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(
                            baseUrl + "/payments/" + paymentId))
                    .timeout(java.time.Duration.ofSeconds(20))
                    .header("Authorization", "Basic " + Base64.getEncoder().encodeToString(
                            (keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8)))
                    .GET().build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Could not verify payment with Razorpay");
            }
            JsonNode payment = objectMapper.readTree(response.body());
            long amountInPaise = expected.getAmount().movePointRight(2).longValueExact();
            if (!expectedOrderId.equals(payment.path("order_id").asString())
                    || amountInPaise != payment.path("amount").asLong(-1)
                    || !"INR".equals(payment.path("currency").asString())
                    || !"captured".equals(payment.path("status").asString())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Razorpay payment is not captured for the expected amount");
            }
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Unable to verify payment with Razorpay", ex);
        }
    }

    private CompetitionRegistration findRegistration(String registrationNo) {
        return registrationRepository.findByRegistrationNo(registrationNo)
                .orElseThrow(() -> new ResourceNotFoundException("Registration not found with number: " + registrationNo));
    }

    private PaymentOrderResponse orderResponse(CompetitionRegistration registration, String orderId,
                                               BigDecimal amount, long paise) {
        return new PaymentOrderResponse(keyId, orderId, registration.getRegistrationNo(), amount, paise, "INR");
    }

    private void requireCredentials(boolean webhook) {
        if (keyId.isBlank() || keySecret.isBlank() || (webhook && webhookSecret.isBlank())) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Razorpay is not configured");
        }
    }

    private String hmacHex(String secret, String message) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(message.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to verify Razorpay signature", ex);
        }
    }

    private boolean constantTimeEquals(String expected, String supplied) {
        if (expected == null || supplied == null) return false;
        return MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8), supplied.getBytes(StandardCharsets.UTF_8));
    }
}
