# Nonprofit Site Study: what makes a nonprofit site look premium

**TL;DR**
- We reviewed **39 live nonprofit sites** in 6 sweeps: water, education, livelihoods, Pacific/AU-NZ peers, award winners and transparency leaders. Not one of the premium sites uses a gradient hero, small type or rows of equal bordered cards, and those three habits are why our mockups look like a template.
- The premium look comes from 12 repeatable moves. The biggest are: a real photo of a named person, much bigger type with a serif paired to a sans, 80-90% neutral colour with one accent kept for Donate, stats designed as a band, chart or giant number, and proof built into the page (dates, sources, maps, where the money goes).
- These findings become the buildable spec in [`SRC_DESIGN_SPEC_V2.md`](./SRC_DESIGN_SPEC_V2.md).

**Method and caveats**
- Sites were opened with WebFetch, curl and headless Chrome on **2026-11-30**. Fonts and colours come from the live CSS where we could read it.
- Many homepages were in **Giving Tuesday mode**, so their hero copy will change.
- "Guess" or "estimated" marks anything we could not measure.
- Some sites were read from a Wayback snapshot: Water.org, and parts of The Water Project.
- **Not verified, so not in the tables:** WaterAid (403; we only have notes from an Acquia case study), GiveWell (bot wall), oxfam.org.au, wateraid.org/au, Caritas Australia and spc.int (all 403). lifewater.org now redirects to Water for Good.
- Sites that came up in more than one sweep are listed once, with an "also in" note.

---

## 1. Verified sites by category

### Water / WASH

