-- 1. BRANDS
CREATE TABLE brands (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(150) NOT NULL,
    slug VARCHAR(180) NOT NULL,
    description TEXT,
    logo_url VARCHAR(1000),
    website_url VARCHAR(1000),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    CONSTRAINT uk_brands_name UNIQUE (name),
    CONSTRAINT uk_brands_slug UNIQUE (slug)
) ENGINE=InnoDB;

-- 2. CATEGORIES
CREATE TABLE categories (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(120) NOT NULL,
    slug VARCHAR(150) NOT NULL,
    description TEXT,
    image_url VARCHAR(1000),
    display_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    CONSTRAINT uk_categories_name UNIQUE (name),
    CONSTRAINT uk_categories_slug UNIQUE (slug),
    CONSTRAINT chk_categories_display_order CHECK (display_order >= 0)
) ENGINE=InnoDB;

-- 3. SUBCATEGORIES
CREATE TABLE subcategories (
    id BIGINT NOT NULL AUTO_INCREMENT,
    category_id BIGINT NOT NULL,
    name VARCHAR(120) NOT NULL,
    slug VARCHAR(150) NOT NULL,
    description TEXT,
    display_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    CONSTRAINT uk_subcategories_category_slug
        UNIQUE (category_id, slug),

    CONSTRAINT uk_subcategories_category_name
        UNIQUE (category_id, name),

    CONSTRAINT fk_subcategories_category
        FOREIGN KEY (category_id)
        REFERENCES categories(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_subcategories_category (category_id),

    CONSTRAINT chk_subcategories_display_order
        CHECK (display_order >= 0)
) ENGINE=InnoDB;

-- 4. PRODUCTS
CREATE TABLE products (
    id BIGINT NOT NULL AUTO_INCREMENT,
    brand_id BIGINT NULL,
    category_id BIGINT NOT NULL,
    subcategory_id BIGINT NULL,

    name VARCHAR(200) NOT NULL,
    slug VARCHAR(220) NOT NULL,
    description TEXT NOT NULL,
    suitable_for VARCHAR(500),
    shelf_life_months INT,
    country_of_origin VARCHAR(100),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    CONSTRAINT uk_products_slug UNIQUE (slug),

    CONSTRAINT fk_products_brand
        FOREIGN KEY (brand_id)
        REFERENCES brands(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_products_category
        FOREIGN KEY (category_id)
        REFERENCES categories(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_products_subcategory
        FOREIGN KEY (subcategory_id)
        REFERENCES subcategories(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_products_brand (brand_id),
    INDEX idx_products_category (category_id),
    INDEX idx_products_subcategory (subcategory_id),
    INDEX idx_products_active (is_active),
    INDEX idx_products_created_at (created_at),

    CONSTRAINT chk_products_shelf_life
        CHECK (shelf_life_months IS NULL OR shelf_life_months > 0)
) ENGINE=InnoDB;


-- 5. PRODUCT VARIANTS

CREATE TABLE product_variants (
    id BIGINT NOT NULL AUTO_INCREMENT,
    product_id BIGINT NOT NULL,

    sku VARCHAR(100) NOT NULL,
    variant_name VARCHAR(100) NOT NULL,
    net_quantity DECIMAL(10,2),
    quantity_unit VARCHAR(30),

    selling_price DECIMAL(12,2) NOT NULL,
    mrp DECIMAL(12,2),

    stock_quantity INT NOT NULL DEFAULT 0,

    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    CONSTRAINT uk_product_variants_sku UNIQUE (sku),
    CONSTRAINT uk_product_variant_name
        UNIQUE (product_id, variant_name),

    CONSTRAINT fk_product_variants_product
        FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_variants_product (product_id),
    INDEX idx_variants_active (is_active),

    CONSTRAINT chk_variant_price
        CHECK (selling_price > 0),

    CONSTRAINT chk_variant_mrp
        CHECK (mrp IS NULL OR mrp >= selling_price),

    CONSTRAINT chk_variant_stock
        CHECK (stock_quantity >= 0),

    CONSTRAINT chk_variant_quantity
        CHECK (
            (net_quantity IS NULL AND quantity_unit IS NULL)
            OR
            (net_quantity > 0 AND quantity_unit IS NOT NULL)
        )
) ENGINE=InnoDB;


-- 6. PRODUCT IMAGES
CREATE TABLE product_images (
    id BIGINT NOT NULL AUTO_INCREMENT,
    product_id BIGINT NOT NULL,
    variant_id BIGINT NULL,

    image_url VARCHAR(1000) NOT NULL,
    image_label VARCHAR(150),

    image_type ENUM('MAIN', 'GALLERY') NOT NULL DEFAULT 'GALLERY',
    display_order INT NOT NULL DEFAULT 0,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    CONSTRAINT fk_product_images_product
        FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_product_images_variant
        FOREIGN KEY (variant_id)
        REFERENCES product_variants(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_product_images_product (product_id),
    INDEX idx_product_images_variant (variant_id),

    CONSTRAINT chk_product_images_display_order
        CHECK (display_order >= 0)
) ENGINE=InnoDB;


-- 7. PRODUCT BULLETS
CREATE TABLE product_bullets (
    id BIGINT NOT NULL AUTO_INCREMENT,
    product_id BIGINT NOT NULL,
    bullet_text VARCHAR(500) NOT NULL,
    display_order INT NOT NULL DEFAULT 0,

    PRIMARY KEY (id),

    CONSTRAINT fk_product_bullets_product
        FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_product_bullets_product (product_id),

    CONSTRAINT chk_product_bullets_display_order
        CHECK (display_order >= 0)
) ENGINE=InnoDB;


-- 8. PRODUCT SPECIFICATIONS
CREATE TABLE product_specifications (
    id BIGINT NOT NULL AUTO_INCREMENT,
    product_id BIGINT NOT NULL,
    specification_name VARCHAR(150) NOT NULL,
    specification_value VARCHAR(500) NOT NULL,
    display_order INT NOT NULL DEFAULT 0,

    PRIMARY KEY (id),

    CONSTRAINT fk_product_specifications_product
        FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_product_specifications_product (product_id),

    CONSTRAINT chk_product_specifications_display_order
        CHECK (display_order >= 0)
) ENGINE=InnoDB;


-- 9. PRODUCT REVIEWS
CREATE TABLE product_reviews (
    id BIGINT NOT NULL AUTO_INCREMENT,
    product_id BIGINT NOT NULL,
    customer_id BIGINT NOT NULL,

    rating TINYINT NOT NULL,
    title VARCHAR(150) NOT NULL,
    review_text VARCHAR(500) NOT NULL,

    status ENUM('PENDING', 'APPROVED', 'REJECTED')
        NOT NULL DEFAULT 'PENDING',

    is_verified_purchase BOOLEAN NOT NULL DEFAULT FALSE,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    CONSTRAINT uk_product_review_customer
        UNIQUE (product_id, customer_id),

    CONSTRAINT fk_product_reviews_product
        FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_product_reviews_customer
        FOREIGN KEY (customer_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_reviews_product_status (product_id, status),
    INDEX idx_reviews_customer (customer_id),

    CONSTRAINT chk_product_review_rating
        CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB;


-- 10. HOMEPAGE PRODUCT PLACEMENTS
CREATE TABLE homepage_product_placements (
    id BIGINT NOT NULL AUTO_INCREMENT,
    product_id BIGINT NOT NULL,

    section_type ENUM(
        'FEATURED',
        'DEALS',
        'NEW_ARRIVALS',
        'BESTSELLERS',
        'TRENDING'
    ) NOT NULL,

    display_title VARCHAR(150),
    display_subtitle VARCHAR(255),
    badge_text VARCHAR(50),

    display_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    start_at DATETIME NULL,
    end_at DATETIME NULL,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    CONSTRAINT uk_homepage_section_product
        UNIQUE (section_type, product_id),

    CONSTRAINT fk_homepage_placements_product
        FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_homepage_section_active_order
        (section_type, is_active, display_order),

    CONSTRAINT chk_homepage_display_order
        CHECK (display_order >= 0),

    CONSTRAINT chk_homepage_dates
        CHECK (
            start_at IS NULL
            OR end_at IS NULL
            OR end_at > start_at
        )
) ENGINE=InnoDB;
