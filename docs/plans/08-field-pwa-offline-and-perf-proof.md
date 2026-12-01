# Plan 08 — Field PWA Offline 10-Entry Proof, Slow 3G Performance Script & Consent Scope

**One-line goal:** Add reproducible Playwright/CDP Slow 3G (<1 MB, <5 s) and 10-entry offline-sync proof scripts, write James's real-Android airplane-mode test runbook, and settle the story-consent / multi-person-photo UI scope.  
**Serves:** IS 403 | IS 401 | Presentation

## Rubric Lines Covered
- **IS 403 / Client:** `403-7` (Offline PWA: airplane-mode 10-entry test, conflicts, <1 MB, <5 s Slow 3G, 14 pts), `403-6` (Consent & review queue, 10 pts), `CL-D02`, `CL-D04`, `CL-D08`–`CL-D11`, `CL-C15`–`CL-C17`
- **Presentation:** `P-3` (`PRES-08` — live offline field demo, 20 pts)

## Why It Matters & Suggested Timing
- **Weight / Demo Value:** The offline Field PWA is **the centerpiece of the Friday presentation (20 pts)** and **the heaviest single criterion in IS 403 (14 pts)**. The code is already built (~113 KB total in `app/field-app/`), **but** none of the three graded acceptance proofs exist yet: (1) `<1 MB` transfer size, (2) `<5 s` readable on Slow 3G, and (3) the **10-entry airplane-mode test with photos** (0 lost, 0 duplicated).
- **Suggested Timing:** **Wed PM** (trial against local/USB-forwarded build Tue/Wed AM; live run against `https://srca.life` immediately after deploy; repeat Thu before noon freeze).

## Current State (Verified on `feat/eb-runtime-config`)
- **Built (`app/field-app/`, 112,888 bytes total, well under 300 KB / 1 MB budgets):**
  - Installable `manifest.webmanifest`, Service Worker (`sw.js`, `srca-field-v2`), IndexedDB outbox (`db.js`), photo compression + EXIF strip (`photos.js`), presigned/resumable upload (`sync.js`, `src/routes/api/field.js`), 409 conflict table & UI (`conflicts.js`), per-photo consent + guardian consent (`form.js`).
  - Existing unit tests (`app/tests/field-sync.test.js`, `tests/consent.test.js`, `tests/inquiry-rules.test.js`) verify idempotency, 409 conflict + keep-server/keep-mine, cross-worker 403, and backend story-level consent.
- **Verified Gaps:**
  1. No automated performance script or saved `docs/field/PERF_RESULTS.md` proving `<1 MB` first load and `<5 s` readable on throttled Slow 3G (DevTools/CDP).
  2. No automated 10-entry offline browser test proving 10 offline entries with compressed photos sync cleanly on reconnect with exact count = 10 (0 lost, 0 duplicates).
  3. No step-by-step real-Android runbook (`docs/field/ANDROID_AIRPLANE_TEST.md`) for James's live phone test + 90-second backup video.
  4. **Consent UX gaps:** `app/field-app/js/form.js:30-78` omits `story` from `TYPES` (so story-level consent works on the backend API only, not in `/field` UI), and photo consent UI captures **one person per photo** (not multiple people). Per `docs/STRATEGY.md` §6, if multi-person consent isn't needed for V1, `/field` must display an explicit helper note (*"One person per photo, or no faces"*) and log it in known issues.

## Files to Touch
- `app/scripts/field-perf-audit.js` (new — Playwright + CDP Slow 3G throttling & uncached transfer-size audit against `BASE_URL` or local server)
- `app/scripts/field-offline-10.js` (new — automated Playwright offline 10-entry + photo sync acceptance script verifying 10 entries in `/admin/review`, 0 lost, 0 duplicates)
- `docs/field/PERF_RESULTS.md` (new — saved transfer bytes + Slow 3G FCP/LCP numbers)
- `docs/field/ANDROID_AIRPLANE_TEST.md` (new — step-by-step real-Android test + backup-video script + evidence table for James)
- `app/field-app/js/form.js` (add explicit one-line photo consent guidance `"One person per photo, or no faces"` — and optionally add a minimal `story` entry type with person/guardian consent if team keeps stories in V1, otherwise document deferral)
- `app/tests/field-sync.test.js` (add 10-entry batch idempotency assertion at API level as fast Neon unit check)

## Small PR Slices (≤ 300 changed lines per PR)

- **Slice 1 — Playwright Slow 3G Performance Script (`<1 MB`, `<5 s`) + 10-Entry Batch Unit Test (`~220 lines`)**
  - **Goal:** Measure uncached first-load transfer size and Slow 3G time-to-readable via a standalone `tools/field-proof/` Playwright script (keeping `app/package.json` and the IS 403 zip lean) and add a fast 10-entry batch idempotency test in `app/tests/field-sync.test.js`.
  - **Files:** `tools/field-proof/package.json`, `tools/field-proof/perf.js`, `docs/field/PERF_RESULTS.md`, `app/tests/field-sync.test.js`.
  - **Tests:** `TEST_DATABASE_URL=... npm test` on Neon test DB + `node tools/field-proof/perf.js` (asserts `< 1,000 KB` and `< 5.0 s`).
  - **Acceptance:** `docs/field/PERF_RESULTS.md` records passing Slow 3G & byte-budget measurements; 10-entry batch idempotency passes on Neon.

