# Solomon Islands Conditions & Platform Design Implications

*Synthesized from verified research (Perplexity pass, Nov 30, 2026) cross-checked against SR&C's client deck. Items marked `UNVERIFIED` should be treated as hypotheses to validate with SR&C's Honiara team.*

> **Core Principle:** Design for the worst plausible user, not the average one — you get the best case for free.

---

## 1. Connectivity, Speeds & Coverage
- **Facts:**
  - DataReportal *Digital 2025* (GSMA Intelligence): **547k mobile connections** (66.0% of population); ~81.8% 3G/4G/5G "broadband."
  - *Digital 2026* (*The Island Sun*): **567k connections** (67.2%, 85.9% broadband) and **358k internet users (42.5%)** — leaving **~57.5% offline**.
  - Note: A "broadband" connection does not mean people actively buy/use mobile data.
  - *Honiara vs. rural real-world speeds:* `UNVERIFIED` — expect usable urban 4G and patchy rural 2G/3G fallback.
- **Design Implication:** Treat connectivity as **intermittent**, not merely slow. Every field action must work with **zero signal** and sync opportunistically.

## 2. Data Prices vs. Income
- **Facts:** Current Our Telekom / bmobile bundle pricing is `UNVERIFIED`, but the 57.5% offline rate and 61% living below $3.65/day confirm data cost is a major barrier.
- **Design Implication:** Assume prepaid, expensive data. Display sync payload size (e.g., *"~200 KB to sync"*), provide a **Wi-Fi-only sync toggle**, and keep first-load weight **< 1 MB** (ideally **< 300 KB**).

## 3. Handsets, Android, RAM & Storage
- **Facts:** Exact handset share is `UNVERIFIED` (Corey noted ~30% of adults own cheap Chinese Android phones).
- **Design Implication:** Design for **Android 8–11**, **1–2 GB RAM**, **16–32 GB storage** with very little free space. Avoid heavy JS frameworks, cap IndexedDB storage, request persistent storage permission, and test under Chrome Slow 3G + CPU throttling.

## 4. Electricity & Charging
- **Facts:**
  - SR&C client deck (World Bank/ITU): **17% connected to the power grid** (2009 census: ~79% no electricity; Malaita 3%).
  - World Bank 2024 rural electricity "access" figure (~81.1%) likely counts off-grid solar lanterns/home kits — verify definition; a World Bank project energized 2,663 low-income connections with mini-grids scheduled around Sept 2025.
  - Shared church outlets, solar, and generators are common charging points.
- **Design Implication:** Optimize for battery — **no polling**, **no background loops**, optional dark UI, batched syncs, and **continuous local draft auto-save** so a dead battery loses zero data.

## 5. Languages, Literacy & Digital Comfort
- **Facts:**
  - 2019 Census (age 5+): 72.9% can communicate in English, 68.4% in Pidgin, 64.4% in a local language; Corey noted only **~2% speak English fluently**, and **Solomon Pijin** is the de facto spoken/classroom language (~2,000 words).
  - World Bank: 2009 reported literacy was 84.1%, **but functional literacy in surveyed provinces was only 7%–33.9%**. SR&C local staff average ~7th-grade education.
- **Design Implication:** Build public & admin sites in **plain English (Grade 5–6 reading level)** per client decision, use **icons + short labels** (avoid text-heavy flows), and optionally offer a native-reviewed Pijin toggle for field staff.

## 6. Popular Apps & Channels
- **Facts:** 174k social media user identities (Jan 2025). Corey confirmed locals overwhelmingly use **Facebook & Messenger** (not WhatsApp, because people frequently lose phones and change SIM numbers).
- **Design Implication:** Add clean Open Graph tags & lightweight preview images so donor pages share well on Facebook. Consider SMS/Messenger notification fallbacks for staff.

