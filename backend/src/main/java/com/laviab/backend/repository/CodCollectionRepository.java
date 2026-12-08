package com.laviab.backend.repository;

import com.laviab.backend.entity.CodCollection;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CodCollectionRepository extends JpaRepository<CodCollection, Long> {
    Optional<CodCollection> findByOrder_Id(Long orderId);
}
