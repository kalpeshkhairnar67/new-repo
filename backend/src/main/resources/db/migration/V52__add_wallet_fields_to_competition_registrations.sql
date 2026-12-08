-- V52: Add wallet and razorpay breakdown columns to competition_registrations

ALTER TABLE competition_registrations
    ADD COLUMN wallet_amount_used DECIMAL(19,2) NOT NULL DEFAULT 0.00 AFTER amount,
    ADD COLUMN razorpay_amount DECIMAL(19,2) NOT NULL DEFAULT 0.00 AFTER wallet_amount_used,
    ADD COLUMN payment_method VARCHAR(30) NOT NULL DEFAULT 'RAZORPAY' AFTER razorpay_amount,
    ADD COLUMN wallet_transaction_reference VARCHAR(50) NULL AFTER payment_method,
    ADD COLUMN razorpay_order_id VARCHAR(100) NULL AFTER wallet_transaction_reference,
    ADD COLUMN razorpay_payment_id VARCHAR(100) NULL AFTER razorpay_order_id;
