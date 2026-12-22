// The home page's opening scene: the title painting of the game, alive, in layers (WebGL), ported from the
// game's own title screen. src/site.js loads it after the page is ready and lays it over the still picture
// (assets/scene/still*.webp); a device that cannot keep up, or has no WebGL, keeps the still. Nothing in it
// moves faster than 3 Hz. A new painting needs new layers and the numbers in LAYERS and frame().

/** A standing window (phone, tablet) gets the tall framing; a phone on its side, the low one. */
const tall = (w, h) => w <= 760 || w <= h, low = (w, h) => h <= 520 && w > h;
/** Where the painting falls in a window of w by h: screen pixels per painting pixel (z), its corner (ox, oy)
 * and the hunter's own scale and corner (near). The still pictures are captures of this same framing. */
function frame(w, h) { if(tall(w, h)){const u = Math.min(w / 390, h / 744), z=.60*u,s=.56*u;return{z,ox:w*.72-1424*z,oy:186*u-232*z+Math.max(0, h - 744 * u) * .45,near:{s,x:-46*u,y:h-Math.max(246,h*.32)-256*s},haze:.6,core:.5}}
  if(low(w, h)){ const z = h / 900 * 1.12; return { z, ox: w * .80 - 1440 * z, oy: h * .10 - 232 * z, near: { s: z, x: w * .40, y: h * .85 - 256 * z }, mist: h * .8, flight: [w * .62 / z, w * 1.1 / z, 300] }; }
  const z=Math.max(w/1920,h/1080),s=Math.min(z*1.42,h/1080*1.55),ox=-(1920*z-w)*.62,oy=-(1080*z-h)*.6;return{z,ox,oy,near:{s,x:-20*z,y:oy+782*z-256*s},flight:[1060,1990,215]}}

