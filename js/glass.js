// Liquid Glass: the interface's own optical layer. Panels are lenses drawn in the scene's pipeline, so they bend, scatter and pick up the real light behind them.
const H = '#version 300 es\nprecision highp float;precision highp int;\n', V = H + 'out vec2 u;void main(){u=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(u*2.-1.,0,1);}';
const COPY = H + 'in vec2 u;out vec4 o;uniform sampler2D t;void main(){o=vec4(texture(t,u).rgb,1);}', OVER = H + 'in vec2 u;out vec4 o;uniform sampler2D t;void main(){o=texture(t,u);}';
// first step decodes to linear light, so bright stars scatter as light does; then a 13-tap downsample
const DOWN = H + `in vec2 u;out vec4 o;uniform sampler2D t;uniform vec2 px;uniform float dec;vec3 s(float x,float y){vec3 c=texture(t,u+vec2(x,y)*px).rgb;return dec>.5?c*c*(c*.3+.7):c;}
void main(){vec3 a=s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.),b=s(-2.,0.)+s(2.,0.)+s(0.,-2.)+s(0.,2.),c=s(-2.,-2.)+s(2.,-2.)+s(-2.,2.)+s(2.,2.);o=vec4(a*.125+b*.0625+c*.03125+s(0.,0.)*.125,1);}`;
const GLASS = H + `in vec2 u;out vec4 o;uniform sampler2D tS,tA,tB,tC;uniform vec4 uB[5],uP[5];uniform int uN;uniform vec2 uRes,uL;uniform float uPx,uK;uniform vec3 uT;
float box(vec2 p,vec4 b,float r,float n){vec2 q=abs(p-b.xy)-b.zw+r;vec2 m=max(q,0.);return min(max(q.x,q.y),0.)+pow(pow(m.x,n)+pow(m.y,n)+1e-9,1./n)-r;}
float sd(vec2 p){float d=1e5;for(int i=0;i<uN;i++){float e=box(p,uB[i],uP[i].x,uP[i].y)+(1.-uP[i].z)*6.*uPx;float h=max(uK-abs(d-e),0.)/uK;d=min(d,e)-h*h*uK*.25;}return d;}
vec2 pres(vec2 p){vec2 a=vec2(0);float w=1e-4;for(int i=0;i<uN;i++){float k=exp(-max(box(p,uB[i],uP[i].x,uP[i].y),0.)/(6.*uPx));a+=k*uP[i].zw;w+=k;}return a/w;}
vec3 tap(vec2 p,float f){vec2 q=clamp(p/uRes,.001,.999);vec3 s=texture(tS,q).rgb;s*=s;vec3 a=texture(tA,q).rgb,b=texture(tB,q).rgb,c=texture(tC,q).rgb;return f<1.?mix(s,a,f):f<2.?mix(a,b,f-1.):mix(b,c,min(f-2.,1.));}
void main(){vec2 p=gl_FragCoord.xy;float d=sd(p);if(d>42.*uPx)discard;vec2 aw=pres(p);float A=aw.x,uFill=aw.y,uFrost=mix(1.15,2.75,smoothstep(.1,.75,uFill));if(A<.004)discard;
 float sh=sd(p+vec2(0.,7.*uPx));if(d>0.8*uPx){float k=.34*exp(-max(sh,0.)/(13.*uPx))*A;if(k<.004)discard;o=vec4(0,0,0,k);return;}
 vec2 e=vec2(uPx,0.);vec2 g=vec2(sd(p+e.xy)-sd(p-e.xy),sd(p+e.yx)-sd(p-e.yx));g/=max(length(g),1e-4);
 float hm=1e5;for(int i=0;i<uN;i++)if(box(p,uB[i],uP[i].x,uP[i].y)<2.*uPx)hm=min(hm,min(uB[i].z,uB[i].w));
 // a convex rim: height of a squircle, bent by Snell's law with n = 1.5
 float bz=min(hm,20.*uPx),x=clamp(-d/bz,.012,1.),c1=1.-x,c4=c1*c1*c1*c1,sl=c1*c1*c1/pow(max(1.-c4,1e-4),.75);
 float th=atan(sl),dv=tan(th-asin(sin(th)/1.5)),off=min(dv*bz*1.15,bz*1.5)*A;
 float f=uFrost*mix(.45,1.,smoothstep(.0,.9,x))*A;vec3 c;c.r=tap(p-g*off*.90,f).r;c.g=tap(p-g*off,f).g;c.b=tap(p-g*off*1.10,f).b;
 float l=dot(c,vec3(.25,.65,.10));c=max(mix(vec3(l),c,1.45),0.);
 // regular glass keeps its text readable: light behind it is held below a ceiling, then a neutral body is added
 float ce=mix(.16,.085,uFill);l=max(dot(c,vec3(.25,.65,.10)),1e-4);c*=min(1.,(ce*(1.-exp(-l/ce)))/l);c=mix(c,vec3(.0105,.0115,.0140),uFill);c+=vec3(.0085,.0090,.0105)*(1.-.35*uFill);
 // light from what lies just outside spills in along the rim; the highlight faces the brightest thing in view
 float rim=exp(-pow(d/(1.05*uPx)+.9,2.)*1.3),soft=exp(d/(5.*uPx));vec3 en=tap(p+g*26.*uPx,2.6);c+=en*soft*.42;
 float a=dot(g,uL),hl=a>0.?pow(a,1.6):.62*pow(-a,2.2);c+=vec3(1.)*(rim*(.05+.46*hl)+soft*.035*hl)*A;c+=vec3(.75,.88,1.)*(1.-smoothstep(0.,1.,x))*.006;
 float td=length(p-uT.xy)/uPx;c+=vec3(.9,.97,1.)*uT.z*(.13*exp(-td*td/2600.)+.05*exp(-td/110.)+rim*.35*exp(-td/90.));
 float n=fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);o=vec4(sqrt(max(c,0.))+(n-.5)/255.,smoothstep(.8*uPx,-.4*uPx,d)*smoothstep(0.,.45,A));}`;

