# INTEX Team 4-07 — Remaining Work Plans (`docs/plans/`)

**Branch:** `docs/next-plans` (branched from `feature/app-scaffold`; expect rebase after PRs #2–#9 merge)  
**Client:** Solomon Rise & Care (SR&C, `srca.life`)  
**Deadlines (Mountain Time):** All deliverables **Thu Dec 3, 11:59 PM MT** (target 9:00 PM) · Presentation **Fri Dec 4, 3:00–3:45 PM MT, TNRB 1216**  
**Stack:** Node.js + Express + EJS + plain JavaScript (no TypeScript, no new framework, no new build step)  
**Product Focus Today (Tue Dec 1):** Bare working website. Pure visual/UI polish and brand-kit styling are **Wednesday work** (owned by `d4/public-brand`) and are intentionally out of scope here.

---

## Gap Analysis Summary (Verified Against `app/` + Open PR Stack #2–#9)

Inspected read-only against `feature/app-scaffold` and PR stack top `feat/eb-runtime-config` (PRs #2–#9).

### Already Built Locally or in Open PRs #2–#9 (Do Not Rebuild)
- **Public routes & DB-backed stats (`app/src/routes/public/index.js`, `app/src/services/stats.js`):** All 10 public routes (`/`, `/about`, `/our-work/:pillar`, `/map`, `/businesses`, `/accountability`, `/get-involved`, `/get-involved/:path`, `/contact`, `/privacy`), live stats with as-of dates from approved `field_entries`, Leaflet/OpenStreetMap map with ~11 km home / ~1 km business rounding.
- **Inquiry form + conditional rules (`PR #5`, `PR #9`, `app/src/services/inquiryValidation.js`, `010_consent_no_default.sql`):** All 14 draft fields, honeypot, rate limit, CSRF, email dedupe, rules triage, auto-reply/owner email (log-only until SES configured), and shared server-side conditional rules (`organization` required for funder/university/business; `giving_range` only donor/funder; `university_program` only university; `consent_to_contact` required with no default).
- **Auth, MFA, Secrets Manager, RDS TLS, `/health` (`PR #4`, `PR #8`, `PR #9`):** AES-256-GCM encrypted TOTP + replay guard (`009_totp_hardening.sql`), password-change session revocation (`011_credential_version.sql`), Secrets Manager boot loader (`loadSecrets.js`), RDS CA bundle TLS verification (`ssl.js`), and **`/health` already returns HTTP 503** with `Cache-Control: no-store` when DB ping fails or times out (`app/src/app.js:112-127`).
- **Admin, Lite CRM, CMS, Review Queue, Consent (`app/src/routes/admin/index.js`):** MFA + 3-role RBAC + `field` submit-only role, preview-as-role guard, CRM statuses/notes/owner/filters/admin-only CSV/5-business-day flag/full CRUD, CMS draft→publish→rollback (Home & About) + Accountability Documents CRUD, Field Review Queue with side-by-side conflicts (`008`), per-photo consent + guardian consent + instant withdrawal, backend story-level consent enforcement.
- **Field PWA (`app/field-app/`):** ~113 KB installable PWA, Service Worker, IndexedDB outbox, photo compression + EXIF strip, presigned/resumable uploads, optimistic locking + 409 conflict table.
- **AI baseline (`PR #6`):** Rules triage (`triageRules.js`), override audit logging, PII scrubber (`piiScrubber.js`), categories-only Bedrock client (off by default), 30-inquiry eval script + `docs/ai/AI_ACCURACY_REPORT.md` (rules 19/30 all 4 fields; Bedrock not run).
- **Public page a11y (`PR #7`):** axe-core clean on public pages + `docs/design/ACCESSIBILITY_AUDIT.md`.
- **IS 402 & IS 404 drafts (`PR #2`, `PR #3`):** `IS402_Team4-07_Normalization.xlsx`, `SRCA_ERD.dbml`, `srca_init.sql` (synced through `011`), `roles_grants.sql`, `SQL_VERIFICATION.md`, `IS404_HANDOFF_DRAFT.md`, `AI_DISCLOSURE_DRAFT.md`, `app/infra/cloudformation/srca-vpc.yaml`.

### Migration Numbering Rule
PRs #2–#9 land migrations **`009_totp_hardening.sql`**, **`010_consent_no_default.sql`**, and **`011_credential_version.sql`**.  
**All new app migrations MUST start at `012_...`** (ignore older prompts/docs that say `009`, `010`, or `011`).

### What Remains (Covered by the 11 Plans Below)
| Order | Plan File | One-Line Goal | Rubric Lines | Timing | Human / AWS Dependency |
|---:|---|---|---|---|---|
| 1 | [01-is402-erd-and-verification.md](01-is402-erd-and-verification.md) | Fix 3 DBML defects, render ERD PNG/SVG, write Excel review guide & schema delta log, and re-verify SQL after `010`–`011`. | `402-2`, `402-3`, `402-4`, `402-5`, `402-8`, `401-5` | Tue PM / Wed | Spencer reviews `.xlsx` & confirms `#intex` upload slots |
| 2 | [02-is404-diagrams-and-pdf-assembly.md](02-is404-diagrams-and-pdf-assembly.md) | Create labeled Architecture & Data Flow diagrams, fix `IS404_HANDOFF_DRAFT.md` contradictions, and build the CloudShell checklist & PDF assembly template. | `404-1`–`404-9`, `404-EC`, `401-5`, `P-4` | Tue PM / Wed | Parker/Spencer capture live AWS outputs & merge PR #1 |
| 3 | [03-admin-crm-contacts-and-audit-ui.md](03-admin-crm-contacts-and-audit-ui.md) | Add `additional_contacts` (migration `012`), an Audit Log viewer UI (`/admin/audit`), and full CRM edit/CSV support for all inquiry fields. | `403-5`, `403-4`, `402-1`, `402-7`, `CL-C05`, `CL-F03` | Tue Night / Wed AM | Rebase on merged PRs #2–#9 first |
| 4 | [04-inquiry-form-and-privacy-leftovers.md](04-inquiry-form-and-privacy-leftovers.md) | Close remaining inquiry form UX/API leftovers (`/contact` conditional fields, `country_state` server check, CRM intake fields) and add retention + AI boundaries to `/privacy`. | `403-2`, `403-5`, `403-10`, `CL-B12`, `CL-F06`, `CL-F07` | Tue Night / Wed AM | Rebase on merged PRs #2–#9 first |
| 5 | [05-public-content-slots-and-map-a11y.md](05-public-content-slots-and-map-a11y.md) | Complete honest content/placeholder slots on About, Accountability, Contact, and Businesses, add an accessible table twin for the Impact Map, and verify live DB stats. | `403-2`, `403-3`, `403-9`, `CL-B02`–`CL-B08`, `CL-B11` | Wed AM | Liam sends Devin content email; coordinate with `d4/public-brand` |
| 6 | [06-university-project-board.md](06-university-project-board.md) | Build a bare working University Project Board (public challenges, apply flow, admin rubric scoring, milestones, migration `013`) — or execute the documented Phase-2 deferral. | `403-2`, `403-5`, `402-1`, `CL-B10` | Wed (scope-gated) | Team confirms build vs. Phase-2 cut before starting |
| 7 | [07-ai-draft-replies-donor-updates-and-spec.md](07-ai-draft-replies-donor-updates-and-spec.md) | Add staff UI for editable draft replies (never auto-sent), approved-only donor-update / $0 fact-sheet drafts with source links, override stats, and `docs/ai/AI_PRODUCT_SPEC.md`. | `403-8`, `CL-E02`–`CL-E07` | Wed PM | James reviews; Bedrock stays off by default |
| 8 | [08-field-pwa-offline-and-perf-proof.md](08-field-pwa-offline-and-perf-proof.md) | Add automated Slow 3G (<1 MB, <5 s) and 10-entry offline sync tests, real-Android airplane-mode test script, and document story/multi-person consent scope. | `403-7`, `403-6`, `CL-D02`, `CL-D04`, `CL-D11`, `P-3` | Wed PM | James runs real Android test + records backup video on live `srca.life` |
| 9 | [09-security-hardening-hostile-tests-and-ops-docs.md](09-security-hardening-hostile-tests-and-ops-docs.md) | Add hostile security tests (`hostile.test.js`), gitleaks/audit hygiene, admin axe check, `docs/SECURITY.md`, and complete `docs/ops/` pack (threat model, build-vs-buy, runbook, admin guide, costs, SES & restore runbooks). | `403-4`, `403-9`, `403-10`, `404-6`, `CL-F01`–`CL-F10` | Wed PM / Thu AM | Parker applies GitHub secret scanning & SES DNS; Spencer runs RDS restore test |
| 10 | [10-is401-figjam-and-handoff-drafts.md](10-is401-figjam-and-handoff-drafts.md) | Prepare written IS 401 FigJam drafts (Tue/Wed/Thu), Matrix cols 3–5, user-test script, and non-developer handoff acceptance test script (`CL-F11`). | `401-2`, `401-5`–`401-9`, `CL-F11` | Tue–Thu (rolling) | Humans take all screenshots, run outside user test, paste into FigJam, export PNGs (private self-eval stays off Git) |
| 11 | [11-presentation-ai-disclosure-and-zip.md](11-presentation-ai-disclosure-and-zip.md) | Assemble Friday 20-min deck outline, phone-first demo script + backups, 40-question Q&A bank, finalized `AI_DISCLOSURE_DRAFT.md`, and `scripts/make-submission-zip.sh`. | `P-1`–`P-8`, `403-1`, `AI-03`–`AI-07` | Wed Night / Thu | Team builds slides, rehearses twice, records backup video, submits zip & peer evals |

---

## Deferred / Human-Only Items (Not Given Separate Code Plans)
- **Visual / Brand-Kit Polish (Wed):** Owned by `d4/public-brand` (logo SVG/PNG/PDF exports, brand kit zip, header/font styling on the 12 demo screens).
- **AWS Provisioning, Deploy & Live DNS/SES/Restore:** Owned by Parker + Spencer + the separate deploy worker (`srca.life` deploy, ALB 443, Route 53, Secrets Manager values, RDS restore test, SES SPF/DKIM/DMARC DNS records, AWS Pricing Calculator export, rotating `parker-intex-user` password/MFA).
- **Portal Uploads & Live Process:** Nightly FigJam PNG exports (Liam), pre-work Trello backlog/burndown screenshots & live timer clock-ins (Spencer/All), `#intex` faculty questions (MFA grader path, IS 402 upload slots, official rubrics), Devin content email, and Friday peer evaluations.
