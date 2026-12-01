# SR&C brand kit v2: assets manifest

Folder: `docs/branding/brand-kit-v2/assets/`. Built 2026-11-30 from `brand-guide-v1/kit/`.

## TL;DR
- **The whole v1 logo set is copied byte-for-byte, with the artwork unchanged:** 23 lockups in SVG, PNG and PDF, plus favicons and the editable source.
- **No required variant was missing, so nothing new was recolored.** Every lockup ships in color, color-reverse, 1-color black and 1-color white. The lockups are full stacked, full horizontal, icon, SR&C stacked and SR&C horizontal.
- **One fix (fill swap only, no path edits):** the `srca-app-icon-white-on-navy` tile used off-palette `#1F4E79`. It now uses Flag Navy `#0B3A7E`, and its SVG, PNG and PDF are re-exported.
- **New:** transparent PNGs at **512, 1024 and 2048 px wide** for all 23 lockups (69 files).
- **Size flag:** the 8 full-name SVGs (`srca-logo-full-*`, `srca-logo-horizontal-*`) are **50.3 KB**, just over the 50 KB limit. They are about 14.5 KB gzipped. See section 7.

## 1. Folder map

```
assets/
  MANIFEST.md          this file
  logo/
    svg/               23 vector lockups (master files for web and design)
    pdf/               23 vector PDFs (print shops, Word/Docs, slides)
    png/               23 v1 hi-res PNGs (1024-3000 px wide, transparent)
      512w/            23 PNGs, 512 px wide   (web, email, social)
      1024w/           23 PNGs, 1024 px wide  (slides, docs, retina web)
      2048w/           23 PNGs, 2048 px wide  (print up to about 17 cm wide at 300 dpi)
  favicon/             ico, svg, 16/32/48 PNG, apple-touch, android 192/512, maskable, site.webmanifest
  source/              mark-master.svg (editable mark) + paths.json (raw shape paths)
```

## 2. Naming key

`<lockup>-<colorway>[-<width>w].<ext>`

- **Prefixes `srca-` and `srandc-`** are kept from v1 so that existing links and the guide keep working. They are file slugs only. Visible text is always **"SR&C"** or **"Solomon Rise & Care Association"**.
- **Colorways:**

| Suffix | Meaning | Use on |
|---|---|---|
| `solomon-flag` | Full color | White, Sand `#F7F3EA`, light photos |
| `solomon-flag-reverse` | Color reverse (white lettering, brightened tints) | Flag Navy `#0B3A7E`, dark photos |
| `black` | 1-color black | B&W print, photocopy, fax, stamps, receipts; anything under 25 mm on cheap printers |
| `white` | 1-color white | Navy, dark photos, T-shirts, watermarks |
| `white-on-navy` | App icon only: white mark on a navy tile | 1-color app or social avatar |

### Variant matrix (all present)

| Lockup | Color | Color reverse | 1-color black | 1-color white |
|---|:-:|:-:|:-:|:-:|
| Full, stacked (`srca-logo-full-`) | yes | yes | yes | yes |
| Full, horizontal (`srca-logo-horizontal-`) | yes | yes | yes | yes |
| Icon (`srca-icon-`) | yes | yes | yes | yes |
| SR&C short, stacked (`srandc-short-stacked-`) | yes | yes | yes | yes |
| SR&C short, horizontal (`srandc-short-horizontal-`) | yes | yes | yes | yes |
| App icon (`srca-app-icon-`) | yes (white tile) | yes (navy tile) | n/a | `white-on-navy` |

Each cell exists as `.svg`, `.pdf`, `.png` (v1), plus `-512w.png`, `-1024w.png` and `-2048w.png`.

## 3. Quick picks

| Need | File |
|---|---|
| Website header, desktop | `logo/svg/srca-logo-horizontal-solomon-flag.svg` |
| Website header on navy, footer | `logo/svg/srca-logo-horizontal-solomon-flag-reverse.svg` or `srca-logo-full-white.svg` |
| Mobile header, `/field` app header | `logo/svg/srandc-short-horizontal-solomon-flag.svg` (smaller file, legible at 96 px) |
| Social avatar | `logo/png/1024w/srca-app-icon-solomon-flag-1024w.png` (or `-white-on-navy`) |
| Slides, Google Docs | `logo/png/1024w/srca-logo-full-solomon-flag-1024w.png` |
| Print shop, banner, T-shirt | `logo/pdf/*.pdf` (vector) |
| Cheap 1-color print | `logo/pdf/srca-logo-full-black.pdf` |
| Browser tab, PWA | everything in `favicon/` (tags in `../dev-kit/head-snippet.html`) |

**Minimum sizes (from v1):**

| Lockup | Smallest on screen | Smallest in print |
|---|---|---|
| Full, stacked | 200 px wide | 50 mm |
| Full, horizontal | 280 px wide | 70 mm |
| SR&C (stacked or horizontal) | 96 px wide | 20 mm |
| Icon | 32 px | 10 mm |

Below each minimum, switch to the next smaller lockup. The 16 px size is for the favicon only.

**Clear space:** on every side, keep empty space at least as tall as the center person's head.

## 4. Colors inside the artwork (fills, unchanged from v1)

