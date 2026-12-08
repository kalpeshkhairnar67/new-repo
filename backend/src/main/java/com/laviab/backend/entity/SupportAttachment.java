package com.laviab.backend.entity;
import jakarta.persistence.*; import java.time.LocalDateTime;
@Entity @Table(name="support_attachments")
public class SupportAttachment {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id; @Column(name="conversation_id",nullable=false) private Long conversationId; @Column(name="message_id") private Long messageId; @Column(name="uploaded_by",nullable=false) private Long uploadedBy;
 @Column(name="original_filename",nullable=false,length=255) private String originalFilename; @Column(name="storage_key",nullable=false,length=255,unique=true) private String storageKey; @Column(name="content_type",nullable=false,length=120) private String contentType; @Column(name="size_bytes",nullable=false) private Long sizeBytes;
 @Column(name="created_at",insertable=false,updatable=false) private LocalDateTime createdAt;
 public Long getId(){return id;} public Long getConversationId(){return conversationId;} public void setConversationId(Long v){conversationId=v;} public Long getMessageId(){return messageId;} public void setMessageId(Long v){messageId=v;} public Long getUploadedBy(){return uploadedBy;} public void setUploadedBy(Long v){uploadedBy=v;} public String getOriginalFilename(){return originalFilename;} public void setOriginalFilename(String v){originalFilename=v;} public String getStorageKey(){return storageKey;} public void setStorageKey(String v){storageKey=v;} public String getContentType(){return contentType;} public void setContentType(String v){contentType=v;} public Long getSizeBytes(){return sizeBytes;} public void setSizeBytes(Long v){sizeBytes=v;} public LocalDateTime getCreatedAt(){return createdAt;}
}
