# Lanes 4 & 5 Implementation Specification — Admin Portal, `009_r2_updates.sql`, Field PWA & 30-Inquiry AI Eval

**Project:** BYU INTEX Fall 2026 — Team 4-07 · Solomon Rise & Care Association (**SR&C**, `srca.life`)  
**Scope:** Exact, file-by-file, implementation-ready spec for **Lane 4** (Admin Portal + DB migration `009`) and **Lane 5** (Field PWA `/field` + 30-Inquiry Rules-vs-Bedrock Eval + Post-Lanes Automated Tests).  
**Governing Contract:** `docs/build-plan/BUILD_PLAN_R2.md` §3–§4. All 23 existing automated tests in `app/tests/` MUST remain green (`23/23` + new tests).

---

## 0. Strict File Ownership & Invariants

### Lane 4 Owned Files
- `app/src/db/migrations/009_r2_updates.sql` *(NEW)*
- `app/src/db/seeds/01_reference.sql` *(additive sync for fresh DBs — see §1)*
- `app/public/css/admin.css`
- `app/src/views/layouts/admin-top.ejs`
- `app/src/views/layouts/admin-bottom.ejs`
- `app/src/routes/admin/index.js`
- `app/src/views/admin/dashboard.ejs`
- `app/src/views/admin/review.ejs`
- `app/src/views/admin/crm.ejs`
- `app/src/views/admin/crm-detail.ejs`
- `app/src/views/admin/site.ejs`
- `app/src/views/admin/documents.ejs`
- `app/src/views/admin/consent.ejs`
- `app/src/views/admin/users.ejs`
- `app/src/views/admin/roles.ejs`
- `app/src/views/admin/triage.ejs`
- `app/src/views/admin/settings-ai.ejs`
- `app/src/views/admin/message.ejs`
- `app/src/views/admin/audit.ejs` *(NEW)*
- `app/src/views/admin/projects.ejs` *(NEW)*
- `app/src/views/admin/donor-updates.ejs` *(NEW)*

### Lane 5 Owned Files
- `app/field-app/index.html`
- `app/field-app/css/field.css`
- `app/field-app/js/app.js`
- `app/field-app/js/form.js`
- `app/field-app/js/conflicts.js`
- `app/field-app/js/db.js`
- `app/field-app/js/sync.js`
- `app/field-app/js/photos.js`
- `app/field-app/sw.js`
- `app/field-app/manifest.webmanifest`
- `app/field-app/icons/icon.svg`, `icon-192.png`, `icon-512.png`
- `app/src/services/ai/piiScrubber.js` *(1-line `LONG_DIGITS_RE` hardening in `containsPII()`)*
- `app/scripts/evaluate_ai_triage.js` *(NEW)*
- `app/tests/fixtures/inquiries_30_labeled.json` *(NEW)*
- `app/tests/r2-admin-field-ai.test.js` *(NEW)*

### Non-Negotiable Test-Protected Hooks (DO NOT BREAK)
1. `crm-detail.ejs`: Keep exact string `Hidden (needs financial access)` when `i.giving_masked` is true (`tests/rbac.test.js:69`).
2. `review.ejs`: Keep exact markup `badge-red">Conflict</span>` and form action `/admin/review/<%= e.id %>/conflicts/keep-server` (`tests/field-sync.test.js:152-153`).
3. `routes/admin/index.js`: `POST /admin/consent/:id/withdraw` MUST NOT require `req.body.confirm === 'on'` server-side (`tests/consent.test.js:125` posts `{}`).
4. Zero `<script>` tags in any `/admin/*` view. All admin actions are plain `<form method="get">` or `<form method="post">` with `<input type="hidden" name="_csrf" value="<%= csrfToken %>">`.
5. `app/field-app/` MUST have zero inline `<script>`, zero inline `style="..."` attributes, zero external URLs/fonts (`FIELD_CSP` sets `font-src 'none'`), and total uncompressed size **strictly `< 300 KB`** (target `≤ 190 KB`).

---

## 1. Database Migration: `app/src/db/migrations/009_r2_updates.sql`

### Compatibility Analysis (`001`–`008` + `migrate.js`)
- `migrate.js` runs `001`–`009` in order inside a transaction per file and records SHA-256 checksums in `schema_migrations`. **Never edit `001`–`008`.**
- On an **already-seeded DB**, `roles`, `permissions`, and `support_types` are already populated, so `009` inserts the new rows idempotently.
- On a **brand-new DB**, `migrate.js` runs **before** `seed.js` (`01_reference.sql`). `009`'s `INSERT INTO support_types` succeeds immediately; its `INSERT INTO role_permissions ... SELECT ... FROM roles ...` cleanly inserts 0 rows without error. Therefore, **also add the two matching idempotent entries to `app/src/db/seeds/01_reference.sql`** (`('Website & Content Admin', 'field:review_all')` and `('expertise', 'Technical or business expertise', 8)` — `seed.js` is not checksummed and uses `ON CONFLICT DO NOTHING`).
- **Existing test check (`tests/rbac.test.js`):** `editor` (`Website & Content Admin`) is tested for `403` on `/admin/crm/export.csv` (`crm:view_financials`), NOT on `/admin/review`. Granting `field:review_all` to `Website & Content Admin` preserves all 23 existing tests and fixes the brief's `editor` handoff test.

### Exact SQL (`app/src/db/migrations/009_r2_updates.sql`)
```sql
-- =============================================================================
-- 009_r2_updates.sql
--
-- Round 2 idempotent updates (safe on both fresh and already-seeded DBs):
--   1. Add 'expertise' support_type for the public Get Involved / Contact form.
--   2. Grant 'field:review_all' to Website & Content Admin (brief_alias='editor')
--      so the brief's editor role can approve field entries and publish photos.
--   3. Add covering index on audit_logs(action_type, created_at DESC) for the
--      new /admin/audit filtered viewer.
-- =============================================================================

-- 1. Support type: Technical or business expertise (matches brief + Lane 3 form)
INSERT INTO support_types (support_key, label, display_order)
VALUES ('expertise', 'Technical or business expertise', 8)
ON CONFLICT (support_key) DO NOTHING;

-- 2. Grant field:review_all to Website & Content Admin (brief_alias = 'editor')
--    On a fresh DB (migrated before seed), this SELECT returns 0 rows safely;
--    seeds/01_reference.sql carries the matching grant for fresh installs.
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
  FROM roles r
  JOIN permissions p ON p.permission_key = 'field:review_all'
 WHERE r.brief_alias = 'editor' OR r.role_name = 'Website & Content Admin'
ON CONFLICT DO NOTHING;

-- 3. Support fast filtered queries on /admin/audit (action_type + date range)
CREATE INDEX IF NOT EXISTS idx_audit_logs_action_created
  ON audit_logs (action_type, created_at DESC);
```

