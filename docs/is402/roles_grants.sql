-- =============================================================================
-- SR&C Least-Privilege PostgreSQL Roles & Grants (AWS RDS Bootstrap)
-- Team 4-07 — IS 402 (402-22) & IS 404 Handoff Deliverable
-- Run ONCE as the RDS master user after creating the database.
-- Replace <MIGRATOR_PASS> and <APP_PASS> with AWS Secrets Manager values.
-- =============================================================================

-- 1. Create dedicated roles (never run the Node app as the RDS master user)
CREATE ROLE srca_migrator LOGIN PASSWORD '<MIGRATOR_PASS>';
CREATE ROLE srca_app      LOGIN PASSWORD '<APP_PASS>';

-- 1b. Let the admin user act for srca_migrator. Required on managed Postgres
--     (RDS, Neon) where the master user is not a superuser: without it, step 5
--     fails with "permission denied to change default privileges" and step 6
--     cannot transfer ownership.
GRANT srca_migrator TO CURRENT_USER;

-- 2. Lock down public schema creation
REVOKE CREATE ON SCHEMA public FROM PUBLIC;

-- 3. Migrator role: owns schema DDL (runs migrations only)
GRANT USAGE, CREATE ON SCHEMA public TO srca_migrator;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO srca_migrator;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO srca_migrator;

-- 4. Runtime app role: strict DML only (no DDL, no DROP/TRUNCATE, audit_logs append-only)
GRANT USAGE ON SCHEMA public TO srca_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO srca_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO srca_app;

-- Enforce append-only security on audit_logs (in addition to DB triggers)
REVOKE UPDATE, DELETE, TRUNCATE ON TABLE audit_logs FROM srca_app;
-- No TRUNCATE on any table, and no access to the migration ledger (deploy-time only).
REVOKE TRUNCATE ON ALL TABLES IN SCHEMA public FROM srca_app;
REVOKE ALL ON TABLE schema_migrations FROM srca_app;
-- (On AWS, npm run db:bootstrap applies the same rules and also keeps srca_app
--  out of its srca_ops bookkeeping schema; it then checks the effective privileges.)

-- 5. Default privileges for future tables created by srca_migrator
ALTER DEFAULT PRIVILEGES FOR ROLE srca_migrator IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO srca_app;

ALTER DEFAULT PRIVILEGES FOR ROLE srca_migrator IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO srca_app;

-- 6. Hand ownership of the existing schema objects to srca_migrator.
--    Why: Postgres only lets a table's OWNER run ALTER TABLE. srca_init.sql runs as
--    the master user, so without this step later migrations (009+) fail as
--    srca_migrator with "must be owner of table ...". Verified on PG 16 (see
--    docs/is402/SQL_VERIFICATION.md). On RDS the master user created
--    srca_migrator, so it may grant itself membership to transfer ownership.
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I OWNER TO srca_migrator', r.tablename);
  END LOOP;
  FOR r IN SELECT viewname FROM pg_views WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER VIEW public.%I OWNER TO srca_migrator', r.viewname);
  END LOOP;
  FOR r IN SELECT p.oid::regprocedure AS sig FROM pg_proc p
           JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public' LOOP
    EXECUTE format('ALTER ROUTINE %s OWNER TO srca_migrator', r.sig);
  END LOOP;
END $$;
-- Sequences owned by identity/serial columns move with their table automatically.
-- Re-apply the audit_logs restriction after the ownership change (owner grants are unaffected for srca_app).
REVOKE UPDATE, DELETE, TRUNCATE ON TABLE audit_logs FROM srca_app;
REVOKE TRUNCATE ON ALL TABLES IN SCHEMA public FROM srca_app;
REVOKE ALL ON TABLE schema_migrations FROM srca_app;
