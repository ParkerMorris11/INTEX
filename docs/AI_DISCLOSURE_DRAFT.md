# AI Disclosure Statement — Team 4-07 (Fall 2026 INTEX)

**Team:** Group 4-07 — Liam Tanaka (PO), Spencer Warren (SM), James Richardson, Parker Morris  
**Client:** Solomon Rise & Care Association (SR&C) · **Live URL:** `https://srca.life`  
**Status:** Living draft, updated Dec 2, 2026. Needs team sign-off (section 5) before **Thu Dec 3, 11:59 PM MT**.

**Tags:** **[done]** happened and there is something in the repo or boards to show · **[in progress]** started, not finished or not yet confirmed · **[planned]** not done yet.

**Plain statement:** most of the code in this repo was written by AI agents (Claude, Gemini and Codex agents) working under the team's direction. The team set the scope, made the product and privacy decisions, reviewed the output, and ran the tests. Where we cannot tell which tool wrote a given document, we say "AI-assisted, reviewed by the team" instead of naming one.

**Where the live system stands (Dec 2):** production (AWS Elastic Beanstalk `srca-prod` + RDS) runs commit `7baee16` (deployed 11:57 PM MT Dec 1) with migrations `001`–`016`, `020` and `021`. Email sending is **off** in production and SES is still in sandbox. Work merged to `main` after `7baee16` is not in production until the team deploys it.

---

## 1. AI Tools Used & Where We Used Them (`AI-03`)
| AI Tool / Model | Where Used | Specific Outputs Assisted | Status |
|---|---|---|---|
| **Claude (Opus 5.5 / Sonnet 5.5 / Fable 5.2)** | App architecture, Express/PostgreSQL backend & tests, offline Field PWA, AWS config files, FigJam/Trello coordination, brand kit assembly | Express routes, migrations (`001`–`016`, `020`–`021` on `main`), the `npm test` suite, offline IndexedDB outbox + service worker, deploy and database bootstrap scripts, CloudFormation template, brand kit HTML/CSS templates | **[done]** code is on `main`; changes were reviewed by a teammate before merge |
| **Google Gemini (Gemini 4 Neon)** | Architecture and rubric reviews, UI/UX mockup exploration (`mockup-bf`), build planning, IS 402 normalization & ERD generation | Blue Forest visual mockup, accessibility standard, build specs, IS 402 Excel workbook & DBML ERD, Simpli Soap pitch synthesis | **[done]** |
| **ChatGPT / Codex (GPT-6.2 Sol)** | Adversarial code, security, privacy and build-plan reviews; UX/brand critiques | Reports in `docs/archive/grading/` and `docs/build-plan/`, MFA/AI guardrails review, copy and scope checks, PR reviews | **[done]** for the reviews on file; **[in progress]** for later changes (this reviewer ran out of quota on Dec 2, so late PRs were reviewed by an independent Claude Sonnet reviewer instead) |
| **Perplexity** | Solomon Islands research | Connectivity, mobile money, banking access, electricity, literacy, privacy law, AWS Sydney latency | **[done]** |
| **Design.com + human redraw** | SR&C brand mark | AI-assisted logo concept, redrawn and cleaned by the team into SVG and brand tokens | **[done]** |
| **AI image generation** | IS 401 FigJam Monday personas | Illustrative profile photos for our two personas | **[done]** |
| **Other docs** (security notes, accessibility report, handoff drafts) | Written during the build | AI-assisted (Claude, Gemini and Codex agents), reviewed by the team. We do not claim which single tool wrote each one. | **[done]** where the file is on `main` |

**What AI produced or helped with (`AI-04`):** code (routes, SQL migrations, EJS views, the offline field app, tests, scripts), the CloudFormation template, UI mockups and brand templates, the IS 402 workbook and ERD, research notes, review reports, and draft copy. The team edited and approved all of it.

---

