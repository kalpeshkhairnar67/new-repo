package com.laviab.backend.dto.request;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.Map;

public record StoreSettingsRequest(
        @NotBlank String sellerLegalName,
        @NotBlank String sellerTradeName,
        @NotBlank String sellerAddress,
        @NotBlank String sellerGstin,
        @NotBlank String sellerPan,
        @NotBlank @Email String sellerEmail,
        @NotBlank String sellerPhone,
        @NotBlank String sellerState,
        @NotBlank String sellerStateCode,
        @NotNull Boolean shippingEnabled,
        @NotNull @DecimalMin("0.00") BigDecimal standardShippingCharge,
        @NotNull Boolean taxInclusive,
        @NotBlank String taxSellerState,
        @NotNull @DecimalMin("0.00") @DecimalMax("100.00") BigDecimal defaultTaxRatePercent,
        @NotNull @DecimalMin("0.00") @DecimalMax("100.00") BigDecimal shippingTaxRatePercent,
        @NotBlank String defaultHsn,
        Map<String, BigDecimal> hsnRates
) {
}
