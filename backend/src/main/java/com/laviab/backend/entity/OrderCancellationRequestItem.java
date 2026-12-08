package com.laviab.backend.entity;

import com.laviab.backend.enums.CancellationItemStatus;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "order_cancellation_request_items",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_cancellation_request_order_item",
            columnNames = {"cancellation_request_id", "order_item_id"}
        )
    },
    indexes = {
        @Index(
            name = "idx_cancellation_items_order_item",
            columnList = "order_item_id"
        )
    }
)
public class OrderCancellationRequestItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cancellation_request_id", nullable = false)
    private OrderCancellationRequest cancellationRequest;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_item_id", nullable = false)
    private OrderItem orderItem;

    @Column(name = "requested_quantity", nullable = false)
    private Integer requestedQuantity;

    @Column(name = "approved_quantity", nullable = false)
    private Integer approvedQuantity = 0;

    @Column(
        name = "unit_net_paid_amount",
        nullable = false,
        precision = 19,
        scale = 2
    )
    private BigDecimal unitNetPaidAmount = BigDecimal.ZERO;

    @Column(
        name = "approved_refund_amount",
        nullable = false,
        precision = 19,
        scale = 2
    )
    private BigDecimal approvedRefundAmount = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(name = "item_status", nullable = false, length = 25)
    private CancellationItemStatus itemStatus =
        CancellationItemStatus.PENDING;

    @Column(name = "admin_note", length = 1000)
    private String adminNote;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public OrderCancellationRequestItem() {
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

    public OrderCancellationRequest getCancellationRequest() {
        return cancellationRequest;
    }

    public void setCancellationRequest(
            OrderCancellationRequest cancellationRequest) {
        this.cancellationRequest = cancellationRequest;
    }

    public OrderItem getOrderItem() {
        return orderItem;
    }

    public void setOrderItem(OrderItem orderItem) {
        this.orderItem = orderItem;
    }

    public Integer getRequestedQuantity() {
        return requestedQuantity;
    }

    public void setRequestedQuantity(Integer requestedQuantity) {
        this.requestedQuantity = requestedQuantity;
    }

    public Integer getApprovedQuantity() {
        return approvedQuantity;
    }

    public void setApprovedQuantity(Integer approvedQuantity) {
        this.approvedQuantity = approvedQuantity;
    }

    public BigDecimal getUnitNetPaidAmount() {
        return unitNetPaidAmount;
    }

    public void setUnitNetPaidAmount(BigDecimal unitNetPaidAmount) {
        this.unitNetPaidAmount = unitNetPaidAmount;
    }

    public BigDecimal getApprovedRefundAmount() {
        return approvedRefundAmount;
    }

    public void setApprovedRefundAmount(BigDecimal approvedRefundAmount) {
        this.approvedRefundAmount = approvedRefundAmount;
    }

    public CancellationItemStatus getItemStatus() {
        return itemStatus;
    }

    public void setItemStatus(CancellationItemStatus itemStatus) {
        this.itemStatus = itemStatus;
    }

    public String getAdminNote() {
        return adminNote;
    }

    public void setAdminNote(String adminNote) {
        this.adminNote = adminNote;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}