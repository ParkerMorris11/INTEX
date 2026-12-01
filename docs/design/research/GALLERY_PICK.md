# Gallery pick: the one site SR&C should model

**TL;DR**
- **Model Blue Forest (blueforest.org).** Strip out its photos and the premium feel stays: sand base, deep pillar-colour bands, a rounded proof panel with three huge light numerals split by 1px rules, a dot before every eyebrow, very large headings. This is the most direct confirmation of V2 / `home-v2.html` on the shortlist, and it had the highest judge total (25/30).
- **Runners-up:** **Frontier** (24) for the funder layer: a hero sentence with a number in it, CTAs split by audience, a "How is it governed?" FAQ, numbered sources, and live progress on its own page. **EON** (24.5 after merging duplicate names) for one section only: the map band, which is V2's §7 map teaser almost exactly.
- **What changes in V2:** (1) the mission sentence and the pillar panels both need photos, so build them type-only, the way Blue Forest does its statement block and its "Science ⊕ Finance ⊕ Collaboration" triad. (2) Use the dot eyebrow everywhere as a cheap signature. (3) Server-render the numbers and **never** reset them to 0. Blue Forest's JS count-up showed **"$0.0 M / 0 / 0"** in our headless capture.

Screenshots: Chrome headless at 1280px, 30 Nov 2026. All 4 sites loaded and none blocked headless. Blue Forest's hero fills the whole viewport, so its proof and about sections were captured separately with Playwright (system Chrome).

---

## 1. Why Blue Forest beats the others *for SR&C*

| Test | Blue Forest | Frontier | EON | END Fund |
|---|---|---|---|---|
| Still premium after removing every photo? | **Yes.** The proof panel, statement block and news band are type + colour only | Mostly. The hero needs its rock photo, and the logo wall needs brands SR&C doesn't have | No. A marker-pen display font and photo bands carry the look | No. The look comes from a photo carousel and portraits |
| Matches V2 tokens and rhythm | **Almost 1:1**: sand `#F1EDE8` ≈ our `--sand #F6F3EC`; dark band ≈ our navy band; 3 cols + 1px rules = V2 §6 | Serif headline + warm off-white fits; colour is cold | Wavy dividers and brown/orange are off-brand | All-caps condensed red is off-brand |
| Funder trust signals | Annual Reports, Strategic Plan and a Science Integrity Statement in the nav; Candid badge in the footer (confirmed in the HTML) | Best on the list: governance FAQ, criteria table, citations, progress page | Thin (Reports, Our People) | Strong IA: Board / Staff / Partners / Investors, registrations per country |
| Dignity / no deficit framing | Neutral | Neutral | **Fails**: "20x higher rates of kidney failure"; a child in the stat band | **Fails**: "The Challenge" opens with disease deficits |
| Buildable in EJS + CSS by Thursday | **About 40 lines of CSS per pattern**, no JS needed | Yes, all static and semantic (58 KB HTML) | The map band, yes; the rest is heavy | Only the IA transfers |
| Judge total (3 lenses, /30) | **25** | 24 | 24.5 | 21.5 |

Blue Forest also has a **Land Acknowledgment set as a huge type statement** (see screenshot). That shows a values statement can be the most striking section on a page with no image. SR&C can use the same treatment for its locally-led statement.

### Screenshots

**Blue Forest (THE pick)**: hero (the photo we will *not* copy), then the type-only about block, the dark band and the proof panel. In our capture the panel reads `$0.0 M / 0 / 0`: the JS counter resets the numbers the server already sent.

![Blue Forest hero](gallery/blue-forest.png)
![Blue Forest about + proof](gallery/blue-forest-about.png)
![Blue Forest proof panel, projects, news, land acknowledgment](gallery/blue-forest-proof.png)

**Frontier (runner-up 1, funder layer)**: hero sentence with a number, Buyers / Suppliers CTAs split by a dotted rule, a numbered 3-step diagram labelled "Illustrative only".

![Frontier](gallery/frontier.png)

**EON (runner-up 2, map band only)**: dark band with a texture, eyebrow + h2 + one paragraph on the left, a static map with status dots on the right, and a legend of CSS dots.

![EON map band](gallery/eon-map.png)
![EON homepage (style NOT to copy)](gallery/eon.png)

