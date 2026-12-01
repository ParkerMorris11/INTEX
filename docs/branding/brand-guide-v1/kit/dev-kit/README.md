# SR&C developer kit

- `brand.css`: color and font variables (Solomon flag palette) with contrast notes, plus base styles for headings, links, buttons, and a `.field-app` class that switches to the phone's system font.
- `head-snippet.html`: favicon, Apple touch icon, PWA manifest and theme color tags, plus the Google Fonts link for the public site.
- `site.webmanifest`: PWA manifest for the field app. `start_url` is set to `/field/`, so change it to match your route.
- `icons/`: favicon.ico, favicon.svg, 16/32/48 px PNGs, apple-touch-icon (180), android-chrome 192/512, maskable 512 (navy, full-bleed).

Logos for pages: use `../svg/srca-logo-horizontal-solomon-flag.svg` (desktop header), `../svg/srandc-short-horizontal-solomon-flag.svg` (mobile header and field app), and the `-solomon-flag-reverse` versions on Flag Navy.
Always give logo images alt text, for example `alt="Solomon Rise and Care Association"`.
