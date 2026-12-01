# SR&C Website Design Spec v2: from "template" to premium

**TL;DR**
- **Fix the three template tells:** replace the gradient hero with a real, consented photo of local staff, or with a bold typographic hero on navy with a map of the islands. Replace the small type with a steep fluid scale (hero up to 96px, body 18px). Replace the equal bordered cards with full-width colour bands, one designed stat band and alternating photo panels.
- **Fonts:** change to **Fraunces** (a free serif, for headlines and big numbers) plus **Montserrat** (body and UI). League Spartan stays only inside the logo artwork. Colour is about 70% white or sand, 20% navy, 8% pillar colours and 2% sun yellow. Yellow is only ever the Donate button, map dots and the "rise line".
- **Signature:** one ownable motif, the **rise line**, a rising diagonal taken from the flag. Trust is built into every page: a "Last updated" date and a source line under each number, a map of the real sites, and a "where your dollar goes" sentence.

Research basis: [`NONPROFIT_SITE_STUDY.md`](./NONPROFIT_SITE_STUDY.md) (39 verified sites). "← *Site*" marks the site that inspired each decision. **[TBD]** marks a value SR&C must supply. We never invent numbers, costs or registrations.

---

## 1. Design principles (use these to settle arguments)
1. **Real people, named.** Every photo shows a real Solomon Islander with consent and a caption giving name, role and place. ← GiveDirectly, UNICEF Pacific, Pump Aid
2. **Locally led voice.** Solomon Islanders are the subject of the sentence; SR&C is the support. ← Australian Volunteers, Live & Learn
3. **Proof over claims.** Every number has a date and a source, and physical work shows up on a map. ← charity: water, Our World in Data, The Water Project
4. **One idea per section.** One message, one primary action. ← Fred Hollows, Water Mission
5. **Restraint is the premium.** Large type, lots of space, a neutral base and one accent. ← GiveDirectly, Obama Foundation, BRAC

---

## 2. Type system

### Decision: Fraunces + Montserrat (two families, both free on Google Fonts)
- **Why we're changing:** League Spartan + Montserrat are two geometric sans faces, and that pairing is the "template" look the research flagged. 6 of the 8 education sites and every award winner pair a serif or display face with a sans. ← Kiva, Farm Africa, Splash, charity: water (Kazimir Text)
- **Fraunces** (variable: `opsz`, `wght`, `SOFT`, `WONK`) is warm and editorial, has a good italic for emphasis words, and has strong numerals for the stat band. Set `SOFT 50` and `WONK 0` so it reads as friendly and not quirky.
- **Montserrat stays** for body and UI. It's already in the brand kit and works in production (The Water Project). We fix it by setting it **larger (18px)** and never using it for display text.
- **League Spartan** lives only inside the outlined logo SVG, so it is not loaded as a web font. It's never set as live text, which keeps the site to 2 families. ← Living Goods: 4 families looks generic
- **Field app:** uses the system font stack (from the brand brief, to keep page weight down). This spec covers the public site.
- **Fallback (Plan B), only if the team insists on League Spartan:** use it only at 64px and up, weight 800, letter-spacing -0.03em, Hand in Hand style, with Fraunces italic for quotes. Never use it under 32px.

Load: `Fraunces:ital,opsz,wght@0,9..144,300..700;1,9..144,400..600` and `Montserrat:wght@400;500;600;700`. Set `font-display: swap`. Preload only the Fraunces roman.

### Scale (desktop max → phone min; fluid between 375px and 1440px)

