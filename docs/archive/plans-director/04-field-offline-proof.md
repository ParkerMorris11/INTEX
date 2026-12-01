# 04 · Field PWA proof: size, slow-3G, 10-entry airplane test, real-phone live run

**Goal:** Prove the field app's graded thresholds with repeatable scripts (first load under 1 MB, readable under 5 s on Slow 3G, 10 offline entries with photos sync with none lost or duplicated) and a recorded run on a real Android against the live site.

**Serves:** IS 403 · Presentation · IS 401
**Rubric lines:** 403-7 (CL-D02, CL-D04, CL-D06, CL-D08, CL-D09, CL-D10, CL-D11) · P-3 (admin + offline field demo, the single biggest presentation line) · 401-7 (Wednesday deployed vertical slice: URL + UI + DB screenshots) · 401-6 (Wednesday review table: Field page row)

**Type:** Code (test scripts, no app changes expected) + human live run · **Suggested owners:** builder thread for the scripts; **James** (real Android, video), **Spencer** (approves in the queue), **Parker** (DB-row proof)
**Timing:** Scripts PR by **Wed 10 AM MT**. First live phone run within an hour of srca.life serving our app (latest **Wed 10 AM**). Loop proven **Wed 2 PM**. Recorded 10-entry run **Wed 9 PM**. Repeat **Thu before noon** after the freeze.

---

## Why it matters
- Highest combined weight of any plan: 403-7 (14) + P-3 (20) + 401-7 (10). It is the demo's centerpiece (client priority: WASH and school-fee receipts captured offline).
- The pass marks are numeric and faculty can check them. Today they are claimed, not measured.

## Current state (verified)
- `app/field-app/` is about 140 KB on disk (`BUILD_STATUS.md`). Installable manifest + `sw.js` (`CACHE_VERSION` bumped to `srca-field-v2`), IndexedDB outbox (`js/db.js`), compressed photos with consent-first capture and resumable upload (`js/photos.js`, `js/form.js`).
- Server: `app/src/routes/api/field.js` (idempotent POST by client UUID, 409 + `field_entry_conflicts` on stale PUT, presign for photos). Tests: `app/tests/field-sync.test.js` (idempotency, conflicts, keep-mine/keep-server, cross-worker 403).
- **Missing:** any size or Slow-3G measurement; any browser-level offline test; any run on a real phone; any run against the live HTTPS site.

## Files to touch
- `tools/field-proof/package.json` (own dev dependency on Playwright, so `app/` dependencies and the IS 403 zip stay clean)
- `tools/field-proof/perf.js`, `tools/field-proof/offline10.js` (new)
- `docs/field/PERF_RESULTS.md`, `docs/field/AIRPLANE_TEST_SCRIPT.md`, `docs/field/AIRPLANE_TEST_RESULTS.md` (new)
- No changes in `app/` unless a script exposes a real bug (then a separate small commit with a test).

## Steps
1. **perf.js** (takes `BASE_URL`, default `http://localhost:3099`):
   - Fresh browser context, cache disabled, CDP network emulation using Chrome DevTools' "Slow 3G" preset; record the exact throughput/latency numbers used in the results file.
   - Pages: `/field/login`, `/field` (signed in), `/`, `/map` (public pages are also used in-country).
   - Record total transferred bytes (sum of encoded response sizes) and time until the main heading is visible. Pass: < 1,000,000 bytes and < 5,000 ms. Write a Markdown table with date/time (MT), URL, commit SHA.
2. **offline10.js** (local app + **Neon test DB only**; refuses a non-test URL unless `--live-readonly`):
   - Sign in as the seeded field user, reusing the TOTP approach in `app/tests/helpers`.
   - `context.setOffline(true)`; create 10 entries (mix of WASH station and school-fee receipt types) each with a small generated JPEG and consent filled; confirm the UI shows 10 queued.
   - Go online; wait until the outbox is empty; reload once mid-upload on entry 5 to exercise resume.
   - Assert via the test DB: exactly 10 new `pending` entries with distinct client UUIDs, 10 photos, 0 duplicates; re-trigger sync and assert still 10.
