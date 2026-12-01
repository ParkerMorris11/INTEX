# Plan 02 — IS 404 Architecture/Data-Flow Diagrams, Handoff Truth Cleanup & PDF Assembly Kit

**One-line goal:** Produce labeled Architecture and Data Flow diagrams (source + PNG), reconcile contradictions in `IS404_HANDOFF_DRAFT.md`, lint `srca-vpc.yaml`, and prepare the CloudShell evidence checklist and PDF assembly kit without touching AWS.  
**Serves:** IS 404 | IS 401 | Presentation

## Rubric Lines Covered
- **IS 404:** `404-1`–`404-9` (VPC, Region/AZ rationale, Beanstalk, DNS/HTTPS, RDS + Secrets Manager, Least Privilege & DB roles/grants, PR link, Handoff docs, Monthly Cost Range), `404-EC` (+1 pt CloudFormation VPC IaC)
- **IS 401 (overlap):** `401-5` / `401-54`–`55` (System Architecture Diagram & Data Flow Diagram on Tuesday FigJam)
- **Presentation:** `P-4` (`PRES-11`, `PRES-12`, `PRES-15`)

## Why It Matters & Suggested Timing
- **Weight / Demo Value:** The Architecture + Data Flow diagrams are required on **Tuesday's FigJam PNG (due 11:59 PM MT)** and reused in both the **IS 404 Handoff PDF (15 pts)** and **Friday's presentation (15 pts)**. Preparing the prose, diagrams, cost skeleton, and `[PASTE]` slots now lets Parker assemble the final IS 404 PDF in minutes once live AWS captures are ready.
- **Suggested Timing:** **Tue PM** (diagrams by 8:00 PM MT for FigJam), **Wed** (handoff cleanup + evidence checklist + PDF template).

