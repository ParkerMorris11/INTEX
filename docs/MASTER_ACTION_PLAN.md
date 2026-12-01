# Master Action Plan: Team 4-07 (SR&C)

> **Replaced as the working plan (Tue Dec 1).** The one build order is now [`plans/BUILD_ORDER.md`](plans/BUILD_ORDER.md). Read this file for background and reasoning, not for status.

Written Mon Nov 30, ~11:30 PM MT. Everything due **Thu Dec 3, 11:59 PM** (our target: **9:00 PM**). Present **Fri Dec 4, 3:00 PM, TNRB 1216**.
Merges `archive/FABLE_WIN_PLAN.md`, all 11 files in `archive/neon-review/`, `context/STUDENT_TIPS.md`, `archive/grading/BOARDS_REVIEW_MON_NIGHT_2.md`, `COMMAND_CENTER.md`, `REQUIREMENTS_PROGRESS.md`, `AWS_STATUS_AND_NEXT_STEPS.md` and the official brief. **This is the last plan document.** From here on we only write deliverables.

## TL;DR

- **Thesis: "Every number has a receipt."** A field officer records a school-fee receipt or WASH station on a cheap Android with no signal, an editor approves it, the public number moves, and anyone can trace it back to the entry. Winner = most rubric points + the presentation (`context/STUDENT_TIPS.md`), so we rank every hour by points + pitch impact.
- **The 3 things that matter most:**
  1. **Live on https://srca.life by Tue night.** This unlocks IS 404 (now ~8/100), Wednesday's working-page proof, and faculty's Thursday-night testing. Fix the 3 deploy blockers first: ALB port 8080, Secrets Manager wiring, and the 443 listener.
  2. **The phone → review → public number loop, proven on a real Android in airplane mode.** Run the 10-entry test, record a backup video, and make the trace-back ("How we count") work. This is the demo, Corey's #1 ask, and the acceptance test the brief names.
  3. **The pure-points turn-ins, submitted by Thu 9 PM:** the IS 402 workbook, ERD and SQL (0 of 60% done today), the IS 404 PDF, nightly PNGs, before-work screenshots, the AI disclosure and Trello hours from live timers only.

---

## 1. Self-score now → projected

These are our own estimates against the team rubrics in `docs/rubric/`. No official judging form is in the repo. "Projected" assumes the action list below gets done.

