# Admin AI guardrails: current implementation

The [AI product specification](../ai/AI_PRODUCT_SPEC.md) replaces the earlier
design proposal. Plan 07 uses local reply templates and SQL donor fact sheets.
Optional triage uses Amazon Bedrock Nova Lite, off by default, with the final
categories/counts allowlist. No raw message text, story or photo reaches a model.

The old Gemini/GPT provider options, message-text processing, model-written
figures, zero-retention header assumptions, automatic send action and cost
estimate were proposals and are not implementation claims. No new provider,
paid dependency, infrastructure change or activation ships with Plan 07.

Approval is version-bound manual-use approval, never proof of email delivery.
Donor manual-use output must pass a fresh source check and uses the persisted
approval snapshot. Arbitrary review wording is private and unverified. Donor
access requires both field review and financial CRM access; the old cms:edit
permission proposal is superseded. Existing privacy, CSRF, session and read-only
guards remain in force. See the product specification for exact data fields,
metric meanings, fallback, limitations, audits and staff steps.

