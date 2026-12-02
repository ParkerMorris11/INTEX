# 07 · Operations + client handoff pack (threat model, build-vs-buy, costs, guides, email DNS, restore test)

**Goal:** Write the documents SR&C needs to run and own the system, and that IS 403's ops line and IS 404's handoff line grade: threat model, build-vs-buy, running costs and ownership plan, admin guide, runbook, SPF/DKIM/DMARC records, backup-restore test record, non-developer handoff test, and a privacy-page update.

**Serves:** IS 403 · IS 404 · Presentation
**Rubric lines:** 403-10 (CL-F01 build vs buy, CL-F02 running costs + ownership, CL-F05 backups + tested restore, CL-F06 privacy policy, CL-F07 data minimization, CL-F09 SPF/DKIM/DMARC, CL-F10 admin guide + README + runbook, CL-F11 non-developer test) · 403-4 (CL-F04 short threat model) · 404-8 (handoff docs) · 404-9 (cost range) · P-4 (how to change and extend) · P-5 (accounts, monthly cost)

**Type:** Docs (one small view edit) · **Suggested owner:** Spencer (handoff docs, restore test per strategy step 10); Parker for email DNS + costs; a builder thread can draft every doc
**Timing:** Drafts **Wed 9 PM MT**. Restore test **Thu 10 AM**. Non-developer test **Thu 1 PM**. Final **Thu 6 PM**.

---

## Why it matters
- 403-10 (7 points) is marked 🔴 in the strategy doc: these exist only as notes inside reviews.
- The same content feeds the IS 404 PDF (plan 12) and the handoff and cost slides (plan 13). Write it once here.

## Current state (verified)
- No `docs/ops/` folder. Threat-model, build-vs-buy and runbook text appear only as notes in `docs/archive/grading/*`, `docs/MASTER_ACTION_PLAN.md`, `docs/WHOLE_PROJECT_ON_A_PAGE.md`.
- `docs/is404/IS404_HANDOFF_DRAFT.md` has a cost section (draft range about $55–100/month per the strategy doc, not yet checked in the AWS Pricing Calculator), health/troubleshooting and roles/grants sections.
- `app/README.md` covers local run, tests and the AWS deploy order (bootstrap, `srca_app`, two secrets).
- `app/src/views/public/privacy.ejs` already covers what the form collects (including country, role, newsletter), cookies, maps/fonts, child consent and pin rounding. **Missing:** how long data is kept, who at SR&C is responsible, and a line about AI (off by default; what would be sent if on).
- Email is log-only until `SES_FROM_EMAIL` is set; no SPF/DKIM/DMARC records exist yet. No restore test has been run.

## Files to touch
- `docs/ops/THREAT_MODEL.md`, `BUILD_VS_BUY.md`, `RUNNING_COSTS.md`, `ADMIN_GUIDE.md`, `RUNBOOK.md`, `EMAIL_DNS_SETUP.md`, `BACKUP_RESTORE_TEST.md`, `HANDOFF_ACCEPTANCE_TEST.md` (all new)
- `app/src/views/public/privacy.ejs` (add retention, responsibility and AI paragraphs; plain wording)
- `app/README.md` (link to `docs/ops/`)

