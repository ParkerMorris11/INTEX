# INTEX Fall 2026 — Solomon Rise & Care Association (Group 4-07)

**Team:** Liam Tanaka (PO), Spencer Warren (SM), James Richardson (Dev), Parker Morris (Dev)  
**Presentation Slot:** Friday, Dec 4, 2026 · **3:00–3:45 PM MST · TNRB 1216** *(recheck Friday morning)*

## Repo map

| Where | What |
|---|---|
| [`app/`](app/) | The SRCA app (Node.js + Express + EJS + PostgreSQL). The only thing deployed to srca.life. Run it: see [`app/README.md`](app/README.md) |
| [`docs/COMMAND_CENTER.md`](docs/COMMAND_CENTER.md) | **Live board:** PR stack, next up, domains and agents, update logs |
| [`docs/requirements.json`](docs/requirements.json) | **Every requirement** (289): class, status, owner, domain, evidence, next step |
| `tools/dashboard/` | Local read-only dashboard: `npm run dashboard` → http://localhost:4747 (on `feat/project-dashboard`) |
| [`docs/REPO_STRUCTURE.md`](docs/REPO_STRUCTURE.md) | Folder layout, ownership by domain, branch + PR rules |
| [`docs/rubric/`](docs/rubric/) | Official requirements + our self-grading rubric |
| `docs/is402/`, `docs/is404/`, `docs/figjam/` | Class deliverables (IS 402, IS 404, IS 401 FigJam) |
| [`docs/t3-prompts/`](docs/t3-prompts/) | One T3 agent prompt per domain |
| `docs/screenshots/` | Dated evidence screenshots |

**Branch flow:** `d<N>/<topic>` → PR into `feature/app-scaffold` → `main` (PR #1, only after the live smoke test). No force-push, no direct commits to `main`.

## Documentation Index

| File | Purpose |
|---|---|
| [docs/BIG_PICTURE_DIRECTION.md](docs/BIG_PICTURE_DIRECTION.md) | **Fable oversight memo (start here)** — board ruling, the one-story thesis, top 5 grade risks, scope calls, Tue–Fri priorities, open human decisions |
| [docs/WHOLE_PROJECT_ON_A_PAGE.md](docs/WHOLE_PROJECT_ON_A_PAGE.md) | **The whole project on one page**: product, architecture, data flow, class mapping, critical path, owners, risks, demo story, open decisions |
| [docs/BUILD_COMMAND_CENTER.md](docs/BUILD_COMMAND_CENTER.md) | **Build board**: gates, 19 build items (owner, depends on, status, done-means boxes, requirement IDs), progress bars, decision log, hostile pass |
| [docs/rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md](docs/rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md) | **Master requirements list + self-grading rubric** for IS 401–404 + Presentation (266 cited requirements; details in `docs/rubric/R1–R5`) |
| [docs/figjam/TRELLO_PASTE.md](docs/figjam/TRELLO_PASTE.md) | **Paste-ready Trello backlog** (48 cards, points + owners, per sprint day) + `trello_cards.csv` |
| [docs/figjam/FIGJAM_GAME_PLAN.md](docs/figjam/FIGJAM_GAME_PLAN.md) | **FigJam board game plan** — tonight's order of operations, who places what, paste-ready Neon drafts (`docs/figjam/01–05`), director review |
| [docs/GAME_PLAN.md](docs/GAME_PLAN.md) | Master 4-day INTEX execution game plan, scoped V1 architecture, and team lane ownership |
| [docs/FOUNDERS_AND_USERS_PLAYBOOK.md](docs/FOUNDERS_AND_USERS_PLAYBOOK.md) | Research on Corey, Janis & Devin Lindley (Orchard Charities) + targeting strategy for all 5 user groups & top 2 FigJam personas |
| [docs/INTEX_WEEK_CHECKLIST.md](docs/INTEX_WEEK_CHECKLIST.md) | Day-by-day `[Due]` / `[Plan]` / `[Scope]` checklist for the entire week |
| [docs/SERVICE_PROJECT_PITCH.md](docs/SERVICE_PROJECT_PITCH.md) | Submission-ready 1-page "Anyone, Anywhere" pitch (**Simpli Soap** — due Mon 2:00 PM) |
| [docs/Simpli_Soap_Service_Project_Pitch_Team_4-07.pdf](docs/Simpli_Soap_Service_Project_Pitch_Team_4-07.pdf) | Print-ready executive 1-page PDF for **Simpli Soap** (upload to INTEX portal by 2:00 PM) |
| [docs/INTEX_MASTER_SUMMARY.md](docs/INTEX_MASTER_SUMMARY.md) | Complete synthesized brief: client context, requirements (IS 401–404), conflicts & verbal-only rules |
| [docs/FIGJAM_BOARD_GUIDE.md](docs/FIGJAM_BOARD_GUIDE.md) | Exact verbatim structure, columns, sticky prompts, and screenshot rules from Team 4-07's FigJam board |
| [docs/SOLOMON_ISLANDS_RESEARCH.md](docs/SOLOMON_ISLANDS_RESEARCH.md) | Verified Solomon Islands connectivity, power, M-Selen/banking, language, province coords, and AWS Sydney (`ap-southeast-2`) design implications |
| [docs/PRESENTATION_DECKS_DIGEST.md](docs/PRESENTATION_DECKS_DIGEST.md) | Structured digest of Corey & Devin's client deck + the professors' kickoff slides & speaker notes |
| [docs/KICKOFF_NOTES_AND_TRANSCRIPT.md](docs/KICKOFF_NOTES_AND_TRANSCRIPT.md) | Chronological notes, Q&A, and verbal clarifications from both kickoff recordings + live notes |
| [docs/WEBSITE_BRIEF_ARCHIVE.md](docs/WEBSITE_BRIEF_ARCHIVE.md) | Clean offline archive of `intex.schuetzler.net/projects/intex-f26` (draft DB fields, CloudShell cmds, schedule) |