| Hex | Name | Where in the mark | Contrast |
|---|---|---|---|
| `#0B3A7E` | Flag Navy | Hand, wordmark lettering, reverse tile | 10.93:1 on white |
| `#0051BA` | Flag Blue | Center person | 7.27:1 on white |
| `#0A8FC7` | Lagoon / Sky | Right person (graphic only) | 3.64:1 on white, so **not a text color**. For text, use `#07729F` (5.36:1). |
| `#1E7B3A` | Leaf (mark-only tint) | Left person | 5.31:1. **Logo artwork only:** for UI and text greens use Flag Green `#1B6B33`. |
| `#1B6B33` | Flag Green | "ASSOCIATION" line in the full color lockups | 6.56:1 on white |
| `#FCD116` | Flag Yellow | Hand stripe; "&" in the reverse SR&C | 1.47:1 on white, so **never use it as text on white**. 7.42:1 on navy. |
| `#3DB8F0` | Reverse Sky (reverse files only) | Right person on navy | 4.84:1 on navy |
| `#5CC97F` | Reverse Leaf (reverse files only) | Left person on navy | 5.26:1 on navy |
| `#FFFFFF` / `#000000` | White / Black | Reverse and 1-color files | |

The two reverse tints do not appear in v1's color table. List them in the v2 guide as **logo-only, on navy only**, never as UI tokens.

## 5. Changes from v1

| Item | v1 | v2 | How |
|---|---|---|---|
| `srca-app-icon-white-on-navy` tile | `#1F4E79` (old navy, off-palette) | `#0B3A7E` Flag Navy | Swapped the `fill` attribute on the `<rect>` (no path edits). SVG fixed; PNG re-exported at 1024 px; PDF re-exported as vector; 512w, 1024w and 2048w PNGs rendered from the fixed SVG. |
| PNG sizes | One hi-res PNG per lockup | Kept the v1 PNG and added 512w, 1024w and 2048w | Headless Chrome at 1x, transparent background, height taken from the viewBox ratio |
| `favicon/site.webmanifest` | `"name": "Solomon Rise and Care Association"` | `"Solomon Rise & Care Association"` | Text edit; this file is not artwork |
| All other logo, favicon and source files | | Byte-identical to v1 | `cp -p` |


## 6. SVG audit

All SVGs pass `xmllint --noout`. No `<text>` elements (all lettering is outlined). Sizes in KiB (1 KB = 1024 bytes).

| File | Bytes | KB | gzip KB | `<path>` count | Fills | Valid XML | >50 KB |
|---|---:|---:|---:|---:|---|:-:|:-:|
| `logo/svg/srandc-short-horizontal-black.svg` | 37386 | 36.5 | 12.9 | 9 | #000000 | yes |  |
| `logo/svg/srandc-short-horizontal-solomon-flag-reverse.svg` | 37446 | 36.6 | 12.9 | 9 | #3DB8F0 #5CC97F #FCD116 #FFFFFF | yes |  |
| `logo/svg/srandc-short-horizontal-solomon-flag.svg` | 37446 | 36.6 | 12.9 | 9 | #0051BA #0A8FC7 #0B3A7E #1B6B33 #1E7B3A #FCD116 | yes |  |
| `logo/svg/srandc-short-horizontal-white.svg` | 37386 | 36.5 | 12.9 | 9 | #FFFFFF | yes |  |
| `logo/svg/srandc-short-stacked-black.svg` | 37597 | 36.7 | 13.2 | 9 | #000000 | yes |  |
| `logo/svg/srandc-short-stacked-solomon-flag-reverse.svg` | 37657 | 36.8 | 13.2 | 9 | #3DB8F0 #5CC97F #FCD116 #FFFFFF | yes |  |
| `logo/svg/srandc-short-stacked-solomon-flag.svg` | 37657 | 36.8 | 13.2 | 9 | #0051BA #0A8FC7 #0B3A7E #1B6B33 #1E7B3A #FCD116 | yes |  |
| `logo/svg/srandc-short-stacked-white.svg` | 29823 | 29.1 | 10.7 | 9 | #FFFFFF | yes |  |
| `logo/svg/srca-app-icon-solomon-flag-reverse.svg` | 19663 | 19.2 | 8.2 | 5 | #0B3A7E #3DB8F0 #5CC97F #FCD116 #FFFFFF | yes |  |
| `logo/svg/srca-app-icon-solomon-flag.svg` | 19663 | 19.2 | 8.2 | 5 | #0051BA #0A8FC7 #0B3A7E #1E7B3A #FCD116 #FFFFFF | yes |  |
| `logo/svg/srca-app-icon-white-on-navy.svg` | 19603 | 19.1 | 8.2 | 5 | #0B3A7E #FFFFFF | yes |  |
| `logo/svg/srca-icon-black.svg` | 19539 | 19.1 | 8.1 | 5 | #000000 | yes |  |
| `logo/svg/srca-icon-solomon-flag-reverse.svg` | 19599 | 19.1 | 8.2 | 5 | #3DB8F0 #5CC97F #FCD116 #FFFFFF | yes |  |
| `logo/svg/srca-icon-solomon-flag.svg` | 19599 | 19.1 | 8.2 | 5 | #0051BA #0A8FC7 #0B3A7E #1E7B3A #FCD116 | yes |  |
| `logo/svg/srca-icon-white.svg` | 19539 | 19.1 | 8.2 | 5 | #FFFFFF | yes |  |
| `logo/svg/srca-logo-full-black.svg` | 51549 | 50.3 | 14.4 | 7 | #000000 | yes | **FLAG** |
| `logo/svg/srca-logo-full-solomon-flag-reverse.svg` | 51609 | 50.4 | 14.5 | 7 | #3DB8F0 #5CC97F #FCD116 #FFFFFF | yes | **FLAG** |
| `logo/svg/srca-logo-full-solomon-flag.svg` | 51609 | 50.4 | 14.5 | 7 | #0051BA #0A8FC7 #0B3A7E #1B6B33 #1E7B3A #FCD116 | yes | **FLAG** |
| `logo/svg/srca-logo-full-white.svg` | 51549 | 50.3 | 14.4 | 7 | #FFFFFF | yes | **FLAG** |
| `logo/svg/srca-logo-horizontal-black.svg` | 51545 | 50.3 | 14.4 | 7 | #000000 | yes | **FLAG** |
| `logo/svg/srca-logo-horizontal-solomon-flag-reverse.svg` | 51605 | 50.4 | 14.4 | 7 | #3DB8F0 #5CC97F #FCD116 #FFFFFF | yes | **FLAG** |
| `logo/svg/srca-logo-horizontal-solomon-flag.svg` | 51605 | 50.4 | 14.5 | 7 | #0051BA #0A8FC7 #0B3A7E #1B6B33 #1E7B3A #FCD116 | yes | **FLAG** |
| `logo/svg/srca-logo-horizontal-white.svg` | 51545 | 50.3 | 14.4 | 7 | #FFFFFF | yes | **FLAG** |
| `favicon/favicon.svg` | 27373 | 26.7 | 10.6 | 5 | #0051BA #0A8FC7 #0B3A7E #1E7B3A #FCD116 | yes |  |
| `favicon/maskable.svg` | 27437 | 26.8 | 10.6 | 5 | #0B3A7E #3DB8F0 #5CC97F #FCD116 #FFFFFF | yes |  |
| `source/mark-master.svg` | 27345 | 26.7 | 10.6 | 5 | #0051BA #0A8FC7 #0B3A7E #1E7B3A #FCD116 | yes |  |

