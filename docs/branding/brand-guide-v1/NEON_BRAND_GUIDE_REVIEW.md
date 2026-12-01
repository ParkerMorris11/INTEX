# Neon Brand Guide Review — SR&C (`brand-guide-v1`)

**Reviewed:** `/Users/parkermorris/Documents/Personal/INTEX/docs/branding/brand-guide-v1/`  
**Compared against:** `docs/WEBSITE_BRIEF_ARCHIVE.md` ("Logo and Branding"), `docs/branding/BRAND_BRIEF.md`, `docs/branding/LOGO_REMAKE_PLAN.md`, `docs/design/research/SRC_DESIGN_SPEC_V2.md`, and `docs/neon-review/BRAND_PRESENTATION_REVIEW.md`  
**Bar:** BYU INTEX Fall 2026 — competing against 43 teams.

---

## 1. TL;DR

**Score: 5.5 / 10**

`brand-guide-v1` is well-packaged on the surface — it ships 23 lockups across SVG/PNG/PDF, accurate WCAG contrast math, thoughtful low-bandwidth/photo/cultural guidance, and a clean rationale slide — **but it will lose points and credibility against 43 teams if shipped as-is** due to three critical defects:

1. **Ownership & originality fail (Disqualifying risk):** The mark is an **auto-traced recolor** of the Design.com AI concept (`482–495` cubic bézier commands, nearly identical silhouette to the "Draft" on `Brand_Rationale_Slide.png`, and an embedded **Anthropic C2PA AI manifest** inside `mark-master.svg`, `favicon.svg`, and the `srandc-short-*` SVGs). Worse, both `index.html` and `SRandC_Brand_Guide.pdf` display a bright-red warning box telling the reader to *"confirm with the instructor that this meets the requirement"* — an internal student note left inside a client deliverable.
2. **Broken downloads & internal leaks:** Every `<a download>` link and the `.zip` button in `index.html` call `e.preventDefault()` and fail outside `claude.ai` (`"Downloads are not available in this view. Open the guide on claude.ai to save files."`). The guide and PDF also leak internal paths (`intex-summaries/branding/`), `kit/docs/README.md` links to a private `claude.ai/artifact/...` URL and missing files, and `srca-app-icon-white-on-navy` uses the wrong navy (`#1F4E79` instead of `#0B3A7E`).
3. **16 px failure & "template" typography:** `favicon-16.png` blurs into an illegible smudge (the guide itself admits `"detail blurs"`), `favicon.svg` is a bloated **27.4 KB** auto-trace, and **League Spartan + Montserrat** creates a clean-but-generic student template look that directly conflicts with `SRC_DESIGN_SPEC_V2.md`'s **Fraunces + Montserrat** editorial system.

---

## 2. Brief Requirement Audit

