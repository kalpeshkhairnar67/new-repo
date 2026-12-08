package com.laviab.backend.entity;

import com.laviab.backend.enums.ReturnCondition;
import com.laviab.backend.enums.ReturnDisposition;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(
    name = "return_inspection_items",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_return_inspection_item",
            columnNames = {"inspection_id", "return_request_item_id"}
        )
    },
    indexes = {
        @Index(
            name = "idx_return_inspection_items_return_item",
            columnList = "return_request_item_id"
        )
    }
)
public class ReturnInspectionItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "inspection_id", nullable = false)
    private ReturnInspection inspection;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "return_request_item_id", nullable = false)
    private ReturnRequestItem returnRequestItem;

    @Column(name = "inspected_quantity", nullable = false)
    private Integer inspectedQuantity;

    @Column(name = "accepted_quantity", nullable = false)
    private Integer acceptedQuantity = 0;

    @Column(name = "rejected_quantity", nullable = false)
    private Integer rejectedQuantity = 0;

    @Enumerated(EnumType.STRING)
    @Column(name = "condition_received", nullable = false, length = 20)
    private ReturnCondition conditionReceived = ReturnCondition.UNKNOWN;

    // V71 allows PENDING in addition to the four disposition values.
    @Enumerated(EnumType.STRING)
    @Column(name = "disposition", nullable = false, length = 25)
    private ReturnDisposition disposition;

    @Column(name = "inspection_note", length = 1000)
    private String inspectionNote;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public ReturnInspectionItem() {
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

    public ReturnInspection getInspection() {
        return inspection;
    }

    public void setInspection(ReturnInspection inspection) {
        this.inspection = inspection;
    }

    public ReturnRequestItem getReturnRequestItem() {
        return returnRequestItem;
    }

    public void setReturnRequestItem(ReturnRequestItem returnRequestItem) {
        this.returnRequestItem = returnRequestItem;
    }

    public Integer getInspectedQuantity() {
        return inspectedQuantity;
    }

    public void setInspectedQuantity(Integer inspectedQuantity) {
        this.inspectedQuantity = inspectedQuantity;
    }

    public Integer getAcceptedQuantity() {
        return acceptedQuantity;
    }

    public void setAcceptedQuantity(Integer acceptedQuantity) {
        this.acceptedQuantity = acceptedQuantity;
    }

    public Integer getRejectedQuantity() {
        return rejectedQuantity;
    }

    public void setRejectedQuantity(Integer rejectedQuantity) {
        this.rejectedQuantity = rejectedQuantity;
    }

    public ReturnCondition getConditionReceived() {
        return conditionReceived;
    }

    public void setConditionReceived(ReturnCondition conditionReceived) {
        this.conditionReceived = conditionReceived;
    }

    public ReturnDisposition getDisposition() {
        return disposition;
    }

    public void setDisposition(ReturnDisposition disposition) {
        this.disposition = disposition;
    }

    public String getInspectionNote() {
        return inspectionNote;
    }

    public void setInspectionNote(String inspectionNote) {
        this.inspectionNote = inspectionNote;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}