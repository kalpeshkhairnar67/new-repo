package com.laviab.backend.dto.response;

import com.laviab.backend.enums.ReturnRequestStatus;

import java.time.LocalDateTime;
import java.util.List;

public record ReturnRequestResponse(
        Long id,
        Long orderId,
        String orderNumber,
        Long userId,
        ReturnRequestStatus status,
        String customerNote,
        String adminNote,
        LocalDateTime requestedAt,
        LocalDateTime reviewedAt,
        String reviewedBy,
        List<ReturnRequestItemResponse> items
) {
}   