# AI Disclosure Statement — Team 4-07 (Fall 2026 INTEX)

**Team:** Group 4-07 — Liam Tanaka (PO), Spencer Warren (SM), James Richardson, Parker Morris  
**Client:** Solomon Rise & Care Association (SR&C) · **Live URL:** `https://srca.life`  
**Status:** Living draft — update final test results & Thursday edits before **Thu Dec 3, 11:59 PM** submission.

---

## 1. AI Tools Used & Where We Used Them
| AI Tool / Model | Where Used | Specific Outputs Assisted |
|---|---|---|
| **Claude (Opus 5.5 / Sonnet 5.5 / Fable 5.2)** | App architecture, Express/PostgreSQL backend & tests, offline Field PWA, FigJam/Trello coordination, brand kit assembly | Express routes, migrations `001`–`010`, `npm test` suite (23+ tests), offline IndexedDB outbox + Service Worker, brand kit HTML/CSS templates |
| **Google Gemini (Gemini 4 Neon)** | Independent architectural & rubric reviews (10-agent review squad), UI/UX mockup exploration (`mockup-bf`), build planning, IS 402 normalization & ERD generation | Blue Forest visual mockup, WCAG 2.2 AA accessibility standard, 5-lane build specs, IS 402 Excel workbook & DBML ERD generation, Simpli Soap pitch synthesis |
| **ChatGPT (GPT-6.2 Sol)** | Adversarial code, security, privacy, and build-plan reviews; UX/brand critiques | Pre-build security & cross-lane audits (`SOL_BUILD_PLAN_R2_REVIEW.md`), MFA/AI guardrails review, copy & scope sanity checks |
| **Perplexity** | Solomon Islands ground-truth research | Connectivity, M-Selen mobile money, banking access, electricity, literacy, privacy-law, and AWS Sydney (`ap-southeast-2`) latency research |
| **AI Image Generation (Personas)** | IS 401 FigJam Monday Personas | Illustrative profile photos for our two user personas |

---

## 2. What Team 4-07 Did Without AI
- **Client discovery & kickoff attendance:** Attended kickoff in person, listened to Corey & Devin Lindley's priorities (catching Corey's crucial verbal insight that 90% of funding goes to WASH stations & education, not job creation), and analyzed the client's BYU Box photos and legal registration documents (`CT 134 of 2026`).
- **Strategic scoping & product decisions:** Owned every requirement change and scope cut — including centering the entire solution on **"Every number has a receipt"** (field-first accountability), choosing **SR&C** branding + `srca.life`, keeping AI **off by default** in production (`$0` rules always on), using `'returned'` instead of `'rejected'` for field entries, and keeping `~11 km` privacy rounding on household pins.
- **Hand-drawn wireframes & live user testing:** Each teammate hand-drew paper wireframes, ran real user testing, and recorded live Trello time-tracking timers.
- **AWS provisioning & live deployment:** Configured AWS Route 53 (`srca.life`), CloudFormation VPC (`srca-network` in `ap-southeast-2`), ACM HTTPS, RDS PostgreSQL, AWS Secrets Manager, and Elastic Beanstalk directly in AWS.
- **Physical device & presentation verification:** Executed the real-Android airplane-mode test, verified every live feature against the database, and rehearsed cross-layer Q&A so every teammate can explain any part of the system.

---

## 3. How We Reviewed, Tested & Verified AI Outputs
- **Zero blind trust — adversarial cross-model + human verification:** Every major code wave and plan was reviewed by a second independent model (ChatGPT Sol) and verified by teammates against the official INTEX brief and class rubrics.
- **Real bugs caught & fixed before shipping:**
  - Caught and fixed a Preview-as-Role privilege escalation read leak (`PREVIEW_ROLE_REFUSED` audit + test).
  - Caught and removed invented seed dates/revenue numbers so the database holds **only** verified SR&C Nov 2026 program metrics (`105` WASH stations / `450+` people, `977` kids, `110` local staff, `65` widows).
  - Caught and fixed ALB health-check port mismatch (`8080` → `80`), plaintext DB secret exposure, TOTP replay/encryption gaps, and migration numbering collisions (`009` vs `010`).
  - Verified all automated tests (`npm test` on fresh throwaway PostgreSQL 16 DBs), smoke checks, axe-core/Lighthouse accessibility checks, and offline airplane-mode sync.

---

## 4. Separate Note: In-Product AI Service Documentation (Client Wishlist)
*(Distinct from our team's AI tool usage above — documents the optional AI helper built inside SR&C's admin site:)*
- **Provider & Model:** AWS Bedrock in `ap-southeast-2` (Sydney), Amazon Nova Lite (uses EC2 IAM instance role — zero API keys to rotate).
- **Default State:** **OFF (`$0/month`)**. Deterministic `$0` routing rules, editable reply templates, and the live SQL Donor-Update Fact Sheet work permanently with zero AI dependency.
- **Data Sent & Privacy Guardrail:** Only fixed safe-list categories/counts (never names, emails, phone numbers, raw inquiry messages, exact GPS, or unconsented photos; enforced by `piiScrubber.js`).
- **Fallback Behavior:** 3-second timeout on triage / 8-second timeout on drafts + 500-call monthly cap; on any failure or cap, falls back seamlessly to `$0` rules and displays `Unavailable, using rules`.
- **Accuracy Eval (30+ Labeled Inquiries):** `[INSERT FINAL ACCURACY TABLE FROM evaluate_ai_triage.js BEFORE THU 9 PM]`.