**Path counts:** the icon mark is 5 paths (3 people, hand and hand stripe). The full lockups add 2 outlined text paths (7 in total). The SR&C lockups add 4 letter paths (S, R, &, C), for 9 in total. App icons are 5 paths plus 1 `<rect>` tile.

## 7. Flags, caveats and export notes

- **>50 KB SVGs (flagged):** the 8 `srca-logo-full-*` and `srca-logo-horizontal-*` files are 51,545 to 51,609 bytes (50.3 KB). The cause is high-precision path coordinates in the mark and lettering. The artwork has to stay as it is, so cut the cost through delivery:
  1. Serve the SVGs with gzip or brotli. They are about 14.5 KB on the wire, and Vercel and most static hosts compress them by default.
  2. Use `srandc-short-horizontal-*` (36.5 KB, 13 KB gzipped) in the mobile and `/field` headers.
  3. If the logo appears more than once per page, inline it once as an SVG `<symbol>` and reuse it with `<use>`.
  4. Optional, needs team sign-off: an SVGO pass at 2-decimal precision would shrink the files a lot. It rewrites the path data, though, so it was **not** done here.
- **Hidden metadata weight:** 10 SVGs carry a 7.7 KB `<metadata>` block that does not render: `favicon/favicon.svg`, `favicon/maskable.svg`, `source/mark-master.svg` and 7 of the 8 `srandc-short-*` files (all except `srandc-short-stacked-white.svg`, which is why that file is 29 KB and not 37 KB). They are copied byte-for-byte as instructed. Removing the block would not touch the artwork and would save about 7.7 KB each. That is a team call, since this folder was told not to modify the files. The `srca-*` files in `logo/svg/` do not carry the block. For an inline icon in `/field`, `logo/svg/srca-icon-solomon-flag.svg` (19.1 KB, 8.2 KB gzipped) is the lightest color mark.
- **16 px favicon:** `favicon-16.png` is the full mark scaled down, so fine detail (fingers, the stripe gap) softens at 16 px. v1 already noted this. A simplified 16 px cut would change the artwork, so it is left for a team decision and was not done here. 32 px and up read fine.
- **Wordmark text:** the outlined full lockups read "SOLOMON RISE AND CARE / ASSOCIATION", while brand copy uses "&". This is part of the artwork, so it is left unchanged. Write alt text as `alt="Solomon Rise & Care Association"`.
- **PNG export:** headless Google Chrome (`--screenshot`, 1x, `--default-background-color=00000000`). The output is transparent. Spot-checked visually on white, navy and magenta backgrounds: no halo or clipping, and white artwork stays transparent.
- **PDF export:** `rsvg-convert`, Inkscape, cairosvg and ImageMagick are **not installed**. The v1 PDFs (vector) are copied as-is. Only `srca-app-icon-white-on-navy.pdf` was re-exported, with Chrome `--print-to-pdf`: vector, 1 page, 276.96 pt square (= 369.08 px viewBox). To re-export any other PDF, open a wrapper page with `@page{size:<w>px <h>px;margin:0}` and print to PDF in Chrome.
- **Validity:** every SVG passes `xmllint --noout`, has a `viewBox` and contains no `<text>` (all lettering is outlined). None has external references (`href` or `url()`). All logo and favicon SVGs carry `role="img"`, `aria-label="SR&C"` and a `<title>`. `source/mark-master.svg` has a `<title>` only, which is fine for a design source file that is never embedded on pages.
- **Left out of v1:** the top-level `brand-guide-v1/svg/` folder. Its artwork is the same as `kit/svg/`, so `kit/svg` was used as canonical. Also left out are the 7 `*-island*` alternate-palette files (that palette was not chosen). `kit/docs/` and `kit/dev-kit/` belong to other v2 folders; only `site.webmanifest` was copied into `favicon/`.
- **Field app:** use the SVG logos only (no PNG); system fonts.


## 8. Full file list


### `logo/svg/`

