package com.laviab.backend.repository;

import com.laviab.backend.entity.PaymentTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, Long> {

    Optional<PaymentTransaction> findByGatewayOrderId(String gatewayOrderId);

    Optional<PaymentTransaction> findFirstByReferenceTypeAndReferenceNumberOrderByCreatedAtDesc(
            String referenceType,
            String referenceNumber
    );

    List<PaymentTransaction> findByReferenceTypeAndReferenceNumberOrderByCreatedAtDesc(
            String referenceType,
            String referenceNumber
    );

    List<PaymentTransaction> findByUser_IdOrderByCreatedAtDesc(Long userId);
}
