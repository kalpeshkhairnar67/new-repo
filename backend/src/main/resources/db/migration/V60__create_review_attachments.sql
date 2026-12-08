CREATE TABLE review_attachments (
    id BIGINT NOT NULL AUTO_INCREMENT,
    review_id BIGINT NOT NULL,
    media_type VARCHAR(20) NOT NULL,
    file_url VARCHAR(1000) NOT NULL,
    original_filename VARCHAR(255) NULL,
    mime_type VARCHAR(100) NULL,
    file_size BIGINT NOT NULL DEFAULT 0,
    display_order INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    INDEX idx_review_attachments_review (review_id, display_order),

    CONSTRAINT fk_review_attachments_review
        FOREIGN KEY (review_id)
        REFERENCES product_reviews(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT chk_review_attachment_media_type
        CHECK (media_type IN ('IMAGE', 'VIDEO'))
) ENGINE=InnoDB;
