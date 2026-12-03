# AI product specification — Plan 07 (CL-E02–CL-E07)

TL;DR: these workflows are merged on `main` (PRs #69, #70, #71, migrations 020 and
021). They are not live on production until the next deploy.

The staff workflows run with local rules, templates and SQL facts. Donor drafts
never invoke a model. Reply drafts use a local template by default; an optional
**AI suggestion** button can ask a model to reword that template, but only when
both `ai_enabled` and `reply_drafts_enabled` are switched on. Both default to
off, and the feature is off in production. It has never been run against a real
Amazon Bedrock account (tests use a fake client). Neither workflow sends mail or
publishes, and a model is never called automatically. The AI master switch is
unchanged and defaults off; the triage workflow flag defaults on, with both
flags required for triage calls.

## Workflows and permissions

| Workflow | Staff action | Permission boundary |
|---|---|---|
| Reply drafts | Inquiry → saved reply draft → generate (template, or optional AI suggestion when switched on) → edit/save → approve saved version → select/copy manually | Existing CRM read and edit helpers; Viewers cannot mutate or open this editor |
| Donor fact sheets | Donor updates → dates/pillar → generate → review sources → approve → recheck for copy/print | Both `field:review_all` and `crm:view_financials` |
| Override report | AI helper settings → inclusive UTC dates | Master Admin only |
| Spam correction | Inquiry → spam flag → save | Existing CRM read/edit helpers |

The donor boundary is deliberately conservative: it exposes source records and
arbitrary staff review wording. Among seeded roles, only Master / Super Admin
has both keys. A custom role may hold both. This supersedes the old proposal
that assigned generation to `cms:edit`. Field-only accounts remain isolated.
Existing application CSRF, preview/read-only guards and session/MFA apply.

## Reply lifecycle and persistence

Migration 020 adds version, approver ID/time/version and financial classification
to the existing inquiry draft columns. Legacy non-null text is marked financial
because its sensitivity is unknown; old approvals require fresh approval.
General editors cannot read or change a financial draft. A financial author's
arbitrary edit is marked financial. Template generation clears that classification
because it replaces the text with category/name-based template wording.

Template generation uses existing type-specific `first_reply_*`, general, or built-in
templates. Local replacements are first name, staff display name and inquiry
type; no raw inquiry message or giving range is interpolated. Templates remain
staff-controlled text. Save accepts bounded text and normalizes line endings.
Generation, material edit and discard increment the version and clear approval.
Approval records the exact current saved version, staff ID and time. Unsaved
edits and stale versions fail. No-op saves preserve approval. Invalid edits stay
in the form with their original version, so retry cannot silently overwrite a
newer draft. Reload after copying an unsaved edit elsewhere.

Legacy status `approved_sent` means **approved for manual use, not sent**.
It is retained for schema compatibility. Copying is not email delivery. Actual
sending remains a separate CRM/email status action; this feature never enqueues
an outbox job. Discard clears draft text. The legacy template box remains useful.

## Donor facts, sources and human approval

Migration 021 stores private donor drafts, interval, optional pillar, staff review
wording, source JSON/hash, version and exact approval snapshot. A report interval
is inclusive and uses valid positive-year calendar dates. The end can be at most
366 days after the start, allowing up to 367 calendar dates inclusively.
Source selection fails explicitly above the bounded source cap; it invents no data.

Only approved, public count records are eligible. An entry-linked withdrawn
consent excludes the entry conservatively. No narrative, story, photo, revenue,
contact detail, guardian data or coordinate is read into the report. Aggregate
counts do not imply permission to reuse a story or photo. Media-only consent is
irrelevant because this workflow never uses media.

Metric meanings follow `public_impact_stats`:
WASH units and WASH people, school support and food support are sums during the
interval; these may count repeated support and are not unique-person counts.
Employment sums the latest eligible approved snapshot per project on or before
the interval end, including snapshots before the start. SQL ranks employment
before the cap. Ties use entry date, approval timestamp and ID. The public-only
eligibility rule can make donor totals narrower than home tiles.

Each figure lists every contributing entry ID, count, date, project ID and
approval time. The total is the sum of listed contributions. Empty source groups
have an explicit no-source state; zero-valued contributing rows stay listed.
Authorized links open a narrow staff source view
at `/admin/donor-updates/source/:id`; no unsupported review-queue query is used.
The report shows interval, generation timestamp, pillar and units/as-of meaning.

Staff may edit **private, unverified review wording**. Common numerical forms
are rejected to help prevent mistakes, but this is not a semantic fact checker.
The shareable copy/print view uses fixed system wording and the approved source
snapshot; arbitrary staff wording is excluded. The approval snapshot retains
both the private wording and sources. This limit avoids calling edited prose
source-checked.

Approval and manual-use requests recompute source eligibility and the source
hash, detect corrections/new sources/withdrawal, and compare the saved version.
Manual use validates and renders the saved approval snapshot. Edits/regeneration
clear approval; repeated approval is idempotent. Stale GETs hide figures and
source links and require regeneration. Ordinary draft review is hidden when
printing; use **Recheck sources for copy / print** after approval. No system can
recall a copy already made outside the app; recheck before later use.

