package com.laviab.backend.entity;

import com.laviab.backend.enums.CancellationRequestStage;
import com.laviab.backend.enums.CancellationRequestStatus;
import com.laviab.backend.enums.CancellationType;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "order_cancellation_requests",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_order_cancellation_idempotency",
            columnNames = "idempotency_key"
        )
    },
    indexes = {
        @Index(name = "idx_cancellation_requests_order",
            columnList = "order_id, created_at"),
        @Index(name = "idx_cancellation_requests_status",
            columnList = "request_status, requested_at"),
        @Index(name = "idx_cancellation_requests_stage",
            columnList = "request_stage, request_status")
    }
)
public class OrderCancellationRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(name = "cancellation_type", nullable = false, length = 20)
    private CancellationType cancellationType;

    @Enumerated(EnumType.STRING)
    @Column(name = "request_stage", nullable = false, length = 30)
    private CancellationRequestStage requestStage =
        CancellationRequestStage.PRE_DISPATCH;

    @Enumerated(EnumType.STRING)
    @Column(name = "request_status", nullable = false, length = 30)
    private CancellationRequestStatus requestStatus =
        CancellationRequestStatus.PENDING;

    @Column(name = "reason_code", nullable = false, length = 50)
    private String reasonCode;

    @Column(name = "customer_reason", length = 1000)
    private String customerReason;

    @Column(
        name = "requested_refund_amount",
        nullable = false,
        precision = 19,
        scale = 2
    )
    private BigDecimal requestedRefundAmount = BigDecimal.ZERO;

    @Column(
        name = "approved_refund_amount",
        nullable = false,
        precision = 19,
        scale = 2
    )
    private BigDecimal approvedRefundAmount = BigDecimal.ZERO;

    @Column(name = "warehouse_note", length = 1000)
    private String warehouseNote;

    @Column(name = "admin_note", length = 1000)
    private String adminNote;

    @Column(name = "requested_at", nullable = false)
    private LocalDateTime requestedAt;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    // V70 does not define a foreign key for reviewed_by.
    @Column(name = "reviewed_by")
    private Long reviewedBy;

    @Column(name = "idempotency_key", nullable = false, length = 64)
    private String idempotencyKey;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public OrderCancellationRequest() {
    }

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();

        if (requestedAt == null) requestedAt = now;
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

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public CancellationType getCancellationType() {
        return cancellationType;
    }

    public void setCancellationType(CancellationType cancellationType) {
        this.cancellationType = cancellationType;
    }

    public CancellationRequestStage getRequestStage() {
        return requestStage;
    }

    public void setRequestStage(CancellationRequestStage requestStage) {
        this.requestStage = requestStage;
    }

    public CancellationRequestStatus getRequestStatus() {
        return requestStatus;
    }

    public void setRequestStatus(CancellationRequestStatus requestStatus) {
        this.requestStatus = requestStatus;
    }

    public String getReasonCode() {
        return reasonCode;
    }

    public void setReasonCode(String reasonCode) {
        this.reasonCode = reasonCode;
    }

    public String getCustomerReason() {
        return customerReason;
    }

    public void setCustomerReason(String customerReason) {
        this.customerReason = customerReason;
    }

    public BigDecimal getRequestedRefundAmount() {
        return requestedRefundAmount;
    }

    public void setRequestedRefundAmount(BigDecimal requestedRefundAmount) {
        this.requestedRefundAmount = requestedRefundAmount;
    }

    public BigDecimal getApprovedRefundAmount() {
        return approvedRefundAmount;
    }

    public void setApprovedRefundAmount(BigDecimal approvedRefundAmount) {
        this.approvedRefundAmount = approvedRefundAmount;
    }

    public String getWarehouseNote() {
        return warehouseNote;
    }

    public void setWarehouseNote(String warehouseNote) {
        this.warehouseNote = warehouseNote;
    }

    public String getAdminNote() {
        return adminNote;
    }

    public void setAdminNote(String adminNote) {
        this.adminNote = adminNote;
    }

    public LocalDateTime getRequestedAt() {
        return requestedAt;
    }

    public void setRequestedAt(LocalDateTime requestedAt) {
        this.requestedAt = requestedAt;
    }

    public LocalDateTime getReviewedAt() {
        return reviewedAt;
    }

    public void setReviewedAt(LocalDateTime reviewedAt) {
        this.reviewedAt = reviewedAt;
    }

    public LocalDateTime getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(LocalDateTime completedAt) {
        this.completedAt = completedAt;
    }

    public Long getReviewedBy() {
        return reviewedBy;
    }

    public void setReviewedBy(Long reviewedBy) {
        this.reviewedBy = reviewedBy;
    }

    public String getIdempotencyKey() {
        return idempotencyKey;
    }

    public void setIdempotencyKey(String idempotencyKey) {
        this.idempotencyKey = idempotencyKey;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}