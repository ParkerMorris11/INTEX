# 12 · IS 404 handoff PDF: assemble evidence, no secrets, no overclaims

**Goal:** Turn `docs/is404/IS404_HANDOFF_DRAFT.md` plus live AWS evidence into the one IS 404 handoff PDF. This plan never changes AWS or deploys — a separate worker owns deploy; humans capture evidence read-only after that worker reports the site healthy.

**Serves:** IS 404 · Presentation
**Rubric lines:** 404-1 custom VPC multi-AZ (15) · 404-2 region + AZ justification (5, verbal-only) · 404-3 EB load-balanced 2+ AZs + saved config text (15) · 404-4 custom DNS + HTTPS + HTTP→HTTPS redirect (12) · 404-5 RDS PostgreSQL + Secrets Manager via EB env properties (15) · 404-6 least privilege + DB roles/grants (10) · 404-7 merged GitHub PR `feature → main` (5) · 404-8 handoff docs: trust statement, security/reliability/scalability, labeled diagram, traffic flow, health/troubleshooting (15) · 404-9 monthly cost range + assumptions (8) · 404-EC CloudFormation VPC template (+1) · P-4 handoff: architecture, data flow, extensibility (15) · P-5 accounts, monthly costs, honest finished vs. unfinished (10)

**Type:** Evidence capture + document assembly (human-driven, read-only on AWS), about 4–5 hours · **Suggested owner:** Parker (PDF, diagram, upload) + Spencer (AWS console/CloudShell captures, Pricing Calculator)
**Timing:** Evidence captured **Wed 6:00 PM MT** once live · Draft **Wed 9:00 PM MT** · Final PDF + checks **Thu 6:00 PM MT** · Submitted **Thu 9:00 PM MT** (hard deadline Thu Dec 3, 11:59 PM MT).

---

## Why it matters
- IS 404 is 20% of the INTEX grade, and the single handoff PDF carries every required proof artifact (`404-16`–`404-31`).
- Faculty inspect the PDF and probe `https://srca.life` overnight Thursday, then ask team-specific questions Friday (`docs/rubric/R4_is404.md`). One leaked password, cropped RDS column, or overclaim (like "Multi-AZ RDS") costs immediate points.
- The architecture diagram and cost range also anchor Presentation criteria `P-4` and `P-5`.

## Current state (verified)
- `docs/is404/IS404_HANDOFF_DRAFT.md` (133 lines): has §§1–8, evidence slots A–D, accepted-risk note in §6 (EC2 instance role can read `DB_SECRET_ARN` for predeploy bootstrap; needs Parker sign-off), and a rough `$55–$100/month` cost range. **Known stale items to fix:** header/table still says PR #1 is open; line 18 says RDS `srca-db` is available while line 44 says `RDS not created`; line 97 says `t3.micro` while line 106 says `t3.small`; §4 has a diagram placeholder; §8 slots A–D are empty.
- `docs/AWS_STATUS_AND_NEXT_STEPS.md`: Mon Nov 30 CloudShell check confirms region `ap-southeast-2` (Sydney), CloudFormation stack `srca-network` (`CREATE_COMPLETE`), VPC `srca-vpc` (`vpc-077ce199d817f3709`, `10.20.0.0/16`, non-overlapping `10.10.0.0/16`), 2 AZs (`2a`/`2b`), public subnets `srca-public-a`/`b`, DB subnets `srca-db-a`/`b`, no NAT Gateway, and Route 53 hosted zone `srca.life`. Stale on ACM/RDS/EB status and says `min 2 instances`.
- `app/.ebextensions/01_node.config`: `EnvironmentType: LoadBalanced`, `LoadBalancerType: application`, `MinSize: 1` / `MaxSize: 1` (brief allows min 1; confirm live `Min`/`Max` — e.g., 1/1 or 1/2 — in Saved Config), `/health` check, `DeregistrationDelay: 20`, CloudWatch 7-day logs, and port 80 → 443 HTTP `301` redirect.
- `app/src/app.js` (lines 112–127) and `app/README.md`: `/health` returns `200` (`db.status: up`) when DB answers within 2 s, and `503` (`db.status: down`, no host/error text) when down.
- `app/src/db/bootstrap.js`, `app/BUILD_STATUS.md`, and `docs/is402/roles_grants.sql`: runtime app connects as least-privilege `srca_app` via `APP_SECRET_ARN`; `DB_SECRET_ARN` (RDS master) is used only by predeploy `npm run db:bootstrap` and stripped from app env at boot. RDS is **Single-AZ** — must NOT claim Multi-AZ.
- `app/infra/cloudformation/srca-vpc.yaml` (224 lines): defines the foundational VPC stack, but resource names drift from live `srca-network` (`srca-private-a`/`b` and `srca-alb-sg`/`web-sg`/`db-sg` vs. live `srca-db-a`/`b` and `srca-network-AlbSg`/`AppSg`/`DbSg`).
- **PR #1 is already merged:** `feature/app-scaffold → main` landed as commit `67c656c` on `origin/main` (`https://github.com/ParkerMorris11/INTEX/pull/1`).
- `docs/rubric/R4_is404.md` and `docs/STRATEGY.md` (§3 risk 11, §4.1, §4.3, §5 step 3): list the exact required CloudShell commands, security loose ends (rotate shared AWS IAM password + enable MFA first), and the no-teardown rule.

