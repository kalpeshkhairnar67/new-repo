package com.laviab.backend.dto.response;

import com.laviab.backend.enums.CancellationRequestStage;
import com.laviab.backend.enums.CancellationRequestStatus;
import com.laviab.backend.enums.CancellationType;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record CancellationRequestResponse(
        Long id,
        Long orderId,
        String orderNumber,
        CancellationType cancellationType,
        CancellationRequestStage requestStage,
        CancellationRequestStatus status,
        String reasonCode,
        String customerReason,
        BigDecimal requestedRefundAmount,
        BigDecimal approvedRefundAmount,
        String adminNote,
        LocalDateTime requestedAt,
        LocalDateTime reviewedAt,
        String reviewedBy,
        List<CancellationRequestItemResponse> items
) {
}