package com.laviab.backend.dto.request;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
public record SendMessageRequest(@NotBlank @Size(max=10000) String body, List<Long> attachmentIds, Boolean internal) {}
