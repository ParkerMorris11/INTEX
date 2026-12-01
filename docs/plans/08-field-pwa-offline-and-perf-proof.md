# Plan 08 — Field PWA Offline 10-Entry Proof, Slow 3G Performance Script & Consent Scope

**One-line goal:** Capture reproducible Chrome DevTools Slow 3G (<1 MB, <5 s) and 10-entry Android offline-sync proof, write James's real-Android airplane-mode test runbook, and settle the story-consent / multi-person-photo UI scope.
**Serves:** IS 403 | IS 401 | Presentation

## Rubric Lines Covered
- **IS 403 / Client:** `403-7` (Offline PWA: airplane-mode 10-entry test, conflicts, <1 MB, <5 s Slow 3G, 14 pts), `403-6` (Consent & review queue, 10 pts), `CL-D02`, `CL-D04`, `CL-D08`–`CL-D11`, `CL-C15`–`CL-C17`
- **Presentation:** `P-3` (`PRES-08` — live offline field demo, 20 pts)

## Why It Matters & Suggested Timing
- **Weight / Demo Value:** The offline Field PWA is **the centerpiece of the Friday presentation (20 pts)** and **the heaviest single criterion in IS 403 (14 pts)**. The code is already built (~113 KB total in `app/field-app/`), **but** the Slow 3G proof now exists (`docs/field/PERF_RESULTS.md`, PR #28: all four pages under 1 MB, but `/field` first paint is 6.244 s, over the 5 s target), while the **10-entry airplane-mode test with photos** (0 lost, 0 duplicated) still does not.
- **Suggested Timing:** Follow [BUILD_ORDER.md](BUILD_ORDER.md); capture test evidence before Wednesday’s rehearsal.

## Current State (Verified on `feat/eb-runtime-config`, merged as PR #9; Slow 3G gap updated for PR #28)
- **Built (`app/field-app/`, 112,888 bytes total, well under 300 KB / 1 MB budgets):**
  - Installable `manifest.webmanifest`, Service Worker (`sw.js`, `srca-field-v2`), IndexedDB outbox (`db.js`), photo compression + EXIF strip (`photos.js`), presigned/resumable upload (`sync.js`, `src/routes/api/field.js`), 409 conflict table & UI (`conflicts.js`), per-photo consent + guardian consent (`form.js`).
  - Existing unit tests (`app/tests/field-sync.test.js`, `tests/consent.test.js`, `tests/inquiry-rules.test.js`) verify idempotency, 409 conflict + keep-server/keep-mine, cross-worker 403, and backend story-level consent.
- **Verified Gaps:**
  1. Slow 3G results are saved in `docs/field/PERF_RESULTS.md` (PR #28): all four pages `<1 MB`; `/field` first paint 6.244 s misses `<5 s` (see Slice 5).
  2. No automated 10-entry offline browser test proving 10 offline entries with compressed photos sync cleanly on reconnect with exact count = 10 (0 lost, 0 duplicates).
  3. No step-by-step real-Android runbook (`docs/field/ANDROID_AIRPLANE_TEST.md`) for James's live phone test + 90-second backup video.
  4. **Consent UX gaps:** `app/field-app/js/form.js:30-78` omits `story` from `TYPES` (so story-level consent works on the backend API only, not in `/field` UI), and photo consent UI captures **one person per photo** (not multiple people). If multi-person consent isn't needed for V1, `/field` must display an explicit helper note (*"One person per photo, or no faces"*) and log it in known issues.

## Small PR Slices (≤ 300 changed lines per PR)

- **Slice 1 — Slow 3G Performance Proof (~150 lines)**
  - **Goal:** Document and run a repeatable cold-cache Chrome DevTools Slow 3G check. No new runner or dependency.
  - **Files:** `docs/field/PERF_RESULTS.md`.
  - **Tests:** Measure `/field`, `/`, `/map`, and `/contact` on the Neon-backed test app. Record device/browser, profile, transferred bytes, and time-to-readable; omit URLs or headers containing credentials.
  - **Acceptance:** Evidence records the actual result for each page against <1 MB and <5 s; any miss is marked, not hidden or fixed in this evidence PR.

- **Slice 2 — Real-Android Offline Sync Proof (~160 lines)**
  - **Goal:** Write and run James’s real-Android airplane-mode and backup-video runbook against a reachable HTTPS test app backed only by Neon. No production account or browser-test dependency.
  - **Files:** `docs/field/ANDROID_AIRPLANE_TEST.md`.
  - **Tests:** Install the PWA; capture 10 synthetic entries with synthetic images and consent in airplane mode, reconnect, check upload resume, and verify 10 pending entries, 10 photos, zero lost or duplicate entries. Demonstrate approval and withdrawal in the test app and record a 90-second fallback clip.
  - **Acceptance:** Record the actual phone result, any failure, and a safe fallback. If a reachable HTTPS test app is unavailable, mark real-device proof pending; never substitute production.

- **Slice 3 — Photo Consent Guidance (~60 lines)**
  - **Goal:** Add “Record one person per photo, or take photos with no faces.” Keep story-entry UI out of scope.
  - **Files:** `app/field-app/js/form.js`.
  - **Tests:** Verify wording beside the photo input on the Neon-backed test app and confirm existing consent behavior is unchanged.
  - **Acceptance:** Guidance is visible on a small screen and no new entry type is enabled.

- **Slice 4 — Batch Sync Regression Coverage (~100 lines)**
  - **Goal:** Add Node test coverage for retry and idempotency across 10 synthetic field entries.
  - **Files:** `app/tests/field-sync.test.js`.
  - **Tests:** `npm run check` on Neon; replay the same test batch and assert only 10 rows persist.
  - **Acceptance:** Replay does not create duplicates; real-device evidence remains separately recorded in Slice 2.

- **Slice 5 — `/field` Slow 3G Miss (added Tue Dec 1)**
  - **Goal:** `docs/field/PERF_RESULTS.md` records `/field` first paint at 6.244 s, over the 5 s target. Find the cause, fix it, re-measure.
  - **Known so far:** the manifest `start_url` is already `/field/`, so an installed app skips the `/field` → `/field/` redirect. The redirect is the suspected cause for typed or linked URLs; it is not confirmed.
  - **Files:** depends on the cause (a link, the QR/demo URL, or the `/field` mount in `app/src/app.js`); `docs/field/PERF_RESULTS.md`.
  - **Tests:** re-run the cold-cache Slow 3G measurement for `/field` and `/field/`; add a warm (service worker) load.
  - **Acceptance:** `/field` readable in under 5 s, or the miss stays recorded with the reason. Add one paragraph: no in-country page needs video or large downloads (`CL-D05`).

Follow [Neon-only verification](BUILD_ORDER.md#neon-only-verification) for every run. No changes to deployment, live data, or the application stack.
