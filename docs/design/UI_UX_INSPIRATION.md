# UI/UX Inspiration & Pattern Library: Team 4-07 (SRCA)

Reviewed by ChatGPT Sol (docs/archive/grading/SOL_UIUX_REVIEW.md); all 8 findings applied.

Written Mon 30 Nov 2026 for Team 4-07. It draws on 7 research passes covering about 90 real nonprofit, field-app and admin-tool pages. Samuel Ini (field worker) and Sela Monlux (prospective donor) are **fictional personas**, not real people. Logo work is happening separately (`docs/branding/`). Nothing in this file picks a logo.

## 1. TL;DR

- **Lead with dated proof.** Every public number is a live, server-rendered count of *approved* entries. Each one has an "As of" date and a "How we count" link. None of the big WASH and education sites we checked does this consistently, so it's SRCA's easiest way to stand out.
- **Consent and dignity are features, not policy text.** The field app records agreement from each person shown before the camera opens; otherwise the report saves without a photo. Publishing a photo needs consent and a caption; a photo-free report doesn't. The map never goes below community level. Local staff are the heroes, not children and not donors.
- **Two audiences, one design system.** Samuel (fictional) gets a system-font, one-form app with 56px buttons, under 1 MB (300 KB stretch). Sela and World Vision get a calm, evidence-first site. Both use the same color roles, status words and icons. On Tuesday, generate the 3 directions in §9 with the same 3 screens and score them on the rubric.

---

## 2. How to use this

| Who | What you need | Go to |
|---|---|---|
| **Liam**: Tue "3 AI designs × 3 screens + pick" card | Paste-ready prompts, a scoring rubric and the justification language | §9 (prompts + rubric), §4 (principles to cite in the justification) |
| **Parker**: brand CSS tokens in the scaffold | Role-based token names, a default fill, and a table mapping each logo concept's hexes to roles | §6.1–6.3 (copy the `:root` block; swap hexes once the logo is picked) |
| **James**: field app | One-form entry with inline consent, outbox states, login + MFA (no PIN in V1), byte budget | §5.9–5.10, §5.14, §7 |
| **Spencer**: review queue + CRM | Checks panel, Approve/Reject/Withdraw, status words, 5-day flag | §5.11–5.13 |
| **Liam**: public pages + map | Page templates, stat card, map loading | §5.1–5.8, §7 |
| **Everyone** | What never to do, and what to ask SRCA | §8, §10 |

