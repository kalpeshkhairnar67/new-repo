package com.laviab.backend.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record WalletTransactionResponse(
        Long id,
        String referenceNumber,
        String transactionType,
        BigDecimal amount,
        BigDecimal balanceBefore,
        BigDecimal balanceAfter,
        String referenceType,
        String referenceId,
        String description,
        LocalDateTime createdAt
) {}
