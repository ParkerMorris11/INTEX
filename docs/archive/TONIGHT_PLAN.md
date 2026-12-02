# Parker's night plan: Mon Nov 30, 8:30 PM to Tue 4:15 AM (7.5 working hours)

**TL;DR**
- 🎯 **Goal:** by 4 AM, the app looks like SR&C (Neon's UI direction applied), the three products are connected end to end (field entry → review → live public stats/map, inquiry → CRM), while Spencer brings up AWS (srca.life).
- 🤝 **Help running:** Claude builds; **Gemini Neon** sets the UI/UX direction (`docs/neon-ui/`); **ChatGPT Sol** plans the structure and connection map (`docs/archive/sol-plan/`); fix round 1 closes the review bugs and adds tests.
- ⏱️ **Hours:** 7.5 h are logged on your Trello cards by block (table at the bottom). If a block runs short or long, change that card's timer.

## Blocks
> **Updated ~9 PM: Spencer owns AWS** (VPC/CloudFormation, RDS, Secrets Manager, Beanstalk, HTTPS, srca.life). Parker's night is now all app: UI/UX, content, connecting the pieces. Parker's AWS card hours were removed and moved to the app cards below.

| # | Time (MT) | Hrs | Goal | Done means | Trello card |
|---|---|---|---|---|---|
| 1 | 8:30–9:30 PM | 1.0 | Scaffold + DB connection solid | Fix round 1 landed; clean migrate + seed; `/health` 200; `npm test` green; hand Spencer the env vars + migrate hook he needs for Beanstalk | Set up the Express repo + database connection |
| 2 | 9:30–10:15 PM | 0.75 | Big-structure plan + diagrams | Sol's sitemap, connection map, Mermaid architecture + data flow reviewed; ready for FigJam Tue | Architecture + data flow diagrams |
| 3 | 10:15–11:15 PM | 1.0 | Content + design research | Site content inventory (every page: facts we have, missing items), pro nonprofit design study + spec v2, Devin content-request email reviewed | Public site pages (home, pillars, businesses, contact) |
| — | 11:15–11:30 PM | — | **Break** · upload your hand-drawn wireframe; confirm Liam's PNG + links | — | — |
| 4 | 11:30 PM–1:00 AM | 1.5 | 🎨 **Premium public site** | Winning design direction (Claude vs Neon vs Sol, judged) built into Home + pillar pages + map page with real content and live stats | Public site pages (1.0) · Solomon Islands impact map (0.5) |
| 5 | 1:00–2:00 AM | 1.0 | Login/MFA/roles UX | `/login`, `/field/login`, `/mfa/*` on brand; menus show only what each role can do | Staff login, MFA, and roles |
| 6 | 2:00–3:15 AM | 1.25 | **Connect the pieces** in admin | Review queue + CRM restyled; approving a field entry moves the home stat + map pin; an inquiry lands in the CRM with an owner + 5-day flag | Field entry review queue (0.75) · Lite CRM for inquiries (0.5) |
| 7 | 3:15–4:15 AM | 1.0 | QA + wrap-up | Browser QA at 390/1280 px, comments, branch pushed + PR (with OK), command center updated, handoff note for Tue 9 AM | Comment code, QA, zip the repo, AI disclosure |

## Hours table (logged on Trello, verified)
| Card | Hours |
|---|---|
| Set up the Express repo + database connection | 1.0 |
| Architecture + data flow diagrams | 0.75 |
| Public site pages (home, pillars, businesses, contact) | 2.0 |
| Solomon Islands impact map | 0.5 |
| Staff login, MFA, and roles | 1.0 |
| Field entry review queue | 0.75 |
| Lite CRM for inquiries | 0.5 |
| Comment code, QA, zip the repo, AI disclosure | 1.0 |
| **Total tonight** | **7.5** |

Plus Monday 11–5: 6.0 h on the 6 Done cards. **Day total: 13.5 h.** AWS cards (VPC/RDS, CloudFormation, hello-world, working-page proof) now show 0 h for Parker; Spencer logs his own time there.

## Watch-outs
- **Tuesday "before" screenshot:** Liam/Spencer must screenshot Tuesday's sprint backlog **before** cards move. Tonight's cards stay in Product Backlog (time logged only) until that screenshot is taken.
- **AWS (Spencer):** no NAT gateway; small RDS; the app needs `DATABASE_URL` or `PG*` + `PGSSL=true`, `SESSION_SECRET`, `NODE_ENV=production`, `TRUST_PROXY`, and runs `npm run migrate` from `.platform/hooks/postdeploy/01_migrate.sh`.
- **Secrets:** never paste AWS keys or DB passwords into chats or the repo; they go in Secrets Manager/Beanstalk env.
- **Commits:** nothing is pushed without Parker's OK.
