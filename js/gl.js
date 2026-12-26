// WebGL2 renderer: galaxy glow (ray-marched model light behind measured dust), stars, markers.
import { Glass } from './glass.js';
import { RICH_F } from './rich.js';
import { HOLE_F, noise, PHASE } from './hole.js';
import { clamp, bbRGB, teff, HALF, R0, KMS } from './data.js';
const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;\n';
const QUAD = HEAD + 'out vec2 u;void main(){u=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(u*2.-1.,0,1);}';
const STAR_V = HEAD + `
layout(location=0) in vec3 aPos;layout(location=1) in float aM;layout(location=2) in float aAG;layout(location=3) in float aC;layout(location=4) in vec3 aV;layout(location=5) in float aF;layout(location=6) in float aE;
uniform vec3 uHi,uLo,uR,uU,uL;uniform vec2 uS;uniform float uT,uLim,uPx,uMode,uHide,uBase,uFaint,uLift;uniform vec4 uBox;uniform float uBoxOn,uNear,uSky;uniform sampler2D uLut;out vec3 vC;out float vR;flat out float vF;
vec3 seq(float t){return mix(vec3(.6,.8,1.),vec3(.012,.1,.42),t);}
void main(){gl_Position=vec4(9,9,9,1);gl_PointSize=0.;vC=vec3(0);vR=1.;vF=0.;
 vec3 q=aPos+aV*uT;vec3 p=(q-uHi)-uLo;float z=dot(p,uL);if(z<=0.||float(gl_VertexID)+uBase==uHide)return;
 vec2 s=vec2(dot(p,uR),dot(p,uU))/z*uS;if(abs(s.x)>1.08||abs(s.y)>1.08)return;
 float d=length(p),D=length(q),M=aM*36.-12.;int f=int(aF+.5);
 float near=1.-smoothstep(.02,.3,length(uHi+uLo)/max(D,1e-6));        // dust dims a star only for a viewer close to the Sun, where it was measured
 float m=M+5.*log(max(d,1e-7))/2.302585-5.+aAG*255./30.*near;
 float fl=pow(10.,-.4*(m-uLim));if(uLift>0.&&D<12.)fl=max(fl,uLift);if(fl<uFaint)return;
 float c=aC*5.6-.6;if(uBoxOn>.5&&(c<uBox.x||c>uBox.y||M<uBox.z||M>uBox.w))return;if(uNear>.5&&D>100.)return;
 vec3 col=texture(uLut,vec2(aC,.5)).rgb;bool rv=(f&1)==1;
 if(uMode>.5){if(uMode<1.5)col=seq(clamp((aE*-5.+3.3)/2.6,0.,1.));
  else if(uMode<2.5){if(rv){float v=dot(aV/30.,q/max(D,1e-6))/60.;col=mix(vec3(.38),v<0.?vec3(.03,.27,.95):vec3(.95,.16,.03),pow(clamp(abs(v),0.,1.),.7));}else col=vec3(.03);}
  else{vec3 r=q/max(D,1e-6),v=aV/30.;float t=length(v-r*dot(v,r));col=mix(vec3(.16,.07,.03),vec3(1.,.62,.25),clamp(log(max(t,3.)/3.)/3.9,0.,1.));}}
 fl=min(fl,3e4);vF=fl*.16;float sg=uPx*.72;float r=sg*sqrt(max(2.*log(max(vF/.004,1.01)),.8));if(fl>40.)r=max(r,min(sg*pow(vF*.6,.36)*3.,70.*uPx));
 vR=r+1.;gl_PointSize=2.*vR;vC=col;gl_Position=vec4(s,0,1);}`;
