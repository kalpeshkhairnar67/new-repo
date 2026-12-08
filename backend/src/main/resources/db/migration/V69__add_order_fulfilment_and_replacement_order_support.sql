-- V69: Add order fulfilment and replacement order support
--
-- Supports:
-- 1. Internal and third-party fulfilment providers.
-- 2. Warehouse packing and dispatch stages.
-- 3. Delivery and RTO lifecycle tracking.
-- 4. Linked replacement child orders.
-- 5. Zero-value replacement orders that require no payment collection.

-- =========================================================
-- 1. ADD ORDER FULFILMENT AND REPLACEMENT COLUMNS
-- =========================================================

ALTER TABLE orders
    ADD COLUMN order_type VARCHAR(20) NOT NULL DEFAULT 'CUSTOMER'
        AFTER order_number,

    ADD COLUMN parent_order_id BIGINT NULL
        AFTER order_type,

    ADD COLUMN fulfilment_status VARCHAR(30) NOT NULL DEFAULT 'NOT_STARTED'
        AFTER order_status,

    ADD COLUMN courier_provider_type VARCHAR(20) NULL
        AFTER fulfilment_status,

    ADD COLUMN courier_provider_name VARCHAR(150) NULL
        AFTER courier_provider_type,

    ADD COLUMN tracking_number VARCHAR(150) NULL
        AFTER courier_provider_name,

    ADD COLUMN shipping_awb VARCHAR(100) NULL
        AFTER tracking_number,

    ADD COLUMN packing_started_at DATETIME(6) NULL
        AFTER shipped_at,

    ADD COLUMN packed_at DATETIME(6) NULL
        AFTER packing_started_at,

    ADD COLUMN manifested_at DATETIME(6) NULL
        AFTER packed_at,

    ADD COLUMN picked_up_at DATETIME(6) NULL
        AFTER manifested_at,

    ADD COLUMN out_for_delivery_at DATETIME(6) NULL
        AFTER picked_up_at,

    ADD COLUMN delivery_failed_at DATETIME(6) NULL
        AFTER out_for_delivery_at,

    ADD COLUMN rto_requested_at DATETIME(6) NULL
        AFTER delivery_failed_at,

    ADD COLUMN rto_received_at DATETIME(6) NULL
        AFTER rto_requested_at,

    ADD COLUMN fulfilment_notes VARCHAR(1000) NULL
        AFTER rto_received_at,

    ADD COLUMN row_version BIGINT NOT NULL DEFAULT 0
        AFTER updated_at;


-- =========================================================
-- 2. BACKFILL FULFILMENT STATUS FOR EXISTING ORDERS
-- =========================================================

UPDATE orders
SET fulfilment_status =
    CASE
        WHEN order_status = 'DELIVERED'
            THEN 'DELIVERED'

        WHEN order_status = 'CANCELLED'
            THEN 'CANCELLED'

        WHEN order_status = 'OUT_FOR_DELIVERY'
            THEN 'OUT_FOR_DELIVERY'

        WHEN order_status = 'SHIPPED'
            THEN 'IN_TRANSIT'

        WHEN order_status IN ('CONFIRMED', 'PROCESSING')
            THEN 'PACKING_STARTED'

        ELSE 'NOT_STARTED'
    END;


-- =========================================================
-- 3. LINK REPLACEMENT ORDERS TO ORIGINAL ORDERS
-- =========================================================

ALTER TABLE orders
    ADD CONSTRAINT fk_orders_parent_order
        FOREIGN KEY (parent_order_id)
        REFERENCES orders(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    ADD INDEX idx_orders_parent_order
        (parent_order_id),

    ADD INDEX idx_orders_fulfilment_status_created
        (fulfilment_status, created_at),

    ADD INDEX idx_orders_courier_tracking
        (courier_provider_type, tracking_number),

    ADD INDEX idx_orders_shipping_awb
        (shipping_awb);


-- =========================================================
-- 4. UPDATE PAYMENT METHOD FOR ZERO-VALUE REPLACEMENT ORDERS
-- =========================================================

ALTER TABLE orders
    DROP CHECK chk_orders_payment_method,

    DROP CHECK chk_orders_payment_status,

    DROP CHECK chk_orders_collection_method;


ALTER TABLE orders
    ADD CONSTRAINT chk_orders_payment_method
        CHECK (
            payment_method IN (
                'RAZORPAY',
                'WALLET',
                'COD',
                'REPLACEMENT'
            )
        ),

    ADD CONSTRAINT chk_orders_payment_status
        CHECK (
            payment_status IN (
                'PENDING',
                'PAID',
                'FAILED',
                'REFUNDED',
                'PARTIALLY_REFUNDED',
                'NOT_REQUIRED'
            )
        ),

    ADD CONSTRAINT chk_orders_collection_method
        CHECK (
            (
                payment_method = 'WALLET'
                AND wallet_amount_used = total_amount
                AND razorpay_amount = 0
                AND cod_amount = 0
            )
            OR
            (
                payment_method = 'RAZORPAY'
                AND razorpay_amount + wallet_amount_used = total_amount
                AND cod_amount = 0
            )
            OR
            (
                payment_method = 'COD'
                AND cod_amount + wallet_amount_used = total_amount
                AND razorpay_amount = 0
            )
            OR
            (
                payment_method = 'REPLACEMENT'
                AND total_amount = 0
                AND wallet_amount_used = 0
                AND razorpay_amount = 0
                AND cod_amount = 0
                AND payment_status = 'NOT_REQUIRED'
            )
        );


-- =========================================================
-- 5. ORDER TYPE VALIDATION
-- =========================================================

ALTER TABLE orders
    ADD CONSTRAINT chk_orders_order_type
        CHECK (
            order_type IN (
                'CUSTOMER',
                'REPLACEMENT'
            )
        );


-- =========================================================
-- 6. FULFILMENT STATUS VALIDATION
-- =========================================================

ALTER TABLE orders
    ADD CONSTRAINT chk_orders_fulfilment_status
        CHECK (
            fulfilment_status IN (
                'NOT_STARTED',
                'PACKING_STARTED',
                'PACKED',
                'READY_FOR_PICKUP',
                'MANIFESTED',
                'PICKED_UP',
                'DISPATCHED',
                'IN_TRANSIT',
                'OUT_FOR_DELIVERY',
                'DELIVERED',
                'RTO_REQUESTED',
                'RTO_IN_TRANSIT',
                'RTO_RECEIVED',
                'RTO_DELIVERED',
                'RTO_QC_PASSED',
                'RTO_QC_FAILED',
                'DELIVERY_FAILED',
                'CANCELLED'
            )
        );


-- =========================================================
-- 7. COURIER PROVIDER TYPE VALIDATION
-- =========================================================

ALTER TABLE orders
    ADD CONSTRAINT chk_orders_courier_provider_type
        CHECK (
            courier_provider_type IS NULL
            OR courier_provider_type IN (
                'INTERNAL',
                'THIRD_PARTY'
            )
        );


-- =========================================================
-- END V69
-- =========================================================
