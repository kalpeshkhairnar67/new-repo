package com.laviab.backend.repository;

import com.laviab.backend.entity.ReturnRequest;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReturnRequestRepository
        extends JpaRepository<ReturnRequest, Long> {

    Optional<ReturnRequest> findByRequestNumber(String requestNumber);

    Optional<ReturnRequest> findByIdempotencyKey(String idempotencyKey);

    List<ReturnRequest> findByOrder_IdOrderByCreatedAtDesc(Long orderId);

    List<ReturnRequest> findByUser_IdOrderByCreatedAtDesc(Long userId);

    List<ReturnRequest> findByRequestStatusOrderByRequestedAtAsc(
            String requestStatus
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT request
            FROM ReturnRequest request
            WHERE request.id = :id
            """)
    Optional<ReturnRequest> findByIdForUpdate(
            @Param("id") Long id
    );
}