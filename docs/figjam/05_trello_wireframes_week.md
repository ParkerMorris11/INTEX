# FigJam Worker 5 — Trello Backlog, Wireframe Briefs & Tue–Thu Board Prep
**Team:** Group 4-07 (Liam Tanaka PO+Dev · Spencer Warren SM+Dev · James Richardson Dev · Parker Morris Dev+Infra)  
**Client:** Solomon Rise & Care Association (SR&C / SRCA)  
**Board Sections Covered:** Section B.5 (Wireframes), Section B.7 (Trello), Section C (Tuesday), Section D (Wednesday), Section E (Thursday)

> **PRE-EXPORT TYPO FIX (Monday):** Fix Team sticky on FigJam from `4-17` → **`4-07`** before exporting Monday's PNG.

---

## Section B.7: Trello Board (Monday Setup + Full Week Backlog)

- **Trello link:** `[VERIFY — paste Team 4-07 copied Trello board URL]`
- **Product Goal (1 sentence):** Deliver an offline-first field app (PWA), admin review queue + lite CRM, and live-data public impact site so SR&C proves its 90% WASH and education impact and wins institutional partners like World Vision.
- **Monday Sprint Goal:** Lock SR&C's core problems, personas, user journey, MoSCoW scope, OKR, hand-drawn wireframes, and full-week Trello backlog before starting design or coding.

### Trello Operating Rules (All Week — IS 401)
- **Single backlog** covers all four classes (`401`, `402`, `403`, `404`) plus `Client` wishlist items.
- **Single burndown chart** tracks every card across every column all week.
- **Clock in on one card at a time** — the exact card you are actively working on.
- **Screenshot trap:** Always capture the day's Sprint Backlog (and Burndown on Mon/Wed) **before starting that day's work**.

### Full Product Backlog (45 Cards — All Four Classes + Client)

| Card title | Class | Scrum Poker points | Suggested owner | Sprint day |
|---|---|---:|---|---|
| Fix FigJam team # (`4-17`→`4-07`) & copy Trello template | 401 | 1 | Liam | Mon |
| Populate full-week backlog & size all cards (Scrum Poker) | 401 | 2 | Spencer | Mon |
| Screenshot backlog BEFORE work | 401 | 1 | Liam | Mon |
| Screenshot burndown | 401 | 1 | Spencer | Mon |
| Complete Problem/Solution Matrix cols 1–2 (all wishlist) | 401 | 3 | Liam | Mon |
| Create 2 Personas + AI photos + justification | 401 | 3 | James | Mon |
| Build 10+ step Journey Map, 4 pain points & 5 Whys | 401 | 5 | Spencer | Mon |
| Build MoSCoW table (5+ nice-to-haves) & Won't Have note | 401 | 3 | Parker | Mon |
| Write OKR (1 Objective, 2 Key Results + rationale) | 401 | 2 | Parker | Mon |
| Hand-draw 4 screens on paper & upload to FigJam | 401 | 2 | James | Mon |
| Export Monday FigJam PNG & submit Figma + Trello links | 401 | 1 | Liam | Mon |
| Screenshot Tuesday backlog BEFORE work | 401 | 1 | Liam | Tue |
| Generate 3 AI UI design options (3 screens) & pick winner | 401 | 5 | Liam | Tue |
| Build System Architecture & Data Flow diagrams on FigJam | 401 | 3 | Parker | Tue |
| Create IS 402 3NF Excel workbook + Surrogate Keys tab | 402 | 5 | Spencer | Tue |
| Build ERD (fields, types, cardinality) & add to FigJam | 402 | 3 | Spencer | Tue |
| Write PostgreSQL `schema.sql` & `seed.sql` scripts | 402 | 3 | Spencer | Tue |
| Create SR&C logo kit (full+icon; color/B&W; SVG/PNG/PDF) | Client | 3 | Liam | Tue |
| Provision AWS VPC (`10.20.0.0/16`), RDS Postgres & Secrets Mgr | 404 | 5 | Parker | Tue |
| Scaffold Node.js/Express repo, DB pool & brand CSS tokens | 403 | 3 | Parker | Tue |
| Build PWA shell (Service Worker + IndexedDB offline outbox) | 403 | 5 | James | Tue |
| Build AI no-PII guardrails & 30-inquiry test dataset | Client | 3 | James | Tue |
| Export Tuesday FigJam PNG & submit before midnight | 401 | 1 | Liam | Tue |
| Screenshot Wednesday burndown & backlog BEFORE work | 401 | 1 | Spencer | Wed |
| Deploy AWS Beanstalk (2+ AZs), `is404.net` DNS & HTTPS redirect | 404 | 5 | Parker | Wed |
| Build staff login, cookies, MFA & RBAC (`admin`/`editor`/`viewer`) | 403 | 5 | Parker | Wed |
| Build Public Site (Home live stats, Pillars, Businesses, Contact) | 403 | 5 | Liam | Wed |
| Build Solomon Islands Impact Map (Map API + 10 provinces) | 403 | 5 | Liam | Wed |
| Build Admin Field Review Queue (approve/reject/withdraw consent) | 403 | 5 | Spencer | Wed |
| Build Admin Lite CRM (statuses, notes, 5-day flag, CSV export) | 403 | 5 | Spencer | Wed |
| Build Offline Field Entry form (photo compress, EXIF strip, sync) | 403 | 8 | James | Wed |
| Capture Working Page Demo (live URL + UI + RDS table proof) | 401 | 2 | Parker | Wed |
| Run 5-page review (Lighthouse, mobile, errors, heuristics) | 401 | 3 | Liam | Wed |
| Run real user test, log 5 changes & export Wednesday PNG | 401 | 3 | James | Wed |
| Screenshot Thursday backlog BEFORE work | 401 | 1 | Spencer | Thu |
| Implement 5 user-feedback changes, CMS editor & audit log | 403 | 5 | Spencer | Thu |
| Build AI triage, draft replies & source-linked donor updates | Client | 5 | James | Thu |
| Run 30-inquiry AI accuracy test & document AI cost/fallback | Client | 3 | James | Thu |
| Pass 10-entry airplane-mode test, conflict UI & Slow 3G (<1 MB) | Client | 3 | James | Thu |
| Merge GitHub feature PR to `main` & test daily RDS restore | 404 | 3 | Parker | Thu |
| Write CloudFormation VPC IaC (+1 EC) & IS 404 Handoff PDF | 404 | 5 | Parker | Thu |
| Write Build-vs-Buy, cost range, privacy/threat model & runbook | Client | 3 | Spencer | Thu |
| Finish FigJam Thu (Matrix 3–5, Wireframe-vs-Final, Retro, Eval) | 401 | 5 | Liam | Thu |
| Comment IS 403 code, QA edge cases, zip repo & AI Disclosure | 403 | 3 | Parker | Thu |
| Export Thursday FigJam PNG + submit all files & pitch prep | 401 | 2 | Liam | Thu |

