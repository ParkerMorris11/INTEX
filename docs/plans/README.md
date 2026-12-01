# INTEX Team 4-07 — Remaining Work Plans (`docs/plans/`)

**Branch:** `main` (brought over from `docs/next-plans`; for merged/open PRs see `gh pr list`, migrations `001`–`012` are landed; **base all new work on `origin/main` and open all new PRs targeting `main`**)  
**Single Source of Truth for Execution Order:** **[BUILD_ORDER.md](BUILD_ORDER.md)** (only execution sequence across all five grade buckets).

**Client:** Solomon Rise & Care (SR&C, `srca.life`)  
**Deadlines (Mountain Time):** All deliverables **Thu Dec 3, 11:59 PM MT** (target 9:00 PM) · Presentation **Fri Dec 4, 3:00–3:45 PM MT, TNRB 1216** (20 min pitch + live demo, 5 min Q&A)  
**Grade Breakdown:** Five equal **20% slices** — **IS 401 (20%)**, **IS 402 (20%)**, **IS 403 (20%)**, **IS 404 (20%)**, and **Presentation (20%)**. Official INTEX docs publish no per-item points; item weights inside each slice come from our team self-grading rubric in `docs/rubric/`.  
**Stack Lock:** Express 4, Node 22, plain JavaScript, EJS, PostgreSQL (no TypeScript, no new framework, no new build step).  
**PR Discipline:** Numbered PR slices are ≤300 changed lines, one concern each. Follow the [Neon-only verification gate](BUILD_ORDER.md#neon-only-verification).

**Product Focus Today (Tue Dec 1):** Bare working website. Pure visual/UI polish and brand-kit styling are **Wednesday work** (`d4/public-brand`) and are out of scope here. *(Archived director reference drafts are preserved under `docs/archive/plans-director/`.)*

---

## Coverage Table by 20% Grade Slice

| 20% Slice | Primary Plan(s) | Supporting / Overlap Plans | Key Remaining Rubric Coverage |
|---|---|---|---|
| **IS 401 (20%)** Project Mgmt & Design | [10-is401-figjam-and-handoff-drafts.md](10-is401-figjam-and-handoff-drafts.md) | [01](01-is402-erd-and-verification.md) (Tue ERD), [02](02-is404-diagrams-and-pdf-assembly.md) (Tue arch + DFD), [08](08-field-pwa-offline-and-perf-proof.md) (Wed vertical-slice loop) | Tue designs + 3 diagrams (`401-5`), Wed 5-page review + user test (`401-6`), Wed deployed vertical slice (`401-7`), Thu Matrix Cols 3–5 + scope cuts + handoff + retro/hours + nightly PNGs (`401-2`, `401-8`, `401-9`) |
| **IS 402 (20%)** Database | [01-is402-erd-and-verification.md](01-is402-erd-and-verification.md) | [03](03-admin-crm-contacts-and-audit-ui.md) (`013_crm_contacts_notes.sql` via PR #20), [04](04-inquiry-form-and-privacy-leftovers.md) (inquiry fields), [06](06-university-project-board.md) (`017` or Phase-2 cut) | 3NF Excel human review (`402-2`, `402-3`), DBML fixes + rendered ERD PNG/SVG (`402-4`), `srca_init.sql` + `roles_grants.sql` re-verify after `010`–`011` (`402-5`, `402-8`), schema delta log (`402-10`) |
| **IS 403 (20%)** Programming + Client Features | [03](03-admin-crm-contacts-and-audit-ui.md), [04](04-inquiry-form-and-privacy-leftovers.md), [05](05-public-content-slots-and-map-a11y.md), [06](06-university-project-board.md), [07](07-ai-draft-replies-donor-updates-and-spec.md), [08](08-field-pwa-offline-and-perf-proof.md), [09](09-security-hardening-hostile-tests-and-ops-docs.md) | [10](10-is401-figjam-and-handoff-drafts.md) (`CL-F11` non-dev test), [11](11-presentation-ai-disclosure-and-zip.md) (`403-13` code zip) | Additional contacts + `/admin/audit` (`403-5`, `403-4`), `/contact` conditional UX + `/privacy` (`403-2`, `403-10`), honest content slots + Map table (`403-2`, `403-3`), University Board or cut (`CL-B10`), AI draft replies + donor updates + `AI_PRODUCT_SPEC.md` (`403-8`), offline 10-entry + Slow 3G proof (`403-7`), hostile tests + admin axe + `docs/ops/` (`403-4`, `403-9`, `403-10`) |
| **IS 404 (20%)** Infrastructure | [02-is404-diagrams-and-pdf-assembly.md](02-is404-diagrams-and-pdf-assembly.md) | [09](09-security-hardening-hostile-tests-and-ops-docs.md) (`404-6` least-privilege `srca_app` tests, IAM JSON, restore runbook) | Architecture + Data Flow diagrams (`404-26`), `IS404_HANDOFF_DRAFT.md` truth cleanup (`404-22`–`30`), CloudShell & Saved Config evidence checklist (`404-16`–`21`), `srca-vpc.yaml` validation notes (`404-EC`) — *no AWS changes* |
| **Presentation (20%)** KPMG Judges + Cross-Cutting | [11-presentation-ai-disclosure-and-zip.md](11-presentation-ai-disclosure-and-zip.md) | [02](02-is404-diagrams-and-pdf-assembly.md) (handoff diagrams), [05](05-public-content-slots-and-map-a11y.md) (public demo), [07](07-ai-draft-replies-donor-updates-and-spec.md) (honest AI), [08](08-field-pwa-offline-and-perf-proof.md) (airplane demo + backup video), [09](09-security-hardening-hostile-tests-and-ops-docs.md) (costs/ops) | 20-min deck outline + problem story (`P-1`, `P-7`), visitor + staff/offline live demo script + backup video (`P-2`, `P-3`), architecture/data-flow/costs/honest-status handoff (`P-4`, `P-5`), 40-question cross-training Q&A drill (`P-6`), final AI disclosure (`P-8`) |

---

## Execution

Use [BUILD_ORDER.md](BUILD_ORDER.md) for the only execution sequence, prerequisites, and parallel human milestones. This index is organized by plan number, not priority. `director/` is an archive, not implementation guidance.

## Complete Plan Index

| # | Plan File | One-Line Goal | Serves | Rubric Lines | PR Slices |
|---:|---|---|---|---|---:|
| 01 | [01-is402-erd-and-verification.md](01-is402-erd-and-verification.md) | Fix 3 DBML defects, render ERD PNG/SVG, write Excel review guide & schema delta log, and re-verify SQL after `010`–`011`. | `IS 402 \| IS 401` | `402-2`, `402-3`, `402-4`, `402-5`, `402-8`, `401-5` | 2 |
| 02 | [02-is404-diagrams-and-pdf-assembly.md](02-is404-diagrams-and-pdf-assembly.md) | Create labeled Architecture & Data Flow diagrams, fix `IS404_HANDOFF_DRAFT.md` contradictions, and build the CloudShell checklist & PDF assembly template. | `IS 404 \| IS 401 \| Presentation` | `404-1`–`404-9`, `404-EC`, `401-5`, `P-4` | 2 |
| 03 | [03-admin-crm-contacts-and-audit-ui.md](03-admin-crm-contacts-and-audit-ui.md) | Additional contacts delivered by PR #20 (`013_crm_contacts_notes.sql`, `inquiry_contacts`; do not rebuild); add Audit Log viewer UI (`/admin/audit`), full CRM edit/CSV parity, and owner-reassignment email. | `IS 403 \| IS 402 \| Presentation` | `403-5`, `403-4`, `402-1`, `402-7`, `CL-C05`, `CL-F03` | 4 |
| 04 | [04-inquiry-form-and-privacy-leftovers.md](04-inquiry-form-and-privacy-leftovers.md) | Close remaining inquiry form UX/API leftovers (`/contact` conditional fields, `country_state` server check, CRM intake fields) and add retention + AI boundaries to `/privacy`. | `IS 403 \| IS 402` | `403-2`, `403-5`, `403-10`, `CL-B12`, `CL-F06`, `CL-F07` | 3 |
| 05 | [05-public-content-slots-and-map-a11y.md](05-public-content-slots-and-map-a11y.md) | Complete honest content/placeholder slots on About, Accountability, Contact, and Businesses, add an accessible table twin for the Impact Map, and verify live DB stats. | `IS 403 \| Presentation` | `403-2`, `403-3`, `403-9`, `CL-B02`–`CL-B08`, `CL-B11` | 2 |
| 06 | [06-university-project-board.md](06-university-project-board.md) | Build a bare working University Project Board (public challenges, apply flow, admin review, optional rubric/milestones `017`) — or execute documented Phase-2 deferral. | `IS 403 \| IS 402 \| Presentation` | `403-2`, `403-5`, `402-1`, `CL-B10` | 3 |
| 07 | [07-ai-draft-replies-donor-updates-and-spec.md](07-ai-draft-replies-donor-updates-and-spec.md) | Add staff UI for editable draft replies (never auto-sent), approved-only donor-update / `$0` fact-sheet drafts with source links, override stats, and `docs/ai/AI_PRODUCT_SPEC.md`. | `IS 403 \| Presentation` | `403-8`, `CL-E02`–`CL-E07` | 4 |
| 08 | [08-field-pwa-offline-and-perf-proof.md](08-field-pwa-offline-and-perf-proof.md) | Capture Slow 3G and real-Android offline proof on Neon, add Node batch-sync coverage, and clarify photo consent. | `IS 403 \| IS 401 \| Presentation` | `403-7`, `403-6`, `CL-D02`, `CL-D04`, `CL-D11`, `P-3` | 4 |
| 09 | [09-security-hardening-hostile-tests-and-ops-docs.md](09-security-hardening-hostile-tests-and-ops-docs.md) | Add hostile security tests (`hostile.test.js`), `srca_app` least-privilege test, secret-scrub/dependency-audit evidence, admin axe check, `docs/SECURITY.md`, and complete `docs/ops/` pack. | `IS 403 \| IS 404 \| Presentation` | `403-4`, `403-9`, `403-10`, `404-6`, `CL-F01`–`CL-F10` | 4 |
| 10 | [10-is401-figjam-and-handoff-drafts.md](10-is401-figjam-and-handoff-drafts.md) | Prepare written IS 401 FigJam drafts (Tue/Wed/Thu), Matrix cols 3–5, nightly PNG checklist, user-test script, and non-developer handoff acceptance test script (`CL-F11`). | `IS 401 \| IS 403` | `401-2`, `401-5`–`401-9`, `CL-F11` | 2 |
| 11 | [11-presentation-ai-disclosure-and-zip.md](11-presentation-ai-disclosure-and-zip.md) | Full 20% Friday presentation prep plan (20 min pitch + visitor/staff/offline demo, 5 min Q&A, backup video, 40-Q cross-training drill), finalized `AI_DISCLOSURE_DRAFT.md`, and `scripts/make-submission-zip.sh`. | `Presentation \| IS 403` | `P-1`–`P-8`, `403-1`, `AI-03`–`AI-07` | 4 |
| 12 | [12-donations-pathway-and-sample.md](12-donations-pathway-and-sample.md) | Keep donors on the inquiry flow, say plainly that no gift is taken online, document what real donations would take; optional sample page. | `IS 403 \| Presentation` | `CL-B09`, `CL-B12`, `CL-C03` | 3 |
| 13 | [13-plain-words.md](13-plain-words.md) | Reword field and staff screens to 3rd-grade English and check staff screens at Chromebook size (from the Dec 1 mission leaders call). | `IS 403 \| Presentation` | `CL-B01`, `CL-D01`, `CL-D06`, `CL-F11` | 3 |

**Status check, Tue Dec 1 evening:** [DEC2_WORKSTREAMS.md](DEC2_WORKSTREAMS.md) (donations, AI, low bandwidth, security). Which docs are current: [`../README.md`](../README.md).

---

## Gap Analysis Summary (Verified Against Merged `origin/main` @ `1723c91`)

- **Migration Numbering Rule (updated Tue Dec 1, evening):** `001`–`015` are on `main` (`013` PR #20, `014` PR #23, `015` PR #25). `016_consent_coverage.sql` is reserved by draft PR #27. Optional `06.3` owns **`017_university_board.sql`**. Before creating a migration, run `ls app/src/db/migrations/` on current origin/main (and `gh pr list` for open migrations) and use the next free number.
- **Scope note:** The 4-program-area switch was **CANCELLED**; the site keeps the 3 pillars (Education, Water & Shelter, Local Jobs).
- **Already Covered (Verify/Evidence Only — Do Not Rebuild):**
  - All 10 public routes + live DB-backed stats with as-of dates + Leaflet/OpenStreetMap map (~11 km / ~1 km rounding).
  - Inquiry form 14 draft fields + shared conditional rules (`app/src/services/inquiryValidation.js`, `010_consent_no_default.sql`), honeypot, rate limit, CSRF, email dedupe, rules triage, log-only SES email.
  - Auth/MFA/Security: AES-256-GCM encrypted TOTP + replay guard (`009`), `credential_version` session revocation (`011`), Secrets Manager loader (`loadSecrets.js`), RDS TLS CA verification (`ssl.js`), and **`/health` already returns HTTP 503 on DB failure** (`app/src/app.js:112-127`).
  - Privacy page (`privacy.ejs`) already covers newsletter opt-in, country, and role and, since merged PR #34, retention (stated as pending SR&C confirmation) and AI boundaries (`privacy.ejs:32-42`).
  - Admin Lite CRM, CMS draft→publish→rollback (Home/About) + Accountability Documents CRUD, Field Review Queue + 409 conflicts (`008`), per-photo & guardian consent + instant withdrawal, backend story-level consent.
  - Field PWA (~113 KB, installable, SW, IndexedDB outbox, photo compression/EXIF strip, presign/resume, 409 conflict UI).
  - AI rules triage, PII scrubber, categories-only Bedrock client (off by default), 30-inquiry eval report (`docs/ai/AI_ACCURACY_REPORT.md`, rules 19/30), public axe audit (PR #7), and IS 402/404 drafts (PRs #2–#3).
