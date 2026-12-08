package com.laviab.backend.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public class OrderCheckoutRequest {

    public record BuyNowItem(Long productId, Long variantId, Integer quantity) {}

    @NotNull(message = "Please select a delivery address")
    @Positive(message = "Address ID must be positive")
    private Long addressId;

    @Pattern(
            regexp = "RAZORPAY|WALLET|COD",
            message = "Payment method must be RAZORPAY, WALLET or COD"
    )
    private String paymentMethod;

    @Size(max = 50, message = "Coupon code cannot exceed 50 characters")
    private String couponCode;

    @DecimalMin(
            value = "0.00",
            message = "Wallet amount cannot be negative"
    )
    private BigDecimal walletAmountToUse = BigDecimal.ZERO;

    @Size(max = 30, message = "Payment instrument cannot exceed 30 characters")
    private String paymentInstrument;

    @Size(max = 1000, message = "Customer note cannot exceed 1000 characters")
    private String customerNote;

    private List<BuyNowItem> items;

    public List<BuyNowItem> getItems() {
        return items;
    }

    public void setItems(List<BuyNowItem> items) {
        this.items = items;
    }

    public Long getAddressId() {
        return addressId;
    }

    public void setAddressId(Long addressId) {
        this.addressId = addressId;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public String getCouponCode() {
        return couponCode;
    }

    public void setCouponCode(String couponCode) {
        this.couponCode = couponCode;
    }

    public BigDecimal getWalletAmountToUse() {
        return walletAmountToUse;
    }

    public void setWalletAmountToUse(BigDecimal walletAmountToUse) {
        this.walletAmountToUse = walletAmountToUse;
    }

    public String getPaymentInstrument() {
        return paymentInstrument;
    }

    public void setPaymentInstrument(String paymentInstrument) {
        this.paymentInstrument = paymentInstrument;
    }

    public String getCustomerNote() {
        return customerNote;
    }

    public void setCustomerNote(String customerNote) {
        this.customerNote = customerNote;
    }
}