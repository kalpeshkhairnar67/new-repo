
package com.laviab.backend.repository;

import com.laviab.backend.entity.OrderPaymentRefund;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrderPaymentRefundRepository
        extends JpaRepository<OrderPaymentRefund, Long> {

    List<OrderPaymentRefund> findByRazorpayPaymentIdOrderByCreatedAtDesc(
            String paymentId
    );

    Optional<OrderPaymentRefund> findByRazorpayRefundId(
            String razorpayRefundId
    );

    Optional<OrderPaymentRefund> findByIdempotencyKey(
            String idempotencyKey
    );

    Optional<OrderPaymentRefund> findByRazorpayPaymentIdAndIdempotencyKey(
            String paymentId,
            String idempotencyKey
    );

    List<OrderPaymentRefund> findTop20ByStatusOrderByUpdatedAtAsc(
            String status
    );

    List<OrderPaymentRefund>
    findTop20ByStatusAndUpdatedAtBeforeOrderByUpdatedAtAsc(
            String status,
            LocalDateTime cutoff
    );

    List<OrderPaymentRefund> findByOrder_IdOrderByCreatedAtAsc(
            Long orderId
    );

    List<OrderPaymentRefund> findByRefundAllocation_IdOrderByCreatedAtAsc(
            Long allocationId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT refund
            FROM OrderPaymentRefund refund
            WHERE refund.id = :id
            """)
    Optional<OrderPaymentRefund> findByIdForUpdate(
            @Param("id") Long id
    );
}