| Site | What makes it look pro | Pattern for SR&C |
|---|---|---|
| [charity: water](https://www.charitywater.org/) *(also in award and transparency sweeps)* | It uses three type sizes and nothing else: Kazimir Text serif h1/h2 at 46px weight 400, Proxima Nova body at 20px, and 14px uppercase labels. The page is mostly white and charcoal, and yellow is about 5% of it (Give button and map dots only). The hero holds a donate widget, not just a button. "Give water. Get proof." is a whole section: a "Last updated" stamp and three exact numbers sit on a live Mapbox map. The footer has a row of trust badges. | A **proof band**: a navy band with "Last updated", 977 / 105 / 110 on a Solomon Islands map, and yellow dots only. |
| [Water.org](https://water.org/) *(Wayback)* | Licensed type: mark-pro, the ArkiveBlue display face and Bookmania accents, on a restrained scale from 0.875 to 3.75rem. The palette stays in the blue family (#002c5f / #1458a3 / #00b0e7), close to ours. Numbers are written into sentences. One named story, "Meet Elivane". | **"$X does Y"**: one oversized dollar figure beside one outcome line and one button. |
| [The Water Project](https://thewaterproject.org/) | It earns trust with live data: "95% Water Flowing" and "Data is Real-Time", with an honest status legend that includes broken water points. The hero card funds one named project, with a progress bar and "Project 109 of 243". It uses Montserrat (dated in places). | A **WASH station status map**: each dot is coloured by status, and the headline stat is "X% working today". |
| [Water Mission](https://watermission.org/) | Each section is one component with one theme. The homepage is about 50% white sections, 35% navy/blue and one orange block. Stat cards sit on a navy band with small qualifiers above the numbers ("More than"). Eyebrow tags on every section. The hero photo zooms slowly. | **Alternate section themes** (white / navy / tint) instead of putting bordered cards on one background. |
| [Pump Aid](https://pumpaid.org/) | Uses navy #074c7a, bright blue #00a0e3 and yellow #fcb813, which proves our flag palette works in production. Contrast headlines: "Enterprise, not aid." Captions name local mechanics. | **Contrast headlines for Jobs**: "A job first. Then a business." / "Wages, not handouts." |
| [Water for Good](https://www.waterforgood.org/) | The campaign hero uses fluid clamp() type, an asymmetric 1.1fr/0.9fr split and a bold serif italic for the emphasis word. Every section has an h4 eyebrow above its h2. Each stat has a number, a label and one sentence of explanation. | A **two-tone headline** with a serif italic emphasis word, in an asymmetric photo split. |
| [Splash](https://splash.org/) | Pairs Century serif display with Gotham. Stats are outcomes shown as before → after ("54% → 0% E. coli") and progress toward a goal broken down by city. | **Province breakdown**: one row per province (students, schools, stations) plus a goal year. |

### Education

| Site | What makes it look pro | Pattern for SR&C |
|---|---|---|
| [Room to Read](https://www.roomtoread.org) | Uses one serif, Source Serif 4, at heavy weights (H2s at 34px weight 800). Five alternating full-bleed photo panels of about 700px. One giant stat: "17 million children" at 63px weight 800 with negative tracking. Yellow #FFCC4E is used only for Donate. | **Alternating photo panels** for the 3 pillars, plus **one giant stat** in place of a stat-card row. |
| [CAMFED](https://camfed.org) | Stat ribbons overlap a big photo. Each ribbon has a solid colour block with a white number and a pale panel with the explanation, alternating left and right with diagonal cuts. Questa serif headings. Angled colour planes behind the hero photo. | **Diagonal colour planes and stat ribbons**, which echo the diagonal band in the flag. |
| [Malala Fund](https://malala.org) | Editorial restraint: the mission is set in 50px Lato Light, with Chiavettieri serif for quotes. A deep navy #111E47 band holds the country cards. Pattern strips feel tied to each culture. The donate form sits right beside the stat. | **Mission statement as huge light type**, followed by one stat with an embedded give form. |
| [Educate!](https://www.experienceeducate.org) | A 100vh portrait of a graduate in her own shop, looking at the camera. Navy bands with amber headings. Evaluated outcomes come before the reach number. A block on its local-led staff. | **Navy band + yellow headings**, and a **local-led staff block** as proof for the Jobs pillar. |
| [Pencils of Promise](https://pencilsofpromise.org) *(also in award sweep)* | Pairs freight-text-pro serif with proxima-nova. Saffron Donate block. Count-up counters with "Last updated: 12/03/2025". Research citations. The counters show 0 without JavaScript, which is a flaw. | A **"Last updated" stamp** under the numbers. Render the numbers on the server. |
| [Compassion International](https://www.compassion.com) | A video hero with a working sponsor-finder form inside it. A safeguarding band on the homepage. Its stats sit in three equal cards, which only works because of heavy padding (a counter-example for us). | A **safeguarding statement band**, which Australian donors and NGO partners expect. |
| [Educate Girls](https://www.educategirls.ngo) | The stats are excellent: 60px weight-600 number, then a 36px weight-300 unit suffix, with the label in the brand colour, unboxed in a 3+2 layout, counting up on scroll. Its hero is a carousel with text baked into the images (avoid). | **Bold number + light unit suffix**, unboxed. |
| [Teach For All](https://teachforall.org) | A competent video hero. It uses Montserrat 700 + Lato and looks the most generic of this group, which shows that Montserrat alone does not make a site premium. A dotted world map of 65 countries. | A **"where we work" map** in place of another row of cards. |

### Livelihoods / job creation

| Site | What makes it look pro | Pattern for SR&C |
|---|---|---|
| [GiveDirectly](https://www.givedirectly.org/) *(also in award and transparency sweeps)* | Inter / aktiv-grotesk type, one deep green #095845 and neutrals. The hero photo shows a named person with a caption chip and a live match card. Stats are drawn as a rising bar chart (48% → 90% → 2.5x). Press quotes appear in each outlet's own masthead. Each story is headlined by its outcome. | **Stat tiles as a bar chart** in navy → blue → green, and **story cards headlined by the outcome**. |
| [One Acre Fund](https://oneacrefund.org/) | Whitney type and an earthy palette, with terracotta used only for actions. The signature: every headline sits on a solid "highlighter" block that overlaps the photo edge. The Donate button is an arrow-shaped tag. | **Highlighter headline blocks** that overlap the photo edge. |
| [Hand in Hand International](https://www.handinhandinternational.org/) | Very large stacked Futura PT headline (estimated 100px+) on navy, with two words in an accent colour. Photos are masked into a brand swoosh. The CTA states a number: "Help us create over 15 million jobs". | A **giant stacked headline** with 2 words in yellow, and **numbers in CTA labels**. |
| [Village Enterprise](https://villageenterprise.org/) | Pairs Basic Sans with Montserrat. One ownable motif, a hand-drawn textile strip, used as dividers and stat bases. A video hero with a donate mini-card and a credibility line. | **One ownable motif** repeated everywhere. For SR&C: the flag's rising diagonal. |
| [BRAC International](https://www.bracinternational.org/) | A floating rounded nav, a frosted hero panel and a curved hero bottom edge. Magenta is used only for numbers and Donate. A dashed "journey" line threads between sections. Accessible pause controls on the hero slideshow. | **One colour for numbers and Donate**, and a **journey line** that ends at the map. |
| [Kiva](https://www.kiva.org/) *(also in award sweep)* | Pairs Dovetail serif with Post Grotesk. Warm off-white #f3f1ef in place of pure white. A slim trust ribbon under the hero. A simple circular "Lend → Repaid → Repeat" diagram. | A **"Hire → Train → Save → Launch" diagram** for "a job first, then a business". |
| [TechnoServe](https://www.technoserve.org/) | Pairs Museo Slab with Public Sans. Eyebrow labels with a squiggle underline. Arc-cropped photos. Impact is written as headlines. Stacked modals cheapen it. | **Small uppercase eyebrows** ("PILLAR 01 · EDUCATION"), and **impact written as headlines**. |
| [Living Goods](https://livinggoods.org/) *(counter-example)* | Looks like our current mockups: 4 font families, every heading marked up as H1, a news slider with no scrim, and six equal stats in rotating colours. | **Anti-pattern list**, plus one good idea: a dated "Impact in 2025" band. |

### Pacific + Australia/NZ peers

| Site | What makes it look pro | Pattern for SR&C |
|---|---|---|
| [The Fred Hollows Foundation](https://www.hollows.org/au) | Mostly near-black and white, with orange (#ff7900) as the only accent. Proxima Nova h1 at 3.125rem with 64-80px margins. Four big numbers. Two header CTAs, "Donate" and "Give Monthly". The footer carries trust: ACNC, ACFID and an acknowledgement. | **Need → Our model → Your part** in three steps, plus a footer trust block. |
| [Habitat for Humanity NZ](https://habitat.org.nz) | Neue Haas Grotesk with a fluid h1 from 2.375rem up to 7.25rem, the most editorial type in the set. The hero has two CTAs: one to give and one to see proof ("See the impact"). A "$1 matched with $4" line. | **Fluid display headings** and a **Give + See the proof** pair of CTAs. |
| [Live & Learn](https://livelearn.org) | The closest peer: locally led and working in the Solomon Islands. Real field settings named in captions, and a partner logo wall. Its weaknesses are a 6-slide carousel and no Donate button. | **"Stories from the field"** with named places, and a quiet partner logo wall. |
| [Australian Volunteers Program](https://www.australianvolunteers.com) | A partner-first headline ("Supporting locally led change"). Alt text written with care, describing people as active and joyful. Sparse, with lots of air. | A **partner-first voice**, and a **written standard for alt text and captions**. |
| [Save the Children Australia](https://www.savethechildren.org.au) | A lean Astro build: Oswald with Lato, and red used sparingly. A three-beat headline. A named child in the caption. A "Where the money goes: 82%" figure with a breakdown and a dated footnote. | A **"Where your dollar goes"** headline percentage with a footnote. |
| [Oxfam Aotearoa](https://www.oxfam.org.nz) | Campaign-led, with three blocks matched to what supporters want to do. Hero copy written separately for mobile. Mega-menu photos show named Pacific people. Generic Roboto. | **Shorter hero copy on phones**, and **mega-menu photos with names**. |
| [ChildFund Australia](https://www.childfund.org.au) | Giving tiers priced by outcome ("$40/month = education"). A gift catalogue. One abbreviated hero stat ("474k Children"). | **Giving tiers priced by outcome** for each pillar, using real costs only. |
| [UNICEF Pacific Islands](https://www.unicef.org/pacificislands) | A template site, but its captions name Pacific families and staff by name and role ("Child Protection Officer Rebecca Olul"). | **Name local field staff and their roles** in captions. |

### Award winners (Webby / Awwwards)

| Site | What makes it look pro | Pattern for SR&C |
|---|---|---|
| [Obama Foundation](https://www.obama.org/) (2025 Webby Winner) | Pairs Gotham Condensed with Chronicle serif. The type scale goes up to 90px against 16-18px body. Mostly greys, with one blue (#0064f0) for actions. The mission is set as giant type with **small photos placed between the words**. | A **mission sentence with inline photos** ("We keep kids in [photo] school…"). |
| [Farm Africa](https://www.farmafrica.org/) (2025 Webby Nominee) | New Spirit serif with Sofia Pro. A hero that opens with a question and answers in a statement. Breaks down where each £1 goes (89p / 7p / 4p). Gift amounts tied to outcomes. One big stat with its year. | A **money breakdown bar** and **"$X does Y" gift amounts**. |
| [The Land Institute](https://landinstitute.org/) (Awwwards HM, date not fully confirmed) | Pairs Value Serif Pro with Plus Jakarta Sans. A custom brand pattern instead of a gradient. An interactive map with a timeline scrubber. | A **brand pattern behind the hero** when we have no photos yet, and a **map with a year toggle**. |
| [Brooklyn Org](https://brooklyn.org/) (2025 Webby Winner) | A custom Community Gothic typeface and a 24-column grid used for asymmetric layouts. A 3-word slogan hero with a Pause control. | An **asymmetric grid** (7/5 splits), and a **Pause control** on any motion. |

### Transparency leaders

| Site | What makes it look pro | Pattern for SR&C |
|---|---|---|
| [Our World in Data](https://ourworldindata.org/) | Playfair Display with Lato. Navy at about 80% of the page, amber only on the hero headline, red only on Donate, and square corners. Every chart carries a source line and a licence line. | A **source line under every number**, and a **navy hero with a yellow headline**. |
| [Prosper Global](https://www.prosperglobal.org/) (formerly Mercy Corps) | A custom type family with fluid clamp() sizing up to 6rem. A giant mission sentence. A 2x2 stat grid that includes "95% of team members are from where they work". Three stacked campaign interruptions hurt it. | The **"% of staff who are local"** stat for the Jobs pillar. |
| [Evidence Action](https://www.evidenceaction.org/) | Typewriter-style T-StarTW headings at weight 400. Magenta at about 3% of the page. A stat row right under the hero, marked up as `<dl>`. One bold trust sentence above a row of 7 evaluator badges. | **Stats tied to outcomes**, right under the hero, plus a **trust strip**. |
| [Against Malaria Foundation](https://www.againstmalaria.com/) | The visuals are dated (tables, glossy buttons). The content model is the best of the set: a unit cost (US$2 per net), public ledgers of distributions, and a Transparency menu with a risk register. | A **recent-activity ledger** restyled cleanly, and a **unit cost** with a "how we calculated it" link. |

---

## 2. The 12 patterns that separate premium sites from template sites

1. **A real photo of a named, dignified person, never a gradient.** Show a full-bleed, eye-level, natural-light photo of someone active and capable, with name and place in the caption. When there are no photos yet, a brand pattern or a typographic hero is better than a gradient.
   *Examples:* GiveDirectly (Priscilla, Rwanda), Educate! (graduate in her shop), Save the Children AU (Fadia, 6), The Land Institute (pattern).
2. **One message and one primary CTA in the hero.** Put urgency (match deadlines) in a thin announcement bar above the header. Don't use carousels. If something moves, give it a pause control.
   *Examples:* Water Mission, charity: water, Habitat NZ. Counter-examples: Live & Learn (6 slides), Living Goods.
3. **Much bigger type and a steep scale.** Hero headlines run 56-100px+, H2s 32-52px and body 16-20px, a headline-to-body ratio of about 4-6x, with fluid `clamp()` sizes. Small type everywhere is the clearest sign of a template.
   *Examples:* Habitat NZ (up to 7.25rem), Obama Foundation (90px), Hand in Hand (100px+ estimated), Room to Read (63px stat).
4. **An expressive display face plus a neutral sans, and never more than two families.** A serif, or a very distinctive display face, carries the emotion and a sans handles the UI. Two geometric sans faces together, which is our current League Spartan + Montserrat, reads as a template.
   *Examples:* Kiva (Dovetail + Post Grotesk), Farm Africa (New Spirit + Sofia Pro), Splash (Century + Gotham). Counter-example: Living Goods (4 families).
5. **Colour discipline: 80-90% neutral, one deep brand colour, one reserved accent.** The deep colour carries the big bands. The accent appears only on Donate and on numbers or map dots.
   *Examples:* GiveDirectly (green + greys), BRAC (magenta only on data and actions), Room to Read (yellow only on Donate), Fred Hollows (orange under 10%).
6. **Rhythm comes from full-width background bands, not bordered cards.** Alternate white, warm off-white, pale tint and dark brand bands, with photo panels in between. Boxes almost never appear.
   *Examples:* Water Mission (theme counts), Malala Fund (navy band), Room to Read (700px photo panels), Educate!.
7. **An eyebrow label above every H2.** A small uppercase, letter-spaced label sits above a big heading, which makes the page easy to skim and look designed.
   *Examples:* Water for Good, Water Mission (wm-tag), TechnoServe (with a squiggle), charity: water (h6).
8. **Stats are designed, never boxed.** Use one of: one giant number, a dark band with 3 numbers and hairline rules, a bar chart, ribbons over a photo, or a sentence.
   *Examples:* Room to Read (one 63px stat), GiveDirectly (bar chart), CAMFED (ribbons), charity: water (band), Educate! (sentence).
9. **Numbers carry their proof, and maps show it.** Give exact unrounded counts with a "Last updated" date, a source line, a "how we count" note or live status, on a map of real sites.
   *Examples:* charity: water (date + Mapbox), The Water Project ("95% Water Flowing"), Our World in Data (source lines), Pencils of Promise (date stamp).
10. **One ownable motif, repeated everywhere.** A single graphic device used as photo masks, dividers and stat underlines makes the site feel like that brand and no other.
    *Examples:* One Acre Fund (highlighter blocks), Village Enterprise (textile strip), CAMFED (diagonal planes), BRAC (journey line).
11. **Named first-person stories instead of anonymous grids.** Each story has a photo, a name and place, an outcome as the headline, and a quote with the key result in bold. Captions name local workers and their roles.
    *Examples:* GiveDirectly ("Mirriam paid her daughter's school fees…"), Water.org ("Meet Elivane"), Pump Aid (Area Mechanic Esther Mdzukulu), UNICEF Pacific.
12. **Trust and giving are made concrete.** That means a one-sentence money breakdown, a unit cost ("$X = one outcome"), a give widget embedded on the page (Monthly/Once plus amount chips with an outcome line), and a footer with registration, safeguarding and acknowledgement details.
    *Examples:* Farm Africa (89p/7p/4p), Save the Children AU (82%), charity: water (widget in the hero), Fred Hollows (trust footer).

### Anti-patterns we saw (things that cheapen otherwise good sites)
- Equal bordered stat cards: Compassion gets away with it only through padding.
- Stat numerals in rotating colours, and 4 font families: Living Goods.
- Hero carousels with text baked into the images: Educate Girls.
- Stacked modals, popups and campaign bars: TechnoServe, Prosper Global.
- Deep transparency let down by dated visuals: Against Malaria Foundation.
- Counters that show "0" before JavaScript loads: Pencils of Promise.
- Generic "Read More" button labels.

### Conflicts with our brand brief (resolved in the spec)
- Several sites suggest **shell-money or woven patterns**. Our [Brand Brief §4](../../branding/BRAND_BRIEF.md) forbids copying shell-money or clan motifs, so the spec uses the **rising diagonal from the flag** as our motif instead.
- Several sites lead with **children in the hero** or offer **sponsor-a-child finders**. The brand brief says no kids as the hero, and individual child profiles create privacy risk. The spec leads with **local staff** and uses **pooled "fund a term"** giving.
