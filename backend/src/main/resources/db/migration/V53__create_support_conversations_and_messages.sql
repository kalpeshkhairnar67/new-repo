CREATE TABLE support_conversations (
    id BIGINT NOT NULL AUTO_INCREMENT,
    customer_id BIGINT NOT NULL,
    title VARCHAR(160) NOT NULL,
    subject VARCHAR(255) NULL,
    category VARCHAR(80) NULL,
    related_type VARCHAR(50) NULL,
    related_id BIGINT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'BOT_ACTIVE',
    handling_mode VARCHAR(16) NOT NULL DEFAULT 'BOT',
    assigned_agent_id BIGINT NULL,
    last_message_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    closed_at DATETIME(6) NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_support_conversations_customer FOREIGN KEY (customer_id) REFERENCES users(id),
    CONSTRAINT fk_support_conversations_agent FOREIGN KEY (assigned_agent_id) REFERENCES users(id),
    INDEX idx_support_conversations_customer_last (customer_id, last_message_at),
    INDEX idx_support_conversations_status_last (status, last_message_at),
    INDEX idx_support_conversations_agent_status (assigned_agent_id, status)
) ENGINE=InnoDB;

CREATE TABLE support_conversation_messages (
    id BIGINT NOT NULL AUTO_INCREMENT,
    conversation_id BIGINT NOT NULL,
    sender_id BIGINT NULL,
    sender_type VARCHAR(16) NOT NULL,
    message_type VARCHAR(16) NOT NULL DEFAULT 'TEXT',
    body TEXT NOT NULL,
    is_internal BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_support_messages_conversation FOREIGN KEY (conversation_id) REFERENCES support_conversations(id) ON DELETE CASCADE,
    CONSTRAINT fk_support_messages_sender FOREIGN KEY (sender_id) REFERENCES users(id),
    INDEX idx_support_messages_conversation_created (conversation_id, created_at, id)
) ENGINE=InnoDB;

CREATE TABLE support_conversation_events (
    id BIGINT NOT NULL AUTO_INCREMENT,
    conversation_id BIGINT NOT NULL,
    actor_id BIGINT NULL,
    event_type VARCHAR(50) NOT NULL,
    details JSON NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_support_conversation_events_conversation FOREIGN KEY (conversation_id) REFERENCES support_conversations(id) ON DELETE CASCADE,
    CONSTRAINT fk_support_conversation_events_actor FOREIGN KEY (actor_id) REFERENCES users(id),
    INDEX idx_support_conversation_events_created (conversation_id, created_at)
) ENGINE=InnoDB;
