package com.laviab.backend.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.LocalDateTime;

@Entity
@Table(name = "service_registrations",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_service_registration_no", columnNames = "registration_no"),
                @UniqueConstraint(name = "uk_service_registration_razorpay_order", columnNames = "razorpay_order_id"),
                @UniqueConstraint(name = "uk_service_registration_razorpay_payment", columnNames = "razorpay_payment_id")
        },
        indexes = {
                @Index(name = "idx_service_registrations_service", columnList = "service_id"),
                @Index(name = "idx_service_registrations_user", columnList = "user_id"),
                @Index(name = "idx_service_registrations_status", columnList = "registration_status"),
                @Index(name = "idx_service_registrations_payment_status", columnList = "payment_status"),
                @Index(name = "idx_service_registrations_service_date", columnList = "service_date")
        })
public class ServiceRegistration {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "registration_no", nullable = false, length = 40)
    private String registrationNo;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "service_id", nullable = false)
    private Service service;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "customer_name", nullable = false, length = 150)
    private String customerName;

    @Column(name = "customer_email", nullable = false, length = 254)
    private String customerEmail;

    @Column(name = "customer_phone", nullable = false, length = 30)
    private String customerPhone;

    @Column(name = "service_date", nullable = false)
    private LocalDate serviceDate;

    @Column(name = "service_time")
    private LocalTime serviceTime;

    @Column(nullable = false)
    private Integer quantity = 1;

    @Column(name = "service_duration")
    private Integer serviceDuration;

    @Column(name = "customer_note", columnDefinition = "TEXT")
    private String customerNote;

    @Column(name = "unit_price", nullable = false, precision = 10, scale = 2)
    private BigDecimal unitPrice;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amount;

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

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
        if (quantity == null) quantity = 1;
        if (currency == null || currency.isBlank()) currency = "INR";
        if (walletAmountUsed == null) walletAmountUsed = BigDecimal.ZERO;
        if (razorpayAmount == null) razorpayAmount = BigDecimal.ZERO;
        if (paymentMethod == null || paymentMethod.isBlank()) paymentMethod = "PENDING";
        if (paymentStatus == null || paymentStatus.isBlank()) paymentStatus = "PENDING";
        if (registrationStatus == null || registrationStatus.isBlank()) registrationStatus = "PENDING_PAYMENT";
    }

    @PreUpdate
    protected void onUpdate() { updatedAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public String getRegistrationNo() { return registrationNo; }
    public void setRegistrationNo(String value) { registrationNo = value; }
    public Service getService() { return service; }
    public void setService(Service value) { service = value; }
    public User getUser() { return user; }
    public void setUser(User value) { user = value; }
    public String getCustomerName() { return customerName; }
    public void setCustomerName(String value) { customerName = value; }
    public String getCustomerEmail() { return customerEmail; }
    public void setCustomerEmail(String value) { customerEmail = value; }
    public String getCustomerPhone() { return customerPhone; }
    public void setCustomerPhone(String value) { customerPhone = value; }
    public LocalDate getServiceDate() { return serviceDate; }
    public void setServiceDate(LocalDate value) { serviceDate = value; }
    public LocalTime getServiceTime() { return serviceTime; }
    public void setServiceTime(LocalTime value) { serviceTime = value; }
    public Integer getQuantity() { return quantity; }
    public void setQuantity(Integer value) { quantity = value; }
    public Integer getServiceDuration() { return serviceDuration; }
    public void setServiceDuration(Integer value) { serviceDuration = value; }
    public String getCustomerNote() { return customerNote; }
    public void setCustomerNote(String value) { customerNote = value; }
    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal value) { unitPrice = value; }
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
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
