ALTER TABLE product_reviews
    ADD COLUMN variant_id BIGINT NULL,
    ADD COLUMN variant_name VARCHAR(150) NULL,
    ADD CONSTRAINT fk_product_reviews_variant
        FOREIGN KEY (variant_id)
        REFERENCES product_variants(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE;

CREATE TABLE product_review_votes (
    id BIGINT NOT NULL AUTO_INCREMENT,
    review_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    vote_type VARCHAR(20) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    CONSTRAINT uk_review_vote_user UNIQUE (review_id, user_id),
    INDEX idx_review_votes_review (review_id),
    CONSTRAINT fk_review_votes_review
        FOREIGN KEY (review_id)
        REFERENCES product_reviews(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_review_votes_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT chk_review_vote_type
        CHECK (vote_type IN ('UPVOTE', 'DOWNVOTE'))
) ENGINE=InnoDB;
