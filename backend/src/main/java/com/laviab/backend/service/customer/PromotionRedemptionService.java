package com.laviab.backend.service.customer;

import com.laviab.backend.entity.Order;
import com.laviab.backend.entity.Promotion;
import com.laviab.backend.entity.PromotionRedemption;
import com.laviab.backend.repository.PromotionRedemptionRepository;
import com.laviab.backend.repository.PromotionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class PromotionRedemptionService {

    private static final List<String> COUNTED_STATUSES =
            List.of(
                    PromotionRedemption.RESERVED,
                    PromotionRedemption.REDEEMED
            );

    private static final int RESERVATION_MINUTES = 15;

    private final PromotionRepository promotionRepository;
    private final PromotionRedemptionRepository redemptionRepository;

    public PromotionRedemptionService(
            PromotionRepository promotionRepository,
            PromotionRedemptionRepository redemptionRepository
    ) {
        this.promotionRepository = promotionRepository;
        this.redemptionRepository = redemptionRepository;
    }

    @Transactional(readOnly = true)
    public void validateAvailability(
            Long userId,
            Promotion promotion
    ) {
        if (!isCoupon(promotion)) {
            return;
        }

        int maximum = maximumUses(promotion);

        long used = redemptionRepository.countCustomerUsage(
                promotion.getId(),
                userId,
                COUNTED_STATUSES
        );

        if (used >= maximum) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "You have already used this coupon the maximum number of times"
            );
        }
    }

    @Transactional
    public void reserveForOrder(
            Order order,
            boolean pendingRazorpayPayment
    ) {
        Promotion originalPromotion = order.getPromotion();

        if (!isCoupon(originalPromotion)) {
            return;
        }

        Promotion promotion = promotionRepository
                .findByIdForUpdate(originalPromotion.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "The applied coupon is no longer available"
                ));
        LocalDateTime now = LocalDateTime.now();
        if (!Boolean.TRUE.equals(promotion.getActive())
                || (promotion.getStartAt() != null
                && promotion.getStartAt().isAfter(now))
                || (promotion.getEndAt() != null
                && promotion.getEndAt().isBefore(now))) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This coupon is no longer active"
            );
        }
        long used = redemptionRepository.countCustomerUsage(
                promotion.getId(),
                order.getUser().getId(),
                COUNTED_STATUSES
        );

        if (used >= maximumUses(promotion)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "You have already used this coupon the maximum number of times"
            );
        }

        PromotionRedemption redemption = new PromotionRedemption();
        redemption.setPromotion(promotion);
        redemption.setUser(order.getUser());
        redemption.setOrder(order);

        if (pendingRazorpayPayment) {
            redemption.setRedemptionStatus(
                    PromotionRedemption.RESERVED
            );
            redemption.setExpiresAt(
                    LocalDateTime.now().plusMinutes(RESERVATION_MINUTES)
            );
        } else {
            redemption.setRedemptionStatus(
                    PromotionRedemption.REDEEMED
            );
            redemption.setRedeemedAt(LocalDateTime.now());
        }

        redemptionRepository.save(redemption);
    }

    @Transactional
    public void redeemForOrder(Long orderId) {
        PromotionRedemption redemption = redemptionRepository
                .findByOrderIdForUpdate(orderId)
                .orElse(null);

        if (redemption == null) {
            return;
        }

        if (PromotionRedemption.REDEEMED.equals(
                redemption.getRedemptionStatus())) {
            return;
        }

        if (!PromotionRedemption.RESERVED.equals(
                redemption.getRedemptionStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Coupon reservation is no longer active"
            );
        }

        redemption.setRedemptionStatus(
                PromotionRedemption.REDEEMED
        );
        redemption.setRedeemedAt(LocalDateTime.now());
        redemption.setExpiresAt(null);

        redemptionRepository.save(redemption);
    }

    @Transactional
    public void releaseForOrder(Long orderId) {
        PromotionRedemption redemption = redemptionRepository
                .findByOrderIdForUpdate(orderId)
                .orElse(null);

        if (redemption == null ||
                (!PromotionRedemption.RESERVED.equals(
                        redemption.getRedemptionStatus())
                        && !PromotionRedemption.REDEEMED.equals(
                        redemption.getRedemptionStatus()))) {
            return;
        }

        redemption.setRedemptionStatus(
                PromotionRedemption.RELEASED
        );
        redemption.setReleasedAt(LocalDateTime.now());
        redemption.setExpiresAt(null);

        redemptionRepository.save(redemption);
    }

    private boolean isCoupon(Promotion promotion) {
        return promotion != null
                && promotion.getCouponCode() != null
                && !promotion.getCouponCode().isBlank()
                && promotion.getPromotionType() !=
                        Promotion.PromotionType.ANNOUNCEMENT;
    }

    private int maximumUses(Promotion promotion) {
        return promotion.getMaxPerCustomer() == null
                ? 1
                : promotion.getMaxPerCustomer();
    }
}