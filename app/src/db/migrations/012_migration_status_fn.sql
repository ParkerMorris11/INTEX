-- =============================================================================
-- 012_migration_status_fn.sql  —  Read-only migration status for the app role.
--
-- The EB predeploy check (src/db/preflight.js) signs in as srca_app, not the
-- RDS master, and must stop a deploy whose migrations are not applied yet. The
-- app role has no access to schema_migrations (only the master writes the
-- ledger), so this SECURITY DEFINER function returns each applied filename and
-- its checksum (no write access), so an edited, already-applied file is caught.
-- bootstrap.js grants EXECUTE on it to the app role; nobody else gets it.
-- =============================================================================
CREATE OR REPLACE FUNCTION public.applied_migrations()
  RETURNS TABLE (filename text, checksum text)
  LANGUAGE sql STABLE SECURITY DEFINER
  SET search_path = pg_catalog, pg_temp
  AS $$ SELECT m.filename::text, m.checksum::text FROM public.schema_migrations m ORDER BY m.filename $$;

REVOKE ALL ON FUNCTION public.applied_migrations() FROM PUBLIC;
