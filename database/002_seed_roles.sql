-- Seed the four fixed platform roles. Permissions are left empty in Sprint 1 —
-- role checks are done by role name (see RoleNames.cs); fine-grained permission
-- assignment is wired into role_permissions for a later sprint.

INSERT INTO roles (name, description) VALUES
    ('SuperAdmin', 'Full access to the admin panel and all platform settings'),
    ('GameManager', 'Manages matches, fantasy contests and predictions'),
    ('SupportExecutive', 'Handles player support tickets and read-only reports'),
    ('Player', 'Mobile app end user')
ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description;
