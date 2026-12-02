- **Keep rules and manual drafts on; ship all three AI features off.** Demo real AI on synthetic data, then let SR&C opt in.
- **Use Sydney Bedrock with the Beanstalk instance role.** No AI key to rotate; when AI stops working, staff can keep working without fixing it.
- **Send only approved structured data.** Test triage on 30+ labeled inquiries; make the app—not the model—insert donor figures and source links.

### 1. Architecture and handoff

Use on-demand Nova Lite (`amazon.nova-lite-v1:0`) via Bedrock `Converse` in `ap-southeast-2`, not an APAC cross-region profile. Smoke-test from deployed Beanstalk on Tuesday. Give its EC2 instance role permission to invoke only the chosen model and required Bedrock project resource. The SDK uses temporary credentials; inference appears on the same AWS bill. A direct API key adds a secret, rotation, and separate billing. If Sydney access fails, keep AI off rather than add a paid network path or another provider.

Save the inquiry and rules result before any AI call. Use separate staff-only actions, one attempt, and abort after 3 seconds for triage or 8 for drafts. Validate outputs; on timeout, denial, throttling, or invalid output, keep rules or editable templates. Cache successful suggestions in PostgreSQL per record, approved input revision, model, and prompt version; never regenerate on page load. The admin kill switch stops new calls. Show “Off,” “Ready,” “Unavailable — use rules/templates,” or “Monthly limit reached.” Route retirement notices to the AWS account owner. Retired models fail; don't auto-switch. Staff need no fix to continue; restoring AI requires a maintainer to approve the replacement, update model configuration/IAM and pricing, and rerun tests.

Reserve one of 500 monthly calls in PostgreSQL atomically before each attempt; don't refund timeouts. Use bounded fields and short fixed prompts; verify worst-case input stays under 2,000 tokens (including instructions) and set the output cap to 400. Skip AI if limits can't be enforced. Add a Bedrock-filtered AWS Budgets email at $1. The call cap blocks app usage; the delayed alarm is not a hard AWS billing cap.

### 2. Defaults

**Triage OFF:** rules suggest type, pillar, value, spam and owner; staff can request AI suggestions after opt-in. Map owner from editable local routing, never staff names sent to AI. **Replies OFF:** templates stay available; AI only fills an editable draft. **Donor updates OFF:** build a sourced update manually with optional AI wording. Only explicit staff approval can send/publish; log who and when. A hard app cap controls usage, not privacy or quality. Keep off until SR&C approves the data flow and the test shows useful lift. Skip personal AI copy/paste; it bypasses these controls and doesn't satisfy integrated drafting.

### 3. Estimated monthly inference (USD)

Sydney standard rates: **$0.063 per million input tokens; $0.252 per million output tokens**. Assume 30–200 inquiries, one triage (450 input/120 output) and one reply (450/250) each, plus one update (2,000/400). Math: `inquiries × $0.00014994 + $0.0002268` ≈ **$0.005–$0.031/month**. At 500 maximum-sized attempts, about **$0.12** at these rates. Off = **$0** inference. Excludes hosting, network changes, and taxes; recheck rates on model change.

### 4. Privacy and source links

Don't strip arbitrary prose with regex. Build outbound payloads from server-side allowlists: validated categories, ranges and signal bands; donor updates get only separately approved non-identifying tags and safe aggregates. Exclude names, contact details, raw notes/messages, precise locations, small identifying counts, and all media/URLs. Reject unknown or unsafe values before calling. Keep prompt logging off and confirm retention settings. The model drafts prose; the app inserts approved values and staff-only source links from the database, rejecting model-written figures. Recheck source approval before using cached drafts. Test the captured outbound payload with seeded private details and photo links.

### 5. About 12 hours, assuming the inbox and approvals exist

Spend 2h on deployed access, rules and override audit; 4h on the shared adapter, safe payloads, switch/cap and triage; 3h on the paired test, fallback checks and handoff; 3h on the reply button, then donor draft if time remains. Label 30+ realistic inquiries independently; report rules vs. AI type/pillar/value/owner accuracy, spam precision/recall, and fallback count. Check that concurrent clicks cannot exceed the cap and AI cannot send anything. Cut donor AI first, reply AI second, then AI triage if unsafe or unavailable. Keep templates, privacy, audit and fallback. Report gaps: staff-triggered triage is partial CL-E01; one or two AI features may lower criterion 8 (8/100).

### 6. Replacement text

**D8.** Rules and templates always work. Build optional Sydney Bedrock triage, reply drafts, and sourced donor drafts, all off at handoff. Admin opt-in and disable; no auto-send/publish, raw text, or media. Cap calls; fall back without staff troubleshooting. Confirm scope Wednesday night.

**B15.** Rules, optional AI and evidence (D8). Keep existing owner/dependencies. Cover CL-E01–E08 and 402-20; mark cuts incomplete. Done: five triage suggestions and editable routing; original/override values, staff ID and time logged; capped AI with tested fallback and safe payloads; approved editable drafts with donor figure links; paired 30+ inquiry report; `docs/AI_PRODUCT_SPEC.md` with provider, data, USD cost, fallback and retirement instructions.

AWS references: [Sydney rates](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonBedrock/current/ap-southeast-2/index.json) · [model](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-nova-lite.html) · [Converse](https://docs.aws.amazon.com/bedrock/latest/APIReference/API_runtime_Converse.html) · [instance role](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/iam-instanceprofile.html) · [lifecycle](https://docs.aws.amazon.com/bedrock/latest/userguide/model-lifecycle-legacy.html) · [retention](https://docs.aws.amazon.com/bedrock/latest/userguide/data-retention.html) · [Budgets](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html).
