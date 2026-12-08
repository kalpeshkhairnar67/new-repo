package com.laviab.backend.repository;

import com.laviab.backend.entity.ProductFeature;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProductFeatureRepository
        extends JpaRepository<ProductFeature, Long> {

    List<ProductFeature> findByProductIdOrderByDisplayOrderAsc(Long id);
}