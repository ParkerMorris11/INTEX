# SR&C app structure — Team 4-07

- Keep one Express/EJS deployment and one Postgres schema. The strongest demonstrated path is field submission → reviewer approval → public totals and map.
- Five flows: **3 CONNECTED / 2 PARTIAL / 0 MISSING** at the code-wiring level. The November 30 curl run predates some fixes; do not claim those fixes have passed a browser/device regression run.
- Before the Thursday, December 3 noon MT freeze: unblock Sydney HTTPS/RDS, re-run the five flows on the integrated build, and capture real rubric evidence. Keep AI off and unverified photos private.

## 1. Architecture and ownership

Snapshot: Monday, November 30, 2026, `feature/app-scaffold` working tree during the fix round. `app/BUILD_STATUS.md` documents the earlier smoke run; `docs/archive/grading/BUILD_REVIEW_1.md` is a review of older code, not a current defect list. The merged migrations win over schema examples in the specs. The tracker is a 25% evidence count across 266 graded items, not a score or a reliable inventory of shipped routes (`docs/REQUIREMENTS_PROGRESS.md:5`). Gemini Neon UI is an incoming design input, not another app or database.

```mermaid
flowchart LR
  B[Public and staff browsers] --> DNS[Route 53: srca.life]
  F[Field phone: service worker and IndexedDB] --> DNS
  DNS --> ALB[Public ALB across two Sydney AZs: ACM HTTPS]
  ALB --> EB[Elastic Beanstalk: one Express app across two AZs]
  EB --> EJS[Public and admin EJS; static field PWA]
  EB --> PG[(Private RDS Postgres: app data and sessions)]
  SM[Secrets Manager] --> EB
  EB -. optional .-> S3[Private S3 photo storage]
  F -. presigned upload if configured .-> S3
  EB -. optional .-> SES[SES notifications]
  EB -. ships off .-> AI[Bedrock triage]
```

AWS diagram is target, not proof. ALB → app security group → RDS security group on 5432; private DB subnets in both AZs do **not** imply Multi-AZ RDS. One running app instance is not two-instance redundancy. Local mode can store compressed photos in Postgres and log email without sending. Maintain one stable session secret across instances. Owners per `docs/REPO_STRUCTURE.md:54`: **Liam** public UX/map/brand, **Spencer** admin/CRM/CMS/data, **James** field/sync/photos, **Parker** auth/permissions/AI switch/infra. Owner labels below are engineering ownership, not runtime permissions.

## 2. Sitemap and endpoint inventory

Grouped rows enumerate equivalent registrations. References in each table are line numbers in the named file. `GET`/`HEAD` read the same Express representation where supported; unlisted methods are not product routes. Audit writes and shared session/user lookups are implicit for protected/admin actions where the handler calls them, not repeated on every row.

### Public site and intake

Paths below are anonymous. For page rows, see `app/src/routes/public/index.js`; for APIs, see the referenced file under `app/src/routes/`.

| Method and path | Screen or action | Data | Owner / source |
|---|---|---|---|
| GET `/` | Home, hero and impact tiles | `cms_sections`, `public_impact_stats` | Liam / 226 |
| GET `/our-work` | Redirect to education | None | Liam / 243 |
| GET `/our-work/:pillar` (`education`, `water-shelter`, `jobs`) | Pillar page | `pillars`, `projects_businesses`, `public_pillar_stats` | Liam / 245 |
| GET `/map` | Map and list fallback shell | Pins fetched via map API | Liam / 271 |
| GET `/businesses` | Business profiles | `projects_businesses`, `pillars` | Liam / 283 |
| GET `/accountability` | Accountability, documents and dated impact | `accountability_documents`, `public_impact_stats` | Liam / 297 |
| GET `/get-involved` | Three pathway cards | None | Liam / 329 |
| GET `/get-involved/:path` (`donor`, `university`, `business`) | Path-specific inquiry form | `pillars`; form posts to intake | Liam / 338 |
| GET `/contact` | General inquiry form and receipt | `pillars`; receipt from query state | Liam / 359 |
| GET `/about` | About and approach | `cms_sections` | Liam / 373 |
| GET `/privacy` | Privacy page | None | Liam / 383 |
| GET `/api/public/stats`, `/api/public/map` | Totals and privacy-filtered pins | `public_impact_stats`; `public_map_pins`, `publishable_media` | Liam + Spencer / `api/public.js:18`, `api/public.js:37` |
| GET `/api/public/media/:id` | Consent-checked image bytes | `publishable_media`, `media_assets`, private S3 when set | Liam + James / `api/public.js:62` |
| POST `/api/inquiries` | Submit intake; CSRF, rate limit, validation and honeypot | `contacts`, `inquiries`, `pillars`, `inquiry_pillars`, `support_types`, `inquiry_support_types`, `triage_rules`, `users`; optional AI settings/log | Spencer + Parker / `api/inquiries.js:61`, `app/src/app.js:270` |

