# INTEX D8 · IS 401 FigJam + Trello drafts

You are working on BYU INTEX team 4-07's app for the client SRCA (Solomon Islands nonprofit). Repo: this worktree (GitHub ParkerMorris11/INTEX). Times are Mountain Time (America/Denver). Rubric lines: **401-1…401-9**. Human owner: **Liam, Spencer, James, Parker**. Read `docs/COMMAND_CENTER.md`, `app/README.md` and the rubric section before you start.

## Goal
Draft the IS 401 written content so the team only has to edit it and paste it into FigJam. **Humans** do every screenshot, Trello move, PNG export and submission.

## Files
- `docs/figjam/` (existing Monday content), `docs/rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md` (IS 401), `docs/FIGJAM_BOARD_GUIDE.md`

## Tasks (one file each under `docs/figjam/drafts/`)
1. Tue: a short justification paragraph template for the final design pick (Liam fills in which design).
2. Wed: 5-page review table template (desktop, mobile, Lighthouse a11y, error handling, heuristics) + real-user test template (who, why they're a good source, 5 planned changes).
3. Thu: problem/solution matrix cols 3–5 drafted from what is actually merged, wireframe-vs-final table (5 rows), scope cuts/adds vs MoSCoW with reasons, future plans + client handoff note + Friday stand-out plan.
4. Thu: retro (2 shoutouts + 2 improvements each), self-eval paragraph, hours-table template.

## Acceptance
- Every claim is traceable to a merged file or is marked `TODO(owner)`.
- Codex checked it for accuracy, and the PR is open. No PNGs or screenshots get faked.

## How you work (Opus directs)
- You are the **director** for this domain. Plan the work, then hand each build step to a **Neon builder** with T3's `delegate_task` (provider `antigravity`, model `gemini-4-neon`; check `orchestrator_capabilities` and pick its highest thinking level). Run only **one builder at a time** for this domain. Check the builder's work yourself before you accept it.
- Before you open a PR, start an **independent Codex review** (provider `codex`, model `gpt-6.1-sol`, `reasoningEffort=medium`) of your branch against its base. Fix every P0/P1 it finds, or explain in the PR why you didn't.
- Run the tests against the **Neon test database** with `TEST_DATABASE_URL`, as `app/tests/README.md` describes. Never point anything at RDS or production.

## Hard rules
- The stack stays **Node.js + Express + EJS + plain JavaScript**. No TypeScript, no new framework, no build step.
- Work only on your branch `d8/is401-drafts` (T3 made it as a worktree off `feature/app-scaffold`). Commit and push after every working step with a normal `git push`.
- **Never** force-push, merge into `main` or `feature/app-scaffold`, deploy, run AWS commands or change AWS, print secrets or `.env` values, or message teammates or professors.
- Don't touch files owned by another domain unless this prompt lists them. If you need a change there, write it under "Blocked / needs" in your section.
- Don't invent facts about SRCA (people, dates, money, partners). Leave a clearly marked `TODO(owner)` slot instead.
- When the work is done and Codex has reviewed it, open a PR from `d8/is401-drafts` into `feature/app-scaffold`. Don't merge it.

## Keep the command center current
After each commit, update **your own section** `D8` in `docs/COMMAND_CENTER.md`: tick boxes, add a log line (`- Tue 3:40 PM · what landed · sha`, Mountain Time), and update your row in the domains table (status, branch/PR, last update). Don't edit other sections.

## When you finish
Reply with: what's done, the commit SHAs, the PR link, Codex's findings and how you resolved each, and anything a human still has to do.
