# Plan 06 — University Project Board (Bare Working V1 — Scope-Gated)

**One-line goal:** Build a bare working University Project Board (public open challenges list, student-team apply form, admin rubric scoring, and milestone tracking starting at migration `017`) — or execute the documented Phase-2 deferral if the team cuts it.  
**Serves:** IS 403 | IS 402 | Presentation

## Rubric Lines Covered
- **IS 403 / Client:** `403-2` (Public site, 12 pts), `403-5` (Admin full CRUD, 12 pts), `CL-B10` (University Project Board: open problems, applications, rubric scoring, funding milestones & progress reports)
- **IS 402:** `402-1` / `402-19` (University Project Board entities or explicit Phase-2 deferral)

## Why It Matters & Suggested Timing
- **Weight / Demo Value:** `CL-B10` is on the client wishlist, and `university_challenges` + `university_applications` tables already exist in `005_crm.sql` with 2 seeded challenges. **Important scope note:** Protect required rubric work by defaulting to Phase 2. **Do not start this plan until Parker/Liam confirm whether to build V1 or defer to Phase 2.**
- **Suggested Timing:** Follow [BUILD_ORDER.md](BUILD_ORDER.md). Default to deferral unless Parker and Liam explicitly approve the gated slices before Thursday’s feature freeze.

## Current State (Verified on `feat/eb-runtime-config`)
- **Database (`app/src/db/migrations/005_crm.sql`, `02_demo_data.sql`):**
  - `university_challenges` exists (`id`, `pillar_id`, `title`, `problem_statement`, `desired_outcome`, `eligibility`, `funding_info`, `status` [`Open`/`In Progress`/`Closed`], `is_public`, `created_by`, timestamps). Seeded with 2 DEMO challenges.
  - `university_applications` exists (`id`, `challenge_id`, `contact_id`, `inquiry_id`, `university_name`, `team_summary`, `proposal_text`, `status` [`Applied`/`Under Review`/`Approved`/`Completed`/`Declined`], `reviewer_notes`, timestamps, `UNIQUE(challenge_id, contact_id)`).
  - **Missing:** Rubric scoring table/columns, funding milestones & progress reports table, public routes/views, and admin routes/views.
- **Public & Admin Routes:** Zero `/university*` or `/admin/university*` routes or views exist. Only `/get-involved/university` pre-fills the general inquiry form.

## Files to Touch
- `app/src/db/migrations/017_university_board.sql` (new — **only after open PRs `#20` (`013_crm_contacts_notes.sql`), `#23` (`014_email_outbox.sql`), `#25` (`015_crm_followups.sql`), and `#27` (`016_consent_coverage.sql`)**; adds `university_rubric_scores` and `university_milestones`)
- `app/src/routes/public/index.js` (add `GET /university` and `POST /university/:challengeId/apply` with CSRF, rate limit, honeypot, consent, email dedupe)
- `app/src/routes/admin/index.js` (add `/admin/university` CRUD for challenges, application status + rubric scoring, milestone + progress report CRUD, all audit-logged)
- `app/src/views/public/university.ejs` (new — plain open-problems board + apply form)
- `app/src/views/admin/university.ejs` and `app/src/views/admin/university-detail.ejs` (new — plain admin management views)
- `app/src/views/layouts/admin-top.ejs` + `app/src/views/public/get-involved.ejs` (add nav/CTA links)
- `app/tests/university-board.test.js` (new)
- `docs/is402/SCHEMA_DELTA.md` (log `017_university_board.sql` without redoing Excel/ERD)

## Small PR Slices (≤ 300 changed lines per PR — Only If Team Chooses Option A)

- **Slice 1 — Public Open-Problems Board + Student Apply Form (No Migration Needed, `~220 lines`)**
  - **Goal:** Expose existing `university_challenges` and `university_applications` tables (`005_crm.sql`) on `GET /university` and `POST /university/:challengeId/apply` with consent, CSRF, rate limit, honeypot, and email dedupe.
  - **Files:** `app/src/routes/public/index.js`, `app/src/views/public/university.ejs`, `app/src/views/public/get-involved.ejs`, `app/tests/university-board.test.js`.
  - **Tests:** `npm run check` (public list, missing-consent 400, email dedupe, duplicate-application handling).
  - **Acceptance:** Visitors can browse public open challenges and submit an application that lands cleanly in PostgreSQL.

- **Slice 2 — Admin Challenge & Application Management (`~200 lines`)**
  - **Goal:** Add `/admin/university` CRUD for challenges and application status transitions with RBAC (Viewer `403`) and audit logging.
  - **Files:** `app/src/routes/admin/index.js`, `app/src/views/admin/university.ejs`, `app/src/views/layouts/admin-top.ejs`, `app/tests/university-board.test.js`.
  - **Tests:** `npm run check` (Admin/Editor CRUD, Viewer `403`, audit log rows).
  - **Acceptance:** Staff can publish/close challenges and move applications through review statuses; Viewers cannot write.