export class Glass {
  constructor(R) { this.R = R; const g = this.g = R.g; this.pC = R.prog(V, COPY); this.pO = R.prog(V, OVER); this.pD = R.prog(V, DOWN); this.pG = R.prog(V, GLASS); this.ov = R.tex(g.TEXTURE_2D, () => g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)), g.LINEAR); this.b = []; }
  bind(i, t, l) { const g = this.g; g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(l, i); }
  tri() { const g = this.g; g.bindVertexArray(this.R.empty); g.drawArrays(g.TRIANGLES, 0, 3); }
  // scene: finished picture of the sky; canvas: labels and orbits; sets: groups of shapes that flow into one another
  draw(scene, canvas, sets, o) {
    const g = this.g, W = scene.w, Hh = scene.h; g.bindFramebuffer(g.FRAMEBUFFER, scene.f); g.viewport(0, 0, W, Hh);
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.ov); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, canvas); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.useProgram(this.pO.p); this.bind(0, this.ov, this.pO.u.t); this.tri(); g.disable(g.BLEND);
    if (sets.length) { let src = scene; g.useProgram(this.pD.p); for (let i = 0; i < 5; i++) { const w = Math.max(2, Math.ceil(W / 2 ** (i + 1))), h = Math.max(2, Math.ceil(Hh / 2 ** (i + 1))), t = this.b[i] = this.R.target(w, h, this.b[i], g.LINEAR); g.bindFramebuffer(g.FRAMEBUFFER, t.f); g.viewport(0, 0, w, h); this.bind(0, src.t, this.pD.u.t); g.uniform2f(this.pD.u.px, 1 / src.w, 1 / src.h); g.uniform1f(this.pD.u.dec, i ? 0 : 1); this.tri(); src = t; } }
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, W, Hh); g.useProgram(this.pC.p); this.bind(0, scene.t, this.pC.u.t); this.tri(); if (!sets.length) return;
    const { p, u } = this.pG; g.useProgram(p); this.bind(0, scene.t, u.tS); this.bind(1, this.b[1].t, u.tA); this.bind(2, this.b[2].t, u.tB); this.bind(3, this.b[4].t, u.tC); g.uniform2f(u.uRes, W, Hh); g.uniform2fv(u.uL, o.light); g.uniform1f(u.uPx, o.px); g.uniform3fv(u.uT, o.touch);
    g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); g.enable(g.SCISSOR_TEST);
    for (const s of sets) {
      const B = new Float32Array(20), P = new Float32Array(20), n = Math.min(5, s.shapes.length); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < n; i++) { const q = s.shapes[i], hx = q.w * o.px / 2, hy = q.h * o.px / 2, cx = q.x * o.px + hx, cy = Hh - q.y * o.px - hy; B.set([cx, cy, hx, hy], 4 * i); const r = Math.min(q.r * o.px, hx, hy); P.set([r, r > Math.min(hx, hy) - 1 ? 2 : 2.5, q.a, q.fill], 4 * i); x0 = Math.min(x0, cx - hx); x1 = Math.max(x1, cx + hx); y0 = Math.min(y0, cy - hy); y1 = Math.max(y1, cy + hy); }
      const m = 44 * o.px; g.scissor(Math.max(0, x0 - m), Math.max(0, y0 - m), Math.max(1, x1 - x0 + 2 * m), Math.max(1, y1 - y0 + 2 * m)); g.uniform4fv(u.uB, B); g.uniform4fv(u.uP, P); g.uniform1i(u.uN, n); g.uniform1f(u.uK, (s.k || 10) * o.px); this.tri();
    }
    g.disable(g.SCISSOR_TEST); g.disable(g.BLEND);
  }
}

