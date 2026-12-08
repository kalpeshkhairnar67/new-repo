package com.laviab.backend.dto.response;

import com.laviab.backend.enums.ReturnDisposition;
import com.laviab.backend.enums.ReturnInspectionStatus;

import java.time.LocalDateTime;
import java.util.List;

public record ReturnInspectionResponse(
        Long id,
        Long returnRequestId,
        ReturnInspectionStatus status,
        String warehouseLocation,
        String generalNote,
        Long inspectedBy,
        LocalDateTime inspectedAt,
        List<ReturnInspectionItemResponse> items
) {
    public record ReturnInspectionItemResponse(
            Long id,
            Long returnRequestItemId,
            Integer inspectedQuantity,
            Integer acceptedQuantity,
            Integer rejectedQuantity,
            String conditionReceived,
            ReturnDisposition disposition,
            String inspectionNote
    ) {
    }
}