- **Slice 3 (Optional Phase B) — Rubric Scoring & Milestone Tracking (`017_university_board.sql`, `~260 lines`)**
  - **Goal:** Add `university_rubric_scores` and `university_milestones` tables (`017`) plus admin detail scoring & milestone progress UI.
  - **Files:** `app/src/db/migrations/017_university_board.sql`, `app/src/routes/admin/index.js`, `app/src/views/admin/university-detail.ejs`, `app/tests/university-board.test.js`, `docs/is402/SCHEMA_DELTA.md`.
  - **Tests:** `npm run check` + the [Neon bootstrap check](BUILD_ORDER.md#neon-only-verification) run twice on Neon test DB.
  - **Acceptance:** Rubric bounds (`1–5`), milestone statuses, RBAC, and audit logging all pass on Neon.

## Steps
1. **Scope gate (human decision first):** Confirm with Parker & Liam whether to:
   - **Option A (Lean V1 — recommended if building):** Approve `06.1` and `06.2` for the board, apply form, and admin workflow. Approve `06.3` separately for scoring and milestones; otherwise defer it.
   - **Option B (Phase-2 cut):** Skip `06.1`–`06.3`, keep `/get-involved/university`, and document the deferral rationale in Plan 10 (IS 401 Matrix Cols 3–5) and Plan 11 (Friday Scope Changes slide).
2. If the scope gate is approved, Follow [BUILD_ORDER.md](BUILD_ORDER.md); start the slice from current `origin/main` after its prerequisites have merged and target `main`.
3. Create `app/src/db/migrations/017_university_board.sql`:
   - `university_rubric_scores (id BIGSERIAL PRIMARY KEY, application_id BIGINT NOT NULL REFERENCES university_applications(id) ON DELETE CASCADE, reviewer_id BIGINT NOT NULL REFERENCES users(id), feasibility_score SMALLINT CHECK (BETWEEN 1 AND 5), impact_score SMALLINT CHECK (BETWEEN 1 AND 5), local_fit_score SMALLINT CHECK (BETWEEN 1 AND 5), notes TEXT, created_at TIMESTAMPTZ DEFAULT NOW(), UNIQUE(application_id, reviewer_id))`.
   - `university_milestones (id BIGSERIAL PRIMARY KEY, application_id BIGINT NOT NULL REFERENCES university_applications(id) ON DELETE CASCADE, title VARCHAR(160) NOT NULL, target_date DATE, funding_amount_usd NUMERIC(10,2), status VARCHAR(30) NOT NULL DEFAULT 'Planned' CHECK (status IN ('Planned','In Progress','Submitted','Approved','Paid')), progress_report TEXT, updated_by BIGINT REFERENCES users(id), updated_at TIMESTAMPTZ DEFAULT NOW())`.
4. Add public routes (`GET /university`, `POST /university/:challengeId/apply`):
   - List `WHERE is_public = TRUE AND status = 'Open'` challenges with pillar name.
   - Apply form collects team lead name, email (deduped into `contacts`), university & program, team summary, proposal text, and required `consent_to_contact` (no default), plus CSRF, honeypot, and `publicFormLimiter`. Creates/updates `contacts`, inserts `university_applications` (handling duplicate `(challenge_id, contact_id)` gracefully), and writes an audit row.
5. Add admin routes (`/admin/university`, `/admin/university/challenges`, `/admin/university/applications/:id/score`, `/admin/university/applications/:id/milestones`):
   - Enforce RBAC: Viewers read-only (`403` on POST), Editors/Admins can create/edit challenges, score applications, and update milestones; Master Admin only for delete. Log every admin mutation to `audit_logs`.
6. Add minimal plain EJS views (`university.ejs`, `admin/university.ejs`, `admin/university-detail.ejs`) using existing CSS classes — zero visual redesign.
7. Update `docs/is402/SCHEMA_DELTA.md` with `017_university_board.sql`.

## Tests
- `app/tests/university-board.test.js`:
  - `GET /university` returns `200` and lists only public open challenges.
  - `POST /university/:id/apply` rejects missing consent (`400`), dedupes repeat email cleanly, and prevents duplicate application for same challenge.
  - Admin/Editor can score an application (`1–5` bounds enforced) and add/update a milestone; Viewer gets `403` on all POST routes.
  - Every admin write inserts an `audit_logs` row.
- Run `npm run check` and the [Neon bootstrap check](BUILD_ORDER.md#neon-only-verification) twice on Neon test DB.

## Acceptance Criteria
- Either Option B (explicit Phase-2 deferral documented in Matrix + deck) is chosen, **or** Option A ships with passing Neon tests, strict RBAC (`403` for Viewer), CSRF/consent enforcement, and zero invented SR&C challenges.

## Risks & Conflicts
- **Migration numbering:** `013`–`016` are reserved by open PRs `#20` (`013_crm_contacts_notes.sql`), `#23` (`014_email_outbox.sql`), `#25` (`015_crm_followups.sql`), and `#27` (`016_consent_coverage.sql`); optional `06.3` owns `017_university_board.sql`. Before creating a migration, run `ls app/src/db/migrations/` on current origin/main (and `gh pr list` for open migrations) and use the next free number.
- **Scope creep risk:** Do **not** let this plan delay deploy, IS 402/404 evidence, Field PWA airplane-mode proof, or Friday rehearsal.
- **Content honesty:** Label seeded challenges clearly as `Sample / Waiting on SR&C` — never invent real funding amounts or university partners.

## Out of Scope
- Payment disbursement or accounting integrations.
- Visual polish / custom design beyond existing `public.css` and `admin.css`.
- Redoing IS 402 Excel/ERD for `017` (per Prof. Hilton's verbal rule `402-10`).
