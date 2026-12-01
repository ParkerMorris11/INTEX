# Plan 07 — AI Staff UI (Draft Replies, Donor-Update Fact Sheet) & In-Product AI Spec

**One-line goal:** Build staff-only UI for editable inquiry draft replies (never auto-sent), an approved-only donor-update / `$0` impact fact-sheet generator with clickable source-entry links, triage override accuracy summary, and standalone `docs/ai/AI_PRODUCT_SPEC.md`.  
**Serves:** IS 403 | Presentation

## Rubric Lines Covered
- **IS 403 / Client:** `403-8` (AI triage/drafts/donor updates + guardrails + 30-inquiry test, 8 pts), `CL-E02` (triage override logging & summary), `CL-E03` (editable draft first replies, never auto-sent), `CL-E04` (donor updates with every figure linked to its source entry), `CL-E05` (human-in-the-loop gate), `CL-E06` (no beneficiary PII / unconsented photos sent to AI), `CL-E07` (in-product AI documentation, separate from team AI disclosure)

## Why It Matters & Suggested Timing
- **Weight / Demo Value:** PR #6 already shipped the 30-inquiry eval harness & report (`docs/ai/AI_ACCURACY_REPORT.md`, rules 19/30) and `app/src/services/ai/` already has `bedrock.js` (categories-only, off by default) + `piiScrubber.js`. However, **there is currently zero staff UI for draft replies (`CL-E03`) or donor-update drafts (`CL-E04`), and no standalone `AI_PRODUCT_SPEC.md` (`CL-E07`)**. Delivering both with `$0` template/SQL fallbacks (AI off by default) closes all 8 AI rubric points cleanly and honestly without risking Bedrock costs or PII leaks.
- **Suggested Timing:** **Wed PM** (after `srca.life` deploy and Plan 03).

## Current State (Verified on `feat/eb-runtime-config`, merged as PR #9; PR #6 merged)
- **Database (`006_ai_and_triage.sql`):**
  - `inquiries` already has `ai_draft_reply TEXT` and `ai_draft_status VARCHAR(25) DEFAULT 'none'` (`none`/`pending_review`/`approved_sent`/`discarded`).
  - `ai_settings` already has `ai_enabled` (default `FALSE`), `reply_drafts_enabled`, `donor_updates_enabled`.
  - `ai_call_logs` already supports `workflow_type IN ('triage','reply_draft','donor_update')`.
- **Services & Reports:**
  - `app/src/services/triageRules.js`, `app/src/services/ai/bedrock.js` (categories/counts only, never message text), `app/src/services/ai/piiScrubber.js`, `app/scripts/evaluate_ai_triage.js`, `docs/ai/AI_ACCURACY_REPORT.md`.
  - Override audit logging exists (`POST /admin/crm/:id/triage` writes override event), **but** there is no admin UI summary showing override rate/accuracy.
- **Missing:**
  1. Staff "Generate Draft Reply" + editable textarea + explicit human "Copy / Mark Sent (never auto-sent)" workflow on `app/src/views/admin/crm-detail.ejs`.
  2. `/admin/donor-updates` route & view generating a donor update / `$0` impact fact sheet strictly from `WHERE review_status = 'approved'` `field_entries` for a chosen date range/pillar, with every figure linked back to its source entry ID (`/admin/review?entry=<id>` or entry anchor) and printable/copyable output.
  3. Triage override accuracy summary card on `/admin/settings/ai` (or `/admin/settings/triage`).
  4. Standalone `docs/ai/AI_PRODUCT_SPEC.md` (distinct from `docs/AI_DISCLOSURE_DRAFT.md` per rule `AI-07`).

