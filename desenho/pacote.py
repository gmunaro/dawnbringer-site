# python pacote.py <rodada> : folha misturada, letras e ordem diferentes por jurado
import sys,json,random
from pathlib import Path
from PIL import Image
r=sys.argv[1]; D=Path('juri')/r; D.mkdir(parents=True,exist_ok=True); A=lambda f:Image.open(f).convert('RGB')
def pilha(fs,w):
    I=[A(f) for f in fs]; I=[i if i.width==w else i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) for i in I]
    S=Image.new('RGB',(w,sum(i.height for i in I))); y=0
    for i in I: S.paste(i,(0,y)); y+=i.height
    return S
def fatias(im,h): return [im.crop((0,y,im.width,min(y+h,im.height))) for y in range(0,im.height,h) if im.height-y>20]
def fila(I,w,h): 
    S=Image.new('RGB',(len(I)*(w+10)-10,h),(110,110,110)); [S.paste(i,(k*(w+10),0)) for k,i in enumerate(I)]; return S
corpo=['pede','terra0','volta','fim','pe']
P={'nova':{t:pilha([f'img/a_{t}.png']+[f'png/{t}_{n}.png' for n in corpo],w) for t,w in (('pc',1440),('cel',390))},
   'hoje':{'pc':pilha(['png/hoje_pc.png'],1440),'cel':pilha(['png/hoje_cel.png'],390)},'pr22':{'pc':pilha(['png/pr22_pc.png'],1440),'cel':pilha(['png/pr22_cel.png'],390)}}
X={'nova':['luta','perdeu']+(['ganhou'] if '--ganhou' in sys.argv else [])+[f'terra{i}' for i in range(1,6)],'pr22':['luta','perdeu'],'hoje':[]}
pre={'nova':'','pr22':'pr22_'}
ch={}
for j,o in zip('ABC',([['hoje','nova','pr22'],['nova','pr22','hoje'],['pr22','hoje','nova']] if r=='d1' else [['pr22','nova','hoje'],['hoje','pr22','nova'],['nova','hoje','pr22']])):
    d=D/j; d.mkdir(exist_ok=True); [f.unlink() for f in d.glob('P*.png')]; ch[j]={}
    for k,q in enumerate(o,1):
        ch[j][f'P{k}']=q
        for i,f in enumerate(fatias(P[q]['pc'],1800),1): f.save(d/f'P{k}_pc_{i}.png')
        c=fatias(P[q]['cel'],744)
        for i in range(0,len(c),5): fila(c[i:i+5],390,744).save(d/f'P{k}_cel_{i//5+1}.png')
        n=lambda t,x: f'png/{t}_{x}.png' if q=='nova' else f'png/pr22_{t}_{x}.png'
        if X[q]:
            I=[A(n('pc',x)).resize((960,600),Image.LANCZOS) for x in X[q]]
            for i in range(0,len(I),4):
                g=I[i:i+4]; S=Image.new('RGB',(1930 if len(g)>1 else 960,610*((len(g)+1)//2)-10),(110,110,110)); [S.paste(m,(z%2*970,z//2*610)) for z,m in enumerate(g)]; S.save(d/f'P{k}_extra_pc_{i//4+1}.png')
            I=[A(n('cel',x)).resize((390,744),Image.LANCZOS) for x in X[q]]
            for i in range(0,len(I),5): fila(I[i:i+5],390,744).save(d/f'P{k}_extra_cel_{i//5+1}.png')
json.dump(ch,open(f'juri/chave_{r}.json','w')); print(ch); [print(f) for f in sorted((D/'A').glob('*'))]
