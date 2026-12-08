package com.laviab.backend.mapper;

import com.laviab.backend.dto.request.ProductOfferRequest;
import com.laviab.backend.dto.response.ProductOfferResponse;
import com.laviab.backend.entity.ProductOffer;
import org.springframework.stereotype.Component;

@Component
public class ProductOfferMapper {

    public ProductOffer toEntity(ProductOfferRequest request) {
        if (request == null) {
            return null;
        }

        ProductOffer offer = new ProductOffer();
        copyToEntity(offer, request);

        return offer;
    }

    public void copyToEntity(
            ProductOffer offer,
            ProductOfferRequest request
    ) {
        if (offer == null || request == null) {
            throw new IllegalArgumentException(
                    "Offer and request are required"
            );
        }

        offer.setProductId(request.productId());
        offer.setVariantId(request.variantId());
        offer.setOfferName(request.offerName().trim());
        offer.setDiscountType(request.discountType());
        offer.setDiscountValue(request.discountValue());
        offer.setBadgeText(
                request.badgeText() == null
                        || request.badgeText().isBlank()
                        ? null
                        : request.badgeText().trim()
        );
        offer.setStartAt(request.startAt());
        offer.setEndAt(request.endAt());

        offer.setActive(
                request.active() == null || request.active()
        );
    }

    public ProductOfferResponse toResponse(ProductOffer offer) {
        if (offer == null) {
            return null;
        }

        return new ProductOfferResponse(
                offer.getId(),
                offer.getProductId(),
                offer.getVariantId(),
                offer.getOfferName(),
                offer.getDiscountType(),
                offer.getDiscountValue(),
                offer.getBadgeText(),
                offer.getStartAt(),
                offer.getEndAt(),
                offer.getActive(),
                offer.getCreatedAt(),
                offer.getUpdatedAt()
        );
    }
}