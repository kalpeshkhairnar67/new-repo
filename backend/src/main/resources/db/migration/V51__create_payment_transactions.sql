-- V51: Unified payment transactions table across orders, event registrations,
-- service bookings, competition registrations, and wallet top-ups.

CREATE TABLE payment_transactions (
    id BIGINT NOT NULL AUTO_INCREMENT,

    -- Business domain reference (e.g. ORDER, EVENT_REGISTRATION, SERVICE_REGISTRATION, COMPETITION_REGISTRATION, WALLET_TOPUP)
    reference_type VARCHAR(40) NOT NULL,
    reference_id BIGINT NULL,
    reference_number VARCHAR(60) NOT NULL,

    user_id BIGINT NULL,

    -- Payment method & gateway
    payment_method VARCHAR(30) NOT NULL,
    gateway VARCHAR(30) NOT NULL DEFAULT 'RAZORPAY',

    -- Gateway identifiers
    gateway_order_id VARCHAR(100) NULL,
    gateway_payment_id VARCHAR(100) NULL,
    gateway_signature VARCHAR(255) NULL,

    -- Monetary amounts
    total_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    wallet_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    gateway_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    currency CHAR(3) NOT NULL DEFAULT 'INR',

    -- Lifecycle status: CREATED, PENDING, PAID, FAILED, CANCELLED, REFUNDED
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    failure_reason VARCHAR(500) NULL,

    paid_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    CONSTRAINT uk_payment_tx_gateway_order
        UNIQUE (gateway_order_id),

    CONSTRAINT fk_payment_tx_user
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE SET NULL,

    INDEX idx_payment_tx_ref (reference_type, reference_number),
    INDEX idx_payment_tx_user (user_id),
    INDEX idx_payment_tx_status (status),
    INDEX idx_payment_tx_gateway_payment (gateway_payment_id)
);