## 2. What Team 4-07 Did Without AI (`AI-05`)
- **[done] Client discovery:** attended kickoff and listened to Corey & Devin Lindley's priorities, including Corey's spoken point that about 90% of funding goes to WASH stations and education, not job creation.
- **[in progress] Client material:** collected the client's BYU Box photos; review of the registration documents is still to be confirmed by the team.
- **[done] Scoping and product decisions:** "Every number has a receipt" (field-first accountability), **SR&C** branding + `srca.life`, AI **off by default** (rules always on), `'returned'` instead of `'rejected'` for field entries, and about 11 km rounding for household map pins.
- **[in progress] Hand-drawn wireframes:** some are uploaded; one per teammate still to be confirmed.
- **[in progress] Trello time tracking:** hours are being logged; not yet complete for the whole team.
- **[planned] User testing** with an outside tester.
- **[in progress] AWS setup:** domain (Route 53), HTTPS certificate, VPC from our CloudFormation template (AI helped write the template), RDS PostgreSQL and the Elastic Beanstalk environment are created, and production runs our app. **[planned]** checking every feature on the live site against the live database.
- **[planned] Real-Android airplane-mode test.**
- **[planned] Cross-layer Q&A rehearsal** so every teammate can explain any part of the system (`docs/presentation/QA_BANK.md`).

---

## 3. How We Reviewed, Tested & Verified AI Outputs (`AI-06`)
- **[in progress] Cross-model review plus human check:** build plans and earlier build rounds were reviewed by a second model (reports in the repo). Not every later change has had that review, and teammate verification against the brief and rubrics is ongoing.
- **Problems found and fixed before shipping:**
  - **[done]** A Preview-as-Role read leak (now refused, audit-logged and tested).
  - **[done]** Invented seed dates and revenue numbers; the seed's baseline holds only SR&C's Nov 2026 figures (`105` WASH stations / `450+` people, `977` children, `110` local staff, `65` widows). Clearly labelled DEMO rows are also present for testing.
  - **[done]** In code and config, not yet all proven on AWS: load-balancer health-check port, plaintext DB secret exposure, TOTP replay and encryption gaps, and running the app as a least-privilege database role instead of the master user.
- **[done] Automated tests:** `npm test` against a throwaway PostgreSQL database. As of Dec 2, the full check on the `main` commit that includes PR #82 passed **207 tests**. The count changes as PRs merge; run `npm run check` for the current number. Two tests are known to be flaky (one bootstrap test, one database timing test).
- **[done] Hostile-input and role tests:** `app/tests/hostile.test.js` and `app/tests/security-roles.test.js` are on `main`.
- **[done] Smoke check:** `npm run smoke` against a local server.
- **[done] axe-core accessibility scan** of public pages on a local build, plus a scripted keyboard focus check (`docs/design/ACCESSIBILITY_AUDIT.md`). Admin pages: `docs/a11y/ADMIN_A11Y_REPORT.md`.
- **[planned] Lighthouse** accessibility and performance on the live site.
- **[planned] Offline airplane-mode sync** on a real phone (automated tests cover the server side of sync only).

---

## 4. In-Product AI Service (Client Wishlist) (`AI-07`)
*Separate from our team's AI tool use above: the optional AI helpers inside SR&C's admin site. A fuller product spec (`docs/ai/AI_PRODUCT_SPEC.md`) is pending. For now the product AI docs are `docs/ai/AI_ACCURACY_REPORT.md`, `REPLY_DRAFTS.md`, `DONOR_UPDATES.md` and `TRIAGE_OVERRIDES.md`.*
- **[done]** Inquiry triage suggestions are built.
- **[done]** Reply drafts and donor updates are built as **local templates only**: no external AI call, and nothing is sent automatically. Staff review and copy the text themselves.
- **[done] Default state: OFF** for the Bedrock helper. Routing rules work with no AI.
- **[in progress] Provider and model:** code calls AWS Bedrock (Amazon Nova Lite, `ap-southeast-2`) using the server's IAM role, so there is no API key. **It has never been run against Bedrock.**
- **[done] Data sent:** a fixed list of categories and counts (inquiry type, pillar, support types, giving range, message length, link count). Each value is checked against a fixed list right before sending; anything else is dropped. The message text is **never** sent (there is no setting for it), because `piiScrubber.js` can miss names (see `docs/ai/AI_ACCURACY_REPORT.md`).
- **[done] Fallback:** 3-second timeout and a 500-call monthly cap; on failure or cap the rules result is kept and the status reads "Unavailable, using rules" or "Monthly limit reached".
- **[done] Accuracy test of the rules engine** on 30 synthetic, hand-labelled inquiries: all four fields right on **19/30**. **[planned]** the same test with Bedrock.

---

## 5. Team Sign-Off (Required Before Submission)
- [ ] Liam Tanaka — reviewed accuracy & authorship
- [ ] Spencer Warren — reviewed accuracy & authorship
- [ ] James Richardson — reviewed accuracy & authorship
- [ ] Parker Morris — reviewed accuracy & authorship
