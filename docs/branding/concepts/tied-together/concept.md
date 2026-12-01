# Tied Together — type-led SR&C direction (Claude Fable 5.2)

**TL;DR**
- The "&" is the brand. It is one rounded line that ties **Rise** to **Care**; its last stroke lifts up and crosses over the leg.
- Full logo: a hand-drawn **SR&C** monogram next to "Solomon Rise & Care". Compact icon: the same "&" alone on a deep-sea square.
- It reads as "&" at 16 px and prints in one color with nothing lost. Open question: the icon does not spell the name.

Tagline: **Rise and care, together.**

## The idea
Most groups in this field use a drop, a sun, a hand or a wave. SR&C has something they do not: an "and" in its name. The mission is about joining things: need and opportunity, a job and then a business, local staff and far-away donors. So the "&" does the work. It is the only warm-colored letter, and it is the app icon.

## The mark
- **Letters:** S, R, & and C are drawn by us as SVG paths (no font needed). One heavy line weight, 17% of the cap height, with round ends. Every path uses only straight lines and circle arcs, so it is easy to redraw and SR&C owns it.
- **The one detail:** the ampersand's arm rises up and to the right and passes *over* the leg, leaving one small gap on each side. That turns the symbol into a tie.
- **Icon:** the ampersand on a rounded square, 64 × 64. Line weight is 8.3 units (about 2 px at 16 px). The smallest gap is 2.2 units and the top counter is 7.4 units wide.
- **One color:** `icon-mono.svg` is the square with the ampersand cut out as a real hole (`fill-rule="evenodd"`). `logo-full-mono.svg` is the same drawing in `currentColor`.

## Color
The "&" always carries the warm color: **Hibiscus on light, Sun on dark**.

| Name | Hex | Use |
|---|---|---|
| Deep Sea | `#0B3A47` | Logo letters, body text, icon tile |
| Lagoon | `#0F7285` | Links, secondary buttons |
| Garden | `#2E7D4F` | Success and growth (with an icon or label) |
| Sun | `#F6B93B` | The "&" on dark; highlights on Deep Sea only |
| Hibiscus | `#C63C25` | The "&" on light; Donate button |
| Sand | `#FBF5EA` | Warm page background |
| White | `#FFFFFF` | Cards, forms, print |

Contrast (WCAG 2.2, computed):

| Pair | Ratio | OK for |
|---|---|---|
| Deep Sea on White | 12.28:1 | body text |
| Deep Sea on Sand | 11.31:1 | body text |
| Sand on Deep Sea | 11.31:1 | body text |
| Sun on Deep Sea (the icon) | 6.97:1 | body text |
| Hibiscus on White (the "&") | 5.15:1 | body text |
| Hibiscus on Sand | 4.75:1 | body text |
| White on Hibiscus (button) | 5.15:1 | body text |
| Lagoon on White / Sand | 5.58:1 / 5.14:1 | body text |
| Garden on White / Sand | 5.05:1 / 4.65:1 | body text |

Do not use: Sun on White (1.76:1), Sun on Sand (1.62:1), Hibiscus on Deep Sea (2.38:1).

## Fonts
- **Heading:** Nunito, weight 800. Its round ends match the drawn letters.
- **Body:** Atkinson Hyperlegible. It was made for easy reading, which helps on bright outdoor screens and for second-language readers.
- **Field app:** `system-ui` only, so no font download.

## Why it fits the brief
- **Dignity:** no pictures of need or of help arriving. The warm part is the word "and", which puts SR&C beside families, not above them.
- **Local and ours:** staff already say "SR&C". The mark is that name.
- **Trust:** calm and type-led for donors and NGO partners; round ends and one warm color keep it human.
- **Cheap phones and printers:** one line weight, strong contrast, and both icon files are under 1 KB.

## Risks
- The icon is the "&" alone. It needs the wordmark beside it until people know it.
- There is no Solomon Islands picture in the mark. The local feeling has to come from color, photos and words.
- The over-under gap fades at 16 px and may fill in on a cheap printer. The mark still reads as "&".
- Ampersand logos exist elsewhere (shops, agencies, the V&A museum), and round geometric letters are a familiar style. Some people may see a small figure with a raised arm.

## Check with SR&C leaders
1. Do field staff read "&" as "and" without help?
2. Is a tie or knot idea welcome? Does one cord crossing over itself carry a custom meaning we should avoid? (It is not based on any lashing or shell-money pattern.)
3. Is a red-orange accent fine? If not, the "&" can use Lagoon or Garden with no change to the drawing.

## What was checked
- All four SVGs parse as XML, have a `viewBox` and no width or height.
- The two mono files use `currentColor` only. No gradients, opacity, masks, strokes or images in any file.
- The icon was rendered at 16, 24, 32 and 48 px in headless Chrome and enlarged to inspect. It reads as "&" at 16 px in color and in one color.
- The name in `logo-full.svg` is live text in Nunito. It falls back to the system font if Nunito is not installed; we outline it in Round 3.
