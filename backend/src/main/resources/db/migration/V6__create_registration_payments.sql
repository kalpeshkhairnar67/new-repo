CREATE TABLE registration_payments (
    id BIGINT NOT NULL AUTO_INCREMENT,
    registration_id BIGINT NOT NULL,
    razorpay_order_id VARCHAR(100) NOT NULL,
    razorpay_payment_id VARCHAR(100) NULL,
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'INR',
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_registration_payment_order (razorpay_order_id),
    UNIQUE KEY uk_registration_payment_payment (razorpay_payment_id),
    INDEX idx_registration_payment_registration (registration_id),
    INDEX idx_registration_payment_status (status),
    CONSTRAINT fk_registration_payment_registration
        FOREIGN KEY (registration_id) REFERENCES competition_registrations(id) ON DELETE CASCADE,
    CONSTRAINT chk_registration_payment_amount CHECK (amount >= 0)
);