| Token | Font / weight | Size | Line-height | Letter-spacing | Use |
|---|---|---|---|---|---|
| `display` | Fraunces 600, opsz 144 | `clamp(2.75rem, 1.61rem + 4.88vw, 6rem)` (44 → 96px) | 1.02 | -0.025em | Home hero only |
| `h1` | Fraunces 600, opsz 144 | `clamp(2.5rem, 1.8rem + 3vw, 4.5rem)` (40 → 72px) | 1.05 | -0.02em | Interior page titles |
| `h2` | Fraunces 500, opsz 96 | `clamp(2rem, 1.56rem + 1.88vw, 3.25rem)` (32 → 52px) | 1.1 | -0.015em | Section headings |
| `h3` | Fraunces 500, opsz 48 | `clamp(1.5rem, 1.32rem + 0.75vw, 2rem)` (24 → 32px) | 1.2 | -0.01em | Panel and story titles |
| `h4` | Montserrat 700 | `clamp(1.25rem, 1.2rem + 0.19vw, 1.375rem)` (20 → 22px) | 1.3 | -0.005em | Sub-heads, card titles |
| `h5` | Montserrat 700 | 18px | 1.35 | 0 | Form groups, footer heads |
| `h6` | Montserrat 600 | 16px | 1.4 | 0 | Minor labels |
| `mission` | Fraunces 350, opsz 96 | `clamp(1.75rem, 1.15rem + 2.6vw, 3.5rem)` (28 → 56px) | 1.18 | -0.015em | The giant mission sentence ← Malala, Prosper Global |
| `stat` | Fraunces 600, opsz 144, `lining-nums tabular-nums` | `clamp(3.5rem, 2.09rem + 6.01vw, 7.5rem)` (56 → 120px) | 0.95 | -0.03em | Impact numerals ← Room to Read 63px w800, charity: water serif stats |
| `lead` | Montserrat 400 | `clamp(1.1875rem, 1.08rem + 0.47vw, 1.5rem)` (19 → 24px) | 1.5 | 0 | Intro paragraph under h1/h2 ← Educate! 23px |
| `body` | Montserrat 400 | 17px phone / 18px desktop (`clamp(1.0625rem, 1.03rem + 0.12vw, 1.125rem)`) | 1.65 | 0 | Body copy, max 68ch |
| `small` | Montserrat 500 | 15px | 1.5 | 0.005em | Captions, footnotes, "how we count" |
| `micro` | Montserrat 500 | 13px | 1.45 | 0.01em | Source lines, legal (the minimum size) |
| `eyebrow` | Montserrat 700, uppercase | 13px | 1.2 | 0.14em | Above every h2 ← Water Mission, Water for Good, TechnoServe |
| `button` | Montserrat 700 | 16px | 1 | 0.01em | Sentence case, not all caps |

**Rules**
- **Emphasis word:** one Fraunces *italic* word or phrase per headline at most. On navy it may be sun yellow; on white it stays navy. ← Water for Good, charity: water (Domaine Bold Italic)
- Headlines are sentence case. No all-caps headlines; uppercase is reserved for eyebrows.
- Measure: body text max `68ch`; lead text max `52ch`; hero headline max `14ch`.
- Never use weights below 400 in Montserrat. Never set body text under 17px.

---

## 3. Colour

### Tokens

```css
:root {
  /* brand (from the flag) */
  --navy: #0B3A7E;        /* org colour: headings, dark bands, footer */
  --navy-deep: #072A5C;   /* footer, hover on navy buttons */
  --blue: #0051BA;        /* pillar: Education */
  --lagoon: #0A8FC7;      /* pillar: Water & Shelter (graphics, large text only) */
  --lagoon-ink: #07729F;  /* lagoon for body-size text on white */
  --green: #1B6B33;       /* pillar: Job Creation */
  --sun: #FCD116;         /* ACTION ONLY: Donate, map dots, rise line */
  --sun-hover: #E8BD00;
  /* neutrals */
  --white: #FFFFFF;
  --sand: #F6F3EC;        /* warm off-white section band ← Kiva #f3f1ef, Room to Read parchment */
  --mist: #EAF4F9;        /* pale lagoon tint band */
  --ink: #142235;         /* body text (navy-black) */
  --ink-2: #4A5668;       /* secondary text */
  --rule: #D9DEE5;        /* hairlines only */
}
```

### Usage ratio per page (approximate, by area)

| Share | Colours | Where |
|---|---|---|
| **~70%** | white `--white` + `--sand` + `--mist` | Most sections; alternate white and sand |
| **~20%** | `--navy` (`--navy-deep` in the footer) | Stat band, give band, one dark hero or panel, headings |
| **~8%** | `--blue` / `--lagoon` / `--green` | **Pillar coding only**: eyebrows, the pillar's numeral underline, map pins, illustrations |
| **≤2%** | `--sun` | Donate button, map dots, rise line, one italic emphasis word on navy |

← Water Mission (about 50% white, 35% navy/blue, one accent block); GiveDirectly (about 85% neutral); Fred Hollows (accent under 10%)

### Yellow rules (the strictest rules in this spec)
- **Never put yellow text on white or sand** (contrast about 1.5:1, which fails). Yellow text is allowed only on navy (about 7.4:1).
- **Never use yellow as a section background.** The largest yellow area allowed is a button or a 6px stripe.
- **One yellow button per viewport.** If you can see two, one of them should be navy.
- The yellow Donate button always has **navy text** (about 7.4:1), never white. ← Room to Read (yellow Donate with dark text)

