package com.laviab.backend.entity;

import com.laviab.backend.enums.DeliveryProviderType;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(
    name = "replacement_shipments",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_replacement_shipments_order",
            columnNames = "replacement_order_id"
        )
    },
    indexes = {
        @Index(
            name = "idx_replacement_shipments_status",
            columnList = "shipment_status, created_at"
        ),
        @Index(
            name = "idx_replacement_shipments_tracking",
            columnList = "provider_type, tracking_number"
        ),
        @Index(
            name = "idx_replacement_shipments_awb",
            columnList = "shipping_awb"
        )
    }
)
public class ReplacementShipment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "replacement_order_id", nullable = false)
    private Order replacementOrder;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "return_request_id", nullable = false)
    private ReturnRequest returnRequest;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "return_pickup_id")
    private ReturnPickup returnPickup;

    @Enumerated(EnumType.STRING)
    @Column(name = "provider_type", nullable = false, length = 20)
    private DeliveryProviderType providerType =
        DeliveryProviderType.INTERNAL;

    @Column(name = "provider_name", length = 150)
    private String providerName;

    @Column(name = "tracking_number", length = 150)
    private String trackingNumber;

    @Column(name = "shipping_awb", length = 100)
    private String shippingAwb;

    // Exact V73 shipment statuses are stored as String.
    @Column(name = "shipment_status", nullable = false, length = 30)
    private String shipmentStatus = "CREATED";

    @Column(name = "dispatched_at")
    private LocalDateTime dispatchedAt;

    @Column(name = "delivered_at")
    private LocalDateTime deliveredAt;

    @Column(name = "failed_at")
    private LocalDateTime failedAt;

    @Column(name = "failure_reason", length = 1000)
    private String failureReason;

    @Column(name = "provider_response", columnDefinition = "json")
    private String providerResponse;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public ReplacementShipment() {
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

    public Order getReplacementOrder() {
        return replacementOrder;
    }

    public void setReplacementOrder(Order replacementOrder) {
        this.replacementOrder = replacementOrder;
    }

    public ReturnRequest getReturnRequest() {
        return returnRequest;
    }

    public void setReturnRequest(ReturnRequest returnRequest) {
        this.returnRequest = returnRequest;
    }

    public ReturnPickup getReturnPickup() {
        return returnPickup;
    }

    public void setReturnPickup(ReturnPickup returnPickup) {
        this.returnPickup = returnPickup;
    }

    public DeliveryProviderType getProviderType() {
        return providerType;
    }

    public void setProviderType(DeliveryProviderType providerType) {
        this.providerType = providerType;
    }

    public String getProviderName() {
        return providerName;
    }

    public void setProviderName(String providerName) {
        this.providerName = providerName;
    }

    public String getTrackingNumber() {
        return trackingNumber;
    }

    public void setTrackingNumber(String trackingNumber) {
        this.trackingNumber = trackingNumber;
    }

    public String getShippingAwb() {
        return shippingAwb;
    }

    public void setShippingAwb(String shippingAwb) {
        this.shippingAwb = shippingAwb;
    }

    public String getShipmentStatus() {
        return shipmentStatus;
    }

    public void setShipmentStatus(String shipmentStatus) {
        this.shipmentStatus = shipmentStatus;
    }

    public LocalDateTime getDispatchedAt() {
        return dispatchedAt;
    }

    public void setDispatchedAt(LocalDateTime dispatchedAt) {
        this.dispatchedAt = dispatchedAt;
    }

    public LocalDateTime getDeliveredAt() {
        return deliveredAt;
    }

    public void setDeliveredAt(LocalDateTime deliveredAt) {
        this.deliveredAt = deliveredAt;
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

    public String getProviderResponse() {
        return providerResponse;
    }

    public void setProviderResponse(String providerResponse) {
        this.providerResponse = providerResponse;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}