### Matching Additive Lines in `app/src/db/seeds/01_reference.sql`
1. In `role_permissions` VALUES block (after line 57):
   `('Website & Content Admin', 'field:review_all'),`
2. In `support_types` VALUES block (after line 180):
   `('expertise', 'Technical or business expertise', 8)`

---

## 2. Lane 4 — Admin Portal Restyle & 4 New Screens

### 2.1 Admin Shell & Brand v2 Restyle (`admin-top.ejs`, `admin.css`)

#### `app/src/views/layouts/admin-top.ejs`
1. **Google Fonts (`<head>`):** Replace the League Spartan `<link>` on line 40 with:
   ```html
   <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..600;1,9..144,400..600&family=Montserrat:wght@400;500;600;700&display=swap">
   ```
   *(Zero League Spartan Google Font link anywhere.)*
2. **Sidebar Brand:** Replace text `.admin-brand` with short white SVG logo from Lane 1's contract:
   ```html
   <a class="admin-brand" href="/admin">
     <img src="/img/brand/logo-short-white.svg" alt="SR&amp;C" width="112" height="32">
     <small>Staff portal</small>
   </a>
   ```
3. **Sidebar `navItems` (exact permission gates):**
   ```js
   const navItems = [
     { href: '/admin', label: 'Dashboard', show: true, exact: true },
     { href: '/admin/review', label: 'Review queue', show: can('field:review_all') },
     { href: '/admin/donor-updates', label: 'Donor updates', show: can('cms:edit') || can('cms:publish') || can('field:review_all') },
     { href: '/admin/crm', label: 'Inquiries (CRM)', show: can('crm:view_general') || can('crm:view_financials') },
     { href: '/admin/site', label: 'Site editor', show: can('cms:edit') || can('cms:publish') },
     { href: '/admin/projects', label: 'Projects & businesses', show: can('cms:edit') || can('cms:publish') },
     { href: '/admin/documents', label: 'Accountability docs', show: can('cms:edit') || can('cms:publish') },
     { href: '/admin/consent', label: 'Consent', show: can('consent:manage') },
     { href: '/admin/users', label: 'Users', show: can('roles:manage') },
     { href: '/admin/roles', label: 'Roles', show: can('roles:manage') },
     { href: '/admin/audit', label: 'Audit log', show: can('roles:manage') },
     { href: '/admin/settings/triage', label: 'Inquiry routing', show: can('roles:manage') },
     { href: '/admin/settings/ai', label: 'AI helper', show: !!locals.isMaster },
   ];
   ```
4. **Sidebar Footer (`.admin-userbox`):** Add `<a href="/" target="_blank" rel="noopener noreferrer">View live site &#8599;</a>` above `Open field app` and `Sign out`.
5. **Preserve Preview-as-Role Banner (lines 71–79):** Keep `POST /admin/preview/stop` with `_csrf` intact.

#### `app/public/css/admin.css`
- **Page canvas & typography:** `body.admin { background: var(--canvas); color: var(--ink); font-family: var(--font-body); }`; `h1, h2, h3, .stat-value { font-family: var(--font-display); }`.
- **Primary buttons:** Change `.btn-primary` from `var(--green)` to `background: var(--navy); color: var(--white);` and `.btn-primary:hover { background: var(--navy-deep); }`.
- **WCAG 2.2 AA focus rings:**
  - Light surfaces: `:focus-visible { outline: 3px solid var(--navy); outline-offset: 2px; box-shadow: 0 0 0 5px var(--white); }`
  - Dark sidebar: `.admin-sidebar :focus-visible { outline: 3px solid var(--sun); outline-offset: 2px; box-shadow: none; }`
- **Input borders:** `border: 1px solid var(--border-input);` (`#6E7785`, 4.53:1 on white).
- **Badge for `$0 · Live SQL`:** `.badge-navy { background: var(--navy); color: var(--white); }`.
- **Print stylesheet (`@media print`)** for `/admin/donor-updates`:
  ```css
  @media print {
    .admin-sidebar, .skip-link, .flash, .filters, .no-print, .btn, details.help-banner { display: none !important; }
    .admin-shell { display: block; }
    .admin-main { padding: 0; max-width: none; }
    body.admin { background: #fff; font-size: 11pt; }
    .panel, .table-wrap, .stat-card { box-shadow: none; border-color: #CBD5E1; break-inside: avoid; }
    a { color: #0B3A7E; text-decoration: none; }
  }
  ```

---

### 2.2 `$0` Donor-Update / Accountability Fact Sheet (`GET /admin/donor-updates`)

- **RBAC Guard:** `requirePermission('cms:edit', 'cms:publish', 'field:review_all')` (Viewer gets `403`; Field Worker gets `403` via `fieldOnlyGuard`; Editor, Field Reviewer, Field Publisher, and Master Admin get `200`).
- **CSRF:** Read-only `GET` route with `<form method="get" action="/admin/donor-updates">`. No writes.
- **Query Params:**
  - `from` (`YYYY-MM-DD`, validated `/^\d{4}-\d{2}-\d{2}$/`, optional; default: blank = all time so the baseline 2026 numbers show immediately on first open).
  - `to` (`YYYY-MM-DD`, validated `/^\d{4}-\d{2}-\d{2}$/`, optional; default: blank = today).
  - `pillar` (pillar `slug` or `''` for all pillars).
- **Exact SQL Queries (parameterized, approved rows ONLY, zero private columns):**
  1. **Currency rate lookup** (`currency_rates`):
     ```sql
     SELECT currency_code, usd_per_unit, as_of_date, source_note
       FROM currency_rates
      WHERE currency_code IN ('USD', 'SBD')
     ```
  2. **Approved source ledger** (strictly `fe.review_status = 'approved'`; NEVER selects `fe.notes`, `fe.latitude`, `fe.longitude`, `fe.monthly_revenue`, `fe.location_note`, or any beneficiary name/email; excludes non-public stories):
     ```sql
     SELECT fe.id, fe.entry_type, fe.entry_date, fe.approved_at,
            fe.units_count, fe.people_served, fe.active_employees,
            fe.receipt_amount, fe.currency_code,
            ROUND(fe.receipt_amount * COALESCE(cr.usd_per_unit, 1), 2) AS receipt_usd,
            p.slug AS pillar_slug, p.name AS pillar_name,
            pb.name AS project_name, pb.province_or_area
       FROM field_entries fe
       JOIN pillars p ON p.id = fe.pillar_id
       LEFT JOIN projects_businesses pb ON pb.id = fe.project_id
       LEFT JOIN currency_rates cr ON cr.currency_code = fe.currency_code
      WHERE fe.review_status = 'approved'
        AND (fe.entry_type <> 'story' OR fe.is_public = TRUE)
        /* + optional: AND fe.entry_date >= $n */
        /* + optional: AND fe.entry_date <= $n */
        /* + optional: AND p.slug = $n */
      ORDER BY fe.entry_date DESC, fe.id DESC
      LIMIT 300
     ```
  3. **All-time live snapshot** (`SELECT * FROM public_impact_stats`) for the "Current public site totals" reference bar.
