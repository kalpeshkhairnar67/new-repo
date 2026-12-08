package com.laviab.backend.dto.request;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
public record CreateConversationRequest(
 @NotBlank @Size(max=160) String title,
 @Size(max=255) String subject,
 @Size(max=80) String category,
 @Size(max=50) String relatedType,
 Long relatedId,
 @NotBlank @Size(max=10000) String firstMessage) {}