const STAR_F = HEAD + `in vec3 vC;in float vR;flat in float vF;uniform float uPx;out vec4 o;void main(){float r=length(gl_PointCoord*2.-1.)*vR;float s=uPx*.72;float k=r/s;float I=vF*exp(-.5*k*k);if(vF>6.)I+=vF*.0035/pow(1.+k*k*.12,1.45)*smoothstep(vR,vR*.55,r);if(I<.0015)discard;o=vec4(vC*I,1);}`;
const GLOW_F = HEAD + `in vec2 u;out vec4 o;uniform vec3 uC,uR,uU,uL;uniform vec2 uS;uniform sampler2D uMap,uRich,uPat;uniform vec4 uPW;uniform sampler3D uIn,uOut,uNz;uniform float uCl;uniform vec3 uI0,uI1,uO0,uO1;uniform float uGlow,uDust,uClouds,uSeed,uHave,uOnly,uDet;uniform float uW[8];uniform vec4 uBar;
float warp(vec2 g,float R){float r=min(R*.001,18.);float u=pow(max(r-uW[1],0.),uW[2]),q=atan(g.y,-g.x);return 1000.*(uW[7]+uW[0]*u*sin(q-radians(uW[3]+uW[4]*(r-13.)))+uW[5]*u*sin(2.*(q-radians(uW[6]))))-20.8;}
float dec(float v){return v<.5/255.?0.:3e-5*exp((v*255.-1.)/254.*6.9078);}
float dust(vec3 p,out float w){vec3 a=(p-uI0)*uI1;vec3 b=(p-uO0)*uO1;w=0.;if(uHave<.5)return 0.;
 if(all(greaterThan(a,vec3(0)))&&all(lessThan(a,vec3(1)))){w=1.;return dec(texture(uIn,a).r);}
 vec3 e=min(b,1.-b);float m=min(e.x,e.y);if(m>0.&&e.z>0.){w=smoothstep(0.,mix(.08,.32,uDet),m);return dec(texture(uOut,b).r);}
 if(m>.08){w=1.;}return 0.;}
void main(){vec2 n=(u*2.-1.)/uS;vec3 d=normalize(uR*n.x+uU*n.y+uL);
 float H=3000.,RM=${HALF}.,t0=0.,t1=1e9;vec3 c=uC-vec3(${R0}.,0,0);
 if(abs(d.z)>1e-5){float a=(-H-c.z)/d.z,b=(H-c.z)/d.z;t0=max(t0,min(a,b));t1=min(t1,max(a,b));}else if(abs(c.z)>H){o=vec4(0,0,0,1);return;}
 float A=dot(d.xy,d.xy),B=dot(c.xy,d.xy),C=dot(c.xy,c.xy)-RM*RM,D=B*B-A*C;if(D<0.){o=vec4(0,0,0,1);return;}D=sqrt(D);t0=max(t0,(-B-D)/max(A,1e-9));t1=min(t1,(-B+D)/max(A,1e-9));if(t1<=t0){o=vec4(0,0,0,1);return;}
 float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+uSeed)*43758.5453);float pw=abs(dFdy(n.y));vec3 T=vec3(1),L=vec3(0);float t=t0;bool first=true;
 for(int i=0;i<130;i++){vec3 g=c+d*t;float az=abs(g.z-warp(g.xy,length(g.xy)));
  float dt=min(max(6.,.075*t),(22.+.22*abs(az-0.))/max(abs(d.z),.015));dt=min(dt,260.+az*.25);if(first){dt*=.3+.7*j;first=false;}
  float tm=t+dt*.5;if(tm>t1)break;g=c+d*tm;vec4 m=texture(uMap,g.xy/(2.*RM)+.5);m*=m;vec4 rc=vec4(0);if(uDet>0.){float hw=abs(g.z-warp(g.xy,length(g.xy)));rc=textureLod(uRich,g.xy/(2.*RM)+.5,max(0.,log2(tm*pw/(2.*RM)*float(textureSize(uRich,0).x)))+3.6*smoothstep(20.,420.,hw));if(uPW.w>0.){vec2 pq=(g.xy-uPW.xy)/uPW.z;float pe=max(abs(pq.x),abs(pq.y));if(pe<1.)rc=mix(rc,textureLod(uPat,pq*.5+.5,max(0.,log2(tm*pw/(2.*uPW.z)*float(textureSize(uPat,0).x)))+4.6*smoothstep(20.,420.,hw)),smoothstep(1.,.72,pe)*uPW.w);}rc*=rc;m.g=mix(m.g,rc.r/.7,uDet);m.a=mix(m.a,rc.a*12.,uDet);if(uCl>0.){float a1=texture(uNz,g/2900.).r*.42+texture(uNz,g/1230.+.31).r*.33+texture(uNz,g/530.+.67).r*.25,a2=texture(uNz,g/2100.+.5).r*.4+texture(uNz,g/870.+.13).r*.35+texture(uNz,g/370.+.83).r*.25;m.g*=mix(1.,.72*exp(7.5*(a1-.5)),uCl);m.a*=mix(1.,.62*exp(10.*(a2-.5)),uCl);}}az=abs(g.z);
  float R=length(g.xy),zm=warp(g.xy,R),zz=g.z-zm;az=abs(zz);float kr=R*.001,hy=1000.*max(.058+.0145*(kr-5.),.114+.037*(kr-9.));hy=clamp(hy,50.,450.);
  float s1=1./cosh(min(az/(300.*max(1.,.55+.05*kr)),20.)),yz=az/hy;
  vec2 bq=vec2(-g.x*uBar.x+g.y*uBar.y,g.x*uBar.y+g.y*uBar.x)*vec2(1./uBar.z,1./(uBar.z*uBar.w));bq*=bq;float bz=(g.z+20.8)/338.;bz*=bz;float bar=exp(-pow((bq.x+bq.y)*(bq.x+bq.y)+bz*bz,.25));
  float ev=mix(1.,m.b,uOnly);
  vec3 em=mix(vec3(1.,.80,.60),vec3(.80,.55,.40),uDet)*m.r*(1.-uOnly)*(s1*s1*.9+.1*exp(-az/900.))+mix(vec3(.60,.74,1.),mix(vec3(.98,.76,.80),vec3(.58,.64,1.06),smoothstep(3500.,11500.,R)),uDet)*m.g*ev*exp(-.5*yz*yz)*1.5*110./hy+vec3(1.,.74,.48)*bar*mix(1.9,2.1,uDet)+vec3(1.,.20,.34)*rc.g*uDet*4.5*exp(-az/mix(60.,20.,uCl))*mix(1.,2.6,uCl)+vec3(.35,.55,1.)*rc.b*uDet*3.6*exp(-az/mix(70.,16.,uCl))*mix(1.,3.4,uCl);
  em*=1.-smoothstep(1700.,2950.,abs(g.z));
  float w,k=dust(g+vec3(${R0}.,0,0),w);float md=m.a*9e-4*exp(-az/(hy*.8))*(1.-uOnly*(1.-m.b));float A0=mix(md,k,w);
  vec3 ex=vec3(.70,.95,1.25)*.921*A0*uDust;vec3 a=exp(-ex*dt);L+=T*em*dt*uGlow;L+=T*vec3(1.,.42,.20)*min(k*w,.02)*dt*uClouds;T*=a;
  t+=dt;if(max(T.r,T.b)<.004)break;}
 o=vec4(L,dot(T,vec3(.33)));}`;
