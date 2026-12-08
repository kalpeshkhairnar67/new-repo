
-- V49: Event registrations, service registrations and wallet references

-- =========================================================
-- 1. WALLET TRANSACTION REFERENCES
-- =========================================================

ALTER TABLE wallet_transactions
    ADD COLUMN reference_number VARCHAR(50) NULL AFTER id;

-- Backfill references for existing transactions.
UPDATE wallet_transactions
SET reference_number = CONCAT(
    'WLT-TXN-',
    LPAD(id, 10, '0')
)
WHERE reference_number IS NULL;

ALTER TABLE wallet_transactions
    MODIFY COLUMN reference_number VARCHAR(50) NOT NULL,
    ADD CONSTRAINT uk_wallet_transaction_reference
        UNIQUE (reference_number);


-- =========================================================
-- 2. WALLET TOP-UP REFERENCES
-- =========================================================

ALTER TABLE wallet_topup_payments
    ADD COLUMN reference_number VARCHAR(50) NULL AFTER id;

-- Backfill references for existing top-ups.
UPDATE wallet_topup_payments
SET reference_number = CONCAT(
    'TOPUP-',
    LPAD(id, 10, '0')
)
WHERE reference_number IS NULL;

ALTER TABLE wallet_topup_payments
    MODIFY COLUMN reference_number VARCHAR(50) NOT NULL,
    ADD CONSTRAINT uk_wallet_topup_reference
        UNIQUE (reference_number);


-- =========================================================
-- 3. EVENT REGISTRATIONS
-- =========================================================