- **Server-Side Aggregations for Selected Period:**
  - `washStations`: sum of `units_count` where `entry_type === 'wash_station'`
  - `washPeople`: sum of `people_served` where `entry_type === 'wash_station'`
  - `childrenInSchool`: sum of `people_served` where `entry_type === 'school_fees'`
  - `widowsSupported`: sum of `people_served` where `entry_type === 'food_support'`
  - `receiptsUsdTotal`: sum of `Number(receipt_usd || 0)` across filtered rows (displayed ONLY if viewer has `crm:view_financials` OR clearly labeled as aggregate program receipt total in USD — note: program school-fee receipts are NOT donor gifts, so showing aggregate USD receipt total with the stated SBD→USD rate note is safe for editors/reviewers too).
  - `asOfDate`: max `entry_date` in filtered rows (or `public_impact_stats.as_of_date`).
- **Privacy-Safe Copy Summary (`summaryText` built on server):**
  Pre-populated inside `<textarea id="donor-summary" rows="12" readonly>` (no JS needed to select & copy; staff press Ctrl/Cmd+C):
  ```text
  Solomon Rise & Care Association (SR&C) — Verified Program Fact Sheet
  Period: <from || 'All approved records'> to <to || 'Today'> (as of <asOfLabel>)
  Pillar filter: <pillarName || 'All pillars'>

  Verified totals (approved field entries only):
  - Children in school (fees paid): <childrenInSchool> [Entries: #id1, #id2, ...]
  - WASH stations built: <washStations> (serving at least <washPeople> people) [Entries: #id3, ...]
  - Widows & single mothers food support: <widowsSupported> [Entries: #id4, ...]
  - Local staff (latest approved snapshot): <publicStats.local_staff> [Entry #id5]
  - Documented school-fee receipts (USD est., <sbdNote>): $<receiptsUsdTotal> USD

  Every figure above links directly to an approved field entry at https://srca.life/how-we-count.
  No personal names, exact home GPS coordinates, or private notes are included.
  ```
- **Template (`app/src/views/admin/donor-updates.ejs`):**
  1. Header: `<h1>Donor updates &amp; fact sheet</h1>` + `<span class="badge badge-navy">$0 · Live SQL (No AI required)</span>` + subtitle explaining zero-AI deterministic sourcing + `<p class="muted no-print">Use your browser's Print (Ctrl/Cmd + P) to save a clean 1-page PDF for donors or partners.</p>`.
  2. Filter form (`GET /admin/donor-updates`): `from` date, `to` date, `pillar` select, `Apply` button, `Reset` link.
  3. 4 KPI `.stat-card`s for the selected period (`Children in school`, `WASH stations` + `at least N people`, `Widows food support`, `Approved entries in range`).
  4. **Source-Linked Ledger Table (`.data-table`):** Columns: `Receipt`, `Date`, `Type`, `Program / Area`, `Count added`, `Receipt (USD est.)`, `Approved`.
     - Every `Receipt` cell links directly to `<a href="/how-we-count#entry-<%= e.id %>" target="_blank" rel="noopener noreferrer">[Entry #<%= e.id %>]</a>`.
     - `Receipt (USD est.)` displays `$<%= Number(e.receipt_usd).toFixed(2) %> USD` (with `<span class="muted">from <%= e.receipt_amount %> <%= e.currency_code %></span>`) or `–`.
  5. **Copy-Ready Partner Summary Panel (`.panel.no-print`):** `<label for="donor-summary">Copy-ready donor / partner update (privacy-safe)</label>` + `<textarea id="donor-summary" rows="12" readonly><%= summaryText %></textarea>`.
  6. **Exchange-Rate Footnote:** Prints `currency_rates.source_note` and `as_of_date` verbatim.

---

### 2.3 Read-Only Audit Log Viewer (`GET /admin/audit`)

- **RBAC Guard:** `requirePermission('roles:manage')` (Master Admin + Role & User Admin = `200`; Viewer, Editor, Field Reviewer, Field Worker = `403`).
- **CSRF:** Read-only `GET` route (`<form method="get" action="/admin/audit">`).
- **Query Params:**
  - `action` (exact `action_type` match, optional)
  - `actor` (integer `actor_user_id`, optional)
  - `table` (exact `target_table` match, optional)
  - `from` (`YYYY-MM-DD`, optional → `al.created_at >= $n::date`)
  - `to` (`YYYY-MM-DD`, optional → `al.created_at < ($n::date + INTERVAL '1 day')`)
- **SQL Query (parameterized, newest-first, `LIMIT 200`):**
  ```sql
  SELECT al.id, al.actor_user_id, al.action_type, al.target_table, al.target_id,
         al.metadata_json, al.ip_address, al.created_at,
         u.full_name AS actor_name, u.email AS actor_email
    FROM audit_logs al
    LEFT JOIN users u ON u.id = al.actor_user_id
   /* WHERE clauses built with $1..$k */
   ORDER BY al.created_at DESC, al.id DESC
   LIMIT 200
  ```
  Plus dropdown option queries:
  - `SELECT DISTINCT action_type FROM audit_logs ORDER BY action_type`
  - `SELECT DISTINCT target_table FROM audit_logs ORDER BY target_table`
  - `SELECT id, full_name FROM users ORDER BY full_name`
- **Financial Metadata Masking (Defense-in-Depth):**
  If `!hasPermission(req.user, 'crm:view_financials')` (e.g., `Role & User Admin` viewing `/admin/audit`), redact any metadata keys matching `/giving|amount|revenue|financial/i` to `"[hidden]"` before passing to `audit.ejs` so `/admin/audit` can never leak donor financial data to a non-financial admin.
- **Template (`app/src/views/admin/audit.ejs`):**
  - Header + `<p class="note-box">This log is <strong>append-only</strong>: PostgreSQL database triggers block every UPDATE, DELETE, and TRUNCATE on <code>audit_logs</code>.</p>`.
  - Filter bar (`action`, `actor`, `table`, `from`, `to`, `Filter`, `Clear`).
  - Table columns: `When (UTC/Local)`, `Actor`, `Action` (badge: red for `*_REFUSED`/`*_FAILED`/`*_DELETED`/`CONSENT_WITHDRAWN`, green for `*_APPROVED`/`*_PUBLISHED`/`*_CREATED`, amber for `*_RESET`/`*_DEACTIVATED`/`CRM_EXPORT_CSV`, blue/grey otherwise), `Target` (`target_table #target_id`), `Details` (compact `key: value` pairs from sanitized `metadata_json`, truncated to 240 chars), `IP`.