**The END Fund (IA reference only)**: photo carousel plus a deficit-led "The Challenge" section. Do not copy the look.

![END Fund](gallery/end-fund.png)

---

## 2. All shortlisted sites, judge scores

Judges: **A** = trust for donors and funders, **B** = buildable in EJS + CSS by Thursday, **C** = wow + brand fit. The raw totals the workflow passed in split EON, Commonfield, Freedom House and Prosper across different name spellings. The totals below merge them.

| # | Site | Live? | A | B | C | **Total /30** | Role for SR&C |
|---|---|---|---|---|---|---|---|
| 1 | **Blue Forest** | Yes | 8.5 | 8.5 | 8 | **25** | **THE model**: visual system + proof panel |
| 2 | EON Aboriginal Foundation | Yes | 7.5 | 8 | 9 | **24.5** | Map band + site cards with status tags |
| 3 | Frontier | Yes | 8.5 | 8.5 | 7 | **24** | Funder layer: governance FAQ, citations, CTAs split by audience |
| 4 | Commonfield (Dribbble) | **Concept** | 6.5 | 9 | 8.5 | 24 | "Field ledger, 2025" stat row + "Rules we don't bend" (unproven, not a live site) |
| 5 | The END Fund | Yes | 9 | 6.5 | 6 | 21.5 | Governance IA, stat labels with time periods, registration list in the footer |
| 6 | Nature and Culture Intl | Yes | 8.5 | 6 | 6.5 | 21 | "94% local staff, we live where we work" efficiency block |
| 7 | SD Foundation: We Hear YOUth | Yes | 7 | 7 | 7 | 21 | Provenance line above the hero, numbered footnotes |
| 8 | CRSI (researchsecurity.org) | Yes | 5 | 8 | 7.5 | 20.5 | Legal-status line in a typographic hero |
| 9 | Terraset | Yes | 7 | 7 | 5.5 | 19.5 | Registration number + annual return link on the homepage |
| 10 | Freedom House map | Yes | 6.5 | 6.5 | 6 | 19 | Filter chips that double as the legend, "Download the data" |
| 11 | Little Bridge Foundation | Yes | 6.5 | 5.5 | 6.5 | 18.5 | Statutes + annual reports in the footer |
| 12 | Prosper Global (ex-Mercy Corps) | Yes | 6 | 6 | 6.5 | 18.5 | "95% of team from where they work" stat type |

---

## 3. How to adapt it for SR&C

### Home (`home-v2.html` order kept; changes in **bold**)
| V2 section | Copy from | Exactly what |
|---|---|---|
| Announcement bar | Blue Forest top strip | Keep V2's rule: **only for a real campaign**. Blue Forest's strip is always on; SR&C's must not be, because a strip plus the header button puts 2 yellow buttons in one viewport. |
| Header | Blue Forest | **A 6px dot before each nav item** (navy dots; the active item gets a pillar-colour dot). One sun-yellow Donate pill. |
| Hero (V2 §5B) | Frontier + V2 | Keep the navy typographic hero with the islands line map. **Add Frontier's audience split under the CTA**: three small columns split by dotted rules, "Donors / Funders / Partners", each with "Get involved →". This replaces the second CTA. |
| Stat band (V2 §6) | Blue Forest proof panel | V2 already matches it: 3 columns, 1px vertical rules, light-weight huge numerals (Fraunces 300), plain labels. **Add what Blue Forest lacks:** "Updated [date] · Source: SR&C field records", plus labels with a time period in the END Fund style ("977 students in school, 2025–26"). **Server-render the final number with no counter reset.** If a count-up is used at all, it starts from the real number already on the page. |
| Mission sentence (V2 §7 row 4) | Blue Forest "About" block | **Change.** V2's inline photos aren't available. Use Blue Forest's split instead: eyebrow "• Who we are", a huge left-aligned 2-line Fraunces statement ("Solomon Islanders, building what lasts."), and 2 short paragraphs in the right half-column. No photos needed. |
| Three pillars (V2 §7 row 5) | Blue Forest "Science ⊕ Finance ⊕ Collaboration" + its dark "Challenge" band | **Change.** V2 wants full-bleed photo panels. Until photos exist, open with **one giant type triad on navy: "School ⊕ Water ⊕ Work"**, each word in its pillar colour where contrast allows (white on navy otherwise, with a pillar-colour underline). Then add 3 solid bands (blue / lagoon-ink / green), each split 6/6 by a 1px vertical rule: h2 + lead + one inline figure on the left, "How it works →" on the right. When photos arrive, the right half becomes the photo. |
| "A job first" diagram | Frontier "Overview of how Frontier works" | Confirms V2: 4 numbered nodes, **mark it "Illustrative"** if numbers are shown, one sentence per step in Frontier's "1 \| Title" format. |
| Meet [name] | none | Keep V2; until a consented photo exists, use a quote with role and place only (SDF pattern). |
| Map teaser (V2 §7 row 8) | **EON map band** | Navy band (not brown) with a subtle contour texture as a **low-opacity SVG** (an original pattern, not a clan motif). On the left: eyebrow, h2, one sentence, "Open the Impact Map →", and a **legend of CSS dots** (Active / Expanding / Completed, with a shape as well as a colour). On the right: the static inline SVG of the islands with **sun-yellow dots ringed in navy**. Below the band: 3 site cards (EON / Blue Forest "Project underway" style): a status dot plus label, a place name in Fraunces, 2 sentences about the place. The place is the hero, never a child. |
| Accountability strip | Blue Forest news band + END Fund footer | Sand band: V2's 100% bar, then **a row of dated document cards** (Blue Forest "Latest" style: "• Annual report · 04.22.26"), each **only if the document is real**. |
| Give band | V2 | Unchanged. |
| Footer | END Fund + Blue Forest | Registrations listed per country (Solomon Islands / US / AU: **[TBD] until supplied**), links to reports, and badges only if earned. Navy-deep with an oversized Fraunces wordmark (Commonfield idea). |

