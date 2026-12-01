# FigJam Board Game Plan — Group 4-07

**Board:** https://www.figma.com/board/hft5SECR1xbEoyaEczGHqt/2026F-INTEX-Figma-template-4-07?node-id=0-1
**Director:** Claude Opus 5.5 · **Drafting workers:** Gemini 4 Neon ×5 · **Human owner of the board:** Liam Tanaka (PO)
**Source drafts (paste-ready):** `01_problem_solution_matrix.md` · `02_personas.md` · `03_journey_map_5whys.md` · `04_moscow_okr.md` · `05_trello_wireframes_week.md`

> **One thesis for the whole board:** SR&C spends 90% of its money on WASH (105 stations) and Education (977 kids), but its ~110 local staff can't easily capture and prove that work offline, and partners like World Vision have no website to vet SR&C.
> **V1:** Offline Field App (PWA) → Admin Review Queue + Lite CRM → Public Impact Site + live map. Every public number comes live from approved field entries.

---

## 1. Tonight (Mon Nov 30): order of operations

Do these in order. The order matters because two screenshots **must be taken before any work starts.**

| # | When | Who | Step | Done when |
|---|---|---|---|---|
| 0 | Now | Liam | Fix the Team sticky: `4-17` → **`4-07`** | Sticky reads 4-07 |
| 1 | Now | Liam copies the template; Spencer fills it | Copy the Trello template and paste the 45-card backlog from `05_…md` §1: product goal, sprint goal, every card with points (1/2/3/5/8) and one owner per card | Every card is pointed and has 1 owner |
| 2 | **Before any other work** | Liam 📸 backlog · Spencer 📸 burndown | Screenshot the **Product Backlog** and **Sprint Backlog**, then the **Burndown** | Both PNGs dropped into the Trello box on the board |
| 3 | +15 min | Liam | Paste Trello link + Product Goal into the Trello box | Fields filled |
| 4 | +1 hr, in parallel | everyone | Each person places their section (lane table below) | Section complete per checklist |
| 5 | +2 hr | all 4 | Each person hand-draws their wireframe on paper (brief in `05_…md` §2), photographs it and uploads it | 4 photos on board |
| 6 | ~9:30 PM | Director pass (Parker + Claude) | Cross-check sections for consistency (§4 below) | Zero contradictions |
| 7 | **By 11:30 PM** | Liam | Select **Monday section + Problem/Solution Matrix** → Export selection → PNG → submit PNG + Figma link + Trello link | Portal shows submission |

### Board-placement lanes for tonight

*(Owners match the Monday Trello cards in `05_…md` §1, so whoever places a section is also the person clocked in on that card.)*

| Person | Places on board | Draft file |
|---|---|---|
| **Liam** (PO) | Fix the Team sticky · Problem/Solution Matrix cols 1–2 (Section A) · 📸 backlog screenshot · final export + submit | `01_…md` |
| **Spencer** (SM) | Populate + point the Trello backlog · 📸 burndown · Journey Map, 4 Top Pain Points, 5 Whys | `05_…md` §1, `03_…md` |
| **James** | Persona 1 (green) + Persona 2 (violet), including AI photos + justification · collects all 4 wireframe photos | `02_…md`, `05_…md` §2 |
| **Parker** | MoSCoW table + Won't Have justification · OKR box | `04_…md` |

AI persona photos: generate them from the prompts in `02_…md`. Use **adults only**, and keep them realistic and respectful.

---

## 2. Section-by-section content plan (Monday)

