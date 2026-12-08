-- Product-specific, time-bound offers. A variant-specific offer takes precedence
-- over a product-wide offer when both are active.
CREATE TABLE product_offers (
    id BIGINT NOT NULL AUTO_INCREMENT,
    product_id BIGINT NOT NULL,
    variant_id BIGINT NULL,

    offer_name VARCHAR(150) NOT NULL,
    discount_type ENUM('PERCENTAGE', 'FIXED') NOT NULL,
    discount_value DECIMAL(12,2) NOT NULL,
    badge_text VARCHAR(50),

    start_at DATETIME NULL,
    end_at DATETIME NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    CONSTRAINT fk_product_offers_product
        FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_product_offers_variant
        FOREIGN KEY (variant_id)
        REFERENCES product_variants(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_product_offers_product (product_id),
    INDEX idx_product_offers_variant (variant_id),
    INDEX idx_product_offers_active_dates (is_active, start_at, end_at),

    CONSTRAINT chk_product_offers_discount_value
        CHECK (discount_value > 0),

    CONSTRAINT chk_product_offers_percentage
        CHECK (
            discount_type <> 'PERCENTAGE'
            OR discount_value <= 100
        ),

    CONSTRAINT chk_product_offers_dates
        CHECK (
            start_at IS NULL
            OR end_at IS NULL
            OR end_at > start_at
        )
) ENGINE=InnoDB;
