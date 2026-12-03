# Big-Picture Direction — Team 4-07 (Fable oversight, Mon Nov 30)

> **Update (Mon Nov 30, evening):** Parker decided the short name is **SRCA** from now on (it matches the client's written brief). This overrides decision 3 and the "SR&C" naming below. Older text keeps SR&C as a historical record.

## TL;DR (3 bullets max)

- **GO WITH CHANGES.** The pending board content is complete for Monday, and all three reviewers approve with changes. The edits below are wording swaps and three MoSCoW moves, about 20 minutes of work. I did not open the live board; persona points rest on the board facts given.
- **Trello first, board second.** The backlog and burndown screenshots are the only Monday items that cannot be recreated (`rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md`, trap 1). Spencer pastes cards and both screenshots are taken before the board write. Liam submits PNG + Figma link + Trello link by 11:30 PM.
- **The week is won or lost on one spine, deployed early.** Field entry, then review queue, then live number and map pin, on AWS with login. Get a hello-world deploy up Tuesday, the spine online Wednesday 2 PM, and stop building Thursday noon.

## Board ruling — verdict (GO / GO WITH CHANGES / HOLD) and the exact, minimal list of changes to board_content.json before writing (quote the text to change and the replacement)

**Verdict: GO WITH CHANGES.** Apply these to `/private/tmp/claude-501/-Users-parkermorris-Documents-Personal-INTEX/daa4b944-1304-42e1-afba-67eabc28126f/scratchpad/figjam/board_content.json`, then write.

**0. Name (global).** Find-replace `SRCA` with `SR&C` in `matrix` and `moscow`. The client deck uses SR&C (`context/PRESENTATION_DECKS_DIGEST.md`); the written brief uses SRCA. Either is defensible, but the board must use one (see decision 3).

**1. Matrix — invented or overstated facts** (`00_DIRECTOR_BRIEF.md` bans invented facts)

| Row | Change | To |
|---|---|---|
| 7 | "after 600+ failed microloans" | "after 600+ microloans that mostly failed" (`context/INTEX_MASTER_SUMMARY.md` line 53) |
| 8 | "Foundations and NGOs reject charities that can't prove spending discipline (90% WASH/education) and clear governance." | "Foundations and NGOs won't fund a charity that can't show where the money goes and who governs it." |
| 13 | "Partner leads get buried in personal email inboxes, causing SRCA to lose warm funders like World Vision." | "With no shared tracker, partner leads sit in personal inboxes, and warm interest from groups like World Vision could go cold." |
| 15 | "Small US and Honiara teams get busy and forget to reply, letting high-trust partner interest go cold." | "With a small US and Honiara team, a new inquiry can slip by with no reminder, and partner interest goes cold." |
| 25 | "Small staff spends hours reading inquiries manually and risks missing urgent NGO leads like World Vision." | "Once the site is live, a small staff would read and sort every inquiry by hand and could miss an urgent NGO lead." |

- Row 8: the 90% is where Orchard Charities' money goes by program (`context/KICKOFF_NOTES_AND_TRANSCRIPT.md` Part 2, 04:25–07:12), not an efficiency ratio. Row 5 already uses it correctly.
- Row 13: World Vision is a prospect asking for a website (`context/INTEX_MASTER_SUMMARY.md` line 45). No source says SR&C lost them.
- Row 25: SR&C has no site or inquiry form today.

**2. Journey — make it Samuel Ini's, and put consent before the camera**

- Title the table "Journey: Samuel Ini (Persona 2), one WASH job day" (`rubric/R1_is401.md` 401-27 wants the persona named).
- Row 2: "Travel to a Honiara home to inspect a newly built WASH station." becomes "Travel with the crew to a Honiara home to finish a newly built WASH station."
- Row 3: "Check finished water tank, toilet, shower, and sink; count people served." becomes "Finish and check the water tank, toilet, shower, and sink; count people served."
- Move the consent row (now row 6) up to row 4, before the photo row.
  - Task: "Ask the family's permission before taking any photos, especially when children are present."
  - Pain: "No consent log; photos sit loose in the gallery with raw GPS tags." becomes "No consent log; a spoken yes is never tied to the photos he takes next."
- Photo row pain: "cannot attach GPS, date, or consent" becomes "no way to tie each photo to the station, date, or consent".
- Row 11 task: "Office staff manually re-type Messenger notes and receipts into tracking sheets." becomes "Wait while office staff piece together his Messenger notes and receipt photos by hand." The source draft tagged this `[VERIFY]` (`figjam/03_journey_map_5whys.md` line 25); the JSON dropped the tag.
- Row 11 pain: "Re-typing creates duplicates" becomes "Hand-copying creates duplicates".
- Row 12: "Leadership compiles WASH proof for the Church and partners like World Vision." becomes "Hear that leadership is still compiling WASH proof for the Church and partners like World Vision."

**3. Pain #3 and 5 Whys — unverified process, missing education half**

- `pains[2]`: "Paper notes and Messenger chats get re-typed by hand, causing missing receipts, duplicate records, and consent gaps." becomes "Paper notes and Messenger chats must be pieced together by hand, causing missing WASH and school-fee receipts, duplicate records, and consent gaps."
- `whys` last line: after "syncs itself when signal returns" replace the full stop with "; the same simple form covers school-fee receipts." Corey's own example starts with registering children for school (`context/KICKOFF_NOTES_AND_TRANSCRIPT.md` Part 2).

**4. OKR and Product Goal — tie back to Sela, stop quoting Devin**

- `okr.Just`: "Devin needs credibility to win partners like World Vision beyond family funding." becomes "SR&C needs credibility with donors like Sela and partners like World Vision, who keep asking for a website, to grow beyond family funding."
- `pg`: "wins institutional partners like World Vision" becomes "wins donors and partners like World Vision".

**5. MoSCoW — three moves, two softenings**

- Move from Must to Should, same wording: "• [Client] Lightweight CMS editor so non-dev staff edit public pages, business profiles, and stories without touching code."
- Move from Must to Should and retag: "• [Client] Wi-Fi-only sync toggle + payload size display…" becomes "• [Nice-to-have] Wi-Fi-only sync toggle + payload size display…". It is a team idea from `context/SOLOMON_ISLANDS_RESEARCH.md` line 19, not in the wishlist. This overrules the director's earlier promotion (`FIGJAM_GAME_PLAN.md` §5).
- "resumable background photo sync, and offline edit conflict UI (no silent overwrites)" becomes "auto-retry sync on reconnect, and offline edit conflict flags (no silent overwrites)".
- "justified AWS Region (ap-southeast-2 Sydney)" becomes "justified AWS Region (planned: ap-southeast-2 Sydney)".
- "custom DNS (is404.net)" becomes "custom DNS (is404.net subdomain or own domain)". Both region and DNS are still `[VERIFY]` in `rubric/R4_is404.md` §4.

**6. Cards — only what must be right in tonight's screenshot**

- "Fix FigJam team # (4-17→4-07) & copy Trello template" becomes "Copy Trello template & set up FigJam team box".
- "Build Solomon Islands Impact Map (Map API + 10 provinces)" becomes "…(Map API + 9 provinces + Honiara)" (`context/SOLOMON_ISLANDS_RESEARCH.md` §8).
- Add three cards:
  - `["Deploy hello-world + DB write to Beanstalk on custom HTTPS domain","404","3","Parker","Tue"]`
  - `["Build pitch deck + demo script","401","3","Liam","Wed"]`
  - `["Rehearse demo + cross-layer Q&A drill","401","2","Spencer","Thu"]`
- Set the persona card owner to whoever built the live personas.
- `sg` goes in Trello only. Monday's Trello box has no Sprint Goal field (`figjam/FIGJAM_BOARD_GUIDE.md` §B.7).

**7. Live-board edits by humans (not in the JSON, about 3 minutes)**

- Heading: "Sela Monlux (fictional) - A donor". Add "(fictional)" to Samuel Ini.
- Sela: "gives ~$500/mo to charities through her business; wants to back SR&C". SR&C is family-funded with no site or donor channel today.
- Samuel: "from Malaita, now lives near Honiara". Malaita is a separate province (`context/SOLOMON_ISLANDS_RESEARCH.md` §8).
- Replace the justification with: "Samuel does the work: his water-tank crew job is 'a job first, then a business' in action, and his offline entries are the proof. Sela stands for the outside donors and business owners SR&C needs beyond family funding: she backs what she can see in real numbers and gets a reply from. One pipeline (field entry, review, live site) serves both, starting with the WASH and education work that is 90% of today's funding."
- Add one small note under the journey: "Assumed from kickoff; to confirm with SR&C."
- Confirm six stickies + adult AI photo on both personas (401-18 to 401-25).

**Reviewer disagreements, resolved**

- **Must column:** the feasibility reviewer wanted demotions, the client reviewer wanted stars, the rubric reviewer wanted it left alone. Ruling: demote the two items above, no stars. AI triage stays Must because the client set a 30-inquiry acceptance test, but it is first on the cut list.
- **Backlog re-sequencing tonight:** only the renames and three adds. The rest happens at Tuesday planning, before Tuesday's screenshot.
- **Freeze time (noon vs 6 PM):** features freeze Thursday noon, bug fixes until 6 PM, submissions by 9 PM.

## The story we tell all week (the one-paragraph thesis, reconciled with the team's donor + worker personas)

Corey's family gives $1M–$2M a year through Orchard Charities, and 90% of it goes to WASH stations and school fees. That work is real, but it is "really hard" to track today, and partners like World Vision keep asking for a website SR&C does not have. Samuel Ini is the work: his water-tank crew job is "a job first, then a business" in action, and what he records on a cheap Android with no signal is the proof. Sela Monlux is the audience: a shave-ice owner who would back SR&C's café and shave-ice pilot, but only when she sees real numbers and gets a reply. One pipeline serves both: Samuel logs it offline, staff approve it with consent, and the public site and map update from approved entries, with nothing hardcoded. WASH and education come first because that is where the money goes today. Job creation is where it is heading, and Samuel's own job is the first evidence. The simpler we make it, the better.

## Top 5 risks to the grade and how we neutralize each (owner + by when)

1. **Irreversible before-work screenshots** (IS 401 criterion 1, weight 15). Spencer pastes cards and takes burndown; Liam takes backlog. **Tonight, before the board write.** Tue–Thu: nobody clocks in until Spencer confirms the morning screenshot. Confirm both links open without a login wall.
2. **Parker is the single point of failure, and the first deploy is planned for the day it is due.**
   - Parker stands up VPC, RDS, Beanstalk in 2 AZs, cert, DNS and redirect with a hello-world app **by Tuesday midnight**.
   - Fallback: buy a domain if `is404.net` cannot do it **by Tuesday 6 PM**. This is explicitly allowed (`context/KICKOFF_NOTES_AND_TRANSCRIPT.md` Part 2, 00:00–01:30).
   - Spencer becomes second AWS admin and shadows one deploy **Tuesday**.
   - Liam takes the QA, zip and AI Disclosure card.
3. **The demo centerpiece is first tested end to end on Thursday, and James owns all of it plus AI.** This is 20 of 100 presentation points.
   - Spine works online, deployed, **by Wednesday 2 PM** (all four).
   - James runs the first airplane-mode pass on a real cheap Android **Wednesday night**.
   - AI triage moves to Spencer **Thursday morning**, in the slot freed by demoting the CMS editor.
4. **Thursday is planned as a build day, with faculty probing overnight.**
   - Freeze **Thursday noon**.
   - Spencer seeds approved entries, so Home numbers are live queries (trap 8), and creates grader accounts for all three roles with a documented MFA method, **by Wednesday night**.
   - Parker asks #intex how faculty want credentials **Tuesday morning**.
   - Whole team probes the site as faculty would **Thursday 9 PM**.
5. **Presentation is 20% of the grade and had no backlog time.**
   - Liam drafts deck and demo script **Wednesday**.
   - Ten-minute "show your layer" at each standup (Spencer runs).
   - James records a backup video of the airplane demo **Thursday evening**.
   - Each person demos someone else's layer once **by Friday 11 AM**.

## Scope calls (keep / cut / defer), with one-line reasons

**Keep — never cut**
- Offline field entry + 10-entry airplane test: Corey's stated priority and the largest demo criterion.
- Review queue with consent: gates every public number and photo.
- Live DB stats with as-of dates + Impact Map: faculty will add an entry and refresh.
- Login, MFA, three roles: IS 403 criterion 4 (weight 12).
- Every IS 404 PDF item: it is all documentation of work already done.
- Inquiry form + lite CRM with 5-day flag: this answers Sela's "black hole" and is plain CRUD.
- A school-fee entry type in the same field form: Corey's example begins there.

**Keep, thin**
- AI triage: one LLM call, an override log and the 30-inquiry test.
- Conflict handling: the server keeps both versions and flags them in the review queue; no fancy UI.
- About and Accountability pages: clearly marked placeholders until Devin supplies legal status, board and documents.
- Businesses page: a profile page fed by field entries. Do not promise SR&C accepts sponsorship; no source says it does.

**Defer unless ahead Wednesday night** (cut in this order)
1. AI draft replies and donor updates.
2. CMS editor and versioning.
3. Real email sending (log it; document SES in Build vs Buy).
4. Conflict UI polish.
5. University page (static).
6. Dark mode and Open Graph cards.

**Cut**
- Native apps, payments, grant engine, full Pijin translation: already in Won't, with good reasons.
- The "<300 KB first load" promise in `GAME_PLAN.md`: use only the client's <1 MB and <5 s.

## Day-by-day priorities Tue–Fri (3–5 bullets per day, owners named)

**Tue Dec 1 — design, schema, infrastructure**
- Spencer: morning screenshot. Then a 45-minute whole-team schema session at 9 AM, `schema.sql` committed by noon, Excel 3NF and ERD from it in the afternoon. These are done once, well (trap 6).
- Parker: push the repo scaffold first so three people are unblocked. Then the full AWS chain with hello-world on custom HTTPS, with the VPC written as CloudFormation so the extra credit is free.
- Liam: three AI design options and pick; choose the five pages that match the five wireframes; book Wednesday's outside tester.
- James: PWA shell and offline outbox; guardrails and the 30-inquiry dataset.
- Spencer + Liam: re-sequence the backlog before the screenshot. Add cards for About, Accountability, Get Involved form, dashboard metric, seed data + grader accounts, AI Disclosure and KR measurement.

**Wed Dec 2 — the spine, deployed**
- All: spine online by 2 PM. This is also the IS 401 working-page proof (criterion 7).
- James: offline outbox onto the spine; airplane pass on a real phone tonight.
- Spencer: review queue, CRM, seed data, grader accounts.
- Liam: public pages, map, 5-page review, user test at about 5 PM, deck draft.
- Parker: login, cookies, MFA, roles; capture URL + UI + DB row for FigJam.

**Thu Dec 3 — prove it, document it, submit**
- Morning: James adds photos and runs the 10-entry test; Spencer does AI triage and the 30-inquiry test; Parker does PR merge and tested restore.
- Noon: feature freeze. Anything not working goes on the scope-cuts list, honestly.
- Afternoon: Parker IS 404 PDF; Spencer 402 files and Build vs Buy; Liam Thursday FigJam and AI Disclosure.
- 6 PM: last bug fix. 9 PM: everything submitted. Then hostile-input pass and backup demo video.

**Fri Dec 4 — present**
- All: two full rehearsals with the airplane demo. Demo order: WASH entry offline, school-fee receipt, approve, Home number and map change, then Sela's inquiry.
- All: cross-layer Q&A drill; say "we assumed" for anything unconfirmed.
- Liam: recheck room and time; lunch at 11:30 AM; business professional.
- Each person: peer evaluation by 11:59 PM.

## Decisions only the humans can make (numbered, each answerable in one line)

1. Does the teammate who wrote the personas approve the new justification text? (My default: yes.)
2. Is "Monlux" a real person's surname anyone on the team knows? If so, change it.
3. One name on the board: SR&C or SRCA? (Default: SR&C.)
4. Is Sela a prospective supporter rather than a current SR&C donor? (Default: prospective.)
5. Who is the second AWS admin and deployer? (Default: Spencer.)
6. Will the team buy a domain (about $12) if `is404.net` is not working by Tuesday 6 PM?
7. Is `ap-southeast-2` allowed on the AWS account in use? If not, a US region with a written latency trade-off.
8. Does AI triage move from James to Spencer, with drafts and donor updates formally deferred? (Default: yes.)
9. Does the team accept the Thursday noon freeze and 9 PM submission target as rules?
10. Who is Wednesday's outside tester?
11. Who owns the AI Disclosure Statement? (Default: Liam.)
12. Will someone send Devin the short question list before Friday? It covers how field reports reach the office today, whether one worker does both WASH and school registration, legal status, board and named contact, and whether SR&C wants outside business sponsors.

## Standing rules for the director (Opus) and workers (Neon) going forward

1. **One thesis, one line.** "Samuel's job is the job-creation pillar; his entries are the proof; Sela and World Vision are who needs to see it." Every section, slide and answer traces to it.
2. **No invented client facts.** Anything about how SR&C works today that is not in `docs/` is written as "would" or "could", or marked `[VERIFY]`. The director never strips a `[VERIFY]` tag without a source.
3. **No motives attributed to Corey, Janis or Devin by name** unless it is in the kickoff notes. Say "SR&C needs".
4. **Aim frustration at the tools, never the staff.** They are "very hardworking and eager to learn" (`context/KICKOFF_NOTES_AND_TRANSCRIPT.md`, 04:56–19:50).
5. **The 90% figure describes where the money goes.** Never use it as an efficiency or overhead claim.
6. **Tag honestly.** `[Client]` only for wishlist items; team ideas are `[Nice-to-have]`.
7. **Preserve Neon's voice.** The director edits for fact, consistency and length (stickies about 25 words), not for style.
8. **The live personas are the team's.** Sela Monlux and Samuel Ini are used everywhere; Samuel Talo and Claire Bennett appear nowhere.
9. **No agent writes to FigJam, Trello or git without a human saying so.** Screenshots and submissions are human acts.
10. **Report what was measured.** KR time targets are post-launch targets; this week's evidence is the airplane test, a timed entry and the 5-day flag on seeded data.
11. **Simplicity is a deliverable.** Any proposal that adds a screen, a field or a setting to the field app must say what it removes.