import numpy as np, cv2, potrace, json
from PIL import Image
im=np.array(Image.open('/tmp/w/src.png').convert('RGB')).astype(float)
Y0,Y1,X0,X1=140,428,270,555
crop=im[Y0:Y1,X0:X1]
W=np.array([253,254,254.])
cols={'red':(225,63,56),'orange':(231,143,44),'blue':(75,151,202),'dred':(203,39,39)}
C=np.array(list(cols.values()),float)
# ink alpha: best projection over colors
alphas=np.stack([np.clip(((crop-W)@(c-W))/((c-W)@(c-W)),0,1.2) for c in C],2)
# unblend: for each color, residual of p vs W+a(c-W)
res=np.stack([np.linalg.norm(crop-(W+alphas[:,:,i,None]*(C[i]-W)),axis=2) for i in range(len(C))],2)
lab=res.argmin(2)
alpha=np.clip(alphas.max(2),0,1)
ink=alpha>0.15
# mode filter labels: replace labels of low-alpha pixels with nearest high-alpha label
strong=alpha>0.6
S=10
H,Wd=lab.shape
up_alpha=cv2.GaussianBlur(cv2.resize(alpha,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC),(0,0),S*0.5)
inkmask=up_alpha>0.5
# label field: per color soft score from strong pixels, upsampled+blurred, argmax
scores=[]
for i in range(len(C)):
    s=((lab==i)&ink).astype(float)*np.maximum(alpha,0.01)
    s=cv2.resize(s,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC)
    s=cv2.GaussianBlur(s,(0,0),S*1.3)
    scores.append(s)
scores=np.stack(scores,2); L=scores.argmax(2)
names=list(cols)
def trace(mask):
    n,cc,st,_=cv2.connectedComponentsWithStats(mask.astype(np.uint8),8)
    keep=np.zeros_like(mask)
    for k in range(1,n):
        if st[k,4]>S*S*8: keep|=cc==k
    pth=potrace.Bitmap(~keep).trace(turdsize=80,alphamax=1.1,opticurve=True,opttolerance=0.5)
    out=[]
    for c in pth:
        sp=c.start_point; segs=[f'M{sp.x/S:.2f} {sp.y/S:.2f}']; ys=[sp.y]
        for s in c:
            if s.is_corner: segs.append(f'L{s.c.x/S:.2f} {s.c.y/S:.2f}L{s.end_point.x/S:.2f} {s.end_point.y/S:.2f}')
            else: segs.append(f'C{s.c1.x/S:.2f} {s.c1.y/S:.2f} {s.c2.x/S:.2f} {s.c2.y/S:.2f} {s.end_point.x/S:.2f} {s.end_point.y/S:.2f}')
            ys.append(s.end_point.y)
        out.append((''.join(segs)+'Z', np.mean(ys)/S))
    return out
out={}
yy=np.arange(inkmask.shape[0])[:,None]/S
for i,name in enumerate(names):
    m=inkmask&(L==i)
    if name=='orange':
        hand=m&(yy>195); person=m&(yy<=195)
        # extend hand stripe under the red hand to avoid seams
        dred=inkmask&(L==names.index('dred'))
        k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9))
        hand=inkmask&(yy>195)&((L==i)|(L==names.index('dred')))
        oonly=inkmask&(yy>195)&(L==i)
        kk=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(S*4.6),int(S*4.6)))
        dd=cv2.dilate((inkmask&(L==names.index('dred'))).astype(np.uint8),kk).astype(bool)
        out['hand_stripe_mono']=' '.join(p for p,_ in trace(oonly&~dd))
        out['orange_hand']=' '.join(p for p,_ in trace(hand))
        out['orange_person']=' '.join(p for p,_ in trace(person))
    else:
        out[name]=' '.join(p for p,_ in trace(m))
json.dump(out,open('/tmp/w/paths.json','w'))
print({k:v.count('M') for k,v in out.items()})
