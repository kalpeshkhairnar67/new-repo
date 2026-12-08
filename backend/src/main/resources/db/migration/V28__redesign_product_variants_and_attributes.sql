

-- V28: BEAUTY PRODUCT VARIANT AND ATTRIBUTE REDESIGN
--
-- Supports:
-- 1. Simple products with global stock
-- 2. Products with multiple variant combinations
-- 3. Shade, colour, finish, volume, SPF, etc.
-- 4. Independent SKU, price and stock per combination
-- 5. Product-level and variant-level activation
-- 6. Temporary variant availability control
--

-- 1. PRODUCTS
-- Main product information and global stock.

ALTER TABLE products
    ADD COLUMN stock_quantity INT NOT NULL DEFAULT 0,
    ADD COLUMN has_variants BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN ingredients TEXT NULL,
    ADD COLUMN manufactured_by VARCHAR(200) NULL,
    ADD COLUMN marketed_by VARCHAR(200) NULL,
    ADD COLUMN manufacturing_place VARCHAR(255) NULL,
    ADD COLUMN product_length DECIMAL(10,2) NULL,
    ADD COLUMN product_width DECIMAL(10,2) NULL,
    ADD COLUMN product_height DECIMAL(10,2) NULL,
    ADD COLUMN dimension_unit VARCHAR(20) NULL,
    ADD COLUMN product_weight DECIMAL(10,2) NULL,
    ADD COLUMN weight_unit VARCHAR(20) NULL,
    ADD COLUMN hsn_code VARCHAR(20) NULL,
    ADD COLUMN cod_available BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN sku VARCHAR(100) NULL,
    ADD COLUMN mrp DECIMAL(12,2) NULL,
    ADD COLUMN selling_price DECIMAL(12,2) NULL,
    ADD CONSTRAINT chk_products_mrp
        CHECK (mrp IS NULL OR mrp > 0),
    ADD CONSTRAINT chk_products_selling_price
        CHECK (selling_price IS NULL OR selling_price > 0),
    ADD CONSTRAINT chk_products_price_order
        CHECK (
            mrp IS NULL
            OR selling_price IS NULL
            OR selling_price <= mrp
        ),
    ADD CONSTRAINT uk_products_sku UNIQUE (sku);

-- Existing product columns retained:
-- is_active
-- country_of_origin
-- shelf_life_months
-- is_returnable
-- return_window_days
-- is_free_delivery

-- 2. PRODUCT VARIANTS
-- Every row represents one purchasable combination.

ALTER TABLE product_variants
    ADD COLUMN available_for_sale BOOLEAN NOT NULL DEFAULT TRUE,
    MODIFY COLUMN customer_min_order_quantity INT NOT NULL DEFAULT 1,
    MODIFY COLUMN customer_max_order_quantity INT NOT NULL DEFAULT 5,
    MODIFY COLUMN merchant_min_order_quantity INT NOT NULL DEFAULT 10,
    MODIFY COLUMN merchant_max_order_quantity INT NULL DEFAULT NULL,
    ADD CONSTRAINT chk_variant_customer_order_limits
        CHECK (
            customer_min_order_quantity >= 1
            AND customer_max_order_quantity >= customer_min_order_quantity
        ),
    ADD CONSTRAINT chk_variant_merchant_order_limits
        CHECK (
            merchant_min_order_quantity >= 1
            AND (
                merchant_max_order_quantity IS NULL
                OR merchant_max_order_quantity >= merchant_min_order_quantity
            )
        ),
    ADD CONSTRAINT uk_product_variant_id_product
        UNIQUE (id, product_id);

-- Existing variant columns retained:
-- sku
-- variant_name
-- net_quantity
-- quantity_unit
-- selling_price
-- mrp
-- stock_quantity
-- is_default
-- is_active



-- 3. SUBCATEGORY VARIANT ATTRIBUTES
-- Defines which attributes a subcategory supports.
--
-- Examples:
-- Lipstick: Shade, Colour, Finish
-- Foundation: Shade, Skin Tone, Volume
-- Sunscreen: SPF, Volume


