package com.laviab.backend.service.customer;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import com.laviab.backend.dto.request.VerifyPaymentRequest;
import com.laviab.backend.dto.response.OrderResponse;
import com.laviab.backend.entity.CartItem;
import com.laviab.backend.entity.Order;
import com.laviab.backend.entity.OrderItem;
import com.laviab.backend.entity.User;
import com.laviab.backend.repository.CartItemRepository;
import com.laviab.backend.repository.OrderRepository;
import com.laviab.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;


import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

@Service
public class OrderRazorpayPaymentService {

    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final CartItemRepository cartItemRepository;
    private final OrderQueryService orderQueryService;
    private final PromotionRedemptionService promotionRedemptionService;
    private final PaymentRefundService paymentRefundService;
    private final WalletOrderReservationService walletOrderReservationService;
    private final PaymentTransactionService paymentTransactionService;
    private final JsonMapper jsonMapper;
    private final InventoryReservationService inventoryReservationService;
    private final HttpClient httpClient = HttpClient.newHttpClient();

    @Value("${razorpay.base-url:https://api.razorpay.com/v1}")
    private String baseUrl = "https://api.razorpay.com/v1";

    @Value("${razorpay.key-id:}")
    private String keyId;

    @Value("${razorpay.key-secret:}")
    private String keySecret;

    public OrderRazorpayPaymentService(
            OrderRepository orderRepository,
            UserRepository userRepository,
            CartItemRepository cartItemRepository,
            OrderQueryService orderQueryService,
            InventoryReservationService inventoryReservationService,
            JsonMapper jsonMapper,
            PromotionRedemptionService promotionRedemptionService,
            PaymentRefundService paymentRefundService,
            WalletOrderReservationService walletOrderReservationService,
            PaymentTransactionService paymentTransactionService
    ) {
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.cartItemRepository = cartItemRepository;
        this.promotionRedemptionService = promotionRedemptionService;
        this.orderQueryService = orderQueryService;
        this.jsonMapper = jsonMapper;
        this.inventoryReservationService = inventoryReservationService;
        this.paymentRefundService = paymentRefundService;
        this.walletOrderReservationService = walletOrderReservationService;
        this.paymentTransactionService = paymentTransactionService;
    }

    @Transactional
    public Map<String, Object> createPaymentOrder(
            String email,
            String orderNumber
    ) {
        requireCredentials();

        User user = findUser(email);
        Order order = findOwnedOrderForUpdate(user, orderNumber);

        if (!"RAZORPAY".equals(order.getPaymentMethod()) ||
                order.getRazorpayAmount() == null ||
                order.getRazorpayAmount().signum() <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This order does not require a Razorpay payment"
            );
        }

        if ("PAID".equals(order.getPaymentStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This order is already paid"
            );
        }

        if (!"PLACED".equals(order.getOrderStatus()) ||
                !"PENDING".equals(order.getPaymentStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This order is no longer available for payment"
            );
        }

        inventoryReservationService.assertActiveRazorpayReservation(
                order.getId()
        );

        if (order.getRazorpayOrderId() != null &&
                !order.getRazorpayOrderId().isBlank()) {
            return paymentOrderResponse(order);
        }

        try {
            long amountInPaise = order.getRazorpayAmount()
                    .movePointRight(2)
                    .longValueExact();

            String payload = jsonMapper.createObjectNode()
                    .put("amount", amountInPaise)
                    .put("currency", "INR")
                    .put("receipt", order.getOrderNumber())
                    .set("notes", jsonMapper.createObjectNode()
                            .put("order_number", order.getOrderNumber())
                            .put("order_id", order.getId().toString()))
                    .toString();

            HttpRequest request = HttpRequest.newBuilder(
                            URI.create(baseUrl + "/orders"))
                    .header("Authorization", basicAuthorization())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .build();

            HttpResponse<String> response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString()
            );

