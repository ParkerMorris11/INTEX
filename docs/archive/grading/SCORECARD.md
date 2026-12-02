# INTEX Scorecard — Team 4-07 (living; Mon Nov 30, 1:15 PM)

## Current grade

These are our own grades against our own rubric (`docs/rubric/R1_is401.md` uses team-proposed weights), not official scores. They come from the two snapshot files in `docs/archive/grading/`; nobody opened the live board or Trello.

| Area | Score now | Score if all 'before-tonight' fixes done | Max |
|---|---|---|---|
| IS 401 Monday FigJam (written content, pending human items counted as done) | 87 | 95 | 100 |
| Trello / Scrum process | 88 | 95 | 100 |
| Client / judge impression | 79 | 90 | 100 |

**Pending human items.** These are not failures yet. If we exported this minute with none of them done, the Monday FigJam grade would be about 52. Losses below are rough IS 401 points out of 100.

- Burndown screenshot: pending, will lose about 4 if not done (401-10, 401-42). It can't be recreated later.
- Backlog screenshot: pending, will lose about 4 if not done (401-41). It can't be recreated later.
- Hand-drawn wireframes: pending, will lose about 3 if not done (401-34).
- Trello link on FigJam: pending, will lose about 2 if not done (401-39).
- PNG export + Figma link + Trello link on the portal: pending, will lose all Monday credit if missed (401-43 to 401-45).

**Dropped from the graders' lists after checking the files:**
- The "USD/AUD" deduction. The Could item already reads "with every amount shown in USD".
- Giving the template "Definition of Done" card points or archiving it. It is the instructor's card; leave it.
- Rewriting the M-Selen item. No requirement backs that.

## Fix before tonight's 11:59 PM export

Do the first two before anyone drags a card.

- [x] **Create the burndown sprint and screenshot it** — DONE 1:15 PM (sprint INTEX, Nov 30–Dec 3, 157 pts, DoD = Done; screenshot uploaded to FigJam, placed in the Trello box) (about 4 pts). Owner: Spencer. Where: Trello > Burndown Charts power-up, then FigJam Monday > Trello Board > Burndown Chart Screenshot. Req: 401-10, 401-42, board guide B.7.
  - Make ONE sprint, Mon Nov 30 to Thu Dec 3, estimated by Scrum Poker points, all lists included.
  - The starting total should be 157 pts (133 + 24), or 165 if the four new cards below go in first. If it shows less, a list is excluded.
  - Screenshot it at full height and paste it in. Don't make a sprint per day.
- [x] **Screenshot the backlog** — DONE (all 37 + 11 cards with points/owners; uploaded to FigJam, placed in the Trello box; copy in docs/screenshots/) (about 4 pts). Owner: Liam. Where: Trello, then FigJam Monday > Trello Board > Backlog Screenshot. Req: 401-41, 401-11, 401-13.
  - Show Product Backlog (37 cards) and Sprint Backlog (11 cards) with point badges and member avatars readable.
  - Zoom the browser out or paste two overlapping shots.
  - Capture just those two lists so the template card in Done isn't in the picture.
- [ ] **Upload the hand-drawn wireframes** (about 3 pts). Owner: all four; James owns the card. Where: FigJam Monday > Hand-Drawn Wireframes. Req: 401-34, board guide B.5.
  - Pen on paper, one per person, name on the page, photo in good light.
  - Parker's Impact Map is the 5th. Nothing digital or AI-drawn.
- [x] **Paste the Trello link** — DONE (clickable on FigJam) (about 2 pts). Owner: Liam. Where: FigJam Monday > Trello Board. Req: 401-39.
  - `Trello link: [URL]` → `Trello link: https://trello.com/b/xs9etxoz/2026f-intex-4-07`
  - Open it in a private window to check there's no login wall.
- [ ] **Add four missing cards** — DEFERRED to Tuesday planning (sprint + screenshots already taken; update burndown Capacity to 165 when added), so the baseline doesn't jump (about 1 pt). Owner: Spencer, with Liam agreeing as PO. Where: Trello Product Backlog. Req: board guide B.7 ("Product Backlog has all work needed"); XCT-05, 402-08, 403-04, 402-22, 404-29, 403-14.
  - `Live numbers on the home page + staff dashboard` | Spencer | 3 | IS 403
  - `About + Accountability pages (placeholders for now)` | Liam | 2 | IS 403
  - `Database roles + grants` | Spencer | 2 | IS 402
  - `Test logins for graders (admin, editor, viewer)` | Parker | 1 | IS 403
  - If this takes more than 10 minutes, skip it and add them at Tuesday planning, as the direction memo already allows.
