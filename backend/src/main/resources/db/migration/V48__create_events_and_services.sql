-- V48: Create events (including awareness campaigns) and services.
-- EVENT and AWARENESS records share the events table and are distinguished
-- by content_type. This matches the EventForm contentType field.

CREATE TABLE events (
    id BIGINT NOT NULL AUTO_INCREMENT,

    content_type VARCHAR(20) NOT NULL DEFAULT 'EVENT',
    title VARCHAR(200) NOT NULL,
    category VARCHAR(120) NOT NULL,
    tag VARCHAR(100) NOT NULL,
    short_description VARCHAR(500) NOT NULL,
    description TEXT NULL,
    objectives TEXT NULL,
    highlights TEXT NULL,

    start_date DATE NOT NULL,
    end_date DATE NULL,
    start_time VARCHAR(30) NULL,
    end_time VARCHAR(30) NULL,

    venue VARCHAR(255) NULL,
    address VARCHAR(500) NULL,
    city VARCHAR(120) NULL,
    mode VARCHAR(20) NOT NULL DEFAULT 'OFFLINE',

    fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    max_participants INT NULL,
    eligibility TEXT NULL,
    benefits TEXT NULL,

    organizer_name VARCHAR(150) NULL,
    organizer_email VARCHAR(254) NULL,
    organizer_phone VARCHAR(30) NULL,
    volunteer_requirements TEXT NULL,
    target_audience TEXT NULL,

    image_url MEDIUMTEXT NULL,
    brochure_url MEDIUMTEXT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),
    INDEX idx_events_content_type (content_type),
    INDEX idx_events_status (status),
    INDEX idx_events_start_date (start_date),
    INDEX idx_events_category (category),

    CONSTRAINT chk_events_content_type
        CHECK (content_type IN ('EVENT', 'AWARENESS')),
    CONSTRAINT chk_events_mode
        CHECK (mode IN ('OFFLINE', 'ONLINE')),
    CONSTRAINT chk_events_fee
        CHECK (fee >= 0),
    CONSTRAINT chk_events_max_participants
        CHECK (max_participants IS NULL OR max_participants >= 1),
    CONSTRAINT chk_events_date_range
        CHECK (end_date IS NULL OR end_date >= start_date)
) ENGINE=InnoDB;

CREATE TABLE services (
    id BIGINT NOT NULL AUTO_INCREMENT,

    name VARCHAR(200) NOT NULL,
    category VARCHAR(120) NOT NULL,
    short_description VARCHAR(500) NOT NULL,
    description TEXT NOT NULL,

    price DECIMAL(10, 2) NOT NULL,
    pricing_type VARCHAR(30) NOT NULL DEFAULT 'FIXED',
    duration INT NULL,

    inclusions JSON NULL,
    preparation_instructions TEXT NULL,
    booking_instructions TEXT NULL,

    image_url MEDIUMTEXT NULL,
    gallery JSON NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',

    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),
    INDEX idx_services_status (status),
    INDEX idx_services_category (category),
    INDEX idx_services_name (name),

    CONSTRAINT chk_services_price
        CHECK (price >= 0),
    CONSTRAINT chk_services_duration
        CHECK (duration IS NULL OR duration > 0),
    CONSTRAINT chk_services_pricing_type
        CHECK (pricing_type IN ('FIXED', 'STARTING_FROM', 'QUOTE')),
    CONSTRAINT chk_services_status
        CHECK (status IN ('ACTIVE', 'INACTIVE'))
) ENGINE=InnoDB;
