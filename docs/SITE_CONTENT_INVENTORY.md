# SR&C Site Content Inventory

_Last updated: 2026-11-30 · Merged from 5 extracts: client brief, requirements/rubric, brand research, specs/plans, current app (`app/`)._

## TL;DR
- **14 public page groups.** None is complete: 12 are partly done and 2 are empty (Accountability, University Board). That puts us at **about 40% of the content we need** (✅ = 1, 🟡 = 0.5, ⬜ = 0). Draft copy and the seed numbers are mostly done. We have **0% of photos, people, legal details and financials.**
- **Top blockers (all need SR&C):** (1) consented photos, (2) a named public contact and email, (3) legal status, board and leadership, (4) approval to publish the Nov 2026 numbers and the 110-vs-115 staff count, (5) any annual report or financials, (6) the final logo and palette, (7) which provinces or communities to show on the map.
- The ask list is at the end. The email draft to Devin is in `docs/updates/DEVIN_CONTENT_REQUEST_DRAFT.md` (draft only, **not sent**).

---

## Content rules (apply to every page)

| # | Rule | Source |
|---|---|---|
| 1 | **No invented facts.** If SR&C has not given us something, show a marked placeholder ("SR&C will add this here" / "Not yet reported"). Never strip a `[VERIFY]` tag without a source. | BIG_PICTURE rule 2; UI_UX_INSPIRATION §2; about.ejs / accountability.ejs |
| 2 | **Live numbers only.** Every public number is a server-side query over **approved** field entries, with an **"As of" date** and a **"How we count ›"** link. No numbers typed into pages, no JS count-ups, and pending or rejected entries never count. | Brief > Field app; CL-B02; B08; rubric trap #8 |
| 3 | **Same number everywhere.** Home, the pillar pages, the map, the dashboard and the fact sheet all read one shared query or view. | UI_UX_INSPIRATION §8.1 |
| 4 | **Brand text says "SR&C"** (full name: "Solomon Rise & Care", plus "Association" in formal or legal places). Use `srca` only in the domain (srca.life), code and slugs. Never shorten the name to "Care". | BR-03; NAME_MEANING §6; team rule |
| 5 | **Plain English, Grade 5–7.** Sentences of about 15 words, active voice, "we/you", one call to action per section. Say families, students, workers or crews. Never say "beneficiaries", "the poor", "victims" or "villagers". No jargon (Sync, Submit, SLA, Pipeline). | PRO_GUIDELINE §4; UI_UX_INSPIRATION §4.5, §6.6 |
| 6 | **Consent first.** Every photo and story records who consented and when. Children need guardian consent. Withdrawing consent removes the item from the site and the map at once, including cached images. Consent defaults to the narrowest use. | Brief > Story and photo consent; CL-C15–C17 |
| 7 | **Dignity.** The heroes are local adult staff doing the work. **No children as the hero image.** No pity or poverty imagery, no savior tone, no foreign visitors posing with children, no stock or AI people. Never show full name + face + village together. Captions read "First name, role, Province — Month Year · Photo: SR&C staff, shared with permission". | BRAND_BRIEF §4; UI_UX_INSPIRATION §6.5 |
| 8 | **Privacy on the map.** No homes and no exact GPS. Strip EXIF GPS from every photo. Show people counts (such as school-fee students) only as province totals. | CL-D03; UI_UX_INSPIRATION §5.3 |
| 9 | **Money in USD.** Write "$" and "USD" once. Giving uses ranges, never exact amounts. Store receipts in SBD and convert with one dated team rate (~8.4 SBD = 1 USD, **VERIFY**). | D4; 01_reference.sql L162-168 |
| 10 | **The 90% figure** describes where Orchard money goes. Never use it as an efficiency or overhead claim, and never say "100% of your gift". It is verbal only, so it stays off the site until SR&C confirms it in writing. | BIG_PICTURE rule 5; UI_UX_INSPIRATION §5.5 |
| 11 | **Founders stay behind the scenes.** Local leaders come first. Don't attribute motives to Corey, Janis or Devin. | Kickoff 19:50-33:15; BIG_PICTURE rule 3 |
| 12 | **Faith** is warm and implied. No scripture, crosses or temple images. Founders approve the wording. Keep the line "Help never depends on what anyone believes." | BRAND_BRIEF §4; UI_UX_INSPIRATION §5.7 |
| 13 | **Culture.** Use fresh rainwater imagery (never rising sea), real place names and garden greens. Avoid shell money, carvings (nguzunguzu, tomoko), tapa, the coat of arms, a flag layout, island-silhouette branding and a resort/tourism look. Don't use "Hapi Isles", "Iumi Tugeda", "wantok" or the national motto. | CULTURE_INSPIRATION §4; DEEP_DIVE §2 |
| 14 | **Don't claim** that no one walks for water, that jobs are guaranteed to last, that loans went to waste, that anyone can get help, or that we cover the whole nation. Keep pilots and possible partners separate from current results. | SOL_STORY_REVIEW |
| 15 | **National stats:** at most 2 per pillar page, each with source + year, labeled "national". | UI_UX_INSPIRATION §5.2 |
| 16 | **Pijin** only if SR&C's Honiara staff write or approve it, with an English gloss. Site language is English. | Kickoff 33:15-38:40; NAME_MEANING §7 |
| 17 | **Personas are fictional** (Samuel Ini/Talo, Sela Monlux, Claire Bennett), and so is anything marked DEMO in the seed. Never show them as real SR&C people. | 00_DIRECTOR_BRIEF; 02_demo_data.sql L20-23 |
| 18 | **Accessibility, WCAG 2.2 AA:** 4.5:1 text contrast, 3:1 UI contrast, gold/yellow never used as text, status shown as icon + word, alt text on every image, labeled inputs, keyboard use, a table twin for the map. | 403-09; CL-F08 |
| 19 | **Low bandwidth:** in-country pages under 1 MB on first load and readable within 5 s on Slow 3G. No video dependence. Images are compressed and resized automatically on upload (brief). Public target is under 500 KB, with the hero image ≤150 KB WebP. | CL-D02–D05; Brief > Low bandwidth; UI_DIRECTION §5 |
| 20 | **AI:** none on the public site or the field app. AI ships off. No beneficiary personal information and no unconsented photos go to AI, and nothing is sent automatically. | Brief > AI; WHOLE_PROJECT §2 |

---

## Sitemap

Status: ✅ have · 🟡 partial · ⬜ missing.

