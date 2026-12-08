-- V45: Drop obsolete address column from users table
-- Addresses are now managed via user_addresses table

ALTER TABLE users DROP COLUMN address;
