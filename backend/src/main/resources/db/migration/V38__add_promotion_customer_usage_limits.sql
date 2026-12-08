
-- V38: Add per-customer coupon usage limits and redemption tracking

-- 1. Maximum number of times one customer can use a promotion.
-- Existing promotions default to one use per customer.
ALTER TABLE promotions
    ADD COLUMN max_per_customer INT NOT NULL DEFAULT 1
    AFTER min_order_amount;

ALTER TABLE promotions
    ADD CONSTRAINT chk_promotions_max_per_customer
    CHECK (max_per_customer >= 1);


-- 2. Track coupon usage against individual customers and orders.
CREATE TABLE promotion_redemptions (
    id BIGINT NOT NULL AUTO_INCREMENT,

    promotion_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    order_id BIGINT NOT NULL,

    -- RESERVED: pending payment, temporarily counts against the limit.
    -- REDEEMED: order successfully placed/paid.
    -- RELEASED: failed, cancelled or expired payment; no longer counts.
    redemption_status VARCHAR(20) NOT NULL DEFAULT 'RESERVED',

    reserved_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    expires_at DATETIME(6) NULL,

    redeemed_at DATETIME(6) NULL,
    released_at DATETIME(6) NULL,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    -- One coupon redemption record per order.
    CONSTRAINT uk_promotion_redemptions_order
        UNIQUE (order_id),

    CONSTRAINT fk_promotion_redemptions_promotion
        FOREIGN KEY (promotion_id)
        REFERENCES promotions(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_promotion_redemptions_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_promotion_redemptions_order
        FOREIGN KEY (order_id)
        REFERENCES orders(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    INDEX idx_promotion_redemptions_customer (
        promotion_id,
        user_id,
        redemption_status
    ),

    INDEX idx_promotion_redemptions_expiry (
        redemption_status,
        expires_at
    ),

    CONSTRAINT chk_promotion_redemption_status
        CHECK (
            redemption_status IN (
                'RESERVED',
                'REDEEMED',
                'RELEASED'
            )
        )

) ENGINE=InnoDB;
