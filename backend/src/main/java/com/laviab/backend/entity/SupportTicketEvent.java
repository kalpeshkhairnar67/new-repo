package com.laviab.backend.entity;
import jakarta.persistence.*; import java.time.LocalDateTime;
@Entity @Table(name="support_ticket_events")
public class SupportTicketEvent {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id; @Column(name="ticket_id",nullable=false) private Long ticketId; @Column(name="actor_id") private Long actorId;
 @Column(name="event_type",nullable=false,length=50) private String eventType; @Column(name="old_value",length=255) private String oldValue; @Column(name="new_value",length=255) private String newValue; @Column(length=1000) private String note;
 @Column(name="created_at",insertable=false,updatable=false) private LocalDateTime createdAt;
 public Long getId(){return id;} public Long getTicketId(){return ticketId;} public void setTicketId(Long v){ticketId=v;} public Long getActorId(){return actorId;} public void setActorId(Long v){actorId=v;} public String getEventType(){return eventType;} public void setEventType(String v){eventType=v;} public String getOldValue(){return oldValue;} public void setOldValue(String v){oldValue=v;} public String getNewValue(){return newValue;} public void setNewValue(String v){newValue=v;} public String getNote(){return note;} public void setNote(String v){note=v;} public LocalDateTime getCreatedAt(){return createdAt;}
}
