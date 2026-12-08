
-- V72: Refund allocation and partial Razorpay refund support.

CREATE TABLE refund_allocations (
    id BIGINT NOT NULL AUTO_INCREMENT,

    order_id BIGINT NOT NULL,

    return_request_id BIGINT NULL,
    cancellation_request_id BIGINT NULL,

    refund_mode VARCHAR(25) NOT NULL,

    refund_reason VARCHAR(50) NOT NULL,

    total_refund_amount DECIMAL(19,2) NOT NULL,

    wallet_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    razorpay_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    manual_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,

    wallet_status VARCHAR(20) NOT NULL DEFAULT 'NOT_REQUIRED',
    razorpay_status VARCHAR(20) NOT NULL DEFAULT 'NOT_REQUIRED',
    manual_status VARCHAR(20) NOT NULL DEFAULT 'NOT_REQUIRED',

    allocation_status VARCHAR(25) NOT NULL DEFAULT 'PENDING',

    requested_by BIGINT NULL,
    approved_by BIGINT NULL,

    customer_note VARCHAR(1000) NULL,
    admin_note VARCHAR(1000) NULL,

    idempotency_key VARCHAR(64) NOT NULL,

    processed_at DATETIME(6) NULL,
    failed_at DATETIME(6) NULL,

    failure_reason VARCHAR(1500) NULL,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    CONSTRAINT uk_refund_allocations_idempotency
        UNIQUE (idempotency_key),

    CONSTRAINT fk_refund_allocations_order
        FOREIGN KEY (order_id)
        REFERENCES orders(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_refund_allocations_return
        FOREIGN KEY (return_request_id)
        REFERENCES return_requests(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_refund_allocations_cancellation
        FOREIGN KEY (cancellation_request_id)
        REFERENCES order_cancellation_requests(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_refund_allocations_requested_by
        FOREIGN KEY (requested_by)
        REFERENCES users(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,

    CONSTRAINT fk_refund_allocations_approved_by
        FOREIGN KEY (approved_by)
        REFERENCES users(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,

    INDEX idx_refund_allocations_order
        (order_id, created_at),

    INDEX idx_refund_allocations_status
        (allocation_status, created_at),

    INDEX idx_refund_allocations_return
        (return_request_id),

    INDEX idx_refund_allocations_cancellation
        (cancellation_request_id),

    CONSTRAINT chk_refund_allocation_mode
        CHECK (
            refund_mode IN (
                'WALLET_ONLY',
                'ORIGINAL_SOURCE',
                'CUSTOM_SPLIT',
                'MANUAL_PAYOUT'
            )
        ),

    CONSTRAINT chk_refund_allocation_reason
        CHECK (
            refund_reason IN (
                'RETURN',
                'CANCELLATION',
                'RTO',
                'REPLACEMENT_UNAVAILABLE',
                'GOODWILL',
                'OTHER'
            )
        ),

    CONSTRAINT chk_refund_allocation_amounts
        CHECK (
            total_refund_amount > 0
            AND wallet_amount >= 0
            AND razorpay_amount >= 0
            AND manual_amount >= 0
            AND wallet_amount + razorpay_amount + manual_amount
                = total_refund_amount
        ),

    CONSTRAINT chk_refund_allocation_leg_status
        CHECK (
            wallet_status IN (
                'NOT_REQUIRED',
                'PENDING',
                'PROCESSED',
                'FAILED'
            )
            AND razorpay_status IN (
                'NOT_REQUIRED',
                'PENDING',
                'PROCESSED',
                'FAILED'
            )
            AND manual_status IN (
                'NOT_REQUIRED',
                'PENDING',
                'PROCESSED',
                'FAILED'
            )
        ),

    CONSTRAINT chk_refund_allocation_status
        CHECK (
            allocation_status IN (
                'PENDING',
                'PROCESSING',
                'PARTIALLY_PROCESSED',
                'PROCESSED',
                'FAILED',
                'CANCELLED'
            )
        )
) ENGINE=InnoDB;


-- A payment can have multiple partial refunds.
-- Remove the old one-refund-per-payment restriction.

ALTER TABLE order_payment_refunds
    DROP INDEX uk_order_payment_refunds_payment;


-- Link each Razorpay refund attempt to its allocation.

ALTER TABLE order_payment_refunds
    ADD COLUMN refund_allocation_id BIGINT NULL
        AFTER order_id,

    ADD INDEX idx_order_payment_refunds_allocation
        (refund_allocation_id),

    ADD CONSTRAINT fk_order_payment_refunds_allocation
        FOREIGN KEY (refund_allocation_id)
        REFERENCES refund_allocations(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE;