- [ ] **Check the persona card owner before the screenshot.** Owner: Spencer. Where: Trello card "Personas: 2 people, AI photos, and why we picked them". Req: 401-13; direction memo item 6.
  - If James didn't write the live personas, switch the member to whoever did.
- [x] **Fix the 90% wording in the Product Goal, in both places.** — DONE on board (Mon ~1:50 PM) — Trello + FigJam both DONE Owner: Liam (FigJam) and Spencer (Trello description). Req: 401-40; standing rule 5.
  - The 90% is where the money goes, not an impact score. Keep the two copies identical.
  - `so SR&C proves its 90% WASH and education impact and wins donors and partners like World Vision.` → `so SR&C can prove its WASH and education work (90% of today's funding) and win donors and partners like World Vision.`
- [x] **Same fix on top pain point #4.** — DONE on board (Mon ~1:50 PM) Owner: Spencer. Req: 401-29; standing rule 5.
  - `SR&C can't prove its 90% WASH and education impact to partners.` → `SR&C can't show partners proof of the WASH and education work that gets 90% of its funding.`
- [x] **Rewrite the Won't Have justification.** — DONE on board (Mon ~1:50 PM) Owner: Parker. Where: FigJam Monday > MoSCoW > Won't Have Justification. Req: 401-33; standing rules 2 and 10.
  - It says an app we haven't built "passes" the airplane test.
  - It calls Android 8–11 a fact about SR&C staff. That is our own research.
  - It uses the 30% phone figure, which is about the general public, not staff.
  - Replace the paragraph after the heading with:
  - `SR&C won't have a developer after we hand this off, and native apps would mean two more codebases plus app-store accounts and reviews for someone to keep up. At kickoff we heard staff use cheap Android phones, data is expensive, and phones get lost or swapped a lot. A big app-store download is a bad fit for that. With an installable web app (PWA), a worker opens one link on a new phone, logs in, and keeps going. Our plan is one Node.js/Express codebase that installs to the home screen, loads under 1 MB, and shrinks photos on the phone. It has to pass our 10-entry airplane-mode test on Thursday, and if it doesn't we will say so.`
- [x] **Fix Samuel's stickies.** — DONE on board (Mon ~1:50 PM) Owner: James. Where: FigJam Monday > Persona 2. Req: 401-20, 401-21, 401-24; rubric criterion 3 names 7th-grade literacy for full credit; XCT-04; standing rule 2.
  - Pain Points: `Re-typing reports back in town` → `Waits for church internet to send anything`. The journey says he sends by Messenger and the office pieces it together.
  - Demographics: add `About a 7th-grade education`.
  - Behaviors: `Buys small data top-ups` → `Buys small data top-ups · Charges phone and sends updates on Messenger at church`.
- [x] **Fix Sela's first goal.** — DONE on board (Mon ~1:50 PM) Owner: James. Where: FigJam Monday > Persona 1 > Goals. Req: 401-22; standing rule 2. No source says SR&C takes sponsors.
  - `Sponsor one SR&C business` → `Help pay for a WASH station or a kid's school fees and see it happen`. Leave the other two goals and her quote alone.
- [x] **Fix Why 5.** — DONE on board (Mon ~1:50 PM) Owner: Spencer. Where: FigJam Monday > 5 Whys. Req: 401-30; standing rules 2 and 4. It nearly repeats Why 4 and states something about SR&C's process that isn't in any source.
  - `Why 5 (root cause): SR&C's reporting process assumes staff are always online — it was never designed around no-signal, low-power field work.` → `Why 5 (root cause): Everyday apps like Messenger are built for people who are always online, and SR&C has never had a tool made for no-signal, low-power field work. (Assumed from kickoff.)`
