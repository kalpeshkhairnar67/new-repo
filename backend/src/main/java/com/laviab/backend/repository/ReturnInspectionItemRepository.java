package com.laviab.backend.repository;

import com.laviab.backend.entity.ReturnInspectionItem;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReturnInspectionItemRepository
        extends JpaRepository<ReturnInspectionItem, Long> {

    List<ReturnInspectionItem>
    findByInspection_IdOrderByIdAsc(Long inspectionId);

    List<ReturnInspectionItem>
    findByReturnRequestItem_Id(Long returnRequestItemId);

    Optional<ReturnInspectionItem>
    findByInspection_IdAndReturnRequestItem_Id(
            Long inspectionId,
            Long returnRequestItemId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT item
            FROM ReturnInspectionItem item
            WHERE item.id = :id
            """)
    Optional<ReturnInspectionItem> findByIdForUpdate(
            @Param("id") Long id
    );
}