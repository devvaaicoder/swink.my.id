-- Developer is an explicit operator role, not an expiring paid subscription.
-- Preserve the existing operator's verified role; never promote by email or client claims.
UPDATE users SET plan='xlv',plan_expires_at=NULL
WHERE role='developer' AND (plan<>'xlv' OR plan_expires_at IS NOT NULL);
CREATE TRIGGER IF NOT EXISTS developer_lifetime_insert
BEFORE INSERT ON users WHEN NEW.role='developer' AND (NEW.plan<>'xlv' OR NEW.plan_expires_at IS NOT NULL)
BEGIN SELECT RAISE(ABORT, 'developer_lifetime_plan_required'); END;
CREATE TRIGGER IF NOT EXISTS developer_lifetime_update
BEFORE UPDATE OF role,plan,plan_expires_at ON users WHEN NEW.role='developer' AND (NEW.plan<>'xlv' OR NEW.plan_expires_at IS NOT NULL)
BEGIN SELECT RAISE(ABORT, 'developer_lifetime_plan_required'); END;
