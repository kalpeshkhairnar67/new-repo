package com.laviab.backend.service.customer;

import com.laviab.backend.entity.PaymentTransaction;
import com.laviab.backend.entity.User;
import com.laviab.backend.repository.PaymentTransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Service
public class PaymentTransactionService {

    private final PaymentTransactionRepository repo;

    public PaymentTransactionService(PaymentTransactionRepository repo) {
        this.repo = repo;
    }

    @Transactional
    public PaymentTransaction recordCreated(
            String referenceType,
            Long referenceId,
            String referenceNumber,
            User user,
            String paymentMethod,
            String gateway,
            String gatewayOrderId,
            BigDecimal totalAmount,
            BigDecimal walletAmount,
            BigDecimal gatewayAmount,
            String status
    ) {
        PaymentTransaction tx = new PaymentTransaction();
        tx.setReferenceType(referenceType);
        tx.setReferenceId(referenceId);
        tx.setReferenceNumber(referenceNumber);
        tx.setUser(user);
        tx.setPaymentMethod(paymentMethod);
        tx.setGateway(gateway);
        tx.setGatewayOrderId(gatewayOrderId);
        tx.setTotalAmount(totalAmount != null ? totalAmount : BigDecimal.ZERO);
        tx.setWalletAmount(walletAmount != null ? walletAmount : BigDecimal.ZERO);
        tx.setGatewayAmount(gatewayAmount != null ? gatewayAmount : BigDecimal.ZERO);
        tx.setStatus(status);
        if ("PAID".equals(status) || "NOT_REQUIRED".equals(status)) {
            tx.setPaidAt(LocalDateTime.now());
        }
        return repo.save(tx);
    }

    @Transactional
    public void markPaid(
            String referenceType,
            String referenceNumber,
            String gatewayOrderId,
            String gatewayPaymentId,
            String gatewaySignature
    ) {
        PaymentTransaction tx = null;
        if (gatewayOrderId != null && !gatewayOrderId.isBlank()) {
            tx = repo.findByGatewayOrderId(gatewayOrderId).orElse(null);
        }
        if (tx == null) {
            tx = repo.findFirstByReferenceTypeAndReferenceNumberOrderByCreatedAtDesc(
                    referenceType, referenceNumber
            ).orElse(null);
        }
        if (tx == null) return;

        tx.setGatewayPaymentId(gatewayPaymentId);
        tx.setGatewaySignature(gatewaySignature);
        tx.setStatus("PAID");
        if (tx.getPaidAt() == null) {
            tx.setPaidAt(LocalDateTime.now());
        }
        repo.save(tx);
    }

    @Transactional
    public void markFailed(
            String referenceType,
            String referenceNumber,
            String gatewayOrderId,
            String reason
    ) {
        PaymentTransaction tx = null;
        if (gatewayOrderId != null && !gatewayOrderId.isBlank()) {
            tx = repo.findByGatewayOrderId(gatewayOrderId).orElse(null);
        }
        if (tx == null) {
            tx = repo.findFirstByReferenceTypeAndReferenceNumberOrderByCreatedAtDesc(
                    referenceType, referenceNumber
            ).orElse(null);
        }
        if (tx == null) return;

        if (!"PAID".equals(tx.getStatus())) {
            tx.setStatus("FAILED");
            tx.setFailureReason(reason);
            repo.save(tx);
        }
    }
}