- [x] **Move the journey out of town.** — DONE on board (Mon ~1:50 PM) Owner: Spencer. Where: Journey map step 2 Task. Req: 401-27, 401-28. Our sources say data is bad outside Honiara, and Samuel's sticky says "No signal in most villages".
  - `Travel with the crew to a Honiara home to finish a newly built WASH station.` → `Travel with the crew to a home outside Honiara to finish a newly built WASH station.`
- [x] **Make each Key Result one result.** — DONE on board (Mon ~1:50 PM) Owner: Parker. Where: FigJam Monday > OKR Metric. Req: 401-35 to 401-38, board guide B.6 ("two different Key Results"); standing rule 10.
  - KR1: `100% of offline field entries with photos (10-entry airplane-mode test) sync with zero loss or duplicates; staff log each entry in under 2 minutes.` → `100% of field entries saved offline (with photos) reach the review queue with no lost or duplicate entries. First check: our 10-entry airplane-mode test.`
  - KR2: `100% of public headline metrics compute live from approved entries with as-of dates, and 90%+ of partner inquiries get a reply within 5 business days.` → `100% of the headline numbers on the public site are calculated from approved field entries and show an as-of date. None are typed in by hand.`
  - Justification, last sentence: `KR2 proves every public number is backed by live approved data and that partner inquiries never go cold.` → `KR2 shows every public number comes from approved field entries, so donors and partners can trust what they see.`
  - Objective: `verified, live proof that unlocks global partnerships for Solomon Rise & Care.` → `verified, live proof that Solomon Rise & Care can show donors and partners.`
  - Team's call: to keep the reply-rate number, make it KR2 by itself and drop the live-numbers half.
- [~] **Fix the Won't tags and two claims.** — SKIPPED: a teammate already rewrote the MoSCoW table; review their version against this item Owner: Parker. Where: FigJam Monday > MoSCoW > Won't Have. Req: 401-31, 401-33; standing rules 2 and 6. The brief asks for a PWA and a build-vs-buy on email, so neither item is a client request, and the Build vs. Buy isn't done until Thursday.
  - `[Client] Native iOS and Android App Store apps — replaced by` → `[Nice-to-have] Native iOS and Android App Store apps (we looked at these for the field app) — replaced by`
  - `[Client] Custom-built email/newsletter server — use managed transactional email (SES/Resend) per Build vs. Buy for deliverability and low upkeep.` → `[Nice-to-have] Custom-built email/newsletter server — we plan to use a managed email service instead (final pick in our Build vs. Buy on Thursday).`
  - `kickoff confirmed plain English (Grade 5–7) for V1 international partners and official business.` → `kickoff decided the site is in English; we keep it plain (about Grade 5–7) for V1.`
- [~] **Add three missing requirements to Must.** — SKIPPED: a teammate already rewrote the MoSCoW table; review their version against this item Owner: Parker. Where: FigJam Monday > MoSCoW > Must Have. Req: 401-31 ("all INTEX requirements"); 403-13, 403-14.
  - Audit-log item: `privacy policy, short threat model` → `privacy policy, data minimization, short threat model`
  - AI triage item: `and no-PII guardrails.` → `no-PII guardrails, and a short doc on AI provider, cost, and fallback.`
  - [403] Node.js item: add at the end ` Zipped code + live URL turned in Thu.`
- [x] **Matrix col 2, six rows.** — DONE on board (Mon ~1:50 PM) Owner: Liam. Where: FigJam Section A. Req: 401-17; standing rules 2 and 4; rubric criterion 2.
  - Row 1: `SR&C has no visual identity; complex logos blur` → `SR&C needs a logo that works everywhere; complex logos blur`
  - Row 10: `but SR&C's small team can't coordinate proposals over scattered emails.` → `but SR&C's small team has no set way to post problems or take in proposals.`
  - Row 14: `Funders feel ignored without instant confirmation, and lean staff miss new leads unless actively alerted.` → `A funder who hears nothing back may think nobody saw the message, and a small staff needs an alert so a new lead isn't missed.`
  - Row 17: `but open exports let any staff role leak donor contact lists.` → `but donor contact lists should only leave the system through an admin.`
  - Row 19: `Publishing photos without consent—especially of children—breaks family trust` → `Publishing photos without consent, especially of kids, breaks family trust`
  - Row 21: `(~7th-grade education, cheap Androids, 17% grid power) can't reliably prove WASH/school work without signal.` → `(~7th-grade education, cheap Androids, only ~17% have electricity) have no simple way to record WASH and school work without signal. Corey said tracking this is really hard for them today.`
