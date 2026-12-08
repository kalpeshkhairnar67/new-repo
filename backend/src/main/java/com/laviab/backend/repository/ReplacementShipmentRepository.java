package com.laviab.backend.repository;

import com.laviab.backend.entity.ReplacementShipment;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReplacementShipmentRepository
        extends JpaRepository<ReplacementShipment, Long> {

    Optional<ReplacementShipment> findByReplacementOrder_Id(
            Long replacementOrderId
    );

    List<ReplacementShipment> findByReturnRequest_IdOrderByCreatedAtDesc(
            Long returnRequestId
    );

    List<ReplacementShipment> findByShipmentStatusOrderByCreatedAtAsc(
            String shipmentStatus
    );

    Optional<ReplacementShipment> findByTrackingNumber(
            String trackingNumber
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT shipment
            FROM ReplacementShipment shipment
            WHERE shipment.id = :id
            """)
    Optional<ReplacementShipment> findByIdForUpdate(
            @Param("id") Long id
    );
}