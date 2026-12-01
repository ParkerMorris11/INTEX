# INTEX Command Center — Team 4-07

Last updated: **Tue Dec 1, ~8:15 AM (pre-deploy fixes pushed to a branch)**. Update the percentages and checkboxes whenever something lands. Self-grades come from our own rubric, not official scores.

## ✅ Tue Dec 1, ~8:15 AM — pre-deploy fixes on `feat/eb-runtime-config` (not merged, not deployed)
- [x] App signs in as `srca_app`; `npm run db:bootstrap` + `npm run smoke`; password change/reset; `/health` 503 when the DB is down
- [x] `npm test` 60/60 on a Neon test database; bootstrap + smoke verified on Neon
- [ ] Deploy to AWS and run `BASE_URL=https://srca.life npm run smoke` (secrets + EB env vars: see `app/README.md`)
- [ ] Make sure `hello@srca.life` receives mail (the newsletter text tells people to email it)
- Percentages below are unchanged: bars move only once something is true on the live site.

## Where we are

| Area | Progress | How it's measured |
|---|---|---|
| Monday deliverables (due 11:59 PM) | `████████████████████░░` **92%** | 11 of 12 (wireframes ✅ by Liam; PNG export left) |
| Monday FigJam self-grade | `████████████████████░░` **~94 / 100** | Fable scorecard + Neon humanize pass applied |
| Planning & research docs | `██████████████████████` **100%** | Plan, rubric, direction memo, scorecard |
| Trello burndown (points in Done) | `████░░░░░░░░░░░░░░░░░░` **35 / 176** | Monday cards still need to be moved |
| IS 401 (whole week) | `█████░░░░░░░░░░░░░░░░░` **~25%** | 1 of 4 daily boards nearly done |
| **Overall build** | `██████░░░░░░░░░░░░░░░░` **25%** | All 266 graded requirements → [REQUIREMENTS_PROGRESS.md](REQUIREMENTS_PROGRESS.md) |
| IS 402 Database | `████░░░░░░░░░░░░░░░░░░` **16%** | Merged schema + seeds built and migrating locally; fix round 1 running |
| IS 403 App | `███░░░░░░░░░░░░░░░░░░░` **~12%** | Runs locally: 23/23 tests, 43/43 smoke; security review P0s closed; not deployed (Spencer) |
| IS 404 AWS | `████░░░░░░░░░░░░░░░░░░` **~18%** | **Spencer:** srca.life on Route 53 ✅ · CloudFormation `srca-network` VPC (2 AZs, no NAT) ✅ · next: ACM cert → RDS → Beanstalk → [AWS_STATUS_AND_NEXT_STEPS.md](AWS_STATUS_AND_NEXT_STEPS.md) |
| Branding | `████████████████░░░░░░` **~75%** | Round 2 final ✅ · team wants people + hand → ⭐ [Many Hands](branding/concepts/people-hand-options.html) drawn (original, ownable) vs Water Close to Home (Sol's lock) · ✅ Sol: Many Hands = lead, Water Close to Home = fallback → 16 px cut + proofs + staff check + rights transfer → team confirms Tue midday → final lockups + PNG/PDF + proofs |
| Presentation | `█░░░░░░░░░░░░░░░░░░░░░` **~5%** | Story drafted in the direction memo |

## Build (Tue–Thu)
Everything about building the app lives on the **[build board](BUILD_COMMAND_CENTER.md)**: the gates, 19 build items with owners and "done means…" boxes, the decision log, and the Thursday hostile pass. The big picture is in [`WHOLE_PROJECT_ON_A_PAGE.md`](WHOLE_PROJECT_ON_A_PAGE.md).
- **Next gate:** Tue 11:59 PM, hello-world on our domain over HTTPS, writing to the database
- **Decide at Tue 9:00:** field-staff role · photo storage · map library · receipt currency (app repo ✅ settled: ParkerMorris11/INTEX) ([decision log](BUILD_COMMAND_CENTER.md#4-decision-log))
- **Build % rule:** a bar only moves when a "done means" box is ticked, true on the live site, and checked by someone other than the owner

## Tonight (Mon) — due 11:59 PM
- [x] Team box, matrix (cols 1–2), personas + AI photos, journey, top pains, 5 Whys, MoSCoW, OKR
- [x] Trello: 48 cards, points + owners + class labels, goals in the board description
- [x] Burndown sprint "INTEX" (Nov 30 – Dec 3, 157 pts, DoD = Done)
- [x] Backlog + burndown screenshots placed on FigJam, Trello link added
- [x] Neon humanize + requirements pass — 30 edits applied to the board (plainer wording, MoSCoW gaps closed, 5-day flag → Must), Product Goal synced to Trello
- [ ] **Everyone:** hand-draw a wireframe and upload a photo (5 total, Parker also does the Impact Map)
- [ ] **Everyone:** move your Monday cards honestly (In progress → Accepted → Done)
- [x] MoSCoW now covers data minimization + AI no-PII / provider-cost-fallback doc
- [ ] **Liam:** export Monday section + matrix as PNG (2x), then submit PNG + Figma link + Trello link by **11:30 PM**

- [x] Parker's Monday cards (MoSCoW, OKR) → **Accepted by Product Owner** with summary comments — Liam to accept → Done
- [ ] ⚠️ Brand kit artifact (claude.ai/artifact/53D2UNasUsVnWZeAb5XfC6) keeps **SR&C** (correct) but its people-and-hand icon came from **Design.com's AI logo maker** (used as inspiration) — redraw it as an original vector by the team (or buy Design.com's exclusive license) before Thu so SRCA can own it (CL-A05)

- [x] **Spencer:** AWS + offline-sync architecture plan; domain **srca.life** owned; decisions: Sydney, VPC 10.20.0.0/16, no NAT, **S3 presigned photo upload (settles D2)**, Bedrock (off), SES → [update](updates/SPENCER_UPDATE_2026-11-30.md)
- [ ] **Parker + Spencer tonight:** split AWS steps 0–9 (suggest Spencer 0–5, Parker 6–9); tell Spencer: Node/Express (IS 403), Sydney, srca.life is allowed (own domain OK at kickoff); name the registrar

- [x] Parker's extra Monday work added as cards in **Accepted by Product Owner**: rubric (3), big-picture plan + command center (3), board polish + burndown setup (2), brand research (2) → **Spencer: raise burndown capacity to 176** (Edit sprint → Capacity)

- [x] Parker's time logged on Trello for **11 AM–5 PM (6 h)**: MoSCoW 1h · OKR 0.5h · rubric 1.25h · big-picture + command center 1.25h · board polish 1h · brand research 1h. Tonight: clock in live on the card you're working on.

- [x] Hand-drawn wireframes uploaded (Liam)
- [x] Parker's 6 Monday cards → **Done** (15 pts + MoSCoW/OKR) — burndown now 35 / 176
- [ ] 🔐 AWS step 0–1 started (account security + srca.life nameservers → Route 53) — *in progress*

- [x] James's 3 specs saved → `docs/specs/` (admin RBAC, field PWA, AI guardrails)
- [ ] **Repo structure** draft → [REPO_STRUCTURE.md](REPO_STRUCTURE.md) (one Express app: `/`, `/admin`, `/field`; merged schema; owners per folder) — repo confirmed: github.com/ParkerMorris11/INTEX, `app/` on branch `feature/app-scaffold` (scaffold building now)

## Tuesday — design, database, AWS
- [x] **Palette decision: flag colors** (navy #0B3A7E, blue #0051BA, green #1B6B33/#1E7B3A, lagoon #0A8FC7, yellow #FCD116 accent only) — colors only, never the flag's stripe/stars/layout. Ask SR&C if flag colors feel right for a nonprofit.
- [ ] **Logo remake** (keep the 3-figures + hand look, rebuild as clean original vectors + 2–3 signature details, then human Figma edit pass) → [plan](branding/LOGO_REMAKE_PLAN.md) — team picks palette + details, then branding studio draws, Liam/Parker hand-edit — **by Tue midday**
- [x] **Branding Round 1:** 5 directions (Neon ×2, GPT, Fable, Opus) in `docs/branding/concepts/`, compare page `round1-compare.html`; pro brand-book patterns in `docs/branding/PRO_GUIDELINE_PATTERNS.md`
- [ ] **Branding Round 2–3:** critique → pick 1–2 → 6 lockups + palette + fonts → pro-style brand guidelines + brand kit folder (`docs/branding/kit/`) — lock by **Tue midday** (Liam owns card) — *running in "SRCA branding studio" chat*
- [ ] **Spencer:** Tuesday planning before the screenshot: add 4 deferred cards, burndown capacity → 165, split big cards, Express repo before AWS
- [ ] **Liam:** screenshot Tuesday sprint before work; ⏸️ 3 AI design options + pick (**UI on hold** per Parker, until the logo is picked); book Wednesday's outside tester
- [ ] **Spencer:** schema session 9 AM → `schema.sql` by noon → 3NF Excel + surrogate keys tab + ERD
- [ ] **Parker:** repo scaffold first → VPC/RDS/Secrets Manager → hello-world live on HTTPS **by 11:59 PM** (buy a domain if `is404.net` fails by 6 PM)
- [ ] **James:** PWA shell + offline outbox; AI guardrails + 30 test inquiries
- [ ] **Liam:** export Tuesday PNG (3 designs, ERD, architecture, data flow)

## Wednesday — the spine, deployed
- [ ] **All:** field entry → review queue → live number + map pin, deployed by **2 PM**
- [ ] **Spencer:** screenshot burndown + Wednesday sprint before work; seed data + grader logins
- [ ] **Parker:** login, MFA, roles; working-page proof (URL + UI + DB row)
- [ ] **Liam:** public pages + map, 5-page review, user test ~5 PM, deck draft
- [ ] **James:** first airplane-mode run on a real phone tonight

## Thursday — prove it, document it, submit
- [ ] Feature freeze **noon**, last bug fix 6 PM, everything submitted by **9 PM**
- [ ] 10-entry airplane test, 30-inquiry AI test, tested DB restore, merged PR
- [ ] IS 402 files, IS 403 zip, IS 404 PDF, AI disclosure, Thursday FigJam (matrix cols 3–5, retro, honest self-eval, hours table)

## Friday — present
- [ ] Two full rehearsals with the airplane demo, cross-layer Q&A drill
- [ ] 11:30 AM KPMG lunch · 3:00 PM presentation (TNRB 1216, recheck) · peer evals by 11:59 PM

## Open decisions (team)
- [ ] Second AWS admin (default: Spencer)
- [ ] Buy a domain if `is404.net` fails (~$12)
- [ ] Move AI triage to Spencer, defer AI drafts/donor updates
- [ ] Who owns the AI disclosure (default: Liam)
- [ ] Send Devin the short question list
- [x] **Name: client wants SR&C** (brand, logo, copy) — website domain is **srca.life** (no "&" in domains; a small story for the pitch). Supersedes the earlier SRCA-everywhere call. Living docs renamed. ⚠️ Still says SR&C: live FigJam + Trello (human edit), branding concepts/logo text (branding chat)
- [x] MFA: once per new device for all staff roles, via expiring + revocable trusted devices (Parker, Mon; tightened after Sol review)
- [x] AI direction: build all 3 AI helpers via AWS Bedrock (no key to expire), ship them **off**; rules + reply templates + $0 donor fact sheet always on (Parker, Mon; Sol + Neon advised) · which AI helpers make it in decided Wed night
- [ ] Build decisions D1–D8 (field role, photos, map, currency, no NAT, app repo, load rebalance, AI provider) → [decision log](BUILD_COMMAND_CENTER.md#4-decision-log)

- [x] **Parker Trello hours: 8.0 h logged today ✅ (verified in the Time Tracker UI)** — Monday cards 3.5 h · Express repo 1.0 · Login/MFA 0.5 · Architecture 0.5 · 3 new cards for tonight's real work: UI/UX design system + 9-page mockup 1.0 · Client content + photo inventory 0.75 · Rubric review squad + master plan 0.75 (tracker stores a private + shared copy; both written)
- [x] **Parker Trello:** Express repo, Staff login/MFA, Architecture diagrams → In progress with work comments; 3 new pointed cards for tonight's work in In progress (ready for Liam's review) · ✅ 4 AWS cards reassigned to Spencer (Product Backlog, with status comment)

- [ ] ⚠️ **Wireframes: need 4 (one per person), board now has only 2** (re-check 11:15 PM → [BOARDS_REVIEW_MON_NIGHT_2.md](grading/BOARDS_REVIEW_MON_NIGHT_2.md)) → Parker, James, Spencer each sketch 1 screen + upload before the PNG export → [FIGJAM_REVIEW_MON_NIGHT.md](grading/FIGJAM_REVIEW_MON_NIGHT.md)

## 🌙 Tonight (Mon 8:30 PM → Tue 4:15 AM) → [TONIGHT_PLAN.md](TONIGHT_PLAN.md)
- 🎯 Parker: UI/UX + content + connect the 3 products end to end · **Spencer owns all AWS** (VPC, RDS, Secrets, Beanstalk, HTTPS on srca.life)
- 🎨 Neon · UI/UX direction → ✅ done: `docs/neon-ui/UI_DIRECTION.md` + `tokens.css` + 5 mockups (public home, admin dashboard, review queue, field list, field new entry; checked at 390 + 1280 px) + top 10 UI fixes
- 🧭 ChatGPT Sol · app structure → ✅ done: `docs/sol-plan/APP_STRUCTURE.md` (sitemap, 77 routes, connection map 3 connected / 2 partial / 0 missing, Mermaid diagrams) + block plan merged into TONIGHT_PLAN (AWS first)
- 🔎 Workflow · pro nonprofit design research → ✅ `NONPROFIT_SITE_STUDY.md` + **`SRC_DESIGN_SPEC_V2.md`** in `docs/design/research/` · ✅ [MOCKUP_CRITIQUE.md](design/research/MOCKUP_CRITIQUE.md) (10 reasons v1 looked template-y) + **[home-v2.html](design/research/home-v2.html)** (Fraunces serif + Montserrat, navy stat band, rise-line motif, colour panels per pillar, no invented facts) · 39 live sites studied · moodboard of 6 live sites ✅ `docs/design/research/moodboard.html` · **bar: we compete with 43 teams → premium look, Neon v1 mockups rejected as generic**
- 📚 Site content inventory → ✅ [SITE_CONTENT_INVENTORY.md](SITE_CONTENT_INVENTORY.md): 14 page groups, **~40% of content in hand** (copy + numbers yes; photos, people, legal, financials 0%), 28+ conflicts, 18 client asks · critic fixed 6 errors · ✉️ Devin email **draft only** → `updates/DEVIN_CONTENT_REQUEST_DRAFT.md` (review + send)
- ⚠️ Copy to fix (not backed by sources): Jobs page 'businesses run by widows', WASH 'in villages' (deck: at members' homes), Education 'local schools and teachers', '450' → '450+', one pin-rounding rule across privacy/map pages
- ☁️ AWS checked live (read-only, CloudShell) → [AWS_STATUS_AND_NEXT_STEPS.md](AWS_STATUS_AND_NEXT_STEPS.md) · ⚠️ change Parker's IAM password + turn on MFA (it was shared in chat)
- 🧪 Local site test: all 21 public/field/API routes 200, 404 works, `/admin` → login, live stats + Leaflet map load, no console errors · map shows 1 pin (baseline has no GPS yet)
- 🧰 Skills installed: **Impeccable** (design critique/polish, project `.claude/skills/`) + **Remix** (BuilderIO, `~/.claude/skills/`; its Design MCP needs `/mcp` → Authenticate) — reload Claude to use
- ✅ Fix round 1 → all 4 review P0s + Neon's top 5 closed; **23/23 tests pass**; 43/43 smoke checks; Build Review 2 (`docs/grading/BUILD_REVIEW_2.md`) found 1 new P0 (Preview-as-Role read leak) → fixed + tested; `.ebignore` added
- 📐 Complete website layout → ✅ [WEBSITE_LAYOUT.md](WEBSITE_LAYOUT.md) + `layout/` (50 sitemap rows, 19 public page types, 30 staff screens, Tue–Wed build order, 28 open SR&C items; 38 coverage + 36 design fixes applied)
- 🧾 Master prompt for any AI/teammate → [WEBSITE_MASTER_PROMPT.md](WEBSITE_MASTER_PROMPT.md)
- ⏸️ **PAUSED by Parker (~10:45 PM):** premium UI build workflow stopped mid-Build (some public/admin/field/auth view + CSS files may be partly restyled; resume from the script or re-run) · Sol layout review paused (not written)
- ⏭️ Next: **premium UI build + connect** (judged design directions → build from WEBSITE_LAYOUT.md with real content) once the layout plan lands → then Sol review

## 🧠 Neon review squad (10 × Gemini Neon, medium) → `docs/neon-review/` — ✅ all 10 done · self-scores now → projected: **IS 401 ~31 → 92–96** · **IS 402 38 → 92–96** (workbook, ERD, SQL script missing) · **IS 403 67 → 90–95** · IS 404 (not deployed) · no half-restyled files found
> Shared brief: [`neon-review/_REVIEWER_BRIEF.md`](neon-review/_REVIEWER_BRIEF.md): win vs 43 teams, problem-first, official brief (`WEBSITE_BRIEF_ARCHIVE.md`) + this morning's kickoff (`KICKOFF_NOTES_AND_TRANSCRIPT.md`) are the source of truth. Read-only; each writes one file.
- 🏆 Win strategy → ✅ [WIN_STRATEGY.md](neon-review/WIN_STRATEGY.md): win = one unbroken accountability spine (offline PWA → consent-gated review → live numbers + privacy-safe map on https://srca.life) + CFO-grade restraint (no NAT, AI built but off, smart scope cuts) · top moves: Monday hygiene + rotate IAM pw → deploy live by Tue night → IS 402 workbook/ERD/SQL → finish paused UI restyle → original logo + real-Android airplane test
- 📋 IS 401 → `IS401_REVIEW.md` · 🗃️ IS 402 → `IS402_REVIEW.md` · 💻 IS 403 → `IS403_REVIEW.md` · ☁️ IS 404 → `IS404_REVIEW.md` (+ PDF skeleton)
- 🌐 Public site → `PUBLIC_SITE_REVIEW.md` · 🛠️ Admin + RBAC → `ADMIN_PORTAL_REVIEW.md` · 📱 Field PWA → `FIELD_APP_REVIEW.md` (+ airplane-mode test script)
- 🤖 AI + security + handoff → `CLIENT_AI_SECURITY_REVIEW.md` (threat model, build vs buy, costs) · 🎨 Brand + presentation → `BRAND_PRESENTATION_REVIEW.md` (20-min plan, 12 judge Qs)
- 🧭 Workflow · **master action plan** (Fable + 10 Neon + tips → one ranked list with owners + deadlines, critic vs rubric) → ✅ done
- ✅ **Decision (Parker, Mon ~11:45 PM): logo ownership settled.** Parker drafted the first visual; the team claims the mark as its own. Ownership/provenance flags are closed (still list any AI tools used in the AI disclosure)
- 🎨 Brand guide v1 received → `docs/branding/brand-guide-v1/` (23 lockups × SVG/PNG/PDF, favicons, source, dev-kit CSS, PDF guide, rationale slide) · reviews 🚧 Neon → `NEON_BRAND_GUIDE_REVIEW.md` · Sol → `SOL_BRAND_GUIDE_REVIEW.md`
- 🧰 **Brand kit v2 ✅ built** → [brand-kit-v2/index.html](branding/brand-kit-v2/index.html) + `SRandC_Brand_Kit_v2.zip` (275 files): logo family, color + contrast matrix (167 cells verified), typography, spacing/grid, rise line, 24 px icons, UI components, voice, photo + consent, cultural fit, 12 templates (social, OG, letterhead, business card, impact sheet, 1-color flyer, email signature + auto-reply, 16:9 deck, field splash), dev-kit `brand.css` + head snippet · 345 links checked, 20+ fixes · ⚠️ its judges picked font pairing C → 🚧 switching to Parker's locked pick B (Fraunces + Montserrat) + re-QA + re-zip · open: 16 px favicon detail, `--space-4` rename before swapping into app/
- 📸 **Client photos ✅ downloaded** (Devin/Laura Cutler BYU Box folder, 43 files, 48 MB) → `docs/client-photos/`: `original/` · `web/` (1600 px JPG, EXIF/GPS stripped) · `web-1200/` (WebP, ~120 KB avg) · `thumbs/` · `contact-sheet.html` · + Company Profile PDF + Founders Bio · ✅ [PHOTO_CATALOG.md](client-photos/PHOTO_CATALOG.md): 32/41 usable publicly, hero picks (water-tank-3, small-business-classes, img-8955, office-team, home-construction + before/after), 33 with faces (15 with children) → per-person consent needed; gaps: no adult-only Education photo, no Humanitarian photos; LDS Church donor label on 8 tank photos → clear with SR&C · ✅ [CLIENT_DOCS_TEXT.md](client-photos/CLIENT_DOCS_TEXT.md): **legal reg. CT 134 of 2026 (Charitable Trust Act)**, Honiara office + PO box + phones + email, tagline **"Rising Together, Caring Forever"**, 5 core values, founders bio (Corey & Janis Lindley), committee governance, cash accounting + monthly reports · ⚠️ conflicts: docs list 4 program areas (Education, Housing Repair, Clean Water & Sanitation, Humanitarian Assistance) with no Job Creation; mission vs vision wording; Orchard vs Lindley Family funding; staff 110 vs 115 still open
- 🖼️ Gallery pick ✅ → **model Blue Forest (blueforest.org)** (25/30): sand bg, deep colour bands, big headings, proof panel with huge numbers split by 1 px rules, dot-before-label detail · runners-up Frontier (funder clarity, governance FAQ) + EON (map band) → [GALLERY_PICK.md](design/research/GALLERY_PICK.md)
- 🧭 **Master action plan ✅** → [MASTER_ACTION_PLAN.md](MASTER_ACTION_PLAN.md): thesis "Every number has a receipt" · 78 ranked actions w/ owners + deadlines · 15 requirement changes · cut list · run of show · critic fixed 20 issues (incl. deploy blockers: port 8080 health check, DB creds not wired to Secrets Manager, HTTPS listener commented out; `docs/` untracked in git)
- 🔍 Sol brand guide review ✅ → `branding/brand-guide-v1/SOL_BRAND_GUIDE_REVIEW.md`: contrast ratios all correct, single-colour exports verified · fixes: static zip + native downloads, PDF's 88 broken links, 16 px favicon + maskable icon, yellow focus ring · fonts: **Fraunces headlines + Montserrat body + League Spartan logo-only + system fonts in field app** (Neon + Sol agree)
- 📜 Thread Q&A log ✅ → [THREAD_QA_LOG.md](THREAD_QA_LOG.md): Q&A by topic, 51-entry decision log (5 superseded, marked), facts sheet, corrections, 34 open questions w/ owners · verified 25 claims (2 fixed), no secrets
- ⚡ **Decision (Parker): 1 MB / no-video rule = in-country users only.** Plan: one site, two speeds (lite-first for everyone; full cinematic layer for donors on good connections via Save-Data, connection, CloudFront country header, toggle) + S3/CloudFront for media → [ADAPTIVE_SITE_PLAN.md](ADAPTIVE_SITE_PLAN.md)
- 🎨 Neon (high) · **full SR&C site mockup in Blue Forest style** (original code — no copying their WordPress theme; MIT libs Barba/GSAP/Lenis/Swiper; real client photos; Home + Our Work + 3 pillars + Map + Accountability + About + Get Involved; smooth transitions; lite/full two speeds) → ✅ [docs/design/mockup-bf/](design/mockup-bf/index.html): 9 pages (Home, Our Work, Education, Water & Shelter, Jobs, Impact Map, Accountability, About, Get Involved), header A, Barba/GSAP/Lenis/Swiper (MIT, own code), lite/full two speeds + footer toggle, proof panel, [Waiting on SR&C] placeholders, 0 px overflow at 1280/390 · screenshots in `_shots/` · ⏭️ Parker review → then build into app/
- 🧭 Header options ✅ → **A · Clean white (44/50)** recommended: white bar above the photo, no dots, 5 tabs + yellow Donate, sand full-screen mobile menu; borrow: 'Menu' label (C), live stats in mobile menu (D), Staff sign-in link, inert background · C mega menu 41 · B navy 38 · D editorial 36 → [compare.html](design/research/headers/compare.html) · ⚠️ hero photo water-tank-3 shows the LDS Church donor label → pick another hero or confirm with SR&C
- ✅ **Decisions (Parker, Mon night):** header **A · Clean white** · fonts **Fraunces + Montserrat** (League Spartan logo-only, system fonts in field app) · **brief's 3 pillars** (Housing Repair under Clean Water & Shelter; Humanitarian Assistance mentioned on About) · **resume the UI build after reviewing Neon's mockup**
- ♿ **Flag colors kept + accessibility standard** → [design/ACCESSIBILITY_STANDARD.md](design/ACCESSIBILITY_STANDARD.md): allowed text/background pairs with ratios, yellow = Donate fill only (navy text), lagoon text = #07729F, navy/white focus rings, 13 WCAG 2.2 AA rules, check plan (axe 0 serious, Lighthouse ≥95, keyboard, 200% zoom, reduced motion, VoiceOver) — applies to the UI build + Neon mockup
- 💡 Tips from past INTEX students → [STUDENT_TIPS.md](STUDENT_TIPS.md): **winner = most rubric points** + presentation · read rubrics point by point in videos · business-impact story + data viz · clean/simple ERD (common point loss) · deploy early · each person owns an area for Q&A · record + rewatch the run-through
- 🖼️ Workflow · gallery pick (8 galleries: One Page Love, Websitevice, Awwwards, Dribbble, Double the Donation, 99designs, Orbit Media, High Mountain → shortlist 12 → 3 judges: donor trust / buildability / judge wow → screenshots) → ✅ done
- 🦉 **Fable · how we win** (winning thesis, bold requirement changes, cut list, 20-min run of show, Tue–Fri plan by owner, 10 ways we lose) → ✅ [FABLE_WIN_PLAN.md](FABLE_WIN_PLAN.md)
- 📅 Presentation slot: **Fri Dec 4, 3:00–3:45 PM, TNRB 1216** · everything due **Thu Dec 3, 11:59 PM**

## Running
> Defaults: new chats/agents run **Opus 5.5 · medium**; every chat's big output gets a **ChatGPT (Sol) review** before it's final.

- 🔤 Neon · name meaning research (Solomon / Rise / Care / old name "Bridge" → brand ideas) → `docs/branding/NAME_MEANING_RESEARCH.md` — ✅ done (5 concept seeds, 9 taglines, CARE International + Sol Bridge Ltd name-collision warnings); Sol review + hand-off once the Opus deep dive lands
- 🌊 Opus (medium) · Solomon Islands story deep dive (what's unique: lagoons, kastom, safe vs sacred symbols, flag/motto, SRCA's own story arc → brand themes + About-page story) → `docs/branding/SOLOMON_STORY_DEEP_DIVE.md` — ✅ done (top 2: "Water close to home", "First light"; About-page story; fixed 5 earlier facts)
- 🔎 ChatGPT Sol · reconcile + review both brand-story docs → `docs/branding/SOL_STORY_REVIEW.md` — ✅ done: lead "Water Close to Home", test "First Light", frangipani in reserve → handed to branding studio Round 2
- ✅ Workflow · app scaffold build → `app/` boots, migrates + seeds twice from scratch, every smoke check passes (home shows 105 / 977 / 110 / 65 from approved entries; roles, field sync, inquiries work; field app 110 KB) → `app/BUILD_STATUS.md` · review → `docs/grading/BUILD_REVIEW_1.md` (4 P0s) · full requirements list → `docs/REQUIREMENTS_PROGRESS.md` (**25% overall**, 266 items)
- ✅ Workflow · fix round 1 → done (see Tonight)
- 🎨 Neon · independent baseline build plan → `docs/neon-baseline/` (plan, sketches, `WHERE_I_DIFFER.md`) — ✅ done: flagged 5 cross-lane schema/route mismatches, Viewer can write to CRM, conflicts need their own table, invented pilot dates/revenue in seeds, tests next → being fixed in fix round 1
- Chat: Users × 3 products game plan (public site / admin / field app separation → `docs/USERS_AND_PRODUCTS_PLAN.md`)
- Chat: SRCA branding studio — **🎯 Logo-only; ⏸️ UI/mockups on hold. Round 2 story direction drawn (Sol story review = tiebreaker): ⭐ Water Close to Home (lead) · First Light v2 (alt) · Frangipani (reserve), no-orange palette → `docs/branding/concepts/round2-story-compare.html`. Sol review of the drawings 🚧 → appends to `docs/branding/SOL_BRAND_REVIEW.md`. Then Parker picks finalists**. Brief `docs/branding/BRAND_BRIEF.md` · concepts `docs/branding/concepts/` (compare page `round1-compare.html`) · patterns `docs/branding/PRO_GUIDELINE_PATTERNS.md` · Sol review will go to `docs/branding/SOL_BRAND_REVIEW.md`
- Chat: INTEX big-picture project plan → wrote `WHOLE_PROJECT_ON_A_PAGE.md` + `BUILD_COMMAND_CENTER.md`
- ✅ Sol review of the MFA + AI plan edits → `docs/grading/SOL_AI_PLAN_REVIEW.md` — *done, all 5 fixes applied*
- ✅ UI/UX + nonprofit inspiration guide (7 lenses, ~90 pages, 14 screens, 3 Tue design prompts) → `docs/design/UI_UX_INSPIRATION.md` — *done; links fact-checked*
- ✅ Sol check of the SRCA rename → `docs/grading/SOL_SRCA_RENAME_REVIEW.md` — *done, 3 fixes applied*
- ✅ Sol review of the UI/UX guide → `docs/grading/SOL_UIUX_REVIEW.md` — *done, all 8 fixes applied; guide is final*
- AI guidance: Sol → `docs/grading/SOL_AI_GUIDANCE.md` · Neon → `docs/grading/NEON_AI_GUIDANCE.md`
- Second opinions on both: ChatGPT Sol → `docs/grading/SOL_BUILD_REVIEW.md` · Gemini Neon → `docs/grading/NEON_BUILD_REVIEW.md`
- Chat: Simpli Soap memo review

## D4 · Public & Brand (Liam) · branch `d4/public-brand`
| Task | Status |
|---|---|
| 1. Brand kit v2 swapped in (tokens, favicons, logos, head tags) | ✅ `bfd4083` |
| Font decision (B vs C) | ✅ **C** (36/40 vs B 31/40), see `docs/branding/README.md` |
| 2. Header option A + 6 fixes | ✅ `b4d22d1` (done before the 9:06 stop) |
| 3. Content slots (`TODO(Liam)` for missing facts) | ⏸ Wednesday |
| 4. Accessibility (axe 0 serious/critical, table twin) | 🟡 table twin ✅ `d4a90cc`; final full audit + Lighthouse Wednesday |
| 5. Privacy page copy | ⏸ Wednesday |

- Tue 9:17 AM · ⏸ **Parked until Wednesday** (Parker 9:06: bare working site today, UI later). Builder #3 (content + privacy) cancelled before any edits. Pushed: `bfd4083` kit swap, `478044a` font C, `b4d22d1` header A + footer, `d4a90cc` map table twin. `npm test` (Node 22, Neon test DB): **67/68**; the 1 failure (`bootstrap.test.js` "no duplicate rows") also fails on the pre-D4 base `627d5f4` because other threads write to the shared Neon test DB during the run. Page weight 58 → 80–85 KB (logo, favicon, kit CSS). Handoffs to Wave 0: `csrf.js` `enumerable: true` sets a session cookie on every public page; `res.locals.proofStats` for the menu proof strip on every page.
- Tue 8:47 AM · Font decision: **C** (League Spartan headings, Fraunces italic quotes only, Montserrat body). Scored 36/40 vs B 31/40. Same typeface as the logo wordmark, lighter (12.6 KB vs 18–66 KB), matches every kit template. Screenshots: `docs/screenshots/font-{B,C}{,-mobile}.png`.
- Tue 8:45 AM · T1 done: kit v2 tokens, favicons and svgo-optimized logos (13 → 3 KB gzipped each) in the app. Baseline: 58 KB per public page, 0 serious/critical axe issues.

## Key links
- FigJam: https://www.figma.com/board/hft5SECR1xbEoyaEczGHqt
- Trello: https://trello.com/b/xs9etxoz/2026f-intex-4-07
- Build board: `docs/BUILD_COMMAND_CENTER.md` · Whole project: `docs/WHOLE_PROJECT_ON_A_PAGE.md`
- Scorecard: `docs/grading/SCORECARD.md` · Direction: `docs/BIG_PICTURE_DIRECTION.md` · Rubric: `docs/rubric/INTEX_REQUIREMENTS_AND_RUBRIC.md`