| File | KB | Use |
|---|---:|---|
| `srandc-short-horizontal-black.svg` | 36.5 | SR&C short logo, horizontal; 1-color black: fax/photocopy, B&W print, engraving |
| `srandc-short-horizontal-solomon-flag-reverse.svg` | 36.6 | SR&C short logo, horizontal; color reverse: on Navy #0B3A7E / dark photos |
| `srandc-short-horizontal-solomon-flag.svg` | 36.6 | SR&C short logo, horizontal; color: on white or Sand #F7F3EA |
| `srandc-short-horizontal-white.svg` | 36.5 | SR&C short logo, horizontal; 1-color white: on Navy, dark photos, single-color print on dark stock |
| `srandc-short-stacked-black.svg` | 36.7 | SR&C short logo, stacked; 1-color black: fax/photocopy, B&W print, engraving |
| `srandc-short-stacked-solomon-flag-reverse.svg` | 36.8 | SR&C short logo, stacked; color reverse: on Navy #0B3A7E / dark photos |
| `srandc-short-stacked-solomon-flag.svg` | 36.8 | SR&C short logo, stacked; color: on white or Sand #F7F3EA |
| `srandc-short-stacked-white.svg` | 29.1 | SR&C short logo, stacked; 1-color white: on Navy, dark photos, single-color print on dark stock |
| `srca-app-icon-solomon-flag-reverse.svg` | 19.2 | App icon (mark on rounded tile); color reverse: on Navy #0B3A7E / dark photos |
| `srca-app-icon-solomon-flag.svg` | 19.2 | App icon (mark on rounded tile); color: on white or Sand #F7F3EA |
| `srca-app-icon-white-on-navy.svg` | 19.1 | App icon (mark on rounded tile); white mark on Navy #0B3A7E tile (1-color app icon) |
| `srca-icon-black.svg` | 19.1 | Icon (mark only, transparent); 1-color black: fax/photocopy, B&W print, engraving |
| `srca-icon-solomon-flag-reverse.svg` | 19.1 | Icon (mark only, transparent); color reverse: on Navy #0B3A7E / dark photos |
| `srca-icon-solomon-flag.svg` | 19.1 | Icon (mark only, transparent); color: on white or Sand #F7F3EA |
| `srca-icon-white.svg` | 19.1 | Icon (mark only, transparent); 1-color white: on Navy, dark photos, single-color print on dark stock |
| `srca-logo-full-black.svg` | 50.3 | Full logo, stacked (mark above full name); 1-color black: fax/photocopy, B&W print, engraving |
| `srca-logo-full-solomon-flag-reverse.svg` | 50.4 | Full logo, stacked (mark above full name); color reverse: on Navy #0B3A7E / dark photos |
| `srca-logo-full-solomon-flag.svg` | 50.4 | Full logo, stacked (mark above full name); color: on white or Sand #F7F3EA |
| `srca-logo-full-white.svg` | 50.3 | Full logo, stacked (mark above full name); 1-color white: on Navy, dark photos, single-color print on dark stock |
| `srca-logo-horizontal-black.svg` | 50.3 | Full logo, horizontal (mark left, full name right); 1-color black: fax/photocopy, B&W print, engraving |
| `srca-logo-horizontal-solomon-flag-reverse.svg` | 50.4 | Full logo, horizontal (mark left, full name right); color reverse: on Navy #0B3A7E / dark photos |
| `srca-logo-horizontal-solomon-flag.svg` | 50.4 | Full logo, horizontal (mark left, full name right); color: on white or Sand #F7F3EA |
| `srca-logo-horizontal-white.svg` | 50.3 | Full logo, horizontal (mark left, full name right); 1-color white: on Navy, dark photos, single-color print on dark stock |

### `logo/pdf/`

