# INTEX Thread Q&A Log (Team 4-07)

Context log merged from 7 thread extracts (2026-11-30 19:07Z to 2026-12-01 05:13Z, i.e. Mon Nov 30, about 12:07 PM to 10:15 PM MST). All clock times below are UTC as the thread recorded them, with or without a `Z` (MST = UTC-7). The order follows the thread. When answers conflict, the newest one wins; older ones are marked ~~superseded~~. No secrets are in this file.

## TL;DR

- **Story and spine:** "Every number has a receipt." Samuel Ini logs an entry offline. Staff approve it with consent. The live public number and map update. Sela Monlux is the donor audience. One Express app with 3 products: `/` public site, `/admin`, and the `/field` PWA.
- **Where things stand:** `app/` passes 23/23 tests and 43/43 smoke checks locally on `feature/app-scaffold` (not pushed). On AWS, srca.life is on Route 53 and the `srca-network` VPC stack is live. Still to build: ACM, RDS, S3, Beanstalk. Spencer owns AWS. The premium UI build is paused. Monday deliverables are at ~85% (wireframes slipped). The burndown is at 35/176.
- **Biggest open items:**
  - Font pick: League Spartan or Fraunces.
  - Draw the missing hand-drawn wireframes before Liam's export.
  - Everyone logs hours with live Trello timers (the manual entries were wiped).
  - Parker rotates his IAM password and turns on MFA.
  - Deploy on https://srca.life by Tue night.
  - Send Devin the content and data request.

---

## 1) Key Q&A

### Team & roles

**Q:** Who is on Team 4-07, and who does what?
**A:** Liam Tanaka is Product Owner (PO). Spencer Warren is Scrum Master (SM). James Richardson is a dev. Parker Morris is a dev. The team number on the board was fixed from 4-17 to 4-07. Current ownership (newest, from the student tips):
- Liam: public site and brand
- Spencer: admin, database and **AWS**
- James: field app and AI
- Parker: login, MFA, roles and security

~~Earlier: Parker owned AWS, deploy, CloudFormation and the AI switch (00:59). The AWS split was Spencer steps 0-5 and Parker steps 6-9.~~ AWS moved to Spencer at 03:53Z.

**Q:** Who leads each class area?
**A:** IS 401: Liam and Spencer. IS 402: Spencer. IS 403 and client: James and Liam. IS 404: originally Parker, now Spencer (AWS).

**Q:** Is the workload balanced?
**A:** No. Parker, Spencer and Liam were at ~16-20 hrs/day, James at ~11. Points by owner (latest): Parker 52, James 45, Spencer 41, Liam 38. Rebalancing is a team call.

### Client facts

**Q:** Who is the client?
**A:** SR&C (Solomon Rise & Care Association). Founders and contacts are Corey, Janis and Devin; **Devin** gets the client questions. The local team is in Honiara. SR&C is funded mainly by Orchard Charities and started in 2025. It was formerly named "Solomon Bridge." It serves Church members, plus others when Church leaders direct, and it is an authorized provider of Church P-13 education funds.

**Q:** What does "SR&C program data, November 2026" refer to?
**A:** The source line on slides 3-5 of the client deck (`~/Downloads/Solomon Rise & Care - BYU IS Students.pdf`). It is not a separate dataset; raw data has to come from Devin. The numbers:

| Number | Meaning |
|---|---|
| 105 | WASH stations |
| 450+ | People served by WASH |
| 977 | Children and youth on school fees (Nursery to Form 7) |
| 110 | Local employees |
| 65 | Widows and single mothers on food support |
| 600+ | Microloans (mostly failed in the past) |

Use these as seed data only. Public stats must be computed from the database.

**Q:** What does the "90%" mean?
**A:** It is where SR&C's money goes (WASH and school fees). It is **not** an efficiency ratio or an impact score.

**Q:** What did the client ask for?
**A:**
- A public site for donors and partners, an admin site for staff, and a mobile field app.
- Public results must come from recorded data, not typed text.
- The team has latitude to change requirements.
- World Vision is a warm partner lead ("partners like World Vision"). It was **not** a lost funder; no source supports that.
- SR&C has no website or inquiry form today.

**Q:** What else did the reviews note about SR&C?
**A:**
- WASH stations are at **members' homes**, not "in villages."
- About 17% of people have power.
- Staff use cheap Androids, church Starlink or hotspots, and Facebook Messenger.

### Branding & name

**Q:** What does the name mean?
**A:**
- History: "Solomon Bridge" (connecting need to opportunity), then failed microloans, then "a job first, then a business," then Rise & Care.
- Rise = standing on your own. Care = the support that gets people there (care, not charity).
- The Spanish named the islands in 1568; the name was reclaimed at independence in 1978. National motto: "To Lead Is to Serve."
- Docs: `docs/branding/NAME_MEANING_RESEARCH.md`, `SOLOMON_STORY_DEEP_DIVE.md`, `SOL_STORY_REVIEW.md`.

**Q:** Brand text: SR&C or SRCA?
**A:** **SR&C** in all brand and board text. `srca` appears only in the domain (srca.life), code and slugs. ~~"Logos must say SRCA" (22:57)~~ was reversed at 23:45. Never shorten the name to "Care."

**Q:** What are the brand requirements?
**A:**
- CL-A01: full logo plus compact icon, readable at 16-32 px.
- CL-A02: 6 versions (color, 1-color black, 1-color white for each) that print on cheap 1-color printers.
- CL-A03: WCAG AA palette (4.5:1 for text, 3:1 for large text and buttons) and free web fonts.
- CL-A04: photo guidance that respects the Solomon Islands.
- CL-A05: editable source plus SVG/PNG/PDF; the client owns all rights.

