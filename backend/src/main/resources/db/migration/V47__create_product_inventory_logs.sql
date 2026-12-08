-- V48: Create product inventory audit log for stock tracking (before and after)
CREATE TABLE product_inventory_logs (
    id BIGINT NOT NULL AUTO_INCREMENT,
    product_id BIGINT NOT NULL,
    variant_id BIGINT NULL,
    order_id BIGINT NULL,

    change_quantity INT NOT NULL,
    stock_before INT NOT NULL,
    stock_after INT NOT NULL,

    action_type VARCHAR(50) NOT NULL,
    reason VARCHAR(255) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    INDEX idx_inv_log_product (product_id, created_at),
    INDEX idx_inv_log_variant (variant_id, created_at),
    INDEX idx_inv_log_order (order_id),

    CONSTRAINT fk_inv_log_product
        FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_inv_log_variant
        FOREIGN KEY (variant_id)
        REFERENCES product_variants(id)
        ON DELETE CASCADE
);
