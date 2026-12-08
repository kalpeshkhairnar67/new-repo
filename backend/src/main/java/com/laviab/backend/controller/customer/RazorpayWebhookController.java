package com.laviab.backend.controller.customer;

import com.laviab.backend.service.customer.RazorpayPaymentService;
import com.laviab.backend.service.customer.WalletTopupService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments/razorpay")
public class RazorpayWebhookController {

    private final RazorpayPaymentService competitionPaymentService;
    private final WalletTopupService walletTopupService;

    public RazorpayWebhookController(
            RazorpayPaymentService competitionPaymentService,
            WalletTopupService walletTopupService
    ) {
        this.competitionPaymentService = competitionPaymentService;
        this.walletTopupService = walletTopupService;
    }

    @PostMapping("/webhook")
    public ResponseEntity<Void> webhook(
            @RequestBody String rawBody,
            @RequestHeader(value = "X-Razorpay-Signature", required = false)
            String signature,
            @RequestHeader(value = "X-Razorpay-Event-Id", required = false)
            String eventId
    ) {
        competitionPaymentService.handleWebhook(rawBody, signature);

        walletTopupService.handleWebhook(rawBody, signature, eventId);

        return ResponseEntity.ok().build();
    }
}