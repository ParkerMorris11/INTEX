import sys; sys.path.insert(0,'/tmp/w/scripts')
from palettes import PALETTES, contrast
OUT=sys.argv[1]
roles=[('L','Left person'),('C','Center person'),('R','Right person'),('HT','Hand'),('HB','Hand stripe'),('T1','Name'),('T2','Tagline')]
cards=''
for p in PALETTES:
    sw=''.join(f'<li><span class="chip" style="background:{p[k]}"></span><span>{lab}</span><code>{p[k]}</code></li>' for k,lab in roles)
    t2=contrast(p['T2']); t1=contrast(p['T1'])
    ok=lambda c: f'<b class="{"pass" if c>=4.5 else "fail"}">{c:.1f}:1 {"passes AA" if c>=4.5 else "fails AA"}</b>'
    favs=''.join(f'<img src="fav/{p["id"]}-{s}.png" width="{s}" height="{s}" alt="{s}px favicon">' for s in (16,32,48))
    cards+=f'''<article class="card" id="{p["id"]}">
<header><h2>{p["name"]}</h2><p>{p["note"]}</p></header>
<div class="stage"><img class="full" src="svg/srca-logo-full-{p["id"]}.svg" alt="{p["name"]} full logo"></div>
<div class="duo"><div class="stage s2"><img src="svg/srandc-short-horizontal-{p["id"]}.svg" alt="SR&amp;C short logo"></div>
<div class="stage favs">{favs}<span>Actual size: 16, 32, 48 px</span></div></div>
<ul class="sw">{sw}</ul>
<p class="ct">Text on white: name {ok(t1)}, tagline {ok(t2)}</p>
</article>'''
html=open('/tmp/w/scripts/sheet_tpl.html').read().replace('{{CARDS}}',cards)
open(OUT+'/index.html','w').write(html)
