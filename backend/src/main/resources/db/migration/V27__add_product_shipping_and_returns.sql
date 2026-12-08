-- Migration V27: Add is_returnable, return_window_days, is_free_delivery to products
ALTER TABLE products
    ADD COLUMN is_returnable BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN return_window_days INT NOT NULL DEFAULT 0,
    ADD COLUMN is_free_delivery BOOLEAN NOT NULL DEFAULT TRUE;