*Sprint balance check:* **Mon** 11 cards (24 pts) · **Tue** 12 cards (40 pts) · **Wed** 11 cards (47 pts) · **Thu** 11 cards (38 pts) · **Total:** 45 cards (149 pts). Every day has ≥ 8 cards, points strictly in `{1, 2, 3, 5, 8}`, and 1 owner per card.

---

## Section B.5: Hand-Drawn Wireframes (Monday — 1 Screen Per Teammate)

**Drawing standards (for clean Thursday comparisons):** Use dark pen on blank paper; write screen title, target persona, and Desktop/Phone frame at the top; draw large labels/icons instead of tiny text; photograph straight-on in bright light and upload to FigJam.

### 1. Liam Tanaka (PO + Dev) — Public Home Page *(Desktop)*
**Target:** Persona 2 (Institutional NGO/Foundation Partner, e.g., World Vision) & Donors
- Top navbar: SR&C logo, plain links (`Our Work`, `Impact Map`, `Businesses`, `Accountability`, `Get Involved`, `Staff Login`).
- Hero banner: Plain-English mission statement, one authentic Solomon Islands photo placeholder, and primary CTA (`Partner With Us`).
- Live Impact Strip (3 cards): `105 WASH Stations (450+ People)`, `977 Kids in School`, `110 Local Staff` — each stamped `Live from DB · As of [Date]`.
- Three Pillars section: Clean icon cards for `Education`, `Clean Water & Shelter`, and `Job Creation` linking to pillar pages.
- Interactive Impact Map preview: Outline of Solomon Islands with clickable province pins (Honiara, Guadalcanal, Malaita, Makira) and `Explore Full Map` button.
- Trust & Accountability bar: Funding split (`90% WASH & Education`), governance link, named contact info, and Facebook share link.

### 2. Spencer Warren (SM + Dev) — Admin Field Entry Review Queue *(Desktop)*
**Target:** SR&C Core Staff & US Board (`admin` / `editor`)
- Left admin sidebar: `Dashboard`, `Review Queue` (with pending badge count), `Lite CRM`, `Site Content`, `Audit Log`, role indicator (`Admin`).
- Top filter bar: Filter by status (`Pending`, `Approved`, `Rejected`, `Conflict`), pillar (`WASH`, `Education`, `Jobs`), and province.
- Queue table / card list: Date, staff member, project/pillar, metric count (e.g., `1 WASH station · 6 people`), consent status badge, and GPS tag.
- Side detail drawer: Compressed photo preview, consent proof (`Who consented + Date + Guardian checkbox if child`), note, and `EXIF Stripped` badge.
- Conflict banner (when applicable): Side-by-side "Server Version vs. Field Version" picker so no offline edit is silently lost.
- Primary action bar: Green `Approve & Publish Live`, red `Reject (Add Note)`, and red `Withdraw Consent (Remove from Public)` buttons.