### Shared auth and infrastructure

Parker owns these routes. Unless noted, line references are in `app/src/routes/auth/index.js`.

| Method and path | Screen or action | Permission | Data / source |
|---|---|---|---|
| GET/POST `/login`, `/field/login` | Staff or lightweight field sign-in | Anonymous GET; password and rate limit on POST | `users`, `trusted_devices`, `session`, `user_sessions` / 346–349 |
| POST `/api/auth/login` | JSON login, MFA redirect | Anonymous, rate limit and API CSRF gate | Same auth stores / 356 |
| GET `/api/auth/me` | Current user/session probe | Signed in, otherwise 401 | `session`, user/role/permission joins / 368 |
| GET/POST `/mfa/setup` | Enroll TOTP | Pending login; POST rate limit and CSRF | `users`, `trusted_devices`, `session`, `user_sessions` / 379, 407 |
| GET/POST `/mfa/verify` | Verify TOTP, optionally trust device | Pending login; POST rate limit and CSRF | Same MFA stores / 452, 458 |
| POST `/logout` | End browser login | Form CSRF or API check | `session`, `user_sessions` / 519 |
| POST `/admin/preview/start`, `/admin/preview/stop` | Preview role / return to real role | Start requires role management; stop signed in; CSRF, preview read-only | `roles`, `role_permissions`, `permissions`, `session`, `audit_logs` / 560, 596 |
| GET `/health` | DB probe, no UI | Anonymous | Pool connectivity query / `app/src/app.js:111` |
| GET public static at root and `/public/*` | Styles/scripts/images | Anonymous | Files only / `app/src/app.js:137` (Liam for UI assets) |
| Unmatched request / error | HTML message or API error | Inherits request; no new access | No independent tables / `app/src/app.js:294` |

### Admin portal

Prefix **`/admin`** for every path below. Source: `app/src/routes/admin/index.js`. All require authenticated admin-capable staff; field-only staff stay out, mutations use CSRF, role preview is read-only. `CRM read` = either `crm:view_general` or `crm:view_financials`; `CRM edit` = financial access or general plus another administrative permission (not field submit alone); `Finance` = `crm:view_financials` (Master by default, a permission check rather than a hard-coded role). `Photo publish` = review AND either consent management or CMS publish. `Master` = seeded Master role or all permission keys. See router guards at 66, 109, 518, 643.

