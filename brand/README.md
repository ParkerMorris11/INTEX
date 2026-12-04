# SR&C brand package (IS 403 zip, `/brand/`)

Solomon Rise and Care Association, short name **SR&C**. Team 4-07, INTEX Fall 2026.
This is the brand kit v3 (Forest, Leaf, Tan). The website's logos in `app/public/img/brand/` come from this kit (`srca-logo-horizontal-color.svg` and `srandc-short-horizontal-color.svg` are byte-identical to the ones here).

## What is in this folder

| Folder | What it holds |
|---|---|
| `svg/` | Logos as SVG. Six layouts in six colorways (see below). |
| `png/` | The same logos as PNG, plus `srca-social-avatar-1024.png` and `srca-facebook-share-1200x630.png`. |
| `pdf/` | The same logos as PDF, for print. |
| `favicon/color/`, `dev-kit/icons/` | Favicon 16/32/48, `favicon.ico`, `favicon.svg`, apple-touch icon, Android 192/512, and a maskable 512 icon (dev-kit only). |
| `dev-kit/` | `brand.css` (color and font tokens with contrast ratios), `head-snippet.html`, `site.webmanifest`. |
| `source/` | Editable source: `mark-master.svg` (the vector master), `paths.json` (the shapes it was built from), `final-logo-reference.png` (the finished logo image it was traced from), and `scripts/` (the Python that generated the exports; reference only, see "Rebuilding" below). |

### Layouts and colorways

- Layouts: `srca-logo-full`, `srca-logo-horizontal`, `srandc-short-stacked`, `srandc-short-horizontal`, `srca-icon`, `srca-app-icon`.
- Colorways: `-color` (on light backgrounds), `-color-reverse` (on Forest), `-pale-leaf` (one color on Forest), `-forest` (one color), `-black`, `-white`.
- The app icon has `-color`, `-color-reverse` and `-white-on-forest`.

## Palette

| Name | Hex | Use |
|---|---|---|
| Forest | `#0B1E1B` | text, dark bands, footer |
| Leaf | `#1F6B45` | buttons, links, icons |
| Tan | `#E8DCC0` | page background |
| Sand | `#F4F1E8` | lighter panels |
| Pale leaf | `#D7E8D4` | text and logo on Forest |
| Fern (derived) | `#5E9E78` | logo right figure only, never text |
| Slate (derived) | `#4F5F58` | captions |
| Line (derived) | `#D8D5C6` | dividers |

Contrast ratios quoted in `dev-kit/brand.css` were recomputed from the hex values with the WCAG 2.2 formula: Forest on white 17.27, Forest on Sand 15.29, Forest on Tan 12.69, Leaf on white 6.47, Leaf on Sand 5.73, Leaf on Tan 4.75, Pale leaf on Forest 13.48, Fern on white 3.16 (large shapes only).

The local SR&C staff have not yet confirmed these colors.

## Fonts

League Spartan Bold for headings and the wordmark, Montserrat for body text. Both are free Google Fonts under the SIL Open Font License.

## Credit

Logo by Parker Morris (Team 4-07). Per Parker: developed from the company profile through iteration with AI help and hand-drawn sketches, then finalized in Figma boards.

## Rebuilding the exports

`source/scripts/gen.py` expects a scratch folder layout (`/tmp/w/...`), the League Spartan font files, and the Python packages `cairosvg`, `numpy` and `Pillow`. None of those are in this package, so treat the scripts as a record of how the files were made. To change the logo by hand, edit `source/mark-master.svg` and re-export from any SVG editor.

## Older material

`docs/branding/` holds earlier rounds (brand kit v2 in the Solomon flag colors, guide v1, concepts, mockups). They are history and are not the current brand.

## Note on the submission ZIP

The ZIP leaves out the hero `.mp4` files (about 170 MB); the live site serves them from `media.srca.life`. Run locally without them, the home page shows its poster image instead of the video.
