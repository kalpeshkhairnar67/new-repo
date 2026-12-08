package com.laviab.backend.repository;

import com.laviab.backend.entity.Promotion;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface PromotionRepository extends JpaRepository<Promotion, Long> {

    Optional<Promotion> findByCouponCodeIgnoreCase(String couponCode);

    boolean existsByCouponCodeIgnoreCase(String couponCode);

    List<Promotion> findAllByOrderByDisplayOrderAscCreatedAtDesc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Promotion p WHERE p.id = :id")
    Optional<Promotion> findByIdForUpdate(@Param("id") Long id);

    @Query("""
        SELECT p FROM Promotion p
        WHERE p.active = true
          AND (p.startAt IS NULL OR p.startAt <= :now)
          AND (p.endAt IS NULL OR p.endAt >= :now)
        ORDER BY p.displayOrder ASC, p.createdAt DESC
    """)
    List<Promotion> findActivePromotions(
            @Param("now") LocalDateTime now
    );

    @Query("""
        SELECT p FROM Promotion p
        WHERE (:active IS NULL OR p.active = :active)
          AND (:q IS NULL
               OR LOWER(p.title) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(COALESCE(p.couponCode, '')) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY p.displayOrder ASC, p.createdAt DESC
    """)
    Page<Promotion> searchAdminPromotions(
            @Param("active") Boolean active,
            @Param("q") String q,
            Pageable pageable
    );
}