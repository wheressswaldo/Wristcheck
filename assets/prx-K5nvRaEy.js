import{n as e}from"./bracelet-styles-Bd-fljII.js";import{Gt as t,I as n,Nt as r,a as i,it as a,kt as o,l as s,n as c,r as l,t as u,w as d,xt as f}from"./materials-BygH4MBv.js";import{B as p,D as m,I as h,L as g,M as _,N as v,T as y,V as b,n as x,t as S,u as C}from"./wrist-BFtvzNq0.js";import{n as w}from"./strap-oJg-ERkL.js";import{n as T,t as E}from"./tapisserie-DJd05PO_.js";var D=new r({uniforms:{tint:l.tint,...s},side:2,vertexShader:`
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
  uniform vec3 tint;
  uniform samplerCube studio;
  uniform float studioLods;
  #include <common>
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
   vec3 v=normalize(-P),n=normalize(N),r=reflect(-v,n);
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
   vec3 light=textureLod(studio,inverseTransformDirection(r,viewMatrix),studioLods*.8).rgb;
   float aniso=pow(abs(dot(fDir,normalize(r.xy+vec2(.001)))),2.8);
   float rim=pow(max(0.,1.-abs(dot(n,v))),2.6)*.06;
   vec3 color=vec3(1.,1.01,1.04)*mix(.012,.036,tone)*(.86+.24*fiber);
   color+=light*(.012+.07*aniso*(.35+.65*tone)+rim);
   gl_FragColor=vec4(color*tint,1.);
   #include <colorspace_fragment>
  }`});D.userData.shared=!0;var{sin:O,cos:k,PI:A,pow:j,abs:M,min:N,atan2:P,hypot:F}=Math,I={35:{size:35,width:35,caseLength:35,thickness:10.93,bezelOD:32.3,dialRadius:14.77,strapStartW:24.1,strapEndW:16,notchW:11,linkPitch:3.15,firstLinkLen:3.1,crownR:2.4,crownH:2.55,material:`steel`,waffleCols:24,dateXRatio:.715,stubLenRatio:.055},38:{size:38,width:38,caseLength:37.5,thickness:10.98,bezelOD:34.6,dialRadius:15.6,strapStartW:26.2,strapEndW:17,notchW:11,linkPitch:3.4,firstLinkLen:3.4,crownR:2.55,crownH:2.65,material:`titanium`,waffleCols:26,dateXRatio:.675,stubLenRatio:.078},40:{size:40,width:40,caseLength:39.5,thickness:10.93,bezelOD:36.4,dialRadius:16.56,strapStartW:27.6,strapEndW:18,notchW:12,linkPitch:3.55,firstLinkLen:3.6,crownR:2.7,crownH:2.75,material:`steel`,waffleCols:28,dateXRatio:.645,stubLenRatio:.098},carbon:{size:40.5,width:40.5,caseLength:40,thickness:11.23,bezelOD:37.3,dialRadius:16.55,strapStartW:28,strapEndW:20,notchW:12,linkPitch:3.6,firstLinkLen:2.2,crownR:2.7,crownH:2.75,material:`carbon`,waffleCols:0,dateXRatio:.645,stubLenRatio:.098}},{steel:L,steelSatin:R,titanium:z,titaniumSatin:B,crystal:V,pvd:H}=u,U=u.lumeCyan,W=i({color:1645086,roughness:.84,metalness:.04,envMapIntensity:.28}),G=i({color:2237482,roughness:.76,metalness:.06,envMapIntensity:.34}),K=u.darkVoid;function q(e,t){let n=e.caseLength/2,r=N(1,M(t)/n),i=.22,o=(F(r,i)-i)/(F(1,i)-i);return a.lerp(e.width/2,e.strapStartW/2,o)}function J(e,t){return e.thickness-1.4-.48*j(N(1,M(t)/(e.caseLength/2)),3)}function Y(e,t){return 2.55-.65*j(N(1,M(t)/(e.caseLength/2)),2.4)}var X=new Map;function ee(e){let t=String(e.size)+`-`+e.material;if(X.has(t))return X.get(t);let n=e.material===`carbon`,r=e.dialRadius,a=2048,o=a/2,s=o/(r*1.03),l=c(a,a,t=>{if(t.translate(o,o),t.scale(s,s),n){t.fillStyle=`#101115`,t.fillRect(-r*1.1,-r*1.1,r*2.2,r*2.2);let e=907,n=()=>(e=e*16807%0x7fffffff)/0x7fffffff;for(let e=0;e<780;e++){let e=(n()*2-1)*r*1.05,i=(n()*2-1)*r*1.05,a=.9+n()*3.2,o=.38+n()*1.45,s=n()*A,c=Math.round(14+n()*42);t.save(),t.translate(e,i),t.rotate(s),t.fillStyle=`rgba(${c},${c+1},${c+4},${.38+n()*.45})`,t.beginPath(),t.moveTo(-a/2,-o/2),t.lineTo(a/2,-o*.35),t.lineTo(a*.42,o/2),t.lineTo(-a*.45,o*.4),t.closePath(),t.fill(),t.restore()}let i=t.createRadialGradient(0,0,r*.2,0,0,r*1.02);i.addColorStop(0,`rgba(255,255,255,.02)`),i.addColorStop(1,`rgba(0,0,0,.45)`),t.fillStyle=i,t.fillRect(-r*1.1,-r*1.1,r*2.2,r*2.2)}else{let n=t.createRadialGradient(-r*.22,-r*.28,0,0,0,r*1.05);n.addColorStop(0,`#1d417a`),n.addColorStop(.55,`#112952`),n.addColorStop(1,`#09162e`),t.fillStyle=n,t.fillRect(-r*1.1,-r*1.1,r*2.2,r*2.2);let i=r*1.96/e.waffleCols,a=i-i*.063*2;E(i,r*1.05,(e,n)=>{t.fillStyle=`rgba(3,9,22,.72)`,t.fillRect(e-i/2,n-i/2,i,i);let o=e-a/2,s=n-a/2,c=1-.28*N(1,F(e+r*.18,n+r*.22)/(r*1.2));t.fillStyle=`rgb(${Math.round(13*c+6)},${Math.round(52*c+12)},${Math.round(75*c+16)})`,t.fillRect(o,s,a,a),t.fillStyle=`rgba(175,212,255,.135)`,t.fillRect(o,s,a,a*.16),t.fillRect(o,s,a*.16,a),t.fillStyle=`rgba(2,7,18,.38)`,t.fillRect(o,s+a*.83,a,a*.17),t.fillRect(o+a*.83,s,a*.17,a)})}t.fillStyle=n?`#e6e8ec`:`#f2f5fa`;for(let e=0;e<60;e++){if(e>=28&&e<=32)continue;t.save(),t.rotate(e*A/30);let n=e%5==0,i=n?.13:.075,a=n?.76:.52;t.fillRect(-i/2,-r*.965,i,a),t.restore()}t.fillStyle=n?`#eff1f5`:`#f6f8fc`,y(t,`TISSOT`,-r*.465,r*.455,r*.067,16),y(t,`1853`,-r*.377,r*.195,r*.043,14),y(t,`PRX`,r*.385,r*.236,r*.055,19,0,.21),y(t,`POWERMATIC 80`,r*.475,r*.54,r*.034,16);for(let e of[-1,1])t.save(),t.rotate(-e*.145),y(t,e<0?`SWISS`:`MADE`,r*.935,r*.14,r*.029,15),t.restore()}),u=r*1.96/e.waffleCols,d=i({map:l,bumpMap:n?null:T(r,u,u*.063,r*1.04),bumpScale:n?0:.105,roughness:n?.8:.5,metalness:n?.06:.24,envMapIntensity:n?.24:.58});return X.set(t,d),d}var Z=new Map;function te(e){if(Z.has(e))return Z.get(e);let t=c(256,256,t=>{t.fillStyle=e?`#101216`:`#f2f3f5`,t.fillRect(0,0,256,256);let n=t.createLinearGradient(0,0,0,70);n.addColorStop(0,`rgba(0,0,0,.42)`),n.addColorStop(1,`rgba(0,0,0,0)`),t.fillStyle=n,t.fillRect(0,0,256,70),t.fillStyle=e?`#f3f5f8`:`#14161a`,y(t,`8`,132,120,137,12,128)}),n=i({map:t,roughness:.75,metalness:0,envMapIntensity:.25});return Z.set(e,n),n}function ne(e,n){let r=n.material===`carbon`,i=n.material===`titanium`?z:L,a=n.material===`titanium`?B:R,o=u.steelHand,s=n.dialRadius,c=n.thickness-2.2,l=g(e,0,0,c);b(l,new d(s*1.03,256),ee(n)).receiveShadow=!0,b(l,p([[s*.985,.01],[s*1.02,2.14]]),r?H:a),b(l,new t(s*1.01,.055,12,384),r?H:i,0,0,2.145);for(let e=0;e<12;e++){let t=g(l,0,0,0,-e*A/6);if(e===3){let e=s*n.stubLenRatio,r=s*.905-e*.5;_(t,o,0,r,.18,s*.032,e,.32,.03),_(t,U,0,r,.34,s*.016,e*.74,.04,.01);continue}let r=e===6,i=r?s*.155:s*.195,a=r?s*.78:s*.8,c=s*.034;if(e===0)for(let e of[-1,1])_(t,o,e*s*.032,a,.19,c,i,.34,.035),_(t,U,e*s*.032,a,.36,c*.48,i*.8,.045,.012);else _(t,o,0,a,.19,c,i,.34,.035),_(t,U,0,a,.36,c*.48,i*.8,.045,.012)}let m=s*n.dateXRatio,h=s*.18,y=s*.152;b(l,new f(h,y),te(r),m,0,.05);let x=i,S=s*.022,C=.24;_(l,x,m,y/2+S/2,.12,h+S*2,S,C,.025),_(l,x,m,-y/2-S/2,.12,h+S*2,S,C,.025),_(l,x,m-h/2-S/2,0,.12,S,y,C,.025),_(l,x,m+h/2+S/2,0,.12,S,y,C,.025);let w=g(l,0,0,.74,58*A/180),T=s*.56,E=s*.073;_(w,o,0,T*.42,.08,E,T,.15,.03),_(w,U,0,T*.45,.155,E*.42,T*.74,.035,.01);let D=g(l,0,0,1.14,-56*A/180),O=s*.86,k=s*.059;_(D,o,0,O*.45,.08,k,O,.14,.028),_(D,U,0,O*.48,.15,k*.42,O*.78,.035,.01);let j=g(l,0,0,1.56,2.48);j.name=`seconds-hand`,j.userData.baseAngle=j.rotation.z,_(j,o,0,s*.34,.05,s*.012,s*1.12,.07,.012),_(j,o,0,-s*.22,.055,s*.026,s*.16,.09,.015),v(l,o,s*.052,.46,1.18),v(l,o,s*.032,1.62,.16),b(l,new d(s*1.025,256),V,0,0,2.18).renderOrder=1}function re(e,t){let n=t.material===`carbon`,r=n?D:t.material===`titanium`?z:L,i=n?D:t.material===`titanium`?B:R,o=t.caseLength/2,s=.72,c=.78,l=t.bezelOD*.488;function u(e){let n=.72;if(e<=n){let r=e/n,i=o*r;return[q(t,i)-s,i]}let r=(e-n)/.28;return[(t.strapStartW/2-s)*(1-r),o]}for(let d of[-1,1])for(let f of[-1,1])b(e,h(18,96,(e,n)=>{let[r,i]=u(n),o=P(i,r),s=l*k(o),c=l*O(o),p=a.lerp(s,r,e),m=a.lerp(c,i,e);return[f*p,d*m,J(t,m)]}),i),b(e,h(10,72,(e,n)=>{let r=o*n,i=q(t,r),a=J(t,r);return[f*(i-s*(1-e)),d*r,a-c*e]}),r),b(e,h(8,72,(e,n)=>{let r=o*n,i=q(t,r),s=J(t,r)-c,l=Y(t,r);return[f*(i-.58*j(e,7)),d*r,a.lerp(s,l,e)]}),i),b(e,h(8,72,(e,n)=>{let r=o*n,i=q(t,r),s=Y(t,r);return[f*a.lerp(i-.58,0,e),d*r,s-.35*e]}),n?H:r),b(e,h(12,6,(e,n)=>{let r=(t.strapStartW/2-.58*j(n,7))*e,i=J(t,o),s=Y(t,o);return[f*r,d*o,a.lerp(i,s,n)]}),n?H:r);let d=t.bezelOD*.47;b(e,p([[.01,0],[d*.86,0],[d*.96,.65],[d,1.45],[d*1.03,2.5],[.01,2.5]]),n?H:i);let f=t.bezelOD/2,m=t.dialRadius*1.02,v=t.thickness-1.42,y=t.thickness;b(e,p([[f+.06,v-.12],[f,v+.25],[f-.18,v+.88],[m+.32,y-.1],[m+.1,y],[m,y-.04],[m,y-.38]]),r);let x=n?H:t.material===`titanium`?z:L,S=g(e,t.width/2-.32,0,v*.58);S.rotation.y=A/2,b(S,p([[.01,0],[t.crownR*.88,0],[t.crownR*.88,.48],[t.crownR,.72],[t.crownR,t.crownH-.35],[t.crownR*.88,t.crownH-.08]],24,.145),x),b(S,p([[t.crownR*.88,t.crownH-.13],[t.crownR*.81,t.crownH],[0,t.crownH]]),n?H:i),_(S,x,0,t.crownR*.26,t.crownH+.08,t.crownR*.92,t.crownR*.2,.14,.03),_(S,x,0,-t.crownR*.06,t.crownH+.08,t.crownR*.22,t.crownR*.76,.14,.03)}var Q=c(512,1024,e=>{e.fillStyle=`#18191d`,e.fillRect(0,0,512,1024),e.fillStyle=`#111215`,e.fillRect(80,0,352,1024);for(let t=0;t<32;t++)for(let n=0;n<11;n++){let r=84+n*31.272727272727273+2,i=t*32+2,a=27.272727272727273;e.fillStyle=`#24262c`,e.fillRect(r,i,a,28),e.fillStyle=`#41454d`,e.fillRect(r,i,a,6.16),e.fillRect(r,i,a*.22,28),e.fillStyle=`#0d0e11`,e.fillRect(r,i+21.84,a,6.16),e.fillRect(r+a*.78,i,a*.22,28)}});Q.wrapS=Q.wrapT=o;var $=c(512,1024,e=>{e.fillStyle=`#787878`,e.fillRect(0,0,512,1024),e.fillStyle=`#202020`,e.fillRect(80,0,352,1024);for(let t=0;t<32;t++)for(let n=0;n<11;n++)e.fillStyle=`#efefef`,e.fillRect(84+n*31.272727272727273+3,t*32+3,25.272727272727273,26)});$.wrapS=$.wrapT=o;var ie=i({map:Q,bumpMap:$,bumpScale:.45,roughness:.82,metalness:.05,envMapIntensity:.3}),ae=()=>oe??=C(11,2.4,e=>y(e,`TISSOT`,0,8.4,1.4,18),0xf2f2f0),oe;function se(e,t,n,r){let i=t.caseLength/2,a=2.7,o=J(t,i)-.2;w(e,{path:new m(x(n,r,i-.28,o-a*.5,a*.5,.18)),width:t.strapStartW,buckleWidth:t.strapEndW,thick:a,round:.56,material:W,panel:{material:ie,inset:.9,repeat:38},buckle:{metal:H,bow:()=>0,bar:3.4,depth:2,square:!0,loop:W,mark:{material:ae(),w:11,h:2.4}}});for(let n of[0,A]){let r=g(e,0,0,0,n);_(r,K,0,i+.02,o-a*.5,t.strapStartW-.3,.16,a*.95,.02),_(r,G,0,i-.55,o-a*.5,t.notchW,1.35,a*.96,.08)}}function ce(t,r,i){let a=I[i],o=new n;return re(o,a),ne(o,a),S(o,t,r,(t,n,r)=>a.material===`carbon`?se(t,a,n,r):e(t,n,r,{y:a.caseLength/2+.04,z:J(a,a.caseLength/2)-.1,slope:.16,width:a.strapStartW,claspWidth:a.strapEndW,pitch:a.linkPitch,first:a.firstLinkLen,alloy:a.material},a.notchW)),o}export{ce as prx};