- [ ] **Move the Monday cards honestly, one at a time.** Owner: all four; Spencer enforces. Where: Trello Sprint Backlog. Req: 401-14; rubric criterion 1 (faculty check board history against the PNGs).
  - After both screenshots are pasted, each person moves their own card to In progress, clocks in, finishes or checks it, then moves it to Done. Liam accepts.
  - Don't backdate or log time nobody tracked.
  - The two screenshot cards and the wireframe card go last.
- [ ] **Export and submit by 11:30 PM.** Owner: Liam (PO). Where: FigJam, then intex.schuetzler.net. Req: 401-43, 401-44, 401-45; R1 Trap 4.
  - Select Section A (Matrix) AND the whole Monday section, then Export Selection > PNG at 2x.
  - Open the PNG and zoom to matrix row 35 and the persona stickies to check they're readable.
  - Check the "Assumed from kickoff" note is inside the selection.
  - Submit PNG + Figma link + Trello link.

## Fix this week

- [ ] **Matrix col 2, rest of the "would/could" and read-aloud cleanup.** Owner: Liam. Req: 401-17; standing rules 2 and 4. It shows up again in Thursday's export, and it gives better material for cols 3–5.
  - Row 2 → `Without shared style rules, pages made by different people would look inconsistent, and that looks unprofessional to institutional funders.`
  - Row 9 → `One generic form would mix donors, universities, and businesses together, and a small staff would have to sort vague messages by hand.`
  - Row 27 → `Turning field entries into a donor update by hand would take hours, and copy-paste can put wrong totals in front of donors.`
  - Row 4 → `Institutional funders want to see real leaders, legal standing, and trusted partners before backing a nonprofit that only started in 2025.`
  - Row 11 → `NGOs and donors are more likely to reach out when they can see a real person's name, not just a general inbox.`
  - Row 29 → `Building everything means more to maintain after we leave, but buying tools can mean monthly fees for features SR&C doesn't need. SR&C needs a side-by-side to choose.`
  - Row 24 → `If even one WASH or school entry gets lost or counted twice, staff stop trusting the app and go back to paper and Messenger.`
- [ ] **Tuesday planning, before Tuesday's screenshot: fix the order.** Owner: Spencer. Req: direction memo, Tue priorities.
  - Drag `Set up the Express repo + database connection` above `Set up the VPC, RDS, and Secrets Manager`.
  - Drag `SQL script to create + fill the database` above the workbook, or agree the schema as a team first thing.
- [ ] **Put the Sprint Goal on the day-start cards.** Owner: Liam (Tue), Spencer (Wed, Thu). Req: 401-46, 401-58, 401-75.
  - `Screenshot Tuesday's sprint before starting` → `Write Tuesday's sprint goal + screenshot the sprint before starting`
  - Do the same for the Wednesday and Thursday cards, and swap the Sprint Goal line in the Trello description each morning.
- [ ] **Give Liam the Wednesday export.** Owner: Spencer. Req: 401-03, 401-71 (the PO exports).
  - `User test, list 5 changes, export Wednesday's PNG` | James | 3 → `User test + list 5 changes` | James | 3
  - Add `Export Wednesday's PNG` | Liam | 1 | IS 401
- [ ] **Pull the AI disclosure out of Parker's card.** Owner: Spencer. Req: AI-03 to AI-06, 403-08, 403-12, 403-13; direction memo decision 11.
  - `Comment code, QA, zip the repo, AI disclosure` | Parker | 3 → `Comment code, security + bad-input check, zip the repo` | Parker | 2
  - Add `Write the AI disclosure statement` | Liam | 2 | IS 401
- [ ] **Split the 8-pt offline form** so Wednesday's working-page proof doesn't wait on sync. Owner: James and Spencer. Req: 401-65 to 401-67, 401-12.
  - `Field entry form that saves to the database` | James | 3 | IS 403 (first on Wednesday)
  - `Make the field form work offline (photos + sync)` | James | 5 | IS 403
