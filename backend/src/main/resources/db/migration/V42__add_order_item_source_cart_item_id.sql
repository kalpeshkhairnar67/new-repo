ALTER TABLE order_items
    ADD COLUMN source_cart_item_id BIGINT NULL,
    ADD INDEX idx_order_items_source_cart_item (source_cart_item_id);
