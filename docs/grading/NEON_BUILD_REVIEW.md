# Neon Build Review — Team 4-07

## TL;DR
- **Facts & USD mostly solid, key slips to fix:** SR&C numbers, quotes, 90% framing, and USD costs check out, but field-staff MFA, the "not new code" demo claim, and `16–20 h/day` math must change.
- **Duplication & owner conflicts vs. `COMMAND_CENTER.md`:** AI triage flips to James while `COMMAND_CENTER.md:57` defaults to Spencer; progress bars, checklists, and decisions repeat across three files with mismatched percentages.
- **Demo & phone readability need tightening:** Let builders present their own layers Friday, add live consent withdrawal, cut weighted-bar math + req-ID dumps, and replace the phone-breaking ASCII box + AWS jargon for Liam.

---

## Ranked Findings

### 1. Duplicated trackers & conflicting AI triage owner
**Wrong:** `BUILD_COMMAND_CENTER.md` duplicates `COMMAND_CENTER.md`'s 5-class bars with conflicting % (IS 401: ~25% vs 0%; Presentation: ~5% vs 0%); checklists and decisions repeat across all three docs. AI triage defaults to Spencer in `COMMAND_CENTER.md:57` but flips to James here.
**Evidence:** `BUILD_COMMAND_CENTER.md:14-71, 102, 293`; `WHOLE_PROJECT_ON_A_PAGE.md:104-128, 183`; `COMMAND_CENTER.md:5-17, 30-59`.
**Replace `BUILD_COMMAND_CENTER.md:62-72`:**
> `## 2. Build progress: 0 / 17 items done`
> Class % and daily checklists stay in `COMMAND_CENTER.md`. Tick an item done only when every box is live or submitted.
**Replace `WHOLE_PROJECT_ON_A_PAGE.md:183`:**
> `- Pick AI triage owner: Spencer (COMMAND_CENTER.md default) or James (rebalance), then sync COMMAND_CENTER.md.`

### 2. Field-staff MFA clashes with Corey's simplicity rule & B03
**Wrong:** Requiring an authenticator app at first login for Samuel (cheap Android, ~7th-grade education, lost phones) hurts usability and contradicts B03 (MFA for admin/editor only).
**Evidence:** `BUILD_COMMAND_CENTER.md:122` vs. `186`.
**Replace `BUILD_COMMAND_CENTER.md:122`:**
> `- MFA (authenticator app) is for admin/editor only. Field staff use password + long-lived secure cookie (submit-only).`

### 3. Friday demo: non-builders on stage, bloated CRM beat, missing consent withdrawal, overstated extensibility
**Wrong:** Defaulting Friday so everyone presents a layer they *didn't* build turns the Q&A rehearsal drill (`BIG_PICTURE_DIRECTION.md:111`) into stage risk. The script crams live MFA + 6 CRM items into 3 min, skips instant consent withdrawal (a strong KPMG trust moment), over-claims a new entry type takes "not new code" (false for receipt/business fields in B04), and says "next week's roadmap" (SR&C has no dev next week).
**Evidence:** `WHOLE_PROJECT_ON_A_PAGE.md:160-167, 199`.
**Replace `WHOLE_PROJECT_ON_A_PAGE.md:162-167`:**
> - **0–3:** $1M–$2M/yr (90% to 105 WASH stations + 977 kids) is hard to track; partners want a site. Samuel & Sela.
> - **3–9:** Live airplane-mode WASH + consent + photo + school-fee receipt → reconnect → approve → Home/map update → live consent withdrawal.
> - **9–12:** Sela: public site → inquiry → pre-logged-in CRM (dedupe, AI triage + override, 5-day flag, admin CSV).
> - **12–16:** Handoff: Sydney AWS trade-off, backups, SR&C accounts, USD monthly cost, clean schema extension.
> - **16–19:** Scope cuts & why, honest known issues, Phase 2 roadmap.
> - **19–20:** Close: Samuel's job is the work; his entries are the proof; Sela & World Vision see it live.
**Replace `WHOLE_PROJECT_ON_A_PAGE.md:199`:**
> `10. **Who presents each part** Friday. (Default: builders demo their own layer; everyone cross-demos in rehearsal for Q&A.)`

