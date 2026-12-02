-- =============================================================================
-- SR&C Least-Privilege PostgreSQL Roles & Grants (AWS RDS Reference)
-- Team 4-07 — IS 402 (402-22) & IS 404 Handoff Deliverable
--
-- Idempotent and transactional: safe to re-run as the RDS master user after
-- migrations. Matches the production grants applied by `app/src/db/bootstrap.js`
-- (`applyGrants`).
--
-- Production note: `npm run db:bootstrap` runs outside Elastic Beanstalk as the
-- RDS master user. It enables LOGIN on `srca_app`, sets its password via a
-- client-side SCRAM-SHA-256 verifier from AWS Secrets Manager, and applies the
-- exact grants below. When run standalone on a fresh DB, this script creates
-- `srca_app` as NOLOGIN so no placeholder password is ever installed.
-- =============================================================================

BEGIN;

-- 1. Create the least-privilege runtime role if it does not already exist
--    (never run the Node app as the RDS master user).
--    Created as NOLOGIN here so re-running never sets a placeholder password;
--    `npm run db:bootstrap` runs `ALTER ROLE srca_app WITH LOGIN PASSWORD ...`.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'srca_app') THEN
    CREATE ROLE srca_app
      NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
  END IF;
END $$;

-- 2. Grant CONNECT on the current database and lock down public schema DDL.
DO $$
BEGIN
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO srca_app', current_database());
END $$;

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE CREATE ON SCHEMA public FROM srca_app;

-- 3. Runtime app role: strict DML only (no DDL, no DROP/TRUNCATE, append-only audit_logs).
GRANT USAGE ON SCHEMA public TO srca_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO srca_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO srca_app;

-- Enforce append-only security on audit_logs (in addition to DB triggers).
DO $$
BEGIN
  IF to_regclass('public.audit_logs') IS NOT NULL THEN
    REVOKE UPDATE, DELETE, TRUNCATE ON TABLE public.audit_logs FROM srca_app;
  END IF;
END $$;

-- No TRUNCATE on any table in public.
REVOKE TRUNCATE ON ALL TABLES IN SCHEMA public FROM srca_app;

-- No direct access to the migration ledger (deploy-time / master-only).
DO $$
BEGIN
  IF to_regclass('public.schema_migrations') IS NOT NULL THEN
    REVOKE ALL ON TABLE public.schema_migrations FROM srca_app;
  END IF;
END $$;

-- Allow app-role predeploy preflight to read applied migration filenames/checksums
-- via the SECURITY DEFINER function added in migration 012.
DO $$
BEGIN
  IF to_regprocedure('public.applied_migrations()') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION public.applied_migrations() TO srca_app;
  END IF;
END $$;

-- Keep srca_app completely out of bootstrap's private bookkeeping schema.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'srca_ops') THEN
    REVOKE ALL ON SCHEMA srca_ops FROM PUBLIC, srca_app;
    REVOKE ALL ON ALL TABLES IN SCHEMA srca_ops FROM srca_app;
  END IF;
END $$;

-- 4. Default privileges for future tables/sequences created by the current
--    (master) role during future migrations.
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO srca_app;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO srca_app;

COMMIT;

-- =============================================================================
-- ILLUSTRATIVE ONLY — Separate `srca_migrator` role (NOT provisioned by
-- `npm run db:bootstrap` in production, where migrations run as the RDS master
-- user from an isolated operator runner). Keep for reference if a future
-- environment splits DDL ownership from the RDS master user:
--
--   DO $$
--   BEGIN
--     IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'srca_migrator') THEN
--       CREATE ROLE srca_migrator
--         NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
--     END IF;
--   END $$;
--   GRANT srca_migrator TO CURRENT_USER;
--   GRANT USAGE, CREATE ON SCHEMA public TO srca_migrator;
--   GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO srca_migrator;
--   GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO srca_migrator;
--   ALTER DEFAULT PRIVILEGES FOR ROLE srca_migrator IN SCHEMA public
--     GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO srca_app;
--   ALTER DEFAULT PRIVILEGES FOR ROLE srca_migrator IN SCHEMA public
--     GRANT USAGE, SELECT ON SEQUENCES TO srca_app;
-- =============================================================================
