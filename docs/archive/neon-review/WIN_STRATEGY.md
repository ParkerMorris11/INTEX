# Team 4-07 Win Strategy — INTEX Fall 2026 (Solomon Rise & Care)

**Prepared by:** Strategy Reviewer (Neon)  
**Date:** Mon Nov 30, 2026 (late evening)  
**Target:** Win 1st place out of 43 teams · Presentation slot **Fri Dec 4, 3:00–3:45 PM, TNRB 1216** · Hard cutoff **Thu Dec 3, 11:59 PM**

---

## 1. TL;DR

- **What separates the winner from the other 42 teams:** The other 42 teams will build a generic charity website with hardcoded stats, a bloated wishlist of half-working features, and an "AI-powered" buzzword pitch. **We win by proving one unbroken accountability spine**—a dead-simple offline Android PWA for Honiara field officers → consent-gated admin review → live PostgreSQL numbers & privacy-safe Impact Map on `https://srca.life`—paired with **CFO-grade restraint** (custom AWS Sydney VPC with no NAT Gateway, AI built on Bedrock but **shipped off** behind $0 rules, and honest scope cuts).
- **Our real unfair advantage right now:** On Monday night, our Express + Postgres spine already runs locally with **23/23 tests and 43/43 smoke checks passing** (including real conflict resolution, consent withdrawal returning 404, and 140 KB field PWA), and `srca.life` + CloudFormation VPC `srca-network` are already live in AWS Sydney (`ap-southeast-2`).
- **Our #1 threat to winning:** Letting half-finished UI restyling, undeployed AWS steps (ACM/RDS/Beanstalk/S3), or Thursday-night security/Q&A gaps undermine a rock-solid core. Deploy Tuesday, finish the editorial UI + real-phone airplane test Wednesday, freeze Thursday noon, and drill cross-layer Q&A.

---

## 2. The 5 Real Problems SR&C Has (In Their Own Words)

Every feature, scope cut, and slide must trace back to these five problems from the kickoff recordings (`docs/context/KICKOFF_NOTES_AND_TRANSCRIPT.md`) and client deck (`docs/context/PRESENTATION_DECKS_DIGEST.md`):

1. **Field accountability for the 90% core (WASH + school fees) is painful today.**  
   Orchard Charities contributes **$1M–$2M/year**, and **90% goes to WASH stations (105 stations, 450+ people) and school fees (977 children and youth)**—yet field officers have no reliable offline way to capture school registrations, paper receipts, and WASH photos to prove impact to the Church and partners.
   > *"That's the core of what we're doing today in Solomon Rise and Care, and that we'd love to be able to demonstrate through this website... tracking all of that is really important and really hard for them today, I might add. So the simpler you can make it, the better."* — **Corey Lindley** (Kickoff Part 2, 04:25–07:12)

2. **Outside partners (like World Vision) cannot vet SR&C because it has no web presence.**  
   SR&C is currently funded almost entirely by the Lindley family foundation and focused on Church members due to funding limits. As **Corey & Devin Lindley** explained in kickoff (Part 1, 04:56–19:50 & 19:50–33:15), potential partners such as **World Vision** and donors keep asking for a website—and SR&C has none. Without verifiable, live data and governance transparency, outside funding cannot scale.

3. **Extreme Solomon Islands constraints break normal web software.**  
   - **Power & connectivity:** Only **17%** connected to the power grid, **~29%** internet usage, **~75%** rural across nearly 1,000 islands (Client Deck Slide 2). Only ~30% of adults have cheap Chinese Android phones; staff charge phones at church outlets, rely on church Starlink/hotspots, and use **Facebook Messenger** (not WhatsApp) because phones are frequently lost and phone numbers change (Kickoff Part 1, 19:50–33:15).
   - **Education & language:** Only **~2%** speak English fluently (most speak Solomon Pijin), and SR&C's local employees (**110** in the client deck; **~115** in the written brief — *flagged as a source discrepancy to confirm with SR&C, not guess*) average roughly a **7th-grade education** (Devin Lindley, Kickoff Part 1, 04:56–19:50 & 33:15–38:40). Complex admin/field tools will fail immediately.

