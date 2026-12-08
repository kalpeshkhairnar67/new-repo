
package com.laviab.backend.service.customer;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class PaymentRefundRetryJob {

    private static final Logger LOGGER =
            LoggerFactory.getLogger(PaymentRefundRetryJob.class);

    private final PaymentRefundService paymentRefundService;

    public PaymentRefundRetryJob(
            PaymentRefundService paymentRefundService
    ) {
        this.paymentRefundService = paymentRefundService;
    }

    @Scheduled(
            fixedDelayString =
                    "${checkout.refund.retry-scan-ms:30000}"
    )
    public void processPendingRefunds() {

        for (Long refundId :
                paymentRefundService.findPendingRefundIds()) {

            try {
                paymentRefundService.processPendingRefund(refundId);

            } catch (Exception ex) {

                LOGGER.error(
                        "Unexpected error while processing refund {}",
                        refundId,
                        ex
                );
            }
        }
    }
}
