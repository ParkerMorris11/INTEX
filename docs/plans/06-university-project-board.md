# Plan 06 — University Project Board (Bare Working V1 — Scope-Gated)

**One-line goal:** Build a bare working University Project Board (public open challenges list, student-team apply form, admin rubric scoring, and milestone tracking starting at migration `013`) — or execute the documented Phase-2 deferral if the team cuts it.  
**Serves:** IS 403 | IS 402 | Presentation

## Rubric Lines Covered
- **IS 403 / Client:** `403-2` (Public site, 12 pts), `403-5` (Admin full CRUD, 12 pts), `CL-B10` (University Project Board: open problems, applications, rubric scoring, funding milestones & progress reports)
- **IS 402:** `402-1` / `402-19` (University Project Board entities or explicit Phase-2 deferral)

## Why It Matters & Suggested Timing
- **Weight / Demo Value:** `CL-B10` is on the client wishlist, and `university_challenges` + `university_applications` tables already exist in `005_crm.sql` with 2 seeded challenges. **Important scope note:** `docs/STRATEGY.md` §6 and `docs/GAME_PLAN.md` §1 recommend deferring rubric scoring and milestone funding to Phase 2 so V1 stays laser-focused on Corey's 90% WASH/education priority. **Do not start this plan until Parker/Liam confirm whether to build V1 or defer to Phase 2.**
- **Suggested Timing:** **Wed** (only after `srca.life` is live and Plans 01–05 + 07–08 are green; otherwise cut cleanly and document in IS 401 Matrix & Friday's scope-changes slide).

## Current State (Verified on `feat/eb-runtime-config`)
- **Database (`app/src/db/migrations/005_crm.sql`, `02_demo_data.sql`):**
  - `university_challenges` exists (`id`, `pillar_id`, `title`, `problem_statement`, `desired_outcome`, `eligibility`, `funding_info`, `status` [`Open`/`In Progress`/`Closed`], `is_public`, `created_by`, timestamps). Seeded with 2 DEMO challenges.
  - `university_applications` exists (`id`, `challenge_id`, `contact_id`, `inquiry_id`, `university_name`, `team_summary`, `proposal_text`, `status` [`Applied`/`Under Review`/`Approved`/`Completed`/`Declined`], `reviewer_notes`, timestamps, `UNIQUE(challenge_id, contact_id)`).
  - **Missing:** Rubric scoring table/columns, funding milestones & progress reports table, public routes/views, and admin routes/views.
- **Public & Admin Routes:** Zero `/university*` or `/admin/university*` routes or views exist. Only `/get-involved/university` pre-fills the general inquiry form.

## Files to Touch
- `app/src/db/migrations/013_university_board.sql` (new — **only after Plan 03's `012_additional_contacts.sql`**; adds `university_rubric_scores` and `university_milestones`)
- `app/src/routes/public/index.js` (add `GET /university` and `POST /university/:challengeId/apply` with CSRF, rate limit, honeypot, consent, email dedupe)
- `app/src/routes/admin/index.js` (add `/admin/university` CRUD for challenges, application status + rubric scoring, milestone + progress report CRUD, all audit-logged)
- `app/src/views/public/university.ejs` (new — plain open-problems board + apply form)
- `app/src/views/admin/university.ejs` and `app/src/views/admin/university-detail.ejs` (new — plain admin management views)
- `app/src/views/layouts/admin-top.ejs` + `app/src/views/public/get-involved.ejs` (add nav/CTA links)
- `app/tests/university-board.test.js` (new)
- `docs/is402/SCHEMA_DELTA.md` (log `013_university_board.sql` without redoing Excel/ERD)

## Steps
1. **Scope gate (human decision first):** Confirm with Parker & Liam whether to:
   - **Option A (Lean V1 — recommended if building):** Build public open-problems board + apply form + basic admin rubric scoring + milestone tracker.
   - **Option B (Phase-2 cut per `docs/STRATEGY.md`):** Skip this PR entirely, keep `/get-involved/university`, and document the deferral rationale in Plan 10 (IS 401 Matrix Cols 3–5) and Plan 11 (Friday Scope Changes slide).
2. If Option A is chosen, rebase onto merged `feature/app-scaffold` (including `012_additional_contacts.sql`).
3. Create `app/src/db/migrations/013_university_board.sql`:
   - `university_rubric_scores (id BIGSERIAL PRIMARY KEY, application_id BIGINT NOT NULL REFERENCES university_applications(id) ON DELETE CASCADE, reviewer_id BIGINT NOT NULL REFERENCES users(id), feasibility_score SMALLINT CHECK (BETWEEN 1 AND 5), impact_score SMALLINT CHECK (BETWEEN 1 AND 5), local_fit_score SMALLINT CHECK (BETWEEN 1 AND 5), notes TEXT, created_at TIMESTAMPTZ DEFAULT NOW(), UNIQUE(application_id, reviewer_id))`.
   - `university_milestones (id BIGSERIAL PRIMARY KEY, application_id BIGINT NOT NULL REFERENCES university_applications(id) ON DELETE CASCADE, title VARCHAR(160) NOT NULL, target_date DATE, funding_amount_usd NUMERIC(10,2), status VARCHAR(30) NOT NULL DEFAULT 'Planned' CHECK (status IN ('Planned','In Progress','Submitted','Approved','Paid')), progress_report TEXT, updated_by BIGINT REFERENCES users(id), updated_at TIMESTAMPTZ DEFAULT NOW())`.
4. Add public routes (`GET /university`, `POST /university/:challengeId/apply`):
   - List `WHERE is_public = TRUE AND status = 'Open'` challenges with pillar name.
   - Apply form collects team lead name, email (deduped into `contacts`), university & program, team summary, proposal text, and required `consent_to_contact` (no default), plus CSRF, honeypot, and `publicFormLimiter`. Creates/updates `contacts`, inserts `university_applications` (handling duplicate `(challenge_id, contact_id)` gracefully), and writes an audit row.
5. Add admin routes (`/admin/university`, `/admin/university/challenges`, `/admin/university/applications/:id/score`, `/admin/university/applications/:id/milestones`):
   - Enforce RBAC: Viewers read-only (`403` on POST), Editors/Admins can create/edit challenges, score applications, and update milestones; Master Admin only for delete. Log every admin mutation to `audit_logs`.
6. Add minimal plain EJS views (`university.ejs`, `admin/university.ejs`, `admin/university-detail.ejs`) using existing CSS classes — zero visual redesign.
7. Update `docs/is402/SCHEMA_DELTA.md` with `013_university_board.sql`.

## Tests
- `app/tests/university-board.test.js`:
  - `GET /university` returns `200` and lists only public open challenges.
  - `POST /university/:id/apply` rejects missing consent (`400`), dedupes repeat email cleanly, and prevents duplicate application for same challenge.
  - Admin/Editor can score an application (`1–5` bounds enforced) and add/update a milestone; Viewer gets `403` on all POST routes.
  - Every admin write inserts an `audit_logs` row.
- Run `TEST_DATABASE_URL=... npm test` and `npm run db:bootstrap` twice on Neon test DB.

## Acceptance Criteria
- Either Option B (explicit Phase-2 deferral documented in Matrix + deck) is chosen, **or** Option A ships with passing Neon tests, strict RBAC (`403` for Viewer), CSRF/consent enforcement, and zero invented SR&C challenges.

## Risks & Conflicts
- **Migration numbering:** Depends on Plan 03 landing `012_additional_contacts.sql` first; if Plan 03 is not merged yet, coordinate numbers so `012` and `013` never collide.
- **Scope creep risk:** Do **not** let this plan delay deploy, IS 402/404 evidence, Field PWA airplane-mode proof, or Friday rehearsal.
- **Content honesty:** Label seeded challenges clearly as `Sample / Waiting on SR&C` — never invent real funding amounts or university partners.

## Out of Scope
- Payment disbursement or accounting integrations.
- Visual polish / custom design beyond existing `public.css` and `admin.css`.
- Redoing IS 402 Excel/ERD for `013` (per Prof. Hilton's verbal rule `402-10`).
