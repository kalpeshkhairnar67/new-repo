
-- V73: Create replacement fulfilment support.

CREATE TABLE replacement_items (
    id BIGINT NOT NULL AUTO_INCREMENT,

    return_request_item_id BIGINT NOT NULL,

    replacement_product_id BIGINT NOT NULL,
    replacement_variant_id BIGINT NULL,

    replacement_quantity INT NOT NULL,

    replacement_order_id BIGINT NULL,

    replacement_status VARCHAR(30) NOT NULL DEFAULT 'APPROVED',

    admin_note VARCHAR(1000) NULL,

    approved_by BIGINT NULL,
    approved_at DATETIME(6) NULL,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    CONSTRAINT uk_replacement_items_return_item
        UNIQUE (return_request_item_id),

    CONSTRAINT fk_replacement_items_return_item
        FOREIGN KEY (return_request_item_id)
        REFERENCES return_request_items(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_replacement_items_product
        FOREIGN KEY (replacement_product_id)
        REFERENCES products(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_replacement_items_variant_product
        FOREIGN KEY (replacement_variant_id, replacement_product_id)
        REFERENCES product_variants(id, product_id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT fk_replacement_items_order
        FOREIGN KEY (replacement_order_id)
        REFERENCES orders(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_replacement_items_approved_by
        FOREIGN KEY (approved_by)
        REFERENCES users(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,

    INDEX idx_replacement_items_order
        (replacement_order_id),

    INDEX idx_replacement_items_status
        (replacement_status, created_at),

    CONSTRAINT chk_replacement_items_quantity
        CHECK (replacement_quantity > 0),

    CONSTRAINT chk_replacement_items_status
        CHECK (
            replacement_status IN (
                'APPROVED',
                'STOCK_RESERVED',
                'ORDER_CREATED',
                'DISPATCHED',
                'DELIVERED',
                'OUT_OF_STOCK',
                'FAILED',
                'CANCELLED'
            )
        )
) ENGINE=InnoDB;


-- Link the replacement child order item to the return item
-- that caused the replacement.

ALTER TABLE order_items
    ADD COLUMN replacement_for_return_item_id BIGINT NULL
        AFTER order_id,

    ADD UNIQUE INDEX uk_order_items_replacement_return_item
        (replacement_for_return_item_id),

    ADD CONSTRAINT fk_order_items_replacement_return_item
        FOREIGN KEY (replacement_for_return_item_id)
        REFERENCES return_request_items(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE;


CREATE TABLE replacement_shipments (
    id BIGINT NOT NULL AUTO_INCREMENT,

    replacement_order_id BIGINT NOT NULL,
    return_request_id BIGINT NOT NULL,

    -- Can be linked to the return pickup when the rider
    -- collects the old item and delivers the replacement
    -- in one trip.

    return_pickup_id BIGINT NULL,

    provider_type VARCHAR(20) NOT NULL DEFAULT 'INTERNAL',
    provider_name VARCHAR(150) NULL,

    tracking_number VARCHAR(150) NULL,
    shipping_awb VARCHAR(100) NULL,

    shipment_status VARCHAR(30) NOT NULL DEFAULT 'CREATED',

    dispatched_at DATETIME(6) NULL,
    delivered_at DATETIME(6) NULL,
    failed_at DATETIME(6) NULL,

    failure_reason VARCHAR(1000) NULL,
    provider_response JSON NULL,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    CONSTRAINT uk_replacement_shipments_order
        UNIQUE (replacement_order_id),

    CONSTRAINT fk_replacement_shipments_order
        FOREIGN KEY (replacement_order_id)
        REFERENCES orders(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_replacement_shipments_return
        FOREIGN KEY (return_request_id)
        REFERENCES return_requests(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_replacement_shipments_pickup
        FOREIGN KEY (return_pickup_id)
        REFERENCES return_pickups(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,

    INDEX idx_replacement_shipments_status
        (shipment_status, created_at),

    INDEX idx_replacement_shipments_tracking
        (provider_type, tracking_number),

    INDEX idx_replacement_shipments_awb
        (shipping_awb),

    CONSTRAINT chk_replacement_shipment_provider
        CHECK (
            provider_type IN (
                'INTERNAL',
                'THIRD_PARTY'
            )
        ),

    CONSTRAINT chk_replacement_shipment_status
        CHECK (
            shipment_status IN (
                'CREATED',
                'READY_FOR_PICKUP',
                'PICKED_UP',
                'IN_TRANSIT',
                'OUT_FOR_DELIVERY',
                'DELIVERED',
                'FAILED',
                'RTO_REQUESTED',
                'RTO_RECEIVED'
            )
        )
) ENGINE=InnoDB;
