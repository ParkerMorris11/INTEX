# Build Review 1: integrated SR&C app (independent, read-only)

Reviewed 2026-11-30 against IS 403 requirements, client acceptance criteria, and the security checklist. Sources: `app/BUILD_STATUS.md`, `docs/REPO_STRUCTURE.md`, `docs/specs/*`, and all server, field-PWA, migration and view code. No files were edited. All paths are relative to `app/`.

## TL;DR
- **The core is in good shape.** SQL is parameterized everywhere, authorization is checked on the server for every admin route, CSRF covers every form, sessions and MFA are well built, field sync is idempotent and returns 409 on conflicts, the field bundle is about 110 KB (well under 300 KB), and AI is off by default with an allowlist that keeps PII out.
- **4 problems a grader or client could hit in a demo:** (1) `roles:manage` lets a "Role & User Admin" make themselves Master Admin. (2) Publishing the seeded Home CMS sections changes nothing on the public site, because the template reads a key that doesn't exist. (3) No photo can ever become public, so the "consent withdrawal unpublishes" check passes only because nothing was ever published. (4) Only `triage_rules` has a real Delete, so the "full CRUD" requirement rests on a settings table.
- **Also fix before freeze:** sync-conflict rows stay in the review queue after approval; reviewer edits to approved entries go live with no audit row; MFA reset doesn't end the user's live sessions; consent `permitted_uses` is never asked and defaults to the widest use; household and widow visits get public map pins at about 1 km.

---

## Prioritized bugs and gaps

### P0: fix before the demo or grading

| # | Where | Problem | Why it matters | Fix |
|---|---|---|---|---|
| 1 | `src/routes/admin/index.js:910` (`POST /users/:id/roles`), `:989` (`POST /roles`), `:934` (deactivate), `:953` (reset MFA) | **Privilege escalation.** Any `roles:manage` holder, including the seeded "Role & User Admin" (spec: *"without seeing website drafts or donor financials"*), can give themselves the Master / Super Admin role, or create a custom role with all 8 permissions and assign it to themselves. They can also deactivate the Master Admin or reset that account's MFA. | Breaks least-privilege and the spec's role design. A security grader will try this. | Refuse any role grant or custom role whose permissions the actor doesn't hold. Block changes to your own roles. Only a Master Admin may deactivate a Master Admin or reset their MFA. Audit every refusal. |
| 2 | `src/views/public/home.ejs:5` vs `src/db/seeds/02_demo_data.sql:150,156` | **The CMS doesn't reach the Home page.** Home reads `cms.mission`, but the seeded sections are `home.hero` and `home.impact_intro`. Publishing them, including the seeded pending draft meant for the demo, changes nothing. `about.approach` (`:168`) is never rendered either; only `about.story` is. | Spec acceptance test (1), "edit a page, save a draft, publish it", fails on Home. That's the most visible CMS demo. | Render `cms.hero` and `cms.impact_intro` in `home.ejs` (and `cms.approach` in `about.ejs`), or rename the seed keys to match. Then republish once and check the change shows on `/`. |
| 3 | `src/services/photos.js:181` (always `is_public = FALSE`); no admin route sets `media_assets.is_public = TRUE` | **No photo can ever be published.** `publishable_media` and `/api/public/media/:id` are correct, but nothing feeds them. Consent withdrawal (`src/services/consent.js:69`) "unpublishes" photos that were never public, and it changes nothing that's actually public (pins and stats stay the same). | Client acceptance "consent withdrawal unpublishes" passes only because nothing was published. Nothing visible changes in a demo. | Add a review-queue action, "Publish photo" (`consent:manage` or `cms:publish`), that sets `is_public = TRUE` only when the view's consent check passes and alt text exists (the DB already requires alt text). Demo path: publish → see it on the map popup → withdraw → it returns 404. |
| 4 | Whole admin router | **Full CRUD is thin.** The only real Delete is a triage rule (`src/routes/admin/index.js:1047`). Inquiries, contacts, field entries, CMS sections and roles have no delete. Users are only soft-deactivated, which the spec requires. | IS 403 graders usually look for CRUD on a main entity, not a settings table. | Add an audited Delete on one main entity. Good options: an inquiry or contact in the CRM (Master Admin only, confirm step), or a field worker deleting their own still-pending entry (`DELETE /api/field/entries/:id`). State in the README which entity shows full CRUD. |

### P1: correctness and spec gaps

