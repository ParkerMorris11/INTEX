# 08 · Thursday submission pack: zip, code comments, AI disclosure, upload checklist

**Goal:** Make every Thursday upload boring: a reproducible IS 403 zip from `main` with no secrets, a comment pass on key files, the final AI disclosure statement, the live URL in its own slot, and one checklist that names every upload, its owner and its time.

**Serves:** IS 403 · Presentation · IS 401 · IS 402 · IS 404
**Rubric lines:** 403-1 (stack, commented code, zipped turn-in; 403-12, 403-13, 403-14 live URL) · P-8 (AI disclosure Thu, AI policy, peer evals Fri) · 401-9 (submission hygiene) · 402-2/402-4/402-5 (files actually uploaded) · 404-7/404-8 (PDF uploaded)

**Type:** Small code (one shell script) + docs + human uploads · **Suggested owner:** Parker (zip, per strategy §4.3); Liam (AI disclosure); everyone signs off on their row
**Timing:** Zip script PR **Wed 6 PM MT**. Comment pass **Thu noon** (freeze). Zip built **Thu 8 PM**. **All uploads by Thu 9 PM** (official cutoff 11:59 PM). Peer evaluations **Fri Dec 4, 11:59 PM**, each person.

---

## Why it matters
- Strategy rule 1: "No zeros." A wrong file, a missing slot or a leaked secret costs more than any feature earns.
- The live URL needs **its own** portal slot; the PDF and PNG don't count for it.
- Judges and faculty check that we understand AI-assisted code; the disclosure must be honest and specific.

## Current state (verified)
- No zip script; no root `scripts/` folder. `app/.ebignore` already keeps `node_modules/`, `.localpg/`, `uploads/`, `tests/`, `.env` out of the Beanstalk bundle (not the class zip).
- `main` contains the merged app (PR #1 merged, merge commit `67c656c`).
- `docs/AI_DISCLOSURE_DRAFT.md` exists (living draft). Product AI doc is separate (plan 02).
- Code comments: many files have decision-explaining headers (routes, migrations); no pass has been done across all of `app/src`.

## Files to touch
- `scripts/make-submission-zip.sh` (new)
- `docs/SUBMISSION_CHECKLIST.md` (new)
- `docs/AI_DISCLOSURE_DRAFT.md` (finalize; Parker approves)
- Comment-only edits in `app/src/**` and `app/field-app/js/**` (no logic changes after the freeze)

## Steps
1. **Zip script:** `git archive --format=zip --prefix=srca-intex-4-07/ origin/main -o dist/srca-intex-4-07.zip` (tracked files only, so `node_modules`, `.env`, `.localpg` can't sneak in). Then:
   - list the archive and fail if any path matches `node_modules|\.env|\.localpg|\.pem|\.key|uploads/`;
   - grep the extracted text for secret patterns (`AKIA[0-9A-Z]{16}`, `BEGIN .*PRIVATE KEY`, `SECRET_ACCESS_KEY=`, `password=` with a value) and fail on a hit;
   - print the `main` SHA and the zip size. `dist/` is git-ignored.
2. **Same code everywhere:** record in the checklist the `main` SHA, the deployed EB version label (from the deploy worker), and the zip's SHA. All three must match before upload.
3. **Comment pass** (Thu morning, comments only): each file in `app/src/routes`, `services`, `middleware`, `config` and `field-app/js` has a top comment explaining **why** (decisions, trade-offs), not line narration. Note where AI helped.
4. **AI disclosure (Liam drafts, Parker approves):** which tools, for what (code, docs, design prompts, reviews), what the team checked by hand, what we can each explain. Keep it separate from the Product AI doc. No private self-evaluation content.
5. **`docs/SUBMISSION_CHECKLIST.md`:** one row per upload with slot, file name, owner, due time (MT), uploaded-at, confirmed-by:
   - IS 401 Thursday PNG (Liam) · IS 402 Excel + ERD image + `.sql` (Spencer; slot format per faculty answer) · IS 403 zip + live URL slot (Parker) · IS 404 PDF (Parker) · AI disclosure (Liam) · peer evaluations Fri (each person).
   - A second person opens each uploaded file from the portal and ticks "confirmed".
6. **Repo hygiene before zipping:** no grader logins, no private self-evaluation, no client contact details in the repo (strategy risk 12). Check `git log -p` is not needed; just search the tree.

## Tests
- Run the script twice; same SHA gives the same file list. Plant a dummy `.env` (untracked) and confirm it is not in the zip. `npm test` green (comment-only edits).

## Acceptance criteria
- [ ] `scripts/make-submission-zip.sh` builds a clean zip from `main` and fails loudly on excluded paths or secret patterns.
- [ ] `main` SHA = deployed version = zip SHA, recorded.
- [ ] AI disclosure finalized and approved.
- [ ] Every checklist row uploaded **and** confirmed by a second person by Thu 9 PM.

## PR slices
Each slice is **one PR into `feature/app-scaffold`** (opened, not merged), on its own branch, one concern, **about 300 changed lines or fewer**, with no unrelated refactors, formatting-only diffs or drive-by cleanup. Rebase on `feature/app-scaffold` before opening. Tests run on the Neon test DB only.

**Slice 1 — Submission zip script** · branch `plan08/s1-zip-script` · ~80 lines
- Goal: `scripts/make-submission-zip.sh` via `git archive` + excluded-path and secret-pattern checks; `dist/` ignored.
- Files: `scripts/make-submission-zip.sh`, `.gitignore`
- Tests: Two runs same list; planted untracked `.env` not in zip.
- Done when: Clean zip from `main` with SHA printed.

**Slice 2 — Upload checklist** · branch `plan08/s2-submission-checklist` · docs, ~80 lines
- Goal: `docs/SUBMISSION_CHECKLIST.md` with every slot, owner, time, second-person confirm.
- Files: that file
- Tests: Each row has an owner and a time.
- Done when: Team signs off on owners.

**Slice 3 — AI disclosure final** · branch `plan08/s3-ai-disclosure` · docs, ~100 lines
- Goal: Finalize `docs/AI_DISCLOSURE_DRAFT.md` (Liam drafts, Parker approves).
- Files: that file
- Tests: No private self-eval content; matches Product AI doc boundaries.
- Done when: Approved text ready to upload.

**Slice 4a–4c — Comment pass, one folder per PR** · branch `plan08/s4a-comments-routes (4b services+middleware+config, 4c field-app/js)` · each ≤ ~300 lines, comments only
- Goal: Decision-explaining file headers; no logic changes.
- Files: one folder per slice
- Tests: `git diff` shows only comment lines; `npm test` green.
- Done when: Every file in that folder has a why-comment.

## Risks / conflicts
- Zip depends on everything being merged to `main` before 8 PM Thu; late merges mean a re-zip.
- Repo visibility (public/private) is Parker's decision; the merged-PR link and the zip must not expose grader credentials either way.
- Comment pass touches many files; do it after the freeze and after plans 01–05 merge to avoid conflicts.

## Out of scope
- Refactoring, new features after the freeze, deploys after Thu 9 PM, AWS changes.
