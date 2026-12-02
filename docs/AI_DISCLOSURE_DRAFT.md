# AI Disclosure Statement — Team 4-07 (Fall 2026 INTEX)

**Team:** Group 4-07 — Liam Tanaka (PO), Spencer Warren (SM), James Richardson, Parker Morris  
**Client:** Solomon Rise & Care Association (SR&C) · **Domain:** `srca.life`  
**Status:** Updated Dec 1, 2026 for team sign-off before **Thu Dec 3, 11:59 PM MT** submission. *(Kept separate from `docs/ai/AI_PRODUCT_SPEC.md` per `AI-07`.)*

---

## 1. AI Tools Used & Contributions
| AI Tool / Model | Where Used | Specific Outputs Assisted | Human Review / Status |
| --- | --- | --- | --- |
| **Claude (Opus / Sonnet)** | Express/PostgreSQL backend, migrations `001`–`015` (and `016`–`019` in draft PRs), `node --test` suite, offline Field PWA, AWS/EB config | Routes, services, EJS views, `hostile.test.js`, `check.js`, CloudFormation/EB scripts | **[in progress]** Reviewed via cross-model checks & test runs; open draft PRs `#27`, `#55`–`#59` await Codex Sol review |
| **Google Gemini (Gemini 4 Neon / Hydrogen)** | Architecture/rubric reviews, `mockup-bf`, build plans, IS 402 workbook/ERD, security/a11y/handoff verification | `IS402_Team4-07_Normalization.xlsx`, `SRCA_ERD.dbml`, `SECURITY.md`, `ADMIN_A11Y_REPORT.md`, `SCHEMA_DELTA.md` | **[done]** Verified against live PostgreSQL 18.6 & Chrome `axe-core` |
| **ChatGPT (GPT-6.2 Sol)** | Independent adversarial code, security, and PR reviews | PR review threads and findings | **[in progress]** Required per-PR before merge |
| **Design.com + Human Redraw** | SR&C brand mark | AI-assisted logo concept redrawn/cleaned by human team into SVG/brand tokens | **[done]** |
| **Perplexity & AI Image Gen** | Solomon Islands connectivity research; FigJam persona avatars | Research notes & Monday FigJam persona portraits | **[done]** |

---

## 2. What Team 4-07 Did Without AI
- **[done]** Client discovery & kickoff with Corey & Devin Lindley (90% WASH/education priority, no online donations today).
- **[done]** Product & privacy decisions ("every number has a receipt", AI off by default, ~11 km map pin rounding, `'returned'` status).
- **[in progress]** Human-only AWS/DNS/SES configuration, RDS backup/restore test, real-Android offline test, outside user test, non-dev acceptance (`CL-F11`), and Friday presentation rehearsals.

---

## 3. Verification & Limitations
- **Automated suite (`origin/main` @ `39bf5fe`):** `140/148` passing on Windows Node `v24.19.0` / PostgreSQL `18.6` (7 POSIX shell/executable-bit failures on Windows NTFS; 1 local `--auth=trust` password-rejection test). Targeted `crm-parity.test.js` (`21/21` with contacts/intake/rbac) and `hostile.test.js` + `security-roles.test.js` (`7/7`) pass.
- **Accessibility:** Public pages clean (`ACCESSIBILITY_AUDIT.md`); 11 `main` admin routes pass `axe-core` with `0` violations after `.admin-userbox` target-size fix (`ADMIN_A11Y_REPORT.md`). `/admin/users` still overflows 360px horizontally.
- **In-product AI:** Bedrock Nova Lite is **off by default** and has **not** been executed against live AWS Bedrock; rules-only triage scores `19/30` all-4-right (`AI_ACCURACY_REPORT.md`) and sends **0 PII**.

## 4. Team Sign-Off (Required Before Submission)
- [ ] Liam Tanaka — reviewed accuracy & authorship
- [ ] Spencer Warren — reviewed accuracy & authorship
- [ ] James Richardson — reviewed accuracy & authorship
- [ ] Parker Morris — reviewed accuracy & authorship
