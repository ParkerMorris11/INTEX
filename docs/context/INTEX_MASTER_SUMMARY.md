# Fall 2026 INTEX — Master Summary & Complete Notes

**Team:** Group 4-07 — Liam Tanaka (PO), Spencer Warren (SM), James Richardson (Dev), Parker Morris (Dev) *(Note: FigJam team sticky currently says `4-17` — confirm & fix to `4-07`)*  
**Presentation Slot:** **Friday, Dec 4, 3:00–3:45 PM MST — TNRB 1216** *(recheck Friday morning)*  
**Team FigJam Board:** https://www.figma.com/board/hft5SECR1xbEoyaEczGHqt/2026F-INTEX-Figma-template-4-07?node-id=0-1  
**Client:** Solomon Rise & Care Association (SRCA) — Solomon Islands  
**Sponsor:** KPMG (Friday lunch + prizes for top 3 teams)  
**Official Project Brief:** https://intex.schuetzler.net/projects/intex-f26  
**Sources Synthesized:** Official INTEX F26 website brief, Live FigJam Board (`hft5SECR1xbEoyaEczGHqt`), Client Deck (`Solomon Rise & Care - BYU IS Students.pdf`), Faculty Deck (`INTEX Kickoff Fall 2026.pptx`), Kickoff Recording Part 1 (Nov 30, 9:01 AM, 64.6 min), Kickoff Recording Part 2 (Nov 30, 10:06 AM, 7.2 min), and live kickoff notes.

---

## 1. Critical Deadlines & Week Schedule

| When (MST) | Deliverable / Event | Details |
|---|---|---|
| **Mon Nov 30, 9:00 AM** | INTEX Kickoff (W408/410) | Completed |
| **Mon Nov 30, 2:00 PM** | **Service Project: "Anyone, Anywhere" 1-Page Pitch** | Separate from INTEX; submit on INTEX site. Judged by Orchard Charities. |
| **Mon Nov 30, 11:59 PM** | **IS 401 Monday Sprint Deliverables** | Export FigJam Monday section + Problem/Solution Matrix (cols 1–2) as PNG; submit Figma & Trello links. **Product Owner submits.** |
| **Tue Dec 1, 11:59 PM** | **IS 401 Tuesday Sprint Deliverables** | Export FigJam Tuesday section as PNG (3 AI design options + feedback/pick, ERD, system architecture, data flow diagrams). |
| **Wed Dec 2, 11:59 PM** | **IS 401 Wednesday Sprint Deliverables** | Export FigJam Wednesday section as PNG (burndown, backlog, 5 key screens, 1 working vertical slice, user feedback). |
| **Thu Dec 3, 11:59 PM** | **ALL Class Deliverables Due** (IS 401, 402, 403, 404 + AI Disclosure) | **Why Thursday night?** Faculty test/probe sites overnight so judges can ask team-specific questions on Friday to verify you truly understand what you built. |
| **Fri Dec 4, 11:30 AM** | KPMG Student Lunch (W408/410) | Casual is okay for lunch if your slot is late (e.g., 3:30), **business professional** for presentation. |
| **Fri Dec 4, Assigned Slot** | **Final Presentation to Judges** | 40 min total: 20 min pitch/demo, 5 min Q&A, 5 min deliberation (wait in hall), 5–10 min feedback. |
| **Fri Dec 4, 11:59 PM** | **Peer Evaluations Due** | Individual submission. |

### Grading Breakdown
- **20%** Final Presentation (judged by KPMG-provided industry judges)
- **20%** IS 401 (Project Management & Design — Dr. Cutler)
- **20%** IS 402 (Database — Prof. Hilton)
- **20%** IS 403 (Business Programming — Prof. Anderson)
- **20%** IS 404 (IT Infrastructure)
- **Workload expectation:** ~40+ hours over 4 days (Mon–Thu).

---

## 2. Client Deep Dive: Solomon Rise & Care Association (SRCA)