| Method and path | Screen/action | Permission | Primary data | Owner / line |
|---|---|---|---|---|
| GET `/` | Dashboard; widgets gated by permission | Any portal staff | `field_entries`, `field_entry_conflicts`, `inquiries`, `cms_sections` | Spencer / 234 |
| GET `/review` | Queue, conflicts and photo review | `field:review_all` | `field_entries`, `field_entry_conflicts`, `projects_businesses`, `pillars`, `users`, `field_entry_photos`, `media_assets`, `consent_records` | Spencer / 335 |
| POST `/review/:id/approve`, `/review/:id/return`, `/review/:id/conflicts/keep-server` | Approve, return for correction, resolve with server copy | `field:review_all` | `field_entries`, `field_entry_conflicts`, `consent_records` | Spencer / 389, 462, 434 |
| GET `/review/photos/:mediaId/file` | Private reviewer preview | `field:review_all` | `media_assets`, `field_entry_photos`, optional private S3 | Spencer + James / 536 |
| POST `/review/photos/:mediaId/publish`, `/review/photos/:mediaId/unpublish` | Toggle visibility via review UI | Photo publish | `media_assets`, `field_entry_photos`, `field_entries`, `publishable_media` → `consent_records` | Spencer + James / 571, 621 |
| GET `/crm`, `/crm/:id` | Filtered inbox / detail; outreach via mail client | CRM read | `inquiries`, `contacts`, `inquiry_pillars`, `pillars`, `inquiry_support_types`, `support_types`, `inquiry_notes`, `users` | Spencer / 728, 811 |
| GET `/crm/export.csv` | Download filtered, audited CSV | Finance | CRM inquiry/contact projection, `audit_logs` | Spencer / 752 |
| POST `/crm` | Manual inquiry creation | CRM edit | `contacts`, `inquiries`, `inquiry_pillars` | Spencer / 1015 |
| POST `/crm/:id/status`, `/crm/:id/owner`, `/crm/:id/triage` | Advance pipeline, reassign, override triage | CRM edit | `inquiries`, `users`; audit | Spencer / 868, 934, 968 |
| POST `/crm/:id/note`, `/crm/:id/notes/:noteId/delete`, `/crm/:id/contact` | Log note/reply, remove note, edit contact | CRM edit; financial note restrictions | `inquiry_notes`, `inquiries`, `contacts` | Spencer / 901, 1118, 1075 |
| POST `/crm/:id/delete` | Confirm and delete inquiry | Finance | `inquiries`, dependent links/notes; contact retained | Spencer / 1157 |
| GET `/consent`; POST `/consent/:id/withdraw` | Consent records and takedown | `consent:manage` | `consent_records`, `media_assets`, `field_entries` | Spencer / 1203, 1212 |
| GET `/site` | Site editor and revision history | `cms:edit` OR `cms:publish` | `cms_sections`, `cms_revisions`, `users` | Spencer / 1276 |
| POST `/site/:key/draft` | Save draft | `cms:edit` | `cms_sections`, `cms_revisions` | Spencer / 1302 |
| POST `/site/:key/publish`, `/site/:key/rollback/:revisionId` | Publish or restore a revision | `cms:publish` | `cms_sections`, `cms_revisions` | Spencer / 1346, 1381 |
| GET/POST `/documents`; POST `/documents/:id`, `/documents/:id/delete` | Accountability document list/create/update/delete; linked from Site | `cms:edit` OR `cms:publish`; publish permission to change visibility or delete a live document | `accountability_documents`, `users` | Spencer / 1463, 1483, 1510, 1546 |
| GET/POST `/users`; POST `/users/:id/roles`, `/users/:id/active`, `/users/:id/reset-mfa`, `/users/:id/sign-out` | User list/create, role assignment, activation, recovery, revoke sessions | `roles:manage` plus grant/target/last-admin checks | `users`, `roles`, `permissions`, `role_permissions`, `user_roles`, `trusted_devices`, `session`, `user_sessions` | Parker / 1577, 1614, 1657, 1718, 1746, 1762 |
| GET/POST `/roles` | Role list and custom role create; preview routes above | `roles:manage` plus grant ceiling | `roles`, `permissions`, `role_permissions`, `user_roles` | Parker / 1776, 1801 |
| GET/POST `/settings/triage` | Rules list, save and delete | `roles:manage` | `triage_rules`, `pillars`, `users` | Spencer / 1839, 1860 |
| GET/POST `/settings/ai` | AI status and switch | Master | `ai_settings`, `ai_call_logs` | Parker / 1904, 1913 |

### Field PWA

James owns this lane; `app/src/app.js:166` serves the anonymous shell/assets, not anonymous records. Auth routes are listed above. Client routing is in `app/field-app/js/app.js:179`; `app/field-app/js/db.js:22` defines local storage. Existing signed-in user context enables offline use; first sign-in and API operations need network.