| Area | Now | Projected (Thu) | Source | Biggest gap |
|---|---:|---:|---|---|
| IS 401 | ~31/100 for the week (Monday alone ~62 → ~94 once the PNG and wireframes go in) | 92–96 | IS401_REVIEW | Monday PNG not submitted; 2 wireframes on the board, 4 needed; 4 irreversible before-work screenshots still ahead; Trello hours at 0 for Parker and Spencer |
| IS 402 | 38/100 | 92–96 | IS402_REVIEW | No Excel 3NF workbook (20), no surrogate-key tab (10), no ERD (15), no single tested `.sql` file (7.5 of 15) |
| IS 403 | ~67/100 | 90–95 | IS403_REVIEW | Not deployed, no zip, no audit-log viewer, no Preview button, 4 brief form fields missing, no logo, no WCAG proof |
| IS 404 | ~8/100 (+0.5 EC) | 96–100 (+1 EC) | IS404_REVIEW | Only Route 53 and the VPC exist. Three config defects will break or fail the deploy (see #9) |
| Presentation | ~5% prepared (not scored) | not scored by reviewers | COMMAND_CENTER, BRAND_PRESENTATION_REVIEW | No deck, no rehearsal, no real-phone test, no backup video |
| Client wishlist (CL-*) | Counted inside IS 403. Public-site build design 4.5/10 (the plan scores 8.6/10). The field app is our strongest asset | Public demo screens ≈ plan quality | PUBLIC_SITE_REVIEW, FIELD_APP_REVIEW | Public site is still the v0 scaffold; CL-E04 donor updates missing; multi-person consent and the story type missing |
| Brand kit | ~25% shipped (Neon) / ~75% researched (command center) | Full kit Wed AM | BRAND_PRESENTATION_REVIEW | Nothing locked or exported; header shows plain text "SR&C"; IP rights not yet transferable |

---

## 2. Where reviewers disagree, and what we decide

| # | Topic | What each source says | **Decision** |
|---|---|---|---|
| D1 | **Pre-logged Trello hours** | TONIGHT_PLAN pre-logged 7.5 h through the API (IS401 flags this as high audit risk). BOARDS_REVIEW_2 says the Time Tracker wiped API hours, so Parker shows 0. Fable: "stop logging ahead". | **Live Start/Stop timer only, one card at a time, starting now.** Never recreate past hours through the API. Note untracked Monday time in a card comment, and show it as a separate "not timer-tracked" line in Thursday's hours table so the table still matches Trello. |
| D2 | **Half-restyled files from the paused UI build** | COMMAND_CENTER says some view/CSS files "may be partly restyled". WIN_STRATEGY risk #1 assumes they are. IS403_REVIEW checked timestamps and found **none**: all files are consistent. | **Trust IS403's evidence, but lock it down.** Parker commits `app/` tonight as a baseline (it is untracked, so nothing can be diffed or reverted right now). The restyle restarts on the 12 demo screens only, with a Tue 6 PM gate: finished or reverted to that commit. |
| D3 | **AI scope** | Fable: rules + templates on, AI built and tested on 30, ships off; a $0 accountability report before any newsletter. IS403 / CLIENT_AI: build a $0 `/admin/donor-updates` with `[Entry #ID]` links (closes CL-E04). ADMIN_PORTAL: defer AI drafts and donor updates. CLIENT_AI: the current 30-inquiry test only checks routing, not accuracy. | **Ship:** rules triage (on), Bedrock triage (built, **off**), editable reply templates, and **one $0 accountability/donor-update report** with every figure linked to its entry. That one page is both Fable's change #4 and CL-E04. **Rewrite the 30-inquiry test** as a labeled rules-vs-Bedrock eval with a written report. **Defer** AI draft replies. Flip Bedrock live on stage only if it was smoke-tested on the deployed site by Wed 9 PM; otherwise show the eval table. AI is James's lane; Parker handles IAM and Bedrock permissions only. |
| D4 | **Fonts: Fraunces vs League Spartan** | Design Spec v2, PUBLIC_SITE_REVIEW and BRAND_PRESENTATION_REVIEW say Fraunces + Montserrat (two geometric sans faces read as a "student template"). The live app and the Many Hands concept use League Spartan + Montserrat. Water Close to Home uses Nunito Sans + Atkinson. | **Fraunces + Montserrat on the public and admin sites. League Spartan only as outlined paths inside the logo, never loaded as a web font. `system-ui` on `/field`.** The swap is a 15-minute token change, so it ships Tuesday even if the wider restyle is reverted. |
| D5 | **110 vs ~115 staff** | Brief: "about 115 employees". Client deck and seed: 110 local staff. Every reviewer says flag it, don't pick. | **The site shows "110 local staff (Nov 2026 program data)" from the DB.** Handoff and Q&A cite both sources. The question goes in Tuesday's Devin email. Nobody says "115" on stage. |
| D6 | **Logo: Many Hands vs Water Close to Home** | COMMAND_CENTER and Sol: Many Hands leads. REQUIREMENTS_PROGRESS BR-02 says Water Close to Home was picked. SOL_BRAND_REVIEW: Many Hands **fails at 16 px**. | **Liam locks it Tue 12:00 PM.** Many Hands if the widened finger gaps or a dedicated 16 px micro-cut pass a real phone check; otherwise Water Close to Home. Either way: a recorded human Figma edit pass, outlined text, and `kit-reference/` (the Design.com traces) kept out of every deliverable. |
| D7 | **Map pin precision** | PUBLIC_SITE_REVIEW: WASH pins are ~1 km and should be ~10 km. CLIENT_AI and the Brand review: home pins are ~11 km. **Verified in code:** the `public_map_pins` view (migration 008) rounds every non-business entry to 1 decimal (~11 km), so WASH is already ~11 km. Only `privacy.ejs` and `map.ejs` still *say* ~1 km. | **Keep ~11 km.** Fix the copy in both pages, remove `wash_station` from `SITE_ENTRY_TYPES` in `stats.js` so the code reads clearly, and drop `people_served` from individual pin popups. |
| D8 | **Field app size** | WIN_STRATEGY, the Brand review and IS403 say 140 KB. FIELD_APP_REVIEW measured 112,888 bytes (~110 KB raw, ~55 KB gzipped). Re-checked tonight: 112,888 bytes of files (140 KB is disk blocks). | **Say "about 110 KB, 55 KB compressed"** on slides and in Q&A. |
| D9 | **Who deploys** | AWS_STATUS and COMMAND_CENTER: Spencer owns all AWS. CLIENT_AI: Parker. Fable: Spencer, with Parker as second deployer. | **Spencer drives the AWS console. Parker owns the deploy-blocker code PR and becomes second deployer.** |
| D10 | **DB secrets** | AWS_STATUS / README: plaintext `PGPASSWORD` in Beanstalk env properties. IS404: this **fails 404-14 and leaks the password into the Saved Config PDF**; add a Secrets Manager loader. | **No plaintext passwords in env properties.** First choice: Beanstalk's native secret-backed environment properties (`aws:elasticbeanstalk:application:environmentsecrets`, which points at a Secrets Manager ARN; check it in the console Tue AM). Fallback: IS404's `loadSecrets.js` reading `DB_SECRET_ARN`. |
| D11 | **Beanstalk min instances; TRUST_PROXY** | AWS_STATUS: min 2, `TRUST_PROXY=1`. IS404 and `01_node.config`: Min 1 / Max 2 (the brief allows min 1); `TRUST_PROXY=2` (ALB + nginx). | **Min 1, Max 2 across 2 AZs. `TRUST_PROXY=2`.** Fix AWS_STATUS when it is next touched. |
| D12 | **ALB port** | `01_node.config:39` sets `Port: "8080"`. IS404: the app security group allows only port 80 from the ALB, so health checks fail. **Confirmed in the file.** | **Change to `Port: "80"`** (nginx), or open 8080 from AlbSg. Spencer and Parker pick one Tue AM. |
| D13 | **Cost range** | Spencer $55–100. IS404 $52–95. CLIENT_AI $45–104. | **Spencer runs the AWS Pricing Calculator for ap-southeast-2 on Wednesday.** That one range goes in the PDF, deck and handoff doc. Until then say "$55–100/mo estimate". |
| D14 | **Public site scope** | PUBLIC_SITE_REVIEW: about 21 h of full Rev 2 rebuild (19 page types, mega-menu, GiveStarter, thank-you pages). Fable: polish only the 12 demo screens. | **Fable wins.** Do the shell, Home, How we count, copy fixes and form fields. Cut the rest (see §4). |
| D15 | **Run-of-show order** | Fable: phone first. WIN_STRATEGY and the Brand review: public site first, then field. | **Phone first.** It *is* our requirement change #1 and the thesis. The Brand review's brand reveal, viewer-role check and consent-withdrawal 404 are merged in (§7). |
| D16 | **Name in documents** | IS404 says use "SRCA" in the PDF. Team rule (COMMAND_CENTER, memory): brand text says SR&C; "srca" only in domain, code and slugs. | **SR&C everywhere in text.** The PDF title reads "Solomon Rise & Care Association (SR&C)". |
| D17 | **`returned` vs `rejected`** | Brief: pending/approved/rejected. Schema: pending/approved/returned (fix-and-resend). IS402 and the Field review: justify it or add `rejected`. | **Keep `returned` and justify it** as requirement change #11. No new UI. |
| D18 | **Wireframe count** | IS401: 3 images. BOARDS_REVIEW_2: 2. | **Need 4, one per person, labeled by name** (5 images for Thursday's table). Parker, James and Spencer each add one tonight. |
| D19 | **AI disclosure and user-test owners** | REQUIREMENTS_PROGRESS gives the disclosure to James; the Brand review and IS401 give it to Liam. IS401: James runs the user test; Fable: Liam. | **Liam owns the AI disclosure** (James writes the product-AI section). **Liam books and runs the user test**; James times the field entry. |
| D20 | **Who presents AWS** | Fable and the Brand review: Parker presents handoff. Spencer built AWS. | **Parker presents handoff. Spencer is first to answer any deep AWS question** (§7 Q&A map). |

---

## 3. Requirement changes we propose to SR&C

These go in Thursday's Matrix columns 3–5 (Liam) and on one Friday slide. Every change needs a "because" tied to SR&C. **Do not claim "PWA instead of native" as a change:** the brief already asks for a PWA.

| # | Wishlist says | We change it to | Because | Built? |
|---|---|---|---|---|
| 1 | Public site first, field app third | **Field app first** in build and demo order | Corey: WASH + education tracking is "the core of what we're doing today… really hard for them today". Public numbers are worth showing only once the proof exists. | Order only |
| 2 | Entry types: visit, people served, business metrics, story | **School-fee receipt and WASH station first**, plus food support. Generic "people served" is split by program | 90% of funding goes to WASH + school fees. Corey's own example was photographing a school-fee receipt. Split totals cannot be double-counted. | Yes (story type added Wed, #40) |
| 3 | Headline results "calculated from approved entries" | **Every number is traceable:** a "How we count" view plus the entry list behind each number | "We have to provide accountability to them." A total without a trail is still just a claim. | Wed (#34) |
| 4 | AI donor newsletter from field data | **$0 accountability report first:** approved entries for a date range, every figure linked to `[Entry #ID]`, printable. AI wording is optional later | The proof is for the Church and partners like World Vision. A report they can file beats a newsletter, and it costs $0. Closes CL-E04. | Wed (#39) |
| 5 | Three AI features | **Rules + reply templates always on at $0. Bedrock triage built, tested on 30 labeled inquiries, ships OFF. AI draft replies deferred** | No developer after handoff, staff at about a seventh-grade reading level, and money should reach families, not API bills. Early partners deserve personal replies. The eval lets SR&C decide with data. | Triage yes; eval Wed (#43) |
| 6 | Photos with consent | **Proof is separate from publicity:** consent defaults to internal-only, so a photo can back a report without ever going online | WASH stations are built at members' homes (client deck slide 5). Accountability should not require putting a family online. | Yes |
| 7 | Impact map with GPS of each project | **Area-level pins (~11 km), never a home; no people counts on single pins** | Same reason, plus child safety. | Yes (copy fix Tue, #20) |
| 8 | Roles: admin, editor, viewer | **Add a submit-only `field` role. MFA once per trusted device, revocable** | Field officers should not reach admin. Staff "frequently lose phones and switch phone numbers", so SMS codes or a code on every login would lock them out. | Yes |
| 9 | University board with rubric scoring + milestone funding | **Open-problems list + pre-filled inquiry path. Scoring and milestone payments in Phase 2** | Grant software for a program with zero active grants pulls time away from the core. | Inquiry path yes; list optional (#54) |
| 10 | Staff edit any page with version history | **Structured fields with draft → publish → rollback; no page builder** | Staff cannot break layout or accessibility. | Yes (Home/About sections) |
| 11 | Review status pending/approved/**rejected** | **`returned` with a required note** (fix and resend) | A typo should not delete a field officer's visit. | Yes |
| 12 | Email from SR&C's domain | **Amazon SES on srca.life with SPF/DKIM/DMARC; log-only until AWS grants production access** | Never run a mail server. SES sits on SR&C's single AWS bill. | DNS Tue (#23) |
| 13 | (Infra) | **No NAT gateway**: app in public subnets locked to the ALB, RDS private | Saves roughly $32+/month for a small charity with no security loss. | Yes |
| 14 | CRUD on all tables | **Consent records are withdraw-only; staff accounts soft-deactivate only** | Hard deletes would destroy the audit trail and the legal proof of permission. | Yes |
| 15 | Photos "resume if interrupted" | **Resume per photo (~200 KB each), not byte-chunked** | S3 multipart needs 5 MB parts. Retrying one small photo by UUID is simpler and never duplicates. | Yes |

---

## 4. Cut list (say it on the honest-status slide)

| Cut from V1 | Keep in its place |
|---|---|
| University rubric scoring and milestone funding | Inquiry path (+ read-only open-problems list only if time allows) |
| AI draft replies; AI-written donor newsletter | Reply templates; $0 accountability report |
| Rev 2 on non-demo pages (About, Businesses, Privacy beyond copy fixes, Get Involved hub) | Working v0 pages with the new tokens and fonts |
| Mega-menu, hover-intent JS, GiveStarter widget, `/thanks/:path`, `forms.js` blur validation, StepLine, FAQ, province tables | Static header, server-side validation, the existing thank-you banner |
| Custom role builder in the demo; conflict-picker polish | The brief's 3 roles + field role; both versions flagged in the review queue (built) |
| Dark mode, share cards, Wi-Fi-only toggle polish, Pijin | Nothing |
| MFA backup codes | Runbook rule: keep two Master admins; an admin resets MFA |
| CMS media picker, PDF upload for accountability docs | External-URL documents (built) |
| Public story rendering | Story captured with storyteller consent on the phone; public slot says "coming from SR&C" |
| Peer-to-peer field edits | Per-worker ownership (a privacy boundary on shared phones) |
| SES production sending, if AWS approval is slow | Verified-domain DNS + log-only + runbook steps |
| Invented About/Accountability content | Labeled placeholders until SR&C sends facts |
| Any new plan, review or research doc; logo exploration after Tue noon; polishing the other ~65 routes | — |

**Never cut:** the offline loop on a real phone, live numbers, login + MFA + roles, IS 402 files, IS 404 PDF, nightly PNGs, before-work screenshots.

---

## 5. The action list (one list, de-duplicated, ranked)

**Priority:** P0 = irreversible, or blocks other rows or points; P1 = big points or pitch impact per hour; P2 = cut first if behind. Rows are ranked inside each block. All times are MT.
**Standing rules:** nobody drags a card or starts a timer until that morning's screenshot is saved. Trello hours come from live timers only. Feature freeze Thu 12:00 PM. Last fix Thu 6:00 PM. Submit by Thu 9:00 PM. **No deploys after submission.**

### Tonight (Mon Nov 30)

| # | P | Action | Owner | Deadline | Rubric IDs | Hrs | Depends on |
|---|---|---|---|---|---|---:|---|
| 1 | P0 | Hand-draw 1 screen each, photograph it, upload to Monday FigJam **labeled with your name** (board needs 4) | Parker, James, Spencer | Mon 11:40 PM | 401-34, 401-77 | 0.25 ea | — |
| 2 | P0 | Confirm the Team Block reads **4-07** (not 4-17), then export Monday Section A (Matrix) + B at 2x PNG, check row 35 is legible, then submit PNG + FigJam link + Trello link on intex.schuetzler.net. **Submit by 11:55 even if a wireframe is missing** | Liam | Mon 11:55 PM | 401-43, 401-44, 401-45 | 0.3 | #1 (soft) |
| 3 | P0 | Change `parker-intex-user` password (it was shared in chat), turn on MFA, confirm root MFA, add a $50 budget alert | Parker | Mon 11:59 PM | 404-01, 404-02 | 0.3 | — |
| 4 | P1 | Request the ACM cert for `srca.life` + `www.srca.life` in ap-southeast-2 (DNS validation → "Create records in Route 53") so it validates overnight | Spencer | Mon 11:59 PM (if missed: first card **after** the Tue 9:00 AM screenshot, never before it) | 404-10 | 0.1 | — |
| 5 | P1 | Move your Monday cards honestly (→ Accepted → Done). Live timer only from now on. Untracked past hours go in a card comment | All | Mon 11:59 PM | 401-10, 401-14 | 0.1 ea | — |
| 6 | P1 | Commit `app/` on `feature/app-scaffold` as a clean baseline (`.gitignore` already excludes `.localpg/`, `node_modules/`, `.env`), check that no secrets are staged, then push | Parker | Tue 1:00 AM | 403-13, 404-15 | 0.3 | — |
| 7 | P1 | Trello: capacity → 176 (+ new cards); move Monday leftovers to Done; add pointed IS 402 cards (workbook, ERD, SQL) and the 4 deferred cards; AWS cards → Spencer; Wed PNG + AI disclosure → Liam; split 8-pt cards | Spencer | Tue 8:45 AM | 401-09..13, 401-71 | 0.75 | #5 |

### Tue AM (Dec 1, 8:30 AM–12:00 PM)

| # | P | Action | Owner | Deadline | Rubric IDs | Hrs | Depends on |
|---|---|---|---|---|---|---:|---|
| 8 | P0 | Sprint planning → sprint goal → **Tuesday backlog screenshot before any work** | Spencer + Liam | Tue 9:00 AM | 401-46, 401-47 | 0.5 | #7 |
| 9 | P0 | Deploy-blocker PR: `01_node.config` port 8080 → 80 (D12); 443 listener ready for the cert ARN; Secrets Manager-backed DB creds (D10); `TRUST_PROXY=2`; migrations run with migrator creds, not `srca_app`; add `infra/` to `.ebignore` | Parker | Tue 11:00 AM | 404-08, 404-11, 404-13, 404-14, 404-17 | 2.0 | #6 |
| 10 | P0 | AWS phase A–B: check AppSg (80 from AlbSg only) and DbSg (5432 from AppSg); **save the `describe-subnets` / `describe-vpcs` output now**; RDS PG16 `db.t4g.micro` (private, encrypted, 7-day backups); S3 photo bucket (block public, CORS PUT from srca.life); Secrets Manager secret(s); **pick the private-RDS access path** (SSM Session Manager into the Beanstalk instance + `psql`) so #31's DB screenshot, #38's grants and #58's test can actually reach the DB | Spencer | Tue 12:00 PM | 404-05, 06, 12, 13, 18, 19, 20 | 2.0 | #4 |
| 11 | P1 | Human-read and send the Devin email (`updates/DEVIN_CONTENT_REQUEST_DRAFT.md`) + ask: how do field reports reach the office today? 110 or 115 staff? are flag colors OK? named contact person? legal name/status? | Liam | Tue 10:00 AM | CL-B04, CL-B08, CL-B11, BR-15 | 0.5 | — |
| 12 | P1 | Lock the logo (D6): human Figma edit pass with date and edits logged, text outlined, 16 px phone check | Liam | Tue 12:00 PM | CL-A01, CL-A02, CL-A05 | 2.0 | — |
| 13 | P1 | Field fixes before the first real-phone run: remove the "Family name" note placeholder (`form.js:35`); show "Needs help" for the error state; retry after `fetchMe()` fails. Then **10 entries in airplane mode on a real Android** against the local build via Chrome remote-debug port forwarding (`localhost`, because service workers need HTTPS or localhost). List what breaks | James | Tue 12:00 PM | CL-D11, CL-D08, 403-11 | 2.5 | — |
| 14 | P1 | One #intex post: how do faculty want grader logins given MFA, and what is the IS 402 upload format (ERD/SQL slots)? | Parker | Tue 10:00 AM | 403-14, 402-04..07 | 0.1 | — |

### Tue PM (Dec 1, 12:00 PM–11:59 PM)

| # | P | Action | Owner | Deadline | Rubric IDs | Hrs | Depends on |
|---|---|---|---|---|---|---:|---|
| 15 | P0 | Beanstalk env (Sydney, public subnets, **public IP on**, AppSg/AlbSg, Min 1/Max 2, least-privilege instance role) → deploy → migrate → seed once → ALB HTTP:80 → 301 HTTPS → Route 53 alias for apex + www → check `curl -I http://srca.life` (301) and `/health` (200) | Spencer (Parker pairs on blockers only, ≤1 h) | **6:00 PM target, 11:59 PM hard** | 404-07..11, 403-14, XCT-06 | 3.0 | #9, #10 |
| 16 | P0 | Merge the deploy PR feature → `main`, save the PR URL. **Open the PR URL logged out**: if the repo is private, add faculty access or make it public (history checked for secrets) so the link doesn't 404 Thursday night. Parker is now second deployer | Parker | Tue 6:00 PM | 404-15, 404-21 | 0.5 | #9 |
| 17 | P1 | ERD from migrations 001–008 (dbdiagram.io): 5 clusters, every column and type, crow's-foot cardinality + optionality → 2x PNG (FigJam) + PDF (IS 402) | Spencer | Tue 9:00 PM | 402-04, 402-05, 401-53, 401-08 | 1.5 | — |
| 18 | P1 | 3 AI UI design options × 3 screens + evaluation + pick + justification. One design each; existing assets (`home-v2.html`, Neon mockups) are allowed as inputs | Liam (lead), James, Spencer | **Tue 2:00 PM** (so the pick steers #19, not the other way round) | 401-48..52 | 1.0 ea | #12 (a wordmark is fine if the logo isn't locked) |
| 19 | P1 | Public shell restyle: tokens → Fraunces + Montserrat (D4), navy primary, 48 px targets; 4-link header; footer with as-of date, legal name, USD note. Tokens + fonts first; apply the #18 pick's layout after 2 PM. **6:00 PM gate: done, or revert to the #6 commit** | Parker | Tue 6:00 PM | 403-02, CL-A03, PRES-06 | 3.0 | #6, #18 (soft) |
| 20 | P1 | Fix the 7 unsourced copy items: pillar names (Clean Water & Shelter, Job Creation); delete "local schools and teachers"; "in villages" → "at members' homes"; Jobs/Businesses widow and business claims; "450" → "at least 450"; privacy + map text → ~11 km (D7) | Liam | Tue 6:00 PM | CL-B01, CL-B05, CL-B07, CL-F06 | 1.0 | — |
| 21 | P1 | Give the `editor` role `field:review_all` (idempotent migration 009); drop `people_served` from pin popups; take `wash_station` out of `SITE_ENTRY_TYPES` | Parker | Tue 6:00 PM | CL-C02, CL-C18, CL-F11 | 0.5 | #6 |
| 22 | P1 | Architecture + data-flow diagrams using the **live** names (`srca-db-a/b`, `srca-network-*Sg`, Sydney, no NAT, presigned S3) | Parker + Liam | Tue 9:00 PM | 401-54, 401-55, 404-26, 404-27, PRES-11, PRES-12 | 1.5 | #10 |
| 23 | P1 | SES: verify domain `srca.life` (DKIM CNAMEs), SPF + DMARC TXT, **request production access today** | Spencer | Tue 6:00 PM | CL-F09, CL-C08, CL-C09 | 0.5 | — |
| 24 | P1 | Book 3 untrained outside testers for Wed 3–5 PM | Liam | Tue 5:00 PM | 401-68 | 0.25 | — |
| 25 | P1 | Write 30+ realistic hand-labeled inquiries (type, pillar, spam), with fake PII seeded in for the leak test | James | Tue 11:00 PM | CL-E08, CL-E06 | 1.5 | — |
| 26 | P1 | Field draft autosave to IndexedDB, so a dead battery or a camera tab kill does not wipe the entry | James | Tue 11:00 PM | CL-D08 | 1.0 | #13 |
| 40 | P1 | *(moved from Wed — James has ~6 h on Tue and ~14 h on Wed otherwise)* Multi-person consent per photo ("+ Add another person", guardian per child) + **story** entry type with storyteller consent | James | Tue 11:30 PM | CL-C15, CL-C16, 402-16, CL-D07 | 2.5 | #26 |
| 27 | P1 | Brand kit: 6 lockups as outlined SVG, PNG (16/32/180/192/512/1000) and PDF + `PROVENANCE_AND_RIGHTS.md` + `FONTS.md` + 1-page guide with photo rules → `docs/branding/kit/`. Parker wires logo, favicon and PWA icons into the app | Liam | Wed 10:00 AM | CL-A01, A02, A04, A05, BR-13 | 2.0 | #12 |
| 28 | P0 | **Tuesday PNG:** sprint goal + sprint shot, 3 designs × 3 screens + evaluation + pick + justification, ERD, architecture, data flow | Liam | Tue 11:30 PM | 401-56, 401-08 | 0.5 | #17, #18, #22 |

### Wed (Dec 2)

| # | P | Action | Owner | Deadline | Rubric IDs | Hrs | Depends on |
|---|---|---|---|---|---|---:|---|
| 29 | P0 | **Burndown screenshot → planning → backlog screenshot**, before any work | Spencer + Liam | Wed 9:00 AM | 401-57, 401-58, 401-59 | 0.5 | — |
| 30 | P0 | Field app on the live URL: **full 10-entry airplane test with photos** on the real Android, `COUNT(*) = COUNT(DISTINCT …)` check, Slow 3G + bytes screenshots. **Deny location permission for the demo entry**, so the pin falls back to the project's Honiara coordinates instead of Provo | James | **Wed 2:00 PM (spine gate)** | CL-D11, CL-D02, CL-D04, 403-11, PRES-08 | 2.0 | #15 |
| 31 | P0 | Working-page proof: live URL + UI screenshot + matching RDS row screenshot | Spencer (+Parker) | Wed 2:00 PM | 401-65, 401-66, 401-67, 402-08, 402-09 | 0.5 | #15, #30 |
| 32 | P1 | Admin quick wins: **Preview-as-role button**, **`/admin/audit` viewer**, sidebar links (Documents, Audit log, View live site), CSV export honors `overdue=1`, set `auto_reply_sent_at` only when the email was really sent | Spencer | Wed 12:00 PM | CL-F03, CL-C02, CL-C07, CL-C08, 403-07 | 2.0 | — |
| 33 | P1 | Home rebuild: 3-stat band (977 / 105 + at least 450 / 110) with as-of date and "How we count" links, verbatim mission, pillar panels. No Give widget | Parker | Wed 2:00 PM | CL-B02, CL-B03, 403-02, PRES-06 | 3.0 | #19 |
| 34 | P1 | **"How we count"** on `/accountability`: live metric table + last 10 approved entries; each Home number links to it | Parker (build), Liam (copy) | Wed 6:00 PM | CL-B02, CL-B08, PRES-10 | 2.0 | #33 |
| 35 | P1 | Inquiry form: the 4 missing brief fields (org role, country/state, support types, newsletter), add `expertise`, giving range for donors/funders only, fix "Not sure yet USD", stop overwriting `full_name`, keep entered values after an error | Parker | Wed 12:00 PM | CL-B12, 402-11, CL-C11 | 1.5 | — |
| 36 | P1 | Security P1s: encrypt the TOTP secret + block code replay; verify the RDS CA cert; intersect permissions in `applyPreviewRole`; remove the `?_csrf` fallback; check consent-withdraw `confirm` on the server; mask unknown emails in `LOGIN_FAILED` | Parker | Wed 6:00 PM | 403-08, CL-C01, 404-02 | 2.0 | — |
| 37 | P1 | **IS 402 workbook**, 5 tabs: UNF → 1NF → 2NF → 3NF → Surrogate Keys (keys on their own tab only). Build it once | Spencer | Wed 6:00 PM | 402-02, 402-03 | 4.0 | #17 |
| 38 | P1 | Apply `srca_migrator` / `srca_app` roles on RDS and save `roles_grants.sql`; **tested snapshot restore** with screenshots, then delete the copy | Spencer | Wed 6:00 PM | 402-22, 404-29, CL-F05 | 1.5 | #15 |
| 39 | P1 | **$0 accountability report** (`/admin/donor-updates`): date range + pillar, approved entries only, every figure → `[Entry #ID]`, printable, no AI | James | Wed 6:00 PM | CL-E04, CL-F12, PRES-10 | 2.0 | #15 |
| 41 | P1 | `ADMIN_GUIDE.md` in plain English: publish an update, approve an entry, export the CRM, withdraw consent, reset MFA for a lost phone | Liam | Wed 2:00 PM | CL-F10, CL-F11 | 1.0 | #21, #32 |
| 42 | P1 | **User test 3–5 PM:** 3 outsiders do the brief's 3 tasks from the admin guide only (CL-F11 stand-in) + a timed field entry. Log 5 changes. Record whether 3 of 3 finish an entry in under 90 s (decides whether a judge holds the phone) | Liam (James times the 3 field entries only, ~0.5 h) | Wed 5:00 PM | 401-68, 401-69, 401-70, CL-F11 | 2.0 | #41, #15 |
| 43 | P1 | Rules-vs-Bedrock eval script + written report (per-field %, spam precision/recall, fallbacks, 0 PII leaks); add `LONG_DIGITS_RE` to `containsPII`; Bedrock smoke test on the deployed site (Parker adds `bedrock:InvokeModel` to the instance role); `AI_PRODUCT_SPEC.md` | James | Wed 9:00 PM | CL-E01, CL-E06, CL-E07, CL-E08 | 3.0 | #25, #15 |
| 44 | P1 | 5-page review: desktop shots annotated (circle what works, X what doesn't), mobile at 360–390 px, Lighthouse a11y scores, errors caught/missed, heuristics. Plus a **keyboard-only tab-through** of the inquiry form and field form, saved as notes (WCAG proof for CL-F08) | Liam + James | Wed 11:00 PM | 401-60..64, 403-09, 403-10, CL-F08 | 2.0 | #15 |
| 45 | P1 | Grader logins (one per role) + MFA instructions in the format #intex asked for | Parker | **Thu 12:00 PM** (moved off Parker's ~11 h Wed) | 403-14, PRES-17 | 0.5 | #14, #15 |
| 46 | P1 | Export the live `srca-network` CloudFormation template over `app/infra/cloudformation/srca-vpc.yaml` (the repo copy has drifted); run `aws cloudformation validate-template` and paste the result in the PDF appendix | Parker | **Thu 12:00 PM** (moved off Wed) | 404-31 | 0.25 | — |
| 47 | P1 | AWS Pricing Calculator (ap-southeast-2) → one cost range for everything (D13). Until it lands, #48 uses "$55–100/mo estimate" | Spencer | **Thu 10:00 AM** (moved off Spencer's ~10.5 h Wed) | 404-30, CL-F02, PRES-15 | 0.75 | #15 |
| 48 | P1 | Deck draft: 10–12 slides, 1–2 charts from approved entries, requirement-change table, architecture, cost | Liam | Wed 8:30 PM | PRES-05, PRES-09, PRES-11..16 | 3.0 | #22 (#47 lands Thu; use the interim range) |
| 49 | P1 | **9:00 PM first timed run-through on the live site.** Self-score; decide whether a judge holds the phone and whether Bedrock goes live on stage | All | Wed 10:00 PM | PRES-04..16 | 1.0 ea | #30, #33, #39, #43, #48 |
| 50 | P0 | **Wednesday PNG** | Liam | Wed 11:30 PM | 401-71 | 0.5 | #29, #31, #42, #44 |
| 51 | P1 | First backup video of the full loop: **screen-record during #30** (no separate session) | James | Wed 2:00 PM | PRES-08 | 0 extra | #30 |
| 52 | P2 | `additional_contacts` (migration) + CRM detail shows org role, country and support types | Spencer | **Thu 12:00 PM** (Wed has no room) | CL-C05, 402-12 | 1.0 | — |
| 53 | P2 | `/admin/projects` CRUD for `projects_businesses` — **only if #52 is done and Spencer is ahead** | Spencer | Thu 12:00 PM | 403-07, CL-B07, CL-C13 | 1.5 | — |
| 54 | — | **CUT.** Read-only university open-problems list. Parker has no slack Wed or Thu; the inquiry path + Phase-2 note in §3 #9 covers CL-B10 | — | — | CL-B10 | — | — |
| 55 | P2 | Map: server-rendered table twin, distinct marker shapes, pan buttons (WCAG 1.4.1 / 2.5.7) | **James** (Thu AM is his lightest block; Parker has none) | Thu 12:00 PM | 403-09, CL-B06, CL-D04 | 2.0 | — |

### Thu (Dec 3)

| # | P | Action | Owner | Deadline | Rubric IDs | Hrs | Depends on |
|---|---|---|---|---|---|---:|---|
| 56 | P0 | **Thursday backlog screenshot** before any work | Spencer + Liam | Thu 9:00 AM | 401-75, 401-76 | 0.25 | — |
| 57 | P0 | Ship the 5 user-test changes | Builders (per item) | **Thu 12:00 PM freeze** | 401-70, 401-80 | 2.0 | #42 |
| 58 | P0 | Final IS 402: `srca_init.sql` (001–008 + clean seeds, legacy UPDATE/DELETE stripped, roles commented) run on a fresh DB with `ON_ERROR_STOP`; workbook + ERD exported; uploaded. Do **not** redo Tuesday's ERD/workbook; keep a 5-line "schema changes since Tuesday" note for Q&A (402-10) | Spencer | Thu 3:00 PM | 402-02..07 | 1.5 | #37, #14 |
| 59 | P0 | **IS 404 PDF**: URL, full Saved Config (**checked for zero plaintext secrets**), CloudShell outputs (region set to ap-southeast-2), RDS screenshot with all 5 columns uncropped, PR link, **Region + AZ justification section (Sydney vs US, why 2 AZs; verbal-only requirement, 404-03/04)**, trust statement, security/reliability/scalability lists, diagram, traffic flow, health + troubleshooting, roles + grants, cost range, CFN appendix | Parker | Thu 6:00 PM | 404-16..31 | 3.0 | #10, #15, #38, #46, #47 |
| 60 | P1 | `THREAT_MODEL.md` (paste CLIENT_AI §3, update after the #36 fixes) + README check | Parker | Thu 12:00 PM | CL-F04, CL-F10 | 0.75 | #36 |
| 79 | P1 | **Decision comments** in your own lane's files (routes, auth/RBAC middleware, SQL, sync/conflict, AI guardrails): *why*, not line narration. Doubles as Q&A prep. No other row covered 403-12 | All (own lane) | Thu 12:00 PM freeze | 403-12, PRES-18 | 0.5 ea | — |
| 61 | P1 | `BUILD_VS_BUY_AND_COSTS.md` (every paid service: AWS, domain, SES, Bedrock) + `RUNBOOK.md` (health check, lost phone, restore, SES DNS, secret rotation, **how to transfer srca.life and the AWS account to SR&C**) | Spencer | Thu 12:00 PM | CL-F01, CL-F02, CL-F09, CL-F10, 404-28 | 1.5 | #47 |
| 62 | P0 | **Hostile pass 3–5 PM:** bad input on every form, role swaps, offline edge cases, probing the way faculty will. Fix P0s only, by 6 PM | All (James leads) | Thu 6:00 PM | 403-08, PRES-17 | 2.0 | #57 |
| 63 | P1 | Final 10-entry numbers + final 90 s backup video after the freeze. **Return (don't approve) Provo test entries** so public numbers stay at baseline + 1 demo entry | James | Thu 7:00 PM | CL-D11, PRES-08 | 1.0 | #57 |
| 64 | P0 | Thursday FigJam: Matrix cols 3–5 matching what shipped (§3), wireframe vs final, scope cuts/additions, future plans, handoff note (Parker drafts), stand-out plan, retro 8+8, **honest** self-eval, hours table = Trello timer hours (D1), contributions + blockers | Liam (all contribute) | Thu 8:30 PM | 401-72..89 | 3.0 | #57 |
| 65 | P0 | AI disclosure, kept separate from `AI_PRODUCT_SPEC.md`. Include the logo provenance note and the AI persona photos | Liam (James inputs) | Thu 8:00 PM | AI-03..07 | 0.75 | #43 |
| 66 | P0 | IS 403 zip via `git archive` (no `.localpg`, `node_modules` or `.env`; **include `.env.example`**) + live URL + merged PR submitted. `git archive` ships only committed files and `docs/` is untracked, so first **commit the handoff docs into `app/docs/` and the kit into `app/brand/`**: ADMIN_GUIDE, README, RUNBOOK, THREAT_MODEL, BUILD_VS_BUY_AND_COSTS, AI_PRODUCT_SPEC + eval report, 10-entry test log, restore-test log, `srca_init.sql`. Never ship internal plan/review docs | Parker | Thu 8:00 PM | 403-13, 403-14, XCT-06, CL-A05, CL-F10 | 0.75 | #16, #27, #41, #43, #60, #61 |
| 67 | P0 | **Thursday PNG:** Section A (Matrix cols 1–5) + Section E at 2x | Liam | Thu 9:00 PM | 401-90 | 0.5 | #64 |
| 68 | P0 | **Everything submitted. No deploys after this** | All | **Thu 9:00 PM** | XCT-07 | — | #58–#67 |
| 69 | P1 | Rehearsal #2 at 9:30 PM, **recorded on video**, rewatched, fixed | All (Spencer runs) | Thu 11:00 PM | PRES-04 | 1.5 | #68 |
| 70 | P1 | Final deck | Liam | Thu 11:00 PM | PRES-05..16 | 1.0 | #69 |

### Fri AM (Dec 4)

| # | P | Action | Owner | Deadline | Rubric IDs | Hrs | Depends on |
|---|---|---|---|---|---|---:|---|
| 71 | P0 | Site health check; read the audit log for what faculty tried overnight and list the questions it predicts. **No deploys** | Parker | Fri 8:30 AM | PRES-17 | 0.5 | — |
| 72 | P0 | Rehearsal #3 on the real phone, timed, using the current number as N | All | Fri 9:00 AM | PRES-04 | 1.0 | — |
| 73 | P1 | Q&A drill: everyone answers 2 questions about a layer they did not build (§7 map) | Spencer | Fri 10:15 AM | PRES-17, PRES-18 | 0.75 | — |
| 74 | P1 | Recheck room/time on the schedule page; deck on 2 laptops + USB; backup video on the desktop | Liam | Fri 11:00 AM | PRES-01 | 0.25 | — |
| 75 | — | KPMG lunch, business professional dress | All | Fri 11:30 AM | PRES-02, PRES-03 | — | — |
| 76 | P0 | Tech check: hotspot, mirroring, phone charged, location permission set per #30, admin tabs logged in on a trusted device, backup video open | James | Fri 2:15 PM | PRES-08 | 0.5 | — |
| 77 | — | At TNRB 1216 | All | Fri 2:45 PM | — | — | — |
| 78 | P0 | Peer evaluations | All | Fri 11:59 PM | XCT-09 | 0.25 | — |

---

## 6. Per-person checklist (row numbers from §5)

**Liam (PO: public content, brand, deck, IS 401 turn-ins)**
- Mon: **#2** Monday PNG + links by 11:55 PM · #5
- Tue: **#8** screenshot · #11 Devin email · **#12** logo lock at noon · #18 design 1 + pick (by 2 PM) · #20 copy fixes · #22 diagrams (with Parker) · #24 book testers · #27 brand kit · **#28** Tue PNG
- Wed: **#29** screenshots · #34 How we count copy · #41 admin guide · **#42** user test · #44 5-page review · #48 deck draft · #49 run-through · **#50** Wed PNG
- Thu: **#56** screenshot · #57 · #79 comments · **#64** Thursday FigJam · **#65** AI disclosure · **#67** Thu PNG · **#68** submit · #69 · #70 final deck
- Fri: #72 · #74 room/deck/USB · speak about 5:30 (§7)

**Spencer (SM: AWS, IS 402, admin, rehearsals)**
- Mon: #1 wireframe · **#4** ACM cert · #5 · **#7** Trello cleanup
- Tue: **#8** screenshot · **#10** AWS phase A–B · **#15** deploy live · #17 ERD · #18 design 3 · #23 SES
- Wed: **#29** · **#31** working-page proof · #32 admin quick wins · **#37** workbook · #38 roles + restore test · #49
- Thu: **#56** · #47 cost calc (10 AM) · **#58** final IS 402 · #61 build-vs-buy + runbook · #79 comments · #62 · #68 · #69 runs rehearsal and keeps time · P2: #52, then #53 only if ahead
- Fri: #72 · **#73** Q&A drill · speak about 5:15 · timekeeper (signals at 9:00 and 14:30)

**James (field app + AI)**
- Mon: #1 wireframe · #5
- Tue: **#13** field fixes + first real-phone run · #18 design 2 (by 2 PM) · #25 labeled inquiries · #26 draft autosave · #40 multi-person consent + story
- Wed: **#30** 10-entry live test (location off for the demo entry) + #51 recorded during it · **#39** accountability report · #42 time the field entries · #43 eval + AI spec · #44 mobile shots + keyboard pass · #49
- Thu: #57 · #79 comments · P2 #55 map a11y · #62 leads hostile pass · **#63** final numbers + final video · #65 AI section · #68 · #69
- Fri: #72 · **#76** tech check · speak about 5:00

**Parker (auth/MFA/roles/security, infra glue, UI build)**
- Mon: #1 wireframe · **#3** IAM password + MFA · #5 · **#6** commit `app/` baseline
- Tue: **#9** deploy-blocker PR · #14 #intex post · #15 pair on deploy · **#16** merge PR · **#19** UI shell (6 PM gate) · #21 editor role + pins · #22 diagrams · #27 wire logo
- Wed: #31 · #33 Home · #34 How we count build · #35 inquiry form · **#36** security P1s · #43 Bedrock IAM · #49
- Thu: #57 · #45 grader logins · #46 CFN export + validate · #60 threat model · #79 comments · **#59** IS 404 PDF · #62 · #64 handoff note draft · **#66** zip (with app/docs + app/brand) + URL · #68 · #69
- Fri: **#71** health + audit log · #72 · speak about 2:45 (handoff)

---

## 7. The 20-minute run of show (Fable + Neon brand review merged)

**Target 18:30 in rehearsal; hard stop 19:30.** Spencer keeps time and signals at 9:00 and 14:30. Faculty will have added entries overnight, so the headline number is "N" in rehearsal.
**The wow moment (~8:00):** a number on the projector goes up by one because of a receipt photographed on a phone that was in airplane mode minutes earlier. Liam then clicks the number and walks back down to the entry.

| Time | Speaker | Role / visitor shown | What happens |
|---|---|---|---|
| 0:00–1:15 | Liam | — | Cold open, holding the phone: "This phone is in airplane mode. So is most of the Solomon Islands." Two Corey quotes on one slide ("really hard for them today… the simpler the better"; "we have to provide accountability"). About 90% of funding is WASH + education. Thesis: **every number has a receipt.** |
| 1:15–2:15 | Liam | — | "The wishlist starts with the public site. We started with the phone." Brand reveal in 15 s: full logo + icon, SR&C vs srca.life (no "&" in domains), original and owned by SR&C. |
| 2:15–6:00 | James | **Field officer** (Samuel Ini, fictional; `field` role) | Phone mirrored, airplane mode on. Entry 1: school fee + receipt photo. Entry 2: WASH station, with consent asked before the camera opens (internal-only by default). Outbox shows 2 waiting. One sentence on the 10-entry test result and the ~110 KB app. Signal on → both sync as pending; Home does not change yet. |
| 6:00–7:45 | Spencer | **Editor**, then **viewer** | Review queue: receipt, consent, numbers. One sentence + screenshot: a sync conflict blocks approval until staff pick a version. Approve. Viewer role for 15 s: can read, blocked on edits and CSV. MFA shown as one screenshot (tabs pre-logged on a trusted device). |
| 7:45–8:45 | Liam + Spencer | Public | **Wow.** Refresh Home: N → N+1 with today's as-of date and an area pin. Click "How we count" → trace to the entry. Spencer withdraws consent on a published photo → its URL returns 404. |
| 8:45–11:00 | Liam | **Institutional funder**, **individual donor**, **partner** | Funder: Accountability + How we count, honest labeled placeholders. Donor: Home + one pillar at phone width. Partner: Get Involved → form with the type pre-filled. Submit as Sela Monlux (say "fictional" once). |
| 11:00–12:45 | Spencer | **Admin** | Sela's inquiry in the CRM: deduped by email, rules triage, owner, 5-day flag. Admin-only CSV export → its audit-log row. |
| 12:45–14:00 | James | **Admin** | The $0 accountability report for a partner: every figure links to its entry. Rules vs Bedrock on 30 labeled inquiries (one table). AI ships off; switch it on live only if the #49 decision says so. |
| 14:00–16:45 | Parker | Handoff | One architecture slide: Sydney (closest region to Honiara), 2 AZs, no NAT, private RDS, Secrets Manager. Security: MFA once per device, revocable; roles; append-only audit log. Restore-test date. Monthly cost range (from #47). The domain and AWS account are set up to transfer to SR&C (steps in the runbook, #61); the logo rights are SR&C's. *(Don't say SR&C already owns them: today the team holds both.)* The non-developer test result (#42). |
| 16:45–18:00 | Spencer | Honest status | Three columns: works today / not finished (incl. open security items) / next 90 days. The requirement-change table (§3) on one slide. |
| 18:00–18:30 | Liam | Close | "Corey asked for one thing: the simpler you can make it, the better. Every number has a receipt." |

Speaking time: Liam ~5:30, James ~5:00, Spencer ~5:15, Parker ~2:45.
**Stage rules:** a hotspot first, room Wi-Fi as backup. If the phone fails, play the backup video and keep talking; if mirroring fails, use Chrome DevTools Offline on the laptop. Nobody says "this should work". The demo entry uses no GPS (Honiara fallback). A judge holds the phone only if 3 of 3 testers finished an entry in under 90 s on Wednesday.

### Q&A ownership map (5 minutes; primary answers, backup adds one line)

| Likely question | Primary | Backup |
|---|---|---|
| Why Sydney, 2 AZs, no NAT? What does it cost, and what if traffic 10x's? | Spencer | Parker |
| How do I know the numbers aren't hard-coded? | Liam | Spencer |
| Same entry sent twice / two people edit offline? | James | Spencer |
| A guardian withdraws consent six months from now? | Spencer | James |
| How do you protect children's homes on the map? | James | Liam |
| AI is off. Doesn't that fail the wishlist? What goes to the AI? | James | Parker |
| Why cut the University board / full CMS? | Liam | Spencer |
| What security gaps are still open? MFA with lost phones? | Parker | Spencer |
| Can SR&C legally own the logo (Design.com)? | Liam | Parker |
| How does a seventh-grade-level staffer use this without breaking it? | James | Liam |
| Database design / 3NF / why `pillar_id` sits on `field_entries` | Spencer | Parker |
| How did you verify the AI-written code? | Parker | James |
| Did you test with real Solomon Islanders? 110 or 115 staff? | Liam (honest: no; pre-launch checklist; both sources) | — |

Answers to draft from: BRAND_PRESENTATION_REVIEW §5 (12 questions), with the D7 (~11 km) and D8 (~110 KB) corrections.

---

## 8. Top 10 ways we lose, and the prevention

| # | How we lose | Prevention | Owner |
|---|---|---|---|
| 1 | **Not deployed in time**, so the Wed proof, Thursday-night testing and IS 404 all slip | Cert requested tonight (#4); blocker PR before the console work (#9: port 80, Secrets Manager, 443); deploy target Tue 6 PM; Parker as second deployer | Spencer |
| 2 | **Class points dropped**: missed before-work screenshot, late PNG, no Excel/ERD/SQL, plaintext password pasted into the IS 404 PDF, API-logged Trello hours | One owner per turn-in (§5). Nobody clocks in before the screenshot. Saved Config checked for secrets. Submit at 9 PM, not 11:59 | Spencer |
| 3 | **The offline demo fails on stage**, or the pin lands in Utah | Real-phone run Tue (#13); full test Wed (#30); hotspot; backup video (#63); DevTools Offline fallback; demo entry without GPS (Honiara fallback, verified in seed + view) | James |
| 4 | **We cannot explain AI-written code** (faculty said Q&A tests this) | Each owner reads and comments their own lane; §7 Q&A map; cross-layer drill Fri 10:15 | Spencer |
| 5 | **Faculty find a hole overnight, or graders can't get past MFA** | Security P1s (#36), hostile pass (#62), grader logins in the format #intex asked for (#14, #45), no deploys after 9 PM, health check Fri 8:30 | Parker |
| 6 | **We give a feature tour** | Phone-first run of show; every screen answers a quoted problem or gets dropped | Liam |
| 7 | **The UI looks half-finished next to 43 teams** | Baseline commit tonight (#6); 12 demo screens only; Tue 6 PM gate: finished or reverted; font swap regardless (D4) | Parker |
| 8 | **We state something about SR&C that isn't true** | Copy fixes (#20); labeled placeholders; 110 shown from the DB with ~115 cited; no "115" on stage; Devin email Tue 10 AM | Liam |
| 9 | **Logo IP fails** ("SR&C owns all rights") | Human Figma pass logged, `kit-reference/` excluded, signed `PROVENANCE_AND_RIGHTS.md`, provenance note in the AI disclosure | Liam |
| 10 | **We run long, one person talks, or we overclaim** | 18:30 target with a timekeeper; 4 speakers; honest-status slide names what is unfinished before a judge does; correct numbers (~110 KB, ~11 km, calculator cost range) | Spencer |

---

## 9. After this file

- No new plan, review or research documents. Execute §5 and tick rows in `COMMAND_CENTER.md` as they land.
- `REQUIREMENTS_PROGRESS.md` is stale. It says the app is "not built" and lists Parker as owner of every IS 404 row; update owners to match §6 when statuses are next flipped.

---

## 10. Critic fixes (Mon Nov 30, checked against `rubric/` R1–R5 + `context/WEBSITE_BRIEF_ARCHIVE.md`)

All changes below are already made in the rows above.

**Rubric points no row covered**
- **403-12 commented code** (part of IS 403 criterion 1, 10 pts): no row did it. Added **#79**: each owner writes "why" comments in their own lane by the Thu noon freeze.
- **404-03/04 Region + AZ justification** (IS 404 criterion 2, 5 pts, verbal-only): missing from the #59 PDF list. Added to #59.
- **IS 403 zip contents** (CL-A05, CL-F10, CL-F05, CL-E07/E08, CL-D11 evidence): #66 used `git archive`, but `docs/` is untracked, so the zip would have shipped with no admin guide, runbook, threat model, AI spec, test logs or brand kit. #66 now commits the handoff docs to `app/docs/`, the brand kit to `app/brand/`, and adds `.env.example`.
- **404-15/21 PR link**: a private repo makes the PR URL 404 for faculty. Added a logged-out check to #16.
- **401-15 team number**: the 4-17 → 4-07 fix wasn't in #2. Added it.
- **CL-F08 WCAG proof**: Lighthouse alone isn't keyboard proof. Added a keyboard-only pass to #44.
- **404-31 extra credit**: needs a validated template. Added `validate-template` to #46.
- **402-10**: added a short "schema changes since Tuesday" note to #58 (Hilton: don't redo the ERD or workbook).
- **401-46/51/52 (Tuesday FigJam)**: #28 now lists the sprint goal, the 3×3 screens + evaluation and the justification, not just "designs + pick".
- **401-67 DB screenshot**: RDS is private and no row said how to reach it. #10 now picks SSM Session Manager + `psql`, which #31, #38 and #58 also need.

**Deadlines out of order**
- **#4 ACM cert** allowed "latest Tue 8:30 AM", which is before the Tue 9:00 AM backlog screenshot and breaks the standing rule. Now: Monday night, or the first card after the screenshot.
- **#18 AI design pick** was due Tue 6 PM, the same time as the #19 restyle gate, so the build would have come before the design choice. #18 is now due Tue 2 PM, and #19 applies the pick after 2 PM (the D4 font/token swap still goes first).
- **#48 deck** depended on #47 cost, which now lands Thu; the deck uses the interim "$55–100/mo" range.
- Deploy (#15, Tue) → working-page proof (#31, Wed 2 PM) → Wed PNG (#50) order was already correct. No change.

**Owner overload (P0/P1 hours per day, before → after)**
- **James Wed ~14 h → ~9.5 h.** Moved #40 (consent + story) to Tue, where he had ~6 h (now ~8.5 h). #51 video is recorded during #30, and #42 timing is cut to ~0.5 h.
- **Parker Wed ~10.75 h (+3 h P2) → ~10 h.** #45 and #46 moved to Thu noon. #54 cut. #55 handed to James on Thu (his lightest day, ~7.75 h). #15 pairing capped at 1 h, so Tue is ~8.5 h.
- **Spencer Wed ~10.25 h (+2.5 h P2) → ~9.5 h.** #47 moved to Thu 10 AM. #52 moved to Thu. #53 runs only if he's ahead. Thu is ~8.5 h plus P2.
- Liam is ~8–9.5 h per day. No change.

**Invented or overclaimed**
- §7 handoff line "SR&C owns the domain, the AWS account…" is not true today: the team holds srca.life and the AWS account. It now says both are set up to transfer, and #61's runbook gets the transfer steps (the brief requires that SR&C own all accounts and domains).
- Spot-checked quotes and facts, which are sourced and fine: "lose phones and switch phone numbers" (kickoff notes l.63), "the simpler you can make it, the better" (kickoff l.129), "at members' homes" (deck digest l.59), EXIF stripping (`field-app/js/photos.js`), and srca.life allowed as our own domain (404-09).