| File | KB | Use |
|---|---:|---|
| `srandc-short-horizontal-black.pdf` | 12.7 | SR&C short logo, horizontal; 1-color black: fax/photocopy, B&W print, engraving; print/vector handoff |
| `srandc-short-horizontal-solomon-flag-reverse.pdf` | 12.8 | SR&C short logo, horizontal; color reverse: on Navy #0B3A7E / dark photos; print/vector handoff |
| `srandc-short-horizontal-solomon-flag.pdf` | 12.8 | SR&C short logo, horizontal; color: on white or Sand #F7F3EA; print/vector handoff |
| `srandc-short-horizontal-white.pdf` | 12.7 | SR&C short logo, horizontal; 1-color white: on Navy, dark photos, single-color print on dark stock; print/vector handoff |
| `srandc-short-stacked-black.pdf` | 12.7 | SR&C short logo, stacked; 1-color black: fax/photocopy, B&W print, engraving; print/vector handoff |
| `srandc-short-stacked-solomon-flag-reverse.pdf` | 12.8 | SR&C short logo, stacked; color reverse: on Navy #0B3A7E / dark photos; print/vector handoff |
| `srandc-short-stacked-solomon-flag.pdf` | 12.8 | SR&C short logo, stacked; color: on white or Sand #F7F3EA; print/vector handoff |
| `srandc-short-stacked-white.pdf` | 12.7 | SR&C short logo, stacked; 1-color white: on Navy, dark photos, single-color print on dark stock; print/vector handoff |
| `srca-app-icon-solomon-flag-reverse.pdf` | 10.3 | App icon (mark on rounded tile); color reverse: on Navy #0B3A7E / dark photos; print/vector handoff |
| `srca-app-icon-solomon-flag.pdf` | 10.4 | App icon (mark on rounded tile); color: on white or Sand #F7F3EA; print/vector handoff |
| `srca-app-icon-white-on-navy.pdf` | 12.0 | App icon (mark on rounded tile); white mark on Navy #0B3A7E tile (1-color app icon); print/vector handoff (**re-exported v2**: navy fixed) |
| `srca-icon-black.pdf` | 10.1 | Icon (mark only, transparent); 1-color black: fax/photocopy, B&W print, engraving; print/vector handoff |
| `srca-icon-solomon-flag-reverse.pdf` | 10.1 | Icon (mark only, transparent); color reverse: on Navy #0B3A7E / dark photos; print/vector handoff |
| `srca-icon-solomon-flag.pdf` | 10.2 | Icon (mark only, transparent); color: on white or Sand #F7F3EA; print/vector handoff |
| `srca-icon-white.pdf` | 10.1 | Icon (mark only, transparent); 1-color white: on Navy, dark photos, single-color print on dark stock; print/vector handoff |
| `srca-logo-full-black.pdf` | 17.8 | Full logo, stacked (mark above full name); 1-color black: fax/photocopy, B&W print, engraving; print/vector handoff |
| `srca-logo-full-solomon-flag-reverse.pdf` | 17.9 | Full logo, stacked (mark above full name); color reverse: on Navy #0B3A7E / dark photos; print/vector handoff |
| `srca-logo-full-solomon-flag.pdf` | 17.9 | Full logo, stacked (mark above full name); color: on white or Sand #F7F3EA; print/vector handoff |
| `srca-logo-full-white.pdf` | 17.8 | Full logo, stacked (mark above full name); 1-color white: on Navy, dark photos, single-color print on dark stock; print/vector handoff |
| `srca-logo-horizontal-black.pdf` | 17.6 | Full logo, horizontal (mark left, full name right); 1-color black: fax/photocopy, B&W print, engraving; print/vector handoff |
| `srca-logo-horizontal-solomon-flag-reverse.pdf` | 17.7 | Full logo, horizontal (mark left, full name right); color reverse: on Navy #0B3A7E / dark photos; print/vector handoff |
| `srca-logo-horizontal-solomon-flag.pdf` | 17.7 | Full logo, horizontal (mark left, full name right); color: on white or Sand #F7F3EA; print/vector handoff |
| `srca-logo-horizontal-white.pdf` | 17.6 | Full logo, horizontal (mark left, full name right); 1-color white: on Navy, dark photos, single-color print on dark stock; print/vector handoff |

### `logo/png/`

| File | KB | Use |
|---|---:|---|
| `srandc-short-horizontal-black.png` | 93.0 | SR&C short logo, horizontal; 1-color black: fax/photocopy, B&W print, engraving; v1 high-res PNG |
| `srandc-short-horizontal-solomon-flag-reverse.png` | 118.8 | SR&C short logo, horizontal; color reverse: on Navy #0B3A7E / dark photos; v1 high-res PNG |
| `srandc-short-horizontal-solomon-flag.png` | 134.4 | SR&C short logo, horizontal; color: on white or Sand #F7F3EA; v1 high-res PNG |
| `srandc-short-horizontal-white.png` | 105.2 | SR&C short logo, horizontal; 1-color white: on Navy, dark photos, single-color print on dark stock; v1 high-res PNG |
| `srandc-short-stacked-black.png` | 125.1 | SR&C short logo, stacked; 1-color black: fax/photocopy, B&W print, engraving; v1 high-res PNG |
| `srandc-short-stacked-solomon-flag-reverse.png` | 155.1 | SR&C short logo, stacked; color reverse: on Navy #0B3A7E / dark photos; v1 high-res PNG |
| `srandc-short-stacked-solomon-flag.png` | 173.8 | SR&C short logo, stacked; color: on white or Sand #F7F3EA; v1 high-res PNG |
| `srandc-short-stacked-white.png` | 138.2 | SR&C short logo, stacked; 1-color white: on Navy, dark photos, single-color print on dark stock; v1 high-res PNG |
| `srca-app-icon-solomon-flag-reverse.png` | 84.7 | App icon (mark on rounded tile); color reverse: on Navy #0B3A7E / dark photos; v1 high-res PNG |
| `srca-app-icon-solomon-flag.png` | 81.3 | App icon (mark on rounded tile); color: on white or Sand #F7F3EA; v1 high-res PNG |
| `srca-app-icon-white-on-navy.png` | 68.9 | App icon (mark on rounded tile); white mark on Navy #0B3A7E tile (1-color app icon); v1 high-res PNG (**re-exported v2** at 1024 px: navy fixed) |
| `srca-icon-black.png` | 56.5 | Icon (mark only, transparent); 1-color black: fax/photocopy, B&W print, engraving; v1 high-res PNG |
| `srca-icon-solomon-flag-reverse.png` | 73.3 | Icon (mark only, transparent); color reverse: on Navy #0B3A7E / dark photos; v1 high-res PNG |
| `srca-icon-solomon-flag.png` | 81.3 | Icon (mark only, transparent); color: on white or Sand #F7F3EA; v1 high-res PNG |
| `srca-icon-white.png` | 64.5 | Icon (mark only, transparent); 1-color white: on Navy, dark photos, single-color print on dark stock; v1 high-res PNG |
| `srca-logo-full-black.png` | 104.1 | Full logo, stacked (mark above full name); 1-color black: fax/photocopy, B&W print, engraving; v1 high-res PNG |
| `srca-logo-full-solomon-flag-reverse.png` | 130.9 | Full logo, stacked (mark above full name); color reverse: on Navy #0B3A7E / dark photos; v1 high-res PNG |
| `srca-logo-full-solomon-flag.png` | 149.5 | Full logo, stacked (mark above full name); color: on white or Sand #F7F3EA; v1 high-res PNG |
| `srca-logo-full-white.png` | 117.9 | Full logo, stacked (mark above full name); 1-color white: on Navy, dark photos, single-color print on dark stock; v1 high-res PNG |
| `srca-logo-horizontal-black.png` | 92.8 | Full logo, horizontal (mark left, full name right); 1-color black: fax/photocopy, B&W print, engraving; v1 high-res PNG |
| `srca-logo-horizontal-solomon-flag-reverse.png` | 118.3 | Full logo, horizontal (mark left, full name right); color reverse: on Navy #0B3A7E / dark photos; v1 high-res PNG |
| `srca-logo-horizontal-solomon-flag.png` | 134.9 | Full logo, horizontal (mark left, full name right); color: on white or Sand #F7F3EA; v1 high-res PNG |
| `srca-logo-horizontal-white.png` | 105.3 | Full logo, horizontal (mark left, full name right); 1-color white: on Navy, dark photos, single-color print on dark stock; v1 high-res PNG |

