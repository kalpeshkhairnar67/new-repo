package com.laviab.backend.dto.response;

import com.laviab.backend.entity.Promotion;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class PromotionResponse {

    private Long id;
    private String title;
    private String message;
    private Promotion.PromotionType promotionType;
    private String couponCode;
    private Promotion.DiscountType discountType;
    private BigDecimal discountValue;
    private BigDecimal minOrderAmount;
    private LocalDateTime startAt;
    private LocalDateTime endAt;
    private Boolean active;
    private Integer displayOrder;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Integer maxPerCustomer;

    public PromotionResponse(Promotion promotion) {
        this.id = promotion.getId();
        this.title = promotion.getTitle();
        this.message = promotion.getMessage();
        this.promotionType = promotion.getPromotionType();
        this.couponCode = promotion.getCouponCode();
        this.discountType = promotion.getDiscountType();
        this.discountValue = promotion.getDiscountValue();
        this.minOrderAmount = promotion.getMinOrderAmount();
        this.startAt = promotion.getStartAt();
        this.endAt = promotion.getEndAt();
        this.active = promotion.getActive();
        this.displayOrder = promotion.getDisplayOrder();
        this.createdAt = promotion.getCreatedAt();
        this.updatedAt = promotion.getUpdatedAt();
        this.maxPerCustomer = promotion.getMaxPerCustomer();
    }

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public String getMessage() { return message; }
    public Promotion.PromotionType getPromotionType() { return promotionType; }
    public String getCouponCode() { return couponCode; }
    public Promotion.DiscountType getDiscountType() { return discountType; }
    public BigDecimal getDiscountValue() { return discountValue; }
    public BigDecimal getMinOrderAmount() { return minOrderAmount; }
    public LocalDateTime getStartAt() { return startAt; }
    public LocalDateTime getEndAt() { return endAt; }
    public Boolean getActive() { return active; }
    public Integer getDisplayOrder() { return displayOrder; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public Integer getMaxPerCustomer() {
    return maxPerCustomer;
}
}