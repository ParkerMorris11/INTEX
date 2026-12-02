# SR&C Staff Handoff Test: Observer Sheet (for the team member watching)

**TL;DR:** Run this on a TEST copy, never the live site. Watch, do not help, write down what you see. The test passes only if the tester finishes all four tasks with no help from a developer. One sign-in cannot do every task, so read "Checked against main" first.

This sheet goes with `TESTER_TASK_SHEET.md` (what the tester holds). It adds to `docs/ops/NON_DEV_ACCEPTANCE_TEST.md`. It does not replace it.

---

## Read this first: what one account cannot do

- **No seeded role other than Master / Super Admin can publish, approve AND export.** The roles that can publish and approve (Field Publisher) get "forbidden" on the CRM export. Export needs the financial-view permission, and only Master / Super Admin has it.
- **Task 4 needs a field account.** A Field Worker account is for `/field` only and gets "forbidden" in `/admin`. So tasks 1-3 and task 4 need at least two sign-ins.
- The existing script (`NON_DEV_ACCEPTANCE_TEST.md`) mentions "Editor + Reviewer + Financial Viewer". There is no seeded role called "Financial Viewer". The financial-view permission is held only by Master / Super Admin.
- See "Checked against main" at the bottom for the two honest options. The owner decides which to use. This sheet does not pick one.

---

## Before the session (setup checklist)

- [ ] The session runs on a **TEST copy** of the app and database. **Never** the live site. Approving an entry changes the public numbers, and publishing changes the public pages.
- [ ] The test copy has made-up data only. No real people, no real donors.
- [ ] There is **one pending field entry** (status "pending") that is a numbers entry (for example a WASH station entry). The demo seed has one. Check it shows in the review queue. Do not use a story entry for this test: a story stays private without consent, so the public numbers will not match what the tester expects.
- [ ] There is **at least one inquiry** in the CRM list.
- [ ] Sign-ins are ready, with the authenticator (MFA) set up and tested **before** the tester arrives. Do not make the tester set up MFA unless you are also testing that.

| Task | Sign-in to give the tester | Seeded role | Notes |
| --- | --- | --- | --- |
| 1. Publish | Staff sign-in | Field Publisher, or Website & Content Admin, or Master / Super Admin | Needs the "publish website content" permission. |
| 2. Approve | Staff sign-in | Field Publisher, Field Reviewer, or Master / Super Admin | Needs the "review and approve all field entries" permission. Website & Content Admin cannot. |
| 3. Export | Staff sign-in | Master / Super Admin only | Needs the "view donor financials and export CSV" permission. Field Publisher gets "forbidden". |
| 4. Save field entry | Field sign-in | Field Worker | Phone or phone-sized window. Sign in at the field sign-in page, not the staff one. |

Pick one plan and write it here before you start (owner decides):

- [ ] Plan A: tester uses **Master / Super Admin** for tasks 1, 2, 3 and a **Field Worker** for task 4.
- [ ] Plan B: tester uses **Field Publisher** for tasks 1 and 2, a **second account (Master / Super Admin)** for task 3, and a **Field Worker** for task 4.
- [ ] Plan C: the owner has **given one role the export permission** before the session. Write which role: ______________

Also have ready: the written guides the tester may use, a stopwatch or phone clock, a pen.

## Rules for the observer

- Do not help. Do not point. Do not say "try the menu".
- If the tester asks a question, write it down and say "Do what you would do on your own."
- If they are stuck for 5 minutes, write it down, then you may move them to the next task. Mark the task "not finished".
- Count a task as "with help" if anyone on the team told them where to click or what to do.
- Note the exact words they say.

---

## During the session

Fill in one table per task.

### Task 1: Publish a small update to the public site

| Item | Notes |
| --- | --- |
| Start time | |
| End time | |
| Finished without help? (Yes / No) | |
| Times help was asked | |
| Mistakes seen | |
| Where they got stuck | |
| Exact words they said | |