### `logo/png/512w/`

| File | KB | Use |
|---|---:|---|
| `srandc-short-horizontal-black-512w.png` | 15.4 | SR&C short logo, horizontal; 1-color black: fax/photocopy, B&W print, engraving; web/social, email |
| `srandc-short-horizontal-solomon-flag-512w.png` | 23.0 | SR&C short logo, horizontal; color: on white or Sand #F7F3EA; web/social, email |
| `srandc-short-horizontal-solomon-flag-reverse-512w.png` | 20.0 | SR&C short logo, horizontal; color reverse: on Navy #0B3A7E / dark photos; web/social, email |
| `srandc-short-horizontal-white-512w.png` | 16.8 | SR&C short logo, horizontal; 1-color white: on Navy, dark photos, single-color print on dark stock; web/social, email |
| `srandc-short-stacked-black-512w.png` | 31.8 | SR&C short logo, stacked; 1-color black: fax/photocopy, B&W print, engraving; web/social, email |
| `srandc-short-stacked-solomon-flag-512w.png` | 46.4 | SR&C short logo, stacked; color: on white or Sand #F7F3EA; web/social, email |
| `srandc-short-stacked-solomon-flag-reverse-512w.png` | 40.7 | SR&C short logo, stacked; color reverse: on Navy #0B3A7E / dark photos; web/social, email |
| `srandc-short-stacked-white-512w.png` | 34.9 | SR&C short logo, stacked; 1-color white: on Navy, dark photos, single-color print on dark stock; web/social, email |
| `srca-app-icon-solomon-flag-512w.png` | 30.7 | App icon (mark on rounded tile); color: on white or Sand #F7F3EA; web/social, email |
| `srca-app-icon-solomon-flag-reverse-512w.png` | 32.2 | App icon (mark on rounded tile); color reverse: on Navy #0B3A7E / dark photos; web/social, email |
| `srca-app-icon-white-on-navy-512w.png` | 31.5 | App icon (mark on rounded tile); white mark on Navy #0B3A7E tile (1-color app icon); web/social, email |
| `srca-icon-black-512w.png` | 23.2 | Icon (mark only, transparent); 1-color black: fax/photocopy, B&W print, engraving; web/social, email |
| `srca-icon-solomon-flag-512w.png` | 33.5 | Icon (mark only, transparent); color: on white or Sand #F7F3EA; web/social, email |
| `srca-icon-solomon-flag-reverse-512w.png` | 30.1 | Icon (mark only, transparent); color reverse: on Navy #0B3A7E / dark photos; web/social, email |
| `srca-icon-white-512w.png` | 25.6 | Icon (mark only, transparent); 1-color white: on Navy, dark photos, single-color print on dark stock; web/social, email |
| `srca-logo-full-black-512w.png` | 18.0 | Full logo, stacked (mark above full name); 1-color black: fax/photocopy, B&W print, engraving; web/social, email |
| `srca-logo-full-solomon-flag-512w.png` | 26.4 | Full logo, stacked (mark above full name); color: on white or Sand #F7F3EA; web/social, email |
| `srca-logo-full-solomon-flag-reverse-512w.png` | 22.4 | Full logo, stacked (mark above full name); color reverse: on Navy #0B3A7E / dark photos; web/social, email |
| `srca-logo-full-white-512w.png` | 19.4 | Full logo, stacked (mark above full name); 1-color white: on Navy, dark photos, single-color print on dark stock; web/social, email |
| `srca-logo-horizontal-black-512w.png` | 12.4 | Full logo, horizontal (mark left, full name right); 1-color black: fax/photocopy, B&W print, engraving; web/social, email |
| `srca-logo-horizontal-solomon-flag-512w.png` | 18.7 | Full logo, horizontal (mark left, full name right); color: on white or Sand #F7F3EA; web/social, email |
| `srca-logo-horizontal-solomon-flag-reverse-512w.png` | 15.7 | Full logo, horizontal (mark left, full name right); color reverse: on Navy #0B3A7E / dark photos; web/social, email |
| `srca-logo-horizontal-white-512w.png` | 13.3 | Full logo, horizontal (mark left, full name right); 1-color white: on Navy, dark photos, single-color print on dark stock; web/social, email |

### `logo/png/1024w/`

