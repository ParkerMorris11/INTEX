# Running costs and account ownership

IS 403 `CL-F02`, `CL-E07` · IS 404 `404-01`, `404-30` · Presentation `PRES-15`

## TL;DR

- **Launch (the site as it runs today): about $68 a month** at Sydney (`ap-southeast-2`) list prices. AWS alone is **$63** at list price, so the IS 404 range is **about $63 to $75 a month**.
- **Grow** (2 servers, a standby database, AI on): **about $105 a month**.
- **Today, out of pocket: $0.** AWS course credits cover hosting, and the domain's first year is paid.
- **Recommended budget: $100 a month.** SR&C set no budget (Prof. Madsen, class Slack, Dec 2: "outline the expected costs and explain your projected budget"). $100 covers Launch with about 45% room and matches the AWS budget alert already set at $100.
- **Checked against the real bill:** Sydney + global usage on Dec 2, 2026 was $2.21 for the day (Cost Explorer, usage before credits), about $67 a month, including a one-time restore test.
- The live cost model, with formulas, sources and assumptions, is the Claude Sheet "SR&C Monthly Running Costs" (owner: Liam). This file mirrors it.

## Monthly cost table

Prices checked Dec 3, 2026. "Measured" rows come from the AWS bill for Dec 2, 2026. Rounded to the cent.

