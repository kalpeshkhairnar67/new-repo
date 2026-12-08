CREATE TABLE store_settings (
    id BIGINT NOT NULL,

    seller_legal_name VARCHAR(255) NOT NULL,
    seller_trade_name VARCHAR(255) NOT NULL,
    seller_address TEXT NOT NULL,
    seller_gstin VARCHAR(30) NOT NULL,
    seller_pan VARCHAR(30) NOT NULL,
    seller_email VARCHAR(150) NOT NULL,
    seller_phone VARCHAR(50) NOT NULL,
    seller_state VARCHAR(100) NOT NULL,
    seller_state_code VARCHAR(10) NOT NULL,

    shipping_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    standard_shipping_charge DECIMAL(10,2) NOT NULL DEFAULT 50.00,

    tax_inclusive BOOLEAN NOT NULL DEFAULT TRUE,
    tax_seller_state VARCHAR(100) NOT NULL,
    default_tax_rate_percent DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    shipping_tax_rate_percent DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    default_hsn VARCHAR(20) NOT NULL DEFAULT '330499',
    hsn_rates_json TEXT NOT NULL,

    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id)
) ENGINE=InnoDB;
