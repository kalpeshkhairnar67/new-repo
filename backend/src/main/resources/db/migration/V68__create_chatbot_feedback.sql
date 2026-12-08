CREATE TABLE chatbot_feedback (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    interaction_id BIGINT NOT NULL,
    user_email VARCHAR(320) NULL,
    rating TINYINT NOT NULL,
    comment TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_chatbot_feedback_rating CHECK (rating IN (1, -1)),
    INDEX idx_chatbot_feedback_interaction (interaction_id),
    INDEX idx_chatbot_feedback_created (created_at)
);
