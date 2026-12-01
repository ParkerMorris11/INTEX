# AWS: what's built and what's left (checked live, Mon Nov 30 ~10 PM MT)

> **Snapshot from Mon Nov 30, about 10 PM.** Current AWS state and evidence: [`is404/IS404_PDF.md`](is404/IS404_PDF.md) and [`is404/evidence/`](is404/evidence/).

**TL;DR**
- ✅ **Done (Spencer):** `srca.life` DNS is on Route 53 and delegated. CloudFormation stack **`srca-network`** is `CREATE_COMPLETE` in Sydney: VPC `10.20.0.0/16`, 2 public + 2 DB subnets across 2 AZs, ALB/App/DB security groups, **no NAT** (matches our plan, counts toward the +1 IaC credit).
- ⬜ **Not started:** SSL certificate, RDS database, Secrets Manager secret, Elastic Beanstalk app, S3 photo bucket, SES email, DNS records for the site.
- 🎯 **Next 3 in order:** request the ACM certificate (DNS-validated, takes 5–30 min) → create RDS Postgres in the DB subnets → create the Beanstalk environment in the public subnets and deploy `app/`.

How this was checked: read-only AWS CLI commands in CloudShell (ap-southeast-2) as `parker-intex-user` (AdministratorAccess). Nothing was created or changed.

## What exists now
| Thing | Status | Detail |
|---|---|---|
| Route 53 hosted zone `srca.life` | ✅ | Zone `Z0536308IBYS81NOC5A4`; public DNS already answers with the 4 AWS name servers. Only NS + SOA records so far. |
| CloudFormation `srca-network` | ✅ CREATE_COMPLETE | Template = `app/infra/cloudformation/srca-vpc.yaml` (matches deployed); drift `IN_SYNC` on 2026-12-01 |
| VPC `srca-vpc` | ✅ | `vpc-077ce199d817f3709`, 10.20.0.0/16 |
| Public subnets | ✅ | `srca-public-a` 10.20.1.0/24 (2a), `srca-public-b` 10.20.2.0/24 (2b), auto public IP on |
| DB subnets | ✅ | `srca-db-a` 10.20.11.0/24 (2a), `srca-db-b` 10.20.12.0/24 (2b), no public IP |
| Security groups | ✅ | `srca-network-AlbSg`, `srca-network-AppSg`, `srca-network-DbSg` |
| NAT gateway | ✅ none (on purpose) | |
| Default VPC (172.31.0.0/16) | ℹ️ | AWS default; leave it, don't deploy into it |
| ACM certificate | ⬜ | none in ap-southeast-2 |
| RDS | ⬜ | none |
| Secrets Manager | ⬜ | none |
| Elastic Beanstalk | ⬜ | none in Sydney (an old `elasticbeanstalk-us-east-1` bucket exists from October; ignore) |
| S3 photo bucket | ⬜ | none (only the CloudFormation templates bucket) |
| SES | ⬜ | no verified identity |

## Steps left (Spencer owns; Parker can help)
| # | Step | Done means | Notes |
|---|---|---|---|
| 1 | **ACM certificate** for `srca.life` + `www.srca.life` in **ap-southeast-2** | Status `ISSUED` | Choose DNS validation → "Create records in Route 53" button does it in one click |
| 2 | **RDS PostgreSQL 16** | `available` | db.t4g.micro, 20 GB gp3, subnet group = `srca-db-a` + `srca-db-b`, SG = `DbSg`, **Public access: No**, automated backups 7 days, encryption on. Single-AZ is fine for cost. Initial DB name `srca` |
| 3 | **Secrets Manager** | secret exists | Store the DB user/password (or let RDS "Manage master credentials in Secrets Manager" do it) + a long random `SESSION_SECRET` |
| 4 | **S3 bucket** for photos | bucket exists, all public access blocked | e.g. `srca-photos-<random>`; CORS allowing PUT from `https://srca.life` (presigned uploads) |
| 5 | **Elastic Beanstalk** (Node.js 20/22 on Amazon Linux 2023) | env Green | Load balanced, **min 2 instances** across the 2 public subnets (2 AZs), ALB SG = `AlbSg`, instance SG = `AppSg`, instance role can read the secret + put/get the S3 bucket |
| 6 | **Env properties** on Beanstalk | app boots | `APP_SECRET_ARN`, `DB_SECRET_ARN` (secret ARNs only, no passwords), `DB_HOST`, `DB_NAME`, `DB_PORT`, `NODE_ENV=production`, `S3_BUCKET` (or `PHOTO_STORAGE=db`). Instance role: `secretsmanager:GetSecretValue` on both secrets. Details: `app/README.md` |
| 7 | **Deploy `app/`** | `/health` returns 200 and `npm run smoke` passes | The predeploy hook runs `npm run db:bootstrap` (migrations, `srca_app` role, seed). No manual seed step |
| 8 | **HTTPS listener** on the ALB with the ACM cert; HTTP:80 → redirect to 443 | `http://` redirects | App also redirects via `X-Forwarded-Proto` |
| 9 | **Route 53 records**: `srca.life` and `www` → ALIAS to the Beanstalk load balancer | https://srca.life loads | |
| 10 | **SES**: verify domain `srca.life` (adds DKIM CNAMEs in Route 53), add SPF + DMARC TXT; request production access | auto-reply emails send | Sandbox only sends to verified addresses until approved |
| 11 | **Proof + restore test** | screenshots + one restored snapshot | IS 404 deliverables |

## Watch-outs
- **Region:** everything in **Asia Pacific (Sydney) ap-southeast-2**. The console sometimes opens in us-east-2.
- **No NAT:** instances live in the public subnets (behind the ALB SG), so they can reach npm/S3/SES without a NAT. RDS stays in the DB subnets, reachable only from `AppSg`.
- **Cost:** stop nothing graders need; delete the old us-east-1 EB bucket later if it's unused.
- **Security:** Parker's IAM password was shared in chat. Change it and turn on MFA for `parker-intex-user` (it has AdministratorAccess).