4. **Microloans failed because people need a job before a business.**  
   In a country where **~9,000** youth enter the labor market yearly for only **~2,100** formal jobs, SR&C's **600+ microloans** mostly failed because business cash went to urgent family needs and borrowers had never held structured 9–5 employment (Client Deck Slide 6; Kickoff Part 1, 04:56–19:50).
   > *"Our new model: a job first, then a business."* — **Corey & Devin Lindley** (Client Deck Slide 6)  
   > *"Before he ever left the island, he learned in a job, where he was. Who's the next Hamilton in Honiara?"* — **Corey & Devin Lindley** (Client Deck Slide 8)

5. **Dignity, local leadership, and child safety must come before donor marketing.**  
   > *"Uplift families in the Solomon Islands by bridging the gap between need and opportunity, with dignity, faith and self-reliance."* — **SR&C Official Mission** (Client Deck Slide 3)  
   Corey and his wife intentionally stay behind the scenes so members look to local leaders (Kickoff Part 1, 19:50–33:15), and the brief explicitly requires guardian consent for child photos and instant public removal on consent withdrawal.

---

## 3. Our Differentiators: What Wins Against 42 Other Teams

### What We Already Have That Most Teams Won't
1. **A real, tested end-to-end accountability spine on Monday night:** `app/` already passes **23/23 automated tests and 43/43 smoke checks**—including UUID idempotency (zero duplicates on retry), a dedicated `field_entry_conflicts` table with side-by-side resolution, consent-gated photo publishing where withdrawal immediately returns `404`, and server-enforced RBAC + MFA + instant session termination on MFA reset/deactivation (`app/BUILD_STATUS.md`).
2. **A 140 KB offline-first PWA built for Honiara reality:** Well under the brief's 1 MB budget, with on-device photo compression, EXIF GPS stripping, `internal_only` default consent, and ~11 km coordinate rounding for home-based WASH/family pins so child/widow homes are never exposed on the public map.
3. **Production-grade Sydney AWS foundation + real domain (`srca.life`):** `srca.life` is delegated to Route 53 and CloudFormation stack `srca-network` (`10.20.0.0/16`, 2 AZs, **no NAT Gateway**) is already `CREATE_COMPLETE` in `ap-southeast-2` (Sydney)—directly addressing the verbal-only IS 404 region justification, saving ~$32+/mo in fixed charity overhead, and capturing the +1 pt CloudFormation extra credit.
4. **"AI Built, Shipped OFF" CFO architecture:** Most teams will bolt on an unguarded OpenAI key that costs money, leaks PII, and breaks when the key expires. We run **$0 deterministic rules + reply templates + a DB-sourced donor fact sheet** by default, wire **AWS Bedrock in Sydney** via IAM role (zero expiring API keys, zero beneficiary PII, $1 budget alert, automatic fallback), and ship AI **off** until our 30-inquiry benchmark proves SR&C needs it.
5. **Editorial nonprofit design system (not a Bootstrap/AI template):** `docs/design/research/SRC_DESIGN_SPEC_V2.md` synthesizes 39 live nonprofits into a distinctive system: **Fraunces + Montserrat**, navy/sand/flag-derived pillar colors, the ownable **"rise line"** motif, live server-rendered stats with `"As of"` dates, and zero generic card grids or stock/AI people.
6. **Radical honesty on unverified facts:** Zero invented financials, board bios, or fake pilot revenue/start dates; explicit placeholders (`"SR&C will add this here"`) and flagged discrepancies (`110` vs `~115` staff). KPMG judges and Devin (a CFO) will notice immediately.

