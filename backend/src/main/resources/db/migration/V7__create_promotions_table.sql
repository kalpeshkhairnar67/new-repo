CREATE TABLE promotions (
    id BIGINT NOT NULL AUTO_INCREMENT,

    title VARCHAR(150) NOT NULL,
    message VARCHAR(500) NOT NULL,

    promotion_type VARCHAR(30) NOT NULL DEFAULT 'ANNOUNCEMENT',

    coupon_code VARCHAR(50) NULL,

    discount_type VARCHAR(20) NULL,
    discount_value DECIMAL(10,2) NULL,

    min_order_amount DECIMAL(10,2) NULL,

    start_at DATETIME NULL,
    end_at DATETIME NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    display_order INT NOT NULL DEFAULT 0,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    UNIQUE KEY uk_promotions_coupon_code (coupon_code),

    INDEX idx_promotions_active (is_active),
    INDEX idx_promotions_display_order (display_order),
    INDEX idx_promotions_validity (start_at, end_at)
);
