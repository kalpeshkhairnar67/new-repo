package com.laviab.backend.repository;
import com.laviab.backend.entity.ProductVariant;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface ProductVariantRepository extends JpaRepository<ProductVariant,Long> {
    List<ProductVariant> findByProductIdOrderByIdAsc(Long productId);
}
