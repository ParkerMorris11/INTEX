-- IS 402 Vertical-Slice Read-Only Proof Queries
-- READ-ONLY: every statement below is a SELECT. Nothing is created, changed or deleted.
-- Run it as the owner or an admin database login. srca_app cannot read schema_migrations.
-- This is not proof of create, update or delete. Requirement 402-09 still needs its screenshot.
-- Safe for test/demo evidence only; never run writes against production.
-- Excludes personal emails, phone numbers, financial notes, and session payloads.

-- 1. Applied migration ledger count & latest migration
SELECT COUNT(*) AS applied_count, MAX(filename) AS latest_migration
  FROM schema_migrations;

-- 2. Pillar & approved field-entry totals (aggregate only, no PII)
SELECT p.slug,
       p.name,
       COUNT(fe.id) FILTER (WHERE fe.review_status = 'approved') AS approved_entries,
       COALESCE(SUM(fe.people_served) FILTER (WHERE fe.review_status = 'approved'), 0) AS total_people_served
  FROM pillars p
  LEFT JOIN field_entries fe ON fe.pillar_id = p.id
 GROUP BY p.id, p.slug, p.name
 ORDER BY p.display_order;

-- 3. Synthetic inquiry pipeline summary (counts by type & status, no personal fields)
SELECT inquiry_type, status, COUNT(*) AS inquiry_count
  FROM inquiries
 GROUP BY inquiry_type, status
 ORDER BY inquiry_type, status;

-- 4. Append-only audit log verification (action counts only)
SELECT action_type, target_table, COUNT(*) AS event_count
  FROM audit_logs
 GROUP BY action_type, target_table
 ORDER BY event_count DESC, action_type
 LIMIT 20;
