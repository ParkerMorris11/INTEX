# CRM follow-ups

Open an inquiry, then choose **Follow-up tasks**. Create a short task, choose
active CRM staff and set a due date. Use the private note for context. Mark
financial tasks as restricted; only staff with financial access can see their
titles, notes, filters or counts. Ordinary Viewer accounts remain read-only.

The sidebar's **My follow-ups** starts with your open tasks. Filter by status,
all visible assignees, or overdue. The dashboard shows the same open and
overdue counts for you. Due dates use **Pacific/Guadalcanal** (Solomon Islands)
and become overdue on the next calendar day. No paid scheduler is needed.

Save a task to edit or reassign it. Complete records the actor and time.
Reopen makes it open again; cancel retains it for reference. Cancellation is
the safe lifecycle action, not literal row deletion. Inquiry deletion cascades
its tasks, while safe audit events remain. No task action sends email or
changes the inquiry's last human response time.

Forms include a version token: reload after another staff member changes a
task. New task forms have an idempotency token, so resubmitting one form does
not create a duplicate. Task text and notes never appear in general audit logs.

Apply migration 015 through the normal migration/upgrade process and reapply
runtime grants with bootstrap. No seed reset is required. The feature uses
the existing CRM view/edit and financial permission contracts.

This extension helps SR&C keep donor and partner next steps visible, with a
named person and deadline, instead of losing them inside a long note list.
It does not replace the separate five-business-day inquiry response flag.

Automated evidence is in `app/tests/follow-ups.test.js`; full check and the
staff keyboard/mobile walkthrough must be recorded in the PR before claiming
verification. No manual or live result is claimed by this guide.