## Files to touch
- `docs/is404/IS404_HANDOFF_DRAFT.md` (update prose, paste read-only evidence into §8A–D, remove truth-pass legend)
- `docs/is404/IS404_Team4-07_Handoff.pdf` (new — exported final PDF for portal upload)
- `docs/is404/evidence/` (optional local staging folder for uncropped RDS screenshot and calculator export; do NOT commit secrets)

## Steps
1. **Security pre-check (human-only AWS step for Spencer/Parker, before console work; no builder thread does this):**
   - Rotate the shared `parker-intex-user` IAM password and turn on MFA (`STRATEGY.md` §3 risk 11).
   - Wait until the separate deploy worker reports `https://srca.life` live and healthy. Do not touch or redeploy AWS from this plan.
2. **Capture live AWS evidence read-only (Spencer drives AWS console/CloudShell; Parker verifies):**
   - **EB Saved Configuration (§8A):** Save and export the full untruncated config of `srca-prod` in `ap-southeast-2`. Scan every line for plaintext passwords or keys before pasting.
   - **CloudShell VPC & subnets (§8B):** Open AWS CloudShell in `ap-southeast-2` and run the two commands verbatim from `docs/rubric/R4_is404.md` (preserve single quotes around JMESPath backticks):
     ```bash
     VPC_ID="vpc-077ce199d817f3709"
     aws ec2 describe-subnets --filters "Name=vpc-id,Values=$VPC_ID" \
       --query "Subnets[*].{Name:Tags[?Key=='Name']|[0].Value,SubnetId:SubnetId,AZ:AvailabilityZone,CIDR:CidrBlock,State:State}" \
       --output table
     aws ec2 describe-vpcs --vpc-ids "$VPC_ID" \
       --query 'Vpcs[0].{VpcId:VpcId,IsDefault:IsDefault,PrimaryIPv4:CidrBlock,AssociatedIPv4CIDRs:CidrBlockAssociationSet[?CidrBlockState.State==`associated`].CidrBlock}' \
       --output json
     ```
   - **RDS Databases table screenshot (§8C):** Zoom out in *Aurora & RDS → Databases* (`ap-southeast-2`) so **DB identifier, Status, Role, Engine, and Region & AZ** are all uncropped and crisp in one PNG.
   - **Live redirect & health checks (human terminal, not agent):**
     - Run `curl -I http://srca.life` and confirm a `301` redirect to `https://srca.life`.
     - Run `curl -s https://srca.life/health` and confirm HTTP `200` JSON with `"db":{"status":"up"}`.
   - **Merged PR visibility check:** Open `https://github.com/ParkerMorris11/INTEX/pull/1` in a signed-out browser. Repo visibility (public vs. private with faculty added) is Parker's decision.
