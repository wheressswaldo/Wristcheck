import{B as e,C as t,D as n,Gt as r,It as i,Nr as a,T as o,Xn as s,_ as c,b as l,d as u,dt as d,f,g as p,l as m,m as h,n as g,nn as _,or as v,p as y,r as b,rt as x,s as S,sr as C,u as w,v as T,w as E,yr as D,zt as O}from"./watch-kit-209HOEXO.js";var{sin:k,cos:A,PI:j,pow:M,abs:N,max:ee,min:P,atan2:F,hypot:I}=Math,L={35:{size:35,width:35,caseLength:35,thickness:10.93,bezelOD:32.3,dialRadius:14.77,strapStartW:24.1,strapEndW:16,notchW:11,linkPitch:3.15,firstLinkLen:3.1,crownR:2.4,crownH:2.55,material:`steel`,waffleCols:24,dateXRatio:.715,stubLenRatio:.055},38:{size:38,width:38,caseLength:37.5,thickness:10.98,bezelOD:34.6,dialRadius:15.6,strapStartW:26.2,strapEndW:17,notchW:11,linkPitch:3.4,firstLinkLen:3.4,crownR:2.55,crownH:2.65,material:`titanium`,waffleCols:26,dateXRatio:.675,stubLenRatio:.078},40:{size:40,width:40,caseLength:39.5,thickness:10.93,bezelOD:36.4,dialRadius:16.56,strapStartW:27.6,strapEndW:18,notchW:12,linkPitch:3.55,firstLinkLen:3.6,crownR:2.7,crownH:2.75,material:`steel`,waffleCols:28,dateXRatio:.645,stubLenRatio:.098},carbon:{size:40.5,width:40.5,caseLength:40,thickness:11.23,bezelOD:37.3,dialRadius:16.55,strapStartW:28,strapEndW:20,notchW:12,linkPitch:3.6,firstLinkLen:2.2,crownR:2.7,crownH:2.75,material:`carbon`,waffleCols:0,dateXRatio:.645,stubLenRatio:.098}},R=g.steelMirror,z=g.steelBrushedV,B=g.tiMirror,V=g.tiBrushedV,H=g.crystal,U=function(){let e=new v({uniforms:{angle:t,tint:y,photo:T,locationMix:h},side:2,vertexShader:`
   centroid varying vec3 N;
   varying vec3 P,L;
   void main(){
    N=normalMatrix*normal;
    L=position;
    P=(modelViewMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*vec4(P,1.);
   }`,fragmentShader:`
   centroid varying vec3 N;
   varying vec3 P,L;
   uniform float angle;
   uniform vec3 tint;
   uniform sampler2D photo;
   uniform float locationMix;
   ${E}
   vec3 hash33(vec3 p){
    p=fract(p*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yxz+33.33);
    return fract((p.xxy+p.yxx)*p.zyx);
   }
   float noise3(vec3 p){
    vec3 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(
     mix(mix(hash33(i).x,hash33(i+vec3(1,0,0)).x,f.x),mix(hash33(i+vec3(0,1,0)).x,hash33(i+vec3(1,1,0)).x,f.x),f.y),
     mix(mix(hash33(i+vec3(0,0,1)).x,hash33(i+vec3(1,0,1)).x,f.x),mix(hash33(i+vec3(0,1,1)).x,hash33(i+vec3(1,1,1)).x,f.x),f.y),
     f.z
    );
   }
   vec2 voronoiCarbon(vec3 p){
    vec3 i=floor(p), f=fract(p);
    float d1=8.;
    vec3 bestId=vec3(0.);
    for(int z=-1;z<=1;z++)
     for(int y=-1;y<=1;y++)
      for(int x=-1;x<=1;x++){
       vec3 o=vec3(float(x),float(y),float(z));
       vec3 h=hash33(i+o);
       vec3 r=o+h-f;
       float d=dot(r,r);
       if(d<d1){d1=d;bestId=i+o;}
      }
    vec3 cellH=hash33(bestId);
    return vec2(cellH.x,cellH.y);
   }
   void main(){
    vec3 v=normalize(-P), n=normalize(N);
    vec3 r=reflect(-v,n);
    r.xz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*r.xz;
    float y=r.y-.51*r.x;
    vec2 uv=vec2(atan(r.z,r.x)/6.283185+.5,asin(clamp(r.y,-1.,1.))/3.141593+.5);
    vec3 sp=L+vec3(17.3,-9.1,4.7);
    vec3 warp=vec3(noise3(sp*.28),noise3(sp*.28+vec3(7.1,2.3,5.9)),noise3(sp*.28+vec3(3.4,9.2,1.7)))*2.4-1.2;
    vec3 wp=sp+warp;
    vec2 c1=voronoiCarbon(wp*vec3(.36,.58,.45));
    vec2 c2=voronoiCarbon(wp*vec3(.74,.42,.55)+vec3(4.2,8.1,1.9));
    float wMix=smoothstep(.30,.70,noise3(wp*.48+vec3(2.1,6.4,3.3)));
    float tone=mix(c1.x,c2.y,wMix);
    float phi=mix(c1.y,c2.x,wMix)*6.28318;
    vec2 fDir=vec2(cos(phi),sin(phi));
    float fiber=sin(dot(wp.xy,fDir)*14.+tone*10.)*.5+.5;
    float aniso=abs(dot(fDir,normalize(r.xy+vec2(.001))));
    float sheen=pow(aniso,2.8)*(.03+.08*band(y,.28,.45,.40));
    float edgeRim=pow(max(0.,1.-abs(dot(n,v))),2.6)*.048;
    float baseLum=mix(.013,.039,tone)*(.86+.24*fiber)+sheen*(.35+.65*tone)+edgeRim;
    vec3 env=textureLod(photo,uv,6.2).rgb;
    float envL=dot(env,vec3(.2126,.7152,.0722));
    vec3 color=vec3(baseLum,baseLum*1.01,baseLum*1.04);
    color=mix(color,color*.84+vec3(envL*.05),locationMix);
    gl_FragColor=vec4(color*tint,1.);
    #include <colorspace_fragment>
   }`});return e.userData.shared=!0,e}(),W=g.darkPvd,te=g.steelBrushedH,ne=g.tiBrushedH,G=g.lumeCyan,re=l({color:1645086,roughness:.84,metalness:.04,envMapIntensity:.28}),ie=l({color:2237482,roughness:.76,metalness:.06,envMapIntensity:.34}),K=g.darkVoid;function q(e,t){let n=e.caseLength/2,r=P(1,N(t)/n),a=.22,o=(I(r,a)-a)/(I(1,a)-a);return i.lerp(e.width/2,e.strapStartW/2,o)}function J(e,t){return e.thickness-1.4-.48*M(P(1,N(t)/(e.caseLength/2)),3)}function Y(e,t){return 2.55-.65*M(P(1,N(t)/(e.caseLength/2)),2.4)}var X=new Map;function ae(e){let t=String(e.size)+`-`+e.material;if(X.has(t))return X.get(t);let i=e.material===`carbon`,a=e.dialRadius,o=2048,s=o/2,c=s/(a*1.03),l=S(o,o,t=>{if(t.translate(s,s),t.scale(c,c),i){t.fillStyle=`#101115`,t.fillRect(-a*1.1,-a*1.1,a*2.2,a*2.2);let e=907,n=()=>(e=e*16807%0x7fffffff)/0x7fffffff;for(let e=0;e<780;e++){let e=(n()*2-1)*a*1.05,r=(n()*2-1)*a*1.05,i=.9+n()*3.2,o=.38+n()*1.45,s=n()*j,c=Math.round(14+n()*42);t.save(),t.translate(e,r),t.rotate(s),t.fillStyle=`rgba(${c},${c+1},${c+4},${.38+n()*.45})`,t.beginPath(),t.moveTo(-i/2,-o/2),t.lineTo(i/2,-o*.35),t.lineTo(i*.42,o/2),t.lineTo(-i*.45,o*.4),t.closePath(),t.fill(),t.restore()}let r=t.createRadialGradient(0,0,a*.2,0,0,a*1.02);r.addColorStop(0,`rgba(255,255,255,.02)`),r.addColorStop(1,`rgba(0,0,0,.45)`),t.fillStyle=r,t.fillRect(-a*1.1,-a*1.1,a*2.2,a*2.2)}else{let n=t.createRadialGradient(-a*.22,-a*.28,0,0,0,a*1.05);n.addColorStop(0,`#1d417a`),n.addColorStop(.55,`#112952`),n.addColorStop(1,`#09162e`),t.fillStyle=n,t.fillRect(-a*1.1,-a*1.1,a*2.2,a*2.2);let r=a*1.96/e.waffleCols,i=r-r*.063*2,o=Math.ceil(a*1.06/r)+1;for(let e=-o;e<=o;e++)for(let n=-o;n<=o;n++){let o=e*r,s=n*r;if(I(o,s)>a*1.05)continue;t.fillStyle=`rgba(3,9,22,.72)`,t.fillRect(o-r/2,s-r/2,r,r);let c=o-i/2,l=s-i/2,u=1-.28*P(1,I(o+a*.18,s+a*.22)/(a*1.2));t.fillStyle=`rgb(${Math.round(13*u+6)},${Math.round(52*u+12)},${Math.round(75*u+16)})`,t.fillRect(c,l,i,i),t.fillStyle=`rgba(175,212,255,.135)`,t.fillRect(c,l,i,i*.16),t.fillRect(c,l,i*.16,i),t.fillStyle=`rgba(2,7,18,.38)`,t.fillRect(c,l+i*.83,i,i*.17),t.fillRect(c+i*.83,l,i*.17,i)}}t.fillStyle=i?`#e6e8ec`:`#f2f5fa`;for(let e=0;e<60;e++){if(e>=28&&e<=32)continue;t.save(),t.rotate(e*j/30);let n=e%5==0,r=n?.13:.075,i=n?.76:.52;t.fillRect(-r/2,-a*.965,r,i),t.restore()}t.fillStyle=i?`#eff1f5`:`#f6f8fc`,n(t,`TISSOT`,-a*.465,a*.455,a*.067,16),n(t,`1853`,-a*.377,a*.195,a*.043,14),n(t,`PRX`,a*.385,a*.236,a*.055,19,0,.21),n(t,`POWERMATIC 80`,a*.475,a*.54,a*.034,16);for(let e of[-1,1])t.save(),t.rotate(-e*.145),n(t,e<0?`SWISS`:`MADE`,a*.935,a*.14,a*.029,15),t.restore()}),u;i||(u=S(1024,1024,t=>{let n=512/(a*1.03);t.translate(512,512),t.scale(n,n),t.fillStyle=`#808080`,t.fillRect(-a*1.1,-a*1.1,a*2.2,a*2.2);let r=a*1.96/e.waffleCols,i=r-r*.063*2,o=Math.ceil(a*1.05/r)+1;for(let e=-o;e<=o;e++)for(let n=-o;n<=o;n++){let o=e*r,s=n*r;I(o,s)>a*1.04||(t.fillStyle=`#1e1e1e`,t.fillRect(o-r/2,s-r/2,r,r),t.fillStyle=`#f0f0f0`,t.fillRect(o-i/2,s-i/2,i,i))}}));let d=new r({map:l,bumpMap:u??null,bumpScale:i?0:.105,roughness:i?.8:.5,metalness:i?.06:.24,envMapIntensity:i?.24:.58});return d.userData.shared=!0,X.set(t,d),d}var Z=new Map;function oe(e){if(Z.has(e))return Z.get(e);let t=S(256,256,t=>{t.fillStyle=e?`#101216`:`#f2f3f5`,t.fillRect(0,0,256,256);let r=t.createLinearGradient(0,0,0,70);r.addColorStop(0,`rgba(0,0,0,.42)`),r.addColorStop(1,`rgba(0,0,0,0)`),t.fillStyle=r,t.fillRect(0,0,256,70),t.fillStyle=e?`#f3f5f8`:`#14161a`,n(t,`8`,132,120,137,12,128)}),r=l({map:t,roughness:.75,metalness:0,envMapIntensity:.25});return Z.set(e,r),r}function se(t,n){let r=n.material===`carbon`,i=n.material===`titanium`?B:R,a=n.material===`titanium`?V:z,o=g.handMetal,s=n.dialRadius,l=n.thickness-2.2,d=u(t,0,0,l);c(d,new e(s*1.03,256),ae(n)).receiveShadow=!0,c(d,p([[s*.985,.01],[s*1.02,2.14]]),r?W:a),c(d,new D(s*1.01,.055,12,384),r?W:i,0,0,2.145);for(let e=0;e<12;e++){let t=u(d,0,0,0,-e*j/6);if(e===3){let e=s*n.stubLenRatio,r=s*.905-e*.5;b(t,o,0,r,.18,s*.032,e,.32,.03),b(t,G,0,r,.34,s*.016,e*.74,.04,.01);continue}let r=e===6,i=r?s*.155:s*.195,a=r?s*.78:s*.8,c=s*.034;if(e===0)for(let e of[-1,1])b(t,o,e*s*.032,a,.19,c,i,.34,.035),b(t,G,e*s*.032,a,.36,c*.48,i*.8,.045,.012);else b(t,o,0,a,.19,c,i,.34,.035),b(t,G,0,a,.36,c*.48,i*.8,.045,.012)}let f=s*n.dateXRatio,h=s*.18,v=s*.152;c(d,new _(h,v),oe(r),f,0,.05);let y=i,x=s*.022,S=.24;b(d,y,f,v/2+x/2,.12,h+x*2,x,S,.025),b(d,y,f,-v/2-x/2,.12,h+x*2,x,S,.025),b(d,y,f-h/2-x/2,0,.12,x,v,S,.025),b(d,y,f+h/2+x/2,0,.12,x,v,S,.025);let C=u(d,0,0,.74,58*j/180),w=s*.56,T=s*.073;b(C,o,0,w*.42,.08,T,w,.15,.03),b(C,G,0,w*.45,.155,T*.42,w*.74,.035,.01);let E=u(d,0,0,1.14,-56*j/180),O=s*.86,k=s*.059;b(E,o,0,O*.45,.08,k,O,.14,.028),b(E,G,0,O*.48,.15,k*.42,O*.78,.035,.01);let A=u(d,0,0,1.56,2.48);A.name=`seconds-hand`,A.userData.baseAngle=A.rotation.z,b(A,o,0,s*.34,.05,s*.012,s*1.12,.07,.012),b(A,o,0,-s*.22,.055,s*.026,s*.16,.09,.015),m(d,o,s*.052,.46,1.18),m(d,o,s*.032,1.62,.16),c(d,new e(s*1.025,256),H,0,0,2.18).renderOrder=1}function ce(e,t){let n=t.material===`carbon`,r=n?U:t.material===`titanium`?B:R,a=n?U:t.material===`titanium`?V:z,o=t.caseLength/2,s=.72,l=.78,d=t.bezelOD*.488;function f(e){let n=.72;if(e<=n){let r=e/n,i=o*r;return[q(t,i)-s,i]}let r=(e-n)/.28;return[(t.strapStartW/2-s)*(1-r),o]}for(let u of[-1,1])for(let p of[-1,1])c(e,w(18,96,(e,n)=>{let[r,a]=f(n),o=F(a,r),s=d*A(o),c=d*k(o),l=i.lerp(s,r,e),m=i.lerp(c,a,e);return[p*l,u*m,J(t,m)]}),a),c(e,w(10,72,(e,n)=>{let r=o*n,i=q(t,r),a=J(t,r);return[p*(i-s*(1-e)),u*r,a-l*e]}),r),c(e,w(8,72,(e,n)=>{let r=o*n,a=q(t,r),s=J(t,r)-l,c=Y(t,r);return[p*(a-.58*M(e,7)),u*r,i.lerp(s,c,e)]}),a),c(e,w(8,72,(e,n)=>{let r=o*n,a=q(t,r),s=Y(t,r);return[p*i.lerp(a-.58,0,e),u*r,s-.35*e]}),n?W:r),c(e,w(12,6,(e,n)=>{let r=(t.strapStartW/2-.58*M(n,7))*e,a=J(t,o),s=Y(t,o);return[p*r,u*o,i.lerp(a,s,n)]}),n?W:r);let m=t.bezelOD*.47;c(e,p([[.01,0],[m*.86,0],[m*.96,.65],[m,1.45],[m*1.03,2.5],[.01,2.5]]),n?W:a);let h=t.bezelOD/2,g=t.dialRadius*1.02,_=t.thickness-1.42,v=t.thickness;c(e,p([[h+.06,_-.12],[h,_+.25],[h-.18,_+.88],[g+.32,v-.1],[g+.1,v],[g,v-.04],[g,v-.38]]),r);let y=n?W:t.material===`titanium`?B:R,x=u(e,t.width/2-.32,0,_*.58);x.rotation.y=j/2,c(x,p([[.01,0],[t.crownR*.88,0],[t.crownR*.88,.48],[t.crownR,.72],[t.crownR,t.crownH-.35],[t.crownR*.88,t.crownH-.08]],24,.145),y),c(x,p([[t.crownR*.88,t.crownH-.13],[t.crownR*.81,t.crownH],[0,t.crownH]]),n?W:a),b(x,y,0,t.crownR*.26,t.crownH+.08,t.crownR*.92,t.crownR*.2,.14,.03),b(x,y,0,-t.crownR*.06,t.crownH+.08,t.crownR*.22,t.crownR*.76,.14,.03)}function le(e,t,n,r){let a=t.material===`titanium`?B:R,o=t.material===`titanium`?ne:te,s=t.caseLength/2,c=2.3;function l(e,t,n,r,i,s,c){let l=t/2-.13,u=n/2-.13,d=i/2-.12,f=-r/2,p=r/2,m=new C;c?(m.moveTo(-l,f),m.lineTo(-d,f),m.lineTo(-d,f-s),m.lineTo(d,f-s),m.lineTo(d,f),m.lineTo(l,f)):(m.moveTo(-l,f),m.lineTo(l,f)),m.lineTo(u,p),m.lineTo(d+.31,p),m.lineTo(d+.31,p-s-.06),m.lineTo(-d-.31,p-s-.06),m.lineTo(-d-.31,p),m.lineTo(-u,p),m.closePath();let h=m.getPoints().slice(0,-1),g=new C;h.forEach((e,t)=>{let n=h[(t+1)%h.length],r=h[(t+h.length-1)%h.length],i=Math.abs(e.x)>d+.4?.38:.22,a=e.clone().lerp(r,i/e.distanceTo(r)),o=e.clone().lerp(n,i/e.distanceTo(n));t?g.lineTo(a.x,a.y):g.moveTo(a.x,a.y),g.quadraticCurveTo(e.x,e.y,o.x,o.y)}),g.closePath();let _=new x(g,{depth:1.7399999999999998,curveSegments:4,bevelThickness:.28,bevelSize:.12,bevelSegments:4});_.translate(0,0,-.8699999999999999);let v=new O(_,[o,a]);v.castShadow=!0,e.add(v)}for(let a of[-1,1]){let o=u(e);o.rotation.z=a<0?j:0;let d=J(t,s)-.1,p=f(n,r,s+.04,d,c,.16),m=p.getLength(),h=t.firstLinkLen,g=ee(8,Math.round((m-h)/t.linkPitch)),_=(m-h)/g,v=e=>i.lerp(t.strapStartW,t.strapEndW,P(1,e/49)),y=e=>i.lerp(t.notchW,t.strapEndW*.46,P(1,e/49));b(o,K,0,s+.03,d-c*.5,t.strapStartW-.2,.16,c*.96,.02);for(let e=0;e<=g;e++){let t=e?h+(e-1)*_:0,n=h+e*_,r=p.getPointAt(t/m),i=p.getPointAt(P(1,n/m)),a=r.clone().lerp(i,.5),s=F(i.z-r.z,i.y-r.y),d=u(o,0,a.y+k(s)*c/2,a.z-A(s)*c/2);d.rotation.x=s,l(d,v(t),v(n),r.distanceTo(i)-.29,y(t),_*.34,e>0)}}}var Q=S(512,1024,e=>{e.fillStyle=`#18191d`,e.fillRect(0,0,512,1024),e.fillStyle=`#111215`,e.fillRect(80,0,352,1024);for(let t=0;t<32;t++)for(let n=0;n<11;n++){let r=84+n*31.272727272727273+2,i=t*32+2,a=27.272727272727273;e.fillStyle=`#24262c`,e.fillRect(r,i,a,28),e.fillStyle=`#41454d`,e.fillRect(r,i,a,6.16),e.fillRect(r,i,a*.22,28),e.fillStyle=`#0d0e11`,e.fillRect(r,i+21.84,a,6.16),e.fillRect(r+a*.78,i,a*.22,28)}});Q.wrapS=Q.wrapT=s;var $=S(512,1024,e=>{e.fillStyle=`#787878`,e.fillRect(0,0,512,1024),e.fillStyle=`#202020`,e.fillRect(80,0,352,1024);for(let t=0;t<32;t++)for(let n=0;n<11;n++)e.fillStyle=`#efefef`,e.fillRect(84+n*31.272727272727273+3,t*32+3,25.272727272727273,26)});$.wrapS=$.wrapT=s;var ue=l({map:Q,bumpMap:$,bumpScale:.45,roughness:.82,metalness:.05,envMapIntensity:.3});function de(e,t,n,r){let s=t.caseLength/2,l=2.7,d=J(t,s)-.2;for(let p of[-1,1]){let m=u(e);m.rotation.z=p<0?j:0;let h=f(n,r,s-.28,d-l*.5,l*.5,.18),g=h.getLength(),_=w(24,88,(e,n)=>{let r=h.getPointAt(n),s=h.getTangentAt(n),c=new a(0,-s.z,s.y).normalize(),u=P(1,n*g/42),d=i.lerp(t.strapStartW,t.strapEndW,u),f=e*o,p=A(f),m=k(f),_=Math.sign(p)*M(N(p),.52)*(d*.5),v=Math.sign(m)*M(N(m),.62)*(l*.5);return[_,r.y+c.y*v,r.z+c.z*v]});c(m,_,re);let v=w(24,88,(e,n)=>{let r=h.getPointAt(n),o=h.getTangentAt(n),s=new a(0,-o.z,o.y).normalize(),c=P(1,n*g/42),u=i.lerp(t.strapStartW,t.strapEndW,c),d=(e-.5)*(u-1.8),f=l*.505-.22*M(2*e-1,8);return[d,r.y+s.y*f,r.z+s.z*f]}),y=v.attributes.uv;for(let e=0;e<y.count;e++)y.setY(e,y.getY(e)*(g/38));c(m,v,ue),b(m,K,0,s+.02,d-l*.5,t.strapStartW-.3,.16,l*.95,.02),b(m,ie,0,s-.55,d-l*.5,t.notchW,1.35,l*.96,.08)}}function et(e,t,n){let r=L[n],i=new d;return ce(i,r),se(i,r),r.material===`carbon`?de(i,r,e,t):le(i,r,e,t),i}export{et as prx};