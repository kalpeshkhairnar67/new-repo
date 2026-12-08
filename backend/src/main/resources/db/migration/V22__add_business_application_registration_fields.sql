
-- Add fields collected by the updated business registration form.
-- Nullable so existing applications remain valid.

ALTER TABLE business_applications
    ADD COLUMN gstin VARCHAR(15) NULL AFTER registration_no,
    ADD COLUMN state VARCHAR(100) NULL AFTER country,
    ADD COLUMN id_proof_type VARCHAR(50) NULL AFTER address;
