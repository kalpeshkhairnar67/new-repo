ALTER TABLE users
ADD COLUMN merchant_funding_status VARCHAR(20)
NOT NULL DEFAULT 'NOT_REQUIRED'
AFTER enabled;

ALTER TABLE users
ADD CONSTRAINT chk_users_merchant_funding_status
CHECK (
    merchant_funding_status IN (
        'NOT_REQUIRED',
        'PENDING',
        'PAID'
    )
);