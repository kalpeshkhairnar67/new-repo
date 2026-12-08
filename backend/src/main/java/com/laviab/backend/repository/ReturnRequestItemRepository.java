package com.laviab.backend.repository;

import com.laviab.backend.entity.ReturnRequestItem;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReturnRequestItemRepository
        extends JpaRepository<ReturnRequestItem, Long> {

    List<ReturnRequestItem> findByReturnRequest_IdOrderByIdAsc(
            Long returnRequestId
    );

    List<ReturnRequestItem> findByOrderItem_Id(Long orderItemId);

    Optional<ReturnRequestItem> findByReturnRequest_IdAndOrderItem_Id(
            Long returnRequestId,
            Long orderItemId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT item
            FROM ReturnRequestItem item
            WHERE item.id = :id
            """)
    Optional<ReturnRequestItem> findByIdForUpdate(
            @Param("id") Long id
    );
}