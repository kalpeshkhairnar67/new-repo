package com.laviab.backend.dto.response;

public record BusinessResumeResponse(
        String status,
        String email,
        boolean documentsUploaded,
        boolean otpExpired
) {}