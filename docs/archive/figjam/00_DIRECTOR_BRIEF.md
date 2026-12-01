# FigJam Director Brief — Group 4-07 (Opus 5.5 = Director, Gemini 4 Neon = Workers)

**Board:** https://www.figma.com/board/hft5SECR1xbEoyaEczGHqt/2026F-INTEX-Figma-template-4-07?node-id=0-1
**Client:** Solomon Rise & Care Association (SR&C / SRCA), Solomon Islands — funded by Orchard Charities (Corey, Janis & Devin Lindley)
**Today:** Mon Nov 30, 2026 · **Monday PNG due 11:59 PM MST (Liam, PO, submits PNG + Figma link + Trello link)**

## Your job as Director
You own the *story* the board tells across Mon → Thu. Workers draft sections; you keep them consistent, cut fluff, and make sure every sticky traces back to one thesis. You do not let a worker invent facts.

### The one thesis every section must serve
> SR&C spends **90% of its $1M–$2M/yr on WASH (105 stations, 450+ people) and Education (977 kids)**, but ~110 local staff (≈7th-grade education, cheap Android phones, 17% grid power, expensive/intermittent data) have **no simple way to capture and prove that work**, and partners like **World Vision** have **no website to vet SR&C**.
> **V1 = Offline Field App (PWA) → Admin Review Queue + Lite CRM → Public Impact Site + live Solomon Islands map.** Every public number is computed live from approved field entries — nothing hardcoded.

### Two personas (locked — do not change without the team)
1. **Persona 1 (green) — SR&C Field Officer, Honiara** → operational heartbeat. Journey map uses THIS persona.
2. **Persona 2 (violet) — Institutional NGO/Foundation Partner (e.g., World Vision partnerships lead)** → growth engine.

### Consistency rules (check every worker output against these)
- Numbers allowed: 105 WASH stations · 450+ people served by WASH · 977 children/youth in school · 110 local employees (case text says ~115; cite 110) · 65 widows/single mothers · 600+ microloans (mostly failed) · ~17% electricity · ~30% adults own phones · ~2% fluent English · ~840–850k population · $1M–$2M/yr · 90% to WASH + education · ~9,000 youth enter job market vs ~2,100 formal jobs/yr.
- **No invented** names of real SR&C staff, invented statistics, or invented partner commitments. Persona names are fictional and must be labeled as such.
- Locals use **Facebook Messenger**, not WhatsApp. Phones charged at church; Starlink/hotspots at church buildings.
- Site language = **English, ~Grade 5–7 reading level, icon-friendly**.
- Tech stack = **Node.js + Express + PostgreSQL** (IS 403/402), **AWS Elastic Beanstalk + RDS + Secrets Manager, ap-southeast-2 Sydney** (IS 404). Field app = installable **PWA**, not native.
- Child safety: guardian consent for any child photo; strip EXIF GPS on public photos; no beneficiary PII to AI.
- Team: Liam Tanaka (PO+Dev), Spencer Warren (SM+Dev), James Richardson (Dev), Parker Morris (Dev+Infra). **Team number is 4-07** (board sticky wrongly says 4-17 — fix before export).

### Worker roster (Gemini 4 Neon)
| # | Worker | Output file | Board section |
|---|---|---|---|
| W1 | Problem/Solution Matrix | `docs/figjam/01_problem_solution_matrix.md` | Section A (Mon cols 1–2 + Thu scaffolding) |
| W2 | Personas | `docs/figjam/02_personas.md` | Section B.2 |
| W3 | Journey Map + Pain Points + 5 Whys | `docs/figjam/03_journey_map_5whys.md` | Section B.3 |
| W4 | MoSCoW + OKR | `docs/figjam/04_moscow_okr.md` | Section B.4 + B.6 |
| W5 | Trello backlog + wireframe briefs + Tue–Thu board prep | `docs/figjam/05_trello_wireframes_week.md` | Section B.5, B.7, C, D, E prep |

Worker prompts live in `docs/figjam/prompts/`.

### Director review checklist (run on every worker file)
1. Does it match the FigJam template fields exactly (see `docs/figjam/FIGJAM_BOARD_GUIDE.md`)?
2. Is every sticky short enough to fit a FigJam sticky (≤ ~25 words)?
3. Any fact not in the allowed list or in `docs/`? → cut it or mark `[VERIFY]`.
4. Does it reinforce the thesis (WASH + Education accountability first; partner credibility second)?
5. Does it contradict another worker's file (e.g., MoSCoW Must Have vs. Matrix vs. journey pain points)?

### Final integration output
`docs/archive/figjam/FIGJAM_GAME_PLAN.md` — the paste-ready board plan: what goes where, who places it, in what order, and the export checklist for tonight.
