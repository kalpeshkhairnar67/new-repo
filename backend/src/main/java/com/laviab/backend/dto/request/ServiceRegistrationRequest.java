package com.laviab.backend.dto.request;

import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.time.LocalTime;
import java.math.BigDecimal;

public class ServiceRegistrationRequest {
    @NotNull private Long serviceId;
    @NotBlank @Size(max=150) private String customerName;
    @NotBlank @Email @Size(max=254) private String customerEmail;
    @NotBlank @Size(max=30) private String customerPhone;
    @NotNull @FutureOrPresent private LocalDate serviceDate;
    private LocalTime serviceTime;
    @NotNull @Min(1) @Max(20) private Integer quantity=1;
    @Size(max=2000) private String customerNote;
    @NotBlank private String paymentMethod="RAZORPAY";
    @DecimalMin("0.00") private BigDecimal walletAmount;
    public Long getServiceId(){return serviceId;} public void setServiceId(Long v){serviceId=v;}
    public String getCustomerName(){return customerName;} public void setCustomerName(String v){customerName=v;}
    public String getCustomerEmail(){return customerEmail;} public void setCustomerEmail(String v){customerEmail=v;}
    public String getCustomerPhone(){return customerPhone;} public void setCustomerPhone(String v){customerPhone=v;}
    public LocalDate getServiceDate(){return serviceDate;} public void setServiceDate(LocalDate v){serviceDate=v;}
    public LocalTime getServiceTime(){return serviceTime;} public void setServiceTime(LocalTime v){serviceTime=v;}
    public Integer getQuantity(){return quantity;} public void setQuantity(Integer v){quantity=v;}
    public String getCustomerNote(){return customerNote;} public void setCustomerNote(String v){customerNote=v;}
    public String getPaymentMethod(){return paymentMethod;} public void setPaymentMethod(String v){paymentMethod=v;}
    public BigDecimal getWalletAmount(){return walletAmount;} public void setWalletAmount(BigDecimal v){walletAmount=v;}
}
