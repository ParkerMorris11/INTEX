# Team 4-07 UI/UX review

## TL;DR
- Gate the camera on consent from every person shown; protect the public URL, not just the page.
- Cut field and office extras. Keep the offline submission, review, and live-stat demo intact.
- Compare the same screens, copy, and assets; score feasibility separately from measured performance.

## Ranked findings

Locations below refer to `docs/design/UI_UX_INSPIRATION.md`.

1. **Consent can be bypassed, or block a valid photo-free report.** Lines 430, 450, 531, 535, 967: group-level buttons omit per-person consent; approval always needs a caption. Replace with: “Before opening the camera, record agreement for each person shown; for each minor record guardian name and explicit agreement. Otherwise save without a photo. Require consent and caption only for media publication. D2 recommendation: compressed photos in Postgres, pending Tuesday confirmation. Every public image request checks approval and current consent; use `no-store` and exclude from service-worker caching. Withdrawal immediately removes the story, photo and withdrawn map item and blocks direct URLs.”

2. **Field extras violate standing rule #11.** Lines 420, 426, 245, 476, 494–495: seven screens, profile fields, return-to-worker flow and settings remove nothing. Replace with: “One form with type-specific fields, automatic GPS and inline consent; replaces the seven-screen wizard. Keep the outbox on-device, account-bound and duplicate-safe; retry on open, reconnect or Send now. Cut profile/stage fields, outbox export (private data), Wi-Fi toggle, data meter, and fix/resend in V1.”

3. **D1 isn't field-only; the UI implies backup and PIN flows.** Lines 624, 636–651, 659: replace with: “All staff roles enter an authenticator code on a new browser/device or when trust expires or is revoked. If trust isn't ready Wednesday, require the code at every fresh sign-in. No MFA opt-out, backup-code screens or offline PIN in V1. An expired session preserves the outbox; only the original account can send it after signing in again.”

4. **Cut office extras before they become dependencies.** Lines 504, 532–536, 551, 575–576, 595–596: replace with: “V1: Approve/Reject/Withdraw, audit rows and a conflict flag that preserves both versions. CRM: table, exact email dedupe, five statuses and overdue after five business days without a reply. Dashboard: one live metric and overdue count. Cut bulk approval, undo, board, fuzzy matching, phone monitoring and re-consent reminders.”

5. **Mockups make unverified claims and misstate the map contract.** Lines 102–103, 178–204, 281, 344, 381, 951–957: replace with: “Use `[approved total]` and `As of [data date]` from live approved rows. Use `[consented adult photo]`; no names, invented dates, funding splits or unapproved promises. About and Accountability are placeholders. D3 pending: use the course external API, approved infrastructure/business pins only, and province totals for people. Cut clustering and condition tracking.”

6. **D4 and D8 are easy to miss.** Lines 426, 395–398, 560–561: insert: “Store receipt amount and original currency; display USD using the team's dated rate assumption. Rules/templates and a date-range approved-data fact sheet work without AI. AI ships off (no calls); only admins opt in. Copy summary excludes identifying details and small groups.”

7. **Comparable brief, unequal prompt content.** Lines 888, 901–916, 964–995, 1000–1011: replace with: “Generate each of three screens separately per direction, same tool/settings, viewport per screen, exact copy, asset placeholders and states. Vary styling only: no extra quote or borrowed organization's palette, layout or copy. Use the V1 consent and review flows. Keep the 65-point rubric; gate out scope/consent failures, average weighted totals, break ties on Dignity + Trust. Mark speed and accessibility provisional until tested.”

8. **Budget and a11y need real checks.** Lines 686, 804–810, 820, 1006: replace with: “Use `#7B858D` for required borders (`#8A949C` is 2.69:1 on tint). Provide a non-drag way to pan, not just zoom. Test cold login and field screens: <1 MB transferred and readable <5 s on Slow 3G; 300 KB is a stretch. Verify offline reopening after online setup. Measure map tiles separately; don't promise a fixed payload.”