- **Slice 2 — Automated 10-Entry Offline Browser Test + Consent Helper + Real-Android Runbook (`~260 lines`)**
  - **Goal:** Automate the 10-entry offline-with-photos Playwright run (including mid-upload reload resume check), add the one-line `"One person per photo, or no faces"` helper in `form.js`, and write James's real-Android airplane-mode & backup-video runbook.
  - **Files:** `tools/field-proof/offline10.js`, `app/field-app/js/form.js`, `docs/field/ANDROID_AIRPLANE_TEST.md`.
  - **Tests:** `node tools/field-proof/offline10.js` against local app + Neon test DB (asserts exact count = 10 pending entries, 10 photos, 0 duplicates); `npm test` green.
  - **Acceptance:** Automated 10-entry offline test passes; James has a step-by-step runbook + cleanup guide (`return`, never hand-edit DB) for the live phone run.

## Steps
1. Rebase onto merged `feature/app-scaffold`.
2. Add a 10-entry batch idempotency + retry test in `app/tests/field-sync.test.js` (submits 10 entries with distinct client UUIDs, replays all 10 to prove `200 duplicate` and exact DB count = 10).
3. Write `app/scripts/field-perf-audit.js` (plain JS using Playwright + CDP `Network.emulateNetworkConditions` for Slow 3G, cache disabled):
   - Measures `/field`, `/`, `/map`, and `/contact`: total transferred bytes (must be `< 1,000 KB`), First Contentful Paint, and time-to-readable (`< 5.0 s`).
   - Supports `BASE_URL=https://srca.life` (defaulting to local server) and writes/prints a markdown table for `docs/field/PERF_RESULTS.md`.
4. Write `app/scripts/field-offline-10.js` (Playwright):
   - Signs in as `field@srca.life` on `/field`, waits for Service Worker ready, toggles `context.setOffline(true)`, creates 10 entries (mix of WASH stations + school-fee receipts) with small test JPEGs + per-photo consent, verifies all 10 sit in IndexedDB outbox, toggles `context.setOffline(false)`, triggers sync, and asserts all 10 land in `/admin/review` with zero duplicates.
5. Update `app/field-app/js/form.js` with the clear plain-English consent helper (`"Record one person per photo, or take photos with no faces."`) so field staff never violate multi-person consent. (Keep `story` deferred to Phase 2 per `docs/STRATEGY.md` §6 unless Parker/James explicitly ask to enable it; note backend story-consent support in known issues.)
6. Write `docs/field/ANDROID_AIRPLANE_TEST.md` for James:
   - Pre-flight checklist (install PWA to Android home screen over HTTPS on `https://srca.life`, verify SW active, confirm GPS-off Honiara fallback for Provo demo).
   - Step-by-step 10-entry airplane-mode script (5 WASH + 5 school-fee receipts with photos + consent → airplane mode OFF → sync → Spencer approves 1 entry → Home & Map update live).
   - 90-second backup video recording checklist for Friday's presentation.
   - Cleanup step: return/reject Provo test entries before Thursday noon freeze so production stats stay clean!

## Tests
- Run `TEST_DATABASE_URL=... npm test` (including new 10-entry batch idempotency test in `field-sync.test.js`) on Neon test DB.
- Run `node app/scripts/field-perf-audit.js` locally against Neon test DB and save baseline to `docs/field/PERF_RESULTS.md` (re-run against `BASE_URL=https://srca.life` once live).
- Run `node app/scripts/field-offline-10.js` locally against Neon test DB (never run write scripts against production RDS without cleaning up test rows!).

## Acceptance Criteria
- `docs/field/PERF_RESULTS.md` records `< 1 MB` transfer size and `< 5 s` Slow 3G readable time for `/field` and key public pages.
- Automated 10-entry offline test passes (exact count = 10, 0 lost, 0 duplicated).
- `docs/field/ANDROID_AIRPLANE_TEST.md` is ready for James's real-Android run and backup video.
- `npm test` passes on Neon test DB; `app/field-app/` stays `< 300 KB`.

## Risks & Conflicts
- **Human-only step:** Automated Playwright proof does **not** replace James's real-Android phone run + backup video on `https://srca.life`.
- **S3 vs. DB photo fallback:** Verify with Spencer by Wed 2 PM whether `S3_BUCKET` is configured on `srca-prod` or staying on Postgres `storage_kind='db'`; the test script works with both, and docs must match what is live.
- **Production data hygiene:** Never leave test entries approved on `srca.life` before Thursday night faculty grading.

## Out of Scope
- Visual restyling of `/field` (keep plain, ultra-light `field.css`).
- Multi-person consent UI or public story publishing (deferred to Phase 2 per `docs/STRATEGY.md`).
- AWS S3 bucket creation or EB deployment.