Graded in IS 403 criterion 2 (weight 12) and the Friday demo. Due Thu 11:59 PM in `/brand/` in the IS 403 zip, and must be used on the live site. Also needed: field-app manifest icons at 192 and 512 px.

**Q:** Palette?
**A:** Locked to the **Solomon flag colors** (colors only, no flag shapes):

| Token | Value |
|---|---|
| navy | `#0B3A7E` |
| blue | `#0051BA` |
| green | `#1B6B33` / `#1E7B3A` |
| lagoon | `#0A8FC7` |
| lagoon-ink (text-safe) | `#07729F` |
| sun | `#FCD116` |
| ink | `#14181F` |
| slate | `#5A6472` |
| mist | `#F4F6F8` |

Yellow is an accent only: never text on white, and one yellow button (Donate). ~~The AI's softer Deep Ocean / Lagoon Teal / Sunrise Gold palette~~ was replaced. The old navy `#1F4E79` is stale.

**Q:** Can we use the Solomon Islands flag?
**A:** The colors are fine. Avoid the flag itself:
- the diagonal stripe
- the five stars
- the flag as a background or badge
- the coat of arms
- the national motto

Ask Devin whether flag colors feel right for a nonprofit, since they could read as a government agency.

**Q:** Is the logo ours (Design.com AI inspiration)?
**A:** **Yes. Parker drafted the first visual, the team claims the logo, and the flag is closed for good.** ~~Earlier advice said a Claude redraw wasn't enough and a teammate had to hand-rebuild it in Figma with a provenance note.~~ The AI disclosure still lists every AI tool used.

**Q:** What are the brand guardrails?
**A:** No:
- shell money, nguzunguzu, war canoes, coat-of-arms elements or the flag layout
- "Happy/Hapi Isles"
- anything that resembles CARE International (orange, a boxed "CARE")
- poverty or savior imagery
- children as the main image
- "wantok" in branding

There is also no faith symbol by default.

**Q:** What did the reviews say about brand guide v1?
**A:** Neon scored it 5.5/10. Strengths: 23 lockups in SVG/PNG/PDF and correct contrast math. Fixes:
- Downloads only work inside claude.ai (`window.claude` calls `preventDefault`); switch to native downloads.
- Remove the internal `intex-summaries/branding/` path, the private artifact URL in the README, missing files and the duplicate `svg/` folder.
- `favicon-16` blurs, and `favicon.svg` is 27 KB (target under 2 KB).
- The yellow focus ring (1.47:1) fails WCAG 1.4.11; use navy or lagoon.
- The app icon uses the stale `#1F4E79`.
- The logo says "RISE AND CARE" but the brand is "Rise & Care."

The Sol review is pending.

**Q:** Brand kit v2?
**A:** In progress at `docs/branding/brand-kit-v2/`, to be zipped as `SRandC_Brand_Kit_v2.zip`, with the logo artwork unchanged. It covers:
- typography (3 judges pick A, B or C), color tints and a contrast matrix, `tokens.css` and `tokens.json`
- a 24px icon set, UI components, voice, photo and consent rules
- templates: social, OG image, letterhead, a 16:9 deck for Friday, field splash
- favicons, a manifest and a dev kit

The red "confirm with instructor" box is removed.

### Website/UX & design

**Q:** How are users split across the 3 products?
**A:** One Node/Express app:
- `/` public site
- `/admin` (login at `/login`)
- `/field` PWA (login at `/field/login`, under 300 KB)

It shares one database, auth system and S3 bucket. Data flows: field entry, then review queue, then public numbers and map; and inquiry form, then CRM. Docs: `docs/REPO_STRUCTURE.md` and `docs/USERS_AND_PRODUCTS_PLAN.md`.

**Q:** Why were the v1 mockups rejected, and what replaces them?
**A:** They looked template-y: gradient hero, small type, two geometric sans fonts and boxes everywhere. 39 live nonprofit sites were studied, which produced design spec v2 and `home-v2`. Spec v2 (proposed):
- Fraunces headlines with Montserrat body at 18px
- a navy stat band and the "rise line" motif
- about 70% white/sand, 20% navy, 8% pillars, 2% yellow
- cards only for sets of 4+, and no kids as the hero

The layouts override spec v2's eyebrows and uppercase labels. Files are in `docs/design/research/`.

**Q:** Arc (uiarc.dev)?
**A:** Don't adopt it. It is React 19, and the app has no React. Rebuild the free MIT pieces in EJS/CSS. Skip Pro ($149/yr seat terms).

**Q:** Is there a master prompt for building the site?
**A:** `docs/WEBSITE_MASTER_PROMPT.md`. It holds the allowed facts only, with anything else marked "[Waiting on SR&C]". `docs/WEBSITE_LAYOUT.md` covers 50 routes, 19 public page types and 30 staff screens.

**Q:** What content do we have?
**A:** `docs/SITE_CONTENT_INVENTORY.md` covers 14 page groups. About 40% of the content exists (copy and numbers). Photos, people, legal details and financials are at 0%. The draft email to Devin is `docs/updates/DEVIN_CONTENT_REQUEST_DRAFT.md` (not sent).

