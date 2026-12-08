
-- V63: Enhance product content, features and FAQs

-- 1. Add separate About and product knowledge fields.
-- Keep the existing description column unchanged.

ALTER TABLE products
    ADD COLUMN about TEXT NULL,
    ADD COLUMN how_to_use TEXT NULL,
    ADD COLUMN precautions TEXT NULL,
    ADD COLUMN storage_instructions TEXT NULL;

-- 2. Add independent replacement settings.
-- Existing return settings remain unchanged.

ALTER TABLE products
    ADD COLUMN is_replaceable BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN replacement_window_days INT NOT NULL DEFAULT 0,
    ADD CONSTRAINT chk_products_replacement_window
        CHECK (
            replacement_window_days >= 0
            AND replacement_window_days <= 90
            AND (
                is_replaceable = FALSE
                OR replacement_window_days >= 1
            )
        );

-- 3. Rename product_bullets to product_features.
-- Preserve all existing feature/bullet records.

RENAME TABLE product_bullets TO product_features;

ALTER TABLE product_features
    DROP FOREIGN KEY fk_product_bullets_product,
    CHANGE COLUMN bullet_text feature_text VARCHAR(500) NOT NULL,
    RENAME INDEX idx_product_bullets_product
        TO idx_product_features_product,
    ADD CONSTRAINT fk_product_features_product
        FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE;

-- 4. Create product FAQs.

CREATE TABLE product_faqs (
    id BIGINT NOT NULL AUTO_INCREMENT,
    product_id BIGINT NOT NULL,

    question VARCHAR(500) NOT NULL,
    answer TEXT NOT NULL,

    display_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    CONSTRAINT fk_product_faqs_product
        FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_product_faqs_product_active_order
        (product_id, is_active, display_order),

    CONSTRAINT chk_product_faqs_display_order
        CHECK (display_order >= 0)

) ENGINE=InnoDB;
