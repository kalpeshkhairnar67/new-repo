package com.laviab.backend.dto.response;

public record SupportAttachmentResponse(Long id, Long conversationId, Long messageId, String originalFilename, String contentType, Long sizeBytes, java.time.LocalDateTime createdAt) {}
