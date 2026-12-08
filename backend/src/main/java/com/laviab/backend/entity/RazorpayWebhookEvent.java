package com.laviab.backend.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "razorpay_webhook_events",
    uniqueConstraints = {
        @UniqueConstraint(name = "uk_razorpay_webhook_event_key", columnNames = "event_key"),
        @UniqueConstraint(name = "uk_razorpay_webhook_provider_id", columnNames = "razorpay_event_id")
    }
)
public class RazorpayWebhookEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "event_key", nullable = false, length = 128)
    private String eventKey;

    @Column(name = "razorpay_event_id", length = 100, unique = true)
    private String razorpayEventId;

    @Column(name = "event_type", nullable = false, length = 100)
    private String eventType;

    @Column(name = "payload_sha256", nullable = false, length = 64)
    private String payloadSha256;

    @Column(name = "processing_status", nullable = false, length = 20)
    private String processingStatus = "RECEIVED";

    @Column(name = "failure_reason", length = 500)
    private String failureReason;

    @Column(name = "received_at", nullable = false)
    private LocalDateTime receivedAt;

    @Column(name = "processed_at")
    private LocalDateTime processedAt;

    @PrePersist
    void onCreate() {
        if (receivedAt == null) {
            receivedAt = LocalDateTime.now();
        }
    }

    public Long getId() { return id; }

    public String getEventKey() { return eventKey; }
    public void setEventKey(String value) { eventKey = value; }

    public String getRazorpayEventId() { return razorpayEventId; }
    public void setRazorpayEventId(String value) { razorpayEventId = value; }

    public String getEventType() { return eventType; }
    public void setEventType(String value) { eventType = value; }

    public String getPayloadSha256() { return payloadSha256; }
    public void setPayloadSha256(String value) { payloadSha256 = value; }

    public String getProcessingStatus() { return processingStatus; }
    public void setProcessingStatus(String value) { processingStatus = value; }

    public String getFailureReason() { return failureReason; }
    public void setFailureReason(String value) { failureReason = value; }

    public LocalDateTime getReceivedAt() { return receivedAt; }

    public LocalDateTime getProcessedAt() { return processedAt; }
    public void setProcessedAt(LocalDateTime value) { processedAt = value; }
}