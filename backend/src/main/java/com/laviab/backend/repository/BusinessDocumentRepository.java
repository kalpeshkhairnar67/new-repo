package com.laviab.backend.repository;

import com.laviab.backend.entity.BusinessDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BusinessDocumentRepository extends JpaRepository<BusinessDocument, Long> {

    List<BusinessDocument> findByApplicationId(Long applicationId);

    Optional<BusinessDocument> findByIdAndApplicationId(Long id, Long applicationId);
}
