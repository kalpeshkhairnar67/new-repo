package com.laviab.backend.entity;

import com.laviab.backend.enums.ReturnCondition;
import com.laviab.backend.enums.ReturnResolutionType;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "return_request_items",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_return_request_order_item",
            columnNames = {"return_request_id", "order_item_id"}
        )
    },
    indexes = {
        @Index(
            name = "idx_return_items_order_item",
            columnList = "order_item_id"
        ),
        @Index(
            name = "idx_return_items_status",
            columnList = "item_status"
        )
    }
)
public class ReturnRequestItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "return_request_id", nullable = false)
    private ReturnRequest returnRequest;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_item_id", nullable = false)
    private OrderItem orderItem;

    @Column(name = "requested_quantity", nullable = false)
    private Integer requestedQuantity;

    @Column(name = "approved_quantity", nullable = false)
    private Integer approvedQuantity = 0;

    @Enumerated(EnumType.STRING)
    @Column(name = "resolution_type", nullable = false, length = 20)
    private ReturnResolutionType resolutionType;

    @Column(name = "reason_code", nullable = false, length = 50)
    private String reasonCode;

    @Column(name = "customer_description", length = 1500)
    private String customerDescription;

    @Enumerated(EnumType.STRING)
    @Column(name = "condition_at_request", nullable = false, length = 20)
    private ReturnCondition conditionAtRequest = ReturnCondition.UNKNOWN;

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

    // String is intentional: use the exact status values permitted by V71.
    @Column(name = "item_status", nullable = false, length = 30)
    private String itemStatus = "REQUESTED";

    @Column(name = "admin_note", length = 1000)
    private String adminNote;

    @Column(name = "refund_destination", nullable = false, length = 25)
    private String refundDestination = "ORIGINAL_SOURCE";

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public ReturnRequestItem() {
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

    public ReturnRequest getReturnRequest() {
        return returnRequest;
    }

    public void setReturnRequest(ReturnRequest returnRequest) {
        this.returnRequest = returnRequest;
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

    public ReturnResolutionType getResolutionType() {
        return resolutionType;
    }

    public void setResolutionType(ReturnResolutionType resolutionType) {
        this.resolutionType = resolutionType;
    }

    public String getReasonCode() {
        return reasonCode;
    }

    public void setReasonCode(String reasonCode) {
        this.reasonCode = reasonCode;
    }

    public String getCustomerDescription() {
        return customerDescription;
    }

    public void setCustomerDescription(String customerDescription) {
        this.customerDescription = customerDescription;
    }

    public ReturnCondition getConditionAtRequest() {
        return conditionAtRequest;
    }

    public void setConditionAtRequest(ReturnCondition conditionAtRequest) {
        this.conditionAtRequest = conditionAtRequest;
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

    public String getItemStatus() {
        return itemStatus;
    }

    public void setItemStatus(String itemStatus) {
        this.itemStatus = itemStatus;
    }

    public String getAdminNote() {
        return adminNote;
    }

    public void setAdminNote(String adminNote) {
        this.adminNote = adminNote;
    }

    public String getRefundDestination() {
        return refundDestination;
    }

    public void setRefundDestination(String refundDestination) {
        this.refundDestination = refundDestination;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}