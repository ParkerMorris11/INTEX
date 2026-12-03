# SR&C Admin Technical Runbook

**TL;DR:** Run `npm run db:bootstrap` (applies migrations 017, 018, 019 and 022) **before** deploying the code that needs them. The predeploy check refuses a bundle whose migrations are not applied. Email sending stays off unless `EMAIL_DISPATCH_ENABLED=true`.

See also [`EMAIL_RUNBOOK.md`](EMAIL_RUNBOOK.md), [`CRM_CONTACTS_NOTES.md`](CRM_CONTACTS_NOTES.md), [`FOLLOW_UPS.md`](FOLLOW_UPS.md), [`CONSENT_COVERAGE.md`](CONSENT_COVERAGE.md) and [`CRUD_COVERAGE.md`](CRUD_COVERAGE.md).

## 1. Deploy order for the admin stack

1. **Migrations first.** From outside the web instance, as the master/migrator user, run `npm run db:bootstrap` with the new bundle (see `app/README.md`, "Deploy to AWS"). It applies pending migrations in filename order, re-applies the runtime grants for `srca_app`, and keeps `audit_logs` append-only.
2. **Then deploy the code.** The EB predeploy hook (`npm run db:preflight`, as `srca_app`) fails the deploy if any migration in the bundle is not applied or has changed.
3. **Then the field app updates itself.** The service-worker cache is now `srca-field-v5`, so phones load the new photo-consent form on their next online visit.

The current production code keeps working on the migrated schema, so there is no gap between steps 1 and 2. Migrations are never edited after they run; a fix is a new numbered file. `016_hybrid_design_additions.sql` is Spencer's and is live; it is not changed.

## 2. What each migration does to existing rows

| Migration | Adds | Existing rows |
| --- | --- | --- |
| `017_cms_sections_history.sql` | `cms_sections`: draft order and visibility, archive flag, `version_number`; more `cms_revisions` kinds | Each section's draft order/visibility is copied from its live values. `has_unpublished_changes` is rebuilt (it is computed, so no data is lost). Live page text does not change. |
| `018_business_profiles_draft_publish.sql` | `projects_businesses`: a `published_*` copy of every public field, `draft_is_public`, `version_number`; `project_business_revisions`; `public_businesses` view reads only the published copy | Every row that is public today gets a published copy equal to its current values, so the public site shows the same text. Non-public rows get none. Nothing is deleted. |
| `019_stories_and_result_corrections.sql` | `story_editions`, `story_revisions`, `field_entry_corrections` | None: new, empty tables. |
| `022_consent_coverage.sql` | `consent_records`: consent time, method, guardian permission, staff event key; `consent_items`, `consent_item_subjects`, `consent_item_revisions`; new `publishable_media` and `public_map_pins` views and withdrawal trigger | New columns are empty (`guardian_permission` is false). No backfill. Photos and stories with no coverage row keep their old consent rule, so they stay public (grandfather rule in `CONSENT_COVERAGE.md`). The map reads only published project details. |

Each file runs in its own transaction. New columns are nullable or have constant defaults, so existing tables are not rewritten; the one exception is `cms_sections` (a handful of rows), whose computed column is rebuilt. Locks are short.

## 3. Email outbox dispatcher

- Automatic sending runs only when the EB environment property `EMAIL_DISPATCH_ENABLED` is exactly `true`. It is off by default; the postdeploy hook removes the cron job when it is not `true`.
- SES is used only when `SES_FROM_EMAIL` is set. The SES region is `SES_REGION`, or `AWS_REGION` if that is not set. Without `SES_FROM_EMAIL` the app logs the email instead of sending it.
- `APP_BASE_URL` sets the site address used in staff links.
- A job is marked sent only when SES accepts it.

## 4. Outside setup (not done by any code PR)

- Verify the sender identity in SES in the region above.
- Move SES out of the sandbox, or verify each test recipient.
- Add SPF, DKIM and DMARC records for the sending domain.
- Give the instance role only the SES send permission for that identity.
- Send one test email with a human watching the inbox after deploy.