| Method and path | Screen/action | Permission | Data / source |
|---|---|---|---|
| GET `/field` → `/field/`; `/field/#/` | Installed shell / entries, sync badges and controls | Public shell, staff data gated | IndexedDB entries, photos and metadata / `app/field-app/js/app.js:85` |
| `/field/#/new`, `/field/#/entry/:localId`, `/field/#/conflict/:localId` | Capture/edit/photo/consent; compare conflict | Staff local context; server enforces writes | IndexedDB outbox, cached reference data / `app/field-app/js/app.js:117`, `app/field-app/js/app.js:166` |
| GET `/field/sw.js`, `/field/manifest.webmanifest`, `/field/js/*`, `/field/css/*`, `/field/icons/*` | Install/offline shell and assets | Anonymous | Static files and browser cache, no PG / `app/src/app.js:166` |
| GET `/api/field/me`, `/api/field/reference-data` | Identity/capabilities; dropdown snapshot | Signed in | User context; `pillars`, `projects_businesses` / `app/src/routes/api/field.js:286`, `app/src/routes/api/field.js:296` |
| GET `/api/field/entries` | Pull server entries/statuses | Signed in; own rows unless `field:review_all`, `?mine=1` restricts | `field_entries` / `app/src/routes/api/field.js:322` |
| POST `/api/field/entries`; PUT `/api/field/entries/:id` | UUID create; versioned update/conflict | `field:submit_own`; update own unless review permission, plus state checks | `field_entries`, `projects_businesses`, `field_entry_conflicts`, audit / `app/src/routes/api/field.js:335`, `app/src/routes/api/field.js:431` |
| POST `/api/field/entries/:id/photos/presign`, `/api/field/entries/:id/photos/complete`, `/api/field/entries/:id/photos` | Upload contract/complete; direct multipart in DB mode | `field:submit_own` plus entry access | `field_entries`, `media_assets`, `field_entry_photos`, `consent_records`; S3 object or DB bytes / `app/src/routes/api/field.js:580`, `app/src/routes/api/field.js:623`, `app/src/routes/api/field.js:660` |

## 3. Connection map

**CONNECTED** = named path is wired through to its product output; where fixes are new, runtime evidence is called out separately. **PARTIAL** = a delivery, privacy or acceptance gap remains on the named path. **MISSING** = no usable spine for the path. No live AWS or fresh device test was run for this document.

```mermaid
flowchart LR
  Phone[Field form] --> Outbox[IndexedDB outbox] --> Sync[UUID and version sync] --> Review[Admin review]
  Review --> Approved[Approved entries] --> Views[Stats and privacy-map views] --> Public[Home and map]
  Phone --> Receipt[Photo plus consent receipt] --> Publish[Reviewer publishes] --> Media[Consent-checked media endpoint]
  Withdraw[Consent withdrawal] -->|revokes| Media
  Inquiry[Public inquiry] --> Contact[Deduped contact and inquiry] --> Rules[Rules choose owner] --> CRM[CRM and overdue flag] --> Reply[External mail client and manual log]
  Draft[CMS draft] --> Live[Publish snapshot] --> Public
  Roles[Session and database role joins] --> Gates[Server permissions and matching menus]
```