// Keeps the lenses on their HTML elements: positions follow with a spring, new ones grow out of the control that opened them.
const K = 330, C = 29;
export class Layer {
  constructor(defs, wake) { this.d = defs.map(d => ({ ...d, el: document.getElementById(d.id), v: null })); this.wake = wake; this.dirty = true; this.calm = matchMedia('(prefers-reduced-motion:reduce)').matches; const f = () => { this.dirty = true; wake(); }, ro = new ResizeObserver(f), mo = new MutationObserver(f); for (const d of this.d) { ro.observe(d.el); mo.observe(d.el, { attributes: true, attributeFilter: ['hidden', 'class', 'style'] }); } mo.observe(document.body, { attributes: true, attributeFilter: ['class'] }); addEventListener('resize', () => { this.snap = true; f(); }); }
  step(dt) {
    if (!this.dirty && !this.live) return false; this.dirty = false; let live = false; const h = Math.min(dt, 600) / 1000, n = Math.max(2, Math.ceil(h / .008));
    for (const d of this.d) {
      const r = d.el.getBoundingClientRect(), on = !d.el.hidden && r.width > 1 && r.height > 1; let v = d.v; if (!on && !v) continue; const t = on ? [r.left, r.top, r.width, r.height, 1] : null;
      if (!v) { const o = d.from && d.from(); v = d.v = o && !this.calm && !this.snap ? { p: [o.left, o.top, o.width, o.height, .15], s: [0, 0, 0, 0, 0] } : { p: [...t.slice(0, 4), this.calm ? 1 : .1], s: [0, 0, 0, 0, 0] }; }
      const tg = t || (() => { const o = d.from && d.from(); return o ? [o.left, o.top, o.width, o.height, 0] : [v.p[0] + v.p[2] * .03, v.p[1] + v.p[3] * .03, v.p[2] * .94, v.p[3] * .94, 0]; })();
      if (this.calm || this.snap) { v.p = tg.slice(); v.s.fill(0); } else for (let k = 0; k < 5; k++) { const q = h / n; for (let i = 0; i < n; i++) { v.s[k] += ((tg[k] - v.p[k]) * K - v.s[k] * C) * q; v.p[k] += v.s[k] * q; } if (Math.abs(tg[k] - v.p[k]) > (k > 3 ? .004 : .15) || Math.abs(v.s[k]) > (k > 3 ? .02 : 2)) live = true; else { v.p[k] = tg[k]; v.s[k] = 0; } }
      if (!on && v.p[4] < .03) { d.v = null; }
    }
    this.snap = false; this.live = live; return true;
  }
  sets(o) { const m = new Map(); for (const d of this.d) if (d.v && d.v.p[4] > .01) { const p = d.v.p, s = { x: p[0], y: p[1], w: Math.max(p[2], 4), h: Math.max(p[3], 4), r: d.r === 'c' ? 999 : d.r, a: Math.min(1, Math.max(0, p[4])), fill: Math.min(1, d.fill + (o.tinted ? .4 : 0)) }; if (!m.has(d.g)) m.set(d.g, { shapes: [], k: 10 }); const q = m.get(d.g); q.shapes.push(s); } return [...m.values()]; }
}
