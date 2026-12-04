# SR&C database (`src/db`)

**TL;DR**
- One PostgreSQL 16 schema. `main` holds SQL files `001`–`024`. A **production deploy is code-only and ships 23 SQL files** (`001_rbac.sql` through `023_demo_gifts.sql`), which are already applied on `srca-db`. Leave `024_field_notes.sql` out of that zip. Preflight fails the deploy if the zip is ahead of the database. See [`docs/ops/GOING_LIVE.md`](../../../docs/ops/GOING_LIVE.md). Where a later section of this file still says 18 files, use this count.
- `npm run db:migrate` (`node src/db/migrate.js`) applies only **new** migrations. Each one runs in its own transaction, behind an advisory lock, and is recorded in `schema_migrations`. Locally the seed (`node src/db/seeds/seed.js`) is run by hand; in AWS `npm run db:bootstrap` runs both, as the RDS master and **outside** Elastic Beanstalk, before deploying a release that adds migrations (existing rows are left alone). Each EB deploy only runs `npm run db:preflight` as `srca_app`, which reads the ledger through `public.applied_migrations()` (migration 012) and fails if the bundle has a migration the database lacks.
- Public numbers come from the **`public_impact_stats` view**, which reads approved `field_entries` only. The seed reproduces the Nov 2026 baseline: **105** WASH stations / **450** people, **977** children in school, **65** widows & single mothers, **110** local staff.

---

## 1. How to run it

```bash
# 1. create tables (safe to re-run: already-applied files are skipped)
node src/db/migrate.js            # or: npm run db:migrate
node src/db/migrate.js --status   # applied vs pending

# 2. load reference + demo data ONCE (refuses in production without --yes)
node src/db/seeds/seed.js
```

| Env var | Used for |
|---|---|
| `DATABASE_URL` or `PGHOST/PGUSER/PGPASSWORD/PGDATABASE/PGPORT` | normal app connection via `src/config/db` |
| `PGSSL=true` | RDS in AWS |
| `BOOTSTRAP_DATABASE_URL` (alias `MIGRATE_DATABASE_URL`) | local / Neon **master** login for `db:bootstrap`, migrate and seed |
| `SEED_DATABASE_URL` | optional, seed only |
| `SEED_PASSWORD` (alias `SEED_DEMO_PASSWORD`) | demo login password, 12+ chars. **Required in production.** Unset locally = a random password |
| `DB_SECRET_ARN` + `DB_HOST` | AWS only: the RDS master secret, used by `db:bootstrap`, migrate and seed, run **outside** the web instance. The app and the predeploy `db:preflight` never read it (see `src/config/loadSecrets.js`) |

**Demo logins** (all use `SEED_PASSWORD`, MFA not enrolled yet, so they set it up on first sign-in; grader passwords go through the submission portal only):

| Email | Role | Brief name |
|---|---|---|
| admin@srca.life | Master / Super Admin (all 8 keys) | admin |
| editor@srca.life | Website & Content Admin | editor |
| viewer@srca.life | Viewer (`crm:view_general` only) | viewer |
| field@srca.life | Field Worker (`field:submit_own` only: `/login` → `/field`, `/admin` → 403) | field |
| reviewer@srca.life | Field Reviewer | — |

**Migrations on `main` and in production (Dec 2):** both have `001`–`016`, `020` and `021` (18 files). Production has run commit `7baee16` since 11:57 PM MT Dec 1; `docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md` §11 has the record. `017`–`019` and `022` are reserved for the admin stack and are not on `main` yet.