| Page (route) | Purpose | Audience | Requirement IDs | Content status |
|---|---|---|---|---|
| Global header/footer | Nav, brand, trust links, staff login | Everyone | CL-A01–A05, CL-B01, CL-D01–D05, 403-03, 403-05, 403-09/10, 404-09–11, BR-03 | 🟡 Copy + nav done. Logo, favicon, footer contact and legal line missing. |
| Home `/` | Mission, pillars, live results, paths in | US donors, funders, partners, faculty | CL-B02, CL-B03, 403-02 | 🟡 Mission + seed numbers + CMS hero done. Hero photo and number sign-off missing. |
| About `/about` | History, leadership, legal status, partners | Funders, partners | CL-B04, 402-18 | 🟡 Short story done. Board, leaders, legal status and partners missing. |
| Our Work: Education `/our-work/education` | Goals, projects, live results | Donors, universities | CL-B05, CL-C15, CL-C18 | 🟡 Copy + 1 project + count done. Goals, photos and stories missing. |
| Our Work: Clean Water & Shelter `/our-work/water-shelter` | Same | Donors, funders | CL-B05 | 🟡 Copy + 3 projects + counts done. Photos, repair counts and locations missing. |
| Our Work: Job Creation `/our-work/jobs` | Same; "a job first, then a business" | Donors, businesses | CL-B05 | 🟡 Copy + 110 staff done. Goals, photos and staff split missing. |
| Impact Map `/map` | Projects and businesses on a map | Everyone | CL-B06, 403-06 | 🟡 Map + privacy copy done. Real locations missing (shows 1 Honiara point). |
| Our Businesses `/businesses` | One profile per SR&C business | Funders, businesses | CL-B07, 402-15 | 🟡 2 pilots (planning) done. Start dates, staff, sites and leads missing. |
| Accountability `/accountability` | Where money goes, reports, governance | Institutional funders | CL-B08, 402-18 | ⬜ Only "How we count" exists. No reports, financials or governance documents. |
| Get Involved `/get-involved/{donor,university,business}` | 3 paths to a prefilled inquiry form | Donors, universities, businesses | CL-B09, CL-C08/C09 | 🟡 Paths + form + USD ranges done. Ranges and the giving method need confirming. |
| University Project Board | Open problems for student teams | Universities | CL-B10, 402-19 | ⬜ Only DEMO challenges exist. Scope is likely cut to an open-problems list. |
| Contact `/contact` | Named contact + inquiry form | Everyone | CL-B11, CL-B12, CL-C08–C11, CL-F07 | 🟡 Form + 5-day promise done. Named contact, email and address missing. |
| Privacy & photo consent `/privacy` | Privacy policy, consent and withdrawal | Everyone | CL-F06, CL-F07, CL-E06, CL-C15–C17, 403-05 | 🟡 Draft sections live. Legal entity, privacy contact and retention missing. |
| 404 + Thanks pages | Recovery and confirmation | Everyone | CL-B12 (confirmation) | 🟡 Thanks copy exists. 404 copy not written yet (team can write it; no client facts needed). |

Not public (listed for completeness): Admin/CMS (`/admin/site`, `/admin/documents`) and the Field app (`/field`). These pages feed the public pages. They are covered in §16.

---

## 1. Global header / footer / meta

**(a) Sections in order**
1. Skip link "Skip to main content" (public-top.ejs L50).
2. Header: logo link to `/` (currently a text placeholder "SR&C"; public-top.ejs L54). Nav: Home, Our Work, Impact Map, Businesses, About, Accountability, Contact, plus a green **Get Involved** button. CSS-only phone menu with no JS, so the strict CSP works (public-top.ejs L18-27, L55-59).
3. Per-page `<title>` "X · SR&C" (default "SR&C · Solomon Rise & Care") and a meta description. Open Graph tags + a 1200×630 share card are deferred (BIG_PICTURE cut 6).
4. Footer: mission line. Links: Get Involved, Contact, Accountability, **Report a concern**, Privacy, **Staff login** (`/login`). USD note. Legal line "Solomon Rise & Care Association (SR&C) · srca.life" (public-bottom.ejs L5-12; UI_DIRECTION §3.1 step 7).

**(b) Facts / copy we have**
- Full name **Solomon Rise & Care Association** (Brief > The Client). Brand text **SR&C** (client deck Slides 5-7; BR-03). Domain **srca.life** is **team-registered** (REQUIREMENTS_PROGRESS 404-09; COMMAND_CENTER). The brief says "SRCA owns all accounts and domains", so it must be transferred to SR&C at handoff.
- Existing informal logo (client deck Slide 1): blue/green/yellow curved wave with a frangipani flower, text "Association ♡ / Solomon / — Rise & Care —". The brief still says SR&C has "no established visual identity" and asks for a full rebrand, so treat it as a reference only.
- Default description: "Solomon Rise & Care (SR&C) helps families in the Solomon Islands with school, clean water, safe homes and local jobs." (public-top.ejs L15)
- Fonts in the app: League Spartan 700 + Montserrat 400/600. Theme color #0B3A7E (public-top.ejs L36-40). Tokens are in `docs/neon-ui/tokens.css`. **Not client-approved** (see conflicts).
- Pillar icons: Education = book-open, Clean Water & Shelter = droplet, Job Creation = briefcase (Lucide) (01_reference.sql L78-80).

**(c) Missing**
- Final logo (full + compact icon; color, 1-color black, 1-color white; SVG/PNG/PDF + source files). The current icon is a Design.com AI trace and must be replaced (CL-A05 at risk).
- Final palette and fonts, plus client confirmation that flag colors suit a nonprofit (BR-15).
- Footer contact (email/phone), social links (only if SR&C has any; the brief says SR&C has "no website or any internal or external web presence" today, so do not assume a Facebook page exists), and a legal/registration line.
- Report-a-concern / safeguarding policy and who it goes to.
- Whether "Association" and the Church name appear in branding or the footer.

**(d) Assets**
- Logo SVGs. Favicon set (ico 16+32, icon.svg, apple-touch 180, 192, 512, 512 maskable, site.webmanifest). OG image 1200×630 (mockup: `docs/branding/mockups/facebook-share-card.html`).
- Lucide SVG set + ISC license notice in `/licenses`. **Do not use** `docs/branding/kit-reference/svg/*` (Design.com trace).
- Reference only: SR&C's existing informal logo (client deck Slide 1). Ask for the original file if any element should carry over.

---

## 2. Home `/`

**(a) Sections in order**
1. **Hero:** eyebrow "Solomon Islands · Local-Led". H1, subtitle and CTA come from CMS `home/hero`. Second button "See our impact map" → `/map`. Captioned photo of a consented adult (4:3).
2. **Live impact strip** (CMS `home/impact_intro` heading). Stat tiles are **computed from approved field entries**, each with "As of [date]" + "How we count ›". Below them, the note "Counted live from field reports checked by SR&C staff. Pending entries are never counted."
3. **Three pillar cards:** icon, tagline, 2 sentences, "Learn about [Pillar] →".
4. **Map teaser:** static SVG, no Leaflet. Privacy line, then "Open the impact map".
5. **Get Involved doors:** Give / Universities / Businesses. Reassurance strip: "A real person replies within 5 business days · All amounts in USD · View Accountability ›".
- No carousel, video, pop-ups or count-ups. Page under 500 KB.

