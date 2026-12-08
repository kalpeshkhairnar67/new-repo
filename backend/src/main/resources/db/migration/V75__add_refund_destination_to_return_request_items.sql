ALTER TABLE return_request_items
    ADD COLUMN refund_destination VARCHAR(25) NOT NULL DEFAULT 'ORIGINAL_SOURCE';
