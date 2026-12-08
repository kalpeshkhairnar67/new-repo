package com.laviab.backend.service.customer;

import com.laviab.backend.dto.request.WalletTopupOrderRequest;
import com.laviab.backend.dto.request.VerifyPaymentRequest;
import com.laviab.backend.dto.response.WalletTopupOrderResponse;
import com.laviab.backend.dto.response.WalletTopupVerificationResponse;
import com.laviab.backend.entity.BusinessApplication;
import com.laviab.backend.entity.RazorpayWebhookEvent;
import com.laviab.backend.entity.User;
import com.laviab.backend.entity.Wallet;
import com.laviab.backend.entity.WalletTopupPayment;
import com.laviab.backend.repository.RazorpayWebhookEventRepository;
import com.laviab.backend.repository.UserRepository;
import com.laviab.backend.repository.WalletRepository;
import com.laviab.backend.repository.WalletTopupPaymentRepository;
import com.laviab.backend.entity.Role;
import com.laviab.backend.enums.BusinessApplicationStatus;
import com.laviab.backend.enums.UserRole;
import com.laviab.backend.repository.BusinessApplicationRepository;
import com.laviab.backend.repository.RoleRepository;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import org.springframework.beans.factory.annotation.Value;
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
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.UUID;

@Service
public class WalletTopupService {

    private final WalletRepository walletRepository;
    private final WalletTopupPaymentRepository paymentRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final BusinessApplicationRepository businessApplicationRepository;
    private final WalletService walletService;
    private final WalletLedgerService ledgerService;
    private final RazorpayWebhookEventRepository webhookRepository;
    private final PaymentTransactionService paymentTransactionService;
    private final JsonMapper objectMapper;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    @Value("${razorpay.base-url:https://api.razorpay.com/v1}")
    private String baseUrl;

    @Value("${razorpay.key-id:}")
    private String keyId;

    @Value("${razorpay.key-secret:}")
    private String keySecret;

    @Value("${razorpay.webhook-secret:}")
    private String webhookSecret;

    public WalletTopupService(
            WalletRepository walletRepository,
            WalletTopupPaymentRepository paymentRepository,
            UserRepository userRepository,
            RoleRepository roleRepository,
            BusinessApplicationRepository businessApplicationRepository,
            WalletService walletService,
            WalletLedgerService ledgerService,
            RazorpayWebhookEventRepository webhookRepository,
            PaymentTransactionService paymentTransactionService,
            JsonMapper objectMapper
    ) {
        this.walletRepository = walletRepository;
        this.paymentRepository = paymentRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.businessApplicationRepository = businessApplicationRepository;
        this.walletService = walletService;
        this.ledgerService = ledgerService;
        this.webhookRepository = webhookRepository;
        this.paymentTransactionService = paymentTransactionService;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public WalletTopupOrderResponse createOrder(
            String email,
            WalletTopupOrderRequest request
    ) {
        requireCredentials(false);

        BigDecimal amount = request.getAmount();

        if (amount == null
                || amount.signum() <= 0
                || amount.scale() > 2) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Enter a valid top-up amount"
            );
        }

        User user = findUser(email);

        Wallet wallet = walletRepository.findByUser_Id(user.getId())
                .orElseGet(() -> walletService.createWallet(user));