### Founders & Leadership
- **Corey Lindley (Founder):** Co-founder of doTERRA; 30+ years in direct selling C-suite (Nu Skin, doTERRA); started career at Deloitte (1987); BS Accounting, MBA. Retired from doTERRA with his wife to serve an 18-month LDS mission in the Solomon Islands (returned March; visiting again in February). Funded through their family foundation (**Orchard Charities**), contributing **$1M–$2M/year**.
- **Devin Lindley (Son / Strategic Lead):** BS Accounting (BYU), MBA (Wharton); background in IB, PE, VC; currently CFO at Skillstruck (K–12 CS EdTech). Recently visited the Solomon Islands to support the local team.

### Organization & Impact Metrics (From Kickoff + Live Notes)
- **Name:** Solomon Rise & Care Association (SRCA), formerly *Solomon Bridge*, established in 2025.
- **Current Web Presence:** None — no website, no internal or external web tools. Partners (e.g., **World Vision**) keep asking for a website to evaluate collaboration and funding.
- **Church Growth Context:** During Corey's 18-month mission, Church membership grew from ~1,500 to ~4,000 (2,000+ convert baptisms, 4 branches → 11 branches; became a standalone mission in July). Currently SRCA primarily serves Church members due to family-funding limits; a web presence enables outside partnerships/funding to expand impact.
- **Three Pillars & Key Numbers (Verified from SR&C Nov 2026 Program Data):**
  - **Official Mission:** *"Uplift families in the Solomon Islands by bridging the gap between need and opportunity, with dignity, faith and self-reliance."*
  - **How Needs Are Found:** Local Church leaders, Relief Society sisters, and ministering visits.
  1. **Education:** **977 children and youth** in school (Nursery through Form 7 / K–12 equivalent); authorized provider of **Church P-13 education funds**; uniforms, books, supplies, academic & spiritual mentoring; partners with **BYU Pathway**.
  2. **Basic Human Needs (Clean Water & Shelter):** **105 WASH stations** built at members' homes (water tank, toilet, shower, sink — serving **450+ people**, built by local SR&C crews which also creates jobs), cyclone-resilient home repairs for widows/elderly/single parents, and food support for **65 widows and single mothers**.
  3. **Job Creation ("A job first, then a business"):** **110 local employees** (all Church members, including local priesthood leaders). Nationally, **~9,000** youth enter the job market annually while only **~2,100 formal jobs** are created. Only ~20% of church members have jobs, and **90% of those jobs are provided by SRCA**.
     - *Lesson learned:* **600+ microloans** (after the Church's *Starting and Growing a Business* class) mostly failed because borrowers had never held a job and cash went to urgent family needs.
     - *6-Month SR&C-Owned Pilots:*
       - **Pilot 1 — Café / shave ice shop:** Led by SR&C women's team; scouting outside hotels (e.g., **Pematina Plaza** or **the port**).
       - **Pilot 2 — Farming & gardens:** Chickens, pigs, crops for local markets; high poultry demand (**one supplier currently imports all day-old chicks**).
       - **Possible Pilot — HER Project (with World Vision):** Women make & sell reusable sanitary pads + menstrual health education for girls in **Makira Province**.

> **CRITICAL CLIENT SIGNAL (from Corey's Closing Remarks in Recording 2):**  
> Even though job creation gets a lot of airtime as the *future* challenge, **90% of SRCA's current $1M–$2M/year funding goes to wash stations and education.** Corey explicitly emphasized that an **offline-capable field officer workflow** — registering kids for school, snapping photos of receipts and completed wash stations, and syncing later for accountability to the Church and partner NGOs — is **HUGE** for SRCA today. Tracking is currently very hard for local staff, so **the simpler the better**.

### Solomon Islands Ground-Truth Constraints (Design Around These!)
- **Geography & Demographics:** ~840,000–850,000 population (larger than Tahiti, Tonga, and Samoa combined; growing rapidly, projected to surpass Fiji in 5 years). Capital is **Honiara** on **Guadalcanal** (WWII Battle of Guadalcanal site). Most outer islands have **no roads** (boat access only). Very different from tourism-driven Fiji.
- **Power & Connectivity:** Only **~17% have electricity** (83% of homes have no electricity or running water). Data is slow, unreliable, and expensive outside Honiara. People charge phones at church outlets and hop onto Starlink/hotspots when available.
- **Devices:**
  - General public: ~30% of adults own cheap Chinese Android phones; almost no computer usage; communicate primarily via **Facebook Messenger** (not WhatsApp, because people frequently lose phones and change numbers).
  - SRCA core team: Has computers (and 100 Chromebooks arriving next week for BYU Pathway/education), plus ~110–115 local staff with an **average ~7th-grade education** (hardworking, eager to learn, non-technical).
- **Language:** Official language is English, spoken fluently by only ~2%; locals speak **Solomon Pidgin** (~2,000 simplified English-based words) plus native dialects.
  - **Official Decision (from Kickoff Q&A):** **Build the website in English** (primary public audience is international donors/NGOs, and official/government business is in English), keeping copy and admin/field UI **ultra-simple, clear, and icon-friendly** for ~7th-grade English readers.

---

## 3. Core Strategic Philosophy: "Fall in Love with the Problem, Not the Solution"

- **Scope Triangle:** Time (4 days) and Resources (your team) are **fixed**; **Scope is flexible**.
- The client's wishlist is a *dream list* where they jumped to solutions. You have **full latitude to adjust, simplify, or reshape requirements** as long as you:
  1. Identify the underlying problem behind each request.
  2. Justify why your scoped solution serves SRCA better (in your IS 401 Problem/Solution Matrix and Friday presentation).
- **Key rule:** Results displayed on the public site must come **from database/field data**, not hardcoded text typed onto a page.

---

## 4. Client Wishlist Summary

### Part A: Logo & Branding
- Full logo + compact icon version, each in **color, 1-color black, and 1-color white** (legible as app icon/favicon and printable on low-cost local 1-color printers).
- Accessible color palette (WCAG AA contrast), free web fonts, photo style guidance, culturally respectful Solomon Islands aesthetic.
- Deliver editable source files + SVG, PNG, PDF; SRCA owns all rights.

### Part B: Public Site (Donors, Institutional Funders, Universities, NGOs/Businesses)
- **Home:** Mission, 3 pillars, headline results (calculated from approved field data with as-of dates), leading photos.
- **About:** History, board/leadership, legal status, current partners.
- **Our Work:** One page per pillar (Education, Clean Water & Shelter, Job Creation) with goals, projects, photos, stories, results.
- **Impact Map:** Interactive map of the Solomon Islands showing projects & businesses with photos/details, fed by approved field entries.
- **Our Businesses:** Profile per SRCA business (what it does, employees, start date, progress toward self-sustaining).
- **Accountability:** Where the money goes, annual reports, governance documents.
- **Get Involved:** Separate paths for donors, universities, and businesses → pre-filled inquiry form.
- **University Project Board:** Open problems for university teams; apply → rubric scoring in admin → milestone funding & progress reports.
- **Contact:** Named contact person(s) + inquiry form.

### Part C: Admin Site (US Board/Staff & Local SRCA Core Team)
- **Auth & Roles:** Secure staff login with **MFA** (use AI to help) and 3 roles: `admin`, `editor`, `viewer`.
- **Lite CRM:** Partners, donors, and inquiry submitters.
  - Status workflow: `New` → `Contacted` → `In conversation` → `Partner/Donor` → `Closed`.
  - Add notes & extra contacts, assign owner, filter by type/status/pillar/owner, **CSV export (admins only)**.
  - Auto-reply email to submitter + email alert to assigned staff; spam protection & rate limiting; deduplicate repeat submitters by email; **flag inquiries with no response after 5 business days**.
  - Full CRUD on all tables.
- **Site Management (CMS):** Non-developers edit public pages, results, business profiles, and stories; draft → editor/admin publish workflow with version history.
- **Story & Photo Consent:** Track who gave consent and when; guardian consent required for photos of children; instant withdrawal removes item from public site.
- **Field Entry Review Queue:** Review/approve/reject field submissions before they affect public numbers or the impact map.

### Part D: Mobile Field App (Offline-First PWA for Solomon Islands Staff)
- **Low-bandwidth / Mobile-first:** Design for cheap Android phones first; **< 1 MB first load**; auto-compress & resize uploaded images; main content readable within **5 seconds on slow 3G**; no video/heavy downloads required in-country.
- **Offline-first PWA (installable):**
  - Record: project visits, people served, business metrics (employees, hours, monthly revenue), photos with consent (e.g., school registration receipts, wash station photos), GPS coordinates, short note.
  - Save locally when offline; auto-sync on reconnect; resumable background photo uploads.
  - **Conflict handling:** Never silently lose edits if two staff edit the same record offline — surface both versions to choose.
  - **Acceptance test:** Record **10 entries with photos in airplane mode**, reconnect, and verify all 10 appear in the admin review queue with zero loss or duplication.

### Part E: AI-Assisted Features (Human-in-the-Loop)
- **Inquiry Triage:** Classify inquiry (type, pillar, likely value), flag spam, suggest owner; log staff overrides to measure accuracy.
- **Draft Replies:** Generate editable draft first replies (never auto-sent).
- **Donor Updates from Field Data:** Turn approved field entries/stories for a time period into a draft donor update/newsletter, with every figure linked back to its source entry.
- **Guardrails:** Human approval before anything leaves SRCA; **no beneficiary PII and no unconsented photos sent to AI**; document AI provider, data sent, monthly cost, and graceful fallback when offline/unavailable; test triage accuracy on >=30 realistic inquiries.

### Part F: Technical, Security, Build-vs-Buy & Handoff
- **Build vs. Buy:** Compare building vs. configuring vs. buying for CRM, CMS, and email; recommend and justify on cost, maintainability, and fit.
- **Running Costs:** Itemized monthly cost range + assumptions; SRCA owns all accounts/domains.
- **Security & Privacy:** HTTPS, RBAC, MFA, audit log (who changed/exported what), short threat model, privacy policy, form consent, data minimization.
- **Backups:** Automated daily backups + at least one tested restore before launch.
- **Accessibility:** WCAG 2.2 AA (alt text, contrast, keyboard nav, form labels).
- **Email Delivery:** SPF, DKIM, DMARC configured on SRCA's domain.
- **Handoff Test:** Admin guide, technical README, runbook; non-dev SRCA staff member should be able to publish an update, approve a field entry, and export CRM without developer help.

---

## 5. Class-by-Class Requirements & Professor Clarifications

### IS 401 — Project Management & Design (Dr. Cutler)
- **Setup:** Copy the [2026F INTEX FigJam template](https://www.figma.com/board/fo97q2szO85yE9ZJ4fC0yj/2026F-INTEX-Figma-template?node-id=0-1&p=f&t=LR6wmbNThc3gAOZO-0) and [2026F INTEX Trello template](https://trello.com/b/SNRJ3PzG/2026f-intex-template).
- **Roles:** 1 Product Owner (submits nightly PNGs) + 1 Scrum Master for the whole week (both also develop).
- **Trello Rules:** Single backlog for *all four classes*; single week-long burndown chart covering every card across all columns; **clock in on the exact Trello card you're actively working on** (only one at a time).
- **Daily Sprint Deliverables (Export Selection → PNG before midnight each night):**
  - **Monday:** Problem/Solution Matrix (first 2 columns: requested features vs. underlying problems), 2 personas, MoSCoW table, 1 OKR (1 objective + 2 key results), **Trello backlog screenshot BEFORE starting dev work**, hand-drawn sticky-note wireframes, journey map + pain points, 5 Whys *or* Cause Tree for #1 pain point. Also submit Figma + Trello links.
  - **Tuesday:** 3 AI-generated design options (3 screens each) + user feedback + chosen option & why; ERD, System Architecture Diagram, Data Flow Diagram.
  - **Wednesday:** Burndown chart, backlog, screenshots of 5 most important screens + notes, **1 working vertical slice**, user feedback & top issues found.
  - **Thursday:** Finish Problem/Solution Matrix (what you actually built & why), Hand-drawn wireframe vs. final screen comparison + rationale, Sprint Retrospective, **Honest Solution Assessment** (private to Dr. Cutler, NOT shared with judges), Presentation differentiation plan, Future roadmap & Client Handoff plan, Logged hours + top 3 contributions + daily log per teammate.
- **Overlap note:** If a deliverable overlaps across two classes (e.g., ERD in 401 and 402), submit it in **both** places.

### IS 402 — Database (Prof. Hilton)
- Identify required data from case + client Q&A.
- **Excel Normalization Workbook:** Normalize to **3NF**, one step per tab (just like class), plus a **separate tab adding surrogate keys (IDs)**.
- **ERD:** All tables, fields, data types, relationships, cardinality, and optionality.
- **PostgreSQL Script:** SQL script that creates and populates the database.
- **App Integration:** App reads/updates PostgreSQL via SQL where appropriate.
- **Verbal Clarification (Important!):** You do **NOT** have to go back and redo the normalization spreadsheet, ERD, and initial SQL script as your schema evolves during the week — do your best upfront, and it's fine if the live DB evolves afterward.

### IS 403 — Business Programming (Prof. Anderson)
- **Tech Stack:** **JavaScript, Node.js, Express** (stick to what was taught).
- **Core Requirements:**
  - Professional public landing page.
  - Login controlling access to staff features; logged-in users see **at least one meaningful metric**.
  - Use **cookies**.
  - Call **at least one external API** (Prof. Anderson posted a step-by-step **Map API tutorial** — use it for the Solomon Islands Impact Map!).
  - Full CRUD operations & security.
  - Aim for **ADA / WCAG 2.2 AA compliance**, responsive web design, and **offline support** (PWA / mobile field app — AI is explicitly encouraged for the untaught mobile/offline parts!).
  - **Comment your code** explaining your decisions.

### IS 404 — IT Infrastructure
- **AWS Core Architecture:**
  - Deploy to **AWS Elastic Beanstalk** (load-balanced across **2+ Availability Zones**; min capacity may be set to `1`).
  - **Custom VPC** with CIDR **non-overlapping** with IS 404 lab range (`10.10.0.0/16` — must NOT include `10.10.0.0`–`10.10.255.255`).
  - **Choose & justify AWS Region and AZ count** (especially considering US donors/board vs. Solomon Islands field staff latency/connectivity!).
  - **Custom DNS:** Do **NOT** use the default AWS domain. You **can use your `is404.net` subdomain** (enhancements for additional DNS record types are being rolled out) or buy your own domain.
  - **HTTPS** with **HTTP-to-HTTPS redirection**.
  - **PostgreSQL database (RDS or Aurora)** with credentials stored in **AWS Secrets Manager** and referenced via Beanstalk environment properties.
  - **Principle of least privilege**; team is collectively responsible for any AWS charges incurred.
  - **GitHub PR:** Link to a merged pull request from a feature branch into `main`.
  - **Extra Credit (+1 pt):** Functioning **CloudFormation IaC template** to recreate foundational VPC components (VPC, subnets, security groups, IGW/NAT Gateway; DB and Beanstalk-created resources not required).
- **IS 404 PDF Deliverable Checklist:**
  1. Custom DNS URL to the live web app
  2. Full text of the Beanstalk Saved Configuration file
  3. Complete AWS CloudShell output for `describe-subnets` and `describe-vpcs` (exact commands in [context/WEBSITE_BRIEF_ARCHIVE.md](file:///Users/parkermorris/Documents/Personal/INTEX/docs/WEBSITE_BRIEF_ARCHIVE.md))
  4. Screenshot of AWS Aurora & RDS database table (DB identifier, status, role, engine, Region & AZ)
  5. GitHub URL to merged PR (feature branch → `main`)
  6. **Handoff Documentation:**
     - 2–4 sentences explaining why SRCA can trust your solution
     - Bulleted lists of **Security**, **Reliability**, and **Scalability** features
     - Labeled architecture diagram (AZs, subnets, Beanstalk EC2/ALB, DB instances)
     - End-to-end traffic flow explanation (public internet client → backend DB)
     - Application health check & troubleshooting guide for client
     - Bulleted list of all **database roles and grants**
     - **Monthly AWS cost estimate (as a range)** + documented assumptions
     - *(Optional Extra Credit)* CloudFormation VPC template

---

## 6. Service Project: "Anyone, Anywhere" Small Business Idea Contest (DUE TODAY 2:00 PM)

- **Separate from INTEX** (not graded for INTEX class grade, judged by **Orchard Charities** — Corey & Devin).
- **Inspiration:** Elder Gong's quote *"Anyone, anywhere has the possibility to become anything"* and Alexander Hamilton learning trade/business skills young.
- **Deliverable:** A **one-page pitch** for a social-impact startup or small business helping Solomon Islanders **learn, earn, or grow in their own communities** (without relocating).
- **Must Cover:**
  1. Specific target audience and problem
  2. Proposed solution (may sit under SRCA umbrella or be standalone; AI/tech optional)
  3. Local fit: connectivity, cost, power (17% electricity!), roads/geography, culture, and language
  4. Financial sustainability and job creation model
  5. How SRCA could help launch it
  - *Constraint:* If tech is used, it must work on cheap Android phones with unreliable internet and power.
- **Professor Tip (Prof. Anderson):** Study give-back / social enterprise models like **TOMS** and **Bombas**.
- **Prizes (from Orchard Charities):** Utah Jazz tickets, horse rides, Ruth Theater tickets, gift cards, cash, and potentially funding/support to keep building your idea.

---

## 7. AI Policy, Collaboration & Friday Presentation Playbook

### AI & Collaboration Rules
- **AI is strongly encouraged** across the entire project (design, mobile/offline PWA, MFA, code, docs).
- **You own the result:** Test thoroughly, handle edge cases/bad input, and make sure **every team member** can explain any part of the system.
- **Outside Help:** You may ask classmates, siblings, or professionals for advice/feedback, **but only team members may touch the keyboard / do the work**.
- **AI Disclosure Statement (Due Thu 11:59 PM) — Must Cover:**
  - Tools used (and for which classes/parts)
  - What AI produced or helped with (code, UI designs, copy, diagrams, research)
  - What the team did **without** AI
  - Decisions the team made themselves, plus how AI outputs were reviewed and tested
  - *(Note: Keep this separate from the **in-product AI documentation** in the wishlist: AI provider, data sent, monthly cost, offline fallback, and 30+ inquiry triage accuracy test.)*

### Friday Presentation Format (40 Minutes Total)
1. **Pitch + Tech Demo (20 min):**
   - **Win them over (The Pitch):** Tell a clear story centered on SRCA's real problems; demo the site for donors/partners, US/local staff, and offline field officers; explicitly justify any scope changes you made from the wishlist.
   - **Prepare them to own it (The Handoff):** Explain architecture, data flow, extensibility, accounts/access, monthly costs, and be **honest** about what's finished vs. unfinished / known issues.
2. **Q&A (5 min):** Expect specific technical/design questions informed by faculty overnight testing on Thursday night.
3. **Judge Deliberation (5 min):** Team waits in hallway.
4. **Feedback (5–10 min):** Team returns for direct industry feedback.

---

## 8. Cross-Source Conflicts & Verbal-Only Requirements to Watch

Comparing the public INTEX case text, professor slides, client deck, live FigJam board, and kickoff audio surfaced several subtle discrepancies — handle these proactively:

1. **Team Number Typo (`4-07` vs `4-17`):** FigJam filename and Friday schedule say **4-07** (`3:00–3:45 PM, TNRB 1216`), while the Team box inside FigJam currently reads `4-17`. Fix to `4-07`.
2. **Employee Count (`110` vs `~115`):** Case text & professor slides say `~115`; client deck & Corey in person say `110 local employees`. Cite `110 local employees` (SR&C Nov 2026 program data) or `~110–115`.
3. **Written Wishlist vs. Live Client Priority:** The written wishlist heavily features donor CRM + job creation, while Corey emphasized in person that **~90% of current $1M–$2M/yr funding goes to WASH stations & education** and an **ultra-simple offline-to-online field officer workflow** (school fee registration receipts + wash station photos) is huge today. Address this explicitly in your Problem/Solution Matrix!
4. **AWS Hosting Region & AZ Justification (Verbal-Only):** Not written on the public brief, but stated explicitly by the IS 404 professor during Q&A — **document and justify your AWS region & AZ count in the IS 404 PDF anyway**.
5. **IS 401 Monday Links vs. PNGs:** Slide 15 speaker notes say daily PNGs replace board links, while Slide 25 still lists FigJam & Trello links due Monday 11:59 PM. **Submit both the links and the PNG.**
6. **IS 402 ERD & SQL Turn-In Location:** Slide 25 lists the IS 402 Excel file for Thursday, without specifying where the ERD and PostgreSQL SQL script are uploaded — have all three ready and verify in `#intex` (and include the ERD on Tuesday's FigJam board too).
7. **Service Project Framing & Submission:** Submit on the **INTEX site** by 2:00 PM today (even though the client deck says "through your professor"). Pitching a small business SRCA can launch/run that breaks even and creates jobs satisfies both the broader case text and the narrower professor slide.

---

## 9. Key Links & Repo Docs Index
- **Master Week Checklist:** [INTEX_WEEK_CHECKLIST.md](file:///Users/parkermorris/Documents/Personal/INTEX/docs/INTEX_WEEK_CHECKLIST.md)
- **Exact FigJam Board Guide:** [figjam/FIGJAM_BOARD_GUIDE.md](file:///Users/parkermorris/Documents/Personal/INTEX/docs/FIGJAM_BOARD_GUIDE.md)
- **Detailed Kickoff Transcript Notes:** [context/KICKOFF_NOTES_AND_TRANSCRIPT.md](file:///Users/parkermorris/Documents/Personal/INTEX/docs/KICKOFF_NOTES_AND_TRANSCRIPT.md)
- **Both Slide Decks Digest:** [context/PRESENTATION_DECKS_DIGEST.md](file:///Users/parkermorris/Documents/Personal/INTEX/docs/PRESENTATION_DECKS_DIGEST.md)
- **Full Website Brief & Schedule Archive:** [context/WEBSITE_BRIEF_ARCHIVE.md](file:///Users/parkermorris/Documents/Personal/INTEX/docs/WEBSITE_BRIEF_ARCHIVE.md)
- **Project Brief & Submission Portal:** https://intex.schuetzler.net/projects/intex-f26
- **Team 4-07 FigJam Board:** https://www.figma.com/board/hft5SECR1xbEoyaEczGHqt/2026F-INTEX-Figma-template-4-07?node-id=0-1
- **2026F Trello Template:** https://trello.com/b/SNRJ3PzG/2026f-intex-template
- **Devin & Corey's Slide Deck:** https://byu.box.com/s/n9xjvrza2im4r5qqrwi7fewdt08c74vi
- **Professors' Slide Deck:** https://byu.box.com/s/do3ii3bzbyhe2tppjig83ltachx274um
- **INTEX Slack Channel:** https://is401f2026.slack.com/archives/C0CK7S88E31
- **Presentation Schedule Page:** https://intex.schuetzler.net/p/intex-f26/schedule
