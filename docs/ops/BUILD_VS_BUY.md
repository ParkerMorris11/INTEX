# SR&C Build-vs-Buy Rationale (`403-10`, `CL-F01`–`CL-F10`)

**TL;DR:** SR&C needs a low-bandwidth public site, an offline-capable field collection tool, a lightweight CRM, and transactional inquiry receipts—all inside one AWS account owned by SR&C, with zero per-seat SaaS lock-in. Building the Lite CRM and CMS into the existing Express/PostgreSQL app avoids per-seat SaaS fees and keeps donor, field, and consent data in one PostgreSQL database. Prices below are rough public list prices from memory, not quotes and not checked against a vendor page. They are estimates only. We have not totalled a monthly saving.

---

## 1. Decision Matrix

| Capability | Buy Option(s) | Build Option (What Is Built) | Recommendation & Why |
| --- | --- | --- | --- |
| **Lite CRM** | HubSpot Starter (rough list price, estimate only), Salesforce Nonprofit (10 free seats, high admin overhead) | Built into `/admin/crm` (`inquiries`, `contacts`, `inquiry_contacts`, `inquiry_notes`, `crm_followups`) | **Build (shipped).** SR&C receives low-to-moderate inquiry volume; built-in CRM enforces `crm:view_financials` masking, 5-business-day overdue tracking, email deduplication, and append-only `audit_logs` in the same DB. |
| **Website CMS** | WordPress / Webflow (paid plans plus hosting, estimate only) | Built into `/admin/site` (`cms_sections`, `cms_revisions`, `accountability_documents`) | **Build (shipped).** Keeps public impact stats directly tied to approved `field_entries` (`CL-B02`), enforces draft/publish separation, and avoids heavy plugin JS on Solomon Islands 3G connections. |
| **Transactional Email** | Mailchimp / SendGrid (paid plans, estimate only) | **Hybrid (built, not live):** Built-in `email_outbox` (`014_email_outbox.sql`) + **Buy AWS SES** (per-email pricing, see AWS pricing page; not checked) | **Buy transport (SES, planned), build queue.** Outbox retries/leases live in PostgreSQL. Email dispatch is built but switched off in production, and SES is still in sandbox. SPF/DKIM/DMARC setup is still pending (`CL-F09`). Nothing is sent to real recipients today. |
| **Hosting & DB** | Heroku / Render | **Buy AWS** (Elastic Beanstalk + RDS PostgreSQL + S3, `docs/is404/`) | **Buy AWS (owned by SR&C).** Infrastructure is documented in `docs/is404/`. Account transfer to SR&C is not documented there yet. |