1. **CONNECTED — field → sync → review → approval → totals/map.** Form save `app/field-app/js/form.js:300` → outbox sender `app/field-app/js/sync.js:144` → UUID create and versioned update `app/src/routes/api/field.js:335`, `app/src/routes/api/field.js:431` → review and approval `app/src/routes/admin/index.js:335`, `app/src/routes/admin/index.js:389` → views `app/src/db/migrations/002_programs_field.sql:186`, `app/src/db/migrations/008_conflicts_consent_map_privacy.sql:128` → Home and map `app/src/routes/public/index.js:226`, `app/src/routes/api/public.js:37`. Prior smoke proved retry dedupe and approval changing both stats and pins (`app/BUILD_STATUS.md:44`); it did **not** prove recovery after 10 entries in airplane mode on a phone. Verify returned entries and unresolved conflicts stay out of the public path as appropriate; numeric eligibility and pin/story privacy are separate.
2. **PARTIAL — photo → consent → publish → withdrawal.** Phone collects consent and photo together (`app/field-app/js/form.js:366`), uploads after parent sync (`app/field-app/js/sync.js:200`); transactional media/link/receipt creation (`app/src/services/photos.js:176`) feeds publication (`app/src/routes/admin/index.js:571`). Permissions, alt text and the consent-backed view gate public bytes. Map adds a lazy photo control (`app/src/services/stats.js:153`, `app/public/js/map.js:110`); every media request rechecks eligibility (`app/src/routes/api/public.js:62`). Withdrawal (`app/src/routes/admin/index.js:1212`, `app/src/services/consent.js:41`) must remove the photo for new requests, including from a stale popup; it cannot recall images already downloaded. Smoke only proved a private DB upload (`app/BUILD_STATUS.md:53`), not the newly wired publish/withdraw or interrupted S3 path. Hold public photos until the deployed media path and the synthetic positive/negative matrix (no-person site, internal-only, minor without guardian, withdrawn, wrong approver, missing alt text) pass.
3. **PARTIAL — inquiry → dedupe → rules → owner → CRM → reply/flag.** Intake lowercases email and upserts contact, then creates a separate inquiry and joins (`app/src/routes/api/inquiries.js:61`, `app/src/routes/api/inquiries.js:124`); rules match type/pillar and route ownership (`app/src/services/triageRules.js:53`, `app/src/routes/api/inquiries.js:186`). CRM list/detail and the weekday rule (`app/src/routes/admin/index.js:728`, `app/src/routes/admin/index.js:811`, `app/src/services/businessDays.js:57`; SQL `app/src/db/migrations/005_crm.sql:197`) flag New/unanswered items at five business days. Outbound acknowledgment/alert were log-only in smoke (`app/src/services/email.js:61`); real human reply is `mailto:` plus a CRM log, not monitored delivery (`app/src/views/admin/crm-detail.ejs:36`, `app/src/routes/admin/index.js:901`). Non-New status can set the response timestamp (`app/src/routes/admin/index.js:885`), so teach staff not to use status advance as proof an email was sent. Check Friday/weekend, five-day boundary and auto-reply-not-human cases.
4. **CONNECTED — CMS draft → publish → public page.** Save and publish are distinct permissions and revisions (`app/src/routes/admin/index.js:1302`, `app/src/routes/admin/index.js:1346`, `app/src/routes/admin/index.js:1381`); public selects only visible published copies (`app/src/routes/public/index.js:145`). Home now consumes `hero` and `impact_intro`, About consumes `story` and `approach` (`app/src/views/public/home.ejs:10`, `app/src/views/public/about.ejs:32`). Earlier P0 key mismatch is addressed in checkout; re-run draft invisible → publish visible → rollback. Not a general-purpose page builder.
5. **CONNECTED — roles → menus and permissions.** Real-user role joins reload at request time (`app/src/middleware/auth.js:94`); guard on router plus per-action keys controls access even without a menu (`app/src/routes/admin/index.js:70`, `app/src/views/layouts/admin-top.ejs:18`). Preview uses only selected permissions with writes disabled (`app/src/middleware/auth.js:58`, `app/src/app.js:218`). Grant restrictions and session-revocation handlers are present (`app/src/routes/admin/index.js:140`, `app/src/routes/admin/index.js:1657`, `app/src/routes/admin/index.js:1746`); re-run negative grant/target/preview and MFA reset tests. Baseline smoke demonstrated field-only, viewer, editor, and reviewer separation only.

## 4. Highest grading return per hour

Ranked by rough **tracker evidence gain per active owner-hour**, not invented faculty weights. Ranges are estimates and overlap; each row can move only once, and yellow → green is half a unit. Start long-running AWS/DNS first regardless of rank. Verify the P0 fixes instead of rebuilding them, and move rows only after evidence exists.

