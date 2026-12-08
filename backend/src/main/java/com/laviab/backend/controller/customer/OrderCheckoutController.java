
package com.laviab.backend.controller.customer;

import com.laviab.backend.dto.request.OrderCheckoutRequest;
import com.laviab.backend.dto.response.OrderPricingResponse;
import com.laviab.backend.dto.response.OrderResponse;
import com.laviab.backend.service.customer.OrderCheckoutService;
import com.laviab.backend.service.customer.OrderPricingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/customer/orders/checkout")
public class OrderCheckoutController {

    private final OrderPricingService orderPricingService;
    private final OrderCheckoutService orderCheckoutService;

    public OrderCheckoutController(
            OrderPricingService orderPricingService,
            OrderCheckoutService orderCheckoutService
    ) {
        this.orderPricingService = orderPricingService;
        this.orderCheckoutService = orderCheckoutService;
    }

    @PostMapping("/preview")
    public ResponseEntity<OrderPricingResponse> previewCheckout(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody OrderCheckoutRequest request
    ) {
        return ResponseEntity.ok(
                orderPricingService.previewCheckout(
                        userDetails.getUsername(),
                        request
                )
        );
    }

    @PostMapping
    public ResponseEntity<OrderResponse> placeOrder(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody OrderCheckoutRequest request
    ) {
        OrderResponse response = orderCheckoutService.checkout(
                userDetails.getUsername(),
                request
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