| # | Where | Problem | Why it matters | Fix |
|---|---|---|---|---|
| 5 | `src/routes/admin/index.js:201` and `:219-227` | Approving a row with `sync_status = 'conflict'` leaves it flagged. The queue lists `review_status = 'pending' OR sync_status = 'conflict'`, so the approved row stays there for good, and Approve then says "already approved". Admins also have no side-by-side conflict view (spec 3.3). | The queue never clears. The conflict-resolution item in the spec isn't built on the admin side. | On approve or return, set `sync_status = 'synced'`. Add a small conflict view built from the `field_entry.sync_conflict` audit row (`phone_copy`) next to the current row. |
| 6 | `src/routes/api/field.js:389-443` | A reviewer can `PUT` an **approved** entry. The change goes straight into public totals with no audit row (this route never calls `logAudit` on success). | Public numbers can change with no record of who changed them. | Write an audit row with before and after values on every successful PUT. Consider sending approved edits back to `pending`. |
| 7 | `src/routes/admin/index.js:953-966` | MFA reset (and the "lost phone" case) leaves the user's live sessions running. A field session lasts up to 14 days. `user_sessions` is recorded but never used to end sessions. This also duplicates `resetMfa()` in `src/middleware/auth.js:128`, and that version clears `mfa_enrolled_at` but this one doesn't. | A stolen phone stays signed in after the admin "resets" it. | Call the middleware helper, then `DELETE FROM session WHERE sess->>'userId' = $1` (connect-pg-simple table) and stamp `user_sessions.ended_at`. Add a "Sign out everywhere" button. |
| 8 | `src/services/photos.js:113-145`, `003_media_consent.sql` (`permitted_uses` default) | The phone never asks for **permitted uses**. Every person photo defaults to `website_and_donor_reports`, the widest consent. | Spec 3.4 lists `permitted_uses` as a consent field. Assuming the widest use is a privacy risk with minors. | Add a 3-option choice on the phone and validate it on the server. Default to `internal_only` when it's missing. |
| 9 | `src/routes/admin/index.js:222`, `002_programs_field.sql:225-242` | Approval sets `is_public = TRUE` for **every** non-story entry, including `visit` and `food_support` (widows and single mothers). They then appear as map pins rounded to 2 decimals (about 1.1 km). | In a small village, about 1 km can still point to one household. | Show pins only for `wash_station` and businesses, or round household-type entries to 1 decimal. |
| 10 | `field-app/sw.js:102-103` | The navigate handler calls `response.clone()` inside an async `caches.open().then()` callback, *after* it has returned the response. By then the browser may already be reading the body, so `clone()` throws and the cached shell isn't updated. Any navigation under `/field` (not only `/field/`) is also cached under the `/field/` key. | The offline shell can go stale after a deploy, and the error happens silently. | Clone synchronously (`const copy = response.clone()` before `caches.open`), and only cache when `url.pathname` is `/field` or `/field/`. Bump `CACHE_VERSION`. |
| 11 | `src/routes/admin/index.js:86` | `isMasterAdmin` matches any role name containing "master" (for example "Webmaster"). | Anyone with that custom role can turn the AI switch on. Low severity, but it's a weak authorization check. | Match on `brief_alias = 'admin'` or the exact system role name, or require all 8 permissions. |
| 12 | `src/routes/api/inquiries.js:76` | `giving_range` is free text up to 80 characters, not checked against the dropdown list. | Spec and the team rule say it's a category, never an exact amount. A crafted post could store an exact figure. | Accept only values from `GIVING_RANGES` (export it from `routes/public`); store null for anything else. |

### P2: hardening, docs and nits

