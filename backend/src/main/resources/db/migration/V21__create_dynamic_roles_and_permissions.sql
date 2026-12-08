-- V21: Add database-backed permissions and role-permission assignments.
-- Schema only. Permission catalogue data is intentionally NOT seeded here.
-- Existing roles and user_roles assignments are preserved.

ALTER TABLE roles
    MODIFY COLUMN name VARCHAR(100) NOT NULL,
    ADD COLUMN description VARCHAR(255) NULL,
    ADD COLUMN is_system BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    ADD COLUMN updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
        ON UPDATE CURRENT_TIMESTAMP(6);

-- Protect built-in account roles from normal role-management operations.
UPDATE roles
SET is_system = TRUE
WHERE name IN ('CUSTOMER', 'MERCHANT', 'ADMIN', 'SUPER_ADMIN');

CREATE TABLE permissions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    code VARCHAR(100) NOT NULL,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(255) NULL,
    module VARCHAR(50) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    PRIMARY KEY (id),

    CONSTRAINT uk_permissions_code UNIQUE (code),

    INDEX idx_permissions_module (module),
    INDEX idx_permissions_active (is_active)
) ENGINE=InnoDB;

CREATE TABLE role_permissions (
    role_id BIGINT NOT NULL,
    permission_id BIGINT NOT NULL,
    assigned_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    PRIMARY KEY (role_id, permission_id),

    INDEX idx_role_permissions_permission (permission_id),

    CONSTRAINT fk_role_permissions_role
        FOREIGN KEY (role_id)
        REFERENCES roles(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_role_permissions_permission
        FOREIGN KEY (permission_id)
        REFERENCES permissions(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;