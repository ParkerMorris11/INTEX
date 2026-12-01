# IS 404 AWS evidence — srca-prod (sanitized)

Baseline checked **2026-12-01 11:42 MST (America/Denver)**, read-only, AWS profile `srca`, region `ap-southeast-2`, account `<ACCOUNT_ID>`. Post-deploy and hardening updates verified **2026-12-01 14:03 MST** (see `post-deploy-hardening.txt`).
No secret values, environment property values, connection strings, account IDs, or cookies are recorded here.

| File | What it shows |
|---|---|
| `eb-environment.txt` | Baseline EB status/health, platform, CNAME, instances, ASG, IMDS/SSH |
| `eb-health.txt` | Baseline enhanced health summary |
| `eb-env-var-names.txt` | Baseline env property NAMES only (note: `DB_SECRET_ARN` later removed in S1) |
| `eb-instance-role.txt` | Instance role, policy names, master-secret `implicitDeny` (WorkerTier/Docker later detached in S2) |
| `lb-listeners.txt` | ALB, 443 HTTPS + ACM cert (`srca.life`, `www`), 80 -> 301 HTTPS, 2 AZs |
| `rds-srca-db.txt` | Postgres 16.13, private, encrypted, 7-day backups, deletion protection, single-AZ |
| `rds-sg-ingress.txt` | 5432 only from `AppSg` (**stale since 14:40 MST**: live source is now the EB SG, see `prod-verify-2026-12-01-1635.md`) |
| `vpc-subnets.txt` | VPC 10.20.0.0/16, 2 public + 2 private subnets in 2 AZs, IGW, no NAT |
| `cloudwatch-errors-last-2h.txt` | 7 EB log groups (7-day retention), 0 errors/5xx |
| `cfn-stack.txt` | CloudFormation `srca-network`: `CREATE_COMPLETE` 2026-11-30, outputs |
| `cfn-drift.txt` | Drift detection 2026-12-01 12:08: `IN_SYNC`, 13/13 supported resources in sync (**stale since the 14:40 MST DbSg change**, see `prod-verify-2026-12-01-1635.md`) |
| `post-deploy-hardening.txt` | Post-deploy verification (13:45 Immutable deploy, S1 `/health` + `DB_SECRET_ARN` removed, S2 IAM detach) |
| `prod-verify-2026-12-01-1635.md` | 16:35 MST re-check of then-live `srca-1723c91` (before the 16:47 `6fc6643` deploy): public site, TLS, headers, EB, RDS, SG chain (DbSg drift), and the `architecture-overview.png` labels vs live |
