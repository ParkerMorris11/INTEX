# Reply drafts (Plan 07.1, CL-E03, CL-E05, CL-E06)

TL;DR
- The standard reply draft is a local template. No model is involved.
- An optional second button asks a model to reword that template. It is **off
  by default and off in production**. It has **never been run against a real
  Amazon Bedrock account**; tests use a fake client only.
- A model draft is only a suggestion. A person reads it, edits it and approves
  it. Nothing is ever emailed by this feature.

Open an inquiry and choose **Open saved reply draft and approval**. Generate a
local template (or, when switched on, an AI suggestion), edit, save, then
approve the saved version for manual use.
Select and copy the approved text into your own email. No draft action sends
email or adds an outbox job. The old template box stays available.

Every generation, material save and discard increments the version and clears
approval. Approval records staff ID, time and version. A stale form gets a
conflict; copy your edit elsewhere and reload. Invalid edits stay in the form.
No-op saves preserve approval. Discard clears the text. The plain
**Generate / replace from template** button uses the type-specific
`first_reply_*` template, the general template, or built-in text. It uses only
the contact's first name, inquiry category and staff display name. That button
never makes a network or model call, whatever the AI switches say.

The legacy database status `approved_sent` means **approved for manual use**
in this workflow. It never means sent. Existing records in that status lose
approval during migration 020. Actual email status remains in the CRM/outbox.
CRM edit rules apply; Viewers and field-only users cannot use this workflow.
Arbitrary edits by staff with financial access mark the draft financial. Other
staff cannot open or mutate it. Regenerating replaces that text with a template.

Audit events: `AI_DRAFT_REPLY_GENERATED`, `AI_DRAFT_REPLY_EDITED`,
`AI_DRAFT_REPLY_APPROVED`, `AI_DRAFT_REPLY_DISCARDED`. Metadata contains only
state and version (plus the short AI flags described below), never draft or
contact text. Migration 020 adds approval
metadata without changing field-app contracts or provider settings.

## Optional AI suggestion (off by default)

The button **Suggest wording with AI (replaces the text)** appears only when
both `ai_settings.ai_enabled` and `ai_settings.reply_drafts_enabled` are true.
With either off, the page, the audit metadata and the database are exactly as
described above, and no model call or `ai_call_logs` row is made.

### What is sent

One request per button press. The staff template is chosen the same way as for
plain generation. The text sent is fixed instructions plus this table, and
nothing else.

| Sent to the model | Source |
|---|---|
| Inquiry type (for example `donor`) | `inquiries.inquiry_type`, checked against a fixed list |
| Pillar (for example `education`) or null | `pillars.slug`, checked against a fixed list |
| Support types (for example `one_time_gift`) | `support_types.support_key`, checked against a fixed list |
| The staff reply template, with `{{first_name}}`, `{{staff_name}}` and `{{inquiry_type}}` left unfilled | `email_templates.body_text` or the built-in text |

**Never sent:** the visitor's name, email, phone or address, the message text,
the giving range, message length or link count, the staff member's name, any
ID, or any link. The categories pass through the same final gate as inquiry
sorting (`piiScrubber.sanitizeInquiryForAI`). If the template itself contains
an email address, phone number or link, or is over 4,000 characters, nothing is
sent and the standard template is used. Names are filled into the reply on our
own server after the model has answered. The test
`app/tests/reply-draft-model.test.js` captures the fake client's input and
checks it for the name, email, phone, message and giving range.

Request settings: at most 500 output tokens, temperature 0.2, and a timeout of
`ai_settings.draft_timeout_ms` (default 8 seconds). The model, region and
monthly call limit are the same settings inquiry sorting uses.

### What comes back, and what is checked

Plain text that rewrites the template. Before it is stored it must:

- be 40 to 2,000 characters, with no HTML, markdown or control characters;
- hold no email address, phone number or link;
- keep every placeholder the template uses, and add none;
- add no digit, currency sign, month or weekday, time word (hour, day, week,
  month, year, soon, today), number word (one to twelve, hundred, thousand),
  or promise word (guarantee, refund, tax, match, reimburse, receipt, deduct)
  that the template does not already contain;
