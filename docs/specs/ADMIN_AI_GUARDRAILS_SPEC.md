# SRCA Admin Portal: AI Integration & Privacy Guardrails Specification

> **Out of date (checked Tue Dec 1).** This was the design before the build. The code differs: the AI service is Amazon Bedrock (Nova Lite), off by default, and it receives categories and counts only, never message text. Trust `app/src/services/ai/` and [`../guidelines/EVALS.md`](../guidelines/EVALS.md). `docs/ai/AI_PRODUCT_SPEC.md` (slice `07.4`) will replace this file.

- **Client:** Solomon Rise & Care Association (SRCA) — Solomon Islands Nonprofit
- **Scope:** Admin Portal (`/admin`) AI Workflows Only (Zero AI in public site or offline `/field` PWA)
- **Model & API Architecture:** Stateless Server-Side Structured Outputs (JSON Schema) via Gemini 2.5 Flash-Lite or GPT-4o-mini (Zero-Data-Retention / API opt-out enabled)
- **Projected Operating Cost:** ~$0.50–$2.00 USD / month (at ~200 inquiries and ~4 donor updates/month)

---

## 1. Architectural Scope & "Fall in Love with the Problem" Rationale

### 1.1 Why AI Lives Exclusively on the Admin Side (`/admin`)
- **Offline Field Isolation:** Solomon Islands field workers operate on low-cost Android phones without reliable data outside Honiara. Zero AI calls, SDKs, or UI scripts are permitted in `/field` or `/field/login` so offline capture and `< 1 MB` load budgets remain completely unaffected.
- **Targeted Admin Time-Savers:** SRCA's small US administrative team faces three manual bottlenecks: sorting incoming partner/donor inquiries before the 5-business-day SLA expires, writing personalized first replies, and synthesizing approved field records into verified donor newsletters.

### 1.2 State-of-the-Art Integration Pattern
- **Strict Structured Outputs (JSON Schema Enforcement):** Do not rely on fragile regex parsing of free-text LLM responses. Use provider-native **Structured Outputs / JSON Schema** mode so every classification response conforms 100% to a typed contract.
- **Deterministic Grounding & Citation Tagging:** For donor updates, pass a serialized JSON array of pre-approved database rows with explicit `entry_id` keys, instructing the model to attach `[Source: Entry #<id>]` to every figure or claim and forbidding extrapolation beyond supplied records.
- **Stateless Zero-Retention API Calls:** Configure API requests with zero-data-retention / no-training headers so SRCA payloads are never logged or used to train third-party foundation models.

---

## 2. Hard Privacy & PII Sanitization Firewall (Pre-AI Filter)

**CRITICAL RULE:** Never pass sensitive personal data, unconsented stories, or raw photos to any external AI service. All AI requests must pass through a server-side `sanitizeForAI()` middleware function before leaving AWS.

### 2.1 Strict Data Allowlist vs. Blocklist
| Data Category | Permitted to Send to AI? | Sanitization & Handling Rule |
| :--- | :--- | :--- |
| **Beneficiary Names, Ages, & Identifiers** | **NEVER** | Strip all beneficiary names (`person_name`, `guardian_name`) and replace with generic labels (`"a community student"`, `"a local apprentice"`) before prompting. |
| **Unconsented Field Entries / Photos** | **NEVER** | Query filter must enforce `review_status = 'approved' AND is_public = TRUE` and verify an active, non-withdrawn `consent_records` row (`withdrawn_at IS NULL`). Never send binary photos or S3 URLs to the AI. |
| **Exact GPS Coordinates & Internal Notes** | **NEVER** | Omit `gps_lat`, `gps_lng`, `reviewer_note`, and internal `inquiry_notes` from AI payloads. Use only generalized `province_or_area`. |
| **Inquiry Submitter Contact Info** | **STRIPPED BEFORE AI** | Strip `email`, `phone`, and `full_name` before sending inquiry text to the LLM. Inject `[Submitter Name]` placeholder into the prompt and re-hydrate the real name locally on the server after the AI returns the draft. |
| **Sensitive Financial Amounts** | **GENERALIZED ONLY** | Pass only categorical `giving_range` tiers (e.g., `"$1,000–$5,000"`) if present; never send internal bank details, `monthly_revenue`, or exact donor ledger histories. |
| **Safe Metadata Sent to AI** | **ALLOWED** | `inquiry_type`, `support_types`, `giving_range` tier, scrubbed `message` text, generalized `province_or_area`, and approved aggregate metrics (`people_served`, `active_employees`, `hours_worked`). |

