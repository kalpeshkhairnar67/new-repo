package com.laviab.backend.dto.response;

import java.math.BigDecimal;

public class PaymentOrderResponse {
    private final String keyId;
    private final String orderId;
    private final String registrationNo;
    private final BigDecimal amount;
    private final long amountInPaise;
    private final String currency;

    public PaymentOrderResponse(String keyId, String orderId, String registrationNo,
                                BigDecimal amount, long amountInPaise, String currency) {
        this.keyId = keyId; this.orderId = orderId; this.registrationNo = registrationNo;
        this.amount = amount; this.amountInPaise = amountInPaise; this.currency = currency;
    }
    public String getKeyId() { return keyId; }
    public String getOrderId() { return orderId; }
    public String getRegistrationNo() { return registrationNo; }
    public BigDecimal getAmount() { return amount; }
    public long getAmountInPaise() { return amountInPaise; }
    public String getCurrency() { return currency; }
}
