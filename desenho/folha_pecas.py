# junta as pecas de cada chefe numa folha, com a luz da cena (luz.py) aplicada na pose parada
import json, sys, numpy as np
from PIL import Image, ImageFilter
from luz import C
E=2
for n in sys.argv[1:]:
    d=f'chefes/_{n}/'; r=json.load(open(d+'rig.json')); im={p['id']:Image.open(d+p['id']+'.png').convert('RGBA') for p in r['parts'] if p['box']}
    t,f,b,dd,fb=C.get(n,C['hollow_king']); W=H=640*E
    S=np.zeros((H,W),np.float32)                                    # silhueta do corpo inteiro: a borda de luz so aparece no contorno
    for p in r['parts']:
        if not p['box']: continue
        c=Image.new('L',(W,H)); c.paste(im[p['id']].getchannel('A'),(round(p['box'][0]*E),round(p['box'][1]*E))); S=np.maximum(S,np.asarray(c)/255)
    ys=np.where(S.max(1)>.1)[0]; y0,y1=ys[0],ys[-1]
    bl=np.asarray(Image.fromarray((S*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(4))).astype(np.float32)/255
    k=E*640/1383; dx,dy=round(dd[0]*k),round(dd[1]*k); rim=np.clip(S-np.roll(bl,(-dy,-dx),(0,1)),0,1)**1.15*fb
    P=[]
    for p in sorted([p for p in r['parts'] if p['box']],key=lambda p:-p['box'][3]):
        a=np.asarray(im[p['id']]).astype(np.float32)/255; h,w=a.shape[:2]; X,Y=round(p['box'][0]*E),round(p['box'][1]*E)
        y=np.clip((np.arange(Y,Y+h)-y0)/(y1-y0),0,1)[:,None]; q=f*(.45+.75*y); rgb=a[...,:3]*(1-q[...,None])+a[...,:3]*np.array(t)*q[...,None]*.92
        rgb*=(1-.62*np.clip((y-.62)/.38,0,1)**1.5)[...,None]
        ry=np.clip(np.arange(Y,Y+h),0,H-1); rx=np.clip(np.arange(X,X+w),0,W-1); m=rim[np.ix_(ry,rx)]*(1-.8*y); lum=(rgb@np.array([.3,.59,.11]))[...,None]
        rgb=np.clip(rgb+m[...,None]*np.array(b)*(.35+1.1*lum),0,1); P.append((p,Image.fromarray((np.dstack([rgb,a[...,3]])*255).astype(np.uint8))))
    LW=2048; x=y=lh=0; pos={}
    for p,i in P:
        if x+i.width+4>LW: x=0; y+=lh+4; lh=0
        pos[p['id']]=(x,y,i.width,i.height); x+=i.width+4; lh=max(lh,i.height)
    F=Image.new('RGBA',(LW,y+lh)); [F.paste(i,pos[p['id']][:2]) for p,i in P]
    F=F.crop((0,0,max(a+c for a,_,c,_ in pos.values()),F.height)); F.save(f'chefes/{n}.webp',quality=82,alpha_quality=85,method=5)
    F.resize((F.width//2,F.height//2),Image.LANCZOS).save(f'chefes/{n}_m.webp',quality=78,alpha_quality=80,method=5)
    for p in r['parts']: p['src']=pos.get(p['id'])
    r['e']=E; json.dump(r,open(f'chefes/{n}.json','w'),separators=(',',':'))
    import os; print(n,F.size,os.path.getsize(f'chefes/{n}.webp')//1024,'KB; celular',os.path.getsize(f'chefes/{n}_m.webp')//1024,'KB; json',os.path.getsize(f'chefes/{n}.json')//1024)
