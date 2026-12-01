# AWS: what's live and what's left (as of Tue Dec 1, 2026, ~2 PM MT)

> **Snapshot from Mon Nov 30, about 10 PM.** Current AWS state and evidence: [`is404/IS404_PDF.md`](is404/IS404_PDF.md) and [`is404/evidence/`](is404/evidence/).

**TL;DR**
- ✅ **Live:** https://srca.life runs on Elastic Beanstalk `srca-prod` in Sydney (`ap-southeast-2`), Ready/Green on version `srca-30efa09-20261201120737`. HTTPS works and `http://` redirects (301). RDS PostgreSQL is up. Smoke checks pass (`/health`, `/`, `/login`, `/field/`).
- ✅ **Hardened today (Dec 1):** target group health check is `/health` (matcher 200); `DB_SECRET_ARN` is gone from EB; the deploy hook only checks the database as `srca_app` (no master access); two unused managed policies were detached from the instance role.
- ⏳ **Next:** demo accounts, passwords and admin MFA lockdown (queued for **Thu Dec 3 AM**, not run yet). Before deploying a release with new migrations, run `db:bootstrap` outside EB first.

Sources: `~/.srca-work/status/post-deploy-log.md` (Dec 1 hardening log) and the Dec 1 read-only AWS review. No secrets here.

## What exists now
| Thing | Status | Detail |
|---|---|---|
| Route 53 zone `srca.life` | ✅ | Domain resolves; `srca.life` points at the EB load balancer |
| CloudFormation `srca-network` | ✅ | `app/infra/cloudformation/srca-vpc.yaml`; drift `IN_SYNC` on Dec 1. VPC `10.20.0.0/16`, 2 public + 2 DB subnets in 2 AZs, `AlbSg` / `AppSg` / `DbSg`, **no NAT** |
| ACM certificate + HTTPS listener | ✅ | ALB ends TLS; HTTP:80 → 301 to HTTPS |
| RDS PostgreSQL 16 | ✅ | Single-AZ, private DB subnets, reachable only from `AppSg` |
| Secrets Manager | ✅ | One app secret (`APP_SECRET_ARN`) plus the RDS-managed master secret |
| Elastic Beanstalk `srca-prod` | ✅ Ready/Green | One running instance; deployment policy AllAtOnce, so a deploy or restart means a short blip |
| EB environment properties | ✅ | Secret pointer is `APP_SECRET_ARN` only. `DB_SECRET_ARN` removed Dec 1 |
| Health check | ✅ | Target group path `/health`, matcher 200 (was `/` until Dec 1). `/health` checks the database |
| Deploy hook | ✅ | `npm run db:preflight` as `srca_app`: checks the migration ledger via `public.applied_migrations()`. Passed Dec 1 |
| Instance role `aws-elasticbeanstalk-ec2-role` | ✅ | `AWSElasticBeanstalkWebTier` + read of the app secret only. `WorkerTier` and `MulticontainerDocker` detached Dec 1 |
| S3 photo bucket | ⬜ not confirmed | No capture proves it. Without a bucket set `PHOTO_STORAGE=db` |
| SES | ⬜ not confirmed | No capture proves a verified identity |

## Steps left
| # | Step | Done means | When |
|---|---|---|---|
| 1 | Demo accounts, passwords, admin MFA lockdown | Accounts set, admin MFA enforced, smoke passes | Thu Dec 3 AM (queued) |
| 2 | Before the next deploy of `main`: run `npm run db:bootstrap` **outside EB**, as the RDS master | Preflight passes on deploy | Before deploying any release that adds migrations (the live bundle's preflight checked 12 migrations; main adds 013–015) |
| 3 | Merge PR #30 (`infra/align-eb-config`) so `.ebextensions` matches live | PR merged | Waiting on Parker's OK |
| 4 | S3 photo bucket and SES identity, if we keep them in scope | Captures exist | Open |
| 5 | Proof for IS 404: screenshots, backup restore test, budget alert | Evidence in the PDF | Open |

## Watch-outs
- **Region:** everything is in **Sydney `ap-southeast-2`**. The console sometimes opens in another region.
- **No NAT:** web instances sit in public subnets behind `AppSg` (inbound from `AlbSg` only). RDS stays in the DB subnets.
- **Not HA:** one running instance and single-AZ RDS. Two AZs are available, but nothing fails over on its own.
- **Never** give the web instance role access to the RDS master secret. Bootstrap runs elsewhere.
- **Security:** an IAM password was once shared in chat. Confirm separately that it was changed and that MFA is on for `parker-intex-user`; this doc does not prove either.
