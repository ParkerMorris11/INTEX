# Backups and restore test

IS 403 `CL-F05` · IS 404 `404-01`

## TL;DR

- **Backups exist.** RDS keeps automated daily backups for 7 days, encrypted, and deletion protection is on.
- **A restore has not been tested.** The table at the bottom is blank and marked "not yet run". Do not claim a restore until it is filled in.
- The test: restore the latest snapshot to a temporary database, check a few rows, delete it. Plan for roughly an hour by console (our estimate, not measured). The PDF estimates a real restore at minutes to about an hour.

## What exists today

From `docs/is404/evidence/rds-srca-db.txt` (checked 2026-12-01 11:42 MST) and `docs/is404/IS404_PDF.md`:

| Item | Value |
|---|---|
| Database | `srca-db`, PostgreSQL 16.13, `db.t4g.micro`, 20 GiB `gp3`, single-AZ in `ap-southeast-2b` |
| Automated backups | Retention 7 days, window 14:54 to 15:24 UTC, point-in-time restore available |
| Encryption | Storage encrypted (KMS) |
| Deletion protection | On; snapshots copy tags |
| Manual snapshots | `srca-db-pre-012-202612011204` and `srca-db-pre-013-202612011500` (PDF section 6, 7) |
| Not covered | Uploaded files outside the database (`PHOTO_STORAGE`, S3): needs confirmation of any backup. Secrets Manager values are not in these backups |
| Recovery objective | PDF states up to about 5 minutes of data loss and minutes to about an hour to restore. These are estimates, not measured |

## Restore test runbook (AWS console)

Safe by design: it creates a **new, separate** database. It never touches `srca-db`. Use the same region (`ap-southeast-2`). Name the test database `srca-restore-test`.

1. RDS, Snapshots. Pick the newest automated snapshot of `srca-db` (or a manual one). Note its time.
2. Actions, Restore snapshot. Set DB instance identifier `srca-restore-test`.
3. Choose the cheapest class (`db.t4g.micro`), single-AZ, the same VPC and DB subnet group as `srca-db`.
4. **Public access: No.** Security group: use the existing database security group, so it stays reachable only from the app side. If deletion protection is offered, leave it off for this throwaway copy (whether restores default to off: needs confirmation).
5. Start the timer when you click Restore. Stop it when status is **Available**. Record it below.
6. Connecting is **not pre-arranged**. On 2026-12-01 the SSM policy was detached from the web role (23:14 MST), the helper key was made inactive and the master secret was rotated ([`IS404_PDF.md`](../is404/IS404_PDF.md) section 2). So this step needs a deliberate, temporary, owner-approved access step (Parker's OK first, AGENTS.md). Follow the short-lived SSM-only runner pattern in [`RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`](../is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md). Use a read-only login only. The restored copy carries the same logins as `srca-db`: use `srca_app`, whose secret is `srca/app`. The master secret is for schema work only and is denied to the web role, so do not use it for this test. When the checks are done, remove the temporary access again (terminate the runner, delete its role and policies) and confirm it. Do not open the database to the internet.
7. Run read-only checks and record them: `SELECT count(*)` on `inquiries`, `users` and `audit_logs`; the newest `created_at` in `inquiries`; and `SELECT count(*) FROM schema_migrations` (or the migration ledger table). Compare with the live app's admin view. Row counts on a restore from an older snapshot should be equal to or lower than live.
8. **Delete `srca-restore-test`.** RDS, Databases, Actions, Delete. Choose no final snapshot and no retained backups. Confirm it is gone from the list.
9. Check Billing next day shows no `srca-restore-test` line.
10. Fill in the results table and add a redacted screenshot to `docs/is404/evidence/`. No endpoints, account numbers or passwords.

## Results (not yet run)

| Field | Result |
|---|---|
| Status | **not yet run** |
| Date and tester | |
| Snapshot used (name and time) | |
| Restore time (click to Available) | |
| Data recency (newest inquiry in restored copy vs live) | |
| Row counts: inquiries / users / audit_logs | |
| Migration count matches live | |
| Test database deleted (time) | |
| Notes | |
