-- Add the roles required by the new account model.
INSERT INTO roles (name)
VALUES
    ('CUSTOMER'),
    ('MERCHANT')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Preserve any existing USER assignments by converting them to CUSTOMER.
INSERT IGNORE INTO user_roles (user_id, role_id)
SELECT old_assignment.user_id, customer_role.id
FROM user_roles old_assignment
JOIN roles old_role
    ON old_role.id = old_assignment.role_id
JOIN roles customer_role
    ON customer_role.name = 'CUSTOMER'
WHERE old_role.name = 'USER';

-- Remove the old USER assignments and role.
DELETE ur
FROM user_roles ur
JOIN roles r ON r.id = ur.role_id
WHERE r.name = 'USER';

DELETE FROM roles
WHERE name = 'USER';