### High-ROI Differentiators We Can Add Cheaply (1–4 Hours Each)
1. **Live physical-phone airplane-mode demo on stage** (backed by a recorded fallback video): Watching James capture a WASH entry + school-fee receipt in airplane mode, reconnect, approve in Admin, refresh `/` to watch **105 → 106** and the map pin appear, and then withdraw consent to watch the photo vanish (`404`) is unforgettable.
2. **One-page "CFO Handoff Brief" slide/handout:** Itemized USD monthly cost range ($55–$100/mo with the no-NAT savings called out), Build-vs-Buy matrix, SR&C account/domain ownership transfer checklist, and the exact timestamp of our tested RDS snapshot restore.
3. **Empirical 30-Inquiry Rules vs. Bedrock Scorecard:** A clean 4-row table showing accuracy, latency, and monthly cost of `$0 Rules` vs. `Bedrock` on 30 realistic inquiries—turning our "AI ships off" decision into data-backed consulting advice.
4. **Slow 3G + WCAG 2.2 AA Proof Strip in the Deck:** One slide showing DevTools Slow 3G load time (< 5s), first-load payload (< 1 MB public, ~140 KB field), and Lighthouse Accessibility scores across 5 pages.
5. **Non-Developer Acceptance Test Proof:** Documenting Wednesday's real outside tester completing the brief's exact 3 tasks (publish an update, approve a field entry, export CRM) with zero developer help, plus the 5 fixes we shipped from their feedback.

---

## 4. Requirement Changes to Propose (Brief-Invited Scope Discipline)

The brief explicitly invites us to reshape the wishlist: *"You have full latitude to change his requirements. Be thoughtful about the needs underneath each request, and explain your reasoning in your presentation."* Every change below is backed by SR&C's real constraints and belongs on our Problem/Solution Matrix (Cols 3–5) and Friday Scope Slide:

| Wishlist Item | Change / Cut / Reshape | How We Justify It to KPMG Judges & SR&C |
|---|---|---|
| **1. University Project Board** (open problems, rubric scoring, milestone funding, progress reports) | **Reshape → Defer grant engine to Phase 2.** Ship an open-problems showcase + pre-filled University inquiry path into Lite CRM; defer rubric scoring and milestone disbursement workflows. | **90% of SR&C's $1M–$2M/yr funds WASH & education.** Building custom grant-accounting software for occasional student teams adds high maintenance overhead for a non-technical team while delaying the field-proof spine Corey called the core. |
| **2. AI-Assisted Features** (triage, draft replies, donor updates) | **Reshape → Rules-first ($0) + Bedrock toggle shipped OFF.** Always-on rules triage, reply templates, and a DB-sourced donor fact sheet run at $0. Bedrock (Sydney, IAM-auth, scrubbed fields only) is wired and tested on 30 inquiries, but ships off by default. | Non-technical staff shouldn't manage expiring API keys or surprise token bills. Every dollar saved goes to families. Our 30-inquiry test proves rules handle structured inquiries reliably at $0; SR&C flips Bedrock on only if inquiry volume justifies it. |
| **3. Impact Map** (GPS pins from field entries) | **Change → Generalized ~11 km / province pins + EXIF GPS stripping.** Never plot exact household coordinates for WASH stations, school fees, or widow support. | WASH stations are built **at members' homes** (Client Deck Slide 5). Publishing exact home GPS creates a child-safety and privacy risk. ~11 km / province pins still prove geographic reach to World Vision while protecting families. |
| **4. Site Management / CMS** (edit pages, results, businesses, stories + version history) | **Reshape → Structured section editor (draft → publish + rollback), not a freeform page builder.** | SR&C has no developer after handoff. A structured editor lets staff safely update hero text, stories, businesses, and docs without breaking mobile layouts or WCAG 2.2 AA contrast. |
| **5. Auth: 3 Roles + MFA** (`admin`, `editor`, `viewer`) | **Reshape → Add 4th submit-only `field` role + expiring, revocable trusted-device MFA.** | Field officers shouldn't approve their own entries, and `viewer` must stay strictly read-only. Requiring a TOTP code on every reconnect on cheap Androids would break field adoption; once-per-device trust (revocable when a phone is lost) balances security with Honiara reality. |
| **6. Email Delivery & AWS Network** | **Change → Managed AWS SES (not custom mail server) + Public-subnet Beanstalk / Private RDS (no NAT Gateway).** | Classic Build-vs-Buy and cloud-cost discipline: SES handles SPF/DKIM/DMARC for pennies with zero mail-server upkeep, and skipping the NAT Gateway saves **~$32+/mo (~$384/yr)** while keeping PostgreSQL completely private. |
| **7. Mobile Field App** | **Reshape → 3-tap WASH & school-fee-first installable PWA (140 KB) with photo compression & Wi-Fi-only toggle.** | Zero app-store friction on cheap Chinese Androids, respects ~7th-grade English literacy, protects expensive prepaid data, and directly solves Corey's #1 closing request. |

