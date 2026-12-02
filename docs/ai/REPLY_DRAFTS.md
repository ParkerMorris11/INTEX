# Reply drafts (Plan 07.1, CL-E03, CL-E05)

Open an inquiry and choose **Open saved reply draft and approval**. Generate a
local template, edit, save, then approve the saved version for manual use.
Select and copy the approved text into your own email. No draft action sends
email or adds an outbox job. The old template box stays available.

Every generation, material save and discard increments the version and clears
approval. Approval records staff ID, time and version. A stale form gets a
conflict; copy your edit elsewhere and reload. Invalid edits stay in the form.
No-op saves preserve approval. Discard clears the text. Generation uses the
type-specific `first_reply_*` template, the general template, or built-in text.
It uses only the contact's first name, inquiry category and staff display name.
No network or model call is involved, even if the AI switch is on.

The legacy database status `approved_sent` means **approved for manual use**
in this workflow. It never means sent. Existing records in that status lose
approval during migration 020. Actual email status remains in the CRM/outbox.
CRM edit rules apply; Viewers and field-only users cannot use this workflow.
Arbitrary edits by staff with financial access mark the draft financial. Other
staff cannot open or mutate it. Regenerating replaces that text with a template.

Audit events: `AI_DRAFT_REPLY_GENERATED`, `AI_DRAFT_REPLY_EDITED`,
`AI_DRAFT_REPLY_APPROVED`, `AI_DRAFT_REPLY_DISCARDED`. Metadata contains only
state and version, never draft or contact text. Migration 020 adds approval
metadata without changing field-app contracts or provider settings.
