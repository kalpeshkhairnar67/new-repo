package com.laviab.backend.exception;

import org.springframework.http.HttpStatus;

/** A business-rule or external-service failure that should be shown to the user with a given HTTP status. */
public class BusinessException extends RuntimeException {

    private final HttpStatus status;

    public BusinessException(String message) {
        this(HttpStatus.BAD_REQUEST, message);
    }

    public BusinessException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}