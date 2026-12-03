# INTEX Fall 2026 — Master Game Plan (Group 4-07)

**Team:** Liam Tanaka (PO + Dev) · Spencer Warren (SM + Dev) · James Richardson (Dev) · Parker Morris (Dev)  
**Presentation:** Friday, Dec 4 · **3:00–3:45 PM MST · TNRB 1216** *(recheck Friday morning)*  
**Hard Deadlines:** Mon 2:00 PM (Service Project) · Nightly 11:59 PM (IS 401 FigJam PNG) · **Thu 11:59 PM (ALL Deliverables)** · Fri 11:59 PM (Peer Eval)

---

## 1. Winning Product Thesis ("Fall in Love with the Problem")

> **Core Insight:** 90% of SR&C’s $1M–$2M/yr funding goes to **WASH stations (105)** and **education (977 kids)**, yet local staff (~7th-grade education, cheap Android phones, intermittent data) have no simple way to capture & verify field impact, and international partners (like World Vision) have no website to vet SR&C.
>
> **Our V1 Architecture:** One clean, unified platform built around SR&C’s real heartbeat:  
> **Offline Field App (PWA) → Admin Review Queue & Lite CRM → Public Impact Site & Live Map**  
> *(Every headline number on the public site is calculated live from approved PostgreSQL field entries — zero hardcoded impact stats.)*

