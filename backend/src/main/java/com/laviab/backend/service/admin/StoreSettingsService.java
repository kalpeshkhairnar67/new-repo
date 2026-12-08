package com.laviab.backend.service.admin;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import com.laviab.backend.dto.request.StoreSettingsRequest;
import com.laviab.backend.dto.response.StoreSettingsResponse;
import com.laviab.backend.entity.StoreSettings;
import com.laviab.backend.repository.StoreSettingsRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class StoreSettingsService {

    private static final long SINGLETON_ID = 1L;
    private static final BigDecimal HUNDRED = new BigDecimal("100");
    private static final TypeReference<Map<String, BigDecimal>> HSN_MAP_TYPE = new TypeReference<>() {};

    private final StoreSettingsRepository repository;
    private final ObjectMapper objectMapper;
    private final Environment environment;

    @Value("${invoice.seller.legal-name:LuviaB Cosmetics Private Limited}")
    private String defaultSellerLegalName;
    @Value("${invoice.seller.trade-name:LuviaB.ae}")
    private String defaultSellerTradeName;
    @Value("${invoice.seller.address:Plot No. 42, Hinjawadi Phase 1, Pune, Maharashtra, 411057, India}")
    private String defaultSellerAddress;
    @Value("${invoice.seller.gstin:27AAACL1234F1Z5}")
    private String defaultSellerGstin;
    @Value("${invoice.seller.pan:AAACL1234F}")
    private String defaultSellerPan;
    @Value("${invoice.seller.email:support@luviab.com}")
    private String defaultSellerEmail;
    @Value("${invoice.seller.phone:+91 98765 43210}")
    private String defaultSellerPhone;
    @Value("${invoice.seller.state:Maharashtra}")
    private String defaultSellerState;
    @Value("${invoice.seller.state-code:27}")
    private String defaultSellerStateCode;

    @Value("${checkout.shipping.enabled:true}")
    private boolean defaultShippingEnabled;
    @Value("${checkout.shipping.standard-charge:50.00}")
    private BigDecimal defaultShippingCharge;

    @Value("${checkout.tax.inclusive:true}")
    private boolean defaultTaxInclusive;
    @Value("${checkout.tax.seller-state:Maharashtra}")
    private String defaultTaxSellerState;
    @Value("${checkout.tax.default-rate-percent:0.00}")
    private BigDecimal defaultTaxRatePercent;
    @Value("${checkout.tax.shipping-rate-percent:0.00}")
    private BigDecimal defaultShippingTaxRatePercent;
    @Value("${invoice.default.hsn:330499}")
    private String defaultHsn;

    public StoreSettingsService(
            StoreSettingsRepository repository,
            ObjectMapper objectMapper,
            Environment environment
    ) {
        this.repository = repository;
        this.objectMapper = objectMapper;
        this.environment = environment;
    }

    @Transactional
    public StoreSettings getEntity() {
        return repository.findById(SINGLETON_ID)
                .orElseGet(() -> repository.save(buildDefaultEntity()));
    }

    @Transactional(readOnly = true)
    public StoreSettingsResponse getSettings() {
        StoreSettings settings = repository.findById(SINGLETON_ID).orElseGet(this::buildDefaultEntity);
        return toResponse(settings);
    }

    @Transactional
    public StoreSettingsResponse updateSettings(StoreSettingsRequest request) {
        StoreSettings settings = getEntity();
        settings.setSellerLegalName(request.sellerLegalName().trim());
        settings.setSellerTradeName(request.sellerTradeName().trim());
        settings.setSellerAddress(request.sellerAddress().trim());
        settings.setSellerGstin(request.sellerGstin().trim().toUpperCase());
        settings.setSellerPan(request.sellerPan().trim().toUpperCase());
        settings.setSellerEmail(request.sellerEmail().trim());
        settings.setSellerPhone(request.sellerPhone().trim());
        settings.setSellerState(request.sellerState().trim());
        settings.setSellerStateCode(request.sellerStateCode().trim());

        settings.setShippingEnabled(Boolean.TRUE.equals(request.shippingEnabled()));
        settings.setStandardShippingCharge(request.standardShippingCharge());

        settings.setTaxInclusive(Boolean.TRUE.equals(request.taxInclusive()));
        settings.setTaxSellerState(request.taxSellerState().trim());
        settings.setDefaultTaxRatePercent(request.defaultTaxRatePercent());
        settings.setShippingTaxRatePercent(request.shippingTaxRatePercent());
        settings.setDefaultHsn(request.defaultHsn().trim());
        settings.setHsnRatesJson(serializeHsnRates(request.hsnRates()));

        StoreSettings saved = repository.save(settings);
        return toResponse(saved);
    }

    public BigDecimal resolveHsnTaxRate(String hsnCode) {
        StoreSettings settings = getEntity();
        Map<String, BigDecimal> hsnRates = parseHsnRates(settings.getHsnRatesJson());
        if (hsnCode != null && !hsnCode.isBlank()) {
            String trimmed = hsnCode.trim();
            if (hsnRates.containsKey(trimmed)) {
                return validateRate(hsnRates.get(trimmed));
            }
            BigDecimal envRate = environment.getProperty("checkout.tax.hsn-rates." + trimmed, BigDecimal.class);
            if (envRate != null) {
                return validateRate(envRate);
            }
        }
        return validateRate(settings.getDefaultTaxRatePercent());
    }

    public Map<String, BigDecimal> parseHsnRates(String json) {
        if (json == null || json.isBlank()) {
            return new LinkedHashMap<>();
        }
        try {
            Map<String, BigDecimal> parsed = objectMapper.readValue(json, HSN_MAP_TYPE);
            return parsed != null ? new LinkedHashMap<>(parsed) : new LinkedHashMap<>();
        } catch (Exception ex) {
            return new LinkedHashMap<>();
        }
    }

    private String serializeHsnRates(Map<String, BigDecimal> raw) {
        Map<String, BigDecimal> cleaned = new LinkedHashMap<>();
        if (raw != null) {
            for (Map.Entry<String, BigDecimal> entry : raw.entrySet()) {
                String key = entry.getKey() != null ? entry.getKey().trim() : "";
                if (key.isEmpty() || entry.getValue() == null) {
                    continue;
                }
                cleaned.put(key, validateRate(entry.getValue()));
            }
        }
        try {
            return objectMapper.writeValueAsString(cleaned);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to serialize HSN rates", ex);
        }
    }

    private BigDecimal validateRate(BigDecimal rate) {
        if (rate == null || rate.signum() < 0 || rate.compareTo(HUNDRED) > 0) {
            throw new IllegalStateException("Invalid tax rate configured (must be between 0 and 100)");
        }
        return rate;
    }

    private StoreSettings buildDefaultEntity() {
        StoreSettings settings = new StoreSettings();
        settings.setId(SINGLETON_ID);
        settings.setSellerLegalName(defaultSellerLegalName);
        settings.setSellerTradeName(defaultSellerTradeName);
        settings.setSellerAddress(defaultSellerAddress);
        settings.setSellerGstin(defaultSellerGstin);
        settings.setSellerPan(defaultSellerPan);
        settings.setSellerEmail(defaultSellerEmail);
        settings.setSellerPhone(defaultSellerPhone);
        settings.setSellerState(defaultSellerState);
        settings.setSellerStateCode(defaultSellerStateCode);
        settings.setShippingEnabled(defaultShippingEnabled);
        settings.setStandardShippingCharge(defaultShippingCharge);
        settings.setTaxInclusive(defaultTaxInclusive);
        settings.setTaxSellerState(defaultTaxSellerState);
        settings.setDefaultTaxRatePercent(defaultTaxRatePercent);
        settings.setShippingTaxRatePercent(defaultShippingTaxRatePercent);
        settings.setDefaultHsn(defaultHsn);
        BigDecimal env3304 = environment.getProperty("checkout.tax.hsn-rates.3304", BigDecimal.class);
        Map<String, BigDecimal> initialHsn = new LinkedHashMap<>();
        if (env3304 != null) {
            initialHsn.put("3304", env3304);
        }
        settings.setHsnRatesJson(serializeHsnRates(initialHsn));
        return settings;
    }

    private StoreSettingsResponse toResponse(StoreSettings s) {
        return new StoreSettingsResponse(
                s.getSellerLegalName(),
                s.getSellerTradeName(),
                s.getSellerAddress(),
                s.getSellerGstin(),
                s.getSellerPan(),
                s.getSellerEmail(),
                s.getSellerPhone(),
                s.getSellerState(),
                s.getSellerStateCode(),
                s.isShippingEnabled(),
                s.getStandardShippingCharge(),
                s.isTaxInclusive(),
                s.getTaxSellerState(),
                s.getDefaultTaxRatePercent(),
                s.getShippingTaxRatePercent(),
                s.getDefaultHsn(),
                parseHsnRates(s.getHsnRatesJson()),
                s.getUpdatedAt()
        );
    }
}
