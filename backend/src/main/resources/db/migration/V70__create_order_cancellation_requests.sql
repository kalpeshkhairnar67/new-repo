
-- V70: Create order cancellation requests
-- Supports full/partial cancellation and post-dispatch RTO.

CREATE TABLE order_cancellation_requests (
    id BIGINT NOT NULL AUTO_INCREMENT,

    order_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,

    cancellation_type VARCHAR(20) NOT NULL,
    request_stage VARCHAR(30) NOT NULL DEFAULT 'PRE_DISPATCH',

    reason_code VARCHAR(50) NOT NULL,
    customer_reason VARCHAR(1000) NULL,

    request_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',

    requested_refund_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    approved_refund_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,

    warehouse_note VARCHAR(1000) NULL,
    admin_note VARCHAR(1000) NULL,

    requested_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    reviewed_at DATETIME(6) NULL,
    completed_at DATETIME(6) NULL,

    reviewed_by BIGINT NULL,

    idempotency_key VARCHAR(64) NOT NULL,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    CONSTRAINT uk_order_cancellation_idempotency
        UNIQUE (idempotency_key),

    CONSTRAINT fk_cancellation_requests_order
        FOREIGN KEY (order_id)
        REFERENCES orders(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_cancellation_requests_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_cancellation_requests_order
        (order_id, created_at),

    INDEX idx_cancellation_requests_status
        (request_status, requested_at),

    INDEX idx_cancellation_requests_stage
        (request_stage, request_status),

    CONSTRAINT chk_cancellation_type
        CHECK (cancellation_type IN ('FULL', 'PARTIAL')),

    CONSTRAINT chk_cancellation_stage
        CHECK (
            request_stage IN (
                'PRE_DISPATCH',
                'WAREHOUSE_REVIEW',
                'RTO'
            )
        ),

    CONSTRAINT chk_cancellation_status
        CHECK (
            request_status IN (
                'PENDING',
                'WAREHOUSE_REVIEW',
                'APPROVED',
                'REJECTED',
                'STOPPING_FULFILMENT',
                'RTO_REQUESTED',
                'RTO_IN_TRANSIT',
                'RTO_RECEIVED',
                'QC_PENDING',
                'COMPLETED',
                'REFUND_PENDING',
                'REFUNDED',
                'FAILED',
                'CANCELLED'
            )
        ),

    CONSTRAINT chk_cancellation_refund_amounts
        CHECK (
            requested_refund_amount >= 0
            AND approved_refund_amount >= 0
            AND approved_refund_amount <= requested_refund_amount
        )
) ENGINE=InnoDB;


CREATE TABLE order_cancellation_request_items (
    id BIGINT NOT NULL AUTO_INCREMENT,

    cancellation_request_id BIGINT NOT NULL,
    order_item_id BIGINT NOT NULL,

    requested_quantity INT NOT NULL,
    approved_quantity INT NOT NULL DEFAULT 0,

    unit_net_paid_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    approved_refund_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,

    item_status VARCHAR(25) NOT NULL DEFAULT 'PENDING',

    admin_note VARCHAR(1000) NULL,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    CONSTRAINT uk_cancellation_request_order_item
        UNIQUE (cancellation_request_id, order_item_id),

    CONSTRAINT fk_cancellation_items_request
        FOREIGN KEY (cancellation_request_id)
        REFERENCES order_cancellation_requests(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_cancellation_items_order_item
        FOREIGN KEY (order_item_id)
        REFERENCES order_items(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_cancellation_items_order_item
        (order_item_id),

    CONSTRAINT chk_cancellation_item_quantities
        CHECK (
            requested_quantity > 0
            AND approved_quantity >= 0
            AND approved_quantity <= requested_quantity
        ),

    CONSTRAINT chk_cancellation_item_amounts
        CHECK (
            unit_net_paid_amount >= 0
            AND approved_refund_amount >= 0
        ),

    CONSTRAINT chk_cancellation_item_status
        CHECK (
            item_status IN (
                'PENDING',
                'APPROVED',
                'REJECTED',
                'STOPPING_FULFILMENT',
                'RTO_PENDING',
                'RTO_RECEIVED',
                'QC_PASSED',
                'QC_FAILED',
                'COMPLETED'
            )
        )
) ENGINE=InnoDB;
