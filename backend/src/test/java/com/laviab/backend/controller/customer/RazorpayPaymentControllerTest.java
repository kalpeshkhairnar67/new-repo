package com.laviab.backend.controller.customer;

import com.laviab.backend.dto.request.VerifyPaymentRequest;
import com.laviab.backend.dto.response.PaymentOrderResponse;
import com.laviab.backend.dto.response.PaymentVerificationResponse;
import com.laviab.backend.service.customer.RazorpayPaymentService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;

class RazorpayPaymentControllerTest {
    private RazorpayPaymentService service;
    private RazorpayPaymentController controller;

    @BeforeEach
    void setUp() {
        service = mock(RazorpayPaymentService.class);
        controller = new RazorpayPaymentController(service);
    }

    @Test
    void createOrderDelegatesRegistrationNumberAndReturnsOk() {
        PaymentOrderResponse response = new PaymentOrderResponse(
                "rzp_key", "order_1", "LV-1", new BigDecimal("125.00"), 12500, "INR");
        when(service.createOrder("LV-1")).thenReturn(response);

        var result = controller.createOrder("LV-1");

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertEquals(response, result.getBody());
        verify(service).createOrder("LV-1");
    }

    @Test
    void verifyDelegatesRegistrationNumberAndRequestAndReturnsOk() {
        VerifyPaymentRequest request = new VerifyPaymentRequest();
        request.setRazorpayOrderId("order_1");
        request.setRazorpayPaymentId("pay_1");
        request.setRazorpaySignature("signature");
        PaymentVerificationResponse response = new PaymentVerificationResponse("LV-1", "PAID");
        when(service.verifyCheckout("LV-1", request)).thenReturn(response);

        var result = controller.verify("LV-1", request);

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertEquals(response, result.getBody());
        verify(service).verifyCheckout("LV-1", request);
    }
}
