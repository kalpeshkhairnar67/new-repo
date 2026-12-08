package com.laviab.backend.dto.response;

import com.laviab.backend.enums.RefundAllocationStatus;
import com.laviab.backend.enums.RefundLegStatus;
import com.laviab.backend.enums.RefundMode;
import com.laviab.backend.enums.RefundReason;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record RefundAllocationResponse(
        Long id,
        Long orderId,
        Long returnRequestId,
        Long cancellationRequestId,
        RefundMode refundMode,
        RefundReason refundReason,
        BigDecimal totalRefundAmount,
        BigDecimal walletAmount,
        BigDecimal razorpayAmount,
        BigDecimal manualAmount,
        RefundLegStatus walletStatus,
        RefundLegStatus razorpayStatus,
        RefundLegStatus manualStatus,
        RefundAllocationStatus allocationStatus,
        String razorpayRefundId,
        String failureReason,
        String customerNote,
        String adminNote,
        LocalDateTime createdAt,
        LocalDateTime completedAt
) {
}