# RDS restore test, 2026-12-02 (402-22, CL-F05)

IS 402 `402-22` · IS 403 `CL-F05` · IS 404 handoff ("daily automated backups + one restore tested")

## TL;DR

- **Restore proven.** Tonight's manual snapshot of `srca-db` was restored to a new private instance. It reached **Available in about 3 to 4 minutes**. The app login (`srca_app`) read it, read-only, and every table's row count matched production, except for differences that are each explained below.
- **The daily automated backup also restores.** The newest automated snapshot (2026-12-01 15:02 UTC) restored in about the same time. Its data could not be read with today's app password, because that password was set after the snapshot was taken. Details are in "First restore" below.
- **Everything the test created is deleted, and each deletion was checked.** That covers the restored instance, the runner, its disk, and the temporary role, policies and instance profile. No snapshot or automated backup was left behind. Production `srca-db` was never modified and is healthy.

## Authority

Parker Morris (account owner) was given this description of the test: "restores tonight's snapshot to a new private instance, checks the row counts match, records the proof, then deletes the copy. Risk to the live site: none. It never touches the production database. Cost: cents, for about half an hour." He replied: **"restore yes im going to bed now you are in control!"** That reply was relayed to us as sent at about 1:00 AM MST on Wed Dec 2 2026. By this Mac's clock the test started at 00:20 MST, so the reply came before that and the 1:00 AM time is approximate. The approval covers this test only.

## Timeline (MST, America/Denver; this Mac's clock and AWS event times)

| Time | Step |
|---|---|
| Dec 1 23:43 | `srca-db-pre-020-202612012343` manual snapshot taken before migration 020 (not part of this test) |
| 00:19 | Baseline: `https://srca.life/health` 200, `db.status=up`. Production settings recorded (below) |
| 00:20:02 | **First restore** started from the newest automated snapshot `rds:srca-db-2026-12-01-15-02` |
| 00:22:43 | AWS event "Restored from snapshot". Waiter confirmed `available` by 00:24:23 |
| ~00:23 | First runner probe: the copy refused `srca_app` (see below). Production probe worked |
| 00:26:20 → 00:27:46 | First copy deleted (`--skip-final-snapshot --delete-automated-backups`), confirmed `DBInstanceNotFound` |
| 00:28:22 | **Second restore** started from tonight's `srca-db-pre-020-202612012343` (same identifier, still one copy at a time) |
| 00:31:09 | AWS event "Restored from snapshot". Waiter confirmed `available` by 00:32:28 |
| 00:32 → 04:42 | **Pause.** The agent running the test hit a usage limit. The copy sat idle: private, no public access, not changed. The first runner shut itself down after 2 hours as designed (`shutdown -h +120`, terminate on shutdown) |
| 04:42 | Resumed. Leftover check: no runner, no volume. The temporary role and profile still existed (expected). New runner launched |
| ~04:44 | Read-only probe of the copy and production, as `srca_app` (results below) |
| 04:45 | Cleanup finished and verified. Production healthy |

**Measured recovery time:** 2 min 47 s from the restore call to the AWS "Restored from snapshot" event, and at most 4 min 06 s to a confirmed `available` (the waiter checks every 30 s). The first restore took 2 min 41 s and at most 4 min 21 s.

## What was restored

| | Second restore (verified) | First restore |
|---|---|---|
| Snapshot | `srca-db-pre-020-202612012343` (manual, encrypted, 20 GiB) | `rds:srca-db-2026-12-01-15-02` (automated daily, encrypted, 20 GiB) |
| Taken | Dec 1 23:43 MST, before migrations 020 and 021 | Dec 1 08:02 MST, before migrations 012 to 021 |
| Age at restore | about 45 min | about 16 h 20 min |
| Row-level check | Yes, as `srca_app` | No. `srca_app` password at snapshot time differs from today's (below) |

### First restore: why it was not read

