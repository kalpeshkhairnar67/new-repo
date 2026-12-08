package com.laviab.backend.dto.request;

import com.laviab.backend.entity.ProductOffer;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ProductOfferRequest(

        @NotNull(message = "Product is required")
        @Positive(message = "Product ID must be positive")
        Long productId,

        @Positive(message = "Variant ID must be positive")
        Long variantId,

        @NotBlank(message = "Offer name is required")
        @Size(max = 150, message = "Offer name cannot exceed 150 characters")
        String offerName,

        @NotNull(message = "Discount type is required")
        ProductOffer.DiscountType discountType,

        @NotNull(message = "Discount value is required")
        @DecimalMin(
                value = "0.01",
                message = "Discount value must be greater than zero"
        )
        BigDecimal discountValue,

        @Size(max = 50, message = "Badge text cannot exceed 50 characters")
        String badgeText,

        LocalDateTime startAt,

        LocalDateTime endAt,

        Boolean active
) {
}