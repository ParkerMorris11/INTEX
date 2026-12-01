# FigJam Sections B.4 & B.6 — MoSCoW Table + OKR (Team 4-07)

**Board Sections:** Section B.4 (MoSCoW Table + Won't Have Justification) & Section B.6 (OKR Metric)  
**Thesis Alignment:** 90% of SR&C's $1M–$2M/yr funds WASH (105 stations, 450+ people) and Education (977 kids). V1 builds **Offline Field PWA → Admin Review Queue & Lite CRM → Public Impact Site & Live Map** so every public stat comes live from approved field data.

---

## Section B.4 — MoSCoW Table

*Tag legend: `[401]` `[402]` `[403]` `[404]` = graded class requirements · `[Client]` = SR&C wishlist (Parts A–F) · `[Nice-to-have]` = Team 4-07 additions. Each item is sized for a single FigJam sticky (≤ 25 words).*

| Must Have | Should Have | Could Have | Won't Have |
|---|---|---|---|
| `[401]` Team setup (PO, SM; fix team # to 4-07), single Trello backlog, burndown chart, Scrum Poker points, and card time-tracking. | `[404]` CloudFormation IaC VPC template (VPC, subnets, security groups, IGW/NAT) for +1 pt extra credit. | `[Nice-to-have]` Plain-English / Solomon Pijin glossary tooltips on field form labels (to be native-reviewed by Honiara staff) for ~7th-grade readers. | `[Client]` Native iOS and Android App Store apps — replaced by one installable offline-first PWA (see justification below). |
| `[401]` Nightly Mon–Thu FigJam PNGs (Matrix, personas, journey/5 Whys, MoSCoW, OKR, wireframes, AI UI options, 3 diagrams, 5-page review, retro, honest eval). |  | `[Nice-to-have]` Printable 1-page, 1-color-friendly PDF impact report generated from live approved DB metrics for World Vision and partner meetings. | `[Client]` Full University Project Board rubric scoring and milestone grant-disbursement engine — deferred to Phase 2 to protect 90% WASH/education core. |
| `[401]` One deployed working vertical slice persisting real data to PostgreSQL (Wed) plus real user testing with 5 planned changes. | `[Client]` AI editable draft first replies and source-linked draft donor updates (human approval required; nothing auto-sent; offline fallback). | `[Nice-to-have]` Offline Solomon Islands GeoJSON and map tile cache so field officers can confirm GPS pins with zero cell signal. | `[Client]` Custom-built email/newsletter server — use managed transactional email (SES/Resend) per Build vs. Buy for deliverability and low upkeep. |
| `[401]` AI Disclosure Statement (Thu), Friday 20-min pitch/demo + Q&A, and individual peer evaluations (Fri). | `[Client]` Managed transactional email (auto-reply to submitter + staff alert) via SES/Resend with SPF, DKIM, and DMARC on SRCA's domain `[VERIFY]`. | `[Nice-to-have]` Facebook Messenger or SMS sync reminder nudges for field staff who still have unsynced offline drafts on their phone. | `[Nice-to-have]` Full Solomon Pijin website translation — kickoff confirmed plain English (Grade 5–7) for V1 international partners and official business. |
| `[402]` Data identification + Excel workbook normalized to 3NF (1 step per tab) with surrogate keys (IDs) on a separate tab. | `[Client]` CMS draft-to-publish workflow with version history so editors and admins can review and roll back page edits. | `[Nice-to-have]` Visual 3-step photo checklist overlay in Field PWA guiding staff to snap clear school receipts and WASH station proof photos. | `[Nice-to-have]` Built-in online credit-card/payment processing `[VERIFY]` — brief routes donors to inquiry form; deferring avoids PCI scope in 4 days. |
| `[402]` Complete ERD (all tables, fields, data types, relationships, cardinality, optionality) submitted for both IS 401 and IS 402. | `[Client]` Lightweight University Open-Problems page listing student project ideas linked to the pre-filled university inquiry form. | `[Nice-to-have]` Local M-Selen mobile money and bank-transfer giving instructions with every amount shown in USD `[VERIFY]`. | `[Nice-to-have]` WhatsApp field bot integration — locals use Facebook Messenger, not WhatsApp, because phones are frequently lost and SIM numbers change. |
| `[402]` PostgreSQL SQL script that creates and populates the database, plus live app SQL reads and updates. | `[Client]` Non-dev staff handoff walkthrough test: verify a non-technical user can publish an update, approve a field entry, and export CRM. | `[Client]` Optional video story embeds on the international Home and pillar pages ("video later" in brief; never loaded in-country). | |
| `[403]` Node.js + Express web app with commented code explaining design decisions, responsive layout, full CRUD, and security. |  | | |
| `[403][Client]` Professional public site (Home, About, Our Work ×3 pillars, Our Businesses, Accountability, Contact) in plain English (~Grade 5–7). | `[Nice-to-have]` Low-data and dark-mode toggle in Field PWA to cut bandwidth and save battery (only ~17% grid power). | | |
| `[403][Client]` Staff login with cookies, MFA, and 3 RBAC roles (`admin`, `editor`, `viewer`); logged-in dashboard shows live meaningful metrics. | `[Nice-to-have]` Facebook Open Graph share cards with lightweight preview images so donors and locals can share impact stories on Facebook. | | |
| `[403][Client]` Interactive Solomon Islands Impact Map (external Map API) showing approved projects and businesses with photos and details. | | | |
| `[403][Client]` WCAG 2.2 AA accessibility (contrast, alt text, keyboard nav, form labels) verified via Lighthouse on 5 key pages. | | | |
| `[404]` Custom AWS VPC (CIDR excluding `10.10.0.0/16`) plus justified AWS Region (`ap-southeast-2` Sydney) and AZ count. | | | |
| `[404]` AWS Elastic Beanstalk load-balanced across 2+ AZs (min capacity 1), custom DNS (`is404.net`), and HTTPS with HTTP-to-HTTPS redirect. | | | |
| `[404]` RDS PostgreSQL with credentials in AWS Secrets Manager mapped to Beanstalk environment properties; principle of least privilege. | | | |
| `[404]` Merged GitHub PR (`feature` → `main`) + IS 404 Handoff PDF (configs, CloudShell outputs, RDS table, arch diagram, traffic flow, roles/grants, costs). | | | |
| `[Client]` Brand & logo kit: full + compact icon (color, 1-color black/white; editable + SVG/PNG/PDF), WCAG AA palette, free web fonts. | | | |
| `[Client]` Live DB-calculated headline impact stats with as-of dates on the public site — zero hardcoded numbers. | | | |
| `[Client]` Get Involved paths (donor, university, business) → pre-filled inquiry form with spam protection, rate limiting, consent checkbox, and email deduplication. | | | |
| `[Client]` Offline-first installable Field PWA (Service Worker + IndexedDB): log visits, metrics, GPS, notes, and consented photos (<1 MB, <5s Slow 3G). | | | |
| `[Client]` On-device photo compression/resizing, EXIF GPS stripping, resumable background photo sync, and offline edit conflict UI (no silent overwrites). | | | |
| `[Client]` 10-entry airplane-mode test: record 10 entries with photos offline, reconnect, and verify all 10 land in queue with zero loss/duplicates. | | | |
| `[Client]` Admin Field Entry Review Queue (approve/reject before public display) + Story & Photo Consent tracking (guardian consent for kids, instant withdrawal). | | | |
| `[Client]` Lite CRM: 5-stage pipeline (`New`→`Closed`), notes, extra contacts, owner, filters, 5-business-day overdue flags, and admin-only CSV export. | | | |
| `[Client]` Lightweight CMS editor so non-dev staff edit public pages, business profiles, and stories without touching code. | | | |
| `[Client]` Audit log (who changed/exported what), privacy policy, short threat model, and automated daily RDS backups with 1 tested restore. | | | |
| `[Client]` Build vs. Buy comparison (CRM, CMS, email), itemized monthly running costs (SRCA owns accounts), admin guide, technical README, and runbook. | | | |
| `[Client]` AI inquiry triage (type, pillar, value, spam, owner), override log, ≥30-inquiry accuracy test, and no-PII guardrails. *(Director: promoted from Should — explicit client acceptance test.)* | | | |
| `[Client]` Wi-Fi-only sync toggle + payload size display (e.g., "~200 KB") to protect prepaid data. *(Director: promoted from Should — fixes journey pain #2.)* | | | |

---

### Won't Have Justification *(Paste into FigJam "Won't Have Justification" box)*

**Feature Cut: Native iOS and Android App Store Apps**

Building and maintaining separate native iOS and Android apps adds developer-account fees, app-store review delays, and two extra codebases that SR&C's lean team cannot afford to maintain after handoff. Most local staff use cheap Android 8–11 phones (1–2 GB RAM, tight storage, ~30% adult ownership), where large app-store downloads burn expensive prepaid mobile data and fail on weak connections. Staff also frequently lose phones and change SIM numbers; with an installable PWA, they simply open one link on a replacement phone, log in, and get straight back to work with zero app-store friction. Using a Service Worker and IndexedDB, our single Node.js/Express web codebase installs to the home screen, stays under 1 MB on first load, compresses photos on-device, and passes the 10-entry airplane-mode sync test. One web codebase delivers every field capability SR&C needs today at a fraction of the cost and maintenance risk.

---

## Section B.6 — OKR Metric

### Primary OKR *(Recommended for FigJam Board)*

- **Objective:**  
  Turn everyday WASH and education fieldwork into verified, live proof that unlocks global partnerships for Solomon Rise & Care.

- **Key Result 1:**  
  100% of offline field entries with photos (10-entry airplane test) sync with zero loss or duplicates; staff log each entry in under 2 minutes.

- **Key Result 2:**  
  100% of public headline metrics compute live from approved entries with as-of dates, and 90%+ of partner inquiries receive a reply within 5 business days.

- **Justification:**  
  Corey emphasized that 90% of SR&C's $1M–$2M annual funding goes to WASH stations (105) and education (977 kids), yet local staff (~7th-grade education, cheap Android phones, 17% grid power) have no simple way to capture and prove that work. KR1 proves our offline-first field app is fast and reliable enough to get receipts and WASH photos into the review queue with zero lost data. Meanwhile, Devin needs institutional credibility to win outside partners like World Vision beyond Orchard Charities' family funding. KR2 proves every public number is backed by live approved data and ensures incoming partner inquiries never slip past SR&C's 5-business-day response standard.

---

### Alternate OKRs *(For Team Selection)*

#### Alternate A — Field Operations & Accountability First *(Corey-Focused)*
- **Objective:** Make impact tracking effortless for every Solomon Islands field officer, even without grid power or mobile signal.
- **Key Result 1:** 100% of 10 airplane-mode entries sync with verified consent, staying under 1 MB first load and 5 seconds on slow 3G.
- **Key Result 2:** 90%+ of weekly WASH and education visits are logged via the PWA and reviewed by office staff within 48 hours of syncing.

#### Alternate B — Partner Credibility & Lean AI Operations *(Devin-Focused)*
- **Objective:** Build an institutional-grade public platform and lean workflow that converts global interest into verified partnerships for SR&C.
- **Key Result 1:** 100% of public pillar metrics and Impact Map pins pull live from approved PostgreSQL records, with zero hardcoded numbers or unconsented photos.
- **Key Result 2:** Human-in-the-loop AI inquiry triage reaches ≥85% accuracy on a 30-inquiry test and keeps 90%+ of partner responses under 5 business days.

---

## Notes for Director

1. **AI Features Placement (`Should Have` vs. `Must Have`) — Potential Cross-File Alignment Check:**
   - `docs/GAME_PLAN.md` lists AI-Assisted Staff Tools (Part E: triage + 30-inquiry test, draft replies, source-linked donor updates) under its Must Have preview (#5), while the W4 task prompt defined `core = offline PWA + 10-entry airplane test, review queue, live DB-driven metrics, Impact Map, Lite CRM, auth/MFA/3 roles, consent tracking, brand kit basics`.
   - I placed Part E AI features in **Should Have** so **Must Have** is 100% locked to graded class requirements + unshakeable core operations (protecting the team on Thursday if time runs tight). If W1 (Problem/Solution Matrix) or W5 (Trello Backlog) treats AI triage as a Must Have, feel free to promote those two AI stickies from Should → Must during final board integration.
2. **CMS Version History & Non-Dev Walkthrough Test (`Should Have`):**
   - Lightweight CMS editing is in **Must Have**; full version-history rollback and the formal non-dev walkthrough test are in **Should Have** to keep V1 scope realistic for 4 days.
3. **`[VERIFY]` Items:**
   - **SPF / DKIM / DMARC & Transactional Email:** `docs/context/INTEX_MASTER_SUMMARY.md` notes `is404.net` DNS record enhancements are rolling out and SRCA does not yet own a production domain. Verify whether `is404.net` supports TXT/MX/DKIM records by Tuesday; otherwise demonstrate the DNS setup plan in Handoff Docs.
   - **Built-in Online Payment Processing (Won't Have) & M-Selen Instructions (Could Have):** The official brief (`docs/context/WEBSITE_BRIEF_ARCHIVE.md`) routes donors to the Get Involved inquiry form and never requests an online card checkout processor, whereas `docs/context/SOLOMON_ISLANDS_RESEARCH.md` mentions USD/AUD + M-Selen giving options. Confirm with team whether to keep payment processing explicitly in Won't Have.
   - **OKR Post-Launch Target Thresholds (`< 2 minutes`, `90%+`, `48 hours`, `≥85%`):** These are team-chosen OKR performance targets (not client-quoted statistics). The client-anchored thresholds are `10 entries in airplane mode`, `zero loss/duplication`, `5 business days`, `< 1 MB / < 5s`, and `≥30 inquiries`.
4. **Team Number Reminder:**
   - Included the `4-17` → `4-07` fix explicitly inside the first `[401]` Must Have sticky so it doesn't get missed before Monday's 11:59 PM export.
5. **Word-Count Check:**
   - Every single MoSCoW sticky is ≤ 25 words and written in plain English (~Grade 7) for direct FigJam paste-in.
