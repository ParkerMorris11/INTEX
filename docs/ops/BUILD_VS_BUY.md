# SR&C Build-vs-Buy Rationale (`403-10`, `CL-F01`–`CL-F10`)

**TL;DR:** SR&C needs a low-bandwidth public site, an offline-capable field collection tool, a lightweight CRM, and transactional inquiry receipts—all inside one AWS account owned by SR&C, with zero per-seat SaaS lock-in. Building the Lite CRM and CMS into the existing Express/PostgreSQL app saves ~$60–$200+/month vs. commercial SaaS while keeping donor, field, and consent data in one PostgreSQL database.

---

## 1. Decision Matrix

| Capability | Buy Option(s) | Build Option (What Actually Shipped) | Recommendation & Why |
| --- | --- | --- | --- |
| **Lite CRM** | HubSpot Starter (~$15–$20/seat/mo), Salesforce Nonprofit (10 free seats, high admin overhead) | Built into `/admin/crm` (`inquiries`, `contacts`, `inquiry_contacts`, `inquiry_notes`, `crm_followups`) | **Build (shipped).** SR&C receives low-to-moderate inquiry volume; built-in CRM enforces `crm:view_financials` masking, 5-business-day overdue tracking, email deduplication, and append-only `audit_logs` in the same DB. |
| **Website CMS** | WordPress / Webflow ($14–$29/mo + plugins + separate hosting) | Built into `/admin/site` (`cms_sections`, `cms_revisions`, `accountability_documents`) | **Build (shipped).** Keeps public impact stats directly tied to approved `field_entries` (`CL-B02`), enforces draft/publish separation, and avoids heavy plugin JS on Solomon Islands 3G connections. |
| **Transactional Email** | Mailchimp / SendGrid ($15–$20/mo) | **Hybrid:** Built-in `email_outbox` (`014_email_outbox.sql`) + **Buy AWS SES** (~$0.10 per 1,000 emails) | **Buy transport (SES), build queue.** Outbox retries/leases live in PostgreSQL; SES handles SPF/DKIM/DMARC deliverability for pennies per month. |
| **Hosting & DB** | Heroku / Render | **Buy AWS** (Elastic Beanstalk + RDS PostgreSQL + S3, `docs/is404/`) | **Buy AWS (owned by SR&C).** Infrastructure, costs, and account transfer are documented in `docs/is404/` (externally owned). |