const COMP_F = HEAD + `in vec2 u;out vec4 o;uniform sampler2D uHdr,uGl,uHe,uHb;uniform float uG,uDet,uHole,uHd,uCl;uniform vec4 uQ;uniform vec2 uS;uniform vec3 uHv;
void main(){vec2 s=u;vec3 E=vec3(0);float T=1.;
 if(uHole>0.){vec2 nd=(u*2.-1.)/uS;vec3 n=normalize(vec3(nd,1.));float cs=dot(n,uHv);vec3 w=uHv-n*cs;float sn=max(length(w),1e-6),b=uHd*sn;vec2 off=vec2(0);if(cs>0.){vec3 m=normalize(n+w/sn*min(2./b*(1.+cs),.6));off=(m.xy/max(m.z,.05)*uS*.5+.5)-u;}
  vec2 h=(u-uQ.xy)/(uQ.zw-uQ.xy);if(all(greaterThan(h,vec2(0)))&&all(lessThan(h,vec2(1)))&&b<39.){vec4 e=texture(uHe,h),t=texture(uHb,h);E=e.rgb;float k=smoothstep(38.,30.,b);T=mix(1.,e.a,k);off=mix(off,t.xy/max(t.z,.01),k);}s=u+off*uHole;}
 float in1=step(0.,s.x)*step(s.x,1.)*step(0.,s.y)*step(s.y,1.);
 vec3 g=texture(uGl,clamp(s,0.,1.)).rgb*uG;float l=dot(g,vec3(.3,.5,.2));float lt=l/(l+mix(.10,.012,uDet));g*=pow(lt,1.+1.5*uCl)*1.35*(1.+.55*uCl);g=max(mix(vec3(dot(g,vec3(.3,.5,.2))),g,mix(1.55,1.3,uDet)),0.);vec3 c=(texture(uHdr,s).rgb*in1+g)*T+E;c=1.-exp(-c*1.25);c=pow(c,vec3(1./2.2));float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);o=vec4(c+(n-.5)/255.+vec3(.012,.013,.017),1);}`;
