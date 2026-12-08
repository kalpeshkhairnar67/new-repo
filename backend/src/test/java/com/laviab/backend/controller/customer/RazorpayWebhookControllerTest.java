package com.laviab.backend.controller.customer;

import com.laviab.backend.service.customer.RazorpayPaymentService;
import com.laviab.backend.service.customer.WalletTopupService;
import org.junit.jupiter.api.Test;

import static org.mockito.Mockito.*;

class RazorpayWebhookControllerTest {

    @Test
    void webhookShouldProcessCompetitionAndWalletPayments() {
        RazorpayPaymentService competitionService =
                mock(RazorpayPaymentService.class);

        WalletTopupService walletService =
                mock(WalletTopupService.class);

        RazorpayWebhookController controller =
                new RazorpayWebhookController(
                        competitionService,
                        walletService
                );

        String payload = "{\"event\":\"payment.captured\"}";
        String signature = "test-signature";
        String eventId = "evt_test_123";

        controller.webhook(payload, signature, eventId);

        verify(competitionService).handleWebhook(payload, signature);

        verify(walletService).handleWebhook(
                payload,
                signature,
                eventId
        );
    }

    @Test
    void webhookShouldAcceptMissingEventId() {
        RazorpayPaymentService competitionService =
                mock(RazorpayPaymentService.class);

        WalletTopupService walletService =
                mock(WalletTopupService.class);

        RazorpayWebhookController controller =
                new RazorpayWebhookController(
                        competitionService,
                        walletService
                );

        String payload = "{\"event\":\"payment.failed\"}";

        controller.webhook(payload, "test-signature", null);

        verify(competitionService).handleWebhook(payload, "test-signature");

        verify(walletService).handleWebhook(
                payload,
                "test-signature",
                null
        );
    }
}