## Files to Touch
- `app/src/services/ai/draftReplies.js` (new — template-first `$0` draft reply generator using `email_templates` + optional Bedrock when `ai_enabled && reply_drafts_enabled`, strictly scrubbed/no beneficiary PII, **never auto-sends**)
- `app/src/services/ai/donorUpdates.js` (new — queries strictly `WHERE review_status = 'approved'` `field_entries` for a date range & optional pillar, computes totals, builds structured draft with `[Entry #<id>]` source links; `$0` deterministic template by default, optional Bedrock polish only if enabled and using strictly aggregated counts + approved non-PII summaries)
- `app/src/routes/admin/index.js` (add `POST /admin/crm/:id/draft-reply`, `POST /admin/crm/:id/draft-reply/status`, `GET /admin/donor-updates`, `POST /admin/donor-updates/generate`, plus override accuracy query on `/admin/settings/ai`)
- `app/src/views/admin/crm-detail.ejs` (add editable Draft First Reply box + explicit "Save Draft" / "Mark Approved & Copied" / "Discard" buttons — clear banner: *"Never auto-sent"*)
- `app/src/views/admin/donor-updates.ejs` (new — date-range/pillar selector, generated editable draft, clickable source-entry citation table, human approval checkbox)
- `app/src/views/admin/settings-ai.ejs` (add triage override accuracy summary from `audit_logs`)
- `app/src/views/layouts/admin-top.ejs` (add Donor Updates nav link)
- `docs/ai/AI_PRODUCT_SPEC.md` (new — provider/model, exact data sent, `$0` rules fallback vs. Bedrock cost estimate, PII/consent guardrails, 30-inquiry accuracy summary citing `AI_ACCURACY_REPORT.md` honestly as rules-only unless Bedrock was run)
- `app/tests/ai-helpers.test.js` (new)

## Small PR Slices (≤ 300 changed lines per PR)

- **Slice 1 — Editable Inquiry Draft Replies (Never Auto-Sent, `$0` Template-First) (`~220 lines`)**
  - **Goal:** Let staff generate, edit, save, mark `approved_sent`, or discard a first-reply draft on `/admin/crm/:id` using `email_templates` (`$0` default; optional Bedrock off by default). Never auto-sends.
  - **Files:** `app/src/services/ai/draftReplies.js`, `app/src/routes/admin/index.js`, `app/src/views/admin/crm-detail.ejs`, `app/tests/ai-helpers.test.js`.
  - **Tests:** `npm run check` confirming `ai_draft_status = 'pending_review'`, zero outbound emails sent, and Viewer `403`.
  - **Acceptance:** Draft replies work end-to-end with explicit human approval and audit logging.

- **Slice 2 — Approved-Only Donor Update / `$0` Impact Fact-Sheet Draft (`~240 lines`)**
  - **Goal:** Add `/admin/donor-updates` generating a donor update strictly from `WHERE review_status = 'approved'` `field_entries` with clickable `[Entry #<id>]` source links and human approval log.
  - **Files:** `app/src/services/ai/donorUpdates.js`, `app/src/routes/admin/index.js`, `app/src/views/admin/donor-updates.ejs`, `app/src/views/layouts/admin-top.ejs`, `app/tests/ai-helpers.test.js`.
  - **Tests:** `npm run check` asserting `pending`/`returned`/`rejected` entries and withdrawn photos are strictly excluded and every cited figure links to an approved entry ID.
  - **Acceptance:** Staff can generate and copy/approve an accurate donor update with verifiable source links.

- **Slice 3 — Triage Override Summary Card (`~120 lines`)**
  - **Goal:** Display observed triage override stats on `/admin/settings/ai`; do not label an override rate as model accuracy.
  - **Files:** `app/src/routes/admin/index.js`, `app/src/views/admin/settings-ai.ejs`, `app/tests/ai-helpers.test.js`.
  - **Tests:** `npm run check`; verify no-data and populated states on Neon.
  - **Acceptance:** Authorized staff see the override numerator, denominator, and rate, with zero-data state explicit.

- **Slice 4 — AI Product Spec (`~100 lines`)**
  - **Goal:** Document shipped AI behavior separately from `docs/AI_DISCLOSURE_DRAFT.md` (`CL-E07`, `AI-07`).
  - **Files:** `docs/ai/AI_PRODUCT_SPEC.md`.
  - **Tests:** Compare claims against the shipped code and rules-only 19/30 in `AI_ACCURACY_REPORT.md`.
  - **Acceptance:** Spec accurately covers provider, data sent, cost, fallback, and the 30-inquiry evaluation.