**Rules for using this doc:**
- **Borrow patterns, never looks.** Don't copy another org's colors, type, icons, taglines, photos or seals. The "Borrow" bullets name the source so you can see the pattern, not so you can clone it.
- **Wireframes use placeholders, not numbers.** `[approved total]`, `As of [data date]`, `[consented adult photo]`, `[First name]`. No invented numbers, dates, funding splits or names. In code, totals come from live approved rows. (The client deck's seed values are listed only in §10 Q1, as questions.)
- **Anything marked "Cut in V1"** stays out of the build. It's noted so nobody rebuilds it by accident.
- **`[VERIFY]`** means we're assuming it and SRCA has to confirm before it goes public.

---

## 3. What strong nonprofits do: top examples (opened pages only)

Everything marked ✅ was opened by a researcher. The checker re-opened 16 of these links on 30 Nov 2026 and corrected rows 1, 2, 4 and 9. Snippet-only sources are listed separately in §11.2.

| # | Org | What to borrow | For which screen | Link | Verified? |
|---|---|---|---|---|---|
| 1 | **The Water Project** | Map legend with an honest "Monitoring data delayed / unavailable" state. Each point drawn 1 km wide, not as an exact spot. "% water flowing" as a headline stat (condition tracking cut in V1) | impact_map, staff_dashboard, pillar_page | https://thewaterproject.org/our-water-projects | ✅ |
| 2 | **charity: water** | Each home-page counter defined in one line ("as reported by our implementing partners"), but with no date. A money claim explained in a few sentences and linked to the audited statement | home, accountability | https://www.charitywater.org/ · https://www.charitywater.org/our-approach/100-percent-model | ✅ |
| 3 | **Splash** | Before → after stat pairs with one dated source line underneath | pillar_page, donor_fact_sheet | https://splash.org/ | ✅ |
| 4 | **WaterAid** (moved: page returned 403 on re-check) | Captions in a "name, place, date" format were seen in WaterAid reports via search only. Treat as unverified; see §11.2 | pillar_page, home | https://www.wateraid.org/us | ❌ |
| 5 | **Water Mission** | Year-by-year document shelf (report / audit / tax form). Dated story cards. *Watch out:* its JS counters render empty without JS | accountability | https://www.watermission.org/financials/ | ✅ |
| 6 | **Save the Children**: image principles | "Triangle of risk": never show full name + face + location together. Local staff can veto a child's image | field_app_entry, review_queue | https://www.savethechildren.org.uk/content/dam/global/reports/save_the_children_image_statement_principles.pdf | ✅ |
| 7 | **Bond**: consent for ethical storytelling | Consent is a conversation, not a checkbox. Saying no doesn't affect help. Withdrawal possible years later through a named contact | field_app_entry, accountability | https://www.bond.org.uk/news/2025/01/consent-collection-for-ethical-storytelling/ | ✅ |
| 8 | **Room to Read**: GEP fact sheet | One-page order: Need → Approach → Difference → Results → Reach → "Questions? Contact" | donor_fact_sheet, pillar_page | https://www.roomtoread.org/media/egplj42o/rtr_nov2023_gep_factsheet.pdf | ✅ |
| 9 | **Pencils of Promise**: WASH + financials | Pillar page shape: Why → 4-part How → Results → "Long-Term Vision" handover. Financials page labels the latest year "unaudited" and says when the audit will post | pillar_page, accountability | https://pencilsofpromise.org/wash/ · https://pencilsofpromise.org/financials/ | ✅ |
| 10 | **World Vision NZ**: Honiara Community | Small place stat strip. "Started / Completing" milestone chips. Place breadcrumb. Named local voices | businesses, impact_map | https://www.worldvision.org.nz/locations/pacific/honiara-community | ✅ |
| 11 | **One Acre Fund**: SROI | Metric defined in plain words with a worked example. A weak result footnoted, not hidden | accountability, businesses | https://oneacrefund.org/our-impact/financial-impact-and-sroi-results | ✅ |
| 12 | **Our World in Data** | Metadata strip under each chart: source, "Last updated", "Next expected update" | home, donor_fact_sheet | https://ourworldindata.org/grapher/share-of-population-in-extreme-poverty | ✅ |
| 13 | **Google Open Health Stack**: offline & sync | Offline isn't an error. % progress instead of spinners. Error copy that says what's wrong, how to fix it, and who to call | field_app_outbox_sync, login_mfa | https://developers.google.com/open-health-stack/design/offline-sync-guideline | ✅ |
| 14 | **ODK Collect** + **DHIS2 Android** | One question per screen, autosave, big Back/Next. Autosave (we drop one-question-per-screen and the offline PIN: both cut in V1). Sync icons that differ by shape | field_app_entry, login_mfa | https://docs.getodk.org/collect-filling-forms/ · https://docs.dhis2.org/en/use/android-app/android-specific-features.html | ✅ |
| 15 | **Shopify** order risk + **WordPress** comments | Indicators + ONE plain recommendation. Status tabs with counts. (Bulk actions cut in V1) | review_queue | https://help.shopify.com/en/manual/fulfillment/managing-orders/protecting-orders/fraud-analysis | ✅ |
| 16 | **Bloomerang** + **GOV.UK Design System** | Clickable dashboard tiles with a "Last updated" line. Overdue / Due soon split. Security-code input copy and attributes | staff_dashboard, crm, login_mfa | https://help.bloomerang.com/en/articles/12632783-view-dashboard-data-on-the-home-page · https://design-system.service.gov.uk/patterns/confirm-a-phone-number/ | ✅ |
| 17 | **Dóchas** ethical communications guide | 5-question "reality check" for every photo. Captions as a rule. Credit local staff first | review_queue, home | https://admin.concern.net/sites/default/files/documents/2023-10/Dochas%20Ethical%20Guide%20Final.pdf | ✅ |

**The one finding that matters most:** almost every site we opened had at least one of these problems: numbers with no date, the same metric showing different values on different pages, counters that render "0" without JavaScript, or pages over 1 MB. Water.org (from snippets: 95M / 92M / 88M+), Room to Read (4.5M+ vs 4.1M+), The Water Project (246 vs 226 on one page), and Pencils of Promise / Pratham (counters show "0" without JS). A small org that gets this right looks more trustworthy than big ones that don't.

---

## 4. Design principles for SRCA

1. **Every number is live, dated and defined.** Number + plain label + "As of" + "How we count". *Why:* SRCA's whole pitch is proof, and World Vision-type partners cross-check.
2. **Local people do the work in every picture.** Staff and leaders are the heroes. Children appear only in groups, from behind, or with guardian "face OK" consent. Never as the hero. *Why:* dignity, and the brand brief's "not saviors from overseas."
3. **Consent comes before content.** No yes from each person shown, no camera (the report still saves, without a photo). No consent record, no published photo. Withdraw = story, photo and map item gone from public right away, direct URLs blocked. *Why:* SRCA's pipeline promise, and the safest thing for families in small island communities.
4. **Light is a feature.** Field app and login under 1 MB transferred on a cold load (300 KB is a stretch goal), readable in under 5 s on Slow 3G. Public pages under 500 KB before photos. Map loads only when asked. *Why:* cheap Android phones, prepaid data, patchy 3G.
5. **Grade 5–7 English, icon + word, one idea per screen.** Short sentences (about 15 words max). No jargon ("Finalize", "Sync", "Payload", "SLA"). *Why:* field staff read English at about Grade 7, and English is often not their first language `[VERIFY]`.
6. **One vocabulary everywhere.** The same status words and icons appear on the phone, the queue, the CRM and the fact sheet: *Waiting · Sent · Approved · Rejected · Late*. *Why:* Samuel and office staff talk about the same state. It's also accountability you can see.
7. **Calm, not urgent.** No countdown timers, pop-ups, carousels or red "offline" banners. Red is only for real problems. *Why:* dignity for families, and a calm tone for staff who are offline most of the day.
8. **Honest empty states.** Show "SRCA to provide" or "Not yet reported" instead of hiding or inventing. *Why:* a first-year org can't fake depth. DevTracker's "Documents (0)" shows that honesty reads as trust.

---

## 5. Screen-by-screen pattern library

**Shared component: the Stat Card.** It's used on Home, pillar pages, the map panel, the fact sheet and the dashboard.

```
┌──────────────────────────────┐
│ [icon]  [approved total]     │
│ [metric label] [scope?]      │
│ As of [data date] · How we   │
│ count ›                      │
└──────────────────────────────┘
```
- The number is in the server HTML. No count-up animation, no starting at "0".
- The scope tag comes from the metric record: *right now / since <year> / in <year>*. SRCA hasn't told us the scope of the deck's seed values yet `[VERIFY]` (§10 Q1).
- The "As of" date = latest `approved_at` for that metric, not the page render time.
- If the query fails, show the last good value with its date. No spinner.

### 5.1 home

**Goal:** In 10 seconds, Sela sees who SRCA is, three live numbers she can trust, and one way to get involved.

```
┌──────────────────────────────────────────┐
│ [logo]  Our work  Map  About  [Get inv.] │
├──────────────────────────────────────────┤
│ [consented adult photo]            ▾cap. │
│ Solomon Islanders building clean water,  │
│ schooling and jobs.                      │
│ [Get involved]  [See our impact]         │
├──────────────────────────────────────────┤
│ [approved total] ×3 (school/water/staff) │
│ As of [data date] · How we count ›       │
├──────────────────────────────────────────┤
│ Education | Water & Shelter | Jobs  ›    │
│ [map thumb] See where we work ›  Money › │
└──────────────────────────────────────────┘
```

**Borrow:**
- Each counter defined in one line (charity: water), but *with* a date, which they don't show.
- Sentence-style stat labels: "Reached nearly 7,560,000 children…" (Pratham USA) → "[approved total] children in school".
- Community-led headline, local staff as subject (Lwala's "When communities lead…" framing; our own words).
- Headline stat links to "See where we work" (Room to Read).
- Small-org polish: one static hero, 3 stat cards, short nav (Lwala, Live & Learn).

**SRCA rules:**
- Numbers render on the server from approved entries only. Pending entries never count. Nothing is typed into copy.
- Use "450+" only if SRCA's own source says "450+". Never round up. `[VERIFY definitions + scope]`
- The hero is a static, captioned photo of adults or staff at work, under 150 KB (WebP). No carousel, no video.
- Max 4 stat cards. No trivia stats (population, temperature).
- One primary CTA (Get involved), one secondary (See our impact).

**Microcopy:**
- ✅ "[approved total] clean water stations, built and cared for by local crews."
- ✅ "Numbers come from field reports checked by SRCA staff."
- ❌ "Help us save the children of the Solomon Islands!"
- ❌ "Impacting thousands of lives every day." (no number, no date)

### 5.2 pillar_page

**Goal:** One template, three pillars (Education, Clean Water & Shelter, Job Creation). It shows what is built, how, by whom, and the live results.

```
┌──────────────────────────────────────────┐
│ Home › Clean Water & Shelter             │
│ [consented adult photo]                  │
│ Clean water close to home.               │
├──────────────────────────────────────────┤
│ Why it matters (1 cited national stat)   │
│ How it works:                            │
│ ① Plan ② Build ③ Train ④ Check back      │
├──────────────────────────────────────────┤
│ Results  [approved total] [approved tot.]│
│ As of [data date] · How we count ›       │
│ "[approved quote]" — [First name], role  │
│ [Talk to us about water projects ›]      │
└──────────────────────────────────────────┘
```

**Borrow:**
- The 6-block order: hero → why → how (3–4 steps) → results → one story → CTA (Pencils of Promise WASH, Room to Read program page).
- "How it works" as a photo story of project stages (Dóchas).
- Before → after pairs with a dated source line, *only where a baseline exists* (Splash).
- National context kept apart from SRCA output, e.g. "Source: WHO/UNICEF JMP (2025), via Our World in Data" (OWID, GiveDirectly's figure + sentence + citation).
- Dignified way to describe fee support: "so parents don't have to choose between food and school" (Room to Read's Material Support idea, in our words).

**SRCA rules:**
- Max 2 external stats, each with source + year, labelled **national**, not SRCA's.
- Results come from the same metric records as Home.
- Before/after appears only if SRCA has real baseline data. `[VERIFY]`
- Caption format: *First name[\*], role or age, Province — Month Year · Photo: SRCA staff, shared with permission*. Add "\*Name changed" when an alias is used.
- No "$X does Y" anchor unless SRCA confirms a real USD cost. `[VERIFY]`
- Copy describes what people are building first, then what's needed.

**Microcopy:**
- ✅ "We help with school costs so parents don't have to choose between food and school."
- ✅ "Last checked: [data date]."
- ❌ "These children have nothing without you."

### 5.3 impact_map

**Goal:** Show where SRCA works on a map of the 9 provinces + Honiara, and what's there, without ever pointing to a family. Which provinces SRCA actually works in comes from approved entries, not from us `[VERIFY]`.

**D3 is still pending.** Until it's decided: use the course's external map API, show **approved infrastructure and business pins only**, and show people **only as province totals**. Clustering and condition tracking are **cut in V1**.

```
┌──────────────────────────────────────────┐
│ Where we work                            │
│ [approved total] ×3 (water/school/jobs)  │
│ As of [data date]                        │
│ (Education) (Water) (Jobs)  ← filters    │
├──────────────────────────────────────────┤
│ [ Load map ]  (course external map API)  │
│   approved water + business pins only    │
│   [+] [−]  [↑] [↓] [←] [→]  (no drag)    │
├──────────────────────────────────────────┤
│ View as list ▾                           │
│ Province    Water  School  Jobs  As of   │
│ [Province]  ##     ##      ##    [date]  │
└──────────────────────────────────────────┘
```

**Borrow:**
- A summary panel above the map + points drawn about 1 km wide instead of exact spots (The Water Project).
- One shared community coordinate for household-level projects (charity: water).
- Province popover with 2–3 stat chips + a "Did you know?" line written by local staff (World Vision NZ).
- Map tab that opens on Solomon Islands, with its source line (OWID).
- *Cut in V1:* markercluster count bubbles (Leaflet docs) and The Water Project's condition legend.

**SRCA rules:**
- Pins only for **approved infrastructure** (WASH stations) and **approved businesses**, snapped to community level. People, children and school-fee recipients appear **only as province totals**.
- Strip EXIF GPS from photos. Show a popup photo only when consent is on file. Withdrawal removes the map item at once and blocks its photo URL.
- *Cut in V1:* condition tracking ("Working / Needs repair / Not checked in 90+ days"). Pins just say "Completed".
- Load the map only on `/map`, only after "Load map". Use simplified province GeoJSON (target under 100 KB). No satellite tiles. Map tiles are measured separately; we don't promise a fixed map payload.
- Always include a table twin (WCAG, no-JS, screen readers), +/− zoom **and** arrow buttons to pan without dragging (WCAG 2.5.7 Dragging). No hover-only info.

**Microcopy:**
- ✅ "Locations are shown by community, not by home, to keep families private."
- ✅ "Numbers for people are shown by province only."
- ❌ "Data is real-time." Say "Updated when entries are approved."

### 5.4 businesses

**Goal:** Prove "a job first, then a business" with real, locally run businesses. This is the page Sela, a business owner, will care about most.

```
┌──────────────────────────────────────────┐
│ Our Businesses                           │
│ A job first, then a business.            │
│ Job → Skills → Own business              │
├──────────────────────────────────────────┤
│ ┌──────────────────────────────────────┐ │
│ │ [Business name]   ● Operating        │ │
│ │ [Province] · Started [Mon YYYY]      │ │
│ │ ## local staff · as of [data date]   │ │
│ │ Run by: [First name], manager        │ │
│ │ What it does: one line               │ │
│ │ (stage ladder: cut in V1)            │ │
│ └──────────────────────────────────────┘ │
│ [My business wants to help ›]            │
└──────────────────────────────────────────┘
```

**Borrow:**
- A profile card per enterprise: name, place, founder or leader, start year, team size (Days for Girls), but with **fixed fields** so profiles don't drift.
- "Started 2025 / Completing 20XX" milestone chips (World Vision NZ).
- Status chip + role-tagged facts (DevTracker).
- Outcome ladder per program, e.g. employed → owns a business, with a timeframe footnote (Educate!).
- A dedicated business door: "Explore partnerships" (Hand in Hand International).

**SRCA rules:**
- Empty fields show "Not yet reported". Never blank, never guessed.
- *Cut in V1:* business profile and stage fields (stage ladder, "self-sustaining"). Revisit only if SRCA defines stages. `[VERIFY]`
- Hide any revenue line unless SRCA supplies the number. Money is stored as the receipt amount + original currency and shown in USD using the team's dated rate assumption (D4).
- A manager's name or photo appears only with recorded consent.
- Card numbers come from the same approved business entries the field form sends. No extra profile fields in the field app.

**Microcopy:**
- ✅ "[approved total] people work here. All are from [Province]." (only if true)
- ✅ "Revenue: not yet reported."
- ❌ "Empowering entrepreneurs to transform their futures!"

### 5.5 accountability

**Goal:** Answer a partner's questions in plain words: where the money goes, who checks the numbers, how people in photos are protected, and how to raise a concern.

**V1 status: placeholder page.** Every money and document line below is a placeholder until SRCA supplies it. No funding splits or promises that SRCA hasn't approved.

```
┌──────────────────────────────────────────┐
│ Accountability                           │
│ ▸ Where does the money go?               │
│   [SRCA to provide: funding split]       │
│   Source: SRCA, [year] [VERIFY]          │
│ ▸ Who checks the numbers?                │
│   Phone → Office check → Approved → Live │
│   [approved total] entries · [data date] │
│ ▸ How we count (one row per number)      │
│ ▸ Our photo & story promise              │
│ ▸ Documents   2025  Report  ○ To come    │
│ ▸ Report a concern ›                     │
└──────────────────────────────────────────┘
```

**Borrow:**
- Question-style headers + claims explained in 2–3 sentences with a link to the exact document page (charity: water, GiveDirectly's "What happens to your donation?").
- Year-by-year document shelf with status chips: Audited / Unaudited / Coming Q_ (Water Mission, Pencils of Promise).
- "How we count" with a definition, a worked example, and weak results footnoted (One Acre Fund).
- Routine monitoring kept apart from evaluation: "What we track" vs "What we have not measured yet" (Educate!).
- A table of contents from 4 lenses: Money / Governance / Measurement / Documents (Charity Navigator's lens names as a checklist, *not* their badge).

**SRCA rules:**
- Money facts are text, not chart images (screen readers, translators).
- No funding split until SRCA confirms the figure, year and source in writing (§10 Q2). No "100%" or overhead % claim. Until then the money block shows "SRCA to provide".
- Missing documents show a grey "SRCA to provide" chip. No seals or badges SRCA hasn't earned.
- Photo promise in 5 bullets: we ask first · saying no changes nothing · never full name + face + village together · we may use a different name · you can ask us to remove it (contact `[VERIFY]`).
- Every "How we count" link sitewide jumps to `#metric-<id>`.

**Microcopy:**
- ✅ "A water station counts once it's built and a staff member has logged it with a photo, and the office has checked it."
- ✅ "Audited statements: not yet available. We'll post them here."
- ❌ "Our overhead is well below the industry average."

### 5.6 get_involved_inquiry

**Goal:** Send each visitor through the right door (Donor / University / Business) into one inquiry form that feeds the CRM.

```
┌──────────────────────────────────────────┐
│ Get involved                             │
│ ┌────────────┐┌────────────┐┌──────────┐ │
│ │ I want to  ││ My univ.   ││ My biz   │ │
│ │ give       ││ wants to   ││ wants to │ │
│ │ [Start ›]  ││ partner ›  ││ help ›   │ │
│ └────────────┘└────────────┘└──────────┘ │
│ ✓ A real person replies in 5 business    │
│   days · Amounts in USD · Accountability›│
│ Name [            ] Email [            ] │
│ Interested in: ☐Water ☐School ☐Jobs      │
│ Message [                              ] │
│ [Send my message]                        │
└──────────────────────────────────────────┘
```

**Borrow:**
- Audience doors, not activity doors. Days for Girls sorts by activity and buries schools; we fix that.
- "Larger partnership? Talk to us" instead of a price menu (Water.org, The Water Project's "contact the office").
- A business door with 2–3 concrete example asks + a partner-story slot hidden until a real case exists (Hand in Hand).
- A reassurance strip that matches the internal SLA (Kiva-style short honest promise).
- Check-answers summary before sending (GOV.UK pattern, optional for a 5-field form).

**SRCA rules:**
- All three doors open the **same** form with a hidden `path` field pre-set. No mailto links anywhere (they leave no CRM trail).
- Don't re-ask the path (WCAG 3.3.7 Redundant entry). Visible labels, no placeholder-as-label, inputs 44–48px tall.
- Spam check + rate limit happen silently. Errors are inline and say how to fix them.
- The confirmation page repeats the 5-day promise and the chosen path.
- Example asks on the university and business doors are placeholders until SRCA confirms them. `[VERIFY]`

**Microcopy:**
- ✅ "Thanks, [First name]. We got your message about water projects. A real person will reply by [reply-by date]."
- ✅ "Please enter an email like name@example.com."
- ❌ "Submission successful." / "Invalid input."

### 5.7 about_contact

**Goal:** Show that local people lead, state the values and faith position simply, and make it easy to reach a person.

**V1 status: placeholder page.** Names, photos, faith wording and partners stay as placeholders until SRCA approves them.

```
┌──────────────────────────────────────────┐
│ About SRCA                               │
│ Mission (verbatim, from SRCA)            │
│ Our team in the Solomon Islands          │
│ [consented adult photo] [First name],    │
│   role, [Province]                       │
│ Our values: dignity · faith · self-      │
│ reliance · accountability                │
│ [Faith line: SRCA founders to write]     │
│ Founders: [names, SRCA to confirm]       │
│ Partners: Funders · Local · Gov/NGO      │
│ Contact: email · phone · reply in 5 days │
└──────────────────────────────────────────┘
```

**Borrow:**
- Local staff first, founders second (DigDeep's technician-as-hero, Lwala's "Kenyan-founded, Kenyan-led" framing as a model, Educate!'s local-team stats).
- Faith structure: *why* we serve (faith) vs *who* we serve (everyone), with a no-conditions line (Habitat's non-proselytizing policy, World Vision's "all faiths and none", at a lighter intensity).
- Partners grouped by role with one line each, not a logo wall (Live & Learn grouping; Grameen's 60-logo wall is the anti-pattern).
- A place acknowledgement in the footer (Live & Learn), worded by SRCA leaders.
- Country fact box for outside donors: capital, languages (English, Pijin) (World Vision Ireland), with proofreading. Theirs says "Uganda" on a Solomons page.

**SRCA rules:**
- Names and photos only with consent. List only partners SRCA confirms. `[VERIFY Orchard Charities and the founders can be named]`
- No scripture, crosses or temple imagery on public pages. Faith wording approved by the founders.
- A "Report a concern" link lives in the footer on every page (WCAG 3.2.6 Consistent help).

**Microcopy:**
- ✅ "Our work is led by [approved total] Solomon Islanders." `[VERIFY staff definition]`
- ✅ "Help never depends on what anyone believes."
- ❌ "We came to bring hope to the islands."

### 5.8 donor_fact_sheet

**Goal:** One printable page Sela or World Vision can forward. It's generated from live data, so it never goes stale silently.

```
┌──────────────────────────────────────────┐
│ [logo]  SRCA                  Fact sheet │
│ Mission line                             │
│ [approved total] ×3 (school/water/staff) │
│ Approved entries only · As of [data date]│
│ Date range: [from] – [to]                │
│ Our 3 pillars: 2 bullets each            │
│ Where we work [static province map]      │
│ Where funds go: [SRCA to provide]        │
│ Our difference: local staff lead         │
│ Questions? email · [QR → Accountability] │
│ Generated [data date] from SRCA records  │
└──────────────────────────────────────────┘
```

**Borrow:**
- Room to Read's GEP order: Need → Approach → Difference → Results → Reach → Questions.
- "Generated <date>" stamp + "Next expected update" habit (OWID).
- Stat + one-line context sentence per number (Room to Read, Splash).
- "See the [approved total] entries" drill-down for staff (Bloomerang's clickable totals idea).

**SRCA rules:**
- Same query as Home, for a chosen date range. Print CSS for A4 **and** US Letter.
- Must read in 1-color grayscale: no meaning carried by color, labels on bars, a static map image (not Leaflet).
- **D4 money:** store the receipt amount + its original currency. Display USD with a "$" prefix and "USD" written once, converted with the team's dated rate assumption (show the rate's date). Gift examples only with a confirmed cost. `[VERIFY]`
- **D8 works without AI:** rules/templates and this date-range fact sheet are built from approved data only and work with AI off. AI ships off (no calls); only admins can opt in.
- "Copy summary" exports only non-identifying totals: no names, villages or photos, and no small groups that could point to a family. CSV is admin-only.

**Microcopy:**
- ✅ "Pending entries are not counted. Only entries checked by SRCA staff."
- ❌ "Over 1,000 lives changed!" (adds up categories that may overlap)

### 5.9 field_app_entry

**Goal:** Samuel logs a WASH, school-fee or business entry offline in under 2 minutes, with each person's consent recorded before any photo.

**V1 shape: one form.** One screen with type-specific fields, automatic GPS and inline consent. This replaces the seven-screen wizard (*cut in V1*).

```
┌──────────────────────────────┐
│ [cloud] Saved on phone ·     │
│ [n] waiting                  │
├──────────────────────────────┤
│ New report                   │
│ Type: (Water) (School)       │
│       (Business)             │
│ Place [Province v] [Village] │
│ GPS: Good ✓  (automatic)     │
│ ── Water fields ──           │
│ People served [-] [n] [+]    │
│ ── School / Business only ── │
│ Receipt amount [    ][SBD v] │
│ Note (optional) [          ] │
│ Photo: ask each person ↓     │
│ [ Save to phone ]            │
└──────────────────────────────┘
```
*(Type chips use Lucide SVG icons + a word: droplet, book-open, store. Picking a type shows only that type's fields.)*

**Inline consent (same form, before the camera can open):**

```
┌──────────────────────────────┐
│ Photo: ask each person first │
│ Read this out loud:          │
│ "Anyone may see this photo.  │
│  Saying no is OK. Nothing    │
│  changes for you."           │
│ Person 1  [Agrees] [No]      │
│ Under 18?  [Yes] [No]        │
│  Guardian name [           ] │
│  [ ] Guardian agrees: yes    │
│ [+ Add person in photo]      │
│ [ Open camera ] (all agreed) │
│ [ Save without photo ]       │
└──────────────────────────────┘
```

**Borrow:**
- Autosave as you type, big labelled fields, no swipe-only navigation (ODK Collect). We keep ODK's autosave but not its one-question-per-screen flow.
- Icon + short-word choice chips (ODK `quick`, CommCare low-literacy guidance).
- A consent gate that keeps the camera closed until consent is recorded, and still records a "No" (SurveyCTO structure, from snippets). The read-aloud lines come from the StC consent form and Bond, rewritten at Grade 5.
- Automatic GPS with plain-word quality ("Good ✓ / Weak, move outside") that never blocks save, plus a village-list fallback (ODK geopoint docs).

**SRCA rules:**
- **Consent is per person.** Before the camera opens, record agreement for **each person shown**. For each minor, record the **guardian's name and explicit agreement**. If anyone says no, or a guardian isn't there, **save without a photo**. The report is still valid.
- Default to the most private choice. (Community leader sign-off only if SRCA requires it `[VERIFY]`.)
- Camera: rear camera, no gallery pick, resized on the device to 1024–1200px long edge, about 150 KB, EXIF stripped, max 2 photos.
- **D2 recommendation:** compressed photos stored in Postgres, pending Tuesday confirmation.
- **D4 money:** school-fee and business amounts are stored as the receipt amount + original currency. The office shows USD using the team's dated rate assumption.
- No map tiles inside the field app. Location appears as words.
- No placeholder text in inputs. Mark *optional* fields, not required ones. Radios, not dropdowns, for under 7 options.
- Body 18px, buttons 56px tall, system font only. Errors inline with icon + fix.
- *Cut in V1:* the seven-screen wizard, business profile/stage fields, and a separate check-answers screen.

**Microcopy:**
- ✅ "Your report goes to the office first. Nothing is public until checked."
- ✅ "No photo is fine. Your report still counts."
- ✅ "That number looks big. Is it right?" [Yes, it's right] [Change]
- ✅ Button: "Save to phone" / "Save and send" (when online)
- ❌ "Finalize", "Submit", "Instance", "Sorry, this response is required."

### 5.10 field_app_outbox_sync

**Goal:** Samuel always knows his work is safe and what's happening to it. Offline is normal, not an error.

```
┌──────────────────────────────┐
│ [cloud] Saved on phone ·     │
│ [n] waiting                  │
│ Last sent: [time]            │
├──────────────────────────────┤
│ Water · [n] people · [Place] │
│   [clock] Waiting to send    │
│ School · [n] kids · [Place]  │
│   [refresh] Sending… 2 of 3  │
│ Business · [n] staff ·       │
│   [Place]  [check] Sent,     │
│   waiting for check          │
├──────────────────────────────┤
│ [ Send now ]  tried [time]   │
└──────────────────────────────┘
```

**Borrow:**
- A persistent status strip + a "Send now" button + last send time; progress shown as "2 of 3", never a bare spinner (Google OHS, CHT).
- Queue panel with a status per record and a manual send between auto-retries (Enketo), *but* with a word + icon, not color-only borders.
- Status icons that differ by shape. Sent items stay quiet (DHIS2).
- "Needs help" cards: what happened → steps → who to call (Google OHS).
- Battery: text before photos, no background polling (Google NBU, Building for Billions).

**SRCA rules:**
- **Status vocabulary (locked):** Waiting to send · Sending · Sent, waiting for check · Approved · Needs help.
- **Resolving a research conflict:** Google OHS says offline = grey. web.dev says grey reads as "disabled" and to avoid the word "offline". **Our call:** a neutral slate chip with dark text + cloud icon, worded as an action ("Saved on phone"), never red, never a modal.
- **The outbox stays on this device and is tied to the account that made it.** Only that account can send it.
- Retry on app open, on reconnect (the `online` event), and on "Send now". No countdowns. Each entry carries an ID, so sending twice is safe (no duplicates).
- Ask for `navigator.storage.persist()`. If it's denied, show a banner.
- *Cut in V1:* "Export my outbox" (it would put private data in a loose file), the "Photos on Wi-Fi only" toggle, the data-use meter, and "Fix and resend" for sent-back entries.

**Microcopy:**
- ✅ "Saved on this phone. It will send when you have signal."
- ✅ "Your login ran out. Tap Log in again. Your [n] entries are safe on this phone." [Log in] [Call office]
- ❌ "OFFLINE" in red · "Sync failed" · "Something went wrong. Try again."

### 5.11 review_queue

**Goal:** An office editor checks each entry's consent, numbers and photo, then approves or rejects it in under a minute, with a full audit trail.

**V1 actions: Approve / Reject / Withdraw.** Each writes an audit row. A conflict flag keeps both versions.

```
┌──────────────────────────────────────────┐
│ Waiting([n])  Approved  Rejected         │
├────────────────┬─────────────────────────┤
│ Water [ID]     │ [consented adult photo] │
│ [Prov], [Name] │ Checks                  │
│ [n]d · ✓ Ready │ ✓ Consent per person    │
│ School [ID]    │ ▲ Under 18: guardian?   │
│ [Prov] · [Name]│ ✓ In stated province    │
│ [n]d · ▲ Check │ ▲ [n] people: high?     │
│ Business [ID]  │ → Check before approving│
│                │ [Approve] [Reject]      │
│                │ [Withdraw]  History ›   │
└────────────────┴─────────────────────────┘
```
*(Desktop split. On a phone it collapses to list → detail.)*

**Borrow:**
- Indicators + ONE plain recommendation ("Ready to approve" / "Check before approving: guardian consent missing") (Shopify order risk).
- Status tabs with counts (WordPress comments). *Cut in V1:* bulk select and recoverable trash.
- A submitter can't approve their own (GitHub PR review).
- Consent panel + 5-question reality check: agency not pity · local people credited · caption complete · not cropped to exaggerate need · no exact home location (Dóchas).
- Triangle-of-risk auto-warning with one-click fixes (first name only, province only, mark alias) (Save the Children).

**SRCA rules:**
- **Approve for the record vs publish the photo.** A photo-free report can be approved without consent or a caption. **Consent and a caption are required only to publish media.** A minor in a photo without guardian name + agreement is a hard block on publishing that photo.
- Reject needs a reason chip (Photo unclear · Consent missing · Wrong province · Number looks wrong · Duplicate · Other). The reason sheet acts as the confirm.
- **Withdraw** removes the story, photo and map item from public at once and blocks direct URLs. It's logged as "Photo hidden at the family's request".
- **Public images:** every image request checks approval and current consent, is served with `Cache-Control: no-store`, and is excluded from service-worker caching.
- **Audit:** one audit row per action (who, what, when).
- **Conflict (two edits):** flag it and keep both versions, "Phone version vs Office version". Nothing is silently lost.
- Buttons are always visible (no hover-only actions). Status = icon + word.
- *Cut in V1:* bulk approval, the undo toast, and "Send back" to the field worker.

**Microcopy:**
- ✅ "Rejected: The photo is unclear. The tank is hard to see."
- ✅ "Nothing waiting. Last entry approved [time] ago."
- ✅ History: "[Staff name] approved [ID] ([Province], [n] people) · [date, time] SBT"
- ❌ "Request changes", "Revoked", "Reviewable"

### 5.12 crm

**Goal:** Staff see every inquiry, who owns it, and which ones are late. The 5-business-day promise is visible and enforced.

**V1: a table, exact email dedupe, five statuses, and an overdue flag after five business days without a reply.**

```
┌──────────────────────────────────────────┐
│ Inquiries                    Export(adm) │
│ Late([n])  Mine  All open                │
├──────────────────────────────────────────┤
│ Person  Path  Owner  Status  Reply due   │
│ [Name]  Biz   [stf]  New     ⚑ Late [n]d │
│ [Name]  Univ  [stf]  Contact ⏱ [date]    │
│ [Name]  Donor —      New     by [date]   │
├──────────────────────────────────────────┤
│ [Name] · Business · Jobs · Owner [stf]   │
│ Rules suggested: Business, Jobs, [stf]   │
│  (because: Business door + Jobs ticked)  │
│ [+ Add note]   Timeline ↓                │
└──────────────────────────────────────────┘
```

**Borrow:**
- Saved views as tabs: Late / Mine / All (Bloomerang tasks tile). A dedicated **Late** view, because Zendesk's "next breach" filter drops already-late items.
- Table only, status changed with a dropdown (HubSpot docs + WCAG 2.5.7). *Cut in V1:* board view.
- Contact page: header + newest-first timeline (Salesforce NPSP, Givebutter).
- Small fixed status list, locked so reports don't break (CiviCRM warns against status sprawl).
- Admin-only, filter-scoped, logged export (Givebutter + Less Annoying CRM).

**SRCA rules:**
- 5 statuses, locked: **New · Contacted · In conversation · Committed · Closed** `[VERIFY names with team]`.
- **Overdue** = five business days with no reply. Flag text + date + icon: "Reply by [date]" → "Late · [n] business days ⚑". Info link: "Business days = Mon–Fri, Solomon Islands time (SBT). The clock stops when status moves past New." `[VERIFY]`
- **Dedupe = exact email match** (case-insensitive, trimmed). One contact per email. *Cut in V1:* fuzzy "Might be the same person" matching.
- Every rule suggestion shows its *because*. Overrides are logged.
- Export button: "Export [n] inquiries (CSV)". Admins only, blocked on the server (403) too, with a privacy note, logged.

**Microcopy:**
- ✅ "This file has names and emails. Keep it private. This export will be logged."
- ✅ "No late inquiries. Nice work."
- ❌ "Lead", "Opportunity", "Pipeline stage", "SLA breached"

### 5.13 staff_dashboard

**Goal:** In one glance, staff see what needs action today and the same public number donors see.

**V1: one live metric + the overdue inquiry count.**

```
┌──────────────────────────────────────────┐
│ Hi [name] · Admin                        │
│ Needs attention                          │
│ [[n] inquiries late ›]                   │
├──────────────────────────────────────────┤
│ Public number (same as Home)             │
│ [approved total] [metric label]          │
│ As of [data date]                        │
│ Live from approved entries · Refresh     │
└──────────────────────────────────────────┘
```

**Borrow:**
- Every tile is clickable and opens the list that fixes it. "Last updated" + Refresh (Bloomerang).
- Exception-first: alerts before charts (Pencils of Promise's "step in when attendance declines").

**SRCA rules:**
- Two tiles in V1. No fundraising analytics.
- The metric comes from the exact query Home uses. One time basis, live.
- Amber for "soon", red only for "late". Always with a word.
- *Cut in V1:* field-phone monitoring ("phone not sent in 7+ days"), re-consent reminders, the waiting-entries tile and data-freshness tiles.

**Microcopy:**
- ✅ "[n] inquiries are late. Reply to the oldest first."
- ❌ "OVERDUE 72h" · "SLA breach"

### 5.14 login_mfa

**Goal:** All staff sign in safely with MFA, and Samuel never loses his saved work when his session runs out.

```
┌──────────────────────────────┐
│ [logo] Only SRCA staff.      │
│ Email    [                 ] │
│ Password [            ][Show]│
│ [        Log in         ]    │
├──────────────────────────────┤
│ Step 2 of 2: Enter the 6     │
│ numbers from your app        │
│ [ _ _ _ _ _ _ ]  (numeric)   │
│ [ ] Trust this browser       │
│ [Continue]  Need help? ›     │
└──────────────────────────────┘
```

**Borrow:**
- "Check your phone" pattern: `autocomplete="one-time-code"`, `inputmode="numeric"`, accepts spaces/dashes, errors that say what to do (GOV.UK Design System).
- A plain "why am I asked again" explanation (Little Green Light), with MFA resettable by an admin and logged.
- QR device setup by office staff, with settings hidden from field users (KoboCollect admin lock).
- A trust line before asking for credentials (Google NBU).

**SRCA rules:**
- **MFA for all staff roles (D1).** Everyone enters an authenticator (TOTP) code on a **new browser/device**, or when its trust **expires or is revoked**. Avoid SMS (signal, cost). `[VERIFY field staff can install an authenticator]`
- **Fallback:** if trusted devices aren't ready by Wednesday, require the code at every fresh sign-in.
- **Expired session:** shows as an outbox "Needs help" card, not a lockout. The outbox is kept. Only the original account can send it after signing in again.
- *Cut in V1:* MFA opt-out, backup-code screens, and the offline PIN.
- WCAG 3.3.8: paste and password managers allowed, show-password toggle, no CAPTCHA puzzles.
- Inputs 56px on the phone, 48px on desktop. Errors are text + icon.
- Grader logins: one per role, codes delivered as faculty ask (never in the README).

**Microcopy:**
- ✅ "That code is not right. Check the newest code in your app and try again."
- ✅ "Too many tries. Wait 60 seconds."
- ✅ "New browser, so we need your code once."
- ❌ "Authentication failed (401)."

---

## 6. Branding applied to the UI

### 6.1 Color roles (tokens)

Name colors by **job**, never by hex (GOV.UK approach). Parker puts this block in the scaffold now. Once the logo is picked, swap only the hexes, using the mapping table below.

```css
:root {
  /* Brand — fill from the winning concept */
  --color-primary:        #0E4A5C; /* headers, primary btn */
  --color-on-primary:     #FFFFFF; /* 9.76:1 */
  --color-link:           #0F6E7A; /* 5.95:1 on white */
  --color-cta:            #B8452A; /* Get involved/Donate */
  --color-on-cta:         #FFFFFF; /* 5.35:1 */
  --color-accent:         #F2B84B; /* FILL ONLY, never text */
  --color-on-accent:      #1A1F24; /* 9.27:1 */
  /* Surfaces & text */
  --color-surface:        #FFFFFF;
  --color-surface-alt:    #F8F3EA; /* warm sand */
  --color-surface-tint:   #E6F1F5; /* info panels */
  --color-text:           #1A1F24; /* 15.01:1 on sand */
  --color-text-muted:     #4A5560; /* 7.61 white, 6.89 sand */
  --color-border:         #7B858D; /* required borders, 3:1+ on white + tint */
  /* Status — SEPARATE from brand, always + icon + word */
  --color-success:        #1E7A3C; /* 5.38:1 */
  --color-warning-text:   #8A5300; /* 6.33 white */
  --color-warning-bg:     #FFF4D6; /* warning text 5.78:1 */
  --color-error:          #B3261E; /* 6.54:1 */
  --color-neutral-text:   #3D4A55; /* "Saved on phone" */
  --color-neutral-bg:     #EEF2F5; /* 8.08:1 */
  /* Focus — used for nothing else */
  --color-focus:          #1A1F24; /* 3px outline */
  --color-focus-halo:     #F2B84B; /* 3px outer ring */
}
```
*Default hexes are neutral placeholders. They're close to all five concepts but are **not** any concept. All ratios were computed with the WCAG formula. Use `#7B858D` for required borders (inputs, focusable controls): the old `#8A949C` was only 2.69:1 on `--color-surface-tint`. Re-check `--color-border` and any swapped hex with a contrast checker.*

**Fill the roles from the winning concept:**

| Role | Common Water | First Light | Lagoon Blossom | Rising Bridge | Tied Together |
|---|---|---|---|---|---|
| primary | Basin Teal `#236B68` | Deep Lagoon `#0B4A5C` | Deep Lagoon `#0B4F6C` | Coral Sea Slate `#0F4C5C` | Deep Sea `#0B3A47` |
| link | Rain Blue `#266B93` | Reef Teal `#0A6E6E` | Deep Lagoon `#0B4F6C` | Coral Sea Slate `#0F4C5C` | Lagoon `#0F7285` |
| cta (white text) | Basin Teal (no warm CTA) | Ember `#C4531A` (4.57, tight) | Island Canopy `#146C43` | Laterite Clay `#B84422` | Hibiscus `#C63C25` |
| accent (fill only) | Amber `#EDBA65` | Sunrise Gold `#F4B942` | Frangipani Gold `#C27800`* | Harvest Ochre `#B86F00`* | Sun `#F6B93B` |
| text | Deep Ink `#143938` | Ink `#17262B` | Deep Reef Ink `#0F2933` | Volcanic Charcoal `#182625` | Deep Sea `#0B3A47` |
| surface-alt | Warm Paper `#F6EFE2` | Shell Cream `#FFF8EC` | Warm Sand `#F7F4EE` | Pandanus Cream `#F6F2EA` | Sand `#FBF5EA` |
| growth / pillar green | — (use success) | Garden Green `#2F6B3A` | Island Canopy `#146C43` | Garden Forest `#1D6340` | Garden `#2E7D4F` |
| heading font | Manrope | Fraunces | Plus Jakarta Sans | Bitter | Nunito 800 |
| body font (public) | Source Sans 3 | Atkinson Hyperlegible | Source Sans 3 | DM Sans | Atkinson Hyperlegible |

\*Mid-tone golds (`#C27800`, `#B86F00`) pass only 3:1. Use them for large UI and icons, not body text. For an accent *fill* behind dark text, use a lighter tint instead.

**Contrast rules (WCAG 2.2 AA):**
- Body text **4.5:1**. Large text (24px, or 18.66px bold) and UI parts (borders, icons, focus) **3:1**.
- Yellow/gold is **never text on white or sand** (Sun on white = 1.76:1). Use it only as a fill behind dark text, or on the dark primary.
- If the brand green is close to `--color-success`, keep both, but **success always carries ✓ + a word**. Never put brand green on a destructive button.
- Status colors pass 3:1 against their background and **never carry meaning alone** (icon shape + word).
- Test the field app outdoors on a cheap screen, not only in a checker.

### 6.2 Type

| Surface | Headings | Body | Size / scale |
|---|---|---|---|
| Public site | Concept's heading font, **1 weight**, latin subset, woff2, `font-display: swap`, preload. Budget about 20–40 KB | Concept's body font **or** system stack. If the body is a web font, cap total fonts at 2 files | Base 16px, ratio 1.25 → 16 / 20 / 25 / 31 / 39 / 49. Line-height 1.5 body / 1.2 headings. About 65ch max line |
| Admin site | System stack | System stack | Base 16px. Tables 15px min. Tabular numbers |
| Field app | `system-ui` (Roboto on Android, 0 bytes) | same | Base **18px**. Headings 22–26px. Metadata 14px min |

System stack: `system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", Arial, sans-serif`.
- Stat numerals: `font-variant-numeric: tabular-nums`, bold, 2–2.5× body size.
- No all-caps paragraphs. Bold for emphasis, not italics.
- "As of" lines and captions: 14px min, `--color-text-muted` (AA), never light grey.

### 6.3 Spacing, radius, elevation

- **Spacing scale:** 4 / 8 / 16 / 24 / 40 / 64 px. Field-app gutters 16px. Public section gaps 40–64px.
- **Radius:** 8px cards and inputs, 999px status chips, 12px for big field-app tiles. Keep it consistent; don't mix.
- **Elevation:** prefer a 1px `--color-border` over shadows. At most one shadow level (`0 1px 3px rgb(0 0 0 / .12)`) for floating sheets and toasts.
- **Targets:** 48×48px min everywhere (well above WCAG 2.5.8's 24px), 56px tall buttons in the field app, 8px min gap between targets.
- **Focus:** a 3px `--color-focus` outline + 3px `--color-focus-halo` outer ring. Never removed. Sticky bars must not cover the focused element (WCAG 2.4.11).

### 6.4 Icons

- **Lucide** (ISC license; keep the notice in `/licenses`). Import each icon as an inline SVG, no icon font.
- Stroke width **2** on public and admin, **2.5** in the field app. 24px glyph in a 48px target.
- **Fixed pillar icons, used everywhere** (field tiles, pillar pages, map filters, dashboard):
  - Education → `book-open` (or `graduation-cap`)
  - Clean Water & Shelter → `droplet` (`house` as secondary)
  - Job Creation → `briefcase` (or `sprout`)
- **Fixed status icons:** `clock` Waiting · `refresh-cw` Sending · `check` Sent/Approved · `x-circle` Rejected · `alert-triangle` Needs help/Late · `cloud-off` Saved on phone.
- Every icon has a visible word next to it, or an `aria-label` naming its purpose ("Send now", not "Send button").

### 6.5 Photography & dignity rules

- **Consent first.** No consent record means the photo never leaves the review queue.
- **Local staff and leaders doing the work** are the hero images: building, teaching, measuring, selling. Eye level, natural light, wide enough to show context.
- **Children:** never the hero image. Groups, hands, or from behind, unless the guardian chose "face OK". First name only. Location no finer than province.
- **Triangle of risk:** never full name + face + village together.
- **Every public photo has a caption:** *First name[\*], role/age, Province — Month Year · Photo: SRCA staff, shared with permission.*
- **No** stock or AI-generated people presented as SRCA communities. No tight crops or high angles that exaggerate need. No "before" images of a problem already fixed, shown as if it's current.
- Label stand-in or illustrative photos as such.
- **Tech:** 1200px long edge, WebP/JPEG about 150 KB, EXIF stripped, `loading="lazy"` below the fold, `width`/`height` set, real alt text (not "DSCF2239").

### 6.6 Voice & tone

Plain, warm, first-person plural ("we", "you"). Grade 5–7. Active voice. About 15 words per sentence max. Numbers always with a date. People are *families, students, workers, crews*, never *beneficiaries* or *the poor*. Faith stays warm and implied unless SRCA decides otherwise.

| Do | Don't |
|---|---|
| "Clean water at [approved total] stations. Built and cared for by local crews. As of [data date]." | "Thousands are dying without clean water. Act now!" |
| "Saved on this phone. It will send when you have signal." | "OFFLINE: Sync failed." |
| "Rejected: The photo is unclear. The tank is hard to see." | "Rejected." (no reason) |
| "A real person replies within 5 business days." | "Your submission has been received." |
| "We help with school costs so parents don't have to choose." | "Give a child hope." |
| "Photo hidden at the family's request." | "Consent revoked." |
| "Not yet reported." | (blank, or a guess) |

**Pijin:** possible later as reviewed accents or a field-app toggle. Only wording written or approved by SRCA's local staff, always with an English gloss, never machine-translated. `[VERIFY]`

### 6.7 Pacific cues: safe vs avoid

| Safe (simple shapes, SVG under 2 KB) | Avoid |
|---|---|
| Ocean and lagoon blues, island horizon line, one wave divider | Shell-money strands (Malaita / Langalanga living currency) |
| Sunrise (fits "Rise"), rain and fresh-water drops | Clan or provincial carvings, tattoo, tapa-like or sacred patterns, kastom objects |
| Garden greens, growth, sprouts | The national coat of arms |
| Canoe or paddle as an abstract shape, open hands ("Care") | The flag's diagonal band + 5 stars, or layouts that mimic it |
| Frangipani (already in SRCA's own logo) | "Tourism Pacific" gloss: neon cyan, hibiscus-and-palm resort look |
| Real place names: province and island in breadcrumbs, map and labels | "Pacific Island Communities" with no place named |

Anything "traditional-looking" is labelled "inspired by" and signed off by SRCA leaders (Pacific regional TK framework context).

---

## 7. Performance & accessibility budget

### 7.1 Byte and time budgets

| Surface | First load (compressed) | JS | Fonts | Images | Time target |
|---|---|---|---|---|---|
| **Field app** `/field` + **login** | **<1 MB transferred on a cold load** (300 KB = stretch) | <120 KB | 0 (system) | Logo SVG <2 KB. Install icons 192/512 PNG | Readable <5 s on Slow 3G. After online setup, verify it reopens offline |
| **Public pages** (Home, pillars, About, Accountability, Get Involved) | <500 KB incl. hero | <80 KB, numbers in HTML without JS | ≤40 KB (1 heading file; 2 files max) | Hero ≤150 KB WebP, others lazy | LCP <2.5 s on 4G, readable <5 s on slow 3G |
| **Impact map** `/map` | Page shell <200 KB. Map loads **on demand** only | Course external map API, lazy import (no markercluster in V1) | as public | Province GeoJSON simplified, <100 KB. **Tiles measured separately**; no fixed payload promise | Table twin visible instantly; map after "Load map" |
| **Fact sheet** | Print CSS, static map PNG | 0 needed | as public | 1 photo ≤150 KB | Prints on 1 page A4 + Letter |
| **Admin** (queue, CRM, dashboard) | <600 KB | Keep libs small; no chart lib unless needed | system | Photo thumbnails ~30 KB | Usable on office Wi-Fi + mid phone |

**Rules:** no carousels, autoplay video, tracking pixels or chat widgets. No JS count-ups. Service worker caches the field-app shell, but **never** public images (those are `no-store`). Photos upload after text rows. Test cold login and field screens with Chrome DevTools "Slow 3G" + 4× CPU throttle on every PR that touches `/field`, login or `/`: record bytes transferred and time to readable. Then go offline and confirm the field app reopens. Measure map tiles separately and respect the provider's tile usage policy. `[VERIFY D3 map library, pending]`

### 7.2 WCAG 2.2 AA: the checks that matter most here

- [ ] **1.4.3 / 1.4.11 Contrast:** text 4.5:1, large text and UI 3:1. No yellow text on white.
- [ ] **1.4.1 Use of color:** every status = icon + word (queue, CRM flag, outbox, map legend).
- [ ] **1.1.1 Alt text:** real descriptions on photos. Decorative SVG has `aria-hidden`.
- [ ] **1.3.1 Info & relationships:** labelled inputs, table headers on the CRM, map table and dashboard.
- [ ] **2.1.1 Keyboard:** the queue, CRM status change and map filters all work by keyboard.
- [ ] **2.4.7 / 2.4.11 Focus visible and not obscured:** sticky field-app bars don't hide the focused field.
- [ ] **2.5.7 Dragging:** the map has a non-drag way to **pan** (arrow buttons), not just zoom (+/−). CRM status changes by dropdown.
- [ ] **2.5.8 Target size:** 24px min (we use 48px / 56px).
- [ ] **3.2.6 Consistent help:** "Questions? / Call office" in the same spot on every page.
- [ ] **3.3.1 / 3.3.3 Errors:** inline, text + icon, says how to fix.
- [ ] **3.3.7 Redundant entry:** path pre-set, province carried forward in the field app.
- [ ] **3.3.8 Accessible authentication:** paste allowed, autocomplete set, no CAPTCHA.
- [ ] **Language:** `lang="en"` on pages; `lang` on any Pijin span.
- [ ] **1.4.11 Borders:** required input/control borders use `#7B858D`, checked on white, sand and tint.
- [ ] Lighthouse a11y targets from the Wed review table: ≥95 (map ≥90).

---

## 8. Anti-patterns: never do these

1. **Numbers with no date or method**, or the same metric with different values on two pages.
2. **JS count-up counters** whose HTML says "0" or "More than…" (seen on Pencils of Promise, Pratham, Water Mission).
3. **Hardcoded numbers** in copy, or pending entries counted in public totals.
4. **Child-as-hero imagery**, "save a child" copy, donor-as-savior framing, pity crops.
5. **Full name + face + village together**. Exact household GPS on a map. EXIF location left in photos.
6. **Camera before consent.** Publishing without a consent record. A withdrawn photo still loading from its URL.
7. **Claims SRCA can't back:** "100% of your gift", overhead %, seals or badges not earned, partners not confirmed, invented costs per child or per station.
8. **Red or grey "OFFLINE" banners**, blocking modals, retry countdowns, spinners with no progress.
9. **Jargon:** Finalize, Submit, Sync, Instance, Lead, Opportunity, SLA, Beneficiary, Revoked.
10. **Color-only status.** Hover-only actions. Drag-only boards. Icon-only buttons.
11. **Mailto links** for partnerships (they lose the lead). Paths sorted by activity instead of audience.
12. **Heavy pages:** carousels, autoplay video, satellite tiles, icon fonts, 3+ web fonts.
13. **Scripture-led hero or insider faith language** on donor-facing pages.
14. **Copying the flag layout or sacred/clan motifs**, or another org's look (charity: water yellow + jerrycan, GOV.UK crown and type, "Bring Water Home™"-style trademarked lines).
15. **Money shown only in chart images.** Stale footer years next to "live" claims.
16. **Irreversible admin actions with no confirm or audit row** (permanent merges, "Empty trash"), and MFA that an admin can't reset.
17. **Logo walls**, trivia stats, Giving Tuesday-style pop-ups pushing proof below the fold.
18. **Template copy-paste errors.** QA every province and pillar page (World Vision Ireland's Solomons page says "Uganda").

---

## 9. Three design directions for Tuesday's AI-generated designs

These are refined from the drafts in `figjam/05_trello_wireframes_week.md` §C. What changed and why:
- **Each direction now names who it serves best,** so the pick has a reason.
- **Colors are described as roles,** so they work with any logo concept.
- **Design 3 drops "dark mode for battery savings" as a headline.** The research says to default to light, high contrast for outdoor screens. On cheap LCD phones, dark mode saves little battery.
- **The comparison is fair.** All three directions get the exact same screens, copy, placeholders and states. **Only styling varies**: no extra quotes, and no borrowed organization's palette, layout or copy.
- **All three must show the same non-negotiables:** dated live stats (as placeholders), the V1 per-person consent step, the V1 review flow, icon + word status.

### Direction 1: "Clear Proof" (was *Pacific Clean & Institutional*)

- **Idea:** An evidence-first, calm civic layout where every number shows its date and source.
- **Serves best:** World Vision and institutional partners; Accountability-minded donors.
- **Palette roles:** white surface; dark primary (the logo's deepest blue/teal) for header and primary buttons; warm CTA (the logo's red-orange/clay, or primary if none) used *only* for Get involved; gold accent only as small fills; sand only for the stat band.
- **Type:** the concept's heading font for H1/H2; system body.
- **Layout traits:** 12-column grid, generous whitespace, a stat band right under the hero, a thin "As of" line, a table-heavy admin, hairline borders, almost no shadows. Photos are smaller and captioned.

### Direction 2: "Shared Work" (was *Warm Community Editorial*)

- **Idea:** Photo-led layout of local crews and staff, with the numbers woven into captions and cards.
- **Serves best:** Sela and individual donors; the About and Businesses pages.
- **Palette roles:** warm sand surface; text in the logo's darkest ink; pillar green for growth sections; warm CTA for Get involved; primary for links and nav.
- **Type:** the concept's heading font larger (H1 39–49px); concept body font on public pages; system in the field app.
- **Layout traits:** big captioned photo placeholder, 8–12px rounded cards, rounded 56px tap buttons in the field app. (No extra pull-quote: every direction uses the same copy.)

### Direction 3: "Field Ready" (was *Ultra-Light Civic Utility*)

- **Idea:** An icon-first, ultra-light, high-contrast tool that looks the same on a cheap Android phone and a desktop.
- **Serves best:** Samuel and office staff; the field app, review queue and CRM.
- **Palette roles:** white surface; text in the darkest ink; primary for the top bar and the one primary button per screen; status colors (slate / blue / green / amber / red) more visible than brand color; accent only as a focus halo.
- **Type:** system-ui everywhere (headings too); 18px base on the phone.
- **Layout traits:** full-width stacked fields, one form per screen, a persistent status strip, dense but labelled tables, no decorative graphics, no photos in chrome. Optional dark view only as a toggle.

### 9.1 Ready-to-paste prompts

**How to run it:**
- Use the **same tool and same settings** for every run.
- Generate **each of the 3 screens separately** for each direction: paste **Block A (style)** + the **one screen** from Block B. That's 9 runs.
- Use the **viewport named on each screen** (desktop 1440px or phone 360×740) and save each screenshot at that size.
- Don't edit the copy, placeholders or states between directions. Only Block A changes.
- If the logo is picked before you generate, swap in its hexes from §6.1 for all three directions.

**Block A: Direction 1 "Clear Proof"**
```text
STYLE: "Clear Proof" — calm, evidence-first, civic and
trustworthy for NGO partners like World Vision.
Colors: white #FFFFFF background; primary deep sea blue
#0E4A5C for header bar and primary buttons (white text);
warm clay #B8452A ONLY for the "Get involved" button;
gold #F2B84B only as small fills behind dark text, never
as text; sand #F8F3EA only behind the stat band; text
#1A1F24; muted text #4A5560. Fonts: one humanist sans
heading font; system-ui body. 12-column grid, generous
whitespace, 1px borders, almost no shadows. Photos small
with visible captions. Tables over cards in admin.
Change styling only. Do not add, remove or reword copy.
```

**Block A: Direction 2 "Shared Work"**
```text
STYLE: "Shared Work" — warm, photo-led, focused on
local Solomon Islands crews and staff at work.
Colors: warm sand #F8F3EA page background, white cards;
text #1A1F24; garden green #2F6B3A for growth/section
accents; primary deep sea blue #0E4A5C for nav and links;
warm clay #B8452A for the "Get involved" button (white
text); gold #F2B84B only as fills. Fonts: a warm
friendly heading font (large, 40-48px H1); readable sans
body. 8-12px rounded cards, large captioned photo
placeholders, 56px rounded tap buttons on mobile.
Change styling only. Do not add, remove or reword copy.
```

**Block A: Direction 3 "Field Ready"**
```text
STYLE: "Field Ready" — ultra-light, icon-first, high
contrast, built for a cheap Android phone in bright sun.
Colors: white #FFFFFF background; text #1A1F24; primary
deep sea blue #0E4A5C for the top bar and the ONE primary
button per screen; status colors are more visible than
brand: slate #3D4A55 on #EEF2F5 = saved on phone, blue
= sending, green #1E7A3C = sent/approved, amber #8A5300
on #FFF4D6 = needs attention, red #B3261E = late/problem.
Fonts: system-ui only, 18px base on phone. Full-width
stacked fields, simple line icons with words, no
decorative graphics, light mode.
Change styling only. Do not add, remove or reword copy.
```

**Block B: the same 3 screens for every direction (one screen per run)**
```text
CONTEXT (paste with every screen):
"Solomon Rise & Care Association" (SRCA), a small charity in the
Solomon Islands. Pillars: Education, Clean Water &
Shelter, Job Creation. Use a plain placeholder square
for the logo. Show every [bracketed] item exactly as
written, as a placeholder. Do not invent numbers, dates,
names, quotes or funding splits. Plain English, grade
5-7 reading level. WCAG 2.2 AA contrast. Every status
uses an icon AND a word, never color alone. No children
as the hero image. No carousels, no pop-ups, no
"save a child" language.

SCREEN 1 - Public Home, desktop 1440px:
- Nav: logo, Our work, Impact map, Businesses,
  Accountability, About, button "Get involved".
- Hero: grey box labelled "[consented adult photo]",
  caption "[caption: First name, role, Province - date]".
  Headline "Solomon Islanders building clean water,
  schooling and jobs." Buttons: "Get involved",
  "See our impact".
- 3 stat cards with a line icon: "[approved total]
  children in school", "[approved total] clean water
  stations", "[approved total] local staff". Under
  each: "As of [data date] - How we count >".
- 3 pillar cards linking to pillar pages.
- Map preview box labelled "[province map]" with
  "See where we work >".
- Small footer band: "Where the money goes >",
  "Report a concern", "[contact email]".

SCREEN 2 - Field app "New report", Android phone 360x740:
- Top status strip: cloud icon + "Saved on phone -
  [n] waiting to send".
- One form: type chips "Water", "School", "Business"
  (Water selected); "Province" and "Village" fields;
  "GPS: Good" with a check icon (automatic);
  "People served" with - and + buttons.
- Consent box above the camera: "Photo: ask each person
  first". Read-aloud text: "Anyone may see this photo.
  Saying no is OK. Nothing changes for you."
  Row "Person 1" with "Agrees" / "No". "Under 18?"
  Yes / No; when Yes: "Guardian name" field and a
  checkbox "Guardian agrees: yes". Link "+ Add person
  in photo".
- Buttons: "Open camera" (disabled until everyone
  agreed) and "Save without photo".
- Fixed bottom button: "Save to phone".
  System font, 18px text, 56px buttons.

SCREEN 3 - Admin Review Queue + CRM strip, desktop 1440px:
- Top: tabs "Review queue ([n])" and "Inquiries
  ([n] late)".
- Status tabs: "Waiting ([n]) - Approved - Rejected".
- Left list (40%): rows with type icon + word (Water /
  School / Business), "[Province]", "[First name]",
  "[n] days waiting", result chip "Ready" or "Check".
- Right detail: "[consented adult photo]" box, caption
  field, consent panel (one row per person: agreed,
  under 18, guardian name, guardian agreed), a "Checks"
  box with icon+word rows: "Consent per person: Pass",
  "Guardian consent: Missing", "In stated province:
  Pass", "[n] people: above usual range: Check", then
  ONE line "Check before approving: guardian consent
  missing".
- Buttons always visible: "Approve", "Reject",
  "Withdraw". Small "History >" link. Note under
  buttons: "Photo can't be published until consent
  and caption are complete."
- Above the list, a CRM strip: "Late ([n]) - Mine" with
  a red flag icon + "Late - [n] business days" on one
  row.
```

### 9.2 Evaluation rubric (score after generating)

**Step 1: Gate.** Before scoring, drop any direction that breaks scope or consent: it adds cut features (wizard steps, bulk approve, board view, PIN, etc.), invents numbers/names/dates, or shows a camera before per-person consent. Re-run it once with the same prompt if needed.

**Step 2: Score.** Each teammate scores each remaining direction 1–5 on each row, then multiply by the weight. Use the 3 screens together, not your favourite one. **Average the teammates' weighted totals** for each direction. Paste totals + one ≤25-word sticky per row into FigJam.

| Criterion | Weight | 5 looks like | 1 looks like |
|---|---|---|---|
| **Dignity** | ×3 | Adults/local staff at work, captions, per-person consent visible, no pity or savior tone | Child hero, need imagery, "save" copy, no consent step |
| **Trust** (World Vision / Sela) | ×3 | Every number has "As of" + "How we count", calm layout, accountability one click away | Undated stats, badges, hype, clutter |
| **Android speed** *(provisional)* | ×2 | System fonts, no carousel or heavy imagery, looks likely to fit <1 MB for `/field` | Web fonts and images everywhere, decorative backgrounds, animations |
| **Grade 5–7 clarity** | ×2 | One short form, icon + short word, no jargon, 18px+ on phone | Dense text, "Finalize / Submit / Sync", small labels |
| **Accessibility** (WCAG 2.2 AA) *(provisional)* | ×2 | Passes contrast, status = icon + word, 48px+ targets, visible focus | Yellow-on-white, color-only status, tiny targets |
| **Build effort** (Thu noon freeze) | ×1 | Maps cleanly to our tokens and components; we can build it by Wed with what we have | Custom illustrations, complex layouts, new libraries |

**Max score: 65.** Ties go to whichever scores higher on **Dignity + Trust**. **Speed and accessibility scores are provisional** (judged from screenshots) until we test the built screens with Slow 3G and a contrast/a11y check (§7). Write the justification in 3–4 sentences naming WCAG 2.2 AA, the <1 MB Android budget, Grade 5–7 field usability and partner trust (as §C asks). It's fine to pick one direction and borrow one named trait from another (e.g. "Clear Proof, with Field Ready's status strip"). Say so in the justification.

---

## 10. Open questions for the team / SRCA

**Numbers & money**
1. What exactly do **977 kids, 105 WASH stations, 450+ people, 110 staff** count? Right now or cumulative? Do the 450+ overlap the 977? Which as-of date applies to the seed values?
2. "90% of funding to WASH + education": which year and base? Is a program vs admin split available? Can Orchard Charities be named publicly?
3. Is there a confirmed USD cost for one WASH station or one child's school year? If not, we drop all "$X does Y" lines.
4. Which documents exist (registration, annual summary, audit, 990 type), and under which entity (SI and/or US)?

**Consent & safety**
5. Who may consent for a child (parent, guardian, chief)? Verbal, signature or audio? Minimum age for child assent?
6. Any child faces on the public site at launch, or "no identifiable children"?
7. Withdrawal: which named in-country contact or phone number? How fast must a photo come down? Re-consent after how many years? (Reminders are cut in V1; this is for later.)
8. Map precision (D3 pending): V1 assumes approved infrastructure/business pins at community level and province totals for people. Who signs off?
9. Is there a safeguarding / report-a-concern policy and contact to link?

**Field & admin**
10. Do field staff revisit stations? How often? (Condition tracking is cut in V1; this decides whether to add it later.)
11. MFA for field staff: can they install an authenticator app? Are phones shared between staff or family?
12. Which words do field staff actually use for "send", "outbox", "consent" and "WASH station"? Who reviews copy, and any Pijin?
13. Lock the 5 CRM status names. Business-day calendar: SBT workdays + SI public holidays? Does the clock stop at Contacted?
14. Decided for V1: Approve / Reject / Withdraw only. Send back and bulk approve are cut. Confirm SRCA is OK with that.

**Brand & voice**
15. Exact faith wording for About (founders), and is "every faith and none" welcome?
16. Which businesses, managers and local partners can be named, with photos?
17. Does SRCA define stages for "self-sustaining", and do they track revenue?
18. Fonts: if the winner uses Atkinson Hyperlegible, confirm the Google Fonts weights and size before committing (the "Next" variant was not confirmed).

---

## 11. Sources

### 11.1 Verified (opened by a researcher, Nov 2026)

**WASH**
- charity: water home: https://www.charitywater.org/ · charity: water 100% model: https://www.charitywater.org/our-approach/100-percent-model · charity: water our work: https://www.charitywater.org/our-work · charity: water project page: https://www.charitywater.org/projects/65-5 · charity: water archive, Dollars to Projects: https://archive.charitywater.org/our-approach/dollars-to-projects
- The Water Project home: https://thewaterproject.org/ · The Water Project live map: https://thewaterproject.org/our-water-projects · The Water Project sample report: https://thewaterproject.org/community/projects/kenya/new-borehole-wash-project-22224?seeDemo=1
- Splash: https://splash.org/ · Water.org home: https://water.org/
- Water Mission home: https://www.watermission.org/ · Water Mission financials: https://www.watermission.org/financials/
- Water for Good: https://waterforgood.org/ · DigDeep: https://www.digdeep.org/

**Education & consent**
- Save the Children image principles: https://www.savethechildren.org.uk/content/dam/global/reports/save_the_children_image_statement_principles.pdf · Save the Children consent form: https://www.savethechildren.org.uk/content/dam/misc/photo-consent-form-ch1566005.pdf · Save the Children UK, education: https://www.savethechildren.org.uk/what-we-do/education
- Bond consent article: https://www.bond.org.uk/news/2025/01/consent-collection-for-ethical-storytelling/ · Bond ethical content guidelines (2019): https://www.bond.org.uk/wp-content/uploads/2022/03/bond-ethical-guidelines-for-collection-and-use-of-content.pdf
- Room to Read GEP fact sheet: https://www.roomtoread.org/media/egplj42o/rtr_nov2023_gep_factsheet.pdf · Room to Read gender equality: https://www.roomtoread.org/literacy-gender-equality/gender-equality/ · Room to Read home: https://www.roomtoread.org/
- Pencils of Promise WASH: https://pencilsofpromise.org/wash/ · Pencils of Promise financials: https://pencilsofpromise.org/financials/
- Educate! results: https://www.experienceeducate.org/results · Educate! M&E: https://www.experienceeducate.org/monitoring
- Pratham USA: https://www.prathamusa.org/ · Malala Fund: https://malala.org/

**Jobs, Pacific & faith-based**
- Days for Girls social enterprise: https://www.daysforgirls.org/learn-more-about-the-days-for-girls-enterprise-program · Days for Girls get involved: https://www.daysforgirls.org/get-involved/
- World Vision NZ, Honiara: https://www.worldvision.org.nz/locations/pacific/honiara-community · World Vision Ireland, Solomon Islands: https://www.worldvision.ie/node/976
- Habitat for Humanity mission: https://www.habitat.org/about/mission-and-vision · Habitat NZ: https://habitat.org.nz/
- Church of Jesus Christ collaborations: https://www.churchofjesuschrist.org/serve/caring/collaborations-with-organizations · One Acre Fund SROI: https://oneacrefund.org/our-impact/financial-impact-and-sroi-results
- Hand in Hand International: https://www.handinhandinternational.org/ · Kiva lend: https://www.kiva.org/lend
- Grameen Foundation partners: https://grameenfoundation.org/partners · Live & Learn: https://livelearn.org/
- Lwala Community Alliance: https://lwala.org/

**Transparency & maps**
- Our World in Data (poverty grapher): https://ourworldindata.org/grapher/share-of-population-in-extreme-poverty · OWID water access, Solomon Islands: https://ourworldindata.org/grapher/share-of-the-population-with-access-to-improved-drinking-water?tab=map&country=~SLB
- GiveDirectly home: https://www.givedirectly.org/ · GiveDirectly financials: https://www.givedirectly.org/financials/ · GiveDirectly research: https://www.givedirectly.org/research-at-give-directly/ · GDLive write-up: https://www.thelifeyoucansave.org/charity-stories/gdlive-is-live/
- FCDO DevTracker: https://devtracker.fcdo.gov.uk/projects/GB-GOV-1-400878/summary · Candid seals blog: https://candid.org/blogs/candid-2026-seals-of-transparency-made-faster-easier-nonprofits-more-donations/
- Charity Navigator methodology: https://www.charitynavigator.org/about-us/our-methodology/ratings/
- Leaflet: https://leafletjs.com/ · Leaflet.markercluster: https://github.com/Leaflet/Leaflet.markercluster

**Field apps & low-bandwidth UX**
- ODK filling forms: https://docs.getodk.org/collect-filling-forms/ · ODK question types: https://docs.getodk.org/form-question-types/ · ODK forms list: https://docs.getodk.org/collect-forms/
- KoboCollect settings: https://support.kobotoolbox.org/kobocollect_settings.html · Enketo queue UI: https://blog.enketo.org/ui-changes-uploads/
- Google Open Health Stack offline & sync: https://developers.google.com/open-health-stack/design/offline-sync-guideline
- CHT navigation: https://docs.communityhealthtoolkit.org/building/navigation/ · CHT best practices: https://docs.communityhealthtoolkit.org/design/best-practices/
- DHIS2 Android: https://docs.dhis2.org/en/use/android-app/android-specific-features.html
- Google Design, NBU: https://design.google/library/connectivity-culture-and-credit · Building for Billions: https://developers.googleblog.com/en/building-for-billions/
- Android accessibility: https://developer.android.com/guide/topics/ui/accessibility/apps · web.dev offline UX: https://web.dev/articles/offline-ux-design-guidelines

**Admin, CRM & review**
- Bloomerang dashboard: https://help.bloomerang.com/en/articles/12632783-view-dashboard-data-on-the-home-page · Bloomerang engagement: https://help.bloomerang.com/en/articles/12632614-how-is-engagement-level-calculated-and-what-does-it-tell-me
- Little Green Light features: https://www.littlegreenlight.com/features/ · Little Green Light 2-step: https://help.littlegreenlight.com/article/471-enable-and-manage-2-step-verification
- Givebutter contacts: https://givebutter.com/features/contact-management · Givebutter export: https://help.givebutter.com/en/articles/5497866-how-to-export-download-contact-details
- Less Annoying CRM export permissions: https://www.lessannoyingcrm.com/blog/advanced-exporting-permissions · HubSpot board view: https://knowledge.hubspot.com/records/manage-records-in-board-view
- Salesforce NPSP (Trailhead): https://trailhead.salesforce.com/content/learn/modules/people-management-in-nonprofit-success-pack/manage-your-day-to-day-interactions · CiviCRM activities: https://docs.civicrm.org/user/en/latest/organising-your-data/activities/
- GitHub PR review: https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/reviewing-proposed-changes-in-a-pull-request · GitHub audit log: https://docs.github.com/en/organizations/keeping-your-organization-secure/managing-security-settings-for-your-organization/reviewing-the-audit-log-for-your-organization
- Shopify fraud analysis: https://help.shopify.com/en/manual/fulfillment/managing-orders/protecting-orders/fraud-analysis · WordPress comments screen: https://wordpress.org/documentation/article/comments-screen/
- GOV.UK confirm a phone number: https://design-system.service.gov.uk/patterns/confirm-a-phone-number/ · GOV.UK check answers: https://design-system.service.gov.uk/patterns/check-answers/

**Ethics, color & accessibility**
- Dóchas guide (2023): https://admin.concern.net/sites/default/files/documents/2023-10/Dochas%20Ethical%20Guide%20Final.pdf · Dignified Storytelling principles: https://dignifiedstorytelling.com/the-principles/
- WaterAid ethical image policy: https://dignifiedstorytelling.com/wp-content/uploads/2021/01/wateraid-ethical-image-policy-may-2019.pdf · GOV.UK colour: https://design-system.service.gov.uk/styles/colour/
- USWDS color grades: https://designsystem.digital.gov/design-tokens/color/overview/ · W3C, What's new in WCAG 2.2: https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
- Lucide license: https://lucide.dev/license

### 11.2 Seen but not opened (search snippets / blocked; don't cite as fact)

- WaterAid US home (403 on re-check 30 Nov 2026; caption and "Dignity" theme claims not confirmed): https://www.wateraid.org/us
- charity: water WaterProof (personal project map; stand-in photo admission), seen in snippets only · Water.org impact/financials (95M / 92M / 88M+ totals; 403): https://water.org/our-impact/
- Pencils of Promise 2015 platform post + EdSurge 2016 "See the Data Live": https://pencilsofpromise.org/platform-thats-changing-world · CAMFED in numbers (403): https://camfed.org/camfed-in-numbers/
- Hand in Hand corporate partnerships (404): https://www.handinhandinternational.org/how-you-can-help/foundations-companies/ · Oxfam Australia, Solomon Islands (403): https://www.oxfam.org.au/country/solomon-islands/
- World Vision Solomon Islands 2024 Impact Report: https://www.wvi.org/sites/default/files/2025-08/WV%20Solomon%20Islands%202024%20Impact%20Report_lores.pdf · GiveDirectly financials by year: https://www.givedirectly.org/financials-by-year
- GlobalGiving vetting: https://www.globalgiving.org/aboutus/how-it-works/vetting/ · IATI d-portal: https://d-portal.org/
- Dimagi CommCare, designing for low-literate users: https://dimagi.atlassian.net/wiki/x/-jPKfw · SurveyCTO, collecting informed consent (403): https://support.surveycto.com/hc/en-us/articles/1500003678301-Collecting-informed-consent
- Ona / OpenSRP FHIR Core: https://github.com/opensrp/fhircore · HubSpot duplicate records: https://knowledge.hubspot.com/records/manage-duplicate-records
- Discourse consolidated review queue: https://meta.discourse.org/t/proposal-consolidated-review-queue/105588 · Zendesk SLA breach countdown: https://support.zendesk.com/hc/en-us/articles/4408885799834-Adding-the-SLA-breach-countdown-to-your-views
- SAIH / Radi-Aid social media guide (principle list not opened): https://www.saih.no/en/historier/how-to-communicate-the-world-on-social-media · Oxfam Global Ethical Content Guidelines (403): https://www.oxfam.org.au/wp-content/uploads/2023/11/Global-Ethical-Content-Guidelines-2ndEd-Jan20.pdf
- SPC / PIF Model Law on Traditional Knowledge (regional context, not confirmed as SI law): https://www.wipo.int/wipolex/en/legislation/details/6713 · Atkinson Hyperlegible Next (weights / Google Fonts availability unconfirmed): https://fontsource.org/fonts/atkinson-hyperlegible-next/about
