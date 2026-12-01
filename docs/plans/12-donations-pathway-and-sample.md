# Plan 12 — Donations: honest wording, options write-up, optional sample page

**One-line goal:** Keep donors on the inquiry flow as the client asked, say plainly that no gift is taken online, and document what real donations would take.
**Serves:** IS 403 | Presentation

## What we were told

- **Devin (client), via Prof Cutler:** there is no current process for donors to give. For now, donors and partners go through the inquiry/CRM flow. SR&C is an NGO, and tax deductibility for US donors is complicated.
- **Prof Anderson:** donations do not have to function. Look into what it would take; a sample is welcome.

## Rubric lines covered

- `CL-B09` (Get Involved paths end at the inquiry form with the type pre-filled), `CL-B12` (giving range and support type fields), `CL-C03`/`CL-C04` (donors in the Lite CRM).
- Presentation: roadmap and honest status. There is no rubric line for taking payments.

## Current state (checked on `origin/main` @ `6043300`)

- "Give" already routes into the donor inquiry: `app/src/views/public/home.ejs:92-94`, `pillar.ejs:62`, `app/src/routes/public/index.js:66-71` → `/get-involved/donor` → `inquiry_type=donor`.
- No page offers payment. There is no "donate" word, card field or payment link in `app/`.
- The wording is soft: "Give as a donor", "Your gift helps…", and the "One-time gift" / "Recurring gift" checkboxes (`routes/public/index.js:120-126`) read like a payment step. No page says gifts are not taken online.
- The CRM stores a giving **range** only, never an amount, hidden unless the user has `crm:view_financials` (`routes/admin/index.js:698-715`).
- The CSP (`app/src/app.js:73-97`) would block any checkout embed: `default-src 'self'` with no `frame-src`, `form-action 'self'`, and no payment hosts in `script-src` or `connect-src`. Nothing here needs it changed.

## Small PR slices

- **Slice 1 — `12.1` Honest giving wording (~15 lines)**
  - **Goal:** A donor knows before filling in the form that this is an inquiry, not a payment.
  - **Files:** `app/src/routes/public/index.js` (donor intro), `app/src/views/public/home.ejs` (link text), `app/src/views/public/_inquiry-form.ejs` (one helper line), `app/tests/inquiry-form.test.js` (one assertion).
  - **Suggested copy:** "We don't take gifts online yet. Tell us how you'd like to help and a person on our team will reply."
  - **Acceptance:** `/get-involved/donor` shows the sentence; no tax claim anywhere; `npm run check` passes.

- **Slice 2 — `12.2` Options write-up (docs only)**
  - **Goal:** `docs/ops/DONATIONS_OPTIONS.md`: what it would take, in phases, for SR&C to decide. Feeds the handoff and one presentation slide.
  - **Content:** the findings below, with every unconfirmed number marked.
  - **Acceptance:** each claim has a source link or is marked "not confirmed". No recommendation is stated as fact about SR&C's legal position.

- **Slice 3 — `12.3` Sample page (optional; needs Parker's OK)**
  - **Goal:** Show what a giving page could look like, without taking money.
  - **Files:** new `GET /give-sample` in `app/src/routes/public/index.js`, new `app/src/views/public/give-sample.ejs` (~60 lines).
  - **Rules:** a banner "Sample only. This page does not take payments."; buttons disabled; no `<form action>`; no card fields; `noindex`; not in the nav.
  - **Acceptance:** nothing on the page submits; axe clean; `npm run check` passes.
  - **Risk to weigh:** even a labelled sample sits on a real NGO's live domain. A screenshot in the deck gives the same value with less risk.

## Findings for `12.2` (researched Dec 1; fee figures are mostly third-party and need confirming)

**Processors**
- Stripe does not list the Solomon Islands as a supported country (`stripe.com/global`). Australia and the US are supported. So Stripe Checkout, Payment Links and tools built on Stripe (Donorbox) need a partner or entity in a supported country.
- PayPal and Wise for a Solomon Islands business: **not confirmed**. Check their country lists.
- Bank transfer works: BSP and ANZ in Honiara receive SWIFT transfers. Fees and exchange-control paperwork were not confirmed.
- Zeffy is limited to nonprofits registered in a few countries; not available here.

**Tax deductibility**
- US: a gift straight to a foreign NGO is generally not deductible. It has to pass through a US 501(c)(3) that controls the funds. Routes: an intermediary (GlobalGiving, Give2Asia, CAF America, Myriad USA), a fiscal sponsor (roughly 5–15% of funds), or forming a "friends of" US charity (slow).
- Australia: donors deduct only gifts to an Australian Deductible Gift Recipient. A Solomon Islands NGO cannot qualify directly; the route is a partnership with an Australian DGR charity.
- Pacific eligibility for each intermediary was **not confirmed**. Ask them.

**Card data**
- If a partner or processor hosts the payment page and our site only links or redirects to it, our site never touches card data (PCI SAQ A). Never collect card numbers in our own EJS forms.

**Phases**

| Phase | What | Site work | Rough time and cost |
|---|---|---|---|
| 0 (now) | Inquiry form only; a person replies | `12.1` | Done this week; no cost |
| 1 | Apply to one US intermediary and approach one Australian DGR partner; optionally publish bank details marked "not tax-deductible" | A "How to give" page that links out | 1–3 months; about 5–15% of funds raised (estimate) |
| 2 | Own US or Australian entity, or a banked partner; hosted checkout by redirect | One CSP change (`form-action` or a link), one page | Many months plus legal cost (not researched) |

Sources: `stripe.com/global`, `globalgiving.org/nonprofits`, `give2asia.org/faq`, `cafamerica.org/equivalency-determination`, `kbfus.org/faqs`, `ato.gov.au` (overseas aid funds), `support.zeffy.com/who-can-use-zeffy`, `pcisecuritystandards.org` FAQ 1291, `cbsi.com.sb` (payment systems).

## Open questions for Devin

1. Does SR&C have a US or Australian partner charity already?
2. Which bank holds SR&C's account, and may its details be published?
3. May the site say anything about tax deductibility? Until answered: nothing.
