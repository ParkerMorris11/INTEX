# Build Command Center: Team 4-07

> **Status here is old (Mon Nov 30).** This board was written before the app was built. For what to build next use [`plans/BUILD_ORDER.md`](plans/BUILD_ORDER.md). The decision log (D1–D8) is still useful.

Last updated: **Mon Nov 30, evening.** Nothing is built yet, so every bar starts at 0.
- Team tracker (screenshots, PNGs, daily checklist): [`COMMAND_CENTER.md`](COMMAND_CENTER.md)
- Big picture: [`WHOLE_PROJECT_ON_A_PAGE.md`](WHOLE_PROJECT_ON_A_PAGE.md)

## TL;DR
- **19 build items, each with "done means…" checkboxes.** A bar only moves when a box gets ticked, and only after someone else has checked it live or seen the file submitted.
- **Next gate: Tue 11:59 PM.** Hello-world on our own domain over HTTPS, writing to the database.
- **Settle 5 decisions at Tue 9:00** before the schema session: field-staff role, photo storage, map library, receipt currency, app repo.
- **Already decided (Mon):** MFA once per new device for all staff (expiring, revocable trust). AI is built but ships **off**. Rules, templates and a $0 donor fact sheet always work, and the AI runs through AWS Bedrock with no key to expire (D8).

---

## 1. Gates (check these off in order)

**Tue 9:00: before anyone clocks in**
- [ ] Spencer adds the 4 deferred cards (live numbers + dashboard · About/Accountability placeholders · DB roles + grants · grader test logins) and sets burndown capacity to 165
- [ ] Liam screenshots Tuesday's sprint
- [ ] Decisions D1–D4 + D6 settled (§4)
- [ ] Parker asks #intex: is404.net record types (for the HTTPS cert) + how faculty want grader logins
- [ ] Parker confirms our AWS account allows ap-southeast-2, IAM users, and Bedrock model access in Sydney (for D8)
- [ ] Parker requests the HTTPS certificate (ACM, same region) right away, so DNS validation has all day to finish

**Tue noon**
- [ ] `schema.sql` committed (Spencer)
- [ ] Repo scaffold pushed, all 4 can run it locally (Parker, target 10:30)

**Tue 6 PM**
- [ ] is404.net works for us, **or** we buy a domain (about $12)

**Tue 11:59 PM: hello-world**
- [ ] Our domain loads over HTTPS, and http:// redirects to https://
- [ ] One test row is written to RDS from the live app
- [ ] First PR (feature → main) merged
- [ ] Schema loaded on RDS through `npm run db:migrate`, with seed data loaded once by hand (not on every deploy)
- [ ] Tuesday PNG submitted by 11:59 PM (Liam). This is due no matter what happens with AWS

**Wed 10 AM: login + roles**
- [ ] Login works on the live site with a secure cookie (sessions stored in Postgres, not server memory)
- [ ] Logged-out and wrong-role requests are blocked on the server (tested with a viewer login)
- [ ] *Audit rows get tested with the features that create them: approve at 2 PM, CSV export with the CRM. MFA can wait until after 2 PM.*

**Wed 2 PM: the spine**
- [ ] A field entry made on a phone shows up as pending in the review queue on the live site
- [ ] Approving it changes a Home number and adds a map pin on refresh, and writes an audit row
- [ ] Working-page proof captured (URL + UI screenshot + DB row)
- [ ] Wednesday PNG submitted by 11:59 PM (Liam)
- *Wed night's phone run can skip photos. The full 10-entry test with photos happens Thu before noon.*

**Thu noon: feature freeze**
- [ ] The 5 user-test changes are shipped
- [ ] Photo upload done and the 10-entry airplane test (with photos) passed
- [ ] Anything unfinished moves to the scope-cuts list with a reason

**Thu 3–5 PM: hostile pass on the live site (§6)**
- [ ] Whole team runs §6. Fixes land before the 6 PM last-fix cutoff, then get retested

**Thu 9 PM: everything submitted**
- [ ] IS 401 Thursday PNG
- [ ] IS 402 Excel + ERD + `.sql`
- [ ] IS 403 zip + live URL
- [ ] IS 404 PDF
- [ ] AI disclosure
- [ ] Then a quick re-check of §6 on the live site, plus the backup demo video

---

## 2. Progress

