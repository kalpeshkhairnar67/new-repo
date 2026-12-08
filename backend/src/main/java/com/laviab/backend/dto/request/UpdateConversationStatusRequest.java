package com.laviab.backend.dto.request;
import jakarta.validation.constraints.NotBlank;
public record UpdateConversationStatusRequest(@NotBlank String status, String note) {}
