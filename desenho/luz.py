# luz.py : ilumina cada chefe para a cena (contraluz do ceu, sombra embaixo, tom do ambiente). Le arte/cena, grava img/<nome>.webp
import numpy as np, sys
from PIL import Image, ImageFilter
S='C:/tmp/site-revamp/arte/cena/'
# nome: (tom do ambiente, forca, cor da borda, de onde vem a luz (dx,dy), forca da borda)
C={'hollow_king':((.60,.52,.86),.42,(1.,.74,.42),(-9,-7),.85),'crowmother':((.62,.52,.90),.34,(1.,.76,.46),(-9,-8),.9),
 'lamplure':((.58,.56,.98),.40,(1.,.78,.46),(-9,-9),.75),'charnel_maw':((.70,.58,1.),.30,(1.,.72,.40),(-8,-9),.8),
 'scalding_colossus':((.74,.52,.70),.40,(1.,.56,.24),(9,-5),.9),'thrice_born_a':((.80,.70,.82),.30,(1.,.86,.60),(-9,-7),.8),
 'soot_shroud':((.60,.52,.86),.40,(1.,.74,.42),(-9,-7),.85),'drowned_bell':((.58,.56,.98),.4,(1.,.78,.46),(-9,-9),.75)}
def luz(im,t,f,b,d,fb):
    a=np.asarray(im.convert('RGBA')).astype(np.float32)/255; al=a[...,3]; rgb=a[...,:3]; h,w=al.shape
    y=np.linspace(0,1,h)[:,None]
    k=f*(.45+.75*y); rgb=rgb*(1-k[...,None])+rgb*np.array(t)*k[...,None]*.92
    rgb*=(1-.62*np.clip((y-.62)/.38,0,1)**1.5)[...,None]           # pes na sombra
    A=Image.fromarray((al*255).astype(np.uint8)); sh=np.roll(np.asarray(A.filter(ImageFilter.GaussianBlur(5))).astype(np.float32)/255,(-d[1],-d[0]),(0,1))
    rim=np.clip(al-sh,0,1)**1.15*fb*(1-.8*y)
    lum=(rgb@np.array([.3,.59,.11]))[...,None]
    rgb=np.clip(rgb+rim[...,None]*np.array(b)*(.35+1.1*lum),0,1)
    return Image.fromarray((np.dstack([rgb,al])*255).astype(np.uint8))
if __name__=='__main__':
    for n,c in C.items():
        try: im=Image.open(S+n+'.png').convert('RGBA')
        except FileNotFoundError: print('falta',n); continue
        im=im.crop(im.getbbox()); luz(im,*c).save('img/'+n+'.webp',quality=86,method=4); print(n,im.size)
