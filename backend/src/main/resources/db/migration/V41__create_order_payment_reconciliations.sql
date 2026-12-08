CREATE TABLE order_payment_reconciliations (
    id BIGINT NOT NULL AUTO_INCREMENT,
    order_id BIGINT NOT NULL,
    reconciliation_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    attempt_count INT NOT NULL DEFAULT 0,
    next_attempt_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    last_attempt_at DATETIME(6) NULL,
    last_error VARCHAR(1000) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    resolved_at DATETIME(6) NULL,

    PRIMARY KEY (id),

    CONSTRAINT uk_order_payment_reconciliations_order
        UNIQUE (order_id),

    CONSTRAINT fk_order_payment_reconciliations_order
        FOREIGN KEY (order_id)
        REFERENCES orders(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_order_payment_reconciliations_due
        (reconciliation_status, next_attempt_at),

    CONSTRAINT chk_order_payment_reconciliations_attempts
        CHECK (attempt_count >= 0),

    CONSTRAINT chk_order_payment_reconciliations_status
        CHECK (reconciliation_status IN ('PENDING', 'RESOLVED'))
) ENGINE=InnoDB;