const V = `attribute vec2 a;uniform vec4 r;uniform vec2 v;varying vec2 u;void main(){u=a;vec2 p=(r.xy+a*r.zw)/v*2.-1.;gl_Position=vec4(p.x,-p.y,0,1);}`;
const H = `precision highp float;varying vec2 u;uniform float t;uniform sampler2D s;`;
const FS = {
  plate: H + `uniform float ep,pp;uniform vec2 E,P;uniform vec3 rf;
void main(){vec2 uv=vec2(u.x,u.y*1.25-.25);float W=.77;
float wt=clamp((uv.y-W)/(1.-W),0.,1.);float wm=smoothstep(W-.005,W+.03,uv.y);
vec2 q=uv;float w1=sin(uv.y*150.+t*2.2),w2=sin(uv.y*64.-t*1.6+uv.x*18.);
q.x+=(w1*.65+w2*.35)*.0022*wm*(.4+wt);q.y+=cos(uv.x*42.+t*1.8)*.0006*wm;
vec2 d0=(uv-E)*vec2(1.778,1.);float sm=(1.-smoothstep(.42,.62,uv.y))*smoothstep(.2,.3,length(d0));
float k=t*.25;q+=vec2(sin(uv.y*9.+k)+.5*sin(uv.y*23.-k*1.3+uv.x*4.),.4*cos(uv.x*7.+k*.8))*.0045*sm;
vec3 c=texture2D(s,clamp(abs(q),.001,.999)).rgb;float l=dot(c,vec3(.3,.59,.11));
float sh=(.5+.5*sin(uv.y*135.+t*2.2+uv.x*22.))*wm;c+=vec3(.14,.10,.22)*sh*.09*(.35+.65*l);
float dx=(uv.x-P.x)*9.;float br=.55+.45*sin(uv.y*210.-t*3.1+sin(uv.x*60.)*2.);
c+=rf*exp(-dx*dx)*smoothstep(W,W+.03,uv.y)*(1.-smoothstep(.85,1.,uv.y))*br*(.08+.07*pp);
vec2 de=(uv-E)*vec2(1.778,1.);float D=length(de),A=atan(de.y,de.x);
float up=1.-smoothstep(.22,.56,uv.y);
float rays=pow(.5+.5*sin(A*9.+t*.12),3.)*.6+pow(.5+.5*sin(A*17.-t*.19+1.),4.)*.4;
float rr=smoothstep(.17,.21,D)*exp(-(D-.2)*7.5);
c+=vec3(1.,.72,.34)*rr*rays*up*(.10+.07*ep);
c+=vec3(.96,.75,.36)*smoothstep(.13,.18,D)*(1.-smoothstep(.2,.34,D))*up*(.05+.05*ep);
c+=vec3(.54,.37,.75)*smoothstep(.16,.2,D)*(1.-smoothstep(.26,.5,D))*(1.-smoothstep(.32,.64,uv.y))*(.03+.02*ep);
gl_FragColor=vec4(c,1.);}`,
  img: H + `uniform float o;void main(){gl_FragColor=texture2D(s,u)*o;}`,
  near: H + `uniform sampler2D s2;uniform vec2 z;
void main(){vec2 p=u*z,q=u;float w=texture2D(s2,u).r;vec2 f=p-vec2(351.,64.);float al=length(f);
float ph=al*.057-t*3.;vec2 d=normalize(f+.001),sd=vec2(-d.y,d.x);
q-=(sd*sin(ph)*.9+d*.45*sin(ph*.6+1.3)+vec2(0.,.4*sin(t*1.1+al*.02)))*6.2*w/z;
gl_FragColor=texture2D(s,q);}`,
  face: H + `uniform sampler2D s2;uniform vec2 z,cc,ax;uniform float an,sp,tw,pp,nu;
void main(){float c=cos(an),s0=sin(an);vec2 d=u*z-cc;vec2 q=vec2(c*d.x+s0*d.y,-s0*d.x+c*d.y)/ax;float r=length(q);
float C=cos(sp),S=sin(sp);vec2 k=vec2(C*q.x-S*q.y,S*q.x+C*q.y)*ax;vec2 v2=clamp((cc+vec2(c*k.x-s0*k.y,s0*k.x+c*k.y))/z,0.,1.);
vec4 lo=texture2D(s,u);vec3 de=mix(texture2D(s2,v2).rgb,texture2D(s2,u).rgb,smoothstep(.84,.98,r))-.5;
vec3 col=lo.rgb/max(lo.a,.01)+de*2.;float ph=atan(q.y,q.x);
float arms=.5+.5*sin(ph*3.+log(r+.03)*5.-(sp*3.+tw));
col*=1.-(1.-nu)*exp(-r*r*2.6);col+=vec3(.66,.48,1.)*exp(-r*r*12.)*(.14+.2*arms)*(.75+.25*pp)*nu;
gl_FragColor=vec4(col*lo.a,lo.a);}`,
  mist: H + `uniform vec2 z;uniform float o,dr;uniform vec3 cl;
float m(float x){return mod(floor(x+.5),289.);}
float h(vec2 p){float a=m(p.x);a=m((34.*a+1.)*a);a=m(a+m(p.y));return m((34.*a+1.)*a)/288.;}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=u*z;float k=n(vec2(p.x/210.-t*dr/210.,p.y/60.))*.6+n(vec2(p.x/90.+t*dr*.6/90.,p.y/27.+3.))*.3+n(vec2(p.x/34.-t*dr/60.,p.y/16.))*.1;
float b=smoothstep(0.,.45,u.y)*(1.-smoothstep(.55,1.,u.y));gl_FragColor=vec4(cl*smoothstep(.28,.85,k)*b*o,0.);}`,
  glow: H + `uniform vec3 cl;uniform float o,g;void main(){float d=length(u-.5)*2.;float a=exp(-d*d*g)-exp(-g);gl_FragColor=vec4(cl*max(a,0.)*o,0.);}`,
  fill: H + `uniform vec4 cl;void main(){gl_FragColor=vec4(cl.rgb*cl.a,cl.a);}`,
};

