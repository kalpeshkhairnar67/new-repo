-- V74: Allow PROCESSING status in order_payment_refunds for PaymentRefundRetryJob

ALTER TABLE order_payment_refunds
    DROP CHECK chk_order_payment_refunds_status;

ALTER TABLE order_payment_refunds
    ADD CONSTRAINT chk_order_payment_refunds_status
        CHECK (refund_status IN ('PENDING', 'PROCESSING', 'PROCESSED', 'FAILED'));
