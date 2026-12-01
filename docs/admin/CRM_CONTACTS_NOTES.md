# Inquiry contacts and note corrections

IS 403 · CL-C05. This is the first slice of the admin completion handoff.

## Staff workflow

Open an inquiry and choose **Primary and additional contacts**. An inquiry is
the case record in this CRM. Each person has one canonical contact, matched by
their normalized email. Their primary inquiries and secondary links reuse it.

Enter an existing person's email and a relationship, or enter a new email,
name and relationship. Attaching an existing person does not overwrite their
saved details. Expand **Edit shared contact details** to make a correction.
That correction affects every inquiry linked to them. A duplicate email is
refused; no contacts are silently merged.

Use **Save relationship** to change the link's label. Confirm **Unlink** to
remove only that connection. The person and their other cases remain. The
primary person cannot also be a secondary contact. Deleting a primary inquiry
keeps its contact when another inquiry still links to them.

Authors can edit their own nonfinancial notes. Staff with financial access
can also correct other notes. The editor keeps financial notes private.
Corrections preserve the note kind and record an edit time and audit event.
Editing or deleting a logged reply does not change the inquiry's existing
human-response timestamp; this preserves the prior deletion semantics.
Neither action sends mail or records another response.

Owners must be active staff with a CRM permission, matching the dropdown.
Choose **Unassigned** to clear an owner. Invalid IDs are rejected. Saving an
unchanged owner does not create an override event. If an owner, contact or
note has changed since loading the form, reload before submitting again.

## Upgrade and checks

Apply additive migration `013_crm_contacts_notes.sql` with the normal migration
runner, then run bootstrap to reapply runtime grants. Its default privileges
cover the new table and identity sequences. This migration does not rerun the
seed, change IDs, or rewrite applied migrations.

`app/tests/crm-contacts.test.js` exercises persistence, canonical reuse,
unlinking, stale writes, invalid inputs, financial masking, owner eligibility,
anonymous/Viewer/field access, role preview and CSRF through the real app.
Run `TEST_DATABASE_URL=<approved throwaway database> npm run check` in `app/`.

Local npm dependency installation is blocked by DNS/network restrictions.
The branch includes an isolated GitHub Actions check with PostgreSQL 16,
Node 22, no cloud credentials, and no deploy step. Full `npm run check`
passes in CI and against a disposable Neon test branch. No UI, mobile,
Slow 3G or live email result is claimed; the staff walkthrough remains open.

One Codex Sol medium review identified five concurrency issues. The changes
now protect recreated links with unique tokens, share canonical-contact
versions between both editors, lock contacts before orphan checks, lock owner
eligibility memberships, and reject stale note deletions. Regression tests
cover relinking, cross-editor writes, orphan protection and stale deletion.

## Remaining handoff work

This slice does not complete the six-row handoff. Owner email enqueueing and
delivery tracking belong to the following outbox slice. CRUD coverage across
all tables, publishing/history, staff consent coverage and follow-up tasks
still need their implementation slices and verification. No rubric score is
raised by this document.

