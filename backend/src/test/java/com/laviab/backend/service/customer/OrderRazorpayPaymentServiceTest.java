package com.laviab.backend.service.customer;

import com.laviab.backend.dto.request.VerifyPaymentRequest;
import com.laviab.backend.dto.response.OrderResponse;
import com.laviab.backend.entity.Order;
import com.laviab.backend.entity.User;
import com.laviab.backend.repository.CartItemRepository;
import com.laviab.backend.repository.OrderRepository;
import com.laviab.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.http.HttpClient;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;

import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

class OrderRazorpayPaymentServiceTest {
    private OrderRepository orderRepository;
    private UserRepository userRepository;
    private InventoryReservationService inventoryReservationService;
    private PaymentRefundService paymentRefundService;
    private OrderQueryService orderQueryService;
    private OrderRazorpayPaymentService service;
    private User user;
    private Order order;

    @BeforeEach
    void setUp() {
        orderRepository = mock(OrderRepository.class);
        userRepository = mock(UserRepository.class);
        inventoryReservationService = mock(InventoryReservationService.class);
        paymentRefundService = mock(PaymentRefundService.class);
        orderQueryService = mock(OrderQueryService.class);
        service = new OrderRazorpayPaymentService(
                orderRepository,
                userRepository,
                mock(CartItemRepository.class),
                orderQueryService,
                inventoryReservationService,
                JsonMapper.builder().build(),
                mock(PromotionRedemptionService.class),
                paymentRefundService,
                mock(WalletOrderReservationService.class),
                mock(PaymentTransactionService.class)
        );
        set(service, "keyId", "rzp_test_key");
        set(service, "keySecret", "test_secret");

        user = new User();
        user.setEmail("buyer@example.com");
        set(user, "id", 7L);

        order = new Order();
        set(order, "id", 12L);
        order.setPaymentMethod("RAZORPAY");
        order.setPaymentStatus("PENDING");
        order.setOrderStatus("PLACED");
        order.setRazorpayAmount(new BigDecimal("100.00"));
        order.setRazorpayOrderId("order_existing");

        when(userRepository.findByEmail("buyer@example.com"))
                .thenReturn(Optional.of(user));
        when(orderRepository.findByOrderNumberAndUserIdForUpdate("ORD-1", 7L))
                .thenReturn(Optional.of(order));
    }

    @Test
    void createPaymentOrderRejectsCancelledOrderEvenWhenRazorpayOrderExists() {
        order.setOrderStatus("CANCELLED");

        assertStatus(
                HttpStatus.CONFLICT,
                () -> service.createPaymentOrder("buyer@example.com", "ORD-1")
        );

        verifyNoInteractions(inventoryReservationService);
    }

    @Test
    void createPaymentOrderRejectsExpiredReservationBeforeReturningExistingOrder() {
        doThrow(new ResponseStatusException(
                HttpStatus.CONFLICT,
                "The inventory reservation has expired"
        )).when(inventoryReservationService)
                .assertActiveRazorpayReservation(12L);

        assertStatus(
                HttpStatus.CONFLICT,
                () -> service.createPaymentOrder("buyer@example.com", "ORD-1")
        );

        verify(inventoryReservationService)
                .assertActiveRazorpayReservation(12L);
    }

    @Test
    void verifyPaymentLoadsOrderWithWriteLockBeforeCheckingPayment() {
        var request = new VerifyPaymentRequest();
        request.setRazorpayOrderId("order_existing");
        request.setRazorpayPaymentId("pay_1");
        request.setRazorpaySignature("invalid");

        assertStatus(
                HttpStatus.BAD_REQUEST,
                () -> service.verifyPayment(
                        "buyer@example.com",
                        "ORD-1",
                        request
                )
        );

        verify(orderRepository)
                .findByOrderNumberAndUserIdForUpdate("ORD-1", 7L);
    }

    @Test
    void capturedPaymentAfterReservationExpiryQueuesRefundInsteadOfCommittingOrder() throws Exception {
        order.setOrderStatus("CANCELLED");
        order.setPaymentStatus("FAILED");
        order.setCancellationReason(
                InventoryReservationService
                        .EXPIRED_RAZORPAY_CANCELLATION_REASON
        );

        VerifyPaymentRequest request = new VerifyPaymentRequest();
        request.setRazorpayOrderId("order_existing");
        request.setRazorpayPaymentId("pay_1");
        request.setRazorpaySignature(hmac(
                "test_secret",
                "order_existing|pay_1"
        ));

        HttpClient httpClient = mock(HttpClient.class);
        @SuppressWarnings("unchecked")
        HttpResponse<String> response = mock(HttpResponse.class);
        when(response.statusCode()).thenReturn(200);
        when(response.body()).thenReturn("""
                {
                  "order_id": "order_existing",
                  "amount": 10000,
                  "currency": "INR",
                  "status": "captured"
                }
                """);
        when(httpClient.send(
                any(java.net.http.HttpRequest.class),
                org.mockito.ArgumentMatchers
                        .<java.net.http.HttpResponse.BodyHandler<String>>any()
        )).thenReturn(response);
        set(service, "httpClient", httpClient);
        when(orderQueryService.toResponse(order))
                .thenReturn(new OrderResponse());

        service.verifyPayment("buyer@example.com", "ORD-1", request);

        assertEquals("PAID", order.getPaymentStatus());
        assertEquals("CANCELLED", order.getOrderStatus());
        verify(paymentRefundService).queueRefund(
                order,
                "pay_1",
                new BigDecimal("100.00"),
                InventoryReservationService
                        .EXPIRED_RAZORPAY_CANCELLATION_REASON
        );
        verify(inventoryReservationService, never())
                .commitOrderReservations(12L);
    }

    private static String hmac(String secret, String value) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(
                secret.getBytes(StandardCharsets.UTF_8),
                "HmacSHA256"
        ));
        return HexFormat.of().formatHex(
                mac.doFinal(value.getBytes(StandardCharsets.UTF_8))
        );
    }

    private void assertStatus(
            HttpStatus expected,
            org.junit.jupiter.api.function.Executable action
    ) {
        ResponseStatusException exception =
                assertThrows(ResponseStatusException.class, action);
        assertEquals(expected, exception.getStatusCode());
    }

    private static void set(Object target, String name, Object value) {
        try {
            Field field = target.getClass().getDeclaredField(name);
            field.setAccessible(true);
            field.set(target, value);
        } catch (ReflectiveOperationException exception) {
            throw new AssertionError(exception);
        }
    }
}
