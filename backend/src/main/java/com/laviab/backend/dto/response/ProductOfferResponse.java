package com.laviab.backend.dto.response;

import com.laviab.backend.entity.ProductOffer;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ProductOfferResponse(
        Long id,
        Long productId,
        Long variantId,
        String offerName,
        ProductOffer.DiscountType discountType,
        BigDecimal discountValue,
        String badgeText,
        LocalDateTime startAt,
        LocalDateTime endAt,
        Boolean active,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}