package com.laviab.backend.dto.request;
import jakarta.validation.constraints.NotBlank;
public record UpdateTicketPriorityRequest(@NotBlank String priority, String note) {}
