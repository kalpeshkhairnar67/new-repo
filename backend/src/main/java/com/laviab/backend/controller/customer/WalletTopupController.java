package com.laviab.backend.controller.customer;

import com.laviab.backend.dto.request.VerifyPaymentRequest;
import com.laviab.backend.dto.request.WalletTopupOrderRequest;
import com.laviab.backend.dto.response.WalletTopupOrderResponse;
import com.laviab.backend.dto.response.WalletTopupVerificationResponse;
import com.laviab.backend.service.customer.WalletTopupService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/wallet/topups")
public class WalletTopupController {

    private final WalletTopupService topupService;

    public WalletTopupController(WalletTopupService topupService) {
        this.topupService = topupService;
    }

    @PostMapping("/order")
    public ResponseEntity<WalletTopupOrderResponse> createOrder(
            @AuthenticationPrincipal UserDetails user,
            @Valid @RequestBody WalletTopupOrderRequest request
    ) {
        return ResponseEntity.ok(
                topupService.createOrder(user.getUsername(), request)
        );
    }

    @PostMapping("/verify")
    public ResponseEntity<WalletTopupVerificationResponse> verify(
            @AuthenticationPrincipal UserDetails user,
            @Valid @RequestBody VerifyPaymentRequest request
    ) {
        return ResponseEntity.ok(
                topupService.verifyCheckout(user.getUsername(), request)
        );
    }
}