        if (!"ACTIVE".equals(wallet.getStatus().name())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Wallet is not active"
            );
        }

        String idempotencyKey = request.getIdempotencyKey().trim();

        var existing = paymentRepository.findByIdempotencyKey(idempotencyKey);

        if (existing.isPresent()) {
            WalletTopupPayment payment = existing.get();

            if (!payment.getWallet().getId().equals(wallet.getId())
                    || payment.getAmount().compareTo(amount) != 0) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Idempotency key has already been used"
                );
            }

            if ("PENDING".equals(payment.getStatus())) {
                return orderResponse(payment);
            }

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This top-up request has already been processed"
            );
        }

        long amountInPaise = toPaise(amount);

        try {
            String receipt = "wlt_" + UUID.randomUUID().toString().replace("-", "");

            String payload = objectMapper.createObjectNode()
                    .put("amount", amountInPaise)
                    .put("currency", "INR")
                    .put("receipt", receipt)
                    .set("notes", objectMapper.createObjectNode()
                            .put("purpose", "wallet_topup")
                            .put("wallet_id", wallet.getId().toString())
                            .put("user_id", user.getId().toString()))
                    .toString();

            HttpRequest httpRequest = HttpRequest.newBuilder(
                            URI.create(baseUrl + "/orders"))
                    .timeout(Duration.ofSeconds(20))
                    .header("Authorization", basicAuth())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .build();

            HttpResponse<String> response = httpClient.send(
                    httpRequest,
                    HttpResponse.BodyHandlers.ofString()
            );

            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Razorpay could not create the wallet order"
                );
            }

            String orderId = objectMapper.readTree(response.body())
                    .path("id").asString();

            if (orderId == null || orderId.isBlank()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Razorpay returned an invalid order"
                );
            }

            WalletTopupPayment payment = new WalletTopupPayment();
            payment.setWallet(wallet);
            payment.setRazorpayOrderId(orderId);
            payment.setAmount(amount);
            payment.setCurrency("INR");
            payment.setStatus("PENDING");
            payment.setSignatureVerified(false);
            payment.setIdempotencyKey(idempotencyKey);

            paymentRepository.save(payment);

            paymentTransactionService.recordCreated(
                    "WALLET_TOPUP",
                    payment.getId(),
                    payment.getReferenceNumber(),
                    user,
                    "RAZORPAY",
                    "RAZORPAY",
                    orderId,
                    amount,
                    BigDecimal.ZERO,
                    amount,
                    "PENDING"
            );

            return orderResponse(payment);

        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to create wallet top-up order",
                    ex
            );
        }
    }

    @Transactional
    public WalletTopupVerificationResponse verifyCheckout(
            String email,
            VerifyPaymentRequest request
    ) {
        requireCredentials(false);

        WalletTopupPayment payment = paymentRepository
                .findByOrderIdForUpdate(request.getRazorpayOrderId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Wallet payment order not found"
                ));

        User user = findUser(email);

        if (!payment.getWallet().getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This payment order does not belong to your wallet"
            );
        }

        if ("PAID".equals(payment.getStatus())) {
            return verificationResponse(payment);
        }

        if (!"PENDING".equals(payment.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This wallet payment is no longer pending"
            );
        }

        String signedData = request.getRazorpayOrderId()
                + "|" + request.getRazorpayPaymentId();

        String expectedSignature = hmacHex(keySecret, signedData);

        if (!constantTimeEquals(
                expectedSignature,
                request.getRazorpaySignature()
        )) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid Razorpay payment signature"
            );
        }

        verifyCapturedPayment(
                request.getRazorpayPaymentId(),
                request.getRazorpayOrderId(),
                payment
        );

        payment.setSignatureVerified(true);

        markPaid(payment, request.getRazorpayPaymentId());

        return verificationResponse(payment);
    }

    private static final BigDecimal INITIAL_MERCHANT_FUNDING = new BigDecimal("1000.00");
    private static final BigDecimal INITIAL_MERCHANT_RESERVE = new BigDecimal("500.00");

    private void markPaid(
            WalletTopupPayment payment,
            String paymentId
    ) {
        if ("PAID".equals(payment.getStatus())) {
            return;
        }

        payment.setRazorpayPaymentId(paymentId);
        payment.setSignatureVerified(true);
        payment.setStatus("PAID");
        payment.setPaidAt(LocalDateTime.now());

        paymentRepository.save(payment);

        paymentTransactionService.markPaid(
                "WALLET_TOPUP",
                payment.getReferenceNumber(),
                payment.getRazorpayOrderId(),
                paymentId,
                null
        );

        ledgerService.credit(
                payment.getWallet().getId(),
                com.laviab.backend.enums.WalletTransactionType.TOP_UP,
                payment.getAmount(),
                "WALLET_TOPUP_PAYMENT",
                payment.getReferenceNumber(),
                "WALLET_TOPUP_PAYMENT_" + payment.getReferenceNumber(),
                "Wallet top-up through Razorpay"
        );

        // Merchant activation check
        activateMerchantIfInitialFunding(payment);
    }

    private void activateMerchantIfInitialFunding(WalletTopupPayment payment) {
        Wallet wallet = payment.getWallet();
        User user = wallet.getUser();
        if (user == null) {
            return;
        }

        BusinessApplication app = businessApplicationRepository.findByUserId(user.getId())
                .or(() -> businessApplicationRepository.findByEmail(user.getEmail()))
                .orElse(null);

        boolean isPendingFunding = app != null && BusinessApplicationStatus.APPROVED.equals(app.getStatus());
        boolean isInitialFundingAmount = payment.getAmount() != null
                && payment.getAmount().compareTo(INITIAL_MERCHANT_FUNDING) == 0;

        if (isPendingFunding && isInitialFundingAmount) {
            activateMerchant(user, wallet);
        }
    }

    @Transactional
    public boolean activatePendingMerchantIfAlreadyFunded(User user) {
        if (user == null) {
            return false;
        }

        BusinessApplication app = businessApplicationRepository.findByUserId(user.getId())
                .or(() -> businessApplicationRepository.findByEmail(user.getEmail()))
                .orElse(null);

        if (app == null || !BusinessApplicationStatus.APPROVED.equals(app.getStatus())) {
            return false;
        }

        Wallet wallet = walletRepository.findByUser_Id(user.getId())
                .flatMap(found -> walletRepository.findByIdForUpdate(found.getId()))
                .orElse(null);
        if (wallet == null
                || wallet.getBalance().compareTo(INITIAL_MERCHANT_RESERVE) < 0) {
            return false;
        }

        WalletTopupPayment payment = paymentRepository
                .findFirstByWallet_IdAndAmountAndStatusAndSignatureVerifiedTrueOrderByPaidAtAsc(
                        wallet.getId(),
                        INITIAL_MERCHANT_FUNDING,
                        "PAID"
                )
                .orElse(null);
        if (payment == null || !"INR".equalsIgnoreCase(payment.getCurrency())) {
            return false;
        }

        return activateMerchant(user, wallet);
    }

    private boolean activateMerchant(User user, Wallet wallet) {
        if (wallet.getBalance().compareTo(INITIAL_MERCHANT_RESERVE) < 0) {
            return false;
        }

        wallet.setReservedBalance(INITIAL_MERCHANT_RESERVE);
        walletRepository.save(wallet);

        Role merchantRole = roleRepository.findByName(UserRole.MERCHANT.name())
                .orElseThrow(() -> new IllegalStateException("MERCHANT role is missing from the database"));
        user.getRoles().add(merchantRole);
        userRepository.save(user);

        businessApplicationRepository.findByUserId(user.getId())
                .or(() -> businessApplicationRepository.findByEmail(user.getEmail()))
                .ifPresent(app -> {
                    app.setStatus(BusinessApplicationStatus.ACTIVE);
                    businessApplicationRepository.save(app);
                });
        return true;
    }

    private void verifyCapturedPayment(
            String paymentId,
            String expectedOrderId,
            WalletTopupPayment expected
    ) {
        try {
            HttpRequest request = HttpRequest.newBuilder(
                            URI.create(baseUrl + "/payments/" + paymentId))
                    .timeout(Duration.ofSeconds(20))
                    .header("Authorization", basicAuth())
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString()
            );

            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Could not verify payment with Razorpay"
                );
            }

            JsonNode payment = objectMapper.readTree(response.body());

            if (!expectedOrderId.equals(payment.path("order_id").asString())
                    || toPaise(expected.getAmount()) != payment.path("amount").asLong(-1)
                    || !"INR".equals(payment.path("currency").asString())
                    || !"captured".equals(payment.path("status").asString())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Payment is not captured for the expected wallet order and amount"
                );
            }

        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to verify payment with Razorpay",
                    ex
            );
        }
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email.toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));
    }

    private WalletTopupOrderResponse orderResponse(
            WalletTopupPayment payment
    ) {
        return new WalletTopupOrderResponse(
                keyId,
                payment.getRazorpayOrderId(),
                payment.getReferenceNumber(),
                payment.getAmount(),
                toPaise(payment.getAmount()),
                payment.getCurrency(),
                payment.getStatus()
        );
    }

    private WalletTopupVerificationResponse verificationResponse(
            WalletTopupPayment payment
    ) {
        String accountStatus = null;
        User user = payment.getWallet().getUser();
        if (user != null) {
            boolean isMerchant = user.getRoles().stream()
                    .anyMatch(r -> UserRole.MERCHANT.name().equalsIgnoreCase(r.getName()));
            if (isMerchant) {
                accountStatus = "ACTIVE";
            } else {
                accountStatus = businessApplicationRepository.findByUserId(user.getId())
                        .or(() -> businessApplicationRepository.findByEmail(user.getEmail()))
                        .map(app -> app.getStatus() != null ? app.getStatus().name() : null)
                        .orElse(null);
            }
        }

        return new WalletTopupVerificationResponse(
                payment.getRazorpayOrderId(),
                payment.getRazorpayPaymentId(),
                payment.getReferenceNumber(),
                payment.getStatus(),
                "Wallet top-up completed",
                accountStatus
        );
    }

    private long toPaise(BigDecimal amount) {
        try {
            return amount.movePointRight(2).longValueExact();
        } catch (ArithmeticException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Amount must be in whole paise"
            );
        }
    }

    private String basicAuth() {
        return "Basic " + Base64.getEncoder().encodeToString(
                (keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8)
        );
    }

    private void requireCredentials(boolean webhook) {
        if (keyId == null || keyId.isBlank()
                || keySecret == null || keySecret.isBlank()
                || (webhook && (webhookSecret == null || webhookSecret.isBlank()))) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Razorpay is not configured"
            );
        }
    }

    private String hmacHex(String secret, String message) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(
                    secret.getBytes(StandardCharsets.UTF_8),
                    "HmacSHA256"
            ));
            return HexFormat.of().formatHex(
                    mac.doFinal(message.getBytes(StandardCharsets.UTF_8))
            );
        } catch (Exception ex) {
            throw new IllegalStateException(
                    "Unable to verify Razorpay signature",
                    ex
            );
        }
    }

    private boolean constantTimeEquals(String expected, String supplied) {
        if (expected == null || supplied == null) {
            return false;
        }

        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                supplied.getBytes(StandardCharsets.UTF_8)
        );
    }

    @Transactional
