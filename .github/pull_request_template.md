## What & why
<!-- One domain per PR. Title: "D<N>: short description" -->

**Domain:** D_ · **Rubric lines:** <!-- e.g. 403-5, Admin-06 --> · **Requirement ids:** <!-- from docs/requirements.json -->

## How it was tested
- [ ] `npm test` green on the Neon test DB with Node 22 (paste the counts: tests / pass / fail / skipped)
- [ ] `npm run db:bootstrap` still idempotent (if migrations changed)
- [ ] Manual check / screenshot (if UI)

## Review
- [ ] Codex review done (gpt-6.2-sol, medium). P0/P1 findings fixed or explained below
- [ ] Opus director checked the builder's work

## Housekeeping
- [ ] `docs/COMMAND_CENTER.md`: my domain section + row updated
- [ ] `docs/requirements.json`: statuses / evidence / next steps updated
- [ ] No secrets, `.env` values or real personal data in code, tests or screenshots
- [ ] Plain Node.js + JavaScript (no TypeScript, no new framework)
- [ ] Base branch is `feature/app-scaffold` (or the stack top), **not** `main`
