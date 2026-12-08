package com.laviab.backend.service.customer;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class PaymentReconciliationJob {

    private final PaymentReconciliationService reconciliationService;

    public PaymentReconciliationJob(
            PaymentReconciliationService reconciliationService
    ) {
        this.reconciliationService = reconciliationService;
    }

    @Scheduled(fixedDelayString = "${checkout.payment.reconciliation-scan-ms:60000}")
    public void reconcileCancelledPayments() {
        for (Long reconciliationId :
                reconciliationService.claimDueOrderIds()) {
            reconciliationService.reconcileOrder(reconciliationId);
        }
    }
}