### Scoped V1 Feature Map (MoSCoW Preview)
- **Must Have (Rock-Solid, Demo-Proof):**
  1. **Brand & Logo Package:** Full + compact icon (color, 1-color black, 1-color white; SVG/PNG/PDF; WCAG 2.2 AA palette).
  2. **Public Site (Node.js + Express, <300 KB first load, English Grade 5–6):** Home (live DB metrics + as-of dates), About, Our Work (3 pillar pages), **Interactive Solomon Islands Impact Map** (external Map API + 10 verified province coords fed by approved field entries), Our Businesses (pilot profiles), Accountability, Get Involved + Contact (pre-filled inquiry paths → CRM DB + dedupe + rate-limit).
  3. **Offline-First Field App (Installable PWA — Corey’s #1 Excitement):** Works in **airplane mode** (`Service Worker` + `IndexedDB` outbox), auto-compresses photos (~100–150 KB, strips EXIF GPS for child safety), captures WASH/education/business entries + GPS + per-photo **consent** (guardian consent for children), Wi-Fi-only sync toggle + payload size display, conflict detection UI → **passes 10-entry airplane-mode test**.
  4. **Admin Site (Login + Cookies + MFA + 3 Roles: `admin`, `editor`, `viewer`):** Dashboard with meaningful live metrics + 5-day unanswered flags, **Field Entry Review Queue** (approve/reject/withdraw consent), **Lite CRM** (pipeline statuses, notes, owner, filters, admin-only CSV export, full CRUD), lightweight CMS editor, audit log.
  5. **AI-Assisted Staff Tools (Human-in-the-Loop):** Inquiry triage (with override logging + 30-inquiry accuracy test), editable draft replies, draft donor update linked to source entries *(zero beneficiary PII or unconsented photos sent to AI)*.
  6. **IS 404 AWS Production Stack:** Custom VPC (non-`10.10.0.0/16`), **`ap-southeast-2` (Sydney)** justified for Solomon Islands latency + CloudFront/CDN notes, RDS PostgreSQL + Secrets Manager, Elastic Beanstalk (2+ AZs, min 1), `is404.net` custom DNS + HTTPS redirect, merged GitHub PR (`feature → main`), CloudFormation VPC IaC (+1 pt extra credit), Handoff PDF + monthly cost range.
- **Smart, Justified "Won't Have" (for V1 — Great Story for Judges!):**
  - *Native iOS/Android App Store apps* → Installable PWA works on cheap Android 8–11 phones with zero app-store friction and <300 KB load.
  - *Full University Project Board grant-milestone accounting* → Ship clean University Partnership path + open-problems list; defer rubric/disbursement accounting to Phase 2 so V1 nails SR&C’s 90% WASH/education core.
  - *Custom-built email marketing server* → Build vs. Buy recommendation: managed transactional email (SES/Resend with SPF/DKIM/DMARC).

---

## 2. Suggested Team Lane Ownership (Everyone Codes, Zero Bottlenecks)

| Teammate | Role | Primary Ownership |
|---|---|---|
| **Liam Tanaka** | PO + Dev | IS 401 FigJam nightly PNG exports & Trello backlog/burndown · Brand/logo kit · Public Site pages & Impact Map (IS 403) |
| **Spencer Warren** | SM + Dev | Daily standups & Trello time-tracking discipline · IS 402 (3NF Excel, Surrogate Keys, ERD, PostgreSQL create/populate SQL) · Admin Lite CRM & Review Queue CRUD |
| **James Richardson** | Dev | Offline-First PWA Field App (Service Worker, IndexedDB outbox, photo compression, conflict UI, 10-entry airplane test) · AI Triage, Draft Replies, Donor Updates & 30-inquiry test |
| **Parker Morris** | Dev + Infra | IS 404 AWS Infrastructure (VPC, RDS, Secrets Manager, Beanstalk 2+ AZs, `is404.net` HTTPS, CloudFormation IaC, Handoff PDF) · Auth/MFA/RBAC/Cookies/Security · GitHub PR & deployment pipeline |

*(Swap any lane freely — just ensure every teammate understands all 4 parts by Friday morning!)*

---

## 3. Day-by-Day Execution Schedule

### Monday, Nov 30 (Today — Strategy, Scope & Sprint 1)
- **By 2:00 PM (`[Due]`):** Upload [context/Simpli_Soap_Service_Project_Pitch_Team_4-07.pdf](file:///Users/parkermorris/Documents/Personal/INTEX/docs/Simpli_Soap_Service_Project_Pitch_Team_4-07.pdf) to `intex.schuetzler.net`.
- **2:00 – 4:00 PM (Setup & Critical Screenshots):**
  - Fix FigJam Team Number (`4-17` → `4-07`).
  - Copy Trello template; populate backlog across **all 4 classes** with Scrum Poker points (`1–8`) and 1 owner per Sprint Monday card.
  - **CRITICAL:** Take Trello Product/Sprint Backlog & Burndown screenshots **BEFORE** starting Monday work.
- **4:00 – 10:00 PM (Complete Monday FigJam Section):**
  - Problem/Solution Matrix (Cols 1–2 for all wishlist features)
  - 2 Personas (e.g., *US Institutional Funder / NGO Partner* + *Solomon Islands Field Officer*) with AI photos + 6 sticky categories + justification
  - 10+ step User Journey Map (Task / Emotion / Pain points) → 4 Top Pain Points → 5 Whys / MECE Cause Tree on #1 pain point
  - MoSCoW table (all requirements + 5+ nice-to-haves + 1 Won't Have justification)
  - 1 OKR (1 Objective + 2 Key Results + justification)
  - 4 hand-drawn pen-and-paper wireframes uploaded
- **By 11:59 PM (`[Due]`):** Liam exports Monday FigJam section + Matrix as PNG and submits PNG + Figma link + Trello link.

### Tuesday, Dec 1 (Design, Database & AWS Foundation)
- **Morning:** Screenshot Sprint Tuesday Backlog (8+ cards, 1–8 pts, 1 owner/card) **before starting**. Generate 3 AI UI design options (3 screens each), collect feedback, pick winner + rationale. Build **ERD**, **System Architecture Diagram**, and **Data Flow Diagram** on FigJam.
- **Afternoon:**
  - **IS 402:** Complete 3NF Excel (1 step/tab) + Surrogate Keys tab + PostgreSQL `schema.sql` & `seed.sql`.
  - **IS 404:** Provision Custom VPC (e.g., `10.20.0.0/16` — non-overlapping with `10.10.0.0/16`), RDS PostgreSQL, and AWS Secrets Manager.
  - **IS 403:** Scaffold Node.js + Express repo, DB connection pool, auth/cookies/MFA skeleton, and brand CSS tokens.
- **By 11:59 PM (`[Due]`):** Liam exports Tuesday FigJam PNG.

### Wednesday, Dec 2 (Working Vertical Slice & Live Deployment)
- **Morning:** Screenshot Burndown + Sprint Wednesday Backlog **before starting**. Deploy **1 working vertical slice** to AWS Elastic Beanstalk (2+ AZs, `is404.net` DNS, HTTPS + HTTP→HTTPS redirect) persisting real data in RDS PostgreSQL → capture live URL + UI/DB screenshots for FigJam!
- **Afternoon:**
  - Build remaining Public Site pages + Leaflet Solomon Islands Impact Map + Admin CRM & Field Review Queue + Offline PWA Field App.
  - Run **Lighthouse Accessibility** checks on your 5 key pages, document error handling & heuristic evaluation, and capture Desktop (functional circled / non-functional X'd) + Mobile screenshots.
  - Run 1 real user feedback test → log user name, justification, and **5 specific planned changes**.
- **By 11:59 PM (`[Due]`):** Liam exports Wednesday FigJam PNG.

### Thursday, Dec 3 (Polish, Acceptance Tests & ALL Turn-Ins by 11:59 PM)
- **Morning:** Screenshot Sprint Thursday Backlog **before starting**. Implement the 5 user-feedback fixes; finish AI triage/drafts/donor-update + run **30-inquiry accuracy test**; run **10-entry airplane-mode test** + Slow 3G (<1 MB, <5s) check + DB backup/restore test; merge feature branch PR into `main`.
- **Afternoon (Documentation Sprint):**
  - **IS 404 PDF:** Custom DNS URL, Beanstalk Saved Config text, CloudShell `describe-subnets` & `describe-vpcs` outputs, RDS table screenshot, merged PR URL, trust summary, security/reliability/scalability bullets, labeled architecture diagram + traffic flow, health/troubleshooting guide, DB roles & grants, monthly cost range + assumptions, **AWS region/AZ justification**, +1 pt CloudFormation VPC IaC.
  - **IS 401 Thursday FigJam:** Finish Problem/Solution Matrix (Cols 3–5), Wireframe-vs-Final + Scope cuts/additions, Future plans & Client handoff note, Presentation stand-out plan, 2 Shoutouts + 2 "done better" stickies per person, Honest self-evaluation paragraph, Individual hours/contributions/blocker table.
  - **AI Disclosure Statement:** Tools used, AI-assisted vs. team-only work, team decisions, and QA/testing process.
- **Target 9:00 PM (Hard Cutoff 11:59 PM `[Due]`):** Full end-to-end edge-case QA (faculty probe sites overnight!), zip IS 403 code, upload all 6 Thursday deliverables!

### Friday, Dec 4 (Rehearsal, KPMG Lunch & Pitch to Win)
- **Morning:** Recheck room/time (`3:00–3:45 PM, TNRB 1216`). Rehearse the 20-min pitch + live demo (including live airplane-mode sync → admin approval → public map update!) + 5-min Q&A drill where every teammate answers questions on all 4 layers.
- **11:30 AM:** KPMG Lunch (W408/410) — casual OK for lunch, **business professional** for presentation.
- **3:00–3:45 PM (TNRB 1216):** Present & win!
- **By 11:59 PM (`[Due]`):** Submit Peer Evaluations.