| Official Brief Requirement | Status | Evidence from `brand-guide-v1` | Required Fix |
|---|---|---|---|
| **Full logo & compact icon, each in color, 1-color black, and 1-color white** | **PASS (with defects)** | All 6 required lockups (plus horizontal, `SR&C` short, reverse, and app icons — 23 total) exist in `kit/svg/`, `kit/png/`, and `kit/pdf/`. Text is properly outlined (`<text>` count = 0). **Defects:** `srca-app-icon-white-on-navy` uses stale `#1F4E79` instead of Flag Navy `#0B3A7E`; `-solomon-flag-reverse` uses undocumented `#3DB8F0` and `#5CC97F`; filenames mix `srca-*` (15 files) and `srandc-*` (8 files). | Fix `srca-app-icon-white-on-navy` background to `#0B3A7E`, document reverse tints in the color table, and standardize naming/wordmark rules. |
| **Legible at 16/32 px & printable in 1-color on cheap printers** | **FAIL (16 px) / PARTIAL (print)** | Visual inspection of `kit/favicon/favicon-16.png` shows the 3 figures, fingers, and yellow stripe blurring into an unreadable blob; `favicon-32.png` is borderline (hand fingers merge). `index.html` line 104 even admits: `16 px favicon only (detail blurs)`. 1-color black (`srca-icon-black.png`) has decent white gaps at large size, **but no real cheap-printer / photocopy proof exists**, and the thin wave gap at the bottom will close up below ~15 mm. | Rebuild the mark from clean geometric primitives with wider negative-space gaps, AND ship a dedicated simplified **16 px micro-cut favicon** (e.g., bold `SR&C` monogram or 3-stroke simplified emblem). Run a real B&W cheap-printer + photocopy test at 10–25 mm. |
| **Color palette with accessible contrast (WCAG 2.2 AA)** | **PASS (math) / FAIL (focus ring)** | Independent spot-check confirms **all 10 stated ratios are accurate** to 1 decimal place: Navy `#0B3A7E` on white = **10.93:1** (AAA), Blue `#0051BA` on white = **7.28:1** (AAA), Green `#1B6B33` on white = **6.57:1** (AA), Ink `#16202A` on white = **16.48:1** (AAA) & on Sand `#F7F3EA` = **14.88:1** (AAA), Slate `#56636F` on white = **6.16:1** (AA), Yellow `#FCD116` on Navy = **7.43:1** (AAA), Yellow on white = **1.47:1** (correctly flagged decoration-only). **Two issues:** (1) `kit/dev-kit/brand.css` line 34 sets `.btn:focus-visible { outline: 3px solid var(--src-yellow); }` — **1.47:1 on white**, which **fails WCAG 2.2 SC 1.4.11 (3:1)**; (2) Sky `#0A8FC7` (3.64:1) is in `brand.css` but missing from `index.html`, and there is no AA lagoon text token (`--lagoon-ink: #07729F` from Spec v2). | Change `.btn:focus-visible` in `brand.css` to `#0B3A7E` (10.9:1) or `#0A8FC7` (3.6:1, matching Spec v2). Add `--lagoon-ink: #07729F` (5.4:1) and align `#F7F3EA`/`#16202A` with `SRC_DESIGN_SPEC_V2.md` (`#F6F3EC`/`#142235`). |
| **Typography using free web fonts** | **CONFLICT** | League Spartan and Montserrat are both free (Google Fonts, SIL OFL), and `/field` correctly uses `system-ui` (0 KB). **However**, `index.html`, `brand.css`, and `head-snippet.txt` all specify **League Spartan + Montserrat**, directly contradicting `SRC_DESIGN_SPEC_V2.md` (**Fraunces + Montserrat**). | Lock **Fraunces + Montserrat** for the public site, `system-ui` for `/field`, and keep League Spartan outlined inside logo SVGs only (see Section 4). |
| **Guidance on photo style** | **PASS** | `index.html` (and PDF pp. 3–4) provides strong, practical Do/Don't rules: locally led adults working, no poverty porn, guardian consent for children, no full names with child faces, no stock photos of other countries, EXIF/GPS stripping, WebP ≤200 KB display / ≤40 KB thumb, and no autoplay video. **Minor gap:** does not explicitly state Spec v2's rule that children are **never the Home hero** and omits a caption format example (`First name, role · Place, Province`). | Add the "no children as Home hero" rule and standard caption format to match `SRC_DESIGN_SPEC_V2.md` §12. |
| **Cultural fit for the Solomon Islands** | **PASS (with honest pre-launch gate)** | Strong guardrails: flag colors without reproducing the flag/stars/diagonal, no clan/carving/shell-money motifs without permission, plain English ready for Solomon Pijin, Roviana photo-consent context, and explicit questions for SR&C's local staff. **Minor gap:** omits the CARE International (orange) / Solomon Water / United Way peer-differentiation check documented in `BRAND_PRESENTATION_REVIEW.md`. | Add a brief 2-line peer-clearance note (avoid CARE orange; never shorten to "Care" alone; verify locally with 3–5 Honiara staff before printing). |
| **Editable source plus SVG, PNG, and PDF exports** | **PARTIAL** | All 23 lockups exist in SVG, PNG, and PDF, plus full favicon set (`favicon.ico`, PNGs, SVG, maskable) and `kit/source/mark-master.svg` + `paths.json`. **However:** `mark-master.svg` is a **27.4 KB auto-traced bitmap** (495 path commands + C2PA metadata), not a clean hand-editable vector/Figma master, and `kit/docs/README.md` cites a missing `source/final-logo-reference.png`. | Replace `mark-master.svg` with a clean geometric vector (<3 KB, ~30–60 points per shape) + Figma `.fig` source, and strip all C2PA metadata from exports. |
| **SR&C owns all rights** | **FAIL (Critical)** | The mark is an auto-traced recolor of a Design.com AI logo-maker template, contains Anthropic C2PA metadata in source/exports, has no documented human Figma redraw, and `index.html` line 240 literally tells the client to *"confirm with the instructor that this meets the requirement."* | Either execute `LOGO_REMAKE_PLAN.md` (redraw from primitives + 2–3 signature details + Liam's human Figma pass) OR pivot to the original `Many Hands` mark already built in `docs/branding/concepts/many-hands/` (with 16 px gap fix + Figma pass). Replace the red warning box with a clean, signed IP assignment & provenance note. |

---

## 3. Top Issues, Ranked

### 1. [CRITICAL] Originality & Ownership Failure (Design.com Auto-Trace + Red "Ask Instructor" Box)
- **Originality verdict:** **Not different enough to be original or ownable.** Side-by-side on `kit/docs/Brand_Rationale_Slide.png`, the "Final" mark has the **exact same outline, posture, finger curves, and wave swoosh** as the Design.com AI "Draft" — only the colors changed. `kit/source/mark-master.svg` has **495 cubic bézier commands** across 10 paths (`151` commands on the hand alone) — unmistakable auto-trace output, not a clean redraw from primitives (`LOGO_REMAKE_PLAN.md` targeted 30–60 points per shape and 2–3 signature details; none were added).
- **Provenance & C2PA leak:** `mark-master.svg`, `favicon.svg`, and the `srandc-short-*` SVGs contain a **~7.7 KB Anthropic C2PA metadata block** (`xmlns:c2pa="http://c2pa.org/manifest"`). Meanwhile, `index.html` lines 238–241 and `SRandC_Brand_Guide.pdf` p. 4 display a red-bordered box reading *"adapted from a logo-maker template... confirm with the instructor that this meets the requirement."* A judge reading that in a client-ready PDF will immediately mark `CL-A05` ("SR&C owns all rights") as **FAIL**.

### 2. [CRITICAL] Broken Download Functionality & Internal File/URL Leaks
- **Every download link in `index.html` is broken locally and on any static host:** Lines 283–290 intercept every `<a download>` click with `e.preventDefault()` and rely on `window.claude?.use?.("downloads")`. Outside `claude.ai`, clicking any SVG/PNG/PDF link or `"Download the full kit (.zip)"` does nothing except display: *"Downloads are not available in this view. Open the guide on claude.ai to save files."*
- **Internal paths and private links leaked into client deliverables:**
  - `index.html` line 78 & `SRandC_Brand_Guide.pdf` p. 1: `Files: intex-summaries/branding/`
  - `kit/docs/README.md` line 3: `Comparison sheet: https://claude.ai/artifact/AKCtbND6c1FjGUwdhyz6Zo`
  - `kit/docs/README.md` lines 5, 15, 22–29, 32: references non-existent `source/final-logo-reference.png`, `previous-mark/`, `sketch-vector/`, and 6 unused palettes not present in `kit/`.
  - `kit/dev-kit/README.md`: references `head-snippet.html` (actual file is `head-snippet.txt`) and `icons/` (actual folder is `../favicon/`).
  - Top-level `svg/` folder duplicates all 23 `kit/svg/` files plus 7 leftover `*-island*.svg` files.
- **Note on image paths:** All `<img>` `src` and `<a>` `href` paths in `index.html` do resolve to existing files on disk (zero 404 image paths), so fixing the JS click handler immediately restores downloads.

### 3. [HIGH] Active Typography Conflict & "Template" Visual Feel
- `brand-guide-v1` locks **League Spartan + Montserrat**, contradicting `SRC_DESIGN_SPEC_V2.md` (**Fraunces + Montserrat**).
- **Guide & site feel verdict:** **Template look, not premium.** `index.html` and `SRandC_Brand_Guide.pdf` are clean and readable, but the combination of two geometric sans fonts, rounded bordered `.card` boxes on beige panels, a flat navy header with a 6 px yellow bar, and a generic "3 people + cupped hand" charity clip-art mark reads like a standard student/Canva template — not a $1M–$2M foundation brand.
- Additionally, `SRandC_Brand_Guide.pdf` is a raw browser print-to-PDF of `index.html`: it prints the non-functional web `"Download the full kit (.zip)"` buttons on p. 5 and awkwardly orphans the single word `"clan."` at the top of p. 4.

### 4. [HIGH] 16 px Favicon Failure & Bloated SVG Assets
- `kit/favicon/favicon-16.png` is illegible — the heads, arms, fingers, and yellow stripe collapse into a blurry smear.
- `kit/favicon/favicon.svg` is **27.4 KB** (and `srca-logo-full-solomon-flag.svg` is **51.6 KB**) because of auto-traced paths + C2PA metadata. On a low-bandwidth Solomon Islands site targeting `< 1 MB` (and `< 300 KB` for `/field`), shipping a 27–52 KB logo SVG is 10–30× heavier than a clean geometric SVG (~1–2 KB).

### 5. [MEDIUM-HIGH] Naming & Brand-Identity Inconsistency (`SR&C` vs `SRCA`, `AND` vs `&`)
- The full wordmarks spell **`SOLOMON RISE AND CARE`** (`AND`), while the short logos use **`SR&C`** (`&`), `index.html` prose uses **`Solomon Rise & Care Association`**, `site.webmanifest` mixes `"Solomon Rise and Care Association"` with `"SR&C"`, and `dev-kit/README.md` uses `"Solomon Rise and Care Association"`.
- Filenames split arbitrarily between `srca-*` (15 files) and `srandc-*` (8 files). Pick one rule and document it explicitly: **`Solomon Rise & Care Association`** / **`SR&C`** in all visible copy and wordmarks, and **`srca`** only for URLs, email, and file prefixes (or `srandc-*` consistently across all filenames).

### 6. [MEDIUM] Color & Accessibility Defects in `dev-kit` and Reverse Assets
- `kit/dev-kit/brand.css` line 34 uses `var(--src-yellow)` (`#FCD116`) for `.btn:focus-visible` outline — **1.47:1 on white**, failing WCAG 2.2 AA non-text contrast (3:1).
- `kit/svg/srca-app-icon-white-on-navy.svg` (plus PNG/PDF) uses `#1F4E79` (abandoned `trust-navy`) instead of Flag Navy `#0B3A7E`.
- `-solomon-flag-reverse` SVGs introduce `#3DB8F0` and `#5CC97F`, which are missing from the guide's color table and `brand.css`.
- Neutrals drift slightly from `SRC_DESIGN_SPEC_V2.md` (`#F7F3EA` vs `#F6F3EC`, `#16202A` vs `#142235`), and `--lagoon-ink: #07729F` (needed for AA Water & Shelter text) is missing from `brand.css`.

---

## 4. Clear Decision: League Spartan vs. Fraunces

**Decision: Adopt `Fraunces` (headings, mission statement, impact numerals) + `Montserrat` (body and UI) for the public site, `system-ui` for the `/field` PWA, and keep `League Spartan` strictly outlined inside the logo SVGs (never loaded as a web font).**

**Why:**
1. **Separates Team 4-07 from 43 competing teams:** `SRC_DESIGN_SPEC_V2.md` analyzed 39 live nonprofit websites and found that pairing two geometric sans-serifs (`League Spartan + Montserrat`) is the #1 visual tell of a generic student/Canva template. Top-tier nonprofits (charity: water, Kiva, Farm Africa, Splash) pair an editorial serif with a clean sans.
2. **Built for SR&C's core proof points:** `Fraunces` (free on Google Fonts, SIL OFL, variable `opsz`/`wght`, set `SOFT 50`, `WONK 0`) delivers authoritative, warm headlines, a distinctive italic for single emphasis words, and crisp `lining-nums tabular-nums` numerals for the live impact stat band (`977`, `105`, `110`).
3. **No performance penalty:** Because the logo wordmarks are already outlined vector paths, removing League Spartan from `<head>` keeps the public site at **2 font families** (Fraunces + Montserrat, `font-display: swap`), while `/field` stays at **0 KB** (`system-ui`).
4. **Zero contradiction at handoff:** Aligning `brand-guide-v1`, `brand.css`, `head-snippet.txt`, and `app/public/css/tokens.css` on **Fraunces + Montserrat** ensures judges never see a brand guide that contradicts the live `srca.life` site.

---

## 5. Top 8 Fixes (Owner: Liam)

| Priority | Fix | Owner | Target Artifact(s) |
|---|---|---|---|
| **1** | **Resolve logo originality & IP ownership:** Either execute `LOGO_REMAKE_PLAN.md` (redraw from clean geometric primitives ~30–60 pts/shape + 2–3 signature details + Liam's documented Figma pass) OR adopt the original `Many Hands` vector concept (with widened 16 px gaps + Figma pass). Strip all C2PA metadata, save the `.fig` + clean `mark-master.svg` (<3 KB), and replace the red *"confirm with the instructor"* warning box with a clean, signed Team 4-07 rights-transfer & provenance statement. | **Liam** | `kit/source/`, `kit/svg/`, `kit/png/`, `kit/pdf/`, `index.html`, `SRandC_Brand_Guide.pdf` |
| **2** | **Fix broken downloads & remove all internal/Claude leaks:** Remove the `window.claude` download blocker in `index.html` (let native `<a download>` work and generate client-side ZIP via JSZip `URL.createObjectURL` fallback). Remove `intex-summaries/branding/`, the `claude.ai/artifact/...` link, references to missing files (`final-logo-reference.png`, `previous-mark/`), and the duplicate top-level `svg/` folder (including leftover `*-island*.svg` files). | **Liam** | `index.html`, `kit/docs/README.md`, `kit/dev-kit/README.md`, `svg/` |
| **3** | **Switch web typography to Fraunces + Montserrat (`SRC_DESIGN_SPEC_V2.md`):** Update the Typography section, `brand.css`, and `head-snippet.txt` to load `Fraunces` (headings/stats) + `Montserrat` (body/UI), keep `League Spartan` outlined in logos only, and keep `system-ui` on `/field`. | **Liam** | `index.html`, `kit/dev-kit/brand.css`, `kit/dev-kit/head-snippet.txt`, `SRandC_Brand_Guide.pdf` |
| **4** | **Ship a legible 16 px micro-cut favicon & slim SVG icons:** Create a simplified 16 px favicon (bold `SR&C` monogram or simplified mark) so `favicon-16.png` and `favicon.ico` read cleanly in browser tabs, and bring `favicon.svg` down from 27.4 KB to <2 KB. | **Liam** | `kit/favicon/*` |
| **5** | **Fix WCAG focus-ring & color token defects:** Change `.btn:focus-visible` in `brand.css` from yellow `#FCD116` (1.47:1 fail) to `#0A8FC7` or `#0B3A7E`. Fix `srca-app-icon-white-on-navy` background from `#1F4E79` to Flag Navy `#0B3A7E`. Add `--lagoon-ink: #07729F`, document reverse tints (`#3DB8F0`, `#5CC97F`), and unify Sand/Ink hexes with `SRC_DESIGN_SPEC_V2.md`. | **Liam** | `kit/dev-kit/brand.css`, `kit/svg/srca-app-icon-white-on-navy.*`, `index.html` |
| **6** | **Standardize naming (`SR&C`, `&` vs `AND`, filenames):** Decide whether the full wordmark uses `SOLOMON RISE & CARE` (matching `SR&C` and the brief) or `AND`, then make `index.html`, `site.webmanifest`, `dev-kit/README.md`, and all filenames (`srandc-*` vs `srca-*`) 100% consistent (with a 1-line note explaining `SR&C` brand vs `srca.life` domain). | **Liam** | All lockups, `site.webmanifest`, `README.md`, `index.html` |
| **7** | **Produce a clean print-formatted `SRandC_Brand_Guide.pdf`:** Add `@media print` rules (hide the interactive `"Download the kit"` section, prevent card page-break splits so `"clan."` isn't orphaned) and re-export a crisp 3–4 page client-ready PDF. Also fix `dev-kit/README.md` (`head-snippet.txt`, `../favicon/`). | **Liam** | `index.html`, `kit/docs/SRandC_Brand_Guide.pdf`, `kit/dev-kit/README.md` |
| **8** | **Run real-world 1-color cheap-printer + Android verification & add photo/cultural polish:** Print 1-color black lockups at 10–25 mm on a cheap B&W printer (plus 1 photocopy pass) and inspect the app icon on a budget Android screen. Add Spec v2's "no children as Home hero", caption format (`First name, role · Place, Province`), and CARE/peer-clearance note to the guide. | **Liam** | `index.html`, `SRandC_Brand_Guide.pdf`, print/device proof photo |
