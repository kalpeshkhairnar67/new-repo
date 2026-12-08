package com.laviab.backend.dto.response;

import com.laviab.backend.enums.ReturnCondition;
import com.laviab.backend.enums.ReturnItemStatus;
import com.laviab.backend.enums.ReturnResolutionType;

import java.math.BigDecimal;
import java.util.List;

public record ReturnRequestItemResponse(
        Long id,
        Long orderItemId,
        Long productId,
        String productName,
        String variantName,
        Integer requestedQuantity,
        Integer approvedQuantity,
        ReturnResolutionType resolutionType,
        ReturnCondition conditionAtRequest,
        String reasonCode,
        String customerDescription,
        BigDecimal unitNetPaidAmount,
        BigDecimal approvedRefundAmount,
        ReturnItemStatus status,
        List<String> evidenceUrls,
        String refundDestination,
        Boolean replacementCreated
) {
}