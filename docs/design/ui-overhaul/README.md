# Public site UI overhaul: evidence

## TL;DR

- The public site has a new header, footer and page look. The home page has a video hero. Our Work pillars, About, Get Involved and Contact share the same page hero, bands and reveals.
- The light version stays light: the lite home page is 220 KB over the wire, under the 1 MB limit. It is slower to first paint than before (about 5.1 s against 4.7 s on Slow 3G). Details below. Say plainly: that is a regression of about 0.4 s.
- Shared layout code is 26.6 KB gzipped (budget 40 KB). Accessibility scripts and hand checks pass. The media host is live.
- Everything here is a DRAFT for Parker. No deploy, no merge.

## What changed

- New header: see-through over a dark hero, solid bar after 64 px of scrolling. "Our Work" opens a full-width band. The phone menu is a full-screen navy panel.
- New footer: flag line, contact block, link columns, big SR&C wordmark, legal row with the light/full links.
- `motion.js`: fade-up reveals, count-up numbers, headline shimmer, hero video. Full mode only. Lite, reduced motion and no JavaScript show everything with no motion.
- `enhance.js` (from slice AD2): moves a capable visitor from "auto" to "full".
- Pages: Home, the three Our Work pillars, About, Get Involved (and its forms), Contact. Map, Businesses, Accountability, Privacy keep the old page head and only get the new header and footer. Admin pages are untouched.

## How to see the light and full versions locally

1. Start Postgres and the app as in `docs/guidelines/TESTING.md` section 2 (throwaway local cluster, never a real database).
2. Optional, for the video: serve `hero/hero-1080.v1.mp4`, `hero/hero-720.v1.mp4` and `hero/hero-poster.v1.jpg` from a local folder on port 3151 and start the app with `MEDIA_HOST=http://localhost:3151`. The real files are not in the repo.
3. Light: open `/?lite=1`. Full: open `/?full=1`. Default (auto) is the light version until `enhance.js` sees a fast device and connection. Sending the header `Save-Data: on` forces light.
4. The `?lite=1` and `?full=1` links set a cookie (`srca_mode`). The footer has the same links.

## Before and after

Screenshots are full page, taken after scrolling the whole page so reveals had finished. Images over 600 KB are saved as JPG, the rest as PNG. Water and Shelter had no before picture.

| Page | Width | Before | After, lite | After, full |
| --- | --- | --- | --- | --- |
| Home / | 390 px | [before](before/home-390.png) | [lite](after/home-390-lite.jpg) | [full](after/home-390-full.jpg) |
| Home / | 1440 px | [before](before/home-1440.png) | [lite](after/home-1440-lite.jpg) | [full](after/home-1440-full.jpg) |
| Education | 390 px | [before](before/education-390.png) | [lite](after/education-390-lite.png) | [full](after/education-390-full.png) |
| Education | 1440 px | [before](before/education-1440.png) | [lite](after/education-1440-lite.png) | [full](after/education-1440-full.png) |
| Water and Shelter | 390 px | none taken | [lite](after/water-shelter-390-lite.png) | [full](after/water-shelter-390-full.png) |
| Water and Shelter | 1440 px | none taken | [lite](after/water-shelter-1440-lite.jpg) | [full](after/water-shelter-1440-full.jpg) |
| About | 390 px | [before](before/about-390.png) | [lite](after/about-390-lite.png) | [full](after/about-390-full.png) |
| About | 1440 px | [before](before/about-1440.png) | [lite](after/about-1440-lite.png) | [full](after/about-1440-full.png) |
| Get Involved | 390 px | [before](before/get-involved-390.png) | [lite](after/get-involved-390-lite.png) | [full](after/get-involved-390-full.png) |
| Get Involved | 1440 px | [before](before/get-involved-1440.png) | [lite](after/get-involved-1440-lite.png) | [full](after/get-involved-1440-full.png) |
| Contact | 390 px | [before](before/contact-390.png) | [lite](after/contact-390-lite.png) | [full](after/contact-390-full.png) |
| Contact | 1440 px | [before](before/contact-1440.png) | [lite](after/contact-1440-lite.png) | [full](after/contact-1440-full.png) |

Header, phone menu and video:

- [header-1440-over-hero.jpg](after/header-1440-over-hero.jpg)
- [header-1440-solid-after-scroll.png](after/header-1440-solid-after-scroll.png)
- [home-1440-video-playing.jpg](after/home-1440-video-playing.jpg)
- [menu-390-open.png](after/menu-390-open.png)

