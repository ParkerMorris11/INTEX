# INTEX D4 · Public site, brand, accessibility, privacy

You are working on BYU INTEX team 4-07's app for the client SRCA (Solomon Islands nonprofit). Repo: this worktree (GitHub ParkerMorris11/INTEX). Times are Mountain Time (America/Denver). Rubric lines: **403-2, 403-3, 403-9, 403-10 (privacy), 401-6**. Human owner: **Liam**. Read `docs/COMMAND_CENTER.md`, `app/README.md` and the rubric section before you start.

## Goal
Make the public site look like SRCA's brand, ready for real content, and WCAG 2.2 AA clean. Brand tokens are due **Wed noon MT**; a11y and privacy are due Wed 6–9 PM.

## Files
- `app/src/views/public/*.ejs`, `app/src/views/partials/`, `app/public/css/`, `app/public/js/map.js`
- Brand: `docs/branding/` (brand kit v2, Many Hands logo lead). Accessibility: `docs/design/ACCESSIBILITY_STANDARD.md`
- **Don't touch** `app/src/db/` (D3 owns migrations).

## Tasks
1. Apply brand kit v2 as CSS custom properties (flag-color palette: navy #0B3A7E, blue #0051BA, green #1B6B33 / #1E7B3A, lagoon #0A8FC7, yellow #FCD116 as an accent only) and font pairing B (Fraunces headings / Montserrat body, self-hosted, `font-display: swap`). Use a logo placeholder slot until Liam's final logo lands.
2. Add content slots for the named contact person, About (board, legal, partners), Accountability (money, reports, governance) and business profiles. Mark every missing fact `TODO(Liam)`. Never invent one.
3. Make axe report 0 serious/critical and Lighthouse a11y ≥ 95 on public, admin and field pages (scripted with Playwright + axe-core, results saved under `docs/a11y/`). Add an accessible table twin for the impact map.
4. Update the privacy policy (newsletter, country, role, retention, contact for deletion) and fix the "unsubscribe" copy so it matches what the app actually does.

## Acceptance
- An a11y script exits 0 and its report is committed. Pages stay responsive at 320 px.
- `npm test` passes, and no page weight regresses.
- Codex reviewed it, and the PR is open.

## How you work (Opus directs)
- You are the **director** for this domain. Plan the work, then hand each build step to a **Neon builder** with T3's `delegate_task` (provider `antigravity`, model `gemini-4-neon`; check `orchestrator_capabilities` and pick its highest thinking level). Run only **one builder at a time** for this domain. Check the builder's work yourself before you accept it.
- Before you open a PR, start an **independent Codex review** (provider `codex`, model `gpt-6.1-sol`, `reasoningEffort=medium`) of your branch against its base. Fix every P0/P1 it finds, or explain in the PR why you didn't.
- Run the tests against the **Neon test database** with `TEST_DATABASE_URL`, as `app/tests/README.md` describes. Never point anything at RDS or production.

## Hard rules
- The stack stays **Node.js + Express + EJS + plain JavaScript**. No TypeScript, no new framework, no build step.
- Work only on your branch `d4/public-brand-a11y` (T3 made it as a worktree off `feature/app-scaffold`). Commit and push after every working step with a normal `git push`.
- **Never** force-push, merge into `main` or `feature/app-scaffold`, deploy, run AWS commands or change AWS, print secrets or `.env` values, or message teammates or professors.
- Don't touch files owned by another domain unless this prompt lists them. If you need a change there, write it under "Blocked / needs" in your section.
- Don't invent facts about SRCA (people, dates, money, partners). Leave a clearly marked `TODO(owner)` slot instead.
- When the work is done and Codex has reviewed it, open a PR from `d4/public-brand-a11y` into `feature/app-scaffold`. Don't merge it.

## Keep the command center current
After each commit, update **your own section** `D4` in `docs/COMMAND_CENTER.md`: tick boxes, add a log line (`- Tue 3:40 PM · what landed · sha`, Mountain Time), and update your row in the domains table (status, branch/PR, last update). Don't edit other sections.

## When you finish
Reply with: what's done, the commit SHAs, the PR link, Codex's findings and how you resolved each, and anything a human still has to do.
