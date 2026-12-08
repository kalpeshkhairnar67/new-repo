
package com.laviab.backend.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ReviewReturnRequest(

        @NotBlank(message = "Review decision is required")
        @Pattern(
                regexp = "APPROVE|REJECT",
                message = "Decision must be APPROVE or REJECT"
        )
        String decision,

        @Size(max = 1000, message = "Admin note cannot exceed 1000 characters")
        String adminNote,

        List<
                @Valid ApprovedReturnItem
        > approvedItems

) {

    public record ApprovedReturnItem(

            @NotNull(message = "Return request item ID is required")
            @Positive(message = "Return request item ID must be positive")
            Long returnRequestItemId,

            @NotNull(message = "Approved quantity is required")
            @Positive(message = "Approved quantity must be positive")
            Integer approvedQuantity,

            @NotBlank(message = "Resolution type is required")
            @Pattern(
                    regexp = "REFUND|REPLACEMENT",
                    message = "Resolution must be REFUND or REPLACEMENT"
            )
            String resolutionType,

            @Size(max = 1000, message = "Admin note cannot exceed 1000 characters")
            String adminNote

    ) {
    }
}
