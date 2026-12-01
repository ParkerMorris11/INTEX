# Fall 2026 INTEX — Official Project Brief Archive

**Source:** https://intex.schuetzler.net/projects/intex-f26  
**Archived:** 2026-11-30

---

## INTEX Fall 2026: Solomon Rise & Care Association

INTEX is sponsored by KPMG, who are providing Friday’s lunch and prizes for the top teams.

### The Client
Solomon Rise & Care Association (SRCA) is a non-profit charitable association in the Solomon Islands, established in 2025. It was founded by a couple serving a mission there and now has about 115 employees. SRCA has no website or any internal or external web presence. A website will help SRCA attract donors and partners and more effectively serve those in need.

SRCA works across three pillars: education, basic human needs (clean water, shelter), and job creation. Its job-creation model is to start small businesses and hire community members, so they learn to hold a job before running a business of their own.

### Your Job
What follows is the client’s wishlist. Like many clients, he has already jumped to solutions. Your job is to work out the problems he’s trying to solve, then decide whether each solution he’s listed is the best one or whether a different version would fit SRCA better.

You have full latitude to change his requirements. Be thoughtful about the needs underneath each request, and explain your reasoning in your presentation.

---

## The Client’s Wishlist

The project has three parts: a **public site** for donors and partners, an **admin site** for SRCA staff, and a **mobile field app** that lets staff in the Solomon Islands record results where the work happens. Results shown on the public site should come from data staff record, not from text typed into a page.

### Users

| User | Needs from the site | Where and how they use it |
|---|---|---|
| Individual donors | Learn the mission, see results, propose partnership ideas, contact a named person | Mostly US, desktop and phone |
| Institutional funders | Learn the mission, see results, review governance, submit a proposal, contact a named person | Desktop; will check governance and reporting closely |
| Partners (universities, other NGOs, businesses) | Learn the mission, see results, propose partnership ideas, contact a named person, see a list of other partners | Desktop and phone |
| SRCA board and staff (US) | Manage inquiries, publish updates and results | Desktop, reliable internet |
| SRCA field staff (Solomon Islands) | Record project and business results, upload photos and stories | Low-cost Android phones; slow, costly, or no data outside Honiara |

### Logo and Branding
SRCA has no established visual identity. Create a new logo and brand to use across the website, field app, and printed materials.
- **Logo:** A full version and a compact icon version, each in color, one-color black, and one-color white. Must stay legible at small sizes (app icon, favicon) and print cleanly in one color on low-cost local printers.
- **Brand elements:** Color palette with accessible contrast, typography using free web fonts, and guidance on photo style.
- **Cultural fit:** Reflect the Solomon Islands respectfully.
- **Files and ownership:** Deliver editable source files plus SVG, PNG, and PDF exports. SRCA owns all rights to the logo and brand.

### Public Site
- **Home:** Mission, pillars of focus, headline results, leading photos (video later).
- **About:** History, board and leadership, legal status, current partners.
- **Our work:** One page per pillar with goals, projects, photos, success stories, and results.
- **Impact map:** Map of the Solomon Islands showing projects and businesses, with photos and details of each, fed by approved field app entries.
- **Our businesses:** One profile per SRCA business: what it does, people employed, start date, and progress toward self-sustaining.
- **Accountability:** Where the money goes, annual reports, governance documents.
- **Get involved:** Separate paths for donors, universities, and businesses, each ending at the inquiry form with the inquiry type already filled in.
- **University project board:** Open problems for university student teams. Teams apply, reviewers score applications against a rubric in the admin site, and approved teams receive funding released at milestones, with progress reports at each one.
- **Contact:** Named contact person(s) and the inquiry form.

### Admin Site
- Secure staff login with multi-factor authentication (use AI to help on this) and three roles: `admin`, `editor`, `viewer`.
- **Lite CRM:** Database of partners, donors, and anyone who submits the inquiry form.
  - Add notes and additional contacts to each record, assign an owner, and move through statuses: `New`, `Contacted`, `In conversation`, `Partner/Donor`, `Closed`.
  - Filter by type, status, pillar, and owner; export to CSV (admins only).
  - Auto-reply email to submitter; notify assigned staff member by email.
  - Spam protection and rate limiting; match repeat submitters to one contact by email.
  - Flag inquiries with no staff response after 5 business days.
