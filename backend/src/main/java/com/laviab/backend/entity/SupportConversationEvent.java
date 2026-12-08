package com.laviab.backend.entity;
import jakarta.persistence.*; import java.time.LocalDateTime;
@Entity @Table(name="support_conversation_events")
public class SupportConversationEvent {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id; @Column(name="conversation_id",nullable=false) private Long conversationId; @Column(name="actor_id") private Long actorId;
 @Column(name="event_type",nullable=false,length=50) private String eventType; @Column(columnDefinition="json") private String details;
 @Column(name="created_at",insertable=false,updatable=false) private LocalDateTime createdAt;
 public Long getId(){return id;} public Long getConversationId(){return conversationId;} public void setConversationId(Long v){conversationId=v;} public Long getActorId(){return actorId;} public void setActorId(Long v){actorId=v;} public String getEventType(){return eventType;} public void setEventType(String v){eventType=v;} public String getDetails(){return details;} public void setDetails(String v){details=v;} public LocalDateTime getCreatedAt(){return createdAt;}
}
