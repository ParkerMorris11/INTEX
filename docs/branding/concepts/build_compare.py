#!/usr/bin/env python3
"""Build round1-compare.html: every concept folder side by side.

Usage: python3 -I docs/branding/concepts/build_compare.py
Reads docs/branding/concepts/<slug>/{concept.json,logo-full.svg,icon.svg,logo-full-mono.svg,icon-mono.svg}
"""
import html, json, re, sys, urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "round1-compare.html"
ORDER = ["Gemini 4 Neon", "GPT-6.2 Sol", "Claude Fable 5.2", "Claude Opus 5.5 (lead)"]


def clean_svg(raw, prefix, height=None, width=None):
    s = re.sub(r"<\?xml[^>]*>|<!DOCTYPE[^>]*>|<!--.*?-->", "", raw, flags=re.S).strip()
    # namespace ids so many inline SVGs can share one page
    ids = set(re.findall(r'\bid="([^"]+)"', s))
    for i in ids:
        s = s.replace(f'id="{i}"', f'id="{prefix}{i}"')
        s = s.replace(f"url(#{i})", f"url(#{prefix}{i})")
        s = s.replace(f'href="#{i}"', f'href="#{prefix}{i}"')
    s = re.sub(r"(<svg\b[^>]*?)\s(width|height)=\"[^\"]*\"", r"\1", s, count=2)
    s = re.sub(r"(<svg\b[^>]*?)\s(width|height)=\"[^\"]*\"", r"\1", s, count=2)
    style = []
    if height: style.append(f"height:{height}px;width:auto")
    if width: style.append(f"width:{width}px;height:{width}px")
    style.append("display:block;max-width:100%")
    return s.replace("<svg", f'<svg style="{";".join(style)}"', 1)


def font_links(families):
    links = []
    for fam in sorted(families):
        q = fam.replace(" ", "+")
        chosen = None
        for spec in (f"{q}:wght@400;600;700", f"{q}:wght@400;700", f"{q}:wght@400", q):
            url = f"https://fonts.googleapis.com/css2?family={spec}&display=swap"
            try:
                req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
                if urllib.request.urlopen(req, timeout=8).status == 200:
                    chosen = url
                    break
            except Exception:
                continue
        if chosen:
            links.append(f'<link rel="stylesheet" href="{chosen}">')
        else:
            print(f"warn: font not found on Google Fonts: {fam}", file=sys.stderr)
    return "\n".join(links)


def base_font(name):
    return re.split(r"\s*[\(,]", name or "")[0].strip()


