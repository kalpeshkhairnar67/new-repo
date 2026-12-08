-- V3: Create competitions and competition registrations

CREATE TABLE competitions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(200) NOT NULL,
    type VARCHAR(100) NOT NULL DEFAULT 'Fashion Show',
    tag VARCHAR(50) NOT NULL DEFAULT 'Fashion',
    icon VARCHAR(50) NOT NULL DEFAULT 'crown',
    image_url MEDIUMTEXT,
    description TEXT,
    event_date DATE NOT NULL,
    event_time VARCHAR(50),
    venue VARCHAR(255) NOT NULL,
    fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    status VARCHAR(30) NOT NULL DEFAULT 'UPCOMING',
    max_participants INT DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    INDEX idx_competitions_status (status),
    INDEX idx_competitions_event_date (event_date),

    CONSTRAINT chk_competition_fee
        CHECK (fee >= 0)
);

CREATE TABLE competition_registrations (
    id BIGINT NOT NULL AUTO_INCREMENT,
    registration_no VARCHAR(30) NOT NULL,
    competition_id BIGINT NOT NULL,
    user_id BIGINT NULL,

    applicant_name VARCHAR(150) NOT NULL,
    email VARCHAR(254) NOT NULL,
    phone VARCHAR(20) NOT NULL,

    registration_type VARCHAR(20) NOT NULL,
    institute_name VARCHAR(200) NULL,

    amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    terms_accepted BOOLEAN NOT NULL DEFAULT FALSE,

    registered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY uk_registration_no (registration_no),
    INDEX idx_registration_email (email),
    INDEX idx_registration_competition (competition_id),
    INDEX idx_registration_status (status),

    CONSTRAINT fk_registration_competition
        FOREIGN KEY (competition_id)
        REFERENCES competitions(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_registration_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE SET NULL,

    CONSTRAINT chk_registration_type
        CHECK (registration_type IN ('Individual', 'Institute')),

    CONSTRAINT chk_registration_amount
        CHECK (amount >= 0)
);