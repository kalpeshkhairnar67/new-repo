package com.laviab.backend.entity;
import com.laviab.backend.enums.MessageType; import com.laviab.backend.enums.SenderType; import jakarta.persistence.*; import java.time.LocalDateTime;
@Entity @Table(name="support_conversation_messages")
public class SupportConversationMessage {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @Column(name="conversation_id",nullable=false) private Long conversationId; @Column(name="sender_id") private Long senderId;
 @Enumerated(EnumType.STRING) @Column(name="sender_type",nullable=false,length=16) private SenderType senderType;
 @Enumerated(EnumType.STRING) @Column(name="message_type",nullable=false,length=16) private MessageType messageType=MessageType.TEXT;
 @Column(nullable=false,columnDefinition="TEXT") private String body; @Column(name="is_internal",nullable=false) private boolean internal;
 @Column(name="created_at",insertable=false,updatable=false) private LocalDateTime createdAt;
 public Long getId(){return id;} public Long getConversationId(){return conversationId;} public void setConversationId(Long v){conversationId=v;} public Long getSenderId(){return senderId;} public void setSenderId(Long v){senderId=v;}
 public SenderType getSenderType(){return senderType;} public void setSenderType(SenderType v){senderType=v;} public MessageType getMessageType(){return messageType;} public void setMessageType(MessageType v){messageType=v;} public String getBody(){return body;} public void setBody(String v){body=v;} public boolean isInternal(){return internal;} public void setInternal(boolean v){internal=v;} public LocalDateTime getCreatedAt(){return createdAt;}
}