| Rank | Next work / proof | Tracker rows | Approximate reach / active effort |
|---|---|---|---|
| 1 | Validate current screens, run a real inquiry + duplicate + notes/edit/delete/export on fake data, and capture responsive/keyboard baseline. Close existing functionality first; Liam handles any due Monday portal/PNG items separately and immediately. | `403-01–07`, `CL-B02–09`, `CL-B12`, `CL-C03–07`, `CL-C10–12`; Monday `401-43–45` | 12–20 rows / 1.5–2.5 h across owners |
| 2 | Reuse diagrams for FigJam and IS 404, prefill runbook, save sanitized config and network/RDS evidence when live. | `401-08`, `401-54`, `404-16–30`, `PRES-11–16`, `CL-F10` | 10–17 rows / 2–3 h once infra exists |
| 3 | Prove offline spine and photo gate: 10 phone entries, interrupted sync, conflict, approval delta, publish/withdraw negative matrix, and narrow CMS/roles P0 re-test. | `403-03`, `403-08`, `403-11`, `CL-C01–02`, `CL-C13–18`, `CL-D06–11`, `CL-F03`, `XCT-05` | 10–17 rows / 2–3 h, divide by lane |
| 4 | Provision and prove HTTPS + private RDS; verify app write, restore, and least privilege. Capture a genuine deployment even if polish is unfinished. | `403-14`, `404-01–15`, `CL-F05`, `XCT-06` | 10–15 rows / 4–6 active h plus provisioning/validation waits |
| 5 | Apply approved Neon direction to three screens and shared tokens, test compact phone + desktop/keyboard/Slow 3G; finish brand/evaluation evidence. | `401-48–52`, `403-02`, `403-09–10`, `CL-A01–05`, `CL-B01`, `CL-D01–05`, `CL-F08` | 8–14 rows / 3–4 h across owners; three alternatives/evals need real artifacts |
| 6 | Qualify SES only if verified identities/sandbox permit; otherwise label log-only. Run 30 sample inquiries rules-first; document AI off and disclosure separately. | `CL-C08–09`, `CL-E01–08`, `CL-F09`, `AI-03–07` | 5–9 rows / 2–3 h plus external waits; don't claim missing AI draft or donor-update flows |

**Defer explicitly:** University Project Board (`CL-B10`; schema is not a route), AI reply/donor generators (`CL-E03–04`), broad redesign and extra-credit expansion. Real replies remain external. Start known requirements such as restore early; do not cut consent to save a demo. For client-facing facts, use approved copy/data only; label seed fixtures as demo and verify USD displayed everywhere (`CL-F02`, CRM amounts, cost handoff).

## 5. Freeze risks and release gates

| Risk | Gate / contingency |
|---|---|
| DNS delegation, ACM and platform setup outlast coding | Parker and Spencer confirm delegation and existing DNS records, start ACM and networking in parallel, prove externally. If apex isn't ready, use an authorized, validated hostname if available; report apex/TLS separately. An HTTP EB URL is not HTTPS credit. |
| Health succeeds but writes fail; multi-instance boot/migration races | Use `/health` plus an actual synthetic insert/read; compare both instance logs and migration state. `app/.platform/hooks/postdeploy/01_migrate.sh:1` runs after deploy; verify DB env injection and migration/runtime privileges rather than assuming advisory lock makes readiness or rollback automatic. Snapshot before schema changes, keep previous app bundle, rehearse compatible restore into a separate private instance. |
| Shared demo credentials or live PII go public | Do not use default seed passwords on the public deployment (`app/src/db/seeds/seed.js:58`). Synthetic evidence only, private bucket, role/CSRF/MFA and session revocation tests with non-Master accounts, no secrets in evidence. If photo eligibility fails, leave photos private. |
| Cheap Android behaves differently from curl | James tests install, airplane/reopen, reauth, retry, shared phone isolation and version conflicts; Liam tests fallback map, labels/JS state, keyboard/focus/mobile, and total downloads. Back out a theme change rather than breaking form IDs, badges or offline scope. |
| Approved totals can change without a second approval | Reviewer edits to approved entries are now audited but still update public totals directly (`app/src/routes/api/field.js:528`). Decide whether edits must return to pending; if not, document the direct-correction privilege and demonstrate the audit trail. |
| Evidence, dates or costs are oversold | Freeze **Thu Dec 3, noon MT**; separate portal deadlines in tracker. Record build identity, UTC/MT timestamp, URL, evidence and reviewer per requirement. Infrastructure costs in USD, with current calculator assumptions and deployment/restore costs separated; no claim of active daily backups from dashboard placeholder alone. |