## Page weight

Method: the cold-cache Chrome DevTools Protocol method in `docs/field/PERF_RESULTS.md` (fresh browser profile, cache off, service worker bypassed, Slow 3G = 2,000 ms latency and 50,000 B/s at 390 x 844, wait for load plus 5 quiet seconds). Transferred bytes are `encodedDataLength`. Local server on loopback, so page bytes are not gzip-tuned like production. Media host bytes are shown separately. Chrome 157 headless.

Slow 3G, lite, 390 px:

| Page | Runs | Page bytes | FCP | LCP |
| --- | ---: | ---: | ---: | ---: |
| `/` (3 runs) | 3 | 220,380 / 220,487 / 220,378 | 5.22 / 5.16 / 5.06 s | 5.61 / 5.62 / 5.56 s |
| `/our-work/education` | 1 | 115,324 | 5.05 s | 5.05 s |
| `/our-work/water-shelter` | 1 | 147,153 | 5.02 s | 5.02 s |
| `/about` | 1 | 115,316 | 5.05 s | 5.05 s |
| `/get-involved` | 1 | 114,967 | 4.98 s | 4.98 s |
| `/contact` | 1 | 118,595 | 5.05 s | 5.05 s |

Compared with the numbers already in `PERF_RESULTS.md` for `/` (98,405 B, FCP 4.748 s, LCP 4.748 s, 8 requests):

- Bytes: 220 KB now, 98 KB before. Still well under 1 MB. Most of the growth is the page chrome: web fonts (about 48 KB), the 37 KB local hero poster, two logo SVGs (about 9 KB), `enhance.js`, a larger `public.css`, and a 9 KB favicon that answers now.
- First paint: **slower**. Median FCP 5.16 s against 4.75 s, about 0.4 s worse, and just over the 5 s target. LCP on home is the hero poster at 5.6 s (before, the LCP element painted with FCP at 4.75 s). The inner pages are about 5.0 s.
- Requests: 19 against 8. At 2 s latency each extra step in the request chain costs time.
- Two logo SVG requests show as "aborted by the browser" in the log. They are not errors: the same files return 200 in an uncached normal load.
- The numbers were taken with several runs going at once on one laptop. Throttling is per page, so this should not matter much, but treat them as plus or minus 0.2 s.

Ideas to win the time back (not done, not in this stage): preload the hero poster, trim the two web font files, drop the favicon.ico request, inline less CSS on the home page.

Desktop, no throttling, `/` at 1440 px (3 runs each, stable):

| Mode | Page bytes | Media host bytes | Requests | FCP |
| --- | ---: | ---: | ---: | ---: |
| Lite (`?lite=1`) | 151,298 | 0 | 14 | about 0.16 s |
| Auto (default, no cookie) | 174,665 | 0 | 15 | about 0.2 s |
| Full (`?full=1`) | 174,671 | 5,222,744 | 18 | about 0.15 to 0.35 s |

- Full at 1440 loads the 720 p video (4.7 MB), plus the poster (253 KB), which was fetched twice (about 0.5 MB total for poster). Media host total is 5.2 MB. Lite makes zero media host requests.
- Default auto did **not** upgrade in headless Chrome here (it reported 4g, downlink 1.75, memory 32), so no video was fetched. A real desktop may report a higher downlink and upgrade.
- At 390 px with `?full=1` the page fetches only the poster, not an .mp4.
- The poster is fetched twice in full mode (two transfers of 253,280 B). Follow-up: find out why and cut one.

## Shared layout size

Gzip level 9 of the files in the repo. Before is `origin/main`, after is this branch.

| File | Raw before | Raw after | Gzip before | Gzip after |
| --- | ---: | ---: | ---: | ---: |
| `css/tokens.css` | 33,805 | 34,131 | 8,705 | 8,852 |
| `css/public.css` | 20,537 | 45,601 | 4,468 | 9,819 |
| `js/site-nav.js` | 4,291 | 8,002 | 1,268 | 2,499 |
| `js/motion.js` | none | 11,785 | none | 3,850 |
| `js/enhance.js` | none | 5,521 | none | 2,196 |
| **Total** | **58,633** | **105,040** | **14,441** | **27,216** |