| # | Where | Note |
|---|---|---|
| 13 | `src/routes/auth/index.js:436`, `:51` | TOTP secret is stored in plain text, and the same code can be reused within its window (BUILD_STATUS already lists this). Encrypt the secret with a KMS or env key, and store the last-used time-step to block reuse. |
| 14 | `src/app.js:120` | `/health` returns the raw DB error message publicly. Return `"down"` only and log the details. |
| 15 | `src/config/env.js:60` | `PGSSL_REJECT_UNAUTHORIZED` defaults to false. Ship the RDS CA bundle and turn it on in production. |
| 16 | `package.json` (`"test": "node --test"`) | There are no tests (`tests/` from REPO_STRUCTURE doesn't exist). Add at least an authz matrix test (Viewer POST gives 403, field-only `/admin` gives 403), an idempotency test, and a 409 test. |
| 17 | `src/middleware/auth.js:74` + `admin/index.js:280-285` | Preview-as-Role keeps `roles:manage`, so previewing "Viewer" still shows CRM edit buttons (`canEditCrm` is true). The preview misrepresents the Viewer role. Exclude `roles:manage` when computing `canEditCrm` during a preview. |
| 18 | `src/routes/api/field.js:511` | The CSRF token travels in the URL query for direct uploads, so it can end up in logs. Send it in the `X-CSRF-Token` header from the phone instead. |
| 19 | `src/services/email.js:50` | The log-only mode writes visitor email addresses to server logs. Mask them (`s***@example.com`). |
| 20 | `app/BUILD_STATUS.md` "Known gaps" | Out of date: `university_program` **is** saved (`src/routes/api/inquiries.js:130`). |
| 21 | `src/views/layouts/public-bottom.ejs:12` | The footer says "Solomon Rise & Care Association", but `brand.fullName` is "Solomon Rise & Care". Pick one (brand rule: SR&C). |
| 22 | WCAG | Labels, `lang`, skip links, `:focus-visible`, `aria-live` and escaped output are present, but no Lighthouse or axe pass has been run. Run one on `/`, `/map`, `/contact`, `/admin/crm` and `/field` before the freeze. |

---

## Requirement checklist

| Requirement | Status | Evidence |
|---|---|---|
| Express | Pass | `src/app.js` |
| Login + cookies | Pass | `express-session` + PG store; `httpOnly`, `secure` (prod), `sameSite=lax`; id regenerated at login (`src/routes/auth/index.js:205`) |
| Meaningful logged-in metric | Pass | `/admin` dashboard: pending, conflicts, approved this month, people served with as-of date, overdue inquiries |
| External API (map) | Pass | Leaflet 1.9.4 from cdnjs with SRI + OSM tiles, list fallback (`public/js/map.js`) |
| Full CRUD | **Weak** | Only `triage_rules` (see #4) |
| Security basics | Pass, except #1 | See below |
| WCAG basics | Likely pass, not yet tested | See #22 |
| Offline support | Pass | SW app shell, IndexedDB outbox, 401 pause, backoff, unsynced-logout guard |
| Commented code | Pass | Every file has a header explaining why, plus inline reasons |
| Live stats from approved entries only | Pass | `public_impact_stats` view, approved rows only, plus as-of date |
| Review queue gates public data | Pass | Pending and returned entries never count; story needs consent |
| Consent withdrawal unpublishes | **Only vacuously** | Trigger and service are correct, but nothing can be published (#3) |
| CRM dedupe + 5-business-day flag + admin-only CSV | Pass | `ON CONFLICT (email)`; JS rule matches SQL `inquiry_flags`; CSV needs `crm:view_financials` (Master only), is audit-logged and formula-safe |
| Field idempotent sync + 409 | Pass | UNIQUE `client_submission_id` + `ON CONFLICT DO NOTHING`; version check in the same UPDATE statement; phone offers "Keep mine" or "Use server" |
| Field bundle < 300 KB | Pass | About 75 KB of HTML/CSS/JS (about 25 KB gzipped) + 34 KB icons |
| No PII to AI | Pass | Allowlisted payload (no message text by default) + regex last gate |
| AI off by default | Pass | `ai_settings.ai_enabled = false`, so no SDK call and $0; only a Master Admin can switch it |
| Parameterized SQL everywhere | Pass | Every dynamic fragment is a `$n` placeholder or a fixed column list |
| Server-side authz on every admin route | Pass, except #1, #11 | `requireLogin`, `requireAnyAdmin`, `fieldOnlyGuard`, plus a `requirePermission` on each route |
| `giving_range` masking | Pass | `maskRow` on list and detail; financial notes filtered in SQL |
| CSRF on forms | Pass | Every POST form has `_csrf`; JSON APIs rely on the no-CORS preflight (a documented choice) |
| Rate limits | Pass | Login 30 per 15 min per IP + DB lockout after 5; public forms 5 per 10 min; API 1000 per 15 min |
| bcrypt | Pass | Cost 10 (dummy hash) or 12 (new users); timing equalized for unknown emails |
| MFA | Pass, except #7, #13 | TOTP enforced for all staff; trusted-device token stored hashed, expires in 30 days, revocable |

## What's genuinely solid
- **SQL safety:** I found no string-built values in any query. The dynamic CRM filters push `$n` parameters, and the field INSERT/UPDATE uses a fixed column list.
- **Layered authorization:** the whole `/admin` tree runs `fieldOnlyGuard` + CSRF in `app.js`, the router repeats `requireLogin` and `requireAnyAdmin`, and each route has its own permission key. Permissions are reloaded from the DB on every request, so removing a role or deactivating a user takes effect on the next click. Unknown permission keys throw at boot.
- **Auth:** no account enumeration (same message, dummy bcrypt for unknown emails); per-account lockout stored in the DB, so it holds across both servers; session regenerated at login; open-redirect guard on `returnTo`; POST-only logout with a token or same-origin check.
- **Headers:** helmet CSP with a per-request nonce, no inline handlers, `frame-ancestors 'none'`, HSTS in production, `x-powered-by` off, and no stack traces in error pages.
- **Field sync engineering:** race-safe idempotency for both entries and photos (`photo_uuid` UNIQUE, deterministic S3 key), version check and write in one statement, a 401 never loses data, it never sends an entry under the wrong user on a shared phone, and Wi-Fi-only mode is included.
- **Public data hygiene:** one set of DB views defines what counts; pins are rounded and carry no names, notes or revenue; the photo route re-checks consent on every request with `no-store`; map popups are HTML-escaped; EJS never outputs unescaped data.
- **CRM details:** contact dedupe by lower-cased email, honeypot, the auto-reply never clears the overdue clock, owner and triage overrides are audit-logged with old and new values, and the CSV has a BOM and formula-injection guard.
- **AI guardrails:** off by default with no model call; the payload is categories only (allowlist); PII regex as a last gate; the monthly budget is enforced under an advisory lock; it falls back to rules on timeout; the AI never picks the owner.
