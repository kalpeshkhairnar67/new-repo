
package com.laviab.backend.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ReviewCancellationRequest(

        @NotBlank(message = "Review decision is required")
        @Pattern(
                regexp = "APPROVE|REJECT",
                message = "Decision must be APPROVE or REJECT"
        )
        String decision,

        @Size(max = 1000, message = "Admin note cannot exceed 1000 characters")
        String adminNote,

        List<
                @Valid ApprovedCancellationItem
        > approvedItems

) {

    public record ApprovedCancellationItem(

            @NotNull(message = "Order item ID is required")
            @Positive(message = "Order item ID must be positive")
            Long orderItemId,

            @NotNull(message = "Approved quantity is required")
            @Positive(message = "Approved quantity must be positive")
            Integer approvedQuantity

    ) {
    }
}
