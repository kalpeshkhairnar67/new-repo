CREATE TABLE wallet_transactions (

    id BIGINT NOT NULL AUTO_INCREMENT,

    wallet_id BIGINT NOT NULL,

    transaction_type VARCHAR(30) NOT NULL,

    amount DECIMAL(19,2) NOT NULL,

    balance_before DECIMAL(19,2) NOT NULL,

    balance_after DECIMAL(19,2) NOT NULL,

    reference_type VARCHAR(40),

    reference_id VARCHAR(100),

    idempotency_key VARCHAR(100) NOT NULL,

    description VARCHAR(500),

    created_at DATETIME(6) NOT NULL,

    PRIMARY KEY (id),

    CONSTRAINT fk_wallet_transactions_wallet
        FOREIGN KEY (wallet_id)
        REFERENCES wallets(id)
        ON DELETE RESTRICT,

    CONSTRAINT uk_wallet_transaction_idempotency
        UNIQUE (idempotency_key),

    INDEX idx_wallet_transactions_wallet_date
        (wallet_id, created_at),

    INDEX idx_wallet_transactions_reference
        (reference_type, reference_id),

    CONSTRAINT chk_wallet_transaction_type
        CHECK (
            transaction_type IN (
                'TOP_UP',
                'PURCHASE',
                'REFUND',
                'ADJUSTMENT',
                'REVERSAL'
            )
        ),

    CONSTRAINT chk_wallet_transaction_amount
        CHECK (amount > 0),

    CONSTRAINT chk_wallet_transaction_balance_before
        CHECK (balance_before >= 0),

    CONSTRAINT chk_wallet_transaction_balance_after
        CHECK (balance_after >= 0)

) ENGINE=InnoDB;