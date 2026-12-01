# INTEX D3 · Admin CRM + university project board

You are working on BYU INTEX team 4-07's app for the client SRCA (Solomon Islands nonprofit). Repo: this worktree (GitHub ParkerMorris11/INTEX). Times are Mountain Time (America/Denver). Rubric lines: **403-5, 403-6, 403-C, 402-1**. Human owner: **James (university board), Parker**. Read `docs/COMMAND_CENTER.md`, `app/README.md` and the rubric section before you start.

## Goal
Close the Lite CRM gaps and build the university project board from SRCA's wishlist. Additional contacts are due **Tue 10 PM MT**; the board is due Wed 9 PM.

## Files
- `app/src/db/migrations/` (**you own new migrations**, starting at `010_…`), `app/src/routes/admin/index.js`, `app/src/routes/public/index.js`, `app/src/routes/api/inquiries.js`, `app/src/views/admin/crm*.ejs`, new views for the board
- Specs: `docs/specs/ADMIN_PORTAL_RBAC_SPEC.md`; existing tables `university_challenges`, `university_applications`
- Tests: `app/tests/*.test.js` (node:test)

## Tasks
1. `additional_contacts` (name, role, email, phone, primary flag) per CRM contact/organization: migration, parameterized queries, CRM detail UI (add / edit / remove), RBAC (viewer is read-only), tests.
2. Enforce the inquiry "only if" rules on the server (organization unless the inquirer is an individual, giving range only for donors and funders, university + program only for universities, consent to contact required with no default), with tests. Skip anything D0 already shipped; check `inquiry-form.test.js` first.
3. University project board: public list of open challenges, apply form (validation + consent), admin scoring against a rubric, milestones + progress reports. Audit-log the admin actions.
4. Check that the CRM filters (pillar, owner, status), CSV export, dedupe and 5-day follow-up flag work, and add tests where any are missing.

## Acceptance
- `npm test` passes on Neon, with new tests for each task. `npm run db:bootstrap` is still idempotent (run it twice).
- A viewer can't write anything (test). Every query is parameterized.
- Codex reviewed it, and the PR is open.

## How you work (Opus directs)
- You are the **director** for this domain. Plan the work, then hand each build step to a **Neon builder** with T3's `delegate_task` (provider `antigravity`, model `gemini-4-neon`; check `orchestrator_capabilities` and pick its highest thinking level). Run only **one builder at a time** for this domain. Check the builder's work yourself before you accept it.
- Before you open a PR, start an **independent Codex review** (provider `codex`, model `gpt-6.2-sol`, `reasoningEffort=medium`) of your branch against its base. Fix every P0/P1 it finds, or explain in the PR why you didn't.
- Run the tests against the **Neon test database** with `TEST_DATABASE_URL`, as `app/tests/README.md` describes. Never point anything at RDS or production.

## Hard rules
- The stack stays **Node.js + Express + EJS + plain JavaScript**. No TypeScript, no new framework, no build step.
- Work only on your branch `d3/admin-crm` (T3 made it as a worktree off `feature/app-scaffold`). Commit and push after every working step with a normal `git push`.
- **Never** force-push, merge into `main` or `feature/app-scaffold`, deploy, run AWS commands or change AWS, print secrets or `.env` values, or message teammates or professors.
- Don't touch files owned by another domain unless this prompt lists them. If you need a change there, write it under "Blocked / needs" in your section.
- Don't invent facts about SRCA (people, dates, money, partners). Leave a clearly marked `TODO(owner)` slot instead.
- When the work is done and Codex has reviewed it, open a PR from `d3/admin-crm` into `feature/app-scaffold`. Don't merge it.

## Keep the command center current
After each commit, update **your own section** `D3` in `docs/COMMAND_CENTER.md`: tick boxes, add a log line (`- Tue 3:40 PM · what landed · sha`, Mountain Time), and update your row in the domains table (status, branch/PR, last update). Don't edit other sections.

## When you finish
Reply with: what's done, the commit SHAs, the PR link, Codex's findings and how you resolved each, and anything a human still has to do.
