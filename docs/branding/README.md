# SR&C brand: single source of truth

**Use only `docs/branding/brand-kit-v2/`.** Every other brand folder, zip or concept is superseded. Decided by Parker, Tue Dec 1, 2026, 8:34 AM MT.

## The kit
| | |
|---|---|
| Kit | **SR&C Brand Kit v2** |
| Finished | Mon Nov 30, 2026, 11:09 PM MT (the newest kit finished that day) |
| Original zip | `docs/branding/SRandC_Brand_Kit_v2.zip` on Parker's Mac (10.1 MB, 275 files). Git ignores it (`docs/branding/*.zip`), so it isn't in the repo. |
| Unzipped copy in the repo | `docs/branding/brand-kit-v2/`. Checked Dec 1: every file matches the zip byte for byte. The folder also has two working folders that the zip leaves out: `_decide/` (font test) and `_qa/` (QA screenshots). |
| Start here | `brand-kit-v2/index.html` (the guide), then `brand-kit-v2/README.md` (developer steps) |
| Website CSS | `brand-kit-v2/dev-kit/brand.css` replaces `app/public/css/tokens.css`. Follow the rename step in `brand-kit-v2/README.md`: in v1 `--space-4` meant 24 px, in v2 it means 4 px. |
| Logos and favicons | `brand-kit-v2/assets/logo/{svg,pdf,png}` and `brand-kit-v2/assets/favicon/` |

The kit wasn't unzipped a second time into a new `docs/brand/` folder. The repo already holds an identical copy, and a duplicate would add 12 MB and one more place to drift.

## Superseded (don't use)
| What | Where | Why it's out |
|---|---|---|
| Brand guide v1 | `docs/branding/brand-guide-v1/` (in the repo) | v2 replaces it. **Moves to `docs/branding/_superseded/` after PR stack #2–#9 merges.** It isn't moved now so the running threads don't break. |
| "SR&C brand guide.zip" | `~/Downloads/SR&C brand guide.zip` on Parker's Mac (Nov 30, 10:05 PM MT) | It's the v1 guide, the same files as `brand-guide-v1/`. Left where it is, outside the repo. |
| Logo concepts, rounds 1–3 | `docs/branding/concepts/` | Exploration only. Moves to `_superseded/` after the merge. |
| Early mockups | `docs/branding/mockups/` | They use v1 assets. Moves to `_superseded/` after the merge. |
| Kit reference | `docs/branding/kit-reference/` (git-ignored, on Parker's Mac only) | Reference material, not SR&C's brand |
| Header and mockup research | `docs/design/research/headers/`, `docs/design/mockup-bf/` | They link to v1 logo files. Keep them as layout research only, with **header option A** (`HEADER_PICK.md`). Take every color, font and logo from v2. |
| The "brand-kit-v2-font-align" and "srca-header-options" T3 workflows | T3 | Stopped. D4 (Public & Brand) owns all brand work now. |

## Font decision (Dec 1)
**Pick: C, the kit as finished.** League Spartan 700 for headings and big numbers, Fraunces italic 600 for pull quotes only, Montserrat for body text. Parker handed the call to D4 at 8:42 AM MT ("whatever looks best"). D4 decided at 8:47 AM MT.

Both options were rendered on the live home page with the header and the real v2 logo. Only the font tokens and the font request changed between them: `docs/screenshots/font-C.png`, `font-C-mobile.png`, `font-B.png`, `font-B-mobile.png` (1280×800 and 390×844).

| Criterion (1–10) | C · League Spartan headings | B · Fraunces headings |
|---|---|---|
| Readability (headings + body, cheap phone) | **9** | 8 |
| Brand fit (Solomon Islands community nonprofit) | 8 | **9** |
| Accessibility (AA contrast/size, x-height, 320 px reflow) | **9** | 8 |
| Consistency with kit v2 (logo, tokens, guide, templates) | **10** | 6 |
| **Total /40** | **36** | 31 |
| Heading font download | 12.6 KB | 65.8 KB variable (18 KB as a static opsz-72/700 cut) |

**Why C:**
- B looks a little warmer and more editorial, and its serif numerals are handsome. But C's headings use the same typeface as the logo's "SR&C" wordmark, so the site, the 12 templates, the guide and the components all match without any edits.
- C's bigger x-height and narrower letters stay clearer on low-resolution phones. At 390 px, the home h2 fits on one line with C but wraps to two lines with B.
- C needs no token change and is the lightest option, which matters for in-country visitors.

**Applying it:** nothing to change. `app/public/css/tokens.css` is the kit's `brand.css`, and its `--font-display` / `--font-body` tokens already give pairing C. If SR&C or Parker later wants B, change `--font-display` to `Fraunces, Georgia, serif` in the app's CSS and load `Fraunces:opsz,wght@72,700` in `public-top.ejs`. That is a token change plus one URL. Then note in this README that the kit's typography pages still show C.

## Rules for agents
- Only the D4 owner (T3 thread "D4 · Public & Brand") changes brand assets or the app's public CSS.
- Don't edit files inside `brand-kit-v2/`. Copy what you need into `app/public/` instead.
- Never redraw or recolor a logo.
