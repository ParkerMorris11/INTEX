# Admin PR Stack Review & Validation Report (`#27` → `#55` → `#56` → `#57` → `#58` → `#59`)

**Reviewed:** December 1, 2026 · **Base `main` SHA:** `39bf5fe76e382c82b7981869358e563b7666e7c0`  
**Stack head (`#59`):** `docs/admin-completion-handoff` @ `05bbbe7` · **Status:** **Draft (not ready to merge)**

---

## 1. PR Stack Inventory & Review Findings

| PR | Branch | Target | Head SHA | Reviews | Key Findings |
| --- | --- | --- | --- | --- | --- |
| **#27** | `feat/admin-consent-coverage` | `feat/admin-crm-follow-ups` | `7fada8b` | 0 | **Stale base** (209 files changed vs `main`); edits field files (`field-app/js/form.js`, `sw.js`, `routes/api/field.js`, `services/photos.js`) — coordinate with field owner; do not fix field files from admin lane. Admin routes (`consentCoverage.js`) enforce `consent:manage`, `no-store`, UUID `event_key` idempotency, minor guardian checks, and `version_number` `409` locks. |
| **#55** | `feat/admin-cms-sections` | `feat/admin-consent-coverage` | `f3999e0` | 0 | `cmsSections.js` enforces `cms:edit`/`cms:publish`, `no-store` preview, `publishable_media` revalidation on rollback, and optimistic `version_number` `409`. Also touches `field-app/js/form.js` (`16 +-`) — coordinate with field owner. |
| **#56** | `feat/admin-cms-businesses` | `feat/admin-cms-sections` | `b17b585` | 0 | `cmsBusinesses.js` separates `draft_*` from `published_*`, gates public `/businesses/:slug` and `/map`, and blocks delete (`409`) when referenced by `field_entries`. |
| **#57** | `feat/admin-cms-stories-results` | `feat/admin-cms-businesses` | `b07cc3d` | 0 | `storiesCorrections.js` keeps prior approved totals live until `field:review_all` approves a correction; story publication requires `cms:publish` + `consent_website_ready()`. |
| **#58** | `feat/admin-crud-coverage` | `feat/admin-cms-stories-results` | `772aa72` | 0 | `crudTables.js` + `CRUD_COVERAGE.md` cover all live `pg_tables` with explicit protected-table exceptions (`audit_logs`, `ai_call_logs`, `session`, `user_sessions`, `trusted_devices`, `schema_migrations`, `srca_ops.bootstrap_state`). Follow-up PR `feat/admin-governance-audit-filter` adds `action_type` filter and sidebar nav link to `/admin/governance`. |
| **#59** | `docs/admin-completion-handoff` | `feat/admin-crud-coverage` | `05bbbe7` | 0 | Adds `ADMIN_GUIDE.md`, `ADMIN_RUNBOOK.md`, and `ADMIN_COMPLETION_REPORT.md`. |

---

## 2. Reproduced Test Results (`#59` @ `05bbbe7`)
- **Environment:** Windows, Node `v24.19.0`, local PostgreSQL `18.6` (`srca_test`, dropped & recreated fresh so migrations `001`–`019` applied cleanly in order).
- **Command:** `TEST_DATABASE_URL=postgres://postgres@127.0.0.1:54329/srca_test npm test`
- **Result:** **124/131 pass, 7 fail, 0 skipped** (not a clean pass on Windows):
  - 6 POSIX shell / executable-bit failures (`predeploy-hook.test.js` ×5, `secrets.test.js` ×1) due to Windows NTFS.
  - 1 `bootstrap.test.js:203` failure because the local test cluster used `--auth=trust`.
  - All admin-stack feature tests (`cms`, `cms-businesses`, `stories-corrections`, `crud-coverage`, `consent-coverage`, `consent`, `crm-contacts`, `crm-intake`, `email-outbox`, `field-sync`, `follow-ups`, `rbac`, `auth-mfa`, `password`, `triage`) **passed**.
- **Note on `npm run check`:** On Windows, `scripts/check.js` spawns `'npm'` without `.cmd`/`shell: true`, returning `null`. Running `npm test` directly reproduces the suite counts above.

## 3. Remaining Blockers Before Merge
1. Reconcile `#27`'s base with `main` (`39bf5fe`) and coordinate `#27`/`#55` field-file edits with the field owner.
2. Complete one independent **Codex Sol** (`codex/gpt-6.2-sol`, `medium`) review on each PR (`#27`, `#55`–`#59`) and fix any high/medium findings.
3. Re-run `npm run check` on Linux/macOS (or CI) to confirm `check: PASS` without Windows POSIX-bit failures.
4. *(Hosting note, no action taken here)*: Vercel tracker hosting (`intex-407-tracker.vercel.app`) is stale/owned elsewhere; website deployment and tracker hosting are outside this workstream.
