package com.laviab.backend.entity;

import com.laviab.backend.enums.ReplacementStatus;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(
    name = "replacement_items",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_replacement_items_return_item",
            columnNames = "return_request_item_id"
        )
    },
    indexes = {
        @Index(
            name = "idx_replacement_items_order",
            columnList = "replacement_order_id"
        ),
        @Index(
            name = "idx_replacement_items_status",
            columnList = "replacement_status, created_at"
        )
    }
)
public class ReplacementItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "return_request_item_id", nullable = false)
    private ReturnRequestItem returnRequestItem;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "replacement_product_id", nullable = false)
    private Product replacementProduct;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "replacement_variant_id")
    private ProductVariant replacementVariant;

    @Column(name = "replacement_quantity", nullable = false)
    private Integer replacementQuantity;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "replacement_order_id")
    private Order replacementOrder;

    @Enumerated(EnumType.STRING)
    @Column(name = "replacement_status", nullable = false, length = 30)
    private ReplacementStatus replacementStatus =
        ReplacementStatus.APPROVED;

    @Column(name = "admin_note", length = 1000)
    private String adminNote;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "approved_by")
    private User approvedBy;

    @Column(name = "approved_at")
    private LocalDateTime approvedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public ReplacementItem() {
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

    public ReturnRequestItem getReturnRequestItem() {
        return returnRequestItem;
    }

    public void setReturnRequestItem(ReturnRequestItem returnRequestItem) {
        this.returnRequestItem = returnRequestItem;
    }

    public Product getReplacementProduct() {
        return replacementProduct;
    }

    public void setReplacementProduct(Product replacementProduct) {
        this.replacementProduct = replacementProduct;
    }

    public ProductVariant getReplacementVariant() {
        return replacementVariant;
    }

    public void setReplacementVariant(ProductVariant replacementVariant) {
        this.replacementVariant = replacementVariant;
    }

    public Integer getReplacementQuantity() {
        return replacementQuantity;
    }

    public void setReplacementQuantity(Integer replacementQuantity) {
        this.replacementQuantity = replacementQuantity;
    }

    public Order getReplacementOrder() {
        return replacementOrder;
    }

    public void setReplacementOrder(Order replacementOrder) {
        this.replacementOrder = replacementOrder;
    }

    public ReplacementStatus getReplacementStatus() {
        return replacementStatus;
    }

    public void setReplacementStatus(ReplacementStatus replacementStatus) {
        this.replacementStatus = replacementStatus;
    }

    public String getAdminNote() {
        return adminNote;
    }

    public void setAdminNote(String adminNote) {
        this.adminNote = adminNote;
    }

    public User getApprovedBy() {
        return approvedBy;
    }

    public void setApprovedBy(User approvedBy) {
        this.approvedBy = approvedBy;
    }

    public LocalDateTime getApprovedAt() {
        return approvedAt;
    }

    public void setApprovedAt(LocalDateTime approvedAt) {
        this.approvedAt = approvedAt;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}