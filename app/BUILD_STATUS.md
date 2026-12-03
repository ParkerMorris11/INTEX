# SR&C app: build status (fix round 1, 2026-11-30)

## Production boot requirements (updated 2026-12-01)
- **`APP_SECRET_ARN` is required to boot in production** (unless `DATABASE_URL` is set, which is not how AWS is set up). Its JSON keys: `SESSION_SECRET`, `TOTP_ENCRYPTION_KEY`, `DB_APP_PASSWORD`, `SEED_PASSWORD`.
- `DB_HOST` is required whenever `APP_SECRET_ARN` or `DB_SECRET_ARN` is set. The app signs in as `srca_app`; `DB_SECRET_ARN` is used only by `npm run db:bootstrap`, which runs outside the web instance; the EB predeploy hook runs `npm run db:preflight` as `srca_app`.
- Full deploy instructions: `app/README.md`, "Deploy to AWS". **Live on AWS at `https://srca.life`** — see [`docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`](../docs/is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md) for current deploy records.
- The sections below are the record of fix round 1 on 2026-11-30. Several items they list as open (TOTP encryption and replay, RDS TLS verification, axe pass) were fixed afterwards.

**TL;DR**
- Fix round 1 is verified on a throwaway Postgres 16. **`npm test`: 22/22 pass** (7 files, run twice on fresh and reused DBs). **Smoke: 43/43 pass** against the app on `PORT=3099`.
- All 4 P0s from Build Review 1 and Neon's top 5 recommendations are fixed or were already fixed. Real field sync conflicts now go into a `field_entry_conflicts` table, so both versions are kept. The seeds now hold only SR&C's verified Nov 2026 numbers (105 / 450 / 977 / 110 / 65).
- Still open: TOTP secrets stored in plain text, a code can be reused within its window, RDS TLS verification is off by default, no stricter CSP for `/field`, no provinces or `additional_contacts` tables, and no Lighthouse or axe pass yet.

---

## Fix round 1: finding → status → evidence

