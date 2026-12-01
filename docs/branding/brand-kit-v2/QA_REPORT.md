# SR&C Brand Kit v2: QA report

QA pass on 30 Nov 2026. It covers the whole kit in `docs/branding/brand-kit-v2/`. The zip is `docs/branding/SRandC_Brand_Kit_v2.zip`, which leaves out `_decide/` and `_qa/`.

## TL;DR
- **Ready to hand off.** 0 broken links (345 local references checked). All 167 contrast-matrix cells and all 246 written ratios match a fresh recalculation. Every brief requirement is covered (see the table below).
- **Fixed 20+ issues:** 9 contrast numbers were rounded up or stale. Several logos were shown below the kit's own minimum size. Templates used the wrong Fraunces weight. One link would break inside the zip. Some grids left a single card alone on its row. Some pages used UK spelling. One photo rule said "darkest point" where it should say "lightest point".
- **Open item (not a defect):** the 16 px favicon is the full mark scaled down, so detail softens. Fixing it would mean changing the artwork, so it is left as is and noted in the README.

## Checks run and results

| # | Check | How | Result |
|---|---|---|---|
| 1 | Links: every `href`/`src`/`srcset`/CSS `url()` in all `.html`, `.css`, `.webmanifest` | Python `html.parser` script: resolves each relative path on disk, checks `#id` targets on the same page, cross-page `page.html#id` anchors, and SVG sprite `#id`s | **345 local refs, 0 broken.** 4 cross-page anchors OK. 7 root-absolute paths (`/favicon.ico`, `/css/tokens.css`, …) are on purpose: they are in `dev-kit/head-snippet.html` and `site.webmanifest` and point to the app's site root |
| 1b | External fonts | `curl` each Google Fonts URL | 10/10 return HTTP 200 |
| 2 | Contrast: matrix | Recomputed WCAG 2.x ratio for every `--bg/--fg` cell in `foundations/color.html`, plus its AA/AAA/Large/Fail label | 167/167 match. The kit truncates ratios (4.499 shows as 4.49, never 4.50), and the page says so |
| 2b | Contrast: every ratio written in prose, comments, tokens, MANIFEST | Found 246 `N.NN:1` mentions, then checked each against its named color pair | **9 wrong or inconsistent, all fixed** (see below). `foundations/scripts/build.mjs` regenerates the matrix and tokens.css with identical output |
| 3 | Visual: renders | Headless Chrome 1280×2400 → `_qa/`: `index.png`, `ui--components.png`, `foundations--typography.png`, `foundations--color.png`; templates at their real size: `tpl-og-image-1200x630`, `tpl-story-1080x1920`, `tpl-one-page-impact-sheet`, `tpl-deck-template`, `tpl-flyer-1color`, `tpl-email-signature`. The whole index was also rendered and checked section by section | Fixes below. Note: headless Chrome will not shrink a window below about 500 px, so a `--window-size=390` shot is cropped, not a true phone view. The true 390 px check used an iframe: `_qa/index-390-iframe.png`. It has no page-level horizontal scroll |
| 4 | Brief coverage | Checked each "Logo and branding" requirement against the files | All covered (table below) |
| 5 | Content rules | grep for numbers, currencies, children-as-hero, facts | Only the approved figures appear (977, 105 / 450+, 110, 65, Nov 2026). USD only. Template facts (2025, Solomon Bridge, Honiara, Nursery–Form 7, tank/toilet/shower/sink, café + farm pilots, nearly 1,000 islands, 5 business days) all trace to `SITE_CONTENT_INVENTORY.md` |
| 6 | v1 review fixes (Neon + Sol, ownership items left out) | grep + file checks | No download-blocking JS, no `claude.ai`/`/tmp`/internal path leaks. Focus ring is lagoon-text on light surfaces (5.36:1), not yellow. App icon tile is flag navy `#0B3A7E`. Reverse tints are documented as logo-only. Naming is SR&C / `srca` only in code. Field app loads 0 web fonts. Templates include an OG share image, header, app splash and a 1-color print sample |

## Fixes made

