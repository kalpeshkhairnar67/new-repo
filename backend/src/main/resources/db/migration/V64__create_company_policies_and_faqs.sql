-- V64: Create Company Policies and Company FAQs

-- 1. COMPANY POLICIES
CREATE TABLE company_policies (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,

    policy_group VARCHAR(60) NOT NULL,
    policy_type VARCHAR(60) NOT NULL,

    title VARCHAR(200) NOT NULL,
    content LONGTEXT NOT NULL,

    display_order INT NOT NULL DEFAULT 0,

    version INT NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    effective_from DATE NULL,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uk_policy_type_version (policy_type, version),
    INDEX idx_policy_group (policy_group),
    INDEX idx_policy_active (is_active)
);


-- 2. COMPANY FAQs
CREATE TABLE company_faqs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,

    category VARCHAR(80) NOT NULL,

    question VARCHAR(500) NOT NULL,
    answer LONGTEXT NOT NULL,

    display_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_company_faq_category (category),
    INDEX idx_company_faq_active (is_active)
);