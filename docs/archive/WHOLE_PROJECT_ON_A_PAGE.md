# The Whole Project on a Page: Team 4-07

Written Mon Nov 30, evening. This is the one place that shows how everything fits together this week. The direction comes from [`BIG_PICTURE_DIRECTION.md`](BIG_PICTURE_DIRECTION.md). The archived day-to-day trackers are in [`archive/COMMAND_CENTER.md`](archive/COMMAND_CENTER.md) and [`archive/BUILD_COMMAND_CENTER.md`](archive/BUILD_COMMAND_CENTER.md) (current status is in [`../context.md`](../context.md)).

## TL;DR
- **We build one pipeline.** Samuel logs WASH and school-fee work offline. Staff approve it with consent. The public site and map update from the approved entries. Nothing is hardcoded.
- **The week hangs on four gates:**
  - hello-world live on HTTPS by **Tue 11:59 PM**
  - the spine (entry → approve → live number + map pin) deployed by **Wed 2 PM**
  - stop building **Thu noon**
  - everything submitted **Thu 9 PM**
- **Biggest risks:**
  - Parker is the only one who knows AWS.
  - Nobody has tested the offline demo end to end yet.
  - Spencer, Parker and Liam are overloaded while James has room.

---

## 1. What we're building and why

> **Samuel's job is the job-creation pillar; his entries are the proof; Sela and World Vision are who needs to see it.** *(Standing rule 1, direction memo)*

- Orchard Charities gives **$1M–$2M a year**, and **90% of it goes to WASH stations and school fees**. Corey said tracking that work is "really important and really hard for them today," and asked us to keep it simple: "the simpler you can make it, the better" (kickoff Part 2, 04:25–07:12).
- **Samuel Ini (fictional)** is a water-tank crew worker with a cheap Android and patchy signal. His entries are the proof.
- **Sela Monlux (fictional)** is a prospective donor. She backs what she can see in real numbers and gets a reply from. World Vision keeps asking for a website SRCA doesn't have yet.
- Job creation is where SRCA is heading. Samuel's own job is the first evidence.

## 2. The product: four parts, one database

| Part | Who uses it | What V1 does | Owner |
|---|---|---|---|
| **Field app** (installable PWA, `/field`) | Samuel, on a cheap Android | **WASH**, **school-fee** and **business-metric** entries: people served, consent (plus a guardian for a minor), compressed photos, GPS, a short note. Entries save offline and sync themselves when signal comes back. Each entry carries an ID, so syncing twice never creates a duplicate. | James |
| **Review queue** (`/admin/review`) | Office staff (editor, admin) | Approve or reject pending entries. Withdrawing consent pulls the photo from public view right away. If two people edit the same record, both versions are kept and flagged. | Spencer |
| **Lite CRM + dashboard** (`/admin/crm`) | US board and staff | Inquiries become one contact per email. 5 statuses, notes, an owner, a 5-business-day flag, CSV export for admins only. Dashboard metric. Simple rules suggest type, pillar and owner, and an optional AI switch ships off. | Spencer (CRM) · triage owner TBD (§10) |
| **Public site** (`/`) | Sela, World Vision, donors | Home with live numbers and an "as of" date. 3 pillar pages. Impact Map (9 provinces + Honiara). Businesses profile. Get Involved → inquiry form. About and Accountability pages clearly marked as placeholders. | Liam |
| **Login + AWS** (under everything) | Everyone | Login, cookies, MFA (field staff: once per new phone), roles, audit log. VPC, RDS, Beanstalk, domain, HTTPS. | Parker |

