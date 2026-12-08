package com.laviab.backend.dto.response;

public record SupportConversationResponse(Long id, Long customerId, String title, String subject, String category, String status, String handlingMode, Long assignedAgentId, java.time.LocalDateTime lastMessageAt, java.time.LocalDateTime createdAt) {}
