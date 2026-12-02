# Field PWA Reliability Report

**TL;DR:** Baseline audit against `main` (`6043300`) reproduced 9 client/server reliability gaps in `app/field-app/` and `app/src/routes/api/field.js`. Four focused PRs fix retry scheduling, atomic multi-store IndexedDB saves, concurrent-edit protection, shared-phone account isolation, cross-entry `photo_uuid` ownership checks, compression fallback, and safe service-worker updates. All automated Node + headless Chrome checks pass in a local disposable test environment; physical Android hardware acceptance remains **PENDING**.

---

## 1. Environment & Baseline

- **Reviewed commit:** `main` (`6043300`, Dec 1, 2026)
- **Test environment:** Windows 11, Node `v24.19.0`, local PostgreSQL 18 (`127.0.0.1:54339/srca_test`), `PHOTO_STORAGE=db` (direct upload) + stubbed S3 transport for S3-mode tests, headless Google Chrome CDP (`360x740`, DPR 2).
- **Baseline server tests:** `90/96` pass on Windows (all 6 baseline failures are POSIX bash/executable-bit checks in `predeploy-hook.test.js` and `secrets.test.js` on Windows NTFS).

## 2. Reproduced Baseline Findings & Fixes

| # | Baseline Finding | Impact | Fix & PR |
|---|---|---|---|
| 1 | `fetchMe()` transient failure never set `next_try_at` (`sync.js`) | Auto-sync stalled until manual tap | Track `fetchMeFailures` / `nextFetchMeRetryAt` and schedule bounded retry (`fix/field-retry-status`) |
| 2 | `scheduleRetry()` ignored elapsed `next_try_at <= Date.now()` | Items stranded after tab suspension | Clamp elapsed deadlines to `>= 1500 ms` (`fix/field-retry-status`) |
| 3 | `sendPhotos()` retried `p.status === 'error'` forever; `error` badge rendered as `Saved on phone`; S3/direct `403` treated as permanent | Infinite retry of rejected photos; hidden errors; expired signed URLs failed permanently | Skip `error` photos in auto-sync, add `photos_waiting` / `Needs attention` / `locked` badges, add explicit `Retry` button, treat S3/direct `403` as retryable, honor `429` `Retry-After` (`fix/field-retry-status`) |
| 4 | `app.js` saved entry and photos in separate IndexedDB transactions | `QuotaExceededError` or kill left partial entry without photos | Single atomic `saveEntryWithPhotos()` multi-store transaction + `recoverStuckStates()` on startup (`fix/field-durable-saves-isolation`) |
| 5 | `sendEntry` / `pullStatuses` overwrote whole entry objects after `await fetch`; single-tab `state.running` | Editing during sync lost newer local edits; two tabs could race | `local_revision` + `updateIfRevision()` check + `navigator.locks` / `meta` lease lock (`fix/field-durable-saves-isolation`) |
| 6 | `showList`, `showForm`, `pendingSummary` exposed all users' entries; offline Sign Out kept `meta.me` | Shared-phone privacy leak + wrong-owner entry creation | Scope UI/counts to `me.id` (non-sensitive other-user count only), block cross-user form open, clear `meta.me` on sign-out (`fix/field-durable-saves-isolation`) |
| 7 | `photos.findPhoto(photoUuid)` did not verify `entry_id` | Cross-entry `photo_uuid` collision could return `mode: 'done'` | Enforce `existing.entry_id === pre.id` (`409` on mismatch) in `field.js` and `services/photos.js` (`fix/field-photo-ownership-compression`) |
| 8 | `compressPhoto()` stopped at 1280px `0.45` even if `> 300 KB`; missing `finally` canvas cleanup | High-detail photos could exceed server limit or leak WebView memory | Step down to `960px` / `720px` when `> 300 KB`, enforce `1.4 MB` hard cap, release canvas/`ImageBitmap` in `finally` (`fix/field-photo-ownership-compression`) |
| 9 | `sw.js` called `skipWaiting()` unconditionally in `install` and cached `/field/login` | Mid-edit SW activation risk; stale CSRF token in offline `/field/login` cache | Bump to `srca-field-v4` (`main` already used v3), remove unconditional `skipWaiting()` so new service worker activates after all tabs close, return static `503` offline notice for `/field/login` (`fix/field-sw-perf`) |

## 3. Verification Matrix

| Scenario | Status | Evidence |
|---|---|---|
| 10 entries + 10 photos saved offline, persist across reload, auto-sync on reconnect (0 duplicates) | **Pass (Headless Chrome + local Postgres)** | Chrome CDP E2E run: 10/10 persisted after offline reload, 10/10 synced on `online` event, DB counts `entries: 10, photos: 10` |
| Failure during `/me` schedules bounded retry | **Pass (Automated)** | `app/tests/field-client-sync.test.js` |
| `429` `Retry-After` sets the next try (and the timer); `5xx` on `/me` and elapsed deadlines schedule a bounded retry, not a tight loop | **Pass (Automated)** | `app/tests/field-client-sync.test.js` (timeout recovery and full `5xx` → success are not covered by an automated test) |
| Permanent `400` photo error is not retried automatically; explicit `Retry` recovers | **Pass (Automated)** | `app/tests/field-client-sync.test.js` |
| Interrupted S3 `403` (expired signed URL) retries with fresh presign; blob kept until complete | **Pass (Automated, stubbed S3)** | `app/tests/field-client-sync.test.js` |
| Cross-entry / cross-user `photo_uuid` reuse rejected (`409`) | **Pass (Automated, real Postgres)** | `app/tests/field-sync.test.js` |
| `423 Locked` shows the approved server copy, keeps the unapplied edit in `unapplied_data`, and shows a locked state | **Pass (Automated)** | `app/tests/field-client-sync.test.js` |
| `QuotaExceededError` rolls back entry + photos atomically | **Pass (Automated)** | `app/tests/field-client-sync.test.js` |
| Reload during `syncing`/`uploading` recovers without losing blobs or consent | **Pass (Automated)** | `app/tests/field-client-sync.test.js` |
| Concurrent edit during in-flight `POST` preserves `dirty: true` and newer notes | **Pass (Automated)** | `app/tests/field-client-sync.test.js` |
| Shared-phone isolation: `pendingSummary` counts and bytes per user; server refuses `wrong_user` sends | **Pass (Automated)** | `app/tests/field-client-sync.test.js`, `app/tests/field-sync.test.js` (list, form and sign-out screens are checked by hand only) |
| Real Android phone physical airplane-mode test (`CL-D11`) | **PENDING** | See `docs/field/ANDROID_ACCEPTANCE_TEST.md` |

## 4. Genuine Platform Limitations

- **Closed-app background sync:** Android/iOS browsers stop web workers and page scripts when the user force-closes the PWA. The Background Sync event in `sw.js` only wakes open windows; if the app is closed, queued entries sync automatically the next time the app opens online.
- **Real S3 & real Android hardware:** S3 upload stages were verified via stubbed transport in `field-client-sync.test.js`; live S3 presign + physical Android verification must be completed on the integrated deployment.