CREATE TABLE event_registrations (

    id BIGINT NOT NULL AUTO_INCREMENT,

    registration_no VARCHAR(50) NOT NULL,

    event_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,

    -- Customer information snapshot
    participant_name VARCHAR(150) NOT NULL,
    email VARCHAR(254) NOT NULL,
    phone VARCHAR(20) NOT NULL,

    -- Participant, Volunteer or Organization
    participation_role VARCHAR(30) NOT NULL DEFAULT 'Participant',

    participant_count INT NOT NULL DEFAULT 1,

    terms_accepted BOOLEAN NOT NULL DEFAULT FALSE,

    -- Registration amount snapshot
    amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    currency CHAR(3) NOT NULL DEFAULT 'INR',

    -- Payment breakdown
    wallet_amount_used DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    razorpay_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,

    payment_method VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    payment_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',

    -- Customer-facing wallet transaction reference
    wallet_transaction_reference VARCHAR(50) NULL,

    -- Razorpay references for later payment integration
    razorpay_order_id VARCHAR(100) NULL,
    razorpay_payment_id VARCHAR(100) NULL,

    registration_status VARCHAR(30) NOT NULL DEFAULT 'PENDING_PAYMENT',

    customer_note VARCHAR(1000) NULL,

    registered_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    CONSTRAINT uk_event_registration_no
        UNIQUE (registration_no),

    CONSTRAINT uk_event_registration_razorpay_order
        UNIQUE (razorpay_order_id),

    CONSTRAINT uk_event_registration_razorpay_payment
        UNIQUE (razorpay_payment_id),

    CONSTRAINT fk_event_registration_event
        FOREIGN KEY (event_id)
        REFERENCES events(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_event_registration_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_event_registration_event
        (event_id),

    INDEX idx_event_registration_user
        (user_id),

    INDEX idx_event_registration_email
        (email),

    INDEX idx_event_registration_status
        (registration_status),

    INDEX idx_event_registration_payment_status
        (payment_status),

    INDEX idx_event_registration_date
        (registered_at),

    CONSTRAINT chk_event_registration_amount
        CHECK (amount >= 0),

    CONSTRAINT chk_event_registration_wallet_amount
        CHECK (wallet_amount_used >= 0),

    CONSTRAINT chk_event_registration_razorpay_amount
        CHECK (razorpay_amount >= 0),

    CONSTRAINT chk_event_registration_participant_count
        CHECK (participant_count >= 1),

    CONSTRAINT chk_event_registration_payment_method
        CHECK (
            payment_method IN (
                'PENDING',
                'FREE',
                'WALLET',
                'RAZORPAY',
                'WALLET_RAZORPAY'
            )
        ),

    CONSTRAINT chk_event_registration_payment_status
        CHECK (
            payment_status IN (
                'PENDING',
                'NOT_REQUIRED',
                'PAID',
                'PARTIALLY_PAID',
                'FAILED',
                'REFUNDED'
            )
        ),

    CONSTRAINT chk_event_registration_status
        CHECK (
            registration_status IN (
                'PENDING_PAYMENT',
                'REGISTERED',
                'CANCELLED'
            )
        ),

    CONSTRAINT chk_event_registration_payment_split
        CHECK (
            wallet_amount_used + razorpay_amount <= amount
        )

) ENGINE=InnoDB;


-- =========================================================
-- 4. SERVICE REGISTRATIONS
-- =========================================================

CREATE TABLE service_registrations (

    id BIGINT NOT NULL AUTO_INCREMENT,

    registration_no VARCHAR(50) NOT NULL,

    service_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,

    -- Customer information snapshot
    customer_name VARCHAR(150) NOT NULL,
    email VARCHAR(254) NOT NULL,
    phone VARCHAR(20) NOT NULL,

    -- Requested appointment information
    service_date DATE NULL,
    service_time VARCHAR(30) NULL,

    quantity INT NOT NULL DEFAULT 1,

    service_duration INT NULL,

    customer_note VARCHAR(1000) NULL,

    -- Price snapshot at time of registration
    unit_price DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    currency CHAR(3) NOT NULL DEFAULT 'INR',

    -- Payment breakdown
    wallet_amount_used DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    razorpay_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00,

    payment_method VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    payment_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',

    wallet_transaction_reference VARCHAR(50) NULL,

    razorpay_order_id VARCHAR(100) NULL,
    razorpay_payment_id VARCHAR(100) NULL,

    registration_status VARCHAR(30) NOT NULL DEFAULT 'PENDING_PAYMENT',

    registered_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    CONSTRAINT uk_service_registration_no
        UNIQUE (registration_no),

    CONSTRAINT uk_service_registration_razorpay_order
        UNIQUE (razorpay_order_id),

    CONSTRAINT uk_service_registration_razorpay_payment
        UNIQUE (razorpay_payment_id),

    CONSTRAINT fk_service_registration_service
        FOREIGN KEY (service_id)
        REFERENCES services(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_service_registration_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_service_registration_service
        (service_id),

    INDEX idx_service_registration_user
        (user_id),

    INDEX idx_service_registration_email
        (email),

    INDEX idx_service_registration_status
        (registration_status),

    INDEX idx_service_registration_payment_status
        (payment_status),

    INDEX idx_service_registration_date
        (service_date),

    CONSTRAINT chk_service_registration_quantity
        CHECK (quantity >= 1),

    CONSTRAINT chk_service_registration_duration
        CHECK (service_duration IS NULL OR service_duration > 0),

    CONSTRAINT chk_service_registration_unit_price
        CHECK (unit_price >= 0),

    CONSTRAINT chk_service_registration_amount
        CHECK (amount >= 0),

    CONSTRAINT chk_service_registration_wallet_amount
        CHECK (wallet_amount_used >= 0),

    CONSTRAINT chk_service_registration_razorpay_amount
        CHECK (razorpay_amount >= 0),

    CONSTRAINT chk_service_registration_payment_method
        CHECK (
            payment_method IN (
                'PENDING',
                'FREE',
                'WALLET',
                'RAZORPAY',
                'WALLET_RAZORPAY'
            )
        ),

    CONSTRAINT chk_service_registration_payment_status
        CHECK (
            payment_status IN (
                'PENDING',
                'NOT_REQUIRED',
                'PAID',
                'PARTIALLY_PAID',
                'FAILED',
                'REFUNDED'
            )
        ),

    CONSTRAINT chk_service_registration_status
        CHECK (
            registration_status IN (
                'PENDING_PAYMENT',
                'CONFIRMED',
                'CANCELLED',
                'COMPLETED'
            )
        ),

    CONSTRAINT chk_service_registration_payment_split
        CHECK (
            wallet_amount_used + razorpay_amount <= amount
        )

) ENGINE=InnoDB;
