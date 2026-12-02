# Non-Developer Staff Acceptance Test Script (`CL-F11`)

**Purpose:** Verify that a non-developer SR&C staff member can independently complete the three core admin workflows using only the Admin Guide (`docs/admin/ADMIN_GUIDE.md` in PR #59) with zero developer intervention.  
**Environment:** Isolated test app backed by a disposable test database with synthetic staff accounts and synthetic field/inquiry data. **Do not run against production RDS.**

---

## Pre-Test Setup (Facilitator)
1. Confirm the test app is running with synthetic seed data, including:
   - One **already-synced synthetic pending field entry** (no field app operation required during this test).
   - At least one **synthetic CRM inquiry**.
2. Provide the tester with a test **Master / Super Admin** (or Editor + Reviewer + Financial Viewer) login and TOTP authenticator code, plus the Admin Guide.

---

## Task 1 — Independently Publish a Website Update
1. Sign in at `/login` and complete MFA.
2. Open **Site editor** (`/admin/site`).
3. Edit a draft section (e.g., `home / hero`) and click **Save draft**.
4. Click **Preview draft** and confirm the draft text appears only in the private preview.
5. Return to `/admin/site` and click **Publish saved draft**.
6. Open `/` in a new tab and confirm the published update is visible.
- **Pass criteria:** Tester completes draft → preview → publish without developer help.

## Task 2 — Approve an Already-Synced Entry in the Review Queue
1. Open **Review queue** (`/admin/review`).
2. Locate the synthetic pending field entry.
3. Inspect the numeric values, notes, and any consent status.
4. Click **Approve** (no edits needed).
5. Open `/` or `/our-work/:pillar` and confirm the approved entry is reflected in public totals.
- **Pass criteria:** Entry transitions to `approved` and updates public stats without developer help.

## Task 3 — Export CRM Data with Correct Authorization
1. Open **Inquiries (CRM)** (`/admin/crm`).
2. Filter or inspect an inquiry row, then click **Export CSV** (`/admin/crm/export.csv`).
3. Confirm the downloaded `.csv` opens cleanly with inquiry, contact, and financial columns intact.
4. *(Facilitator / second role check)*: Confirm a **Viewer** or non-financial Editor receives `403` when requesting `/admin/crm/export.csv`.
- **Pass criteria:** Authorized staff downloads CSV; unauthorized role is denied.

---

## Observed Evidence Log

| Date | Tester (Non-Dev Staff) | Task 1 (Publish) | Task 2 (Approve) | Task 3 (CSV Export) | Friction / Notes |
| --- | --- | --- | --- | --- | --- |
| *Pending human run* | *TBD (SR&C / non-dev tester)* | *Pending* | *Pending* | *Pending* | *Script prepared Dec 1, 2026; awaiting real staff walkthrough.* |
