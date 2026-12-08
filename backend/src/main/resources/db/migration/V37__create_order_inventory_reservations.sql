
CREATE TABLE order_inventory_reservations (
    id BIGINT NOT NULL AUTO_INCREMENT,
    order_id BIGINT NOT NULL,
    order_item_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    variant_id BIGINT NULL,
    quantity INT NOT NULL,
    reservation_status VARCHAR(20) NOT NULL,
    expires_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    committed_at DATETIME(6) NULL,
    released_at DATETIME(6) NULL,
    restocked_at DATETIME(6) NULL,

    PRIMARY KEY (id),

    CONSTRAINT uk_inventory_reservation_order_item
        UNIQUE (order_item_id),

    CONSTRAINT fk_inventory_reservation_order
        FOREIGN KEY (order_id)
        REFERENCES orders(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_inventory_reservation_order_item
        FOREIGN KEY (order_item_id)
        REFERENCES order_items(id)
        ON DELETE CASCADE,

    INDEX idx_inventory_reservation_expiry
        (reservation_status, expires_at),

    INDEX idx_inventory_reservation_order
        (order_id, reservation_status),

    CONSTRAINT chk_inventory_reservation_quantity
        CHECK (quantity > 0),

    CONSTRAINT chk_inventory_reservation_status
        CHECK (
            reservation_status IN (
                'HELD',
                'COMMITTED',
                'RELEASED',
                'RESTOCKED'
            )
        )
) ENGINE=InnoDB;