**Q:** What copy errors were found on the local site?
**A:** Fix:
- "businesses run by widows"
- WASH "in villages" (should be members' homes)
- "local schools and teachers"
- "450" (should be "450+")

The map shows 1 pin because the baseline entries have no GPS.

**Q:** Gallery pick (8 inspiration galleries)?
**A:** A workflow ran: sweep each gallery, have 3 judges score the top 12, then pick 1 plus 2 runners-up. The pick goes to `docs/design/research/GALLERY_PICK.md`. **No result yet.**

### App build & tech

**Q:** Where does the code go?
**A:** In `ParkerMorris11/INTEX`, under `app/`, on branch `feature/app-scaffold`. Nothing is committed, pushed or PR'd without Parker's approval, and Sol reviews before any push.

**Q:** Stack?
**A:** Node/Express + EJS, PostgreSQL 16 on RDS, Elastic Beanstalk across 2 AZs in Sydney. Packages include `express`, `ejs`, `pg`, `express-session`, `connect-pg-simple`, `bcrypt`, `otplib`, `helmet` and the AWS SDK (S3/SES/Bedrock).

**Q:** Build status?
**A:**
- 23/23 `node --test` tests and 43/43 smoke checks pass locally.
- The field app is ~110-140 KB.
- The home page shows 105/977/110/65 from approved entries.
- All 21 pages load with no console errors.
- The paused UI build left no half-restyled files.

**Q:** Roles and permissions?
**A:** 8 permission keys:
- `field:submit_own`, `field:review_all`
- `cms:edit`, `cms:publish`
- `consent:manage`
- `crm:view_general`, `crm:view_financials`
- `roles:manage`

James's Master Admin maps to admin, Content Admin to editor, and a Viewer role was added. The editor can approve field entries. MFA is TOTP only, never SMS. Preview-as-Role now requires holding all of that role's permissions (this closed a read leak).

**Q:** What did fix round 1 change?
**A:**
- Consent is per photo, defaulting to `internal_only`; the phone asks "Where may SR&C use this photo?"
- Map pins are rounded to 1 decimal (~11 km).
- Seeds no longer invent dates or revenue (pilots show "Pilot (planning)", demo rows are labeled DEMO).
- Real Delete exists for CRM inquiries and documents.
- An MFA reset or deactivation signs the user out everywhere.
- Migration 008 adds `field_entry_conflicts`.

**Q:** What is still open in the app?
**A:**
- Encrypt MFA secrets and stop code reuse.
- Run an accessibility pass (axe/Lighthouse).
- Build the University Project Board.
- Add a path for stories to go public.
- Set up SES email (it only logs for now).
- Deploy live.
- Write `AI_PRODUCT_SPEC.md`, `ADMIN_GUIDE.md` and `AI_ACCURACY_TEST.md`.

### Database

**Q:** Schema state?
**A:** Migrations 001-008 create 27 tables with parameterized SQL, an append-only `audit_logs`, and consent withdrawal that auto-unpublishes. The field PWA uses an IndexedDB outbox, an idempotent `client_submission_id`, and `version_number` optimistic locking that returns 409.

**Q:** What does IS 402 need?
**A:** Excel tabs UNF, 1NF, 2NF, 3NF and Surrogate Keys (multi-valued fields get their own tables), a crow's foot ERD, and a tested `.sql` script. The schema goes on RDS by Tuesday night. Prof. Hilton said there is no redo after Tuesday. Keep the ERD visually clean, since past teams lost points for complicated normalized databases. Estimated score: 38 now, 92-96 if finished.

**Q:** What are the 4 database-shaping decisions due Tue 9 AM?
**A:** The field-staff role, photo storage location, map library and receipt currency. Photos are decided: S3, compressed on the phone to ~150-300 KB, uploaded with presigned URLs.

### AWS

**Q:** What's built?
**A:** srca.life is delegated to Route 53. The CloudFormation `srca-network` stack is live in `ap-southeast-2`: VPC `10.20.0.0/16`, 2 public and 2 DB subnets across 2 AZs, security groups, and **no NAT** (saves ~$35-45/mo). Template: `app/infra/cloudformation/srca-vpc.yaml`.

**Q:** What's left?
**A:**
- ACM cert for srca.life and `*.srca.life` (turn off DNSSEC at the registrar first)
- private RDS on db.t4g.micro
- Secrets Manager
- a private S3 photo bucket
- Beanstalk with 2+ instances across 2 AZs
- an HTTPS listener with an HTTP redirect
- Route 53 ALIAS records
- SES with SPF/DKIM/DMARC
- screenshots for the IS 404 PDF
- a database restore test

Details are in `docs/AWS_STATUS_AND_NEXT_STEPS.md`.

**Q:** Does srca.life work?
**A:** Not yet. There are no A/ALIAS records, which is expected since nothing is deployed. Verify later with `curl -I https://srca.life`. Note: "scra.life" is a typo.

**Q:** Which environment variables does Beanstalk need?
**A:** `DATABASE_URL` (or `PG*` plus `PGSSL=true`), `SESSION_SECRET`, `NODE_ENV=production` and `TRUST_PROXY`. Migrations run through `.platform/hooks/postdeploy/01_migrate.sh`. `.ebignore` excludes the 76 MB test DB, `node_modules` and `.env`.

**Q:** Is the srca.life domain allowed?
**A:** Yes. The IS 404 professor said "buying your own domain is also fine." It must be transferred to the client at handoff.

**Q:** Cost?
**A:** About $55-100/mo without NAT, with a $50 budget alert.

### AI

**Q:** How does AI ship?
**A:** Rules-first, so the app works at $0. Bedrock AI (with redaction and a manual fallback) is built but sits behind an admin switch that **ships OFF**. This overrides the Gemini/GPT mention in James's spec. AI inquiry triage and a 30-inquiry accuracy test are Must items. An AI disclosure statement is required and lists every AI tool used, including the AI persona photos and the logo concept tools.

### Trello/FigJam/IS 401

**Q:** What is on the Monday FigJam board?
**A:**
- A 35-row Problem/Solution Matrix (columns 1-2 only on Monday; columns 3-5 come Thursday)
- A 13-step journey map titled "Journey: Samuel Ini (Persona 2), one WASH job day," with consent before photos
- 4 pain points and 5 Whys (root cause: "reporting assumes staff are always online," with school-fee receipts added)
- MoSCoW with a Won't Have justification
- An OKR
- The Trello box with screenshots
- Personas Sela Monlux (fictional donor) and Samuel Ini (fictional WASH worker from Malaita, now living near Honiara), each with an AI photo

**Q:** MoSCoW and OKR state?
**A:** MoSCoW went from 29/8/7/6 to 27/10/7/6. Then:
- data minimization and AI rules were added
- the 5-business-day flag moved from Should to Must
- the CMS editor and the Wi-Fi-only toggle are **Should** (~~promoted to Must earlier~~)
- AI triage is Must
- card payments are Won't Have

OKR objective: turn WASH and education field work into verified live proof that wins partners.
- KR1: offline entries reach the review queue with none lost or duplicated.
- KR2: 90%+ of inquiries get a reply within 5 business days.

**Q:** Trello state?
**A:** Board "2026F INTEX - 4-07" (private, in a teammate's workspace; Parker is admin/guest).
- Card count went from 45 to 48 to **55 cards / 176 pts**.
- List order: Product Backlog, Sprint Backlog, In progress, Accepted by Product Owner, Done.
- The burndown DoD is Done. Sprint "INTEX" runs Nov 30-Dec 3. Done so far: 35/176.
- The board **capacity still shows 157** and Spencer needs to set it to 176.
- 3 of Spencer's cards need to move to Done, 4 cards have no label, and IS 402 has only 3 cards.

**Q:** Burndown says "No current sprints." Is it broken?
**A:** No. Click the sprint, then "Show chart."

**Q:** Can the AI write to Trello?
**A:** The claude.ai connector refused the saved sign-in. The AI works through the T3 browser panel with Parker logged in. Board admin access is enough.

**Q:** Hours?
**A:** **The Time Tracker supports live timers only**, so the manual hours (6 h Mon and 7.5 h tonight for Parker) were wiped to 0, and the AI had wrongly said they were saved. Everyone must clock in live. Latest hours: James 6.3, Liam 2.9, Spencer 0, Parker 0. The hours table is graded.

**Q:** How do the wireframes look?
**A:** The rule is one hand-drawn wireframe per person. The board went from 3 photos to **2 of 4**. Suggested: Parker draws the admin review queue, James the field entry form, Spencer the CRM list. Label who drew which. Do this before Liam's PNG export.

**Q:** Self-grade?
**A:** These are self-grades, not official:
- Monday FigJam: 87, then 95 after fixes, then ~94.
- Estimated now and if finished: IS 401 ~31 to 92-96, IS 402 38 to 92-96, IS 403 67 to 90-95, IS 404 low until deployed.

Files: `docs/archive/grading/SCORECARD.md`, `FIGJAM_REVIEW_MON_NIGHT.md`, `BOARDS_REVIEW_MON_NIGHT_2.md`.

**Q:** Thursday heads-up?
**A:** The University Project Board is a client request sitting in Won't Have, so it needs a justification.

### Presentation & winning

**Q:** How do we win?
**A:**
- Fable's thesis: **"Every number has a receipt."** An offline entry on a cheap Android, then editor approval, then the public number moves, and anyone can trace it back to its source entry. Corey called this "the core of what we're doing today."
- Neon adds spending discipline: no NAT, and AI built but off.
- The demo: airplane-mode entry, reconnect, approve, the map updates.

Files: `docs/archive/FABLE_WIN_PLAN.md`, `docs/BIG_PICTURE_DIRECTION.md`.

**Q:** How do the other students' tips change the plan?
**A:**
- The team with the most rubric points wins, so rank work by points per hour.
- Follow rubric order and use rubric IDs as headings in the videos and the IS 404 PDF.
- Keep the ERD clean, deploy early, and tell a problem-to-impact story.
- Add a data viz chart.
- Record and rewatch the run-through Thursday night (Spencer).

Saved in `docs/context/STUDENT_TIPS.md`.

**Q:** What are the "done" checks?
**A:**
- The 10-entry airplane-mode test on a real Android, plus a 90-second backup video
- The 30-inquiry test
- The restore test
- An accessibility pass
- 403s for read-only roles

### Tools/agents/process

**Q:** What are the AI roles?
**A:**
- Neon (Gemini 4) drafts, keeping its own voice.
- Opus is director: it integrates, fixes facts and places content.
- Fable is overseer and has the final say on big-picture decisions.
- Sol (gpt-6.2-sol) reviews every major output before it is final.
- New helpers default to Opus at medium effort.

**Q:** Neon rubric reviews?
**A:** 10 read-only reviewers wrote to `docs/archive/neon-review/`: WIN_STRATEGY, IS401-404, PUBLIC_SITE, ADMIN_PORTAL, FIELD_APP, CLIENT_AI_SECURITY and BRAND_PRESENTATION. The first 3 failed on Google verification and were relaunched.

**Q:** Figma limits?
**A:** The Starter plan rate-limits MCP/API edits. After the cap, the AI edited FigJam through the browser tab logged in as Parker.

**Q:** What are the standing rules?
**A:**
- Keep `docs/COMMAND_CENTER.md` updated after anything completes.
- Stop writing plans after `MASTER_ACTION_PLAN.md`.
- Polish only the ~12 demo screens.
- Freeze at Thursday noon.
- The premium UI build (workflow `w2ndo1li2`) stays paused until Parker says "resume the build."

**Q:** Simpli Soap service project?
**A:** Done (due 2 PM Mon). The memo math checked out: startup $12,430, COGS $0.58/bar, break-even 3,750 bars/month. `docs/context/SERVICE_PROJECT_PITCH.md` was converted to USD (~8.4 SBD per USD). No portal receipt was verified.

---

## 2) Decision log

| # | Decision | Who | When | Status |
|---|---|---|---|---|
| 1 | AI roles: Neon drafts, Opus directs, Fable oversees with final say | Parker + AI director | 11-30 | active |
| 2 | Keep the team's personas (Sela Monlux donor, Samuel Ini worker) over Neon's Samuel Talo / Claire Bennett | Parker | 11-30 | active |
| 3 | Persona 1 renamed from "Ty Monlux" to "Sela Monlux (fictional)"; Samuel Ini marked fictional; AI photos for both | AI director / Parker approved | 11-30 19:42 | active |
| 4 | Promote AI triage and the Wi-Fi toggle to Must | AI director | 11-30 | superseded (Wi-Fi toggle back to Should per Fable; AI triage stays Must) |
| 5 | CMS editor and Wi-Fi toggle are Should | Fable | 11-30 19:29 | active |
| 6 | Card payments stay Won't Have | AI director | 11-30 | active |
| 7 | Matrix shows columns 1-2 Monday; columns 3-5 Thursday | AI director | 11-30 | active |
| 8 | Monday lanes: Liam matrix/export, Spencer Trello/journey/5 Whys, James personas/wireframe photos, Parker MoSCoW/OKR/Impact Map | AI director | 11-30 | active (Monday only; replaced an earlier lane split) |
| 9 | Fable GO WITH CHANGES: soften 5 matrix rows, SRCA to SR&C, journey retitle with consent before photo, AWS marked "planned" | Fable, applied by AI director | 11-30 19:29-19:42 | active |
| 10 | Add Trello cards for Tue hello-world, Wed pitch deck, Thu rehearsal (48 cards) | Fable / AI director | 11-30 19:29 | active |
| 11 | Use the T3 browser panel for Trello instead of the connector | Parker | 11-30 20:04 | active |
| 12 | Trello titles rewritten to sound student-written; labels IS 401-404/Client; goals moved into the board description | AI director | 11-30 20:10 | active |
| 13 | Burndown DoD = Done; Accepted by PO list placed before Done | AI director | 11-30 20:12 | active |
| 14 | Defer 4 missing cards to Tue planning, capacity 165 | AI director | 11-30 20:17 | superseded (scope now 176) |
| 15 | Service project done; pitch converted to USD only | Parker | 11-30 20:10 | active |
| 16 | OKR KRs split into single measures (KR1 none lost/duplicated; KR2 90%+ replies in 5 business days) | AI director | 11-30 20:52 | active |
| 17 | Keep `docs/COMMAND_CENTER.md` continuously updated | Parker | 11-30 20:56 | active |
| 18 | Apply Neon humanize review (26 wording + 4 requirement fixes; 5-day flag to Must; data minimization and AI rules added) | AI director | 11-30 20:59 | active |
| 19 | Default helper model is Opus medium; Sol reviews every major output | Parker | 11-30 21:25 | active |
| 20 | Brand guardrails (no flag layout, CARE look-alikes, poverty imagery, kids as hero, etc.) | Research + Sol | 11-30 22:02 | active |
| 21 | Round 2 brand direction: lead with "Water Close to Home" | Sol | 11-30 22:01 | superseded (team uses the people-and-hand flag-color mark) |
| 22 | Logos say SRCA | AI director | 11-30 22:57 | superseded (#23) |
| 23 | Brand text is SR&C; the domain is srca.life | Parker | 11-30 23:45 | active |
| 24 | Stack: Node/Express; AWS Sydney ap-southeast-2; srca.life domain | Team | 11-30 23:43 | active |
| 25 | Photos: S3, compressed on the phone, presigned uploads (tus dropped) | Spencer | 11-30 | active |
| 26 | No NAT; VPC 10.20.0.0/16; RDS db.t4g.micro; CloudFormation VPC; Secrets Manager; SES with DKIM/SPF/DMARC | Spencer | 11-30 | active |
| 27 | Redraw the logo as an original vector, then hand-rebuild it in Figma with a provenance note | AI director | 11-30 23:44 / 12-01 | superseded (#44) |
| 28 | Burndown scope raised to 176 with Parker's Done-today cards | Parker | 11-30 23:45 | active (board capacity still needs updating) |
| 29 | Palette locked to flag colors; yellow is an accent only; League Spartan + Montserrat; system fonts in the field app | Parker/team | 11-30 23:55 | active (font now open, see open questions) |
| 30 | Parker's 6 Monday cards go straight to Done (skipping PO acceptance); tell Liam | Parker | 12-01 00:48 | active |
| 31 | Repo layout: one app with `/`, `/admin`, `/field`; shared DB, auth and S3 | AI director | 12-01 00:59 | active |
| 32 | Roles admin/editor/viewer; AI switch ships OFF; TOTP-only MFA | AI director | 12-01 00:59 | active |
| 33 | Build in `ParkerMorris11/INTEX` `app/` on `feature/app-scaffold`; no push or PR without Parker | Parker | 12-01 01:06 | active |
| 34 | Neon drafts a baseline plan in `docs/neon-baseline/`; its fixes are held until the Claude build finishes | Parker / AI director | 12-01 01:11-01:21 | active |
| 35 | Hours logged manually on Trello (6 h + 7.5 h) | AI director | 12-01 | superseded (#46) |
| 36 | Night order: AWS first | AI director | 12-01 03:40Z | superseded (#37) |
| 37 | **AWS owned by Spencer**; Parker's night is app work only | Parker | 12-01 03:53Z | active |
| 38 | No Arc React or Pro; rebuild the free MIT pieces in EJS/CSS | AI director | 12-01 03:52Z | active |
| 39 | 3 competing home-page directions (Claude, Neon, Sol), judged side by side | AI director | 12-01 03:52Z | active (the UI build is paused) |
| 40 | Design spec v2 (Fraunces + Montserrat, navy stat band, rise line, yellow 2%) | AI design research | 12-01 04:13Z | proposed (needs Liam/Parker OK) |
| 41 | Previewing a role requires holding all of its permissions; per-photo consent defaulting to `internal_only`; pins rounded to ~11 km; seeds invent no facts | Fix round 1 | 12-01 | active |
| 42 | Nothing committed or pushed without Parker; Sol reviews before push | AI director | 12-01 | active |
| 43 | Premium UI build (`w2ndo1li2`) paused until "resume the build" | Parker | 12-01 ~04:49Z | active |
| 44 | **Logo is the team's own; the ownership flag is closed permanently** | Parker | 12-01 05:07Z | active |
| 45 | Ownership: Liam public/brand, Spencer admin/DB/AWS, James field/AI, Parker auth/MFA/roles/security | AI director (from tips) | 12-01 05:00Z | active (proposed) |
| 46 | Hours only through live Trello timers | AI director | 12-01 05:02Z | active |
| 47 | Rank work by rubric points per hour; no more plans after MASTER_ACTION_PLAN; polish ~12 demo screens; freeze Thu noon | Reviewers consensus | 12-01 05:00-05:03Z | active |
| 48 | Pitch thesis: "Every number has a receipt" | Fable / AI director | 12-01 05:03Z | active |
| 49 | Deploy live on https://srca.life by Tue Dec 1 night | Reviewers consensus | 12-01 | active |
| 50 | Keep the required AI disclosure listing all AI tools | AI director | 12-01 | active |
| 51 | Build brand kit v2 without changing the logo artwork; 3 judges pick the font; remove the "confirm with instructor" box | Parker / AI director | 12-01 05:10 | active |

---

## 3) Key facts sheet

### Deadlines

| When | What |
|---|---|
| Mon Nov 30, 2:00 PM | Simpli Soap service pitch (done) |
| Mon Nov 30, 11:59 PM (target 11:30) | Liam submits the FigJam PNG plus FigJam and Trello links on intex.schuetzler.net (401-43 to 401-45) |
| Tue Dec 1, 9 AM | 4 DB-shaping decisions and the schema session |
| Tue Dec 1, ~12 PM | Brand and logo lock (Tuesday's 3 AI UI options depend on it) |
| Tue Dec 1, 6 PM | Domain fallback decision (moot now that srca.life is on Route 53) |
| Tue Dec 1, night | HTTPS deploy on srca.life; IS 402 schema on RDS (no redo after Tuesday) |
| Wed Dec 2, 10 AM | Login and roles working |
| Wed Dec 2, 2 PM | Core demo deployed (field entry, approve, live number and map) |
| Thu Dec 3, noon | Feature freeze |
| Thu Dec 3, 9 PM (team target) / 11:59 PM (official) | Everything submitted, including `/brand/` in the IS 403 zip |
| **Fri Dec 4, 3:00-3:45 PM, TNRB 1216** | **Presentation: 20 min pitch and demo, then 5 min Q&A** |

### URLs and accounts (no secrets)

- Live site (planned): https://srca.life (Route 53; registrar unknown, only Spencer or the buyer knows)
- Trello: https://trello.com/b/xs9etxoz/2026f-intex-4-07 (private; all 4 members; Parker admin/guest)
- Brand kit artifact (v1): https://claude.ai/artifact/53D2UNasUsVnWZeAb5XfC6
- Repo: `ParkerMorris11/INTEX`, branch `feature/app-scaffold`, code in `app/`
- AWS: region `ap-southeast-2`; stack `srca-network`; Parker has an admin IAM console user (**the password was exposed in chat: rotate it and enable MFA**). Spencer is the intended second admin and AWS owner.
- Trello plugin IDs: time tracker `5c592ae4d74ac4407f4e3af3`, points `59d4ef8cfea15a55b0086614`

### Numbers with source

| Number | Meaning | Source |
|---|---|---|
| 105 / 450+ | WASH stations / people served (stored as 450, display "450+") | Client deck Nov 2026, slides 3-5 |
| 977 | Children and youth on school fees | Client deck |
| 110 | Local employees (the brief says ~115; conflict open) | Client deck |
| 65 | Widows and single mothers on food support | Client deck |
| 600+ | Microloans, mostly failed | Kickoff / deck |
| 90% | Share of Orchard Charities funding going to WASH and education (not an impact score) | Kickoff |
| ~17% | Share of people who have power | FigJam, checked against kickoff |
| 266 | Requirements (IS401 90, IS402 22, IS403+client 80, IS404 31, other 43); ~25% overall | `docs/rubric/`, `docs/REQUIREMENTS_PROGRESS.md` |
| 55 cards / 176 pts / 35 done | Trello | Board review 12-01 05:02Z |
| ~990-1,000 islands, more than 60 languages | Solomon Islands | Branding research |
| ~28,500 visitors (2025) vs Fiji ~986,000 | Tourism | Branding research |

### Latest status (12-01 ~05:10)

- Requirements: ~25% overall (IS 401 43%, IS 402 16%, IS 403 ~12%, IS 404 ~18%, presentation 27%)
- Branding: ~82%
- Monday deliverables: ~85%
- Burndown: 35/176

### Key docs

`docs/COMMAND_CENTER.md`, `docs/BIG_PICTURE_DIRECTION.md`, `docs/archive/FABLE_WIN_PLAN.md`, `docs/context/STUDENT_TIPS.md`, `docs/REQUIREMENTS_PROGRESS.md`, `docs/REPO_STRUCTURE.md`, `docs/WEBSITE_MASTER_PROMPT.md`, `docs/WEBSITE_LAYOUT.md`, `docs/SITE_CONTENT_INVENTORY.md`, `docs/AWS_STATUS_AND_NEXT_STEPS.md`, `docs/archive/TONIGHT_PLAN.md`, `docs/archive/sol-plan/`, `docs/neon-ui/`, `docs/archive/neon-review/`, `docs/specs/` (James's specs), `docs/branding/`, `docs/design/research/`, `docs/archive/grading/`, `docs/updates/`. Pending: `docs/MASTER_ACTION_PLAN.md`, `docs/design/research/GALLERY_PICK.md`.

---

## 4) Corrections & reversals

| What changed | From | To | Why |
|---|---|---|---|
| Team number | 4-17 | 4-07 | Board typo |
| Persona 1 name | Ty Monlux | Sela Monlux (fictional) | Stickies say "her business" and the justification says Sela |
| Board text | SRCA | SR&C | Brand name; srca only in the domain and code |
| Logo text | SRCA (22:57) | SR&C (23:45) | Parker reversed it; `&` can't go in a URL, so the domain stays srca.life |
| World Vision | "lost" funder | Warm partner lead / prospect | The original claim was unsupported |
| 90% | Efficiency or impact score | Share of funding to WASH and school fees | Fact check |
| Wi-Fi toggle | Promoted to Must | Should | Fable: the team's idea, not the client's |
| Won't Have justification | Claimed an unbuilt app "passes," Android 8-11 as fact, 30% phone figure | Rewritten | Unsupported claims |
| Palette | AI's soft ocean/lagoon/gold | Exact flag colors | The team likes the flag colors |
| Logo ownership | Redraw, then hand-rebuild with provenance | Team's own, flag closed | Parker drafted the first visual |
| Burndown capacity | 157, then 165 planned | 176 | More cards added (the board still shows 157) |
| Trello hours | Manual 6 h + 7.5 h "saved" | 0 (wiped) | The power-up supports live timers only; the AI was wrong |
| Wireframes on FigJam | 3 | 2 of 4 | Photos slipped; Monday dropped from 92% to ~85% |
| AWS owner | Parker (split 0-5 / 6-9) | Spencer | Parker's call at 03:53Z |
| Night plan | AWS first | App work only | AWS moved to Spencer |
| Seed data | Invented 2021-22 dates, revenue, regions | No invented facts; "Pilot (planning)"; DEMO labels | SR&C started in 2025 |
| Photo consent | One entry-level "website" consent published all photos | Per-photo consent, default `internal_only` | Privacy bug |
| Preview-as-Role | Leaked donor CSV, children's names, AI settings | Requires holding all of the role's permissions | Security review |
| Domain typo | scra.life | srca.life | Typo |
| Trello connector | Believed connected | Refused sign-in; browser used instead | Auth replaced |
| Research facts | ~900 islands, ~70 languages, Marovo "largest saltwater lagoon" | ~990-1,000 islands, more than 60 languages, largest double-barrier lagoon | Sol fact check |
| "Happy Isles" | Used positively | Ruled out of the brand | Sol |
| Kit icon origin | Canva | Design.com AI inspiration | Parker clarified |
| Janis quote source | Kickoff recording | Team's founders playbook | Verify before public use |
| Branding % | ~78% claimed | 67% strict, now ~82% | Counted against requirements |
| Spencer's update | Language and PO/SM undecided | Already decided (Node/Express; Liam PO, Spencer SM) | Earlier decisions |
| UI build | Feared half-restyled files | `app/` is clean | IS 403 reviewer check |
| Copy | "450," "in villages," "run by widows," "local schools and teachers" | "450+," members' homes, sourced wording | Not backed by the deck |

---

## 5) Open questions and who should answer

| # | Question | Who answers |
|---|---|---|
| 1 | Font: League Spartan + Montserrat (v1 guide) or Fraunces + Montserrat (spec v2, Neon's vote)? Needed before the UI build | Kit v2 judges recommend; **Liam / Parker** pick |
| 2 | "SOLOMON RISE AND CARE" vs "Rise & Care" in the logo; write the choice into the guide | Liam / Parker |
| 3 | Do flag colors feel right for a nonprofit (risk of a government look)? | **Devin** |
| 4 | Employee count: 110 (deck) or ~115 (brief)? | Devin |
| 5 | Raw program records (by province, date, program); is 977 this school year; WASH station locations and working/broken status | Devin |
| 6 | Consented photos, real unit costs, program/overhead split, registration and legal status, board names, partners, named contact, reports | Devin (Liam sends the email draft after review) |
| 7 | Why the rename from Bridge to Rise & Care? Confirm the Janis quote and Church growth figures | Corey / Devin |
| 8 | Does Honiara re-type field reports or keep paper ledgers? Does one officer handle both WASH and schools? | Corey / Devin |
| 9 | Is "Monlux" a real person's surname? Was Ty or Sela intended? | Team (James) |
| 10 | Missing hand-drawn wireframes (Parker, James, Spencer), labeled by author, before the PNG export | Parker, James, Spencer |
| 11 | Set burndown capacity to 176, move 3 cards to Done, move AWS card owners to Spencer, add IS 402 cards, log hours live | **Spencer** |
| 12 | Tell Liam that Parker's cards skipped PO acceptance; give Liam's home-page card points; label 4 cards | Parker / Liam |
| 13 | Do the Trello screenshots reflect the true pre-work state? | Liam / Spencer |
| 14 | Rotate the IAM password and enable MFA | **Parker** |
| 15 | Which registrar holds srca.life (affects DNSSEC/ACM steps)? | Spencer |
| 16 | Optional hello-world deploy early for Tuesday's HTTPS deadline | Spencer |
| 17 | Where do the ERD and SQL script get turned in? | Ask in #intex (instructors) |
| 18 | Does is404.net DNS support SPF/DKIM/DMARC? (likely moot with srca.life) | Spencer |
| 19 | Show 450+ as display text (stored as 450)? | Liam |
| 20 | Show or hide "Pilot (planning)" businesses? | Liam / Devin |
| 21 | Footer line "Help never depends on what anyone believes": client OK or cut | Devin / Liam |
| 22 | home-v2 choices (white "Give monthly" hero button, 65 as a sentence, no separate map section) and the rise-line motif | Liam / Parker (motif: SR&C leaders) |
| 23 | University Project Board in Won't Have needs a Thursday justification | Liam |
| 24 | Donor persona focuses on business sponsorship, but 90% of funding is WASH/education; is the story split OK? | Team / Fable |
| 25 | When to resume the paused UI build | Parker |
| 26 | Push `feature/app-scaffold` or open a PR into main? | Parker (after Sol review) |
| 27 | Workload rebalancing; confirm the proposed ownership areas | Team call |
| 28 | Simpli Soap: verify the portal receipt; does the memo review warrant a resubmit? | Parker |
| 29 | Pending results: Sol brand guide review, MASTER_ACTION_PLAN.md, GALLERY_PICK.md | AI agents (in progress) |
| 30 | Fix the v1 guide's broken image paths and the internal path showing; 16px favicon redraw | Liam (kit v2 covers most) |
| 31 | Amend SRC_DESIGN_SPEC_V2.md to match the layout overrides | Liam |
| 32 | Pijin field-app labels (girap, lukaotem, tugeda) need Honiara approval | Devin |
| 33 | Tagline choice; faith symbol (default no) | Team / Devin |
| 34 | Neon baseline bugs not yet confirmed fixed (field API `details` column, `fep.entry_id`, `i.pillar`, "Partner-Donor," `closed_at`, seed path, Viewer CRM POST) | Parker / AI build (verify against current `app/`) |

---

## 6) Verification (2026-11-30, checked against thread parts 1-7)

**Checked and confirmed (25 claims):**
- Build: 23/23 tests and 43/43 smoke checks; all 21 pages load with no console errors; field app 110-140 KB; migrations 001-008, 27 tables, `field_entry_conflicts`; 8 permission keys; IS 403 reviewer found no half-restyled files.
- Trello: 35/176 burndown, capacity still 157; points Parker 52 / James 45 / Spencer 41 / Liam 38; hours James 6.3, Liam 2.9, Spencer 0, Parker 0; wireframes 2 of 4; Monday deliverables ~85%.
- MoSCoW 29/8/7/6 to 27/10/7/6; workload ~16-20 vs ~11 hrs/day; Prof. Hilton no-redo after Tuesday.
- AWS: VPC 10.20.0.0/16, ~$55-100/mo without NAT, $50 budget alert.
- Brand: Neon 5.5/10, favicon.svg 27 KB, yellow focus ring 1.47:1, palette hex values, 39 sites studied, Arc Pro $149/yr.
- Simpli Soap: $12,430 startup, $0.58 COGS, 3,750 bars/month break-even.
- Presentation: Fri Dec 4, 3:00-3:45 PM, TNRB 1216; Corey's "core of what we're doing today."

**Superseded decisions confirmed and marked:**
- SRCA on logos (22:57Z) reversed to SR&C at 23:45Z.
- AWS owner moved from Parker to Spencer at 03:53Z.
- UI build paused around 04:49Z until "resume the build."
- Manual Trello hours (6 h + 7.5 h) wiped by the live-timer-only Time Tracker (05:02Z).
- Logo ownership: Parker settled it at 05:07Z ("I drafted the first visual... claim it as ours"). The redraw/provenance advice is superseded.

**Fixed:**
- Header: every timestamp in the source is UTC. The old note said some were local MT and placed the thread on "Tue Dec 1 early hours." It actually ran Mon Nov 30, about 12:07 PM to 10:15 PM MST.
- World Vision: "prospect asking for a website" was not in the source. It now reads "warm partner lead" (the source says "partners like World Vision").

**Secrets:** none found. The IAM sign-in URL, account ID and username from the thread were left out on purpose. The note only says to rotate the password.
