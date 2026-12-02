# Field PWA Performance Report (`CL-D02`, `CL-D04`)

**TL;DR:** Both `/field/` and `/field/login` stay well under the **1,000,000 B (1 MB)** first-load transfer ceiling (~40.5 KB for `/field/`, ~5.6 KB for `/field/login`). On standard Chrome DevTools **Slow 3G** (`400 ms` RTT, `50,000 B/s` down/up), `/field/`, `/field`, and `/field/login` reach **first contentful paint (FCP)** within 5 seconds (median `2.32 s`, `2.20 s`, `1.46 s`). This is FCP under that one profile, measured on desktop headless Chrome. It is **not** yet full `CL-D04` evidence: there is no LCP/trace from a real phone, and under the repo's `2,000 ms` RTT stress profile (`docs/field/PERF_RESULTS.md`) both field pages still take more than 5 s. With `<link rel="modulepreload">` added, that stress profile's `/field/` **load-event** time fell from 8,994 ms to 7,298 ms (FCP: 6,220 → 5,380 ms). Preloading is the main change, but this was not an isolated A/B test.

---

## 1. Measurement Protocol

- **Commit / Branch:** `fix/field-sw-perf` (`cb21dcd`, based on `main` `6043300`)
- **Environment:** Local Express server (`127.0.0.1:3098`) backed by local PostgreSQL 18 (`srca_test`), Windows 11
- **Browser:** Headless Google Chrome via CDP, `360 x 740` mobile viewport, DPR `2`, no CPU throttling
- **Cold-load conditions:** Fresh `--user-data-dir` per run, `Network.setCacheDisabled(true)`, `Network.setBypassServiceWorker(true)`
- **Readability definition:** `first-contentful-paint` (FCP) AND DOM verification that `<h1>` text (`SR&C Field` or `Field sign in`) and primary interactive controls (`#sync-btn` or `form button[type=submit]`) are present.

## 2. Cold-Load Results — Standard Slow 3G (`400 ms` RTT, `50,000 B/s`)

Three comparable cold runs per route:

| Route | Run 1 | Run 2 | Run 3 | Median | Worst | Transferred Bytes | < 1 MB | < 5 s |
|---|---|---|---|---|---|---|---|---|
| `/field/` | 2,264 ms (load 2,580 ms) | 2,316 ms (load 2,464 ms) | 3,664 ms (load 3,912 ms) | **2,316 ms** | 3,664 ms | **40,510 B** | **Pass** | **Pass** |
| `/field` | 2,200 ms (load 2,516 ms) | 2,204 ms (load 2,518 ms) | 3,268 ms (load 3,566 ms) | **2,204 ms** | 3,268 ms | **40,510 B** | **Pass** | **Pass** |
| `/field/login` | 1,404 ms (load 1,387 ms) | 2,512 ms (load 2,497 ms) | 1,464 ms (load 1,428 ms) | **1,464 ms** | 2,512 ms | **5,635 B** | **Pass** | **Pass** |

## 3. Extreme-Latency Stress Comparison (`2,000 ms` RTT, `50,000 B/s`)

Matching the `2,000 ms` RTT profile from `docs/field/PERF_RESULTS.md`:

| Route | Baseline Median FCP (load) | Post-Fix (`modulepreload`) Median FCP (load) | Transferred Bytes | Decoded Size |
|---|---|---|---|---|
| `/field/` | 6,220 ms (8,994 ms) | **5,380 ms (7,298 ms)** | 40,510 B (run 1 incl. SW precache: 225,333 B) | 76,070 B |
| `/field` | 9,728 ms (12,927 ms) | **6,164 ms (8,103 ms)** | 40,510 B | 76,070 B |
| `/field/login` | 4,780 ms (4,783 ms) | **3,012 ms (2,998 ms)** | 5,635 B | 6,683 B |

> **Note:** On `/field/` with `2,000 ms` RTT, Run 1 captured background Service Worker precache fetches (`225,333 B` total) while Runs 2–3 captured pure page-load transfers (`40,510 B`). Both are under 25% of the 1,000,000 B ceiling.

## 4. Warm Online & Warm Offline Reopen (`/field/`)

Measured in headless Chrome after Service Worker `srca-field-v4` activation:

- **Warm online reopen:** `loadEventEnd = 23 ms`, `h1 = "SR&C Field"`
- **Warm offline reopen (`offline: true`):** `h1 = "SR&C Field"`, offline banner rendered (`"You are offline. Keep working — entries are saved on this phone."`)

## 5. Pending Physical-Device Evidence

- **Real Android Slow-3G / DevTools Network-tab screenshots:** **PENDING** (to be captured by James/Parker against the approved test deployment).