## Steps
1. Follow [BUILD_ORDER.md](BUILD_ORDER.md); start the slice from current `origin/main` after its prerequisites have merged and target `main`.
2. Implement `app/src/services/ai/draftReplies.js`:
   - Default `$0` path: builds a plain-English editable first-reply draft from `email_templates` + inquiry type/pillar (never sends email automatically).
   - Stores draft in `inquiries.ai_draft_reply` with `ai_draft_status = 'pending_review'` and logs `AI_DRAFT_REPLY_GENERATED` in `audit_logs`.
   - Staff can edit, save, mark `approved_sent` (after copying/sending manually or via SES when enabled), or `discarded`. Enforce `requireCrmEdit` (Viewer gets `403`).
3. Implement `app/src/services/ai/donorUpdates.js` + `/admin/donor-updates`:
   - Strictly query `field_entries WHERE review_status = 'approved'` (never `pending`, `returned`, or `rejected`) and exclude withdrawn photos/stories (`withdrawn_at IS NULL`).
   - Output both an editable plain-English donor update draft AND a linked **Source Entries** table mapping every cited number (WASH stations, people served, students, business metrics) to its exact `field_entries.id`, date, project, and reviewer approval timestamp.
   - Include a human-in-the-loop approval log (`DONOR_UPDATE_APPROVED` in `audit_logs`).
4. Add a read-only **Triage Override Summary** panel to `settings-ai.ejs` (count of triaged inquiries vs. staff overrides from `audit_logs`, plus link to the 30-inquiry rules baseline).
5. Write `docs/ai/AI_PRODUCT_SPEC.md` covering all `CL-E07` items:
   - Provider/model: Amazon Bedrock (`ap-southeast-2`, off by default via `ai_settings.ai_enabled = false`).
   - Exact data sent: categories & counts allowlist only (no message text, no beneficiary PII, no unconsented photos; verified by `tests/ai-payload.test.js` and `tests/pii-scrubber.test.js`).
   - Monthly cost: `$0/mo` with rules + template fallback; estimated low-single-digit `$/mo` if Bedrock is enabled at SR&C inquiry volume.
   - Outage/off fallback: deterministic rules triage + template draft replies + SQL-backed donor fact sheet.
   - 30-inquiry test results: cite `docs/ai/AI_ACCURACY_REPORT.md` honestly (**rules-only 19/30 all 4 fields**; Bedrock not run unless verified live).

## Tests
- `app/tests/ai-helpers.test.js`:
  - Generating a draft reply saves `ai_draft_status = 'pending_review'` and triggers **zero** outbound email sends.
  - Viewer gets `403` on draft-reply and donor-update POST routes.
  - Donor update generator includes `approved` entries with `[Entry #<id>]` links and strictly excludes `pending` / `returned` / `rejected` entries and withdrawn photos.
  - Outbound payload check confirms zero beneficiary PII or unconsented photos when AI helper is invoked.
- Run `npm run check` on Neon test DB.

## Acceptance Criteria
- Staff can generate, edit, approve/copy, or discard a draft first reply on `/admin/crm/:id`; nothing is ever auto-sent.
- Staff can generate a donor update / impact fact sheet on `/admin/donor-updates` where every figure links to an approved source `field_entries` row.
- `docs/ai/AI_PRODUCT_SPEC.md` exists, is clearly distinct from `docs/AI_DISCLOSURE_DRAFT.md`, and makes zero false accuracy claims.
- `npm run check` passes on Neon test DB.

## Risks & Conflicts
- **No DB migration needed:** `inquiries.ai_draft_reply`, `ai_draft_status`, `ai_settings`, and `ai_call_logs` already exist in `006_ai_and_triage.sql`.
- **Conflict with Plan 03:** Both touch `app/src/routes/admin/index.js` and `crm-detail.ejs`; wait for the listed Plan 03 prerequisites on `main`.
- **Honesty trap:** Do not claim Bedrock accuracy numbers unless `--ai` is actually run against live Bedrock and saved in `AI_ACCURACY_REPORT.md`.

## Out of Scope
- Turning `ai_enabled = true` in production or configuring AWS Bedrock IAM permissions.
- Sending message text to Bedrock (explicitly removed for privacy).
- Visual redesign of admin views.