3. **Complete handoff prose and diagram in `docs/is404/IS404_HANDOFF_DRAFT.md` (Parker):**
   - Remove the truth-pass legend and all stale `⏳`/`🔧` tags. Put live `https://srca.life` and the merged PR #1 URL in the header.
   - **Trust statement (§1):** Keep it to 2–4 plain sentences grounded in live controls (no "zero data loss" or "Multi-AZ DB" claims).
   - **Region & AZ justification (§2):** Explain `ap-southeast-2` (Sydney) for Solomon Islands field latency vs. US donors, plus 2 AZs (`ap-southeast-2a`/`2b`) for ALB/subnets and honest Single-AZ RDS.
   - **Security, Reliability, Scalability (§3):** Match every bullet to what is live (actual EB instance type, actual `Min`/`Max`, Single-AZ RDS, restore test result or honest gap).
   - **Architecture diagram (§4):** Embed the **exact same labeled diagram** used on Tuesday's IS 401 FigJam board (Plan 10 / `docs/is404/diagrams/architecture.png`), showing Region, VPC CIDR, 2 AZs, public/private subnets, ALB, EC2, RDS (Single-AZ), Secrets Manager, Route 53, ACM, and no NAT.
   - **Traffic flow (§4) & health/troubleshooting (§5):** Verify the step-by-step client→DB narrative matches live ports and SGs. Format §5 with a health-check + troubleshooting table (`502/503`, `db.status: down`, MFA lockout, CloudWatch logs).
   - **DB roles & grants (§6):** Reconcile with `app/src/db/bootstrap.js` and `docs/is402/roles_grants.sql` (RDS master for bootstrap only; `srca_app` DML-only with `audit_logs` revokes, no `TRUNCATE`, no `schema_migrations`/`srca_ops`; `PUBLIC` create revoked). Record **Parker's sign-off** on the accepted-risk note (instance role reading `DB_SECRET_ARN`) and list IAM tightening (separate VPC bootstrap job) as a post-INTEX follow-up only.
4. **Verify monthly cost range (§7, Spencer + Parker):**
   - Build and save an AWS Pricing Calculator estimate in `ap-southeast-2` covering every live resource (EC2 instance class, ALB, RDS Single-AZ + 20 GB gp3 + 7-day backups, Route 53, Secrets Manager, S3/CloudWatch, no NAT).
   - Replace the draft `$55–$100/month` with the verified low–high range and explicit assumptions (no invented numbers).
5. **CloudFormation extra credit (§8D, Parker + Spencer):**
   - Reference `app/infra/cloudformation/srca-vpc.yaml` and compare it to the live `srca-network` stack (`aws cloudformation get-template`).
   - Reconcile or explicitly document the naming drift, then paste `aws cloudformation validate-template` output.
6. **Export PDF & submit (Parker):**
   - Export Markdown → `docs/is404/IS404_Team4-07_Handoff.pdf` (pandoc or browser Print-to-PDF; clean page breaks, readable monospace blocks).
   - Run the secret scan and overclaim table below before uploading.
   - Upload the PDF to `intex.schuetzler.net` by **Thu 9:00 PM MT**, and submit `https://srca.life` in the portal's separate website URL slot.

## Evidence checks (before export)
- **Secret scan on final PDF text:** Extract text (`pdftotext docs/is404/IS404_Team4-07_Handoff.pdf -`) and grep for secrets:
  ```bash
  pdftotext docs/is404/IS404_Team4-07_Handoff.pdf - | grep -inE "PASSWORD|SECRET|BEGIN PRIVATE KEY|AKIA|postgres://|-----BEGIN"
  ```
  Confirm every match is only an env var name, secret **ARN**, or prose label — never a live password, key, or token.
- **Overclaim check table (complete before upload):**

| Claim in PDF | Must match evidence | Check |
|---|---|---|
| Custom VPC `10.20.0.0/16`, `IsDefault: false`, 2 AZs | CloudShell `describe-vpcs` + `describe-subnets` | [ ] |
| EB LoadBalanced, 2+ AZs, exact `Min`/`Max` + instance type | Untruncated EB Saved Config | [ ] |
| `http://srca.life` redirects to `https://`, valid TLS | `curl -I http://srca.life` + Saved Config | [ ] |
| RDS PostgreSQL 16 **Single-AZ** (not Multi-AZ), private | Uncropped 5-column RDS screenshot | [ ] |
| `srca_app` via `APP_SECRET_ARN`; zero plaintext creds | EB Saved Config + `bootstrap.js` / `roles_grants.sql` | [ ] |
| Merged PR `feature/app-scaffold → main` | Signed-out browser on PR #1 (`67c656c`) | [ ] |
| Architecture diagram matches live stack & IS 401 board | Side-by-side check with Tue FigJam PNG | [ ] |
| Monthly cost range + assumptions | Saved AWS Pricing Calculator estimate | [ ] |
| CloudFormation template valid & matches `srca-network` | `validate-template` output + drift note | [ ] |

