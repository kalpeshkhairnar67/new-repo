
package com.laviab.backend.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record CreateRefundAllocationRequest(

        @NotNull(message = "Order ID is required")
        @Positive(message = "Order ID must be positive")
        Long orderId,

        @Positive(message = "Return request ID must be positive")
        Long returnRequestId,

        @Positive(message = "Cancellation request ID must be positive")
        Long cancellationRequestId,

        @NotBlank(message = "Refund mode is required")
        @Pattern(
                regexp = "WALLET_ONLY|ORIGINAL_SOURCE|CUSTOM_SPLIT|MANUAL_PAYOUT",
                message = "Invalid refund mode"
        )
        String refundMode,

        @NotBlank(message = "Refund reason is required")
        @Pattern(
                regexp = "RETURN|CANCELLATION|RTO|REPLACEMENT_UNAVAILABLE|GOODWILL|OTHER",
                message = "Invalid refund reason"
        )
        String refundReason,

        @NotNull(message = "Total refund amount is required")
        @DecimalMin(value = "0.01", message = "Refund amount must be greater than zero")
        BigDecimal totalRefundAmount,

        @NotNull(message = "Wallet amount is required")
        @DecimalMin(value = "0.00", message = "Wallet amount cannot be negative")
        BigDecimal walletAmount,

        @NotNull(message = "Razorpay amount is required")
        @DecimalMin(value = "0.00", message = "Razorpay amount cannot be negative")
        BigDecimal razorpayAmount,

        @NotNull(message = "Manual payout amount is required")
        @DecimalMin(value = "0.00", message = "Manual payout amount cannot be negative")
        BigDecimal manualAmount,

        @NotBlank(message = "Idempotency key is required")
        @Size(max = 64, message = "Idempotency key cannot exceed 64 characters")
        String idempotencyKey,

        @Size(max = 1000, message = "Customer note cannot exceed 1000 characters")
        String customerNote,

        @Size(max = 1000, message = "Admin note cannot exceed 1000 characters")
        String adminNote

) {
}
