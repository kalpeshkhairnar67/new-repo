package com.laviab.backend.repository;

import com.laviab.backend.entity.ProductAttributeOption;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProductAttributeOptionRepository extends JpaRepository<ProductAttributeOption,Long> {
    List<ProductAttributeOption> findByProductIdOrderByDisplayOrderAsc(Long productId);
    List<ProductAttributeOption> findByProductIdAndSubcategoryAttributeIdAndActiveTrueOrderByDisplayOrderAsc(Long productId, Long subcategoryAttributeId);
    boolean existsBySubcategoryAttributeId(Long subcategoryAttributeId);
}