**Stretch, not promised:** AI-written draft replies and donor updates (the $0 templates + fact sheet cover the basics). **Not in V1 (on purpose):** the full CMS editor (only a one-field Home edit if we're ahead), real email sending, the university board, native apps, payments. Each one goes in the scope-cuts list with a reason. See the direction memo's scope calls.

**AI: built, shipped off, nothing to maintain (D8).**
- **Always on, at $0:**
  - **Rules sort every inquiry:** which form they used, which boxes they ticked, and an owner list an admin can edit.
  - **Reply templates.**
  - **A donor fact sheet:** totals from approved entries only, with source links kept inside the app. A "Copy summary" button exports only non-identifying totals for staff to paste where they like. That's a manual export, not built-in AI.
- **Built but off at handoff:**
  - AI sorting suggestions (the real target). AI-worded replies and donor updates are stretch goals. All of it runs through AWS Bedrock in Sydney using the app's own AWS permissions. There's **no key to expire**, and the cost lands on the same AWS bill.
  - Only safe fields are sent: no names, contacts, messages, locations or photos. The app inserts every number itself.
  - There's a monthly call limit, a $1 budget email (an alert, not a cap), and automatic fallback to the rules. The demo only shows what passed by Thu noon.
- **Why off by default:**
  - SRCA's team after handoff isn't technical.
  - Money is meant for families.
  - Staff can already paste the copied summary into a tool SRCA approves.
- **The proof:** we test rules vs. AI on 30 inquiries, so SRCA can switch AI on later if the numbers justify it.

## 3. Architecture

- **Phones and browsers** reach our domain over HTTPS. A free AWS certificate handles HTTPS, and http:// redirects to https://.
- **AWS Sydney (ap-southeast-2, planned), in our own network (VPC `10.20.0.0/16`) across 2 data centers (AZs):**
  - **Public zone:** load balancer → Elastic Beanstalk running our Node/Express app (min 1 server, can run in both AZs).
  - **Private zone (no internet access):** PostgreSQL on RDS. It holds the tables + photos and backs up daily. Only the app can reach it.
  - **Passwords** live in Secrets Manager, and the app reads them through Beanstalk settings.

*The labeled diagram for IS 404 and Tuesday's FigJam is drawn from this list.*

- **No NAT Gateway (recommended).** A NAT Gateway is a paid router that private servers need to reach the internet. We skip it by putting the app servers in the public zone behind the load balancer, while the database stays private. It costs about $32+ a month, which is the biggest cost trap in the IS 404 rubric. We'll write that trade-off down.
- **Photos live in Postgres (recommended).** They're about 150 KB each and served through a route that checks consent on every request. That means no S3 setup, withdrawing consent works right away, and nothing gets lost on the servers' temporary disks. The team decides this Tue 9 AM.
- **Loading the database.** `npm run db:migrate` runs only *new* numbered migrations on deploy, using its own login. The running app's login can read and write data but can't change tables. The seed is loaded once, on purpose. That way Spencer doesn't need AWS access to load tables, and a deploy never wipes demo data.
- **Deploying code.** Feature branch → pull request → `main` → `eb deploy`. Only Parker or Spencer deploys. The first PR (hello-world) gets merged Tuesday night, so the merged-PR requirement is covered early.

## 4. Data flow (the spine)

1. Samuel fills in the form. Photos shrink on the phone, and location data is stripped from them.
2. With no signal, the entry waits in the phone's outbox.
3. When signal comes back, the phone sends it with its ID. The server saves it as **pending**. If it gets sent again, nothing changes.
4. It shows up in the review queue. An editor checks consent and approves. The approval gets an audit-log row.
5. Home numbers and map pins are live database queries on **approved** entries only, with an "as of" date.
6. **Sela's path:**
   1. She fills in the Get Involved form. Spam checks and a rate limit run first.
   2. Her inquiry joins her existing contact if her email is already there.
   3. The inquiry and five rule suggestions (type, pillar, value, spam, owner) are saved first. AI ships off. If an admin turns it on after SRCA approves the data flow, only checked categories, ranges and signal bands go to Bedrock. A failed call leaves the rules result in place.
   4. A staff member can override the suggestion, and the override is logged.
   5. If nobody replies in 5 business days, the inquiry gets flagged.

**Starter table list for Tuesday's schema session:**
- users (including a submit-only field role)
- provinces and pillars
- initiatives (projects + businesses)
- field_entries
- entry_photos
- consents
- contacts and additional_contacts
- inquiries
- inquiry_pillars
- support_types + inquiry_support_types
- crm_notes
- ai_triage_logs
- audit_logs
- site_content (one draft→publish row)

## 5. How each class and the presentation map onto the product

| Grade slice (20% each) | What it grades | What we must hand in | Lead |
|---|---|---|---|
| **IS 401** | How we built it | Tue/Wed/Thu PNGs. Screenshots taken before work each morning. Wednesday working page (URL + UI + DB row). 5-page review. User test plus 5 changes that actually ship. Thursday: matrix cols 3–5, wireframe vs. final, retro, private honest self-eval, hours table. | Liam + Spencer |
| **IS 402** | The database under all four parts | 3NF Excel with a separate surrogate-key tab. ERD (Tue on FigJam + Thu). One `.sql` file that creates and fills the database and runs clean. App CRUD with parameterized SQL. A least-privilege app role. | Spencer |
| **IS 403** | The app | Express, cookies, login + MFA + roles, external Map API, full CRUD, WCAG AA, responsive, offline PWA, commented code, zip + live URL. Client tests: 10 entries in airplane mode, under 1 MB, under 5 s on slow 3G, 30-inquiry triage test (rules vs. AI). | James + Liam (all build) |
| **IS 404** | Where it runs | VPC, Beanstalk across 2 AZs, domain + HTTPS + redirect, RDS + Secrets Manager, merged PR. Evidence captured while live. Handoff PDF (trust, security, reliability, scalability, diagram, traffic flow, runbook, roles/grants, monthly cost range in USD, region/AZ reasons). CloudFormation for +1. | Parker |
| **Presentation** | The story and live proof | A 20-minute pitch and demo, Q&A where anyone can answer about any layer, the AI disclosure (Thu), peer evals (Fri). | Everyone |

## 6. Critical path

- **Tue 9:00:** Spencer adds the 4 deferred cards *before* the screenshot (live numbers + dashboard, About/Accountability placeholders, DB roles + grants, grader test logins) and sets burndown capacity to 165. Liam screenshots the sprint. Parker asks #intex about is404.net record types and grader logins, and requests the HTTPS certificate right away so it has all day to validate.
- **Tue 9:15:** schema session, all 4 people, 45 minutes. Settle the decisions in §10 first (field role, photos, map, currency, app repo).
- **Tue noon:** `schema.sql` committed. The Excel and ERD are built from it in the afternoon.
- **Tue ~10:30:** repo scaffold pushed, which unblocks everyone else.
- **Tue 6 PM:** is404.net works, or we buy a domain (about $12).
- **Tue 11:59 PM:** hello-world on our domain over HTTPS, with a DB write, PR merged, schema loaded on RDS. The Tuesday PNG is due at the same time no matter what.
- **Wed 10 AM:** basic login + role blocking live (MFA comes after 2 PM; audit rows get tested with approve at 2 PM).
- **Wed 2 PM:** the spine works on the live URL.
- **Wed 3–5 PM:** 5-page review and real user test. The 5 changes go on Thursday's backlog.
- **Wed night:**
  - airplane test on a real phone
  - seed data + grader logins
  - deck draft
  - score ourselves against the rubric
- **Thu noon:** feature freeze. Anything unfinished goes on the scope-cuts list, honestly.
- **Thu 3–5 PM:** whole team runs the hostile pass on the live site, so fixes land before the cutoff.
- **Thu 6 PM:** last bug fix.
- **Thu 9 PM:** everything submitted. Then a quick re-check and the backup demo video.
- **Fri:**
  - two full rehearsals
  - 11:30 AM lunch, then change clothes
  - 3:00 PM present
  - peer evals by 11:59 PM

**What this means for Wed night:** anything on Thursday's backlog that's still a build item has to start Wednesday night and finish by Thursday noon. That covers the 5 user-test fixes, photos, AI triage and the conflict flag. The 5 fixes come first because graders check that they shipped.

## 7. Who owns what each day

| | Liam (PO) | Spencer (SM) | James | Parker |
|---|---|---|---|---|
| **Tue** | Screenshot · 3 AI designs + pick · architecture + data-flow diagrams *(proposed)* · book the tester · PNG | 4 cards + capacity · schema.sql · Excel · ERD · shadow one deploy | PWA shell + outbox · 30 test inquiries + AI guardrails | Scaffold · AWS chain · hello-world on HTTPS · first PR · Spencer's IAM user |
| **Wed** | Public pages + map · 5-page review · user test · deck draft · PNG | Screenshots · review queue · CRM · seeds | Field form + outbox on the live app · real-phone airplane run | Login/roles by 10 AM · MFA · working-page proof · capture AWS evidence |
| **Thu** | Ship user-test fixes on public pages · Thu FigJam · AI disclosure · submit | Screenshot · ship fixes · build-vs-buy, costs, privacy, runbook | Photos · 10-entry test · AI triage + 30-inquiry test *(proposed)* · zip, comments, QA *(proposed)* | Restore test · real feature PR · IS 404 PDF · CloudFormation |
| **Fri** | Room check · run rehearsals | Q&A drill | Backup video ready · phone demo | AWS briefing for all 4 |

*(proposed)* means it's part of the rebalance in §10. Rough estimate from Trello points: without the rebalance, Spencer, Parker and Liam carry much heavier days than James. `[VERIFY at Tue 9 AM]`

## 8. Where we're fragile

1. **Only Parker knows AWS.**
   - Spencer gets an IAM user Tuesday and shadows one deploy.
   - A runbook in the repo lists the region, VPC, environment name, database name, secret name, deploy command and health check.
   - We capture AWS evidence early on Wed/Thu, not at 11 PM.
2. **Nobody has tested the offline demo end to end.**
   - Spine online by Wed 2 PM, then a real-phone run Wed night.
   - Backup video Thursday.
   - If the room can't show a phone, we use Chrome's offline mode on a laptop instead. `[VERIFY room A/V]`
3. **The domain and HTTPS might not work on is404.net.** Fallback: buy a domain at Tue 6 PM.
4. **Faculty test the site overnight Thursday.** They'll try `/admin` while logged out, viewer-role edits, CSV export as a viewer, SQL injection, cookie flags, a pending entry leaking into the numbers, a withdrawn photo still loading from its URL, duplicate emails, the rate limit, and the 5-day flag. The whole team runs this list Thu 3–5 PM (before the 6 PM last fix) and re-checks after submitting.
5. **Graders get stuck at MFA.** We make one login per role and send the MFA codes the way faculty ask (in the portal notes, never in a public README).
6. **The schema changes midweek.** One careful session Tuesday. Changes after that go in `migrations/`, and Thursday we rerun everything on a throwaway database (never the live one) so the submitted `.sql` still runs clean.
7. **Only one person can explain each part.** Everyone demos a part they didn't build once by Fri 11 AM. At standup, each person shows their part for a few minutes.

## 9. Friday demo story (20 minutes)

| Min | Beat | What we show | Comes from |
|---|---|---|---|
| 0–3 | The problem: 90% of funding goes to WASH + school fees, the work is hard to track, and partners are asking for a site. Samuel and Sela. | Personas, journey pain #1 | IS 401 Mon |
| 3–9 | **The offline loop, live:** airplane mode → WASH entry with consent + photo → school-fee receipt → reconnect → review queue → approve → the Home number and map pin change → withdraw consent and the photo disappears | A real Android (backup video ready) | IS 403, 402 |
| 9–12 | Sela's side: inquiry → CRM (one contact per email, rules suggestion + override, AI switch flipped on for one inquiry, 5-day flag, admin-only CSV) | Admin site, already logged in (MFA shown on a slide) | IS 403 |
| 12–16 | Handoff: architecture + why Sydney, data flow, how to extend it (a new province or pillar is just a data row; a new entry type is a small form + table change), accounts SRCA owns, monthly cost range in USD | Diagram, cost table | IS 404, 402 |
| 16–19 | What we changed from the wishlist and why (incl. **why AI ships off**: no bill, nothing to expire, no developer needed), what's finished and what isn't, the Phase 2 roadmap | Matrix cols 3–5 | IS 401 Thu |
| 19–20 | Close on the thesis | — | — |

## 10. Decisions only the team can make

**Tue 9:00, before the schema session** (D-numbers match the [archived build board's decision log](archive/BUILD_COMMAND_CENTER.md#4-decision-log), which has the defaults and reasons):
- **D1** Field-staff role (submit-only). ✅ *MFA already decided: once per new phone for all staff.*
- **D2** Photo storage
- **D3** Map library
- **D4** Receipt currency (store what the receipt says, show USD everywhere)
- **D6** **A separate app repo graders can see?** (Default: yes. The scaffold waits on this.)

**By Tue noon:**

- **D5** **No NAT Gateway?** (Default: yes.)
- **D7** **Load rebalance:**
   - James keeps the AI test and takes zip/comments/QA.
   - AI triage goes to James instead of Spencer. Once decided, update the owner in `COMMAND_CENTER.md` and the build board so they match.
   - Liam takes the Tuesday diagrams.
   - (Default: yes. This changes the direction memo's risks #2 and #3.)
- **D8** **AI: build all three, ship off, nothing to maintain.** ✅ *Direction set by Parker Mon: rules + templates + a $0 fact sheet always work, and the AI runs through AWS Bedrock in Sydney (no key).* Still open: which AI helpers make it in (decide Wed night).

**Still open from the direction memo:**
- second AWS admin (default Spencer)
- buy a domain if needed (about $12)
- is ap-southeast-2 allowed on our account
- Wednesday's outside tester
- AI disclosure owner (default Liam)
- the question list for Devin

**By Wed:**

- **D9** **Which 5 screens** go in Thursday's wireframe-vs-final table. `[VERIFY 5th drawing is on the board]`
- **D10** **Who presents each part** Friday. (Default: builders demo their own part on stage. Everyone cross-demos in rehearsal so any of us can take Q&A.)