| File | KB | Use |
|---|---:|---|
| `srandc-short-horizontal-black-1024w.png` | 32.2 | SR&C short logo, horizontal; 1-color black: fax/photocopy, B&W print, engraving; slides, docs, retina web |
| `srandc-short-horizontal-solomon-flag-1024w.png` | 48.3 | SR&C short logo, horizontal; color: on white or Sand #F7F3EA; slides, docs, retina web |
| `srandc-short-horizontal-solomon-flag-reverse-1024w.png` | 42.0 | SR&C short logo, horizontal; color reverse: on Navy #0B3A7E / dark photos; slides, docs, retina web |
| `srandc-short-horizontal-white-1024w.png` | 35.8 | SR&C short logo, horizontal; 1-color white: on Navy, dark photos, single-color print on dark stock; slides, docs, retina web |
| `srandc-short-stacked-black-1024w.png` | 66.8 | SR&C short logo, stacked; 1-color black: fax/photocopy, B&W print, engraving; slides, docs, retina web |
| `srandc-short-stacked-solomon-flag-1024w.png` | 98.2 | SR&C short logo, stacked; color: on white or Sand #F7F3EA; slides, docs, retina web |
| `srandc-short-stacked-solomon-flag-reverse-1024w.png` | 86.4 | SR&C short logo, stacked; color reverse: on Navy #0B3A7E / dark photos; slides, docs, retina web |
| `srandc-short-stacked-white-1024w.png` | 74.6 | SR&C short logo, stacked; 1-color white: on Navy, dark photos, single-color print on dark stock; slides, docs, retina web |
| `srca-app-icon-solomon-flag-1024w.png` | 65.9 | App icon (mark on rounded tile); color: on white or Sand #F7F3EA; slides, docs, retina web |
| `srca-app-icon-solomon-flag-reverse-1024w.png` | 69.4 | App icon (mark on rounded tile); color reverse: on Navy #0B3A7E / dark photos; slides, docs, retina web |
| `srca-app-icon-white-on-navy-1024w.png` | 68.9 | App icon (mark on rounded tile); white mark on Navy #0B3A7E tile (1-color app icon); slides, docs, retina web |
| `srca-icon-black-1024w.png` | 48.6 | Icon (mark only, transparent); 1-color black: fax/photocopy, B&W print, engraving; slides, docs, retina web |
| `srca-icon-solomon-flag-1024w.png` | 71.0 | Icon (mark only, transparent); color: on white or Sand #F7F3EA; slides, docs, retina web |
| `srca-icon-solomon-flag-reverse-1024w.png` | 63.8 | Icon (mark only, transparent); color reverse: on Navy #0B3A7E / dark photos; slides, docs, retina web |
| `srca-icon-white-1024w.png` | 54.4 | Icon (mark only, transparent); 1-color white: on Navy, dark photos, single-color print on dark stock; slides, docs, retina web |
| `srca-logo-full-black-1024w.png` | 38.2 | Full logo, stacked (mark above full name); 1-color black: fax/photocopy, B&W print, engraving; slides, docs, retina web |
| `srca-logo-full-solomon-flag-1024w.png` | 55.9 | Full logo, stacked (mark above full name); color: on white or Sand #F7F3EA; slides, docs, retina web |
| `srca-logo-full-solomon-flag-reverse-1024w.png` | 47.6 | Full logo, stacked (mark above full name); color reverse: on Navy #0B3A7E / dark photos; slides, docs, retina web |
| `srca-logo-full-white-1024w.png` | 41.8 | Full logo, stacked (mark above full name); 1-color white: on Navy, dark photos, single-color print on dark stock; slides, docs, retina web |
| `srca-logo-horizontal-black-1024w.png` | 26.8 | Full logo, horizontal (mark left, full name right); 1-color black: fax/photocopy, B&W print, engraving; slides, docs, retina web |
| `srca-logo-horizontal-solomon-flag-1024w.png` | 39.7 | Full logo, horizontal (mark left, full name right); color: on white or Sand #F7F3EA; slides, docs, retina web |
| `srca-logo-horizontal-solomon-flag-reverse-1024w.png` | 34.1 | Full logo, horizontal (mark left, full name right); color reverse: on Navy #0B3A7E / dark photos; slides, docs, retina web |
| `srca-logo-horizontal-white-1024w.png` | 29.3 | Full logo, horizontal (mark left, full name right); 1-color white: on Navy, dark photos, single-color print on dark stock; slides, docs, retina web |

### `logo/png/2048w/`

