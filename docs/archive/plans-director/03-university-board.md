# 03 · University Project Board (minimal: public board + apply + admin review)

**Goal:** Use the two university tables that already exist to show a public list of open problems, let a university team apply (landing in the CRM), and let staff manage challenges and move applications through statuses. Rubric scoring and milestones are an optional Phase B that needs a team decision.

**Serves:** IS 403 · Presentation · IS 402
**Rubric lines:** 403-2 (CL-B10 University Project Board, CL-B09 Get Involved university path) · P-2 (partner/university visitor demo) · 402-6 (CRUD on two more tables) · P-1 (scope-change story if Phase B is cut)

**Type:** Code build (Phase A about 4 hours, no migration) · **Suggested owner:** James (human owner named in the D3 prompt) or Spencer
**Timing:** Lowest-value code plan. Start only after plans 01, 04 and 05 are in review. PR by **Wed 9 PM MT** or cut. Must merge before **Thu noon** freeze.

---

## Why it matters
- CL-B10 is the one public wishlist item with **no page at all**. Today a university visitor can only send a generic inquiry.
- The brief marks it "scope-adjustable if justified", and the strategy doc cuts scoring and milestones. Phase A gives the visible part for little cost; the cut is then easy to justify on the scope-change slide.

## Current state (verified)
- Tables exist in `app/src/db/migrations/005_crm.sql` ~143–178:
  - `university_challenges` (pillar FK, title, problem_statement, desired_outcome, eligibility, funding_info, status `Open|In Progress|Closed`, `is_public`, created_by).
  - `university_applications` (challenge FK, contact FK, optional inquiry FK, university_name, team_summary, proposal_text, status `Applied|Under Review|Approved|Completed|Declined`, reviewer_notes, unique per challenge+contact).
- No route, view, or seed row reads or writes them. The ERD and `srca_init.sql` already include them.
- Public Get Involved has a university path (`app/src/routes/public/index.js` ~72) that pre-fills `inquiry_type=university`; the inquiry pipeline (`app/src/routes/api/inquiries.js`) does honeypot, rate limit, CSRF, consent, email dedupe, rules triage.

## Files to touch
- `app/src/routes/public/index.js` (board list + detail), `app/src/views/public/university-board.ejs`, `app/src/views/public/university-challenge.ejs` (new)
- `app/src/routes/api/inquiries.js` **or** a new `app/src/routes/api/university.js` (apply POST; prefer reusing the inquiry service functions, not copying them)
- `app/src/routes/admin/index.js` (challenge CRUD + application status), `app/src/views/admin/university.ejs` (new)
- `app/tests/university-board.test.js` (new)
- Do **not** edit `views/layouts/public-*.ejs` (owned by the parked D4 branch). Link to the board from the existing university Get Involved page body instead of the main nav.