### Task 2: Approve one waiting field entry

| Item | Notes |
| --- | --- |
| Start time | |
| End time | |
| Finished without help? (Yes / No) | |
| Times help was asked | |
| Mistakes seen | |
| Where they got stuck | |
| Exact words they said | |

### Task 3: Export the CRM list to a spreadsheet file

| Item | Notes |
| --- | --- |
| Start time | |
| End time | |
| Finished without help? (Yes / No) | |
| Times help was asked | |
| Mistakes seen | |
| Where they got stuck | |
| Exact words they said | |

### Task 4: Save one field entry as a field worker

| Item | Notes |
| --- | --- |
| Start time | |
| End time | |
| Finished without help? (Yes / No) | |
| Times help was asked | |
| Mistakes seen | |
| Where they got stuck | |
| Exact words they said | |

---

## After the session

Ask the tester:

1. What was the hardest part, and why?
2. Was there a word or button you did not understand?
3. What one thing would you change to make this easier for the next new person?

Answers:

1. ______________________________________________
2. ______________________________________________
3. ______________________________________________

## Pass rule

**Pass:** all four tasks finished, each one with no help from a developer or a team member.
**Not pass:** any task finished with help, or not finished. Write down what to fix, fix it, and run the test again with a new tester if time allows.

Result (circle one): PASS   /   NOT PASS

Tasks finished without help: ____ of 4

Friction to fix: ____________________________________________________

Observer name: ______________________   Signature: ______________   Date: ____________

Tester name: ________________________   Date: ____________

---

## Checked against main

Checked in the code on `main` for this sheet. Roles come from the seed file and from `app/tests/staff-alone.test.js`.

| Task | Where it happens | Seeded roles that can do it today | Alone with one account? |
| --- | --- | --- | --- |
| 1. Publish | Site editor `/admin/site`: save a draft, then publish it | Master / Super Admin, Website & Content Admin, Field Publisher (permission: publish website content) | Yes |
| 2. Approve | Review queue `/admin/review`: approve a pending entry | Master / Super Admin, Field Publisher, Field Reviewer (permission: review and approve all field entries) | Yes |
| 3. Export | CRM list `/admin/crm`, then its CSV export | Master / Super Admin only (permission: view donor financials and export CSV) | **Only as Master / Super Admin** |
| 4. Save field entry | Field app `/field` (sign in at `/field/login`): new entry, then save | Field Worker (also Field Reviewer, Field Publisher and Master / Super Admin hold the submit permission) | **No: needs a field sign-in** |

**Tasks one non-admin account cannot do alone**

- No seeded role other than Master / Super Admin can do publish, approve and export together. The role that can publish and approve (Field Publisher) is refused on the export. Export needs the financial-view permission. Only Master / Super Admin has it.
- Field Worker accounts are blocked from `/admin`, so task 4 cannot be done with the same sign-in as tasks 1-3 when that sign-in is a Field Worker.

**Two honest options for the export (the owner decides)**

1. **Second account.** The tester signs in as Master / Super Admin only for task 3 (or for all of tasks 1-3), and uses a Field Worker account for task 4.
2. **Give one role the export permission.** The owner grants the financial-view permission to one role (for example Field Publisher) so one staff account can do tasks 1-3. This is a real change to who can see donor money data, so it is the owner's call and is not part of this sheet.

**Other things found**

- `NON_DEV_ACCEPTANCE_TEST.md` names a "Financial Viewer" role. No role with that name is seeded.
- The "Preview draft" step in that script is not part of the four tasks here, so this sheet does not ask for it.
- The demo seed has two pending entries: a numbers entry and a story. Use the numbers entry for task 2.
- Task 4 creates a new pending entry. If you run task 4 before task 2, the tester may find two waiting entries. Tell the tester only "one waiting entry" if you want a clean count, or run the tasks in order.
