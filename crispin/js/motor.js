/* ================= Motor gráfico 2026: luz solar con sombras, materiales pintados, agua con refracción, niebla, partículas y revelado HDR ================= */
"use strict";
const MOTOR=(()=>{
let gl=null,Q={rs:1,sh:2048,bloom:1,rays:1},HF=null,ready=0;
const P={},TX={},FB={};
const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler2DShadow;
`;
const LIB=`
uniform vec3 uEye,uSun,uSunC,uAmbS,uAmbG,uFogC;uniform vec4 uFog;uniform float uT,uWet,uExpo;uniform mat4 uSM;uniform vec4 uPL[8];uniform vec3 uPC[8];uniform int uNP;
uniform highp sampler2DShadow tSh;uniform sampler2D tSky;uniform vec4 uSky;uniform vec3 uSkyT,uSkyB;uniform float uFlash;
vec3 lin(vec3 c){return c*c*(c*.305306+.682171)+c*.012523;}
vec3 sky(vec3 d,float lod){float az=atan(d.x,-d.z)/6.2831853;float el=asin(clamp(d.y,-1.,1.));float u=(az+uSky.w)*uSky.x;u=abs(fract(u*.5)*2.-1.);float v=(el-uSky.y)/(uSky.z-uSky.y);
 vec3 c=lin(textureLod(tSky,vec2(u,1.-clamp(v,.004,.996)),lod).rgb);c=mix(c,uSkyT,smoothstep(.72,1.02,v));c=mix(uSkyB,c,smoothstep(-.03,.14,v));return c*(1.+uFlash*1.6);}
float shadow(vec3 wp,vec3 n){vec4 s=uSM*vec4(wp+n*.10,1.);vec3 q=s.xyz*.5+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.)return 1.;float r=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)*6.28;float c=cos(r),k=sin(r);mat2 m=mat2(c,k,-k,c);float t=1./float(textureSize(tSh,0).x)*1.7;float a=0.;
 a+=texture(tSh,vec3(q.xy+m*vec2(.9,.2)*t,q.z));a+=texture(tSh,vec3(q.xy+m*vec2(-.6,.7)*t,q.z));a+=texture(tSh,vec3(q.xy+m*vec2(-.3,-.9)*t,q.z));a+=texture(tSh,vec3(q.xy,q.z));vec2 e=abs(q.xy*2.-1.);return mix(a*.25,1.,smoothstep(.85,1.,max(e.x,e.y)));}