### Contrast pairs (calculated; confirm with a checker before ship)

| Pair | Ratio (approx.) | Allowed for |
|---|---|---|
| navy on white | ~10.9:1 | All text |
| ink on sand | >12:1 | All text |
| blue on white | ~7.3:1 | All text, links |
| green on white | ~6.6:1 | All text |
| lagoon-ink on white | ~5.4:1 | All text |
| lagoon on white | ~3.6:1 | **Large text (24px+) and graphics only** |
| white on lagoon | ~3.6:1 | **Large text only.** No buttons with white labels on lagoon |
| sun on navy | ~7.4:1 | Emphasis words, numerals, underlines |
| navy on sun | ~7.4:1 | The Donate button label |

**Pillar colour map (used everywhere):** Education = blue · Water & Shelter = lagoon (lagoon-ink for text) · Jobs = green · Whole organisation = navy.

---

## 4. Layout grid + spacing

- **Grid:** 12 columns. Content max **1200px**. Outer margin `clamp(16px, 5vw, 80px)`. Gutter 24px on desktop, 16px on phones.
- **Asymmetric by default.** Use 7/5 and 5/7 splits, or `1.1fr / 0.9fr` for the hero. Never put equal 4/4/4 cards in the middle of a page. ← Brooklyn Org (24-col), Water for Good
- **Full-bleed bands:** the section background runs edge to edge and the content inside sits on the grid.
- **Spacing scale (4px base):** `4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 160`.
  - Section padding: `clamp(64px, 9vw, 144px)` top and bottom.
  - Eyebrow to h2: 12px. h2 to lead: 24px. Lead to body or CTA: 32px.
  - Space between stacked items in a section: 48 to 64px.
- **Radius:** `0` for full-bleed photos and bands; `4px` for buttons, inputs and inline images; `999px` only for filter chips and toggles. No rounded "card" boxes.
- **Shadows:** none on content. One soft shadow (`0 8px 24px rgb(11 58 126 / .12)`) only on floating UI: the sticky header after scroll, the give widget over a photo, and map popovers.
- **Breakpoints:** 480 / 768 / 1024 / 1280. Design phone-first at 375px with a 16px gutter and no horizontal scroll.

### The motif: the rise line
- A **rising diagonal** (bottom-left → top-right, about 8°), in the direction of the yellow band on the flag. It also means "Rise". It is not the flag itself: no stars and no blue/green triangles.
- It is used in exactly these places:
  1. **Section edge:** the bottom edge of the hero and the top edge of the give band are cut at a rise (`clip-path: polygon(0 0, 100% 0, 100% 100%, 0 calc(100% - 4vw))`).
  2. **Rise line:** a 6px `--sun` stripe along that cut edge. Use it on 2 places per page at most.
  3. **Stat underline:** a 4px sun bar under each numeral, slanted at the same angle.
  4. **Photo mask:** one corner of feature photos clipped at the angle (← CAMFED diagonal planes, TechnoServe arc crops).
- ← One Acre Fund, Village Enterprise, BRAC: each has one ownable device that it repeats.
- **Don't** use shell-money, woven or clan patterns (Brand Brief §4). Any future pattern must be original, labelled "inspired by", and approved by SR&C leaders.

---

## 5. Hero

### A. With a real photo (target state)
- **Subject:** an adult **SR&C staff member or community leader** at work, looking at the camera or absorbed in the task. For example, a WASH technician at a station in Malaita, or a teacher outside a school in Guadalcanal. **Not a child** (Brand Brief §4). ← Educate! (graduate in her shop), Prosper Global
- **Layout:** full-bleed, `min-height: min(88vh, 860px)`, with the subject placed right of centre. The text column spans cols 1-6.
- **Overlay rules:** use a left-to-right navy scrim, `linear-gradient(90deg, rgb(11 58 126 / .82) 0%, rgb(11 58 126 / .55) 40%, rgb(11 58 126 / 0) 70%)`. On phones switch to a bottom-up scrim (`0deg`, .85 → 0 over the lower 60%). Never put a flat 50% tint over the whole image. Check the headline at **4.5:1** against the darkest point behind it. ← Water Mission (.25 navy overlay), GiveDirectly (left vignette)
- **Caption chip**, bottom-right, 13px on a navy at 70% background: "*Name*, WASH technician · Auki, Malaita". ← GiveDirectly
- **Content:** eyebrow ("Solomon Rise & Care · Since 2025") → `display` headline (max 14ch) → `lead` (1-2 lines) → **Donate** (yellow) and **See the proof →** (white text link). ← Habitat NZ ("See the impact")
- **Headline candidates** (short three-beat lines ← Save the Children AU; slogan ← Brooklyn Org):
  - "In school. Safe water. *Steady work.*"
  - "Solomon Islanders, *building what lasts.*"
