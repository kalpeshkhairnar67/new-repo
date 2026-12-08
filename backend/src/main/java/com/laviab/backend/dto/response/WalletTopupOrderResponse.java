package com.laviab.backend.dto.response;

import java.math.BigDecimal;

public record WalletTopupOrderResponse(
    String keyId,
    String orderId,
    String referenceNumber,
    BigDecimal amount,
    long amountInPaise,
    String currency,
    String status
) {}
