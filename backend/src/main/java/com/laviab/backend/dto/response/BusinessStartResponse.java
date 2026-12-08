package com.laviab.backend.dto.response;

public class BusinessStartResponse {

    private String applicationToken;

    public BusinessStartResponse() {
    }

    public BusinessStartResponse(String applicationToken) {
        this.applicationToken = applicationToken;
    }

    public String getApplicationToken() { return applicationToken; }
    public void setApplicationToken(String applicationToken) { this.applicationToken = applicationToken; }
}