- **Hero bottom:** a rise-cut edge with the 6px sun rise line. The stat band follows directly.
- **Motion:** a slow 1.00 → 1.04 zoom over 12s, disabled under `prefers-reduced-motion`. ← Water Mission

### B. Without real photos yet (ship this first): typographic + islands map
- A **navy** full-bleed hero. On the left (cols 1-7) is the `display` headline in white with the italic emphasis word in sun yellow. On the right (cols 8-12) is an **original line drawing of the Solomon Islands** (traced from public geographic outlines) in `--lagoon` at 1.5px stroke, with **sun-yellow dots at real school and WASH station locations** drawn from our database. ← Our World in Data (navy + yellow headline), The Land Institute (map/pattern instead of a gradient), charity: water (yellow map dots)
- It's honest, it can't be copied by another org, it previews the Impact Map, and it needs no photography.

### C. Mixed-quality phone photos: duotone
- When the field photos are consented but uneven (phone shots, mixed light), unify them with a **navy → lagoon duotone** (CSS `mix-blend-mode` or a pre-processed image). Duotone is for hero and band backgrounds only. Story portraits stay in natural colour.

### Never
- A gradient placeholder, stock photos presented as the Solomon Islands, AI-generated people, a carousel, or text baked into the image. ← Educate Girls, Living Goods

---

## 6. Impact stat band (directly under the hero)

← charity: water (band + date + hairlines), Water Mission (navy band + qualifiers), Room to Read (scale), Evidence Action (`<dl>`, under the hero)

- **Background:** `--navy`, full bleed. Padding 96px on desktop and 64px on phones.
- **Header row:** eyebrow "Our work so far", with the right-aligned `micro` line "Updated **[Month YYYY]** · Source: SR&C field records". The date comes from the database, never hard-coded. ← Pencils of Promise, charity: water
- **Three columns** separated by 1px `rgb(255 255 255 / .18)` vertical rules, not boxes. Each column has:
  1. **Qualifier** (`small`, white at 75%): "Children in school"
  2. **Numeral** (`stat`, white): **977**
  3. **Sun rise-underline**: 48 × 4px, slanted
  4. **Pillar tick:** a 3px dot in the pillar colour before the qualifier (blue / lagoon / green)
  5. **One sentence** (`body`, white at 85%): what the number means. Example: "School fees paid in full for the 2026 school year."
  6. **"How we count"** as a `<details>` element, opening to a `small` note on methodology. ← charity: water "the details"
- **Content:** 977 children in school · 105 WASH stations · 110 local staff. Show **exact** numbers, never rounded to "1K". Add `+` only when the count really is open-ended.
- **Upgrade when the data exists:** replace the column-2 sentence with a reliability stat, "**[X]%** of stations working today". ← The Water Project ("95% Water Flowing")
- **Footer link:** "See every site on the map →" (white text link).
- **Markup:** `<dl>` with `<dt>` for the label and `<dd>` for the number. Numbers are **rendered on the server** in the HTML. Count-up is an enhancement only, runs once, and is skipped under reduced motion. ← Evidence Action; Pencils of Promise shows 0 without JavaScript
- **Phone:** the columns stack. Numerals are 56px and the rules become horizontal.
- **Never:** icon + number + label in equal bordered cards, or numerals in rotating colours. ← Living Goods, Compassion

---

## 7. Home page section rhythm (in order)