| Line | What it is | Price | Launch $/mo | Grow $/mo | Source |
|---|---|---|---:|---:|---|
| Web server (EC2 `t3.micro`) | Runs the site. Grow: 2 servers in 2 zones | $0.0132 / server-hour | 9.64 | 19.27 | [AWS EC2 price list](https://aws.amazon.com/ec2/pricing/on-demand/) (Sydney) |
| Server disk (EBS `gp3`, 8 GB) | Each server's disk | $0.80 / server-month (measured) | 0.80 | 1.60 | AWS bill, Dec 2 |
| Load balancer (ALB) | HTTPS, sends visitors to the server | $0.0252 / hour | 18.40 | 18.40 | AWS bill, Dec 2 ($0.60/day); [ELB pricing](https://aws.amazon.com/elasticloadbalancing/pricing/) |
| Public IPv4 addresses | 3 now (2 ALB, 1 server); 4 with 2 servers | $0.005 / IP-hour | 10.95 | 14.60 | AWS bill, Dec 2 ($0.37/day for 3 IPs) |
| Database (RDS `db.t4g.micro`, single-AZ) | PostgreSQL. Launch only | $0.025 / hour | 18.25 | 0.00 | [RDS PostgreSQL pricing](https://aws.amazon.com/rds/postgresql/pricing/); matches bill |
| Database with standby (RDS Multi-AZ) | Grow only: a copy in a 2nd zone takes over on failure | $0.051 / hour | 0.00 | 37.23 | [RDS PostgreSQL pricing](https://aws.amazon.com/rds/postgresql/pricing/) |
| Database storage + backups (20 GB `gp3`, 7-day backups) | Grow doubles it | $3.30 / month (measured) | 3.30 | 6.60 | AWS bill, Dec 2 ($0.11/day) |
| Secrets Manager | 2 secrets (`srca/app`, RDS master) | $0.40 / secret-month | 0.80 | 0.80 | AWS bill, Dec 2 |
| DNS (Route 53 hosted zone) | Points srca.life at AWS | $0.50 / zone-month | 0.50 | 0.50 | AWS bill, Dec 1 |
| Email (Amazon SES, Essentials plan) | Auto-replies and staff alerts, 1,000 a month | $0.16 / 1,000 emails | 0.16 | 0.16 | [SES pricing](https://aws.amazon.com/ses/pricing/); Essentials is the plan on the bill |
| AI (Amazon Bedrock, `amazon.nova-lite-v1:0`) | Off at launch. Grow: on, 500 calls (the app's cap), ~1,000 tokens in + 150 out each | ~$0.0001 / call | 0.00 | 0.05 | Nova Lite $0.06 in / $0.24 out per 1M tokens; [Bedrock pricing](https://aws.amazon.com/bedrock/pricing/) |
| Logs, photo storage, video CDN (CloudWatch, S3, CloudFront) | Small; mostly free tier | $0.10 / month (measured) | 0.10 | 0.10 | AWS bill, Dec 1–3 |
| Domain `srca.life` (GoDaddy) | First year paid ($1.99). Renews Nov 30, 2027 at $65.99/yr | $5.50 / month | 5.50 | 5.50 | [GoDaddy .life](https://www.godaddy.com/tlds/life-domain); [ICANN lookup](https://lookup.icann.org/en/lookup?name=srca.life) |
| Map tiles (OpenStreetMap) | Free; must follow the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/) | $0 | 0.00 | 0.00 | OSMF |
| Code hosting (GitHub, public repo) | Free | $0 | 0.00 | 0.00 | GitHub free plan |
| Fonts (Google Fonts) | League Spartan, Montserrat | $0 | 0.00 | 0.00 | Free web fonts |
| Online giving (Stripe) | Demo in test mode. If turned on: 2.9% + 30¢ per gift, +1.5% for international cards; no monthly fee | $0 | 0.00 | 0.00 | [Stripe pricing](https://stripe.com/pricing) |
| **Total** | | | **68.39** | **104.81** | |
| **AWS only** | Total minus the domain | | **62.89** | **99.31** | |

## Assumptions

1. Region: Sydney (`ap-southeast-2`), the closest AWS region to the Solomon Islands.
2. On-demand list prices; no free tier, reserved instances or savings plans (a 1-year plan would cut the server and database lines).
3. 730 hours a month; every service runs all the time.
4. Low traffic: load balancer under 1 capacity unit (the bill shows $0.00) and data out under 100 GB a month (free).
5. Launch = the setup running today: 1 `t3.micro`, 1 ALB across 2 zones, single-AZ `db.t4g.micro` with 20 GB, **no NAT Gateway** (saves about $40+ a month).
6. Grow = 2 servers (one per zone), a Multi-AZ database, and AI on at the 500-call monthly cap.
7. Email: 1,000 a month (auto-replies plus staff alerts).
8. The IS 404 range ($63 to $75) runs from today's list price up to more traffic, a few database snapshots and deploys (immutable deploys add a second `t3.micro` for about 10 minutes, under $0.01 each).
9. Left out: a separate IS 404 lab environment ("Cougar Calc") in US East in the same AWS account, about $36 a month. It is not part of SR&C's site.
10. Stripe's nonprofit discount needs nonprofit status Stripe accepts (for example US 501(c)(3)). SR&C is a Solomon Islands charitable trust, so plan on the standard rate.
11. The domain is cheaper elsewhere: other registrars renew `.life` for about $34 to $40 a year. Moving it before Nov 30, 2027 roughly halves that line.

Cost tradeoffs already made: single-AZ database saves about $19 a month; one server minimum saves about $14 (EC2, disk, 1 IP); no NAT Gateway saves about $40+. Billing alert: AWS Budget `aws-course-cost-budget`, $100 a month.

## Account ownership

The brief requires SR&C to own all accounts and domains. Do not paste passwords or account numbers here.

| Item | Owner today | After handoff (recommended) | What has to happen |
|---|---|---|---|
| AWS account (hosting, database, email, DNS) | Spencer Warren's AWS account, paid by course credits | A new AWS account owned by SR&C, MFA on its root login, $100 budget alert | Rebuild in SR&C's account from this repo and `app/infra/cloudformation/srca-vpc.yaml`, restore a database snapshot, then shut it down in Spencer's account |
| Domain `srca.life` | Parker Morris's GoDaddy account, registered Nov 30, 2026 ($1.99 first year); renews Nov 30, 2027 at $65.99/yr | SR&C's own registrar account | Move it to an SR&C GoDaddy account, or transfer it to a cheaper registrar once the 60-day new-domain lock ends |
| Code repository | GitHub, Parker Morris's account (`ParkerMorris11/INTEX`), public | An SR&C GitHub organization | Transfer the repository in GitHub settings |
| Email sender (`no-reply@srca.life`) | Amazon SES in the AWS account above, Essentials plan, still in the sandbox | Moves with SR&C's AWS account | Verify `srca.life` in SR&C's account and request SES production access ([`SES_SETUP.md`](SES_SETUP.md)) |
| Online giving (Stripe) | Demo in test mode; no real money | SR&C's own Stripe account, only after legal and banking advice | SR&C creates its own account; nothing to transfer |
| Brand files and logo | `docs/branding/brand-kit-v2/` | SR&C owns all rights | Hand over the files with the code |
| Staff admin logins | Seeded team and grader accounts in the app | SR&C staff accounts with MFA only | An SR&C admin adds staff users and deletes the team and grader accounts |

At the end of INTEX: delete the two manual RDS snapshots taken before migrations 012 and 013, and decide with SR&C whether to keep the stack running.
