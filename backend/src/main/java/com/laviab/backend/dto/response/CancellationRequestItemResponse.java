package com.laviab.backend.dto.response;

import com.laviab.backend.enums.CancellationItemStatus;

import java.math.BigDecimal;

public record CancellationRequestItemResponse(
        Long id,
        Long orderItemId,
        Long productId,
        String productName,
        String variantName,
        Integer requestedQuantity,
        Integer approvedQuantity,
        BigDecimal unitNetPaidAmount,
        BigDecimal approvedRefundAmount,
        CancellationItemStatus status
) {
}