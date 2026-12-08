
package com.laviab.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateCancellationWarehouseStatusRequest(

        @NotBlank(message = "Warehouse action is required")
        @Pattern(
                regexp =
                        "STOPPED_SUCCESSFULLY|" +
                        "PACKING_ALREADY_COMPLETED|" +
                        "READY_FOR_RIDER_PICKUP|" +
                        "PARCEL_HANDED_TO_RIDER|" +
                        "UNABLE_TO_STOP",
                message = "Invalid warehouse action"
        )
        String warehouseAction,

        @Size(max = 1000, message = "Warehouse note cannot exceed 1000 characters")
        String warehouseNote

) {
}
