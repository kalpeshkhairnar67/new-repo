package com.laviab.backend.entity;
import com.laviab.backend.enums.TicketPriority; import com.laviab.backend.enums.TicketStatus; import jakarta.persistence.*; import java.time.LocalDateTime;
@Entity @Table(name="support_tickets")
public class SupportTicket {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id; @Column(name="ticket_number",nullable=false,length=32,unique=true) private String ticketNumber;
 @Column(name="conversation_id",nullable=false,unique=true) private Long conversationId; @Column(name="customer_id",nullable=false) private Long customerId;
 @Column(nullable=false,length=160) private String title; @Column(length=255) private String subject; @Column(length=80) private String category;
 @Enumerated(EnumType.STRING) @Column(nullable=false,length=16) private TicketPriority priority=TicketPriority.NORMAL;
 @Enumerated(EnumType.STRING) @Column(nullable=false,length=24) private TicketStatus status=TicketStatus.OPEN;
 @Column(name="assigned_agent_id") private Long assignedAgentId;
 @Column(name="created_at",insertable=false,updatable=false) private LocalDateTime createdAt; @Column(name="updated_at",insertable=false,updatable=false) private LocalDateTime updatedAt; @Column(name="resolved_at") private LocalDateTime resolvedAt; @Column(name="closed_at") private LocalDateTime closedAt;
 public Long getId(){return id;} public String getTicketNumber(){return ticketNumber;} public void setTicketNumber(String v){ticketNumber=v;} public Long getConversationId(){return conversationId;} public void setConversationId(Long v){conversationId=v;} public Long getCustomerId(){return customerId;} public void setCustomerId(Long v){customerId=v;}
 public String getTitle(){return title;} public void setTitle(String v){title=v;} public String getSubject(){return subject;} public void setSubject(String v){subject=v;} public String getCategory(){return category;} public void setCategory(String v){category=v;} public TicketPriority getPriority(){return priority;} public void setPriority(TicketPriority v){priority=v;} public TicketStatus getStatus(){return status;} public void setStatus(TicketStatus v){status=v;} public Long getAssignedAgentId(){return assignedAgentId;} public void setAssignedAgentId(Long v){assignedAgentId=v;} public LocalDateTime getCreatedAt(){return createdAt;} public LocalDateTime getUpdatedAt(){return updatedAt;} public LocalDateTime getResolvedAt(){return resolvedAt;} public void setResolvedAt(LocalDateTime v){resolvedAt=v;} public LocalDateTime getClosedAt(){return closedAt;} public void setClosedAt(LocalDateTime v){closedAt=v;}
}