The app secret `srca/app` (current version) was created on Dec 1 at 09:46 MST, after the 08:02 automated snapshot. The `srca_app` role's password was set from it later that day (the 012/013 bootstrap). The copy correctly returned `FATAL: password authentication failed for user "srca_app"`. This proves the copy's database engine was up and reachable from the app tier inside the VPC. Following the task rule, nothing was reset on production or on the copy. We did not read the RDS master secret either, because that login is for schema work only. Instead we deleted that copy and restored tonight's snapshot, which Parker's wording ("tonight's snapshot") covered. Only one copy existed at any time.

**For the client:** a restore from an old snapshot has the passwords that were in use on that day. If `srca/app` changed since then, the app cannot log in until the `srca_app` password on the copy is set again. A person can do that with the master login, using `npm run db:bootstrap` (it sets `srca_app` from `srca/app`).

## Settings of the copy vs production

| Setting | Production `srca-db` | Copy `srca-db-restore-test-20261202` |
|---|---|---|
| Engine | postgres 16.13 | postgres 16.13 |
| Class | db.t4g.micro | db.t4g.micro (smallest for PG 16, not larger) |
| Storage | 20 GiB gp3, 3000 IOPS, 125 MiB/s | 20 GiB gp3 |
| Subnet group | `srca-network-dbsubnetgroup-rkr4u3pozcy2` (private subnets) | same |
| VPC security group | `sg-0aea5f6db16840eb8` (5432 only from AppSg `sg-0c927f707bf655a39`) | same, so no new access was opened |
| Parameter / option group | `default.postgres16` / `default:postgres-16` | same (AWS defaults, nothing created) |
| Publicly accessible | false | **false** |
| Storage encrypted | true | **true** |
| Multi-AZ | false | false |
| Backup retention | 7 days, window 14:54–15:24 UTC | **0** (set at restore, so it made no backups) |
| Deletion protection | true | false (throwaway copy) |
| Enhanced monitoring / Performance Insights | off / off | off / off |
| Managed master secret | active | none (none was created) |
| Tags | | `Project=srca`, `Purpose=restore-test`, `DeleteAfter=2026-12-02` |

**No route from the internet:** both subnets in the DB subnet group use route table `rtb-0427afd912040a1c2`, which has only the `10.20.0.0/16 local` route (no internet gateway, no NAT). The security group's only inbound rule is 5432 from AppSg.

## Read-only comparison (as `srca_app`, both databases, same run)

Each connection used TLS with the certificate checked (`sslmode=verify-full`, RDS CA bundle) and `default_transaction_read_only=on`. The connection reported `srca_app | readonly=on | ssl=true` on both. Only counts and maxima were selected. No personal data was selected.

