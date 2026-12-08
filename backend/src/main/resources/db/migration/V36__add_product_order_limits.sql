ALTER TABLE products
    ADD COLUMN customer_min_order_quantity INT NOT NULL DEFAULT 1,
    ADD COLUMN customer_max_order_quantity INT NOT NULL DEFAULT 5,
    ADD COLUMN merchant_min_order_quantity INT NOT NULL DEFAULT 10,
    ADD COLUMN merchant_max_order_quantity INT NULL DEFAULT NULL,
    ADD CONSTRAINT chk_products_customer_order_limits
        CHECK (
            customer_min_order_quantity >= 1
            AND customer_max_order_quantity >= customer_min_order_quantity
        ),
    ADD CONSTRAINT chk_products_merchant_order_limits
        CHECK (
            merchant_min_order_quantity >= 1
            AND (
                merchant_max_order_quantity IS NULL
                OR merchant_max_order_quantity >= merchant_min_order_quantity
            )
        );
