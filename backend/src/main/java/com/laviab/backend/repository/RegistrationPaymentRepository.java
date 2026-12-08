package com.laviab.backend.repository;

import com.laviab.backend.entity.RegistrationPayment;
import com.laviab.backend.enums.PaymentStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;

public interface RegistrationPaymentRepository extends JpaRepository<RegistrationPayment, Long> {
    Optional<RegistrationPayment> findByRazorpayOrderId(String razorpayOrderId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from RegistrationPayment p "
            + "join fetch p.registration r "
            + "join fetch r.competition "
            + "where p.razorpayOrderId = :orderId")
    Optional<RegistrationPayment> findByRazorpayOrderIdForUpdate(@Param("orderId") String orderId);

    Optional<RegistrationPayment> findFirstByRegistration_IdAndStatusOrderByCreatedAtDesc(Long registrationId, PaymentStatus status);
}