---

### 2.4 Projects & Businesses Full CRUD (`/admin/projects`)

- **RBAC Guard:** `const canEditProjects = requirePermission('cms:edit', 'cms:publish');`
  - `GET /admin/projects`, `POST /admin/projects`, `POST /admin/projects/:id`, `POST /admin/projects/:id/delete` all use `canEditProjects`.
  - **Publish split:** Only `hasPermission(req.user, 'cms:publish')` may set `is_public = TRUE` on create, toggle `is_public` on update, or delete a row where `is_public = TRUE` (otherwise `refuse(req, res, 'PROJECT_DELETE', 'projects_businesses', id, '...')` → `403`).
- **CSRF:** Protected by router-level `csrf.provideToken, csrf.verify`. Every POST form includes `<input type="hidden" name="_csrf" value="<%= csrfToken %>">`.
- **Input Validation Helper `projectInput(body)`:**
  - `pillar_id`: integer > 0 (verified to exist in `pillars`)
  - `record_kind`: `'project'` or `'business'`
  - `name`: trimmed string, `1..150` chars, required
  - `slug`: trimmed lowercase; if blank on create, auto-slugified from `name` (`name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80)`); validated `/^[a-z0-9-]+$/` (matches DB CHECK)
  - `province_or_area`: trimmed string, `1..120` chars, required
  - `summary`: trimmed string, `1..2000` chars, required
  - `sustainability_status`: optional trimmed string, max `80` chars (e.g., `Ongoing`, `Pilot (planning)`, `Growing`, `Self-sustaining`)
  - `is_active`: checkbox `req.body.is_active === 'on'`
  - `is_public`: checkbox `req.body.is_public === 'on'` (honored only when `hasPermission(req.user, 'cms:publish')`)
  - `display_order`: int clamped `1..999`
- **Routes:**
  1. `GET /admin/projects`: Queries all `projects_businesses` joined with `pillars` + `(SELECT COUNT(*)::int FROM field_entries fe WHERE fe.project_id = pb.id) AS entry_count`, ordered by `pb.record_kind, pl.display_order, pb.display_order, pb.name`. Supports `?edit=<id>` to populate the top form (exact same UX pattern as `/admin/documents`).
  2. `POST /admin/projects` (Create): Inserts into `projects_businesses`, catches `23505` (duplicate slug) with friendly flash error, logs `PROJECT_CREATED` to `audit_logs`, redirects `303 /admin/projects`.
  3. `POST /admin/projects/:id` (Update): Updates `projects_businesses` (preserving `before.is_public` if actor lacks `cms:publish`; note: if `pillar_id` changed and `field_entries` reference `(id, pillar_id)` via `field_entries_project_pillar_fk`, catch `23503` and flash `"Cannot change pillar while field entries are linked to this project."`), logs `PROJECT_UPDATED` with before/after diff, redirects `303 /admin/projects`.
  4. `POST /admin/projects/:id/delete` (Delete): Requires `req.body.confirm === 'on'`. Checks `is_public && !cms:publish` → `403`. Deletes inside transaction + logs `PROJECT_DELETED`. If PostgreSQL raises `23503` (`ON DELETE RESTRICT` from `field_entries`), catches it gracefully and flashes: `"Cannot delete \"<name>\" because <N> field entries reference it. Uncheck 'Active in field app' and 'Show on website' to archive it instead."`
- **Template (`app/src/views/admin/projects.ejs`):**
  - Modeled cleanly on `documents.ejs`: top create/edit panel (`.form-grid`) + table showing `Name & slug`, `Kind` (`Project` / `Business` badge), `Pillar`, `Area`, `Status`, `Field app` (`Active` / `Archived`), `Website` (`Shown` / `Hidden`), `Entries` (count), and `Actions` (`Edit` link + `Confirm` checkbox + `Delete` form when `entry_count === 0` and permitted).

---

### 2.5 Preview-as-Role UI on `/admin/roles`

- **Route update (`GET /admin/roles` in `routes/admin/index.js:1782-1804`):**
  1. Add `r.brief_alias` to the `SELECT` list.
  2. Import `isAdminUser` from `../../middleware/permissions`.
  3. Compute `previewableIds` on the server using the **exact same rules** as `POST /admin/preview/start` (`routes/auth/index.js:583-596`):
     ```js
     const actor = req.realUser || req.user;
     const previewableIds = new Set(
       roles.rows
         .filter((r) => isAdminUser({ permissions: r.permission_keys })
           && r.permission_keys.every((k) => hasPermission(actor, k)))
         .map((r) => r.id)
     );
     ```
  4. Pass `previewableIds`, `permLabelByKey` (map of `permission_key -> label` from the full `permissions` table), and `isPreviewing: Boolean(req.user && req.user.previewing)` to `admin/roles`.
- **Template update (`app/src/views/admin/roles.ejs`):**
  - Add a 4th column `Preview` to the roles table.
  - Under `Role`, show `brief_alias` badge when present: `<span class="badge badge-blue">Brief: <%= r.brief_alias %></span>`.
  - Under `Permissions`, show plain-English label + `<code class="perm"><%= k %></code>` (e.g., `Edit Website Content (Drafts) <code>cms:edit</code>`).
  - Under `Preview`:
    - If `!isPreviewing && previewableIds.has(r.id)`:
      ```html
      <form method="post" action="/admin/preview/start">
        <input type="hidden" name="_csrf" value="<%= csrfToken %>">
        <input type="hidden" name="role_id" value="<%= r.id %>">
        <button type="submit" class="btn btn-small btn-secondary">Preview as role</button>
      </form>
      ```
    - Else if `!r.permission_keys.some((k) => k !== 'field:submit_own')`: `<span class="muted">Field app only</span>`
    - Else: `<span class="muted">Requires higher permissions</span>`

---

### 2.6 High-ROI Admin Polish (Inside Existing Routes/Views)

1. **`GET /admin` (`routes/admin/index.js:234-290` + `dashboard.ejs`):**
   - Query `SELECT wash_stations, wash_people_served, children_in_school, widows_supported, local_staff, active_projects, as_of_date FROM public_impact_stats` (wrapped in `try/catch` returning `null` if unavailable).
   - Pass `publicStats` to `dashboard.ejs`.
   - Under `Verified impact`, render 4 `.stat-card.stat-static` tiles matching the public Home proof panel (`Children in school`, `WASH stations` + `at least <%= show(publicStats.wash_people_served) %> people`, `Local staff`, `Widows & single mothers food support`) plus links to `/how-we-count` and `/admin/donor-updates` (when permitted). Keep `entries approved this month` alongside them.
