package com.laviab.backend.repository;

import com.laviab.backend.entity.RefundAllocation;
import com.laviab.backend.enums.RefundAllocationStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RefundAllocationRepository
        extends JpaRepository<RefundAllocation, Long> {

    Optional<RefundAllocation> findByIdempotencyKey(
            String idempotencyKey
    );

    List<RefundAllocation> findByOrder_IdOrderByCreatedAtDesc(
            Long orderId
    );

    List<RefundAllocation> findByReturnRequest_IdOrderByCreatedAtDesc(
            Long returnRequestId
    );

    List<RefundAllocation>
    findByCancellationRequest_IdOrderByCreatedAtDesc(
            Long cancellationRequestId
    );

    List<RefundAllocation>
    findByAllocationStatusOrderByCreatedAtAsc(
            RefundAllocationStatus allocationStatus
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT allocation
            FROM RefundAllocation allocation
            WHERE allocation.id = :id
            """)
    Optional<RefundAllocation> findByIdForUpdate(
            @Param("id") Long id
    );
}