- add no capitalised word in the middle of a sentence that the template does
  not contain (a likely invented name or organisation).

These checks are a **safety net, not a full check**. They are a fixed list and
simple patterns. They do not understand meaning, so they can miss an invented
claim about SR&C, and a made-up name at the very start of a sentence is not
caught. Staff must read every word before approving. A rejected answer is never
shown or stored.

### Fallback: the standard template

Every case below stores the standard template (the same text the plain button
gives), records a row in `ai_call_logs` with `workflow_type = 'reply_draft'`
unless noted, and shows staff the note "AI was not available, so this is the
standard template."

| Case | Logged status |
|---|---|
| Timeout | `timeout` |
| The model call throws | `error` |
| Output empty, too short or long, malformed, or failing a check above | `error`, with `output rejected: <reason code>` (never the model's text) |
| SDK or client missing | `fallback_rules` |
| Template blocked before sending (contact detail, link, too long) | `fallback_rules` |
| Monthly call limit reached | `limit_reached` |

A request that would fail anyway (stale form, no access, missing inquiry) makes
no model call and answers exactly as before.

### How a model draft is reviewed

A model draft is stored as a new draft version in `pending_review`, never
approved, with the standard rules: it increments the version, clears approval,
can be edited and saved, and is approved by a person. Approval records staff ID,
time and version, as above. The CRM page shows **AI suggestion. Check every
word before you use it.** until the text is replaced by plain generation or
discarded; saving an edit keeps the label.

The label is read from the audit log, not from a column on `inquiries`: the
latest `AI_DRAFT_REPLY_GENERATED` event carries `source: model` (or
`source: template` and an `ai` status when the model was asked and the template
was used). This avoids a migration, but if audit rows were ever deleted, model
text would lose its label. Nothing here deletes audit rows. The audit metadata
holds only these short flags and the model ID, never draft text.

This feature imports no email code and never adds an `email_outbox` job.

### What switching it on needs (a person and AWS)

None of this has been done, and nothing in this repository does it.

1. **Role permission to invoke the model.** The server's AWS role needs
   permission to call Amazon Bedrock `InvokeModel` for the chosen model.
2. **Model access in the region.** The model in `ai_settings.model_id`
   (default `amazon.nova-lite-v1:0`) must be enabled for the account in the
   region in `ai_settings.aws_region` (default `ap-southeast-2`). Confirm the
   model is offered in that region before relying on it.
3. **A monthly call limit** in `ai_settings.monthly_call_limit` (default 500).
   Reply suggestions share this limit with inquiry sorting. Rows with status
   `success`, `timeout` or `error` count. Rejected answers count, because the
   call was made.
4. **Turn the helper on** with the button on the AI helper settings page
   (`ai_enabled`).
5. **A database change for `reply_drafts_enabled`.** No screen sets it. A
   person with database access runs
   `UPDATE ai_settings SET reply_drafts_enabled = TRUE WHERE id = 1;`
6. **Update the team's AI disclosure** (`docs/AI_DISCLOSURE_DRAFT.md`) to say
   reply drafts can call a model when switched on.

### Cost

Cost is a formula, not an estimate. No call has been made against a real
account, so there are no measured token counts.

```
cost per draft = (input_tokens / 1000) x input_price_per_1k
               + (output_tokens / 1000) x output_price_per_1k
monthly cost   = sum of cost per draft over the month's reply_draft calls
```

`input_tokens` and `output_tokens` are stored on each `ai_call_logs` row. The
two prices depend on the model and region and are **needs confirmation**: read
them from the current AWS Bedrock pricing page for the chosen model. The
monthly call limit caps the number of calls, so it also caps this cost.

### Donor updates

Donor updates are unchanged: they use local rules and SQL facts and never call
a model. See `DONOR_UPDATES.md`.
