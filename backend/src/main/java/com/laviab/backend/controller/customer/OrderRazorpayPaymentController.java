
package com.laviab.backend.controller.customer;

import com.laviab.backend.dto.request.VerifyPaymentRequest;
import com.laviab.backend.dto.response.OrderResponse;
import com.laviab.backend.service.customer.OrderRazorpayPaymentService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/customer/orders")
public class OrderRazorpayPaymentController {

    private final OrderRazorpayPaymentService razorpayPaymentService;

    public OrderRazorpayPaymentController(
            OrderRazorpayPaymentService razorpayPaymentService
    ) {
        this.razorpayPaymentService = razorpayPaymentService;
    }

    @PostMapping("/{orderNumber}/razorpay/order")
    public ResponseEntity<Map<String, Object>> createPaymentOrder(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String orderNumber
    ) {
        Map<String, Object> response =
                razorpayPaymentService.createPaymentOrder(
                        userDetails.getUsername(),
                        orderNumber
                );

        return ResponseEntity.ok(response);
    }

    @PostMapping("/{orderNumber}/razorpay/verify")
    public ResponseEntity<OrderResponse> verifyPayment(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String orderNumber,
            @Valid @RequestBody VerifyPaymentRequest request
    ) {
        OrderResponse response =
                razorpayPaymentService.verifyPayment(
                        userDetails.getUsername(),
                        orderNumber,
                        request
                );

        return ResponseEntity.ok(response);
    }
}
