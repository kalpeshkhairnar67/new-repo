CREATE TABLE cod_collections (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id BIGINT NOT NULL UNIQUE,
    amount DECIMAL(19, 2) NOT NULL,
    collection_mode VARCHAR(30) NOT NULL DEFAULT 'CASH',
    collected_by_email VARCHAR(254) NULL,
    reference_note VARCHAR(255) NULL,
    collected_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_cod_collections_order FOREIGN KEY (order_id) REFERENCES orders(id)
);

CREATE INDEX idx_cod_collections_collected_at ON cod_collections (collected_at DESC);
