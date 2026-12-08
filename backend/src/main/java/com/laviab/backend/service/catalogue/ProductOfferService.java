package com.laviab.backend.service.catalogue;

import com.laviab.backend.entity.ProductOffer;
import com.laviab.backend.repository.ProductOfferRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@Transactional(readOnly = true)
public class ProductOfferService {

    private final ProductOfferRepository productOfferRepository;

    public ProductOfferService(
            ProductOfferRepository productOfferRepository
    ) {
        this.productOfferRepository = productOfferRepository;
    }

    /**
     * Finds the best currently applicable offer.
     *
     * A variant-specific offer takes precedence over a
     * product-wide offer. If multiple offers have the same
     * precedence, the newest offer is selected.
     *
     * Pass null as variantId for a product without variants.
     */
    public Optional<ProductOffer> findApplicableOffer(
            Long productId,
            Long variantId
    ) {
        if (productId == null) {
            return Optional.empty();
        }

        List<ProductOffer> offers =
                productOfferRepository.findApplicableOffers(
                        productId,
                        variantId,
                        LocalDateTime.now()
                );

        return offers.stream().findFirst();
    }

    /**
     * Calculates the per-unit discount.
     *
     * PERCENTAGE: base price multiplied by percentage.
     * FIXED: fixed amount deducted from the base price.
     *
     * The discount cannot exceed the base price.
     */
    public BigDecimal calculateDiscount(
            BigDecimal basePrice,
            ProductOffer offer
    ) {
        if (basePrice == null
                || basePrice.compareTo(BigDecimal.ZERO) <= 0
                || offer == null
                || offer.getDiscountValue() == null
                || offer.getDiscountType() == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }

        BigDecimal discount;

        if (offer.getDiscountType()
                == ProductOffer.DiscountType.PERCENTAGE) {

            discount = basePrice
                    .multiply(offer.getDiscountValue())
                    .divide(
                            new BigDecimal("100"),
                            2,
                            RoundingMode.HALF_UP
                    );

        } else {
            discount = offer.getDiscountValue();
        }

        if (discount.compareTo(BigDecimal.ZERO) < 0) {
            discount = BigDecimal.ZERO;
        }

        if (discount.compareTo(basePrice) > 0) {
            discount = basePrice;
        }

        return discount.setScale(2, RoundingMode.HALF_UP);
    }

    /**
     * Returns the final per-unit selling price after the offer.
     */
    public BigDecimal calculateOfferPrice(
            BigDecimal basePrice,
            ProductOffer offer
    ) {
        if (basePrice == null) {
            throw new IllegalArgumentException("Base price is required");
        }

        BigDecimal discount = calculateDiscount(basePrice, offer);

        return basePrice
                .subtract(discount)
                .max(BigDecimal.ZERO)
                .setScale(2, RoundingMode.HALF_UP);
    }
}