-- Seeds one Super Admin account for first login to the admin panel.
-- Dev credentials only — rotate this password immediately in any shared/staging environment.
--   Email:    superadmin@baazigar11.dev
--   Password: Admin@123

INSERT INTO users (mobile_number, email, full_name, password_hash, status)
VALUES ('9999999999', 'superadmin@baazigar11.dev', 'Platform Super Admin',
        '$2a$11$Wu.4LKioI5z3wzLxzsWpWOkNQoA.U7vmrkquBVdGICOlbtkVxJn.y', 1)
ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash;

INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u, roles r
WHERE u.email = 'superadmin@baazigar11.dev' AND r.name = 'SuperAdmin'
ON CONFLICT (user_id, role_id) DO NOTHING;