## Override reporting definition

The denominator is surviving inquiries with `triaged_at` inside the selected
inclusive UTC interval, including staff intake routed by rules. The numerator is
distinct members of that cohort with a real type, pillar, owner or spam change
logged in the same interval. Repeated changes count once. No-op updates and
events missing either old/new value key or using an unrecognized field do not
count. The report trusts existing writers for value types and categories; it
does not validate arbitrary historical audit JSON. Deleted inquiries and changes outside
the cohort/interval are excluded. Manual sorting does not create new triage.
A completed saved provider suggestion defines the provider group; otherwise a
triaged inquiry is in the rules group. Current source badges can say manual
after an override, so the report does not group by that mutable badge.
Zero denominator is “No data”, never zero-percent accuracy.
An override rate is not model accuracy. Missing historical audit events cannot
be reconstructed. Type/pillar saves and audit rows now share one row-locked
transaction with stale-form protection. Owner audit semantics stay unchanged.
Spam correction is bounded, permission-gated and audited; it never deletes or
sends an inquiry.

## Provider, outbound data and fallback

Optional provider: Amazon Bedrock, default `amazon.nova-lite-v1:0`, default
region `ap-southeast-2`. The master switch `ai_enabled` defaults false;
`triage_enabled` also gates triage calls. The existing monthly cap applies to
both workflows. Triage uses its own timeout; reply suggestions use
`draft_timeout_ms` (default 8 seconds). Donor settings do not turn the local
donor workflow into provider calls. This work changes no switches, IAM, env
settings or AWS setup, and makes no real AWS call. Reply suggestions also need
`reply_drafts_enabled`, which defaults false and has no settings screen (a
database change turns it on).

The final outbound allowlist in `piiScrubber.sanitizeInquiryForAI` permits only:

| Key | Value |
|---|---|
| `inquiry_type` | Known inquiry category |
| `pillar` | Known pillar or null |
| `support_types` | Deduplicated known support keys |
| `giving_range` | Known USD dropdown category or null |
| `message_length` | Character count |
| `link_count` | Link count |

Free text, names, emails, phone/address, exact coordinates, guardian data, photo
bytes/URLs and donor narratives are absent. The existing final transport gate
rebuilds this allowlist. Regex redaction is not treated as proof that names are
safe. Disabled, failed, timed-out, capped or malformed optional triage responses
retain rules routing. Missing reply templates retain the built-in template.
Unavailable donor data produces an error, never invented figures.

### Reply suggestion request (only when switched on)

The reply suggestion sends a second, smaller payload. It is the only other
outbound payload:

| Sent | Value |
|---|---|
| `inquiry_type` | Known inquiry category |
| `pillar` | Known pillar or null |
| `support_types` | Known support keys |
| Template | The staff reply template, with `{{first_name}}`, `{{staff_name}}`, `{{inquiry_type}}` unfilled |

Never sent: name, email, phone, message text, giving range, message length, link
count, staff name. A template holding a contact detail or link is not sent.
Names are filled in on our server afterwards. What comes back is plain text that
is checked (length, no contact detail or link, placeholders kept, no new number,
time word, promise word or invented name). The checks are a safety net, not a
full check; staff read every word. On timeout, error, missing SDK, empty or
rejected output, or the monthly limit, the standard template is stored and the
attempt is logged in `ai_call_logs` as `reply_draft` with a non-success status.
A model draft is a new `pending_review` version labelled "AI suggestion. Check
every word before you use it.", and nothing is emailed. Details, the fallback
table, and what switching on needs are in [REPLY_DRAFTS.md](REPLY_DRAFTS.md).

## Cost, baseline and audit

Deterministic operation (all switches off, the default) makes zero provider calls
and has **zero provider cost**; normal application/database hosting still costs
money. If reply suggestions are switched on, cost per draft is
`(input_tokens / 1000) x input price + (output_tokens / 1000) x output price`,
with token counts read from `ai_call_logs`. The prices are **needs confirmation**
(look them up for the chosen model and region). No paid estimate is asserted
here, and no services were enabled to measure costs.

The checked-in `AI_ACCURACY_REPORT.md` reports rules-only **19/30** correct
across all four fields (63.3%); Bedrock was **not run**. That fixture baseline
is not provider accuracy or a measurement of these draft workflows.

Reply events: `AI_DRAFT_REPLY_GENERATED/EDITED/APPROVED/DISCARDED`; the generate
event also records whether the text began as `model` or `template`, and the AI
status if the model was asked. Other events:
`DONOR_UPDATE_GENERATED/EDITED/REGENERATED/APPROVED/MANUAL_USE`,
and existing `AI_TRIAGE_OVERRIDE` / `TRIAGE_OVERRIDE`.
General audit metadata contains IDs, state/version, categorical changes and
source hash, not draft text, contact details or financial amounts. Private
donor records deliberately retain the source/approval snapshot.

See [verification and remaining work](AI_WORKFLOW_VERIFICATION.md). The team's
AI disclosure is separate; this specification describes in-product behavior.