CREATE TABLE subcategory_variant_attributes (

    id BIGINT NOT NULL AUTO_INCREMENT,

    subcategory_id BIGINT NOT NULL,

    attribute_code VARCHAR(80) NOT NULL,
    attribute_name VARCHAR(120) NOT NULL,

    input_type VARCHAR(30) NOT NULL DEFAULT 'SELECT',

    is_required BOOLEAN NOT NULL DEFAULT FALSE,

    display_order INT NOT NULL DEFAULT 0,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    CONSTRAINT uk_subcategory_attribute_code
        UNIQUE (subcategory_id, attribute_code),

    CONSTRAINT fk_subcategory_variant_attributes_subcategory
        FOREIGN KEY (subcategory_id)
        REFERENCES subcategories(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_subcategory_variant_attributes_active
        (subcategory_id, is_active),

    CONSTRAINT chk_subcategory_attribute_input_type
        CHECK (
            input_type IN ('SELECT', 'COLOR', 'TEXT', 'NUMBER')
        ),

    CONSTRAINT chk_subcategory_attribute_order
        CHECK (display_order >= 0)

) ENGINE=InnoDB;



-- 4. PRODUCT ATTRIBUTE OPTIONS
-- Stores actual options configured for an individual product.
--
-- Example:
-- Product: Matte Lipstick
-- Attribute: Shade
-- Options: Ruby Red, Rose Pink, Wine


CREATE TABLE product_attribute_options (

    id BIGINT NOT NULL AUTO_INCREMENT,

    product_id BIGINT NOT NULL,

    subcategory_attribute_id BIGINT NOT NULL,

    option_value VARCHAR(150) NOT NULL,

    option_label VARCHAR(150) NULL,

    color_code VARCHAR(20) NULL,

    display_order INT NOT NULL DEFAULT 0,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    CONSTRAINT fk_product_attribute_options_product
        FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_product_attribute_options_attribute
        FOREIGN KEY (subcategory_attribute_id)
        REFERENCES subcategory_variant_attributes(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT uk_product_attribute_option
        UNIQUE (
            product_id,
            subcategory_attribute_id,
            option_value
        ),

    INDEX idx_product_attribute_options_product
        (product_id),

    INDEX idx_product_attribute_options_attribute
        (subcategory_attribute_id),

    -- Composite keys for variant-option mapping.
    CONSTRAINT uk_product_option_product_attribute
        UNIQUE (id, product_id, subcategory_attribute_id),

    CONSTRAINT chk_product_attribute_option_order
        CHECK (display_order >= 0)

) ENGINE=InnoDB;



-- 5. PRODUCT VARIANT OPTION VALUES
-- Connects each purchasable variant to its selected options.
--
-- Example:
-- SKU: FDN-30-IV
-- Volume: 30 ml
-- Shade: Ivory
--
-- One variant can have only ONE selected option
-- for each attribute.


CREATE TABLE product_variant_option_values (

    id BIGINT NOT NULL AUTO_INCREMENT,

    product_id BIGINT NOT NULL,

    variant_id BIGINT NOT NULL,

    subcategory_attribute_id BIGINT NOT NULL,

    product_attribute_option_id BIGINT NOT NULL,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    CONSTRAINT fk_variant_option_values_variant
        FOREIGN KEY (variant_id, product_id)
        REFERENCES product_variants(id, product_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_variant_option_values_option
        FOREIGN KEY (
            product_attribute_option_id,
            product_id,
            subcategory_attribute_id
        )
        REFERENCES product_attribute_options(
            id,
            product_id,
            subcategory_attribute_id
        )
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    -- Prevents assigning two different shades/options
    -- for the same attribute to one variant.
    CONSTRAINT uk_variant_attribute
        UNIQUE (variant_id, subcategory_attribute_id),

    INDEX idx_variant_option_values_variant
        (variant_id),

    INDEX idx_variant_option_values_option
        (product_attribute_option_id),

    INDEX idx_variant_option_values_attribute
        (subcategory_attribute_id)

) ENGINE=InnoDB;