| Board section | What goes on it | Paste from | Placed by |
|---|---|---|---|
| **A. Problem/Solution Matrix** | 35 rows grouped by wishlist Parts A–F. **Monday shows only cols 1–2.** Keep cols 3–5 (the proposed V1 plan) off-frame until Thursday. | `01_…md` table | Liam |
| **B.1 Team** | Team number **4-07**, PO Liam, SM Spencer, Devs James + Parker | n/a | Liam |
| **B.2 Personas** | 🟩 **Samuel Talo (fictional)**, SR&C Field Officer, Honiara · 🟪 **Claire Bennett (fictional)**, Partnerships Lead at a World Vision–type NGO. 6 sticky groups each + AI photo + justification | `02_…md` | James |
| **B.3 Journey + pain** | 13-step Samuel journey (Task / Emotion / Pain) → 4 ranked pain points → **5 Whys (Option A)** on #1 | `03_…md` §1–3A | Spencer |
| **B.4 MoSCoW** | All IS 401–404 requirements tagged by class, client items, 9 nice-to-haves, 6 Won't Haves + the PWA-vs-native justification | `04_…md` | Parker |
| **B.5 Wireframes** | Liam: public Home · Spencer: Review Queue · James: offline "New Entry" phone screen · Parker: Login/MFA/Dashboard **and a 5th: Impact Map** (Thursday's table has 5 rows) | `05_…md` §2 | everyone; James collects |
| **B.6 OKR** | Objective: *turn everyday WASH and education fieldwork into verified, live proof that unlocks global partnerships* + KR1 (airplane-mode sync, under 2 min per entry) + KR2 (live metrics, inquiry reply time) + justification | `04_…md` §B.6 | Parker |
| **B.7 Trello** | Link + Product Goal + Monday Sprint Goal + 📸 backlog + 📸 burndown | `05_…md` §1 | Liam + Spencer |

**The thread judges should be able to follow on one screen:** Samuel's pain #1 (no offline proof) → Matrix row 21 (offline PWA) → MoSCoW Must Haves (PWA, airplane test, Wi‑Fi-only sync, review queue) → OKR KR1. Claire's pain (no site, unverifiable claims) → Matrix rows 3, 6, 20 → MoSCoW (live DB metrics, Impact Map) → OKR KR2.

---

## 3. Tue → Thu board prep (so we're never caught without a "before" screenshot)

| Day | First thing (before any work) | Board must contain by 11:59 PM | Owner of export |
|---|---|---|---|
| **Tue Dec 1** | 📸 Sprint "Tuesday" backlog (8+ cards, sized 1–8, 1 owner each) | 3 AI design options × 3 screens + evaluation row · final choice + justification · ERD · System Architecture · Data Flow | Liam |
| **Wed Dec 2** | 📸 Burndown, then 📸 Sprint "Wednesday" backlog | 5-page review table (desktop with working features circled and broken ones X'd, mobile, Lighthouse a11y, error handling, heuristics) · working-page URL + UI screenshot + DB row screenshot · 1 real user + justification + 5 planned changes | Liam |
| **Thu Dec 3** | 📸 Sprint "Thursday" backlog | Matrix cols 3–5 · wireframe-vs-final table (5 rows + scope cuts/additions) · future plans + client handoff note · stand-out plan · 8 shoutouts + 8 "do better" · honest self-eval paragraph · individual hours table | Liam (target 9 PM) |

Details for each day are in `05_…md` §3.

---

## 4. Director consistency checks (run before every export)

- [ ] The same two personas (Field Officer and NGO Partner) appear everywhere, with matching fictional names.
- [ ] The journey map persona is Persona 1, and its #1 pain point shows up as a Matrix row and as a MoSCoW Must Have.
- [ ] The Matrix "Proposed V1" column agrees with MoSCoW (anything marked Won't Have is never listed as "built").
- [ ] The OKR key results measure something the Must Have features actually produce (the airplane-mode test, live DB numbers).
- [ ] Every number matches the allowed list in `00_DIRECTOR_BRIEF.md`.
- [ ] No sticky runs over ~25 words, and the photo prompts generate no children.
- [ ] The Team sticky reads 4-07.

---

## 5. Director review of the Neon drafts

All five drafts passed review. Neon's wording and direction are kept. The director made only these changes:

**Applied to the files**
- `03_…md`: persona name reconciled to **Samuel Talo (fictional)**.
- `04_…md`: **AI inquiry triage + 30-inquiry test** and the **Wi‑Fi-only sync toggle** moved from Should to **Must**. The first is an explicit client acceptance test; the second fixes journey pain #2 and is cheap. AI draft replies and donor updates stay Should.
- `05_…md`: the tester justification template now uses "they."
- This plan: tonight's lanes now match the owners on Neon's Trello cards.

**Recommendations for the team (not yet applied, because they need a human call)**
1. **Pijin quote (Persona 1):** put only the English half on the board unless a Pijin speaker confirms it.
2. **Claire's location:** say "US or Australia" instead of "Australia [VERIFY]."
3. **5 Whys, Why 5:** the current version ends with "SR&C has no app," which judges can read as working backward from the solution. Optional stronger root cause: *"SR&C's reporting process assumes staff are always online, and was never designed around no-signal, low-power field work."*
4. **OKR KR2** measures two things. Either keep it as is, or trim it to the live-metrics half for a cleaner single result.
5. **5th wireframe:** Parker also sketches the Impact Map so Thursday's 5-row table has 5 drawings.

**Ask Corey or Devin later (doesn't block tonight)**
- Does the Honiara office re-type reports into spreadsheets or paper ledgers? (Journey step 11)
- Does one officer handle both WASH and school registration? (Journey scenario)
- SR&C's legal status, governance docs, and public named contact. (Matrix rows 4, 8, 11)
- Should M-Selen or bank-transfer giving instructions be shown? (Matrix row 9)
- Does `is404.net` support TXT records for SPF/DKIM/DMARC? (Matrix row 34; Parker checks Tuesday)

**Cross-file consistency: verified**
- The personas, journey map, matrix, MoSCoW and OKR all use the same two personas and the same 4 pain-point fixes.
- All 7 Matrix "No" rows line up with MoSCoW Won't/Should items. The 4 central ones are native app → PWA, university grant engine → inquiry path, mail server → managed email, and full CMS versioning → lightweight CMS.
- Every number matches the allowed list in the director brief.


## 6. Fable oversight ruling (supersedes §5 where they conflict)

Claude Fable reviewed everything from three angles (client fit, grading risk, feasibility) and ruled **GO WITH CHANGES**. The full memo is in [`docs/BIG_PICTURE_DIRECTION.md`](../../BIG_PICTURE_DIRECTION.md). Its edits are already applied to the pending board content:
- **Personas:** the team's live personas, **Sela Monlux** (donor) and **Samuel Ini** (water-tank crew), are used everywhere. Neon's Samuel Talo and Claire Bennett are retired.
- **Matrix:** 5 overstated "problem" claims softened (no invented facts about World Vision or SR&C's current process); naming unified to **SR&C**.
- **Journey:** mapped to Samuel Ini's WASH job day, with consent moved *before* the photos; unverified office steps reworded.
- **MoSCoW:** the CMS editor moves to Should; the Wi‑Fi-only toggle moves to Should and is retagged Nice-to-have (this **overrules** the §5 promotion); AWS region and DNS are marked "planned".
- **Backlog:** 48 cards. Added a Tuesday hello-world deploy, a Wednesday pitch deck, and a Thursday rehearsal.
- **Standing rules:** one thesis; no invented client facts; no motives attributed to the founders; aim frustration at the tools, not the staff; 90% describes where the money goes, never an efficiency claim; no agent writes to FigJam, Trello, or git without a human go-ahead.
