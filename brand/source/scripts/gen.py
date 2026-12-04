import json, os, io, sys
sys.path.insert(0,'/tmp/w/scripts')
import cairosvg, numpy as np
from PIL import Image
from textpath import text_path, fit_tracking, glyphs
from palettes import PALETTES
F='/tmp/w/fonts/'
OUT=sys.argv[1]
P=json.load(open(os.environ.get('MARK_PATHS','/tmp/w/paths.json')))
# mark coords are crop-local; find tight bbox
def bbox_of(svg_body, vb):
    x,y,w,h=vb; s=8
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x} {y} {w} {h}" width="{w*s}" height="{h*s}">{svg_body}</svg>'
    a=np.array(Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg.encode()))))[:,:,3]
    ys,xs=np.where(a>0)
    return x+xs.min()/s, y+ys.min()/s, x+(xs.max()+1)/s, y+(ys.max()+1)/s
allmark=''.join(f'<path d="{P[k]}"/>' for k in P)
mx0,my0,mx1,my1=bbox_of(allmark,(0,0,285,288))
MW,MH=mx1-mx0,my1-my0
print('mark bbox',mx0,my0,mx1,my1)

def mark_group(pal, mono=None, ko_id='k'):
    """Mark as SVG group in mark-local coordinates (origin = tight bbox top-left)."""
    t=f'translate({-mx0:.2f} {-my0:.2f})'
    if mono:
        # one colour: hand stripe is separated from the hand by a thin gap
        return (f'<g transform="{t}" fill="{mono}">'
                f'<path d="{P["hand_stripe_mono"]}"/>'
                f'<path d="{P["dred"]}"/><path d="{P["orange_person"]}"/><path d="{P["red"]}"/><path d="{P["blue"]}"/></g>')
    return (f'<g transform="{t}">'
            f'<path fill="{pal["HB"]}" d="{P["orange_hand"]}"/>'
            f'<path fill="{pal["HT"]}" d="{P["dred"]}"/>'
            f'<path fill="{pal["L"]}" d="{P["orange_person"]}"/>'
            f'<path fill="{pal["C"]}" d="{P["red"]}"/>'
            f'<path fill="{pal["R"]}" d="{P["blue"]}"/></g>')

# Wordmark (outlined text). Proportions measured from the uploaded logo.
CAP1, CAP2 = 40, 25
L1W = 632
d1,a1,b1=text_path(F+'LS-700.ttf','SOLOMON RISE AND CARE',CAP1,0.0)
d2,a2,b2=text_path(F+'M-600.ttf','ASSOCIATION',CAP2,0.62)
W1=b1-a1; W2=b2-a2
# horizontal lockup: line 2 tracked to match line 1 width
d2h,a2h,b2h=d2,a2,b2; CAP2H=CAP2

def svg_doc(vbw,vbh,body,title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {vbw:.2f} {vbh:.2f}" '
            f'width="{vbw:.0f}" height="{vbh:.0f}" role="img" aria-label="{title}">'
            f'<title>{title}</title>{body}</svg>')

PAD=24
def full(pal,mono=None,kid='kf'):
    c1=pal['T1'] if not mono else mono; c2=pal['T2'] if not mono else mono
    W=max(W1,MW)+2*PAD
    gap1=34; gap2=16
    y_mark=PAD; y_b1=PAD+MH+gap1+CAP1; y_b2=y_b1+gap2+CAP2
    H=y_b2+PAD
    body=(f'<g transform="translate({(W-MW)/2:.2f} {y_mark:.2f})">{mark_group(pal,mono,kid)}</g>'
          f'<path fill="{c1}" transform="translate({(W-W1)/2-a1:.2f} {y_b1:.2f})" d="{d1}"/>'
          f'<path fill="{c2}" transform="translate({(W-W2)/2-a2:.2f} {y_b2:.2f})" d="{d2}"/>')
    return svg_doc(W,H,body,'Solomon Rise and Care Association')
def horizontal(pal,mono=None,kid='kh'):
    c1=pal['T1'] if not mono else mono; c2=pal['T2'] if not mono else mono
    gapx=44; gap2=17
    th=CAP1+gap2+CAP2H
    W=PAD+MW+gapx+W1+PAD; H=MH+2*PAD
    ty=PAD+(MH-th)/2
    x_t=PAD+MW+gapx
    body=(f'<g transform="translate({PAD} {PAD})">{mark_group(pal,mono,kid)}</g>'
          f'<path fill="{c1}" transform="translate({x_t-a1:.2f} {ty+CAP1:.2f})" d="{d1}"/>'
          f'<path fill="{c2}" transform="translate({x_t-a2h:.2f} {ty+th:.2f})" d="{d2h}"/>')
    return svg_doc(W,H,body,'Solomon Rise and Care Association')
def icon(pal,mono=None,kid='ki'):
    S=max(MW,MH); pad=S*0.04; W=S+2*pad
    body=f'<g transform="translate({pad+(S-MW)/2:.2f} {pad+(S-MH)/2:.2f})">{mark_group(pal,mono,kid)}</g>'
    return svg_doc(W,W,body,'SR&amp;C')
