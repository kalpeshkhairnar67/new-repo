
package com.laviab.backend.service.customer;

import com.laviab.backend.entity.Order;
import com.laviab.backend.entity.OrderPaymentRefund;
import com.laviab.backend.repository.OrderPaymentRefundRepository;
import com.laviab.backend.repository.OrderRepository;
import com.laviab.backend.repository.RefundAllocationRepository;

import org.junit.jupiter.api.Test;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.TransactionStatus;

import tools.jackson.databind.json.JsonMapper;

import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class PaymentRefundServiceTest {

    private PlatformTransactionManager transactionManager() {
        PlatformTransactionManager manager =
                mock(PlatformTransactionManager.class);

        TransactionStatus status = mock(TransactionStatus.class);

        when(manager.getTransaction(
                any(TransactionDefinition.class)
        )).thenReturn(status);

        return manager;
    }

    private PaymentRefundService createService(
            OrderPaymentRefundRepository refunds,
            OrderRepository orders
    ) {
        return new PaymentRefundService(
                refunds,
                orders,
                mock(RefundAllocationRepository.class),
                JsonMapper.builder().build(),
                transactionManager()
        );
    }

    @Test
    void queuesOneStableIdempotentRefundPerCapturedPayment() {

        OrderPaymentRefundRepository refunds =
                mock(OrderPaymentRefundRepository.class);

        AtomicReference<OrderPaymentRefund> saved =
                new AtomicReference<>();

        when(refunds.findByIdempotencyKey(anyString()))
                .thenAnswer(invocation ->
                        Optional.ofNullable(saved.get())
                );

        when(refunds.save(any(OrderPaymentRefund.class)))
                .thenAnswer(invocation -> {
                    OrderPaymentRefund refund =
                            invocation.getArgument(0);

                    saved.set(refund);
                    return refund;
                });

        PaymentRefundService service = createService(
                refunds,
                mock(OrderRepository.class)
        );

        Order order = new Order();
        set(order, "id", 12L);

        OrderPaymentRefund first = service.queueRefund(
                order,
                "pay_123",
                new BigDecimal("45.50"),
                "Inventory reservation expired"
        );

        OrderPaymentRefund retry = service.queueRefund(
                order,
                "pay_123",
                new BigDecimal("45.50"),
                "Inventory reservation expired"
        );

        assertAll(
                () -> assertSame(first, retry),
                () -> assertEquals(
                        OrderPaymentRefund.PENDING,
                        first.getStatus()
                ),
                () -> assertEquals(
                        new BigDecimal("45.50"),
                        first.getAmount()
                ),
                () -> assertTrue(
                        first.getIdempotencyKey().matches(
                                "[A-Fa-f0-9-]{36}"
                        )
                )
        );

        verify(refunds, times(1))
                .save(any(OrderPaymentRefund.class));
    }

    @Test
    void processesRefundWithPersistedIdempotencyKeyAndMarksOrderRefunded()
            throws Exception {

        OrderPaymentRefundRepository refunds =
                mock(OrderPaymentRefundRepository.class);

        OrderRepository orders = mock(OrderRepository.class);

        Order order = new Order();
        set(order, "id", 12L);
        order.setRazorpayAmount(new BigDecimal("45.50"));

        OrderPaymentRefund refund = new OrderPaymentRefund();

        refund.setOrder(order);
        refund.setRazorpayPaymentId("pay_123");
        refund.setIdempotencyKey(
                "550e8400-e29b-41d4-a716-446655440000"
        );
        refund.setAmount(new BigDecimal("45.50"));
        refund.setCurrency("INR");
        refund.setReason("Inventory reservation expired");
        refund.setStatus(OrderPaymentRefund.PENDING);
        refund.setAttemptCount(0);

        when(refunds.findByIdForUpdate(5L))
                .thenReturn(Optional.of(refund));

        when(orders.findByIdForUpdate(12L))
                .thenReturn(Optional.of(order));

        when(refunds.findByOrder_IdOrderByCreatedAtAsc(12L))
                .thenReturn(List.of(refund));

        HttpClient httpClient = mock(HttpClient.class);

        @SuppressWarnings("unchecked")
        HttpResponse<String> response =
                mock(HttpResponse.class);

        when(response.statusCode()).thenReturn(200);

        when(response.body()).thenReturn("""
                {
                  "id": "rfnd_123",
                  "payment_id": "pay_123",
                  "amount": 4550,
                  "currency": "INR",
                  "status": "processed"
                }
                """);

        when(httpClient.send(
                any(HttpRequest.class),
                org.mockito.ArgumentMatchers
                        .<HttpResponse.BodyHandler<String>>any()
        )).thenReturn(response);

        PaymentRefundService service = createService(
                refunds,
                orders
        );

        set(service, "keyId", "rzp_test_key");
        set(service, "keySecret", "test_secret");
        set(service, "httpClient", httpClient);

        service.processPendingRefund(5L);

        assertAll(
                () -> assertEquals(
                        OrderPaymentRefund.PROCESSED,
                        refund.getStatus()
                ),
                () -> assertEquals(
                        "rfnd_123",
                        refund.getRazorpayRefundId()
                ),
                () -> assertEquals(
                        "REFUNDED",
                        order.getPaymentStatus()
                )
        );

        verify(orders).save(order);

        // The idempotency key is sent to Razorpay as the refund receipt
        // in the JSON payload, not as a custom HTTP header.
        verify(httpClient).send(
                argThat(request ->
                        request.uri().toString().equals(
                                "https://api.razorpay.com/v1/payments/pay_123/refund"
                        ) && request.method().equals("POST")
                ),
                org.mockito.ArgumentMatchers
                        .<HttpResponse.BodyHandler<String>>any()
        );
    }

    private static void set(
            Object target,
            String name,
            Object value
    ) {
        try {
            Field field = target.getClass()
                    .getDeclaredField(name);

            field.setAccessible(true);
            field.set(target, value);

        } catch (ReflectiveOperationException exception) {
            throw new AssertionError(exception);
        }
    }
}