### 4. Internal scope & fact mismatches
**Wrong:** CMS is "Not in V1" yet sits in the starter schema and B09; field app drops business metrics in one doc and requires them in the other; `16–20 h/day` is unverified (~2× faculty's 40+ hr/week); extra-credit CloudFormation is required in B12; "the 4 deferred cards" aren't named.
**Evidence:** `WHOLE_PROJECT_ON_A_PAGE.md:32, 38, 92, 106, 140`; `BUILD_COMMAND_CENTER.md:17, 194, 241, 265`.
**Replacements:**
- `WHOLE_PROJECT_ON_A_PAGE.md:32`: `**WASH**, **school-fee**, and **business-metric** entries:`
- `WHOLE_PROJECT_ON_A_PAGE.md:38`: `full CMS editor (optional 1-field Home edit only if ahead)`
- `WHOLE_PROJECT_ON_A_PAGE.md:140`: `Without rebalancing, Spencer, Parker, and Liam carry heavier loads than James [VERIFY Tue 9 AM].`
- `BUILD_COMMAND_CENTER.md:265`: `Budget alert on. VPC 10.20.0.0/16 with public/private subnets in 2 AZs (CloudFormation = +1 in B13).`
- `BUILD_COMMAND_CENTER.md:17`: `Spencer adds deferred cards (About, Accountability, Get Involved, dashboard metric, seed/logins, AI disclosure — [VERIFY which 4]) + capacity 165.`

### 5. Phone readability, Liam-hostile jargon, & AI clutter
**Wrong:** Hand-computed weighted bars duplicate Trello; 15+ rubric IDs per item clog phones; the 80-char ASCII box wraps on 360 px screens; `NAT Gateway`, `ACM cert`, `HttpOnly/Secure/SameSite`, and `' OR 1=1 --` lack plain glosses for Liam. AI-isms: "in one breath", "The rule that falls out of this", "Beat".
**Evidence:** `BUILD_COMMAND_CENTER.md:73-80, 172, 184, 235, 329`; `WHOLE_PROJECT_ON_A_PAGE.md:19, 42-57, 59, 129, 160`.
**Replacements:**
- `WHOLE_PROJECT_ON_A_PAGE.md:42-57`:
  > `- **Phone/browser** → HTTPS on our domain (free SSL cert, redirects http)`
  > `- **Public zone (Sydney, 2 data centers):** load balancer → Node/Express app`
  > `- **Private zone (no internet):** PostgreSQL DB (password in Secrets Manager)`
  > `- **No NAT Gateway (~$32+/mo saved):** app in public zone skips paid router.`
- `BUILD_COMMAND_CENTER.md:329`: `SQL injection (' OR 1=1 --) + bad IDs → no crashes or leaks`
- `WHOLE_PROJECT_ON_A_PAGE.md:19` → `## 1. What we're building and why`; `:129` → `**What this means Wed night:**`. Cut long `Reqs:` lines in `BUILD_COMMAND_CENTER.md`.

### 6. Client precision & USD check
**Wrong:** All money is properly in USD (`$1M–$2M`, `$32+`, `$12`, SBD→USD `[VERIFY]`). Two polishes: mark Sela *prospective* (SR&C is family-funded today) and echo USD in §10.
**Evidence:** `WHOLE_PROJECT_ON_A_PAGE.md:25, 175`.
**Replacements:**
- `WHOLE_PROJECT_ON_A_PAGE.md:25`: `**Sela Monlux (fictional)** is a prospective donor who backs real numbers and gets a reply.`
- `WHOLE_PROJECT_ON_A_PAGE.md:175`: `4. Receipt currency (store raw SBD, show USD everywhere)`
