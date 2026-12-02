# Activity since a given time (read-only report)

**TL;DR**
- One command lists what was added or approved since a time you pick, who did it, and whether each row is original seeded demo data (`SEEDED`) or made later (`NEW`).
- It only reads. It cannot change anything, and Postgres itself refuses a write from it.
- Use it to explain the public numbers after graders or testers have signed in. To take an entry back out, return it on the review screen. Never delete rows by hand.
- Nothing here was run against the live database.

## What it is for

When graders or testers sign in they may create or approve field entries, inquiries or site edits. Approving an entry changes the public totals. Afterwards the team needs to say which rows came from graders or testers, which are the original seeded rows, and why the numbers moved.

## The command

Run it from the `app` folder, with a database connection set up (see the last section):

```
node scripts/activity-since.js --since "2026-12-03T18:00:00-07:00"
```

- `--since` is required. Give a full date and time with a zone, such as `-07:00` or `Z`. A missing or unreadable time stops with a message and a non-zero exit.
- Add `--json` for the same report as JSON.
- `npm run activity:since -- --since "..."` does the same thing.
- Times in the output are UTC.

It shows the database name and host only. It never shows email addresses, phone numbers, inquiry message text or connection passwords. People appear by display name and role. A display name is whatever was typed when the account was made, so an account a grader or tester created may show a real name: do not paste the report anywhere public.

## How to read each section

Every row has a mark. `NEW` means it was not in the original seed. `SEEDED` means it is one of the original demo rows. Rows from before the time are not listed.

1. **Field entries created.** Id, type, time, who recorded it (name and role) and its status now.
2. **Approved or returned.** Each approve or return since the time, who reviewed, and the status now. Taken from the audit log, so an entry approved and later returned shows both steps.
3. **Effect on the public totals.** Adds up the entries that were approved since the time and are still approved: WASH stations, people served by WASH, children in school, widows and single mothers supported. These use the same columns as the public numbers. Read it as: "the totals are N higher because of these entries". Staff is not added up (the public figure is the latest snapshot per project), so only the number of staff entries is shown. The line also shows the public totals right now.
4. **Photos published or withdrawn.** Who published or withdrew a photo, and which entry it belongs to.
5. **Inquiries received.** Type and status only. No names, emails, phone numbers or messages.
6. **Site content published or rolled back.** Which page and section, and who.
7. **User accounts created or changed.** New accounts, plus account changes from the audit log (created, deactivated, roles changed, password reset, MFA set up).
8. **Sign-ins.** Each sign-in recorded since the time, by name and role. `SEEDED` here means a demo account, not that the sign-in was old.

Each section ends with a plain sentence that sums it up. A section may show only the first 200 rows; it says so if it does.

Seeded rows are found by their real markers: the fixed entry ids that start `00000000-0000-4000-8000-`, the five demo sign-in accounts, the three example contacts, and the "(seed)" note on the first site revisions. If you pick a time before 2026-11-24 23:00 UTC, the seeded baseline entries (105 stations, 450 people, 977 children, 65 widows, about 110 staff) will show as approved `SEEDED` rows, and for a time before 2026-11-27 the one seeded returned entry shows too. That is expected.

## The same check in the browser, with no script

Sign in as a Master Admin and open **Governance and audit** at `/admin/governance`. Use the action filter to pick one action at a time, for example:

- `FIELD_ENTRY_APPROVED` and `FIELD_ENTRY_RETURNED`
- `PHOTO_PUBLISHED` and `PHOTO_UNPUBLISHED`
- `CMS_PUBLISHED` and `CMS_ROLLBACK`
- `USER_CREATED`, `ROLE_ASSIGNED`, `ROLE_REMOVED`
- `LOGIN_SUCCESS`

It shows the time, action, who did it and the row it touched. It does not mark seeded rows or add up the totals. The review queue at `/admin/review` shows each entry's status.

## A row you want gone

Return it through the review screen at `/admin/review`: open the entry and return it with a note. A returned entry leaves the public numbers and its photos go private. This is how the totals come back down. Do not delete rows by hand. The audit log keeps the record, and deleting breaks it.

For a site edit, use Roll back on the site editor at `/admin/site`.

## Running it against the live database

This is the honest part. The script needs a database connection, and for the live site only a person with AWS access can provide one. This doc does not give those steps. The connection is set the same way as for the other scripts in `app/scripts`. Nothing here was run against production: it was built and tested only on a local test database with synthetic data. If you run it live, use the read-only login if you have one. The script also asks Postgres for a read-only transaction, so a write would be refused, but that is a second safety, not a reason to use a powerful login.