---

## 5. 20-Minute Pitch Storyline & Live Demo Path

**Slot:** Fri Dec 4, 3:00–3:45 PM, TNRB 1216 (20 min presentation + demo · 5 min Q&A).  
**Dress:** Business professional. **Timekeeper:** Spencer (hard check at 10:00 and 16:00; stop at 19:15 for clean buffer).  
**Core Thesis Line (repeated at open and close):** *"Samuel's job is the job-creation pillar; his offline entries are the proof; Sela and World Vision are who need to see it."*

| Min | Segment | Speaker | What Happens / Live Demo Path |
|---|---|---|---|
| **0:00–2:30** | **1. The Real Problem** | **Liam (PO)** | Open with Corey's reality: $1M–$2M/yr, 90% in WASH (105 stations) and education (977 kids), 17% grid power, ~7th-grade staff on cheap Androids, and partners like World Vision asking for a site SR&C doesn't have. Introduce our two personas: **Samuel Ini** (water-tank crew) and **Sela Monlux** (prospective donor/partner). State the thesis. |
| **2:30–5:00** | **2. Public Site Tour (Sela & World Vision's View)** | **Liam (PO)** | Live on **`https://srca.life`**: show editorial branding (Fraunces + Montserrat, rise-line motif, original logo), **Home** live DB stats (`977`, `105`, `110`, `65`) with `"As of"` date and `"How we count"`, **Our Work** (WASH + Education + "A job first, then a business"), **Impact Map** (~11 km privacy-safe pins + accessible table twin), **Our Businesses** (honest `Pilot (planning)` status), and **Accountability** (transparent placeholders—zero invented financials). |
| **5:00–10:30** | **3. The Centerpiece: Offline Field Loop** | **James** (Field) → **Spencer** (Admin) → **Liam** (Public) | **Live end-to-end spine:**<br>1. **James** puts a real Android phone in **Airplane Mode**, opens the 140 KB installed PWA (`/field`), logs a **WASH station + school-fee receipt**, records guardian/adult consent *before* the camera opens, snaps a photo (compressed on-device, EXIF GPS stripped), and shows it queued in the Outbox (mentioning our 10-entry airplane-mode test + conflict picker).<br>2. **James** turns off Airplane Mode → auto-syncs with UUID idempotency.<br>3. **Spencer** (already signed in via MFA to `/admin/review`) inspects the pending entry + consent record and clicks **Approve**.<br>4. **Liam** refreshes `https://srca.life` and `/map` → headline count increments live and the generalized pin appears.<br>5. **Spencer** clicks **Withdraw Consent** on the photo → direct photo URL immediately returns `404` and disappears publicly. |
| **10:30–13:00** | **4. Donor/Partner Pipeline & Guardrailed AI** | **Spencer (SM)** | **Liam** submits Sela's pre-filled Donor/Business inquiry on `/get-involved/donor` (CSRF, honeypot, rate limit, email dedupe). **Spencer** opens `/admin/crm`: shows the new inquiry auto-triaged by **$0 rules**, the **5-business-day overdue flag**, notes/status workflow, **Admin-only CSV export** (and audit log row), then flips on the **Bedrock AI helper** for one inquiry (showing scrubbed payload, human-in-the-loop draft, and our 30-inquiry Rules vs. Bedrock accuracy table). |
| **13:00–16:30** | **5. Architecture, Security & CFO Handoff** | **Parker** | Slide + live proof: **Sydney (`ap-southeast-2`)** latency justification, CloudFormation VPC `10.20.0.0/16` across 2 AZs, no-NAT cost savings (~$32+/mo saved), private RDS + Secrets Manager + tested restore timestamp, S3 private bucket + SES SPF/DKIM/DMARC, Build-vs-Buy matrix, **itemized monthly USD cost ($55–$100/mo)**, and SR&C full ownership of `srca.life`, AWS account, and logo rights. |
| **16:30–19:15** | **6. Scope Changes, Honest Status & Close** | **Liam** (Scope) + **Spencer** (Honest Status) | **Liam** walks through the 4 biggest brief-invited requirement changes (University Board deferred, AI shipped off, ~11 km child-safe map pins, structured CMS). **Spencer** gives a candid **"What's Done / What's Waiting on SR&C / Phase 2"** accounting (including the `110` vs `~115` staff confirmation). **Liam** closes on the thesis line. |
| **19:15–20:00** | **Buffer → Q&A** | **All** | Clean handoff into 5-min Q&A. Every teammate answers at least one cross-layer question. |

**Demo Contingency Plan:** If room A/V cannot mirror the Android phone, James runs the exact same `/field` PWA in **Chrome DevTools → Network: Offline + Mobile 375px**, and we keep a **90-second backup video** of the physical-phone airplane test recorded Thursday evening.

---

## 6. Top 10 Risks That Lose the Competition (With Mitigations)

| # | Risk | Impact | Mitigation (Owner + Deadline) |
|---|---|---|---|
| **1** | **Paused UI restyle leaves half-restyled / broken views in `app/`** (`COMMAND_CENTER.md` ~10:45 PM) | Breaks public/admin visual polish and risks runtime EJS/CSS regressions before deploy. | **Liam + Parker (Tue AM):** Audit `git status` / `app/src/views` & `public/css` immediately; either finish the `SRC_DESIGN_SPEC_V2` + `WEBSITE_LAYOUT.md` restyle cleanly on a branch or revert partial files before Tuesday deploy. |
| **2** | **AWS deployment stalls (ACM, RDS, Beanstalk, S3, SES still ⬜)** | Missing Tue hello-world gate cascades into missing Wed working-page proof and Thu overnight probe failure (costs IS 404 + 403 + 401). | **Spencer + Parker (Tue AM–PM):** Request ACM cert for `srca.life` first thing Tue 9 AM; create RDS + Secrets Manager + S3 + Beanstalk by Tue 6 PM; deploy `app/` and verify `https://srca.life/health` by Tue 11:59 PM. |
| **3** | **Irreversible IS 401 before-work screenshots or nightly PNGs missed** (Mon PNG ⚠️; 4th wireframe missing) | Instant unrecoverable loss on IS 401 Criterion 1 (weight 15). | **Liam + Spencer (Mon night + daily 8:55 AM):** Finish 4th wireframe + submit Mon PNG + links tonight. Tue–Thu: nobody clocks in on Trello until Spencer confirms the morning backlog/burndown screenshot is saved. |
| **4** | **Airplane-mode demo fails live on stage or fails on a real Android** | Wrecks the 20-pt Presentation centerpiece and Corey's #1 priority. | **James (Wed night + Thu AM):** Run full 10-entry airplane-mode test with photos on a real Android Wed night / Thu morning; record 90-sec backup video Thu evening; prep Chrome Offline fallback. |
| **5** | **Thursday overnight faculty probe catches security/data bugs** (plain-text TOTP secrets/reuse, `PGSSL_REJECT_UNAUTHORIZED=false`, leaked `parker-intex-user` IAM password, missing public form fields) | Faculty arm KPMG judges with specific bugs found overnight, tanking IS 403/404 and Q&A credibility. | **Parker + Spencer (Tue–Thu 3 PM):** Rotate `parker-intex-user` password + enable MFA immediately; enable RDS CA bundle (`PGSSL_REJECT_UNAUTHORIZED=true`); encrypt TOTP secrets + block code reuse; add missing Brief inquiry fields (`organization_role`, `country_state`, `support_types`, `newsletter_opt_in`); run full hostile-input pass Thu 3–5 PM. |
| **6** | **Logo ownership trap (CL-A05): Design.com AI trace still in kit** | Fails Brief requirement *"SRCA owns all rights to the logo and brand"*. | **Liam (Tue midday):** Finalize original hand-drawn vector ("Many Hands" lead, "Water Close to Home" fallback) in Figma and export all 6 lockups (full + compact × color/black/white) in SVG, PNG (32/180/512), PDF + source. |
| **7** | **Q&A collapse when judges ask a teammate about another lane (PRES-18)** | 15% of Presentation grade; faculty explicitly test whether everyone understands the whole stack beyond AI output. | **Spencer (Wed–Fri AM):** Run 10-min "show your layer" at Wed/Thu standups; every teammate demos someone else's layer once by Fri 11 AM; distribute a 1-page cross-layer Q&A cheat sheet (AWS, DB, PWA, AI). |
| **8** | **Scope creep kills Thursday noon freeze** (chasing 50 sitemap screens or full CMS/AI drafts) | Leaves core deliverables (IS 402 Excel/ERD/SQL, IS 404 PDF, AI Disclosure, 5 user-test fixes) rushed or incomplete at Thu 11:59 PM. | **Liam (PO) + Spencer (SM):** Enforce strict **Thu 12:00 PM feature freeze**. Cut from the bottom of `WEBSITE_LAYOUT.md` §2 (AI drafts, full CMS, university admin, dark mode) and document cuts honestly on Thursday's Matrix. |
| **9** | **Unverified copy or conflicting facts leak onto the live site** (`businesses run by widows`, `in villages`, `local schools and teachers`, `110` vs `~115` staff, DEMO rows) | Destroys credibility with Corey/Devin and violates team Rule 2 ("no invented facts"). | **Liam (Wed PM):** Scrub all 4 flagged copy lines from `app/` (per `SITE_CONTENT_INVENTORY.md`), verify zero `DEMO` records appear publicly, and note the `110` (deck) vs `~115` (brief) staff discrepancy transparently in Handoff/About. |
| **10** | **Running over 20 minutes and rushing Handoff/Scope slides** | Judges cut you off at 20:00, forfeiting up to 40% of Presentation points (Handoff 25% + Scope 15%). | **Spencer (Fri AM):** Run two strictly timed rehearsals targeting **19:00**; pre-log Admin before stepping up; never live-type long forms when a short pre-filled path proves the exact same flow. |

---

## 7. Ranked "Next 48 Hours" Plan (Tue Dec 1 – Wed Dec 2 → Thu Noon Freeze)

Ordered by **grading points + judge persuasion per hour**:

| Rank | Task | Owner | Est. Hrs | Points + Persuasion Impact | Done Means |
|---:|---|---|---:|---|---|
| **1** | **Finish Mon PNG + rotate compromised IAM password + enable MFA** | Liam (PNG), Parker (IAM) | 0.75 h | **Critical / Existential:** Saves IS 401 Mon grade (401-43..45) and secures the AWS account (`parker-intex-user` was shared in chat). | Mon PNG + Figma/Trello links submitted; IAM password rotated + MFA active. |
| **2** | **Deploy `app/` live on `https://srca.life` (ACM + RDS + Secrets + S3 + Beanstalk + HTTPS redirect)** | Spencer + Parker | 4.5 h | **Highest points/hr:** Unlocks IS 404 (20% of grade), IS 401 Wed working-page proof, and all live testing. | `https://srca.life/health` = 200, `http://` → `https://`, DB migrated + seeded, first PR merged. |
| **3** | **IS 402 Core Package (build once, cleanly): 3NF Excel (separate surrogate-key tab) + ERD + clean `.sql`** | Spencer | 4.0 h | **20% of total grade (IS 402)** + Tue FigJam ERD (IS 401). Prof. Hilton confirmed no rework needed later. | 3NF workbook, ERD on Tue FigJam, and `.sql` verified on throwaway Postgres. |
| **4** | **Resolve paused UI restyle + ship Editorial Public Site (`SRC_DESIGN_SPEC_V2` + `WEBSITE_LAYOUT` rev 2)** | Liam (+ Parker) | 5.0 h | **#1 Visual Persuasion:** Separates us from 42 template sites; fixes 4 unverified copy lines + adds Brief inquiry form fields + cleans half-restyled files. | Home (6 sections, Fraunces + Montserrat, live stats, rise-line hero), 3 pillar pages, Map + table twin, Businesses, Accountability, Get Involved live on `srca.life`. |
| **5** | **Finalize Original Logo ("Many Hands" / fallback) + Brand Kit Exports (6 lockups)** | Liam | 2.5 h | **Closes CL-A05 risk** + unblocks Tue AI UI designs & PWA manifest icons. | Original vector redrawn in Figma; color/black/white full + compact SVG/PNG/PDF exported; wired into header + favicon + `/field` manifest. |
| **6** | **IS 401 Tuesday & Wednesday Daily Gates (before-work shots, 3 AI designs, Arch/DFD diagrams, 5-page review, real user test + 5 shipped fixes)** | Liam + Spencer | 4.0 h | **~12% of total grade** (IS 401 Tue + Wed criteria); outside user test also satisfies non-dev handoff proof (CL-F11). | Tue & Wed PNGs submitted by 11:59 PM; 5 user-test fixes shipped by Thu noon. |
| **7** | **End-to-End Offline PWA Proof on Real Android (10-entry airplane-mode test + photo compression + conflict picker + auto-send)** | James | 4.5 h | **20% of Presentation + 14% of IS 403** + Corey's #1 stated priority. | 10 entries w/ photos logged offline on real Android → reconnect → 10 unique rows in live `/admin/review` → approve updates Home & Map. |
| **8** | **Security & Overnight-Probe Hardening (SES SPF/DKIM/DMARC, RDS TLS CA, TOTP encryption/no-reuse, grader accounts, Lighthouse/axe AA + Slow 3G)** | Parker + James | 3.5 h | **Protects every class grade** against Thu overnight faculty probing. | `PGSSL_REJECT_UNAUTHORIZED=true`, TOTP hardened, SES verified on `srca.life`, 4 grader logins documented, Slow 3G (<1 MB, <5s) & WCAG AA verified. |
| **9** | **30-Inquiry Rules vs. Bedrock AI Benchmark + In-Product AI Docs** | James (+ Parker) | 3.0 h | **High persuasion + CL-E01..E08:** Proves "AI built, shipped off" with real accuracy numbers, zero PII, and graceful fallback. | 30 realistic inquiries scored (Rules vs. Bedrock); `docs/AI_PRODUCT_SPEC.md` written; Bedrock toggle demo-ready. |
| **10** | **IS 404 Handoff PDF (incl. tested RDS restore + CloudFormation +1 EC) + Build-vs-Buy + Monthly USD Costs + Admin Guide + AI Disclosure** | Parker (404), Spencer (Handoff), Liam (AI Disc) | 4.5 h | **15% of IS 404 + 25% of Presentation Handoff + Compliance.** | Complete IS 404 PDF w/ CloudShell outputs & restore proof; Build-vs-Buy & $55–$100/mo USD table; `ADMIN_GUIDE.md`; team AI Disclosure. |
| **11** | **Pitch Deck, Backup Demo Video, Hostile Pass & Cross-Layer Q&A Drill** | All (Liam deck, James video, Spencer drill) | 3.5 h | **Locks in the 20% Presentation win** and prevents Q&A/A/V surprises. | Timed 19:00 deck + 90-sec backup video; Thu 3–5 PM hostile pass green; every teammate passes cross-layer Q&A. |
