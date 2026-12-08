package com.laviab.backend.dto.response;

public record SupportMessageResponse(Long id, Long conversationId, Long senderId, String senderType, String messageType, String body, java.time.LocalDateTime createdAt) {}
