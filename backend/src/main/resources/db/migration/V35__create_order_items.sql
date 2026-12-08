
-- V35: Order items

CREATE TABLE order_items (
    id BIGINT NOT NULL AUTO_INCREMENT,

    order_id BIGINT NOT NULL,

    product_id BIGINT NULL,
    variant_id BIGINT NULL,

    -- Pricing source
    price_source VARCHAR(20) NOT NULL,

    -- Product snapshot
    product_name VARCHAR(200) NOT NULL,
    product_sku VARCHAR(100) NULL,

    -- Variant snapshot
    variant_name VARCHAR(100) NULL,
    variant_sku VARCHAR(100) NULL,
    size_label VARCHAR(50) NULL,

    -- Tax classification snapshot
    hsn_code VARCHAR(20) NULL,

    -- Quantity
    quantity INT NOT NULL,

    -- Original and selling price snapshots
    mrp DECIMAL(12,2) NULL,
    unit_price DECIMAL(12,2) NOT NULL,

    -- Automatic product/variant offer discount
    product_discount_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,

    -- Coupon discount allocated to this item
    coupon_discount_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,

    -- Item subtotal after product offer, before coupon
    line_subtotal DECIMAL(19,2) NOT NULL,

    -- Tax breakdown
    taxable_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    cgst_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    sgst_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    igst_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    tax_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,

    -- Final item amount after allocated coupon discount
    line_total DECIMAL(19,2) NOT NULL,

    -- Return policy snapshot
    is_returnable BOOLEAN NOT NULL DEFAULT FALSE,
    return_window_days INT NOT NULL DEFAULT 0,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    -- Order relationship
    CONSTRAINT fk_order_items_order
        FOREIGN KEY (order_id)
        REFERENCES orders(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    -- Product relationship
    CONSTRAINT fk_order_items_product
        FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,

    -- Variant must belong to the same product.
    -- V28 already defines UNIQUE(id, product_id).
    CONSTRAINT fk_order_items_variant_product
    FOREIGN KEY (variant_id, product_id)
    REFERENCES product_variants(id, product_id)
    ON DELETE RESTRICT
    ON UPDATE RESTRICT,

    -- Indexes
    INDEX idx_order_items_order (order_id),
    INDEX idx_order_items_product (product_id),
    INDEX idx_order_items_variant_product (variant_id, product_id),

    -- Price source
    CONSTRAINT chk_order_items_price_source
        CHECK (
            price_source IN (
                'GLOBAL_PRODUCT',
                'VARIANT'
            )
        ),

    -- Simple product must not have a variant.
    -- Variant product must have a variant.
    CONSTRAINT chk_order_items_variant_source
        CHECK (
            (
                price_source = 'GLOBAL_PRODUCT'
                AND variant_id IS NULL
            )
            OR
            (
                price_source = 'VARIANT'
                AND variant_id IS NOT NULL
            )
        ),

    -- Quantity validation
    CONSTRAINT chk_order_items_quantity
        CHECK (quantity > 0),

    -- Price validation
    CONSTRAINT chk_order_items_prices
        CHECK (
            (mrp IS NULL OR mrp >= 0)
            AND unit_price >= 0
            AND product_discount_amount >= 0
            AND coupon_discount_amount >= 0
            AND line_subtotal >= 0
            AND taxable_amount >= 0
            AND cgst_amount >= 0
            AND sgst_amount >= 0
            AND igst_amount >= 0
            AND tax_amount >= 0
            AND line_total >= 0
            AND return_window_days >= 0
        ),

    CONSTRAINT chk_order_items_discount
        CHECK (
            product_discount_amount + coupon_discount_amount
            <= (COALESCE(mrp, unit_price) * quantity)
        )

) ENGINE=InnoDB;