## Current State (Verified on `feat/eb-runtime-config`, merged as PR #9; PR #3 merged; diagram and CFN items updated for merged PRs #14, #21, #26)
- `docs/is404/IS404_HANDOFF_DRAFT.md` (133 lines): Good structure (§1–§8), **but has internal contradictions and missing visuals**:
  - Line 44 says `⏳ RDS not created` while line 18 says RDS `srca-db` is `available` (Tue Dec 1).
  - Line 106 says `t3.small` while §6 line 97 says `t3.micro` (must reconcile against `app/.ebextensions/01_node.config` and live EB).
  - §4 line 62 has `[INSERT LABELED ARCHITECTURE DIAGRAM ...]`; diagram sources and PNGs now exist in `docs/is404/diagrams/` (PR #14) but are not yet embedded here.
  - §8 slots A–D (`[ATTACH SANITIZED SAVED CONFIGURATION]`, CloudShell `describe-subnets`/`describe-vpcs`, uncropped RDS screenshot, `validate-template`) await live AWS capture.
- `docs/AWS_STATUS_AND_NEXT_STEPS.md` (47 lines): Stale Mon Nov 30 snapshot (lists ACM/RDS/EB as `⬜ none` and says `min 2 instances` vs. `MinSize: 1 / MaxSize: 1` in `.ebextensions/01_node.config`).
- `app/infra/cloudformation/srca-vpc.yaml` (135 lines): Defines `10.20.0.0/16`, 2 public + 2 private subnets across 2 AZs, IGW, no NAT, S3 Gateway Endpoint, 3 SGs, `DbSubnetGroup`. **No drift:** since merged PR #21 the file is the deployed `srca-network` template (header: byte-identical to `get-template`, drift detection IN_SYNC on 2026-12-01; subnets `srca-db-a`/`srca-db-b`, SGs `AlbSg`/`AppSg`/`DbSg`).

## Files to Touch
- `docs/is404/diagrams/architecture.mmd` (or `.svg`) + `docs/is404/diagrams/architecture.png` (new)
- `docs/is404/diagrams/data-flow.mmd` (or `.svg`) + `docs/is404/diagrams/data-flow.png` (new)
- `docs/is404/IS404_HANDOFF_DRAFT.md` (fix contradictions, embed diagram links, complete DB roles/grants & troubleshooting text)
- `docs/is404/EVIDENCE_CHECKLIST.md` (new — exact read-only CloudShell commands & screenshot specs for Parker/Spencer)
- `docs/is404/PDF_ASSEMBLY_GUIDE.md` (new — ordered checklist + clean HTML/print-CSS export path for Thursday PDF)
- `docs/AWS_STATUS_AND_NEXT_STEPS.md` (update stale `min 2` / status notes or mark superseded by `IS404_HANDOFF_DRAFT.md`)

## Small PR Slices (≤ 300 changed lines per PR)

- **Slice 1 — Labeled Architecture & Data Flow Diagrams (`~200 lines` diagram source + PNGs)**
  - **Goal:** Deliver projector-readable Architecture and Data Flow diagrams (source + PNG) for Tuesday's IS 401 FigJam PNG and Thursday's IS 404 PDF.
  - **Files:** `docs/is404/diagrams/architecture.svg` (or `.mmd`), `architecture.png`, `data-flow.svg` (or `.mmd`), `data-flow.png`.
  - **Tests:** Visual inspection at 100% zoom confirming Region (`ap-southeast-2`), VPC CIDR (`10.20.0.0/16`), 2 AZs, subnets, ALB, EB, RDS, Secrets Manager, Route 53, ACM, SGs, and no-NAT match live setup.
  - **Acceptance:** Both PNGs + editable sources exist, are legible, and contain zero overclaims.

- **Slice 2 — Handoff Truth Cleanup, CloudShell Evidence Checklist & PDF Assembly Guide (`~240 lines`)**
  - **Goal:** Fix internal contradictions in `IS404_HANDOFF_DRAFT.md`, lint `srca-vpc.yaml`, and give Parker exact read-only CloudShell commands and a PDF assembly guide.
  - **Files:** `docs/is404/IS404_HANDOFF_DRAFT.md`, `docs/is404/EVIDENCE_CHECKLIST.md`, `docs/is404/PDF_ASSEMBLY_GUIDE.md`, `docs/AWS_STATUS_AND_NEXT_STEPS.md`.
  - **Tests:** Parse `app/infra/cloudformation/srca-vpc.yaml` as valid YAML (`cfn-lint` if installed); grep `docs/is404/` to verify zero secrets/plaintext credentials.
  - **Acceptance:** Zero contradictions in `IS404_HANDOFF_DRAFT.md`; every `404-16`–`404-31` PDF requirement has a clear slot or exact CloudShell command.

## Steps
1. Build **System Architecture Diagram** (`docs/is404/diagrams/architecture.svg` + `.png`, projector-readable):
   - Label intended topology first; confirm observed details against sanitized human-supplied evidence and mark unconfirmed labels as pending: AWS Region `ap-southeast-2` (Sydney), Custom VPC `srca-network` (`10.20.0.0/16`, non-overlapping `10.10.0.0/16`), 2 AZs (`ap-southeast-2a`, `ap-southeast-2b`), public subnets (`srca-public-a`/`b`) holding ALB + Elastic Beanstalk Node 22 EC2 (`srca-prod`, `Min 1 / Max 2` or `Max 1` per live config), private subnets (`srca-db-a`/`b`) holding RDS PostgreSQL 16 (`srca-db`, single-AZ, daily backups), no NAT Gateway, IGW, S3 Gateway Endpoint, Route 53 (`srca.life` + `www`), ACM TLS cert (443 + 80→443 redirect), AWS Secrets Manager (`DB_SECRET_ARN` + `APP_SECRET_ARN`), and chained Security Groups (`AlbSg` 80/443 → `AppSg` app port → `DbSg` 5432).
2. Build **Data Flow Diagram** (`docs/is404/diagrams/data-flow.svg` + `.png`):
   - Trace two core flows: (a) Public donor/partner → Route 53 → ALB HTTPS → Express → PostgreSQL (`inquiries`/`contacts` dedupe + rules triage + audit log) → Admin CRM; (b) Field officer phone (offline IndexedDB outbox + photo compression/EXIF strip + consent) → reconnect sync (`POST /api/field/entries`, UUID idempotency, 409 conflict table) → Admin Review Queue → Approve → live SQL queries (`public_impact_stats`, `public_map_pins`) → Public Home & Impact Map. Include a review note for James.
3. Reconcile `docs/is404/IS404_HANDOFF_DRAFT.md`:
   - Fix line 44 contradiction (`RDS not created` vs `available`) and `t3.micro` vs `t3.small` mismatch (verify against `app/.ebextensions/01_node.config` and mark exact live instance type for Parker to confirm).
   - Ensure §6 DB roles & grants list matches `docs/is402/roles_grants.sql` + `app/src/db/bootstrap.js` (`postgres` master, `srca_app` DML-only with `audit_logs`/`TRUNCATE`/`schema_migrations` revokes, plus the accepted-risk note on `DB_SECRET_ARN` stripped at boot).
   - Verify §5 health check matches `app/src/app.js:112-127` (`/health` returns 200 up / 503 down, `Cache-Control: no-store`).
   - Add explicit **AWS Region & AZ Justification** subsection (`ap-southeast-2` Sydney for Solomon Islands latency vs. US donors, 2-AZ ALB/EB subnets, single-AZ RDS honesty).
4. Write `docs/is404/EVIDENCE_CHECKLIST.md` with exact copy-paste **read-only** CloudShell commands for Parker:
   - `aws ec2 describe-subnets` (table) and `aws ec2 describe-vpcs` (JSON, preserving single-quote JMESPath syntax) in `ap-southeast-2`.
   - Beanstalk Saved Configuration capture: redact all secret values and sensitive identifiers before sharing or exporting, and label redactions. If the capture cannot be sanitized, leave the evidence slot pending and ask faculty about a safe submission format.
   - Uncropped RDS Databases console screenshot checklist (all 5 required columns: DB identifier, status, role, engine, Region & AZ).
   - `aws cloudformation get-template --stack-name srca-network` (to reconcile `srca-vpc.yaml` drift) and `aws cloudformation validate-template`.
   - Logged-out browser check for merged GitHub PR (`feature` → `main`).
5. Static-check `app/infra/cloudformation/srca-vpc.yaml` (YAML syntax + `cfn-lint` if installed locally; document the naming drift between repo YAML and live `srca-network` stack so Parker reconciles it before Thursday PDF).
6. Write `docs/is404/PDF_ASSEMBLY_GUIDE.md` mapping every `404-16`–`404-31` PDF requirement to its exact section so Parker can export the final PDF cleanly on Thursday.

## Tests
- Verify both diagram PNGs exist, are non-empty, and open cleanly with legible text at 100% zoom.
- Verify `app/infra/cloudformation/srca-vpc.yaml` parses as valid YAML (e.g., via `node` or `python3 -c` / `cfn-lint` if available).
- Confirm zero secrets or real AWS credentials appear in any `docs/is404/` file.

## Acceptance Criteria
- `architecture.png` and `data-flow.png` (plus editable sources) exist and accurately reflect the real `ap-southeast-2` / `10.20.0.0/16` / no-NAT / Secrets Manager stack.
- `IS404_HANDOFF_DRAFT.md` has zero internal contradictions and zero overclaims (no fake "Multi-AZ DB", no fake "live auto-reply").
- `EVIDENCE_CHECKLIST.md` and `PDF_ASSEMBLY_GUIDE.md` cover 100% of `404-16`–`404-31`.

## Risks & Conflicts
- **Human/AWS-only steps:** Running CloudShell commands, capturing Beanstalk Saved Config, taking the RDS screenshot, deploying `srca-prod`, running AWS Pricing Calculator, validating CloudFormation against AWS, are strictly Parker/Spencer AWS tasks.
- **Drift risk:** If the deploy worker changes EB instance type (`t3.micro` vs `t3.small`) or `MinSize`/`MaxSize`, update `IS404_HANDOFF_DRAFT.md` and the diagram labels before Thursday PDF export.

## Out of Scope
- Running any AWS CLI command, deploying to Elastic Beanstalk, or modifying AWS resources.
- Editing `.ebextensions/` or `.platform/` (owned by the deploy worker; PR #9 is merged, open PR #30 aligns `app/.ebextensions/01_node.config` with live srca-prod).
- Visual/UI polish on the web app.