**One `.sql` for IS 402** is [`docs/is402/srca_init.sql`](../../../docs/is402/srca_init.sql) (migrations `001`–`024` plus seed data). Run it on an empty, throwaway database only, never the live one:
```bash
createdb srca_check && psql -v ON_ERROR_STOP=1 -d srca_check -f ../docs/is402/srca_init.sql
```
Do not build a single file with `cat migrations/*.sql`: from `012` on, migrations expect the `schema_migrations` table that `migrate.js` creates, so the concatenated file stops with an error at `012`. To build the full current schema, point `npm run db:migrate` and `npm run seed` at the throwaway database (`MIGRATE_DATABASE_URL` and `SEED_DATABASE_URL`). Run by hand, the seed SQL stores no usable password: the demo users get the unusable hash `!no-password-set` and no roles unless the setting `srca.demo_password_hash` holds a bcrypt hash (see `seeds/02_demo_data.sql`).

## 2. Conventions (for every lane)

- Every primary key is **`id`** (integer identity). Foreign keys are `<thing>_id`. So `req.user.id === users.id`.
- `users.full_name` is the person's name. Select it as `full_name AS name` to build `req.user.name`.
- `created_at` / `updated_at` are `TIMESTAMPTZ`. The `set_updated_at()` trigger keeps `updated_at` current, so app code never sets it.
- Emails on `users` and `contacts` are **trimmed and lower-cased by a trigger**, so `INSERT ... ON CONFLICT (email)` dedupes `Sela@X.org` and `sela@x.org`.
- Inquiry status values are exactly: `New`, `Contacted`, `In Conversation`, `Partner-Donor`, `Closed`.
- Pillar slugs: `education`, `clean-water-shelter`, `job-creation`.
- Money is stored as written (usually SBD, plus `currency_code`) and **shown in USD** using `currency_rates.usd_per_unit`.
- `pg` returns `DATE` columns (`as_of_date`, `entry_date`) as JS `Date` at local midnight. Format them with that in mind, or select `to_char(as_of_date, 'Mon DD, YYYY')`.

## 3. Tables (ERD-style)

This section covers migrations `001`–`008` (`schema_migrations` aside). Tables added by `009`–`021` are listed in [`docs/is402/SCHEMA_DELTA.md`](../../../docs/is402/SCHEMA_DELTA.md).

`PK` = primary key, `FK` = foreign key, `UQ` = unique. Arrows read "many → one".

### Access control (001)
| Table | Key columns | Relationships / rules |
|---|---|---|
| **users** | PK id · UQ email · full_name · password_hash · totp_secret · mfa_enabled · is_active | soft-deactivated, never deleted |
| **roles** | PK id · UQ role_name · is_system_role · UQ brief_alias (admin/editor/viewer/field) | 7 system roles seeded |
| **permissions** | PK id · UQ permission_key | the 8 keys |
| **role_permissions** | PK (role_id, permission_id) | roles ↔ permissions (M:N) |
| **user_roles** | PK (user_id, role_id) | users ↔ roles (M:N) |
| **user_sessions** | PK id · FK user_id · UQ sid · login_surface | a readable sign-in record, so an admin can end a lost phone's session |
| **trusted_devices** | PK id · FK user_id · UQ token_hash · expires_at · revoked_at | D1: MFA once per device |
| **audit_logs** | PK id · FK actor_user_id · action_type · target_table · target_id · metadata_json | **append-only**: a trigger blocks UPDATE/DELETE/TRUNCATE |

