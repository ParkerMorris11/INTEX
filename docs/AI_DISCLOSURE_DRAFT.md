# AI Disclosure Statement — Team 4-07 (Fall 2026 INTEX)

**Team:** Group 4-07 — Liam Tanaka (PO), Spencer Warren (SM), James Richardson, Parker Morris  
**Client:** Solomon Rise & Care Association (SR&C) · **Planned live URL:** `https://srca.life`  
**Status:** Living draft. Update the tags and final test results before **Thu Dec 3, 11:59 PM** submission.

**Tags:** **[done]** happened and there is something in the repo or boards to show · **[in progress]** started, not finished or not yet confirmed · **[planned]** not done yet.

**Where the live system stands (Tue Dec 1):** the domain, HTTPS, an RDS database and an Elastic Beanstalk environment exist in AWS, and the environment is running AWS's **sample app**. **Our application is not deployed yet.** All of our testing so far is on laptops and a throwaway cloud test database.

---

## 1. AI Tools Used & Where We Used Them
| AI Tool / Model | Where Used | Specific Outputs Assisted | Status |
|---|---|---|---|
| **Claude (Opus 5.5 / Sonnet 5.5 / Fable 5.2)** | App architecture, Express/PostgreSQL backend & tests, offline Field PWA, AWS config files, FigJam/Trello coordination, brand kit assembly | Express routes, migrations `001`–`009`, the `npm test` suite, offline IndexedDB outbox + service worker, deploy and database bootstrap scripts, CloudFormation template, brand kit HTML/CSS templates | **[done]** (code exists; not yet deployed) |
| **Google Gemini (Gemini 4 Neon)** | Architecture and rubric reviews, UI/UX mockup exploration (`mockup-bf`), build planning, IS 402 normalization & ERD generation | Blue Forest visual mockup, accessibility standard, build specs, IS 402 Excel workbook & DBML ERD, Simpli Soap pitch synthesis | **[done]** |
| **ChatGPT (GPT-6.2 Sol)** | Adversarial code, security, privacy and build-plan reviews; UX/brand critiques | Reports in `docs/archive/grading/` and `docs/build-plan/`, MFA/AI guardrails review, copy and scope checks | **[done]** for the reviews on file; **[in progress]** for later changes |
| **Perplexity** | Solomon Islands research | Connectivity, mobile money, banking access, electricity, literacy, privacy law, AWS Sydney latency | **[done]** |
| **AI image generation** | IS 401 FigJam Monday personas | Illustrative profile photos for our two personas | **[done]** |

---

## 2. What Team 4-07 Did Without AI
- **[done] Client discovery:** attended kickoff and listened to Corey & Devin Lindley's priorities, including Corey's spoken point that about 90% of funding goes to WASH stations and education, not job creation.
- **[in progress] Client material:** collected the client's BYU Box photos; review of the registration documents is still to be confirmed by the team.
- **[done] Scoping and product decisions:** "Every number has a receipt" (field-first accountability), **SR&C** branding + `srca.life`, AI **off by default** (rules always on), `'returned'` instead of `'rejected'` for field entries, and about 11 km rounding for household map pins.
- **[in progress] Hand-drawn wireframes:** some are uploaded; one per teammate still to be confirmed.
- **[in progress] Trello time tracking:** hours are being logged; not yet complete for the whole team.
- **[planned] User testing** with an outside tester.
- **[in progress] AWS setup:** domain (Route 53), HTTPS certificate, VPC from our CloudFormation template (AI helped write the template), RDS PostgreSQL and the Elastic Beanstalk environment are created. **[planned]** deploying our app to it and verifying it there.
- **[planned] Real-Android airplane-mode test.**
- **[planned] Verifying every feature on the live site against the live database.**
- **[planned] Cross-layer Q&A rehearsal** so every teammate can explain any part of the system.

---

## 3. How We Reviewed, Tested & Verified AI Outputs
- **[in progress] Cross-model review plus human check:** build plans and earlier build rounds were reviewed by a second model (reports in the repo). Not every later change has had that review yet, and teammate verification against the brief and rubrics is ongoing.
- **Problems found and fixed before shipping:**
  - **[done]** A Preview-as-Role read leak (now refused, audit-logged and tested).
  - **[done]** Invented seed dates and revenue numbers; the seed's baseline holds only SR&C's Nov 2026 figures (`105` WASH stations / `450+` people, `977` children, `110` local staff, `65` widows). Clearly labelled DEMO rows are also present for testing.
  - **[done]** In code and config, not yet proven on AWS: load-balancer health-check port, plaintext DB secret exposure, TOTP replay and encryption gaps, and running the app as a least-privilege database role instead of the master user.
- **[done] Automated tests:** `npm test` against a throwaway PostgreSQL database (60 of 60 passing on Tue Dec 1, 2026).
- **[done] Smoke check:** `npm run smoke` against a local server.
- **[done] axe-core accessibility scan** of public pages on a local build, plus a scripted keyboard focus check (`docs/design/ACCESSIBILITY_AUDIT.md`).
- **[planned] Lighthouse** accessibility and performance on the live site.
- **[planned] Offline airplane-mode sync** on a real phone (automated tests cover the server side of sync only).

---

## 4. In-Product AI Service (Client Wishlist)
*(Separate from our team's AI tool use above: the optional AI helper inside SR&C's admin site.)*
- **[done] One helper is built: inquiry triage suggestions.** **[planned]** AI reply drafts and AI donor updates: not built.
- **[done] Default state: OFF.** Routing rules work with no AI. First-reply templates are read from the database; **[planned]** a screen to edit them. **[planned]** a donor-update fact sheet.
- **[in progress] Provider and model:** code calls AWS Bedrock (Amazon Nova Lite, `ap-southeast-2`) using the server's IAM role, so there is no API key. **It has never been run against Bedrock.**
- **[done] Data sent:** a fixed list of categories and counts (inquiry type, pillar, support types, giving range, message length, link count). Each value is checked against a fixed list right before sending; anything else is dropped. The message text is **never** sent (there is no setting for it), because `piiScrubber.js` can miss names (see `docs/ai/AI_ACCURACY_REPORT.md`).
- **[done] Fallback:** 3-second timeout and a 500-call monthly cap; on failure or cap the rules result is kept and the status reads "Unavailable, using rules" or "Monthly limit reached".
- **[done] Accuracy test of the rules engine** on 30 synthetic, hand-labelled inquiries: all four fields right on **19/30**. **[planned]** the same test with Bedrock.
