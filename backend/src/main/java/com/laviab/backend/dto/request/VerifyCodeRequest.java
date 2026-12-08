package com.laviab.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public class VerifyCodeRequest {

    @NotBlank(message = "Verification code is required")
    @Pattern(regexp = "^\\d{6}$", message = "Enter the 6-digit code")
    private String code;

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
}