3. **AIRPLANE_TEST_SCRIPT.md** (for James): device prep (install PWA from https://srca.life/field, sign in, clear old test data), screen-recording on, airplane mode on, 10 entries with photos (receipt or station, **no faces of children**; prefer "no people" photos), reconnect, show sync, then Spencer shows all 10 in the review queue. Include: what to say on camera, where to store the video (team drive, **not git**), and how to clean up afterwards by **returning** test entries in the admin UI (never hand-edit the DB).
4. **Live vertical slice (401-7):** one entry on the phone → pending in queue → approve → Home number and map pin change. Capture: the URL, the UI screenshot, and a screenshot of the same row from the database taken by a human through an approved read-only path. Put the three images on the Wednesday FigJam (plan 10).
5. **Conflict demo:** two signed-in devices edit the same pending entry; show the side-by-side resolution once on video.
6. Fill `AIRPLANE_TEST_RESULTS.md`: date/time, device model + Android version, network, counts (created / in queue / duplicates), video link, perf table link.

## Tests
- The scripts are the tests. `offline10.js` runs green twice in a row on the local app + Neon test DB. `npm test` still green.
- Live runs are **manual** and create only `pending` rows, which do not change public numbers until approved.

## Acceptance criteria
- [ ] `PERF_RESULTS.md` shows < 1 MB and < 5 s for `/field` on the live site (and local), with method and date.
- [ ] Automated 10-entry offline test passes locally: 10/10, 0 duplicates.
- [ ] Recorded real-Android 10-entry run on srca.life: 10 in the queue, none lost, none duplicated.
- [ ] Vertical-slice URL + UI + DB screenshots exist for the Wednesday PNG.

## PR slices
Each slice is **one PR into `feature/app-scaffold`** (opened, not merged), on its own branch, one concern, **about 300 changed lines or fewer**, with no unrelated refactors, formatting-only diffs or drive-by cleanup. Rebase on `feature/app-scaffold` before opening. Tests run on the Neon test DB only.

**Slice 1 — Size + Slow-3G measurement script** · branch `plan04/s1-field-perf-script` · ~180 lines
- Goal: `tools/field-proof/perf.js` with its own `package.json`; first local results committed.
- Files: `tools/field-proof/package.json`, `tools/field-proof/perf.js`, `docs/field/PERF_RESULTS.md`
- Tests: Runs twice locally with stable byte counts; records preset values, date and SHA.
- Done when: Local `/field` numbers recorded against < 1 MB and < 5 s.

**Slice 2 — Automated 10-entry offline test** · branch `plan04/s2-offline10-script` · ~250 lines
- Goal: `offline10.js`: offline, 10 entries with photos, resume mid-upload, online, assert 10 pending / 0 duplicates in the test DB.
- Files: `tools/field-proof/offline10.js`, `docs/field/PERF_RESULTS.md` (append)
- Tests: Green twice in a row on local app + Neon test DB; refuses non-test URLs.
- Done when: 10/10 synced, 0 duplicates, recorded.

**Slice 3 — Real-phone test script + results template** · branch `plan04/s3-airplane-test-docs` · docs, ~150 lines
- Goal: `AIRPLANE_TEST_SCRIPT.md` for James and `AIRPLANE_TEST_RESULTS.md` with evidence slots.
- Files: `docs/field/AIRPLANE_TEST_SCRIPT.md`, `docs/field/AIRPLANE_TEST_RESULTS.md`
- Tests: Second person dry-runs the script on a laptop.
- Done when: Script is followable without the author.

**Slice 4 — Live results (after deploy; human run)** · branch `plan04/s4-live-field-results` · docs, ~60 lines
- Goal: Fill live perf numbers, airplane counts, video link (not in git) and vertical-slice screenshot references.
- Files: `docs/field/PERF_RESULTS.md`, `docs/field/AIRPLANE_TEST_RESULTS.md`
- Tests: Numbers match the recording; test entries returned via UI.
- Done when: Live evidence ready for Wednesday PNG and demo.

## Risks / conflicts
- **Blocked on the deploy** (separate worker) for every live step. Local scripts are not blocked.
- Stale service worker after a deploy can show old code; check `CACHE_VERSION` changes when field files change.
- MFA on the phone: set it up on the test field account before the demo day; never put the TOTP secret in the repo.
- Test entries on production stay pending, then get returned via the UI. Don't approve test photos that show people.
- No overlap with other plans' files (tools/ and docs/field/ are new).

## Out of scope
- Field app redesign or new entry types; native app; changing AWS; merging the PR stack.