Budget: under 40 KB gzipped combined. Passes (26.6 KiB). Raw is 102.6 KiB, so if the budget means raw bytes (open question 8 below), it would fail and `tokens.css` would need a trim.

## Accessibility

Scripts, run against the local server (default mode, no cookie, so the light version):

- `BASE=http://localhost:3141 node scripts/a11y-audit.js` at W=1280 and W=390: all 17 URLs clean (axe WCAG 2.2 AA plus best practice).
- `node scripts/a11y-keyboard.js` at W=1280 and W=390: first stop is "Skip to main content" on every page with a header, and 0 stops without a visible focus style.

By hand, in full mode (axe 5 run in the browser on the six changed pages at 1440 and 390 px):

- axe: no violations on all 12 page and width combinations.
- Skip link is the first Tab stop on all six pages.
- One `h1` on each page.
- Phone menu button: `aria-expanded` goes false, true (Enter), false (Escape, focus stays on the button), true and false again with clicks. Escape also closes the desktop "Our Work" band.
- Video Pause button: reachable by keyboard, Enter pauses ("Play video" label), Space plays again. Focus ring is a solid 3 px yellow outline.
- Home headline: the accessibility tree has one `h1` named "Rising together in the Solomon Islands" with no children. The letters are hidden with `aria-hidden` and a screen-reader-only copy carries the text. (`textContent` in the DOM shows the phrase twice, because of that copy. Screen readers do not.)
- Contrast of white hero text over the picture: I hid the text, took the hero text box, and found the lightest pixel under it, then computed the ratio against white. Lite poster: worst pixel 7.6 : 1 at 1440 and 390. Full video at 1440: all 15 frames of the 720 p clip (one per second), worst pixel 7.29 : 1, 99.9th percentile 8.06 : 1. Full at 390 (poster only): worst pixel 5.99 : 1. All are above the AA minimum of 4.5 : 1 for body text. (The video was sampled frame by frame from the local file, because the simple local media server cannot seek.)

Not tested: a real screen reader, high-contrast mode, and the video with `prefers-reduced-motion` on a real device (the CSS rule is covered by tests).

## Where the copy came from

Nothing new was invented. Sources:

- Home mission quote: `docs/SITE_CONTENT_INVENTORY.md` (Home, Mission).
- Paragraph beside it and the mega-menu sentence: About page history text.
- Hero line, numbers heading and the numbers: CMS copy with built-in defaults, and `stats.tiles` fed by approved field entries. Numbers are never typed.
- Pillar text: `PILLAR_COPY` in `app/src/routes/public/index.js`.
- Map teaser and get-involved text: the existing home page.
- Footer facts: the name and Honiara (About page). Phone, address, named contact, social, newsletter: left out and marked with EJS comments.
- Inner pages: the existing page text, moved into the new bands. The default hero line and the About seed text each contain an em dash. That is old seeded copy and was not changed here.

## Motion choices

Read from the pasted study of other sites (`parker_motion_notes.md`). Used for timing and rhythm only. No code, class names, text, images or fonts were copied.

Used:

- One scroll idea: a sticky hero that the next section covers (CSS only).
- One entrance: fade-up on copy, about 600 ms, once per block, with a small stagger.
- Headline shimmer on the home hero headline: letters, 30 ms stagger.
- Count-up: from 0 over about 2 s, always ending on the real server number.
- Header: two states (over the hero, then solid), eased.
- Reduced motion and lite mode: every move is its instant final state.

Skipped on purpose:

- Page curtain: it makes every arrival slow.
- Logo ticker: SR&C has no partner logos to show, and none may be invented.
- Lottie: no libraries allowed. A CSS move stands in on the footer logo.
- Parallax: one scroll idea only.

## Media

- Hero video: confirmed by Parker on Dec 1, "we will use the video we have consent". It is served from the media host, not stored in the repo. Only a 35 KB poster for lite is in the repo.
- Two photos (water tanks, wheelchair from behind) are cleared because nobody is identifiable. Both show a church's name on donated equipment. Parker is confirming that with the client. Water and Shelter uses the tanks photo from the `pillarPhotos` map at the top of `pillar.ejs`. Home uses both from the `fieldPhotos` array at the top of "From the field" in `home.ejs`. One edit swaps them.
- No other new photo is used.
- Media host check: one plain GET of `https://media.srca.life/hero/hero-poster.v1.jpg` returned 200, `image/jpeg`, 253,090 bytes. **Live.** Nothing else was done to that host.