### 2.2 Regex PII Scrubber (Inquiry Free-Text Protection)
Because public visitors may type phone numbers or email addresses inside the free-text `message` box, run a server-side scrubber prior to the API call:
- Replace email patterns (`/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g`) with `[REDACTED_EMAIL]`.
- Replace phone patterns (`/(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g`) with `[REDACTED_PHONE]`.

---

## 3. Contextual In-App AI Transparency Notice (Just-in-Time Disclosure)

- **Visibility Scope:** Display AI explanations **only inside `/admin`** (never on the public site or `/field`) and **only at the moment a staff member interacts with an AI-assisted feature** (contextual disclosure rather than cluttered banners across unrelated tabs).
- **Exact UI Placement & Copy:**
  1. **Inquiry Triage & Draft Reply Panel (`/admin/crm/inquiries/:id`):** Render a compact, collapsible info badge (`ⓘ How AI assists here`) directly above the AI Triage card and Draft Reply editor:
     > *"AI Assist: Categorizes inquiry type, pillar, and spam likelihood, and drafts a starting reply using scrubbed inquiry text. Personal contact details, donor financials, and beneficiary records are stripped before processing. Nothing is sent until you review, edit, and click Approve & Send."*
  2. **Donor Update Generator Modal (`/admin/cms/updates/generate`):** Render a contextual disclosure notice inside the generator modal right before the user clicks **Generate Draft**:
     > *"AI Assist: Summarizes only approved, publicly consented field entries from your selected dates into an editable newsletter draft with source links. Unconsented stories, photos, and beneficiary identities are never shared with the AI service."*

---

## 4. Three Core Admin AI Workflows

### 4.1 Workflow A: Automated Inquiry Triage & Override Logging
- **Trigger:** Runs asynchronously on new public inquiry submission (`POST /api/public/inquiries`) after saving the raw inquiry to PostgreSQL.
- **AI Task (Structured JSON Output):**
  - `suggested_inquiry_type`: `'donor' | 'funder' | 'university' | 'business' | 'volunteer_mentor' | 'other'`
  - `suggested_pillar_slug`: `'education' | 'basic-human-needs' | 'job-creation' | 'general'`
  - `partnership_fit`: `'high_fit' | 'standard' | 'needs_clarification'` (explainable category instead of arbitrary dollar guessing)
  - `is_spam_suspected`: `boolean` + `spam_reason` (`string | null`)
  - `suggested_owner_role`: `'Website & Content Admin' | 'Field Publisher' | 'Master / Super Admin'`
- **Human-in-the-Loop & Override Tracking:**
  - Display AI suggestions as badges in the inquiry detail view alongside an **"Accept Suggestions"** button or manual dropdown overrides.
  - Whenever a staff member changes `inquiry_type`, `pillar`, `assigned_owner_id`, or marks/unmarks spam differently from the AI's stored JSON suggestion, automatically write an entry to `audit_logs` (`action_type = 'AI_TRIAGE_OVERRIDE'`) capturing `{ field_changed, ai_value, human_value }` to measure model accuracy over time.

### 4.2 Workflow B: Human-Approved First-Reply Drafting
- **Trigger:** Runs alongside inquiry triage (if `is_spam_suspected = false`) or on-demand when an admin clicks **"Regenerate Draft Reply"**.
- **Strict Separation from Fixed Auto-Reply:**
  - The system's **fixed, non-AI acknowledgment email** still sends automatically upon submission (and does *not* clear the 5-business-day overdue flag).
  - The AI-generated reply is saved strictly to `inquiries.ai_draft_reply` (`ai_draft_status = 'pending_review'`) and is **never sent automatically**.
- **UI & Send Gate:**
  - Display the draft inside a clearly labeled textarea (**"AI-Suggested First Reply (Draft — Requires Human Approval)"**) with a mandatory confirmation button: **"Approve & Send Reply"**.
  - Clicking **Approve & Send Reply** dispatches the edited message via SRCA's transactional email API, sets `ai_draft_status = 'approved_sent'`, updates `last_human_response_at = NOW()` (clearing the 5-day SLA flag), and logs the send in `audit_logs`.

