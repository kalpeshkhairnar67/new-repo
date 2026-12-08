package com.laviab.backend.repository;

import com.laviab.backend.entity.SubcategoryVariantAttribute;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SubcategoryVariantAttributeRepository extends JpaRepository<SubcategoryVariantAttribute,Long> {
    List<SubcategoryVariantAttribute> findBySubcategoryIdAndActiveTrueOrderByDisplayOrderAsc(Long subcategoryId);
    List<SubcategoryVariantAttribute> findBySubcategoryIdOrderByDisplayOrderAscIdAsc(Long subcategoryId);
}