**Contrast numbers** (all now truncated to 2 decimals, matching the kit's stated rule):
- `foundations/color.html`: blue-400 on sand `2.34:1` → `2.33:1`.
- `assets/MANIFEST.md`: flag blue `7.28` → `7.27`, flag green `6.57` → `6.56`, yellow on navy `7.43` → `7.42`, leaf `5.32` → `5.31`, reverse sky `4.85` → `4.84`, reverse leaf `5.27` → `5.26`.
- `ui/components.html`: **danger button said white on red was 6.6:1; it is 6.53:1.** Blue 7.3 → 7.27, lagoon-text 5.4 → 5.36, green 6.6 → 6.56, navy 10.9 → 10.93, navy on yellow 7.4 → 7.42.
- `ui/components.css` and `templates/assets/templates.css`: comments changed from 1-decimal rounding (5.4, 7.3, 6.6, 6.2, 3.6, 4.8, 6.1, 10.9) to the exact truncated values.
- `guidelines/motif.html`: sun on white `1.5:1` → `1.47:1`. Sun on navy `7.4` → `7.42`.
- **Logic fix:** `foundations/color.html` and `guidelines/photo.html` said text over a photo must reach 4.5:1 at the *darkest* point. For white text, the worst case is the **lightest** point, so both now say that.

**Links and packaging**
- `foundations/typography.html` linked to `../_decide/specimens.html`, which the zip leaves out. The link is now plain text that says where the test lives.
- `assets/MANIFEST.md` pointed to `brand-guide-v1/kit/dev-kit/head-snippet.txt`, which is outside the kit. It now points to `../dev-kit/head-snippet.html`.
- `index.html` file tree and `README.md` zip command now use the real zip name `SRandC_Brand_Kit_v2.zip`.

**Logo minimum sizes** (the kit's own rule: full horizontal ≥ 280 px / 70 mm, full stacked ≥ 200 px / 50 mm, SR&C ≥ 96 px)
- Page headers on foundations, UI, icons and templates showed the full horizontal lockup at 105–210 px wide, too small to read. They now use the SR&C horizontal lockup at 48 px tall (100 px wide). Index and guidelines headers were raised from 34–36 px to 48 px.
- UI header component: the full horizontal logo at 44 px (144 px wide) became the SR&C horizontal logo at 48/46 px. The page explains why. The footer component now uses the full stacked white logo at 220 px. The "Website header logo (SVG)" download now matches.
- Index footer logo: 210 → 282 px wide.
- Print templates: impact sheet logo was 65 mm and letterhead logo was 68 mm. Both are now 72 mm. The business card is at 52 mm, which passes.
- Index "Four colorways" specimens were about 150 px wide. They are now on a 2-up grid at 240 px.
- The logo artwork itself was not touched.

**Type**
- Templates loaded Fraunces italic **500**; the rule is 600. Fixed in 7 template links and in `templates.css`.
- Kit pages that loaded only Montserrat 400;600 while their CSS used 500 and 700 (which faked bold) now load the `400..700` variable range, the same as the dev-kit snippet.
- `guidelines/guidelines.css` navy-deep `#082C60` → `#072A5C`, to match tokens.

**Layout and visual polish**
- Color page swatches: the token name no longer breaks off as a stray "--" plus a new line. Sand now spans the full row, so it no longer sits alone.
- Index: the rise-line examples (4), templates (4 per group) and name cards (4) each left one card alone on its row. They now use 4/2/1-column grids. Pillar ticks are bottom-aligned. The Say/Not word table no longer cuts off "victims". The mission quote is resized so it no longer sets one word per line. The sidebar is wider (248 → 272 px), so no item wraps. "2 px" no longer breaks across lines.
- Typography page: the alphabet samples no longer leave a single "9" or "z" on its own line.
- UI page: the mobile contents list no longer runs into itself. The header demo label said "Desktop ≥1080px" over a layout that shows below 1080 px. It now describes what is shown.
- Templates index: the logo now has clear space above the heading.
- Index hero: "9 colors from the flag" → "9 core colors built on the flag; every approved text pair passes WCAG AA". Ink, slate and sand are not flag colors.

**Spelling (the voice rule says US English):** colour → color, centre → center, organisation, visualisation, greyscale/greys, recolour. Changed across the HTML, CSS comments, tokens.json and MANIFEST. File names were already US.

**Rebuilt:** `node foundations/scripts/build.mjs` → `tokens.css` and color tables. `sh dev-kit/build.sh` → `dev-kit/brand.css`. Template previews in `templates/_renders/` were re-rendered for social (4), letterhead, impact sheet and deck.

## Brief coverage

| Brief requirement (WEBSITE_BRIEF_ARCHIVE "Logo and Branding") | Covered | Where |
|---|---|---|
| Full logo + compact icon, each in color, 1-color black, 1-color white | Yes | `assets/logo/{svg,pdf,png}/srca-logo-full-*`, `srca-logo-horizontal-*`, `srca-icon-*` in `-solomon-flag`, `-solomon-flag-reverse`, `-black`, `-white`. Also the SR&C lockups and app icons (23 lockups × 3 formats). `index.html#logo` (Four colorways), `assets/MANIFEST.md` |
| Legible at small sizes (app icon, favicon) | Yes, with a note | `assets/favicon/` (ico, svg, 16/32/48, apple-touch, android 192/512, maskable, webmanifest). `index.html#logo` minimum sizes + favicon row. `dev-kit/head-snippet.html`. Note: 16 px softens (artwork left unchanged; README) |
| Prints cleanly in 1 color on low-cost printers | Yes | `assets/logo/pdf/*-black.pdf` (outlined, single color). `index.html#one-color` rule (black under 25 mm). `templates/print/flyer-1color.html` |
| Color palette with accessible contrast | Yes | `foundations/color.html` (9 core colors, ramps, status, data-viz, 167-cell matrix, dark rules). `foundations/tokens.json` → `tokens.css`. `index.html#color` |
| Typography using free web fonts | Yes | `foundations/typography.html`, `index.html#type`: League Spartan 700, Fraunces italic 600 (quotes only), Montserrat 400–700, all SIL OFL on Google Fonts. Field app uses the system font (0 KB) |
| Guidance on photo style | Yes | `guidelines/photo.html`, `index.html#photo`: consent first, adults at work, no children as the main image, captions, EXIF/GPS removal, WebP size limits, scrims, no-photo fallbacks |
| Reflect the Solomon Islands respectfully | Yes | `guidelines/culture.html` (safe / ask first / never), `guidelines/motif.html` (rise line echoes the flag, never copies it), `index.html#culture`, `guidelines/voice.html` (Pijin only with staff approval) |
| Editable source + SVG, PNG, PDF exports | Yes | `assets/source/mark-master.svg` + `paths.json`. 23 lockups in SVG/PDF/PNG (+ 512/1024/2048 widths). Editable templates (HTML), `tokens.json`, `dev-kit/` |
| SR&C owns all rights | Stated | `index.html#files` "All rights to the brand belong to SR&C", `README.md` Ownership |
| (Task) Never invent facts; approved numbers only; USD; Grade 5–7; no children as hero; consent-first | Yes | `guidelines/voice.html` (numbers and money, plain words), `guidelines/photo.html`, all templates use "As of Nov 2026" with a source line |
| (Task) Rise-line motif and layout rules from spec v2 | Yes | `guidelines/motif.html`, `index.html#rise`, `foundations/spacing-grid.html`, `ui/components.html` |

## Reproduce
- Links: run the `html.parser` checker from this pass on `brand-kit-v2/`. It resolves relative paths, `#id`s, `srcset` and CSS `url()`. Expect 0 broken.
- Contrast: `node foundations/scripts/build.mjs` prints the full matrix (truncated to 2 decimals).
- Renders: `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --allow-file-access-from-files --window-size=1280,2400 --screenshot=_qa/<name>.png file://<abs path>`
- Zip, from `docs/branding/`: `rm -f SRandC_Brand_Kit_v2.zip && zip -r -X SRandC_Brand_Kit_v2.zip brand-kit-v2 -x 'brand-kit-v2/_decide/*' 'brand-kit-v2/_qa/*' '*.DS_Store'`