### 3. James Richardson (Dev) — Offline Mobile Field App: "New Entry" *(Cheap Android Portrait)*
**Target:** Persona 1 (SR&C Field Officer, Honiara — ~7th-grade English, cheap Android, intermittent data)
- Top status strip: Clear pill showing `Offline — Saving to Phone` (or `Online`), queued count (`3 Waiting`), and payload size (`~320 KB`).
- Big icon pillar picker: 3 large tap targets (`WASH`, `School / Kids`, `Business`) — Grade 5–7 words, thumb-friendly.
- Simple structured fields: Project dropdown, numeric steppers (`People Served` / `Receipt Amount` / `Hours`), short plain-text note box.
- Auto-GPS & Photo button: Single `Take Photo` button showing auto-compress target (`<150 KB`) and automatic GPS stamp (`Guadalcanal`).
- Mandatory Consent card: `Person's Name`, `Verbal/Written Consent` checkbox, and prominent `Child Photo? Guardian Consent Required` toggle.
- Sticky bottom bar: Large high-contrast `Save Locally` button + `Wi-Fi Only Sync` toggle so prepaid data is never burned by surprise.

### 4. Parker Morris (Dev + Infra) — Staff Login + MFA + Admin Dashboard *(Desktop)*
**Target:** SR&C US Board & Honiara Office Staff (`admin`, `editor`, `viewer`)
- Left half (Login & MFA flow box): Clean SR&C logo, Email + Password inputs, `Remember Session (Secure Cookie)` note, and 6-digit MFA code modal.
- Right half (Post-login Admin Dashboard): Welcome header showing logged-in role badge (`Admin` / `Editor` / `Viewer`) and `Sign Out`.
- Meaningful Live Metrics row (4 KPI tiles): `Pending Field Entries`, `Verified People Served (Month)`, `Open Partner Inquiries`, and `Overdue > 5 Business Days` (highlighted red).
- Action Inbox panel: Two quick tables — `Newest Field Submissions` (jump to Review Queue) and `Unanswered Inquiries > 5 Days` (jump to CRM).
- AI Staff Helper card: Quick button `Generate Draft Donor Update` (labeled `Human Approval Required · No Beneficiary PII Sent`).
- Security & Health footer: Link to `Audit Log`, `System Status (Sydney ap-southeast-2)`, and `Last Daily Backup Verified`.

---

## Section C: Tuesday — Design (Board Prep)

### Tuesday Board Checklist & Screenshot Trap
- **TRAP — DO FIRST (Morning):** Screenshot **Sprint "Tuesday" Backlog** **BEFORE starting Tuesday's work** (must show 8+ cards sized 1–8, 1 owner per card).
- **Sprint Goal (Liam):** Finalize visual design direction, 3NF database schema, architecture/data-flow diagrams, and AWS/Express/PWA foundations.
- **Owners & Exact Board Items:**
  1. **Sprint "Tuesday" Backlog + Sprint Goal** — *Owner: Liam* (screenshot before work starts).
  2. **AI-Generated UI Options (3 Designs × 3 Screens + Evaluation + Winner & Justification)** — *Owner: Liam* (with James/Spencer review).
  3. **ERD Diagram** — *Owner: Spencer* (reuse IS 402 ERD so 401 and 402 stay 100% synced).
  4. **System Architecture Diagram** — *Owner: Parker* (reuse for IS 404 PDF).
  5. **Data Flow Diagram** — *Owner: Parker* (with James on offline sync flow).
  6. **Nightly PNG Export (by 11:59 PM)** — *Owner: Liam*.

### AI-Generated UI Options (3 Designs × 3 Screens)

**The 3 Screens to Generate for Every Option:**
1. **Screen 1:** Public Home Page (Mission + live WASH/Education metrics + Solomon Islands map preview)
2. **Screen 2:** Offline Mobile Field App — New Entry (Cheap Android portrait, big icons, consent toggle, offline badge)
3. **Screen 3:** Admin Field Review Queue + Lite CRM header (Desktop, pending approval list, photo/consent drawer)

**3 Distinct Visual Directions to Prompt AI:**
- **Design 1 — Pacific Clean & Institutional:** Crisp white canvas, deep ocean navy + warm coral accent, system sans-serif fonts, high-contrast stat cards. Built for NGO trust and <300 KB speed.
- **Design 2 — Warm Community Editorial:** Sand/off-white background, forest green + terracotta earth tones, photo-forward storytelling cards, rounded mobile tap buttons.
- **Design 3 — Ultra-Light Civic Utility:** Minimalist high-contrast dark-slate + lagoon teal, dense icon-first grid, zero decorative graphics, optional dark-mode mobile view for battery savings.