### Accountability page
- **Nav entry like Blue Forest's** ("About › Annual reports · Strategic plan · Data integrity statement"). A one-page **"How we count" integrity statement** is SR&C's version of Blue Forest's Science Integrity Statement: cheap to write and something funders look for.
- **Frontier FAQ as `<details>`:** "How is SR&C governed?" (legal structure, board names: **[TBD]**), "Who verifies the numbers?", "How are families and sites chosen?", plus a **criteria table** (Frontier's criteria table → "How we choose a WASH site: distance to water > X, household size…", real criteria only).
- **Numbered source citations** under every chart (Frontier + SDF footnotes).
- **END Fund governance IA:** Board / Local leadership / Partners / Funders as anchors on one page, not 4 pages.
- Keep V2 §15 items (money bar, unit costs, ledger, safeguarding, consent) as written.

### Get Involved page
- Hero: Frontier's split. **Donors / Institutional funders / Partners**, each with one line and "Get in touch →" jumping to its own path. Keep V2's give widget on the right.
- Each path ends in **the same inquiry form partial**, with the audience preselected (Frontier gives each audience its own contact; ours is one form with an `audience` field).
- Use the dot eyebrows and 1px rules as dividers. **List, not cards** (confirms V2 §15).

### Do NOT copy
- Blue Forest: the full-bleed photo hero, the cookie banner, the **JS counters that show 0**, the paid Baikal font (keep Fraunces + Montserrat), a permanent top strip, stats with no date or source.
- Frontier: the brand-logo wall (SR&C has none), its cold corporate tone.
- EON: the marker display font, wavy dividers (V2's rise line is our edge), **deficit-led stats**, a child in the stat band, its brown/orange palette, the sticky side "Donate" tab.
- END Fund: the carousel, the photo-led "Challenge" section framed around disease or poverty.

### Net effect on SRC_DESIGN_SPEC_V2 / home-v2
- **Confirmed (no change):** Fraunces + Montserrat, ~70% sand/white, navy proof band with 1px rules, sun yellow only for actions, the rise line, `<dl>` server-rendered stats, `<details>` "How we count", list-not-cards Get Involved.
- **Changed:** §7 row 4 (mission) and row 5 (pillars) get **type-only versions as the default** until consented photos exist (Blue Forest statement block + "School ⊕ Water ⊕ Work" triad + split pillar bands). §10 nav adds **dot markers**, which become the 2nd signature next to the rise line. §5B hero adds a **Frontier-style audience split**. §7 row 8 map teaser follows **EON's band layout** with a dot legend. §6 adds labels with time periods. §15 Accountability adds a **governance FAQ, criteria table and integrity statement**.
