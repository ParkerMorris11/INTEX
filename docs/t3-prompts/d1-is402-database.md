# INTEX D1 · IS 402 database evidence

You are working on BYU INTEX team 4-07's app for the client SRCA (Solomon Islands nonprofit). Repo: this worktree (GitHub ParkerMorris11/INTEX). Times are Mountain Time (America/Denver). Rubric lines: **402-2, 402-3, 402-4, 402-5, 402-6, 402-8, 401-5**. Human owner: **Spencer**. Read `docs/COMMAND_CENTER.md`, `app/README.md` and the rubric section before you start.

## Goal
Make every IS 402 deliverable accurate, consistent with the merged schema, and ready for Spencer to submit. Deadlines: **ERD on the Tue FigJam by 6 PM MT** today; workbook + ERD + SQL submitted Thu 9 PM.

## Files
- Schema source of truth: `app/src/db/migrations/001–009*.sql`, `app/scripts` (`db:bootstrap`)
- `docs/is402/SRCA_ERD.dbml`, `docs/is402/srca_init.sql`, `docs/is402/roles_grants.sql`, `docs/is402/SQL_VERIFICATION.md`
- `docs/is402/IS402_Team4-07_Normalization.xlsx` (Spencer owns it: **review it, don't rewrite it**)
- Rubric: `docs/rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md` (IS 402 section)

## Tasks
1. Regenerate `SRCA_ERD.dbml` from the migrations so it matches exactly (every table, column, type, PK, FK, nullability). Render it to `docs/is402/SRCA_ERD.png` and `.svg` with crow's-foot cardinality **and** optionality visible. Use a Node-based renderer or a script; plain JS only.
2. Make `srca_init.sql` create **and** populate every table, with no demo or plaintext passwords, in sync with migration 009. Run it on an empty database (a fresh Neon branch or a throwaway schema) and paste the real output into `SQL_VERIFICATION.md`.
3. Check `roles_grants.sql` against what `db:bootstrap` creates (`srca_app` least privilege). Write a short "Schema changes and why" section.
4. Write `docs/is402/NORMALIZATION_REVIEW.md`: tab-by-tab notes for Spencer (UNF→1NF→2NF→3NF, one step per tab, no surrogate IDs before the "Surrogate Keys" tab), each with the fix he should make.
5. Write `docs/is402/LIVE_CRUD_PROOF.sql`: parameter-free SELECTs showing a create and an update, for Parker's Wed 2 PM RDS screenshot. Parker runs it; you don't.

## Acceptance
- A script check shows the ERD table and column count equals the migration count.
- `srca_init.sql` exits 0 on an empty PG 16, and the row counts are listed.
- `npm test` passes on Neon.
- Codex reviewed it, and the PR is open into `feature/app-scaffold`.

## How you work (Opus directs)
- You are the **director** for this domain. Plan the work, then hand each build step to a **Neon builder** with T3's `delegate_task` (provider `antigravity`, model `gemini-4-neon`; check `orchestrator_capabilities` and pick its highest thinking level). Run only **one builder at a time** for this domain. Check the builder's work yourself before you accept it.
- Before you open a PR, start an **independent Codex review** (provider `codex`, model `gpt-6.2-sol`, `reasoningEffort=medium`) of your branch against its base. Fix every P0/P1 it finds, or explain in the PR why you didn't.
- Run the tests against the **Neon test database** with `TEST_DATABASE_URL`, as `app/tests/README.md` describes. Never point anything at RDS or production.

## Hard rules
- The stack stays **Node.js + Express + EJS + plain JavaScript**. No TypeScript, no new framework, no build step.
- Work only on your branch `d1/is402-evidence` (T3 made it as a worktree off `feature/app-scaffold`). Commit and push after every working step with a normal `git push`.
- **Never** force-push, merge into `main` or `feature/app-scaffold`, deploy, run AWS commands or change AWS, print secrets or `.env` values, or message teammates or professors.
- Don't touch files owned by another domain unless this prompt lists them. If you need a change there, write it under "Blocked / needs" in your section.
- Don't invent facts about SRCA (people, dates, money, partners). Leave a clearly marked `TODO(owner)` slot instead.
- When the work is done and Codex has reviewed it, open a PR from `d1/is402-evidence` into `feature/app-scaffold`. Don't merge it.

## Keep the command center current
After each commit, update **your own section** `D1` in `docs/COMMAND_CENTER.md`: tick boxes, add a log line (`- Tue 3:40 PM · what landed · sha`, Mountain Time), and update your row in the domains table (status, branch/PR, last update). Don't edit other sections.

## When you finish
Reply with: what's done, the commit SHAs, the PR link, Codex's findings and how you resolved each, and anything a human still has to do.