| # | Section | Background | Contents | Inspiration |
|---|---|---|---|---|
| 0 | Announcement bar *(optional)* | navy-deep, 40px | Only for a **real** campaign or match: one line + link. Dismissible. Never stacked with a popup. | Water Mission, The Land Institute. Avoid Prosper Global's stacking |
| 1 | Header | transparent → white | See §10 | Fred Hollows, Room to Read |
| 2 | Hero | photo or navy | §5 | §5 |
| 3 | Impact stat band | navy | §6 | charity: water |
| 4 | Mission sentence | sand | One `mission` sentence, centred (max 22ch per line), with **2-3 small inline photos (64-96px tall, 4px radius) between the words**: "We help Solomon Islanders keep kids in [photo] school, bring safe [photo] water home, and turn a first [photo] job into a business." | Obama Foundation, Malala Fund |
| 5 | Three pillars | white | **Three alternating full-bleed photo panels** (about 640px tall on desktop; 7/5 split, text left then right then left). Each panel: eyebrow "Pillar 01 · Education" in the pillar colour → h2 → 2-line lead → one inline figure ("977 children in school") → text link "How school fees work →". No cards. | Room to Read, GiveDirectly |
| 6 | "A job first, then a business" | mist | h2 + a **4-step diagram**: Hire → Train → Save → Launch, as a horizontal line with 4 nodes on desktop and a vertical line on phones, original line icons in green, one sentence per step. Contrast-line sub-heads: "Wages, not handouts." | Kiva (circular diagram), Pump Aid (contrast lines) |
| 7 | Meet *[name]* | white | One featured story in a 5/7 split: a 4:5 portrait (rise-cut corner), caption (name · role · place), h3 with the **outcome as the headline**, a 2-3 sentence first-person quote with the key result **in bold**, and "Read *[name]*'s story →". Below it, 2 smaller text-only story links. | GiveDirectly, Water.org ("Meet Elivane") |
| 8 | Map teaser | navy | A static Solomon Islands map with yellow dots, filter chips (All / Schools / WASH / Jobs), one line ("Every station, school and workplace we support, on the map."), and a "Open the Impact Map →" button (white outline). | charity: water, Teach For All |
| 9 | Accountability strip | sand | Eyebrow "Accountability" → one sentence, "Of every $100 you give, **$[TBD]** goes directly to programs." → a single horizontal 100% bar split into Programs / Operations / Fundraising → a row of grayscale trust marks (registration number, auditor, partner schools, government partners: **only ones that are real**) → "See our financials and safeguarding →". | Farm Africa, Save the Children AU, Evidence Action |
| 10 | Give band | navy, rise-cut top edge with the sun line | h2 "Keep a child in school this term." (or the current pillar ask) + an **embedded give widget** (§9) on the right. To the left, 3 text links: Give monthly · Partner with us · Other ways to give. | charity: water, Malala Fund, GiveDirectly |
| 11 | Footer | navy-deep | §11 (newsletter signup lives here; there is no separate section for it) | Fred Hollows, charity: water |

Background sequence: navy → **navy** (stat) → sand → white → mist → white → navy → sand → navy → navy-deep. The hero and stat band are both navy, so the photo version separates them with the rise line, and the typographic version needs a 1px `rgb(255 255 255 / .12)` rule. No two adjacent sections share a background without a divider.

---

## 8. Cards: when NOT to use them

**Use a card only when all three are true:**
1. there's a **collection of like items** (stories, news, ways to give, provinces);
2. **each one links to its own page**;
3. there are **4 or more of them**.

**Never use cards for:** stats, the 3 pillars, the mission, trust signals, a single story, steps in a process, or contact details.

**When cards are allowed:**
- **No border, no box background, no shadow.** A card is an image, then a title, then a meta line, separated from its neighbours by whitespace (32px gap). ← GiveDirectly stories, Room to Read "Latest"
- The image ratio is 4:5 or 3:2, the same within each grid. The title is `h4`. The meta line is `small` in `--ink-2`.
- The whole card is one link, with hover on the title underline only.
- **At most one card grid on the Home page.** It goes on Stories, not Home, unless needed.

---

## 9. Buttons, links + give widget

| Type | Style | Used for |
|---|---|---|
| **Primary: Donate** | `--sun` background, `--navy` text, Montserrat 700 16px, padding 14px 28px, min-height 48px, radius 4px. Hover: `--sun-hover` and the → nudges 4px. | **Only** Donate / Give. One per viewport. |
| **Secondary** | `--navy` background, white text, same size. Hover `--navy-deep`. | Get involved, Partner with us, Submit |
| **On dark** | Transparent with a 1.5px white border and white text. Hover: white background, navy text. | Map teaser, secondary CTAs on navy |
| **Text link** | Navy 600 (white on dark) with a trailing →. The underline is 1px at rest and grows to 2px on hover; the arrow moves 4px. | "See the proof →", "How school fees work →" |

- Labels say exactly what happens and, where we can, include a number: "Fund a school term", "See all 105 stations". Never "Learn more" or "Read more". ← Hand in Hand ("Help us create over 15 million jobs")
- Focus ring: 3px `--lagoon` outline with a 2px offset, on every interactive element.

