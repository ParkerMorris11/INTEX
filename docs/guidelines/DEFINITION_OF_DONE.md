# Definition of Done (every PR)

**TL;DR:** a PR is done when `npm run check` says **`check: PASS`**, nothing secret is in it, new routes are locked down, it's tagged to a rubric ID + grade bucket, Codex Sol (medium) found no open high/medium issues, and it merges to `main` with its feature batch (pre-approved). Any deploy still needs Parker's OK.

Copy the boxes you need into the PR (the [PR template](../../.github/pull_request_template.md) already has them). A box you can't tick needs one line saying why.

## 1. Tests and checks

- [ ] `cd app && TEST_DATABASE_URL=<throwaway db> npm run check` ends with **`check: PASS`** (not `PARTIAL`, and with 0 skipped tests). It runs syntax, EJS compile, secret scrub, AI eval gate, rubric JSON and `npm test`. See [TESTING.md](TESTING.md).
- [ ] New behavior has a test in `app/tests/`, or the PR says why not (e.g. needs a real phone, needs AWS).
- [ ] No existing test was deleted, skipped or weakened to make the suite pass.
- [ ] If the change is live-facing: `BASE_URL=http://localhost:3000 npm run smoke` passes locally.

## 2. Security

- [ ] `npm run scrub` shows **0 FAIL**. No secrets, `.env` values, connection strings or passwords in code, commits, logs, screenshots or PR text.
- [ ] SQL is **parameterized** (`$1, $2` + a params array). No user input concatenated or templated into SQL. Dynamic `WHERE` clauses only join fixed strings, like `crmFilters()` in `src/routes/admin/index.js`.
- [ ] Every new route has the right guard (`src/middleware/permissions.js`): `requireLogin` for staff pages, `requirePermission(...)` for anything role-specific, `fieldOnlyGuard` and `readOnly` respected, and the wrong role gets **403** (add that to `rbac.test.js` or the feature's test).
- [ ] Every new POST/PUT/PATCH/DELETE goes through CSRF (forms send `_csrf`; APIs send `X-CSRF-Token`).
- [ ] Output in EJS uses `<%= %>` (escaped). Any `<%- %>` other than `include(...)` is justified in the PR.
- [ ] Public write endpoints have a rate limit (`src/middleware/rateLimit.js`).
- [ ] Changes, exports, approvals and consent actions write an audit row (`logAudit` in `src/middleware/audit.js`).
- [ ] No beneficiary personal data or unconsented photo reaches an AI call or a public page.

## 3. Mobile and low bandwidth (in-country pages and `/field`)

- [ ] Checked at **360 px** wide (cheap Android) with no sideways scroll or cut-off buttons.
- [ ] In-country pages stay **under 1 MB on first load** (DevTools → Network, Disable cache, look at "transferred"). `CL-D02`
- [ ] Main content readable within **5 s on Slow 3G** (DevTools throttling). `CL-D04`
- [ ] No new video, autoplay media, web fonts or large libraries on in-country pages. `CL-D05`
- [ ] Images are compressed/resized (field uploads already are; don't add raw photos to `/public`).

## 4. Accessibility basics (`403-09`, `CL-F08`)

- [ ] Every input has a `<label>`. Images have meaningful `alt` (or `alt=""` if decorative).
- [ ] Text contrast is AA (4.5:1 normal, 3:1 large). Use the tokens in `app/public/css/tokens.css`.
- [ ] Everything works with the keyboard alone, and focus is visible.
- [ ] For public page changes, run the axe and keyboard scripts (needs Chrome; nothing saved to `package.json`):
  ```bash
  cd app && npm i --no-save puppeteer-core axe-core
  BASE=http://localhost:3099 node scripts/a11y-audit.js
  BASE=http://localhost:3099 node scripts/a11y-keyboard.js
  ```

## 5. Docs

- [ ] If behavior, setup, env var names, roles or the handoff story changed, the matching doc is updated in the **same PR** (`app/README.md`, `app/tests/README.md`, `docs/ai/`, `docs/guidelines/`).
- [ ] New env var? Name added to `app/.env.example` with an empty or placeholder value, never the real one.
- [ ] **Code is commented** (`403-12`): each new file has a short header saying what it is for, and non-obvious choices have a comment that explains **why**. No line-by-line narration.

## 6. Grade tag and scope

- [ ] PR names the **grade bucket(s)**: IS 401, IS 402, IS 403, IS 404 or Presentation (20% each).
- [ ] PR names the **rubric ID(s)** from `docs/rubric/` (e.g. `CL-C10`, `404-11`, `PRES-07`).
- [ ] PR title starts with the bucket tag: `[IS 401]`, `[IS 402]`, `[IS 403]`, `[IS 404]` or `[Presentation]`.
- [ ] **One concern** in this PR (one plan slice). Two concerns = two PRs.
- [ ] **Aim for under ~300 changed lines**, excluding lockfiles and generated files (`git diff --stat origin/main...HEAD -- . ':!**/package-lock.json'`). Bigger is OK if it's still one concern; the PR says why. Mixed concerns get split into stacked slices, each its own branch and PR based on the previous slice, each passing `npm run check` alone.
- [ ] No drive-by refactors or unrelated formatting.
- [ ] Commits are small and focused: one idea per commit.
- [ ] Everything in the diff is **in the plan**. Anything else is listed under "Out of scope / follow-ups", not fixed here.
- [ ] No UI polish unless the plan says UI.
- [ ] If it moves a rubric line, update its `level`/`evidence` in [`rubric_scorecard.json`](rubric_scorecard.json) (or say who will).

## 7. Review

- [ ] **One** Codex Sol review: `codex/gpt-6.2-sol`, `reasoningEffort=medium`.
- [ ] Every **high** and **medium** finding is fixed (and `npm run check` re-run after the fixes).
- [ ] Each **low** finding left open has a one-line reason in the PR.

## 8. Merge and deploy

- [ ] Branch was created off `main` (or off the previous stacked slice) and the PR targets `main` (or that slice). `feature/app-scaffold` is retired.
- [ ] **Merge to `main` in a feature batch** (plan group in `docs/plans/BUILD_ORDER.md`; see [AGENTS.md §3](../../AGENTS.md)). Feature-batch merges of ready PRs are pre-approved (Parker, Dec 1). Ready = review done, high/medium fixed, `check: PASS` (only the `db-bounds` flake may fail).
- [ ] **Any deploy (to any environment) needs Parker's explicit OK, written in the PR or chat.** No OK, no deploy.
- [ ] After a deploy (Parker's call): `BASE_URL=https://srca.life npm run smoke` passes.
- [ ] After merge: the branch is deleted (remote and local) and its worktree removed.
