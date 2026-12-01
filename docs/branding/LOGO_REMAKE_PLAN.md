# Logo Remake Plan: keep the look, make it SR&C's own

**TL;DR**
- **Keep:** 3 people rising (green · blue · lagoon), a supporting hand underneath (navy with a yellow sweep), flag colors, and the "SOLOMON RISE AND CARE / ASSOCIATION" lockup.
- **Change:** rebuild every shape **from scratch as clean geometry**, not a trace of the Design.com file, and add **2–3 small signature details** so it isn't the generic "people + hand" charity icon. A teammate then makes the final edits **by hand in Figma**, so SR&C owns a human-made mark.
- **Who:** Claude draws the clean vectors, then Liam (or Parker) does a 30–45 min human edit pass. Target: **Tue midday**.

## 1. What the current mark is (reference only)
Saved from the kit artifact: `docs/branding/kit-reference/svg/`
- **Icon:** 3 figures with arms raised in a V. Left is green `#1E7B3A`, center is blue `#0051BA` and taller, right is lagoon `#0A8FC7`. An open hand underneath, palm up, navy `#0B3A7E`, with a yellow `#FCD116` sweep along the bottom.
- **Wordmark:** "SOLOMON RISE AND CARE" in a bold geometric sans (League Spartan 700), navy. "ASSOCIATION" is letter-spaced in green.
- **Problems:**
  - It's an **auto-traced bitmap**, with thousands of path points and wobbly curves. It's heavy to load and messy to edit.
  - It came from **Design.com's AI**. That license is non-exclusive, and AI-only art likely can't be copyrighted.
  - "People + hand" is a **very common nonprofit template**. Other charities have near-identical marks.

## 2. Rules for the remake
- **Same feel:** composition, proportions, colors, and type stay close to the original. A donor who saw the old one would recognize it.
- **Not a copy:** draw from primitives (circles, arcs, bézier curves) on a grid. Never trace the reference paths.
- **Simple:** about 30–60 path points per shape, and no shape thinner than **2 px at 32 px** size.
- **Works at 16 px** as a favicon, and in **1-color black and white**. In 1-color, leave visible gaps between the figures and the hand.
- **Colors:** pick one palette and write it down. Either keep the flag palette above, or use the calmer one (Deep Ocean `#0B3A5E`, Lagoon `#0E7C86`, Rainforest `#1F6B3A`, Sunrise Gold `#F2B33D`). Keep yellow away from text.
- **Culturally safe:** no shell money, carvings, canoe figureheads, coat of arms, or flag layout.

## 3. Signature details (choose 2–3, so it's ours and not a template)
1. **The hand as a wave/lagoon line.** The hand's lower edge flows into a single water curve, which ties to "Solomon" water and the WASH work.
2. **Sunrise arc.** A thin gold arc behind the center figure's head reads as a rising sun ("Rise"). It drops out at 16 px.
3. **A water-drop head** on the center figure, a quiet nod to WASH.
4. **Unequal heights** (child, adult, elder) for "families," instead of three identical people.
5. **Ampersand option.** A compact "SR&C" monogram for small spaces, with a custom "&" whose tail echoes the hand curve.

## 4. Steps
| # | Step | Who | Output |
|---|---|---|---|
| 1 | Pick the palette (flag or calm) and 2–3 signature details | Team (5 min) | decision in this file |
| 2 | Claude draws the icon on a 512×512 grid from primitives, then the full stacked + horizontal lockups and the SR&C short lockup | Claude (branding studio) | `docs/branding/remake/` SVGs |
| 3 | Side-by-side check against the old mark: recognizable? fewer points? clean at 16/32/64 px and in 1-color? | Claude + Fable/Sol review | comparison page |
| 4 | **Human edit pass in Figma:** adjust figure shapes and spacing, hand curve, stroke joins, type kerning; set final colors | **Liam or Parker** (30–45 min) | Figma source file = master |
| 5 | Export the 6 required lockups (full + icon × color/black/white) as SVG, PNG, and PDF, plus favicons (16/32/180/512) and the PWA icons | Claude from the Figma export | `docs/branding/kit/` |
| 6 | Update the brand guide: drop "open issue", add the provenance note, use srca.life in the examples | Claude | the guide |
| 7 | Sol review, then lock | Sol → team | ✅ |

## 5. Provenance note (put in the kit + AI disclosure)
> "Concept first explored with Design.com's AI logo tool. The final mark was redrawn from scratch as original vectors with Claude's help and finished by hand by Team 4-07 in Figma. All rights are transferred to Solomon Rise & Care Association (SR&C)."

## 6. Prompt for the branding studio (step 2)
> Recreate the SR&C logo so it looks and feels as close as possible to `docs/branding/kit-reference/svg/` (3 rising figures: green, blue, lagoon; a supporting hand in navy with a yellow sweep; "SOLOMON RISE AND CARE / ASSOCIATION" in League Spartan), but **draw it from scratch on a 512 grid using clean geometric paths. Do not trace or copy the reference path data.** Keep each shape to about 30–60 points, it must stay legible at 16 px, and it must have 1-color black and white versions with clear gaps. Add these signature details: [from step 1]. Make the full stacked, full horizontal, SR&C short, and icon versions. Show a comparison page: old vs new, at 512/64/32/16 px, plus 1-color, a phone home screen, and the site header with srca.life. Then hand it to the team for the Figma edit pass.
