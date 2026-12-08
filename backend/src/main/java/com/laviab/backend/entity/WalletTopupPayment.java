package com.laviab.backend.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.security.SecureRandom;

@Entity
@Table(
    name = "wallet_topup_payments",
    uniqueConstraints = {
        @UniqueConstraint(name = "uk_wallet_topup_order", columnNames = "razorpay_order_id"),
        @UniqueConstraint(name = "uk_wallet_topup_payment", columnNames = "razorpay_payment_id"),
        @UniqueConstraint(name = "uk_wallet_topup_idempotency", columnNames = "idempotency_key")
    }
)
public class WalletTopupPayment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "wallet_id", nullable = false)
    private Wallet wallet;

    @Column(name = "reference_number", nullable = false, unique = true, length = 50)
    private String referenceNumber;

    @Column(name = "razorpay_order_id", nullable = false, unique = true, length = 100)
    private String razorpayOrderId;

    @Column(name = "razorpay_payment_id", unique = true, length = 100)
    private String razorpayPaymentId;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, length = 3)
    private String currency = "INR";

    @Column(nullable = false, length = 20)
    private String status = "PENDING";

    @Column(name = "signature_verified", nullable = false)
    private boolean signatureVerified = false;

    @Column(name = "idempotency_key", nullable = false, unique = true, length = 100)
    private String idempotencyKey;

    @Column(name = "failure_reason", length = 500)
    private String failureReason;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "paid_at")
    private LocalDateTime paidAt;

    @PrePersist
    void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
      if (referenceNumber == null || referenceNumber.isBlank()) {
    referenceNumber = generateReference();
}
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }

    public String getReferenceNumber() { return referenceNumber; }
    public void setReferenceNumber(String value) { this.referenceNumber = value; }

    public Wallet getWallet() { return wallet; }
    public void setWallet(Wallet wallet) { this.wallet = wallet; }

    public String getRazorpayOrderId() { return razorpayOrderId; }
    public void setRazorpayOrderId(String value) { this.razorpayOrderId = value; }

    public String getRazorpayPaymentId() { return razorpayPaymentId; }
    public void setRazorpayPaymentId(String value) { this.razorpayPaymentId = value; }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal value) { this.amount = value; }

    public String getCurrency() { return currency; }
    public void setCurrency(String value) { this.currency = value; }

    public String getStatus() { return status; }
    public void setStatus(String value) { this.status = value; }

    public boolean isSignatureVerified() { return signatureVerified; }
    public void setSignatureVerified(boolean value) { this.signatureVerified = value; }

    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String value) { this.idempotencyKey = value; }

    public String getFailureReason() { return failureReason; }
    public void setFailureReason(String value) { this.failureReason = value; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    public LocalDateTime getPaidAt() { return paidAt; }
    public void setPaidAt(LocalDateTime value) { this.paidAt = value; }

    private static final SecureRandom RANDOM = new SecureRandom();
private static final String REF_CHARS =
        "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

private static String generateReference() {
    StringBuilder ref = new StringBuilder("TOP-");

    for (int i = 0; i < 6; i++) {
        ref.append(REF_CHARS.charAt(
                RANDOM.nextInt(REF_CHARS.length())
        ));
    }

    return ref.toString();
}
}