| | Copy (tonight's snapshot) | Production |
|---|---|---|
| PostgreSQL | 16.13 | 16.13 |
| Database size | 12.9 MB | 13.0 MB |
| Migration ledger (`applied_migrations()`) | **16**, last `016_hybrid_design_additions.sql` | **18**, last `021_donor_update_drafts.sql` |
| Public tables `srca_app` can read | 49 (of 50; `schema_migrations` not granted) | 50 (of 51; `schema_migrations` not granted) |

`srca_app` has no grant on `schema_migrations` by design (least privilege). The ledger is read through the `SECURITY DEFINER` function `applied_migrations()` from migration 012.

### Row counts

| Table | Copy | Production | Note |
|---|---:|---:|---|
| accountability_documents | 0 | 0 | match |
| ai_call_logs | 0 | 0 | match |
| ai_settings | 1 | 1 | match |
| application_members | 0 | 0 | match |
| application_scores | 0 | 0 | match |
| audit_logs | 16 | 16 | match |
| cms_revisions | 4 | 4 | match |
| cms_sections | 4 | 4 | match |
| consent_records | 2 | 2 | match |
| contacts | 3 | 3 | match |
| countries | 63 | 63 | match |
| crm_followups | 0 | 0 | match |
| currency_rates | 2 | 2 | match |
| donor_update_drafts | — | 0 | **table not on copy**: created by migration 021, after the snapshot |
| donor_update_figure_sources | 0 | 0 | match |
| donor_update_figures | 0 | 0 | match |
| donor_updates | 0 | 0 | match |
| email_outbox | 0 | 0 | match |
| email_templates | 4 | 4 | match |
| field_entries | 9 | 9 | match |
| field_entry_conflicts | 0 | 0 | match |
| field_entry_photos | 2 | 2 | match |
| field_entry_versions | 10 | 10 | match |
| funding_milestones | 0 | 0 | match |
| inquiries | 4 | 4 | match |
| inquiry_contacts | 0 | 0 | match |
| inquiry_note_revisions | 0 | 0 | match |
| inquiry_notes | 1 | 1 | match |
| inquiry_pillars | 5 | 5 | match |
| inquiry_support_types | 4 | 4 | match |
| locations | 8 | 8 | match |
| media_assets | 2 | 2 | match |
| organizations | 2 | 2 | match |
| permissions | 8 | 8 | match |
| pillars | 3 | 3 | match |
| progress_reports | 0 | 0 | match |
| projects_businesses | 7 | 7 | match |
| role_permissions | 22 | 22 | match |
| roles | 7 | 7 | match |
| rubric_criteria | 5 | 5 | match |
| schema_migrations | not granted | not granted | by design; ledger read via `applied_migrations()` above |
| session | 1668 | 543 | **explained**: login-session store. The live app deletes expired rows every 15 minutes (`pruneSessionInterval`, `app/src/app.js`). The copy was idle, so nothing pruned it. Not business data |
| support_types | 7 | 7 | match |
| team_and_partners | 0 | 0 | match |
| triage_rules | 7 | 7 | match |
| trusted_devices | 4 | 4 | match |
| university_applications | 0 | 0 | match |
| university_challenges | 2 | 2 | match |
| user_roles | 5 | 5 | match |
| user_sessions | 7 | 7 | match |
| users | 5 | 5 | match |

### Integrity probes (max id and newest `created_at`)

| Table | Copy | Production |
|---|---|---|
| field_entries | id 23, 2026-12-02 02:50:58 UTC | id 23, 2026-12-02 02:50:58 UTC |
| inquiries | id 4, 2026-11-30 16:47:30 UTC | id 4, 2026-11-30 16:47:30 UTC |
| audit_logs | id 16, 2026-12-02 02:49:50 UTC | id 16, 2026-12-02 02:49:50 UTC |

### Differences, all explained

1. **Ledger 16 vs 18, and `donor_update_drafts` missing on the copy.** Migrations 020 (adds columns to `inquiries`) and 021 (new table `donor_update_drafts`) ran after the 23:43 snapshot. This is expected.
2. **`session` 1668 vs 543.** Expired login sessions are pruned on the live database only, as explained in the row-count table.
3. **Database size 12.9 vs 13.0 MB.** This follows from 1 and 2.

Every business table matches exactly, and so do the newest ids and timestamps. No differences are left unexplained. Nothing was added to production between the snapshot and the check, so every business count is the same.

## Cleanup (each step verified at 04:45 MST)

| Item | Result |
|---|---|
| Runner `i-00679ae1bd20eb06b` (t3.micro, AppSg, IMDSv2, no key pair, SSM only) | `terminated`. Tagged instances still alive: **0** |
| Runner disk (8 GiB gp3, encrypted, delete-on-termination) | tagged volumes left: **0** |
| First runner `i-0bd9167ec2c4d0a18` | ended itself after 2 h (terminate on shutdown). Already gone by 04:42 |
| Temporary role `srca-temp-restore-test-20261202` | inline policy `restore-test` (read `srca/app` only) deleted, `AmazonSSMManagedInstanceCore` detached, role deleted: `get-role` → `NoSuchEntity` |
| Instance profile `srca-temp-restore-test-20261202` | role removed, profile deleted: `get-instance-profile` → `NoSuchEntity` |
| Restored instance `srca-db-restore-test-20261202` | deleted with `--skip-final-snapshot --delete-automated-backups`: `describe-db-instances` → `DBInstanceNotFound` |
| Snapshots / automated backups left by the test | **0 / 0**. The snapshot list is unchanged (2 automated, 3 manual of `srca-db`). Automated backups: only `srca-db` `active` |
| Parameter groups / secrets created | none: no non-default parameter groups. Only 1 RDS-managed secret, the one production already had |
| Security groups, subnets, other IAM | not changed |
| Local temp files on this Mac | policy file and runner script (they held ARNs) deleted |

**Production after the test:** `srca-db` is `available`, postgres 16.13, db.t4g.micro, 20 GiB, retention 7, not public, deletion protection on, single-AZ, `sg-0aea5f6db16840eb8`, `default.postgres16`, latest restorable time 11:40 UTC. These are the same as the baseline. `https://srca.life/health` → `{"status":"ok", ..., "db":{"status":"up"}}` (HTTP 200).

## Commands (account ID masked as `<ACCT>`; profile `srca`, region `ap-southeast-2`)

```bash
# Baseline (read-only)
aws sts get-caller-identity --query Arn --output text           # arn:aws:iam::<ACCT>:user/parker-intex-user
aws rds describe-db-instances --db-instance-identifier srca-db  # settings table above
aws rds describe-db-snapshots --db-instance-identifier srca-db
curl -s https://srca.life/health

# Restore (second, verified run; the first used --db-snapshot-identifier rds:srca-db-2026-12-01-15-02)
aws rds restore-db-instance-from-db-snapshot \
  --db-instance-identifier srca-db-restore-test-20261202 \
  --db-snapshot-identifier srca-db-pre-020-202612012343 \
  --db-instance-class db.t4g.micro \
  --db-subnet-group-name srca-network-dbsubnetgroup-rkr4u3pozcy2 \
  --vpc-security-group-ids sg-0aea5f6db16840eb8 \
  --no-publicly-accessible --no-multi-az --no-deletion-protection \
  --db-parameter-group-name default.postgres16 \
  --backup-retention-period 0 --no-copy-tags-to-snapshot \
  --tags Key=Project,Value=srca Key=Purpose,Value=restore-test Key=DeleteAfter,Value=2026-12-02
aws rds wait db-instance-available --db-instance-identifier srca-db-restore-test-20261202
aws rds describe-events --source-type db-instance --source-identifier srca-db-restore-test-20261202 --duration 60

# Privacy checks
aws ec2 describe-route-tables --filters Name=association.subnet-id,Values=subnet-06c7bce7599e88797,subnet-01fde570403d3238d
aws ec2 describe-security-groups --group-ids sg-0aea5f6db16840eb8

# Runner (pattern of docs/is404/bootstrap-migrations.sh `runner`)
aws iam create-role --role-name srca-temp-restore-test-20261202 --assume-role-policy-document file://trust.json --max-session-duration 3600 --tags Key=srca-temp,Value=restore-test-20261202
aws iam attach-role-policy --role-name srca-temp-restore-test-20261202 --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore
aws iam put-role-policy --role-name srca-temp-restore-test-20261202 --policy-name restore-test \
  --policy-document '{"Statement":[{"Effect":"Allow","Action":"secretsmanager:GetSecretValue","Resource":"arn:aws:secretsmanager:ap-southeast-2:<ACCT>:secret:srca/app-<suffix>"}]}'
aws iam create-instance-profile --instance-profile-name srca-temp-restore-test-20261202
aws iam add-role-to-instance-profile --instance-profile-name srca-temp-restore-test-20261202 --role-name srca-temp-restore-test-20261202
aws ec2 run-instances --image-id <al2023 latest> --instance-type t3.micro --subnet-id subnet-05768f4f818acdc36 \
  --security-group-ids sg-0c927f707bf655a39 --associate-public-ip-address \
  --iam-instance-profile Name=srca-temp-restore-test-20261202 \
  --metadata-options HttpTokens=required,HttpPutResponseHopLimit=1,HttpEndpoint=enabled \
  --block-device-mappings 'DeviceName=/dev/xvda,Ebs={VolumeSize=8,VolumeType=gp3,Encrypted=true,DeleteOnTermination=true}' \
  --instance-initiated-shutdown-behavior terminate --user-data $'#!/bin/bash\nshutdown -h +120' \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=srca-temp,Value=restore-test-20261202}]' 'ResourceType=volume,Tags=[{Key=srca-temp,Value=restore-test-20261202}]'
aws ssm send-command --instance-ids <runner> --document-name AWS-RunShellScript --parameters file://params.json

# On the runner (the password is read into an env var, never printed; output is counts only)
dnf install -y postgresql16
curl -o /root/rds-ca.pem https://truststore.pki.rds.amazonaws.com/ap-southeast-2/ap-southeast-2-bundle.pem
# export the libpq password variable from `aws secretsmanager get-secret-value --secret-id <srca/app ARN>`
# (JSON key DB_APP_PASSWORD, parsed with python3; never echoed), then:
PGOPTIONS='-c default_transaction_read_only=on' PGSSLMODE=verify-full PGSSLROOTCERT=/root/rds-ca.pem PGUSER=srca_app PGDATABASE=srca \
  psql -h <copy or prod endpoint> -f probe.sql   # version, size, count(*) per public table srca_app can read, max(id)/max(created_at)
psql ... -c "SELECT count(*), max(filename) FROM public.applied_migrations()"

# Cleanup
aws ec2 terminate-instances --instance-ids i-00679ae1bd20eb06b && aws ec2 wait instance-terminated --instance-ids i-00679ae1bd20eb06b
aws rds delete-db-instance --db-instance-identifier srca-db-restore-test-20261202 --skip-final-snapshot --delete-automated-backups
aws iam remove-role-from-instance-profile --instance-profile-name srca-temp-restore-test-20261202 --role-name srca-temp-restore-test-20261202
aws iam delete-instance-profile --instance-profile-name srca-temp-restore-test-20261202
aws iam detach-role-policy --role-name srca-temp-restore-test-20261202 --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore
aws iam delete-role-policy --role-name srca-temp-restore-test-20261202 --policy-name restore-test
aws iam delete-role --role-name srca-temp-restore-test-20261202
aws rds wait db-instance-deleted --db-instance-identifier srca-db-restore-test-20261202
aws ec2 describe-volumes --filters Name=tag:srca-temp,Values=restore-test-20261202          # 0
aws rds describe-db-instance-automated-backups --db-instance-identifier srca-db-restore-test-20261202   # not found
aws rds describe-db-snapshots                                                                   # unchanged list
```

The SQL in `probe.sql` lists the tables from `pg_class` (public schema, `relkind` r/p). For each table `srca_app` may `SELECT`, it runs `count(*)` through `query_to_xml`. It is one statement and does no writes.

## How to restore for real (for SRCA)

Use this if the live database is lost or damaged, or if you need yesterday's data back.

1. **Pick the restore point.** AWS console, region **Asia Pacific (Sydney)**, then RDS, then Databases, then `srca-db`.
   - To recover to a moment (for example "just before the mistake at 2:10 PM"), choose **Actions, Restore to point in time**. This works for any second in the last 7 days.
   - To recover from a whole snapshot, open **Snapshots**, pick the newest one from before the problem, and choose **Actions, Restore snapshot**.
2. **Fill in the form.** Use a new name, for example `srca-db-restored`. Class: db.t4g.micro. Subnet group: `srca-network-dbsubnetgroup-…`. **Public access: No.** Security group: the existing database group (the one `srca-db` uses). Click Restore.
3. **Wait.** In our test it was ready in **about 3 to 4 minutes** for a 20 GiB database. Plan for up to 30 minutes if the database grows.
4. **Check before switching.** Compare a few counts with what you expect: users, inquiries, field entries, and the newest inquiry date. If the snapshot is older than the last password change, the app login will be refused. Ask a developer to run `npm run db:bootstrap` against the copy, which resets the app login from `srca/app`.
5. **Switch the site over.** Elastic Beanstalk, then `srca-prod`, then Configuration, then Environment properties. Set `DB_HOST` to the new database's endpoint and apply. The site restarts in a few minutes. Check that `https://srca.life/health` shows `"db":{"status":"up"}`.
6. **Tidy up.** Turn deletion protection and 7-day backups on for the new database. Delete the old one only once you are sure. Each extra database costs about $1 a day while it runs.
