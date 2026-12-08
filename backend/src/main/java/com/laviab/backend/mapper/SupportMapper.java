package com.laviab.backend.mapper;

import com.laviab.backend.entity.*;
import com.laviab.backend.dto.response.*;
import org.springframework.stereotype.Component;

@Component
public class SupportMapper {
 public SupportConversationResponse toResponse(SupportConversation e) { return new SupportConversationResponse(e.getId(),e.getCustomerId(),e.getTitle(),e.getSubject(),e.getCategory(),e.getStatus()==null?null:e.getStatus().name(),e.getHandlingMode()==null?null:e.getHandlingMode().name(),e.getAssignedAgentId(),e.getLastMessageAt(),e.getCreatedAt()); }
 public SupportMessageResponse toResponse(SupportConversationMessage e) { return new SupportMessageResponse(e.getId(),e.getConversationId(),e.getSenderId(),e.getSenderType()==null?null:e.getSenderType().name(),e.getMessageType()==null?null:e.getMessageType().name(),e.getBody(),e.getCreatedAt()); }
 public SupportTicketResponse toResponse(SupportTicket e) { return new SupportTicketResponse(e.getId(),e.getTicketNumber(),e.getConversationId(),e.getCustomerId(),e.getTitle(),e.getSubject(),e.getCategory(),e.getPriority()==null?null:e.getPriority().name(),e.getStatus()==null?null:e.getStatus().name(),e.getAssignedAgentId(),e.getCreatedAt(),e.getUpdatedAt()); }
 public SupportAttachmentResponse toResponse(SupportAttachment e) { return new SupportAttachmentResponse(e.getId(),e.getConversationId(),e.getMessageId(),e.getOriginalFilename(),e.getContentType(),e.getSizeBytes(),e.getCreatedAt()); }
}
