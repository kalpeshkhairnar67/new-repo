package com.laviab.backend.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;

public record StoreSettingsResponse(
        String sellerLegalName,
        String sellerTradeName,
        String sellerAddress,
        String sellerGstin,
        String sellerPan,
        String sellerEmail,
        String sellerPhone,
        String sellerState,
        String sellerStateCode,
        boolean shippingEnabled,
        BigDecimal standardShippingCharge,
        boolean taxInclusive,
        String taxSellerState,
        BigDecimal defaultTaxRatePercent,
        BigDecimal shippingTaxRatePercent,
        String defaultHsn,
        Map<String, BigDecimal> hsnRates,
        LocalDateTime updatedAt
) {
}
