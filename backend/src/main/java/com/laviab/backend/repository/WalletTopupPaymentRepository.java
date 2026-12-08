package com.laviab.backend.repository;

import com.laviab.backend.entity.WalletTopupPayment;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.Optional;

public interface WalletTopupPaymentRepository
        extends JpaRepository<WalletTopupPayment, Long> {

    Optional<WalletTopupPayment> findByRazorpayOrderId(String orderId);

    Optional<WalletTopupPayment> findByRazorpayPaymentId(String paymentId);

    Optional<WalletTopupPayment> findByIdempotencyKey(String idempotencyKey);

    Optional<WalletTopupPayment> findFirstByWallet_IdAndStatusOrderByCreatedAtDesc(
            Long walletId,
            String status
    );

    Optional<WalletTopupPayment>
            findFirstByWallet_IdAndAmountAndStatusAndSignatureVerifiedTrueOrderByPaidAtAsc(
                    Long walletId,
                    BigDecimal amount,
                    String status
            );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT p FROM WalletTopupPayment p
        JOIN FETCH p.wallet w
        WHERE p.razorpayOrderId = :orderId
    """)
    Optional<WalletTopupPayment> findByOrderIdForUpdate(
            @Param("orderId") String orderId
    );
}