CREATE TABLE chatbot_knowledge_sync_jobs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    status VARCHAR(20) NOT NULL,
    message VARCHAR(1000),
    error LONGTEXT,
    started_at DATETIME NULL,
    completed_at DATETIME NULL,
    total_documents INT NOT NULL DEFAULT 0,
    active_documents INT NOT NULL DEFAULT 0,
    inactive_documents INT NOT NULL DEFAULT 0,
    vectors_upserted INT NOT NULL DEFAULT 0,
    documents_by_type JSON NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_chatbot_sync_created_at (created_at),
    INDEX idx_chatbot_sync_status (status)
);
