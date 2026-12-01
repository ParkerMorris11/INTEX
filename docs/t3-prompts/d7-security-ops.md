# INTEX D7 · Security, email + ops handoff

You are working on BYU INTEX team 4-07's app for the client SRCA (Solomon Islands nonprofit). Repo: this worktree (GitHub ParkerMorris11/INTEX). Times are Mountain Time (America/Denver). Rubric lines: **403-10, 404-6, Collab-03**. Human owner: **Parker, Spencer (backup restore)**. Read `docs/COMMAND_CENTER.md`, `app/README.md` and the rubric section before you start.

## Goal
Cover the ops and security rubric lines with real code, tests and docs. The AWS steps are written down for Parker, never run. Due **Wed 9 PM / Thu noon MT**.

## Tasks
1. `docs/ops/`: threat model (STRIDE-lite), build-vs-buy (CRM / CMS / email), admin guide, runbook (deploy, roll back, rotate secrets, restore), running-cost list.
2. Email: app code for the inquiry auto-reply + owner notification through an SES-compatible sender, off by default. Write `docs/ops/SES_SETUP.md` with SPF, DKIM and DMARC records for srca.life, for Parker to apply.
3. `docs/ops/BACKUP_RESTORE_TEST.md`: steps + evidence slots for Spencer's RDS restore test.
4. `app/tests/hostile.test.js`: bad input, duplicate email, consent withdrawal, viewer edit attempts, SQL injection strings. Fix any real bug it finds, in a small separate commit.
5. Scoped IAM policy JSON (instance profile limited to the two secret ARNs) as a doc, for Parker to apply.

## Acceptance
- The hostile tests pass on Neon. No AWS command is run.
- Codex reviewed it, and the PR is open.

## How you work (Opus directs)
- You are the **director** for this domain. Plan the work, then hand each build step to a **Neon builder** with T3's `delegate_task` (provider `antigravity`, model `gemini-4-neon`; check `orchestrator_capabilities` and pick its highest thinking level). Run only **one builder at a time** for this domain. Check the builder's work yourself before you accept it.
- Before you open a PR, start an **independent Codex review** (provider `codex`, model `gpt-6.1-sol`, `reasoningEffort=medium`) of your branch against its base. Fix every P0/P1 it finds, or explain in the PR why you didn't.
- Run the tests against the **Neon test database** with `TEST_DATABASE_URL`, as `app/tests/README.md` describes. Never point anything at RDS or production.

## Hard rules
- The stack stays **Node.js + Express + EJS + plain JavaScript**. No TypeScript, no new framework, no build step.
- Work only on your branch `d7/security-ops` (T3 made it as a worktree off `feature/app-scaffold`). Commit and push after every working step with a normal `git push`.
- **Never** force-push, merge into `main` or `feature/app-scaffold`, deploy, run AWS commands or change AWS, print secrets or `.env` values, or message teammates or professors.
- Don't touch files owned by another domain unless this prompt lists them. If you need a change there, write it under "Blocked / needs" in your section.
- Don't invent facts about SRCA (people, dates, money, partners). Leave a clearly marked `TODO(owner)` slot instead.
- When the work is done and Codex has reviewed it, open a PR from `d7/security-ops` into `feature/app-scaffold`. Don't merge it.

## Keep the command center current
After each commit, update **your own section** `D7` in `docs/COMMAND_CENTER.md`: tick boxes, add a log line (`- Tue 3:40 PM · what landed · sha`, Mountain Time), and update your row in the domains table (status, branch/PR, last update). Don't edit other sections.

## When you finish
Reply with: what's done, the commit SHAs, the PR link, Codex's findings and how you resolved each, and anything a human still has to do.
