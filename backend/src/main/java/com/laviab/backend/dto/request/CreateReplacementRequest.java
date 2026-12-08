
package com.laviab.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record CreateReplacementRequest(

        @NotNull(message = "Return request item ID is required")
        @Positive(message = "Return request item ID must be positive")
        Long returnRequestItemId,

        @NotNull(message = "Replacement product ID is required")
        @Positive(message = "Replacement product ID must be positive")
        Long replacementProductId,

        @Positive(message = "Replacement variant ID must be positive")
        Long replacementVariantId,

        @NotNull(message = "Replacement quantity is required")
        @Positive(message = "Replacement quantity must be positive")
        Integer replacementQuantity,

        @Size(max = 1000, message = "Admin note cannot exceed 1000 characters")
        String adminNote

) {
}
