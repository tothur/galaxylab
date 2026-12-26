// The look of the galaxy from outside. Large shapes come from the reconstruction (uMap); the fine clouds, dust threads,
// clusters and nebulae drawn on them here are illustration, made on the graphics chip: once for the whole disc, and again finer for the piece in view. Planes: young light, nebulae, clusters, dust.
export const RICH_F = HALF => `#version 300 es
precision highp float;precision highp int;
in vec2 u;out vec4 o;uniform sampler2D uMap;uniform vec3 uWin;uniform int uX;
uint h1(uvec2 p){p=p*1664525u+1013904223u;p.x+=p.y*1664525u;p.y+=p.x*1664525u;p^=p>>16u;p.x+=p.y*1664525u;p.y+=p.x*1664525u;p^=p>>16u;return p.x;}
float H(ivec2 p,int s){return float(h1(uvec2(p+ivec2(4096+s*131,8192+s*57)))>>8u)/16777216.;}
float vn(vec2 p,int s){ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(H(i,s),H(i+ivec2(1,0),s),f.x),mix(H(i+ivec2(0,1),s),H(i+ivec2(1,1),s),f.x),f.y);}
// point of the disc with the winding of the arms partly undone: noise drawn there comes out as trailing feathers
vec2 un(vec2 g,float R,float k){float a=atan(g.y,-g.x)+k*log(max(R,300.)/8000.);return R*vec2(cos(a),sin(a));}
float fbm(vec2 g,float R,float sc,float k,int n,int s){float v=0.,a=.5,w=0.;for(int i=0;i<n;i++){v+=a*vn(un(g,R,k)/sc+float(i)*17.3,s+i);w+=a;a*=.56;sc*=.5;k*=.80;}return v/w;}
float ridge(vec2 g,float R,float sc,float k,int n,int s){float v=0.,a=.5,w=0.,pr=1.;for(int i=0;i<n;i++){float r=1.-abs(2.*vn(un(g,R,k)/sc+float(i)*9.7,s+i)-1.);r*=r;v+=a*r*pr;pr=clamp(r*1.6,0.,1.);w+=a;a*=.6;sc*=.52;k*=.82;}return v/w;}
vec4 M(vec2 g){vec4 m=texture(uMap,g/(2.*${HALF}.)+.5);return m*m;}
void main(){vec2 g=uWin.xy+(u*2.-1.)*uWin.z;float R=length(g);vec2 e=g/max(R,1.);
 vec2 dw=vec2(fbm(g,R,2600.,1.6,4,1),fbm(g,R,2600.,1.6,4,11))-.5,q=g+dw*1500.*smoothstep(3000.,7000.,R);
 vec4 m=M(q);float av=(M(g+vec2(1500.,0)).g+M(g-vec2(1500.,0)).g+M(g+vec2(0,1500.)).g+M(g-vec2(0,1500.)).g+m.g)*.2,c=m.g/max(av,.004);
 float f1=fbm(g+dw*900.,R,1900.,1.45,6+uX,21),f2=vn(g/330.,41)*.5+vn(g/160.,42)*.3+vn(g/75.,43)*.2,f3=fbm(g+dw*300.,R,620.,.55,5+uX,61);
 float tx=exp(2.6*(f1-.5))*exp(2.6*(f3-.5))*exp(1.1*(f2-.5)),y=m.g*tx*.86;
 // clusters: many faint, few bright, only where stars form
 float act=clamp(c*c*exp(5.*(f1-.5))*(.3+f3),0.,3.),cl=0.,hii=0.;
 for(int k=0;k<2;k++){float s=k==0?60.:130.;ivec2 b=ivec2(floor(g/s));for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){ivec2 n=b+ivec2(i,j);if(H(n,71+k)<.30*act){vec2 p=(vec2(n)+vec2(H(n,81+k),H(n,91+k)))*s;float L=min(pow(H(n,101+k)+.01,-.8)*.25,6.);cl+=L*exp(-dot(g-p,g-p)/(2.*150.));}}}
 {float s=300.;ivec2 b=ivec2(floor(g/s));for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){ivec2 n=b+ivec2(i,j);if(H(n,131)<.05*act*act){vec2 p=(vec2(n)+vec2(H(n,132),H(n,133)))*s;float w=mix(13.,38.,pow(H(n,134),3.));hii+=exp(-dot(g-p,g-p)/(2.*w*w));}}}
 // dust: threads, densest along the inner edge of the arms
 float ed=M(q+e*380.).g/max(av,.004),r1=ridge(g+dw*700.,R,1000.,1.2,6+uX,151),r2=ridge(g+dw*400.,R,300.,.5,5+uX,171);
 float lane=smoothstep(.75,1.7,ed),pt=smoothstep(.35,.65,fbm(g+dw*900.,R,1500.,.8,3,191)),th=(smoothstep(.30,.75,r1)*mix(.5,2.2,lane)+smoothstep(.32,.75,r2)*mix(.4,1.8,lane))*(.25+pt),d=m.a*(.5+9.*th)*(4.+6.*smoothstep(9000.,4000.,R));
 o=vec4(sqrt(clamp(y*.7,0.,1.)),sqrt(clamp(hii*m.g*1.6,0.,1.)),sqrt(clamp(cl*m.g*.8,0.,1.)),sqrt(clamp(d/12.,0.,1.)));}`;
