
-- V34: Customer orders

CREATE TABLE orders (
    id BIGINT NOT NULL AUTO_INCREMENT,

    order_number VARCHAR(40) NOT NULL,

    user_id BIGINT NOT NULL,
    address_id BIGINT NULL,

    -- Order status
    order_status VARCHAR(30) NOT NULL DEFAULT 'PLACED',

    -- Payment method represents the remaining payment method.
    -- WALLET means the entire order was paid using wallet.
    payment_method VARCHAR(20) NOT NULL,

    payment_status VARCHAR(25) NOT NULL DEFAULT 'PENDING',

    payment_instrument VARCHAR(30) NULL,

    currency CHAR(3) NOT NULL DEFAULT 'INR',

    -- Product price breakdown
    mrp_total DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    product_discount_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,

    -- Amount after product-level discounts
    subtotal DECIMAL(19,2) NOT NULL,

    -- Coupon details
    promotion_id BIGINT NULL,
    coupon_code VARCHAR(50) NULL,
    coupon_discount_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,

    -- Shipping
    shipping_charge DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    is_free_shipping BOOLEAN NOT NULL DEFAULT FALSE,

    -- Tax-inclusive price breakdown
    tax_inclusive BOOLEAN NOT NULL DEFAULT TRUE,
    taxable_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    cgst_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    sgst_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    igst_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    tax_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,

    -- Final order amount before wallet contribution
    total_amount DECIMAL(19,2) NOT NULL,

    -- Wallet contribution
    wallet_amount_used DECIMAL(19,2) NOT NULL DEFAULT 0.00,

    -- Remaining collection amount
    razorpay_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    cod_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,

    -- Razorpay references
    razorpay_order_id VARCHAR(100) NULL,
    razorpay_payment_id VARCHAR(100) NULL,

    -- Delivery address snapshot
    shipping_name VARCHAR(100) NOT NULL,
    shipping_phone VARCHAR(20) NOT NULL,
    shipping_email VARCHAR(255) NULL,

    shipping_address_line1 VARCHAR(255) NOT NULL,
    shipping_address_line2 VARCHAR(255) NULL,
    shipping_landmark VARCHAR(150) NULL,

    shipping_city VARCHAR(100) NOT NULL,
    shipping_state VARCHAR(100) NULL,
    shipping_postal_code VARCHAR(20) NULL,
    shipping_country VARCHAR(100) NOT NULL,

    -- Customer information
    customer_note VARCHAR(1000) NULL,
    cancellation_reason VARCHAR(500) NULL,

    -- Lifecycle timestamps
    placed_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    paid_at DATETIME(6) NULL,
    shipped_at DATETIME(6) NULL,
    delivered_at DATETIME(6) NULL,
    cancelled_at DATETIME(6) NULL,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    CONSTRAINT uk_orders_order_number
        UNIQUE (order_number),

    CONSTRAINT uk_orders_razorpay_order
        UNIQUE (razorpay_order_id),

    CONSTRAINT uk_orders_razorpay_payment
        UNIQUE (razorpay_payment_id),

    -- Customer relationship
    CONSTRAINT fk_orders_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    -- Saved address reference.
    -- The snapshot remains even if the saved address is deleted.
    CONSTRAINT fk_orders_address
        FOREIGN KEY (address_id)
        REFERENCES user_addresses(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,

    -- Promotion reference.
    -- Coupon code and discount snapshot remain after promotion deletion.
    CONSTRAINT fk_orders_promotion
        FOREIGN KEY (promotion_id)
        REFERENCES promotions(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,

    -- Indexes
    INDEX idx_orders_user_created (user_id, created_at),
    INDEX idx_orders_status_created (order_status, created_at),
    INDEX idx_orders_payment_status (payment_status),
    INDEX idx_orders_coupon (coupon_code),
    INDEX idx_orders_created (created_at),

    -- Payment method
    CONSTRAINT chk_orders_payment_method
        CHECK (
            payment_method IN (
                'RAZORPAY',
                'WALLET',
                'COD'
            )
        ),

    -- Payment status
    CONSTRAINT chk_orders_payment_status
        CHECK (
            payment_status IN (
                'PENDING',
                'PAID',
                'FAILED',
                'REFUNDED',
                'PARTIALLY_REFUNDED'
            )
        ),

    -- Order status
    CONSTRAINT chk_orders_order_status
        CHECK (
            order_status IN (
                'PLACED',
                'CONFIRMED',
                'PROCESSING',
                'SHIPPED',
                'OUT_FOR_DELIVERY',
                'DELIVERED',
                'CANCELLED',
                'RETURN_REQUESTED',
                'RETURNED'
            )
        ),

    -- Amount validation
    CONSTRAINT chk_orders_amounts
        CHECK (
            mrp_total >= 0
            AND product_discount_amount >= 0
            AND subtotal >= 0
            AND coupon_discount_amount >= 0
            AND shipping_charge >= 0
            AND taxable_amount >= 0
            AND cgst_amount >= 0
            AND sgst_amount >= 0
            AND igst_amount >= 0
            AND tax_amount >= 0
            AND total_amount >= 0
            AND wallet_amount_used >= 0
            AND razorpay_amount >= 0
            AND cod_amount >= 0
        ),

    CONSTRAINT chk_orders_wallet_limit
        CHECK (wallet_amount_used <= total_amount),

    CONSTRAINT chk_orders_collection_method
        CHECK (
            (
                payment_method = 'WALLET'
                AND wallet_amount_used = total_amount
                AND razorpay_amount = 0
                AND cod_amount = 0
            )
            OR
            (
                payment_method = 'RAZORPAY'
                AND razorpay_amount + wallet_amount_used = total_amount
                AND cod_amount = 0
            )
            OR
            (
                payment_method = 'COD'
                AND cod_amount + wallet_amount_used = total_amount
                AND razorpay_amount = 0
            )
        )

) ENGINE=InnoDB;