const MARK_V = HEAD + `layout(location=0) in vec3 aPos;layout(location=1) in float aT;layout(location=2) in float aR;layout(location=3) in float aOn;uniform vec3 uHi,uLo,uR,uU,uL;uniform vec2 uS;uniform float uPx,uH,uD;uniform float uA[7];flat out float vT,vR,vA;void main(){gl_Position=vec4(9,9,9,1);gl_PointSize=0.;vT=aT;vR=1.;vA=0.;int t=int(aT+.5);float a=uA[t];if(a<=.01||aOn<.5)return;vec3 p=(aPos-uHi)-uLo;float z=dot(p,uL);if(z<=0.)return;vec2 s=vec2(dot(p,uR),dot(p,uU))/z*uS;if(abs(s.x)>1.2||abs(s.y)>1.2)return;
 if(uD>0.)a*=1.-smoothstep(t<2?1.8:3.,t<2?4.5:9.,z/uD);if(a<.012)return;float r=t==0?mix(3.7,1.5,smoothstep(40.,500.,uD)):t==1?2.6:t==4?3.4:3.;if(t==2||t==3){float q=aR/z*uS.y*uH*.5/uPx;r=max(q,t==3?mix(3.6,2.3,smoothstep(15e3,4e4,uD)):1.5);if(q>260.)return;a*=1.-smoothstep(120.,260.,q);}if(t>4)r=mix(1.35,2.6,smoothstep(3e4,4e3,uD));vR=r*uPx;vA=a;gl_PointSize=2.*vR+3.*uPx;gl_Position=vec4(s,0,1);}`;
const MARK_F = HEAD + `flat in float vT,vR,vA;uniform float uPx;out vec4 o;void main(){vec2 q=(gl_PointCoord*2.-1.)*(vR+1.5*uPx);float r=length(q),w=.55*uPx,a;vec3 c;
 if(vT<.5){c=vec3(.42,.93,.76);a=1.-smoothstep(w*.7,w*.7+uPx,abs(r-vR));}
 else if(vT<1.5){c=vec3(.74,.66,1.);a=1.-smoothstep(w*.8,w*.8+uPx,abs(abs(q.x)+abs(q.y)-vR));}
 else if(vT<2.5){c=vec3(.62,.80,1.);a=(1.-smoothstep(w,w+uPx,abs(r-vR)))*.75+(r<vR?.10:0.);}
 else if(vT<3.5){c=vec3(1.,.84,.52);a=(1.-smoothstep(w,w+uPx,abs(r-vR)))*.7+exp(-r*r/(vR*vR)*2.5)*.75;}
 else if(vT>4.5){c=vT<5.5?vec3(.50,.80,1.):vec3(1.,.56,.30);a=1.-smoothstep(vR-uPx*.6,vR+uPx*.4,r);}
 else{c=vec3(1.,.47,.56);a=(1.-smoothstep(w,w+uPx,min(abs(q.x),abs(q.y))))*step(r,vR);}
 a*=vA;if(a<.01)discard;o=vec4(c*a,a);}`;

