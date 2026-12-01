# SR&C Staff Admin Guide

Plain-English guide for SR&C staff using `/admin`.

## 1. CRM: Contacts, Notes, Owners, and Follow-Ups
- **Open a case:** Go to **CRM** (`/admin/crm`) and click an inquiry.
- **Additional contacts:** Open **Contacts** (`/admin/crm/:id/contacts`) to attach another person, edit their details, update their relationship, or unlink them from this case (unlinking never deletes the person or their other cases).
- **Notes:** Add notes on the case page or edit an existing note. Financial notes are only visible to staff with `crm:view_financials`.
- **Owner:** Select an active eligible staff member and save. Only real owner changes queue an owner alert email.
- **Follow-ups:** Open **Follow-ups** (`/admin/follow-ups`) or the case's **Tasks** (`/admin/crm/:id/tasks`) to create tasks with Pacific/Guadalcanal due dates, assign staff, and mark tasks complete, reopened, or canceled. Completing a task does not log a human reply.

## 2. Email Status and Retry
- Open **Email status** (`/admin/crm/:id/email`) on any case to see whether the automatic submitter receipt and staff owner alert were sent, queued, or failed.
- Click **Retry** on a failed job if needed. Auto-replies do not clear the 5-business-day human-response flag.

## 3. Site Editor: Drafts, Preview, Publish, History, and Restore
- **Page sections (`/admin/site`):** Save changes as a **Draft** (`cms:edit`), check **Preview draft** (private, never live), and click **Publish saved draft** (`cms:publish`) to update the live site. Use **Full history** to inspect any past version and restore it.
- **Businesses & projects (`/admin/businesses`):** Edit name, area, summary, start date, sustainability status/notes, generalized map coordinates, and approved images as a draft. Live `/businesses`, `/businesses/:slug`, and `/map` update only when published. Employment numbers are always calculated automatically from approved field entries.
- **Stories (`/admin/stories`):** Draft and preview stories based on story-type field entries. A story appears publicly on `/our-work/:pillar` only when its editorial draft is published, the source entry is approved, and active website consent is verified.
- **Team & partners (`/admin/team`) and Accountability documents (`/admin/documents`):** Add and edit entries (`cms:edit`); toggle public visibility (`cms:publish`).

## 4. Result Corrections
- Never type replacement impact numbers into CMS text.
- Open **Result corrections** (`/admin/corrections`) to propose a correction on an approved field entry. The prior approved numbers stay live until a reviewer with `field:review_all` approves or returns the correction.

## 5. Consent and Withdrawal
- Open **Consent** (`/admin/consent`) or **Coverage** (`/admin/consent/coverage`) to record who gave consent, when it was given (UTC), whether a minor has guardian permission, and to verify that every identifiable person in a specific photo or story is covered.
- Click **Withdraw** on a consent record to immediately hide all linked photos and stories from public pages, JSON, and `/api/public/media/:id`. Previously downloaded copies cannot be recalled.

## 6. Reference Data, University Board, and Governance
- **Reference data (`/admin/reference-data`):** Update pillar descriptions, support types, and dated currency rates (`roles:manage`).
- **Email templates (`/admin/email-templates`):** Edit automated message wording (`roles:manage`).
- **University board (`/admin/university`):** Manage open student challenges and application statuses (`crm:view_general` + edit).
- **Governance & logs (`/admin/governance`) and Sync conflicts (`/admin/conflicts`):** Inspect audit logs, AI call logs, active trusted devices, and field sync conflicts.
