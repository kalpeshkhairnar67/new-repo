package com.laviab.backend.controller.admin;

import com.laviab.backend.dto.request.StoreSettingsRequest;
import com.laviab.backend.dto.response.StoreSettingsResponse;
import com.laviab.backend.service.admin.StoreSettingsService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/settings")
@Validated
public class AdminStoreSettingsController {

    private final StoreSettingsService storeSettingsService;

    public AdminStoreSettingsController(StoreSettingsService storeSettingsService) {
        this.storeSettingsService = storeSettingsService;
    }

    @GetMapping
    public ResponseEntity<StoreSettingsResponse> getSettings() {
        return ResponseEntity.ok(storeSettingsService.getSettings());
    }

    @PutMapping
    public ResponseEntity<StoreSettingsResponse> updateSettings(
            @Valid @RequestBody StoreSettingsRequest request
    ) {
        return ResponseEntity.ok(storeSettingsService.updateSettings(request));
    }
}