public void handleWebhook(String rawBody, String signature, String eventId) {
    requireCredentials(true);

    if (signature == null
            || !constantTimeEquals(hmacHex(webhookSecret, rawBody), signature)) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid Razorpay webhook signature"
        );
    }

    try {
        JsonNode root = objectMapper.readTree(rawBody);
        String eventType = root.path("event").asString();

        String eventKey = (eventId != null && !eventId.isBlank())
                ? eventId
                : sha256(rawBody);

        if (webhookRepository.findByEventKey(eventKey).isPresent()) {
            return;
        }

        RazorpayWebhookEvent event = new RazorpayWebhookEvent();
        event.setEventKey(eventKey);
        event.setRazorpayEventId(
                eventId == null || eventId.isBlank() ? null : eventId
        );
        event.setEventType(eventType);
        event.setPayloadSha256(sha256(rawBody));
        event.setProcessingStatus("RECEIVED");

        webhookRepository.saveAndFlush(event);

        if ("payment.captured".equals(eventType)) {
            JsonNode paymentNode = root.path("payload")
                    .path("payment")
                    .path("entity");

            String orderId = paymentNode.path("order_id").asString();
            String paymentId = paymentNode.path("id").asString();

            if (!orderId.isBlank() && !paymentId.isBlank()) {
                paymentRepository.findByOrderIdForUpdate(orderId)
                        .ifPresent(payment -> {
                            long receivedAmount = paymentNode.path("amount").asLong(-1);
                            String currency = paymentNode.path("currency").asString();

                            if (receivedAmount != toPaise(payment.getAmount())
                                    || !"INR".equals(currency)) {
                                throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "Webhook payment amount or currency does not match"
                                );
                            }

                            markPaid(payment, paymentId);
                        });
            }
        } else if ("payment.failed".equals(eventType)) {
            JsonNode paymentNode = root.path("payload")
                    .path("payment")
                    .path("entity");

            String orderId = paymentNode.path("order_id").asString();

            if (!orderId.isBlank()) {
                paymentRepository.findByOrderIdForUpdate(orderId)
                        .ifPresent(payment -> {
                            if ("PENDING".equals(payment.getStatus())) {
                                payment.setStatus("FAILED");
                                payment.setFailureReason(
                                        paymentNode.path("error_description").asString(
                                                "Payment failed"
                                        )
                                );
                            }
                        });
            }
        }

        event.setProcessingStatus("PROCESSED");
        event.setProcessedAt(LocalDateTime.now());

    } catch (ResponseStatusException ex) {
        throw ex;
    } catch (Exception ex) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Unable to process Razorpay webhook",
                ex
        );
    }
}

private String sha256(String value) {
    try {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        return HexFormat.of().formatHex(
                digest.digest(value.getBytes(StandardCharsets.UTF_8))
        );
    } catch (NoSuchAlgorithmException ex) {
        throw new IllegalStateException("SHA-256 is unavailable", ex);
    }
}
}