### Give widget (embedded on Home §10, Get Involved and each pillar page)
← charity: water (in the hero, $40 preselected), Room to Read (monthly preselected), Malala Fund, ChildFund AU (priced by outcome)
- White panel, 4px radius, one soft shadow when it sits over navy, max-width 440px.
- A **Monthly / Once** segmented toggle, with **Monthly preselected**.
- **4 amount chips + Other.** One chip is preselected (fill `--navy` with white text when selected; the chips are never yellow).
- One **outcome line** under the chips that changes with the amount: "$[TBD]/month covers school fees for one child for a term." **Use only real costs from SR&C finance**; until we have them, show no outcome line rather than a made-up one.
- A full-width yellow button: "Give $[amount] monthly". Below it, a `micro` trust line: "Secure checkout · Receipt by email · [Tax status TBD]".
- **Pooled, not per-child.** Donors fund "a term of school fees" from a pool; we never show individual child profiles (for privacy). This deliberately departs from Compassion's sponsor finder.

---

## 10. Header, nav + CTAs

- **Height:** 80px on desktop, 64px on phones. It sits transparent over the hero (white logo and links). After 80px of scroll it becomes solid white with the floating shadow, navy text, and shrinks to 64px.
- **Left:** the SR&C full logo (the compact icon on phones under 400px).
- **Centre-left nav (5 items, Montserrat 600 16px):** **Our Work** · **Impact Map** · **Stories** · **Accountability** · **About**. ← Obama Foundation, Habitat NZ (short nav)
  - **Our Work** opens a mega-panel with 3 columns, one per pillar. Each column has the pillar eyebrow in its colour, **one sentence in `h4` size**, a small photo and 2-3 links. ← Water Mission (big intro sentence), Oxfam Aotearoa (named photos)
- **Right:** a "**Get involved**" text link and a **Donate** button (yellow). ← Fred Hollows (two CTAs)
- **Phones:** the logo, the **Donate button (always visible)** and the menu icon. The menu opens full screen on navy with 24px Fraunces items, and the give widget sits at the bottom.
- There's no utility bar. Add a language switcher (English / Pijin) only once real translations exist.

---

## 11. Footer (navy-deep, white text)
← Fred Hollows, charity: water, Save the Children AU, UNICEF Pacific

- **Row 1:** the logo (white) and the mission line in Fraunces 24px. On the right, the newsletter signup ("Field updates, once a month": an email field and a navy-on-white button).
- **Row 2, 4 link columns:**
  - **Our Work:** Education · Water & Shelter · Job Creation · Impact Map
  - **Get Involved:** Donate · Give monthly · Partner with us · Other ways to give
  - **Accountability:** Financials · How we count · Safeguarding · **Report a concern** · Image consent policy · Privacy
  - **About:** Our story · Team · Contact