            if (response.statusCode() < 200 ||
                    response.statusCode() >= 300) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Razorpay could not create the payment order"
                );
            }

            String razorpayOrderId = jsonMapper.readTree(response.body())
                    .path("id").asString();

            if (razorpayOrderId.isBlank()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Razorpay returned an invalid order"
                );
            }

            inventoryReservationService.assertActiveRazorpayReservation(
                    order.getId()
            );

            order.setRazorpayOrderId(razorpayOrderId);
            orderRepository.save(order);

            String method = order.getWalletAmountUsed() != null
                    && order.getWalletAmountUsed().signum() > 0
                    ? "WALLET_RAZORPAY"
                    : "RAZORPAY";
            paymentTransactionService.recordCreated(
                    "ORDER",
                    order.getId(),
                    order.getOrderNumber(),
                    order.getUser(),
                    method,
                    "RAZORPAY",
                    razorpayOrderId,
                    order.getTotalAmount(),
                    order.getWalletAmountUsed(),
                    order.getRazorpayAmount(),
                    "PENDING"
            );

            return paymentOrderResponse(order);

        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to create Razorpay payment order",
                    ex
            );
        }
    }

    @Transactional
    public OrderResponse verifyPayment(
            String email,
            String orderNumber,
            VerifyPaymentRequest request
    ) {
        requireCredentials();

        User user = findUser(email);
        Order order = findOwnedOrderForUpdate(user, orderNumber);

        if (!"RAZORPAY".equals(order.getPaymentMethod()) ||
                order.getRazorpayOrderId() == null ||
                !order.getRazorpayOrderId().equals(
                        request.getRazorpayOrderId()
                )) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Razorpay order does not match this checkout"
            );
        }

        if ("PAID".equals(order.getPaymentStatus())) {
            if (request.getRazorpayPaymentId().equals(
                    order.getRazorpayPaymentId())) {
                return orderQueryService.toResponse(order);
            }
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This order has already been paid"
            );
        }

        boolean pendingPayment =
                "PLACED".equals(order.getOrderStatus()) &&
                "PENDING".equals(order.getPaymentStatus());
        boolean cancelledAwaitingPayment =
                "CANCELLED".equals(order.getOrderStatus()) &&
                "FAILED".equals(order.getPaymentStatus());

        if (!pendingPayment && !cancelledAwaitingPayment) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This order is no longer available for payment"
            );
        }

        String signaturePayload = request.getRazorpayOrderId()
                + "|" + request.getRazorpayPaymentId();

        if (!constantTimeEquals(
                hmacHex(keySecret, signaturePayload),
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
                order.getRazorpayAmount()
        );

        if (cancelledAwaitingPayment) {
            return cancelCapturedOrderAndQueueRefund(
                    order,
                    request.getRazorpayPaymentId(),
                    cancellationRefundReason(order)
            );
        }

        if (!inventoryReservationService.commitOrderReservations(
                order.getId()
        )) {
            return cancelCapturedOrderAndQueueRefund(
                    order,
                    request.getRazorpayPaymentId(),
                    InventoryReservationService
                            .EXPIRED_RAZORPAY_CANCELLATION_REASON
            );
        }

        promotionRedemptionService.redeemForOrder(order.getId());

        if (!walletOrderReservationService.canCommitForOrder(order)) {
            inventoryReservationService.restockOrderForCancellation(
                    order.getId()
            );
            return cancelCapturedOrderAndQueueRefund(
                    order,
                    request.getRazorpayPaymentId(),
                    "Wallet contribution could not be committed"
            );
        }

        walletOrderReservationService.commitForOrder(order);

        order.setRazorpayPaymentId(request.getRazorpayPaymentId());
        order.setPaymentStatus("PAID");
        order.setPaidAt(java.time.LocalDateTime.now());

        orderRepository.save(order);
        paymentTransactionService.markPaid(
                "ORDER",
                order.getOrderNumber(),
                request.getRazorpayOrderId(),
                request.getRazorpayPaymentId(),
                request.getRazorpaySignature()
        );
        clearPurchasedCartItems(order, user.getId());

        return orderQueryService.toResponse(order);
    }

    @Transactional
    public boolean reconcileCapturedCancelledOrder(
            String orderNumber,
            String paymentId,
            String razorpayOrderId
    ) {
        requireCredentials();
        Order order = orderRepository.findByOrderNumberForUpdate(orderNumber)
                .orElse(null);

        if (order == null
                || !"RAZORPAY".equals(order.getPaymentMethod())
                || !razorpayOrderId.equals(order.getRazorpayOrderId())
                || !"CANCELLED".equals(order.getOrderStatus())
                || (!"FAILED".equals(order.getPaymentStatus())
                && !"PAID".equals(order.getPaymentStatus()))) {
            return false;
        }

        if (order.getRazorpayAmount() == null
                || order.getRazorpayAmount().signum() <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "The cancelled order has no refundable Razorpay amount"
            );
        }

        verifyCapturedPayment(
                paymentId,
                razorpayOrderId,
                order.getRazorpayAmount()
        );

        if ("FAILED".equals(order.getPaymentStatus())) {
            order.setRazorpayPaymentId(paymentId);
            order.setPaymentStatus("PAID");
            order.setPaidAt(java.time.LocalDateTime.now());
            orderRepository.save(order);
        }

        paymentRefundService.queueRefund(
                order,
                paymentId,
                order.getRazorpayAmount(),
                cancellationRefundReason(order)
        );
        return true;
    }

    private void clearPurchasedCartItems(Order order, Long userId) {
        for (OrderItem item : order.getItems()) {
            Long cartItemId = item.getSourceCartItemId();
            if (cartItemId == null || item.getProduct() == null) {
                continue;
            }

            CartItem cartItem = cartItemRepository
                    .findByIdAndUserIdForUpdate(cartItemId, userId)
                    .orElse(null);
            if (cartItem == null
                    || cartItem.getProduct() == null
                    || !Objects.equals(
                            cartItem.getProduct().getId(),
                            item.getProduct().getId()
                    )
                    || !Objects.equals(
                            cartItem.getVariantId(),
                            item.getVariantId()
                    )
                    || !Objects.equals(
                            cartItem.getQuantity(),
                            item.getQuantity()
                    )
                    || !Objects.equals(
                            cartItem.getSizeLabel(),
                            item.getSizeLabel()
                    )) {
                continue;
            }

            cartItemRepository.delete(cartItem);
        }
    }

    private OrderResponse cancelCapturedOrderAndQueueRefund(
            Order order,
            String paymentId,
            String reason
    ) {
        java.time.LocalDateTime now = java.time.LocalDateTime.now();
        order.setRazorpayPaymentId(paymentId);
        order.setPaymentStatus("PAID");
        order.setPaidAt(now);
        order.setOrderStatus("CANCELLED");
        order.setCancellationReason(reason);
        if (order.getCancelledAt() == null) {
            order.setCancelledAt(now);
        }

        inventoryReservationService.restockOrderForCancellation(
                order.getId()
        );
        promotionRedemptionService.releaseForOrder(order.getId());
        walletOrderReservationService.releaseForOrder(order.getId());
        orderRepository.save(order);
        paymentRefundService.queueRefund(
                order,
                paymentId,
                order.getRazorpayAmount(),
                reason
        );

        return orderQueryService.toResponse(order);
    }

    private String cancellationRefundReason(Order order) {
        String reason = order.getCancellationReason();
        return reason == null || reason.isBlank()
                ? "Captured payment received for a cancelled order"
                : reason;
    }

    private void verifyCapturedPayment(
            String paymentId,
            String expectedOrderId,
            BigDecimal expectedAmount
    ) {
        try {
            HttpRequest request = HttpRequest.newBuilder(
                            URI.create(
                                    baseUrl + "/payments/"
                                            + URLEncoder.encode(
                                                    paymentId,
                                                    StandardCharsets.UTF_8
                                            ).replace("+", "%20")
                            ))
                    .timeout(java.time.Duration.ofSeconds(15))
                    .header("Authorization", basicAuthorization())
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString()
            );

            if (response.statusCode() < 200 ||
                    response.statusCode() >= 300) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Unable to verify payment with Razorpay"
                );
            }

            JsonNode payment = jsonMapper.readTree(response.body());

            long expectedPaise = expectedAmount
                    .movePointRight(2)
                    .longValueExact();

            if (!expectedOrderId.equals(
                    payment.path("order_id").asString()) ||
                    expectedPaise != payment.path("amount").asLong(-1) ||
                    !"INR".equals(payment.path("currency").asString()) ||
                    !"captured".equals(payment.path("status").asString())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Razorpay payment is not captured for the expected amount"
                );
            }

        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to verify Razorpay payment",
                    ex
            );
        }
    }

    private Map<String, Object> paymentOrderResponse(Order order) {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("key_id", keyId);
        response.put("razorpay_order_id", order.getRazorpayOrderId());
        response.put("order_number", order.getOrderNumber());
        response.put("amount", order.getRazorpayAmount()
                .movePointRight(2).longValueExact());
        response.put("currency", "INR");
        return response;
    }

    private Order findOwnedOrderForUpdate(User user, String orderNumber) {
        return orderRepository.findByOrderNumberAndUserIdForUpdate(
                orderNumber,
                user.getId()
        ).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Order not found"
        ));
    }

    private User findUser(String email) {
        return userRepository.findByEmail(
                email.trim().toLowerCase(Locale.ROOT)
        ).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "User not found"
        ));
    }

    private void requireCredentials() {
        if (keyId == null || keyId.isBlank() ||
                keySecret == null || keySecret.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Razorpay is not configured"
            );
        }
    }

    private String basicAuthorization() {
        String credentials = keyId + ":" + keySecret;
        return "Basic " + Base64.getEncoder().encodeToString(
                credentials.getBytes(StandardCharsets.UTF_8)
        );
    }

    private String hmacHex(String secret, String value) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(
                    secret.getBytes(StandardCharsets.UTF_8),
                    "HmacSHA256"
            ));

            return HexFormat.of().formatHex(
                    mac.doFinal(value.getBytes(StandardCharsets.UTF_8))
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
}
