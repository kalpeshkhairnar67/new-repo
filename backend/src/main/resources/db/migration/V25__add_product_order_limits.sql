ALTER TABLE product_variants
ADD COLUMN customer_min_order_quantity INT NULL DEFAULT 1,
ADD COLUMN customer_max_order_quantity INT NULL DEFAULT 5,
ADD COLUMN merchant_min_order_quantity INT NULL DEFAULT 10,
ADD COLUMN merchant_max_order_quantity INT NULL DEFAULT NULL;

