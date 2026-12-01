# Founders & Target Users Playbook — Group 4-07

How to tailor your **product**, **IS 401 FigJam personas**, and **Friday pitch** to win over **Corey, Janis & Devin Lindley (Orchard Charities)**, **KPMG judges**, and **SR&C's actual users**.

---

## 1. The Core Founders & Decision-Makers (Who You're Building For)

### Corey & Janis Lindley — Co-Founders of SR&C & Trustees of Orchard Charities (Orem, UT)
- **Background:** Corey is a founding executive, former CFO, and former **CEO of doTERRA International** (and former C-suite at Nu Skin; started at Deloitte in 1987). He and his wife **Janis** retired to serve an 18-month mission in the Solomon Islands (growing Church membership from ~1,500 → 4,000 across 11 branches) and co-trustee **Orchard Charities** (their private family foundation funding **$1M–$2M/yr** of SR&C).
- **Philanthropic DNA:**
  - Corey helped build **doTERRA Healing Hands Foundation** and **Co-Impact Sourcing** — pairing fair local employment with clean water, sanitation, education, and self-reliance (never handouts).
  - Orchard Charities' past grants emphasize **single mothers/widows** (e.g., *Stella H. Oaks Foundation*), **maternal/child health** (e.g., *Mama Baby International* in Haiti), **education access**, and **high-trust, pre-selected partners** rather than open grant calls.
  - Janis is the heart of the education and widow/family outreach — she personally asked *"Why are these kids not in school?"* (sparking the 977-student program) and messages with local families daily.
- **What Wins Corey & Janis Over:**
  - **Simplicity & dignity for local staff:** ~110 local staff with ~7th-grade education. If a field officer can't register a child, snap a receipt/WASH photo offline, and sync it in 3 taps, it fails.
  - **Accountability to the Church & partners:** Photo-verified, traceable results for **WASH stations (105)** and **education (977 kids)** — 90% of their current funding!
  - **Respect for local leadership & privacy:** Consent-first storytelling (especially guardian consent for children), zero "savior" tone, honoring local leaders.

### Devin Lindley — Strategic Lead (Orchard Ventures / CFO of Skill Struck)
- **Background:** BYU Accounting → Wharton MBA → IB, Private Equity, and Venture Investing → **CFO at Skill Struck** (Utah K–12 CS EdTech) and involved in **Orchard Ventures** (the Lindley family office). Recently visited Honiara to work directly with SR&C's local team.
- **What Wins Devin Over:**
  - **Institutional credibility to unlock outside funding:** SR&C wants to partner with organizations like **World Vision** and institutional funders — they need governance transparency, live DB-driven impact metrics (with as-of dates), and a fast, professional inquiry-to-CRM pipeline.
  - **CFO-grade discipline:** Clear **Build vs. Buy** reasoning, itemized **monthly AWS + AI running costs**, security/MFA/audit logs, and **zero-developer maintainability** after Friday's handoff.
  - **Pragmatic AI with guardrails:** Human-in-the-loop inquiry triage, draft replies, and donor updates linked to source entries — with an actual **30-inquiry accuracy test** and zero beneficiary PII sent to AI.

---

## 2. How to Target the 5 User Groups (And Pick Your Top 2 FigJam Personas)

| User Group | Primary Need | Device & Context | Design & Pitch Priority |
|---|---|---|---|
| **1. SR&C Field Staff (Solomon Islands)** *(FigJam Persona #1)* | Log school registrations/receipts, WASH installs, visits, business metrics & consented photos | Cheap Android 8–11, 1–2 GB RAM, intermittent/expensive prepaid data, 17% grid power, ~7th-grade English / Pijin | **#1 Operational Priority:** Offline-first PWA (`<300 KB`), big icons, plain English, auto-compress photos, Wi-Fi-only sync, conflict handling, 10-entry airplane-mode test |
| **2. Institutional Funders & NGO Partners (e.g., World Vision)** *(FigJam Persona #2)* | Vet mission, verify real impact data, inspect governance/accountability, propose partnerships to a named contact | US/Australia desktop, fast internet, high skepticism of vague NGO claims | **#1 Growth Priority:** Live DB-calculated headline stats w/ as-of dates, interactive Solomon Islands Impact Map, Accountability page, pre-filled inquiry paths |
| **3. Individual Donors (US/Global)** | Understand mission, see authentic stories & photos, donate/get involved, share on Facebook | Mostly US desktop & mobile | Clean mobile-first storytelling, Facebook Open Graph sharing, USD/AUD + M-Selen payment options |
| **4. SR&C Board & Core Staff (US + Honiara Office)** | Review/approve field entries, manage donor/partner CRM, publish updates without a developer | Desktop (reliable US internet; office computers + 100 Chromebooks in Honiara) | Simple 3-role admin (`admin`/`editor`/`viewer`) + MFA, 1-click field approval queue, Lite CRM w/ 5-day overdue flags, AI triage/drafts/donor updates |
| **5. University Teams (BYU & Partners)** | Find open problems to solve & propose student projects | Desktop/mobile | Dedicated "Get Involved → University" pre-filled inquiry path + clean open-problems showcase *(deferring heavy grant-milestone accounting to Phase 2)* |

### Recommended Justification for Your 2 FigJam Personas
> *"We chose an **SR&C Field Officer in Honiara** and an **Institutional NGO/Foundation Partner** as our two core personas because they represent the two sides of SR&C's exact bottleneck: without a dead-simple offline field workflow, SR&C cannot verify its 90% WASH & education impact; without a credible, data-backed public site and CRM, SR&C cannot attract outside partners like World Vision to scale beyond family funding. Serving these two extremes (worst-case offline Android + highest-scrutiny institutional desktop) naturally covers individual donors and US board staff as well."*

---

## 3. Pitch Language Cheat Sheet for Friday (Speak Their Language!)

| When Talking To... | Emphasize... | Avoid... |
|---|---|---|
| **Corey & Janis** | Accountability to the Church & donors; **WASH + Education first**; ultra-simple 3-tap field capture; dignity, consent & child safety; *"a job first, then a business"* | Over-engineered dashboards; tech jargon; assuming Fiji-style roads/power; treating local staff like US office workers |
| **Devin & KPMG Judges** | Live DB-backed metrics (zero hardcoded numbers); **Build vs. Buy** trade-offs; itemized monthly AWS/AI cost range; `ap-southeast-2` (Sydney) region justification; MFA/RBAC/audit logs; honest scope cuts & known issues | Hiding unfinished features; vague "AI-powered" buzzwords without guardrails or accuracy metrics; ignoring ongoing maintenance cost |
