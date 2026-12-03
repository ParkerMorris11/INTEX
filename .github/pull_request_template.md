<!-- Rules: AGENTS.md · Done means: docs/guidelines/DEFINITION_OF_DONE.md. Never paste secrets, .env values, connection strings or passwords here. -->

## Summary

<!-- 1–3 bullets: what changed and why. Link the plan (docs/plans/... or the task). -->

-

## Grade bucket + rubric lines

<!-- Each bucket is 20%. Tick at least one and name IDs from docs/rubric/ (e.g. CL-C10, 404-11, PRES-07). -->

- [ ] IS 401 · IDs:
- [ ] IS 402 · IDs:
- [ ] IS 403 · IDs:
- [ ] IS 404 · IDs:
- [ ] Presentation · IDs:
- [ ] Updated `docs/guidelines/rubric_scorecard.json` level/evidence (or N/A because: )

## Checks run (from `app/`)

<!-- Paste the summary lines only (pass/fail counts). No DB URLs, no secrets. -->

- [ ] `npm run check` → `check: PASS` (tests: __ / __ pass)
- [ ] `npm run smoke` (if live-facing) → __ / __ pass
- [ ] Other (a11y scripts, `npm run eval:ai`, manual phone test):

## Security notes

- [ ] `npm run scrub`: 0 FAIL; nothing secret in the diff, commits or this text
- [ ] SQL is parameterized (`$1` + params); no user input in SQL strings
- [ ] New routes: auth + permission guard + CSRF; wrong role gets 403 (test: )
- [ ] No beneficiary personal data or unconsented photo reaches AI or public pages
- [ ] N/A: no security-relevant change

## Scope and size

- [ ] Title starts with the bucket tag, e.g. `[IS 403] …` or `[Presentation] …`
- [ ] **One concern** (one plan slice)
- [ ] Aim: **under ~300 changed lines** excluding lockfiles/generated files (actual: __). Bigger is OK if it's one concern; say why, or link the stacked slices:
- [ ] Stacked slice? Based on: `__` (previous slice's branch, or `main`)
- [ ] Small, focused commits (one idea each); no drive-by refactors or formatting
- [ ] New or changed code has comments that explain **why** (decisions, trade-offs), not what each line does (`403-12`). N/A for docs-only PRs.
- [ ] Everything in this diff is **in the plan**
- [ ] No UI polish (or the plan explicitly asks for UI)
- Out of scope / follow-ups found (not fixed here):
  -

## Review

- [ ] One Codex Sol review (`codex/gpt-6.2-sol`, reasoningEffort=medium) done
- [ ] All **high** and **medium** findings fixed; `npm run check` re-run after
- Low findings left open (one-line reason each):
  -

## Merge / deploy

- Base branch: `main` (branch created off `main`), or the previous stacked slice
- [ ] Merge: PR is ready (review done, high/medium fixed, `check: PASS`; only the `db-bounds` flake may fail) and merges with its feature batch (plan group in `docs/plans/BUILD_ORDER.md`). Feature-batch merges are pre-approved (Parker, Dec 1).
- [ ] Deploy: **Parker's explicit OK** for any deploy to srca.life / `srca-prod` (link or quote it). Without it: do not deploy.
- [ ] After merge: delete this branch (and its worktree)
