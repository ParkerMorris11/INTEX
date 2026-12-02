# IS 404 AWS evidence — srca-prod (sanitized)

Baseline checked **2026-12-01 11:42 MST (America/Denver)**, read-only, AWS profile `srca`, region `ap-southeast-2`, account `<ACCOUNT_ID>`. Post-deploy and hardening updates verified **2026-12-01 14:03 MST** (see `post-deploy-hardening.txt`).
No secret values, environment property values, connection strings, account IDs, or cookies are recorded here.

| File | What it shows |
|---|---|
| `eb-environment.txt` | Baseline EB status/health, platform, CNAME, instances, ASG, IMDS/SSH |
| `eb-health.txt` | Baseline enhanced health summary |
| `eb-env-var-names.txt` | Baseline env property NAMES only (note: `DB_SECRET_ARN` later removed in S1) |
| `eb-instance-role.txt` | Instance role, policy names, master-secret `implicitDeny` (WorkerTier/Docker later detached in S2; `AmazonSSMManagedInstanceCore` attached 16:41 MST and detached 23:14 MST, see `final-verification-2026-12-01.md` §5) |
| `lb-listeners.txt` | ALB, 443 HTTPS + ACM cert (`srca.life`, `www`), 80 -> 301 HTTPS, 2 AZs |
| `rds-srca-db.txt` | Postgres 16.13, private, encrypted, 7-day backups, deletion protection, single-AZ |
| `rds-sg-ingress.txt` | 5432 only from `AppSg`. Was stale 14:40–23:29 MST (live source was the EB SG); **true again since 23:29 MST**, see `final-verification-2026-12-01.md` §5 |
| `vpc-subnets.txt` | VPC 10.20.0.0/16, 2 public + 2 private subnets in 2 AZs, IGW, no NAT |
| `cloudwatch-errors-last-2h.txt` | 7 EB log groups (7-day retention), 0 errors/5xx |
| `cfn-stack.txt` | CloudFormation `srca-network`: `CREATE_COMPLETE` 2026-11-30, outputs |
| `cfn-drift.txt` | Drift detection 2026-12-01 12:08: `IN_SYNC`, 13/13 supported resources in sync (the 22:59 MST re-run showed `DRIFTED`, `DbSg` `MODIFIED`; after the fix the 23:32 MST re-run is `IN_SYNC` 13/13 again, see `final-verification-2026-12-01.md` §5) |
| `post-deploy-hardening.txt` | Post-deploy verification (13:45 Immutable deploy, S1 `/health` + `DB_SECRET_ARN` removed, S2 IAM detach) |
| `final-verification-2026-12-01.md` | 22:55–23:05 MST check of all 31 IS 404 items: status table, rubric-exact subnet/VPC output, SGs, RDS, IAM, drift re-run (`DRIFTED`, `DbSg` only), proposed AWS changes, Parker-only captures, and §5 the five security fixes applied 23:12–23:35 MST |
| `eb-config-settings-2026-12-01.json` | `describe-configuration-settings` for `srca-prod` at 22:55 MST, every env value `<masked>`, account `<ACCT>` (interim evidence; not the saved-config YAML) |
| `media-cdn-2026-12-02.md` | Dec 2 media host `media.srca.life` (CloudFront + private S3, video only; not in front of the main site): what was created, commands, checks, cost, removal |
| `rds-restore-test-2026-12-02.md` | Dec 2 tested restore (402-22, CL-F05): snapshot restored to a private copy, about 3 to 4 min to Available, row counts vs production as `srca_app`, cleanup verified |
| `prod-verify-2026-12-01-1635.md` | 16:35 MST re-check of then-live `srca-1723c91` (before the 16:47 `6fc6643` deploy): public site, TLS, headers, EB, RDS, SG chain (DbSg drift), and the `architecture-overview.png` labels vs live |
| `budget-alert-2026-12-02.txt` | Dec 2 AWS Budget `aws-course-cost-budget` ($100/mo): budget details, 3 notifications (ACTUAL >85%, ACTUAL >100%, FORECASTED >100%), and 1 masked email subscriber each (`404-01`) |
| `eb-saved-config.yml` | Saved Beanstalk configuration `is404-final` (saved 2026-12-02 11:01 MST, pre-noon-deploy; option settings unchanged by `b344ab7`), account IDs `[redacted]` (`404-17`) |
| `eb-config-settings-2026-12-02.json` | Historical pre-`Immutable` Dec 2 morning `describe-configuration-settings` for `srca-prod` (captured before `DeploymentPolicy=Immutable` and `is404-final`), all env values and account ID `[redacted]` |
| `rds-instances-2026-12-02.txt` | Dec 2 supporting CLI table of all RDS instances in `ap-southeast-2` (`srca-db` only; `404-20` console screenshot embedded in final submission PDF) |