def app_tile(pal,mono=None,bg='#FFFFFF',kid='ka'):
    S=max(MW,MH); W=S/0.76
    body=(f'<rect width="{W:.2f}" height="{W:.2f}" rx="{W*0.22:.2f}" fill="{bg}"/>'
          f'<g transform="translate({(W-MW)/2:.2f} {(W-MH)/2:.2f})">{mark_group(pal,mono,kid)}</g>')
    return svg_doc(W,W,body,'SR&amp;C')

KERN={('S','R'):-0.005,('R','&'):-0.045,('&','C'):-0.03}
def srandc(cap,pal,mono,x,y):
    gl,a,b=glyphs(F+'LS-700.ttf','SR&C',cap,-0.01,KERN)
    c1=mono or pal['T1']; c2=mono or pal['T2']
    body=''.join(f'<path fill="{c2 if ch=="&" else c1}" d="{d}"/>' for ch,d in gl)
    return f'<g transform="translate({x-a:.2f} {y:.2f})">{body}</g>', b-a
_,WS=srandc(70,PALETTES[0],None,0,0)
def short_stacked(pal,mono=None,kid='ks'):
    c1=pal['T1'] if not mono else mono
    W=max(WS,MW)+2*PAD; gap=30; capS=70
    H=PAD+MH+gap+capS+PAD
    body=(f'<g transform="translate({(W-MW)/2:.2f} {PAD})">{mark_group(pal,mono,kid)}</g>'
          + srandc(capS,pal,mono,(W-WS)/2,PAD+MH+gap+capS)[0])
    return svg_doc(W,H,body,'SR&amp;C')
_,WSh=srandc(96,PALETTES[0],None,0,0)
def short_horizontal(pal,mono=None,kid='ksh'):
    c1=pal['T1'] if not mono else mono
    gapx=36; capS=96
    W=PAD+MW+gapx+WSh+PAD; H=MH+2*PAD
    x_t=PAD+MW+gapx
    body=(f'<g transform="translate({PAD} {PAD})">{mark_group(pal,mono,kid)}</g>'
          + srandc(capS,pal,mono,x_t,PAD+(MH+capS)/2)[0])
    return svg_doc(W,H,body,'SR&amp;C')
os.makedirs(OUT,exist_ok=True)
for sub in ['svg','png','pdf','favicon']: os.makedirs(f'{OUT}/{sub}',exist_ok=True)
REV=dict(id='solomon-flag-reverse',L='#5CC97F',C='#FFFFFF',R='#3DB8F0',HT='#FFFFFF',HB='#FCD116',T1='#FFFFFF',T2='#FCD116')
REV2=dict(id='island-reverse',L='#6CC48A',C='#FFFFFF',R='#5CC6CF',HT='#FFFFFF',HB='#F2B33D',T1='#FFFFFF',T2='#F2B33D')
variants=[(p['id'],p,None) for p in PALETTES]+[('solomon-flag-reverse',REV,None),('island-reverse',REV2,None)]+[('black',PALETTES[0],'#000000'),('white',PALETTES[0],'#FFFFFF')]
manifest=[]
def write(name,svg,png_w):
    open(f'{OUT}/svg/{name}.svg','w').write(svg)
    cairosvg.svg2png(bytestring=svg.encode(),write_to=f'{OUT}/png/{name}.png',output_width=png_w)
    cairosvg.svg2pdf(bytestring=svg.encode(),write_to=f'{OUT}/pdf/{name}.pdf')
    manifest.append(name)
for vid,pal,mono in variants:
    write(f'srca-logo-full-{vid}',full(pal,mono),2400)
    write(f'srca-logo-horizontal-{vid}',horizontal(pal,mono),3000)
    write(f'srca-icon-{vid}',icon(pal,mono),1024)
    write(f'srandc-short-stacked-{vid}',short_stacked(pal,mono),1600)
    write(f'srandc-short-horizontal-{vid}',short_horizontal(pal,mono),2400)
    if mono is None and not vid.endswith('-reverse'):
        write(f'srca-app-icon-{vid}',app_tile(pal),1024)
# white-on-colour app tile for the one-colour set
write('srca-app-icon-solomon-flag-reverse',app_tile(REV,bg='#0B3A7E'),1024)
write('srca-app-icon-island-reverse',app_tile(REV2,bg='#0B3A5E'),1024)
write('srca-app-icon-white-on-navy',app_tile(PALETTES[0],'#FFFFFF',bg='#1F4E79'),1024)
# favicons (original palette by default + every palette at 32px for preview)
for p in PALETTES:
    svg=icon(p)
    fdir=f'{OUT}/favicon/{p["id"]}'; os.makedirs(fdir,exist_ok=True)
    open(f'{fdir}/favicon.svg','w').write(svg)
    imgs=[]
    for s in [16,32,48]:
        fn=f'{fdir}/favicon-{s}.png'; cairosvg.svg2png(bytestring=svg.encode(),write_to=fn,output_width=s); imgs.append(Image.open(fn))
    big=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg.encode(),output_width=256)))
    big.save(f'{fdir}/favicon.ico',sizes=[(16,16),(32,32),(48,48)])
    tile=app_tile(p)
    for s,n in [(180,'apple-touch-icon.png'),(192,'android-chrome-192.png'),(512,'android-chrome-512.png')]:
        cairosvg.svg2png(bytestring=tile.encode(),write_to=f'{fdir}/{n}',output_width=s)
json.dump(dict(mark=[mx0,my0,MW,MH],files=manifest),open(f'{OUT}/manifest.json','w'),indent=1)
print(len(manifest),'variants written')
