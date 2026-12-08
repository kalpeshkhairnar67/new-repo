package com.laviab.backend.repository;

import com.laviab.backend.entity.ShadePreset;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ShadePresetRepository extends JpaRepository<ShadePreset, Long> {
    List<ShadePreset> findByIsActiveTrueOrderByCategoryTagAscDisplayOrderAscShadeNameAsc();
    List<ShadePreset> findByCategoryTagIgnoreCaseAndIsActiveTrueOrderByDisplayOrderAscShadeNameAsc(String categoryTag);
}
