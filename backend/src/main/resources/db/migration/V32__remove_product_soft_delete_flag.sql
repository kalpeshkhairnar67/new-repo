ALTER TABLE products
    DROP INDEX idx_products_deleted,
    DROP COLUMN is_deleted;
