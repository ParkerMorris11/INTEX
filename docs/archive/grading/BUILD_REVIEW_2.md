# Build Review 2: SR&C app after fix round 1 (independent, read-only)

Reviewed 2026-11-30 against `docs/archive/grading/BUILD_REVIEW_1.md`, `docs/neon-baseline/WHERE_I_DIFFER.md`, the IS 403 rubric and the client wishlist. I didn't edit any app code. Paths are relative to `app/` unless they start with `docs/`.

**How I verified:** I read every route, middleware, migration and service that fix round 1 changed. I ran `npm test` on a new throwaway database (`srca_review2`) and got **22/22 passing**. I also ran one temporary probe test (described under N1) against the same database. Afterwards I deleted the probe file, dropped the database and stopped Postgres.

## TL;DR
- **Fix round 1 holds up.** Of the 22 Build Review 1 findings, 17 are closed, 2 are partly closed and 3 are still open (#13 TOTP stored in plain text, #15 RDS TLS check off, #22 no accessibility pass). Of Neon's 5 concrete runtime bugs, all are closed. The tests really pass (22/22, re-run independently).
- **One new P0 (I confirmed it with a live probe): "Preview as Role" lets someone see data their own role doesn't allow.** A "Role & User Admin" (holds only `roles:manage`) can preview the Master role, then **download the donor CSV with giving ranges (200)** and open consent records (children's and guardians' names), private photos and AI settings. Write access is blocked during a preview, but reading isn't. So P0 #1 (privilege escalation) is only partly closed. The fix is small: only allow previewing a role whose permissions the admin already holds.
- **Still missing for grading or the client:** a WCAG/axe pass, a live deployed URL, and committing `app/` (it's untracked in git). Also: TOTP secret encryption and replay block, an `additional_contacts` table plus the extra inquiry fields on the form, a University Project Board, a working "story goes public" path, and a recorded backup-restore test. `BUILD_STATUS.md` has two stale claims (see N7).

---

## 1. Every earlier finding: verdict and evidence

Verdicts: **Closed** · **Partial** (partly closed) · **Open** (still open) · **Regressed**. I found no regressions.

### Build Review 1

| # | Finding | Verdict | Evidence (current code) |
|---|---|---|---|
| P0-1 | `roles:manage` can lead to Master Admin | **Partial** | The **write** paths are closed. `grantProblem` checks that you only hand out permissions you hold, and only a Master can grant Master (`src/routes/admin/index.js:130-149`). There are no self-edits, and the add/remove check is the same (`:1657-1699`). Only a Master can deactivate, reset MFA for or sign out a Master (`:1704-1715`, `:1718-1780`), the last Master is protected (`:1681`, `:1729`), and a custom role with all 8 keys is refused (`:1816`). Test: `tests/rbac.test.js:122`. **Reads are still open through Preview as Role. See N1.** |
| P0-2 | CMS keys don't reach Home | **Closed** | `src/views/public/home.ejs:9-15` reads `cms.hero` and `cms.impact_intro`. `src/views/public/about.ejs:23-33` renders `story` and `approach`. The loader maps `published_*` to `body_text` (`src/routes/public/index.js:149-162`). Test: `tests/cms.test.js:52`. |
| P0-3 | No photo can ever become public | **Closed** | Publish and unpublish are at `src/routes/admin/index.js:571-638`. They require an approved entry, refuse receipts, require alt text, and do a final check against `publishable_media` inside the transaction. Published photos appear in map popups (`src/services/stats.js:153-199`, `public/js/map.js:110`). Test: `tests/consent.test.js:77` (withdrawal returns 404). |
| P0-4 | Full CRUD is thin | **Closed** | CRM inquiries: create `:1015`, read `:811`, update `:868-1112`, delete `:1157` (Master only, confirm box, audit row without PII). Accountability documents have full CRUD (`:1483-1572`). The README names both (`README.md` "Full CRUD (for graders)"). |
| P1-5 | Conflict rows stay in the queue; no side-by-side view | **Closed** | The queue reads open `field_entry_conflicts` rows (`:340-369`). Approve is refused while a conflict is open (`:395`). Keep-server is at `:434-460`. The 008 trigger resets `sync_status` (`src/db/migrations/008_conflicts_consent_map_privacy.sql:62-79`). Nit: the conflict check and the approve UPDATE aren't atomic (N2). |
| P1-6 | Reviewer PUT on an approved entry has no audit row | **Closed** | `src/routes/api/field.js:529-538` writes `FIELD_ENTRY_EDITED` with before and after values plus `changes_public_totals`, in the same transaction. The optional "send back to pending" wasn't done, so approved edits still go live straight away. |
| P1-7 | MFA reset leaves sessions live | **Closed** | `resetMfa` clears the secret and `mfa_enrolled_at`, revokes devices and ends sessions (`src/middleware/auth.js:160-207`). "Sign out everywhere" (`admin/index.js:1768`) and deactivate (`:1737`) also end sessions. Logins write to `user_sessions` (`src/routes/auth/index.js:224`). Test: `rbac.test.js:206`. |
| P1-8 | `permitted_uses` never asked; widest by default | **Closed** | The phone shows 3 options and the first is `internal_only` (`field-app/js/form.js:85`, `:413`). The server falls back to `internal_only` (`src/services/photos.js:142`). The DB default changed in `008:118`. |
| P1-9 | Household pins at about 1 km | **Partial** | Pins for everything except businesses are now rounded to 1 decimal, about 11 km (`008:128-147`). But approve still sets `is_public = TRUE` for `visit`, `food_support` and `school_fees` (`admin/index.js:408-411`), so a "widows' food support" pin still appears. The team decision in BUILD_STATUS is still pending. |
| P1-10 | `sw.js` clones after returning the response | **Closed** | It now clones synchronously and only refreshes the shell for `/field` and `/field/` (`field-app/sw.js:98-116`). `CACHE_VERSION = 'srca-field-v2'` (`:18`). |
| P1-11 | `isMasterAdmin` matches "master" anywhere in a role name | **Closed** | It now matches the exact name `'Master / Super Admin'` or all 8 keys (`admin/index.js:101-108`). |
| P1-12 | Free-text `giving_range` | **Closed** | Only values on the allowlist are stored (`src/routes/api/inquiries.js:81-82`, and the admin create at `admin/index.js:1025`). |
| P2-13 | TOTP secret in plain text; codes can be reused | **Open** | It's still stored in plain text (`src/routes/auth/index.js:437`), and `totp.check` has no last-used time-step (`:473`). |
| P2-14 | `/health` leaks the DB error | **Closed** | The error goes to the log only; the body says `db.status: 'down'` (`src/app.js:111-125`). |
| P2-15 | `PGSSL_REJECT_UNAUTHORIZED` defaults to false | **Open** | `src/config/env.js:60`. |
| P2-16 | No tests | **Closed** | 7 files, 22 tests. I re-ran them on a fresh database: 22/22 pass. |
| P2-17 | Preview shows CRM edit buttons | **Closed** | `applyPreviewRole` no longer adds `roles:manage` (`src/middleware/auth.js:67-91`). But see N1. |
| P2-18 | CSRF token in the upload URL | **Closed** | Presign returns `csrf_token` in the JSON (`field.js:610-615`), and the phone sends `X-CSRF-Token` (`field-app/js/photos.js:151`). Nit: the server still accepts `?_csrf=` (`src/middleware/csrf.js:40`). |
| P2-19 | Visitor emails in the logs | **Closed** | `maskEmail` (`src/services/email.js:46`, `:61`). The test-run output showed `t***@example.org`. |
| P2-20 | Stale `university_program` note | **Closed** | It's gone from Known gaps. (New stale claims are listed in N7.) |
| P2-21 | Footer says "Association" | **Closed** | `grep "Association" src/views` finds nothing. |
| P2-22 | No Lighthouse/axe pass | **Open** | Not run. |

### Neon baseline (`WHERE_I_DIFFER.md`)

| Section / item | Verdict | Evidence |
|---|---|---|
| §1 No `tests/` folder and no 30-inquiry fixture | **Closed** | `tests/*.test.js` (22 tests). The 30-inquiry triage test is at `tests/triage.test.js:48`. |
| §1 Least-privilege DB roles and grants SQL | **Partial** | The SQL is written up in `src/db/README.md:199-216`, and `migrate.js` supports `MIGRATE_DATABASE_URL`. But there's no runnable `.sql` file and nothing shows it was applied to RDS. |
| §1 Secrets Manager runtime loader | **Open** | `src/config/env.js` only reads plain env vars. It works only if the EB environment properties are set by hand. |
| §2 Keep list (triggers, views, cookies, CSRF, AI guardrails, CSV) | **Kept** | 008 only adds a table and a trigger and replaces 2 views with the same columns. The 001 and 003 triggers are unchanged. |
| §3 `information_schema` reflection | **Closed** | `grep information_schema src field-app` finds nothing. `field.js` uses fixed column lists (`:96-206`). |
| §3 Dedicated conflicts table | **Closed** | `008:36-79`, with the resolved-together CHECK and the sync-flag trigger. |
| §3 Viewer write-blocking and read-only preview | **Closed for writes** | `src/middleware/readOnly.js:44-61`, plus `requireCrmEdit` on every CRM POST (`admin/index.js:868-1157`). Test: `rbac.test.js:73`, `:163`. **Reads during a preview are not limited (N1).** |
| §3 `provinces`, `additional_contacts`, full inquiry fields | **Partial** | The server saves `organization_role`, `country_state`, `newsletter_opt_in` and support types (`inquiries.js:85-88`, `:124-171`), but `_inquiry-form.ejs` never sends them. There's no `provinces` table and no `additional_contacts` table (`grep` finds nothing). |
| §3 Stricter CSP for `/field` | **Closed** | `FIELD_CSP` in `src/app.js:147-181` (`script-src 'self'`, `style-src 'self'`, `font-src 'none'`). Field JS uses no inline styles. *BUILD_STATUS still says this is open (N7).* |
| §3 Client facts in seeds | **Closed** | No start dates, and the pilots say "Pilot (planning)" with no revenue (`src/db/seeds/01_reference.sql:87-142`). Baselines are 105/450/977/65/110 (`02_demo_data.sql:88-91`). Demo rows are labeled "DEMO". |
| §4.1 Entry types and metric columns | **Closed** | `field.js:57-98` matches the 002 CHECK. Old names are handled by aliases (`:94`). |
| §4.2 `fep.field_entry_id` column bug | **Closed** | `src/services/consent.js:29`, `:73` use `fep.entry_id`. |
| §4.3 CRM `i.pillar` / `Partner/Donor` / `closed_at` | **Closed** | `admin/index.js:690` (`pl.slug`), `:82` (`Partner-Donor`), `:888` (sets `closed_at`). |
| §4.4 Viewer can POST CRM changes | **Closed** | `requireCrmEdit` (`:649-659`) plus `readOnly.js`. The test checks all 8 CRM POSTs return 403. |
| §4.5 Seed script path; `multer` missing | **Closed** | `package.json` points at `src/db/seeds/seed.js` and lists `multer ^2.0.2`. |
| §4.6 `/health` always returns 200 | **Open (low)** | As designed. Only `HealthCheckPath: /health` is set (`.ebextensions/01_node.config:38`), and nothing alarms on `status: "degraded"`. |

---

## 2. New issues found (prioritized)

| # | Pri | Where | Problem | Fix |
|---|---|---|---|---|
| **N1** | **P0** | `src/routes/auth/index.js:560-592`; `src/middleware/auth.js:67-91`; `src/middleware/readOnly.js:44-61` | **Preview as Role lets a user see data their role doesn't allow.** Any `roles:manage` holder can preview **any** role, including Master. During a preview `req.user.permissions` becomes that role's permissions, and only writes are blocked. **Live probe:** a seeded "Role & User Admin" got a 403 on `/admin/crm/export.csv`, then started a Master preview (303), then got **200 with `giving_range_usd` data**. `/admin/consent` (children's and guardians' names) and `/admin/settings/ai` also returned 200. The same path exposes `/admin/crm/:id` financial notes, `/admin/review/photos/:id/file` (private photos) and `GET /api/field/entries` (everyone's entries). This breaks the spec line "Role & User Admin ... without seeing website drafts or donor financials". A security grader who tries Preview will find it. | In `/admin/preview/start`, refuse any role where `grantProblem(realUser, role.permission_keys, roleIsMaster(role))` is non-null. Those rules are already exported as `accessRules` from `admin/index.js:1943`. As a second layer, in `applyPreviewRole` set `permissions = role.permissions ∩ user.permissions`. Add an rbac test: Role & User Admin previews Master and gets 403 on start, and the CSV still returns 403. |
| N2 | P2 | `src/routes/admin/index.js:395` then `:405` | The open-conflict check and the approve UPDATE are two separate statements. A stale phone PUT that lands between them leaves an approved entry with an open conflict. | Add `AND NOT EXISTS (SELECT 1 FROM field_entry_conflicts c WHERE c.entry_id = fe.id AND c.resolved_at IS NULL)` to the UPDATE. |
| N3 | P2 | `admin/index.js:1879-1897` (triage rules), `:941-946` (owner) | The owner of a routing rule can be **any** user id: a field worker, a deactivated user, or someone with no CRM access. Inquiries then go to someone who can't open them, and they quietly become overdue. The owner change only checks `is_active`. | Require an active user who holds `crm:view_general` or `crm:view_financials` (reuse `crmOwners()`). |
| N4 | P2 | `src/routes/api/inquiries.js:124-136` | The public form upserts the contact by email and overwrites `full_name`. Anyone can rename an existing donor's CRM contact by submitting a form with that donor's email. This existed before fix round 1 and was missed by both earlier reviews. | Don't overwrite a non-null `full_name` from the public form. Save the new name on the inquiry, or as a note, instead. |
| N5 | P2 | `admin/index.js:1704-1715` | Only Master accounts are protected. A Role & User Admin can deactivate, reset MFA for, or sign out staff who hold permissions they don't have (for example a Field Publisher). This may be intended, but nobody has decided it. | Either decide it and write it in the RBAC spec, or apply the same "you can only act on accounts whose permissions are within yours" rule. |
| N6 | P2 | `src/routes/api/field.js` `ENTRY_TYPES` (`:57-90`); `src/services/photos.js:214-221`; `admin/index.js:408-411` | **No story can ever go public.** Approve publishes a story only when a consent row with `media_id IS NULL` exists, but nothing in the app creates one: every consent comes from a photo and always has a `media_id`. The phone also can't create or edit `story` entries. The seeded DEMO story (`02_demo_data.sql:95`) will stay private. This affects client item CL-C15. | Either add a story-consent capture (a phone story type, or an admin "record consent for this story" action), or remove stories from the demo script. |
| N7 | P2 (docs) | `app/BUILD_STATUS.md` | Stale or overstated claims: (a) it says "no stricter CSP for `/field`" is open, but it exists (`src/app.js:147`); (b) it marks P0 #1 as "Fixed", but N1 is still open. | Correct both lines once N1 is fixed. |
| N8 | P2 (ship) | Repo root | `git status` shows `?? app/`: the whole app is untracked. There's no `.ebignore`, and `app/.localpg/` (86 MB of throwaway DB data) sits inside the app folder. `eb deploy` from git would ship HEAD, which has no app. A hand-made zip (403-13) could include 86 MB of database files. | Commit `app/` on the feature branch, add `.ebignore` (`.localpg/`, `uploads/`, `tests/`), and build the submission zip from git (`git archive`). |
| N9 | Nit | `src/middleware/csrf.js:40` | The server still accepts `?_csrf=` even though no client sends it any more. Leaving it in invites the token to end up in a URL again. | Remove the query-string fallback. |

**Areas I checked where the fixes added no new problems:**
- **SQL built from strings:** none unsafe. The only interpolations are fixed column lists (`field.js:366-371`, `:494-519`), fixed CRM filter fragments with `$n` values (`admin/index.js:662-684`), a constant `WHERE` in `consent.js:33`, and the session table name, which is identifier-checked and quoted (`auth.js:142-146`).
- **CSRF:** every new admin POST (CRM create, contact, note delete, inquiry delete, documents, photo publish, keep-server, sign-out) sits behind the router-level `csrf.verify` (`admin/index.js:75`, `app.js:284`). Preview start and stop check it themselves. Multipart uploads use the header.
- **Migrations:** 008 is a new file. It doesn't edit 001-007, and its views keep the same columns. On a fresh database the 8 migrations and the seed applied cleanly through the test helper.
- **Output escaping:** there's no `<%-` on data in `src/views`. The phone and server conflict payloads in `review.ejs` are escaped.

---

## 3. Still missing vs IS 403 and the client wishlist

| Requirement | Status | What's left |
|---|---|---|
| 403 Security best practices | **At risk** | Fix N1 before anyone probes the live site. Then do TOTP encryption with a replay block (#13), RDS TLS verification (#15), and apply the least-privilege grants. |
| 403-09 / CL-F08 WCAG 2.2 AA | **Not shown** | Run axe or Lighthouse on `/`, `/map`, `/contact`, `/admin/crm`, `/field`, and record the scores. |
| 403-13 Zip source / 403-14 Live URL | **Not done** | `app/` isn't committed (N8). The ACM certificate ARN is still missing in `.ebextensions`. There's no deployed URL yet for overnight probing. |
| CL-C05 Notes, **extra contacts**, owner | **Partial** | Notes and owner work. There's no `additional_contacts` table or UI. |
| CL-B12 Inquiry form fields | **Partial** | The server accepts org role, country, newsletter and support types, but the form doesn't ask for them. |
| CL-B10 University Project Board | **Missing** | There's no route. Either build it or write the scope-cut reason into the deck. |
| CL-C15 Story consent | **Partial** | Photo consent works from start to finish. Stories can't be consented or published (N6). |
| CL-D11 10-entry airplane-mode test | **Not run** | Only automated API tests exist. Run it on a real Android phone and record it for the demo. |
| CL-F05 Daily backups + tested restore | **Partial** | RDS backups are planned. `LAST_BACKUP_NOTE` is a placeholder, and no restore has been tested. |
| CL-F04 Threat model / CL-F10 handoff runbook | **Not in `app/`** | The README covers deploy and troubleshooting. There's no threat model or admin guide in `app/`. |
| CL-E03/E04 AI drafts and donor updates | **Deferred** | Only the template first reply exists. That's acceptable if the deck says AI ships off. |
| Neon §1 Secrets Manager loader | **Open** | Decide how secrets get to EB: either env properties set by hand, or a fetch at boot. |
| P1-9 Household pins | **Team decision** | Decide whether `visit` and `food_support` pins should be public at all. |
| About / Accountability copy | **Placeholder** | Waiting on SR&C's real content. |

**Recommended order:** N1 (about 30 minutes, with a test) → N8 (commit, `.ebignore`) → deploy and get a live URL → axe pass → #13 and #15 → N6 or a demo-script change → N3 and N4 → the rest.