- [ ] **Split the two Thursday cards that mix a Must with a first-to-cut item.** Owner: Spencer. Req: 401-12, 401-79. Cut cards go back to Product Backlog, not Done.
  - `Make the 5 user-test fixes` | Spencer | 3, `Audit log` | Spencer | 2, `CMS editor (first to cut)` | Spencer | 3
  - `AI inquiry sorting + override log` | James | 3, `AI draft replies + donor updates (cut if behind)` | James | 3
- [ ] **Name the inquiry form on a card.** Owner: Liam. Req: 402-11.
  - `Public site pages (home, pillars, businesses, contact)` → `Public site pages (home, pillars, businesses, contact + inquiry form)`
- [ ] **Even out Tuesday.** Owner: Spencer. Req: 401-54, 401-55. Parker has 14 pts and James has 8.
  - Split `Architecture + data flow diagrams` into `System architecture diagram` | Parker | 2 and `Data flow diagram` | James | 2.
- [ ] **Agree one answer for "why is the donor persona an individual and not World Vision?"** Owner: Liam. Req: PRES-05, PRES-09, 401-26.
  - "Sela is the outside supporter SR&C doesn't have yet. She asks the same thing World Vision asks: show me real numbers and answer me. The same approved field entries answer both."
  - Also send Devin the question list (direction memo decision 12), since the journey still says "to confirm with SR&C".

## Nice to have

- [ ] Persona justification, last sentence, to get World Vision into it (401-26). Owner: James.
  - `One pipeline (field entry, review, live site) serves both, starting with the WASH and education work that is 90% of today's funding.` → `One pipeline (field entry, review, live site) serves both, and partners like World Vision are asking for the same proof. It starts with the WASH and education work that gets 90% of today's funding.`
- [ ] A second quote on each persona, since the field is "Quotes" (401-25). Owner: James.
  - Sela: `"If I send a message and nobody answers, I just give somewhere else."`
  - Samuel: `"I took the photos. I just can't send them till I get back to church."`
- [ ] Move the four core Musts to the top of the column, wording unchanged: Field PWA, airplane test, review queue, live stats. Owner: Parker. No rubric points; it helps a judge skimming (PRES-05).
- [ ] Journey step 11 emotion: `😩 Overwhelmed` → `😕 Unsure`. He's waiting; the office is the one overwhelmed (401-28). Owner: Spencer.
- [ ] Journey step 2 pain: `cheap Android battery drains fast with only ~17% grid power.` → `phone battery runs low and few homes have power to charge it (only ~17% have electricity).` (401-28). Owner: Spencer.
- [ ] Journey note: `Assumed from kickoff; to confirm with SR&C.` → `Journey, pain points and 5 Whys are assumed from kickoff; to confirm with SR&C.` (standing rule 2). Owner: Spencer.
- [ ] Matrix row 16 → `A small staff can't dig real partner messages out of spam, and the same donor writing twice shouldn't show up as two people.` (401-17). Owner: Liam.
- [ ] Move `Pitch deck + demo script` to Thursday morning or keep Wednesday as outline only. Liam has 16 pts on Wednesday. Team's call, since the direction memo says deck draft Wednesday.

## What's already strong

- Every Monday text field is filled, the team block reads 4-07, and one thread runs from Samuel's journey through the pains, 5 Whys, OKR and Product Goal.
- The matrix covers the whole wishlist in 35 rows, col 2 states problems and not features, and row 5 uses the 90% the right way.
- The journey has 13 steps, names Samuel, puts asking permission before the camera, and admits what's assumed.
- Trello is screenshot-ready: 48 cards, all pointed 1–8, one owner each, all four classes on one board, and every day already clears 8+ cards.
- Card titles sound like us, and the week's points are balanced (Parker 42, Spencer 41, Liam 39, James 35).

## How to re-grade

After a round of fixes, refresh `docs/archive/grading/FIGJAM_SNAPSHOT.md` and `docs/archive/grading/TRELLO_SNAPSHOT.md` from the live board and Trello, including whether the link, both screenshots, wireframes and the burndown sprint now exist. Then rerun the grading workflow. Tick the boxes above as things land, move anything missed tonight into "this week" with the points it cost, and update the three scores and the timestamp in the title.