2. **`GET /admin/crm/export.csv` (`routes/admin/index.js:752-784`):**
   - Apply `if (req.query.overdue === '1')` filter **before** building CSV lines:
     ```js
     const filteredRows = req.query.overdue === '1'
       ? rows.filter((r) => businessDays.isOverdue(r))
       : rows;
     ```
   - Use `filteredRows` for both CSV generation and `logAudit(..., { rows: filteredRows.length, filters: req.query })`.
3. **`GET /admin/crm/:id` (`routes/admin/index.js:811-866` + `crm-detail.ejs`):**
   - Add `c.organization_role, c.country_state, c.newsletter_opt_in` to the `SELECT` query.
   - Add a parallel query for `inquiry_support_types`:
     ```sql
     SELECT st.support_key, st.label
       FROM inquiry_support_types ist
       JOIN support_types st ON st.id = ist.support_type_id
      WHERE ist.inquiry_id = $1
      ORDER BY st.display_order
     ```
   - Pass `supportTypes: supportRes.rows` to `crm-detail.ejs`.
   - In `crm-detail.ejs`: display `Role / Title`, `Country / State`, `Support types`, and `Newsletter opt-in` (`Yes` / `No`) in `.facts` `<dl>`. Change `<label for="status">Pipeline stage</label>` (line 116) to `<label for="status">Status</label>`. **Keep `Hidden (needs financial access)` verbatim on line 45.**
4. **`POST /admin/settings/triage` & `POST /admin/crm/:id/owner`:**
   - Validate `owner` against `crmOwners()` (active + CRM permission) so inquiries can never be routed to a field-only or inactive user.
5. **Review queue TOCTOU fix (`POST /admin/review/:id/approve`, line 413):**
   - Add `AND NOT EXISTS (SELECT 1 FROM field_entry_conflicts c WHERE c.entry_id = fe.id AND c.resolved_at IS NULL)` to the `WHERE` clause of the approve `UPDATE` statement.

---

## 3. Lane 5 — Field PWA (`/field`) Enhancements Under 300 KB Budget

### 3.1 Guaranteed `< 300 KB` Raw Size Budget

| Component | Current Raw Bytes | Target R2 Raw Bytes | Notes |
|---|---:|---:|---|
| `index.html` + `manifest.webmanifest` | 2,569 B | ~2,700 B | Plain labels (`Send now`), zero inline JS/CSS |
| `css/field.css` | 7,193 B | ~9,500 B | Steppers, read-aloud consent box, navy primary, AA focus ring |
| `js/*.js` (6 files) | 63,060 B | ~74,000 B | Steppers, draft autosave, grouped list, `fetchMe` retry, pillar filter |
| `sw.js` | 5,629 B | ~5,900 B | Bump `CACHE_VERSION = 'srca-field-v3'`; guard `skipWaiting()` |
| `icons/icon-192.png` + `icon-512.png` + `icon.svg` | 34,435 B | ~88,133 B | Copied from `docs/branding/brand-kit-v2/assets/favicon/` (`android-chrome-192.png`, `android-chrome-512.png`, `favicon.svg`) |
| **TOTAL `app/field-app/`** | **112,888 B (110.2 KB)** | **~180,200 B (~176 KB)** | **~124 KB headroom below 300 KB ceiling; ~75 KB gzipped** |

**Mandatory Verification Command (Opus MUST run after Lane 5):**
```bash
find app/field-app -type f -exec stat -f%z {} + | awk '{s+=$1} END {printf "Total field-app raw bytes: %d (%.1f KB)\n", s, s/1024}'
```
Must print **strictly `< 307200` bytes (`< 300.0 KB`)**.

---

### 3.2 Exact File-by-File Field PWA Changes

#### 1. `app/field-app/sw.js`
- Bump `const CACHE_VERSION = 'srca-field-v3';` (line 18) with comment noting R2 steppers, draft autosave, read-aloud consent, and plain labels.
- Keep `SHELL` list matching all 12 assets.
- Keep `self.skipWaiting()` safe or guard it so an active page isn't disrupted mid-sync (note: keeping `skipWaiting()` on `install` is fine if no dynamic imports exist, since `SHELL` is precached as one atomic set; if guarded, ensure first install activates immediately).
- Keep all `/admin` and `/api/` bypass rules unchanged.

#### 2. `app/field-app/css/field.css`
- **Brand alignment:**
  - `.btn.primary { background: var(--navy); color: #fff; }` (was `--green`).
  - `.top { border-bottom: 4px solid var(--sun); }` (4px sun accent stripe).
  - Focus rings (WCAG 2.2 AA):
    - Light background: `:focus-visible { outline: 3px solid var(--navy); outline-offset: 2px; box-shadow: 0 0 0 5px #fff; }`
    - Dark header: `.top :focus-visible { outline: 3px solid var(--sun); outline-offset: 2px; box-shadow: none; }`
  - `.type-tile:has(input:checked) { border-color: var(--navy); background: #EAF2FB; }` and `.check input, .type-tile input { accent-color: var(--navy); }`.
- **56px Touch Steppers (`.stepper`):**
  ```css
  .stepper { display: grid; grid-template-columns: 56px 1fr 56px; gap: 8px; align-items: stretch; }
  .stepper-btn {
    min-height: 56px; min-width: 56px; font-size: 26px; font-weight: 700;
    background: #fff; color: var(--navy); border: 2px solid var(--navy); border-radius: 10px;
    cursor: pointer; touch-action: manipulation;
  }
  .stepper-btn:active { background: #EAF2FB; }
  .stepper-btn:disabled { opacity: 0.45; cursor: not-allowed; }
  .stepper input[type=number] { text-align: center; font-size: 22px; font-weight: 700; min-height: 56px; }
  ```
- **Read-Aloud Consent Box (`.read-aloud` — ONLY `--sun-soft` use in the app):**
  ```css
  .read-aloud {
    background: #FFF6D6; border: 1px solid #B07A00; border-radius: 10px;
    padding: 12px 14px; margin: 8px 0 12px; color: var(--ink);
  }
  .read-aloud strong { display: block; margin-bottom: 4px; }
  .read-aloud p { margin: 0; font-style: italic; }
  ```
- **Grouped list section headers & error badge:**
  - `.group-title { font-size: 16px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--slate); margin: 18px 0 8px; }`
  - `.badge.error { background: var(--red); color: #fff; }`
  - `.draft-banner { background: #EAF2FB; border: 2px solid var(--navy); border-radius: 10px; padding: 10px 12px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center; gap: 8px; }`