- **Row 3, trust:** the legal name, registration numbers (US EIN / 501(c)(3), Solomon Islands registration, AU status: **[TBD, show only what's real]**), mailing address, email and phone.
- **Row 4, small print:** an image-consent line ("Everyone pictured has given consent; names are used with permission.") ← Australian Volunteers, a respectful acknowledgement line if SR&C chooses one, © year, and "Back to top".

---

## 12. Imagery + photo direction

### Content
- **Locally led:** feature SR&C's **110 local staff** and community leaders doing skilled work: building and repairing WASH stations, teaching, managing, running a new business. ← UNICEF Pacific, Pump Aid, Educate!
- **Dignity first:** subjects look capable, proud or joyful, never pitiable. Don't show tears, dirt as the subject, empty bowls, or a foreigner handing things to locals. ← charity: water guidelines ("opportunity rather than guilt")
- **Children:** they can appear in group or classroom scenes on pillar pages, with guardian consent. They are **never the home hero**, never identified by full name or exact village, and never shown in distress.
- **No foreign "saviours"** as the main subject. Founders and visitors appear only on the About page.

### Consent + captions
- Use a consent form for every identifiable person, with the consent stored as a record (the field app can capture it). Withdrawing consent means the photo comes down.
- Caption format: **First name (+ surname if they agree), role · Place, Province.** Example: "Mary, WASH technician · Auki, Malaita."
- Alt text describes who, what and where in an active, dignified way. ← Australian Volunteers ("…They are all laughing and smiling.")

### How to shoot it (a brief for field staff on phones)
- Natural light, ideally morning or late afternoon. Eye level, never looking down at people.
- Landscape 3:2 for panels and the hero, leaving space on the left for text. Portrait 4:5 for stories.
- Real tasks, real places. Let people finish what they're doing; don't pose them with SR&C signage.
- Shoot 10 or more frames per scene. Hold the phone steady. Clean the lens.

### Treatment
- Natural colour, slightly warm, no heavy filters. Use duotone (§5C) only for backgrounds.
- No stock photography and no AI-generated people, anywhere.

---

## 13. Micro-interactions + motion
All motion respects `prefers-reduced-motion: reduce`, which turns everything off and shows the final states. ← BRAC (pause controls), every premium site keeps motion subtle

| Element | Motion |
|---|---|
| Hero image | Slow 1.00 → 1.04 zoom over 12s, once |
| Sections | Fade up 12px over 400ms `cubic-bezier(.2,.7,.2,1)` the first time they enter the viewport. Nothing re-animates. |
| Stat numerals | Count up over 1.2s once, starting from the server-rendered final value (it is never 0 in the HTML) |
| Rise underline | Draws left to right over 500ms after the numeral finishes |
| Buttons and links | Arrow moves 4px and the underline grows from 1px to 2px over 150ms |
| Header | Background and shadow fade in over 200ms when it goes solid |
| "How we count" | `<details>` opens with a height transition over 200ms |
| Map dots | Grow to 1.25x on hover and focus. No constant pulsing. |
| Video | Only if muted, with a visible **Pause** control. No autoplaying carousels. ← Brooklyn Org |

No parallax, no scroll-jacking, no popups on entry, no cookie walls covering the hero. ← TechnoServe, Prosper Global

---

## 14. Do / Don't

| Do | Don't |
|---|---|
| "**977** children in school. School fees paid in full for 2026." Show one huge number with a sentence. | Four equal bordered cards with icon + "977" + "Students". |
| A hero photo of Mary, a WASH technician in Auki, with a caption. | A blue-to-green gradient with "Welcome to SR&C". |
| "Solomon Islanders, *building what lasts.*" (Fraunces 96px) | "Empowering communities through sustainable solutions" (Montserrat 32px). |
| Yellow on the Donate button and the map dots, and nowhere else. | Yellow headings, yellow section backgrounds, a yellow "Learn more". |
| Alternate white → sand → navy → white bands. | Every section white, with grey-bordered boxes. |
| "Of every $100, $[real figure] goes to programs. See the audit →" | "We are committed to transparency." |
| "Updated Nov 2026 · Source: SR&C field records" under the stats. | Undated numbers, or numbers that animate up from 0 with no source. |
| "Fund a school term" | "Learn more" / "Click here" / "Read more" |
| One named story with the outcome as its headline and the result in bold. | A carousel of 6 anonymous "beneficiary" cards. |
| A rise line used twice per page. | Flag stars, shell-money patterns, or the full flag as decoration. |
| Two font families: Fraunces + Montserrat. | Adding League Spartan, Lato and Roboto "for variety". |

---

## 15. Page-by-page outline

### Home
See §7: header → hero → stat band → mission sentence → 3 pillar photo panels → job-first diagram → Meet *[name]* → map teaser → accountability strip → give band → footer.

### Our Work: pillar template (×3: Education, Water & Shelter, Job Creation)
← Splash, Room to Read, Fred Hollows (need / model / your part), ChildFund AU
1. **Pillar hero:** a 7/5 split. Photo (rise-cut corner) on the right. On the left: eyebrow in the pillar colour, `h1`, `lead`, Donate (tagged to this pillar), and a "See it on the map →" link.
2. **The need** (white): 2-3 sentences, with one **cited outside statistic** (UNICEF / WHO / Solomon Islands government) and a `micro` source line. ← Pencils of Promise, Our World in Data
3. **Our model** (mist): 3-4 steps on a line. Education: identify → pay fees → track attendance. WASH: survey → build → train caretaker → maintain. Jobs: hire → train → save → launch.
4. **Results** (navy): the pillar's stat band, using the §6 rules. Show **before → after** only where we've actually measured it (attendance, distance to water). Otherwise show counts plus a "Last updated" date. ← Splash (54% → 0%)
5. **By province** (white): a table with one row per province (Education: students · schools; WASH: stations · people served · % working; Jobs: staff · businesses launched), a total row, and a goal year if SR&C sets one. ← Splash (city breakdown)
6. **Meet *[name]*** (sand): one featured story. ← GiveDirectly
7. **What your gift does** (white): 2-3 outcome-priced tiers using **real costs only**. ← ChildFund AU, Farm Africa
8. **FAQ** (white): 4-6 `<details>`. Example questions: "Who chooses which children are supported?" "Who maintains the stations?"
9. **Give band** (navy) with the widget preset to this pillar.

### Impact Map
← charity: water (Mapbox, yellow clusters, "Explore by country"), The Water Project (status legend, "Data is Real-Time"), The Land Institute (timeline)
- **Layout:** a full-width map, 100vh minus the header. A left panel (380px on desktop; a bottom sheet on phones) holds the filters and the list.
- **Base map:** a light, quiet base map (MapLibre with an OSM-derived tile style, so no key costs), with the land in sand and the sea in mist. Dots are **sun yellow with a navy 1.5px ring**. Clusters show their count in navy.
- **Filters:** chips by pillar (Schools / WASH / Jobs), a province dropdown, and for WASH a **status** filter.
- **WASH status legend:** Working · Maintenance due · Not working · Not reported in 30+ days. Status uses **shape + label**, not colour alone. The headline in the panel: "**[X]%** of 105 stations working · Updated [date]". Show broken stations openly. ← The Water Project
- **Site popover:** name, province, type, date completed, last visit date, one consented photo, and a "Fund a station like this →" link.
- **Summary bar** above the map: 977 · 105 · 110 plus the "Last updated" date (the same component as §6, compact).
- **Privacy:** schools and workplaces are shown at **village level**. There is never any child data on the map, and household locations are never exact.
- **Optional (v2):** a year toggle, "2025 → today", to show growth. ← The Land Institute

### Accountability
← Save the Children AU, Farm Africa, GiveDirectly /financials, Against Malaria Foundation (content model), charity: water (100% model page)
1. **Hero** (white, typographic): `h1` "Where every dollar goes." plus a `lead` with the one-sentence breakdown **[real figure]**.
2. **Money breakdown:** a single 100% horizontal bar (Programs / Operations / Fundraising), with a footnote giving the financial year and source. No donut charts.
3. **Unit costs:** a table showing "what $X pays for" with a "how we calculated this" link. **Real costs only.** ← AMF ("US$2.00 per net")
4. **How we count:** for each published number, the definition, data source (field app), who verifies it, and how often it's updated. ← charity: water footnotes
5. **Recent activity ledger:** the latest 10 entries from the database, each with a date, place and type ("WASH station #87 completed · [village], Malaita · 12 Nov 2026"). ← AMF ledgers, restyled as a clean list
6. **Governance:** board, legal registrations, auditor, annual reports (downloads), and funders such as Orchard Charities (with their permission).
7. **Safeguarding:** the policy summary, a downloadable policy, and a **Report a concern** form with an anonymous option. ← Compassion, UNICEF Pacific
8. **Image consent + privacy:** how consent is gathered and how to withdraw it.

### Get Involved
← charity: water ("Ready to take action?"), Fred Hollows, Oxfam Aotearoa (blocks by supporter intent)
1. **Hero:** `h1` "Stand with Solomon Islanders.", with the **give widget** embedded on the right (Monthly preselected).
2. **Choose how** (white): 4-6 intent options **as a list, not cards**, each with an `h3`, one line and a link: Give monthly · Fund a school term (pooled) · Fund a WASH station · Fundraise for SR&C · Partner with us (NGOs / churches / companies) · Volunteer your skills.
3. **What your gift does** (sand): the outcome-priced tiers, the same component as on the pillar pages.
4. **Partner with us** (navy): a short pitch for NGO partners covering local staff, field data and the accountability page, plus an inquiry form (name, organisation, email, interest).
5. **Other ways to give** (white): cheque / bank transfer, workplace giving, donor-advised fund. **Show only what SR&C actually supports, along with its tax status.**
6. **FAQ:** tax deductibility (**[TBD: US / AU status]**), how to cancel monthly giving, where the money goes (link to Accountability).

---

## 16. Open items SR&C must supply (blocking real content, not the build)
- [ ] Consented hero and story photos of local staff (Hero A). Until then, ship Hero B.
- [ ] Real unit costs: school fees per child per term, cost per WASH station, monthly cost of one local job.
- [ ] The money breakdown (% programs / operations / fundraising) and the financial year.
- [ ] Legal registrations: US EIN / 501(c)(3), Solomon Islands registration, any AU status.
- [ ] WASH station status data, which turns on the "% working" stat.
- [ ] Confirmation that the 110 staff are all Solomon Islanders (if true, that's a headline stat ← Prosper Global "95% from where they work").
- [ ] Approval from SR&C leaders for the rise-line motif and any culturally inspired graphics.
