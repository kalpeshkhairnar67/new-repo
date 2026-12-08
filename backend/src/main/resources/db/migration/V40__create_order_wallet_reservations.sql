CREATE TABLE order_wallet_reservations (
    id BIGINT NOT NULL AUTO_INCREMENT,
    order_id BIGINT NOT NULL,
    wallet_id BIGINT NOT NULL,
    amount DECIMAL(19,2) NOT NULL,
    reservation_status VARCHAR(20) NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),
    committed_at DATETIME(6) NULL,
    released_at DATETIME(6) NULL,
    refunded_at DATETIME(6) NULL,

    PRIMARY KEY (id),

    CONSTRAINT uk_order_wallet_reservations_order
        UNIQUE (order_id),

    CONSTRAINT fk_order_wallet_reservations_order
        FOREIGN KEY (order_id)
        REFERENCES orders(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_order_wallet_reservations_wallet
        FOREIGN KEY (wallet_id)
        REFERENCES wallets(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_order_wallet_reservations_wallet_status
        (wallet_id, reservation_status),

    CONSTRAINT chk_order_wallet_reservations_amount
        CHECK (amount > 0),

    CONSTRAINT chk_order_wallet_reservations_status
        CHECK (
            reservation_status IN (
                'HELD',
                'COMMITTED',
                'RELEASED',
                'REFUNDED'
            )
        )
) ENGINE=InnoDB;
