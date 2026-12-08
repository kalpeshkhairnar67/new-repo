package com.laviab.backend.dto.request;

import com.laviab.backend.entity.Promotion;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Min;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class PromotionRequest {

    @NotBlank(message = "Title is required")
    @Size(max = 150)
    private String title;

    @NotBlank(message = "Message is required")
    @Size(max = 500)
    private String message;

    @NotNull(message = "Promotion type is required")
    private Promotion.PromotionType promotionType =
            Promotion.PromotionType.ANNOUNCEMENT;

    @Size(max = 50)
    private String couponCode;

    private Promotion.DiscountType discountType;

    @DecimalMin(value = "0.01", message = "Discount value must be greater than zero")
    private BigDecimal discountValue;

    @DecimalMin(value = "0.00", message = "Minimum order amount cannot be negative")
    private BigDecimal minOrderAmount;

    @Min(value = 1, message = "Maximum uses per customer must be at least 1")
private Integer maxPerCustomer = 1;

    private LocalDateTime startAt;
    private LocalDateTime endAt;

    private Boolean active = true;

    private Integer displayOrder = 0;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public Promotion.PromotionType getPromotionType() { return promotionType; }
    public void setPromotionType(Promotion.PromotionType promotionType) {
        this.promotionType = promotionType;
    }

    public String getCouponCode() { return couponCode; }
    public void setCouponCode(String couponCode) { this.couponCode = couponCode; }

    public Promotion.DiscountType getDiscountType() { return discountType; }
    public void setDiscountType(Promotion.DiscountType discountType) {
        this.discountType = discountType;
    }

    public Integer getMaxPerCustomer() {
    return maxPerCustomer;
}

public void setMaxPerCustomer(Integer maxPerCustomer) {
    this.maxPerCustomer = maxPerCustomer;
}
    public BigDecimal getDiscountValue() { return discountValue; }
    public void setDiscountValue(BigDecimal discountValue) {
        this.discountValue = discountValue;
    }

    public BigDecimal getMinOrderAmount() { return minOrderAmount; }
    public void setMinOrderAmount(BigDecimal minOrderAmount) {
        this.minOrderAmount = minOrderAmount;
    }

    public LocalDateTime getStartAt() { return startAt; }
    public void setStartAt(LocalDateTime startAt) { this.startAt = startAt; }

    public LocalDateTime getEndAt() { return endAt; }
    public void setEndAt(LocalDateTime endAt) { this.endAt = endAt; }

    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }

    public Integer getDisplayOrder() { return displayOrder; }
    public void setDisplayOrder(Integer displayOrder) {
        this.displayOrder = displayOrder;
    }
}