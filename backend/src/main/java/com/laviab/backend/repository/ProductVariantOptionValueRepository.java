package com.laviab.backend.repository;

import com.laviab.backend.entity.ProductVariantOptionValue;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProductVariantOptionValueRepository extends JpaRepository<ProductVariantOptionValue,Long> {
    List<ProductVariantOptionValue> findByVariantIdOrderByIdAsc(Long variantId);
    List<ProductVariantOptionValue> findByProductIdOrderByIdAsc(Long productId);
}