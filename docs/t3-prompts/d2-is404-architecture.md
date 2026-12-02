# INTEX D2 · Architecture, data flow + IS 404 PDF

You are working on BYU INTEX team 4-07's app for the client SRCA (Solomon Islands nonprofit). Repo: this worktree (GitHub ParkerMorris11/INTEX). Times are Mountain Time (America/Denver). Rubric lines: **404-1…404-9, 404-EC, 401-5, P-4**. Human owner: **Parker (architecture), James (data flow), Spencer (costs)**. Read `docs/COMMAND_CENTER.md`, `app/README.md` and the rubric section before you start.

## Goal
Produce labeled diagrams for **tonight's Tue FigJam (architecture by 8 PM MT, data flow by 8 PM MT)** and the IS 404 PDF, plus a handoff doc that matches what is really deployed.

## Real setup (don't contradict it)
ap-southeast-2 (Sydney). Custom VPC `srca-network` (CloudFormation `app/infra/cloudformation/srca-vpc.yaml`, 2 AZs, no NAT). EB app `srca`, env `srca-prod` (Node.js 22 on AL2023, t3.micro, min 1 / max 2, load-balanced ALB, HTTPS 443 with an ACM cert, HTTP→HTTPS redirect). Instances and the ALB are in public subnets. RDS PostgreSQL 16 `srca-db` is private, with its credentials in Secrets Manager (RDS-managed secret + `srca/app`). Route 53 aliases srca.life and www to the ALB. The app connects as the least-privilege `srca_app`, and `db:bootstrap` runs as an EB predeploy hook. Field PWA: IndexedDB outbox + service worker.

## Files
- `docs/is404/IS404_HANDOFF_DRAFT.md`, `docs/AWS_STATUS_AND_NEXT_STEPS.md`, `app/.ebextensions/`, `app/.platform/`, `app/infra/`
- New: `docs/is404/diagrams/` (architecture and data-flow, `.mmd` or `.svg` source + `.png`), `docs/is404/EVIDENCE_CHECKLIST.md`, `docs/is404/COSTS.md`

## Tasks
1. Architecture diagram: VPC CIDR, both AZs, public/private subnets, ALB, EB instances, RDS, Secrets Manager, ACM, Route 53, security groups (ALB → app → DB ports). Every box labeled. Make it readable on a projector.
2. Data-flow diagram: visitor → ALB → app → RDS → public impact numbers; field phone offline outbox → sync → review queue → approved → public map. Leave a note for James to review.
3. Fix every overclaim in `IS404_HANDOFF_DRAFT.md`. Add trust summary, security / reliability / scalability bullets, traffic flow, health check + troubleshooting, and every DB role and grant.
4. `EVIDENCE_CHECKLIST.md`: each PDF item with the exact **read-only** AWS CLI command for Parker to run in CloudShell (`describe-subnets`, `describe-vpcs`, saved EB config, `cloudformation validate-template`), with where each screenshot goes. **You do not run AWS commands.**
5. `COSTS.md`: monthly cost range + assumptions (t3.micro × 1–2, ALB, RDS size, storage, Secrets Manager, Route 53, data transfer), for Spencer to check against the pricing calculator.

## Acceptance
- Both diagrams exist as source + PNG, and every service named above appears in the architecture diagram.
- Nothing in the handoff doc claims something that isn't true (cross-check `.ebextensions` and the CloudFormation template).
- Codex reviewed it, and the PR is open.

## How you work (Opus directs)
- You are the **director** for this domain. Plan the work, then hand each build step to a **Neon builder** with T3's `delegate_task` (provider `antigravity`, model `gemini-4-neon`; check `orchestrator_capabilities` and pick its highest thinking level). Run only **one builder at a time** for this domain. Check the builder's work yourself before you accept it.
- Before you open a PR, start an **independent Codex review** (provider `codex`, model `gpt-6.1-sol`, `reasoningEffort=medium`) of your branch against its base. Fix every P0/P1 it finds, or explain in the PR why you didn't.
- Run the tests against the **Neon test database** with `TEST_DATABASE_URL`, as `app/tests/README.md` describes. Never point anything at RDS or production.

## Hard rules
- The stack stays **Node.js + Express + EJS + plain JavaScript**. No TypeScript, no new framework, no build step.
- Work only on your branch `d2/is404-architecture` (T3 made it as a worktree off `feature/app-scaffold`). Commit and push after every working step with a normal `git push`.
- **Never** force-push, merge into `main` or `feature/app-scaffold`, deploy, run AWS commands or change AWS, print secrets or `.env` values, or message teammates or professors.
- Don't touch files owned by another domain unless this prompt lists them. If you need a change there, write it under "Blocked / needs" in your section.
- Don't invent facts about SRCA (people, dates, money, partners). Leave a clearly marked `TODO(owner)` slot instead.
- When the work is done and Codex has reviewed it, open a PR from `d2/is404-architecture` into `feature/app-scaffold`. Don't merge it.

## Keep the command center current
After each commit, update **your own section** `D2` in `docs/COMMAND_CENTER.md`: tick boxes, add a log line (`- Tue 3:40 PM · what landed · sha`, Mountain Time), and update your row in the domains table (status, branch/PR, last update). Don't edit other sections.

## When you finish
Reply with: what's done, the commit SHAs, the PR link, Codex's findings and how you resolved each, and anything a human still has to do.
