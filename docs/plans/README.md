# INTEX Team 4-07 — Remaining Work Plans (`docs/plans/`)

**Branch:** `docs/next-plans` (branched from `feature/app-scaffold`; expect rebase after PRs #2–#9 merge)  
**Client:** Solomon Rise & Care (SR&C, `srca.life`)  
**Deadlines (Mountain Time):** All deliverables **Thu Dec 3, 11:59 PM MT** (target 9:00 PM) · Presentation **Fri Dec 4, 3:00–3:45 PM MT, TNRB 1216**  
**Grade Breakdown:** Five equal **20% slices** — **IS 401 (20%)**, **IS 402 (20%)**, **IS 403 (20%)**, **IS 404 (20%)**, and **Presentation (20%)**. Official INTEX docs publish no per-item points; item weights inside each slice come from our team self-grading rubric in `docs/rubric/`.  
**Stack:** Node.js + Express + EJS + plain JavaScript (no TypeScript, no new framework, no new build step)  
**Product Focus Today (Tue Dec 1):** Bare working website. Pure visual/UI polish and brand-kit styling are **Wednesday work** (owned by `d4/public-brand`) and are intentionally out of scope here.

---

## Coverage Table by 20% Grade Slice

| 20% Slice | Primary Plan(s) | Supporting / Overlap Plans | Key Remaining Rubric Coverage |
|---|---|---|---|
| **IS 401 (20%)** Project Mgmt & Design | [10-is401-figjam-and-handoff-drafts.md](10-is401-figjam-and-handoff-drafts.md) | [01](01-is402-erd-and-verification.md) (Tue ERD), [02](02-is404-diagrams-and-pdf-assembly.md) (Tue arch + DFD), [08](08-field-pwa-offline-and-perf-proof.md) (Wed vertical-slice loop) | Tue designs + 3 diagrams (`401-5`), Wed 5-page review + user test (`401-6`), Wed deployed vertical slice (`401-7`), Thu Matrix Cols 3–5 + scope cuts + handoff + retro/hours + nightly PNGs (`401-2`, `401-8`, `401-9`) |
| **IS 402 (20%)** Database | [01-is402-erd-and-verification.md](01-is402-erd-and-verification.md) | [03](03-admin-crm-contacts-and-audit-ui.md) (`012_additional_contacts.sql`), [04](04-inquiry-form-and-privacy-leftovers.md) (inquiry fields), [06](06-university-project-board.md) (`013` or Phase-2 cut) | 3NF Excel human review (`402-2`, `402-3`), DBML fixes + rendered ERD PNG/SVG (`402-4`), `srca_init.sql` + `roles_grants.sql` re-verify after `010`–`011` (`402-5`, `402-8`), schema delta log (`402-10`) |
| **IS 403 (20%)** Programming + Client Features | [03](03-admin-crm-contacts-and-audit-ui.md), [04](04-inquiry-form-and-privacy-leftovers.md), [05](05-public-content-slots-and-map-a11y.md), [06](06-university-project-board.md), [07](07-ai-draft-replies-donor-updates-and-spec.md), [08](08-field-pwa-offline-and-perf-proof.md), [09](09-security-hardening-hostile-tests-and-ops-docs.md) | [10](10-is401-figjam-and-handoff-drafts.md) (`CL-F11` non-dev test), [11](11-presentation-ai-disclosure-and-zip.md) (`403-13` code zip) | Additional contacts + `/admin/audit` (`403-5`, `403-4`), `/contact` conditional UX + `/privacy` (`403-2`, `403-10`), honest content slots + Map table (`403-2`, `403-3`), University Board or cut (`CL-B10`), AI draft replies + donor updates + `AI_PRODUCT_SPEC.md` (`403-8`), offline 10-entry + Slow 3G proof (`403-7`), hostile tests + admin axe + `docs/ops/` (`403-4`, `403-9`, `403-10`) |
| **IS 404 (20%)** Infrastructure | [02-is404-diagrams-and-pdf-assembly.md](02-is404-diagrams-and-pdf-assembly.md) | [09](09-security-hardening-hostile-tests-and-ops-docs.md) (`404-6` least-privilege `srca_app` tests, IAM JSON, restore runbook) | Architecture + Data Flow diagrams (`404-26`), `IS404_HANDOFF_DRAFT.md` truth cleanup (`404-22`–`30`), CloudShell & Saved Config evidence checklist (`404-16`–`21`), `srca-vpc.yaml` validation notes (`404-EC`) — *no AWS changes* |
| **Presentation (20%)** KPMG Judges + Cross-Cutting | [11-presentation-ai-disclosure-and-zip.md](11-presentation-ai-disclosure-and-zip.md) | [02](02-is404-diagrams-and-pdf-assembly.md) (handoff diagrams), [05](05-public-content-slots-and-map-a11y.md) (public demo), [07](07-ai-draft-replies-donor-updates-and-spec.md) (honest AI), [08](08-field-pwa-offline-and-perf-proof.md) (airplane demo + backup video), [09](09-security-hardening-hostile-tests-and-ops-docs.md) (costs/ops) | 20-min deck outline + problem story (`P-1`, `P-7`), visitor + staff/offline live demo script + backup video (`P-2`, `P-3`), architecture/data-flow/costs/honest-status handoff (`P-4`, `P-5`), 40-question cross-training Q&A drill (`P-6`), final AI disclosure (`P-8`) |

---

## Recommended Build Order by Weighted Rubric Value

> **Prerequisite:** Wait for Codex to review these plans and for PRs #2–#9 to merge into `feature/app-scaffold` before starting code builds. Deploy work (`srca.life` / AWS) is owned by the separate deploy worker + Parker/Spencer. UI polish stays deferred to Wednesday (`d4/public-brand`).

### Top 3 Highest-Value, Non-Conflicting Code Builds to Start First (Parallel Wave A)
These three PRs touch **disjoint files** (zero merge conflicts), require zero UI redesign, and unlock the highest weighted IS 403 + IS 402 + Presentation points:

1. **First — [Plan 08: Field PWA Offline 10-Entry & Slow 3G Proof](08-field-pwa-offline-and-perf-proof.md)** (`Serves: IS 403 | IS 401 | Presentation`)
   - **Why #1:** Unlocks the single heaviest IS 403 criterion (`403-7`, 14 pts) AND the centerpiece of the Friday presentation (`P-3`, 20 pts) + Wednesday vertical-slice proof (`401-7`, 10 pts).
   - **Files owned:** `app/field-app/`, `app/scripts/field-*.js`, `docs/field/`, `app/tests/field-sync.test.js` — zero overlap with Plans 03 or 04.
2. **Second — [Plan 03: Admin CRM Additional Contacts & Audit Log UI](03-admin-crm-contacts-and-audit-ui.md)** (`Serves: IS 403 | IS 402 | Presentation`)
   - **Why #2:** Owns migration **`012_additional_contacts.sql`** (unblocking any later migration), closes the two largest remaining Admin/CRM gaps (`CL-C05`, `CL-F03`), and hits `403-5` (12 pts) + `403-4` (12 pts) + `402-1` (10 pts).
   - **Files owned:** `app/src/db/migrations/012_*`, `app/src/routes/admin/index.js`, `app/src/views/admin/crm-detail.ejs`, `audit.ejs`, `admin-top.ejs`.
3. **Third — [Plan 04: Inquiry Form & Privacy Leftovers](04-inquiry-form-and-privacy-leftovers.md)** (`Serves: IS 403 | IS 402`)
   - **Why #3:** Fast, surgical PR that hardens `/contact` against overnight Thursday faculty probing (`CL-B12`) and completes `/privacy` (`CL-F06`, `CL-F07`).
   - **Files owned:** `app/public/js/inquiry-form.js`, `app/src/views/public/_inquiry-form.ejs`, `app/src/routes/api/inquiries.js`, `app/src/views/public/privacy.ejs` — zero overlap with Plans 08 or 03 (coordinate only the small `crm.ejs` intake addition after Plan 03).

### Follow-Up Code Wave (Wave B — Immediately After Wave A Merges)
4. **[Plan 09: Security Hostile Tests, Admin A11y & Ops Docs](09-security-hardening-hostile-tests-and-ops-docs.md)** (`Serves: IS 403 | IS 404 | Presentation`) — High overnight-survival value (`403-4`, `403-9`, `403-10`, `404-6`).
5. **[Plan 07: AI Draft Replies, Donor Updates & Product Spec](07-ai-draft-replies-donor-updates-and-spec.md)** (`Serves: IS 403 | Presentation`) — Closes all 8 AI rubric points (`403-8`) using `$0` template/SQL fallbacks; rebase after Plan 03's `admin/index.js` + `crm-detail.ejs` edits.
6. **[Plan 05: Public Content Slots & Accessible Map Table](05-public-content-slots-and-map-a11y.md)** (`Serves: IS 403 | Presentation`) — Coordinate with `d4/public-brand` on `app/src/views/public/*.ejs`.
7. **[Plan 06: University Project Board](06-university-project-board.md)** (`Serves: IS 403 | IS 402 | Presentation`) — **Scope-gated:** only start if Parker/Liam choose to build V1 (`013_university_board.sql`) instead of documenting a Phase-2 deferral in Plans 10 & 11.

### Human-Only & Docs Plans to Start Immediately in Parallel (Zero Code Conflict)
Start all four **today (Tue)** in parallel with Wave A — together they protect **80% of the final grade** across IS 401, IS 402, IS 404, and Presentation:
- **[Plan 01: IS 402 ERD Image, DBML Fixes & Excel Review](01-is402-erd-and-verification.md)** — **Spencer** (ERD PNG due **Tue 6 PM** for FigJam; Excel review & `#intex` upload-slot check).
- **[Plan 02: IS 404 Diagrams & Handoff PDF Assembly](02-is404-diagrams-and-pdf-assembly.md)** — **Parker / James / Spencer** (Architecture & Data Flow PNGs due **Tue 8 PM** for FigJam; CloudShell/RDS/Saved-Config captures once live).
- **[Plan 10: IS 401 FigJam Drafts & Nightly PNG Checklist](10-is401-figjam-and-handoff-drafts.md)** — **Liam / Spencer / All** (Tue/Wed/Thu pre-work Trello screenshots, 3 AI designs, outside user test, nightly 11:59 PM PNGs).
- **[Plan 11: Friday Presentation Prep, AI Disclosure & Zip](11-presentation-ai-disclosure-and-zip.md)** — **Liam (deck/story), James (demo/video), Parker (handoff/costs/zip), Spencer (timekeeper/honest status/Q&A drill)** (Wed 9 PM first full run-through; Thu 9 PM zip & disclosure; Fri 3:00 PM TNRB 1216).

---

## Complete Plan Index

| # | Plan File | One-Line Goal | Serves | Rubric Lines | Timing |
|---:|---|---|---|---|---|
| 01 | [01-is402-erd-and-verification.md](01-is402-erd-and-verification.md) | Fix 3 DBML defects, render ERD PNG/SVG, write Excel review guide & schema delta log, and re-verify SQL after `010`–`011`. | IS 402 \| IS 401 | `402-2`, `402-3`, `402-4`, `402-5`, `402-8`, `401-5` | Tue PM / Wed |
| 02 | [02-is404-diagrams-and-pdf-assembly.md](02-is404-diagrams-and-pdf-assembly.md) | Create labeled Architecture & Data Flow diagrams, fix `IS404_HANDOFF_DRAFT.md` contradictions, and build the CloudShell checklist & PDF assembly template. | IS 404 \| IS 401 \| Presentation | `404-1`–`404-9`, `404-EC`, `401-5`, `P-4` | Tue PM / Wed |
| 03 | [03-admin-crm-contacts-and-audit-ui.md](03-admin-crm-contacts-and-audit-ui.md) | Add `additional_contacts` (migration `012`), an Audit Log viewer UI (`/admin/audit`), and full CRM edit/CSV support for all inquiry fields. | IS 403 \| IS 402 \| Presentation | `403-5`, `403-4`, `402-1`, `402-7`, `CL-C05`, `CL-F03` | Tue Night / Wed AM |
| 04 | [04-inquiry-form-and-privacy-leftovers.md](04-inquiry-form-and-privacy-leftovers.md) | Close remaining inquiry form UX/API leftovers (`/contact` conditional fields, `country_state` server check, CRM intake fields) and add retention + AI boundaries to `/privacy`. | IS 403 \| IS 402 | `403-2`, `403-5`, `403-10`, `CL-B12`, `CL-F06`, `CL-F07` | Tue Night / Wed AM |
| 05 | [05-public-content-slots-and-map-a11y.md](05-public-content-slots-and-map-a11y.md) | Complete honest content/placeholder slots on About, Accountability, Contact, and Businesses, add an accessible table twin for the Impact Map, and verify live DB stats. | IS 403 \| Presentation | `403-2`, `403-3`, `403-9`, `CL-B02`–`CL-B08`, `CL-B11` | Wed AM |
| 06 | [06-university-project-board.md](06-university-project-board.md) | Build a bare working University Project Board (public challenges, apply flow, admin rubric scoring, milestones, migration `013`) — or execute the documented Phase-2 deferral. | IS 403 \| IS 402 \| Presentation | `403-2`, `403-5`, `402-1`, `CL-B10` | Wed (scope-gated) |
| 07 | [07-ai-draft-replies-donor-updates-and-spec.md](07-ai-draft-replies-donor-updates-and-spec.md) | Add staff UI for editable draft replies (never auto-sent), approved-only donor-update / `$0` fact-sheet drafts with source links, override stats, and `docs/ai/AI_PRODUCT_SPEC.md`. | IS 403 \| Presentation | `403-8`, `CL-E02`–`CL-E07` | Wed PM |
| 08 | [08-field-pwa-offline-and-perf-proof.md](08-field-pwa-offline-and-perf-proof.md) | Add automated Slow 3G (`<1 MB`, `<5 s`) and 10-entry offline sync tests, real-Android airplane-mode test script, and document story/multi-person consent scope. | IS 403 \| IS 401 \| Presentation | `403-7`, `403-6`, `CL-D02`, `CL-D04`, `CL-D11`, `P-3` | Wed PM |
| 09 | [09-security-hardening-hostile-tests-and-ops-docs.md](09-security-hardening-hostile-tests-and-ops-docs.md) | Add hostile security tests (`hostile.test.js`), gitleaks/audit hygiene, admin axe check, `docs/SECURITY.md`, and complete `docs/ops/` pack. | IS 403 \| IS 404 \| Presentation | `403-4`, `403-9`, `403-10`, `404-6`, `CL-F01`–`CL-F10` | Wed PM / Thu AM |
| 10 | [10-is401-figjam-and-handoff-drafts.md](10-is401-figjam-and-handoff-drafts.md) | Prepare written IS 401 FigJam drafts (Tue/Wed/Thu), Matrix cols 3–5, nightly PNG checklist, user-test script, and non-developer handoff acceptance test script (`CL-F11`). | IS 401 \| IS 403 | `401-2`, `401-5`–`401-9`, `CL-F11` | Tue–Thu (rolling) |
| 11 | [11-presentation-ai-disclosure-and-zip.md](11-presentation-ai-disclosure-and-zip.md) | Full 20% Friday presentation prep plan (deck outline, visitor + staff/offline demo script, backup video, 40-Q cross-training drill), finalized `AI_DISCLOSURE_DRAFT.md`, and `scripts/make-submission-zip.sh`. | Presentation \| IS 403 | `P-1`–`P-8`, `403-1`, `AI-03`–`AI-07` | Wed Night / Thu |

---

## Gap Analysis Summary (Verified Against `app/` + Open PR Stack #2–#9)

Inspected read-only against `feature/app-scaffold` and PR stack top `feat/eb-runtime-config` (PRs #2–#9):

- **Migration Numbering Rule:** PRs #2–#9 land **`009_totp_hardening.sql`**, **`010_consent_no_default.sql`**, and **`011_credential_version.sql`**. **All new app migrations MUST start at `012_...`**.
- **Already Built Locally or in PRs #2–#9 (Do Not Rebuild):**
  - All 10 public routes + live DB-backed stats with as-of dates + Leaflet/OpenStreetMap map with ~11 km / ~1 km rounding.
  - Inquiry form 14 draft fields + shared conditional rules (`app/src/services/inquiryValidation.js`, `010_consent_no_default.sql`), honeypot, rate limit, CSRF, email dedupe, rules triage, log-only SES email.
  - Auth/MFA/Security: AES-256-GCM encrypted TOTP + replay guard (`009`), `credential_version` session revocation (`011`), Secrets Manager loader (`loadSecrets.js`), RDS TLS CA verification (`ssl.js`), and **`/health` already returns HTTP 503 when DB ping fails or times out** (`app/src/app.js:112-127`).
  - Admin Lite CRM, CMS draft→publish→rollback (Home/About) + Accountability Documents CRUD, Field Review Queue + 409 conflicts (`008`), per-photo & guardian consent + instant withdrawal, backend story-level consent.
  - Field PWA (~113 KB, installable, SW, IndexedDB outbox, photo compression/EXIF strip, presign/resume, 409 conflict UI).
  - AI rules triage, PII scrubber, categories-only Bedrock client (off by default), 30-inquiry eval report (`docs/ai/AI_ACCURACY_REPORT.md`, rules 19/30), public axe audit (PR #7), and IS 402/404 drafts (PRs #2–#3).
- **Deferred / Human-Only Items:** Visual/brand-kit polish (`d4/public-brand`, Wed), AWS provisioning/deploy/DNS/SES/RDS restore (Parker + Spencer + deploy worker), nightly FigJam PNG uploads & Trello live timers, `#intex` faculty questions, Devin content email, and Friday peer evaluations.
