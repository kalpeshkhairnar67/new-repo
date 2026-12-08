package com.laviab.backend.repository;

import com.laviab.backend.entity.OrderCancellationRequest;
import com.laviab.backend.enums.CancellationRequestStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OrderCancellationRequestRepository
        extends JpaRepository<OrderCancellationRequest, Long> {

    Optional<OrderCancellationRequest> findByIdempotencyKey(
            String idempotencyKey
    );

    List<OrderCancellationRequest> findByOrder_IdOrderByCreatedAtDesc(
            Long orderId
    );

    List<OrderCancellationRequest> findByUser_IdOrderByCreatedAtDesc(
            Long userId
    );

    List<OrderCancellationRequest> findByRequestStatusOrderByRequestedAtAsc(
            CancellationRequestStatus requestStatus
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT request
            FROM OrderCancellationRequest request
            WHERE request.id = :id
            """)
    Optional<OrderCancellationRequest> findByIdForUpdate(
            @Param("id") Long id
    );
}