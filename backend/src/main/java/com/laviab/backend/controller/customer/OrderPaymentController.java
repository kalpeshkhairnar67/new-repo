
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
@RequestMapping("/api/customer/orders/{orderNumber}/payment")
public class OrderPaymentController {

    private final OrderRazorpayPaymentService orderRazorpayPaymentService;

    public OrderPaymentController(
            OrderRazorpayPaymentService orderRazorpayPaymentService
    ) {
        this.orderRazorpayPaymentService = orderRazorpayPaymentService;
    }

    @PostMapping("/razorpay/order")
    public ResponseEntity<Map<String, Object>> createRazorpayOrder(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String orderNumber
    ) {
        return ResponseEntity.ok(
                orderRazorpayPaymentService.createPaymentOrder(
                        userDetails.getUsername(),
                        orderNumber
                )
        );
    }

    @PostMapping("/razorpay/verify")
    public ResponseEntity<OrderResponse> verifyRazorpayPayment(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String orderNumber,
            @Valid @RequestBody VerifyPaymentRequest request
    ) {
        return ResponseEntity.ok(
                orderRazorpayPaymentService.verifyPayment(
                        userDetails.getUsername(),
                        orderNumber,
                        request
                )
        );
    }
}
