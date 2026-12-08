package com.laviab.backend.repository;

import com.laviab.backend.entity.WalletTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface WalletTransactionRepository
        extends JpaRepository<WalletTransaction, Long> {

    List<WalletTransaction> findTop50ByWallet_IdOrderByCreatedAtDesc(Long walletId);

    Optional<WalletTransaction> findByIdempotencyKey(String idempotencyKey);

    Optional<WalletTransaction> findFirstByReferenceTypeAndReferenceIdOrderByCreatedAtDesc(String referenceType, String referenceId);
}