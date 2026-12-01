# 02 · AI-assisted draft replies + donor updates (template-first, AI off) and the Product AI doc

**Goal:** Give staff a saved, editable first-reply draft per inquiry and a donor-update draft built only from approved field entries with every figure linked to its source entry. Nothing is ever sent automatically. The rules/template path is the default ($0). Bedrock wording is an optional switch. Write the in-product AI document.

**Serves:** IS 403 · Presentation
**Rubric lines:** 403-8 (CL-E03 draft replies never auto-sent, CL-E04 donor updates linked to sources, CL-E05 human gate, CL-E06 no beneficiary PII to AI, CL-E07 Product AI documentation) · P-4 (explain how AI fits) · P-5 (honest status: "rules-only, measured") · P-8 (AI policy compliance)

**Type:** Code build (Phase A about 4 hours; Phase B optional, 2 hours) + one doc · **Suggested owner:** James (AI owner per strategy §4.3)
**Timing:** Phase A PR by **Wed 6 PM MT**. Phase B only if Bedrock works from the deployed app by **Wed 9 PM** (strategy rule). The doc (step 6) is due **Thu noon** whether or not any code ships.

---

## Why it matters
- 403-8 is 8 of IS 403's 100. Today only 1 of the 3 AI features exists (triage, rules + optional Bedrock). Draft replies and donor updates are the other two.
- The donor update is also the strongest "every number has a receipt" artifact: each figure points at the approved entry it came from.
- Strategy (`docs/STRATEGY.md` on `docs/strategy`, §6) defers "AI **wording**" features. This plan respects that: Phase A is template-only and costs $0. Phase B is a switch, not a dependency.

