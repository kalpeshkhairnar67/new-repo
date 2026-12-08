
package com.laviab.backend.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ReturnInspectionRequest(

        @NotEmpty(message = "At least one inspection item is required")
        List<@Valid InspectionItemRequest> items,

        @Size(max = 150, message = "Warehouse location cannot exceed 150 characters")
        String warehouseLocation,

        @Size(max = 1500, message = "Inspection note cannot exceed 1500 characters")
        String generalNote

) {

    public record InspectionItemRequest(

            @NotNull(message = "Return request item ID is required")
            @Positive(message = "Return request item ID must be positive")
            Long returnRequestItemId,

            @NotNull(message = "Inspected quantity is required")
            @Positive(message = "Inspected quantity must be positive")
            Integer inspectedQuantity,

            @NotNull(message = "Accepted quantity is required")
            @PositiveOrZero(message = "Accepted quantity cannot be negative")
            Integer acceptedQuantity,

            @NotNull(message = "Rejected quantity is required")
            @PositiveOrZero(message = "Rejected quantity cannot be negative")
            Integer rejectedQuantity,

            @NotBlank(message = "Received condition is required")
            @Pattern(
                    regexp = "SEALED|OPENED|USED|DAMAGED|UNKNOWN",
                    message = "Invalid received condition"
            )
            String conditionReceived,

            @NotBlank(message = "Inventory disposition is required")
            @Pattern(
                    regexp = "RESTOCK|QUARANTINE|DAMAGED|REJECT",
                    message = "Invalid inventory disposition"
            )
            String disposition,

            @Size(max = 1000, message = "Inspection note cannot exceed 1000 characters")
            String inspectionNote

    ) {
    }
}
