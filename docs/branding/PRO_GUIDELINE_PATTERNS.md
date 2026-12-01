# Pro Brand Guideline Patterns: what SR&C borrows

**TL;DR**
- Every professional brand book we read follows one order: **who we are → logo → color → type → imagery → voice → partners → applications → downloads and contact**. SR&C's guidelines use the same order in about 12 pages.
- The sources agree on **method** more than on numbers. Clear space is measured in a unit taken from the logo. Minimum sizes are set for each lockup in both mm and px. Misuse is shown as a labelled grid. Each color gets 4 formats. Photos follow a strict **consent-and-dignity** policy, which comes from NGO ethics policies rather than the brand books.
- None of the brand books gives **WCAG ratios, color-usage percentages, file naming, or favicon/OG sizes**. We take those from W3C, platform docs, and practitioner guides. Section 5 is our concrete spec.

## 1. Sources
"Read" means our research agents opened and read the full text. "Partial" means they read only part of it. "No" means seen in search results only, and **no rule here relies on it**.

| Org | What | Read? |
|---|---|---|
| charity: water | [Brand Book 2016, 86 pp](https://nonprofitf22.classes.andrewheiss.com/files/branding/brandbook-2016.pdf) (copy of the file on their [media page](https://www.charitywater.org/media)), plus [Puddle guidelines](https://charitywater.github.io/cw-puddle/guidelines) | yes |
| WaterAid | [Ethical Image Policy v3, 2018](https://dignifiedstorytelling.com/wp-content/uploads/2021/01/wateraid-ethical-image-policy-may-2019.pdf), plus [agency case study](https://www.thechase.co.uk/projects/wateraid/) | yes (visual identity guide is not public, so we have no WaterAid logo or color rules) |
| UNICEF | [Brand Book 4.0, 2024](https://grafisk-portal.unicef.dk/wp-content/uploads/2024/09/brandguide-4.0.pdf), [v1.1, 2017](https://www.unicef.org/argentina/sites/unicef.org.argentina/files/2018-04/2.1%20ES%20Brand_Book_2017_V1_1.pdf), [2012 logo chapter](https://www.unicef.org/jordan/media/7171/file/ANNEX_H_-_UNICEF_logo_guidelines.pdf_.pdf) | yes |
| UNICEF USA | [Brand Guidelines v1.0, 2017](https://www.unicefusa.org/sites/default/files/UNICEF%20USA%20BrandGuidelines_v1.0.pdf) | yes |
| Mercy Corps (now Prosper Global) | [Brand Book 2015 excerpt, 17 pp](https://mercycorps.org/sites/default/files/2023-10/202310_mercycorps_dams_rfp_brandguidanceexample.pdf), plus [cause-marketing page](https://www.prosperglobal.org/cause-marketing-guidelines) | partial (excerpt only, out of date; used for structure) |
| Habitat for Humanity | [Brand User Guide US, 2021, 113 pp](https://habitatocala.org/wp-content/uploads/2023/09/HFHMC-US-Brand-Guide-1.pdf) | yes |
| American Red Cross | [Brand standards poster 2012](https://www.redcross.org/content/dam/redcross/atg/PDFs/Corporate_and_Foundation_Partners/Red_Cross_Brand_Standards.pdf) and [2013 poster](https://redcross.org/content/dam/redcross/enterprise-assets/pdfs/77309-Brand-Identity-Poster-FINAL.pdf) | yes (1-page summaries only) |
| Oxfam Australia / Oxfam | [Ethical Images and Stories Policy 2017](https://acfid.asn.au/wp-content/uploads/2022/06/MCO1-Oxfam-Austrralia-Ethical-Images-and-Stories-Policy-2017-APPROVED.pdf); [2025 guidelines landing page](https://policy-practice.oxfam.org/?p=12048) | yes; partial (landing page only) |
| Dóchas | [Guide to Ethical Communications 2023](https://admin.concern.net/sites/default/files/documents/2023-10/Dochas%20Ethical%20Guide%20Final.pdf) | yes |
| IFRC | [Logo](https://brand.ifrc.org/ifrc-brand-system/basics/logo) and [colour](https://brand.ifrc.org/ifrc-brand-system/basics/colour) pages | yes |
| NASA | [Graphics Standards Manual 1976](https://www.nasa.gov/wp-content/uploads/2015/01/nasa_graphics_manual_nhb_1430-2_jan_1976.pdf) | yes |
| Spotify, Atlassian, Mailchimp | [Spotify design](https://developer.spotify.com/documentation/design); Atlassian [logos](https://atlassian.design/foundations/logos), [color](https://atlassian.design/foundations/color), [type](https://atlassian.design/foundations/typography); Mailchimp [assets](https://mailchimp.com/about/brand-assets/) and [style guide](https://styleguide.mailchimp.com/) | yes (Atlassian's clear-space rule came from a search snippet only) |
| Platform specs | [W3C WCAG 2.2 SC 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [web.dev manifest](https://web.dev/articles/add-manifest) and [maskable](https://web.dev/articles/maskable-icon), [Meta OG images](https://developers.facebook.com/docs/sharing/webmasters/images/), [Google favicon](https://developers.google.com/search/docs/appearance/favicon-in-search), [Evil Martians favicon](https://evilmartians.com/chronicles/how-to-favicon-in-six-files-that-fit-most-needs) | yes |
| Practitioner guides | Frontify, Vistaprint, Inkbot, Ebaq, Exclaimer, gmapswidget, Advocate Health naming, Red Hat co-branding, UK Gov print type | yes |
| **Not read, not used** | Save the Children 2011, Uber, UNICEF USA photo guide, full Oxfam 2025 PDF, Devex, Acolad (60/30/10), Meta partner page, Bruny-Groth articles | no |

## 2. Sections every pro brand book includes
Key: **Y** = has the section, **~** = thin or partial, **–** = missing, **?** = not in the excerpt we read.
Column abbreviations: c:w = charity: water, UNI = UNICEF 4.0, U-USA = UNICEF USA, HAB = Habitat, MC = Mercy Corps, ARC = American Red Cross.

| Section | c:w | UNI | U-USA | HAB | MC | ARC | NASA |
|---|---|---|---|---|---|---|---|
| Story, mission, values, personality | Y | Y | ~ | Y | Y | – | ~ |
| Voice and tone | Y | Y | – | Y | Y | Y | – |
| Logo anatomy and versions | Y | Y | Y | Y | Y | Y | Y |
| Clear space and minimum size | Y | Y | Y | Y | Y | Y | ~ |
| Misuse ("don'ts") grid | Y | Y | Y | Y | Y | ~ | Y |
| Color specs | Y | Y | Y | Y | Y | Y | Y |
| Color usage and hierarchy | ~ | Y | Y | Y | Y | Y | Y |
| Typography (families plus fallback) | Y | Y | Y | Y | Y | Y | Y |
| Type scale (sizes) | – | ~ | Y | ~ | ~ | – | ~ |
| Photography style | Y | Y | – | Y | Y | – | ~ |
| Photo ethics and consent | ~ | Y | – | ~ | ~ | – | – |
| Icons and illustration | Y | Y | – | Y | ? | – | – |
| Applications and templates | ~ | Y | – | Y | Y | – | Y |
| Co-branding and partners | Y | Y | Y | Y | Y | – | – |
| Sub-brands and programs | Y | Y | Y | Y | ? | – | ~ |
| Editorial style, word list, boilerplate | Y | ~ | ~ | Y | ? | – | – |
| Downloads hub and contact | Y | Y | Y | Y | Y | – | Y |

WaterAid, Oxfam and Dóchas wrote separate **ethics policies** covering consent, children, editing, metadata and review dates. That is the photo chapter the brand books themselves don't have.

## 3. Specific standards they set
**Logo clear space.** Every source measures it in a unit taken from the mark, never a fixed mm value. The range runs from **0.5×** (half the icon height: charity: water, Spotify) to **2×** (UNICEF uses 2 emblem widths, Habitat 2 cap-heights with 1 as the absolute minimum, Red Cross 2 symbol arms, Mercy Corps 2 capital Ms). Practitioner guides recommend 1–1.5×. UNICEF USA and Red Cross ship their logo files with the clear space already built in.

**Minimum size.** Set per lockup, in px and print units. **Full lockup:** 40–225 px, about 7–35 mm (Mercy Corps 40–65 px / 10–16 mm, UNICEF USA 60 px / 19 mm, Spotify 70 px / 20 mm, charity: water 145 px / 35 mm, UNICEF 225 px / 35 mm). **Icon alone:** 15–24 px, about 4–6 mm (charity: water 15 px / 3.8 mm, Spotify 21 px / 6 mm); favicons go to 16 px.

**Misuse sheet.** A grid of 7–16 wrong examples, each labelled. Almost every source bans: stretching, recoloring, effects or shadows, outlining, rotating, rearranging or separating parts, retyping the name, adding words, unofficial boxes, busy or low-contrast backgrounds, and low-res files. Some sources add their own: never over a child's face (UNICEF), never inside a sentence (Mercy Corps, Spotify), no grayscale or tints (Habitat), no logos for individual programs (Habitat, UNICEF).

**Color specs.** The standard is **HEX + RGB + CMYK + Pantone** (charity: water, Habitat, Mercy Corps, UNICEF USA, Red Cross), with a note on which format suits which job. Habitat treats CMYK as a starting point to confirm with the printer; Atlassian names colors as tokens with light and dark values. Palettes run from 2 primaries plus 4–6 accents down to 1 hero color plus neutrals (UNICEF 2024).

**Color ratios.** No source we read gives percentages. All of them rank colors instead: the hero color dominates, accents are used sparingly and never outweigh it, and tints are allowed only where defined. Red Cross shows a balance diagram. NASA gives a "which logo color on which background" matrix. The 60/30/10 rule appeared only in a search result.

**Accessibility.** None of the nonprofit brand books states WCAG numbers; their guidance is qualitative (use high contrast, use reversed type sparingly). Numbers come from W3C and Atlassian: **4.5:1 for body text, 3:1 for large text (≥24 px, or ≥18.5 px bold) and for UI**, and never use color alone to carry meaning. Mailchimp adds alt text on every image, one H1 per page, descriptive link text, and captions on video.

**Type scale.** One primary sans, an optional serif, and a named free or system fallback. Numbers are rare: UNICEF USA web body 15 px / 1.5, print 9/12 pt; Atlassian body 16/24, headings 32 down to 12; Mercy Corps print body 10–12 pt; UK Gov A4 body ≥12 pt, headings ≥16 pt. Shared rules: left-aligned, sentence case, emphasis with one variable at a time, no skipped heading levels.

**Photography.** Dignity and agency, never pity, everywhere. Detailed rules come from WaterAid, Oxfam, Dóchas and UNICEF:
- Consent is informed, recorded on paper or video, in the local language, and can be refused or withdrawn.
- Under 18: guardian consent plus the child's agreement; first name and broad location only; no GPS of homes; no adult alone with a child.
- Eye level or below; no props, signs or scripted thank-yous; no darkening, flipping, composites or AI edits.
- Present-tense captions only for photos ≤18 months old (WaterAid); retire people photos after 3 years (Habitat).
- Store consent, date and place with each image; run a 4–5 question check before publishing.

**Voice.** Traits are written as **"X, not Y"** pairs (Habitat, Mercy Corps, Mailchimp). charity: water adds numbered writing rules, bad/good copy pairs, a "words not to use" list (for example "people", not "villagers"), and boilerplate in short and long versions. Other rules: people-first language and never "victims" (Mailchimp, Oxfam); "with" families, not "for" them (Habitat); one call to action per post.

**Co-branding.** Only approved partners may use the logo. In a two-logo lockup, both logos are roughly equal in visual size, the lead brand goes left or on top, a thin divider sits between them, and each keeps its own clear space (Habitat, Red Hat, UNICEF). With several partners, use an evenly spaced row, alphabetical or by tier, in one-color versions. Some sources fix the wording ("X supports Org") and offer a separate "supporter" logo for fundraisers. WaterAid bans donor-branded props in community photos.

**Applications.** Letterhead, cards, email signature, social posts, report covers and certificates (UNICEF, Habitat, NASA). Web specs from platform docs: favicon ICO 32 + SVG + 180 apple-touch; manifest 192 + 512 + a 512 maskable icon (artwork inside a center circle of 40% radius); OG image 1200×630 (minimum 600×315); email signature ≤600 px wide, logo about 200 px, under 50 KB.

**Files and naming.** No brand book gives a naming convention; they name **one download hub and one contact** (NASA names a single coordinator). Practitioner guides: names go general to specific, lowercase with hyphens, never "final-final"; folders by variant then color; a "which file do I use" readme; SVG/PNG for screen, PDF for print, plus an editable master.

## 4. What we'll adopt for SR&C
**Book order (about 12 pp).** Who we are (mission, 3 pillars, values, voice, 25- and 60-word boilerplate) → Logo → Color → Type → Photos and icons → Partners → Applications → Kit and contact. Open with a version box (version, owner, date, next review).

**Clear space.** **X = half the icon's height**, kept clear on all four sides of the full logo. The icon-only mark keeps X/2. Files ship with the clear space built in.

**Minimum sizes.** Full horizontal **25 mm / 120 px** · full stacked **18 mm / 80 px** · icon **6 mm / 24 px**. **Favicon:** a separate, simplified 16 and 32 px drawing of the icon, no wordmark or fine detail. **1-color cheap print:** add 20% to every print minimum (ink spreads).

**Misuse grid (picture + correct version for each).** Don't: (1) stretch or squash; (2) recolor, or use 2 colors in the 1-color version; (3) rotate, tilt or flip; (4) add shadows, glows, gradients or bevels; (5) use outline-only or hollow versions; (6) rearrange, resize or separate parts (the icon alone is its own approved lockup); (7) retype the wordmark or swap its font; (8) add a tagline, country or extra words; (9) place on a busy photo or a background below 3:1; (10) put it in an unofficial shape or box; (11) use screenshots or upscaled low-res files; (12) go below minimum size; (13) place it over a person's face, especially a child's.

**Logo by background.** Light → color or black · dark or brand color → white · photo → white on a solid panel · 1-color print → black only.

**Color spec format.** One row per color: name · role · HEX · RGB · CMYK · closest Pantone (optional; confirm with the printer) · 1-color substitute. 5–7 colors: 1 primary, 1 secondary, 1 accent, 2 neutrals (ink, paper), optional alert. Also shipped as CSS and JSON tokens.

**Usage ratio (our choice; no source states one).** About 60% paper/neutral, 30% primary, 10% accent. The accent is never body text. No tints except ones we define (e.g. a 10% primary background).

**Contrast table.** Columns: Foreground | Background | Ratio | Body 4.5 ✓/✗ | Large 3.0 ✓/✗ | UI 3.0 ✓/✗ | Approved use. Only pairs that pass are listed as approved. Never use color alone to carry meaning.

**Type.** 1 Google Fonts heading face + 1 body face, plus a system font stack for the field app.
- Screen (rem, about 1.25 step): body 16/24 · small 14/20 · caption 12/16 (labels only) · H3 20/28 · H2 24/32 · H1 32/40 mobile, 40/48 desktop.
- Print: body ≥12 pt on flyers, ≥10 pt on receipts; headings ≥16 pt.
- One H1 per page, no skipped levels, left-aligned, sentence case, about 70 characters per line, no all-caps body.

**Photo do / don't.**
- **Do:** get consent first (written or voice-recorded, in Pijin or the person's language, through local staff); explain that photos go on Facebook worldwide, that saying no won't affect services, and how to withdraw (named contact); show local staff and leaders doing the work; shoot at eye level; use current, real SR&C photos; caption with first name, role and province; store consent, date and place with each file.
- **Don't:** use kids as the hero image; photograph under-18s without guardian consent plus the child's agreement; publish children's surnames, village or school, or GPS; use pity or poverty framing or tight crops of distress; use props, signs, scripted thank-yous or donor logos in community photos; darken, flip, composite or AI-edit; use stock or AI art; use present-tense captions on photos older than 18 months.
- **Before publishing, check 4 things:** true? consented? free of stereotypes? safe and private?

**Voice.** Warm, not sentimental · plain, not childish · hopeful, not hyped · local-led, not savior.
- Grade 5–7 English: about 15-word sentences, common words, active voice.
- Say "we work **with**"; people-first language; never "victims", "the poor" or "villagers"; "can", not "will", for results.
- Check every number; one call to action per post; keep a short "words not to use" list; "Solomon Rise & Care" first, then "SR&C".

**Co-branding (Orchard Charities, World Vision, others).**
- **Lockup:** SR&C left or on top, partner right or below, equal visual height, thin divider, at least 2X space each side; one-color versions of both when colors clash.
- **Several partners:** evenly spaced alphabetical row, SR&C separate and leading. Wording: "Supported by …" or "In partnership with …".
- Partners use our logo only with SR&C's written OK and the official file. Never the SR&C logo on products, or partner logos in community photos. The partner's own rules govern their logo.

**Applications (each gets a mock-up in the book).**
- **Site header:** logo top-left, about 40 px tall, 44 px tap target. Plus the favicon set.
- **App icon and splash:** 512 maskable icon, artwork in the safe zone on a solid color; splash centers the icon.
- **Facebook:** share card 1200×630, key content centered, logo bottom-right; avatar = icon, safe inside a circle crop.
- **Email signature:** ≤600 px wide, logo PNG at 2× shown ≤200 px wide, under 50 KB, contact details as live text.
- **1-color A4/A5 flyer and receipt:** solid black only, no light tints.

**Kit folder and naming.** Lowercase with hyphens. File names start with `srac-` so they still make sense outside their folder.

```
srac-brand-kit/
  README.md                       which file to use, contact, version
  logo/full/  srac-full-{color,black,white}.{svg,png,pdf}
  logo/icon/  srac-icon-{color,black,white}.{svg,png,pdf}
  favicon/    favicon.ico (16+32), favicon-16.png, favicon-32.png, icon.svg,
              apple-touch-icon.png (180), icon-192.png, icon-512.png,
              icon-512-maskable.png, site.webmanifest
  color/      tokens.css, tokens.json, palette.pdf (with contrast table)
  fonts/      FONTS.md (names, Google Fonts links, weights, OFL license, fallback stack)
  templates/  og-share-1200x630, email-signature, flyer-a4-1color, receipt-1color
  source/     editable masters
  archive/    old versions (never used live)
```

PNG exports: transparent background, full logo 1000 px wide, icon 512 px.

## 5. Guardrail
We borrow structure and standards only. No other organization's logos, art, layouts or text are used, and SR&C owns everything in its kit.