Sources: `docs/archive/grading/BUILD_REVIEW_1.md` (Review P0–P2) and `docs/neon-baseline/WHERE_I_DIFFER.md` (Neon #1–#5).

| Finding | Status | Evidence |
|---|---|---|
| **Review P0 #1** Role & User Admin can make themselves Master | Fixed (lane B) | `admin/index.js` grant rules: you can't edit your own roles, you can't grant or remove permissions you don't hold, only a Master can touch Master, and the last Master can't be removed. Every refusal writes an `ADMIN_ACTION_REFUSED` audit row. Test `rbac.test.js`: refused 5 ways, plus a positive control. |
| **Review P0 #2** CMS keys don't reach Home | Already fixed before this round | `home.ejs` renders `cms.hero` + `cms.impact_intro`, and `about.ejs` renders `story` + `approach`. Smoke: the hero and approach text appear on `/` and `/about`. Test `cms.test.js`: a draft isn't live, publishing changes `/`, and rollback restores it. |
| **Review P0 #3** No photo can ever be public | Fixed (lane B) | `POST /admin/review/photos/:id/publish` and `/unpublish` need an approved entry, alt text and the person's own website consent (checked again through `publishable_media` inside the transaction). Test `consent.test.js`: publish is refused before approval and for `internal_only`, the photo is served after publish, and after withdrawal it returns 404 and can't be republished. |
| **Review P0 #4** Full CRUD is thin | Fixed (lane B) | Full CRUD on CRM inquiries (create, contact edit, note delete, and a Master-only hard delete with a confirm box) and on accountability documents. Smoke: the CRM create gives 303, and delete gives 303 with the row gone and a `CRM_INQUIRY_DELETED` audit row without PII. The README now names both entities. |
| **Review P1 #5** Conflict rows never leave the queue, and there's no side-by-side view | Fixed (lanes A + B) | The queue reads open `field_entry_conflicts` rows and shows a Conflict badge with a phone-vs-server table. Approve is refused while a conflict is open. Keep-server sets `resolved_*`, and the trigger resets `sync_status`. Smoke and `field-sync.test.js`. |
| **Review P1 #6** PUT on an approved entry has no audit row | Fixed (lane A) | Every successful PUT writes `FIELD_ENTRY_EDITED` with before/after values and `changes_public_totals`. Smoke audit row: `{"changes":{"people_served":{"from":12,"to":13}},...}` |
| **Review P1 #7** MFA reset leaves sessions live | Fixed (lane B); **the integrator added the same behavior to deactivate** | Reset calls `resetMfa`, which runs `endSessionsForUser`. "Sign out everywhere" was added. Deactivate now also ends the user's sessions (`admin/index.js` `/users/:id/active`, audit `sessions_ended`). Smoke: after a reset, the editor's `/admin` gives 302, and deactivate took live sessions from 2 to 0. New test in `rbac.test.js`. |
| **Review P1 #8** `permitted_uses` never asked; widest by default | Fixed (lane A) | The phone asks with 3 options, defaulting to `internal_only`. The server validates the choice, and migration 008 sets the DB default to `internal_only`. Smoke: an upload with no choice is stored private with `internal_only`. |
| **Review P1 #9** Household pins at ~1 km | Fixed (lane A) | Migration 008 rounds home-recorded types to 1 decimal (~11 km) in `public_map_pins`. Smoke: the new WASH pin is at `-9.4,160.0`. |
| **Review P1 #10** `sw.js` clones after the response is returned | Fixed (lane A) | The clone is taken synchronously, only `/field` and `/field/` refresh the shell, and `CACHE_VERSION` is `srca-field-v2`. |
| **Review P1 #11** `isMasterAdmin` matches "master" anywhere in a role name | Fixed (lane B) | Exact role name or all 8 permissions. |
| **Review P1 #12** Free-text `giving_range` | Fixed (lane B) | Only `GIVING_RANGES` values are kept. Smoke: `"$1,234.56 exactly"` is stored as NULL. |
| Review P2 #13 TOTP stored in plain text, and a code can be reused | **Open** | Not changed this round. |
| Review P2 #14 `/health` leaks the DB error | Already fixed | The error goes to the log only. |
| Review P2 #15 `PGSSL_REJECT_UNAUTHORIZED` defaults to false | **Open** | Needs the RDS CA bundle, then set it to `true` in the EB environment. |
| Review P2 #16 No tests | Fixed (tests lane) | 7 files with 22 tests, `npm test`. |
| Review P2 #17 Preview shows CRM edit buttons | Already fixed | `applyPreviewRole` no longer adds `roles:manage`. |
| Review P2 #18 CSRF token in the upload URL | Fixed (lane A) | Presign returns `csrf_token` in the JSON, and the phone sends `X-CSRF-Token`. Smoke: the upload URL has no token. |
| Review P2 #19 Visitor emails in the logs | Fixed (lane B) | Log-only mode prints `s***@example.org`. |
| Review P2 #20 Outdated `university_program` note | Fixed | Removed from Known gaps below. |
| Review P2 #21 Footer "Association" | Already fixed | No "Association" left in `src/views`. |
| Review P2 #22 Lighthouse / axe pass | **Open** | Not run. |
| **Neon #1** Cross-lane schema drift (`details`, entry types, `fep.entry_id`, `i.pillar`, `Partner-Donor`, `closed_at`, seed path, `information_schema` guessing) | Already fixed before this round; checked again | `field.js` writes real metric columns from a fixed list, entry types match the 002 CHECK, `consent.js` uses `fep.entry_id`, the CRM uses `pl.slug`/`Partner-Donor` and sets `closed_at`, and `npm run seed` works. No `information_schema` code is left in `src/` or `field-app/`. |
| **Neon #2** Viewer can POST CRM changes; preview can write | Already fixed; checked again | `requireCrmEdit` is on every CRM POST, and `readOnly.js` blocks writes. Smoke: a Viewer gets 403 on status and note, and nothing changes. `rbac.test.js`: all 8 CRM POSTs give 403, and preview blocks 5 kinds of write. |
| **Neon #3** Durable conflict table | Fixed (lane A, migration 008) | `field_entry_conflicts` matches the shared contract, with a CHECK and a trigger. Smoke: a stale PUT gives 409 and 1 open row (both payloads), the entry shows `conflict`, a retry adds no row, and keep-server gives `kept_server`/`synced`. `field-sync.test.js` also covers "Keep mine", which gives `kept_phone`. |
| **Neon #4** Keep the audit/consent triggers, views and trusted-device cookies | Kept | 008 only adds a table and a trigger, and replaces 2 views with the same columns. |
| **Neon #5** Made-up seed facts | Fixed (lane A) | No start dates. Pilots are listed as "Pilot (planning)" with no revenue and no pin. There are 4 baseline entries: 105 stations / 450 people, 977 children, 65 widows and single mothers, and 110 staff. Smoke: `/businesses` shows "Pilot (planning)" and no 2021–2023 years. Re-seeding an old DB removed the old invented rows. |

## Verification evidence (this run)

### Database
| Check | Result |
|---|---|
| migrate + seed on the **previously seeded** dev DB | `applying 008 ... Applied 1 migration(s)`. The seed cleanup removed the old invented rows, and the stats went back to the 450-people baseline (plus one earlier smoke entry). |
| Drop + create + migrate + seed, **twice from scratch** | Each run: `Applied 8 migration(s)`, stats 105 / 450 / 977 / 65 / 110, active_projects 6, 7 field entries |
| Seed run a second time on the same DB | Same stats, still 7 entries (no duplicates) |

### Smoke (43/43, script run against `PORT=3099`)
- **Public:** `/` shows 105 (450 people), 977, 110 and 65, plus the CMS hero. `/api/public/stats` returns 200. No map pin has more than 2 decimals. The 10 public pages return 200, and an unknown path returns 404. `/businesses` shows the planned pilots. `/about` shows the CMS approach section. A private photo returns 404. `/health` shows db up.
- **Auth/RBAC:** `/login` and `/field/login` return 200. Signed out, `/admin` gives 302 and `/api/field/me` gives 401. Admin goes through MFA setup to `/admin`, and all 11 admin pages return 200. A Viewer gets the CRM with 200, CRM POSTs with 403, and the CSV with 403. A field worker lands on `/field` and gets 403 on `/admin`. Logout gives 303, after which `/admin` gives 302.
- **Field → review → public:** POST gives 201 (pending, v1). Sending it again gives 200 `duplicate` and still 1 row. A PUT gives 200 and adds a `FIELD_ENTRY_EDITED` audit row. A stale PUT gives 409 with 1 conflict row. Approve is refused while the conflict is open. Keep-server resolves it. Approve then raises WASH from **105 to 108** and people from 450 to 463, and the entry leaves the queue. The new pin is rounded to 1 decimal. A field worker gets 423 adding a photo to an approved entry. Presign hands over the token in the JSON. The upload is stored private with `internal_only`.
- **Inquiries/CRM:** The donor form gives 303 to the thank-you page with an owner set by the rules. A free-text giving range is stored as NULL. A post without CSRF gives 403. An admin can create a CRM inquiry, then delete it with the confirm box.
- **Sessions:** MFA reset signs the editor out (`MFA_RESET {"sessions_ended":1}`). Deactivate ends live sessions (`USER_DEACTIVATED {"sessions_ended":2}`), then the account is reactivated.

### `npm test` (22/22)
| File | Tests |
|---|---|
| `auth-mfa.test.js` | 3: MFA setup, trusted vs new browser, no account enumeration |
| `cms.test.js` | 1: draft isn't live, publish changes `/`, rollback |
| `consent.test.js` | 2: publish needs website consent, withdrawal returns 404; a child photo needs guardian details |
| `field-sync.test.js` | 5: idempotency, 409 + conflict row, queue/approve block/keep-server, Keep mine, cross-worker 403 |
| `live-stats.test.js` | 1: pending doesn't count, approve adds, return subtracts |
| `rbac.test.js` | 7: Viewer masking + 8 CRM POSTs give 403, CSV, field worker, no Master escalation, preview blocks writes, **MFA reset/deactivate end sessions** (new) |
| `triage.test.js` | 3: 30 inquiries all owned + deduped, honeypot, consent/email required |

### Field PWA size
`du -sh field-app` gives **140 K** (112,888 bytes of files), under the 300 KB budget.

## Integrator changes this round
- `src/routes/admin/index.js` (`POST /users/:id/active`): deactivating a user now also calls `endSessionsForUser`, and the audit row records `sessions_ended`. Before this, a deactivated user was refused on their next click, but their session rows stayed in the store.
- `tests/rbac.test.js`: new test showing that MFA reset and deactivate end live sessions.
- `README.md`: names the full-CRUD entities (CRM inquiries, accountability documents) and explains how `npm test` finds its DB.
- I found no other cross-lane breaks. Lane B's conflict UI uses lane A's table and trigger as the contract describes (both payloads, `resolved_*` set together).

## Still stubbed or off by default
- **AI (Bedrock):** `ai_settings.ai_enabled = false`. Triage always comes from `triage_rules`.
- **Email (SES):** logs only, with masked addresses, until `SES_FROM_EMAIL` is set.
- **Photos on S3:** without `S3_BUCKET`, photos are stored in Postgres (`storage_kind='db'`).
- **About / Accountability copy:** placeholder until SR&C sends real content.

## Known gaps / team decisions
- **Security:** TOTP secrets are stored in plain text, and a code can be reused within its 30-second window (P2 #13). `PGSSL_REJECT_UNAUTHORIZED` defaults to false (P2 #15). Rate limits are counted per instance.
- **Neon items not taken this round:** a stricter CSP for `/field`; a `provinces` table (9 provinces + Honiara) and `additional_contacts`; the public form doesn't send `organization_role`, `country_state`, `newsletter_opt_in` or support types yet (the server saves them when they're sent).
- **Field delete:** a field worker can't delete their own pending entry. The full-CRUD story uses the CRM instead.
- **Approve still publishes `visit`/`food_support` entries**, now rounded to about 11 km. The team should decide whether those types should be shown publicly at all.
- **Team decisions from the seed rewrite:** baseline WASH people is stored as 450 (from "450+"). The 110 staff are on a non-public "whole organization" row, which shows in the field app's project dropdown. The planned pilots count in `active_projects` and are listed on `/businesses` as "Pilot (planning)".
- **Not run:** a browser or Lighthouse/axe pass, `cfn-lint`, and SES/S3 against real AWS. The ACM certificate ARN still needs to go into `.ebextensions/01_node.config`.
- **Brand text:** the checklist says logos read "SRCA", but the app uses "SR&C" (brand rule: SR&C).

## How to run locally
```bash
cd app
npm install --no-audit --no-fund

# Throwaway Postgres (Homebrew postgresql@16). LC_ALL is required on this Mac.
export LC_ALL=en_US.UTF-8 LANG=en_US.UTF-8
PG=/opt/homebrew/opt/postgresql@16/bin
$PG/initdb -D .localpg/data -U postgres -A trust --encoding=UTF8   # first time only
$PG/pg_ctl -D .localpg/data -o "-p 54329 -k /tmp" -l .localpg/pg.log start
$PG/createdb -h /tmp -p 54329 -U postgres srca_dev

export DATABASE_URL=postgres://postgres@127.0.0.1:54329/srca_dev
export NODE_ENV=development SESSION_SECRET=dev PORT=3099
npm run migrate && npm run seed
npm start            # http://localhost:3099
# Demo logins use SEED_PASSWORD (12+ chars; if unset, npm run seed prints a random one).
# First sign-in sets up MFA:
# admin@ editor@ viewer@ field@ reviewer@srca.life

$PG/pg_ctl -D .localpg/data stop
```

## How to run the tests
```bash
cd app
export LC_ALL=en_US.UTF-8 LANG=en_US.UTF-8
PG=/opt/homebrew/opt/postgresql@16/bin
$PG/pg_ctl -D .localpg/data -o "-p 54329 -k /tmp" -l .localpg/pg.log start
$PG/createdb -h /tmp -p 54329 -U postgres srca_test        # a separate, throwaway DB
DATABASE_URL=postgres://postgres@127.0.0.1:54329/srca_test npm test
```
The suite migrates the DB itself and seeds it if it has no roles. It refuses to run with `NODE_ENV=production` or against an RDS host. Files run one at a time (`--test-concurrency=1`) because `live-stats` compares public totals. See `tests/README.md`.

## Follow-up after Build Review 2 (Mon Nov 30, night)
- **Preview-as-Role read leak (Review 2 new P0): fixed.** `POST /admin/preview/start` now refuses (403 + `PREVIEW_ROLE_REFUSED` audit row) any role with a permission the admin doesn't already hold (`src/routes/auth/index.js`). New test in `tests/rbac.test.js`: a Role & User Admin can't preview Master, and the CSV export, consent list and AI settings stay 403.
- **`npm test`: 23/23 pass** on a fresh `srca_test` database.
- **`.ebignore` added** so `node_modules/`, `.localpg/` (~76 MB local DB), `uploads/`, `tests/` and `.env` never go into a Beanstalk bundle.
- Correction: the stricter `/field` CSP is already built (`src/app.js`), and P0 #1 is now fully closed with the preview fix.
- Still open: TOTP secrets in plain text + code reuse in-window (P2 #13), `PGSSL_REJECT_UNAUTHORIZED` default (P2 #15), no axe/Lighthouse pass yet (P2 #22), University Project Board, story-level consent path, `additional_contacts`, live deploy (Spencer).
