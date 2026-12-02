# Public Performance & Low-Bandwidth Report

**Date:** 2026-12-01  
**Branch / SHA context:** Measured on 2026-12-01 against a local build that combined the public slices of #82, #83 and #84 (off `main@c6eb576`). Those PRs are now merged to `main`, but this was not measured on `main` or on production (which runs `6fc6643`). **To re-measure after the next deploy.**  
**Rubric IDs:** `CL-D02`, `CL-D04`, `403-06`

---

## 1. Measurement Environment

- **Browser:** Headless `Chrome/158.0.8127.38` via `puppeteer-core` + Chrome DevTools Protocol (CDP).
- **Cache state:** Cold cache (`Network.setCacheDisabled: true`) on every run.
- **Network & CPU emulation:** Slow-3G (`400 kbps` download, `400 kbps` upload, `400 ms` RTT) + `4x` CPU throttling.
- **Viewport:** `360x800` mobile viewport.
- **Runs:** 3 cold-cache runs per route to capture variation.
- **Limitation:** Desktop Chrome emulation only; no physical Android device test was run.

---

## 2. Results (Cold-Cache Compressed Transfer & Slow-3G Timings)

Target: **< 1 MB** first-load transfer and **readable within 5 seconds** on Slow-3G.

| Route | Mode / Notes | Requests | Total Transfer (KB) | FCP (ms, 3 runs) | LCP (ms, 3 runs) | DCL (ms, 3 runs) | Load (ms, 3 runs) | H1 Readable < 5s |
|---|---|---|---|---|---|---|---|---|
| `/` | `auto` (default) | 8 | 78.2 KB | 1588 – 1664 | 1588 – 1664 | 1567 – 1638 | 2885 – 2950 | Yes (`~1.6 s`) |
| `/?lite=1` | `lite` (includes 303 redirect) | 8 | 78.2 KB | 2008 – 2040 | 2008 – 2040 | 1853 – 2004 | 3304 – 3333 | Yes (`~2.0 s`) |
| `/our-work/education` | `auto` | 9 | 81.7 KB | 1548 – 1796 | 1548 – 1796 | 1532 – 1765 | 2977 – 3080 | Yes (`~1.6 s`) |
| `/map` | `auto` (includes Leaflet CDN + OSM tiles) | 22 | 165.6 – 167.6 KB | 1864 – 1960 | 1864 – 1960 | 2908 – 3096 | 4781 – 5256 | Yes (`~1.9 s`) |
| `/contact` | `auto` | 10 | 85.0 KB | 1616 – 2076 | 1616 – 2076 | 1548 – 1952 | 3099 – 3542 | Yes (`~1.7 s`) |

### External Hosts Observed
- Core public pages (`/`, `/our-work/education`, `/contact`): local Express server + `fonts.googleapis.com` + `fonts.gstatic.com` (with `display=swap` so text renders immediately).
- `/map`: local Express server + Google Fonts + `cdnjs.cloudflare.com` (Leaflet 1.9.4) + `a/b/c.tile.openstreetmap.org` (OSM map tiles).

---

## 3. Observations & Target Assessment

1. **Under 1 MB target:** **PASS.** Core public pages transfer **78.2–85.0 KB** cold-cache compressed (under 9% of the 1 MB budget). Even `/map` with Leaflet and OpenStreetMap tiles transfers **165.6–167.6 KB** (~17% of budget).
2. **Readable within 5 seconds on Slow-3G:** **PASS.** First Contentful Paint and Largest Contentful Paint occur in **1.55–2.08 seconds** across all tested routes, with `<h1>` and body copy readable immediately. On `/map`, full tile `load` averaged ~4.98 s (4781–5256 ms), while the heading and accessible table structure were already painted at ~1.9 s.
3. **Click-to-load photos:** Map pin photos are not downloaded on initial page load; they load only when a visitor clicks `"Show photo"` on a consented pin.
