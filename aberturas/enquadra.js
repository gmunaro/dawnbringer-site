// px de tela por px da pintura (z), canto da pintura (ox, oy) e plano do cacador (near) de cada abertura
const D={portal:false,E:[.5,.324],P:[.5,.57],rf:[.62,.42,.5],mid:[0,298,1920,592]};
// tela em pe (celular ou tablet) usa a composicao vertical
export const emPe=(w,h)=>w<=760||w<=h;
// celular deitado: texto na coluna da esquerda, cacador e portal na direita
const baixa=(w,h)=>h<=520&&w>h;
const deitada=(w,h,zk,sk)=>{const z=h/900*zk,s=h/900*sk;return{z,ox:w*.80-1440*z,oy:h*.10-232*z,near:{s,x:w*.40,y:h*.85-256*s},nevoa:h*.8,voo:[w*.62/z,w*1.1/z,300]}};
const U=(w,h)=>Math.min(w/390,h/744),sobra=(w,h)=>Math.max(0,h-744*U(w,h))*.45;
const P=(w,h)=>Math.min(Math.max(w/1440,h/900),Math.max(h/900*1.12,w/1920)); // tela ultralarga nao estica o cacador alem da altura
export const L={
 a(w,h){ if(emPe(w,h)){const u=U(w,h),z=.60*u,s=.56*u;return{z,ox:w*.72-1424*z,oy:186*u-232*z+sobra(w,h),near:{s,x:-46*u,y:h-Math.max(246,h*.32)-256*s},luz:.6,nucleo:.5}}
  if(baixa(w,h))return deitada(w,h,1.12,1.12);
  const z=Math.max(w/1920,h/1080),s=Math.min(z*1.42,h/1080*1.55),ox=-(1920*z-w)*.62,oy=-(1080*z-h)*.6;return{z,ox,oy,near:{s,x:-20*z,y:oy+782*z-256*s},voo:[1060,1990,215]}},
 b(w,h){ if(emPe(w,h)){const u=U(w,h),z=.62*u,s=.70*u;return{z,ox:w*.74-1450*z,oy:186*u-232*z+sobra(w,h),near:{s:.63*u,x:-52*u,y:h-Math.max(248,h*.32)-256*.63*u},luz:.6,nucleo:.55}}
  if(baixa(w,h))return deitada(w,h,1.12,1.30);
  const u=P(w,h),z=1.0*u,s=1.28*u;return{z,ox:Math.min(0,w-1800*z),oy:Math.min(0,Math.max(h-1080*z,h*.55-590*z)),near:{s,x:-44*u,y:h*.735-256*s},voo:[1120,1900,275],nevoa:h*.7,veu:[560,268,190,.42]}},
 c(w,h){ if(emPe(w,h)){const u=U(w,h),z=.70*u;return{z,ox:w*.63-1440*z,oy:66*u-232*z+sobra(w,h),near:{s:.54*u,x:-34*u,y:h-Math.max(352,h*.42)-256*.54*u},luz:.6,nucleo:.6}}
  const u=P(w,h),z=1.14*u,s=.98*u;return{z,ox:w*.77-1440*z,oy:h*.09-232*z,luz:1.5,near:{s,x:w*.35,y:h*.80-256*s},voo:[1085,1890,325],nevoa:h*.76,bruma:.17,ilha:1}},
 d(w,h){ if(emPe(w,h)){const u=U(w,h),z=.56*u;return{z,ox:w/2-960*z,oy:213*u-350*z,...D,near:{s:.68*u,x:w/2-300*.68*u,y:h-254-256*.68*u},luz:.7,ilha:1}}
  const z=Math.max(w/1920,h/1080),s=z*1.12;return{z,ox:w/2-960*z,oy:h*.325-350*z,...D,near:{s,x:w/2-300*s,y:h*.715-256*s},luz:.7,ilha:1,nevoa:h*.74,bruma:.12,voo:[-160,2010,170]}},
};
export const camadas=(v,fone)=>({plate:v==="d"?"plate3":"plate2",mid:v==="d"?"mid_d":v==="c"&&!fone?"mid4":fone?(v==="c"?"mid2":"mid4"):v==="b"?"mid3":"mid2",near:v==="d"||v==="c"&&!fone?"near_ilha":"near"});
