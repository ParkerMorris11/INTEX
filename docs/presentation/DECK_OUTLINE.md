# Friday Presentation Deck Outline (`PRES-01`–`PRES-19`)

**Slot:** Fri Dec 4, 2026, 3:00–3:45 PM MT, TNRB 1216. 20-minute pitch + demo (target 18:30, clean stop before 20:00), then a 5-minute Q&A that is not part of the 20.

Claims below were checked against `main` and live production (`b344ab7`) on Dec 2 afternoon.

| Slide | Owner | Time | Core Message & Evidence |
| --- | --- | --- | --- |
| 1. Title & Thesis | Liam | 0:00–1:00 | **SR&C (`srca.life`):** "Every public number has a receipt." Built for Solomon Islands 3G + offline field capture. |
| 2. Problem & Personas | Liam | 1:00–2:30 | Corey/Devin Lindley's priorities (~90% WASH & education), in-country field worker vs. US donor/funder/university. |
| 3. Public Site & Donor Path | Liam | 2:30–5:00 | 3 pillars, Nov 2026 baseline (`105` WASH stations / `450+` people, `977` children, `110` staff, `65` widows), donor path to a CRM inquiry (no online payment). |
| 4. Offline Field PWA *(field owner segment)* | James | 5:00–9:00 | **Reserved for the field owner's demo/evidence** (airplane-mode capture, photo compression, conflict handling). Server-side & queue sync tests: `app/tests/field-sync.test.js`, `field-client-sync.test.js`, `field-queue-10-entries.test.js`, `field-sw.test.js`. |
| 5. Admin Review & Consent | Spencer | 9:00–11:30 | `/admin/review` approval updates live totals; full CMS sections, business profiles, stories, and consent coverage live (PR #114); withdrawing consent in `/admin/consent` makes `/api/public/media/:id` return `404` (`app/tests/consent.test.js`, `consent-coverage.test.js`). |
| 6. Lite CRM | Spencer | 11:30–13:30 | Inquiry capture, dedupe by email, contacts, follow-up tasks, CSV export with formula protection, `crm:view_financials` masking (`app/tests/crm-parity.test.js`, `rbac.test.js`). |
| 7. AI Guardrails | Liam/Spencer | 13:30–14:30 | Rules engine first (`19/30` all-4-right); Bedrock Nova Lite **off by default**, categories and counts only. Reply drafts default to local templates with optional Bedrock model-written drafts (PR #119, off by default, never auto-sent); donor updates are local templates, never auto-sent. |
| 8. Database & 3NF | Spencer | 14:30–15:30 | 5-tab normalization workbook (`docs/is402/`), 33 baseline tables, later migrations in `app/src/db/migrations/` (`012`–`022`, 22 total live), `srca_app` least privilege (`app/tests/security-roles.test.js`). |
| 9. AWS Architecture & Costs | Parker | 15:30–16:30 | Elastic Beanstalk + RDS PostgreSQL (`ap-southeast-2`), Secrets Manager (`APP_SECRET_ARN` only on EB), cost range (~$65–75/mo list, $0 net) in `docs/is404/IS404_PDF.md` & `docs/ops/COSTS.md`. Production runs `b344ab7` (`DeploymentPolicy=Immutable`, migrations `001`–`022`); email dispatch enabled with SPF/DKIM/DMARC, SES in sandbox. |
| 10. Scope Decisions | Liam | 16:30–17:15 | Why a 4th `field` role and the offline outbox shipped; why online payments and AI auto-send were deferred. |
| 11. Honest Status | Spencer | 17:15–18:00 | What is live (`b344ab7`, including admin CMS/consent stack PR #114 and model reply drafts PR #119), what is still open (SES sandbox exit, real-phone `CL-D11` run, human `CL-F11` test, final IS 402/404 portal uploads). Full check passed **340/340 tests** on `b344ab7`. |
| 12. Close | All | 18:00–18:30 | Summary thesis. Then 5-minute Q&A. |
