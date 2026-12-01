# CLAUDE.md

**Read [`AGENTS.md`](AGENTS.md) first. It is the source of truth for this repo**: stack lock, folders, branches, review, secrets, scope and how to run checks. This file only points there; don't add rules here.

The five that matter most:

1. Express 4 + plain JavaScript + EJS + PostgreSQL + Node 22. No new frameworks, TypeScript, ORMs or client frameworks.
2. Small slices: one concern per branch (`feat/` `fix/` `docs/` `chore/`) off `main`, one PR into `main`, aim for under ~300 changed lines (bigger is OK if it's one concern), title tagged `[IS 403]` etc. Not in the plan? Stop and ask.
3. Every PR names a grade bucket (IS 401/402/403/404/Presentation) and rubric IDs from `docs/rubric/`.
4. `cd app && npm run check` must end in `check: PASS` before a PR. See `docs/guidelines/`.
5. Never print or commit secrets. Never merge to `main` or deploy without Parker's explicit OK.