## 7. Culture, Consent & *Wantok* Network
- **Facts:** The *wantok* (kinship/reciprocity) network and customary land ownership carry major social weight (`UNVERIFIED` primary citation — use as cultural context, not cited stat).
- **Design Implication (Consent is a relationship, not a checkbox):**
  - Record verbal or written consent **per image/story** in-app (who consented + when).
  - For children: require **guardian consent** (and community leader where appropriate), avoid full names and exact home GPS, and **strip EXIF GPS metadata** on upload by default.
  - Support instant **consent withdrawal** that immediately removes the item from the public site.
  - Avoid copying sacred/clan motifs in branding; consult SR&C leaders on cultural symbols.

## 8. Provinces & Coordinates (For IS 403 Impact Map)
*Approximate coordinates — verify against OpenStreetMap / national stats office before final deploy. Store in GeoJSON and use lightweight vector tiles or SVG to stay under 1 MB.*

| Province | Capital | Approx. Lat | Approx. Lon |
|---|---|---|---|
| Central | Tulagi | `-9.10` | `160.15` |
| Choiseul | Taro | `-6.71` | `156.40` |
| Guadalcanal | Honiara area | `-9.43` | `160.03` |
| Honiara (City) | Honiara | `-9.43` | `159.95` |
| Isabel | Buala | `-8.10` | `159.58` |
| Makira-Ulawa | Kirakira | `-10.45` | `161.92` |
| Malaita | Auki | `-8.77` | `160.70` |
| Rennell and Bellona | Tigoa | `-11.65` | `160.20` |
| Temotu | Lata | `-10.72` | `165.80` |
| Western | Gizo | `-8.10` | `156.84` |

## 9. Money, Banking & Mobile Money
- **Currency:** Solomon Islands Dollar (**SBD**).
- **Banking Access:** Only **25%** hold a bank account (GSMA/UNCDF); 35% use informal services, 31% have no access. ~70% of banks and 83% of ATMs are in Honiara; cash was >80% of transactions (2020).
- **Mobile Money — M-Selen:** Our Telekom's mobile money service (launched June 2023) works via **app and USSD** with no bank account required (reported 450k+ customers, 5,500 agents, 4,500 merchants — treat exact figures cautiously).
- **Payments:** Central Bank launched **SOLATS** real-time payment system (April 2024).
- **Design Implication:** Support **USD/AUD card donations** for international donors, plus **M-Selen and bank-transfer instructions** for local payments/donors.

## 10. Data Protection Law
- **Facts:** Conflicting unrated sources on whether a comprehensive statute exists; Constitution privacy provisions and Telecommunications Act 2009 provide partial coverage.
- **Design Implication:** Follow **GDPR-style best practices** (data minimization, purpose limitation, deletion/withdrawal on request) since US/EU/Australian donors trigger foreign privacy expectations.

## 11. AWS Hosting Region & Latency (For IS 404 Justification!)
- **Nearest AWS Region:** **`ap-southeast-2` (Sydney, Australia)** — traffic from Solomon Islands routes to Sydney over subsea/satellite links (est. ~100–600 ms RTT, `UNVERIFIED` on live SIM).
- **IS 404 Architecture Implication:** Host primary app/DB in **`ap-southeast-2` (Sydney)** across **2+ Availability Zones** (or justify `us-west-2` vs `ap-southeast-2` trade-off between US donors/board and Solomon Islands field staff), place **CloudFront CDN** in front of static/public assets, and batch API calls to minimize round trips.

---

## Engineering Summary Table

| Area | Target / Specification | Why |
|---|---|---|
| **Page Weight** | `< 1 MB` first load (target `< 300 KB`); system fonts, lazy-loaded images | Expensive prepaid data & weak coverage |
| **Offline Sync** | Offline-first PWA (`IndexedDB` + Service Worker + queued outbox + idempotent writes + conflict flags + Wi-Fi-only toggle) | Intermittent connectivity & dead batteries |
| **Image Compression** | On-device compression to WebP/JPEG (~100–200 KB max); strip EXIF GPS by default | Low storage, data cost, child safety |
| **Language & UX** | Plain English (Grade 5–6) + icons + short labels (+ optional native-reviewed Pijin) | Low functional literacy (~7–34% in provinces) |
| **AWS Region** | `ap-southeast-2` (Sydney) + CloudFront CDN across 2+ AZs | Lowest latency to Solomon Islands + global donor caching |
