package com.laviab.backend.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "event_registrations",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_event_registration_no", columnNames = "registration_no"),
                @UniqueConstraint(name = "uk_event_registration_razorpay_order", columnNames = "razorpay_order_id"),
                @UniqueConstraint(name = "uk_event_registration_razorpay_payment", columnNames = "razorpay_payment_id")
        },
        indexes = {
                @Index(name = "idx_event_registrations_event", columnList = "event_id"),
                @Index(name = "idx_event_registrations_user", columnList = "user_id"),
                @Index(name = "idx_event_registrations_status", columnList = "registration_status"),
                @Index(name = "idx_event_registrations_payment_status", columnList = "payment_status")
        })
public class EventRegistration {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "registration_no", nullable = false, length = 40)
    private String registrationNo;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "event_id", nullable = false)
    private Event event;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "participant_name", nullable = false, length = 150)
    private String participantName;

    @Column(name = "participant_email", nullable = false, length = 254)
    private String participantEmail;

    @Column(name = "participant_phone", nullable = false, length = 30)
    private String participantPhone;

    @Column(name = "participation_role", nullable = false, length = 80)
    private String participationRole = "Participant";

    @Column(name = "participant_count", nullable = false)
    private Integer participantCount = 1;

    @Column(name = "terms_accepted", nullable = false)
    private boolean termsAccepted;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amount = BigDecimal.ZERO;

    @Column(nullable = false, length = 3)
    private String currency = "INR";

    @Column(name = "wallet_amount_used", nullable = false, precision = 10, scale = 2)
    private BigDecimal walletAmountUsed = BigDecimal.ZERO;

    @Column(name = "razorpay_amount", nullable = false, precision = 10, scale = 2)
    private BigDecimal razorpayAmount = BigDecimal.ZERO;

    @Column(name = "payment_method", nullable = false, length = 30)
    private String paymentMethod = "PENDING";

    @Column(name = "payment_status", nullable = false, length = 30)
    private String paymentStatus = "PENDING";

    @Column(name = "wallet_transaction_reference", length = 50)
    private String walletTransactionReference;

    @Column(name = "razorpay_order_id", unique = true, length = 100)
    private String razorpayOrderId;

    @Column(name = "razorpay_payment_id", unique = true, length = 100)
    private String razorpayPaymentId;

    @Column(name = "registration_status", nullable = false, length = 30)
    private String registrationStatus = "PENDING_PAYMENT";

    @Column(name = "customer_note", columnDefinition = "TEXT")
    private String customerNote;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
        if (amount == null) amount = BigDecimal.ZERO;
        if (walletAmountUsed == null) walletAmountUsed = BigDecimal.ZERO;
        if (razorpayAmount == null) razorpayAmount = BigDecimal.ZERO;
        if (currency == null || currency.isBlank()) currency = "INR";
        if (paymentMethod == null || paymentMethod.isBlank()) paymentMethod = "PENDING";
        if (paymentStatus == null || paymentStatus.isBlank()) paymentStatus = "PENDING";
        if (registrationStatus == null || registrationStatus.isBlank()) registrationStatus = "PENDING_PAYMENT";
        if (participationRole == null || participationRole.isBlank()) participationRole = "Participant";
        if (participantCount == null) participantCount = 1;
    }

    @PreUpdate
    protected void onUpdate() { updatedAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public String getRegistrationNo() { return registrationNo; }
    public void setRegistrationNo(String value) { registrationNo = value; }
    public Event getEvent() { return event; }
    public void setEvent(Event value) { event = value; }
    public User getUser() { return user; }
    public void setUser(User value) { user = value; }
    public String getParticipantName() { return participantName; }
    public void setParticipantName(String value) { participantName = value; }
    public String getParticipantEmail() { return participantEmail; }
    public void setParticipantEmail(String value) { participantEmail = value; }
    public String getParticipantPhone() { return participantPhone; }
    public void setParticipantPhone(String value) { participantPhone = value; }
    public String getParticipationRole() { return participationRole; }
    public void setParticipationRole(String value) { participationRole = value; }
    public Integer getParticipantCount() { return participantCount; }
    public void setParticipantCount(Integer value) { participantCount = value; }
    public boolean isTermsAccepted() { return termsAccepted; }
    public void setTermsAccepted(boolean value) { termsAccepted = value; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal value) { amount = value; }
    public String getCurrency() { return currency; }
    public void setCurrency(String value) { currency = value; }
    public BigDecimal getWalletAmountUsed() { return walletAmountUsed; }
    public void setWalletAmountUsed(BigDecimal value) { walletAmountUsed = value; }
    public BigDecimal getRazorpayAmount() { return razorpayAmount; }
    public void setRazorpayAmount(BigDecimal value) { razorpayAmount = value; }
    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String value) { paymentMethod = value; }
    public String getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(String value) { paymentStatus = value; }
    public String getWalletTransactionReference() { return walletTransactionReference; }
    public void setWalletTransactionReference(String value) { walletTransactionReference = value; }
    public String getRazorpayOrderId() { return razorpayOrderId; }
    public void setRazorpayOrderId(String value) { razorpayOrderId = value; }
    public String getRazorpayPaymentId() { return razorpayPaymentId; }
    public void setRazorpayPaymentId(String value) { razorpayPaymentId = value; }
    public String getRegistrationStatus() { return registrationStatus; }
    public void setRegistrationStatus(String value) { registrationStatus = value; }
    public String getCustomerNote() { return customerNote; }
    public void setCustomerNote(String value) { customerNote = value; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