**Evaluation Criteria (Use in "Write comments here" stickies — ≤25 words each):**
- **WCAG 2.2 AA contrast:** Text and buttons pass contrast on bright outdoor phone screens and desktop.
- **Grade 5–7 clarity:** Field screen uses clear icons and short words with zero confusing jargon.
- **Low-bandwidth fit:** Stays under 1 MB (target <300 KB) using system fonts and small images.
- **Institutional credibility:** Looks trustworthy to World Vision and foundation reviewers checking accountability data.
- **Cultural respect:** Reflects Solomon Islands warmth without copying sacred or clan-specific motifs.

**Board Fields to Fill Tuesday Afternoon:**
- `Final design choice:` `[Pick Design 1, 2, or 3 after team + peer feedback]`
- `Justification:` `[3–4 sentences tying chosen design to WCAG 2.2 AA, <300 KB Android speed, Grade 5–7 field usability, and NGO partner trust.]`

### Tuesday Diagrams — Content Outlines

#### 1. ERD Outline *(Owner: Spencer — matches IS 402 3NF + Surrogate Keys)*
- `users` (`user_id` PK, `email` UNIQUE, `password_hash`, `mfa_secret`, `role` [`admin`/`editor`/`viewer`], `full_name`, `created_at`)
- `pillars` (`pillar_id` PK, `name` [`Education`/`Clean Water & Shelter`/`Job Creation`], `slug`, `summary`)
- `provinces` (`province_id` PK, `name`, `capital`, `lat`, `lon`) *(10 Solomon Islands provinces)*
- `projects_businesses` (`project_id` PK, `pillar_id` FK, `province_id` FK, `name`, `kind` [`project`/`business`], `start_date`, `status`, `self_sustaining_stage`)
- `field_entries` (`entry_id` PK, `client_uuid` UNIQUE for offline idempotency, `project_id` FK, `recorded_by` FK→`users`, `entry_type`, `entry_date`, `lat`, `lon`, `people_served`, `employees`, `hours`, `monthly_revenue_sbd`, `note`, `review_status` [`pending`/`approved`/`rejected`], `reviewed_by` FK→`users`, `reviewed_at`, `conflict_flag`, `version_num`)
- `media_consents` (`media_id` PK, `entry_id` FK, `file_path`, `exif_stripped` BOOL, `consenter_name`, `consent_type` [`verbal`/`written`], `is_child` BOOL, `guardian_name`, `consented_at`, `withdrawn_at`)
- `contacts` (`contact_id` PK, `email` UNIQUE for dedupe, `full_name`, `phone`, `org_name`, `org_role`, `country_state`)
- `inquiries` (`inquiry_id` PK, `contact_id` FK, `assigned_to` FK→`users`, `inquiry_type`, `giving_range`, `university_program`, `message`, `source_page`, `status` [`New`/`Contacted`/`In conversation`/`Partner/Donor`/`Closed`], `consent_contact` BOOL, `newsletter_opt_in` BOOL, `created_at`, `first_responded_at`)
- `inquiry_pillars` (`inquiry_id` FK, `pillar_id` FK) & `inquiry_notes` (`note_id` PK, `inquiry_id` FK, `author_id` FK, `body`, `created_at`)
- `ai_triage_logs` (`triage_id` PK, `inquiry_id` FK, `predicted_type`, `predicted_pillar`, `spam_flag`, `suggested_owner_id`, `draft_reply`, `staff_overridden` BOOL, `created_at`)
- `cms_pages` (`page_id` PK, `slug`, `title`, `draft_body`, `published_body`, `version_num`, `published_by` FK, `published_at`)
- `audit_logs` (`log_id` PK, `user_id` FK, `action`, `target_table`, `target_id`, `created_at`)
- *Key cardinalities:* `pillars 1..* projects_businesses`, `projects_businesses 1..* field_entries`, `field_entries 0..* media_consents`, `contacts 1..* inquiries`, `inquiries 0..* inquiry_notes`, `users 1..* field_entries / audit_logs`.

#### 2. System Architecture Diagram Outline *(Owner: Parker — matches IS 404)*
- **Clients:** (a) Solomon Islands Field Officer on cheap Android (Offline PWA: Service Worker + IndexedDB + client-side image compression/EXIF strip); (b) US/Global Donor or NGO Partner on Desktop/Mobile; (c) SR&C Admin Staff on Desktop/Chromebook.
- **DNS & Edge:** Custom DNS (`[subdomain].is404.net`) → HTTPS (ACM TLS cert) + HTTP→HTTPS redirect; optional CloudFront CDN note for static public assets.
- **AWS Region (`ap-southeast-2` Sydney) — Justified:** Closest AWS region to Solomon Islands for lowest field-sync latency while serving US/Australian donors reliably.
- **Custom VPC (`10.20.0.0/16` — non-overlapping with lab `10.10.0.0/16`) across 2+ AZs (`ap-southeast-2a`, `ap-southeast-2b`):**
  - *Public Subnets (2 AZs):* Internet Gateway, Application Load Balancer (HTTPS 443, HTTP 80→443 redirect), NAT Gateway (if EC2 private) or public Beanstalk EC2 instances (min 1, load-balanced across 2 AZs) running Node.js + Express.
  - *Private Subnets (2 AZs):* AWS RDS PostgreSQL (isolated security group allowing port `5432` only from Beanstalk SG) + automated daily backups.
