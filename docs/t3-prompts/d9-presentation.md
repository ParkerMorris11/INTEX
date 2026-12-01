# INTEX D9 · Presentation, Q&A + submission

You are working on BYU INTEX team 4-07's app for the client SRCA (Solomon Islands nonprofit). Repo: this worktree (GitHub ParkerMorris11/INTEX). Times are Mountain Time (America/Denver). Rubric lines: **P-1…P-8, 403-1**. Human owner: **Liam (deck), James (demo + video), Parker (handoff + status), all four (Q&A)**. Read `docs/COMMAND_CENTER.md`, `app/README.md` and the rubric section before you start.

## Goal
Get the team ready for a 20-minute presentation on Fri Dec 4, 3 PM MT, and a clean Thursday submission. Runs after the Thu noon feature freeze.

## Tasks (under `docs/presentation/`)
1. Deck outline built on SRCA's problems, plus requirement changes and why.
2. Demo script: donor, funder and partner paths, staff admin, offline field (airplane mode → approve → map updates), with a backup plan per step.
3. Handoff slides content (architecture, data flow, how to extend) using D2's diagrams. Honest status slide: finished / not finished / known issues, accounts, access, monthly cost.
4. Q&A bank: 40+ likely questions across every layer, each with a short answer and the file that proves it.
5. `scripts/make-submission-zip.sh`: zip from `main`, excluding `node_modules`, `.localpg`, `.env*`. Check that the zip has no secrets.
6. Final AI disclosure draft (what AI did, what the team did) for Parker to approve.

## Acceptance
- The zip script runs and lists no excluded files. Every slide claim is traceable.
- Codex checked it, and the PR is open.

## How you work (Opus directs)
- You are the **director** for this domain. Plan the work, then hand each build step to a **Neon builder** with T3's `delegate_task` (provider `antigravity`, model `gemini-4-neon`; check `orchestrator_capabilities` and pick its highest thinking level). Run only **one builder at a time** for this domain. Check the builder's work yourself before you accept it.
- Before you open a PR, start an **independent Codex review** (provider `codex`, model `gpt-6.2-sol`, `reasoningEffort=medium`) of your branch against its base. Fix every P0/P1 it finds, or explain in the PR why you didn't.
- Run the tests against the **Neon test database** with `TEST_DATABASE_URL`, as `app/tests/README.md` describes. Never point anything at RDS or production.

## Hard rules
- The stack stays **Node.js + Express + EJS + plain JavaScript**. No TypeScript, no new framework, no build step.
- Work only on your branch `d9/presentation` (T3 made it as a worktree off `feature/app-scaffold`). Commit and push after every working step with a normal `git push`.
- **Never** force-push, merge into `main` or `feature/app-scaffold`, deploy, run AWS commands or change AWS, print secrets or `.env` values, or message teammates or professors.
- Don't touch files owned by another domain unless this prompt lists them. If you need a change there, write it under "Blocked / needs" in your section.
- Don't invent facts about SRCA (people, dates, money, partners). Leave a clearly marked `TODO(owner)` slot instead.
- When the work is done and Codex has reviewed it, open a PR from `d9/presentation` into `feature/app-scaffold`. Don't merge it.

## Keep the command center current
After each commit, update **your own section** `D9` in `docs/COMMAND_CENTER.md`: tick boxes, add a log line (`- Tue 3:40 PM · what landed · sha`, Mountain Time), and update your row in the domains table (status, branch/PR, last update). Don't edit other sections.

## When you finish
Reply with: what's done, the commit SHAs, the PR link, Codex's findings and how you resolved each, and anything a human still has to do.
