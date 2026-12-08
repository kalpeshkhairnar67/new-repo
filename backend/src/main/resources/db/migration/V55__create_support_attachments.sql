CREATE TABLE support_attachments (
    id BIGINT NOT NULL AUTO_INCREMENT,
    conversation_id BIGINT NOT NULL,
    message_id BIGINT NULL,
    uploaded_by BIGINT NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    storage_key VARCHAR(255) NOT NULL,
    content_type VARCHAR(120) NOT NULL,
    size_bytes BIGINT NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_support_attachments_conversation FOREIGN KEY (conversation_id) REFERENCES support_conversations(id) ON DELETE CASCADE,
    CONSTRAINT fk_support_attachments_message FOREIGN KEY (message_id) REFERENCES support_conversation_messages(id) ON DELETE SET NULL,
    CONSTRAINT fk_support_attachments_uploader FOREIGN KEY (uploaded_by) REFERENCES users(id),
    CONSTRAINT uk_support_attachments_storage_key UNIQUE (storage_key),
    INDEX idx_support_attachments_conversation (conversation_id, created_at)
) ENGINE=InnoDB;