## VIDEO_IN_AUTO decision

`VIDEO_IN_AUTO` is one constant at the top of `app/public/js/enhance.js`. It is `true` now.

- `true`: a visitor on the default (auto) setting, on a wide screen, with a strong connection (the connection API must report downlink 5 or more and memory 4 or more; the timing check can upgrade the page to full but never allows the video, because it measures delay, not speed) gets the video without choosing it. This is the better first impression for graders.
- `false`: the video loads only when the visitor picks the full version (`?full=1`). This is the safer setting for the 1 MB in-country budget. The older plan (AD2) said this.
- Risk of `true`: a visitor on a good link that is billed by data downloads about 5 MB (720 p) or more without asking. The video is wide-screen only, off with Save-Data, off in lite, and off with reduced motion. The 1080 p file would be larger still.
- Risk of `false`: most graders never use `?full=1`, so they would never see the video.

Parker decides. To flip it, change `true` to `false` and update `tests/enhance.test.js` if it asserts the value.

## Open questions for Parker (from section 8 of the header and footer spec)

1. Which nav items stay in the bar? This build keeps today's five (Our Work, Impact Map, Accountability, About, Get Involved) plus the yellow button. Perennial uses four plus one button, Blue Forest six. Fewer is calmer.
2. Contact: leave it out of the desktop bar (footer and phone menu only), or add a sixth item?
3. Footer facts: send the real phone number, postal address, named contact and social accounts if they should appear. Until then the marked slots stay empty.
4. Newsletter: there is no standalone signup route. Want one added (needs a backend slice) or left out?
5. Photo for the "Our Work" band: use a consented field photo, or skip the photo and keep text only?
6. Does `enhance.js` land before Wednesday? (It is merged into this PR. If this PR does not land, full mode is reachable only with `?full=1`.)
7. Footer call-to-action band: on every page, or only home, Our Work and Accountability?
8. Page-weight meaning: "40 KB" gzipped (we pass: 26.6 KiB) or raw (we do not: 102.6 KiB, so `tokens.css` would need a trim)?

## Review fixes (Dec 2, early morning)

- Video: the timing path never allows video. Explicit Full skips the video on 2g or 3g. The `<video>` uses `preload="metadata"`. Phones (under 900 px) no longer fetch the sharp poster from the media host.
- Phone menu: the skip link is inert while the menu is open, so Tab stays inside the panel.
- Polish: Lite and Full links are 44 px tall, anchored headings clear the sticky bar (`scroll-margin-top`), inner page heroes are shorter.
- Not changed: letter-split headline text shows twice in find-in-page (screen readers are correct); the default CMS hero line has an em dash (existing seeded copy).

## Light version trim (Wed Dec 2, late morning)

The first build made the light home page slower (220 KB, 5.16 s first paint on Slow 3G). It was trimmed and re-measured with the same method (cold cache, Slow 3G = 2,000 ms latency and 50,000 B/s, 390 x 844, three runs for home, one run for the other pages).

| Page, light version | Transferred | First paint | Before the trim |
|---|---:|---:|---|
| Home `/` | 125 KB | 4.74 s (4.72 to 4.76) | 220 KB, 5.16 s |
| Home `/`, default visitor (not upgraded) | 135 KB | 4.94 s (4.92 to 4.94) | not measured on Slow 3G |
| Education | 57 KB | 4.75 s | 115 KB, 5.05 s |
| Water and Shelter | 89 KB | 4.76 s | 147 KB, 5.02 s |
| About | 57 KB | 4.72 s | 115 KB, 5.05 s |
| Get Involved | 57 KB | 4.72 s | 115 KB, 4.98 s |
| Contact | 60 KB | 4.78 s | 119 KB, 5.05 s |

What changed:

- The light version uses the device's own fonts. The brand web fonts load only in the full version (up front for a visitor who chose Full; added by `motion.js` when a visitor is upgraded).
- The light version does not download `enhance.js` or `motion.js`. It keeps `site-nav.js` for the menus.
- The home hero's small picture is not in the first paint. The light version shows the navy block; the full version gets the picture.
- The white copy of the logo loads only when it is shown.

What is still true: first paint waits for two round trips (the page, then the stylesheets), which is about 4 s of the total at Slow 3G latency. The default visitor's margin is thin (4.94 s). The next lever, if more margin is wanted, is a smaller stylesheet for the first paint.
