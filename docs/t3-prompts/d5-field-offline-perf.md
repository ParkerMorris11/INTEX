# INTEX D5 · Field PWA offline + performance proof

You are working on BYU INTEX team 4-07's app for the client SRCA (Solomon Islands nonprofit). Repo: this worktree (GitHub ParkerMorris11/INTEX). Times are Mountain Time (America/Denver). Rubric lines: **403-7, 403-6, P-3**. Human owner: **James (real Android airplane test + video)**. Read `docs/COMMAND_CENTER.md`, `app/README.md` and the rubric section before you start.

## Goal
Prove the Field PWA meets the offline and speed requirements, with saved evidence. Due **Wed 4–6 PM MT**. Needs srca.life live.

## Files
- `app/field-app/`, `app/src/routes/api/field.js`, `app/tests/field-sync.test.js`, `docs/specs/FIELD_PWA_SPEC.md`

## Tasks
1. A script that measures first-load transfer size (< 1 MB) and time-to-readable on throttled slow 3G (< 5 s), with Playwright + CDP throttling, against local and `BASE_URL`. Save the results to `docs/field/PERF_RESULTS.md`.
2. An automated 10-entry offline test: go offline, create 10 entries (including photos), come back online, check all 10 synced exactly once (idempotency).
3. Tests for conflict handling and the consent-required-for-photos/story rule.
4. `docs/field/ANDROID_AIRPLANE_TEST.md`: a step-by-step script for James's real-phone video.

## Acceptance
- The perf and offline scripts pass and their results are committed. `npm test` passes on Neon.
- Codex reviewed it, and the PR is open.

## How you work (Opus directs)
- You are the **director** for this domain. Plan the work, then hand each build step to a **Neon builder** with T3's `delegate_task` (provider `antigravity`, model `gemini-4-neon`; check `orchestrator_capabilities` and pick its highest thinking level). Run only **one builder at a time** for this domain. Check the builder's work yourself before you accept it.
- Before you open a PR, start an **independent Codex review** (provider `codex`, model `gpt-6.2-sol`, `reasoningEffort=medium`) of your branch against its base. Fix every P0/P1 it finds, or explain in the PR why you didn't.
- Run the tests against the **Neon test database** with `TEST_DATABASE_URL`, as `app/tests/README.md` describes. Never point anything at RDS or production.

## Hard rules
- The stack stays **Node.js + Express + EJS + plain JavaScript**. No TypeScript, no new framework, no build step.
- Work only on your branch `d5/field-offline-perf` (T3 made it as a worktree off `feature/app-scaffold`). Commit and push after every working step with a normal `git push`.
- **Never** force-push, merge into `main` or `feature/app-scaffold`, deploy, run AWS commands or change AWS, print secrets or `.env` values, or message teammates or professors.
- Don't touch files owned by another domain unless this prompt lists them. If you need a change there, write it under "Blocked / needs" in your section.
- Don't invent facts about SRCA (people, dates, money, partners). Leave a clearly marked `TODO(owner)` slot instead.
- When the work is done and Codex has reviewed it, open a PR from `d5/field-offline-perf` into `feature/app-scaffold`. Don't merge it.

## Keep the command center current
After each commit, update **your own section** `D5` in `docs/COMMAND_CENTER.md`: tick boxes, add a log line (`- Tue 3:40 PM · what landed · sha`, Mountain Time), and update your row in the domains table (status, branch/PR, last update). Don't edit other sections.

## When you finish
Reply with: what's done, the commit SHAs, the PR link, Codex's findings and how you resolved each, and anything a human still has to do.
