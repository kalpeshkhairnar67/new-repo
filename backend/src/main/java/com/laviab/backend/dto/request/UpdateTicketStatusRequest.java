package com.laviab.backend.dto.request;
import jakarta.validation.constraints.NotBlank;
public record UpdateTicketStatusRequest(@NotBlank String status, String note) {}
