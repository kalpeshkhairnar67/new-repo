
package com.laviab.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateRtoStatusRequest(

        @NotBlank(message = "RTO status is required")
        @Pattern(
                regexp = "RTO_REQUESTED|RTO_IN_TRANSIT|RTO_RECEIVED|QC_PENDING|QC_PASSED|QC_FAILED",
                message = "Invalid RTO status"
        )
        String rtoStatus,

        @Size(max = 150, message = "Tracking reference cannot exceed 150 characters")
        String trackingReference,

        @Size(max = 1000, message = "Admin note cannot exceed 1000 characters")
        String adminNote

) {
}
