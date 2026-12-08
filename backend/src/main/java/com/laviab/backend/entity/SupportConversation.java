package com.laviab.backend.entity;

import com.laviab.backend.enums.ConversationStatus;
import com.laviab.backend.enums.HandlingMode;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity @Table(name="support_conversations")
public class SupportConversation {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @Column(name="customer_id",nullable=false) private Long customerId;
 @Column(nullable=false,length=160) private String title;
 @Column(length=255) private String subject;
 @Column(length=80) private String category;
 @Column(name="related_type",length=50) private String relatedType;
 @Column(name="related_id") private Long relatedId;
 @Enumerated(EnumType.STRING) @Column(nullable=false,length=32) private ConversationStatus status=ConversationStatus.BOT_ACTIVE;
 @Enumerated(EnumType.STRING) @Column(name="handling_mode",nullable=false,length=16) private HandlingMode handlingMode=HandlingMode.BOT;
 @Column(name="assigned_agent_id") private Long assignedAgentId;
 @Column(name="last_message_at") private LocalDateTime lastMessageAt;
 @Column(name="created_at",insertable=false,updatable=false) private LocalDateTime createdAt;
 @Column(name="updated_at",insertable=false,updatable=false) private LocalDateTime updatedAt;
 @Column(name="closed_at") private LocalDateTime closedAt;
 public Long getId(){return id;} public Long getCustomerId(){return customerId;} public void setCustomerId(Long v){customerId=v;}
 public String getTitle(){return title;} public void setTitle(String v){title=v;} public String getSubject(){return subject;} public void setSubject(String v){subject=v;}
 public String getCategory(){return category;} public void setCategory(String v){category=v;} public String getRelatedType(){return relatedType;} public void setRelatedType(String v){relatedType=v;}
 public Long getRelatedId(){return relatedId;} public void setRelatedId(Long v){relatedId=v;} public ConversationStatus getStatus(){return status;} public void setStatus(ConversationStatus v){status=v;}
 public HandlingMode getHandlingMode(){return handlingMode;} public void setHandlingMode(HandlingMode v){handlingMode=v;} public Long getAssignedAgentId(){return assignedAgentId;} public void setAssignedAgentId(Long v){assignedAgentId=v;}
 public LocalDateTime getLastMessageAt(){return lastMessageAt;} public void setLastMessageAt(LocalDateTime v){lastMessageAt=v;} public LocalDateTime getCreatedAt(){return createdAt;} public LocalDateTime getUpdatedAt(){return updatedAt;} public LocalDateTime getClosedAt(){return closedAt;} public void setClosedAt(LocalDateTime v){closedAt=v;}
}
