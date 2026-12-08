package com.laviab.backend.dto.response;

public record SupportTicketResponse(Long id, String ticketNumber, Long conversationId, Long customerId, String title, String subject, String category, String priority, String status, Long assignedAgentId, java.time.LocalDateTime createdAt, java.time.LocalDateTime updatedAt) {}
