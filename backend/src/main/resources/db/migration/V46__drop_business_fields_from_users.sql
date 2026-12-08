-- V46: Drop business-specific and legacy columns from users table
-- Business data is maintained in business_applications, and delivery addresses in user_addresses

ALTER TABLE users
    DROP CONSTRAINT chk_users_merchant_funding_status;

ALTER TABLE users
    DROP COLUMN country,
    DROP COLUMN city,
    DROP COLUMN registration_no,
    DROP COLUMN business_type,
    DROP COLUMN business_name,
    DROP COLUMN gstin,
    DROP COLUMN merchant_funding_status;
