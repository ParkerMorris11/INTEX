# Friday Presentation Deck Outline (`PRES-01`–`PRES-19`)

**Slot:** Fri Dec 4, 2026, 3:00–3:45 PM MT, TNRB 1216 (20-min pitch + demo, target 18:30; 5-min Q&A).

| Slide | Owner | Time | Core Message & Verified Evidence |
| --- | --- | --- | --- |
| 1. Title & Thesis | Liam | 0:00–1:00 | **SR&C (`srca.life`):** "Every public number has a receipt." Built for Solomon Islands 3G + offline field capture. |
| 2. Problem & Personas | Liam | 1:00–2:30 | Corey/Devin Lindley's priorities (~90% WASH & education), in-country field worker vs. US donor/funder/university. |
| 3. Public Site & Donor Path | Liam | 2:30–5:00 | 3 pillars, verified Nov 2026 baseline (`105` WASH stations / `450+` people, `977` children, `110` staff, `65` widows), donor path -> CRM inquiry (no online payment). |
| 4. Offline Field PWA *(Field Owner Segment)* | James | 5:00–9:30 | **Reserved for field owner's supplied demo/evidence** (airplane-mode capture, photo compression, conflict handling). |
| 5. Admin Review & Consent | Spencer | 9:30–12:00 | `/admin/review` approval updates live totals; `/admin/consent` withdrawal immediately returns `404` on `/api/public/media/:id`. |
| 6. Lite CRM & Audit Trail | Spencer | 12:00–14:30 | 14-field inquiry capture, dedupe by email, `crm:view_financials` masking, CSV formula protection, append-only `audit_logs`. |
| 7. AI Guardrails | Liam/Spencer | 14:30–15:30 | Rules engine first (`19/30` all-4-right); Bedrock Nova Lite **off by default**, categories/counts only (0 PII). |
| 8. Database & 3NF | Spencer | 15:30–16:30 | 5-tab normalization (`UNF`→`3NF`→`Surrogate Keys`), 33 baseline tables (`001`–`011`) + `SCHEMA_DELTA.md` (`012`–`019`), `srca_app` least privilege. |
| 9. AWS Architecture & Costs | Parker | 16:30–17:30 | Elastic Beanstalk + RDS PostgreSQL (`ap-southeast-2`), Secrets Manager, TLS CA verification, itemized monthly costs (`docs/is404/`). |
| 10. Scope Decisions | Liam | 17:30–18:00 | Why 4th `field` role & offline outbox shipped; why online payments, video hero, and AI auto-send were deferred. |
| 11. Honest Status & Known Issues | Spencer | 18:00–18:45 | Candidly state what is on `main`, what is in open PRs (`#27`, `#55`–`#59`), and pending live SES/AWS/staff items. |
| 12. Close & Q&A | All | 18:45–20:00 | Summary thesis + open floor for 5-min cross-layer Q&A. |