### Programs & field data (002, 003)
| Table | Key columns | Relationships / rules |
|---|---|---|
| **pillars** | PK id · UQ slug | 3 rows |
| **projects_businesses** | PK id · FK pillar_id · record_kind (project/business) · UQ slug · public lat/lng (generalized) | → pillars |
| **currency_rates** | PK currency_code · usd_per_unit · as_of_date | D4 |
| **field_entries** | PK id · **UQ client_submission_id (UUID)** · FK pillar_id · FK (project_id, pillar_id) · entry_type · entry_date · units_count · people_served · active_employees · latitude/longitude (private) · notes · recorded_by · sync_status · review_status · approved_at/by · returned_at/by · reviewer_note · is_public · **version_number** | → users, pillars, projects_businesses, currency_rates |
| **media_assets** | PK id · storage_kind (s3/db) · UQ s3_key · file_bytes · alt_text · requires_consent · is_public | → users |
| **field_entry_photos** | PK id · **UQ photo_uuid** · FK entry_id · UQ FK media_id · photo_kind | field_entries 1:N photos |
| **consent_records** | PK id · FK field_entry_id · FK media_id · person_name · is_minor · guardian_* · permitted_uses (default `internal_only` since 008; the phone asks) · **withdrawn_at** | at least one subject; a minor needs a guardian |
| **field_entry_conflicts** (008) | PK id · FK entry_id (cascade) · client_submission_id · server_version · phone_payload · server_payload · FK submitted_by · created_at · resolved_at · FK resolved_by · resolution (`kept_phone` / `kept_server` / `merged`) | one row per refused stale edit, both versions kept. A trigger keeps `field_entries.sync_status` = `conflict` while any row is open |

### Website CMS (004)
| Table | Key columns | Relationships / rules |
|---|---|---|
| **cms_sections** | PK id · UQ (page_slug, section_key) · draft_* · published_* · generated `has_unpublished_changes` | `cms:edit` writes `draft_*`; `cms:publish` copies them to `published_*` |
| **cms_revisions** | PK id · FK section_id · snapshot_json · revision_kind | a snapshot on each publish/rollback |
| **team_and_partners** | PK id · entity_type · display_order · FK media_id | |
| **accountability_documents** | PK id · doc_category · reporting_period · FK media_id or external_url | |

### CRM (005)
| Table | Key columns | Relationships / rules |
|---|---|---|
| **contacts** | PK id · **UQ email** | one row per person |
| **inquiries** | PK id · FK contact_id · inquiry_type · FK pillar_id · giving_range · status · FK owner_user_id · triage fields · auto_reply_sent_at · last_human_response_at · ai_* (added in 006) | contacts 1:N inquiries |
| **inquiry_pillars** | PK (inquiry_id, pillar_id) | every pillar ticked (M:N) |
| **support_types** / **inquiry_support_types** | lookup + junction | every support type ticked (M:N) |
| **inquiry_notes** | PK id · FK inquiry_id · FK author_user_id · note_kind · is_financial | |
| **email_templates** | PK id · UQ template_key | receipt email + first-reply templates (D8) |
| **university_challenges** | PK id · FK pillar_id · status | |
| **university_applications** | PK id · FK challenge_id · FK contact_id · status · UQ (challenge_id, contact_id) | |

### Triage & AI (006) and sessions (007)
| Table | Key columns | Relationships / rules |
|---|---|---|
| **triage_rules** | PK id · inquiry_type (NULL = any) · FK pillar_id (NULL = any) · FK owner_user_id · priority · UQ NULLS NOT DISTINCT (inquiry_type, pillar_id) | the $0 default routing |
| **ai_settings** | PK id = 1 (single row) · **ai_enabled = FALSE** · model_id · monthly_call_limit · timeouts | created by the migration itself, so AI is always off on a fresh database |
| **ai_call_logs** | PK id · workflow_type · FK inquiry_id · status · payload_field_names (field **names** only, never values) | |
| **session** | PK sid · sess · expire | connect-pg-simple store |
| **schema_migrations** | PK filename · checksum | created by migrate.js |

```mermaid
erDiagram
  users ||--o{ user_roles : has
  roles ||--o{ user_roles : grants
  roles ||--o{ role_permissions : has
  permissions ||--o{ role_permissions : in
  pillars ||--o{ projects_businesses : groups
  projects_businesses ||--o{ field_entries : "logged for"
  users ||--o{ field_entries : records
  field_entries ||--o{ field_entry_photos : has
  media_assets ||--|| field_entry_photos : is
  field_entries ||--o{ consent_records : "covered by"
  media_assets ||--o{ consent_records : "covered by"
  cms_sections ||--o{ cms_revisions : history
  contacts ||--o{ inquiries : submits
  inquiries ||--o{ inquiry_pillars : ticks
  pillars ||--o{ inquiry_pillars : in
  inquiries ||--o{ inquiry_notes : has
  triage_rules ||--o{ inquiries : routed
  users ||--o{ triage_rules : owns
  university_challenges ||--o{ university_applications : receives
  contacts ||--o{ university_applications : applies
```

