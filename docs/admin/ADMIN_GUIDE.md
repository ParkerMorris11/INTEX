# SR&C Staff Admin Guide

**TL;DR:** Sign in at `/login`, then use `/admin`. Saving a draft never changes the live site. Only someone with publish access makes a change public. Withdrawing consent hides the photo or story at once.

Plain-English guide for SR&C staff. Each screen checks your permission; if a button or sidebar link is missing, your role does not have it. Look for the `?` help buttons and "How to use this page" boxes on key screens for quick reminders.

## 1. CRM: contacts, notes, owners and follow-ups
- **Open a case:** go to **Inquiries** (`/admin/crm`) and click an inquiry. Use the search box, quick views (Overdue, Unassigned, Assigned to me), and filters to narrow the list.
- **More contacts:** open **Contacts** (`/admin/crm/:id/contacts`) to add another person, edit their details or relationship, or unlink them. Unlinking never deletes the person or their other cases.
- **Notes:** add or edit notes on the case page. Financial notes show only to staff with `crm:view_financials`.
- **Owner:** pick an active staff member and save. Only a real owner change queues an owner alert email.
- **Follow-ups:** open **My follow-ups** (`/admin/follow-ups`) or the case's **Tasks** (`/admin/crm/:id/tasks`). Due dates use Solomon Islands time. Completing a task does not count as a reply to the person.

## 2. Email status and retry
- Open **Email status** (`/admin/crm/:id/email`) on a case to see if the automatic receipt and owner alert were sent, queued or failed.
- Click **Retry** on a failed job. Automatic emails do not clear the 5-business-day "needs a human reply" flag.
- Real sending is off until SR&C finishes the email setup (see `ADMIN_RUNBOOK.md`).

## 3. Site editor: drafts, preview, publish, history and restore
Open **Page sections** (`/admin/site`) or pick a Website page directly from the sidebar:
- **Page sections:** **Save draft** (`cms:edit`), check **Preview draft** (private), then **Publish** (`cms:publish`). **History** shows every version; restoring one publishes it again.
- **Businesses & projects** (`/admin/businesses`): edit the name, area, summary, start date, status, notes, a general map location (never a home), an approved photo, the display order and whether it is active. All of this is a draft. The public `/businesses` list, each business page and `/map` keep showing the last published version until someone clicks **Publish**. Staff counts come from approved field entries, never from this form.
- **Stories** (`/admin/stories`): write and preview a story for an approved story entry. It shows on `/our-work/:pillar` only after it is published, its entry is approved, and every person in it has verified consent (section 5).
- **Result corrections** (`/admin/corrections`): see section 4.
- **Team & partners** (`/admin/team`) and **Accountability documents** (`/admin/documents`): add and edit entries (`cms:edit`); making one public needs `cms:publish`.

## 4. Result corrections
- Never type new impact numbers into page text.
- Open **Result corrections** (`/admin/corrections`) to propose a change to an approved field entry. The old approved numbers stay live until a reviewer with `field:review_all` approves the change.

## 5. Consent and withdrawal
- Open **Consent** (`/admin/consent`). For a photo or story, record who gave permission, when (UTC), how, and for what use. For a child, record the guardian and their permission. Then confirm that every person in it is covered.
- New photos and stories from the field app stay private until their consent is confirmed this way.
- Photos and stories that were already public before this feature keep the rule they had (see `CONSENT_COVERAGE.md`, "Grandfather rule").
- **Withdraw** on a consent record hides the linked photos and stories from every public page and from `/api/public/media/:id` at once. Copies people already downloaded cannot be recalled.

## 6. Reference data, university board and governance
- **Reference data** (`/admin/reference-data`): pillar text, support types and dated currency rates (`roles:manage`).
- **Email templates** (`/admin/email-templates`): wording of automatic emails (`roles:manage`).
- **University board** (`/admin/university`): student challenges and application status (`crm:view_general`, plus edit).
- **Governance & audit** (`/admin/governance`) and **Sync conflicts** (`/admin/conflicts`): read the audit log, AI call log, trusted devices and field sync conflicts.
