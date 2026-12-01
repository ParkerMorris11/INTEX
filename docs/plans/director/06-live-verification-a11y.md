# 06 · Live-site verification + accessibility evidence

**Goal:** Once srca.life serves our app, check what faculty will check (live numbers with as-of dates, map, consent, roles), run Lighthouse and keyboard checks on public, admin and field pages, fix only real accessibility defects, and save the evidence.

**Serves:** IS 403 · IS 401 · IS 404 · Presentation
**Rubric lines:** 403-9 (WCAG 2.2 AA + responsive; CL-F08) · 403-2 (CL-B02 live numbers with as-of dates on the live site) · 403-3 (map works live) · 403-6 (review gating + consent withdrawal live) · 401-6 (Wednesday review table needs Lighthouse + mobile screenshots) · 404-8 (health check evidence) · P-5 (honest status matches what faculty find)

**Type:** Mostly human verification + small a11y fixes · **Suggested owner:** Liam (review table, Lighthouse) with James (field pages); Spencer for admin pages
**Timing:** First pass within 2 hours of going live (target **Wed 10 AM MT**), so numbers feed the Wednesday PNG. Re-run **Thu 3–5 PM** during the hostile pass, after the noon freeze.

---

## Why it matters
- Faculty test the **live** site overnight Thursday. Everything we have measured so far was on a laptop.
- Lighthouse accessibility scores are a required column in the Wednesday review table (401-6) and a 7-point IS 403 line.

## Current state (verified)
- PR #7 (merged) added `app/scripts/a11y-audit.js` and `app/scripts/a11y-keyboard.js`; `docs/design/ACCESSIBILITY_AUDIT.md` reports 0 automated findings on 17 public pages, **local only**. Admin and field pages untested.
- `app/scripts/smoke.js` accepts `BASE_URL`; signed-out checks are read-only; the MFA step needs `SMOKE_EMAIL`/`SMOKE_PASSWORD` set by a human.
- The parked branch `d4/public-brand` (not merged, "park until Wednesday") adds an accessible table twin for the map and axe reports under `docs/a11y/`. Do not duplicate it; if D4 merges first, re-run on top of it.
- Grader access through MFA is an **open faculty question** (strategy step 2).

## Files to touch
- `docs/a11y/LIVE_LIGHTHOUSE.md` (new: scores table + screenshots list)
- `docs/LIVE_CHECKS.md` (new: one row per check, pass/fail, time MT, who)
- Fix-only edits for real defects (missing label, contrast, focus order) in the specific admin or field view. Public views: coordinate with whoever owns D4 so the same file isn't edited twice.
- `docs/GRADER_ACCESS.md` (new template: how graders sign in, **no credentials**; filled in only after faculty answer)

## Steps
1. **Wait for the deploy worker's "healthy" message.** This plan never deploys.
2. **Read-only live checks** (record in `LIVE_CHECKS.md`): `https://srca.life/health` JSON shows `db: up`; `http://` redirects to `https://`; Home shows 105 / 450+ / 977 / 110 / 65 style figures **from the API** with an as-of date; map loads pins with no pin finer than the rounding rules; `/privacy`, `/accountability`, all Get Involved paths load; an unknown path gives the 404 page; signed out, `/admin` redirects. Run `BASE_URL=https://srca.life npm run smoke` for the signed-out set.
3. **Write checks with labeled test data** (human, through the UI only): submit one inquiry named "TEST – delete"; approve one test field entry (plan 04) and watch the Home number move; withdraw consent on a test photo and confirm the image URL returns 404 and the pin/photo disappears; as viewer, try a CRM edit (403). Afterwards return/delete the test records **through the admin UI** (never hand-edit the DB).
4. **Lighthouse** (Chrome DevTools, mobile and desktop) on: Home, one Our Work pillar, Map, Get Involved donor form, `/field` (signed in), CRM list, review queue. Record accessibility, performance, best practices. Target ≥ 95, floor 90.
5. **Keyboard + screen-size pass:** tab through the inquiry form, login + MFA, field entry form, review approve; check visible focus, labels, error messages announced; check at 360 px and desktop.
6. **Fix** only accessibility failures (labels, alt text, contrast, focus, headings). Each fix: small commit, re-run that page. No restyling.
7. **Grader access note:** once faculty answer, fill `GRADER_ACCESS.md` with the method (for example, pre-enrolled TOTP shared through the portal) and **never** commit passwords or TOTP secrets.

## Tests
- `node app/scripts/a11y-audit.js` and `a11y-keyboard.js` against the live URL where they support `BASE_URL`, otherwise local; `npm test` green after any fix (Neon test DB only).

## Acceptance criteria
- [ ] `LIVE_CHECKS.md` has a pass/fail row for every check in steps 2–3, dated.
- [ ] Lighthouse accessibility ≥ 90 on all 7 pages (target 95), recorded with screenshots for the Wednesday table.
- [ ] Every test record created on production is cleaned up through the UI.
- [ ] Grader access method documented without secrets (or marked "waiting on faculty").

## PR slices
Each slice is **one PR into `feature/app-scaffold`** (opened, not merged), on its own branch, one concern, **about 300 changed lines or fewer**, with no unrelated refactors, formatting-only diffs or drive-by cleanup. Rebase on `feature/app-scaffold` before opening. Tests run on the Neon test DB only.

**Slice 1 — Live checks + Lighthouse record** · branch `plan06/s1-live-checks-record` · docs, ~150 lines
- Goal: `docs/LIVE_CHECKS.md` and `docs/a11y/LIVE_LIGHTHOUSE.md` with dated results.
- Files: those two files
- Tests: Second person re-runs two checks and agrees.
- Done when: Wednesday table has real live numbers.

**Slice 2…n — One accessibility fix per page** · branch `plan06/s2-a11y-fix-<page>` · each ≤ ~80 lines
- Goal: Fix labels/contrast/focus/headings on one admin or field page (public pages go to the D4 owner).
- Files: the one view (+ CSS only if required)
- Tests: Re-run axe/keyboard on that page; `npm test` green.
- Done when: That page's Lighthouse a11y ≥ 90.

**Slice last — Grader access note** · branch `plan06/s-last-grader-access` · docs, ~40 lines
- Goal: `docs/GRADER_ACCESS.md` template or filled method once faculty answer. No credentials.
- Files: `docs/GRADER_ACCESS.md`
- Tests: grep shows no password or TOTP secret.
- Done when: Method documented or marked waiting.

## Risks / conflicts
- Blocked on the deploy for all live steps.
- Public views overlap with the parked D4 branch (layouts, map, CSS). Avoid those files; list needed public fixes for D4's owner.
- Live write checks change production data; use only clearly labeled test records and the admin UI.

## Out of scope
- Brand application, visual redesign, new pages; performance tuning beyond the field proof (plan 04); AWS changes.
