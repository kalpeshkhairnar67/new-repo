package com.laviab.backend.service.logistics;

import com.laviab.backend.enums.DeliveryProviderType;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.EnumMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class LogisticsAdapterRouter {

    private final Map<DeliveryProviderType, LogisticsAdapter> adapters = new EnumMap<>(DeliveryProviderType.class);
    private final DeliveryProviderType defaultProvider;

    public LogisticsAdapterRouter(
            List<LogisticsAdapter> adapterList,
            @Value("${app.logistics.provider:INTERNAL}") String defaultProviderName
    ) {
        for (LogisticsAdapter adapter : adapterList) {
            adapters.put(adapter.providerType(), adapter);
        }
        DeliveryProviderType parsed;
        try {
            parsed = DeliveryProviderType.valueOf(defaultProviderName.trim().toUpperCase(Locale.ROOT));
        } catch (Exception ex) {
            parsed = DeliveryProviderType.INTERNAL;
        }
        this.defaultProvider = parsed;
    }

    public LogisticsAdapter resolve(String providerType) {
        DeliveryProviderType requested = defaultProvider;
        if (providerType != null && !providerType.isBlank()) {
            try {
                requested = DeliveryProviderType.valueOf(providerType.trim().toUpperCase(Locale.ROOT));
            } catch (IllegalArgumentException ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported logistics provider: " + providerType);
            }
        }
        LogisticsAdapter adapter = adapters.get(requested);
        if (adapter == null) {
            adapter = adapters.get(DeliveryProviderType.INTERNAL);
        }
        if (adapter == null) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "No logistics adapter configured");
        }
        return adapter;
    }
}