*These are **build-only** numbers. Whole-class progress (including the FigJam boards and Monday work) stays in [`COMMAND_CENTER.md`](COMMAND_CENTER.md).*

| Area | Build progress | Items counted |
|---|---|---|
| **Overall build** | `░░░░░░░░░░░░░░░░░░░░` **0%** | all items |
| IS 401 (build evidence) | `░░░░░░░░░░░░░░░░░░░░` **0%** | B16, B17 |
| IS 402 | `░░░░░░░░░░░░░░░░░░░░` **0%** | B02, B14 |
| IS 403 | `░░░░░░░░░░░░░░░░░░░░` **0%** | B01, B03–B11, B15, B18, B19 |
| IS 404 | `░░░░░░░░░░░░░░░░░░░░` **0%** | B12, B13 |
| Presentation prep | `░░░░░░░░░░░░░░░░░░░░` **0%** | B17 |

**How we calculate it (so nobody can fudge it):**
1. **Each item's % = boxes ticked ÷ boxes in its "done means" list.** "In progress" counts for nothing until a box is ticked.
2. **A box gets ticked only when someone other than the owner has seen proof.** Proof can be:
   - a test on the **live site** (not localhost)
   - a checked file (diagram, test record, repo)
   - a **submission receipt**

   Add a few words on what they saw next to the box.
3. **Class % = weighted average of its items,** using each item's weight (roughly its Trello points). The overall build % counts each item once, even when it shows up under two classes.
4. **The list of boxes is fixed as of Tue 9 AM.**
   - Cutting something doesn't remove its boxes. It stays unticked and goes on the scope-cuts list.
   - No new boxes get added just to look busy.
5. **Bars have 20 blocks, 5% each.** Round down: 38% is `███████░░░░░░░░░░░░░`.
6. **If something breaks after it was ticked, untick it.** Put any blocker next to the % in the snapshot board.
7. **This is a checklist, not a grade.** For the grade, use the self-grading scorecard in the rubric.

