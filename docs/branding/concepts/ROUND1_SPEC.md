# Round 1 spec — divergent logo concepts for Solomon Rise & Care (SR&C)

Read first: `docs/branding/BRAND_BRIEF.md` (requirements, guardrails, audiences). Context: `docs/PRESENTATION_DECKS_DIGEST.md` slide 1 (their current informal logo: blue/green/yellow curved wave + frangipani, text "Solomon — Rise & Care — Association ♡"), `docs/SOLOMON_ISLANDS_RESEARCH.md` §7.

## Who does what (Round 1)
| Model | Direction(s) | Suggested territory |
|---|---|---|
| Gemini 4 Neon | 2 | **A:** evolve their existing wave + frangipani into a clean, ownable mark. **B:** your free choice (not in the other lanes). |
| GPT (gpt-6.2-sol) | 1 | Water + care: fresh water / rain / hands / the WASH pillar, or canoe & paddle "moving forward together". |
| Claude Fable | 1 | Type-led: a strong **SR&C** monogram / wordmark with a small, meaningful detail. |
| Claude Opus (lead) | 1 | "Rise": sunrise over island + lagoon, bold geometric. |

Territories are suggestions. If you have a stronger idea, use it, but stay out of the other models' lanes so we get real variety.

## Hard rules (from the brief)
- **Must read at 16 px** as a favicon and **print in one flat color** on a cheap printer. No gradients, no hairlines (every stroke/gap ≥ ~2 units in a 64-unit icon), no fine detail, no drop shadows, no photos/raster.
- **No** national flag copy (echoing blue/green/yellow/white is fine), **no** sacred / clan / shell-money / provincial motifs, **no** poverty or "savior" imagery, **no** explicit religious symbols (faith stays warm and implied).
- Free Google Fonts only. Palette 5–7 colors with hex, and must allow WCAG 2.2 AA pairs (4.5:1 body text, 3:1 large text/UI).
- Short name in the mark is **SR&C**; full lockup says **Solomon Rise & Care**. Plain English, Grade 5–7. Optional tagline ≤ 5 words.
- SR&C owns everything: hand-write clean SVG paths. No traced stock art, no embedded images.

## Files to write — only inside your own folder `docs/branding/concepts/<slug>/`
`<slug>` = short kebab-case name of the direction (e.g. `rising-tide`). One folder per direction.

1. `logo-full.svg` — full lockup in color: mark + "Solomon Rise & Care" (and SR&C if it fits your idea). Horizontal, `viewBox` set, no width/height attributes. `<text>` is OK for the concept round (use `font-family="'Your Google Font', sans-serif"`); we outline text in Round 3.
2. `icon.svg` — compact icon in color, **`viewBox="0 0 64 64"`**, square, works at 16 px. No small text (a 1–3 letter monogram is fine if it's bold).
3. `logo-full-mono.svg` and `icon-mono.svg` — the same marks in **one color only**: every fill/stroke is `currentColor`, no other colors, no opacity tricks. (We render these black and white.) Knock-outs must be real shape cut-outs (`fill-rule="evenodd"` or paths), not white fills on top.
4. `concept.json`:
```json
{
  "slug": "rising-tide",
  "name": "Rising Tide",
  "model": "Gemini 4 Neon",
  "idea": "One sentence.",
  "mark": "2–3 sentences: what the mark is and how it's built.",
  "palette": [{"name": "Lagoon", "hex": "#0B5E73", "role": "primary / text on white"}],
  "aaPairs": ["#0B5E73 on #FFFFFF = 7.4:1 (body text OK)"],
  "fonts": {"heading": "Google Font name", "body": "Google Font name", "fieldAppFallback": "system-ui"},
  "tagline": "optional, ≤ 5 words, or null",
  "whyItFits": ["3–4 short bullets tied to the brief (dignity, local, trustworthy, both audiences)"],
  "risks": ["2–4 honest risks: legibility, cultural, cliché, similarity to other NGOs"],
  "culturalCheck": "Anything SR&C leaders should confirm, or 'none'."
}
```
5. `concept.md` — the same content in short plain prose for humans (TL;DR first).

Check your own work: open the SVGs and confirm they are valid XML, the icon is readable when imagined at 16×16, the mono files contain only `currentColor`, and contrast numbers are real (compute them).

## Don'ts
Do not edit any file outside your own concept folder(s). No git, Trello, FigJam or Figma writes.
