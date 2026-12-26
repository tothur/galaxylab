// Sagittarius A*: light paths round a spinning black hole, followed one by one on the graphics chip.
// Kerr metric in Cartesian Kerr-Schild coordinates, lengths in GM/c² (pipeline/kerr_check.py tests these equations against
// known shadow sizes and bending angles). The gas is a simple thick, hot, see-through flow; its ripples are illustration.
export const RG = 4.297e6 * 9.87063e-9 /* au */, MU = 4.297e6 * 4.92549e-6 /* s */, SPIN = .9;
const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;\n';
export const HOLE_F = HEAD + `in vec2 u;layout(location=0) out vec4 oE;layout(location=1) out vec4 oB;
uniform vec4 uQ;uniform vec2 uS;uniform vec3 uC,uR,uU,uL;uniform vec4 uPh;uniform float uGas;uniform sampler3D uN;
const float A=${SPIN.toFixed(3)},RH=1.0+sqrt(1.0-A*A),RS=40.;
float rad(vec3 x){float w=dot(x,x)-A*A;return sqrt(.5*(w+sqrt(w*w+4.*A*A*x.z*x.z)));}
void rhs(vec3 x,vec3 p,out vec3 dx,out vec3 dp){
 float r=rad(x),r2=r*r,D=r2+A*A,S=r2+A*A*x.z*x.z/r2;vec3 l=vec3((r*x.x+A*x.y)/D,(r*x.y-A*x.x)/D,x.z/r);float f=2.*r/S;
 float G=dot(x.xy,x.xy)*r/(D*D)+x.z*x.z/(r2*r);vec3 rx=vec3(x.xy/D,x.z/r2)/G;
 vec3 dS=(2.*r-2.*A*A*x.z*x.z/(r2*r))*rx;dS.z+=2.*A*A*x.z/r2;vec3 df=2.*rx/S-f*dS/S;
 float q=dot(l,p)-1.;vec3 dq=rx*(dot(p.xy,x.xy)/D-(l.x*p.x+l.y*p.y)*2.*r/D-p.z*x.z/r2);dq+=vec3((p.x*r-p.y*A)/D,(p.x*A+p.y*r)/D,p.z/r);
 dx=p-f*q*l;dp=.5*q*q*df+f*q*dq;}
float nz(vec3 q){return texture(uN,q/32.).r*.5+texture(uN,q/14.+.37).r*.3+texture(uN,q/6.3+.71).r*.2;}
float ripple(vec3 x,float r,float Om){float v=0.;for(int k=0;k<2;k++){float t=k==0?uPh.x:uPh.y,sd=k==0?uPh.z:uPh.w,a=-Om*t,w=1.-abs(2.*t/90.-1.),c=cos(a),s=sin(a);vec3 q=vec3(c*x.x-s*x.y,s*x.x+c*x.y,x.z)*(7./(3.+r))+sd*vec3(5.3,2.1,7.7);v+=w*exp(6.5*(nz(q)-.5));}return v;}
float gas(vec3 x,vec3 p,float r){float h=x.z/(.36*r+.15);if(r>27.)return 0.;float n=exp(-.5*h*h)*pow(r/4.,-3.1)*exp(-r*r/120.)*smoothstep(27.,17.,r);if(n<3e-4)return 0.;
 float Om=1./(pow(r,1.5)+A),r2=r*r,D=r2+A*A,f=2.*r/(r2+A*A*x.z*x.z/r2);vec3 l=vec3((r*x.x+A*x.y)/D,(r*x.y-A*x.x)/D,x.z/r),v=Om*vec3(-x.y,x.x,0.)-l*(.05+.38*smoothstep(4.,1.45,r));
 float lv=1.+dot(l,v),N=max(1.-dot(v,v)-f*lv*lv,.02),g=sqrt(N)/max(1.+dot(p,v),.02);return n*pow(min(g,3.),2.7)*ripple(x,r,Om);}
void main(){vec2 sc=mix(uQ.xy,uQ.zw,u),nd=(sc*2.-1.)/uS;vec3 n=normalize(uR*nd.x+uU*nd.y+uL),x=uC;float cn=dot(x,n),b2=dot(x,x)-cn*cn;oE=vec4(0,0,0,1);oB=vec4(0);
 if(b2>RS*RS*.98||(cn>0.&&dot(x,x)>RS*RS))return;if(dot(x,x)>RS*RS)x+=n*(-cn-sqrt(RS*RS-b2));
 float r=rad(x),D=r*r+A*A,f=2.*r/(r*r+A*A*x.z*x.z/(r*r));vec3 l=vec3((r*x.x+A*x.y)/D,(r*x.y-A*x.x)/D,x.z/r);float c=dot(l,n),a=1.-f,k=(f*c-sqrt(f*f*c*c+a*(1.+f*c*c)))/a;vec3 p=(n+f*(k+c)*l)/(f*(k+c)-k);
 float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453),E=0.;bool dead=true;vec3 d1,q1,d2,q2,d3,q3,d4,q4;
 for(int i=0;i<120;i++){float h=(r<16.?.105:.17)*max(r-.55*RH,.25);if(i==0)h*=.3+.7*j;
  rhs(x,p,d1,q1);rhs(x+.5*h*d1,p+.5*h*q1,d2,q2);rhs(x+.5*h*d2,p+.5*h*q2,d3,q3);rhs(x+h*d3,p+h*q3,d4,q4);
  vec3 xm=x+.5*h*d2;x+=h/6.*(d1+2.*d2+2.*d3+d4);p+=h/6.*(q1+2.*q2+2.*q3+q4);
  if(r<30.)E+=gas(xm,p,rad(xm))*h;r=rad(x);if(r<RH*1.03||dot(p,p)>900.)break;if(r>RS+1.&&dot(x,p)>0.){dead=false;break;}}
 E*=uGas;E*=E/(E+.035);oE=vec4(E,.40*pow(E,1.32),.10*pow(E,1.9),dead?0.:1.);
 if(!dead){rhs(x,p,d1,q1);d1=normalize(d1);float z=dot(d1,uL);oB=vec4(z<.05?vec2(9.):clamp((vec2(dot(d1,uR),dot(d1,uU))/z*uS*.5+.5)-sc,-9.,9.),1.,0.);}}`;
// smooth random bricks for the ripples
export function noise(n = 32) { let s = 7; const a = new Uint8Array(n ** 3); for (let i = 0; i < a.length; i++) { s = Math.imul(s ^ s >>> 15, 2246822519) + 1013904223 | 0; a[i] = (s >>> 13) & 255; } return a; }
export const PHASE = t => { const T = 90, a = t / T, b = a + .5; return [(a % 1) * T, (b % 1) * T, Math.floor(a) % 61, (Math.floor(b) + 31) % 61]; };