- **AWS Managed Services:** AWS Secrets Manager (RDS credentials injected into Beanstalk env properties); IAM least-privilege roles.
- **External APIs:** (a) Map API (Leaflet / Map tile API per Prof. Anderson tutorial) for Impact Map; (b) External AI API (non-PII inquiry text & aggregated approved metrics only — never beneficiary PII or unconsented photos).

#### 3. Data Flow Diagram Outline *(Owner: Parker + James)*
- **Flow 1 — Offline Field Capture to Public Live Impact (Core Thesis):**
  `Field Officer (Android)` → compresses photo & strips EXIF + records consent → saves to local `IndexedDB Outbox` → on Wi-Fi/signal, `POST /api/field-entries` (idempotent `client_uuid`) → Express validates & stores in `RDS (pending)` → `Admin Reviewer` approves in Review Queue → `RDS (approved)` + `audit_logs` → Public Home & Impact Map run live `SQL` aggregates with `as-of` timestamp.
- **Flow 2 — Partner Inquiry to AI-Assisted CRM:**
  `NGO/Donor` submits Get Involved form → rate-limit & spam check → dedupe `contacts` by email → save `inquiries (New)` → `AI Triage Service` (stripped of beneficiary PII) classifies type/pillar & drafts reply → `Staff` reviews, edits, overrides (logged to `ai_triage_logs`), updates CRM status, and resolves before 5-business-day alert.
- **Flow 3 — Auth, RBAC & Consent Withdrawal:**
  `Staff` logs in (Password + MFA) → Express issues signed `HttpOnly/Secure` session cookie → RBAC middleware enforces `admin`/`editor`/`viewer` → clicking `Withdraw Consent` sets `withdrawn_at` in `RDS` and immediately hides photo/story from all public queries.

---

## Section D: Wednesday — One Working Page (Board Prep)

