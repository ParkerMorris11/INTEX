# Plan 13 — Plain words: 3rd-grade English on staff and field screens

**One-line goal:** Reword the field app and staff screens so a worker with 3rd-grade English can use them, and check the staff screens on a small laptop.
**Serves:** IS 403 | Presentation

## Why

On Tue Dec 1 the Solomon Islands mission leaders told us SR&C's own workers read English at about a 3rd-grade level, lower than the "about 7th grade" in the brief. One worker read "premature" as "immature" and felt insulted. Notes: [`../context/MISSION_PRESIDENT_CALL_2026-12-01.md`](../context/MISSION_PRESIDENT_CALL_2026-12-01.md).
The client asked for "the simpler you can make it, the better". This is the cheapest change that most helps the people who will use the app.

## Rubric lines covered

- `CL-B01` (plain language), `CL-D01` and `CL-D06` (cheap Android, simple field use), `CL-F11` (a staff member can do the job alone), `403-09`/`403-10` (labels, responsive).
- Presentation: proof we talked to people on the ground and changed the product.

## The rules

1. Short, common words. One idea per sentence. Tell the person what to do.
2. If a harder word must stay (it is the real name of something), say what it means right after: "Consent (the person says yes)".
3. Proper English with punctuation. No Pijin interface. One Pijin greeting is fine if SR&C likes it.
4. Do not talk down. Simple is not childish.
5. Error messages say what happened and what to do next.

## Starting word list

Check each against the screen before changing it. Words found in `app/field-app/` on Dec 1.

| Now | Use |
|---|---|
| Sync / Sync now / Syncing | Send / Send now / Sending |
| Synced | Sent |
| Pending | Waiting to send |
| Conflict / Compare versions | Two copies / Look at both |
| Consent | Says yes (keep "consent" once, explained) |
| Guardian | Parent or carer |
| Withdraw consent | Take back the yes |
| Shrinking photo… | Making the photo smaller… |
| School enrollment | Children in school |
| Entry type | What are you recording? |
| Submit | Send |
| Could not get GPS. Type a place name below | We could not find where you are. Type the place name |

## Small PR slices

- **Slice 1 — `13.1` Field app wording (~120 lines)**
  - **Files:** `app/field-app/index.html`, `app/field-app/js/*.js` (text only), `app/field-app/sw.js` (cache version bump).
  - **Wait for:** open field PRs #41–#44 touch the same files. Start from `origin/main` after they merge.
  - **Tests:** existing field tests still pass; no element id, field name or API value changes.
  - **Acceptance:** every label, button, hint and error on `/field` follows the rules; a reading-level check of the visible text is recorded in the PR.

- **Slice 2 — `13.2` Staff screens wording and small-laptop check (~150 lines)**
  - **Files:** `app/src/views/admin/review.ejs`, `dashboard.ejs`, `site.ejs`, `crm*.ejs` (text only).
  - **Tests:** existing admin tests pass; check the review queue, publish and CRM export at 1366×768 (Chromebook size) and note anything that does not fit.
  - **Acceptance:** the three handoff tasks (publish an update, approve a field entry, export the CRM) can be read and done with the simple wording.

- **Slice 3 — `13.3` Word list in the guidelines (docs only)**
  - **Files:** `docs/guidelines/PLAIN_WORDS.md` (the rules and the final word list), a link from `docs/ops/ADMIN_GUIDE.md` when `09.3` writes it.
  - **Acceptance:** the admin guide and field guide use the same words as the screens.

## Decision for Parker

`AGENTS.md` §9 says "~7th-grade reading level for staff/field screens". The call says 3rd grade. This plan follows the call; `AGENTS.md` was not changed. Say if the rule file should be updated.

## Out of scope

Public pages for donors and partners (they stay at the current plain-English level), a Pijin translation, and any change to field names, routes or data.
