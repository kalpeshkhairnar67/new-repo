package com.laviab.backend.dto.response;

public class PaymentVerificationResponse {
    private final String registrationNo;
    private final String paymentStatus;
    public PaymentVerificationResponse(String registrationNo, String paymentStatus) {
        this.registrationNo = registrationNo; this.paymentStatus = paymentStatus;
    }
    public String getRegistrationNo() { return registrationNo; }
    public String getPaymentStatus() { return paymentStatus; }
}