### Wednesday Board Checklist & Screenshot Traps
- **TRAP 1 — DO FIRST (Morning):** Screenshot **Burndown Chart** **BEFORE starting Wednesday's work**.
- **TRAP 2 — DO SECOND (Morning):** Screenshot **Sprint "Wednesday" Backlog** **BEFORE starting Wednesday's work** (8+ cards sized 1–8, 1 owner/card).
- **Sprint Goal (Spencer):** Deploy one live vertical slice persisting to AWS RDS PostgreSQL, build all 5 core pages, run accessibility/heuristic reviews, and capture 5 changes from real user testing.
- **Owners & Exact Board Items:**
  1. **Burndown Chart + Sprint "Wednesday" Backlog + Sprint Goal** — *Owner: Spencer*.
  2. **Working Page Demo (Live URL + UI screenshot + RDS table screenshot)** — *Owner: Parker* (with Spencer/James).
  3. **5-Row Page Review Table (Desktop circled/X'd, Mobile, Lighthouse, Errors, Heuristics)** — *Owner: Liam* (each lane owner checks their own page).
  4. **Real User Feedback (Name, Justification, 5 Planned Changes)** — *Owner: James* (with Liam).
  5. **Nightly PNG Export (by 11:59 PM)** — *Owner: Liam*.

### Working Page Demo (Vertical Slice Target)
- **Recommended Vertical Slice:** **Field Entry Submission → Admin Field Review Queue → RDS PostgreSQL** (deployed live on `https://[subdomain].is404.net`).
- **Why this slice wins:** Proves IS 404 (custom DNS, HTTPS, Beanstalk, RDS, Secrets Manager), IS 403 (Node/Express, login/cookies, SQL write), IS 402 (real PostgreSQL persistence), and our core thesis in one shot.
- **Required FigJam Proof:**
  1. `URL to working page:` `https://[VERIFY — subdomain].is404.net/admin/review`
  2. `Screenshot 1 (UI):` Browser showing a newly approved WASH/education field entry (with live count updated).
  3. `Screenshot 2 (DB):` `psql` / pgAdmin query on AWS RDS showing the `field_entries` row with `review_status = 'approved'` and `reviewed_at` timestamp.

### 5 Most Important Pages to Review (Wednesday Page Review Table)

| # | Page | Owner | Desktop Check (Circle Working / X Broken) | Mobile & Lighthouse Target | Key Error Handling & Heuristic Focus |
|---|---|---|---|---|---|
| 1 | **Public Home** (`/`) | Liam | Live DB counters, 3 pillar cards, CTA, nav links | Mobile portrait <300 KB; Lighthouse A11y **≥ 95** | Fallback message if DB slow; contrast (WCAG AA), clear hierarchy, no hardcoded stats |
| 2 | **Solomon Islands Impact Map** (`/map`) | Liam | Map API tiles, 10 province pins, approved-only popups | Touch-friendly pins on 360px phone; A11y **≥ 90** | Graceful list fallback if Map API/offline fails; keyboard-accessible pin list |
| 3 | **Offline Field App — New Entry** (`/field`) | James | Offline save to IndexedDB, photo compress, consent check, sync | Cheap Android viewport (360×640); A11y **≥ 95** | Block photo submit without consent (guardian if child); clear offline banner & KB size |
| 4 | **Admin Field Review Queue** (`/admin/review`) | Spencer | Login/MFA gate, pending list, approve/reject, withdraw consent | Responsive stacked cards; A11y **≥ 95** | Confirm modal before reject/withdraw; role check blocks `viewer` edits; clear error toasts |
| 5 | **Admin Lite CRM & Inquiry Form** (`/admin/crm` & `/contact`) | Spencer | Inquiry submit + dedupe, status moves, 5-day flag, admin CSV | Responsive form & filters; A11y **≥ 95** | Rate-limit & invalid email validation; hide CSV export from non-admins; clear required labels |

### Real User-Feedback Tester Plan (No Invented Names)
- **Who makes a strong, credible real tester (recruit Wednesday afternoon):**
  - *Option A (Best for Field App):* A non-tech-major friend/roommate or returned missionary (especially Pacific/developing-region service) who has never seen our app — tests the offline Field Entry form on a phone to expose Grade 5–7 clarity and tap-target friction.
  - *Option B (Best for Partner Site):* A BYU business/nonprofit peer or club officer who has never seen SR&C — tests Public Home → Impact Map → Get Involved to verify institutional trust and navigation clarity.
- **Board Fields to Fill Wednesday:**
  - `Name:` `[VERIFY — insert real tester's name after Wednesday session]`
  - `Justification:` *"Selected because they have no prior context on our app and match [a non-technical phone user / a skeptical first-time NGO reviewer], giving honest usability feedback on plain language and task flow."*
  - `Changes 1–5:` Log 5 concrete, buildable UI/copy/error-handling fixes (each assigned to Thursday's backlog card `"Implement 5 user-feedback changes"`).

---

## Section E: Thursday — Iterate (Board Prep)

### Thursday Board Checklist & Screenshot Traps
- **TRAP 1 — DO FIRST (Morning):** Screenshot **Sprint "Thursday" Backlog** **BEFORE starting Thursday's work** (8+ cards sized 1–8, 1 owner/card).
- **TRAP 2 — EXPORT RULE:** Thursday's PNG export **MUST include Section A (completed Problem/Solution Matrix, Columns 1–5)** plus all of Section E!
- **Sprint Goal (Parker):** Ship the 5 user-feedback fixes, complete AI features & acceptance tests (10-entry offline + 30-inquiry AI + RDS restore), and deliver all 4 class turn-ins plus AI Disclosure by 11:59 PM.
- **Owners & Exact Board Items:**
  1. **Sprint "Thursday" Backlog + Sprint Goal** — *Owner: Spencer*.
  2. **Section A Problem/Solution Matrix (Cols 3–5)** — *Owner: Liam*.
  3. **5-Row Wireframe-vs-Final & Scope Cuts/Additions Table** — *Owner: Liam* (all 4 upload final screens).
  4. **Future Plans + Client Handoff Note** — *Owner: Parker* (with Spencer).
  5. **Presentation Stand-Out Plan** — *Owner: Liam*.
  6. **Retrospective Stickies (8 Shoutouts + 8 "Done Better")** — *All 4 teammates* (2 each per column).
  7. **Honest Self-Evaluation Paragraph** — *All 4 together* (10-min huddle Thursday evening).
  8. **Individual Contribution Table (4 rows)** — *All 4 teammates* fill their own row.
  9. **Nightly PNG Export + All Class Submissions (by 11:59 PM)** — *Liam (401), Spencer (402), Parker (403/404), Team (AI Disclosure)*.

### Review Table Scaffolding (5 Rows — Wireframe vs. Final + Scope)

| Row | Original Wireframe (Mon) | Final Screen (Thu) | Likely Scope Cuts (from MoSCoW & Why) | Likely Scope Additions (Not in MoSCoW & Why) |
|---|---|---|---|---|
| 1 | Liam's Public Home sketch | Final live Home screenshot | Video hero cut (too heavy for Solomon Islands <1 MB limit; photo + live stats serve better). | `As-of` live DB timestamps + Facebook Open Graph preview tags (locals share on Facebook). |
| 2 | Spencer's Review Queue sketch | Final Review Queue screenshot | Multi-step CMS version diff viewer cut to simple draft/publish + audit log to focus on field review. | Instant `EXIF Stripped` & guardian-consent badge for child safety accountability. |
| 3 | James's Mobile Field App sketch | Final Android PWA screenshot | Native iOS/Android App Store apps cut (PWA installs free, <300 KB, works on Android 8–11). | `Wi-Fi Only Sync` toggle + live KB payload counter (protects expensive prepaid data). |
| 4 | Parker's Login/MFA/Dashboard sketch | Final Login + Dashboard screenshot | Custom email server cut (recommended managed SES/Resend with SPF/DKIM/DMARC via Build vs. Buy). | Red `Overdue > 5 Business Days` inquiry alert tile right on the main admin dashboard. |
| 5 | Impact Map / CRM *(link Monday home map or CRM notes)* | Final Impact Map or CRM screenshot | Full University Project Board grant-milestone accounting deferred to Phase 2; kept University inquiry path. | `[VERIFY — log any actual Wed user-feedback addition built Thu]` |

### Future Plans & Client Handoff Note (Sticky-Ready Templates)

**If We Had One More INTEX Week (Future Plans):**
- Add a native-reviewed **Solomon Pijin** language toggle for field staff alongside plain English.
- Build full **University Project Board** rubric scoring and milestone grant disbursements (Phase 2).
- Connect live **Amazon SES / Resend** transactional emails on SR&C's domain with verified SPF, DKIM, and DMARC.
- Add **M-Selen** mobile money donation instructions + **CloudFront CDN** for even faster global image caching.
- Run live field testing with SR&C's Honiara core team on their actual Android phones and Chromebooks.

**Client Handoff Note Template (Fill exact status Thursday night):**
- **What's built:** Offline PWA field app (passes 10-entry airplane-mode test), Admin Review Queue with consent withdrawal, Lite CRM + AI triage/drafts/donor updates (30-inquiry tested), live-data Public Site + Solomon Islands Impact Map, AWS Sydney 2-AZ production stack + daily RDS backups.
- **What's not built (Phase 2):** Full University grant-milestone accounting, live automated SES email sending on SR&C's custom domain, native-reviewed Solomon Pijin UI, video hosting.
- **Known issues:** `[VERIFY — list every real Thursday bug/limitation candidly; faculty test overnight!]`.
- **Ownership & Costs:** All source code, brand SVG/PNG/PDF files, admin guide, runbook, and itemized monthly AWS + AI cost range belong 100% to SR&C.

### Plan for Making Friday's Presentation Stand Out
- **Open with SR&C's real math:** 90% of funding is WASH (105 stations) and Education (977 kids) — our demo starts in the field, not a boardroom.
- **Live end-to-end "Magic Moment":** Log a WASH entry in **airplane mode** on a phone → reconnect → approve in Admin Review Queue → watch the live Public Impact Map and Home counter update immediately.
- **Speak both founders' languages:** Show Corey & Janis 3-tap simplicity and child-consent safety; show Devin & KPMG Build-vs-Buy, Sydney AWS latency math, monthly costs, and our 30-inquiry AI accuracy score.
- **Own scope cuts proudly:** Explain *why* PWA beat native apps and *why* we deferred University grant accounting to nail the 90% core.
- **Zero weak links in Q&A:** Every teammate rehearses explaining all 4 layers (401/402/403/404) before Friday at 3:00 PM (TNRB 1216).

### Retrospective Stickies Template (16 Stickies Total — ≤25 Words Each)
- **Shoutouts! (2 per person = 8 total):**
  - Liam (×2): `[Fill Thu evening — name specific teammate help]`
  - Spencer (×2): `[Fill Thu evening]`
  - James (×2): `[Fill Thu evening]`
  - Parker (×2): `[Fill Thu evening]`
- **What could your team have done better? (2 per person = 8 total):**
  - Liam (×2): `[Fill Thu evening — honest process/scope reflection]`
  - Spencer (×2): `[Fill Thu evening]`
  - James (×2): `[Fill Thu evening]`
  - Parker (×2): `[Fill Thu evening]`

### Honest Self-Evaluation Paragraph *(Private to Dr. Cutler — NOT Shown to Judges)*
> **Drafting guide (fill honestly Thursday night — 5–6 sentences):**
> 1. State clearly what our platform solves well today (e.g., offline WASH/education capture → review queue → live public proof without hardcoded stats, plus institutional credibility for partners like World Vision).
> 2. Name honestly where the solution still falls short for real Solomon Islands conditions (e.g., not yet tested on actual low-RAM Android phones on Honiara cell towers; plain English used instead of native-reviewed Solomon Pijin; automated email DNS requires SR&C's real domain).
> 3. Acknowledge any rushed features or technical debt from the 4-day sprint and whether a real non-technical SR&C staff member could operate it smoothly on Day 1.
> 4. Avoid sales hype — accuracy and candor are what IS 401 grades here.

### Individual Contribution Table (4 Rows — Fill Thursday Night)

| Name | Total Hours completed this week | Top 3 contributions this week | A blocker you hit and how it got resolved |
|---|---:|---|---|
| **Liam Tanaka** (PO + Dev) | `[VERIFY — ~40+ hrs]` | 1. IS 401 FigJam/Trello management & nightly PNGs<br>2. SR&C logo/brand kit & AI UI selection<br>3. Public Impact Site & Solomon Islands Map | `[Fill Thu — real blocker + fix]` |
| **Spencer Warren** (SM + Dev) | `[VERIFY — ~40+ hrs]` | 1. Daily standups & Trello burndown discipline<br>2. IS 402 3NF Excel, ERD & PostgreSQL scripts<br>3. Admin Field Review Queue & Lite CRM CRUD | `[Fill Thu — real blocker + fix]` |
| **James Richardson** (Dev) | `[VERIFY — ~40+ hrs]` | 1. Offline-first PWA Field App & photo/EXIF handling<br>2. 10-entry airplane-mode & conflict-handling test<br>3. AI triage/drafts/donor updates & 30-inquiry test | `[Fill Thu — real blocker + fix]` |
| **Parker Morris** (Dev + Infra) | `[VERIFY — ~40+ hrs]` | 1. IS 404 AWS VPC, RDS, Secrets Mgr & Beanstalk (Sydney)<br>2. Staff Auth, MFA, cookies, RBAC & security<br>3. GitHub PR, CloudFormation IaC & Handoff PDF | `[Fill Thu — real blocker + fix]` |

---

## Notes for Director

### Assumptions Made
1. **Custom VPC CIDR:** Used `10.20.0.0/16` as our concrete non-overlapping CIDR (clear of IS 404 lab range `10.10.0.0/16`); Parker can pick any other non-overlapping private CIDR if preferred.
2. **AWS Region:** Locked to `ap-southeast-2` (Sydney) per `00_DIRECTOR_BRIEF.md` and `SOLOMON_ISLANDS_RESEARCH.md` (closest region to Solomon Islands, 2+ AZs).
3. **Wireframe assignments:** Mapped 1 screen per person directly to `docs/GAME_PLAN.md` Section 2 lanes (Liam = Public Home, Spencer = Admin Field Review Queue, James = Offline Field App New Entry, Parker = Login + MFA + Admin Dashboard) so every wireframe converts cleanly into Thursday's Wireframe-vs-Final table.
4. **Row 5 of Thursday's Review Table:** Since there are 4 teammates (4 hand-drawn wireframes) but Section E's Review Table has 5 rows, Row 5 pairs the Impact Map / Lite CRM final screen with the relevant Monday wireframe area — confirm with the team if someone wants to sketch a quick 5th wireframe on Monday so all 5 rows have a 1:1 drawing.
5. **User tester:** Did not invent any name; provided two concrete recruiting profiles for Wednesday so the team captures a genuine tester.

### `[VERIFY]` Items Before Paste/Submission
- `[VERIFY]` Fix FigJam Team sticky `4-17` → `4-07` before Monday 11:59 PM PNG export.
- `[VERIFY]` Paste actual copied Trello board URL into Section B.7 once Liam/Spencer creates it.
- `[VERIFY]` Confirm exact `is404.net` subdomain URL for Wednesday Working Page Demo and Architecture Diagram.
- `[VERIFY]` Confirm in `#intex` Slack where IS 402 ERD and PostgreSQL SQL script are uploaded (in addition to Tuesday's FigJam ERD).
- `[VERIFY]` Fill live values on Wed/Thu: real tester name + 5 changes, Lighthouse scores, actual scope cuts/additions, honest known issues, and actual logged hours/blockers.

### Potential Cross-Section Conflicts to Check
- **MoSCoW (W4) vs. Thursday Scope Cuts/Additions (W5):** Verify that the 3 example "Scope Cuts" listed in Section E (native apps, full University grant-milestone accounting, custom email server) match W4's `Won't Have` / `Could Have` list, and that the listed "Scope Additions" (Wi-Fi-only toggle, EXIF strip, 5-day overdue tile) aren't already listed as `Must Have` in W4 (if W4 puts them in `Must Have`, replace those examples on Thursday with genuine mid-week additions from Wednesday user testing).
- **Personas (W2) vs. Wireframes (W5):** Wireframe briefs intentionally use role titles (`SR&C Field Officer, Honiara` and `Institutional NGO/Foundation Partner`) rather than fictional names so they match W2 without conflict; Director can insert W2's locked fictional persona names in `FIGJAM_GAME_PLAN.md` once W2 is reviewed.
- **Problem/Solution Matrix (W1) vs. Backlog (W5):** Verify every "Yes/No" solution choice in W1 has a matching build or documentation card in the 45-card Trello backlog above.
