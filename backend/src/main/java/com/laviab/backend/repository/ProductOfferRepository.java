package com.laviab.backend.repository;

import com.laviab.backend.entity.ProductOffer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface ProductOfferRepository
        extends JpaRepository<ProductOffer, Long> {

    List<ProductOffer> findByProductIdOrderByCreatedAtDesc(Long productId);

    List<ProductOffer> findByVariantIdOrderByCreatedAtDesc(Long variantId);

    @Query("""
        SELECT o
        FROM ProductOffer o
        WHERE o.productId = :productId
          AND o.active = true
          AND (o.variantId IS NULL OR o.variantId = :variantId)
          AND (o.startAt IS NULL OR o.startAt <= :now)
          AND (o.endAt IS NULL OR o.endAt >= :now)
        ORDER BY
          CASE WHEN o.variantId IS NULL THEN 1 ELSE 0 END ASC,
          o.createdAt DESC
        """)
    List<ProductOffer> findApplicableOffers(
            @Param("productId") Long productId,
            @Param("variantId") Long variantId,
            @Param("now") LocalDateTime now
    );
}