## Acceptance criteria
- [ ] `IS404_Team4-07_Handoff.pdf` includes all required items (`404-16`–`404-31`) with zero placeholders, zero `⏳`/`🔧` markers, and zero internal contradictions.
- [ ] Secret scan on extracted PDF text returns zero credentials, keys, or tokens.
- [ ] Overclaim table is 100% checked against live read-only captures; RDS is accurately stated as Single-AZ and EB `Min`/`Max` + instance class match Saved Config.
- [ ] Parker has signed off on the §6 accepted-risk note, and `https://github.com/ParkerMorris11/INTEX/pull/1` opens in a signed-out browser.
- [ ] PDF and live URL (`https://srca.life`) are uploaded to `intex.schuetzler.net` by **Thu 9:00 PM MT**.

## PR slices
Each slice is **one PR into `feature/app-scaffold`** (opened, not merged), on its own branch, one concern, **about 300 changed lines or fewer**, with no unrelated refactors, formatting-only diffs or drive-by cleanup. Rebase on `feature/app-scaffold` before opening. Tests run on the Neon test DB only.

**Slice 1 — Fix stale draft text** · branch `plan12/s1-draft-truth-fixes` · docs ~120 lines
- Goal: Remove contradictions (PR #1 merged, RDS status, instance type, min/max), add the merged PR URL.
- Files: `docs/is404/IS404_HANDOFF_DRAFT.md`
- Tests: Overclaim table rows for prose all ticked.
- Done when: Draft has no internal contradictions.

**Slice 2 — Architecture diagram** · branch `plan12/s2-architecture-diagram` · image + ~20 lines
- Goal: The one labeled diagram shared with plan 10.
- Files: `docs/is404/diagrams/architecture.png`, draft §4
- Tests: Side-by-side with the Tuesday board.
- Done when: Same image in IS 401 and IS 404.

**Slice 3 — Live evidence pasted** · branch `plan12/s3-live-evidence` · docs ~150 lines
- Goal: Saved config, CloudShell output, RDS screenshot, redirect + health proof (captured by humans).
- Files: draft §8A–C, `docs/is404/evidence/`
- Tests: Secret scan on the pasted text.
- Done when: All slots filled, no secrets.

**Slice 4 — Cost range + CloudFormation EC** · branch `plan12/s4-cost-cfn` · docs ~80 lines
- Goal: Calculator-backed range and assumptions; template vs stack note.
- Files: draft §7, §8D
- Tests: Numbers match the saved estimate.
- Done when: No invented numbers.

**Slice 5 — Final PDF** · branch `plan12/s5-final-pdf` · PDF + ~10 lines
- Goal: Export and scan the PDF; record upload.
- Files: `docs/is404/IS404_Team4-07_Handoff.pdf`
- Tests: `pdftotext | grep` secret scan clean; overclaim table complete.
- Done when: Uploaded by Thu 9 PM.

## Risks / conflicts
- **Blocked on deploy:** Live EB Saved Config, `curl -I` redirect, and `/health` JSON cannot be captured until the deploy worker gets our app onto `srca-prod`.
- **Secret leaks in captures:** Raw passwords in EB env properties or console screenshots would leak in the PDF — audit before pasting and scan the exported PDF.
- **Stale draft contradictions:** Leaving old `RDS not created`, `t3.micro` vs `t3.small`, or `PR #1 open` lines undercuts grader trust.
- **Diagram mismatch:** If live EB/RDS settings change after Tuesday's IS 401 FigJam export, update the diagram labels and note the change so IS 401 and IS 404 stay consistent.
- **Unsigned accepted risk:** §6 explicitly needs Parker's sign-off before export.
- **Premature teardown:** Do **not** stop or delete any AWS resource after Thursday submission; keep everything live through Friday Q&A and until faculty confirm grades are posted.

## Out of scope
- Any AWS infrastructure change, provisioning, or deployment (owned by the deploy worker / Spencer separately).
- IAM policy edits (list recommended IAM tightening — separate VPC bootstrap job + removing `DB_SECRET_ARN` from the instance role — as a human post-INTEX follow-up only).
- App code changes, UI polish, or merging PRs (PR #1 is already merged).
