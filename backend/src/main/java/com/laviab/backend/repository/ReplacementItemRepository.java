package com.laviab.backend.repository;

import com.laviab.backend.entity.ReplacementItem;
import com.laviab.backend.enums.ReplacementStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReplacementItemRepository
        extends JpaRepository<ReplacementItem, Long> {

    Optional<ReplacementItem> findByReturnRequestItem_Id(
            Long returnRequestItemId
    );

    List<ReplacementItem> findByReplacementOrder_Id(
            Long replacementOrderId
    );

    List<ReplacementItem>
    findByReplacementStatusOrderByCreatedAtAsc(
            ReplacementStatus replacementStatus
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT replacement
            FROM ReplacementItem replacement
            WHERE replacement.id = :id
            """)
    Optional<ReplacementItem> findByIdForUpdate(
            @Param("id") Long id
    );
}