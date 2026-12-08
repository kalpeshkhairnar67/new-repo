
package com.laviab.backend.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CreateCancellationRequest(

        @NotBlank(message = "Cancellation type is required")
        @Pattern(
                regexp = "FULL|PARTIAL",
                message = "Cancellation type must be FULL or PARTIAL"
        )
        String cancellationType,

        @NotBlank(message = "Cancellation reason is required")
        @Size(max = 50, message = "Reason code cannot exceed 50 characters")
        String reasonCode,

        @Size(max = 1000, message = "Customer note cannot exceed 1000 characters")
        String customerReason,

        @Size(max = 64, message = "Idempotency key cannot exceed 64 characters")
        String idempotencyKey,

        List<
                @Valid CancellationItemRequest
        > items

) {

    public record CancellationItemRequest(

            @NotNull(message = "Order item ID is required")
            @Positive(message = "Order item ID must be positive")
            Long orderItemId,

            @NotNull(message = "Cancellation quantity is required")
            @Positive(message = "Cancellation quantity must be positive")
            Integer quantity

    ) {
    }
}