def main():
    concepts = []
    for d in sorted(p for p in HERE.iterdir() if p.is_dir() and (p / "concept.json").exists()):
        c = json.loads((d / "concept.json").read_text())
        files = {k: (d / f"{k}.svg") for k in ("logo-full", "icon", "logo-full-mono", "icon-mono")}
        missing = [k for k, f in files.items() if not f.exists()]
        c["_svg"] = {k: f.read_text() for k, f in files.items() if f.exists()}
        c["_missing"] = missing
        c["_dir"] = d.name
        concepts.append(c)
    concepts.sort(key=lambda c: (next((i for i, m in enumerate(ORDER) if m.split()[0] in c.get("model", "")), 9), c["_dir"]))

    fams = set()
    for c in concepts:
        f = c.get("fonts", {})
        for k in ("heading", "body"):
            if base_font(f.get(k)): fams.add(base_font(f.get(k)))
        for raw in c["_svg"].values():
            for m in re.findall(r"font-family=\"'?([^',\"]+)", raw): fams.add(m.strip())
    fams -= {"Georgia", "serif", "sans-serif", "system-ui", "Arial", "Helvetica", "Times New Roman", "inherit"}

    sections = []
    for n, c in enumerate(concepts):
        p = f"c{n}_"
        sv = c["_svg"]
        def g(key, **kw):
            return clean_svg(sv[key], p + key.replace("-", "") + "_", **kw) if key in sv else '<div class="miss">missing</div>'
        pal = c.get("palette", [])
        primary = next((x["hex"] for x in pal if "primary" in x.get("role", "").lower()), pal[0]["hex"] if pal else "#333")
        hfont = base_font(c.get("fonts", {}).get("heading")) or "inherit"
        bfont = base_font(c.get("fonts", {}).get("body")) or "inherit"
        swatches = "".join(
            f'<div class="sw"><div class="chip" style="background:{html.escape(x["hex"])}"></div>'
            f'<b>{html.escape(x.get("name",""))}</b><code>{html.escape(x["hex"])}</code><small>{html.escape(x.get("role",""))}</small></div>'
            for x in pal)
        li = lambda xs: "".join(f"<li>{html.escape(str(x))}</li>" for x in (xs or []))
        apps = "".join(f'<div class="app"><div class="ai ph{i}"></div><span>{t}</span></div>' for i, t in enumerate(["Messenger", "Photos", "Maps", "Camera", "WhatsApp", "Files", "Clock"]))
        sections.append(f"""
<section class="concept">
  <header><h2>{html.escape(c.get('name', c['_dir']))}</h2><span class="by">{html.escape(c.get('model',''))}</span></header>
  <p class="idea">{html.escape(c.get('idea',''))}</p>
  {'<p class="miss">Missing files: ' + ', '.join(c['_missing']) + '</p>' if c['_missing'] else ''}
  <div class="row hero">
    <div class="tile light grow">{g('logo-full', height=110)}</div>
    <div class="tile light">{g('icon', width=150)}</div>
  </div>
  <div class="row">
    <div class="tile light sizes"><div>{g('icon', width=64)}<small>64</small></div><div>{g('icon', width=32)}<small>32</small></div><div>{g('icon', width=16)}<small>16</small></div>
      <div class="tab"><span class="fav">{g('icon', width=16)}</span>Solomon Rise &amp; Care</div></div>
    <div class="tile dark sizes"><div>{g('icon', width=64)}<small>64</small></div><div>{g('icon', width=32)}<small>32</small></div><div>{g('icon', width=16)}<small>16</small></div></div>
  </div>
  <h3>One color</h3>
  <div class="row">
    <div class="tile light grow mono-k">{g('logo-full-mono', height=64)}</div>
    <div class="tile light mono-k sizes"><div>{g('icon-mono', width=56)}</div><div>{g('icon-mono', width=16)}</div></div>
    <div class="tile black grow mono-w">{g('logo-full-mono', height=64)}</div>
    <div class="tile black mono-w sizes"><div>{g('icon-mono', width=56)}</div><div>{g('icon-mono', width=16)}</div></div>
  </div>
  <h3>Applied</h3>
  <div class="row applied">
    <div class="phone"><div class="screen"><div class="status">9:41 · 4G ▮▮▯</div><div class="grid">
      <div class="app"><div class="ai me">{g('icon', width=40)}</div><span>SR&amp;C</span></div>{apps}</div></div></div>
    <div class="site grow">
      <div class="bar"><div class="brand">{g('logo-full', height=40)}</div>
        <nav style="font-family:'{html.escape(bfont)}',system-ui">Our work · Impact · About</nav>
        <a class="btn" style="background:{html.escape(primary)};font-family:'{html.escape(bfont)}',system-ui">Give</a></div>
      <div class="hero2"><h4 style="font-family:'{html.escape(hfont)}',Georgia,serif;color:{html.escape(primary)}">977 kids in school this year</h4>
        <p style="font-family:'{html.escape(bfont)}',system-ui">Local staff, real numbers, updated from the field. Heading: {html.escape(hfont)} · Body: {html.escape(bfont)}</p></div>
    </div>
  </div>
  <h3>Palette</h3><div class="pal">{swatches}</div>
  <div class="cols">
    <div><h3>Why it fits</h3><ul>{li(c.get('whyItFits'))}</ul></div>
    <div><h3>Risks</h3><ul>{li(c.get('risks'))}</ul></div>
  </div>
  <p class="meta"><b>Mark:</b> {html.escape(c.get('mark',''))}<br><b>Tagline:</b> {html.escape(str(c.get('tagline') or '—'))} · <b>Cultural check:</b> {html.escape(c.get('culturalCheck',''))}</p>
</section>""")

    page = f"""<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>SR&amp;C Round 1</title>
{font_links(fams)}
<style>
:root{{--line:var(--border,#ddd)}}
body{{margin:0;font-family:var(--font-sans,system-ui)}}
.wrap{{display:flex;flex-direction:column;gap:28px}}
.intro{{font-size:13px;color:var(--muted-foreground,#666);margin:0}}
.concept{{border:1px solid var(--line);border-radius:var(--radius,12px);padding:16px;display:flex;flex-direction:column;gap:10px}}
.concept header{{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}}
h2{{margin:0;font-size:22px}} h3{{margin:6px 0 0;font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted-foreground,#666)}}
.by{{font-size:12px;padding:2px 8px;border-radius:99px;background:var(--secondary,#eee);color:var(--secondary-foreground,#333)}}
.idea{{margin:0;font-size:15px}}
.row{{display:flex;gap:10px;flex-wrap:wrap;align-items:stretch}}
.grow{{flex:1 1 260px}}
.tile{{border-radius:10px;padding:16px;display:flex;align-items:center;justify-content:center;gap:16px;min-height:60px}}
.light{{background:#fff;border:1px solid #e5e5e5;color:#111}}
.dark{{background:#16202a}} .black{{background:#000}}
.mono-k{{color:#000}} .mono-w{{color:#fff}}
.sizes{{flex-wrap:wrap}} .sizes>div{{display:flex;flex-direction:column;align-items:center;gap:4px}}
.sizes small{{font-size:10px;color:#888}}
.tab{{display:flex;align-items:center;gap:6px;background:#f1f3f4;border-radius:8px 8px 0 0;padding:6px 12px;font:12px system-ui;color:#333}}
.phone{{width:200px;background:#111;border-radius:26px;padding:8px;flex:0 0 auto}}
.screen{{border-radius:20px;height:300px;padding:10px;background:linear-gradient(160deg,#355c5a,#1d2c3a 60%,#2b2235)}}
.status{{font:10px system-ui;color:#fff;opacity:.8;margin-bottom:14px}}
.grid{{display:grid;grid-template-columns:repeat(4,1fr);gap:14px 6px}}
.app{{display:flex;flex-direction:column;align-items:center;gap:4px}} .app span{{font:9px system-ui;color:#fff}}
.ai{{width:40px;height:40px;border-radius:12px;overflow:hidden}}
.ai.me{{background:#fff;display:flex;align-items:center;justify-content:center}}
.ai.me svg{{width:40px!important;height:40px!important}}
.ph0{{background:#3b82f6}}.ph1{{background:#f59e0b}}.ph2{{background:#22c55e}}.ph3{{background:#6b7280}}.ph4{{background:#16a34a}}.ph5{{background:#0ea5e9}}.ph6{{background:#1f2937}}
.site{{background:#fff;border:1px solid #e5e5e5;border-radius:10px;overflow:hidden;color:#222;min-width:260px}}
.bar{{display:flex;align-items:center;gap:14px;padding:10px 14px;border-bottom:1px solid #eee;flex-wrap:wrap}}
.bar nav{{font-size:13px;color:#444;margin-left:auto}}
.btn{{color:#fff;font-size:13px;font-weight:600;padding:7px 14px;border-radius:8px}}
.hero2{{padding:18px 16px}} .hero2 h4{{margin:0 0 6px;font-size:24px}} .hero2 p{{margin:0;font-size:13px;color:#444}}
.pal{{display:flex;flex-wrap:wrap;gap:8px}}
.sw{{width:118px;font-size:11px;display:flex;flex-direction:column;gap:2px}}
.chip{{height:36px;border-radius:8px;border:1px solid rgba(128,128,128,.3)}}
.sw small{{color:var(--muted-foreground,#777);line-height:1.25}}
.cols{{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}}
ul{{margin:4px 0 0;padding-left:18px;font-size:13px;line-height:1.4}}
.meta{{font-size:12px;margin:0;color:var(--muted-foreground,#666);line-height:1.45}}
.miss{{color:var(--destructive,#c00);font-size:12px}}
</style></head><body><div class="wrap">
<p class="intro">Round 1 · {len(concepts)} directions · each shown large, at 64/32/16 px (light + dark), in one color (black on white, white on black), as an Android app icon and in a website header.</p>
{''.join(sections)}
</div></body></html>"""
    OUT.write_text(page)
    # compact overview: one row per concept
    rows = []
    for n, c in enumerate(concepts):
        sv = c["_svg"]; p = f"o{n}_"
        def g(key, **kw):
            return clean_svg(sv[key], p + key.replace("-", "") + "_", **kw) if key in sv else "–"
        pal = "".join(f'<i style="background:{html.escape(x["hex"])}" title="{html.escape(x.get("name",""))} {html.escape(x["hex"])}"></i>' for x in c.get("palette", []))
        f = c.get("fonts", {})
        rows.append(f"""<div class="r">
  <div class="name"><b>{html.escape(c.get('name',''))}</b><span>{html.escape(c.get('model',''))}</span><p>{html.escape(c.get('idea',''))}</p>
    <div class="pal">{pal}</div><small>{html.escape(base_font(f.get('heading')))} + {html.escape(base_font(f.get('body')))}</small></div>
  <div class="t w full">{g('logo-full', height=58)}</div>
  <div class="t w">{g('icon', width=72)}</div>
  <div class="t w sz"><span>{g('icon', width=32)}</span><span>{g('icon', width=16)}</span></div>
  <div class="t d sz"><span>{g('icon', width=32)}</span><span>{g('icon', width=16)}</span></div>
  <div class="t w k sz"><span>{g('icon-mono', width=32)}</span><span>{g('icon-mono', width=16)}</span></div>
  <div class="t b wh sz"><span>{g('icon-mono', width=32)}</span><span>{g('icon-mono', width=16)}</span></div>
  <div class="t w k full">{g('logo-full-mono', height=40)}</div>
</div>""")
    ov = f"""<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SR&amp;C Round 1 overview</title>
{font_links(fams)}
<style>
body{{margin:0;font-family:var(--font-sans,system-ui)}}
.hd{{display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted-foreground,#777);margin:0 0 8px}}
.r{{display:grid;grid-template-columns:150px 1fr 88px;grid-template-rows:auto auto;gap:6px;border:1px solid var(--border,#ddd);border-radius:var(--radius,12px);padding:10px;margin-bottom:10px}}
.name{{grid-row:span 2;font-size:12px;display:flex;flex-direction:column;gap:4px}} .name b{{font-size:15px}} .name span{{color:var(--muted-foreground,#777);font-size:11px}}
.name p{{margin:0;line-height:1.35;font-size:11.5px}} .name small{{color:var(--muted-foreground,#777);font-size:10.5px}}
.pal{{display:flex;gap:3px;flex-wrap:wrap}} .pal i{{width:16px;height:16px;border-radius:4px;border:1px solid rgba(128,128,128,.35)}}
.t{{border-radius:8px;padding:8px;display:flex;align-items:center;justify-content:center;gap:10px;min-height:44px}}
.w{{background:#fff;border:1px solid #e6e6e6;color:#000}} .d{{background:#16202a}} .b{{background:#000;color:#fff}} .k{{color:#000}} .wh{{color:#fff}}
.full{{grid-column:2}}
.sub{{grid-column:2 / span 2;display:grid;grid-template-columns:repeat(4,1fr);gap:6px}}
.sz span{{display:flex;align-items:center}}
.lbl{{font-size:9.5px;color:#999;text-align:center}}
</style></head><body>
<p class="hd" style="display:block">Round 1 · {len(concepts)} directions · color logo + icon · 32/16 px on light, on dark · one-color black, one-color white · full page: docs/branding/concepts/round1-compare.html</p>
{''.join(rows)}
</body></html>"""
    # reflow: put the 4 small tiles into a sub-grid row
    ov = re.sub(r'(<div class="t w sz">.*?</div>\s*<div class="t d sz">.*?</div>\s*<div class="t w k sz">.*?</div>\s*<div class="t b wh sz">.*?</div>)', r'<div class="sub">\1</div>', ov, flags=re.S)
    (HERE / "round1-overview.html").write_text(ov)
    print(f"wrote {OUT} ({len(concepts)} concepts, {len(page)//1024} KB)")


if __name__ == "__main__":
    main()