## 4. Ready-made views and functions (use these instead of re-writing the SQL)

| Name | Returns | Used by |
|---|---|---|
| `public_impact_stats` | one row: `wash_stations, wash_people_served, children_in_school, widows_supported, local_staff, active_projects, as_of_date, last_approved_at`, from **approved entries only**. Staff = each program's **latest** snapshot, never a sum across months | home page, admin impact preview |
| `public_pillar_stats` | people served + `as_of_date` per pillar | /our-work pages |
| `public_map_pins` | approved + public entries. GPS rounded to **1 decimal** (~11 km) for anything recorded at a home (WASH, visits, food support, school fees, stories) and 2 decimals (~1 km) only for business entries (008). Project name, area and fallback location come only from the project's **published** copy (022). Stories need verified consent coverage, or (no coverage row yet) an active story-level website consent (022) | /map, `/api/public/map` |
| `publishable_media` | public media that has valid, non-withdrawn consent (or needs none), is not a receipt, sits on an approved entry, and, if it has a `consent_items` row, has verified coverage (022; rows without one keep the 008 rule) | any public photo |
| `inquiry_flags` | `inquiry_id, business_days_open, is_overdue` (New + no human reply + 5 or more business days) | CRM list, dashboard counter |
| `business_days_between(a, b)` | Mon–Fri day count | overdue logic |
| `triage_rule_for(type, pillar_id)` | the best active rule (exact type+pillar → type only → pillar only → catch-all) | POST inquiry |

**Optimistic locking for the field API:**
```sql
UPDATE field_entries SET ..., version_number = version_number + 1
WHERE id = $1 AND version_number = $2
RETURNING *;   -- 0 rows → respond 409 with the server copy
```
**Idempotent sync:** `INSERT ... ON CONFLICT (client_submission_id) DO NOTHING`, then `SELECT` the row, and return it with HTTP 200 either way.

## 5. How we reached 3NF (IS 402)

1. **One schema, not two.** Both of James's specs defined `users`, `roles`, `field_entries` and the other shared tables. We kept one definition of each and moved everything into numbered migrations.
2. **1NF (atomic values, no repeating groups).** The spec's `inquiries.support_types TEXT[]` array became a `support_types` lookup plus an `inquiry_support_types` junction. Ticked pillars live in `inquiry_pillars`. Roles and permissions are junction tables, not comma lists.
3. **2NF (no partial dependencies).** Every junction table (`role_permissions`, `user_roles`, `inquiry_pillars`, `inquiry_support_types`) has only its composite key, plus facts about the *pair* (`assigned_at`, `assigned_by`). Facts about one side stay in that side's table.
4. **3NF (no transitive dependencies).**
   - Contact details (email, phone, organization) depend on the **person**, so they live in `contacts`, not on each inquiry.
   - A project's pillar, area and summary live in `projects_businesses`, not on each entry.
   - The USD rate lives in `currency_rates`, not on each receipt.
   - Photos (`media_assets`) are separate from the entries they illustrate (`field_entry_photos`), and consent is separate from both.
5. **Surrogate keys.** Every entity has an identity `id`. Natural keys (email, slug, permission_key, client_submission_id, photo_uuid) are kept as `UNIQUE` constraints.

**Controlled exceptions (documented on purpose):**

