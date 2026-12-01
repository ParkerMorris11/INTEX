# INTEX D6 · AI features + AI documentation

You are working on BYU INTEX team 4-07's app for the client SRCA (Solomon Islands nonprofit). Repo: this worktree (GitHub ParkerMorris11/INTEX). Times are Mountain Time (America/Denver). Rubric lines: **403-8, P-8**. Human owner: **James**. Read `docs/COMMAND_CENTER.md`, `app/README.md` and the rubric section before you start.

## Goal
Ship the staff-facing AI helpers with guardrails, and document them honestly. Due **Wed 9 PM / Thu noon MT**.

## Files
- `app/src/services/ai/` (bedrock.js, piiScrubber.js, triage rules), `app/src/views/admin/triage.ejs`, `settings-ai.ejs`, `docs/specs/ADMIN_AI_GUARDRAILS_SPEC.md`, `docs/AI_DISCLOSURE_DRAFT.md`, the AI accuracy harness from PR #6

## Tasks
1. Draft-reply screen: staff see a suggested reply, edit it and send it themselves. **It never auto-sends.** Use the rules/template fallback when AI is off (the default). Scrub PII before any provider call.
2. Donor-update draft built from **approved** field entries only, with every number linked to its source entry.
3. `docs/ai/AI_DOC.md`: service, exactly what data is sent, monthly cost, fallback, 30-inquiry results. Say plainly where it is rules-only.

## Acceptance
- Tests cover no auto-send, PII scrubbing and the approved-only source. `npm test` passes on Neon.
- Codex reviewed it, and the PR is open.

## How you work (Opus directs)
- You are the **director** for this domain. Plan the work, then hand each build step to a **Neon builder** with T3's `delegate_task` (provider `antigravity`, model `gemini-4-neon`; check `orchestrator_capabilities` and pick its highest thinking level). Run only **one builder at a time** for this domain. Check the builder's work yourself before you accept it.
- Before you open a PR, start an **independent Codex review** (provider `codex`, model `gpt-6.2-sol`, `reasoningEffort=medium`) of your branch against its base. Fix every P0/P1 it finds, or explain in the PR why you didn't.
- Run the tests against the **Neon test database** with `TEST_DATABASE_URL`, as `app/tests/README.md` describes. Never point anything at RDS or production.

## Hard rules
- The stack stays **Node.js + Express + EJS + plain JavaScript**. No TypeScript, no new framework, no build step.
- Work only on your branch `d6/ai-features` (T3 made it as a worktree off `feature/app-scaffold`). Commit and push after every working step with a normal `git push`.
- **Never** force-push, merge into `main` or `feature/app-scaffold`, deploy, run AWS commands or change AWS, print secrets or `.env` values, or message teammates or professors.
- Don't touch files owned by another domain unless this prompt lists them. If you need a change there, write it under "Blocked / needs" in your section.
- Don't invent facts about SRCA (people, dates, money, partners). Leave a clearly marked `TODO(owner)` slot instead.
- When the work is done and Codex has reviewed it, open a PR from `d6/ai-features` into `feature/app-scaffold`. Don't merge it.

## Keep the command center current
After each commit, update **your own section** `D6` in `docs/COMMAND_CENTER.md`: tick boxes, add a log line (`- Tue 3:40 PM · what landed · sha`, Mountain Time), and update your row in the domains table (status, branch/PR, last update). Don't edit other sections.

## When you finish
Reply with: what's done, the commit SHAs, the PR link, Codex's findings and how you resolved each, and anything a human still has to do.
