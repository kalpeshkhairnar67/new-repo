package com.laviab.backend.service.customer;

import com.laviab.backend.entity.CompetitionRegistration;
import com.laviab.backend.entity.RegistrationPayment;
import com.laviab.backend.enums.PaymentStatus;
import com.laviab.backend.repository.CompetitionRegistrationRepository;
import com.laviab.backend.repository.RegistrationPaymentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class RazorpayPaymentServiceTest {
    private CompetitionRegistrationRepository registrations;
    private RegistrationPaymentRepository payments;
    private ApplicationEventPublisher events;
    private RazorpayPaymentService service;

    @BeforeEach
    void setUp() {
        registrations = mock(CompetitionRegistrationRepository.class);
        payments = mock(RegistrationPaymentRepository.class);
        events = mock(ApplicationEventPublisher.class);
        service = new RazorpayPaymentService(registrations, payments, JsonMapper.builder().build(), events);
        set("keyId", "rzp_test_key");
        set("keySecret", "test_secret");
        set("webhookSecret", "webhook_secret");
    }

    @Test
    void createOrderRejectsMissingCredentialsWithoutReadingRegistration() {
        set("keyId", "");
        assertStatus(HttpStatus.SERVICE_UNAVAILABLE, () -> service.createOrder("LV-1"));
        verifyNoInteractions(registrations, payments);
    }

    @Test
    void createOrderRejectsUnknownRegistration() {
        when(registrations.findByRegistrationNo("LV-missing")).thenReturn(Optional.empty());
        assertThrows(RuntimeException.class, () -> service.createOrder("LV-missing"));
        verifyNoInteractions(payments);
    }

    @Test
    void createOrderRejectsNullZeroAndNegativeAmounts() {
        for (BigDecimal amount : new BigDecimal[]{null, BigDecimal.ZERO, new BigDecimal("-1.00")}) {
            reset(registrations);
            reset(payments);
            when(registrations.findByRegistrationNo("LV-1")).thenReturn(Optional.of(registration("LV-1", amount)));
            assertStatus(HttpStatus.BAD_REQUEST, () -> service.createOrder("LV-1"));
            verify(payments, never()).save(any());
        }
    }

    @Test
    void createOrderRejectsAlreadyPaidRegistration() {
        when(registrations.findByRegistrationNo("LV-1")).thenReturn(Optional.of(registration("LV-1", new BigDecimal("125.00"))));
        when(payments.findFirstByRegistration_IdAndStatusOrderByCreatedAtDesc(isNull(), eq(PaymentStatus.PAID)))
                .thenReturn(Optional.of(new RegistrationPayment()));
        assertStatus(HttpStatus.CONFLICT, () -> service.createOrder("LV-1"));
    }

    @Test
    void createOrderRejectsFractionalPaise() {
        when(registrations.findByRegistrationNo("LV-1")).thenReturn(Optional.of(registration("LV-1", new BigDecimal("12.345"))));
        when(payments.findFirstByRegistration_IdAndStatusOrderByCreatedAtDesc(isNull(), eq(PaymentStatus.PAID))).thenReturn(Optional.empty());
        assertStatus(HttpStatus.BAD_REQUEST, () -> service.createOrder("LV-1"));
    }

    @Test
    void createOrderReusesPendingOrderForRetry() {
        when(registrations.findByRegistrationNo("LV-1")).thenReturn(Optional.of(registration("LV-1", new BigDecimal("125.00"))));
        when(payments.findFirstByRegistration_IdAndStatusOrderByCreatedAtDesc(isNull(), eq(PaymentStatus.PAID))).thenReturn(Optional.empty());
        RegistrationPayment pending = new RegistrationPayment();
        pending.setRazorpayOrderId("order_existing");
        when(payments.findFirstByRegistration_IdAndStatusOrderByCreatedAtDesc(isNull(), eq(PaymentStatus.PENDING))).thenReturn(Optional.of(pending));

        var response = service.createOrder("LV-1");
        assertAll(
                () -> assertEquals("rzp_test_key", response.getKeyId()),
                () -> assertEquals("order_existing", response.getOrderId()),
                () -> assertEquals("LV-1", response.getRegistrationNo()),
                () -> assertEquals(new BigDecimal("125.00"), response.getAmount()),
                () -> assertEquals(12500, response.getAmountInPaise()),
                () -> assertEquals("INR", response.getCurrency()));
        verify(payments, never()).save(any());
    }

    @Test
    void verifyCheckoutRejectsMissingCredentials() {
        set("keySecret", "");
        assertStatus(HttpStatus.SERVICE_UNAVAILABLE, () -> service.verifyCheckout("LV-1", request()));
        verifyNoInteractions(payments);
    }

    @Test
    void verifyCheckoutRejectsUnknownOrder() {
        when(payments.findByRazorpayOrderIdForUpdate("order_1")).thenReturn(Optional.empty());
        assertThrows(RuntimeException.class, () -> service.verifyCheckout("LV-1", request()));
    }

    @Test
    void verifyCheckoutRejectsOrderForDifferentRegistration() {
        when(payments.findByRazorpayOrderIdForUpdate("order_1")).thenReturn(Optional.of(payment("LV-other", PaymentStatus.PENDING)));
        assertStatus(HttpStatus.BAD_REQUEST, () -> service.verifyCheckout("LV-1", request()));
    }

    @Test
    void verifyCheckoutRejectsInvalidSignatureBeforeCallingGateway() {
        when(payments.findByRazorpayOrderIdForUpdate("order_1")).thenReturn(Optional.of(payment("LV-1", PaymentStatus.PENDING)));
        assertStatus(HttpStatus.BAD_REQUEST, () -> service.verifyCheckout("LV-1", request()));
    }

    @Test
    void webhookRequiresSecretAndValidSignature() {
        set("webhookSecret", "");
        assertStatus(HttpStatus.SERVICE_UNAVAILABLE, () -> service.handleWebhook("{}", "signature"));
        set("webhookSecret", "webhook_secret");
        assertStatus(HttpStatus.BAD_REQUEST, () -> service.handleWebhook("{}", null));
        assertStatus(HttpStatus.BAD_REQUEST, () -> service.handleWebhook("{}", "wrong"));
    }

    @Test
    void webhookRejectsMalformedBodyEvenWithValidSignature() {
        String body = "not-json";
        assertStatus(HttpStatus.BAD_REQUEST, () -> service.handleWebhook(body, hmac("webhook_secret", body)));
    }

    @Test
    void webhookIgnoresUnrecognizedEvent() {
        String body = "{\"event\":\"payment.authorized\"}";
        assertDoesNotThrow(() -> service.handleWebhook(body, hmac("webhook_secret", body)));
        verifyNoInteractions(payments);
    }

    @Test
    void failedWebhookMovesPendingPaymentToFailed() {
        String body = failedEvent("order_1");
        RegistrationPayment payment = payment("LV-1", PaymentStatus.PENDING);
        when(payments.findByRazorpayOrderId("order_1")).thenReturn(Optional.of(payment));
        service.handleWebhook(body, hmac("webhook_secret", body));
        assertEquals(PaymentStatus.FAILED, payment.getStatus());
    }

    @Test
    void failedWebhookDoesNotChangeAlreadyPaidPayment() {
        String body = failedEvent("order_1");
        RegistrationPayment payment = payment("LV-1", PaymentStatus.PAID);
        when(payments.findByRazorpayOrderId("order_1")).thenReturn(Optional.of(payment));
        service.handleWebhook(body, hmac("webhook_secret", body));
        assertEquals(PaymentStatus.PAID, payment.getStatus());
    }

    @Test
    void failedWebhookDoesNothingWhenOrderIsUnknown() {
        String body = failedEvent("order_unknown");
        when(payments.findByRazorpayOrderId("order_unknown")).thenReturn(Optional.empty());
        assertDoesNotThrow(() -> service.handleWebhook(body, hmac("webhook_secret", body)));
        verify(payments).findByRazorpayOrderId("order_unknown");
    }

    private String failedEvent(String orderId) {
        return "{\"event\":\"payment.failed\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_1\",\"order_id\":\"" + orderId + "\"}}}}";
    }

    private CompetitionRegistration registration(String no, BigDecimal amount) {
        CompetitionRegistration registration = new CompetitionRegistration();
        registration.setRegistrationNo(no);
        registration.setAmount(amount);
        return registration;
    }

    private RegistrationPayment payment(String registrationNo, PaymentStatus status) {
        RegistrationPayment payment = new RegistrationPayment();
        payment.setRegistration(registration(registrationNo, new BigDecimal("10.00")));
        payment.setRazorpayOrderId("order_1");
        payment.setAmount(new BigDecimal("10.00"));
        payment.setStatus(status);
        return payment;
    }

    private com.laviab.backend.dto.request.VerifyPaymentRequest request() {
        var request = new com.laviab.backend.dto.request.VerifyPaymentRequest();
        request.setRazorpayOrderId("order_1");
        request.setRazorpayPaymentId("pay_1");
        request.setRazorpaySignature("invalid");
        return request;
    }

    private void assertStatus(HttpStatus expected, org.junit.jupiter.api.function.Executable action) {
        ResponseStatusException exception = assertThrows(ResponseStatusException.class, action);
        assertEquals(expected, exception.getStatusCode());
    }

    private void set(String name, String value) {
        try {
            Field field = RazorpayPaymentService.class.getDeclaredField(name);
            field.setAccessible(true);
            field.set(service, value);
        } catch (ReflectiveOperationException exception) {
            throw new AssertionError(exception);
        }
    }

    private static String hmac(String secret, String message) {
        try {
            var mac = javax.crypto.Mac.getInstance("HmacSHA256");
            mac.init(new javax.crypto.spec.SecretKeySpec(secret.getBytes(java.nio.charset.StandardCharsets.UTF_8), "HmacSHA256"));
            return java.util.HexFormat.of().formatHex(mac.doFinal(message.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
        } catch (Exception exception) {
            throw new AssertionError(exception);
        }
    }
}