/** A layer's file; phones get the "_m" ones, 60% of the size, which is all their screen shows. */
const file = (n, light) => new URL("scene/" + (n.includes(".") ? n : n + (light ? "_m.webp" : ".webp")), import.meta.url).href;

/**
 * Starts the scene on `canvas` and returns { go(on), state }, or null without WebGL. It runs while `go` says
 * so and the canvas is on the screen. `at` (seconds) draws one fixed moment instead, for captures.
 */
export async function scene(canvas, { at = null, light = false } = {}) {
  const layout = frame, plate = "plate2", mid = tall(innerWidth, innerHeight) ? "mid4" : "mid2", near = "near", fixed = at;
  const op = { alpha: false, antialias: true, premultipliedAlpha: true }, gl2 = canvas.getContext("webgl2", op), gl = gl2 ?? canvas.getContext("webgl", op);
  if (!gl) return null;
  const prog = {};
  for (const [k, fs] of Object.entries(FS)) {
    const p = gl.createProgram();
    for (const [ty, src] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(k + gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p);
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i); u[n.name] = [gl.getUniformLocation(p, n.name), n.type]; }
    prog[k] = { p, u };
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const LAYERS = {"near": [-24, 514, 711, 590], "mid": [637, 298, 1307, 592], "face": {"rect": [1259, 452, 258, 313], "c": [126.96, 156.86], "ax": [118.81, 154.44], "ang": 163.74}}; // each layer's box in the painting
  const tex = {};
  await Promise.all([plate, mid, near, "cape_w", "face_lo", "face_detail", "crow_up.svg", "crow_mid.svg", "crow_down.svg"].map(async (n) => {
    const im = new Image(); im.src = file(n, light); await im.decode();
    const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    let src = im; if (n.endsWith("svg")) { src = document.createElement("canvas"); src.width = 192; src.height = 96; src.getContext("2d").drawImage(im, 0, 0, 192, 96); }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl2 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    if (gl2) gl.generateMipmap(gl.TEXTURE_2D);
    tex[n] = x;
  }));
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let W = 0, HH = 0, dpr = 1, T = 0;
  const draw = (k, r, un = {}, a, b) => {
    const { p, u } = prog[k]; gl.useProgram(p);
    const set = { r, v: [W, HH], t: T, ...un };
    for (const n in set) { const e = u[n]; if (!e) continue; const x = set[n]; if (typeof x === "number") gl.uniform1f(e[0], x); else gl["uniform" + x.length + "fv"](e[0], x); }
    if (a) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[a]); if (u.s) gl.uniform1i(u.s[0], 0); }
    if (b) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[b]); gl.uniform1i(u.s2[0], 1); }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const rnd = (i) => { const x = Math.sin(i * 91.17) * 43758.5453; return x - Math.floor(x); };
  const mouse = { x: 0, y: 0, X: 0, Y: 0 };
  const sin = (hz, f = 0) => Math.sin(T * 6.28318 * hz + f);
  function paint() {
    const L = layout(W, HH), z = L.z, sx = sin(.045), sy = sin(.031, 1.1), par = L.par ?? 1;
    const off = (d) => [(sx * d * .5 + mouse.X * d) * par, (sy * d * .2 + mouse.Y * d * .5 + (L.rola ?? 0) * d) * par];
    const [px, py] = off(-3), [mx, my] = off(3), [nx, ny] = off(14);
    const at = (x, y, ox = px, oy = py) => [L.ox + x * z + ox, L.oy + y * z + oy];
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(.03, .017, .043, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    const ep = .5 + .5 * sin(.22), pp = .5 + .5 * sin(.3), e = 1.012;
    draw("plate", [...at(-960 * (e - 1), -540 * (e - 1) - 270 * e), 1920 * z * e, 1350 * z * e], { ep, pp, E: L.E ?? [.768, .335], P: L.P ?? [.712, .57], rf: L.rf ?? [.5, .32, .85] }, plate);
    // crows
    const since = T - 2, k = (since % 24) / 15, F = ["crow_up.svg", "crow_mid.svg", "crow_down.svg", "crow_mid.svg"];
    if (L.flight && since > 0 && k < 1) [[0, 0, .3], [-51, 15, .25], [-87, -9, .23], [-120, 24, .21], [-156, 6, .19]].forEach(([x, y, s], i) => {
      const [x0, x1, y0] = L.flight, px = x0 - 60 + k * (x1 - x0 + 276) + x, fade = Math.min((px - x0) / 90, (x1 - px) / 90, 1); if (fade <= 0) return; // each crow fades in and out along the way
      const [X, Y] = at(px, y0 - 93 * k - 21 * Math.sin(k * 3.14) + y + 5 * Math.sin((T + i * .37) * 1.3));
      draw("img", [X, Y, 192 * s * z * 1.15, 96 * s * z * 1.15], { o: fade }, F[Math.floor((T * 2.4 + i * .37) * 4) % 4]);
    });
    const glow = (x, y, R, cl, o, g = 5) => draw("glow", [x - R, y - R, 2 * R, 2 * R], { cl, o, g });
        { const [x, y] = at(1386, 609, mx, my); glow(x, y, 330 * z, [.62, .42, .95], (.2 + .1 * sin(.3)) * (L.core ?? 1)); }
    const [Mx, My, Mw, Mh] = LAYERS.mid; draw("img", [...at(Mx, My, mx, my), Mw * z, Mh * z], { o: 1 }, mid);
    const f = LAYERS.face; draw("face", [...at(f.rect[0], f.rect[1], mx, my), f.rect[2] * z, f.rect[3] * z], { z: [f.rect[2], f.rect[3]], cc: f.c, ax: f.ax, an: f.ang * Math.PI / 180, sp: (T / 48 % 1) * 6.28318, tw: (T / 14 % 1) * 6.28318, pp, nu: L.core ?? 1 }, "face_lo", "face_detail");
    [[1168, 487], [1209, 547], [1483, 456]].forEach(([x, y], i) => { if (i === 1 && mid === "mid4") return; const q = .5 + .5 * sin([.41, .53, .37][i], i * 1.7); const [X, Y] = at(x, y, mx, my); glow(X, Y, (34 + 10 * q) * z, [1, .82, .45], .18 + .34 * q, 4); });
    // dust drawn into the portal
    for (let i = 0; i < 46; i++) {
      const L0 = 6 + rnd(i) * 3, a = ((T + rnd(i + 50) * 9) / L0) % 1, th = rnd(i + 9) * 6.283 + a * 1.6, R = 1.08 * (1 - a * a), an = f.ang * Math.PI / 180;
      const qx = Math.cos(th) * R * f.ax[0], qy = Math.sin(th) * R * f.ax[1];
      const [X, Y] = at(1386 + Math.cos(an) * qx - Math.sin(an) * qy, 609 + Math.sin(an) * qx + Math.cos(an) * qy, mx, my);
      glow(X, Y, (2.4 + 2 * rnd(i + 3)) * z * 1.6, [.85, .7, 1], Math.min(a * 6, 1) * (1 - a) * 1.1, 3);
    }
    draw("mist", [...at(-100, 690, mx * 1.6, my), 2120 * z, 210 * z], { z: [2120, 210], o: .17, dr: 10, cl: [.55, .48, .72] });
    // the hunter, the cape and the lamp
    const n = L.near, [Nx, Ny, Nw, Nh] = LAYERS.near, X0 = n.x + nx, Y0 = n.y + ny;
    if (L.veu) glow(X0 + L.veu[0] * n.s, Y0 + L.veu[1] * n.s, L.veu[2] * n.s, [.62, .55, .8], L.veu[3], 3);
    if (L.haze) glow(X0 + 330 * n.s, Y0 + 120 * n.s, 330 * n.s, [.55, .4, .85], .3 * L.haze, 3); // a light mist sets the hunter off from the portal
    if (n.fundo !== false) draw("fill", [L.ilha ? X0 + 30 * n.s : -10, Y0 + (Nh - 26) * n.s, L.ilha ? 660 * n.s : X0 + 10 + 690 * n.s, HH], { cl: [.026, .016, .036, 1] });
    draw("near", [X0, Y0, Nw * n.s, Nh * n.s], { z: [Nw, Nh] }, near, "cape_w");
    const fl = 1 + .16 * (.6 * sin(.85) + .4 * sin(1.65)), lx = X0 + 467 * n.s, ly = Y0 + 72 * n.s;
    glow(lx, ly, 460 * n.s, [.96, .66, .3], .20 * fl, 6); glow(lx, ly, 150 * n.s, [1, .8, .45], .30 * fl, 5); glow(lx, ly + 6 * n.s, 34 * n.s, [1, .9, .6], .5 * fl, 3);
    // embers from the lamp and the cape
    for (let i = 0; i < 34; i++) {
      const life = 5 + rnd(i + 7) * 5, a = ((T + rnd(i) * 10) / life) % 1, capa = i % 3 === 0;
      const x0 = capa ? 90 + rnd(i + 2) * 160 : 467 + (rnd(i + 2) - .5) * 40, y0 = capa ? 60 + rnd(i + 5) * 150 : 40;
      const x = X0 + (x0 + (capa ? -90 : 26) * a + 16 * Math.sin(T * .9 + i * 2.1) * a) * n.s, y = Y0 + (y0 - (capa ? 60 : 130) * a) * n.s;
      glow(x, y, (2.2 + 2.6 * rnd(i + 4)) * (.55 + .6 * n.s) * 1.15, [1, .62, .24], Math.min(a * 8, 1) * (1 - a) * (.75 + .25 * Math.sin(T * 5 + i)), 3);
    }
    draw("mist", [-60 + nx * 1.6, (L.mist ?? HH * .8), W + 120, HH * .3], { z: [W + 120, HH * .3], o: L.bruma ?? .075, dr: 26, cl: [.5, .4, .72] });
  }
  let cap = 2, n = 0, sum = 0, slow = 0, gaveUp = false;
  function measure() { W = canvas.clientWidth; HH = canvas.clientHeight; dpr = Math.min(devicePixelRatio || 1, cap); canvas.width = Math.round(W * dpr); canvas.height = Math.round(HH * dpr); }
  measure(); addEventListener("resize", () => { measure(); paint(); });
  if (fixed !== null) { T = fixed; paint(); return { at(t) { T = t; paint(); gl.finish(); } }; }
  addEventListener("pointermove", (ev) => { mouse.x = -(ev.clientX / innerWidth - .5); mouse.y = -(ev.clientY / innerHeight - .5); });
  T = 6; paint();
  let on = false, start = null, seen = true, asked = 0, last = 0;
  const ask = () => { if (!asked && !gaveUp && on && seen && !document.hidden) asked = requestAnimationFrame(step); };
  new IntersectionObserver(([x]) => { seen = x.isIntersecting; ask(); }).observe(canvas);
  /** Two windows in a row (30 frames or 1.5 s) under 22 frames a second lower the resolution; two more stop the scene. */
  function pace(d) { sum += d; if (++n < 30 && sum < 1500) return; slow = sum / n > 45 ? slow + 1 : 0; n = sum = 0; if (slow < 2) return; slow = 0; if (dpr > 1) { cap = 1; measure(); } else gaveUp = true; }
  function step(ms) {
    asked = 0;
    if (!on || !seen || document.hidden) { start = null; return; }
    const gap = ms - last; last = ms;
    if (start !== null) pace(gap);
    if (start === null || gap > 400) start = ms - T * 1000; // back from a stop, it goes on from the same moment
    T = (ms - start) / 1000; mouse.X += (mouse.x - mouse.X) * .04; mouse.Y += (mouse.y - mouse.Y) * .04; paint(); ask();
  }
  document.addEventListener("visibilitychange", () => { start = null; ask(); });
  return { go(v) { on = v; start = null; ask(); }, get state() { return { t: T, gaveUp, dpr }; } };
}