| File | KB | Use |
|---|---:|---|
| `srandc-short-horizontal-black-2048w.png` | 68.3 | SR&C short logo, horizontal; 1-color black: fax/photocopy, B&W print, engraving; print up to ~17 cm at 300 dpi, large screens |
| `srandc-short-horizontal-solomon-flag-2048w.png` | 102.8 | SR&C short logo, horizontal; color: on white or Sand #F7F3EA; print up to ~17 cm at 300 dpi, large screens |
| `srandc-short-horizontal-solomon-flag-reverse-2048w.png` | 89.8 | SR&C short logo, horizontal; color reverse: on Navy #0B3A7E / dark photos; print up to ~17 cm at 300 dpi, large screens |
| `srandc-short-horizontal-white-2048w.png` | 76.8 | SR&C short logo, horizontal; 1-color white: on Navy, dark photos, single-color print on dark stock; print up to ~17 cm at 300 dpi, large screens |
| `srandc-short-stacked-black-2048w.png` | 144.1 | SR&C short logo, stacked; 1-color black: fax/photocopy, B&W print, engraving; print up to ~17 cm at 300 dpi, large screens |
| `srandc-short-stacked-solomon-flag-2048w.png` | 213.1 | SR&C short logo, stacked; color: on white or Sand #F7F3EA; print up to ~17 cm at 300 dpi, large screens |
| `srandc-short-stacked-solomon-flag-reverse-2048w.png` | 186.2 | SR&C short logo, stacked; color reverse: on Navy #0B3A7E / dark photos; print up to ~17 cm at 300 dpi, large screens |
| `srandc-short-stacked-white-2048w.png` | 163.3 | SR&C short logo, stacked; 1-color white: on Navy, dark photos, single-color print on dark stock; print up to ~17 cm at 300 dpi, large screens |
| `srca-app-icon-solomon-flag-2048w.png` | 144.2 | App icon (mark on rounded tile); color: on white or Sand #F7F3EA; print up to ~17 cm at 300 dpi, large screens |
| `srca-app-icon-solomon-flag-reverse-2048w.png` | 151.8 | App icon (mark on rounded tile); color reverse: on Navy #0B3A7E / dark photos; print up to ~17 cm at 300 dpi, large screens |
| `srca-app-icon-white-on-navy-2048w.png` | 151.9 | App icon (mark on rounded tile); white mark on Navy #0B3A7E tile (1-color app icon); print up to ~17 cm at 300 dpi, large screens |
| `srca-icon-black-2048w.png` | 105.3 | Icon (mark only, transparent); 1-color black: fax/photocopy, B&W print, engraving; print up to ~17 cm at 300 dpi, large screens |
| `srca-icon-solomon-flag-2048w.png` | 154.6 | Icon (mark only, transparent); color: on white or Sand #F7F3EA; print up to ~17 cm at 300 dpi, large screens |
| `srca-icon-solomon-flag-reverse-2048w.png` | 138.2 | Icon (mark only, transparent); color reverse: on Navy #0B3A7E / dark photos; print up to ~17 cm at 300 dpi, large screens |
| `srca-icon-white-2048w.png` | 120.0 | Icon (mark only, transparent); 1-color white: on Navy, dark photos, single-color print on dark stock; print up to ~17 cm at 300 dpi, large screens |
| `srca-logo-full-black-2048w.png` | 78.4 | Full logo, stacked (mark above full name); 1-color black: fax/photocopy, B&W print, engraving; print up to ~17 cm at 300 dpi, large screens |
| `srca-logo-full-solomon-flag-2048w.png` | 117.0 | Full logo, stacked (mark above full name); color: on white or Sand #F7F3EA; print up to ~17 cm at 300 dpi, large screens |
| `srca-logo-full-solomon-flag-reverse-2048w.png` | 100.1 | Full logo, stacked (mark above full name); color reverse: on Navy #0B3A7E / dark photos; print up to ~17 cm at 300 dpi, large screens |
| `srca-logo-full-white-2048w.png` | 88.0 | Full logo, stacked (mark above full name); 1-color white: on Navy, dark photos, single-color print on dark stock; print up to ~17 cm at 300 dpi, large screens |
| `srca-logo-horizontal-black-2048w.png` | 56.7 | Full logo, horizontal (mark left, full name right); 1-color black: fax/photocopy, B&W print, engraving; print up to ~17 cm at 300 dpi, large screens |
| `srca-logo-horizontal-solomon-flag-2048w.png` | 84.2 | Full logo, horizontal (mark left, full name right); color: on white or Sand #F7F3EA; print up to ~17 cm at 300 dpi, large screens |
| `srca-logo-horizontal-solomon-flag-reverse-2048w.png` | 72.2 | Full logo, horizontal (mark left, full name right); color reverse: on Navy #0B3A7E / dark photos; print up to ~17 cm at 300 dpi, large screens |
| `srca-logo-horizontal-white-2048w.png` | 62.6 | Full logo, horizontal (mark left, full name right); 1-color white: on Navy, dark photos, single-color print on dark stock; print up to ~17 cm at 300 dpi, large screens |

### `favicon/`

| File | KB | Use |
|---|---:|---|
| `android-chrome-192.png` | 18.0 | PWA / Android icon 192 px (field app manifest) |
| `android-chrome-512.png` | 41.4 | PWA / Android icon 512 px + splash |
| `apple-touch-icon.png` | 17.2 | iOS home-screen icon (180 px) |
| `favicon-16.png` | 6.3 | 16 px tab icon (PNG fallback) |
| `favicon-32.png` | 7.2 | 32 px tab icon / taskbar |
| `favicon-48.png` | 8.2 | 48 px Windows site icon |
| `favicon.ico` | 7.5 | Browser tab icon (multi-size ICO, 16/32/48) - `<link rel=icon href=/favicon.ico sizes=48x48>` |
| `favicon.svg` | 26.7 | Scalable tab icon for modern browsers - `<link rel=icon type=image/svg+xml>` |
| `maskable-512.png` | 42.7 | PWA maskable icon (navy full-bleed, safe-zone padded) |
| `maskable.svg` | 26.8 | Source for maskable icon (navy full-bleed) |
| `site.webmanifest` | 0.5 | PWA manifest for /field (name fixed to 'Solomon Rise & Care Association'; edit start_url to match route) |

### `source/`

| File | KB | Use |
|---|---:|---|
| `mark-master.svg` | 26.7 | Editable master of the mark (5 shapes: 3 people, hand, hand stripe); open in Figma/Illustrator/Inkscape. Every lockup is built from this. |
| `paths.json` | 21.5 | Raw path data for each mark shape keyed by layer (orange_hand, dred, orange_person, red, blue, hand_stripe_mono = legacy layer names from the original palette) for devs who need to recolor shapes in code. |

### Totals

| Folder | Files | KB |
|---|---:|---:|
| `logo/svg/` (incl. subfolders) | 23 | 822 |
| `logo/pdf/` (incl. subfolders) | 23 | 317 |
| `logo/png/` (incl. subfolders) | 92 | 7000 |
| `favicon/` (incl. subfolders) | 11 | 202 |
| `source/` (incl. subfolders) | 2 | 48 |
