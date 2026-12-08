package com.laviab.backend.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public class SupportException extends ResponseStatusException {
    public SupportException(HttpStatus status, String reason) {
        super(status, reason);
    }
    public static SupportException notFound(String message) {
        return new SupportException(HttpStatus.NOT_FOUND, message);
    }
    public static SupportException forbidden(String message) {
        return new SupportException(HttpStatus.FORBIDDEN, message);
    }
    public static SupportException badRequest(String message) {
        return new SupportException(HttpStatus.BAD_REQUEST, message);
    }
}