**(b) Facts / copy we have**
- **Mission (verbatim, client deck Slide 3):** "Uplift families in the Solomon Islands by bridging the gap between need and opportunity, with dignity, faith and self-reliance."
- **Seed values for live tiles** (client deck Slide 3, "Program Data, Nov 2026"). Use these **only as approved seed entries, never as text**: 105 WASH stations serving 450+ people · 977 children in school through school fees · 110 local employees · 65 widows and single mothers receiving food support · 600+ microloans (history, not a tile).
- Published CMS hero (02_demo_data.sql): **"Rising together in the Solomon Islands"** / "Solomon Rise & Care helps families with clean water, school fees, and local jobs — tracked in the field and shared openly." CTA "Get involved".
- Published CMS impact_intro: "Our impact, verified in the field" / "Every number on this page comes from field reports our staff have reviewed and approved."
- Map teaser (home.ejs L80): "...To keep families safe, each pin is placed near the spot, not on it."
- Door copy (home.ejs L92-104): "Help pay for school, clean water and local jobs." / "Bring your students to work on real problems with us." / "Sponsor a project or help local businesses grow."
- Candidate line (client's own words, deck Slide 6): **"A job first, then a business."**

**(c) Missing**
- Client OK to publish the Nov 2026 numbers, their exact labels ("children" vs "children and youth"; 110 vs ~115) and definitions (cumulative or current; does the 450+ overlap with the 977?).
- Entry-level seed data (dates, provinces) behind each total.
- A consented hero photo of adult local staff at work. Final hero headline (CMS vs fallback vs UI_DIRECTION draft). Video is deferred.

**(d) Assets**
- Hero photo (WebP ≤150 KB, 1200 px, EXIF stripped, caption). 3 pillar icons. Static SVG archipelago (<2 KB).

---

## 3. About `/about`

**(a) Sections in order**
1. Head "About Solomon Rise & Care" + lead.
2. **Visible placeholder notice** until SR&C supplies its content: "This page is a placeholder. SR&C will add its story, leaders and board here." (about.ejs L15-17).
3. Mission (verbatim) + 3 pillars + values.
4. Our story (CMS `about/story`).
5. Our approach (CMS `about/approach`): "A job first, then a business".
6. Local team first, founders second (only if the client approves).
7. Board & leadership.
8. Legal status.
9. Partners, grouped by role, with no logo wall.
10. Optional country fact box.

**(b) Facts / copy we have**
- Established **2025** (Brief > The Client). Formerly **"Solomon Bridge"** (kickoff 04:56-19:50, verbal; BRAND_BRIEF §1).
- Who we serve (deck Slide 3, **wording needs Church approval**): "Members of The Church of Jesus Christ of Latter-day Saints in the Solomon Islands, and others in the community when Church leaders direct."
- How needs are found (Slide 3): "Local Church leaders, Relief Society sisters, and ministering visits identify the families most in need."
- How it's run (Slide 3): "Local team based in Honiara; funded mainly by Orchard Charities to date, with plans to expand donor base over time and generate revenue."
- Published CMS story (02_demo_data.sql L201-206): "Solomon Rise & Care (SR&C) is a Solomon Islands nonprofit with about 110 local staff. We work in three areas: education, clean water and shelter, and job creation."
- Published CMS approach (L207-212): "We hire locally first — our WASH crews and mentors are community members. Next we are planning small pilots, a café and a farm, to test businesses that can sustain themselves."
- Safest long story (SOL_STORY_REVIEW Reconciled Brand Story): "Solomon Rise & Care was first called Solomon Bridge. Today, our team in Honiara works with families on school, clean water, and jobs. ..."
- Country context with sources (deck Slide 2: World Bank Country Diagnostic 2024, UNDP HDR 2022, IMF, ITU 2024, UN DESA): ~840K people, ~75% rural, nearly 1,000 islands, GDP/person ~$2,300 (among the lowest in the Pacific), HDI 156/193, 61% under $3.65/day (last household survey), 17% on the power grid, ~29% use the internet, 1 of 44 UN Least Developed Countries, over 3/4 of the workforce live off subsistence farming and fishing.
- Timeline for the optional country fact box (deck Slide 2): 1893 British protectorate · 1942–43 WWII Guadalcanal campaign · 1978 independence · 1998–2003 "The Tensions" · 2003–17 RAMSI · 2021 Honiara riots. Use with care (the conflict and riot years can read as a pity frame).
- Who the brief's users are: "SRCA board and staff (US)" manage inquiries and publish updates (Brief > Users). This implies the board is US-based. Confirm before stating it.
- Audience scope (kickoff 19:50-33:15, verbal): SR&C focuses on Church members today because of personal funding limits. The website is meant to attract outside NGOs and partners so the work can grow wider.
- Orchard Charities is the Lindleys' family foundation (kickoff 04:56-19:50, verbal). Matters for any conflict-of-interest or governance wording. Do not publish without OK.
- Partners named in sources: Orchard Charities (main funder, Slide 3); BYU Pathway (Slide 4); authorized provider of Church P-13 education funds (Slide 4). World Vision is a **possible pilot only** (Slide 7) and **not a partner**.
- Founders (verbal, **needs approval and should stay low-key**): Corey Lindley; Devin Lindley (son). Team docs name Corey's wife as Janis (BRAND_BRIEF §1). This is **not** in the client sources.

**(c) Missing**
- Founding story: exact 2025 founding vs the Solomon Bridge takeover, and the reason for the rename.
- Board names, roles and bios. Local leadership names and photos.
- Legal status: registered name, country, registering body, number, date. Any US tax-exempt status or EIN, and any US giving vehicle.
- Confirmed partner list with permission to name them and use logos.
- How visible the founders should be. Church wording. Whether faith shows beyond the mission line.
- Where SR&C works: Honiara only, or the outer islands too?
- OK to mention the microloan lessons publicly.

**(d) Assets**
- Consented local team photos. Honiara team group photo (deck Slide 1; we need the original + consent). Founder photo only if approved. Partner logos only with permission. Optional simple timeline graphic with no national symbols.

---

## 4. Our Work: Education `/our-work/education`

**(a) Sections in order** (shared pillar template)
1. Breadcrumb + 3-pill switcher.
2. Intro + 3 points (or 4 steps "How it works").
3. Consented adult photo.
4. **By the numbers**: 3 tiles **computed from approved field entries** (students reached, checked field reports, public projects) + As of + How we count.
5. Projects list (name, province, one sentence; never GPS or notes).
6. Optional "Why it matters" (max 2 national stats with sources).
7. CTA "Help with Education" → `/get-involved/donor?pillar=education` + map link.

**(b) Facts / copy we have**
- 977 children and youth in school **this year** (deck Slide 4; seed, as of 2026-11-20). Slide 4 says "this year", so it reads as a current-year count, not cumulative. Still confirm.
- Why it matters (Slide 4): families must pay school fees in the Solomon Islands, and without help many simply can't attend.
- School fees Nursery–Form 7 (Form 7 is the local end of schooling, roughly K–12 equivalent; Slide 4). Uniforms, books and supplies for families with no income. Mentoring for academic and spiritual growth. Authorized provider of Church P-13 education funds. Partners with BYU Pathway (deck Slide 4).
- App copy (routes/public/index.js L29-37): tagline "Helping kids stay in school." / intro "School costs money for fees, books and uniforms. Many families cannot pay. SR&C helps kids start school and stay there."
- Project "School Fees Program", area "Honiara and outer islands", status Ongoing (01_reference.sql L116-118).
- Approved microcopy: "We help with school costs so parents don't have to choose between food and school." (UI_UX_INSPIRATION §5.2)
- Verbal only (kickoff Pillar 1): families must attend parent education classes and stay active in church, and youth attend seminary (tied to P-13). These are eligibility conditions; Church wording needs approval before any public use. 100 Chromebooks arriving next week: the kickoff notes say they are for BYU Pathway/education, and separately that the core SR&C team already has computers (kickoff 19:50-33:15). Other team docs disagree; the kickoff source supports education.
- How the count is made (kickoff Part 2 04:25-07:12, Corey): field officers go out to register children for school, collect receipts and take photos. This is the real-world source behind the education tile and the "How we count" copy.

**(c) Missing**
- Pillar goals or targets. Named schools and provinces. A breakdown of the 977.
- USD cost of one child's school year. Eligibility wording.
- Consented stories and photos (adult teachers or staff; guardian consent for any child).
- **Fix needed:** the app line "We work with local schools and teachers." has no source. Confirm it or cut it.
- Approval of the "spiritual mentoring" wording.

**(d) Assets**
- Consented education photos (walk to school, classroom with teacher; no child as hero). book-open icon.

---

## 5. Our Work: Clean Water & Shelter `/our-work/water-shelter`

**(a) Sections in order:** same template as Education. CTA "Help with Clean Water & Shelter" → `/get-involved/donor?pillar=water-shelter`.

**(b) Facts / copy we have**
- **105 WASH stations** built at members' homes. Each has a water tank, toilet, shower and sink, and together they serve **450+ people**. Local SR&C crews build them (deck Slide 5).
- Safe homes: SR&C fixes and rebuilds homes for widows, the elderly and single parents, and reinforces homes against cyclones (Slide 5). **There is no count of repaired homes.**
- Food support for **65 widows and single mothers** (Slide 5; seed), for those "with no way to earn a living and no family to help" (Slide 5).
- Built-in jobs (Slide 5): local SR&C crews do the construction, so WASH and repair work also creates jobs. Good cross-link to Job Creation.
- Verbal only (kickoff Pillar 2): the stations are rainwater collection tanks at homes, so families don't have to walk far for water. Fits rule 13 (fresh rainwater imagery); rule 14 still bars "no one walks for water".
- App copy (index.js L40-48): "Clean water keeps families healthy. A safe home keeps them dry in storms. SR&C builds WASH stations (water, sanitation and hygiene) and helps fix homes."
- Projects (01_reference.sql L107-115): WASH Stations Program; Cyclone-Resilient Home Repairs; Widows & Single Mothers Food Support. All are Ongoing, area "Solomon Islands", start date unknown.
- Approved microcopy: "A water station counts once it's built and a staff member has logged it with a photo, and the office has checked it." / caption line "Clean water, close to home."

**(c) Missing**
- Pillar goals. Locations or provinces of the stations. USD cost per station. Number of homes repaired.
- Consented before/after photos and a crew story.
- **Fix needed:** the app line "We build and fix WASH stations in villages." The deck says "at members' homes", so align to that.
- Final pillar name and slug (see conflicts).

**(d) Assets**
- Photos of a finished station (no people is fine) or a crew at work, with EXIF GPS stripped. droplet + house icons.

---

## 6. Our Work: Job Creation `/our-work/jobs`

**(a) Sections in order:** same template + explain **"a job first, then a business"** + a link to Businesses.

**(b) Facts / copy we have**
- **110 local employees** (deck Slide 6: all Church members, including many local priesthood leaders; the Church wording needs approval).
- Labor gap: ~9,000 young people enter the job market each year vs ~2,100 formal jobs, a gap of ~6,900 a year (World Bank, Solomon Islands Economic Update, June 2026; deck Slide 6).
- Lesson from 600+ microloans: loans went to members who had finished the Church's *Starting and Growing a Business* class, yet most businesses failed. Most borrowers had never held a job, and business cash often went to urgent family needs (Slide 6). **We need the client's OK to publish this.**
- The brief's own wording of the model (Brief > The Client): start small businesses and hire community members, "so they learn to hold a job before running a business of their own."
- WASH and repair crews are SR&C jobs too (Slide 5), which helps explain where the 110 staff work.
- Verbal context (kickoff Pillar 3): people move from the outer islands to Honiara for school and church, where they have no garden, no fishing and no income.
- DB description (01_reference.sql L80): "'A job first, then a business': local jobs today and community businesses that can sustain themselves."
- App copy: tagline "Steady work for local people." / "We hire and train local staff."
- Verbal only: ~20% of members have jobs, and 90% of those jobs come from SR&C.

**(c) Missing**
- Pillar goals. What the 110 staff do (WASH crews, field officers, etc.). A consented worker story and photos.
- **Fix needed:** the app copy "helps small businesses grow, including businesses run by widows and single mothers" and "work they can count on" claim businesses that don't exist yet. Only 2 pilots are in planning. Cut this copy or reword it.
- Whether the Hamilton and Elder Gong quotes (deck Slide 8) belong on the public site.

**(d) Assets**
- Consented photos of crews or staff at work (gender-balanced). briefcase icon.

---

## 7. Impact Map `/map`

**(a) Sections in order**
1. Lead + privacy line.
2. Pillar filter chips.
3. Map (external API, **only on `/map`**) with +/- zoom and arrow pan buttons and a legend (shape + color + label).
4. Popups: title, pillar badge, area, approved count, reported date, and a "Show photo" button only when consent is active.
5. **Table/list twin** below the map.
6. noscript notice + OSM attribution.
- Pins come **only from approved entries**.

**(b) Facts / copy we have**
- App: Leaflet 1.9.4 + OSM, data from `/api/public/map`. Programs share one generalized point in Honiara (-9.43, 159.95). Pilots have no location (01_reference.sql L89-95).
- Lead copy (map.ejs L7): "Each pin is a field report that our staff checked and approved. To keep families safe, pins are placed near the spot, not on it..." (precision is in conflict, see below).
- Microcopy: "Updated when entries are approved", never "real-time".
- Province centroids are in seed_stats.sql §1 and SOLOMON_ISLANDS_RESEARCH §8. **They have no cited source, so VERIFY them against OSM.** Label Honiara as a capital territory, not a province.

**(c) Missing**
- Which provinces and communities SR&C actually works in. Real generalized locations.
- Client sign-off on the precision of home-based sites.
- Confirmation of the map API (the course tutorial vs D3 vs Leaflet). Simplified province GeoJSON (<100 KB) if we show boundaries.

**(d) Assets**
- Tile provider + attribution. Markers: circle = Education, diamond = Water, square = Jobs. Consented thumbnails.

---

## 8. Our Businesses `/businesses`

**(a) Sections in order**
1. Lead.
2. Profile cards **from DB rows**: name, area, status, started, staff as of [date], run by (with consent only), one-line description, progress toward self-sustaining. Empty fields say "Not yet reported". Revenue is hidden unless SR&C supplies it.
3. CTA "Partner with a business" → `/get-involved/business`.

**(b) Facts / copy we have** (deck Slide 7: SR&C-owned 6-month pilots)
- **Café & Shave Ice Pilot:** led by the SR&C women's team. Looking for a site outside the hotels (Pematina Plaza or the port). Rent quotes and a forecast are in progress. App status: "Pilot (planning)".
- **Farming & Gardens Pilot:** chickens, pigs and crops for local markets. Poultry demand is high, and today one supplier imports all the day-old chicks (Slide 7). App status: "Pilot (planning)", site to be decided.
- **HER Project:** a *possible* pilot with World Vision: women make and sell reusable sanitary pads, paired with menstrual health education for girls in Makira Province. **It is not confirmed.** Don't show it without permission.
- Slide 7 sources: SR&C program data; SI trip report Nov 2026; World Vision HER Project concept note.
- Verbal (kickoff 19:50-33:15): business registration fees are fairly high, so SR&C only registers a venture once it is confident in the plan. The pilots are likely not registered yet; don't call them registered businesses.
- Pilots are seeded with 0 employees and no revenue. **Do NOT use** the old invented seed years 2021/2022, the SBD revenues, or the FIELD_PWA_SPEC fixture names.

**(c) Missing**
- Start dates, sites, leads (with consent) and staff counts.
- SR&C's definition of "self-sustaining" and how progress is measured.
- Whether in-progress pilots may be shown publicly. Whether SR&C wants outside business sponsors.

**(d) Assets**
- Business photos or logos (when they exist). A progress-to-self-sustaining visual.

---

## 9. Accountability `/accountability`

**(a) Sections in order** (question style)
1. **Placeholder notice** until documents exist.
2. Where does the money go? (as text, not a chart image; no split until confirmed)
3. Who checks the numbers? (Phone → Office check → Approved → Live)
4. **How we count** (`#how-we-count`; one row per metric `#metric-<id>`)
5. Our photo & story promise
6. Documents shelf **from the `accountability_documents` table**, with status chips (Audited / Unaudited / SR&C to provide)
7. Report a concern
8. USD statement
- Use the full name with "Association" here.

**(b) Facts / copy we have**
- How-we-count copy (accountability.ejs L20-23): reports come from phones; staff check each one; the site adds only checked reports, with no number typed by hand; photos appear only with consent and are removed at once if consent is withdrawn.
- Photo promise: we ask first · saying no changes nothing · never full name + face + village together · we may use a different name · you can ask us to remove it (contact `[VERIFY]`).
- "Audited statements: not yet available. We'll post them here." / "All money amounts on this site are in US dollars (USD)."
- "Funded mainly by Orchard Charities to date" (deck Slide 3) is the **only** written funding fact.
- Verbal only: Orchard gives $1M–$2M a year and 90% goes to WASH + education (kickoff Part 2 04:25-07:12). **Do not publish yet.**
- Why the page matters to the client (kickoff Part 2 04:25-07:12, Corey): field officers capture school registrations, receipts, photos and WASH work offline so SR&C can prove accountability **to the Church and partner organizations**. "Who checks the numbers?" should describe this flow.
- Orchard Charities is the Lindleys' family foundation (verbal). Funders reviewing governance may ask about related-party funding; a conflict-of-interest line belongs here once SR&C confirms.

**(c) Missing**
- Funding split (figure, year, base, currency) in writing, and permission to name Orchard Charities and publish amounts.
- Annual report(s), financial statements or audit. Fiscal year.
- Governance: constitution or bylaws, board list, conflict-of-interest policy, registration and tax documents.
- Withdrawal contact (named in-country person or phone). Safeguarding policy.

**(d) Assets**
- PDFs (annual report, governance, financial summary). Report cover template.

---

## 10. Get Involved `/get-involved` + `/donor`, `/university`, `/business`

**(a) Sections in order**
1. Hub: "Help families in the Solomon Islands" with 3 door cards (heart / book-open / briefcase), each with 2 example bullets (placeholder until confirmed) and "Start →".
2. Each door: intro + reassurance strip + a **shared inquiry form** with a hidden `inquiry_type` and an optional `?pillar=` preselect.
3. Thanks state (see §14).
- No mailto links and no CAPTCHA (honeypot + rate limit instead).

**(b) Facts / copy we have**
- Head (get-involved.ejs L6-7): "Help families in the Solomon Islands" / "Pick the way that fits you. Each one takes about two minutes."
- Donor intro: "Your gift helps kids go to school, families get clean water, and local people find work. Tell us a little about you and we will reach out." University and business intros are in index.js L75, L81.
- Inquiry types: donor, funder, university, business, volunteer/mentor, other. Support types: funding, student projects, mentoring, expertise, in-kind (Brief > Inquiry Form).
- Giving ranges in the app (USD): Under $100 · $100–$499 · $500–$999 · $1,000–$4,999 · $5,000–$9,999 · $10,000+ · Not sure yet (index.js L88-96). **Team-chosen, not client-confirmed.**
- Audience: individual donors mostly in the US; institutional funders on desktop; partners (universities, NGOs, businesses) (Brief > Users).

**(c) Missing**
- How donors actually give (online? through Orchard Charities? bank/M-Selen?). Tax-deductibility statement. Whether SR&C takes general public gifts. **Online payments are out of scope, so the form takes inquiries only.**
- Confirmed giving tiers. Example asks per door (e.g., USD cost of one WASH station or one school year).
- Volunteer/mentor opportunities.

**(d) Assets**
- One photo or icon per door.

---

## 11. University Project Board

**(a) Sections in order** (V1 scope: Phase 2 justification documented per CL-B10 / 402-19)
1. Intro.
2. Open-problems list **from the `university_challenges` table** (title, problem, outcome, eligibility, funding note, status).
3. "Apply" → university inquiry form.
4. Note: "Rubric scoring and milestone funding are handled by SR&C staff (Phase 2)."

**(b) Facts / copy we have**
- Universities are a named partner audience. The form has a "University and program" field (Brief).
- Schema is ready (university_challenges, university_applications). Funding transfers happen offline.
- The 2 seeded challenges are **DEMO** ("Low-cost water quality checks for WASH stations", "Offline bookkeeping for the café pilot"). **Do not show them as SR&C asks.**
- **Fix needed:** the reply template says "Our open challenges are listed on our Get Involved page", but no page renders them yet.

**(c) Missing**
- Real open problems. Rubric criteria. Funding amounts and milestones. A progress report template.
- A contact for university partnerships. The team's final scope decision.

**(d) Assets:** none.

---

## 12. Contact `/contact`

**(a) Sections in order**
1. Head "Send us a message" + lead.
2. **Named contact person(s)** (only if confirmed).
3. Contact line: email · phone · "reply in 5 business days".
4. Inquiry form with a visible type select. Fields: name\*, email\*, phone, organization & role (\* if not an individual, per the brief), country/state\*, pillars\*, support type\*, giving range (donor/funder only), university & program (university only), message\*, newsletter opt-in, consent to be contacted\*, hidden source page, honeypot.
5. Success/error banners.

**(b) Facts / copy we have**
- Lead (contact.ejs L7): "A real person on our team reads every message. We try to reply within 5 business days."
- Consent text: "Yes, SR&C may contact me about this message. We never sell your data. See our privacy page."
- Local team is based in Honiara (deck Slide 3). Locals use Facebook Messenger, not WhatsApp (kickoff 19:50-33:15).
- `hello@srca.life` is **team-proposed**, not confirmed live (concepts/many-hands/PROVENANCE.md).

**(c) Missing**
- Name, title, email and photo of the contact person(s), with consent to publish.
- Public email, phone, mailing or office address. Sending domain for SPF/DKIM/DMARC.
- The country/state list. Auto-reply and staff-alert wording. Who gets the alerts.

**(d) Assets**
- Contact headshot(s).

---

## 13. Privacy & photo consent `/privacy`

**(a) Sections in order**
1. What we collect, why, and who sees it.
2. When you send us a message.
3. Families and children: consent, guardian consent, withdrawal.
4. Maps & photo location (no homes; EXIF GPS stripped).
5. Cookies.
6. AI use (off; no beneficiary data).
7. Third parties (OSM, Google Fonts).
8. Data retention.
9. Your rights: access, change, delete.
10. Questions / privacy contact.
11. Last updated date.
- Linked from the footer and from every form.

**(b) Facts / copy we have** (privacy.ejs L13-37 unless noted)
- We keep name, email and message only to reply. Only SR&C staff see them, and giving amounts are hidden from staff who don't need them. We never sell or trade data. People can request access, changes or deletion via the contact form.
- Consent is required (parent/guardian for a child). We take items down right away on withdrawal. We never show a child's name or exact home location. Phone location data is stripped from photos.
- Cookies: no tracking or ad cookies. Staff logins use one cookie.
- Withdrawal blocks direct photo URLs but cannot recall copies already downloaded. Say so honestly (B06).
- No beneficiary names, contacts, messages, locations or photos go to AI. AI ships off (WHOLE_PROJECT §2).
- Hosting is in Sydney (ap-southeast-2). Photos are stored in S3. RDS backups are kept 7 days (REQUIREMENTS_PROGRESS).
- Consent policy idea: use, place, expiry 1/3/5 years, withdrawal contact (CULTURE_INSPIRATION §8 rule 3).

**(c) Missing**
- Legal entity name and jurisdiction. Privacy or controller contact. Retention periods. Who may consent for a child.
- Effective date. Client or legal review.
- **Fix needed:** the map precision text here ("within about 1 km") disagrees with map.ejs and migration 008 (see conflicts).

**(d) Assets:** none.

---

## 14. 404 + Thanks pages

**(a) Sections in order**
- **404:** plain heading ("We can't find that page"), 1 sentence, and links to Home, Our Work, Get Involved and Contact. Static, under 50 KB, no client facts needed.
- **Thanks (form success):** "Thank you, [First name]. We received your message about [path]. A real person on our team will reply within 5 business days." Show a reference number (format `SRC-00073`) and links back to Home and Accountability.

**(b) Copy we have**
- UI_DIRECTION §3.4 thanks copy. BASELINE_PLAN §5.3 message "Thank you. Our team has received your inquiry and will reply within 5 business days." App success text: "Thank you! We got your message. A person on our team will reply soon."
- **Rule:** don't promise "we emailed you" unless the auto-reply is actually sent. Today it is logged, not sent (B11).

**(c) Missing**
- 404 copy (team writes it). The decision on whether the auto-reply is sent via SES.

**(d) Assets:** optional small illustration. No photos.

---

## 15. Stories (CMS-managed, used on Home, pillar pages and the map)
- **Must have:** a consent record per story or image (who + when). Guardian consent + the child's agreement for anyone under 18. First name and broad location only. Present-tense captions only for photos ≤18 months old. A 4-question check before publishing: true? consented? free of stereotypes? safe and private?
- **Have:** none. The only story in the seed is **DEMO** (02_demo_data.sql L95) and must never go public.
- **Missing:** all stories, photos and consent records.

## 16. Admin/CMS + Field app (not public; they feed public content)
- **CMS keys in use:** `home/hero`, `home/impact_intro`, `about/story`, `about/approach`. The other page copy (pillars, businesses, accountability, get involved) is **hardcoded in routes** and needs CMS keys if staff should edit it.
- Draft → publish with version history. Alt text required on every upload. Entity managers: Businesses, Partners & Leadership, Accountability Documents.
- **Field app copy:** status words are "Saved on phone · Sending… · Sent, waiting for check · Approved · Needs help". Consent script read aloud before the camera opens: "Anyone may see this photo. Saying no is OK. Nothing changes for you." Offline message: "No signal right now. Keep working — entries stay safe on this phone."
- **Missing:** staff list and roles, CRM owners, and the projects/schools list for the field dropdowns. Optional Pijin review of labels.

---

## Fact sheet: verified (written client or cited source)

| Fact | Value | Source |
|---|---|---|
| Full name | Solomon Rise & Care Association | WEBSITE_BRIEF_ARCHIVE > The Client |
| Brand short name | SR&C (srca only in domain/code) | Client deck Slides 5-7; REQUIREMENTS_PROGRESS BR-03 |
| Domain | srca.life (registered by the team; transfer to SR&C at handoff, since "SRCA owns all accounts and domains") | REQUIREMENTS_PROGRESS 404-09; Brief > Technical |
| Established | 2025 | WEBSITE_BRIEF_ARCHIVE > The Client |
| Mission | "Uplift families in the Solomon Islands by bridging the gap between need and opportunity, with dignity, faith and self-reliance." | PRESENTATION_DECKS_DIGEST Slide 3 |
| Pillars | Education · Clean Water & Shelter · Job Creation | Deck Slides 4-6 |
| Base | Local team based in Honiara | Deck Slide 3 |
| Main funder | "Funded mainly by Orchard Charities to date" | Deck Slide 3 |
| WASH stations | 105, each with tank + toilet + shower + sink, serving 450+ people, built by local SR&C crews | Deck Slides 3, 5 (Program Data, Nov 2026) |
| Children in school | 977 ("children and youth in school this year", Slide 4; "children kept in school through school fees", Slide 3) | Deck Slides 3-4 |
| School scope | Fees for Nursery–Form 7; uniforms, books, supplies; mentoring | Deck Slide 4 |
| Church education funds | Authorized provider of Church P-13 funds | Deck Slide 4 |
| BYU Pathway | Partners to equip and mentor students | Deck Slide 4 (via Faculty Deck Slide 8) |
| Local employees | 110 | Deck Slides 3, 6 |
| Food support | 65 widows and single mothers | Deck Slides 3, 5 |
| Microloans (history) | 600+; most businesses failed | Deck Slides 3, 6 |
| Model | "Our new model: a job first, then a business." | Deck Slide 6 |
| Pilots (6-month, SR&C-owned) | Café / Shave Ice (women's team); Farming & Gardens. HER Project with World Vision = *possible* only | Deck Slide 7 |
| Youth jobs gap | ~9,000 enter the job market each year vs ~2,100 formal jobs | Deck Slide 6 (World Bank SI Economic Update, June 2026) |
| Country stats | ~840K people; ~75% rural; nearly 1,000 islands; GDP/person ~$2,300; HDI 156/193; 61% under $3.65/day; 17% on grid; ~29% internet; UN LDC | Deck Slide 2 (World Bank 2024, UNDP HDR 2022, IMF, ITU 2024, UN DESA) |
| Site language | English | Kickoff 33:15-38:40 |
| Reply flag | Inquiries with no staff response after 5 business days are flagged (an internal CRM rule). The public "we reply within 5 business days" promise is a **team choice** built on it; get SR&C's OK. | Brief > Lite CRM |
| Existing informal logo | Blue/green/yellow wave + frangipani, "Association ♡ / Solomon / — Rise & Care —" (to be replaced by the rebrand) | Deck Slide 1 |
| Microloan detail | Loans went to members who finished the Church's *Starting and Growing a Business* class; cash often went to urgent family needs | Deck Slide 6 |
| Pilot detail | Farming: one supplier imports all day-old chicks. HER (possible): women make/sell reusable pads + menstrual health education for girls, Makira Province | Deck Slide 7 |
| CRM statuses | New, Contacted, In conversation, Partner/Donor, Closed | Brief > Lite CRM |
| Inquiry types | donor, funder, university, business, volunteer/mentor, other | Brief > Inquiry Form |
| Seed "As of" | Nov 2026 (seed entry date 2026-11-20 in app; see conflicts) | 02_demo_data.sql L88-91 |

## Assumed / unverified (do NOT publish until SR&C confirms)

| Item | Status | Source |
|---|---|---|
| Orchard gives $1M–$2M a year; 90% goes to WASH + education | Verbal (Corey) | Kickoff Part 2 04:25-07:12 |
| ~20% of members employed; 90% of those jobs are SR&C's | Verbal | Kickoff Pillar 3 |
| Formerly "Solomon Bridge"; the Lindleys took over and funded it | Verbal | Kickoff 04:56-19:50 |
| Orchard Charities = the Lindleys' family foundation | Verbal | Kickoff 04:56-19:50 |
| Board is US-based | Inferred from the brief's "SRCA board and staff (US)" user row | Brief > Users |
| Education eligibility: parent classes, staying active in church, youth seminary | Verbal; Church wording needs approval | Kickoff Pillar 1 |
| WASH stations are rainwater collection tanks at homes | Verbal | Kickoff Pillar 2 |
| SR&C registers a venture only once confident (high registration fees) | Verbal | Kickoff 19:50-33:15 |
| ~30% of adults have cheap Android phones; charging and Starlink at church | Verbal (field-app design only, not public copy) | Kickoff 19:50-33:15 |
| Corey and Devin Lindley bios | Verbal intro by a professor; needs approval | Kickoff 04:56-19:50 |
| Corey's wife named Janis | Team doc only | BRAND_BRIEF §1 |
| Janis quote "Why are these kids not in school?" | Unverified | FOUNDERS_AND_USERS_PLAYBOOK §1 |
| Corey travel ("returned March; visiting again in February") | Summary file only | INTEX_MASTER_SUMMARY §2 |
| Coverage "Honiara and the outer islands" | Verbal; app seed area | Kickoff Pillar 1; 01_reference.sql L116 |
| 100 Chromebooks (kickoff: for BYU Pathway/education; core team already has computers) | Verbal; other team docs say office use | Kickoff 19:50-33:15 |
| Staff ~7th-grade education; ~2% fluent English | Verbal (for UI design only, not public copy) | Kickoff Admin Usability / Language Q&A |
| 83% lack electricity and running water | Verbal, unsourced | Kickoff Solomon Islands Reality |
| ~8.4 SBD = 1 USD | Team assumption | 01_reference.sql L165-168 |
| Province centroid coordinates | No cited source | seed_stats.sql §1; SI_RESEARCH §8 |
| hello@srca.life | Team-proposed | many-hands/PROVENANCE.md |
| Brand direction ("Water Close to Home"), flag palette, League Spartan/Montserrat | Team picks, not client-approved | BR-02, BR-05, BR-15 |
| App giving tiers (Under $100 … $10,000+) | Team-chosen | index.js L88-96 |
| Church growth numbers (1,500 → 4,000 etc.) | Do not publish | SOL_STORY_REVIEW |
| All DEMO seed rows (story, CRM people, challenges, review-queue entries) and all personas | Fictional | 02_demo_data.sql; 00_DIRECTOR_BRIEF |

## Conflicts to resolve

| # | Topic | Version A | Version B | Proposed handling |
|---|---|---|---|---|
| 1 | Staff count | ~115 (Brief > The Client; RBAC spec) | 110 (deck Slides 3, 6; seed) | Use **110** (latest client data); ask Devin |
| 2 | WASH people served | "450+" (deck) | App tile shows "450" with no "+" (stats.js L107) | Show "450+" or "at least 450"; fix the tile |
| 3 | Children label | "children and youth" (Slide 4) | "children" (Slide 3) / "kids" / "students" (app) | Ask; until then use "children and youth in school" |
| 4 | "As of" date | 2026-11-20 (02_demo_data.sql) | 2026-11-30 (BASELINE_PLAN / seed_stats) | Pick one seed date; label it "Nov 2026" |
| 5 | Pillar 2 name/slug | "Basic Human Needs" (brief, specs) | "Clean Water & Shelter" (deck); app "Water & Shelter" `/water-shelter`; DB `clean-water-shelter` | Use the client deck name everywhere; one slug |
| 6 | Pillar 3 name | "Job Creation" (deck, DB) | "Local Jobs" `/jobs` (app copy, map chips) | Use "Job Creation" in headings |
| 7 | 65 widows: pillar | Clean Water & Shelter (deck Slide 5, DB) | Jobs copy frames it as work (index.js L57) | Keep it under Clean Water & Shelter; fix the jobs copy |
| 8 | Short name | SR&C (deck, BR-03, team rule) | SRCA (brief, specs, B09 note, BIG_PICTURE "Update") | **SR&C** per the current team rule; confirm with the client |
| 9 | Map precision | ~1 km stations/businesses, ~10 km family visits (map.ejs) | "within about 1 km" (privacy.ejs); migration 008 rounds homes to ~11 km; province-only for people (UI_UX) | Choose one rule; make the map, privacy page and code match |
| 10 | Map library | D3 (REQUIREMENTS_PROGRESS 403-06) | Leaflet + OSM (live app, GAME_PLAN) | Confirm it counts as an "external API" |
| 11 | Home tiles | 4 incl. widows (UI_DIRECTION, app) | 3 (UI_UX_INSPIRATION, wireframe) | Keep 4 if the client approves the widows figure |
| 12 | Hero headline | "Rising together in the Solomon Islands" (CMS) | "Helping families in the Solomon Islands rise" (fallback); "Solomon Islanders building clean water, schooling, and steady jobs." (UI_DIRECTION) | CMS version is live; client picks |
| 13 | Origin story | "Established 2025, founded by a couple on a mission" (brief) | "Formerly Solomon Bridge, taken over by the Lindleys" (kickoff) | Ask Devin |
| 14 | Auto-reply | Sent via SES (REPO_STRUCTURE, BASELINE) | Logged only (B11, app) | Thanks copy must not promise an email until it's sent |
| 15 | University Board | Full board required (CL-B10) | Open-problems list + Phase 2 (402-19) | Scope cut, with written justification |
| 16 | Page weight | <1 MB (client) | <500 KB (UI) / <300 KB (GAME_PLAN, brand) | Client number is the requirement; 500 KB is our target |
| 17 | Palette/fonts | Navy/green, League Spartan + Montserrat (app) | Teal/gold, Source Sans 3 (RBAC spec); clay (UI_UX) | Lock once the logo is final |
| 18 | Logo direction | Water Close to Home (BR-02, SOL_BRAND Finalists) | Many Hands / Tied Together / people+hand remake | Team decision + client OK |
| 19 | Brand rights | "SR&C owns all rights" | Only with a signed transfer (SOL_BRAND_REVIEW) | Get the transfer documented |
| 20 | World Vision | Possible pilot partner | Called "secular" in one doc, "Christian" in another; not a current partner | Don't name it publicly without permission |
| 21 | Microloans | "600 / ~600 / 600+"; "failed" | Don't say loans went to waste | Use "600+", and "most businesses did not last" only with OK |
| 22 | Population | ~840K (deck, sourced) | ~721K (2019 census); 840–850K (verbal) | Use the deck figure with its source |
| 23 | Electricity | 17% on grid (deck) | ~81% rural access incl. solar (World Bank 2024) | Use "17% connected to the power grid" with its source |
| 24 | About page | CMS story is published | Placeholder notice still shows | Keep the notice until board, legal and partners arrive (intentional) |
| 25 | Baseline visibility | School/food/staff entries `is_public = FALSE` | Their totals still feed the public tiles | Confirm intended (totals public, entries hidden) |
| 26 | Jobs "public projects" tile | Counts business pilots as projects | Pilots are only in planning | Filter by kind or relabel |
| 27 | Photo storage | Postgres BYTEA (D2) | S3 presigned (specs, 402-16) | Engineering call; no copy impact |
| 28 | Personas | Samuel Ini + Sela Monlux | Samuel Talo + Claire Bennett | All fictional; never on the public site |
| 29 | Visual identity | "SRCA has no established visual identity" (brief) | An informal wave + frangipani logo exists (client deck Slide 1) | Rebrand as asked; ask whether any part of the old mark should carry over |
| 30 | 977 timeframe | "in school this year" (Slide 4) | "kept in school through school fees" (Slide 3), no period | Label as this year's count until SR&C says otherwise |
| 31 | Web presence | "No website or any internal or external web presence" (brief) | Inventory had assumed a Facebook page for footer links | No social links until SR&C names one |
| 32 | Domain ownership | srca.life registered by the team | Brief: "SRCA owns all accounts and domains" | Transfer the domain (and AWS/SES accounts) to SR&C at handoff; say so in the handoff doc |

---

## Client asks (for SR&C / Devin)

### Priority 1: this week (blocks the demo and core pages)
1. **Numbers sign-off:** OK to show the Nov 2026 figures publicly (105 WASH stations / 450+ people, 977, 110, 65)? Exact labels? Is the staff count 110 or ~115? Are these totals to date or this year (Slide 4 says the 977 is "this year"; the others have no period)?
2. **Named contact person:** name, title and email to show on Contact and in the footer, plus OK to publish. Should we use `hello@srca.life` or another address?
3. **Photos with consent:** 5–10 photos of adult local staff at work (WASH crews, school-fee work, office), with who consented and when. Guardian consent for any child.
4. **Legal status:** registered name, country, registration number. Any US tax-exempt status or EIN, and how donations are received today.
5. **Logo & colors:** confirm the logo direction and whether the flag colors suit SR&C. Confirm SR&C will own the rights.
6. **Mission + Church wording:** confirm the mission statement as final, and approve the wording for who SR&C serves and the Church/P-13 references.
7. **Map:** which provinces or communities SR&C works in, and OK to show approximate (not exact) locations.

### Priority 2: this week if possible (About, Accountability, Businesses)
8. **Board & leadership:** names, roles, short bios, headshots. How visible the founders want to be.
9. **Partners:** which partners we may name (Orchard Charities, BYU Pathway, others) and use logos for. Is World Vision OK to mention?
10. **Funding:** OK to publish the Orchard funding amount and the "90% to WASH + education" split? For which year, in which currency?
11. **Annual report / financials / governance documents:** anything that exists (bylaws, board list, conflict-of-interest policy, financial summary, audit).
12. **Business profiles:** for each pilot, the status, start date, site, lead (with consent), staff count, and whether it may be shown. SR&C's definition of "self-sustaining".
13. **Story:** the Solomon Bridge → SR&C rename and its reason. OK to mention the microloan lessons. 1–2 consented stories.

### Priority 3: nice to have (later this week or Phase 2)
14. University open problems, scoring rubric, funding and milestones.
15. Giving: how people give (online, through Orchard, bank, M-Selen), tax-deductibility, giving range tiers, USD cost of one WASH station and one school year.
16. Any social accounts SR&C has or wants (the brief says it has no web presence today). Office or mailing address. Who should own the srca.life domain and AWS accounts after handoff.
17. Privacy: legal entity for the policy, privacy contact, retention periods, safeguarding / report-a-concern contact, withdrawal contact.
18. Staff list and roles for admin accounts. The project/school list for field dropdowns. Optional Pijin review of field labels.

---

## Critic fixes (2026-11-30)

_Completeness pass against WEBSITE_BRIEF_ARCHIVE, rubric/ (all), KICKOFF_NOTES_AND_TRANSCRIPT and PRESENTATION_DECKS_DIGEST._

**Wrong or overstated (corrected)**
1. **Domain "srca.life (owned)"**: it is team-registered, not SR&C's. The brief requires SR&C to own all accounts and domains. Fact sheet fixed, conflict #32 and ask 16 added.
2. **Facebook page assumed**: no source says SR&C has one. The brief says SR&C has no web presence. §1(c), ask 16 fixed; conflict #31 added.
3. **"Reply promise 5 business days" listed as a verified client fact**: the brief only sets an internal 5-day CRM flag. The public promise is a team choice. Fact sheet row reworded.
4. **Chromebooks "in conflict"**: the kickoff source says they are for BYU Pathway/education. §4 and the assumed table now say which source says what.
5. **977 period left open**: Slide 4 says "this year". §4, fact sheet, ask 1 and conflict #30 updated.
6. **Organization & role shown as optional** on the Contact form: the brief makes it required when the sender is not an individual. §12 fixed.

**Missed (added)**
7. Client's existing informal logo (deck Slide 1) as a fact, a reference asset and conflict #29 against the brief's "no visual identity".
8. Deck Slide 2 items: workforce over 3/4 subsistence, "1 of 44" LDCs, "lowest in the Pacific", full source name (World Bank Country Diagnostic 2024), and the history timeline for the country fact box.
9. Deck Slide 4: the school-fees "why it matters" line; Form 7 ≈ K–12.
10. Deck Slide 5: food-support eligibility ("no way to earn a living and no family to help") and "built-in job creation" (crews are SR&C jobs).
11. Deck Slide 6: microloan detail (Starting and Growing a Business class; cash to urgent family needs) and the ~6,900/year gap.
12. Deck Slide 7: day-old chick import bottleneck, HER Project detail (women make and sell; girls; Makira Province), slide sources.
13. Brief: the job-model sentence ("learn to hold a job before running a business of their own"); "board and staff (US)" (board likely US-based); auto compress/resize images on upload (rule 19).
14. Kickoff (verbal, in the assumed table): Orchard = Lindleys' family foundation (governance/COI relevance), education eligibility conditions, rainwater tanks, registration-fee practice, audience scope (Church members today, website to attract outside partners), migration-to-Honiara context, phone/charging facts (design only), and Corey's accountability flow (registrations, receipts, photos → proof to the Church and partners) for the Accountability page.

**Checked and correct (no change)**: mission text, all Nov 2026 headline numbers, 110 vs ~115, pillar names, country stats, jobs-gap source, 90% / $1M–$2M kept off-site, English-only decision, founder low-profile rule, Hamilton/Gong quote source, sitemap coverage of every brief page (Home, About, Our Work ×3, Map, Businesses, Accountability, Get Involved, University Board, Contact) plus Privacy, and CL-B01–B12 / CL-F06–F08 / 402-15/18/19 mapping.
