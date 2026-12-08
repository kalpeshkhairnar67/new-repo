package com.laviab.backend.repository;

import com.laviab.backend.entity.PromotionRedemption;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface PromotionRedemptionRepository
        extends JpaRepository<PromotionRedemption, Long> {

    @Query("""
        SELECT COUNT(r)
        FROM PromotionRedemption r
        WHERE r.promotion.id = :promotionId
          AND r.user.id = :userId
          AND r.redemptionStatus IN :statuses
    """)
    long countCustomerUsage(
            @Param("promotionId") Long promotionId,
            @Param("userId") Long userId,
            @Param("statuses") List<String> statuses
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT r
        FROM PromotionRedemption r
        WHERE r.order.id = :orderId
    """)
    Optional<PromotionRedemption> findByOrderIdForUpdate(
            @Param("orderId") Long orderId
    );

    Optional<PromotionRedemption> findByOrder_Id(Long orderId);

    boolean existsByPromotion_Id(Long promotionId);

    @Modifying
    @Query("""
        UPDATE PromotionRedemption r
        SET r.redemptionStatus = 'RELEASED',
            r.releasedAt = :now,
            r.expiresAt = null
        WHERE r.redemptionStatus = 'RESERVED'
          AND r.expiresAt <= :now
    """)
    int releaseExpiredRedemptions(
            @Param("now") LocalDateTime now
    );
}