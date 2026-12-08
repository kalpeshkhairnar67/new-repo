package com.laviab.backend.repository;

import com.laviab.backend.entity.ServiceRegistration;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface ServiceRegistrationRepository extends JpaRepository<ServiceRegistration, Long> {
    Optional<ServiceRegistration> findByRegistrationNo(String registrationNo);
    List<ServiceRegistration> findByUser_IdOrderByCreatedAtDesc(Long userId);
    List<ServiceRegistration> findByService_IdOrderByCreatedAtDesc(Long serviceId);
    List<ServiceRegistration> findByServiceDateOrderByServiceTimeAsc(LocalDate serviceDate);
    List<ServiceRegistration> findAllByOrderByCreatedAtDesc();
    boolean existsByService_IdAndServiceDateAndServiceTimeAndRegistrationStatusIn(
            Long serviceId, LocalDate serviceDate, java.time.LocalTime serviceTime, List<String> statuses);
}
