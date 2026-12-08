package com.laviab.backend.repository;

import com.laviab.backend.entity.ProductReview;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProductReviewRepository extends JpaRepository<ProductReview, Long> {

    List<ProductReview> findByProductIdOrderByCreatedAtDesc(Long id);

    @EntityGraph(attributePaths = {"product"})
    List<ProductReview> findByCustomerIdOrderByCreatedAtDesc(Long customerId);

    List<ProductReview> findByStatusOrderByCreatedAtDesc(String status);

    List<ProductReview> findAllByOrderByCreatedAtDesc();

    Page<ProductReview> findByProductIdAndStatusOrderByCreatedAtDesc(
            Long productId,
            String status,
            Pageable pageable
    );

    @EntityGraph(attributePaths = {"product", "customer"})
    @Query("""
            SELECT r FROM ProductReview r
            WHERE (:status IS NULL OR UPPER(r.status) = :status)
              AND (:q IS NULL
                   OR LOWER(r.product.name) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(r.customer.name) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(r.customer.email) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(r.title, '')) LIKE LOWER(CONCAT('%', :q, '%')))
            ORDER BY r.createdAt DESC
            """)
    Page<ProductReview> searchAdminReviews(
            @Param("status") String status,
            @Param("q") String q,
            Pageable pageable
    );

    Optional<ProductReview> findByProductIdAndCustomerId(Long productId, Long customerId);

    @Query("SELECT r.rating, COUNT(r) FROM ProductReview r WHERE r.product.id = :productId AND r.status = 'APPROVED' GROUP BY r.rating")
    List<Object[]> countApprovedRatingsByProduct(@Param("productId") Long productId);

    @Query("""
            SELECT COUNT(oi) > 0
            FROM OrderItem oi
            JOIN oi.order o
            WHERE o.user.id = :userId
              AND oi.product.id = :productId
              AND UPPER(o.orderStatus) <> 'CANCELLED'
            """)
    boolean hasPurchasedProduct(@Param("userId") Long userId, @Param("productId") Long productId);

    @Query("""
            SELECT DISTINCT oi.variantId, COALESCE(oi.variantName, oi.sizeLabel)
            FROM OrderItem oi
            JOIN oi.order o
            WHERE o.user.id = :userId
              AND oi.product.id = :productId
              AND UPPER(o.orderStatus) <> 'CANCELLED'
              AND oi.variantId IS NOT NULL
            """)
    List<Object[]> findPurchasedVariants(@Param("userId") Long userId, @Param("productId") Long productId);
}
