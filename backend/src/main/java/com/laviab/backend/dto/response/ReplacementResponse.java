package com.laviab.backend.dto.response;

import com.laviab.backend.enums.ReplacementStatus;

import java.time.LocalDateTime;

public record ReplacementResponse(
        Long id,
        Long returnRequestItemId,
        Long originalOrderId,
        Long replacementOrderId,
        String replacementOrderNumber,
        Long replacementProductId,
        String replacementProductName,
        Long replacementVariantId,
        String replacementVariantName,
        Integer replacementQuantity,
        ReplacementStatus status,
        String adminNote,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}