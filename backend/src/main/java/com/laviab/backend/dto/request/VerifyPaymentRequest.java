package com.laviab.backend.dto.request;

import jakarta.validation.constraints.NotBlank;

public class VerifyPaymentRequest {
    @NotBlank private String razorpayOrderId;
    @NotBlank private String razorpayPaymentId;
    @NotBlank private String razorpaySignature;
    public String getRazorpayOrderId() { return razorpayOrderId; }
    public void setRazorpayOrderId(String value) { razorpayOrderId = value; }
    public String getRazorpayPaymentId() { return razorpayPaymentId; }
    public void setRazorpayPaymentId(String value) { razorpayPaymentId = value; }
    public String getRazorpaySignature() { return razorpaySignature; }
    public void setRazorpaySignature(String value) { razorpaySignature = value; }
}