export class Renderer {
  constructor(cv) {
    const g = this.g = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!g) throw Error('This page needs WebGL 2.');
    this.cv = cv; this.hdr = !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float')); g.getExtension('EXT_float_blend');
    this.pStar = this.prog(STAR_V, STAR_F); this.pGlow = this.prog(QUAD, GLOW_F); this.pComp = this.prog(QUAD, COMP_F); this.pMark = this.prog(MARK_V, MARK_F);
    this.empty = g.createVertexArray(); this.sets = []; this.marks = null; this.maxPt = g.getParameter(g.ALIASED_POINT_SIZE_RANGE)[1];
    const N = 256, a = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { const c = bbRGB(teff(i / 255 * 5.6 - .6), 1.45); for (let k = 0; k < 3; k++) a[4 * i + k] = 255 * c[k]; a[4 * i + 3] = 255; }
    this.lut = this.tex(g.TEXTURE_2D, () => g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, N, 1, 0, g.RGBA, g.UNSIGNED_BYTE, a), g.LINEAR);
    this.map = this.tex(g.TEXTURE_2D, () => g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)), g.LINEAR);
    this.dIn = this.vol(new Uint8Array(1), [1, 1, 1]); this.dOut = this.vol(new Uint8Array(1), [1, 1, 1]); this.dust = null; this.key = ''; this.shape = { warp: [0, 5, 2, 0, 0, 0, 0, 0], bar: [28, .88, .35] }; this.glass = new Glass(this);
  }
  prog(v, f) { const g = this.g, p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(h)); g.attachShader(p, h); } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = g.getUniformLocation(p, n); } return { p, u }; }
  tex(t, fill, f) { const g = this.g, x = g.createTexture(); g.bindTexture(t, x); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); fill(); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, f], [g.TEXTURE_MAG_FILTER, f], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_R, g.CLAMP_TO_EDGE]]) g.texParameteri(t, k, v); return x; }
  vol(b, s) { const g = this.g; return this.tex(g.TEXTURE_3D, () => g.texImage3D(g.TEXTURE_3D, 0, g.R8, ...s, 0, g.RED, g.UNSIGNED_BYTE, b), g.LINEAR); }
  setMap(a, N, pic) { const g = this.g; this.map = this.tex(g.TEXTURE_2D, () => g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, N, N, 0, g.RGBA, g.UNSIGNED_BYTE, a), g.LINEAR); this.key = ''; if (pic) this.bake(pic, N); }
  // illustration layer, drawn once from the map
  bake(pic, n) { const g = this.g; this.src = this.tex(g.TEXTURE_2D, () => g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, n, n, 0, g.RGBA, g.UNSIGNED_BYTE, pic), g.LINEAR); this.pRich = this.prog(QUAD, RICH_F(HALF)); const N = Math.min(this.phone() ? 2048 : 2560, g.getParameter(g.MAX_TEXTURE_SIZE)); this.rich = this.mipTex(N); for (let i = 0; i < 16; i++) { this.slice(this.rich, N, [0, 0, HALF], i, 16); g.flush(); } this.mips(this.rich); }
  phone() { return Math.min(screen.width, screen.height) < 500; }
  mipTex(N) { const g = this.g; return this.tex(g.TEXTURE_2D, () => g.texStorage2D(g.TEXTURE_2D, Math.floor(Math.log2(N)) + 1, g.RGBA8, N, N), g.LINEAR); }
  mips(t) { const g = this.g; g.bindTexture(g.TEXTURE_2D, t); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); }
  slice(t, N, win, i, n) { const g = this.g, P = this.pRich; this.fb ||= g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); g.viewport(0, 0, N, N); g.disable(g.BLEND); g.useProgram(P.p); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.src); g.uniform1i(P.u.uMap, 0); g.uniform3fv(P.u.uWin, win); g.uniform1i(P.u.uX, win[2] < HALF / 2 ? 2 : 0); g.bindVertexArray(this.empty); g.enable(g.SCISSOR_TEST); g.scissor(0, Math.floor(i * N / n), N, Math.ceil(N / n) + 1); g.drawArrays(g.TRIANGLES, 0, 3); g.disable(g.SCISSOR_TEST); g.bindFramebuffer(g.FRAMEBUFFER, null); }
  // a sharper piece of the picture round the place in view, drawn a strip per frame; true while it still has work to do
  patch(x, y) { if (!this.pRich) return false; const P = this.pat ||= { N: this.phone() ? 1024 : 2048, t: [], k: 0, at: null, job: null, on: 0 }, far = (a, r) => !a || Math.hypot(a[0] - x, a[1] - y) > r; if (!P.job && far(P.at, 1300)) P.job = { at: [x, y], i: 0 }; if (P.job) { const b = 1 - P.k; P.t[b] ||= this.mipTex(P.N); this.slice(P.t[b], P.N, [P.job.at[0], P.job.at[1], 4600], P.job.i++, 20); if (P.job.i === 20) { this.mips(P.t[b]); P.k = b; P.first = !P.at; P.at = P.job.at; P.job = null; if (P.first) P.on = 0; this.key = ''; } return true; } if (P.on < 1) { P.on = Math.min(1, P.on + .08); this.key = ''; return true; } return false; }
  setDust(m, a, b) { const f = (q) => ({ o: q.first.map(v => v - q.step / 2), s: q.size.map(n => 1 / (n * q.step)) }); this.dIn = this.vol(a, m.inner.size); this.dOut = this.vol(b, m.outer.size); this.dust = { i: f(m.inner), o: f(m.outer) }; this.key = ''; }
  addStars(c) {
    const g = this.g, n = c.n, b = g.createBuffer(), vao = g.createVertexArray(); g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, n * 24, g.STATIC_DRAW); let o = 0;
    [['pos', 3, g.FLOAT, false, 12], ['M', 1, g.UNSIGNED_SHORT, true, 2], ['AG', 1, g.UNSIGNED_BYTE, true, 1], ['c', 1, g.UNSIGNED_BYTE, true, 1], ['v', 3, g.SHORT, false, 6], ['fl', 1, g.UNSIGNED_BYTE, false, 1], ['e', 1, g.UNSIGNED_BYTE, true, 1]].forEach(([k, s, t, nz, sz], i) => { g.bufferSubData(g.ARRAY_BUFFER, o, c[k]); g.enableVertexAttribArray(i); g.vertexAttribPointer(i, s, t, nz, sz, o); o += n * sz; });
    g.bindVertexArray(null); this.sets.push({ vao, n, b, base: c.start });
  }
  setMarks(pos, type, rad, on) { const g = this.g, m = this.marks = { n: type.length, vao: g.createVertexArray() }; g.bindVertexArray(m.vao);[[pos, 3], [type, 1], [rad, 1], [on, 1]].forEach(([a, s], i) => { const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, a, g.DYNAMIC_DRAW); g.enableVertexAttribArray(i); g.vertexAttribPointer(i, s, g.FLOAT, false, 0, 0); if (i === 3) m.on = b; if (!i) m.pos = b; }); g.bindVertexArray(null); }
  // the stars round Sagittarius A*, with places counted from the hole: M and colour are fixed, places change
  setNearStars(M, c) { const n = M.length; this.addStars({ n, start: 0, pos: new Float32Array(3 * n), M: Uint16Array.from(M, m => (m + 12) / 36 * 65535), AG: new Uint8Array(n), c: Uint8Array.from(c, q => (q + .6) / 5.6 * 255), v: new Int16Array(3 * n), fl: new Uint8Array(n), e: new Uint8Array(n) }); this.nr = this.sets.pop(); }
  setNear(pos) { const g = this.g; g.bindBuffer(g.ARRAY_BUFFER, this.nr.b); g.bufferSubData(g.ARRAY_BUFFER, 0, pos); }
  noiseTex() { const g = this.g; if (!this.nTex) { this.nTex = this.vol(noise(), [32, 32, 32]); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T, g.TEXTURE_WRAP_R]) g.texParameteri(g.TEXTURE_3D, k, g.REPEAT); } return this.nTex; }
  drawHole(v, W, H) {
    const g = this.g, h = v.hole, a = v.aspect, S = [v.s / a, v.s]; this.pHole ||= this.prog(QUAD, HOLE_F); 
    // only the part of the screen the hole can bend strongly
    const sn = Math.min(40 / h.d, .999), tn = h.d > 60 && h.dir[2] > .3 ? sn / Math.sqrt(1 - sn * sn) / h.dir[2] ** 2 * 1.05 : 99, cx = h.dir[0] / Math.max(h.dir[2], .01), cy = h.dir[1] / Math.max(h.dir[2], .01), f = (c, s, k) => Math.max(0, Math.min(1, (c + k * tn) * s / 2 + .5)), q = [f(cx, S[0], -1), f(cy, S[1], -1), f(cx, S[0], 1), f(cy, S[1], 1)], w = (q[2] - q[0]) * W, hh = (q[3] - q[1]) * H; if (w < 2 || hh < 2) return null;
    const k = Math.min(1, Math.sqrt(h.px / (w * hh))), tw = Math.max(8, Math.ceil(w * k / 16) * 16), th = Math.max(8, Math.ceil(hh * k / 16) * 16); let T = this.hT; if (!T || T.w !== tw || T.h !== th) { if (T) { T.t.forEach(t => g.deleteTexture(t)); g.deleteFramebuffer(T.f); } T = this.hT = { w: tw, h: th, t: [0, 1].map(() => this.tex(g.TEXTURE_2D, () => g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, tw, th, 0, g.RGBA, g.HALF_FLOAT, null), g.LINEAR)), f: g.createFramebuffer() }; g.bindFramebuffer(g.FRAMEBUFFER, T.f); T.t.forEach((t, i) => g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, t, 0)); }
    g.bindFramebuffer(g.FRAMEBUFFER, T.f); g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]); g.viewport(0, 0, tw, th); g.disable(g.BLEND); const { p, u } = this.pHole; g.useProgram(p); g.uniform4fv(u.uQ, q); g.uniform2fv(u.uS, S); g.uniform3fv(u.uC, h.C); g.uniform3fv(u.uR, h.R); g.uniform3fv(u.uU, h.U); g.uniform3fv(u.uL, h.L); g.uniform4fv(u.uPh, PHASE(h.t)); g.uniform1f(u.uGas, h.gas); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_3D, this.noiseTex()); g.uniform1i(u.uN, 0); g.bindVertexArray(this.empty); g.drawArrays(g.TRIANGLES, 0, 3); return { t: T.t, q };
  }
  setOn(a) { const g = this.g; g.bindBuffer(g.ARRAY_BUFFER, this.marks.on); g.bufferSubData(g.ARRAY_BUFFER, 0, a); }
  setMarkPos(a) { const g = this.g; g.bindBuffer(g.ARRAY_BUFFER, this.marks.pos); g.bufferSubData(g.ARRAY_BUFFER, 0, a); }
  target(w, h, old, f = this.g.NEAREST, lo) { const g = this.g; if (old && old.w === w && old.h === h) return old; if (old) { g.deleteTexture(old.t); g.deleteFramebuffer(old.f); } const t = this.tex(g.TEXTURE_2D, () => this.hdr && !lo ? g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, w, h, 0, g.RGBA, g.HALF_FLOAT, null) : g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null), f), b = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, b); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return { t, f: b, w, h }; }
  draw(v) {
    const g = this.g, W = this.cv.width, H = this.cv.height, px = v.px, cam = v.cam, hi = cam.map(Math.fround), lo = v.lo || cam.map((c, i) => c - hi[i]);
    const view = u => { g.uniform3fv(u.uR, v.R); g.uniform3fv(u.uU, v.U); g.uniform3fv(u.uL, v.L); g.uniform2f(u.uS, v.s / v.aspect, v.s); };
    // glow at reduced size, only recomputed when something it depends on changed
    const q = v.moving ? v.gq * .6 : v.gq, gw = Math.max(16, Math.round(W * q)), gh = Math.max(16, Math.round(H * q)); this.gl = this.target(gw, gh, this.gl, g.LINEAR);
    const key = [v.pos.map(c => c.toFixed(1)), [...v.R, ...v.L].map(c => c.toFixed(5)), v.s.toFixed(4), gw, gh, v.model, v.absorb, v.clouds, v.only, v.det.toFixed(3), (v.close || 0).toFixed(3), this.shape.warp[0], !!this.dust].join();
    const on = v.model || v.clouds;
    if (on && key !== this.key) {
      this.key = key; const { p, u } = this.pGlow; g.bindFramebuffer(g.FRAMEBUFFER, this.gl.f); g.viewport(0, 0, gw, gh); g.disable(g.BLEND); g.useProgram(p); view(u); g.uniform3fv(u.uC, v.pos);
      [[this.map, g.TEXTURE_2D, u.uMap], [this.dIn, g.TEXTURE_3D, u.uIn], [this.dOut, g.TEXTURE_3D, u.uOut], [this.rich || this.map, g.TEXTURE_2D, u.uRich], [this.pat?.at ? this.pat.t[this.pat.k] : this.map, g.TEXTURE_2D, u.uPat], [this.noiseTex(), g.TEXTURE_3D, u.uNz]].forEach(([t, k, l], i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(k, t); g.uniform1i(l, i); });
      const D = this.dust || { i: { o: [0, 0, 0], s: [1, 1, 1] }, o: { o: [0, 0, 0], s: [1, 1, 1] } }; g.uniform3fv(u.uI0, D.i.o); g.uniform3fv(u.uI1, D.i.s); g.uniform3fv(u.uO0, D.o.o); g.uniform3fv(u.uO1, D.o.s);
      g.uniform1f(u.uHave, this.dust ? 1 : 0); g.uniform1f(u.uGlow, v.model ? 1.1e-3 : 0); g.uniform1f(u.uDust, v.absorb ? 1 : 0); g.uniform1f(u.uClouds, v.clouds ? .55 / v.glow : 0); g.uniform1f(u.uSeed, 0); g.uniform1f(u.uOnly, v.only ? 1 : 0); g.uniform1f(u.uDet, this.rich && !v.only ? v.det : 0); g.uniform1f(u.uCl, this.rich && !v.only ? v.close || 0 : 0); g.uniform4fv(u.uPW, this.pat?.at ? [...this.pat.at, 4600, this.pat.on] : [0, 0, 1, 0]); g.uniform1fv(u.uW, this.shape.warp); { const b = this.shape.bar, a = b[0] * Math.PI / 180; g.uniform4f(u.uBar, Math.cos(a), Math.sin(a), b[1] * 1000, b[2]); } g.bindVertexArray(this.empty); g.drawArrays(g.TRIANGLES, 0, 3);
    }
    this.h = this.target(W, H, this.h); g.bindFramebuffer(g.FRAMEBUFFER, this.h.f); g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE);
    if (v.stars) {
      const { p, u } = this.pStar; g.useProgram(p); view(u); g.uniform3fv(u.uHi, hi); g.uniform3fv(u.uLo, lo); g.uniform1f(u.uT, v.time * KMS / 30); g.uniform1f(u.uLim, v.lim); g.uniform1f(u.uPx, px); g.uniform1f(u.uMode, v.mode); g.uniform1f(u.uHide, v.hide); g.uniform1f(u.uFaint, v.faint || .03); g.uniform1f(u.uLift, v.lift || 0);
      g.uniform4fv(u.uBox, v.box || [0, 0, 0, 0]); g.uniform1f(u.uBoxOn, v.box ? 1 : 0); g.uniform1f(u.uNear, v.near ? 1 : 0); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.lut); g.uniform1i(u.uLut, 0);
      for (const s of this.sets) { g.uniform1f(u.uBase, s.base); g.bindVertexArray(s.vao); g.drawArrays(g.POINTS, 0, s.n); }
      if (v.near0) { const q = v.near0; this.setNear(q.pos); g.uniform3fv(u.uHi, q.cam); g.uniform3f(u.uLo, 0, 0, 0); g.uniform1f(u.uT, 0); g.uniform1f(u.uLim, q.lim); g.uniform1f(u.uLift, 0); g.uniform1f(u.uMode, 0); g.uniform1f(u.uBoxOn, 0); g.uniform1f(u.uNear, 0); g.uniform1f(u.uHide, -1); g.bindVertexArray(this.nr.vao); g.drawArrays(g.POINTS, 0, this.nr.n); }
    }
    const hole = v.hole && this.hdr ? this.drawHole(v, W, H) : null;
    this.sc = this.target(W, H, this.sc, g.LINEAR, true); g.bindFramebuffer(g.FRAMEBUFFER, this.sc.f); g.viewport(0, 0, W, H); g.disable(g.BLEND);
    { const { p, u } = this.pComp; g.useProgram(p); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.h.t); g.uniform1i(u.uHdr, 0); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.gl.t); g.uniform1i(u.uGl, 1); g.uniform1f(u.uG, on ? v.glow : 0); g.uniform1f(u.uDet, v.only ? 0 : v.det); g.uniform1f(u.uHole, hole ? v.hole.k : 0); g.uniform1f(u.uCl, v.only ? 0 : v.close || 0); g.uniform1i(u.uHe, 2); g.uniform1i(u.uHb, 3); if (hole) { g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, hole.t[0]); g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, hole.t[1]); g.uniform4fv(u.uQ, hole.q); g.uniform2f(u.uS, v.s / v.aspect, v.s); g.uniform3fv(u.uHv, v.hole.dir); g.uniform1f(u.uHd, v.hole.d); } g.bindVertexArray(this.empty); g.drawArrays(g.TRIANGLES, 0, 3); }
    if (this.marks) { const { p, u } = this.pMark; g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.useProgram(p); view(u); g.uniform3fv(u.uHi, hi); g.uniform3fv(u.uLo, lo); g.uniform1f(u.uPx, px); g.uniform1f(u.uH, H); g.uniform1f(u.uD, v.dist); g.uniform1fv(u.uA, v.marks); g.bindVertexArray(this.marks.vao); g.drawArrays(g.POINTS, 0, this.marks.n); }
    this.glass.draw(this.sc, v.ov, v.sets, { px, light: v.light, touch: v.touch }); g.bindVertexArray(null);
  }
}
