PALETTES = [
 dict(id='island', name='Ocean & rainforest', note='Flag-inspired but calmer: deep ocean, lagoon teal, rainforest green, sunrise gold.',
      L='#1F6B3A', C='#0B3A5E', R='#0E7C86', HT='#0B3A5E', HB='#F2B33D', T1='#0B3A5E', T2='#1F6B3A', tile='#FFFFFF'),
 dict(id='original', name='Original', note='The uploaded colors, unchanged.',
      L='#E78F2C', C='#E13F38', R='#4B97CA', HT='#CB2727', HB='#E78F2C', T1='#CB2727', T2='#E78F2C', tile='#FFFFFF'),
 dict(id='original-refined', name='Original, refined', note='Same mark colors; tagline darkened so it passes WCAG AA on white.',
      L='#E78F2C', C='#E13F38', R='#4B97CA', HT='#CB2727', HB='#E78F2C', T1='#C0262A', T2='#A3520A', tile='#FFFFFF'),
 dict(id='solomon-flag', name='Solomon flag', note='Blue, green and yellow from the Solomon Islands flag.',
      L='#1E7B3A', C='#0051BA', R='#0A8FC7', HT='#0B3A7E', HB='#FCD116', T1='#0B3A7E', T2='#1B6B33', tile='#FFFFFF'),
 dict(id='ocean-reef', name='Ocean & reef', note='Lagoon teal, coral and deep-sea navy.',
      L='#F26B5B', C='#0E8C99', R='#1D5D9B', HT='#12355B', HB='#F26B5B', T1='#12355B', T2='#0A6F7A', tile='#FFFFFF'),
 dict(id='rainforest', name='Rainforest', note='Island greens with a warm sunrise accent.',
      L='#F2A541', C='#2E7D32', R='#00897B', HT='#1B5E20', HB='#8DBF3F', T1='#1B4D2B', T2='#00695C', tile='#FFFFFF'),
 dict(id='trust-navy', name='Trust navy', note='Calm nonprofit look: navy, teal and gold.',
      L='#F2A541', C='#1F4E79', R='#2BA6A0', HT='#1F4E79', HB='#F2A541', T1='#1F4E79', T2='#1C7A76', tile='#FFFFFF'),
]
def lum(h):
    h=h.lstrip('#'); r,g,b=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    f=lambda c: c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4
    return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b)
def contrast(a,b='#FFFFFF'):
    la,lb=sorted([lum(a),lum(b)],reverse=True); return (la+0.05)/(lb+0.05)
if __name__=='__main__':
    for p in PALETTES:
        print(p['id'], {k:round(contrast(p[k]),2) for k in ['L','C','R','HT','HB','T1','T2']})