- CRUD operations on all tables.
- Be creative and go the extra mile (think of what the client might want).
- **Site management:** Staff edit public pages, results, business profiles, and stories without a developer. Changes saved as drafts and published by an editor or admin, with version history.
- **Story and photo consent:** Each story and photo records who gave consent and when. Staff can withdraw an item and it comes off the public site. Photos of children need a guardian’s consent.

### Designing for the Solomon Islands
SRCA’s staff and community work in places where connectivity is limited and data is expensive. Research actual conditions in Honiara and the provinces, and design around what you find.

**Low bandwidth and mobile first**
- Design for a low-cost Android phone first, then scale up to desktop.
- Any page or screen used in the Solomon Islands stays **under 1 MB on first load**, with images compressed and resized automatically on upload.
- Pages are usable on a throttled slow 3G connection: main content readable **within 5 seconds**.
- No feature used in-country depends on video or large downloads.

**Field app (offline first)**  
A mobile web app (installable as a progressive web app) that lets field staff record results with no signal and sync later.
- Record: project visits, people served, business metrics (employees, hours, monthly revenue), photos with consent, GPS location, and a short note.
- Work offline: entries save on the phone and sync automatically when a connection returns. Photos upload in the background and resume if interrupted.
- Handle conflicts: if two people edit the same record before syncing, nothing is lost silently; staff see both versions and choose.
- Review before publishing: field entries land in the admin site for review. Only approved entries feed the public results, pillar pages, and impact map.
- Results from data: headline results on the public site are calculated from approved field entries, each with an as-of date.
- **Acceptance test:** A staff member can record **10 entries with photos in airplane mode**, reconnect, and see all of them in the admin site with nothing lost or duplicated.

### AI-Assisted Features
AI should save SRCA’s small staff time, with a person approving anything that goes out.
- **Inquiry triage:** Classify each new inquiry by type, pillar, and likely value, flag spam, and suggest an owner. Staff can override, and overrides are logged to measure accuracy.
- **Draft replies:** Draft a first reply to each inquiry for staff to edit and send. Nothing is sent automatically.
- **Donor updates from field data:** Turn approved field entries and stories for a period into a draft donor update or newsletter. Every figure in the draft links back to its source entry.

**AI Feature Requirements:**
- Human reviews and approves every AI output before it reaches anyone outside SRCA.
- No beneficiary personal information, and no photos without consent, are sent to an AI service.
- Document which AI service is used, what data it receives, its monthly cost, and how the feature behaves if the service is unavailable.
- Test accuracy on a sample of at least 30 real or realistic inquiries and report the results.

### Technical, Security, and Handoff
- **Build vs. buy:** For the CRM, site management, and email, compare building, configuring an existing tool, and buying one. Recommend one and justify it on cost, maintainability, and fit.
- **Running costs:** List every paid service and its monthly cost, and keep the total within the budget SRCA sets. SRCA owns all accounts and domains.
- **Security:** HTTPS, role-based access, MFA for staff, an audit log of who changed or exported what, and a short threat model.
- **Backups:** Automated daily backups, with one restore tested before launch.
- **Privacy:** Published privacy policy, consent on every form, and only the data SRCA needs.
- **Accessibility:** WCAG 2.2 AA (alt text, contrast, keyboard navigation, form labels).
- **Email delivery:** Auto-replies and notifications sent from SRCA’s domain with SPF, DKIM, and DMARC set up so they don’t land in spam.
- **Handoff:** Admin guide, technical README, and runbook for common tasks. Before sign-off, an SRCA staff member with no developer help publishes an update, approves a field entry, and exports the CRM.

### Draft Database Fields