### 4.3 Workflow C: Verified Donor Update & Newsletter Generator
- **Trigger:** Admin with `cms:edit` navigates to **Site Editor -> Donor Updates** and clicks **"Generate Draft from Field Data"**, selecting a `start_date`, `end_date`, and optional `pillar_id`.
- **Database Query Gate (Strict Consent & Approval Filter):**
  ```sql
  SELECT fe.entry_id, fe.entry_type, fe.entry_date, pb.name AS project_name,
         pb.province_or_area, p.name AS pillar_name, fe.people_served,
         fe.encounter_type, fe.active_employees, fe.hours_worked, fe.note
  FROM field_entries fe
  JOIN projects_businesses pb ON fe.project_business_id = pb.project_business_id
  JOIN pillars p ON pb.pillar_id = p.pillar_id
  WHERE fe.review_status = 'approved'
    AND fe.is_public = TRUE
    AND fe.entry_date BETWEEN $1 AND $2
    AND (
      fe.entry_type <> 'story'
      OR EXISTS (
        SELECT 1 FROM consent_records cr
        WHERE cr.field_entry_id = fe.entry_id AND cr.withdrawn_at IS NULL
      )
    );
  ```
- **Citation Linking & Draft Storage:**
  - Instruct the LLM to produce Markdown/HTML where every metric or story reference includes a clickable source link `[Entry #<entry_id>](/admin/field-entries/<entry_id>)`.
  - Save the generated text into `cms_sections` / `cms_revisions` with `status = 'draft'` so a human editor must verify all source links and click **Publish** before it appears publicly or is exported for a donor newsletter.

---

## 5. Graceful Outage & Failure Handling

AI availability must never block SRCA's core CRM or CMS operations:
- **Timeout & Retry Policy:** Enforce a strict **8-second timeout** on all AI API calls (with 1 automatic retry on `HTTP 429/503`).
- **Fallback Behavior When AI Service Is Down or Unconfigured:**
  1. **Inquiry Submission:** Still saves the inquiry in PostgreSQL, sends the fixed non-AI acknowledgment email, applies deterministic fallback routing (mapping `inquiry_type` directly to a default staff owner), and sets `ai_triage_status = 'unavailable'`.
  2. **Admin UI:** Displays a calm inline notice (*"AI assistant is temporarily unavailable — manual triage and reply editing remain active"*) with an empty reply editor ready for manual typing and a **"Retry AI Draft"** button.

---

## 6. Database Schema Additions (PostgreSQL Migration)

Run this additive migration on top of the base SRCA PostgreSQL schema (`srca_admin_requirements.md`) to store AI triage outputs, draft states, and accuracy evaluation logs without altering existing tables destructively:

```sql
-- ============================================================================
-- SRCA AI INTEGRATION ADDITIVE MIGRATION (POSTGRESQL)
-- ============================================================================

ALTER TABLE inquiries
    ADD COLUMN IF NOT EXISTS ai_triage_status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (ai_triage_status IN ('pending', 'completed', 'unavailable', 'skipped_spam')),
    ADD COLUMN IF NOT EXISTS ai_triage_json JSONB NULL,
    ADD COLUMN IF NOT EXISTS ai_is_spam_suspected BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS ai_draft_reply TEXT NULL,
    ADD COLUMN IF NOT EXISTS ai_draft_status VARCHAR(25) NOT NULL DEFAULT 'none'
        CHECK (ai_draft_status IN ('none', 'pending_review', 'approved_sent', 'discarded')),
    ADD COLUMN IF NOT EXISTS ai_model_used VARCHAR(60) NULL,
    ADD COLUMN IF NOT EXISTS ai_processed_at TIMESTAMPTZ NULL;

CREATE TABLE IF NOT EXISTS ai_usage_logs (
    ai_log_id BIGSERIAL PRIMARY KEY,
    workflow_type VARCHAR(40) NOT NULL CHECK (workflow_type IN ('inquiry_triage', 'reply_draft', 'donor_update')),
    reference_id INT NULL, -- inquiry_id or revision_id
    provider_model VARCHAR(60) NOT NULL,
    prompt_tokens INT NOT NULL DEFAULT 0,
    completion_tokens INT NOT NULL DEFAULT 0,
    latency_ms INT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL CHECK (status IN ('success', 'timeout', 'error')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_created_at ON ai_usage_logs(created_at DESC);
```

---

## 7. Pre-Handoff AI Documentation & 30-Inquiry Evaluation Deliverable

To satisfy SRCA's governance and course handoff requirements, include a section in the technical README covering:
1. **Service & Cost Ledger:** Exact provider/model name, zero-retention API configuration, list of allowed vs. stripped fields, and monthly cost estimate (`~$0.50–$2.00/mo`).
2. **30-Inquiry Benchmark Test:** Run an evaluation script (`scripts/evaluate_ai_triage.js` or `.py`) against **30 realistic test inquiries** (covering donors, funders, universities, businesses, and spam). Report:
   - Pillar & Inquiry Type classification accuracy (`%`)
   - Spam detection precision/recall (`%`)
   - Override rate and verification that zero PII leaked into logged outbound AI payloads.