## Steps
1. **THREAT_MODEL.md** (one page, STRIDE-lite table): beneficiary PII and child photos; admin account takeover; CSV exfiltration; lost or stolen field phone (offline outbox); inquiry spam/bots; AI data leakage; secrets in the repo or EB config; SQL injection/XSS. Each row: threat → control in our code (file path) → test (link to plan 05's `SECURITY.md`) → what's left.
2. **BUILD_VS_BUY.md:** for CRM, CMS and email compare build (ours), configure an existing tool, and buy SaaS. Criteria: monthly cost, who maintains it, offline field fit, consent/review gating, data ownership. Any vendor price must be checked on the vendor's page and dated, or written as "check price"; **no invented numbers**. Recommendation with reasons.
3. **RUNNING_COSTS.md:** every paid service (AWS EB/EC2, ALB, RDS, S3, Route 53, SES, Bedrock if switched on, domain renewal) with a monthly range from a saved AWS Pricing Calculator estimate (link + date + assumptions). Ownership plan: today the accounts are the team's, "set up to transfer to SR&C"; list each account, current holder, and the transfer step. Do **not** say SR&C owns them yet.
4. **ADMIN_GUIDE.md** (7th-grade reading level, screenshots slots): sign in + MFA; approve or return a field entry; publish a site edit (draft → publish → rollback); work an inquiry (status, owner, notes, 5-day flag); export CSV (admin only); withdraw consent; add a staff user and role; what the field role can do.
5. **RUNBOOK.md:** deploy (EB + predeploy bootstrap, as in `app/README.md`), roll back to the previous version, rotate the two secrets, add a migration (never edit an applied one), check `/health` and logs, restore from a snapshot, switch AI on/off, switch email from log-only to SES.
6. **EMAIL_DNS_SETUP.md:** the SES identity steps for `srca.life` and the SPF, DKIM (three CNAMEs SES generates) and DMARC (`p=none` to start, with a reporting address SR&C controls) records, as **instructions for Parker** to apply in Route 53. Note `hello@srca.life` must receive mail (the privacy page points to it).
7. **BACKUP_RESTORE_TEST.md:** procedure + evidence slots for Spencer: confirm automated daily backups and retention in the RDS console; restore the latest snapshot to a **new** temporary instance; connect read-only and compare row counts of 5 key tables; screenshot; delete the temporary instance afterwards; record times (MT). Human AWS step; nobody restores over the live DB.
8. **HANDOFF_ACCEPTANCE_TEST.md:** a non-developer (named, not on the team, or a teammate who did not build that part if no one else is available — say which) does (1) publish a site update, (2) approve a field entry, (3) export the CRM, using only `ADMIN_GUIDE.md`. Record time taken, where they got stuck, and the fix.
9. **Privacy page:** add "How long we keep it" with `TODO(SR&C)` for the actual period (propose a default for SR&C to confirm, labeled as a proposal), "Who is responsible" (`TODO(SR&C)` contact), and "AI" (off by default; if switched on, only categories and counts are sent, never your message text or any photo).

## Tests
- `npm test` green after the privacy edit (Neon test DB only); `inquiry-form.test.js` still passes.
- Every factual claim in the docs points at a file, a dated pricing page, or is marked `TODO(owner)`.

## Acceptance criteria
- [ ] All eight `docs/ops/` files exist and are linked from `app/README.md`.
- [ ] Restore test and non-developer test have filled-in evidence (or an honest "not done" with reason).
- [ ] Privacy page shows retention, responsibility and AI sections; nothing invented about SR&C.
- [ ] Plan 12 and plan 13 reuse these numbers and words unchanged.

## PR slices
Each slice is **one PR into `feature/app-scaffold`** (opened, not merged), on its own branch, one concern, **about 300 changed lines or fewer**, with no unrelated refactors, formatting-only diffs or drive-by cleanup. Rebase on `feature/app-scaffold` before opening. Tests run on the Neon test DB only.

**Slice 1 — Threat model + build-vs-buy** · branch `plan07/s1-threat-buildvsbuy` · docs, ~250 lines
- Goal: `THREAT_MODEL.md` and `BUILD_VS_BUY.md`.
- Files: `docs/ops/` (2 files)
- Tests: Every control cites a file; every price dated or 'check price'.
- Done when: Both docs reviewed by a second person.

**Slice 2 — Running costs + email DNS** · branch `plan07/s2-costs-email-dns` · docs, ~200 lines
- Goal: `RUNNING_COSTS.md` (from saved calculator estimate) and `EMAIL_DNS_SETUP.md` instructions for Parker.
- Files: `docs/ops/` (2 files)
- Tests: Numbers match the saved estimate link.
- Done when: Plans 12 and 13 can reuse the numbers.

**Slice 3 — Admin guide** · branch `plan07/s3-admin-guide` · docs, ~250 lines
- Goal: Step-by-step for the 8 staff tasks at a 7th-grade reading level.
- Files: `docs/ops/ADMIN_GUIDE.md`
- Tests: A teammate who didn't build a feature follows each section once.
- Done when: Guide ready for the non-dev test.

**Slice 4 — Runbook + restore test procedure** · branch `plan07/s4-runbook-restore` · docs, ~250 lines
- Goal: `RUNBOOK.md` and `BACKUP_RESTORE_TEST.md` with evidence slots.
- Files: `docs/ops/` (2 files)
- Tests: Commands match `app/README.md`.
- Done when: Spencer can run the restore from the doc.

**Slice 5 — Evidence: restore + non-dev test** · branch `plan07/s5-ops-evidence` · docs, ~80 lines
- Goal: Fill restore evidence and `HANDOFF_ACCEPTANCE_TEST.md` results.
- Files: `docs/ops/` (2 files)
- Tests: Times and screenshots referenced.
- Done when: Both tests recorded honestly (or 'not done' with reason).

**Slice 6 — Privacy page update + README link** · branch `plan07/s6-privacy-retention-ai` · ~60 lines
- Goal: Retention, responsibility (`TODO(SR&C)`), AI paragraph; link `docs/ops/` from `app/README.md`.
- Files: `app/src/views/public/privacy.ejs`, `app/README.md`
- Tests: `npm test` green; `inquiry-form.test.js` passes.
- Done when: Page shows the three new sections.

## Risks / conflicts
- Restore test, SES identity and DNS records are **human AWS steps**; this plan only writes instructions. Don't change AWS from a builder thread.
- `privacy.ejs` is a public view; the parked D4 branch does not touch it, but check before editing.
- Overlap with the D7 prompt's ops tasks: one thread only.

## Out of scope
- Turning on SES sending, changing IAM, running the restore from a builder, legal review, UI polish.
