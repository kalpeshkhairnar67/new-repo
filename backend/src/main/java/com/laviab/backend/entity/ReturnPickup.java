package com.laviab.backend.entity;

import com.laviab.backend.enums.DeliveryProviderType;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(
    name = "return_pickups",
    indexes = {
        @Index(
            name = "idx_return_pickups_request",
            columnList = "return_request_id"
        ),
        @Index(
            name = "idx_return_pickups_status",
            columnList = "pickup_status, scheduled_at"
        ),
        @Index(
            name = "idx_return_pickups_tracking",
            columnList = "provider_type, tracking_number"
        )
    }
)
public class ReturnPickup {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "return_request_id", nullable = false)
    private ReturnRequest returnRequest;

    @Enumerated(EnumType.STRING)
    @Column(name = "provider_type", nullable = false, length = 20)
    private DeliveryProviderType providerType =
        DeliveryProviderType.INTERNAL;

    @Column(name = "provider_name", length = 150)
    private String providerName;

    // Retained as a nullable database reference only.
    // No rider-management relationship or workflow is introduced.
    @Column(name = "rider_id")
    private Long riderId;

    @Column(name = "tracking_number", length = 150)
    private String trackingNumber;

    @Column(name = "shipping_awb", length = 100)
    private String shippingAwb;

    // Matches the exact pickup statuses permitted by V71.
    @Column(name = "pickup_status", nullable = false, length = 25)
    private String pickupStatus = "SCHEDULED";

    @Column(name = "scheduled_at")
    private LocalDateTime scheduledAt;

    @Column(name = "assigned_at")
    private LocalDateTime assignedAt;

    @Column(name = "picked_up_at")
    private LocalDateTime pickedUpAt;

    @Column(name = "received_at")
    private LocalDateTime receivedAt;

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

    public ReturnPickup() {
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

    public Long getRiderId() {
        return riderId;
    }

    public void setRiderId(Long riderId) {
        this.riderId = riderId;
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

    public String getPickupStatus() {
        return pickupStatus;
    }

    public void setPickupStatus(String pickupStatus) {
        this.pickupStatus = pickupStatus;
    }

    public LocalDateTime getScheduledAt() {
        return scheduledAt;
    }

    public void setScheduledAt(LocalDateTime scheduledAt) {
        this.scheduledAt = scheduledAt;
    }

    public LocalDateTime getAssignedAt() {
        return assignedAt;
    }

    public void setAssignedAt(LocalDateTime assignedAt) {
        this.assignedAt = assignedAt;
    }

    public LocalDateTime getPickedUpAt() {
        return pickedUpAt;
    }

    public void setPickedUpAt(LocalDateTime pickedUpAt) {
        this.pickedUpAt = pickedUpAt;
    }

    public LocalDateTime getReceivedAt() {
        return receivedAt;
    }

    public void setReceivedAt(LocalDateTime receivedAt) {
        this.receivedAt = receivedAt;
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