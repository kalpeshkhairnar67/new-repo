CREATE TABLE order_payment_refunds (
    id BIGINT NOT NULL AUTO_INCREMENT,
    order_id BIGINT NOT NULL,
    razorpay_payment_id VARCHAR(100) NOT NULL,
    razorpay_refund_id VARCHAR(100) NULL,
    idempotency_key VARCHAR(36) NOT NULL,
    amount DECIMAL(19,2) NOT NULL,
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    reason VARCHAR(500) NOT NULL,
    refund_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    attempt_count INT NOT NULL DEFAULT 0,
    last_error VARCHAR(1000) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    CONSTRAINT uk_order_payment_refunds_payment
        UNIQUE (razorpay_payment_id),

    CONSTRAINT uk_order_payment_refunds_idempotency
        UNIQUE (idempotency_key),

    CONSTRAINT uk_order_payment_refunds_gateway_id
        UNIQUE (razorpay_refund_id),

    CONSTRAINT fk_order_payment_refunds_order
        FOREIGN KEY (order_id)
        REFERENCES orders(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_order_payment_refunds_status_created
        (refund_status, created_at),

    CONSTRAINT chk_order_payment_refunds_amount
        CHECK (amount > 0),

    CONSTRAINT chk_order_payment_refunds_attempts
        CHECK (attempt_count >= 0),

    CONSTRAINT chk_order_payment_refunds_status
        CHECK (refund_status IN ('PENDING', 'PROCESSED', 'FAILED'))
) ENGINE=InnoDB;
