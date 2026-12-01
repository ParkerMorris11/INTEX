# One site, two speeds: full for donors, lite for the Solomon Islands

**TL;DR**
- **One Express app and one codebase, two experiences.** Every page is built **lite first**: real HTML, compressed photos, under 1 MB. The **full** layer (cinematic video hero, high-res photos, motion) is added on top **only** when the visitor's connection and location can handle it.
- **Who gets what:** field staff (`/field`) always get lite. Visitors in the Solomon Islands, anyone on Data Saver or slow 3G, and anyone who taps "Lite version" get lite. Donors in the US or Australia on good internet get the full cinematic site.
- **Hosting stays cheap and simple:** Beanstalk (required) serves the pages, **S3 + CloudFront** serve the heavy media (the video never touches the app servers), and CloudFront tells the app which country the visitor is in. At SR&C's traffic this adds about **$0–5 a month** (estimate).

## Why the 1 MB rule doesn't apply to everyone
The brief: "Any page or screen **used in the Solomon Islands** stays under 1 MB on first load… No feature **used in-country** depends on video." That rule protects field staff and local visitors on costly, slow data. US and Australian donors and funders have full broadband, so they can get a richer experience, as long as in-country visitors never pay for it.

## How the app decides (in order)
| # | Signal | Where it's read | Result |
|---|---|---|---|
| 1 | `/field/*` | Server route | **Always lite** (system fonts, <300 KB, offline PWA) |
| 2 | Visitor chose a mode (`?lite=1` or the footer toggle → cookie `srca_mode`) | Server + browser | Their choice wins, and it's remembered |
| 3 | `CloudFront-Viewer-Country: SB` (Solomon Islands) | Server (Express reads the header CloudFront adds) | Lite by default |
| 4 | `Save-Data: on` header (Data Saver on Android/Chrome) | Server | Lite |
| 5 | `navigator.connection` (`saveData`, `effectiveType` 2g/3g, `downlink` < 2 Mbps), `prefers-reduced-motion`, `prefers-reduced-data`, low `deviceMemory` | Browser JS | Stay lite |
| 6 | Otherwise | Browser JS after `load` | **Upgrade to full**: swap in the video hero and high-res images |

Key rule: **the first load is always the lite page.** The full layer loads **after** the page is usable, so no visitor ever waits on the video to read the content, and in-country visitors never download it.

## What's different between the two modes
| Piece | Lite (≤1 MB, default in-country) | Full (donors on broadband) |
|---|---|---|
| Hero | One compressed photo (WebP ~120 KB) with a slow CSS pan/zoom ("Ken Burns"), 0 KB extra | Muted 8–12 s cinematic loop (MP4/WebM, ~1.5–3 MB) from CloudFront, with the photo as poster |
| Photos | 1200 px WebP (~120 KB), lazy-loaded | 2000 px WebP/AVIF via `srcset`, lazy-loaded |
| Fonts | Fraunces + Montserrat, subset, `font-display: swap` (~50 KB), or system fonts on Save-Data | Same |
| Motion | None or minimal | Scroll reveals, counters (server-rendered numbers first) |
| Map | Static list + small Leaflet map on tap | Full Leaflet map with photo pop-ups |
| Everything else | Same HTML, same data, same live numbers, same forms | Same |

There's one set of EJS templates. The full layer is a few `data-full-src` attributes plus a ~3 KB `enhance.js`. **No duplicate site to maintain** (good for handoff: SR&C has no developer).

## AWS setup (keeps IS 404 intact)
```
Visitor ──HTTPS──► CloudFront (srca.life) ──► ALB ──► Beanstalk (Express, 2 AZs) ──► RDS (private)
                        │
                        └── /media/* ──► S3 bucket (video, large photos), cached at the edge
```
- **Beanstalk + ALB + RDS + Secrets Manager**: unchanged; this is what IS 404 grades.
- **S3 media bucket + CloudFront**: serves the video and large images, cached worldwide, so app servers stay small and cheap. CloudFront also adds the `CloudFront-Viewer-Country` header the app uses for rule #3.
- **Simpler fallback** if time is short: skip CloudFront and serve media straight from S3 (or the app's `public/`), and drop rule #3. The browser signals (#4–5) and the toggle still make the split work.
- **Cost (estimate, verify in the AWS Pricing Calculator):** CloudFront's always-free tier covers 1 TB/month of transfer, and S3 storage for a few hundred MB of media is cents. The extra cost is about **$0–5/month** on top of the base estimate.

## Pitch line
"**Same site, two speeds.** A donor in Utah sees the cinematic story. A field officer in Malaita on prepaid data gets the same facts in under 1 MB. We built it once, so SR&C maintains one site."

## Owners and order
1. **Parker:** `enhance.js` + mode middleware (Save-Data, country header, cookie, `?lite=1`) + footer toggle (~2 h, after the UI build resumes).
2. **Liam:** hero poster + photo `srcset` sizes; Ken Burns CSS.
3. **Spencer:** S3 media bucket (+ CloudFront if time) after Beanstalk is live.
4. **Content:** ask Devin for 10–30 s of real drone or phone footage (or use a licensed clip, labeled). Until then the full mode uses the Ken Burns photo hero too.
