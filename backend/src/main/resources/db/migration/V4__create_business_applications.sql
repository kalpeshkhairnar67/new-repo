-- V8: Business registration (details -> documents -> verification code -> admin approval)
-- A User row is created only when an admin approves the application.

CREATE TABLE business_applications (
    id BIGINT NOT NULL AUTO_INCREMENT,
    draft_token VARCHAR(64) NOT NULL,

    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    password_hash VARCHAR(255) NOT NULL,

    business_name VARCHAR(150) NOT NULL,
    business_type VARCHAR(50),
    registration_no VARCHAR(100),
    country VARCHAR(100) NOT NULL,
    city VARCHAR(100) NOT NULL,
    address VARCHAR(255) NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',

    verification_code_hash VARCHAR(100),
    code_expires_at DATETIME(6),
    code_sent_at DATETIME(6),
    code_attempts INT NOT NULL DEFAULT 0,
    verified_at DATETIME(6),

    rejection_reason VARCHAR(500),
    reviewed_by VARCHAR(255),
    reviewed_at DATETIME(6),
    user_id BIGINT NULL,

    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,

    PRIMARY KEY (id),
    UNIQUE KEY uk_business_app_token (draft_token),
    UNIQUE KEY uk_business_app_email (email),
    INDEX idx_business_app_status (status),

    CONSTRAINT fk_business_app_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE business_documents (
    id BIGINT NOT NULL AUTO_INCREMENT,
    application_id BIGINT NOT NULL,
    doc_type VARCHAR(30) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    content_type VARCHAR(100) NOT NULL,
    size_bytes BIGINT NOT NULL,
    stored_path VARCHAR(500) NOT NULL,
    uploaded_at DATETIME(6) NOT NULL,

    PRIMARY KEY (id),
    UNIQUE KEY uk_business_doc_type (application_id, doc_type),

    CONSTRAINT fk_business_doc_app
        FOREIGN KEY (application_id) REFERENCES business_applications(id) ON DELETE CASCADE
);
