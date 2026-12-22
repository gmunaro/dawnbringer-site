// px de tela por px da pintura (z), canto da pintura (ox, oy) e plano do cacador (near) de cada abertura
const D={portal:false,E:[.5,.324],P:[.5,.57],rf:[.62,.42,.5],mid:[0,298,1920,592]};
export const L={
 a(w,h){ if(w<=760){const u=w/390,z=.60*u,s=.56*u;return{z,ox:w*.72-1424*z,oy:186-232*z,near:{s,x:-46*u,y:h-246-256*s},luz:.6,nucleo:.5}}
  const z=Math.max(w/1920,h/1080),s=z*1.42,ox=-(1920*z-w)*.62,oy=-(1080*z-h)*.6;return{z,ox,oy,near:{s,x:-20*z,y:oy+782*z-256*s},voo:[1060,1990,215]}},
 b(w,h){ if(w<=760){const u=w/390,z=.62*u,s=.70*u;return{z,ox:w*.74-1450*z,oy:186-232*z,near:{s:.63*u,x:-52*u,y:h-248-256*.63*u},luz:.6,nucleo:.55}}
  const u=Math.max(w/1440,h/900),z=1.0*u,s=1.28*u;return{z,ox:w-1800*z,oy:Math.min(0,Math.max(h-1080*z,h*.55-590*z)),near:{s,x:-44*u,y:h*.735-256*s},voo:[1120,1900,275],nevoa:h*.7,veu:[560,268,190,.42]}},
 c(w,h){ if(w<=760){const u=w/390,z=.70*u;return{z,ox:w*.63-1440*z,oy:66-232*z,near:{s:.54*u,x:-34*u,y:h-352-256*.54*u},luz:.6,nucleo:.6}}
  const u=Math.max(w/1440,h/900),z=1.14*u,s=.98*u;return{z,ox:w*.77-1440*z,oy:h*.09-232*z,luz:1.5,near:{s,x:w*.35,y:h*.80-256*s},voo:[1085,1890,325],nevoa:h*.76,bruma:.17,ilha:1}},
 d(w,h){ if(w<=760){const u=w/390,z=.56*u;return{z,ox:w/2-960*z,oy:213*u-350*z,...D,near:{s:.68*u,x:w/2-300*.68*u,y:h-254-256*.68*u},luz:.7,ilha:1}}
  const z=Math.max(w/1920,h/1080),s=z*1.12;return{z,ox:w/2-960*z,oy:h*.325-350*z,...D,near:{s,x:w/2-300*s,y:h*.715-256*s},luz:.7,ilha:1,nevoa:h*.74,bruma:.12,voo:[-160,2010,170]}},
};
export const camadas=(v,fone)=>({plate:v==="d"?"plate3":"plate2",mid:v==="d"?"mid_d":v==="c"&&!fone?"mid4":fone?(v==="c"?"mid2":"mid4"):v==="b"?"mid3":"mid2",near:v==="d"||v==="c"&&!fone?"near_ilha":"near"});