| Column | Why it exists | How anomalies are prevented |
|---|---|---|
| `field_entries.pillar_id` | The shared contract and field app use it directly. An entry can also be "general", with no project | Composite FK `(project_id, pillar_id)` → `projects_businesses(id, pillar_id)`, so it can never disagree with the project's pillar |
| `cms_sections.has_unpublished_changes` | Feeds the dashboard counter | A **generated** column that Postgres computes, so it cannot go stale |
| Draft + published copies on `cms_sections` | They are two different facts: what is being edited and what is live | Published history is kept in `cms_revisions` |
| Triage results on `inquiries` (`owner_user_id`, `partnership_fit`, `triage_rule_id`) | They are the inquiry's own current state, and staff can override them | `triage_rule_id` records which rule produced them |

## 6. Integrity built into the database

- **CHECK constraints:**
  - status/type enumerations
  - non-negative counts
  - lat/lng both present or both NULL
  - approved ⇒ `approved_at` + `approved_by`
  - returned ⇒ `reviewer_note`
  - public ⇒ approved
  - each entry type carries its counting number
  - a minor's consent needs a guardian
  - public media needs alt text
  - each media file is stored in exactly one place
- **Triggers:**
  - `updated_at` stamps
  - email normalization
  - **append-only `audit_logs`**
  - **consent withdrawal auto-unpublishes** the linked media and story, even if app code forgets
- **Indexes** cover every foreign key used in joins and the hot filters: review queue, conflicts, inquiry status/owner, audit target, AI log date.

## 7. Least-privilege app login (B02 / IS 404)

`npm run db:bootstrap` (`src/db/bootstrap.js`) does this each time it runs (outside EB, before deploying new migrations), signed in as the RDS master: it creates or updates the role `srca_app` and grants it
`CONNECT` on the database, `USAGE` (not `CREATE`) on schema `public`, `SELECT/INSERT/UPDATE/DELETE` on all tables, `USAGE/SELECT` on sequences, the same for future tables, and **no** `UPDATE/DELETE/TRUNCATE` on `audit_logs`. `srca_app` cannot create, alter or drop tables. It also gets `EXECUTE` on `public.applied_migrations()` (and nothing else on the ledger), which the deploy preflight uses.

`docs/is402/roles_grants.sql` shows the same grants plus an optional separate `srca_migrator` role, which production does not create.

## 8. Notes for other lanes

- **Viewer role:** it holds only `crm:view_general`. CRM routes that **change** things (owner, status, notes) should require more than `crm:view_general`, for example `requirePermission('crm:view_general')` plus a role that is not the Viewer, or a future `crm:edit` key. Otherwise "viewer can't change anything" fails.
- **Masking:** strip `inquiries.giving_range` and `inquiry_notes` rows where `is_financial = TRUE` unless the user has `crm:view_financials`.
- **Overdue:** only a human reply clears it. When staff log a reply, set `inquiries.last_human_response_at = NOW()` and add an `inquiry_notes` row with `note_kind = 'human_reply'`.
- **Consent withdrawal:** `UPDATE consent_records SET withdrawn_at = NOW(), withdrawn_by = $1 WHERE id = $2`, plus an `audit_logs` row. The trigger does the unpublishing.
- **AI:** read `ai_settings` with `SELECT ... FOR UPDATE` before each call, and count this month's `ai_call_logs` against `monthly_call_limit`. Log fallbacks with status `disabled` / `fallback_rules`.
- Changing the schema later means adding the next numbered file (the next unused number; see `migrations/`), then running bootstrap before the deploy. Never edit a migration that has already run (migrate.js warns on checksum changes).

**MFA secrets:** no seed and no bootstrap step ever writes `users.totp_secret`; every secret is created at enrollment and stored encrypted (`enc:v1:…`, AES-256-GCM, migration 009). Enrollment is first-writer-wins (the save requires the row to still be unenrolled). Plaintext secrets can only exist in a dev database enrolled before migration 009; they are encrypted the next time that user enters a correct code, or an admin can reset their MFA. A fresh RDS database has none.
