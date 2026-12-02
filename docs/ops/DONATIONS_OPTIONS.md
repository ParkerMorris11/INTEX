# Donations Options & Future Pathway (Plan 12)

**Status:** Phase 0 (inquiry-only) live. Online payment collection is intentionally excluded from V1 per client direction.  
**Last updated:** 2026-12-01  
**Serves:** IS 403 (`CL-B09`, `CL-B12`, `CL-C03`) | Presentation (Roadmap)

## TL;DR

SR&C does not currently have an online donation checkout or confirmed US/Australian tax-deductible receiving entity. For V1, `/get-involved/donor` and `/contact` collect donor inquiries (including a USD giving range category, never an exact card amount) and route them into the staff CRM. If SR&C decides to accept online gifts in Phase 2, the lowest-risk path is **hosted checkout / redirect via a supported partner or intermediary** (PCI SAQ A) rather than handling card data inside our Express/EJS app.

---

## 1. Payment Processor & Country Constraints

| Option | Solomon Islands Support | Requirements & Ownership | Costs / Fees | Status |
|---|---|---|---|---|
| **Stripe (Checkout / Payment Links / Donorbox)** | Solomon Islands is **not** listed as a supported country (`https://stripe.com/global`). US and Australia are supported. | Requires a legal entity and bank account in a supported country (e.g., US or Australia), owned by SR&C or a fiscal partner. | Standard card processing fees vary by country/nonprofit discount (not confirmed for SR&C). | Blocked without US/AU entity or partner |
| **Zeffy** | Limited to nonprofits registered in specific supported countries (US, Canada, UK, etc.; `https://support.zeffy.com/who-can-use-zeffy`). | Requires eligible nonprofit registration in a supported country. | Platform-free / donor-tip model (not available for SI-only entity). | Not available for SI-only entity |
| **PayPal / Wise** | Availability and business receiving rules for Solomon Islands entities **not confirmed**. | SR&C-owned account in an eligible jurisdiction. | Cross-border & currency conversion fees (not confirmed). | Not confirmed |
| **Direct Bank Transfer (SWIFT)** | Local commercial banks in Honiara (e.g., BSP, ANZ; Central Bank of Solomon Islands `https://www.cbsi.com.sb`) receive international SWIFT wires. | SR&C-owned bank account; client approval before publishing account details. | Wire & FX fees vary by sending/receiving bank (not confirmed); **not** tax-deductible for US/AU donors by default. | Possible with client approval |

---

## 2. Tax Deductibility Considerations

*No tax-deductibility claims may appear on `srca.life` until SR&C confirms its legal/tax status in writing.*

- **United States:** Gifts sent directly to a foreign NGO are generally not tax-deductible for US taxpayers. Deductibility typically requires a US 501(c)(3) organization that exercises expenditure responsibility / variance power over the funds:
  - **Fiscal sponsor / donor-advised intermediary** (e.g., GlobalGiving `https://www.globalgiving.org/nonprofits/`, Give2Asia `https://www.give2asia.org/faq/`, CAF America `https://www.cafamerica.org/equivalency-determination/`, Myriad USA / KBFUS `https://kbfus.org/faqs/`): handles US receipts and compliance; typically charges an administrative fee (often ~5%–15% depending on program; exact current rates and Pacific eligibility **not confirmed**).
  - **Forming a US "Friends of" 501(c)(3):** High legal/accounting setup and ongoing IRS Form 990 compliance burden.
- **Australia:** Donors can only deduct gifts made to an organization with Australian Deductible Gift Recipient (DGR) status (`https://www.ato.gov.au`). A Solomon Islands NGO would typically partner with an Australian DGR-endorsed overseas aid fund rather than qualifying directly.

---

## 3. Security, Privacy & Receipts

- **PCI DSS Scope:** Never collect credit card numbers, CVVs, or bank account numbers in `srca.life` EJS forms. Linking or redirecting to a processor's or intermediary's hosted checkout keeps our Express app out of cardholder data scope (PCI SAQ A; `https://www.pcisecuritystandards.org`).
- **CSP Impact:** `app/src/app.js` currently enforces `default-src 'self'`, `form-action 'self'`, and no third-party payment frames/scripts. Any Phase 2 hosted redirect would only need an outbound link (zero CSP change) or a specific `form-action` addition.
- **Receipts & CRM:** Today, donor inquiries store only a `giving_range` category (masked behind `crm:view_financials`), and automated email replies are disabled/logged unless SES is configured. Any future payment flow must keep payment receipts in the processor/intermediary and never store raw card data in `srca-db`.

---

## 4. Phased Implementation Path

| Phase | Scope | App / Ops Work | Effort & Cost Assumptions |
|---|---|---|---|
| **Phase 0 (Current V1)** | Inquiry-only donor flow; staff follow up manually within 5 business days. | Honest non-payment wording on `/get-involved/donor`; CRM inquiry tracking. | Complete in V1; $0 processor cost. |
| **Phase 1 (Near-term)** | Apply to a US 501(c)(3) intermediary or AU DGR partner, or publish approved bank wire details marked "not tax-deductible". | Static "How to give" page with outbound links to the partner's hosted page. | ~1–3 months legal/onboarding; ~5%–15% intermediary fee (estimate, not confirmed). |
| **Phase 2 (Long-term)** | Own US/AU entity + hosted Stripe/Donorbox checkout by redirect. | Minimal route/link update; optional webhook sync to CRM (requires new security review). | Multi-month legal/entity setup + ongoing accounting. |

---

## 5. Open Questions for SR&C (Client Blockers)

1. Does SR&C already have an active US 501(c)(3) or Australian DGR partner charity (e.g., Orchard Charities or another fiscal sponsor)?
2. Which bank holds SR&C's account, and should wire instructions ever be published?
3. What approved wording, if any, may the site use regarding tax deductibility? (Until answered: none.)
