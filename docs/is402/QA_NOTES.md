# IS 402 prepared Q&A notes (`402-16`, `402-20`)

Facts checked against `main` on Tue Dec 1, 2026. File paths are in the repo. The rubric names some tables that the app does not have. These notes say where the same data lives.

## 1. "Where are `ai_triage_logs` and `ai_triage_overrides`?"

There are no tables with those names. The data is stored in these places.

| What the rubric asks for | Where it is | Source |
|---|---|---|
| The AI's prediction for an inquiry (type, pillar, spam, status) | Columns on `inquiries`: `ai_triage_status`, `ai_triage_json` (the AI's suggestion only), `ai_is_spam_suspected`, `ai_model_used`, `ai_processed_at`, `triage_rule_id` | `app/src/db/migrations/006_ai_and_triage.sql` |
| The final, staff-approved values | Normal `inquiries` columns (`inquiry_type`, `pillar_id`, `owner_user_id`, `triage_source`). The AI suggestion is kept apart from these. | comments in `006`; `app/src/routes/api/inquiries.js` |
| A staff override | One row per changed field in `audit_logs`, with the details in `metadata_json` (field, old value, new value, who suggested it, and the AI value when there was one) | `app/src/routes/admin/index.js` (owner change, and type/pillar change); `app/src/routes/admin/triageSpam.js` (spam flag) |
| One row per AI attempt, including fallbacks | `ai_call_logs` (`workflow_type` is `inquiry_triage`, `reply_draft` or `donor_update`; field names only, never values) | `006_ai_and_triage.sql` |

Details to get right if asked:
- The audit `action_type` is `TRIAGE_OVERRIDE` for owner changes, spam-flag changes and for type or pillar changes when the AI had made no suggestion. When the AI had made a suggestion, a type or pillar override is written as `AI_TRIAGE_OVERRIDE` instead (`app/src/routes/admin/index.js`). The accuracy report reads both names (`app/src/services/ai/overrideReport.js`).
- `audit_logs` is append-only (trigger in `001_rbac.sql`), so override history cannot be edited or deleted through the app.

Honest answer: "We did not make separate triage tables. The prediction sits on the inquiry it belongs to, and every override is a permanent audit row. A query over `audit_logs` gives predicted versus overridden values. If the rubric needs the exact table names, we do not have them."

Also named in `402-20`:
- `ai_draft_replies` is the set of `ai_draft_*` columns on `inquiries` (`006`, `020`).
- `donor_update_sources` is not a table. Donor update drafts are stored in `donor_update_drafts` (`021`), with the sources in its `source_snapshot` JSON column (`app/src/routes/admin/donorUpdates.js`).
- The three migration `016` tables `donor_updates`, `donor_update_figures` and `donor_update_figure_sources` exist, but no app code uses them yet.

## 2. "Where is the stories table?" (`402-16`)

There is no `stories` table. A story is a row in `field_entries` with `entry_type = 'story'`. The text is in its `notes` column (`002_programs_field.sql`).

- Photos: `media_assets` linked through `field_entry_photos` (`003_media_consent.sql`).
- Consent: `consent_records` (person name, `is_minor`, guardian fields, `permitted_uses`, `withdrawn_at`). A consent with no photo covers the story itself (`008_conflicts_consent_map_privacy.sql`).
- Publishing: approving an entry makes a story public only if a current story-level consent allowing website use is on file (`app/src/routes/admin/index.js`, approve handler).
- Withdrawal: setting `withdrawn_at` fires a trigger that unpublishes the linked photos and the story (`consent_withdrawn_unpublish()` in `003_media_consent.sql`), even if app code forgets.
- Projects and businesses share one table, `projects_businesses`, with `record_kind` set to `project` or `business`. The rubric text names separate `projects` and `businesses` tables.

Honest answer: "Stories are field entries of a special type, so they follow the same review, approval, sync and audit rules as every other entry. Consent is its own table and the database enforces withdrawal."

## 3. "Can staff create or edit a business in the app?" (`402-15`)

No. Searching `app/src/routes` and `app/src/services` shows `projects_businesses` is only read (public Our Work and Businesses pages, the map, stats, the field app's project list, the review screen). Nothing inserts, updates or deletes it. The rows come from `app/src/db/seeds/01_reference.sql`. `docs/admin/CRUD_COVERAGE.md` says the same ("No admin edit screen on `main` yet").

Honest answer: "The table is used by the public site and the field app, but business profiles are changed by the seed or a database edit, not by an admin screen. We did not build that screen on `main`. Do not claim it unless a pull request for it has merged."

Re-checked Wed Dec 2 (~12:45 AM MT, `main` @ `c3e10e0`): still true. Business editing is part of the admin stack being integrated (draft PR #56, migration number reserved). Update this answer only after that work merges.
