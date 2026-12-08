package com.laviab.backend.controller.customer;

import com.laviab.backend.dto.request.VerifyPaymentRequest;
import com.laviab.backend.dto.response.PaymentOrderResponse;
import com.laviab.backend.dto.response.PaymentVerificationResponse;
import com.laviab.backend.service.customer.RazorpayPaymentService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/competitions/registrations/{registrationNo}/payment")
public class RazorpayPaymentController {
    private final RazorpayPaymentService paymentService;
    public RazorpayPaymentController(RazorpayPaymentService paymentService) { this.paymentService = paymentService; }

    @PostMapping("/order")
    public ResponseEntity<PaymentOrderResponse> createOrder(@PathVariable String registrationNo) {
        return ResponseEntity.ok(paymentService.createOrder(registrationNo));
    }

    @PostMapping("/verify")
    public ResponseEntity<PaymentVerificationResponse> verify(
            @PathVariable String registrationNo,
            @Valid @RequestBody VerifyPaymentRequest request) {
        return ResponseEntity.ok(paymentService.verifyCheckout(registrationNo, request));
    }
}
