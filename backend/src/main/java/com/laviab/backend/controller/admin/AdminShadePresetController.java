package com.laviab.backend.controller.admin;

import com.laviab.backend.entity.ShadePreset;
import com.laviab.backend.repository.ShadePresetRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/catalogue/shade-presets")
public class AdminShadePresetController {

    private final ShadePresetRepository shadePresetRepository;

    public AdminShadePresetController(ShadePresetRepository shadePresetRepository) {
        this.shadePresetRepository = shadePresetRepository;
    }

    @GetMapping
    public List<ShadePreset> list(@RequestParam(required = false) String categoryTag) {
        if (categoryTag != null && !categoryTag.isBlank()) {
            return shadePresetRepository.findByCategoryTagIgnoreCaseAndIsActiveTrueOrderByDisplayOrderAscShadeNameAsc(categoryTag.trim());
        }
        return shadePresetRepository.findByIsActiveTrueOrderByCategoryTagAscDisplayOrderAscShadeNameAsc();
    }
}
