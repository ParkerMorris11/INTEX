# Strategy: how Team 4-07 finishes first of 43

Written **Tue Dec 1, 2026, 9:00 AM MT** by the strategy director. Based on every Markdown file in this repo (about 150 files), plus a read-only check of GitHub and the live site. Client: SR&C (Solomon Rise & Care), site **srca.life**. Docs written before Monday 11:45 PM say "SRCA"; the brand name is SR&C, and `srca` is only for the domain and code. Revised 9:40 AM after an independent ChatGPT Sol review; its fixes are folded in.

## TL;DR

- **We are not live, and that is the whole game today.** At 8:40 AM, https://srca.life showed the AWS sample page, `main` had one commit, and all 9 pull requests were open. About half of the grade's evidence needs our app on that domain.
- **The work is mostly built; it is not yet proven or handed in.** 289 requirements: 30 done, 169 partial, 90 missing. Most "partial" items work on a laptop and need a live check, a screenshot or a file.
- **Points sit in five equal slices (20% each).** The cheapest points left are: deploy, the IS 404 PDF, the IS 402 files that already exist, and a rehearsed 20-minute demo. The most expensive are new features.
- **Process is our biggest risk, not code.** Three review layers before any merge, several AI threads writing to the same branch, and a team dashboard that scores nothing.
- **Cut hard.** No new screens, no new plans, no more brand or design rounds, no video layer, no university scoring, no AI wording features. See [section 6](#6-what-to-cut).

### Where we stand (checked Tue 8:40 AM MT)

| Check | Result |
|---|---|
| https://srca.life | Loads over HTTPS, but shows the **AWS Elastic Beanstalk sample page**, not our app |
| http://srca.life | Returns 200. **No redirect to HTTPS yet** |
| GitHub `main` | 1 commit (the initial commit). **PRs #1–#9 are all open** |
| Tests | 60 of 60 pass on the Neon test database (command center, Tue 8:15 AM) |
| Requirements (`docs/requirements.json`, 8:35 AM) | 289 total: **30 done, 169 partial, 90 missing** |
| Tonight's IS 401 PNG | The 3 design options, ERD image, architecture and data-flow diagrams **do not exist yet** in the form the board asks for |
| Presentation | About 5%: a run of show is written, but there is no deck and no rehearsal |

---

## 1. What wins

### 1.1 How we are graded

Five slices, 20% each. The per-item weights below come from **our own self-grading rubric** (`docs/rubric/`). No official per-item points are in this repo. The only official number is the +1 extra credit in IS 404. If an official rubric is posted on the portal, it replaces these weights.

| Slice | Who grades it | What they look at | Heaviest items (our weights, out of 100) |
|---|---|---|---|
| **IS 401** Project management and design | Dr. Cutler | Four nightly FigJam PNGs, the Trello board and its history, hours checked against Trello and Git | Trello and Scrum discipline 15 · Problem/Solution Matrix 12 · personas and journey 12 · Tuesday designs and 3 diagrams 12 · Wednesday review and user test 10 · Wednesday deployed page 10 · Thursday retro, self-evaluation, hours 10 |
| **IS 402** Database | Prof. Hilton | Excel workbook, ERD, SQL script, and the app using SQL | 3NF workbook 20 · ERD 15 · SQL script 15 · app CRUD 15 · surrogate-keys tab 10 · data discovery 10 · integrity 10 |
| **IS 403** Programming, plus the client feature list | Prof. Anderson | Zipped code and the **live site, tested overnight Thursday** | Offline field app 14 · public site with live numbers 12 · login, MFA, roles 12 · admin metric, CRUD, CRM 12 · site editor, review queue, consent 10 · stack, comments, zip 10 · map 8 · AI 8 |
| **IS 404** Infrastructure | IS 404 faculty | One PDF and the live AWS setup | VPC 15 · Beanstalk across 2 zones 15 · database and Secrets Manager 15 · handoff docs 15 · domain, HTTPS, redirect 12 · least privilege 10 · cost range 8 · +1 for CloudFormation |
| **Presentation** | Industry judges from KPMG | 20 minutes of pitch and demo, 5 minutes of questions | Admin and offline field demo 20 · story and scope reasons 15 · public site demo 15 · handoff and architecture 15 · every teammate answers on every layer 15 · costs and honest status 10 |

Also required: the **AI disclosure statement** (Thu 11:59 PM) and **peer evaluations** (Fri 11:59 PM, each person). The Monday service project is done and is not part of the grade.

### 1.2 Where the points actually are

**High return (do these first):**
- **One deploy** unlocks nearly all of IS 404, the IS 401 Wednesday working page, every IS 403 line that faculty test on the live site, and the demo.
- **Three files that already exist** (workbook, ERD, SQL script) are 60 of IS 402's 100. They need a human review, not a rebuild. Prof. Hilton said out loud that we do not redo them as the schema changes.
- **One PDF** is the IS 404 grade. Most of it is screenshots and pasted output taken while the site is healthy.
- **One demo loop** (phone in airplane mode → approve → public number changes → consent withdrawn) is the biggest presentation line and the biggest IS 403 line.
- **Evidence that cannot be recreated:** the before-work Trello screenshots each morning, each night's PNG, live Trello clock-ins, and Wednesday's live page with its database row.

**Low return (looks like progress, scores little):**
- More logo, header, gallery or brand-guide rounds.
- A video or animation layer for donors.
- The team dashboard and its hosting.
- New admin screens beyond what proves CRUD.
- AI wording features. AI is 8 points in total, and rules plus honest documentation already cover most of it.
- More plan, review or research documents.

### 1.3 What "first of 43" takes in practice

1. **No zeros.** Every upload slot filled, on time, with the right file. A missed PNG or an unknown upload slot costs more than any feature earns.
2. **A live site that survives Thursday night.** Faculty will try logged-out admin pages, viewer edits, duplicate emails, bad input and consent withdrawal. Graders must be able to get past MFA.
3. **One loop that works on a real phone**, in front of judges, with a backup video.
4. **Four people who can each explain any layer.** Judges are told to check that teams understand what AI helped build.
5. **An honest status slide** that matches what faculty found overnight.

Most teams will show typed-in statistics and no real offline mode. Our edge is that every public number traces back to an approved field entry, and that we chose restraint where it saves SR&C money.

---

## 2. Core product logic and story for SR&C

### 2.1 The thesis

> **Every number has a receipt.** Field staff record a school-fee receipt or a finished water station on a cheap phone with no signal. Office staff approve it with consent. Every number a donor or partner sees on srca.life comes from those approved entries.

At kickoff, Corey said tracking this work is "really important and really hard for them today" and asked for "the simpler you can make it, the better." Most of today's funding goes to water stations and school fees, so that is what the product proves first. Job creation is where SR&C is heading.

### 2.2 Who it is for

| Who | What they need | The one action we want | Honest state for Thursday |
|---|---|---|---|
| **Donors** (mostly individuals in the US) | Real numbers and proof the help happened | Send a donor inquiry. "Give" opens the donor form; there are no online payments | Form and CRM work locally |
| **Institutional funders and NGOs** | Numbers with "as of" dates, how we count, governance, a named contact | Send a funder inquiry | Numbers are live from the database. Governance pages wait on SR&C content |
| **Universities** | Open problems for student teams | Send a university inquiry | Inquiry path only. Scoring and milestones are Phase 2 |
| **Businesses and partners** | Profiles of SR&C's pilot businesses | Send a business inquiry | Pilots shown as "Pilot (planning)", with no invented dates or revenue |
| **Volunteers and mentors** | A way to raise a hand | Send a volunteer inquiry | An inquiry type only. SR&C has not defined a program |
| **Field staff** (about a 7th-grade reading level, cheap Android, patchy signal) | Record a visit, receipt or water station in under 2 minutes, offline | Submit an entry with photo and consent | Built and tested by script. **Never yet run on a real phone against the live site** |
| **Local core team** (editors in Honiara) | Check consent, approve or return entries | Approve an entry | Review queue works locally |
| **US board and admins** | See inquiries, assign owners, export, manage staff | Work the CRM | Works locally: statuses, notes, 5-day flag, admin-only CSV, audit log |

### 2.3 The through-line: inquiry → field work → impact evidence

1. **Inquiry.** A donor or funder asks through Get Involved. They become one contact per email. Rules suggest type, pillar and owner. No reply in 5 business days raises a flag.
2. **Field work.** Samuel (our field persona) records the work offline. The phone keeps it and sends it once when signal returns. Sending twice never makes a duplicate.
3. **Review.** An editor checks consent and approves. The approval is written to the audit log.
4. **Evidence.** Home numbers and map pins are live queries on approved entries, each with an "as of" date. Withdrawing consent removes the photo at once.
5. **Back to the person who asked.** Staff answer the inquiry with a fact sheet built from the same approved entries. The question "show me proof" is answered by the system, not by a typed-in page.

### 2.4 The story for judges and the client (20 minutes, phone first)

| Minutes | Speaker | Beat |
|---|---|---|
| 0–3 | Liam | "This phone is in airplane mode. So is most of the Solomon Islands." The problem, Samuel and Sela, and what Corey asked for |
| 3–8 | James | Two offline entries on a real Android: a school-fee receipt and a water station. Reconnect and they sync |
| 8–11 | Spencer | Approve as editor. **The Home number goes up by one.** Trace it back to the entry. Withdraw consent and the photo link stops working. A viewer is blocked |
| 11–13 | Liam, Spencer | The donor's side: inquiry → CRM, rules sorting, 5-day flag, admin-only export, audit log |
| 13–16 | Parker | Handoff: Sydney region and why, data flow, monthly cost range, what SR&C would own |
| 16–19 | Liam, Spencer | What we changed from the wishlist and why. What is finished, what is not, known issues |
| 19–20 | Liam | Close on the thesis |

Target 18:30. Hard stop at 20:00. Every person rehearses a part they did not build.

### 2.5 Keep it honest

| Say | Do not say |
|---|---|
| "The AI switch is built and **off by default**. Rules sort every inquiry for $0, and so far only the rules have been measured." | Any AI accuracy claim beyond what we measured. So far: rules only, 30 made-up inquiries, 19 of 30 right on all four fields. The AI model has not been run |
| "110 local staff" (SR&C program data, Nov 2026) | "115", or both numbers |
| "Set up to transfer to SR&C" | "SR&C owns the accounts" (not true yet) |
| "Email sending is logged, not sent, until SR&C's sender is approved" | "Auto-replies are live" |
| "About and Accountability are waiting on SR&C's content" | Any invented board member, date, revenue or story |
| "Partners such as World Vision are asking for a website" | "World Vision is a partner" |
| "The database runs in one zone with daily backups" | "Multi-AZ database" |
| "We added a fourth, submit-only role for field staff, and here is why" | "PWA instead of native app" as a requirement change (the brief asked for a PWA) |

Funding figures said at kickoff can be said in the room. They stay off the public site. Photos stay off public pages until consent is recorded in the system. Local adult staff are the heroes; no child is a hero image.

---

## 3. Biggest risks

Ranked by how many points each can cost.

| # | Risk | Why it costs | Mitigation |
|---|---|---|---|
| 1 | **Our app is not on srca.life.** | Blocks IS 404, the Wednesday working page, overnight testing and the demo | Next step 1. Live by Tue 6 PM. Deploy the stack top as a trial while reviews run, because deploy bugs only show up on AWS |
| 2 | **PR stack never merges.** Nine PRs wait on a first review, an Opus re-review and a Codex review | `main` is empty, so there is no merged PR for IS 404 and no clean zip for IS 403 | One review pass on the stack top, fix serious findings only, merge by Tue 1 PM. Later findings become new small PRs. This changes the command center's review order, so **Parker approves it before any thread acts on it** |
| 3 | **AI threads collide.** Three builder threads share one folder and branch with the deploy thread. Three threads touch the public site. Migration `010` is already taken, but the D3 prompt tells its builder to start at `010` | Lost work, broken migrations, a broken deploy | One writer per branch. Parker names one public-site thread. Fix the prompts ([5.3](#53-fix-these-in-the-t3-prompts-before-launching-them)). No more than 3 builders |
| 4 | **Tonight's Tuesday PNG is thin.** The 3 designs × 3 screens with scores, the ERD image and both diagrams do not exist yet. The design card still says "on hold until the logo is picked", and the logo is picked | 12 points of IS 401, and it cannot be redone | Next step 7. Start the ERD and diagram threads now; they are documents and do not need the merge |
| 5 | **Evidence we cannot recreate.** Before-work screenshots, Trello clock-ins, the nightly upload. No file confirms Monday's PNG and links were submitted. Reviews counted 2 to 4 wireframes when 4 are needed | Dr. Cutler checks Trello history against the PNGs and Git | Liam confirms Monday's upload on the portal today. Screenshot the Tuesday sprint now and caption it with the real time. Never backdate |
| 6 | **The offline demo has never run on a real phone** against a live HTTPS site | It is the centerpiece: 20 of the presentation's 100 and 14 of IS 403's | Next step 6. First real run the hour we are live. Backup video. Laptop offline mode as a fallback |
| 7 | **Graders cannot get in, or we upload to the wrong place.** How graders pass MFA is unanswered. Where the ERD and SQL go is unanswered. Our weights are our own | A silent zero | Next step 2: three questions to faculty before noon |
| 8 | **Presentation at 5%** with three days left | 20% of the grade, and the part judges see | Next step 5. First ugly run-through Wed 9 PM, not Thursday night |
| 9 | **We cannot explain what was built.** Git shows two author names: the T3 agent (329 commits) and Parker (43). The workbook was AI-generated | Judges and faculty probe understanding. Hours are checked against Git. "Everyone is a developer" is a graded line | Each person merges their own domain work under their own account. A 30-minute walkthrough per layer Wed night. Honest AI disclosure |
| 10 | **Content and consent.** No client photo has consent recorded (41 photos, 15 with children, 9 marked do-not-use). The content email to Devin is still a draft. Some page copy is not backed by a source | A consent miss on a child is the worst possible finding. Invented facts cost trust with judges | Send the email today. Use photos without faces until consent is recorded. Label gaps "Waiting on SR&C" |
| 11 | **Security loose ends.** The AWS admin sign-in flagged in the command center still needs a new password and MFA. HTTP does not redirect. No restore has been tested. The saved Beanstalk config goes into a PDF | Faculty look for exactly these | Do that before anything else in AWS. Check the PDF for secrets. Restore test Thu 10 AM |
| 12 | **The repo is public.** Plans, self-grades and client document text are readable by anyone | Grader logins, the private IS 401 self-evaluation or client contact details could leak | Parker decides today ([5.2](#52-open-decisions)). Whatever the choice, those three things never go in the repo. Test the merged-PR link from a signed-out browser |
| 13 | **Stale documents steer work wrong.** The build board says 0% and has blank decisions. A prompt names a logo we dropped. Three font systems are in play | People and agents build the wrong thing | Follow the order in [4.3](#43-where-sources-disagree-and-which-to-follow) |
| 14 | **Too much scope on paper.** The layout docs describe about 49 screens, about 16 of them not built | Half-finished screens in front of faculty | Section 6. Polish the 12 demo screens only |
| 15 | **One person holds the keys.** Parker runs the agents, the merges and the PDF | One bad night stalls everything | Spencer deploys once himself today. James takes the zip checks, live testing and AI docs |

Do not tear down any AWS resource until grades are posted.

---

## 4. Gaps vs the rubric

Marks: ✅ done · 🟡 in flight · 🔴 missing. "Local" means it works on a laptop and in tests but is not proven on the live site.

### 4.1 Product gaps

**IS 401** (process is graded here; see 4.2 for the artifacts)

| Criterion | State | Gap |
|---|---|---|
| Trello and Scrum discipline (15) | 🟡 | Burndown capacity and board total disagreed (157 vs 176). Hours must come from live timers |
| Matrix (12) | 🟡 | Columns 1–2 on the board. Columns 3–5 due Thursday |
| Personas, journey, 5 Whys (12) | ✅ | On the board |
| MoSCoW, wireframes, OKR (10) | 🟡 | Confirm 4 hand-drawn wireframes are on the board, one per person |
| Tuesday designs and diagrams (12) | 🔴 | Nothing on the board yet |
| Wednesday review and user test (10) | 🔴 | No tester confirmed |
| Wednesday deployed page (10) | 🔴 | Blocked on the deploy |
| Thursday items (19) | 🔴 | Not started. Drafts can be prepared |

**IS 402**

| Criterion | State | Gap |
|---|---|---|
| Workbook to 3NF (20) and surrogate-keys tab (10) | 🟡 | File exists with the right tabs. **No human has reviewed its content.** Spencer must be able to explain each step |
| ERD (15) | 🟡 | Exists as text (`SRCA_ERD.dbml`). No image. Must match migrations 001–010 |
| SQL script (15) | 🟡 | Ran clean on PostgreSQL 16 and on Neon. Re-check after migration 010 |
| App CRUD with parameterized SQL (15) | 🟡 | Local. Not live |
| Integrity: dedupe, consent, review gate, audit (10) | 🟡 | Local, with tests |
| Data discovery (10) | 🟡 | The brief asks for extra contacts per CRM record; that table is missing |
| Least-privilege roles (5) | 🟡 | Script verified. Not applied on the live database until we deploy |

**IS 403 and the client feature list**

| Criterion | State | Gap |
|---|---|---|
| Stack, comments, zip (10) | 🟡 | No zip script. `main` is empty |
| Public site, brand, live numbers (12) | 🟡 | Numbers are live from the database. Brand kit is final but **not in the app** (text logo, old fonts). Some copy is unsourced |
| Map (8) | 🟡 | Leaflet and OpenStreetMap work. Needs a table version for accessibility |
| Login, cookies, MFA, roles (12) | 🟡 | Local, with tests. Grader login path unanswered |
| Admin metric, CRUD, CRM (12) | 🟡 | Mostly local. No audit-log page. No extra contacts |
| Site editor, review queue, consent (10) | 🟡 | Local. Guardian consent for a child's photo is tested locally and must be shown on the live site. Consent covers one person per photo. No story can go public (no story consent path). Confirm an editor can approve an entry |
| Offline field app (14) | 🟡 | Sync tested by script. No real-phone run. The pass marks are not yet proven: **10 entries with photos reach the review queue with none lost and none duplicated, first load under 1 MB, readable in under 5 seconds on slow 3G** |
| AI (8) | 🟡 | Rules sorting and a 30-inquiry test exist (rules only). No AI product document. The model has never been called |
| Accessibility and responsive (7) | 🟡 | 0 automated findings on 17 public pages, local. Admin pages untested. No Lighthouse run on the live site |
| Operations (7) | 🔴 | No restore test. No email records. Build-vs-buy, costs, admin guide and runbook exist only as notes inside reviews |

**IS 404**

| Criterion | State | Gap |
|---|---|---|
| Custom VPC, 2 zones (15) | 🟡 | Live. CloudShell output not captured |
| Region and zone reasons (5) | 🟡 | Sydney chosen. Write-up is in the draft |
| Beanstalk and saved config (15) | 🔴 | Environment runs the sample app. Config not captured |
| Domain, HTTPS, redirect (12) | 🟡 | Domain and HTTPS work. Redirect does not |
| Database and Secrets Manager (15) | 🟡 | Wired in code on the stack. Not proven live |
| Least privilege, roles and grants (10) | 🟡 | Scripts verified. Not applied live |
| Merged PR (5) | 🔴 | Nothing merged |
| Handoff documents (15) | 🟡 | Draft has an out-of-date status table and a placeholder diagram |
| Cost range (8) | 🟡 | About $55–100 a month in the draft. Needs the pricing-calculator check |
| CloudFormation (+1) | 🟡 | Template and stack exist. The two must be made to match, then validated |

**Presentation:** 🔴 no deck, no demo script, no rehearsal, no backup video, no question bank. A run of show and 12 likely judge questions are already written in `docs/MASTER_ACTION_PLAN.md` and `docs/neon-review/BRAND_PRESENTATION_REVIEW.md`.

### 4.2 Evidence and document gaps

These are graded as artifacts. Code alone earns nothing here.

| Due | Artifact | Owner | State |
|---|---|---|---|
| Now | Proof Monday's PNG and both links show as submitted | Liam | Unconfirmed in the repo |
| Tue 11:59 PM | Tuesday sprint screenshot and goal · 3 designs × 3 screens with scores and the pick · ERD image · architecture diagram · data-flow diagram | Liam, Spencer, Parker, James | 🔴 |
| Wed 11:59 PM | Burndown and backlog screenshots (before work) · 5-page review table · live URL, screen and database-row screenshots · named outside tester and 5 changes | Spencer, Liam, Parker, James | 🔴 |
| Thu 11:59 PM, IS 401 | Thursday sprint screenshot and goal (before work) · the **whole Matrix, columns 1–5**, in the PNG · wireframe vs final (5 rows) · cuts and additions · future plans and handoff note · stand-out plan · retro stickies · private self-evaluation · per person: hours, top 3 contributions, one blocker and how it was solved | Liam, Spencer, all | 🔴 |
| Thu, IS 402 | Reviewed workbook · ERD image · final `.sql` · confirmed upload slots | Spencer | 🟡 |
| Thu, IS 403 | **The finished live URL in its own portal slot** (the PDF and the PNG do not count for it) · zip from `main` (no `node_modules`, local database or `.env`) · docs folder inside it · recorded 10-entry airplane test · size and slow-3G numbers · Lighthouse on live · restore screenshot · 30-inquiry report · grader login note sent the way faculty ask | Parker, James, Spencer | 🔴 |
| Thu, IS 404 | PDF: live URL, saved config, CloudShell output, database screenshot with all 5 columns, merged PR link, handoff sections, cost range, region reasons | Parker, Spencer | 🔴 |
| Thu | AI disclosure statement | Liam | 🟡 living draft |
| Fri | Deck, demo script, backup video, question bank; peer evaluations by 11:59 PM | All | 🔴 |
| Any time | Brand kit zip for SR&C; logo and favicons in the app | Liam | 🟡 |

### 4.3 Where sources disagree, and which to follow

| Topic | The disagreement | Follow |
|---|---|---|
| Status | Build board says 0%. Requirements progress says 25% of 266. Command-center bars are from Monday | **`docs/requirements.json`** (289 items) for status. **`docs/COMMAND_CENTER.md`** for who and when |
| Frozen decisions | The build board's decision log is blank for photos, map and currency | **`docs/MASTER_ACTION_PLAN.md` D1–D20**, plus later decisions logged by Parker in the command center |
| Deployed or not | Some reviews talk as if the site is live | Not live. Verified this morning |
| Name | SRCA vs SR&C | **SR&C** in anything people read. `srca` in the domain, code and file names |
| Logo | "Many Hands", "Water Close to Home", "lock by Tuesday midday", ownership flags | **The people-and-hand mark in `brand-kit-v2`** is final. Ownership is settled |
| Fonts | App and kit use League Spartan headings | **Fraunces headings, Montserrat body.** League Spartan only inside the logo. System fonts in the field app |
| University board | The D3 prompt builds scoring and milestones. The master plan cuts it | **Cut the scoring and milestones.** Inquiry path only |
| AI | Older specs name other providers or "no paid AI" | **Bedrock, built, off.** Rules, templates and a $0 fact sheet always on |
| Owners | AWS: Parker vs Spencer. AI: Parker, Spencer or James. AI disclosure: James or Liam. Zip: James or Parker | **Spencer** drives the AWS console; Parker owns the code and is second deployer. **James** owns AI. **Liam** owns the AI disclosure. **Parker** owns the zip |
| Numbers | 450 vs 455 people. 110 vs 115 staff. Map rounding 1, 10 or 11 km | **105 stations · 450+ people · 977 children · 65 · 110 staff.** Homes rounded to about 11 km |
| AWS sizing | "2+ instances", Multi-AZ database | **Minimum 1, maximum 2** (the brief allows 1). Single-zone database; do not claim otherwise |
| Accessibility bar | Lighthouse 90 vs 95 | Aim for **95**. 90 is the floor |
| Airplane test date | Wed 2 PM vs Thursday before noon | First recorded run **Wednesday**. Repeat Thursday after the freeze |
| Domain | is404.net in an old plan | **srca.life** |

---

## 5. Top 10 next steps, ranked by points per hour

Times are Mountain Time. Team targets are earlier than the official deadlines on purpose. **The official cutoff for every class upload is Thu Dec 3, 11:59 PM.** The presentation is **Fri Dec 4, 3:00–3:45 PM, TNRB 1216** (re-check the room Friday morning).

Points in the "why" column are out of that slice's 100 on our own rubric. Several rows unlock the same points, so do not add them up. Steps 1 and 7 start at the same time this morning: the deploy is the biggest unlock, and tonight's FigJam evidence cannot be redone.

| # | Action | Why it scores | Owner | Deadline |
|---|---|---|---|---|
| 1 | **Put our app on srca.life.** One review pass on the stack top. Merge #2 → #9 in order. Deploy. Run the live smoke test (HTTPS, redirect, database up, MFA login). Then merge #1 into `main` and save its link | Unlocks IS 404 items worth 47 of 100 (Beanstalk 15, HTTPS 12, database 15, merged PR 5), the IS 401 working page (10), every IS 403 line tested live, and both live-demo lines of the presentation (35) | **Parker** (review, merge, code fixes) and **Spencer** (AWS console, deploy) | Review done **Tue noon**. Merged **Tue 1 PM**. Live **Tue 6 PM** (hard gate 11:59 PM). PR #1 merged the same night |
| 2 | **Send three questions to faculty and one email to the client.** Faculty: how do graders get past MFA; where do the ERD and `.sql` go, and is it one file or two; is there an official rubric. Client: the drafted content request to Devin, plus staff count, named contact, legal name, photo consent and the donor label on tank photos. Also confirm Monday's upload on the portal | 15 minutes that prevent a silent zero in IS 402 and a grader lock-out in IS 403, and unblock real content | **Parker** (faculty) · **Liam** (client email, portal check) | **Tue noon** |
| 3 | **IS 404 evidence and PDF.** Change the shared AWS password and turn on MFA first. Capture the saved config, CloudShell output and database screenshot while the site is healthy. Fill the handoff draft so nothing overclaims. Make the CloudFormation template match the live stack | The other 53 of IS 404's 100 (VPC proof, region reasons, least privilege, handoff, cost), plus the +1, for about 6 hours once we are live | **Parker** (PDF, diagram) · **Spencer** (console captures, cost check) | Evidence **Wed 6 PM**. Draft **Wed 9 PM**. Final **Thu 6 PM** |
| 4 | **Lock the IS 402 files.** Spencer reads the workbook tab by tab: one step per tab, lists split out, no ID columns before the surrogate-keys tab. Render the ERD as an image from migrations 001–010. Re-run the SQL script on an empty database. List schema changes since Tuesday | 60 of IS 402's 100 from three files that already exist | **Spencer** (Parker backs up on database roles) | ERD image **Tue 6 PM**. Workbook reviewed **Wed 6 PM**. Final files **Thu 3 PM** |
| 5 | **Build and rehearse the presentation.** Deck on the six beats in 2.4. One chart of the numbers. Demo script with a backup per step. Everyone presents a part they did not build | 20% of the grade, now at 5% | **Liam** (deck, story) · **James** (demo, backup video) · **Parker** (handoff and cost slides) · **Spencer** (timekeeper, honest status, question drill) | Outline **Wed 8:30 PM**. First full run **Wed 9 PM**. Recorded rehearsal **Thu 9:30 PM**. **Fri 9:00 AM** rehearsal, **10:15 AM** question drill, **2:15 PM** tech check |
| 6 | **Prove the loop on the live site with a real Android.** Entry on the phone → pending in the queue → approve → Home number and map pin change. Capture the URL, the screen and the database row. Then the recorded 10-entry airplane test with photos: all 10 in the queue, none lost, none duplicated, with the size and slow-3G numbers saved | IS 403 offline (14), IS 401 working page (10), presentation centerpiece (20) | **James** (phone) · **Spencer** (review and approve) · **Parker** (database-row proof) | Trial run **today** against a laptop build (USB port forwarding lets the phone open it as `localhost`), so device problems show up early. First live run **within an hour of going live**, latest **Wed 10 AM**. Loop proven **Wed 2 PM**. Recorded 10-entry test **Wed 9 PM**. Repeat **Thu before noon** |
| 7 | **Tonight's Tuesday FigJam.** Screenshot the sprint and write its goal now. Run the 9 ready prompts in `docs/design/UI_UX_INSPIRATION.md` §9 with the flag colors. All four score them. Write the pick. Add the ERD image and both diagrams. Export | 12 points of IS 401 that cannot be redone, plus the nightly-hygiene points | **Liam** (designs, pick, export) · **Spencer** (screenshot, ERD) · **Parker** (architecture) · **James** (data flow) | Screenshot **now**. Designs scored **Tue 2 PM**. ERD **6 PM**. Diagrams **8 PM**. Submitted **Tue 11:30 PM** |
| 8 | **Wednesday FigJam: 5-page review and outside testers.** Book 3 untrained people today (the plan's number; the board needs at least one named). Review 5 pages (desktop with working parts circled, mobile, Lighthouse, errors, design notes). List 5 changes and ship all 5 | 10 points, and full marks need the 5 changes to ship | **Liam** (books and runs the test, table, export) · **James** (times the field entries) · **Spencer** (morning screenshots) · all four (ship the changes) | Testers booked **Tue 5 PM**. Screenshots **Wed 9 AM**. Test **Wed 3–5 PM**. Submitted **Wed 11:30 PM**. Changes live **Thu noon** |
| 9 | **Make the demo screens look like SR&C and say only true things.** Put the logo, favicons, colors and fonts from `brand-kit-v2` into the app. Finish Home, How We Count, one pillar page, the map with its table, and the Get Involved form. Remove unsourced copy. Add the audit-log page and extra contacts on the admin side | IS 403 public site (12), map (8), accessibility (7); presentation public demo (15); the design bar against 43 teams | **Liam**, with **one** public-site thread · **Spencer** for the two admin items | Font swap and restyle gate **Tue 6 PM**: finished on the demo screens or reverted (master plan D2, D4). Logo, favicons and colors in the app **Wed noon**. Pages **Wed 9 PM**. Freeze **Thu noon** |
| 10 | **Finish the paper pack.** Build-vs-buy, monthly costs, short threat model, admin guide, runbook, restore test. AI product page and the 30-inquiry report, stated as rules-only where true. AI disclosure. Thursday FigJam content. Zip from `main`, after checking that `main`, the deployed version and the zip are the same code | IS 403 operations (7), AI documentation, zip (10); IS 401 Thursday rows (19) and the finished Matrix (shares 12 with Monday); the disclosure sits inside a 5-point compliance line | **Spencer** (handoff docs, restore) · **James** (AI page and report) · **Liam** (disclosure, Thursday FigJam) · **Parker** (zip) | Drafts **Wed 9 PM**. Restore test **Thu 10 AM**. FigJam content **Thu 7 PM**. Zip **Thu 8 PM**. **All submitted Thu 9 PM** |

**The 12 demo screens** (the only ones that get polish): field entry list, new field entry, review queue, Home, How We Count, map with its table, one pillar page, Accountability, Get Involved form, CRM list, CRM detail, printable fact sheet.

Feature freeze is **Thu noon**. Whole-team hostile pass on the live site **Thu 3–5 PM**. Last fix **Thu 6 PM**. Everything submitted by **Thu 9 PM**, including the live URL in its own slot. No deploys after 9 PM or on Friday.

### 5.1 Today's clock (Tue Dec 1)

- **Now:** Tuesday sprint screenshot and goal. Freeze extra threads on the deploy branch. Start the ERD and diagram threads from the stack top.
- **Noon:** review done. Faculty questions and client email sent. Monday upload confirmed.
- **1 PM:** stack merged. **2 PM:** design pick made.
- **5 PM:** Wednesday's tester booked.
- **6 PM:** our app on srca.life. ERD image on the board.
- **8 PM:** architecture and data-flow diagrams on the board.
- **11:30 PM:** Tuesday PNG submitted. PR #1 merged into `main`.

### 5.2 Open decisions

None of the four build decisions blocks work today. Each is already settled in the code or in a later decision; the build board just never recorded it.

| Decision | Blocking? | Do today |
|---|---|---|
| **Field-staff role** | No | Treat as decided: a fourth, submit-only `field` role, with admin, editor and viewer exactly as the brief names them. Name the grader logins that way. Put the reason in Matrix column 5 |
| **Photo storage** | No | **Decided: S3 with presigned uploads** (Spencer, Monday; the command center records it as settling this). The build board's blank entry and its Postgres recommendation are out of date. The deploy does not wait on the bucket, because the code stores photos in Postgres when no bucket is set. Spencer creates the bucket in step 1. Prove upload, consent-checked viewing and withdrawal on the live site by Wed 2 PM. If S3 is not working by then, Parker and Spencer decide whether to stay on the fallback. The diagram and PDF must match what is live Thursday |
| **Map library** | No | Treat as decided: Leaflet with OpenStreetMap. Check Prof. Anderson's tutorial once. Add a code comment and a README line naming the external API |
| **Receipt currency** | No | Store the amount and currency as printed on the receipt. Show USD with a dated "assumed rate" label. Keep the rate off public pages. The exchange rate in our notes is unverified |
| Which AI helpers ship | No | Default: none switched on. Decide Wed night as planned |
| One owner for the public-site thread | **Yes, for step 9** | Parker picks one of the three threads this morning. The other two go read-only |
| Public or private repo | Decide today | Public makes the merged-PR link work for graders. If it stays public, keep grader logins, the private self-evaluation and client contact details out of it |

### 5.3 Fix these in the T3 prompts before launching them

- **D1 and D2** are documents. Start them now from the stack top; do not wait for the merge. The command center says to wait, so this needs Parker's OK first. D1's migration list is now 001–010. D2's "real setup" describes the target, so check it against what is actually deployed.
- **D3:** new migrations start at **011** (010 is taken). Skip the "only if" rules, which already shipped. Remove university scoring and milestones. Owner is Spencer.
- **D4:** the logo is the people-and-hand mark in `brand-kit-v2`, not "Many Hands". One thread only.
- **D5:** the graded test is the real-phone run. Do not let the automated script delay it.
- **D6:** fact sheet and templates at $0. No AI wording work. The report says "rules only" unless the model works from the deployed app by Wed 9 PM.
- **D8:** the honest self-evaluation is private to Dr. Cutler. Do not draft it into a public repo.
- **D9:** the zip comes from `main`, so it depends on PR #1.

---

## 6. What to cut

### Stop now

- **The team dashboard and its Vercel hosting.** Zero rubric points, and it takes builder slots.
- **New plan, review and research documents.** This is the last one. No more review squads on documents.
- **Triple review of every PR.** One independent review per PR, serious findings only.
- **Branding rounds.** The kit is final. About 3 hours remain: logo and favicons into the app, one brand slide, the zip.
- **Design exploration.** No more header, gallery or mockup rounds. `docs/design/mockup-bf/` is the reference.
- **Repo reorganization.** No file moves until after Friday.

### Defer to the "Phase 2" slide

- **The donor video and animation layer** (video hero, scroll effects, CloudFront, country detection). Everyone gets the light pages on Thursday. Add it only if every gate is green at Wed 9 PM.
- **University Project Board** scoring, milestones and progress reports.
- **AI-written replies and donor updates.** Templates and the $0 fact sheet cover the need.
- **Public stories.** There is no story consent path, so stories stay out of the demo.
- **New admin screens:** stories, team and partners, university admin, help page, projects CRUD.
- **Sending real email.** Stay log-only unless approval arrives. Do publish the SPF, DKIM and DMARC records, since we control the DNS.
- Dark mode, share cards, Pijin labels, mega menu, MFA backup codes, media picker, map clustering.

### Good enough

- **Site editor:** keep what works (draft → publish → rollback on Home and About). Nothing new.
- **AI:** rules sorting, the 30-inquiry report, one honest product page, and the off switch. Run the model only if access works from the deployed app by Wed 9 PM.
- **Consent per photo:** if multi-person consent is not built by Wed 6 PM, the field app says "one person per photo, or no faces", and it goes on the known-issues list.
- **About and Accountability:** clearly marked placeholders with only facts SR&C gave us.
- **Screens outside the 12 demo screens:** working and plain. No restyle.
- **Low-severity review findings:** onto the known-issues list unless the hostile pass shows they can be exploited.
- **Favicon at 16 px:** leave it unless the fix takes under 30 minutes.

---

## How to use this doc

- This is **direction** for the command center and the T3 threads. It says what matters, in what order, and what to drop.
- It does **not** replace [`docs/COMMAND_CENTER.md`](COMMAND_CENTER.md). The command center stays the live board for who is doing what. `docs/requirements.json` stays the source for status.
- Two recommendations change the command center's current order: one review pass instead of three, and starting D1 and D2 before the merge. Neither is authorized until Parker says so.
- When a thread or a teammate has a choice to make, pick the option that moves a row in section 5. If it is in section 6, don't start it.
- The facts in "Where we stand" were checked at 8:40 AM Tuesday. Re-check before relying on them.
