# INTEX Fall 2026 (SRCA): simple checklist
Due Thu Dec 3, 11:59 PM MT · Present Fri Dec 4, 3:00–3:45 PM, TNRB 1216 · Peer evals Fri 11:59 PM

## Brand
- [ ] Logo: full + compact icon, each in color / black / white
- [ ] Icon legible as favicon/app icon; prints in one color
- [x] Color palette with accessible contrast
- [x] Free web fonts
- [ ] Photo style guidance
- [ ] Respectful Solomon Islands cultural fit
- [ ] Source files + SVG, PNG, PDF exports

## Public site
- [ ] Home: mission, pillars, headline results, photos
- [ ] About: history, board/leadership, legal status, partners
- [ ] Our work: one page per pillar (goals, projects, photos, stories, results)
- [ ] Impact map of Solomon Islands from approved field entries
- [ ] Our businesses: one profile each (what, employees, start date, progress)
- [ ] Accountability: where money goes, annual reports, governance docs
- [ ] Get involved: donor / university / business paths → inquiry form prefilled
- [ ] University project board: apply, rubric scoring in admin, milestone funding + reports
- [ ] Contact: named person(s) + inquiry form
- [ ] Results come from field data, not typed text

## Inquiry form fields
- [ ] Type, name, email, country/state, pillars, support type, message, consent (required)
- [ ] Phone, newsletter opt-in (optional)
- [ ] Org/role if not individual; giving range for donors/funders; university/program for universities
- [ ] Source page captured automatically

## Admin site
- [ ] Login with MFA
- [ ] Roles: admin, editor, viewer
- [ ] Lite CRM: partners, donors, everyone who submits the form
- [x] Notes + extra contacts per record; assign owner
- [ ] Statuses: New → Contacted → In conversation → Partner/Donor → Closed
- [ ] Filter by type, status, pillar, owner
- [ ] CSV export (admins only)
- [ ] Auto-reply to submitter; email the assigned owner
- [ ] Spam protection + rate limiting
- [ ] Repeat submitters matched to one contact by email
- [ ] Flag inquiries with no response after 5 business days
- [ ] CRUD on all tables
- [x] Staff edit pages/results/businesses/stories: drafts → editor/admin publishes, version history
- [x] Consent recorded (who, when) for every story/photo
- [ ] Withdraw an item → it leaves the public site
- [ ] Children's photos need guardian consent
- [x] Extra mile features

## Low bandwidth / mobile first
- [ ] Designed for cheap Android first
- [ ] In-country pages under 1 MB first load
- [ ] Images auto-compressed/resized on upload
- [ ] Main content readable in 5 s on slow 3G
- [x] No in-country feature needs video/large downloads

## Field app (PWA, offline first)
- [ ] Installable PWA
- [x] Record visits, people served, business metrics, photos + consent, GPS, note
- [ ] Field entry fields: project/business, pillar, entry type, date, GPS, metrics, photos, consent names, note, recorded by, review status (pending/approved/rejected)
- [ ] Saves offline, auto-syncs when back online
- [ ] Photos upload in background and resume
- [ ] Conflicts: both versions shown, staff choose, nothing lost
- [ ] Entries go to admin for review; only approved show publicly
- [ ] Headline results calculated from approved entries with as-of date
- [ ] Test: 10 entries with photos in airplane mode → reconnect → all 10 in admin, no loss/dupes

## AI features
- [ ] Inquiry triage: type, pillar, value, spam flag, suggested owner
- [ ] Staff override, overrides logged for accuracy
- [ ] Draft replies (never auto-sent)
- [x] Donor update drafts from approved field data; every figure links to its source entry
- [x] Human approves every AI output going outside SRCA
- [ ] No beneficiary PII or unconsented photos sent to AI
- [x] Doc: AI service, data sent, monthly cost, fallback if down
- [ ] Accuracy test on 30+ inquiries with results

## Technical / security / handoff
- [x] Build vs buy for CRM, site management, email (recommend + justify)
- [ ] Every paid service + monthly cost, within SRCA budget; SRCA owns accounts/domains
- [x] HTTPS, role-based access, staff MFA
- [ ] Audit log of changes and exports
- [ ] Short threat model
- [ ] Daily automated backups + one restore tested
- [ ] Published privacy policy, consent on every form, minimal data
- [ ] WCAG 2.2 AA: alt text, contrast, keyboard nav, form labels
- [ ] Email from SRCA domain with SPF, DKIM, DMARC
- [ ] Admin guide, technical README, runbook
- [ ] Staff member alone: publishes an update, approves a field entry, exports CRM

## IS 401 (project management)
- [ ] Product Owner + Scrum Master named (both also devs)
- [ ] Copied FigJam + Trello templates
- [ ] Problem/solution matrix: cols 1–2 Monday, rest Thursday
- [ ] Daily FigJam section exported as PNG each night (matrix with Mon + Thu)
- [ ] Time-sensitive screenshots taken on time (e.g. before sprint starts)
- [ ] Trello backlog holds ALL classes' work
- [ ] One burndown chart for the week, covering every card
- [ ] Always clocked in on the one card you're working on

## IS 402 (database)
- [ ] Normalize to 3NF in Excel, one step per tab
- [ ] Surrogate keys in a separate tab
- [x] ERD: all fields + types, relationships, cardinality, optionality
- [ ] SQL script creates + populates PostgreSQL DB
- [ ] App reads/updates DB with SQL

## IS 403 (business programming)
- [ ] Professional public landing page
- [ ] Login controls staff features
- [ ] Logged-in users see at least one meaningful metric
- [ ] Uses cookies
- [x] Calls at least one external API
- [ ] Code comments explain decisions

## IS 404 (infrastructure)
- [x] Deployed on Elastic Beanstalk
- [ ] Least privilege everywhere
- [x] VPC CIDR not in 10.10.0.0/16
- [x] Load balanced, multi-AZ capable
- [ ] Custom domain
- [x] HTTPS + HTTP→HTTPS redirect
- [ ] Merged PR feature branch → main on GitHub
- [x] PostgreSQL on RDS/Aurora
- [x] DB creds as Beanstalk env properties, values from Secrets Manager
- [ ] Extra credit: CloudFormation VPC template (subnets, SGs, NAT/IGW)
- [ ] PDF: URL, saved config text, CloudShell subnet + VPC outputs, RDS page screenshot, merged PR URL
- [x] PDF handoff: 2–4 sentence trust summary; security / reliability / scalability bullets
- [x] PDF: labeled architecture diagram (AZs, subnets, EC2, ALB, DB) + traffic flow explanation
- [x] PDF: health check + troubleshooting instructions
- [x] PDF: DB roles and grants
- [x] PDF: monthly cost range + assumptions

## Presentation (20 min + 5 Q&A)
- [ ] Story built around SRCA's problems
- [ ] Demo for each visitor type and staff
- [ ] Explain changed requirements and why
- [ ] Handoff: system parts, data flow, how to change/extend
- [ ] Honest: done, not done, known issues
- [ ] Accounts, access, costs to keep it running
- [ ] Everyone can explain any part

## Other
- [ ] AI disclosure statement
- [ ] Peer evaluations (Fri 11:59 PM)
