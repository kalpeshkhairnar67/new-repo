package com.laviab.backend.dto.response;

public class CodeSentResponse {

    private String message;
    private String email;
    private String phone;
    /** Only filled when app.verification.demo-mode=true (development). Never enable in production. */
    private String demoCode;

    public CodeSentResponse() {
    }

    public CodeSentResponse(String message, String email, String phone, String demoCode) {
        this.message = message;
        this.email = email;
        this.phone = phone;
        this.demoCode = demoCode;
    }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getDemoCode() { return demoCode; }
    public void setDemoCode(String demoCode) { this.demoCode = demoCode; }
}
