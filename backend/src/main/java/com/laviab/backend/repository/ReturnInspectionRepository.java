package com.laviab.backend.repository;

import com.laviab.backend.entity.ReturnInspection;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReturnInspectionRepository
        extends JpaRepository<ReturnInspection, Long> {

    List<ReturnInspection> findByReturnRequest_IdOrderByCreatedAtDesc(
            Long returnRequestId
    );

    List<ReturnInspection> findByInspectionStatusOrderByCreatedAtAsc(
            String inspectionStatus
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT inspection
            FROM ReturnInspection inspection
            WHERE inspection.id = :id
            """)
    Optional<ReturnInspection> findByIdForUpdate(
            @Param("id") Long id
    );
}