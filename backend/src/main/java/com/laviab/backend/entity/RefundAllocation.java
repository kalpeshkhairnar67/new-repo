package com.laviab.backend.entity;

import com.laviab.backend.enums.RefundAllocationStatus;
import com.laviab.backend.enums.RefundLegStatus;
import com.laviab.backend.enums.RefundMode;
import com.laviab.backend.enums.RefundReason;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "refund_allocations",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_refund_allocations_idempotency",
            columnNames = "idempotency_key"
        )
    },
    indexes = {
        @Index(
            name = "idx_refund_allocations_order",
            columnList = "order_id, created_at"
        ),
        @Index(
            name = "idx_refund_allocations_status",
            columnList = "allocation_status, created_at"
        ),
        @Index(
            name = "idx_refund_allocations_return",
            columnList = "return_request_id"
        ),
        @Index(
            name = "idx_refund_allocations_cancellation",
            columnList = "cancellation_request_id"
        )
    }
)
public class RefundAllocation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "return_request_id")
    private ReturnRequest returnRequest;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cancellation_request_id")
    private OrderCancellationRequest cancellationRequest;

    @Enumerated(EnumType.STRING)
    @Column(name = "refund_mode", nullable = false, length = 25)
    private RefundMode refundMode;

    @Enumerated(EnumType.STRING)
    @Column(name = "refund_reason", nullable = false, length = 50)
    private RefundReason refundReason;

    @Column(
        name = "total_refund_amount",
        nullable = false,
        precision = 19,
        scale = 2
    )
    private BigDecimal totalRefundAmount;

    @Column(
        name = "wallet_amount",
        nullable = false,
        precision = 19,
        scale = 2
    )
    private BigDecimal walletAmount = BigDecimal.ZERO;

    @Column(
        name = "razorpay_amount",
        nullable = false,
        precision = 19,
        scale = 2
    )
    private BigDecimal razorpayAmount = BigDecimal.ZERO;

    @Column(
        name = "manual_amount",
        nullable = false,
        precision = 19,
        scale = 2
    )
    private BigDecimal manualAmount = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(name = "wallet_status", nullable = false, length = 20)
    private RefundLegStatus walletStatus = RefundLegStatus.NOT_REQUIRED;

    @Enumerated(EnumType.STRING)
    @Column(name = "razorpay_status", nullable = false, length = 20)
    private RefundLegStatus razorpayStatus = RefundLegStatus.NOT_REQUIRED;

    @Enumerated(EnumType.STRING)
    @Column(name = "manual_status", nullable = false, length = 20)
    private RefundLegStatus manualStatus = RefundLegStatus.NOT_REQUIRED;

    @Enumerated(EnumType.STRING)
    @Column(name = "allocation_status", nullable = false, length = 25)
    private RefundAllocationStatus allocationStatus =
        RefundAllocationStatus.PENDING;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "requested_by")
    private User requestedBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "approved_by")
    private User approvedBy;

    @Column(name = "customer_note", length = 1000)
    private String customerNote;

    @Column(name = "admin_note", length = 1000)
    private String adminNote;

    @Column(name = "idempotency_key", nullable = false, length = 64)
    private String idempotencyKey;

    @Column(name = "processed_at")
    private LocalDateTime processedAt;

    @Column(name = "failed_at")
    private LocalDateTime failedAt;

    @Column(name = "failure_reason", length = 1500)
    private String failureReason;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public RefundAllocation() {
    }

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) createdAt = now;
        if (updatedAt == null) updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public Order getOrder() {
        return order;
    }

    public void setOrder(Order order) {
        this.order = order;
    }

    public ReturnRequest getReturnRequest() {
        return returnRequest;
    }

    public void setReturnRequest(ReturnRequest returnRequest) {
        this.returnRequest = returnRequest;
    }

    public OrderCancellationRequest getCancellationRequest() {
        return cancellationRequest;
    }

    public void setCancellationRequest(
            OrderCancellationRequest cancellationRequest) {
        this.cancellationRequest = cancellationRequest;
    }

    public RefundMode getRefundMode() {
        return refundMode;
    }

    public void setRefundMode(RefundMode refundMode) {
        this.refundMode = refundMode;
    }

    public RefundReason getRefundReason() {
        return refundReason;
    }

    public void setRefundReason(RefundReason refundReason) {
        this.refundReason = refundReason;
    }

    public BigDecimal getTotalRefundAmount() {
        return totalRefundAmount;
    }

    public void setTotalRefundAmount(BigDecimal totalRefundAmount) {
        this.totalRefundAmount = totalRefundAmount;
    }

    public BigDecimal getWalletAmount() {
        return walletAmount;
    }

    public void setWalletAmount(BigDecimal walletAmount) {
        this.walletAmount = walletAmount;
    }

    public BigDecimal getRazorpayAmount() {
        return razorpayAmount;
    }

    public void setRazorpayAmount(BigDecimal razorpayAmount) {
        this.razorpayAmount = razorpayAmount;
    }

    public BigDecimal getManualAmount() {
        return manualAmount;
    }

    public void setManualAmount(BigDecimal manualAmount) {
        this.manualAmount = manualAmount;
    }

    public RefundLegStatus getWalletStatus() {
        return walletStatus;
    }

    public void setWalletStatus(RefundLegStatus walletStatus) {
        this.walletStatus = walletStatus;
    }

    public RefundLegStatus getRazorpayStatus() {
        return razorpayStatus;
    }

    public void setRazorpayStatus(RefundLegStatus razorpayStatus) {
        this.razorpayStatus = razorpayStatus;
    }

    public RefundLegStatus getManualStatus() {
        return manualStatus;
    }

    public void setManualStatus(RefundLegStatus manualStatus) {
        this.manualStatus = manualStatus;
    }

    public RefundAllocationStatus getAllocationStatus() {
        return allocationStatus;
    }

    public void setAllocationStatus(RefundAllocationStatus allocationStatus) {
        this.allocationStatus = allocationStatus;
    }

    public User getRequestedBy() {
        return requestedBy;
    }

    public void setRequestedBy(User requestedBy) {
        this.requestedBy = requestedBy;
    }

    public User getApprovedBy() {
        return approvedBy;
    }

    public void setApprovedBy(User approvedBy) {
        this.approvedBy = approvedBy;
    }

    public String getCustomerNote() {
        return customerNote;
    }

    public void setCustomerNote(String customerNote) {
        this.customerNote = customerNote;
    }

    public String getAdminNote() {
        return adminNote;
    }

    public void setAdminNote(String adminNote) {
        this.adminNote = adminNote;
    }

    public String getIdempotencyKey() {
        return idempotencyKey;
    }

    public void setIdempotencyKey(String idempotencyKey) {
        this.idempotencyKey = idempotencyKey;
    }

    public LocalDateTime getProcessedAt() {
        return processedAt;
    }

    public void setProcessedAt(LocalDateTime processedAt) {
        this.processedAt = processedAt;
    }

    public LocalDateTime getFailedAt() {
        return failedAt;
    }

    public void setFailedAt(LocalDateTime failedAt) {
        this.failedAt = failedAt;
    }

    public String getFailureReason() {
        return failureReason;
    }

    public void setFailureReason(String failureReason) {
        this.failureReason = failureReason;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}