
-- V71: Create return requests, evidence, pickup and inspection tables.

CREATE TABLE return_requests (
    id BIGINT NOT NULL AUTO_INCREMENT,

    order_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,

    request_number VARCHAR(50) NOT NULL,

    request_status VARCHAR(30) NOT NULL DEFAULT 'REQUESTED',

    pickup_status VARCHAR(25) NOT NULL DEFAULT 'NOT_SCHEDULED',
    inspection_status VARCHAR(25) NOT NULL DEFAULT 'NOT_STARTED',

    customer_note VARCHAR(1000) NULL,
    admin_note VARCHAR(1000) NULL,

    requested_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    approved_at DATETIME(6) NULL,
    completed_at DATETIME(6) NULL,

    reviewed_by BIGINT NULL,

    idempotency_key VARCHAR(64) NOT NULL,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    CONSTRAINT uk_return_requests_number
        UNIQUE (request_number),

    CONSTRAINT uk_return_requests_idempotency
        UNIQUE (idempotency_key),

    CONSTRAINT fk_return_requests_order
        FOREIGN KEY (order_id)
        REFERENCES orders(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_return_requests_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_return_requests_order
        (order_id, created_at),

    INDEX idx_return_requests_user
        (user_id, created_at),

    INDEX idx_return_requests_status
        (request_status, requested_at),

    CONSTRAINT chk_return_requests_status
        CHECK (
            request_status IN (
                'REQUESTED',
                'UNDER_REVIEW',
                'APPROVED',
                'REJECTED',
                'PICKUP_PENDING',
                'PICKED_UP',
                'RECEIVED',
                'INSPECTION_PENDING',
                'INSPECTION_PASSED',
                'INSPECTION_FAILED',
                'REFUND_PENDING',
                'REPLACEMENT_PENDING',
                'COMPLETED',
                'CANCELLED',
                'FAILED'
            )
        ),

    CONSTRAINT chk_return_pickup_status
        CHECK (
            pickup_status IN (
                'NOT_SCHEDULED',
                'SCHEDULED',
                'ASSIGNED',
                'PICKED_UP',
                'IN_TRANSIT',
                'RECEIVED',
                'FAILED',
                'CANCELLED'
            )
        ),

    CONSTRAINT chk_return_inspection_status
        CHECK (
            inspection_status IN (
                'NOT_STARTED',
                'PENDING',
                'IN_PROGRESS',
                'PASSED',
                'PARTIALLY_PASSED',
                'FAILED'
            )
        )
) ENGINE=InnoDB;


CREATE TABLE return_request_items (
    id BIGINT NOT NULL AUTO_INCREMENT,

    return_request_id BIGINT NOT NULL,
    order_item_id BIGINT NOT NULL,

    requested_quantity INT NOT NULL,
    approved_quantity INT NOT NULL DEFAULT 0,

    resolution_type VARCHAR(20) NOT NULL,

    reason_code VARCHAR(50) NOT NULL,
    customer_description VARCHAR(1500) NULL,

    condition_at_request VARCHAR(20) NOT NULL DEFAULT 'UNKNOWN',

    -- Amount paid per unit after product and allocated coupon discounts.
    unit_net_paid_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,

    approved_refund_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,

    item_status VARCHAR(30) NOT NULL DEFAULT 'REQUESTED',

    admin_note VARCHAR(1000) NULL,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    CONSTRAINT uk_return_request_order_item
        UNIQUE (return_request_id, order_item_id),

    CONSTRAINT fk_return_items_request
        FOREIGN KEY (return_request_id)
        REFERENCES return_requests(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_return_items_order_item
        FOREIGN KEY (order_item_id)
        REFERENCES order_items(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_return_items_order_item
        (order_item_id),

    INDEX idx_return_items_status
        (item_status),

    CONSTRAINT chk_return_item_quantities
        CHECK (
            requested_quantity > 0
            AND approved_quantity >= 0
            AND approved_quantity <= requested_quantity
        ),

    CONSTRAINT chk_return_item_resolution
        CHECK (
            resolution_type IN (
                'REFUND',
                'REPLACEMENT'
            )
        ),

    CONSTRAINT chk_return_item_condition
        CHECK (
            condition_at_request IN (
                'SEALED',
                'OPENED',
                'USED',
                'DAMAGED',
                'UNKNOWN'
            )
        ),

    CONSTRAINT chk_return_item_amounts
        CHECK (
            unit_net_paid_amount >= 0
            AND approved_refund_amount >= 0
        ),

    CONSTRAINT chk_return_item_status
        CHECK (
            item_status IN (
                'REQUESTED',
                'UNDER_REVIEW',
                'APPROVED',
                'REJECTED',
                'PICKUP_PENDING',
                'PICKED_UP',
                'RECEIVED',
                'INSPECTION_PENDING',
                'INSPECTION_PASSED',
                'INSPECTION_PARTIALLY_PASSED',
                'INSPECTION_FAILED',
                'REFUND_PENDING',
                'REFUNDED',
                'REPLACEMENT_PENDING',
                'REPLACED',
                'COMPLETED',
                'CANCELLED'
            )
        )
) ENGINE=InnoDB;


CREATE TABLE return_request_evidence (
    id BIGINT NOT NULL AUTO_INCREMENT,

    return_request_id BIGINT NOT NULL,
    return_request_item_id BIGINT NULL,

    file_url VARCHAR(1000) NOT NULL,
    file_type VARCHAR(30) NOT NULL,

    uploaded_by BIGINT NOT NULL,
    uploaded_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    CONSTRAINT fk_return_evidence_request
        FOREIGN KEY (return_request_id)
        REFERENCES return_requests(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_return_evidence_item
        FOREIGN KEY (return_request_item_id)
        REFERENCES return_request_items(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_return_evidence_user
        FOREIGN KEY (uploaded_by)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_return_evidence_request
        (return_request_id),

    INDEX idx_return_evidence_item
        (return_request_item_id),

    CONSTRAINT chk_return_evidence_file_type
        CHECK (
            file_type IN (
                'IMAGE',
                'VIDEO',
                'DOCUMENT'
            )
        )
) ENGINE=InnoDB;


CREATE TABLE return_pickups (
    id BIGINT NOT NULL AUTO_INCREMENT,

    return_request_id BIGINT NOT NULL,

    provider_type VARCHAR(20) NOT NULL DEFAULT 'INTERNAL',
    provider_name VARCHAR(150) NULL,

    rider_id BIGINT NULL,

    tracking_number VARCHAR(150) NULL,
    shipping_awb VARCHAR(100) NULL,

    pickup_status VARCHAR(25) NOT NULL DEFAULT 'SCHEDULED',

    scheduled_at DATETIME(6) NULL,
    assigned_at DATETIME(6) NULL,
    picked_up_at DATETIME(6) NULL,
    received_at DATETIME(6) NULL,
    failed_at DATETIME(6) NULL,

    failure_reason VARCHAR(1000) NULL,
    provider_response JSON NULL,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    CONSTRAINT fk_return_pickups_request
        FOREIGN KEY (return_request_id)
        REFERENCES return_requests(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_return_pickups_request
        (return_request_id),

    INDEX idx_return_pickups_status
        (pickup_status, scheduled_at),

    INDEX idx_return_pickups_tracking
        (provider_type, tracking_number),

    CONSTRAINT chk_return_pickup_provider
        CHECK (
            provider_type IN (
                'INTERNAL',
                'THIRD_PARTY'
            )
        ),

    CONSTRAINT chk_return_pickup_status_value
        CHECK (
            pickup_status IN (
                'SCHEDULED',
                'ASSIGNED',
                'PICKED_UP',
                'IN_TRANSIT',
                'RECEIVED',
                'FAILED',
                'CANCELLED'
            )
        )
) ENGINE=InnoDB;


CREATE TABLE return_inspections (
    id BIGINT NOT NULL AUTO_INCREMENT,

    return_request_id BIGINT NOT NULL,

    inspection_status VARCHAR(25) NOT NULL DEFAULT 'PENDING',

    inspected_by BIGINT NULL,
    inspected_at DATETIME(6) NULL,

    warehouse_location VARCHAR(150) NULL,
    general_note VARCHAR(1500) NULL,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    CONSTRAINT fk_return_inspections_request
        FOREIGN KEY (return_request_id)
        REFERENCES return_requests(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_return_inspections_user
        FOREIGN KEY (inspected_by)
        REFERENCES users(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,

    INDEX idx_return_inspections_request
        (return_request_id),

    CONSTRAINT chk_return_inspection_result
        CHECK (
            inspection_status IN (
                'PENDING',
                'IN_PROGRESS',
                'PASSED',
                'PARTIALLY_PASSED',
                'FAILED'
            )
        )
) ENGINE=InnoDB;


CREATE TABLE return_inspection_items (
    id BIGINT NOT NULL AUTO_INCREMENT,

    inspection_id BIGINT NOT NULL,
    return_request_item_id BIGINT NOT NULL,

    inspected_quantity INT NOT NULL,

    accepted_quantity INT NOT NULL DEFAULT 0,
    rejected_quantity INT NOT NULL DEFAULT 0,

    condition_received VARCHAR(20) NOT NULL DEFAULT 'UNKNOWN',

    disposition VARCHAR(25) NOT NULL DEFAULT 'PENDING',

    inspection_note VARCHAR(1000) NULL,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    CONSTRAINT uk_return_inspection_item
        UNIQUE (inspection_id, return_request_item_id),

    CONSTRAINT fk_return_inspection_items_inspection
        FOREIGN KEY (inspection_id)
        REFERENCES return_inspections(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_return_inspection_items_request_item
        FOREIGN KEY (return_request_item_id)
        REFERENCES return_request_items(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_return_inspection_items_return_item
        (return_request_item_id),

    CONSTRAINT chk_return_inspection_quantities
        CHECK (
            inspected_quantity > 0
            AND accepted_quantity >= 0
            AND rejected_quantity >= 0
            AND accepted_quantity + rejected_quantity <= inspected_quantity
        ),

    CONSTRAINT chk_return_inspection_condition
        CHECK (
            condition_received IN (
                'SEALED',
                'OPENED',
                'USED',
                'DAMAGED',
                'UNKNOWN'
            )
        ),

    CONSTRAINT chk_return_inspection_disposition
        CHECK (
            disposition IN (
                'PENDING',
                'RESTOCK',
                'QUARANTINE',
                'DAMAGED',
                'REJECT'
            )
        )
) ENGINE=InnoDB;
