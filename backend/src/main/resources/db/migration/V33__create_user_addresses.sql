
-- V33: Customer saved delivery addresses

CREATE TABLE user_addresses (
    id BIGINT NOT NULL AUTO_INCREMENT,

    user_id BIGINT NOT NULL,

    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL,

    address_line1 VARCHAR(255) NOT NULL,
    address_line2 VARCHAR(255) NULL,
    landmark VARCHAR(150) NULL,

    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NULL,
    postal_code VARCHAR(20) NULL,
    country VARCHAR(100) NOT NULL,

    address_type VARCHAR(20) NOT NULL DEFAULT 'HOME',

    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    CONSTRAINT fk_user_addresses_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    INDEX idx_user_addresses_user (user_id),
    INDEX idx_user_addresses_default (user_id, is_default),
    INDEX idx_user_addresses_active (user_id, is_active),

    CONSTRAINT chk_user_address_type
        CHECK (
            address_type IN ('HOME', 'WORK', 'OTHER')
        )

) ENGINE=InnoDB;


-- Copy existing registration addresses into the address book.
-- Only users with an existing address are migrated.

INSERT INTO user_addresses (
    user_id,
    full_name,
    phone,
    address_line1,
    city,
    country,
    address_type,
    is_default,
    is_active
)
SELECT
    id,
    name,
    phone,
    address,
    city,
    country,
    'HOME',
    TRUE,
    TRUE
FROM users
WHERE address IS NOT NULL
  AND TRIM(address) <> ''
  AND city IS NOT NULL
  AND TRIM(city) <> ''
  AND country IS NOT NULL
  AND TRIM(country) <> '';
