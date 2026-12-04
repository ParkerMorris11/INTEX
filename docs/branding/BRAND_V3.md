# SR&C brand v3 (forest, leaf, and sand), applied to the Express app

TL;DR: Forest, Leaf, and Sand are the live look. Tan, Pale leaf, and Fern sit beside them on public pages. Ochre and flag yellow are out. Fonts on the public site and admin are League Spartan (headings) and Montserrat (body). The field app and sign-in pages use the system font. How each surface uses the colors, and the code-only deploy rules, are in [`docs/ops/GOING_LIVE.md`](../ops/GOING_LIVE.md).

| Name | Hex | Use |
|---|---|---|
| Forest | #0B1E1B | text, dark bands, footer, admin rail |
| Leaf | #1F6B45 | buttons, links, icons |
| Tan | #E8DCC0 | public page background |
| Sand | #F4F1E8 | lighter panels, admin and field pages |
| Pale leaf | #D7E8D4 | text and logo on dark, soft fills |
| Fern | #5E9E78 | logo right figure, map and chart fills. Never text |

Ochre (#C8963E) and the old flag yellow are not part of this look. The Give button and dark-band edge use Leaf.

Legacy token names in `app/public/css/tokens.css` still exist so no view had to change: navy=Forest, blue, green, and sun=Leaf, lagoon=Fern. `--ochre` is kept only as an alias of Leaf so older rules do not paint gold. New names (`--forest`, `--leaf`, `--tan`, `--pale-leaf`, `--fern`) sit at the top of `:root`.

Not confirmed by SR&C local staff yet: every color above and the Tan page background. Ochre is not in use. Older docs in this folder (brand-kit-v2, concepts, mockups) still show the flag palette on purpose; they are history.
