# AI Design Guidance — Client, Staff & Judge Lens (Team 4-07)

## TL;DR
- **Zero AI in the field app; optional AI in Admin.** Rules sort inquiries at $0/month; an Admin **Smart sorting** switch toggles AI with no developer help and automatic rule fallback.
- **Make the $0 Donor Update fact sheet core scope.** With 90% of SR&C's $1M–$2M/year funding in WASH and education, turning approved entries into a source-linked update (for any free AI chat) beats AI triage for day-one value.
- **Pitch "AI off by default" as stewardship, not a cut.** Demo the switch and 30-inquiry Rules-vs-AI test so KPMG judges see disciplined engineering for non-developer owners.

## 1. Day-to-Day Simplicity & Trust
Field staff (Samuel) see **zero AI**. Office staff see plain English—never *LLM*, *fallback*, or *confidence score*.
- **Settings → Helper Tools (Admin-only):** Switch **`Smart sorting (AI helper)`** (`Off ($0/month)` / `On`). Note: *"Sorts new messages automatically. When Off, built-in rules still sort every message."*
- **Inquiries:** Quiet badge **`Sorted by rules`** or **`Suggested by AI`**. Normal dropdowns (`Type`, `Pillar`, `Owner`) + **`Save changes`** (logs overrides silently). Button: **`Copy for your AI chat`** (strips personal details).
- **Donor Updates:** Date range + **`Build fact sheet (approved entries only)`** → totals with `[Entry #ID]` links + **`Copy for your AI chat`**.
- **Off vs. Broken:** When **Off**, show only `Sorted by rules` (nothing looks broken). When **Broken** (expired key, no credit, timeout), rules sort immediately and **admins only** see a yellow banner: *"Smart sorting couldn't connect today, so built-in rules sorted new messages. Nothing was lost. Keep working or switch it Off in Settings."*

## 2. Real-Value Ranking for SR&C
With 90% of funding in WASH and education and accountability to the Church and partners (World Vision) as the core need:
1. **Donor / Partner Updates (Highest):** Turns approved WASH and school-fee entries into traceable updates with `[Entry #ID]` links. A $0 fact sheet + copy button captures most of this value with zero upkeep.
2. **Inquiry Triage (Medium today; highest rubric value):** SR&C has no site yet, so early volume will likely be small *(assumption: <50/month)*. Rules read form fields accurately; AI helps as volume grows.
3. **Draft First Replies (Lowest):** Early partners (World Vision) and donors (Sela) deserve personal replies; staff can paste a stripped inquiry into their own AI chat in seconds.

## 3. 60-Second Pitch Script (Judges & Founders)
> "The wishlist asked for AI triage, draft replies, and donor updates. We asked: what happens in six months if an API key expires at a small charity with no developer? And should money meant for WASH stations and school fees pay a monthly AI bill when rules work for free?
>
> So we built AI to be **cheap, optional, and unable to break the site**. Rules sort every inquiry at $0/month and never expire. We also built a live AI switch in Admin Settings—off by default, personal details stripped, automatic fallback to rules—and tested both on 30 realistic inquiries so SR&C has real accuracy data before spending a cent. Finally, our Donor Update tool compiles approved entries with source links so staff can paste a privacy-safe fact sheet into any free AI chat. SR&C keeps control, zero lock-in, and every dollar focused on families."

## 4. Handoff / Admin Guide (5 Plain Bullets)
1. **Default ($0/month):** Rules sort inquiries and build donor fact sheets from approved entries—no AI account or bill needed.
2. **Turn AI on/off:** An Admin opens **Settings → Helper Tools** and flips **Smart sorting** On or Off.
3. **Cost if On:** About **$1–$5 USD/month** *(assumption: <500 inquiries/month, small model)*, billed to SR&C's own provider account.
4. **If it says "Smart sorting unavailable":** Nothing was lost—rules sorted your messages. Keep working, flip it Off, or check billing/key later.
5. **Before sending:** Never paste children's names, family contacts, or photos into any AI chat; a person must approve every reply or update.

## 5. Client-Trust Risks & Simple Guards
- **Beneficiary privacy & children's photos:** SR&C serves 977 children and 65 widows; leaking a photo or name breaks trust. *Guard:* Block photos and beneficiary PII in code; show on copy buttons: *"Personal details removed—never add names or photos."*
- **Tone & invented figures:** AI can sound pity-driven or invent stats, clashing with SR&C's dignity-and-self-reliance mission. *Guard:* Link figures to `[Entry #ID]` and prepend: *"Warm, factual, dignified; use only these linked numbers."*
- **Unapproved outreach:** An auto-sent mistake hurts credibility. *Guard:* Hard-block auto-sending in code; humans send every reply.

## 6. Exact Suggested Edits to `BUILD_COMMAND_CENTER.md`
- **D8 L185:** Append `—never beneficiary PII or photos.`
- **D8 L186:** Replace `shows "AI off — using rules."` → `shows "Sorted by rules" when off, or an admin banner ("Smart sorting unavailable — rules sorted new messages") on failure.`
- **D8 L188:** Promote Donor Updates to Track A: `Track A adds a $0 Donor Update fact sheet (approved entries + [Entry #ID] links + stripped "Copy for your AI chat" button, covering CL-E04). Draft-reply copy button (CL-E03) stays bonus.`
- **D8 L191:** Add `(~$1–$5 USD/month, assumption: <500 inquiries/month), SR&C-owned account.`
- **B15 L342:** Add `CL-E04` to `Reqs`; note `*(CL-E04: $0 Donor Update fact sheet + copy button; CL-E03: bonus copy button)*`.
- **B15 L346:** Name switch `Smart sorting`, add `never sends beneficiary PII or photos`, split Off (`Sorted by rules`) vs. failure (admin banner).
- **B15 L349:** Promote Donor Update fact sheet to a core checkbox (`approved entries + [Entry #ID] links + stripped "Copy for your AI chat" with dignity-tone prompt`); keep draft-reply copy button as bonus.
