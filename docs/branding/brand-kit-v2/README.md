# SR&C Brand Kit v2

> **SUPERSEDED (history only).** This is the older flag-color kit from Nov 30. The current brand package is [`/brand/`](../../../brand/README.md) (kit v3), and the live app takes its colors from `app/public/css/tokens.css`. **Do not copy `dev-kit/brand.css` over `tokens.css`**, even though the steps below say to. See [`../README.md`](../README.md).

The brand kit for **Solomon Rise & Care Association (SR&C)**: logo files, colors, fonts, words, photos, templates and the code the website uses. Version 2, November 2026.

## TL;DR
- **Open `index.html`.** It is the whole guide on one page, with links to every detail page and every file.
- **Logos are in `assets/logo/`** in SVG (web), PDF (print) and PNG (Word, slides, social). Use them as they are. Never redraw or recolor them.
- **Developers:** `dev-kit/brand.css` is one file with tokens, base type and components. It replaces `app/public/css/tokens.css` after one rename step (below).

## What's inside

```
brand-kit-v2/
├─ index.html            The brand guide (start here)
├─ README.md             This file
├─ assets/
│  ├─ logo/svg/          23 lockups, vector, for the web and design apps
│  ├─ logo/pdf/          23 lockups, vector, for print shops and Word
│  ├─ logo/png/          23 lockups (transparent) + 512w/ 1024w/ 2048w/ sizes
│  ├─ favicon/           favicon.ico/.svg, 16/32/48 px, Apple + Android icons, site.webmanifest
│  ├─ source/            mark-master.svg (editable master) + paths.json
│  └─ MANIFEST.md        Every file, its size and what it is for
├─ foundations/          color.html, typography.html, spacing-grid.html
│                        tokens.json (source of truth) -> tokens.css (generated)
├─ ui/                   components.html + components.css (16 components)
├─ icons/                24 line icons (SVG), sprite.svg, preview page
├─ guidelines/           voice.html, photo.html, culture.html, motif.html (rise line)
├─ templates/            12 templates (social, print, email, slides, field app) + _renders/ previews
└─ dev-kit/
   ├─ brand.css          tokens + base typography + components, one file (generated)
   ├─ base.css           source for part 2 of brand.css (app bridge + base type)
   ├─ build.sh           rebuilds brand.css
   └─ head-snippet.html  fonts, favicons, manifest and theme-color tags
```

`_decide/` (font test) and `_qa/` (screenshots) are working files. Leave them out of the zip.

## How to use it

| You are… | Do this |
|---|---|
| Making a flyer, post or slide | Open `templates/index.html`, pick a template, change the words in [brackets], save as image or PDF. |
| Sending the logo to a printer | Send the PDF from `assets/logo/pdf/`. Use `-black` for 1-color jobs and anything under 25 mm. |
| Putting the logo in Word or Google Docs | Use a PNG from `assets/logo/png/1024w/`. |
| Writing copy | Read `guidelines/voice.html`. Grade 5–7 English. Numbers only with "As of Nov 2026". |
| Choosing a photo | Read `guidelines/photo.html`. Consent on file first. No children as the main image. |
| Building pages | Follow the developer steps below. |

**Fonts (decision C):** League Spartan 700 for headings, big numbers and any typed "SR&C". Fraunces italic 600 for the mission and story pull quotes only. Montserrat 400/600 for everything else. The field app uses the phone's system font. All three are free under the SIL Open Font License.

## Developers: swap into the app

The app currently loads `app/public/css/tokens.css` (v1 names). `dev-kit/brand.css` replaces it. It keeps the old names working through a small bridge, with **one clash**: in v1 `--space-4` meant 24 px; in v2 `--space-4` is 4 px.

1. **Copy the favicons** from `assets/favicon/` into `app/public/` (site root), and the logos you need into `app/public/img/brand/`.
2. **Rename the old spacing names** in the app's CSS and views (one pass, from the repo root):
   ```sh
   grep -rlE -- '--space-[1-6]\b|outline: *var\(--focus\)' app/public/css app/src/views \
     | grep -v 'tokens.css' \
     | xargs perl -pi -e 's/--space-4(?![0-9])/--space-24/g; s/--space-1(?![0-9])/--space-4/g; s/--space-2(?![0-9])/--space-8/g; s/--space-3(?![0-9])/--space-16/g; s/--space-5(?![0-9])/--space-40/g; s/--space-6(?![0-9])/--space-64/g; s/outline:\s*var\(--focus\)/outline: var(--focus-ring)/g'
   ```
   The order matters (4 first) and is already right. The last rule moves focus outlines to the v2 ring.
3. **Replace the tokens file:** `cp docs/branding/brand-kit-v2/dev-kit/brand.css app/public/css/tokens.css`
4. **Update the `<head>`** in `app/src/views/layouts/public-top.ejs` and `admin-top.ejs` with part A of `dev-kit/head-snippet.html` (it adds the Fraunces italic and the favicons). Field pages use part B only (no web fonts) and `<body class="field-app">`.
5. **Check:** focus rings (lagoon on light, sun yellow inside `.on-dark`), the header and the stat band at 360 px and 1280 px.

Things that change on purpose when you swap: `--mist` becomes the pale lagoon `#EAF4F9`, `--ink` becomes `#16202A`, `--radius` drops from 10 px to 4 px (v2: no rounded content cards), and `--line` maps to the warm `--rule`. Input borders should use `--border-strong` (3.65:1).

## Rebuilding after a token change

1. Edit `foundations/tokens.json`.
2. `node foundations/scripts/build.mjs` (writes `tokens.css` and updates the color page tables).
3. `sh dev-kit/build.sh` (writes `dev-kit/brand.css` from tokens.css + base.css + ui/components.css).

`index.html` loads `dev-kit/brand.css`, so the guide always shows the live tokens.

## Making the download zip

From `docs/branding/`:

```sh
rm -f SRandC_Brand_Kit_v2.zip && zip -r -X SRandC_Brand_Kit_v2.zip brand-kit-v2 -x 'brand-kit-v2/_decide/*' 'brand-kit-v2/_qa/*' '*.DS_Store'
```

## Ownership

Solomon Rise & Care Association owns all rights to the logo family, icon set, rise-line motif, templates and this guide, and may use, change, print and license them anywhere with no fee or credit line. The fonts are free under the SIL Open Font License; if you share the font files themselves, keep their license file with them.

## Before launch: open items

- **SR&C to confirm:** permission to publish the Nov 2026 numbers and their labels, the tagline candidates in `guidelines/voice.html`, the brand contact (shown as "[SR&C will add this]"), and sign-off on the rise line and any culturally inspired graphics (`guidelines/culture.html`).
- **Known limit:** `favicon-16.png` is the full mark scaled down, so fine detail softens at 16 px. A simpler 16 px cut would change the artwork, so it is left as is.
- **On purpose:** templates draw the rise cut at a fixed 64 px because each template is a fixed-size artboard; the website uses `--rise-edge` (4vw).

The QA pass (links, contrast, renders, brief coverage) is in `QA_REPORT.md`.
