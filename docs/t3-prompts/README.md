# T3 prompts, one per domain

Each file is a complete prompt for an Opus director thread. Start a thread with (repo root, on Parker's Mac):

```sh
t3 thread start . - --title "INTEX D1 · IS 402 database evidence" \
  --provider claudeAgent --model claude-opus-5-5 --option effort=high \
  --worktree feature/app-scaffold --branch d1/is402-evidence \
  < docs/t3-prompts/d1-is402-database.md
```

| File | Branch | Wave |
|---|---|---|
| `d1-is402-database.md` | `d1/is402-evidence` | 1 |
| `d2-is404-architecture.md` | `d2/is404-architecture` | 1 |
| `d3-admin-crm.md` | `d3/admin-crm` | 2 |
| `d4-public-brand-a11y.md` | `d4/public-brand-a11y` | 2 |
| `d5-field-offline-perf.md` | `d5/field-offline-perf` | 3 |
| `d6-ai-features.md` | `d6/ai-features` | 3 |
| `d7-security-ops.md` | `d7/security-ops` | 3 |
| `d8-is401-drafts.md` | `d8/is401-drafts` | rolling |
| `d9-presentation.md` | `d9/presentation` | 4 |

Wait for #2–#9 to merge into `feature/app-scaffold` before starting any of them. No more than 3 builder threads at once.