#### 3. `app/field-app/index.html` & `app/field-app/js/app.js`
- **`index.html`:** Change `Sync now` → `Send now` (line 24); `Only sync on Wi-Fi (saves phone data)` → `Only send on Wi-Fi (saves phone data)` (line 39).
- **`app.js` plain-English labels & `syncBadge(e)` fix:**
  ```js
  function syncBadge(e) {
    if (e.sync_state === 'conflict') return ['Needs help — two versions', 'conflict'];
    if (e.sync_state === 'error') return ['Needs help', 'error'];
    if (e.sync_state === 'needs_fix') return ['Needs help', 'error'];
    if (e.review_status === 'returned' && !e.dirty) return ['Needs help', 'review'];
    if (e.sync_state === 'syncing') return ['Sending…', 'syncing'];
    if (e.server_id && !e.dirty && e.sync_state === 'synced') return ['Sent', 'synced'];
    return ['Waiting to send', 'saved'];
  }
  ```
  - `reviewBadge(e)`: `'Waiting for check'` (pending), `'Returned — please fix'` (returned), `'Approved'` (approved).
  - Header button: `syncBtn.textContent = s.running ? 'Sending…' : 'Send now';`.
  - `pendingEl` text: `... to send` instead of `... to upload`.
  - **Grouped `My entries` list (`showList()`):** Partition `entries` into up to 4 non-empty groups (rendered only when non-empty):
    1. **Needs help** (`sync_state` in `['conflict', 'error', 'needs_fix']` OR (`review_status === 'returned' && !dirty`))
    2. **Waiting to send** (`!server_id || dirty || sync_state === 'syncing' || sync_state === 'local'`)
    3. **Sent (waiting for check)** (`server_id && !dirty && review_status !== 'approved'`)
    4. **Approved** (`review_status === 'approved'`)
  - **Draft autosave wiring in `showForm(localId)`:**
    - When `!localId` (new entry): load `const draft = await store.meta.get('draft_new');` and pass `draft`, `onDraftChange: (snap) => store.meta.set('draft_new', snap)`, `onDraftClear: () => store.meta.remove('draft_new')` into `renderForm()`.
    - On `onSave` success: `await store.meta.remove('draft_new');`.
    - On `onCancel` (when user explicitly cancels a new entry): clear draft ONLY when they tap `"Clear draft"` or `"Discard"` (so accidental back-navigation doesn't wipe a draft!).

#### 4. `app/field-app/js/db.js`
- Add `remove: (key) => withStore('meta', 'readwrite', (s) => done(s.delete(key)))` to `export const meta` (lines 85–88) so `draft_new` can be cleanly deleted without leaving `null` keys.
- Keep `DB_VERSION = 1` (zero breaking schema changes; `draft_new` lives in existing `meta` store).

#### 5. `app/field-app/js/form.js`
- **Reorder `TYPES` (lines 30–78) so Corey's 90% core is at the top:**
  1. `school_fees` (label: `'School fees'`, `pillarSlug: 'education'`, notePlaceholder: `'School name and class. No child names.'`)
  2. `wash_station` (label: `'WASH station'`, `pillarSlug: 'clean-water-shelter'`, notePlaceholder: **`'What was built or anything to fix. No names.'`** — **REMOVES `"Family name"` PII bug!**)
  3. `food_support` (`pillarSlug: 'clean-water-shelter'`, notePlaceholder: `'What food was given. No names.'`)
  4. `business_metrics` (`pillarSlug: 'job-creation'`)
  5. `visit` (`pillarSlug: null`, notePlaceholder: `'What you saw or repaired. No names.'`)
- **Numbered plain-English legends + 1-line help text:**
  - `1. What are you recording?`
  - `2. Which project?` — filter `<select name="project_id">` to projects matching the chosen type's `pillarSlug` (when non-null), plus a checkbox `Show all projects` right below so staff are never trapped. Preserve currently selected `project_id` if already chosen.
  - `3. Date & counts` — wrap integer count inputs (`people_served`, `units_count`, `active_employees`) with helper `stepperInput(input, labelText)`:
    ```js
    function stepperInput(input, labelText) {
      const dec = h('button', { type: 'button', class: 'stepper-btn', 'aria-label': `Subtract 1 from ${labelText}` }, '−');
      const inc = h('button', { type: 'button', class: 'stepper-btn', 'aria-label': `Add 1 to ${labelText}` }, '+');
      const step = (delta) => {
        const cur = input.value === '' ? 0 : Math.max(0, Number.parseInt(input.value, 10) || 0);
        input.value = String(Math.max(0, cur + delta));
        input.dispatchEvent(new Event('input', { bubbles: true }));
      };
      dec.addEventListener('click', () => step(-1));
      inc.addEventListener('click', () => step(1));
      return h('div', { class: 'stepper' }, dec, input, inc);
    }
    ```
    Disable both stepper buttons when `readOnly` is true.
  - `4. Location` — **Hide raw 5-decimal GPS coordinates** (`form.js:220`):
    ```js
    gpsStatus.textContent = state.latitude !== null
      ? `Location saved${state.accuracy ? ` (±${Math.round(state.accuracy)} m)` : ''}`
      : 'No GPS yet. Type a place name below if GPS does not work.';
    ```
  - `5. Short note`
  - `6. Photos & permission` — Inside `buildConsentPanel` (`peopleBlock`), render the high-contrast read-aloud box at the top:
    ```js
    const readAloudBox = h('div', { class: 'read-aloud' },
      h('strong', {}, 'Read aloud before taking a photo:'),
      h('p', {}, '"Anyone may see this photo if you pick Website. Saying no is OK. Nothing changes for you."'));
    ```
    Keep strict consent-before-camera lock (`takeBtn.disabled = !ok; pickBtn.disabled = !ok;`), narrowest default (`internal_only`), and full minor/guardian gate (`guardian_agrees && guardian_name && guardian_relationship`).
- **IndexedDB Draft Autosave (new entries only, `!entry && !readOnly`):**
  - If `opts.draft` exists on `#/new`, pre-populate `state.type`, `project_id`, `entry_date`, `people_served`, `state.details`, `latitude/longitude/accuracy`, `location_note`, `notes`, and show a compact `.draft-banner` at the top: `"Restored your unfinished draft"` + `"Start fresh"` button (clears `draft_new` and re-renders blank form).
  - Debounced (`250 ms`) `saveDraft()` on form `input` and `change` events (and on GPS capture) calls `opts.onDraftChange({ ...snapshot, saved_at: new Date().toISOString() })`.
  - Keep `saveDraft()` lightweight (JSON fields only; no giant blobs in `meta`) so writes are instant even on low-RAM Android.

#### 6. `app/field-app/js/conflicts.js`
- **Hide raw 5-decimal GPS (line 27):** Replace coordinate display with:
  - In `renderConflict`: for `key === 'location'`, compare `a` vs `b`; if both have GPS, display `differs ? 'Different GPS location' : 'Same GPS location'` (plus `location_note` if present); never print raw `latitude.toFixed(5), longitude.toFixed(5)`.
- **Disable `"Keep mine"` when server copy is already approved (lines 76–88):**
  - `const serverApproved = entry.server_copy.review_status === 'approved';`
  - When `serverApproved`: render `Keep mine` button with `disabled: true` (or omit it and show plain message `"This entry is already approved on the server, so only 'Use server version' can be applied."`).

#### 7. `app/field-app/js/sync.js`
- **Fix transient `fetchMe()` retry bug (lines 255–260, 322–329):**
  - Add module-level `let meFailAttempts = 0;` and `let nextGlobalRetryAt = null;`.
  - On `fetchMe()` success: reset `meFailAttempts = 0; nextGlobalRetryAt = null;`.
  - In `catch (err)` when `!(err instanceof AuthError)`:
    ```js
    meFailAttempts += 1;
    nextGlobalRetryAt = Date.now() + backoffMs(meFailAttempts);
    state.message = 'Could not reach the server — will retry.';
    ```
  - In `scheduleRetry(entries, photos)`: include `nextGlobalRetryAt` in `times` (`if (nextGlobalRetryAt && nextGlobalRetryAt > Date.now()) times.push(nextGlobalRetryAt);`).
- **Plain-English status messages:** `'Sending…'`, `'Offline — entries are safe on this phone.'`, `'Wi-Fi only is on — waiting for Wi-Fi (or tap Send now).'`, `'All caught up.'`.

---

### 3.3 Real-Android 10-Entry Airplane Mode Acceptance Checklist

Run on a physical Android phone (or Chrome DevTools Slow 3G + Offline emulation) before Thursday 11:59 PM and save screenshots to `docs/archive/grading/shots-r2/`:

1. **Bundle & Slow-3G Check (Online):** Load `/field/login` and `/field/` with cache disabled on Slow 3G. Verify `< 300 KB` raw (`~180 KB` total on disk), `< 5 s` interactive, SW `srca-field-v3` active, `Only send on Wi-Fi` unchecked. Record baseline `/admin/review` pending count `P0` and `/api/public/stats` (`W0`, `S0`, `F0`).
2. **Draft Autosave Survival Check:** Open `#/new`, pick `School fees`, tap `+` stepper to `4` children, type a note, **force-reload tab without saving**. Reopen `#/new` → verify `"Restored your unfinished draft"` banner and `4` children restored. Tap `"Start fresh"`.
3. **Enable Airplane Mode:** Verify dark offline banner appears (*"You are offline. Keep working — entries are saved on this phone."*).
4. **Record 10 Entries Offline (with 11 real 2–8 MB phone photos):**
   - **#1–3 (`WASH station`):** Use `− / +` steppers (`1` station / `6` people); attach 1 `site` photo each (verify compressed `≤ 300 KB`, verify note placeholder says `"No names."`, verify GPS shows `"Location saved (±N m)"` with no raw coordinates).
   - **#4–5 (`School fees`):** `5` children / `1200` SBD; attach 1 `receipt` photo each.
   - **#6 (`School fees` + Minor Consent):** `2` children / `500` SBD; open consent panel → verify yellow-tinted **Read aloud** box appears, `Take photo` stays disabled until `Under 18` + `Parent or guardian says yes` + guardian name + relationship are filled; keep default `Only inside SR&C`; attach 1 `person` photo.
   - **#7–8 (`Food support` + Adult Consent):** `4` widows each; attach 1 `person` photo (`SR&C website and donor reports`).
   - **#9 (`Business numbers`):** `12` active employees (via stepper), `160` hours, `8500` SBD; attach 1 `site` photo.
   - **#10 (`Visit` + Multi-Photo + GPS Fallback):** `3` people, typed place name; attach **2 photos** (`1 site + 1 person`).
5. **Force-Close Offline Persistence:** Verify header reads **`10 entries + 11 photos waiting`**. Force-close Chrome/PWA while still in Airplane Mode. Reopen `/field/` → verify all 10 entries appear under **Waiting to send** and Entry #10 still has both thumbnails.
6. **Reconnect & Auto-Send (No Manual Tap):** Disable Airplane Mode. Verify auto-send starts (`Sending…`, `Uploading photo 1 of 1`). Mid-batch (~entry 5), toggle Airplane Mode ON for 5 s then OFF again to verify interrupted photo resume and zero duplicates.
7. **Admin & Public Proof:** Confirm `/admin/review` pending count is **exact `P0 + 10`** (0 duplicates), all 11 photos exist with EXIF stripped, Entry #6 has `is_minor = TRUE` + `internal_only`, and approving Entry #1 updates `/`, `/how-we-count#metric-wash`, `/admin`, and `/admin/donor-updates` live by `+1` station / `+6` people (`[Entry #ID]` linked).

---

## 4. 30-Inquiry Labeled Accuracy Eval (Rules vs. Bedrock) & Post-Lanes Automated Tests

### 4.1 Hardening `piiScrubber.js` (1-Line Fix)
In `app/src/services/ai/piiScrubber.js:45-48`, include `LONG_DIGITS_RE` inside `containsPII(text)` so 5–7 digit Solomon Islands phone numbers (`+677 7412345`) are also caught by the last-gate safety check:
```js
function containsPII(text) {
  const s = String(text || '');
  return new RegExp(EMAIL_RE.source).test(s)
    || new RegExp(PHONE_RE.source).test(s)
    || new RegExp(LONG_DIGITS_RE.source).test(s);
}
```

### 4.2 Labeled 30-Inquiry Dataset (`app/tests/fixtures/inquiries_30_labeled.json`)
Create a deterministic, hand-labeled JSON array of **30 realistic SR&C inquiries** (NOT synthetic echoes) with ground-truth labels:
- **Composition (30 rows):**
  - `6` **donor** (e.g., individual monthly gift for school fees, major `$10,000+` WASH donor, small `$100-$499` food support gift, one mis-selected `inquiry_type: "other"` on `/contact` whose text clearly asks to donate)
  - `4` **funder** (e.g., foundation WASH grant, Rotary water-tank co-funding, church humanitarian relief grant)
  - `5` **university** (e.g., BYU civil engineering WASH capstone, nursing/public health field project, business school café pilot mentoring)
  - `5` **business** (e.g., Honiara hardware supplier discount, solar pump vendor, hospitality mentor for Café & Shave Ice pilot, agriculture/farming advisor)
  - `4` **volunteer_mentor** (e.g., retired teacher mentoring Form 6/7 students, accountant volunteering QuickBooks training)
  - `2` **other** (e.g., media/press inquiry, general prayer/encouragement note)
  - `4` **spam** (2 link-stuffed `>3` URLs, 1 subtle crypto/SEO pitch with 1 link, 1 honeypot bot)
- **Seeded Synthetic PII (on 10+ rows):** Include fake emails (`alice.donor@example.org`), US & Solomon Islands phone numbers (`+677 7123456`, `(801) 555-0199`), names (`My name is Mary Talo`), and photo URLs (`https://cdn.example.org/child-photo.jpg`) inside `message`, `full_name`, `email`, `phone` to verify **0 PII leaks** leave `piiScrubber.sanitizeInquiryForAI()`.
- **Exact Schema per Row:**
  ```json
  {
    "id": "EVAL-01",
    "form_input": {
      "full_name": "Sarah Jenkins",
      "email": "sarah.jenkins@example.org",
      "phone": "+1 801-555-0142",
      "inquiry_type": "donor",
      "pillar": "clean-water-shelter",
      "support_types": ["one_time_gift"],
      "giving_range": "$1,000 - $4,999",
      "message": "Hi, my name is Sarah Jenkins (+1 801-555-0142). Our family wants to fund a WASH station in Guadalcanal."
    },
    "expected": {
      "inquiry_type": "donor",
      "pillar_slug": "clean-water-shelter",
      "value_tier": "medium",
      "is_spam": false
    }
  }
  ```

### 4.3 Runnable Evaluation Script (`app/scripts/evaluate_ai_triage.js`)
- **CLI Modes:**
  - `node scripts/evaluate_ai_triage.js --mode=rules` (offline / CI mode — $0, runs rules + PII leak audit on all 30 rows, writes JSON summary to stdout).
  - `node scripts/evaluate_ai_triage.js --mode=both --write-report` (live AWS mode — runs both `triageRules.triage()` AND `bedrock.suggestTriage()` with `includeMessage: false` on all 30 non-honeypot rows, measures latency, fallbacks, per-field accuracy, spam precision/recall, and writes `docs/30_INQUIRY_EVAL_REPORT.md`).
- **Metrics Computed & Printed:**
  1. **Per-field accuracy (%):** `inquiry_type`, `pillar_slug`, `value_tier` (rules), `is_spam`.
  2. **Spam Confusion Matrix:** `TP`, `FP`, `FN`, `TN`, **Precision**, **Recall**.
  3. **PII Leak Audit (hard assertion):** Runs `sanitizeInquiryForAI(row.form_input, { includeMessage: false })` AND `{ includeMessage: true }`, asserting `containsPII(JSON.stringify(payload)) === false` and zero occurrences of `row.form_input.email`, `row.form_input.full_name`, `row.form_input.phone`, or `http` URLs across all 30 rows (`0 / 30 leaks`).
  4. **Bedrock Operational Metrics (when `--mode=both`):** `completed` count, `unavailable` / `timeout` fallback count, median & p95 latency (ms), estimated USD cost at Nova Lite Sydney rates (`$0.063/1M` input, `$0.252/1M` output).

### 4.4 New Automated Test Suite (`app/tests/r2-admin-field-ai.test.js`)
**Keep `app/tests/triage.test.js` 100% intact** (preserves existing 3/3 tests). Add `app/tests/r2-admin-field-ai.test.js` covering every new Lane 4 & Lane 5 contract so Opus runs `DATABASE_URL=... npm test` and sees **all 23 existing tests + all new R2 tests pass**:

1. **Migration `009` parity:**
   - `support_types` contains `'expertise'`.
   - `Website & Content Admin` (`editor`) holds `field:review_all`, gets `200` on `GET /admin/review`, and can approve a pending entry.
2. **Audit Log Viewer (`GET /admin/audit`):**
   - `Master / Super Admin` gets `200`; `Viewer` and `Field Worker` get `403`.
   - Filtering by `?action=CRM_EXPORT_CSV` returns matching rows; `Role & User Admin` (lacking `crm:view_financials`) sees financial metadata masked.
3. **Projects & Businesses CRUD (`/admin/projects`):**
   - `Viewer` gets `403` on `GET` and `POST`.
   - `Master / Super Admin` creates a project (`303`), edits it (`303`), toggles `is_public`, sees it on `/admin/projects`, and deletes it with `confirm=on` (`303`) — verifying `PROJECT_CREATED`, `PROJECT_UPDATED`, `PROJECT_DELETED` in `audit_logs`.
   - Attempting to delete a project referenced by `field_entries` returns `303` with a friendly flash message (not `500`).
4. **Preview-as-Role UI (`GET /admin/roles`):**
   - `Master / Super Admin` HTML includes `action="/admin/preview/start"` and `Brief: viewer`.
   - `Role & User Admin` HTML does NOT include a preview form for `Master / Super Admin`'s `role_id`.
5. **`$0` Donor-Update Fact Sheet (`GET /admin/donor-updates`):**
   - `Master / Super Admin` and `Website & Content Admin` get `200`; `Viewer` and `Field Worker` get `403`.
   - Response contains `$0 · Live SQL`, `[Entry #`, and `/how-we-count#entry-`.
   - Create & approve a WASH entry with a private `notes: "SECRET_FAMILY_NAME_XYZ"` → assert `/admin/donor-updates` includes `[Entry #<id>]` and **NEVER** contains `SECRET_FAMILY_NAME_XYZ` or raw GPS.
6. **CRM Overdue CSV Export (`GET /admin/crm/export.csv?overdue=1`):**
   - Exports only overdue rows (excludes a freshly created `New` inquiry from today).
7. **Field PWA Static Budget & CSP Hygiene:**
   - Sum of all files in `app/field-app/` is strictly `< 307200` bytes (`< 300 KB`).
   - `app/field-app/sw.js` contains `srca-field-v3`.
   - `app/field-app/js/form.js` does NOT contain `Family name` and DOES contain `Read aloud`.
8. **30-Inquiry PII Scrubber & Rules Eval:**
   - All 30 rows in `app/tests/fixtures/inquiries_30_labeled.json` produce **0 PII leaks** through `sanitizeInquiryForAI()` (both `includeMessage: false` and `true`) and `containsPII('+677 7123456') === true`.
   - Rules triage classifies all non-ambiguous rows cleanly and flags link-stuffed spam with `0` false positives on clean inquiries.

### Exact Command Opus Runs After Lanes 4–5
```bash
cd app
DATABASE_URL="postgres://localhost:5432/srca_test" npm run db:migrate
DATABASE_URL="postgres://localhost:5432/srca_test" npm run db:seed
DATABASE_URL="postgres://localhost:5432/srca_test" npm test
node scripts/evaluate_ai_triage.js --mode=rules
find field-app -type f -exec stat -f%z {} + | awk '{s+=$1} END {printf "field-app raw: %d B (%.1f KB)\n", s, s/1024}'
```
