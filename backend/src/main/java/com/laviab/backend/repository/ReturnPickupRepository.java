package com.laviab.backend.repository;

import com.laviab.backend.entity.ReturnPickup;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReturnPickupRepository
        extends JpaRepository<ReturnPickup, Long> {

    List<ReturnPickup> findByReturnRequest_IdOrderByCreatedAtDesc(
            Long returnRequestId
    );

    List<ReturnPickup> findByPickupStatusOrderByScheduledAtAsc(
            String pickupStatus
    );

    Optional<ReturnPickup> findByTrackingNumber(String trackingNumber);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT pickup
            FROM ReturnPickup pickup
            WHERE pickup.id = :id
            """)
    Optional<ReturnPickup> findByIdForUpdate(
            @Param("id") Long id
    );
}