## Current state (verified)
- `inquiries.ai_draft_reply`, `ai_draft_status ('none','pending_review','approved_sent','discarded')`, `ai_model_used` exist (`app/src/db/migrations/006_ai_and_triage.sql` ~63) but **nothing writes them**.
- `ai_settings.reply_drafts_enabled` and `donor_updates_enabled` default `FALSE`; `ai_enabled` default `FALSE`. `ai_call_logs.workflow_type` already allows `reply_draft` and `donor_update`.
- CRM detail shows a **copy-only** first-reply template (`replyTemplate()` in `app/src/routes/admin/index.js` ~795, textarea in `crm-detail.ejs` ~180). It is not saved and has no status.
- `app/src/services/ai/bedrock.js` exports only `suggestTriage` (categories and counts, never message text) plus `_setTestClient` for tests. `piiScrubber.js` exists with tests.
- `docs/ai/AI_ACCURACY_REPORT.md` (PR #6): rules 19/30 all-four-right; Bedrock **not run**.
- No donor-update table, route or view. No Product AI doc.

## Files to touch
- `app/src/db/migrations/013_donor_updates.sql` (new; number reserved in README)
- `app/src/services/ai/drafts.js` (new: template builders + optional Bedrock call)
- `app/src/services/ai/bedrock.js` (add `suggestReplyWording` / `suggestDonorWording` only in Phase B)
- `app/src/routes/admin/index.js` (CRM draft routes; donor-update routes)
- `app/src/views/admin/crm-detail.ejs`, `app/src/views/admin/donor-updates.ejs` (new), `app/src/views/admin/settings-ai.ejs` (show sub-switch state only)
- `app/tests/ai-drafts.test.js`, `app/tests/donor-updates.test.js` (new)
- `docs/ai/AI_PRODUCT_DOC.md` (new)

## Steps
### Phase A — template drafts (required)
1. **Reply draft:** on CRM detail, "Save draft" stores the edited template into `ai_draft_reply`, sets `ai_draft_status='pending_review'`, `ai_model_used='template'`. Buttons: "I sent this myself" (`approved_sent`) and "Discard". **No send button, no call to `email.sendEmail` from these routes.** Editors/admins only; viewers read-only. Audit rows `AI_DRAFT_SAVED/MARKED_SENT/DISCARDED` (ids only).
2. **Migration 013** (3NF, so sources are rows, not arrays):
   - `donor_updates`: id, `period_start DATE NOT NULL`, `period_end DATE NOT NULL CHECK (period_end >= period_start)`, `pillar_id` FK nullable, `body_text TEXT NOT NULL`, `generated_by VARCHAR(20) CHECK IN ('template','bedrock')`, `status VARCHAR(20) DEFAULT 'draft' CHECK IN ('draft','approved','discarded')`, `created_by`, `approved_by` (FK users), `approved_at`, timestamps + trigger.
   - `donor_update_sources`: (`donor_update_id` FK CASCADE, `field_entry_id` FK RESTRICT), composite PK, plus `figure_key VARCHAR(60)` naming which figure the entry supports.
3. **Donor-update builder** (`drafts.js`): one parameterized query over `field_entries` with `review_status = 'approved'` in the period (reuse the same approved-only filter as `services/stats.js` so numbers match the public site). Build counts per pillar/type, never names, never household locations. Each figure line carries its source entry ids.
4. **Routes:** `GET /admin/donor-updates` (list), `POST /admin/donor-updates` (generate draft for a period), `GET /admin/donor-updates/:id` (figures with a "Sources" table: entry id, date, project, type, approved by), `POST .../:id` (edit text), `POST .../:id/approve` (needs `cms:publish`), `POST .../:id/discard`. Approved means "ready for staff to paste into their newsletter"; it is **never emailed or published by the app**.
5. **Human gate:** a test proves no AI or template output reaches a visitor, an email, or a public page without a staff action.
### Phase B — optional Bedrock wording (only if the strategy gate is met)
6. Add wording helpers in `bedrock.js` that send **only** aggregate numbers and category labels (never inquiry message text, never beneficiary data, never photos), through the existing `reserveCall/finishCall` limit and `ai_call_logs`. Timeout → fall back to the template and record `fallback_rules`. Gate on `ai_enabled && reply_drafts_enabled` / `donor_updates_enabled`. Default stays OFF in migrations and seeds.
### Doc (required either way)
7. `docs/ai/AI_PRODUCT_DOC.md` (distinct from the team's AI **disclosure**): provider and model (`ai_settings` defaults: Bedrock, `amazon.nova-lite-v1:0`, `ap-southeast-2`); the **exact field names** sent per workflow, copied from the code's allow-lists; what is never sent; monthly call limit (default 500) and a cost formula with the per-token price **looked up on the AWS pricing page and dated** (no invented numbers); fallback behavior; human gate; 30-inquiry results from `AI_ACCURACY_REPORT.md` stated as "rules only" unless Phase B was actually run; how to switch it on and off.

## Tests (Neon test DB only)
- Reply draft: save/mark-sent/discard by editor; viewer 403; `email.sendEmail` stub called **0 times** across all draft routes.
- Donor update: a pending entry and a returned entry are **excluded**; an approved entry in range is included and listed as a source; out-of-range entries excluded; totals equal `stats.js` for the same filter.
- Approve requires `cms:publish` (viewer and field roles 403).
- Phase B (if built): with `_setTestClient`, the captured payload contains only allow-listed keys; thrown error → template fallback + `ai_call_logs.status='fallback_rules'`.
- Full `npm test` green.

## Acceptance criteria
- [ ] Staff can save, edit, mark-sent and discard a reply draft; nothing auto-sends (test).
- [ ] Staff can generate a donor update for a date range; every figure shows its source entries; only approved entries count (test).
- [ ] AI stays OFF by default on a fresh DB; turning it on without Bedrock access degrades to templates with a logged fallback.
- [ ] `docs/ai/AI_PRODUCT_DOC.md` exists, cites code for every "what we send" claim, and makes no accuracy claim beyond what was measured.

## Risks / conflicts
- Shares `admin/index.js` with plans 01 and 03: rebase after 01 merges. Migration **013** reserved; renumber here if needed, never after RDS has applied it.
- Strategy deferral: if the team decides to cut, ship **only step 7 (the doc)** and the reply "Save draft" (step 1, no migration). Record the cut in plan 11's scope-change list.
- Do not enable Bedrock in AWS or request model access from this plan; that is a human AWS step.

## Out of scope
- Sending email; public donor-update pages; sending message text to any AI; UI polish; AWS changes.
