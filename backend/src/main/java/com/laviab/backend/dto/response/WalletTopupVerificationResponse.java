package com.laviab.backend.dto.response;

public record WalletTopupVerificationResponse(
    String orderId,
    String paymentId,
    String referenceNumber,
    String status,
    String message,
    String accountStatus
) {
    public WalletTopupVerificationResponse(
            String orderId,
            String paymentId,
            String status,
            String message
    ) {
        this(orderId, paymentId, null, status, message, null);
    }
}
