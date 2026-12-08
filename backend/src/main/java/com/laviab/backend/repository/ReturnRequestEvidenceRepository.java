package com.laviab.backend.repository;

import com.laviab.backend.entity.ReturnRequestEvidence;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReturnRequestEvidenceRepository
        extends JpaRepository<ReturnRequestEvidence, Long> {

    List<ReturnRequestEvidence>
    findByReturnRequest_IdOrderByUploadedAtDesc(Long returnRequestId);

    List<ReturnRequestEvidence>
    findByReturnRequestItem_IdOrderByUploadedAtDesc(
            Long returnRequestItemId
    );
}