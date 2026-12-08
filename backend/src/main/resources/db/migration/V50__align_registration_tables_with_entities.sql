
-- V50: Align registration tables with Java entity mappings.
-- V49 already creates the registration tables and wallet references.
-- Customer user_id remains NOT NULL in both tables.

-- =========================================================
-- 1. EVENT REGISTRATIONS
-- =========================================================

ALTER TABLE event_registrations
    CHANGE COLUMN email participant_email VARCHAR(254) NOT NULL,
    CHANGE COLUMN phone participant_phone VARCHAR(30) NOT NULL,
    MODIFY COLUMN registration_no VARCHAR(40) NOT NULL,
    MODIFY COLUMN participation_role VARCHAR(80) NOT NULL DEFAULT 'Participant',
    MODIFY COLUMN amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    MODIFY COLUMN wallet_amount_used DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    MODIFY COLUMN razorpay_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    MODIFY COLUMN customer_note TEXT NULL,
    CHANGE COLUMN registered_at created_at DATETIME(6)
        NOT NULL DEFAULT CURRENT_TIMESTAMP(6);


-- =========================================================
-- 2. SERVICE REGISTRATIONS
-- =========================================================

-- Convert empty appointment times to NULL before converting
-- the column from VARCHAR to TIME.
UPDATE service_registrations
SET service_time = NULL
WHERE service_time IS NOT NULL
  AND TRIM(service_time) = '';

ALTER TABLE service_registrations
    CHANGE COLUMN email customer_email VARCHAR(254) NOT NULL,
    CHANGE COLUMN phone customer_phone VARCHAR(30) NOT NULL,
    MODIFY COLUMN registration_no VARCHAR(40) NOT NULL,
    MODIFY COLUMN service_date DATE NOT NULL,
    MODIFY COLUMN service_time TIME NULL,
    MODIFY COLUMN unit_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    MODIFY COLUMN amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    MODIFY COLUMN wallet_amount_used DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    MODIFY COLUMN razorpay_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    MODIFY COLUMN customer_note TEXT NULL,
    CHANGE COLUMN registered_at created_at DATETIME(6)
        NOT NULL DEFAULT CURRENT_TIMESTAMP(6);