#### Inquiry Form
| Field | Type | Required |
|---|---|---|
| Inquiry type (donor, funder, university, business, volunteer/mentor, other) | Dropdown | Yes |
| Name | Text | Yes |
| Email | Email | Yes |
| Phone | Text | No |
| Organization and role | Text | If not an individual |
| Country / state | Dropdown | Yes |
| Pillars of interest | Multi-select | Yes |
| Type of support (funding, student projects, mentoring, expertise, in-kind) | Multi-select | Yes |
| Giving range | Dropdown | Donors and funders only |
| University and program | Text | Universities only |
| Message | Long text | Yes |
| Newsletter opt-in | Checkbox | No |
| Consent to be contacted | Checkbox | Yes |
| Source page (captured automatically) | Hidden | Yes |

#### Field Entries
| Field | Type | Required |
|---|---|---|
| Project or business | Dropdown | Yes |
| Pillar | Dropdown | Yes |
| Entry type (visit, people served, business metrics, story) | Dropdown | Yes |
| Date | Date | Yes |
| Location (GPS) | Coordinates | Yes, captured automatically |
| Metrics (people served, employees, hours, monthly revenue) | Numbers | Depends on entry type |
| Photos | Image upload | No |
| Consent recorded for each person shown | Checkbox and name | If photos or a story |
| Note | Long text | No |
| Recorded by | Staff user | Yes, captured automatically |
| Review status (pending, approved, rejected) | Dropdown | Yes |

---

## Class Requirements

