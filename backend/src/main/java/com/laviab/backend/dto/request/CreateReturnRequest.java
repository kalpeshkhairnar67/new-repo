
package com.laviab.backend.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CreateReturnRequest(

        @NotEmpty(message = "At least one return item is required")
        @Size(max = 100, message = "Maximum 100 items can be submitted at once")
        List<
                @Valid ReturnItemRequest
        > items,

        @Size(max = 1000, message = "Customer note cannot exceed 1000 characters")
        String customerNote,

        @Size(max = 64, message = "Idempotency key cannot exceed 64 characters")
        String idempotencyKey

) {

    public record ReturnItemRequest(

            @NotNull(message = "Order item ID is required")
            @Positive(message = "Order item ID must be positive")
            Long orderItemId,

            @NotNull(message = "Return quantity is required")
            @Positive(message = "Return quantity must be positive")
            Integer quantity,

            @NotBlank(message = "Resolution type is required")
            @Pattern(
                    regexp = "REFUND|REPLACEMENT",
                    message = "Resolution must be REFUND or REPLACEMENT"
            )
            String resolutionType,

            @NotBlank(message = "Return reason is required")
            @Size(max = 50, message = "Reason code cannot exceed 50 characters")
            String reasonCode,

            @NotBlank(message = "Product condition is required")
            @Pattern(
                    regexp = "SEALED|OPENED|USED|DAMAGED|UNKNOWN",
                    message = "Invalid product condition"
            )
            String conditionAtRequest,

            @Size(max = 1500, message = "Description cannot exceed 1500 characters")
            String customerDescription,

            @Size(max = 10, message = "Maximum 10 evidence files per item")
            List<@NotBlank(message = "Evidence URL cannot be blank")
                 @Size(max = 1000, message = "Evidence URL cannot exceed 1000 characters")
                 String> evidenceUrls,

            @Pattern(
                    regexp = "ORIGINAL_SOURCE|WALLET",
                    message = "Refund destination must be ORIGINAL_SOURCE or WALLET"
            )
            String refundDestination

    ) {
    }
}
