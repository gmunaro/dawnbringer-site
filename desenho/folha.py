import sys
from PIL import Image
n=sys.argv[1]; N=sys.argv[3].split(',') if len(sys.argv)>3 else ['pede','luta','perdeu','ganhou','terra0','terra1','terra2','terra3','terra4','terra5','volta','fim']
col=int(sys.argv[2]); w=int(1000 if n=='pc' else 390); I=[Image.open(f'png/{n}_{x}.png').convert('RGB') for x in N]; h=round(I[0].height*w/I[0].width)
S=Image.new('RGB',(col*(w+10),-(-len(I)//col)*(h+10)),(90,90,90)); [S.paste(i.resize((w,h)),(k%col*(w+10),k//col*(h+10))) for k,i in enumerate(I)]; S.save(f'png/folha_{n}.png'); print(S.size)
