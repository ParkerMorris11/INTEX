# SR&C Admin Technical Runbook

Covers installation/upgrades for migrations `013`–`019`, background email dispatch, and external AWS/SES prerequisites. See also [`EMAIL_RUNBOOK.md`](EMAIL_RUNBOOK.md), [`CRM_CONTACTS_NOTES.md`](CRM_CONTACTS_NOTES.md), [`FOLLOW_UPS.md`](FOLLOW_UPS.md), and [`CONSENT_COVERAGE.md`](CONSENT_COVERAGE.md).

## 1. Fresh Install and Upgrade
1. Apply pending migrations in order (`001` through `019`):
   - `016_consent_coverage.sql`: normalized per-item consent coverage (`consent_items`, `consent_item_subjects`, `consent_item_revisions`). **Operational note:** legacy assets without `consent_given_at` or verified coverage stop being publicly eligible until staff review them.
   - `017_cms_sections_history.sql`: optimistic `version_number`, draft order/visibility, archive flag, and full revision snapshots for `cms_sections`.
   - `018_business_profiles_draft_publish.sql`: draft/published snapshot separation and `project_business_revisions` for `projects_businesses`.
   - `019_stories_and_result_corrections.sql`: `story_editions`, `story_revisions`, and `field_entry_corrections`.
2. Run `npm run db:bootstrap` as the master/migrator user so `applyGrants` grants `SELECT, INSERT, UPDATE, DELETE` on all new `public` tables to `srca_app` and preserves `audit_logs` append-only restrictions.

## 2. Email Outbox Dispatcher
- Controlled by `EMAIL_DISPATCH_ENABLED` (`true` to enable cron/postdeploy worker; default off in dev/test).
- Provider selection: `EMAIL_PROVIDER` (`ses` in production, `log` in dev/test).
- Required SES environment variables (names only): `AWS_REGION`, `EMAIL_FROM` (or `SES_FROM_EMAIL`), `EMAIL_REPLY_TO` (optional).
- Log-only/simulated mode explicitly marks jobs as unsent (`auto_reply_sent_at` is only set on real provider acceptance).

## 3. External Live-Configuration Prerequisites (Not Performed in Code PRs)
- Verify sender domain / identity in Amazon SES (`ap-southeast-2` or configured `AWS_REGION`).
- Move SES out of sandbox mode (or verify recipient addresses for testing).
- Configure DNS records for **SPF**, **DKIM**, and **DMARC** on the sending domain.
- Ensure the Elastic Beanstalk instance role has `ses:SendEmail` / `ses:SendRawEmail` permission for the verified identity.
- Verify live inbox delivery with a human-authorized test after deployment.