## Steps
### Phase A (required if this plan runs)
1. **Public board** `GET /get-involved/university/projects`: `is_public AND status='Open'` challenges with pillar name. Empty state: "No open projects right now. Send us a university inquiry." plus the existing form link. Plain HTML, server-rendered, under the 1 MB budget.
2. **Challenge detail + apply:** the inquiry form with `inquiry_type=university` and a hidden, server-validated `challenge_id`. On POST, in one transaction: run the normal inquiry path (dedupe contact by email, consent required, triage), then insert `university_applications` (`university_name` from the form's university field, `team_summary` + `proposal_text` from new required textareas with length limits). Duplicate application by the same contact → friendly message, no second row (the unique constraint backs it up).
3. **Admin** `/admin/university` (editor/admin write, viewer read): create/edit/close challenges (fields above), list applications per challenge, change status, add reviewer notes. Audit rows `UNIVERSITY_CHALLENGE_SAVED`, `UNIVERSITY_APPLICATION_STATUS` (ids only).
4. **Content:** SR&C has not given us real challenges. **Do not invent one.** Seed nothing in production. For the demo, staff create one challenge live, or a demo-seed row clearly titled "Example project (waiting on SR&C)" using only the pillar names. Mark copy with `TODO(SR&C)`.
### Phase B (optional, needs a team yes; migration 017 reserved)
5. `university_rubric_scores` (application FK, criterion, score 1–5, reviewer FK, unique per application+criterion+reviewer) and `university_milestones` (application FK, title, due_date, funding_note, status, progress_report). Admin forms only. If not approved by **Wed 6 PM**, skip and add "scoring and milestones deferred" to plan 11's scope-change list.

## Tests (Neon test DB only)
- Public board shows only `Open` + `is_public` rows; closed ones 404 on detail.
- Apply: creates one inquiry + one application; repeat by same email → still one contact and one application; missing consent → 400; bogus `challenge_id` → 400; honeypot and CSRF behave like the inquiry form.
- Admin: viewer 403 on every write; editor can change status; audit rows have no PII.
- Full `npm test` green.

## Acceptance criteria
- [ ] A visitor can find open university projects from Get Involved and apply; the application shows in admin and the inquiry shows in the CRM.
- [ ] Staff can add, edit and close a challenge and move an application through statuses.
- [ ] No invented SR&C content is committed.

## PR slices
Each slice is **one PR into `feature/app-scaffold`** (opened, not merged), on its own branch, one concern, **about 300 changed lines or fewer**, with no unrelated refactors, formatting-only diffs or drive-by cleanup. Rebase on `feature/app-scaffold` before opening. Tests run on the Neon test DB only.

**Slice 1 — Public board, read-only** · branch `plan03/s1-university-board-list` · ~150 lines
- Goal: List open public challenges and a detail page; empty state links to the university inquiry form.
- Files: `app/src/routes/public/index.js`, `app/src/views/public/university-board.ejs`, `university-challenge.ejs`, `app/tests/university-board.test.js`
- Tests: Only `Open` + `is_public` rows shown; closed detail 404; no layout files touched.
- Done when: Board renders with zero or more challenges.

**Slice 2 — Apply into the CRM** · branch `plan03/s2-university-apply` · ~220 lines
- Goal: Apply POST creates/dedupes contact, inquiry (type university) and one application in one transaction.
- Files: `app/src/routes/api/university.js` (or additive change in `inquiries.js`), `university-challenge.ejs`, `app/tests/university-board.test.js`
- Tests: Repeat by same email → one contact, one application; missing consent 400; bad `challenge_id` 400; CSRF + honeypot like the inquiry form; existing inquiry tests still green.
- Done when: An application shows in the CRM as a university inquiry.

**Slice 3 — Admin: manage challenges** · branch `plan03/s3-university-admin-challenges` · ~200 lines
- Goal: Create/edit/close challenges (editor/admin), viewer read-only, audit rows without PII.
- Files: `app/src/routes/admin/index.js` (new section), `app/src/views/admin/university.ejs`, test file
- Tests: Viewer 403 on writes; editor can close a challenge and it leaves the public board.
- Done when: Staff can publish a challenge without a developer.

**Slice 4 — Admin: review applications** · branch `plan03/s4-university-admin-applications` · ~150 lines
- Goal: Application list per challenge, status changes, reviewer notes, audited.
- Files: `app/src/routes/admin/index.js`, `app/src/views/admin/university.ejs`, test file
- Tests: Status CHECK values only; viewer 403; audit row per change.
- Done when: An application moves Applied → Under Review → Approved/Declined.

**Slice 5 — (Optional, team yes needed) Scoring** · branch `plan03/s5-university-scoring` · ~200 lines
- Goal: Migration 017 `university_rubric_scores` + score form.
- Files: migration 017, admin route + view, test
- Tests: One score per criterion+reviewer; 1–5 only.
- Done when: Scores visible per application.

**Slice 6 — (Optional, team yes needed) Milestones** · branch `plan03/s6-university-milestones` · ~200 lines
- Goal: Milestones table (add to 017 only if slice 5 hasn't merged; otherwise next free number per the Migration Rule) + admin form.
- Files: migration, admin route + view, test
- Tests: Viewer 403; dates validated.
- Done when: Milestones tracked per approved application.

## Risks / conflicts
- Shares `admin/index.js` with plans 01 and 02 (rebase after them) and `public/index.js` with nothing currently open (D4 touches layouts/map only).
- Touching `inquiries.js` risks the inquiry rules merged in PRs #5 and #9. Keep changes additive; `inquiry-form.test.js` and `inquiry-rules.test.js` must stay green.
- Phase B needs migration **017** (`017_university_board.sql`); `013`–`016` are reserved by open PRs `#20`/`#23`/`#25`/`#27`; renumber if another branch takes `017` first. Before creating a migration, run `ls app/src/db/migrations/` on current origin/main (and `gh pr list` for open migrations) and use the next free number.

## Out of scope
- Funding transfers, student logins, file uploads, public progress reports, nav redesign, UI polish, AWS changes.
