# Turning real email on (Amazon SES)

IS 403 `CL-F09`

## TL;DR

- **Today email is off.** Inquiry receipts and owner alerts are queued in the `email_outbox` table and are not sent ([work log 2026-12-01](../worklog/2026-12-01.md) item 10; [`BUILD_VS_BUY.md`](BUILD_VS_BUY.md)).
- To turn it on, a person must verify an SR&C sender domain in SES, add DNS records, get out of the SES sandbox, set app settings and enable the dispatcher.
- Nothing here was run. No AWS or DNS setting has been changed or verified. The how-it-works detail is in [`docs/admin/EMAIL_RUNBOOK.md`](../admin/EMAIL_RUNBOOK.md); this file does not repeat it.

## Today's true status

| Fact | Source |
|---|---|
| With no `SES_FROM_EMAIL`, or no SES package, the app logs a masked recipient and subject and sends nothing | `app/src/services/email.js` header comment |
| `SES_FROM_EMAIL` is **not** among the production environment property names | `docs/is404/evidence/eb-env-var-names.txt` |
| Dispatch is off unless `EMAIL_DISPATCH_ENABLED=true` is set; it is not set | `docs/admin/EMAIL_RUNBOOK.md`; same evidence file |
| SES is still in sandbox; SPF, DKIM, DMARC pending | `docs/ops/BUILD_VS_BUY.md` |

## Steps

Pick the sender first. The sender address and domain must be SR&C's. Do not assume a mailbox exists. Owner of the domain's DNS: needs confirmation (see [`COSTS.md`](COSTS.md)).

1. **Verify the domain in SES.** In the AWS console, open Amazon SES in region `ap-southeast-2` (the same region the app uses), then Identities, Create identity, Domain. Turn on Easy DKIM.
2. **Add DNS records** in the DNS host (Route 53 if the hosted zone is used). Use the exact values SES shows. Record types only:

   | Purpose | Type | Name | Value |
   |---|---|---|---|
   | DKIM (3 records, from SES) | CNAME | `<token>._domainkey.<domain>` | `<value from SES>` |
   | SPF | TXT | `<domain>` | `v=spf1 include:<SES include from AWS docs> ~all` (check current AWS docs) |
   | DMARC | TXT | `_dmarc.<domain>` | `v=DMARC1; p=none; rua=<report mailbox>` (start with `none`, tighten later) |

   A custom MAIL FROM domain (MX and SPF TXT) is optional and not required for this setup.
3. **Wait for "Verified"** on the identity. No tokens go in the repo.
4. **Leave the sandbox.** In SES, Account dashboard, Request production access. Say the use: automatic receipts to people who submit the inquiry form and alerts to staff. Until approved, SES only sends to verified recipient addresses.
5. **Give the app permission to send.** The web or worker IAM role needs only the SES send action, limited to the verified identity. Whether the production role already has it: **needs confirmation** (not in `eb-instance-role.txt`).
6. **Set Elastic Beanstalk environment properties** (names only; values are the team's):

   | Name | Meaning |
   |---|---|
   | `SES_FROM_EMAIL` | The approved sender. Setting it switches the app from log-only to SES |
   | `SES_REGION` | Region of the identity; falls back to `AWS_REGION` |
   | `APP_BASE_URL` | HTTPS site origin used in staff links. Already set in production (it is in `eb-env-var-names.txt`); check the value is the live HTTPS origin |
   | `EMAIL_DISPATCH_ENABLED` | `true` installs the one-minute dispatcher; unset or anything else keeps it off |

   **Two cautions before dispatch is ever enabled** (from [`RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`](../is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md), step 8 under Failure handling):
   - The dispatch cron is only toggled by the postdeploy hook. A config-only Elastic Beanstalk environment change does **not** switch it on or off. Plan a deploy (step 7) for it to take effect. The runbook lists a hook fix as a follow-up, not done.
   - Stale pending rows in `email_outbox` must be purged or cancelled first. If they are not, old queued receipts could be sent in one burst when dispatch starts.

   `STAFF_ALERT_EMAIL` is a legacy fallback, not needed for outbox mail. The `@aws-sdk/client-ses` package is already in `app/package.json`.
7. **Deploy** using [`RUNBOOK_BOOTSTRAP_AND_DEPLOY.md`](../is404/RUNBOOK_BOOTSTRAP_AND_DEPLOY.md). Parker's explicit OK is needed first (AGENTS.md).

## Test it

1. Submit one synthetic inquiry on the live form using a mailbox you control (sandbox: it must be verified).
2. Within about a minute, check the receipt and the owner alert arrive. Check the headers show DKIM and SPF pass.
3. In the CRM, open the inquiry and check **Email status and retry** says accepted.
4. Accepted only means SES took the message, not that an inbox got it. Keep redacted evidence privately.

## Results (not yet run)

| Check | Result | Date | Who |
|---|---|---|---|
| Domain verified | not yet run | | |
| DKIM, SPF, DMARC pass | not yet run | | |
| Production access granted | not yet run | | |
| Receipt and alert received | not yet run | | |