**Status words:** `not started` · `in progress` · `done` (every box ticked) · `blocked` (write what it's waiting on).

## 3. Snapshot board

| ID | Item | Owner | Weight | Status | % |
|---|---|---|---|---|---|
| B01 | Repo + scaffold | Parker | 3 | not started | 0 |
| B02 | Database schema + migrations | Spencer · Parker | 5 | not started | 0 |
| B03 | Login, roles, MFA, audit log | Parker | 5 | not started | 0 |
| B04 | Field entry form | James | 5 | not started | 0 |
| B05 | Offline outbox + sync | James | 8 | not started | 0 |
| B06 | Photo storage + consent-checked images | James · Parker | 3 | not started | 0 |
| B07 | Review queue + consent | Spencer | 5 | not started | 0 |
| B08 | Live stats + staff dashboard | Spencer · Liam | 3 | not started | 0 |
| B09 | Public site + brand | Liam | 5 | not started | 0 |
| B10 | Impact map | Liam | 5 | not started | 0 |
| B11 | Inquiry form + lite CRM | Spencer | 8 | not started | 0 |
| B12 | AWS: VPC, RDS, Beanstalk, domain, HTTPS | Parker | 13 | not started | 0 |
| B13 | IS 404 PDF + live evidence | Parker | 5 | not started | 0 |
| B14 | IS 402 Excel, ERD, SQL | Spencer | 11 | not started | 0 |
| B15 | Triage, templates, donor fact sheet + AI switch | **TBD at Tue 9:00** (James proposed; memo + COMMAND_CENTER say Spencer) | 5 | not started | 0 |
| B16 | IS 401 build evidence (Tue/Wed boards) | Liam | 8 | not started | 0 |
| B17 | Presentation + demo | Liam + all | 5 | not started | 0 |
| B18 | Release: code comments, security basics, zip, URL, live QA | James *(proposed; Trello says Parker)* | 3 | not started | 0 |
| B19 | Handoff docs for SRCA | Spencer | 3 | not started | 0 |

Thursday FigJam work (matrix cols 3–5, retro, honest self-eval, hours table) stays in [`COMMAND_CENTER.md`](COMMAND_CENTER.md), not here.

---

## 4. Decision log

Settle D1–D4 and D6 at **Tue 9:00** before the schema session. They change the tables, and the scaffold can't start without D6. Write the decision and who made it next to each.

**D1. Field-staff role**
- **Recommended:** add a 4th role, `field`, that can only submit entries. Keep `admin`, `editor` and `viewer` exactly as the brief says.
- **Why:**
  - Field staff shouldn't be able to approve their own entries.
  - Faculty will test whether a `viewer` can change anything, and the answer should stay "no".
- **How login works offline:**
  - A cookie doesn't log anyone in offline. Offline, the phone just saves entries in the outbox, tagged with who made them.
  - Samuel signs in while online and gets a long session (days, not hours) stored in the database. Staff can end it if a phone is lost.
  - When signal returns, the outbox sends whatever is waiting, both when the app opens and when the phone reconnects.
    - If the server says his session expired, the outbox keeps everything and asks him to sign in again.
    - It only sends after **he** signs back in, never under someone else's login.
    - We don't promise uploads while the app is closed.
- **MFA for every staff role (admin, editor, viewer, field):**
  - Everyone enters an authenticator code the first time they sign in on a new phone or browser.
  - The app then remembers that device with a separate "trusted device" record that expires (30 days `[team to confirm]`) and that an admin can revoke.
  - Cleared cookies, an expired trust record, or a revoked device all mean entering the code again.
  - **Fallback:** if trusted devices aren't ready by Wed, everyone enters the code at every fresh sign-in, and we write that down as a known gap.
  - The point is that Samuel deals with MFA about once per phone.
- **Decision:** ✅ MFA once per new device for all staff roles, via expiring and revocable trusted devices · **by:** Parker, Mon Nov 30 (made more precise after Sol's review). *The field role itself still gets confirmed at Tue 9:00.*

**D2. Photo storage**
- **Recommended:** keep the compressed photos (about 150 KB each) in Postgres, served by a route that checks consent on every request and tells browsers not to cache them.
- **Why:**
  - No S3 or extra permissions for Parker to set up.
  - Withdrawing consent works instantly.
  - Nothing gets lost on the servers' temporary disks.
- **Alternative:** S3 with signed links. It's more standard, but it's another service to set up and explain.
- **Decision:** ______ · **by:** ______

**D3. Map library**
- **Recommended:** use whatever Prof. Anderson's Map API tutorial uses, as long as it keeps the public map page light. If the tutorial uses something heavy, use Leaflet + OpenStreetMap tiles (free, with attribution shown).
- **Why:**
  - It's what the IS 403 grader expects to see.
  - It keeps us near the <1 MB budget.
- **Check at 9:00:** which API the tutorial uses, and whether it needs a key.
- **Decision:** ______ · **by:** ______

**D4. Receipt currency**
- **Recommended:** save the amount exactly as the receipt shows it, with its currency code (most likely SBD). Show **USD** everywhere the team or judges see money.
  - Convert with one fixed rate stored in the database, with its date. The rate gets marked as our assumption.
  - The service pitch used about 8.4 SBD to 1 USD. `[VERIFY rate before Friday]`
- **Why:** the receipt stays true to the paper, and every number we present is in USD.
- **Decision:** ______ · **by:** ______

**D6. App repo** *(decide at 9:00: the scaffold can't start without it)*
- **Recommended:** a separate app repo that graders can see. This docs repo stays private.
- **Watch out:** if the repo is public, grader logins and MFA setup go in the portal notes, never in the README.
- **Decision:** ______ · **by:** ______

**D8. AI: build all three features, ship them off, nothing to maintain** *(Parker, Mon Nov 30; shaped by [Sol](archive/grading/SOL_AI_GUIDANCE.md) + [Neon](archive/grading/NEON_AI_GUIDANCE.md))*
- **The rule:** SRCA never *needs* AI. Everything works at $0 with no AI account. AI is a helper an admin can switch on, and nothing breaks if it stops working.
- **Always on ($0, nothing to maintain):**
  - **Rules sort every inquiry:** type from which Get Involved path they used, pillar from ticked boxes, value from the giving range, spam from the hidden trap + rate limit + link count, and owner from a routing table an admin edits in the admin site.
  - **Reply templates:** an editable first reply filled with the person's name and inquiry type. Staff edit it and send it themselves.
  - **Donor fact sheet:** pick a date range and get totals from **approved entries only**. Source links stay **inside the app**. This is the most useful piece for accountability to the Church and partners.
  - **"Copy summary" button (manual export, not integrated AI):**
    - It copies only approved, non-identifying totals with fixed labels, and hides small groups that could identify someone.
    - It never copies entry IDs, links, notes, names, locations or photos.
    - Staff paste it into an SRCA-approved tool, whose own terms and costs apply.
    - Tested with fake private data. If that test fails, the button is hidden.
    - Honest note: this does **not** count as built-in CL-E04.
- **Built but shipped OFF (admin switch: "Smart sorting (AI helper)", plus AI drafts):**
  - **How it connects:** AWS Bedrock in Sydney through the app server's existing AWS permissions. That means **no API key to expire or rotate**, and the cost lands on the same AWS bill. The model is a small one (Sol suggests Amazon Nova Lite). `[VERIFY on Tue: model access in ap-southeast-2]`
  - **Three helpers, in priority order:** (1) AI sorting suggestions: the real target. (2) AI-worded reply drafts and (3) AI-worded donor updates are **stretch goals**. A person approves everything, and nothing is ever auto-sent or auto-published.
  - **Schedule:** start the connector and the 30 labeled test inquiries Tue. Check Bedrock from the **deployed** app by Wed afternoon. After B07/B11, build triage first. Anything unproven gets cut at Thu noon, its boxes stay unticked, and the demo shows only what passed.
  - **What the AI receives:** only fields from a fixed safe list (categories, ranges, counts). Never names, contact details, raw messages, exact locations, photos or links.
  - **The app inserts every number and source link.** The AI only writes the wording around them.
  - **Safety limits:** each AI call is counted against a monthly limit (Sol suggests 500) before it runs, safely even when two requests arrive at once. The $1 AWS budget email is only an **alert, not a spending cap**. Triage gives up after 3 seconds, drafts after 8, and the rules/templates take over.
  - **What staff see:** `Off ($0/month)` · `Ready` · `Unavailable, using rules` · `Monthly limit reached`. Each inquiry shows a quiet badge: `Sorted by rules` or `Suggested by AI`.
  - **If AWS retires the model,** the switch just shows "Unavailable" and staff keep working on rules. A maintainer can swap the model later. Nothing auto-switches.
- **Cost:** AI off = $0 for AI (hosting still costs money, see B19). AI on = a few cents to well under $1/month at expected volume, by Sol's math. `[VERIFY rates, volume and token assumptions]` We'll publish that estimate with its input/output limits.
- **Access:** Parker proves model access and the processing region from the deployed server role `[VERIFY]`, granting only permission to call that one model.
- **30-inquiry test:** rules vs. AI on the same 30 hand-labeled inquiries. Report accuracy for type, pillar, value and owner, plus spam catches and how often fallback kicked in.
- **Cut order if behind:** AI donor wording → AI reply wording → AI sorting. Rules, templates, the fact sheet, privacy, the audit log and fallback are never cut. Honest note: each AI piece we cut may lower IS 403 criterion 8 (weight 8).
- **Judge pitch (60 s, adapted from Neon):** "We built AI that's cheap, optional, and can't break the site. Rules sort every inquiry for free and never expire. The AI switch is built, tested against the rules on 30 inquiries, and off by default, so SRCA's money stays focused on families until the numbers say AI is worth it."
- **Decision:** ✅ direction set · **Which AI helpers make it in:** ______ (Wed night, based on the gates)

**Also by Tue noon** (details in [`WHOLE_PROJECT_ON_A_PAGE.md`](WHOLE_PROJECT_ON_A_PAGE.md) §10):
- D5: no NAT Gateway
- D7: load rebalance

---

## 5. Build items

Each item has: owner · depends on · status · requirement IDs · **done means…** (the boxes we count).

### B01. Repo + scaffold
- **Owner:** Parker · **Needs:** D6 · **Status:** not started · **Due:** Tue ~10:30
- **Reqs:** 403-01, 403-12, 404-15
- **Done means:**
  - [ ] An app repo exists that graders can see, with all 4 of us as members
  - [ ] Express app with folders for `public/`, `admin/`, `field/`, `api/`, a database connection from env vars, and a `.env.example`
  - [ ] The README shows how to run it locally, and all 4 have run it
  - [ ] First PR (feature → main) merged, plus a short note on branch/PR rules

### B02. Database schema + migrations
- **Owner:** Spencer (schema) · Parker (deploy hook) · **Needs:** Tue 9:15 session, D1, D2, D4, B01 · **Status:** not started
- **Reqs:** 402-06, 402-07, 402-08, 402-09, 402-11 to 402-17, 402-20, 402-21, 402-22, 404-29
- **Done means:**
  - [ ] `schema.sql` + seed run clean on an empty Postgres, with tables from the list in the whole-project page §4
  - [ ] `npm run db:migrate` runs only **new** numbered migrations, one deploy at a time (database lock), using a separate migration login. It never re-runs the schema or the seed
  - [ ] Seed loaded **once, on purpose** (not on deploy): approved sample entries, an inquiry older than 5 business days, one login per role
  - [ ] The running app connects as a limited `srca_app` role (read/write data only, no table changes, no master user), and roles + grants are written down
  - [ ] Thursday: the submitted `.sql` + migrations rebuilt on a **throwaway** database (never the live one) with no errors. Schema changes since Tuesday are listed

### B03. Login, roles, MFA, audit log
- **Owner:** Parker · **Needs:** B01, B02 · **Status:** not started · **Gate:** Wed 10 AM (all but MFA)
- **Reqs:** 403-03, 403-05, 403-08, CL-C01, CL-C02, CL-F03, 402-17, 402-21
- **Done means:**
  - [ ] Login sets a cookie that scripts can't read, is HTTPS-only, and isn't sent by other sites (HttpOnly, Secure, SameSite). Logout clears it
  - [ ] Logged-out `/admin` redirects to login. A `viewer` doing POST/DELETE gets 403. A `field` user can only submit entries
  - [ ] Sessions are stored in Postgres (works across 2 servers) with an expiry, and the cookie stays Secure behind the load balancer ("trust proxy" set)
  - [ ] MFA (authenticator app) on every staff role at first sign-in on a new device. Trusted devices expire and can be revoked by an admin (D1)
  - [ ] A non-owner tests this before Wednesday night's phone run:
    - fresh browser asks for MFA
    - trusted browser doesn't
    - revoked trust asks again
    - grader logins work
    - an expired session keeps the outbox and only sends it under the original account
  - [ ] Security basics everywhere: parameterized SQL, server-side input checks, escaped output, CSRF protection on forms
  - [ ] Approve, reject, consent withdrawal, CSV export and role changes each write an audit-log row (ticked once B07 + B11 exist)
  - [ ] Grader logins for every role work, with MFA instructions sent the way faculty asked

### B04. Field entry form
- **Owner:** James · **Needs:** B01, B02, B03 (field login) · **Status:** not started
- **Reqs:** CL-D01, CL-D07, CL-C15, CL-C16, 403-10, 402-13
- **Done means:**
  - [ ] Entry types include WASH, school fee (receipt amount + currency per D4) and business metrics
  - [ ] Consent is captured per person shown **before** the photo is taken. A child's photo needs a guardian to say yes: a ticked "guardian agrees" box plus their name, not just a name
  - [ ] GPS fills itself, plus people served and a short note. Big buttons, plain words, works at 360 px wide
  - [ ] Timed: one entry takes under 2 minutes (write the real time down)

### B05. Offline outbox + sync
- **Owner:** James · **Needs:** B04 · **Status:** not started · **First real-phone run:** Wed night
- **Reqs:** 403-11, CL-D02, CL-D04, CL-D05, CL-D06, CL-D08, CL-D10, CL-D11, 402-14
- **Done means:**
  - [ ] Installs to the home screen (PWA) and opens with no signal
  - [ ] Offline entries wait in the outbox (tagged with the user) and send when the app opens or the phone reconnects. Sending one twice never makes a duplicate
  - [ ] Tested: session expired mid-outbox, a different person signing in on the same phone, and a retry after a dropped connection. Nothing lost, nothing sent under the wrong user
  - [ ] If two people edit the same record offline, both versions are kept and flagged in the review queue
  - [ ] **10-entry airplane test on a real Android, with photos: 10 arrive, 0 lost, 0 duplicates** (record it)
  - [ ] Every screen field staff use (login + field app) is under 1 MB on first load, with main content readable in under 5 s on Slow 3G (DevTools numbers saved)

### B06. Photo storage + consent-checked images
- **Owner:** James (phone side) · Parker (server route) · **Needs:** D2, B02, B04 · **Status:** not started
- **Reqs:** CL-D03, CL-D09, CL-C17, 402-16
- **Done means:**
  - [ ] Photos shrink on the phone (about 150 KB) with location data stripped, and upload one at a time with retry
  - [ ] Public images are only served through a route that checks the entry is approved **and** consent is still current. It says "don't cache", and the service worker never stores these images
  - [ ] After consent is withdrawn, the photo's direct URL stops working right away, tested on a browser that had already loaded it. (We can't erase copies someone already downloaded, and we say so honestly.)

### B07. Review queue + consent
- **Owner:** Spencer · **Needs:** B03, B04 · **Status:** not started
- **Reqs:** CL-C15, CL-C17, CL-C18, 402-09, 402-16
- **Done means:**
  - [ ] Pending entries are listed with photos, consent details and conflict flags. Only editor/admin can open it
  - [ ] Approve and reject work. A pending or rejected entry never shows publicly
  - [ ] Withdraw consent removes the photo/story from the public site and map right away

### B08. Live stats + staff dashboard
- **Owner:** Spencer (queries) · Liam (display) · **Needs:** B02, B07 · **Status:** not started
- **Reqs:** CL-B02, CL-B03, 403-04, 402-08
- **Done means:**
  - [ ] Every Home number is a live query on approved entries, with an "as of" date. Nothing typed in by hand
  - [ ] A new pending entry doesn't change the numbers. Approving it does (tested on the live site)
  - [ ] The logged-in dashboard shows at least one real metric plus the count of overdue inquiries

### B09. Public site + brand
- **Owner:** Liam · **Needs:** B01, chosen design (Tue) · **Status:** not started
- **Reqs:** 403-02, 403-09, 403-10, CL-B01, CL-B03, CL-B04, CL-B05, CL-B07, CL-B08, CL-B09, CL-B11, CL-F06, CL-F08, CL-A01 to CL-A05
- **Done means:**
  - [ ] Home, 3 pillar pages, Businesses (from database rows), Get Involved, Contact and Privacy are all live
  - [ ] About and Accountability are clearly marked placeholders, with nothing made up about SRCA *(partial credit for CL-B04/B08, and we say so)*
  - [ ] The logo kit + colors pass AA contrast and are used on the site. Before publishing, check every logo file says SRCA (no leftover SR&C lettering)
  - [ ] Lighthouse accessibility scores saved for 5 pages. Keyboard-only works on forms. No sideways scrolling at 360 px
  - [ ] Thin CMS: a staff member can edit and publish the Home mission text (draft → publish), or the CMS goes on the scope-cuts list with a reason

### B10. Impact map
- **Owner:** Liam · **Needs:** D3, B02, B07 · **Status:** not started
- **Reqs:** 403-06, CL-B06
- **Done means:**
  - [ ] Uses an external map API, centered on the Solomon Islands, showing 9 provinces + Honiara
  - [ ] Pins come only from approved entries and businesses. Rejected or withdrawn ones never appear
  - [ ] A popup shows details plus a photo only if consent is on file. Photos load only when opened

### B11. Inquiry form + lite CRM
- **Owner:** Spencer · **Needs:** B02, B03 · **Status:** not started
- **Reqs:** 403-07, 402-09, CL-B09, CL-B11, CL-B12, CL-C03, CL-C04, CL-C05, CL-C06, CL-C07, CL-C10, CL-C11, CL-C12, 402-11, 402-12
- **Done means:**
  - [ ] The form has the required fields + a consent checkbox, a hidden spam trap, and a rate limit (too many tries → blocked)
  - [ ] The same email twice makes one contact (case doesn't matter)
  - [ ] 5 statuses, notes, an owner, extra contacts, and filters by type/status/pillar/owner. Full create/read/update/delete
  - [ ] An inquiry with no reply after 5 business days is flagged (shown on the seeded example)
  - [ ] CSV export works for admin only (editor/viewer get 403) and writes an audit row. The auto-reply email is logged, not sent (scope cut, documented)

### B12. AWS: VPC, RDS, Beanstalk, domain, HTTPS
- **Owner:** Parker · second admin: Spencer · **Needs:** account check, D5 · **Status:** not started · **Gate:** Tue 11:59 PM
- **Reqs:** 404-01 to 404-14, CL-F05
- **Done means:**
  - [ ] Budget alert on. VPC `10.20.0.0/16` with public + private subnets in 2 AZs (build it with CloudFormation if we can; the +1 is counted in B13)
  - [ ] RDS PostgreSQL, not publicly accessible, in a subnet group of 2 private subnets in 2 AZs. Password in Secrets Manager, read through Beanstalk environment properties (check the platform supports this). The server role can read **only that one secret**
  - [ ] Beanstalk is load-balanced across 2 AZs (minimum 1) inside our VPC. Servers get a public IP and an internet route so they can reach AWS services without a NAT Gateway
  - [ ] Firewall rules: the app only accepts traffic from the load balancer, and the database only accepts the app on port 5432
  - [ ] Our domain + certificate: HTTPS works and http:// redirects (checked with `curl -I`)
  - [ ] Spencer has his own IAM user with MFA and has done one deploy himself
  - [ ] Daily backups on, and one restore tested **early Thu** into a separate private copy. Check a few rows, then delete the copy

### B13. IS 404 PDF + live evidence
- **Owner:** Parker · **Needs:** B12 live · **Status:** not started · **Capture evidence:** Wed–Thu morning, not at night
- **Reqs:** 404-03, 404-04, 404-15 to 404-30, 404-31
- **Done means:**
  - [ ] Captured while live: Beanstalk saved config (full text, no secrets), CloudShell `describe-subnets` + `describe-vpcs` output, RDS table screenshot with all 5 columns showing
  - [ ] URL of a real feature PR (with a description) included, along with the live URL
  - [ ] Handoff written: trust statement, security / reliability / scalability lists, labeled diagram, traffic flow, health-check + troubleshooting steps, every DB role + grant
  - [ ] Region + AZ reasons written up, plus a monthly cost range in USD with assumptions (incl. why no NAT Gateway)
  - [ ] PDF submitted
  - *Bonus, not counted in %:* CloudFormation template attached (+1, 404-31)

### B14. IS 402 Excel, ERD, SQL
- **Owner:** Spencer · **Needs:** Tue 9:15 session · **Status:** not started
- **Reqs:** 402-01 to 402-07, 402-10, 402-22, 401-53
- **Done means:**
  - [ ] Excel: UNF → 1NF → 2NF → 3NF, one tab each, with multi-selects (pillars, support types, photos, consents) split out
  - [ ] Surrogate keys added **only** on their own final tab
  - [ ] ERD shows every table, field, data type, relationship, cardinality and optionality. It's on Tuesday's FigJam
  - [ ] One `.sql` that creates and fills the database runs clean on an empty database
  - [ ] All three files submitted Thursday (upload slots confirmed in #intex)

### B15. Inquiry triage, reply templates, donor fact sheet + AI switch (see D8)
- **Owner:** TBD at Tue 9:00. James is proposed in D7; the direction memo and `COMMAND_CENTER.md` say Spencer. Update both files once decided. Parker enables the Bedrock model + server permission
- **Needs:** B11, B07 (approved entries), D8
- **Status:** not started
- **Reqs:** CL-E01 to CL-E08, 402-20
- **Done means:**
  - [ ] **Rules sorting:** every new inquiry gets a suggested type, pillar, value, spam flag and owner, with no AI. Admins edit the owner routing table in the admin site
  - [ ] Staff can override any suggestion. Each override logs the old and new value, who, when, and whether rules or AI made the suggestion
  - [ ] **Reply templates + donor fact sheet ($0):**
    - editable first reply per inquiry type
    - date-range fact sheet from approved entries, each figure linked to its source entry
    - "Copy summary" button copies only approved non-identifying totals (clipboard tested with fake private data)
    - nothing is ever auto-sent
  - [ ] **AI switch: a non-owner follows a saved live test:**
    - Off makes **no** model calls
    - On saves five checked suggestions, with the owner picked by our local routing table, not the AI
    - an override writes an audit row
    - only fake, safe-list payloads are captured, with no production prompt logging
    - a forced timeout and near-limit requests sent at once both fall back cleanly and never go over the limit
  - [ ] 30+ labeled inquiries saved with a rerun command. Report rules vs. AI: accuracy per field, spam precision and recall, and how often fallback kicked in
  - [ ] `docs/AI_PRODUCT_SPEC.md` (one page, plain English):
    - provider + model
    - exactly what data is sent
    - monthly cost in USD ($0 off)
    - how to turn it on and off
    - what to do if it says "Unavailable"
  - *Stretch, not counted in %:* AI-worded reply drafts and donor updates. If either ships, prove explicit logged approval, no automatic send or publish, and that the app (not the AI) inserts donor figures and links

### B16. IS 401 build evidence (Tue + Wed boards)
- **Owner:** Liam (Spencer for screenshots) · **Needs:** B09 design, B02, the spine · **Status:** not started
- **Reqs:** 401-46 to 401-55, 401-57 to 401-70
- **Done means:**
  - [ ] Tue: 3 AI designs × 3 screens with notes, the pick + why, ERD, architecture diagram, data-flow diagram
  - [ ] Wed: 5-page review (desktop with working parts circled and broken parts X'd, mobile, Lighthouse, error handling, heuristics)
  - [ ] Wed: working page proof (live URL + UI screenshot + DB table row)
  - [ ] Wed: real tester named + why them + 5 planned changes. All 5 shipped by Thu noon

### B17. Presentation + demo
- **Owner:** Liam (deck) + everyone · **Needs:** the spine, B13 costs · **Status:** not started
- **Reqs:** PRES-04 to PRES-18, AI-03 to AI-07
- **Done means:**
  - [ ] Deck + demo script follow the 6 parts of the demo story in the whole-project page §9, including live consent withdrawal
  - [ ] Backup video of the airplane-mode demo recorded (Thu evening)
  - [ ] Two timed rehearsals under 19 minutes, with phone screen-sharing tested (or a laptop offline fallback)
  - [ ] Each person has demoed a part they didn't build and answered a question on every layer
  - [ ] AI disclosure submitted Thu (separate from the in-product AI doc)

### B18. Release: comments, security check, zip, URL, live QA
- **Owner:** James *(proposed in D7; Trello card says Parker)* · **Needs:** feature freeze · **Status:** not started
- **Reqs:** 403-08, 403-12, 403-13, 403-14
- **Done means:**
  - [ ] Code comments explain *why* in every route and the offline/sync code
  - [ ] Clean zip: no `node_modules`, no `.env`, no secrets. Unzips and runs from the README
  - [ ] Live URL (our domain, HTTPS) submitted in its own portal slot
  - [ ] §6 hostile pass done Thu 3–5 PM, with results written down and the fixes retested

### B19. Handoff docs for SRCA
- **Owner:** Spencer · **Needs:** B12 costs, B15 AI doc · **Status:** not started
- **Reqs:** CL-F01, CL-F02, CL-F04, CL-F06, CL-F07, CL-F09, CL-F10, CL-F11
- **Done means:**
  - [ ] Build vs. buy for CRM, CMS and email, with a recommendation
  - [ ] Monthly running costs in USD (AWS + domain). AI is shown as $0 because it ships off, with the estimated extra if they switch it on. Also list the accounts SRCA should own
  - [ ] Short threat model + privacy notes (what we collect, why, who sees it)
  - [ ] Admin guide + runbook a non-developer can follow
  - [ ] Non-developer test: someone outside the team approves an entry and exports the CRM using only the guide. Email SPF/DKIM/DMARC is documented as the production step

---

## 6. Thursday 3–5 PM hostile pass (whole team, 30 minutes)

Run these against the **live** site before the 6 PM last-fix cutoff. Anything that fails gets fixed and retested, or goes on the honest known-issues list. Do a quick re-check after the 9 PM submit.

- [ ] `/admin` while logged out, and as a viewer: POST, DELETE, CSV export → all blocked
- [ ] Cookie flags (HttpOnly, Secure, SameSite) in DevTools
- [ ] SQL injection (`' OR 1=1 --`) and junk IDs in forms and URLs → no crashes (500 errors), no data leak
- [ ] A pending entry doesn't change Home. Approve it → it does. Reject → never shows
- [ ] Withdraw consent → the photo is gone from the page **and** from its direct URL
- [ ] Same email twice → one contact. Rapid submits → rate limited
- [ ] The 5-day flag is visible. CSV export shows up in the audit log
- [ ] 10 offline entries + reconnect → 10 in the queue, 0 duplicates
- [ ] Lighthouse accessibility + 360 px check on Home, Inquiry, Map, Admin, Field
