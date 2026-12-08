
package com.laviab.backend.repository;

import com.laviab.backend.entity.Service;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ServiceRepository extends JpaRepository<Service, Long> {

    List<Service> findAllByOrderByCreatedAtDesc();

    List<Service> findByStatusOrderByCreatedAtDesc(String status);

    List<Service> findByCategoryIgnoreCaseOrderByCreatedAtDesc(
            String category
    );

    List<Service> findByStatusAndCategoryIgnoreCaseOrderByCreatedAtDesc(
            String status,
            String category
    );
}