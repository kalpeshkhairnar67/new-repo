CREATE TABLE wallet_topup_payments (

    id BIGINT NOT NULL AUTO_INCREMENT,

    wallet_id BIGINT NOT NULL,

    razorpay_order_id VARCHAR(100) NOT NULL,

    razorpay_payment_id VARCHAR(100) NULL,

    amount DECIMAL(19,2) NOT NULL,

    currency VARCHAR(3) NOT NULL DEFAULT 'INR',

    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',

    signature_verified BOOLEAN NOT NULL DEFAULT FALSE,

    idempotency_key VARCHAR(100) NOT NULL,

    failure_reason VARCHAR(500),

    created_at DATETIME(6) NOT NULL,

    updated_at DATETIME(6) NOT NULL,

    paid_at DATETIME(6),

    PRIMARY KEY (id),

    CONSTRAINT uk_wallet_topup_order
        UNIQUE (razorpay_order_id),

    CONSTRAINT uk_wallet_topup_payment
        UNIQUE (razorpay_payment_id),

    CONSTRAINT uk_wallet_topup_idempotency
        UNIQUE (idempotency_key),

    CONSTRAINT fk_wallet_topup_wallet
        FOREIGN KEY (wallet_id)
        REFERENCES wallets(id)
        ON DELETE RESTRICT,

    INDEX idx_wallet_topup_wallet
        (wallet_id),

    INDEX idx_wallet_topup_status
        (status),

    INDEX idx_wallet_topup_created
        (created_at),

    CONSTRAINT chk_wallet_topup_amount
        CHECK (amount > 0),

    CONSTRAINT chk_wallet_topup_status
        CHECK (
            status IN (
                'PENDING',
                'PAID',
                'FAILED',
                'CANCELLED',
                'REFUNDED'
            )
        )

) ENGINE=InnoDB;