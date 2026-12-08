package com.laviab.backend.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record WalletResponse(
        Long walletId,
        BigDecimal balance,
        BigDecimal reservedBalance,
        BigDecimal spendableBalance,
        String currency,
        String status,
        LocalDateTime createdAt
) {
}