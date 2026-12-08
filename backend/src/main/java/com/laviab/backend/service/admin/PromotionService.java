package com.laviab.backend.service.admin;

import com.laviab.backend.dto.request.PromotionRequest;
import com.laviab.backend.dto.response.PromotionResponse;
import com.laviab.backend.entity.Promotion;
import com.laviab.backend.repository.PromotionRedemptionRepository;
import com.laviab.backend.repository.PromotionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@Service
public class PromotionService {

    private final PromotionRepository promotionRepository;
    private final PromotionRedemptionRepository promotionRedemptionRepository;

    public PromotionService(PromotionRepository promotionRepository,
                            PromotionRedemptionRepository promotionRedemptionRepository) {
        this.promotionRepository = promotionRepository;
        this.promotionRedemptionRepository = promotionRedemptionRepository;
    }

    @Transactional
    public PromotionResponse createPromotion(PromotionRequest request) {
        validateRequest(request, null);

        Promotion promotion = new Promotion();
        updatePromotionFields(promotion, request);

        return new PromotionResponse(
                promotionRepository.save(promotion)
        );
    }

    @Transactional
    public PromotionResponse updatePromotion(Long id, PromotionRequest request) {
        Promotion promotion = getPromotion(id);

        validateRequest(request, id);
        updatePromotionFields(promotion, request);

        return new PromotionResponse(
                promotionRepository.save(promotion)
        );
    }

    @Transactional(readOnly = true)
    public List<PromotionResponse> getAllPromotions() {
        return promotionRepository
                .findAllByOrderByDisplayOrderAscCreatedAtDesc()
                .stream()
                .map(PromotionResponse::new)
                .toList();
    }

    @Transactional(readOnly = true)
    public org.springframework.data.domain.Page<PromotionResponse> getAllPromotionsPaged(
            Boolean active,
            String q,
            int page,
            int size
    ) {
        String query = (q == null || q.isBlank()) ? null : q.trim();
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        return promotionRepository
                .searchAdminPromotions(
                        active,
                        query,
                        org.springframework.data.domain.PageRequest.of(safePage, safeSize)
                )
                .map(PromotionResponse::new);
    }

    @Transactional(readOnly = true)
    public List<PromotionResponse> getActivePromotions() {
        return promotionRepository
                .findActivePromotions(LocalDateTime.now())
                .stream()
                .map(PromotionResponse::new)
                .toList();
    }

    @Transactional(readOnly = true)
    public PromotionResponse getPromotionById(Long id) {
        return new PromotionResponse(getPromotion(id));
    }

    @Transactional
    public void deletePromotion(Long id) {
        Promotion promotion = getPromotion(id);
        if (promotionRedemptionRepository.existsByPromotion_Id(id)) {
            // Preserve financial and order audit history:
            // Since this promotion was used in past orders, soft-deactivate it instead of hard deleting.
            promotion.setActive(false);
            promotionRepository.save(promotion);
            return;
        }
        promotionRepository.delete(promotion);
    }

    private Promotion getPromotion(Long id) {
        return promotionRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Promotion not found"
                ));
    }

    private void validateRequest(PromotionRequest request, Long currentId) {
        
        if (request.getStartAt() != null
                && request.getEndAt() != null
                && request.getEndAt().isBefore(request.getStartAt())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "End date cannot be before start date"
            );
        }
        if (request.getMaxPerCustomer() != null
        && request.getMaxPerCustomer() < 1) {
    throw new ResponseStatusException(
            HttpStatus.BAD_REQUEST,
            "Maximum uses per customer must be at least 1"
    );
}

        if (request.getDisplayOrder() != null
                && request.getDisplayOrder() < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Display order cannot be negative"
            );
        }

        String couponCode = normalizeCouponCode(request.getCouponCode());

        if (couponCode != null) {
            boolean exists = promotionRepository
                    .findByCouponCodeIgnoreCase(couponCode)
                    .filter(existing -> !existing.getId().equals(currentId))
                    .isPresent();

            if (exists) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Coupon code already exists"
                );
            }
        }

        if (request.getPromotionType() == Promotion.PromotionType.DISCOUNT) {
            if (request.getDiscountType() == null
                    || request.getDiscountValue() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Discount type and discount value are required"
                );
            }

            if (request.getDiscountType() == Promotion.DiscountType.PERCENTAGE
                    && request.getDiscountValue().compareTo(
                            new java.math.BigDecimal("100")) > 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Percentage discount cannot exceed 100"
                );
            }
        }
    }

    private void updatePromotionFields(
            Promotion promotion,
            PromotionRequest request
    ) {
        promotion.setTitle(request.getTitle().trim());
        promotion.setMessage(request.getMessage().trim());
        promotion.setPromotionType(request.getPromotionType());
        promotion.setCouponCode(normalizeCouponCode(request.getCouponCode()));
        promotion.setDiscountType(request.getDiscountType());
        promotion.setDiscountValue(request.getDiscountValue());
        promotion.setMinOrderAmount(request.getMinOrderAmount());
        promotion.setStartAt(request.getStartAt());
        promotion.setEndAt(request.getEndAt());
        promotion.setActive(
                request.getActive() != null ? request.getActive() : true
        );
        promotion.setDisplayOrder(
                request.getDisplayOrder() != null
                        ? request.getDisplayOrder()
                        : 0
        );
       promotion.setMaxPerCustomer(
        request.getMaxPerCustomer() != null
                ? request.getMaxPerCustomer()
                : promotion.getMaxPerCustomer() != null
                        ? promotion.getMaxPerCustomer()
                        : 1
);
    }

    private String normalizeCouponCode(String couponCode) {
        if (couponCode == null || couponCode.isBlank()) {
            return null;
        }

        return couponCode.trim().toUpperCase(Locale.ROOT);
    }
}