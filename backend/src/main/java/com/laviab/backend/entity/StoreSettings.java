package com.laviab.backend.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "store_settings")
public class StoreSettings {

    @Id
    private Long id = 1L;

    @Column(name = "seller_legal_name", nullable = false, length = 255)
    private String sellerLegalName;

    @Column(name = "seller_trade_name", nullable = false, length = 255)
    private String sellerTradeName;

    @Column(name = "seller_address", nullable = false, columnDefinition = "TEXT")
    private String sellerAddress;

    @Column(name = "seller_gstin", nullable = false, length = 30)
    private String sellerGstin;

    @Column(name = "seller_pan", nullable = false, length = 30)
    private String sellerPan;

    @Column(name = "seller_email", nullable = false, length = 150)
    private String sellerEmail;

    @Column(name = "seller_phone", nullable = false, length = 50)
    private String sellerPhone;

    @Column(name = "seller_state", nullable = false, length = 100)
    private String sellerState;

    @Column(name = "seller_state_code", nullable = false, length = 10)
    private String sellerStateCode;

    @Column(name = "shipping_enabled", nullable = false)
    private boolean shippingEnabled = true;

    @Column(name = "standard_shipping_charge", nullable = false, precision = 10, scale = 2)
    private BigDecimal standardShippingCharge = new BigDecimal("50.00");

    @Column(name = "tax_inclusive", nullable = false)
    private boolean taxInclusive = true;

    @Column(name = "tax_seller_state", nullable = false, length = 100)
    private String taxSellerState;

    @Column(name = "default_tax_rate_percent", nullable = false, precision = 5, scale = 2)
    private BigDecimal defaultTaxRatePercent = BigDecimal.ZERO;

    @Column(name = "shipping_tax_rate_percent", nullable = false, precision = 5, scale = 2)
    private BigDecimal shippingTaxRatePercent = BigDecimal.ZERO;

    @Column(name = "default_hsn", nullable = false, length = 20)
    private String defaultHsn = "330499";

    @Column(name = "hsn_rates_json", nullable = false, columnDefinition = "TEXT")
    private String hsnRatesJson = "{}";

    @Column(name = "updated_at", nullable = false, insertable = false, updatable = false)
    private LocalDateTime updatedAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getSellerLegalName() { return sellerLegalName; }
    public void setSellerLegalName(String sellerLegalName) { this.sellerLegalName = sellerLegalName; }

    public String getSellerTradeName() { return sellerTradeName; }
    public void setSellerTradeName(String sellerTradeName) { this.sellerTradeName = sellerTradeName; }

    public String getSellerAddress() { return sellerAddress; }
    public void setSellerAddress(String sellerAddress) { this.sellerAddress = sellerAddress; }

    public String getSellerGstin() { return sellerGstin; }
    public void setSellerGstin(String sellerGstin) { this.sellerGstin = sellerGstin; }

    public String getSellerPan() { return sellerPan; }
    public void setSellerPan(String sellerPan) { this.sellerPan = sellerPan; }

    public String getSellerEmail() { return sellerEmail; }
    public void setSellerEmail(String sellerEmail) { this.sellerEmail = sellerEmail; }

    public String getSellerPhone() { return sellerPhone; }
    public void setSellerPhone(String sellerPhone) { this.sellerPhone = sellerPhone; }

    public String getSellerState() { return sellerState; }
    public void setSellerState(String sellerState) { this.sellerState = sellerState; }

    public String getSellerStateCode() { return sellerStateCode; }
    public void setSellerStateCode(String sellerStateCode) { this.sellerStateCode = sellerStateCode; }

    public boolean isShippingEnabled() { return shippingEnabled; }
    public void setShippingEnabled(boolean shippingEnabled) { this.shippingEnabled = shippingEnabled; }

    public BigDecimal getStandardShippingCharge() { return standardShippingCharge; }
    public void setStandardShippingCharge(BigDecimal standardShippingCharge) { this.standardShippingCharge = standardShippingCharge; }

    public boolean isTaxInclusive() { return taxInclusive; }
    public void setTaxInclusive(boolean taxInclusive) { this.taxInclusive = taxInclusive; }

    public String getTaxSellerState() { return taxSellerState; }
    public void setTaxSellerState(String taxSellerState) { this.taxSellerState = taxSellerState; }

    public BigDecimal getDefaultTaxRatePercent() { return defaultTaxRatePercent; }
    public void setDefaultTaxRatePercent(BigDecimal defaultTaxRatePercent) { this.defaultTaxRatePercent = defaultTaxRatePercent; }

    public BigDecimal getShippingTaxRatePercent() { return shippingTaxRatePercent; }
    public void setShippingTaxRatePercent(BigDecimal shippingTaxRatePercent) { this.shippingTaxRatePercent = shippingTaxRatePercent; }

    public String getDefaultHsn() { return defaultHsn; }
    public void setDefaultHsn(String defaultHsn) { this.defaultHsn = defaultHsn; }

    public String getHsnRatesJson() { return hsnRatesJson; }
    public void setHsnRatesJson(String hsnRatesJson) { this.hsnRatesJson = hsnRatesJson; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