### IS 401: Project Management and Design
- Work in daily sprints. One Product Owner and one Scrum Master for the whole week; both are also developers.
- Copy the [2026F INTEX FigJam template](https://www.figma.com/board/fo97q2szO85yE9ZJ4fC0yj/2026F-INTEX-Figma-template?node-id=0-1&p=f&t=LR6wmbNThc3gAOZO-0) and [2026F INTEX Trello template](https://trello.com/b/SNRJ3PzG/2026f-intex-template).
- Read the whole FigJam board carefully (some screenshots must be taken before a sprint begins).
- Start with the Problem/Solution Matrix (first 2 columns Monday; finish Thursday).
- Each night: export that day’s FigJam section as PNG (`Export Selection > PNG > Export`), including the Problem/Solution Matrix on Monday and Thursday.
- All week in Trello: single backlog for all classes, single burndown chart across all columns, clock in on the exact card you are working on (only one at a time).

### IS 402: Database
- Determine data to store from description, client info, and questions.
- Normalize to **3NF** in Excel (one step per tab).
- Add surrogate keys (IDs) in a separate tab.
- Build an **ERD** showing all fields, types, relationships, cardinality, and optionality.
- Build a **PostgreSQL SQL script** that creates and populates the database.
- App reads and updates the database via SQL where appropriate.

### IS 403: Business Programming
- Professional public landing page and login controlling access to staff features.
- Logged-in users see at least one meaningful metric.
- Use cookies and call at least one external API.
- Comment code to explain decisions.

### IS 404: IT Infrastructure
- **High Level:** Deploy to AWS Beanstalk; team is collectively responsible for AWS costs; follow principle of least privilege.
- **VPC:** Non-overlapping CIDR from IS 404 labs (`10.10.0.0/16` — must not include `10.10.0.0`–`10.10.255.255`).
  - *Extra Credit (+1 pt):* Functioning CloudFormation IaC template to recreate foundational VPC components (subnets, security groups, IGW/NAT Gateway; DB and Beanstalk auto-created resources not required).
- **Beanstalk:** Load balanced across >1 AZ (min capacity may be `1`); custom DNS (not AWS default URL); HTTPS with HTTP-to-HTTPS redirect; GitHub link to merged PR from feature branch → `main`.
- **Database:** PostgreSQL-compatible (RDS or Aurora); DB credentials stored in AWS Secrets Manager and configured as Beanstalk environment properties.
- **PDF Deliverable Contents:**
  - Custom DNS URL
  - Full text of Beanstalk Saved Configuration file
  - Complete AWS CloudShell output of:
    ```bash
    VPC_ID="vpc-REPLACE_ME"
    aws ec2 describe-subnets --filters "Name=vpc-id,Values=$VPC_ID" \
      --query "Subnets[*].{Name:Tags[?Key=='Name']|[0].Value,SubnetId:SubnetId,AZ:AvailabilityZone,CIDR:CidrBlock,State:State}" \
      --output table

    aws ec2 describe-vpcs \
      --vpc-ids "$VPC_ID" \
      --query 'Vpcs[0].{VpcId:VpcId,IsDefault:IsDefault,PrimaryIPv4:CidrBlock,AssociatedIPv4CIDRs:CidrBlockAssociationSet[?CidrBlockState.State==`associated`].CidrBlock}' \
      --output json
    ```
  - Screenshot of AWS Aurora & RDS database table (DB identifier, status, role, engine, Region & AZ)
  - GitHub URL to merged PR (feature branch → `main`)
  - Handoff Documentation:
    - 2–4 sentences on why customer can trust the solution
    - Bulleted lists of security, reliability, and scalability features
    - Labeled architecture diagram (AZs, subnets, Beanstalk EC2/ALB, DB instances)
    - Traffic flow explanation (public internet clients → backend DB)
    - Health check & troubleshooting instructions
    - Bulleted list of all DB roles and all grants per role
    - Monthly AWS cost estimate range + documented assumptions
    - *(Optional Extra Credit)* CloudFormation VPC IaC template

---

## Presentation Format (40 Minutes)

| Part | Time | What Happens |
|---|---|---|
| Presentation and tech demo | 20 minutes | Your team presents (Pitch + Handoff) |
| Questions and answers | 5 minutes | Judges ask questions |
| Judge deliberation | 5 minutes | Team waits in the hall |
| Feedback | 5–10 minutes | Team returns for judges’ feedback |
| Judge break | 5 minutes | — |

---

## AI and Collaboration
- **Outside help:** Ask classmates/professionals for technical questions or feedback, but only team members do the work.
- **Use AI, own the result:** AI tools encouraged; team is responsible for understanding, testing, and handling edge cases.
- **Disclose AI use:** Submit an AI disclosure explaining what AI was used for and what you did yourselves.

---

## Schedule

| When | What | Where |
|---|---|---|
| Mon 11/30, 9:00 AM | INTEX kickoff | W408/410 |
| Thu 12/3, 11:59 PM | Everything due | — |
| Fri 12/4, 11:30 AM | Student lunch, provided by KPMG | W408/410 |
| Fri 12/4, assigned slot | Presentations to judges | See table below |
| Fri 12/4, 11:59 PM | Peer evaluations due | — |

---

## Service Project: Small Business Idea Contest (Separate from INTEX)
- **The "Anyone, Anywhere" Challenge:** One-page pitch for a social impact startup or small business helping Solomon Islanders learn, earn, or grow in their own communities.
- Cover: target audience & problem, solution, local fit (connectivity, cost, power, language), financial sustainability & job creation, and how SRCA could help launch it.
- Tech is optional; if used, must work on inexpensive phones with unreliable internet and electricity.
- Judged by **Orchard Charities** on impact, local fit, sustainability, and feasibility; top 3 teams win prizes.
- **Due Monday at 2:00 PM** via the INTEX site.

---

## Presentation Schedule (Fri Dec 4, MST)
*Note: Faculty may update this on Friday morning — recheck before presenting.*

| Time | TNRB 1272 | TNRB 2106 | TNRB 2124 | TNRB 2156 | TNRB 2256 | TNRB 2325 | TNRB 1216 | TNRB 1244 | TNRB 1401 | TNRB 2220 | TNRB 3319 | TNRB 1439 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **12:30–1:15 PM** | 4-08 | 2-01 | 3-06 | 4-04 | 4-09 | 1-08 | 3-08 | fake group (professors) | 2-03 | 4-10 | 2-04 | 3-04 |
| **1:15–2:00 PM** | 3-10 | 2-07 | 4-01 | 4-02 | 1-02 | 1-06 | 4-11 | 4-05 | 2-09 | 1-09 | 3-09 | 2-11 |
| **2:15–3:00 PM** | 3-01 | 1-12 | 2-10 | 3-07 | 3-02 | 1-10 | 2-08 | 2-05 | 1-11 | 4-03 | 2-06 | 1-04 |
| **3:00–3:45 PM** | 1-05 | 2-02 | 1-01 | 3-03 | 1-03 | 4-06 | 4-07 | 1-07 | 3-05 | — | — | — |
