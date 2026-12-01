# Fixed receipts and owner alerts

IS 403 · CL-C08, CL-C09. Apply migration 014 after the CRM slice and run the
normal bootstrap so the runtime role gets the new table and sequence grants.

Public intake saves independent receipt and selected-owner jobs in its own
transaction. Suspected spam queues neither. Manual staff intake queues only
an owner alert. Saving the same owner queues nothing; reassignment cancels
old unsent alerts and creates one logical event for the new eligible owner.
Unassigning cancels old unsent alerts. Already accepted mail cannot be recalled.

Staff can open **Email status and retry** from an inquiry. Accepted means SES
accepted the message, not that an inbox received it. Development-only is
unsent. Failed jobs show a safe error category. Retries use the original
recipient and fixed wording, require CRM editing rights and CSRF, are audited,
and allow at most one request per job per minute. They never accept a custom
recipient, subject or body. Financial message/note content is not included.

Only SES acceptance sets `auto_reply_sent_at`. Neither automatic email nor
retry changes `last_human_response_at` or clears the five-business-day flag.
No old timestamp is backfilled or claimed to prove previous delivery.
Legacy receipt timestamps are labeled unverified unless an accepted outbox
receipt exists. A contact or owner address correction cancels stale queued
messages rather than sending to the old address or silently changing recipients.
Staff can follow up personally after checking the corrected address.

## Run the bounded dispatcher

Run `node scripts/dispatch-email.js --limit 20` from `app/` with the same
runtime database and app-secret configuration as the web process. Limit is
1–50. It exits after that many claims. There is no timer in each web instance.

For Beanstalk, the checked-in postdeploy hook (`02_email_dispatch.sh`) is
opt-in and gated by `EMAIL_DISPATCH_ENABLED=true` in the EB environment
properties (**default off**). Whenever `EMAIL_DISPATCH_ENABLED` is unset or
anything other than `true`, the hook removes `/etc/cron.d/srca-email-dispatch`
and exits 0 without installing cron. When explicitly enabled, it installs a
one-minute cron entry that runs as the `webapp` user (not `root`), captures the
platform's actual Node path, and writes logs to `/var/log/srca-email-dispatch.log`
owned by `webapp`. The wrapper privately reads EB configuration, excludes the
master-secret ARN, and runs with the existing runtime DB role. No deployment
was performed for this task.

To suspend or roll back automatic dispatch: set `EMAIL_DISPATCH_ENABLED=false`
(or unset it) and redeploy so the hook removes the schedule, or on a host run
`rm -f /etc/cron.d/srca-email-dispatch` (required if rolling back to a bundle
without this hook). Inspect safe metadata in `/var/log/srca-email-dispatch.log`
and inspect/retry jobs through the CRM. Restarting the web process does not
discard pending jobs.
Multiple invocations are safe: PostgreSQL claims rows with `SKIP LOCKED`, UUID
lease tokens and 60-second leases. Inquiry locks serialize sends with owner
changes. SES requests abort after eight seconds. Failed jobs retry with bounded
exponential delays, up to six automatic attempts. Staff may explicitly retry
after inspecting a failure. Development-only jobs need a staff retry after
configuration; they do not continuously flood logs.

A crashed worker's lease can be reclaimed on the next invocation. A timeout
or transaction failure after SES accepted a message can cause a duplicate
retry. This is at-least-once work with an ambiguous-outcome edge case, not an
exactly-once or inbox-delivery guarantee. Do not edit accepted jobs to resend.
Query job metadata privately; never copy recipients or message bodies to logs.

## Live delivery prerequisites — verification pending

No live AWS, DNS or domain setting was changed or verified for this slice.
Before enabling real delivery, SR&C must supply and approve its sender address
on an SR&C-owned domain. Do not assume any particular mailbox exists.

1. Set `SES_FROM_EMAIL` to that approved sender. Set `SES_REGION` (or the
   `AWS_REGION` fallback) to the region where the SES identity is verified.
2. Verify the sender/domain identity in that region. If still in the SES
   sandbox, recipient identities must also be verified; request production
   access before sending to arbitrary submitters.
3. Grant the worker's IAM role only the required SES send operation, scoped
   to the approved identity and sender condition. Keep database access limited
   to the existing runtime role. Store no AWS keys in the repository.
4. Configure SPF, SES DKIM and a reviewed DMARC policy using the actual values
   SES and the domain administrator provide. This guide invents no DNS records.
5. Set `APP_BASE_URL` to the approved HTTPS site origin for staff links.
   `STAFF_ALERT_EMAIL` remains the legacy direct-service fallback; outbox jobs
   always supply the selected owner explicitly and never use it as a substitute.
6. Enable the bounded schedule. Send one synthetic inquiry, verify its receipt
   and owner alert in the actual mailboxes, then record redacted evidence and
   SES message IDs privately. Confirm the human-response timestamp stays empty.

Automated tests inject a transport and send no live email. Console output,
mocked SES success and an accepted job are not evidence of inbox delivery.