float fogA(vec3 wp){float d=length(wp-uEye);float f=smoothstep(uFog.x,uFog.y,d);f=1.-(1.-f)*(1.-f*.35);float h=clamp((uFog.z-wp.y)*uFog.w,0.,1.)*smoothstep(4.,60.,d);return clamp(max(f*.93,h*.75),0.,1.);}
vec3 fogC(vec3 wp){vec3 v=normalize(wp-uEye);float s=pow(max(dot(v,uSun),0.),8.);vec3 k=sky(normalize(vec3(v.x,max(v.y,.02),v.z)),6.);return mix(uFogC*(1.+uFlash),k,.62)+uSunC*s*.08;}
vec3 points(vec3 wp,vec3 n){vec3 r=vec3(0.);for(int i=0;i<uNP;i++){vec3 l=uPL[i].xyz-wp;float d2=dot(l,l);float a=uPL[i].w/(1.+d2*.55);a*=smoothstep(26.,14.,sqrt(d2));r+=uPC[i]*a*(.35+.65*max(dot(n,normalize(l)),0.));}return r;}
`;
/* ---- vértices ---- */
const VS=`
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;layout(location=3) in float aM;layout(location=4) in vec2 aUV;layout(location=5) in float aB;layout(location=6) in float aF;layout(location=7) in float aO;
uniform mat4 uVP,uM;uniform float uT2;uniform vec2 uUS;
#ifdef SKIN
uniform mat4 uB[8];
#endif
out vec3 vP,vN,vC;out vec2 vUV;out float vA;flat out int vM;out vec3 vL;
void main(){vec3 p=aP,n=aN;vC=aC.rgb;vA=aC.a;vM=int(aM+.5);vUV=aUV*uUS;
#ifdef SKIN
 p*=1./8000.;vA=aO;vUV=p.xy*2.;vM=int(aM/16.+.5);int b=int(aB+.5);if(b==7){float f=clamp((p.x-.18)*1.1,0.,1.);p.z+=f*f*(.28*sin(uT2*7.+p.x*5.)+.10*sin(uT2*11.3-p.x*8.));p.y+=f*f*.16*sin(uT2*6.1+p.x*4.);}
 if(b==5||b==6){float f=aF*aF;p.x+=f*.20*sin(uT2*3.1+float(b))*1.1;p.z+=f*(.22*sin(uT2*2.3+float(b)*2.));}
 mat4 B=uB[b];p=(B*vec4(p,1.)).xyz;n=mat3(B)*n;
#else
 if(vM==14){vec4 w0=uM*vec4(p,1.);float s=aC.a;p.x+=s*(.22*sin(uT2*1.7+w0.x*.31+w0.z*.23)+.07*sin(uT2*4.3+w0.x*1.7));p.z+=s*.14*sin(uT2*1.3+w0.z*.4);vA=1.;}
#endif
 vL=p;vec4 w=uM*vec4(p,1.);vP=w.xyz;vN=mat3(uM)*(n/vec3(dot(uM[0].xyz,uM[0].xyz),dot(uM[1].xyz,uM[1].xyz),dot(uM[2].xyz,uM[2].xyz)));gl_Position=uVP*w;}`;
const FS=LIB+`
in vec3 vP,vN,vC;in vec2 vUV;in float vA;flat in int vM;in vec3 vL;out vec4 o;
uniform sampler2DArray tMat;uniform sampler2D tFol,tWav;uniform float uCau;uniform vec4 uTint;uniform vec3 uSA,uSB,uShell;uniform float uMode,uEmis;
const float MS[14]=float[14](.12,.17,.2,.11,.12,.10,.16,.16,.17,.15,.2,.2,.2,.2);
void main(){
 vec3 N=normalize(vN);vec3 V=normalize(uEye-vP);if((vM==6||vM==4)&&dot(N,V)<0.)N=-N;vec3 c;float h0=.5;float gloss=.12,shin=24.,sss=0.,ao=vA,rim=0.;int m=vM;
 if(uMode>2.5){o=vec4(lin(vC)*uTint.rgb*1.6,uTint.a);return;}
#ifdef SKIN
 if(m==2){float k=vC.r;c=mix(uSA,uSB,k)*vC.g*1.15;gloss=.03;rim=.25;}else{c=vC;if(m==0)c*=uShell;if(m==0){gloss=.55;shin=70.;rim=.35;sss=.25;}else if(m==1){gloss=.22;shin=30.;sss=.35;rim=.2;}else if(m==3){gloss=1.6;shin=220.;}else{gloss=.04;rim=.15;}}
 c=lin(c);
#else
 if(m==14){vec4 t=texture(tFol,vUV);if(t.a<.42)discard;c=lin(t.rgb*vC*1.5);if(!gl_FrontFacing)N=-N;N=normalize(mix(N,normalize(vN),.8));sss=.75;gloss=.05;ao=mix(.55,1.,t.g);}
 else{int L=m>=10&&m<13?0:min(m,9);vec2 uv=vUV*MS[L];vec4 t=texture(tMat,vec3(uv,float(L)));c=lin(vC);
  float h=t.r;if(L==1)h=mix(.62,h,.72);if(m>=10&&m<13)h=mix(.72,h,m==12?.35:.12);h0=h;c*=mix(vec3(1.),vec3(h*h*3.2+.18),.78);c*=mix(vec3(.90,.98,1.14),vec3(1.13,1.02,.86),t.g);
  vec3 dx=dFdx(vP),dy=dFdy(vP);vec2 du=dFdx(uv),dv=dFdy(uv);vec3 a=cross(dy,N),b=cross(N,dx);vec3 T=a*du.x+b*dv.x,B=a*du.y+b*dv.y;float im=inversesqrt(max(dot(T,T),dot(B,B))+1e-12);vec2 nm=(t.ba*2.-1.);float ns=m==7?.35:m==6?.5:.85;N=normalize(N+(T*nm.x+B*nm.y)*im*ns);
  if(m==6){sss=.6;gloss=.2;}if(m==3||m==9)gloss=.10;if(m==1||m==2)gloss=.07;if(m==8)gloss=.16;if(m==10){gloss=1.5;shin=90.;}if(m==11){gloss=1.1;shin=160.;sss=.4;rim=.6;}if(m==12){gloss=.8;shin=60.;rim=.3;sss=.3;}}
 float up=smoothstep(.2,.9,N.y);gloss+=uWet*(.12+.30*up)*(.4+1.1*h0);shin=mix(shin,90.,uWet*.8);c*=1.-uWet*.28*(m==14?.4:1.);
#endif
 c*=uTint.rgb;
 float sh=shadow(vP,normalize(vN));if(uCau>0.){vec2 q=vP.xz*.10+vec2(vP.y*.05,-vP.y*.03);float k=min(texture(tWav,q+uT*vec2(.018,.011)).b,texture(tWav,q*1.3-uT*vec2(.013,.02)+.4).b);sh*=1.+uCau*(smoothstep(.34,.72,k)*2.6-.55);}float nl=dot(N,uSun);float dif=max(nl,0.);float wrap=max((nl+.45)/1.45,0.);
 vec3 L=uSunC*sh*mix(vec3(dif),vec3(wrap)*vec3(1.,.72,.55)+dif*.4,sss*.6);
#ifndef SKIN
 if(m==14||m==6)L+=uSunC*sh*max(dot(-N,uSun),0.)*.55*sss*vec3(.8,1.,.35);
#endif
 vec3 amb=mix(uAmbG,uAmbS,N.y*.5+.5)*(1.+uFlash*1.5);L+=amb*ao*mix(ao,1.,.4);L+=points(vP,N);
 vec3 H=normalize(uSun+V);float sp=pow(max(dot(N,H),0.),shin)*(shin+8.)*.04;vec3 col=c*L;col+=uSunC*sh*sp*gloss*step(0.,nl);
 vec3 R=reflect(-V,N);float fr=pow(1.-max(dot(N,V),0.),4.);col+=mix(uAmbG,uAmbS,smoothstep(-.4,.5,R.y))*gloss*(.10+fr*1.1)*ao;col+=uAmbS*rim*fr*ao*1.3+uSunC*rim*fr*.35*sh;
 if(m==13)col=lin(vC)*uTint.rgb*uEmis*1.7;
 col=mix(col,fogC(vP),fogA(vP));o=vec4(col,uTint.a);}`;
const FSH=`in vec2 vUV;flat in int vM;uniform sampler2D tFol;out vec4 o;void main(){if(vM==14&&texture(tFol,vUV).a<.4)discard;o=vec4(1.);}`;
/* ---- agua ---- */
const FSW=LIB+`
in vec3 vP,vN,vC;in vec2 vUV;in float vA;flat in int vM;in vec3 vL;out vec4 o;
uniform sampler2D tCol,tDep,tWav;uniform vec4 uTint;uniform vec2 uPx,uFlow;uniform float uMode,uNear,uFar,uChop,uWhite;uniform vec3 uDeep,uShal;uniform vec4 uRing[16];uniform int uNR;
float lz(float d){return 2.*uNear*uFar/(uFar+uNear-(d*2.-1.)*(uFar-uNear));}
void main(){vec2 sp=gl_FragCoord.xy*uPx;float fz=lz(gl_FragCoord.z);vec3 V=normalize(uEye-vP);
 if(uMode>3.5){/* remolino */ vec2 q=vL.xz;float r=length(q),a=atan(q.y,q.x);float s=a+2.3/(r+.22)-uT*1.7;vec3 w=texture(tWav,vec2(s*.477,r*.8+uT*.12)).rgb;vec3 w2=texture(tWav,vec2(s*.318+.3,r*1.7-uT*.05)).rgb;
  float band=smoothstep(.25,.95,sin(s*4.+w.b*4.5+w2.b*2.)*.5+.5)*w2.b;float foam=smoothstep(.34,.90,band+w.b*.40)*smoothstep(.10,.55,r)*.85;foam=max(foam,smoothstep(.12,.0,abs(r-.93+w.b*.10))*.9);
  vec3 c=mix(vec3(.004,.03,.045),uShal*.75,smoothstep(.02,.85,r));vec3 N=normalize(vec3((w.xy-.5)*1.4,1.).xzy+vec3(-q.x,0.,-q.y)*.6);vec3 R=reflect(-V,N);R.y=abs(R.y);c+=sky(R,3.)*(.05+.4*pow(1.-max(dot(N,V),0.),4.));c+=uSunC*pow(max(dot(N,normalize(uSun+V)),0.),90.)*.8;c=mix(c,(uAmbS*1.1+uSunC*.45),foam*.88);c*=uTint.rgb;
  float al=smoothstep(1.,.82,r+w.b*.12);c=mix(c,fogC(vP),fogA(vP));o=vec4(c,al);return;}
 if(uMode>1.5){/* cascada */ float u=vUV.x,y=vP.y;float t=uT;float n1=texture(tWav,vec2(u*.055,y*.010+t*.33)).b,n2=texture(tWav,vec2(u*.13+.4,y*.022+t*.62)).b,n3=texture(tWav,vec2(u*.31,y*.045+t*1.05)).b;float f=n1*.5+n2*.35+n3*.3;float st=smoothstep(.30,.78,f);
  vec3 c=mix(uShal*.55,(uAmbS*1.05+uSunC*.55),st);c+=uSunC*.25*smoothstep(.72,.95,f);float ed=min(vUV.y,1.);c=mix(c,(uAmbS+uSunC*.5),smoothstep(26.,0.,y-uTint.a)*.0);c=mix(c,fogC(vP),fogA(vP)*.8);float sd=lz(texture(tDep,sp).r);o=vec4(c*uTint.rgb,(.80+.2*st)*smoothstep(0.,.8,sd-fz));return;}
 vec2 w=vP.xz;vec2 fl=uFlow*uT;vec3 a=texture(tWav,w*.031+fl*.031+vec2(uT*.010,uT*.014)).rgb,b=texture(tWav,w*.083+fl*.083*1.15-vec2(uT*.021,uT*.013)).rgb,d=texture(tWav,w*.23+fl*.23*1.05+vec2(-uT*.03,uT*.045)).rgb;
 float dist=length(uEye-vP);vec2 nn=(a.xy-.5)*1.5+(b.xy-.5)*1.0+(d.xy-.5)*.55*smoothstep(90.,10.,dist);vec3 N=normalize(vec3(nn.x*uChop,1.,nn.y*uChop)+vN*vec3(1.,0.,1.));
 float sd=lz(texture(tDep,sp).r);float th=max(sd-fz,0.);vec2 rf=N.xz*.035*min(th*.5,1.)*(18./(dist+12.));float sd2=lz(texture(tDep,sp+rf).r);if(sd2<fz){rf=vec2(0.);sd2=sd;}th=max(sd2-fz,0.);
 vec3 under=texture(tCol,sp+rf).rgb;float k=1.-exp(-th*.36);vec3 wc=mix(uShal,uDeep,smoothstep(0.,6.,th));vec3 lit=(uAmbS*.75+uSunC*.42*shadow(vP,vec3(0.,1.,0.))+points(vP,N)*.5);vec3 c=mix(under*mix(vec3(1.),uShal*3.+.25,min(th*.5,1.)),wc*lit,k);
 float nv=max(dot(N,V),0.);float F=.03+.97*pow(1.-nv,5.);vec3 R=reflect(-V,N);R.y=abs(R.y)+.02;vec3 rc=sky(normalize(R),2.5);c=mix(c,rc,clamp(F*.95,0.,.85));
 vec3 H=normalize(uSun+V);float spk=pow(max(dot(N,H),0.),300.)*4.+pow(max(dot(N,H),0.),40.)*.14;c+=uSunC*spk*shadow(vP,vec3(0.,1.,0.));
 for(int i=0;i<uNP;i++){vec3 l=normalize(uPL[i].xyz-vP);c+=uPC[i]*pow(max(dot(N,normalize(l+V)),0.),50.)*.5;}
 float ft=texture(tWav,w*.11+fl*.11).b*.55+texture(tWav,w*.29+fl*.29+.37).b*.55;
 float foam=smoothstep(1.5,.0,sd-fz)*.95*(1.-vC.b);foam=max(foam,vC.r*vC.r*1.05);
 for(int i=0;i<uNR;i++){vec2 e=w-uRing[i].xy;float r=length(e)/uRing[i].z;float k2=uRing[i].w;foam=max(foam,(k2>1.?k2-1.:k2*smoothstep(.2,.7,r))*smoothstep(1.35,.75,r));}
 foam=max(foam,uWhite*smoothstep(.50,.85,a.b*.6+texture(tWav,w*.017-vec2(uT*.006,0.)).b*.5));
 foam=min(foam,1.);float fm=smoothstep(1.0-foam*.92,1.42-foam*.80,ft+.30);fm*=.55+.45*d.b;vec3 fc=uAmbS*1.0+uSunC*.5*shadow(vP,vec3(0.,1.,0.));c=mix(c,fc,clamp(fm,0.,1.)*.92);
 c=mix(c,fogC(vP),fogA(vP));o=vec4(c,smoothstep(0.,.12,sd-fz));}`;
/* ---- cielo, partículas y revelado ---- */
const VSQ=`out vec2 vU;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vU=p;gl_Position=vec4(p*2.-1.,1.,1.);}`;
const FSK=LIB+`in vec2 vU;out vec4 o;uniform mat4 uIV;uniform float uMoon;void main(){vec4 q=uIV*vec4(vU*2.-1.,1.,1.);vec3 d=normalize(q.xyz/q.w-uEye);vec3 c=sky(d,0.);float s=max(dot(d,uSun),0.);c+=uSunC*(pow(s,700.)*3.+pow(s,24.)*.10+pow(s,5.)*.04)*(1.-uMoon);o=vec4(c,1.);}`;
const VSPT=`layout(location=0) in vec4 aA;layout(location=1) in vec4 aBv;layout(location=2) in vec4 aCv;uniform mat4 uVP;uniform vec3 uR,uU;out vec2 vU;out vec4 vC;out float vK;out vec3 vW;void main(){vec2 c=vec2(float(gl_VertexID&1),float((gl_VertexID>>1)&1));vU=c;vC=aCv;vK=aBv.y;vec2 q=(c-.5)*aA.w;q.y*=aBv.z;float s=sin(aBv.x),k=cos(aBv.x);q=vec2(k*q.x-s*q.y,s*q.x+k*q.y);vec3 w=aA.xyz+uR*q.x+uU*q.y;vW=w;gl_Position=uVP*vec4(w,1.);}`;
const FSPT=LIB+`in vec2 vU;in vec4 vC;in float vK;in vec3 vW;out vec4 o;uniform sampler2D tPar,tDep;uniform vec2 uPx;uniform float uNear,uFar;float lz(float d){return 2.*uNear*uFar/(uFar+uNear-(d*2.-1.)*(uFar-uNear));}
void main(){float k=floor(vK+.5);float add=0.;if(k>9.5){k-=10.;add=1.;}vec4 t=texture(tPar,(vU+vec2(mod(k,2.),floor(k*.5)))*.5);float a=t.a*vC.a;float s=clamp((lz(texture(tDep,gl_FragCoord.xy*uPx).r)-lz(gl_FragCoord.z))*1.2,0.,1.);a*=s;vec3 c=lin(vC.rgb)*t.rgb;if(add<.5)c*=(uAmbS*1.1+uSunC*.45);else c*=3.;float f=fogA(vW);c=mix(c,fogC(vW),f*(1.-add));o=vec4(c*a,a*(1.-add));}`;
const FBR=`in vec2 vU;out vec4 o;uniform sampler2D tA;uniform vec2 uD;uniform float uTh;void main(){vec3 c=vec3(0.);c+=texture(tA,vU+uD*vec2(-1.,-1.)).rgb;c+=texture(tA,vU+uD*vec2(1.,-1.)).rgb;c+=texture(tA,vU+uD*vec2(-1.,1.)).rgb;c+=texture(tA,vU+uD*vec2(1.,1.)).rgb;c+=texture(tA,vU).rgb*4.;c*=.125;if(uTh>0.){c=min(c,vec3(12.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(uTh,uTh*2.2,l);}o=vec4(c,1.);}`;
const FRY=`in vec2 vU;out vec4 o;uniform sampler2D tA;uniform vec2 uS;void main(){vec2 d=(uS-vU)/18.*.85;vec2 p=vU+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*4375.5);vec3 c=vec3(0.);float w=1.,t=0.;for(int i=0;i<18;i++){c+=texture(tA,p).rgb*w;t+=w;w*=.94;p+=d;}o=vec4(c/t,1.);}`;
const FFN=`in vec2 vU;out vec4 o;uniform sampler2D tA,tB1,tB2,tB3,tR;uniform float uExpo,uBl,uRy,uSat,uVig,uT;uniform vec3 uLift,uGain;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture(tA,vU).rgb;vec3 b=texture(tB1,vU).rgb*.45+texture(tB2,vU).rgb*.35+texture(tB3,vU).rgb*.35;c+=b*uBl+texture(tR,vU).rgb*uRy;c*=uExpo;c=aces(c);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,uSat);c=c*uGain+uLift*(1.-c);vec2 q=vU-.5;c*=1.-uVig*smoothstep(.18,.85,dot(q,q)*2.);c+=(fract(sin(dot(gl_FragCoord.xy+uT,vec2(12.9898,78.233)))*43758.5453)-.5)*.014;o=vec4(c,dot(c,vec3(.299,.587,.114)));}`;
const FFX=`in vec2 vU;out vec4 o;uniform sampler2D tA;uniform vec2 uD;void main(){vec4 m=texture(tA,vU);float a=texture(tA,vU+uD*vec2(-.75,-.75)).a,b=texture(tA,vU+uD*vec2(.75,-.75)).a,c=texture(tA,vU+uD*vec2(-.75,.75)).a,d=texture(tA,vU+uD*vec2(.75,.75)).a;float mn=min(m.a,min(min(a,b),min(c,d))),mx=max(m.a,max(max(a,b),max(c,d)));vec3 col=m.rgb;if(mx-mn>max(.03,mx*.10)){vec2 g=vec2(-((a+b)-(c+d)),((a+c)-(b+d)));float r=max((a+b+c+d)*.03,.0078);g=clamp(g/(min(abs(g.x),abs(g.y))+r),-6.,6.)*uD;vec3 A=.5*(texture(tA,vU+g*(1./3.-.5)).rgb+texture(tA,vU+g*(2./3.-.5)).rgb);vec3 B=A*.5+.25*(texture(tA,vU-g*.5).rgb+texture(tA,vU+g*.5).rgb);float lb=dot(B,vec3(.299,.587,.114));col=(lb<mn||lb>mx)?A:B;}
 vec3 n=texture(tA,vU+vec2(uD.x,0.)).rgb+texture(tA,vU-vec2(uD.x,0.)).rgb+texture(tA,vU+vec2(0.,uD.y)).rgb+texture(tA,vU-vec2(0.,uD.y)).rgb;col+=clamp(col*4.-n,-.25,.25)*.12;o=vec4(col,1.);}`;
function prog(vs,fs,df=''){const mk=(t,s)=>{const h=gl.createShader(t);gl.shaderSource(h,COMMON+df+s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h)+'\n'+s.slice(0,200));return h};const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,vs));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);let tu=0;gl.useProgram(p);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i),nm=a.name.replace('[0]','');u[nm]=gl.getUniformLocation(p,a.name);if(TU[nm]!==undefined)gl.uniform1i(u[nm],TU[nm])}return{p,u}}
const TU={tSh:0,tSky:1,tMat:2,tFol:3,tCol:4,tDep:5,tWav:6,tPar:7,tA:8,tB1:9,tB2:10,tB3:11,tR:12};
const bind=(n,tg,t)=>{gl.activeTexture(gl.TEXTURE0+TU[n]);gl.bindTexture(tg,t)};
function tex2(w,h,ifmt,fmt,ty,flt,data=null,wr){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,ifmt,w,h,0,fmt,ty,data);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,flt);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,flt);const q=wr||gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,q);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,q);return t}
function target(w,h,dep,ldr){const f=gl.createFramebuffer();gl.activeTexture(gl.TEXTURE15);const c=ldr||!HF?tex2(w,h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.LINEAR):tex2(w,h,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,gl.LINEAR);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,c,0);let d=null;if(dep){d=tex2(w,h,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,gl.NEAREST);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,d,0)}return{f,c,d,w,h}}
function kill(t){if(!t)return;gl.deleteTexture(t.c);if(t.d)gl.deleteTexture(t.d);gl.deleteFramebuffer(t.f)}
function sizes(w,h){w=Math.max(64,Math.round(w*Q.rs));h=Math.max(64,Math.round(h*Q.rs));if(FB.w===w&&FB.h===h)return;for(const k of['A','B','L','b0','b1','b2','b3','r'])kill(FB[k]);FB.w=w;FB.h=h;FB.A=target(w,h,1);FB.B=target(w,h,1);FB.L=target(w,h,0,1);let q=2;for(const k of['b0','b1','b2','b3']){FB[k]=target(Math.max(4,w/q|0),Math.max(4,h/q|0));q*=2.4}FB.r=target(Math.max(4,w/4|0),Math.max(4,h/4|0))}
function shadowRes(n){if(FB.S&&FB.S.n===n)return;if(FB.S){gl.deleteTexture(FB.S.t);gl.deleteFramebuffer(FB.S.f)}gl.activeTexture(gl.TEXTURE15);const t=tex2(n,n,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);FB.S={t,f,n}}
/* ---- texturas ---- */
function img(src,cb){const i=new Image();i.onload=()=>cb(i);i.src=src}
function mats(){const n=512,L=10;TX.mat=gl.createTexture();bind('tMat',gl.TEXTURE_2D_ARRAY,TX.mat);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,10,gl.RGBA8,n,n,L);const f=new Uint8Array(n*n*4).fill(128);for(let i=0;i<L;i++)gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,n,n,1,gl.RGBA,gl.UNSIGNED_BYTE,f);const fin=()=>{gl.generateMipmap(gl.TEXTURE_2D_ARRAY)};gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D_ARRAY,an.TEXTURE_MAX_ANISOTROPY_EXT,4);fin();
  img('img/materiales.webp',im=>{const c=document.createElement('canvas');c.width=n;c.height=n;const x=c.getContext('2d',{willReadFrequently:true});for(let i=0;i<L;i++){x.drawImage(im,0,i*n,n,n,0,0,n,n);const d=x.getImageData(0,0,n,n).data,o=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let q=0;q<n;q++){const k=(y*n+q)*4,h=d[k],r=d[(y*n+((q+1)&511))*4],b=d[(((y+1)&511)*n+q)*4],l=d[(y*n+((q+511)&511))*4],t=d[(((y+511)&511)*n+q)*4];o[k]=h;o[k+1]=d[k+1];o[k+2]=Math.max(0,Math.min(255,128+(l-r)*1.7));o[k+3]=Math.max(0,Math.min(255,128+(t-b)*1.7))}bind('tMat',gl.TEXTURE_2D_ARRAY,TX.mat);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,n,n,1,gl.RGBA,gl.UNSIGNED_BYTE,o)}fin();ready|=1})}
function pic(key,unit,src,wrap,srgb){TX[key]=tex2(1,1,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.LINEAR,new Uint8Array([110,130,140,key==='fol'?0:255]));img(src,i=>{gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,TX[key]);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,i);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,2);ready++})}
function waves(){const n=256,hh=new Float32Array(n*n),fo=new Float32Array(n*n);let s=5;const rn=()=>{s=(s*16807)%2147483647;return s/2147483647};const T6=Math.PI*2/n;for(let k=0;k<30;k++){const r=2+Math.pow(k/30,1.6)*22,a=rn()*6.283,kx=Math.round(Math.cos(a)*r),ky=Math.round(Math.sin(a)*r),ph=rn()*6.283,am=Math.pow(Math.hypot(kx,ky)+.5,-1.05);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const v=Math.sin((kx*x+ky*y)*T6+ph);hh[y*n+x]+=am*(1-Math.abs(v)*1.6+v*.4)}}
  const G=9,pt=[];for(let i=0;i<G*G;i++)pt.push([(i%G+rn())*n/G,((i/G|0)+rn())*n/G]);let lo=1e9,hi=-1e9;for(let y=0;y<n;y++)for(let x=0;x<n;x++){let a=1e9,b=1e9;const gx=x*G/n|0,gy=y*G/n|0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const q=pt[((gy+j+G)%G)*G+(gx+i+G)%G];let dx=Math.abs(x-q[0]),dy=Math.abs(y-q[1]);dx=Math.min(dx,n-dx);dy=Math.min(dy,n-dy);const d=Math.sqrt(dx*dx+dy*dy);if(d<a){b=a;a=d}else if(d<b)b=d}fo[y*n+x]=1-Math.min(1,(b-a)/13);const h=hh[y*n+x];if(h<lo)lo=h;if(h>hi)hi=h}
  const o=new Uint8Array(n*n*4),H=(x,y)=>(hh[((y+n)%n)*n+(x+n)%n]-lo)/(hi-lo);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=(y*n+x)*4,h=H(x,y);o[k]=Math.max(0,Math.min(255,128+(H(x-1,y)-H(x+1,y))*620));o[k+1]=Math.max(0,Math.min(255,128+(H(x,y-1)-H(x,y+1))*620));o[k+2]=Math.min(255,(fo[y*n+x]*.62+h*.5)*235);o[k+3]=h*255}
  gl.activeTexture(gl.TEXTURE15);TX.wav=tex2(n,n,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.LINEAR,o,gl.REPEAT);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}
function partTex(){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');/* 0 nube 1 gota 2 hoja 3 destello */for(let i=0;i<46;i++){const a=i*2.4,r=Math.sqrt(i/46)*36,g=x.createRadialGradient(64+Math.cos(a)*r,64+Math.sin(a)*r,0,64+Math.cos(a)*r,64+Math.sin(a)*r,24);g.addColorStop(0,'rgba(255,255,255,.15)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}
  let g=x.createRadialGradient(192,64,0,192,64,44);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.45,'rgba(245,250,255,.9)');g.addColorStop(1,'rgba(230,245,255,0)');x.fillStyle=g;x.fillRect(128,0,128,128);x.fillStyle='#fff';x.beginPath();x.moveTo(12,192);x.quadraticCurveTo(64,138,116,192);x.quadraticCurveTo(64,246,12,192);x.fill();x.strokeStyle='rgba(120,120,120,.7)';x.lineWidth=4;x.beginPath();x.moveTo(14,192);x.lineTo(112,192);x.stroke();
  g=x.createRadialGradient(192,192,0,192,192,60);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.75)');g.addColorStop(.45,'rgba(255,255,255,.16)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(128,128,128,128);gl.activeTexture(gl.TEXTURE15);TX.par=tex2(1,1,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,c)}
let emptyVAO,partBuf,partVAO,PN=0;const PMAX=1600,PD=new Float32Array(PMAX*12),PL=[];
function emit(k,x,y,z,vx,vy,vz,s,l,c,a=1,o={}){if(PL.length>=PMAX)PL.shift();PL.push({k,x,y,z,vx,vy,vz,s,l,L:l,c,a,g:o.g||0,gr:o.gr||0,r:o.r??Math.random()*6.28,vr:o.vr||0,st:o.st||1,dr:o.dr||0,add:o.add||0,fy:o.fy})}
function stepP(dt){let j=0;for(let i=0;i<PL.length;i++){const p=PL[i];p.l-=dt;if(p.l<=0||(p.fy!==undefined&&p.y<p.fy&&p.vy<0))continue;const d=Math.exp(-p.dr*dt);p.vx*=d;p.vz*=d;p.vy=p.vy*d-p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.s+=p.gr*dt;p.r+=p.vr*dt;PL[j++]=p}PL.length=j}
/* ---- mallas ---- */
function stMesh(f32,n,flags={}){/* 9 float: pos, nor(8b x4 con mat), col(8b x4), uv, _ */const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,f32,gl.STATIC_DRAW);const S=28;gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,S,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,S,12);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,1,gl.UNSIGNED_BYTE,false,S,15);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,S,16);gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,2,gl.FLOAT,false,S,20);gl.bindVertexArray(null);return{v,n,st:1,...flags}}
function crMesh(vb,ib,bnd){const v=gl.createVertexArray(),b=gl.createBuffer(),e=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,vb,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ib,gl.STATIC_DRAW);const S=16;gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.SHORT,false,S,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,S,6);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,3,gl.UNSIGNED_BYTE,true,S,9);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,1,gl.UNSIGNED_BYTE,false,S,12);gl.enableVertexAttribArray(5);gl.vertexAttribPointer(5,1,gl.UNSIGNED_BYTE,false,S,13);gl.enableVertexAttribArray(7);gl.vertexAttribPointer(7,1,gl.UNSIGNED_BYTE,true,S,14);gl.enableVertexAttribArray(6);gl.vertexAttribPointer(6,1,gl.UNSIGNED_BYTE,true,S,15);gl.bindVertexArray(null);return{v,n:ib.length,sk:1,big:ib instanceof Uint32Array,...bnd}}
function init(canvas){try{gl=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:!!window.__shot})}catch(e){}if(!gl)return false;HF=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float');gl.getExtension('OES_texture_float_linear');
  try{const V=VS;P.st=prog(V,FS);P.sk=prog(V,FS,'#define SKIN\n');P.dst=prog(V,FSH);P.dsk=prog(V,`out vec4 o;void main(){o=vec4(1.);}`,'#define SKIN\n');P.wa=prog(V,FSW);P.sky=prog(VSQ,FSK);P.pt=prog(VSPT,FSPT);P.br=prog(VSQ,FBR);P.ry=prog(VSQ,FRY);P.fn=prog(VSQ,FFN);P.fx=prog(VSQ,FFX)}catch(e){console.error(e);return false}
  emptyVAO=gl.createVertexArray();mats();gl.activeTexture(gl.TEXTURE15);pic('fol',3,'img/follaje.webp');waves();partTex();TX.sky={};
  partVAO=gl.createVertexArray();partBuf=gl.createBuffer();gl.bindVertexArray(partVAO);gl.bindBuffer(gl.ARRAY_BUFFER,partBuf);gl.bufferData(gl.ARRAY_BUFFER,PD.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,i*16);gl.vertexAttribDivisor(i,1)}gl.bindVertexArray(null);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();setTimeout(()=>location.reload(),400)});return true}
function skyTex(n){if(!TX.sky[n]){gl.activeTexture(gl.TEXTURE15);const k='sky_'+n;pic(k,1,'img/'+n+'.jpg');TX.sky[n]=k}return TX[TX.sky[n]]}
/* ---- fotograma ---- */
const F={list:[],rings:[],lights:[]};
function begin(vp,eye,look,fov,env,asp){F.vp=vp;F.eye=eye;F.look=look;F.env=env;F.list.length=0;F.rings.length=0;F.lights.length=0;F.on=1;F.fov=fov;F.asp=asp}
const inFr=(m,c,r)=>{for(let i=0;i<6;i++){const k=i>>1,s=i&1?-1:1;const a=m[3]+s*m[k],b=m[7]+s*m[4+k],d=m[11]+s*m[8+k],w=m[15]+s*m[12+k];const l=Math.hypot(a,b,d);if((a*c[0]+b*c[1]+d*c[2]+w)/l<-r)return false}return true};
const bs=(m,me)=>{const c=me.c||[0,0,0],s=Math.max(Math.hypot(m[0],m[1],m[2]),Math.hypot(m[4],m[5],m[6]),Math.hypot(m[8],m[9],m[10]));return[[m[0]*c[0]+m[4]*c[1]+m[8]*c[2]+m[12],m[1]*c[0]+m[5]*c[1]+m[9]*c[2]+m[13],m[2]*c[0]+m[6]*c[1]+m[10]*c[2]+m[14]],(me.r||1e3)*s]};
function common(p,E){const u=p.u;gl.useProgram(p.p);gl.uniform3fv(u.uEye,F.eye);gl.uniform3fv(u.uSun,E.sunN);gl.uniform3fv(u.uSunC,E.sunC);gl.uniform3fv(u.uAmbS,E.ambS);gl.uniform3fv(u.uAmbG,E.ambG);gl.uniform3fv(u.uFogC,E.fogC);gl.uniform4fv(u.uFog,E.fog);gl.uniform1f(u.uT,F.t);if(u.uWet)gl.uniform1f(u.uWet,E.wet||0);if(u.uSM)gl.uniformMatrix4fv(u.uSM,false,F.sm);const L=F.lights;if(u.uNP)gl.uniform1i(u.uNP,L.length);if(L.length&&u.uPL){gl.uniform4fv(u.uPL,L.flatMap(l=>l.p));gl.uniform3fv(u.uPC,L.flatMap(l=>l.c))}gl.uniform4fv(u.uSky,E.sky);gl.uniform3fv(u.uSkyT,E.skyT);gl.uniform3fv(u.uSkyB,E.skyB||E.fogC);gl.uniform1f(u.uFlash,F.flash||0)}
function norm(v){const l=Math.hypot(...v);return v.map(x=>x/l)}
function setObj(p,d,sh){const u=p.u;gl.uniformMatrix4fv(u.uM,false,d.M);if(d.me.sk)gl.uniformMatrix4fv(u.uB,false,d.B);else if(u.uUS){const M=d.M;if(d.me.su){const a=Math.hypot(M[0],M[1],M[2]),b=(Math.hypot(M[4],M[5],M[6])+Math.hypot(M[8],M[9],M[10]))/2;gl.uniform2f(u.uUS,a,b)}else if(d.me.sv){const a=Math.hypot(M[0],M[1],M[2]);gl.uniform2f(u.uUS,a,a)}else gl.uniform2f(u.uUS,1,1)}
  if(!sh){if(u.uCau)gl.uniform1f(u.uCau,F.env.cau||0);gl.uniform4f(u.uTint,d.t[0],d.t[1],d.t[2],d.al);if(u.uMode)gl.uniform1f(u.uMode,d.mode);if(u.uEmis)gl.uniform1f(u.uEmis,d.em||0);if(d.me.sk){gl.uniform3fv(u.uSA,d.sa);gl.uniform3fv(u.uSB,d.sb);gl.uniform3fv(u.uShell,d.shell)}}
  else if(u.uT2)0;gl.uniform1f(u.uT2,F.t+(d.ph||0));gl.bindVertexArray(d.me.v);if(d.me.sk)gl.drawElements(gl.TRIANGLES,d.me.n,d.me.big?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,0);else gl.drawArrays(gl.TRIANGLES,d.me.o||0,d.me.n)}
function quad(p,fb,w,h){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,w,h);gl.useProgram(p.p);gl.bindVertexArray(emptyVAO)}
function render(cw,ch,t){if(!F.on)return;F.on=0;F.t=t;const E=F.env;sizes(cw,ch);shadowRes(Q.sh);if(!E.sunN)E.sunN=norm(E.sun);
  /* expandir y recortar */
  const op=[],wa=[],tr=[];for(const d of F.list){const[c,r]=bs(d.M,d.me);d.c=c;d.r=r;d.vis=inFr(F.vp,c,r);if(d.mode>=1&&d.mode!==3){if(d.vis)wa.push(d)}else if(d.al<1){if(d.vis)tr.push(d)}else op.push(d)}
  /* sombras */
  const S=E.shR||34,f=F.focus||F.look,l=E.sunN,z=l,up=Math.abs(l[1])>.95?[1,0,0]:[0,1,0];let x=norm([up[1]*z[2]-up[2]*z[1],up[2]*z[0]-up[0]*z[2],up[0]*z[1]-up[1]*z[0]]),y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];const dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],tx=2*S/Q.sh;let fx=Math.round(dt(x,f)/tx)*tx,fy=Math.round(dt(y,f)/tx)*tx,fz=dt(z,f);const D=S*2.4;
  F.sm=[x[0]/S,y[0]/S,-z[0]/D,0,x[1]/S,y[1]/S,-z[1]/D,0,x[2]/S,y[2]/S,-z[2]/D,0,-fx/S,-fy/S,fz/D,1];
  gl.bindFramebuffer(gl.FRAMEBUFFER,FB.S.f);gl.viewport(0,0,Q.sh,Q.sh);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(2,4);bind('tFol',gl.TEXTURE_2D,TX.fol);
  for(const p of[P.dst,P.dsk]){gl.useProgram(p.p);gl.uniformMatrix4fv(p.u.uVP,false,F.sm);const sk=p===P.dsk;for(const d of op){if(!!d.me.sk!==sk||d.ns||d.mode===3)continue;if(!inFr(F.sm,d.c,d.r))continue;const o=d.me;if(o.sh)d.me=o.sh;setObj(p,d,1);d.me=o}}
  gl.disable(gl.POLYGON_OFFSET_FILL);
  /* opacos */
  gl.bindFramebuffer(gl.FRAMEBUFFER,FB.A.f);gl.viewport(0,0,FB.w,FB.h);gl.clearColor(E.fogC[0],E.fogC[1],E.fogC[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  bind('tSh',gl.TEXTURE_2D,FB.S.t);bind('tSky',gl.TEXTURE_2D,skyTex(E.tex));bind('tMat',gl.TEXTURE_2D_ARRAY,TX.mat);bind('tFol',gl.TEXTURE_2D,TX.fol);bind('tWav',gl.TEXTURE_2D,TX.wav);bind('tPar',gl.TEXTURE_2D,TX.par);
  for(const p of[P.sk,P.st]){common(p,E);gl.uniformMatrix4fv(p.u.uVP,false,F.vp);const sk=p===P.sk;for(const d of op)if(!!d.me.sk===sk&&d.vis)setObj(p,d,0)}
  common(P.sky,E);gl.uniformMatrix4fv(P.sky.u.uIV,false,inv(F.vp));gl.uniform1f(P.sky.u.uMoon,E.moon||0);gl.depthFunc(gl.LEQUAL);gl.bindVertexArray(emptyVAO);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthFunc(gl.LESS);
  /* copia para refracción y transparencias */
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,FB.A.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,FB.B.f);gl.blitFramebuffer(0,0,FB.w,FB.h,0,0,FB.w,FB.h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,FB.A.f);bind('tCol',gl.TEXTURE_2D,FB.B.c);bind('tDep',gl.TEXTURE_2D,FB.B.d);
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  if(wa.length){const p=P.wa,u=p.u;common(p,E);gl.uniformMatrix4fv(u.uVP,false,F.vp);gl.uniform2f(u.uPx,1/FB.w,1/FB.h);gl.uniform1f(u.uNear,.5);gl.uniform1f(u.uFar,400);gl.uniform1f(u.uChop,E.chop??.8);gl.uniform1f(u.uWhite,E.white||0);gl.uniform3fv(u.uDeep,E.deep||[.01,.09,.13]);gl.uniform3fv(u.uShal,E.shal||[.06,.33,.36]);const rg=F.rings.slice(0,16);gl.uniform1i(u.uNR,rg.length);if(rg.length)gl.uniform4fv(u.uRing,rg.flat());wa.sort((a,b)=>(a.mode===4)-(b.mode===4));const wh=wa.some(d=>d.mode===4);for(const d of wa){gl.uniform2fv(u.uFlow,d.fl||E.flow||[0,0]);gl.depthMask(!wh&&d.mode!==4);setObj(p,d,0)}}
  gl.depthMask(false);if(tr.length){common(P.st,E);gl.uniformMatrix4fv(P.st.u.uVP,false,F.vp);for(const d of tr)if(!d.me.sk)setObj(P.st,d,0)}
  /* partículas */
  if(PL.length){const V=F.view,ez=V[2],e2=V[6],e3=V[10];const s=PL.map(p=>[p,(p.x-F.eye[0])*ez+(p.y-F.eye[1])*e2+(p.z-F.eye[2])*e3]).sort((a,b)=>a[1]-b[1]);let n=0;for(const[p]of s){const k=p.l/p.L,a=p.a*Math.min(1,k*2.2)*Math.min(1,(1-k)*8+.15),o=n*12;PD[o]=p.x;PD[o+1]=p.y;PD[o+2]=p.z;PD[o+3]=p.s;PD[o+4]=p.r;PD[o+5]=p.k+(p.add?10:0);PD[o+6]=p.st;PD[o+7]=0;PD[o+8]=p.c[0];PD[o+9]=p.c[1];PD[o+10]=p.c[2];PD[o+11]=a;n++}
    const p=P.pt,u=p.u;common(p,E);gl.uniformMatrix4fv(u.uVP,false,F.vp);gl.uniform3f(u.uR,V[0],V[4],V[8]);gl.uniform3f(u.uU,V[1],V[5],V[9]);gl.uniform2f(u.uPx,1/FB.w,1/FB.h);gl.uniform1f(u.uNear,.5);gl.uniform1f(u.uFar,400);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(partVAO);gl.bindBuffer(gl.ARRAY_BUFFER,partBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,PD,0,n*12);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)}
  gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
  /* revelado */
  const br=P.br,bl=(src,dst,th)=>{quad(br,dst.f,dst.w,dst.h);bind('tA',gl.TEXTURE_2D,src.c);gl.uniform2f(br.u.uD,1.2/src.w,1.2/src.h);gl.uniform1f(br.u.uTh,th);gl.drawArrays(gl.TRIANGLES,0,3)};
  bl(FB.A,FB.b0,E.bth||1.0);bl(FB.b0,FB.b1,0);bl(FB.b1,FB.b2,0);bl(FB.b2,FB.b3,0);let ry=0;
  if(E.rays&&Q.rays){const s=E.sunN,m=F.vp,q=[F.eye[0]+s[0]*300,F.eye[1]+s[1]*300,F.eye[2]+s[2]*300],w=m[3]*q[0]+m[7]*q[1]+m[11]*q[2]+m[15];if(w>0){const X=(m[0]*q[0]+m[4]*q[1]+m[8]*q[2]+m[12])/w*.5+.5,Y=(m[1]*q[0]+m[5]*q[1]+m[9]*q[2]+m[13])/w*.5+.5;const e=Math.max(0,1-Math.max(Math.abs(X-.5),Math.abs(Y-.5))/1.6);if(e>0){ry=E.rays*e;quad(P.ry,FB.r.f,FB.r.w,FB.r.h);bind('tA',gl.TEXTURE_2D,FB.b0.c);gl.uniform2f(P.ry.u.uS,X,Y);gl.drawArrays(gl.TRIANGLES,0,3)}}}
  const f2=P.fn,u=f2.u;quad(f2,FB.L.f,FB.w,FB.h);bind('tA',gl.TEXTURE_2D,FB.A.c);bind('tB1',gl.TEXTURE_2D,FB.b1.c);bind('tB2',gl.TEXTURE_2D,FB.b2.c);bind('tB3',gl.TEXTURE_2D,FB.b3.c);bind('tR',gl.TEXTURE_2D,FB.r.c);gl.uniform1f(u.uExpo,E.expo||1);gl.uniform1f(u.uBl,(E.bloom??.55));gl.uniform1f(u.uRy,ry);gl.uniform1f(u.uSat,E.sat||1.12);gl.uniform1f(u.uVig,E.vig??.35);gl.uniform1f(u.uT,t%7);gl.uniform3fv(u.uLift,E.lift||[0,0,0]);gl.uniform3fv(u.uGain,E.gain||[1,1,1]);gl.drawArrays(gl.TRIANGLES,0,3);
  quad(P.fx,null,cw,ch);bind('tA',gl.TEXTURE_2D,FB.L.c);gl.uniform2f(P.fx.u.uD,1/FB.w,1/FB.h);gl.drawArrays(gl.TRIANGLES,0,3)}
function inv(m){const r=new Array(16),b=[];b[0]=m[0]*m[5]-m[1]*m[4];b[1]=m[0]*m[6]-m[2]*m[4];b[2]=m[0]*m[7]-m[3]*m[4];b[3]=m[1]*m[6]-m[2]*m[5];b[4]=m[1]*m[7]-m[3]*m[5];b[5]=m[2]*m[7]-m[3]*m[6];b[6]=m[8]*m[13]-m[9]*m[12];b[7]=m[8]*m[14]-m[10]*m[12];b[8]=m[8]*m[15]-m[11]*m[12];b[9]=m[9]*m[14]-m[10]*m[13];b[10]=m[9]*m[15]-m[11]*m[13];b[11]=m[10]*m[15]-m[11]*m[14];const d=1/(b[0]*b[11]-b[1]*b[10]+b[2]*b[9]+b[3]*b[8]-b[4]*b[7]+b[5]*b[6]);
  r[0]=(m[5]*b[11]-m[6]*b[10]+m[7]*b[9])*d;r[1]=(m[2]*b[10]-m[1]*b[11]-m[3]*b[9])*d;r[2]=(m[13]*b[5]-m[14]*b[4]+m[15]*b[3])*d;r[3]=(m[10]*b[4]-m[9]*b[5]-m[11]*b[3])*d;r[4]=(m[6]*b[8]-m[4]*b[11]-m[7]*b[7])*d;r[5]=(m[0]*b[11]-m[2]*b[8]+m[3]*b[7])*d;r[6]=(m[14]*b[2]-m[12]*b[5]-m[15]*b[1])*d;r[7]=(m[8]*b[5]-m[10]*b[2]+m[11]*b[1])*d;r[8]=(m[4]*b[10]-m[5]*b[8]+m[7]*b[6])*d;r[9]=(m[1]*b[8]-m[0]*b[10]-m[3]*b[6])*d;r[10]=(m[12]*b[4]-m[13]*b[2]+m[15]*b[0])*d;r[11]=(m[9]*b[2]-m[8]*b[4]-m[11]*b[0])*d;r[12]=(m[5]*b[7]-m[4]*b[9]-m[6]*b[6])*d;r[13]=(m[0]*b[9]-m[1]*b[7]+m[2]*b[6])*d;r[14]=(m[13]*b[1]-m[12]*b[3]-m[14]*b[0])*d;r[15]=(m[8]*b[3]-m[9]*b[1]+m[10]*b[0])*d;return r}
return{init,Q,F,FB,TX,PL,begin,render,emit,stepP,stMesh,crMesh,skyTex,get gl(){return gl},get ready(){return ready}};
})();
