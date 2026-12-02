# Running costs and account ownership

IS 403 `CL-F02` · IS 404 `404-01`, `404-30` · Presentation `PRES-15`

## TL;DR

- Steady state is about **$65 to $75 a month** at AWS Sydney list prices. Today's out-of-pocket is **$0.00**, because AWS course credits cover it.
- Every number below is copied from [`docs/is404/IS404_PDF.md`](../is404/IS404_PDF.md) section 6. That PDF source was checked against the live account on 2026-12-01.
- Where [`IS404_HANDOFF_DRAFT.md`](../is404/IS404_HANDOFF_DRAFT.md) section 7 disagrees (it says `$55 to $100`, a `t3.small`, and no ALB public IP line), **this file follows the PDF**. The draft is older and marked out of date in [`docs/README.md`](../README.md).
- Who owns each account is **not evidenced in the repo**. Slots are marked "needs confirmation" below.

## Monthly cost table

Assumptions: Sydney (`ap-southeast-2`), on-demand list prices, 730 hours a month, low traffic.

| Line | What is running | Est. $/month | Assumption |
|---|---|---|---|
| EC2 (Elastic Beanstalk) | 1 x `t3.micro`, Auto Scaling min 1 / max 2 | ~$9.60 | One instance always on |
| EBS | 1 x 8 GB `gp3` root volume | ~$0.80 | |
| Application Load Balancer | 1 internet-facing, 2 zones | ~$20 to $23 | About 1 LCU of traffic |
| Public IPv4 | 3 (2 load balancer, 1 instance) | ~$11.00 | $0.005 per hour each, no idle Elastic IPs |
| RDS PostgreSQL | `db.t4g.micro`, single-AZ, 20 GB `gp3` | ~$23 to $26 | 7-day automated backups, free up to database size |
| RDS manual snapshots | 2 snapshots, 20 GB each | ~$0 to $4 | Taken before migrations 012 and 013; delete after INTEX |
| Secrets Manager | 2 secrets | ~$0.80 | |
| Route 53 | 1 hosted zone | ~$0.50 | |
| CloudWatch Logs and S3 | 7 log groups, 7-day retention | ~$0 to $1.10 | Data transfer under 100 GB |
| NAT Gateway | none, by design | $0.00 | Saves about $40 or more a month |
| **Total** | | **~$65 to $75** | |

Actuals: Nov 2026 usage $18.33 (partial month), credits -$18.33, **$0.00 net** (Cost Explorer, not captured in `docs/is404/evidence/`). Billing alert: AWS Budget `aws-course-cost-budget`, $100 a month.

Not in the table above (not in PDF section 6):

| Line | Status |
|---|---|
| Domain registration (`srca.life`) | The draft says about $12 a year. The PDF does not price it. **Needs confirmation** from the registrar. |
| Email (Amazon SES) | Email is off, so $0 today. Per-email price not checked. See [`SES_SETUP.md`](SES_SETUP.md). **Needs confirmation** before turning it on. |
| AI (Amazon Bedrock) | **$0**. The AI features ship switched off, and the repo states no paid estimate ([`docs/ai/AI_PRODUCT_SPEC.md`](../ai/AI_PRODUCT_SPEC.md) "Cost, baseline and audit"). The default limit is 500 calls a month ([`docs/guidelines/EVALS.md`](../guidelines/EVALS.md)). A dollar figure if switched on: **needs confirmation**. |
| Maps | The repo gives no map cost line. **Needs confirmation.** |

Cost tradeoffs (PDF section 6): single-AZ database saves about $23 a month; one instance saves about $13; no NAT saves about $40. Immutable deploys add a second `t3.micro` for about 10 minutes (under $0.01 a deploy).

## Account ownership checklist

The repo records who built things, not who legally owns them. Fill in each slot with a named person or organization. Do not paste passwords or account numbers here.

| Item | What the repo shows | Owner today | Owner after handoff |
|---|---|---|---|
| AWS account (hosting, billing) | Course account; charges covered by AWS course credits; team is responsible for charges (`404-01`) | needs confirmation | needs confirmation |
| Domain `srca.life` and DNS | DNS is a Route 53 hosted zone in the AWS account above; registrar not recorded | needs confirmation | needs confirmation |
| Code repository | `github.com/ParkerMorris11/INTEX` (public) | needs confirmation | needs confirmation |
| Brand files (logo, photos, fonts) | Not recorded as a list; photo consent is covered in the field app docs | needs confirmation | needs confirmation |
| Email sender mailbox | No sender is verified yet ([`SES_SETUP.md`](SES_SETUP.md)) | none yet | needs confirmation |
| Staff admin accounts | Seeded in the app database | needs confirmation | needs confirmation |

After handoff: move billing and the root login to an SR&C-owned email, turn on MFA for it, and update the Budget alert recipient. At the end of INTEX, delete the two manual snapshots and decide whether to keep the stack. Both steps are **needs confirmation** with the team.
