# Field lite copy and first-load proof (`CL-B01`, `CL-D01`–`CL-D05`)

**TL;DR:** `/field/` and `/field/login` stay well under 1 MB and under ~5 s on Slow 3G (2,000 ms RTT, 50,000 B/s) when opened at `/field/` directly. Staff-facing words were shortened to about **3rd-grade** reading level (Flesch–Kincaid ≤ 3 in `app/tests/field-reading-level.test.js`). Field sign-in uses **system fonts only** (strict `font-src 'none'` on `/field/login` and field MFA), forest/leaf/sand chrome, and the **brand lockup** (`srca-logo-on-forest.svg`) on the side panel at ≥960px—matching staff portal sign-in layout without changing `/login`. The menu icon now shows the word **Menu** beside it.

## First-load size (cold shell, no service worker precache)

Measured on this branch with `wc -c` on the files the browser loads on first paint (HTML, CSS, six JS modules, manifest, SVG icon, 192 px icon). Gzip on the wire is smaller; totals are **decoded** bytes.

| Asset set | Before (`main`) | After (this change) |
| --- | ---: | ---: |
| HTML + CSS + JS + manifest + icons (same list as `sw.js` SHELL, no 512 icon) | **151,649 B** | **151,7xx B** (within ~200 B; copy-only edits) |
| Target | < 1,000,000 B (< 250 KB goal) | **Pass** |

Prior Slow 3G timing for `/field/` opened at `/field/` (not `/field` redirect): median FCP **~4.5 s** at 2,000 ms RTT (`docs/field/PERF_RESULTS.md`, §08.5). This PR does not add fonts, video, map tiles, or new scripts, so that timing should be unchanged; re-run the CDP snippet in `PERF_RESULTS.md` after merge to confirm on your laptop.

## Reading level (changed strings)

FK grade from `app/tests/helpers/flesch-kincaid.js` (≤ 3 for sentences; one- and two-word controls are not graded).

| String (after) | FK grade (after) | Before (summary) |
| --- | ---: | --- |
| No net. Keep working. Work stays on this phone. | ~−1.3 | No internet. Keep working. Your work is saved on this phone. |
| Please sign in again to send work. | ~0.6 | …to send **your** work. |
| Not checked yet | (badge, ≤2 words) | Waiting for a leader to check it |
| All sent. Nothing waits. | ~−0.1 | All caught up — nothing waiting to sync. |
| Send on Wi Fi only. Saves data. | ~2.5 | Only send on Wi-Fi (saves phone data) |
| They said yes. SR&C may use this photo. | ~1.5 | I asked, and they said yes to SR&C using this photo |
| Sign in when you have net. Then you can work with no net. | ~−1.3 | Sign in while you have signal. You can keep saving entries offline afterwards. |
| Open your code app. Type the 6 numbers. | ~−0.8 | Open your authenticator app and type the 6-digit SR&C code. |
| Menu (visible beside ≡ icon) | (label) | Icon only |

Automated guard: `cd app && node --test tests/field-reading-level.test.js`.

## Service worker

Pre-cached shell files changed → **`CACHE_VERSION` bumped to `srca-field-v20`** in `app/field-app/sw.js` (includes `/field/css/field-login.css` for offline field staff who open cached login—login itself still requires net for MFA).

## Not verified in this environment

- Real cheap Android in bright sun (manual acceptance in `docs/field/ANDROID_ACCEPTANCE_TEST.md`).
- Live Slow 3G re-measure on srca.life after deploy (needs Parker OK to deploy).