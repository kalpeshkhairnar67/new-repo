package com.laviab.backend.repository;

import com.laviab.backend.entity.OrderCancellationRequestItem;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OrderCancellationRequestItemRepository
        extends JpaRepository<OrderCancellationRequestItem, Long> {

    List<OrderCancellationRequestItem>
    findByCancellationRequest_IdOrderByIdAsc(Long cancellationRequestId);

    List<OrderCancellationRequestItem> findByOrderItem_Id(
            Long orderItemId
    );

    Optional<OrderCancellationRequestItem>
    findByCancellationRequest_IdAndOrderItem_Id(
            Long cancellationRequestId,
            Long orderItemId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT item
            FROM OrderCancellationRequestItem item
            WHERE item.id = :id
            """)
    Optional<OrderCancellationRequestItem> findByIdForUpdate(
            @Param("id") Long id
    );
}