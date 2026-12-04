from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
_cache={}
def font(p):
    if p not in _cache: _cache[p]=TTFont(p)
    return _cache[p]
def text_path(fontfile,text,cap_h,tracking_em=0.0):
    """Return (d, width, cap_h) for text with cap height cap_h, baseline at y=0, starting x=0."""
    f=font(fontfile); gs=f.getGlyphSet(); cmap=f.getBestCmap()
    capH=f['OS/2'].sCapHeight; upm=f['head'].unitsPerEm
    sc=cap_h/capH
    x=0; pen=SVGPathPen(gs)
    names=[cmap[ord(ch)] for ch in text]
    for i,n in enumerate(names):
        tp=TransformPen(pen,(sc,0,0,-sc,x,0))
        gs[n].draw(tp)
        x+=gs[n].width*sc
        if i<len(names)-1: x+=tracking_em*upm*sc
    # true ink bounds
    bp=BoundsPen(gs); xx=0
    xmin=None;xmax=None
    for i,n in enumerate(names):
        b=BoundsPen(gs); gs[n].draw(b)
        if b.bounds:
            l=xx+b.bounds[0]*sc; r=xx+b.bounds[2]*sc
            xmin=l if xmin is None else min(xmin,l); xmax=r if xmax is None else max(xmax,r)
        xx+=gs[n].width*sc + (tracking_em*upm*sc if i<len(names)-1 else 0)
    return pen.getCommands(), xmin, xmax
def fit_tracking(fontfile,text,cap_h,target_w):
    lo,hi=-0.05,1.0
    for _ in range(40):
        m=(lo+hi)/2; _,a,b=text_path(fontfile,text,cap_h,m)
        if b-a<target_w: lo=m
        else: hi=m
    return m
def glyphs(fontfile,text,cap_h,tracking_em=0.0,kern=None):
    """Per-glyph paths: list of (char, d), plus ink xmin, xmax. kern: dict of (a,b)->em adjustment."""
    f=font(fontfile); gs=f.getGlyphSet(); cmap=f.getBestCmap()
    sc=cap_h/f['OS/2'].sCapHeight; upm=f['head'].unitsPerEm
    x=0; out=[]; xmin=None; xmax=None
    for i,ch in enumerate(text):
        n=cmap[ord(ch)]; pen=SVGPathPen(gs); gs[n].draw(TransformPen(pen,(sc,0,0,-sc,x,0)))
        b=BoundsPen(gs); gs[n].draw(b)
        if b.bounds:
            l=x+b.bounds[0]*sc; r=x+b.bounds[2]*sc
            xmin=l if xmin is None else min(xmin,l); xmax=r if xmax is None else max(xmax,r)
        out.append((ch,pen.getCommands()))
        x+=gs[n].width*sc
        if i<len(text)-1:
            x+=tracking_em*upm*sc
            if kern: x+=kern.get((ch,text[i+1]),0)*upm*sc
    return out,xmin,xmax
