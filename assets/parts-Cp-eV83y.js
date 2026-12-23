import{E as e,Gt as t,H as n,It as r,Mr as i,O as a,T as o,_ as s,d as c,h as l,n as u,or as d,p as f,s as p,t as m,u as h}from"./watch-kit-209HOEXO.js";var{sin:g,cos:_,PI:v,pow:y,abs:b,atan2:x}=Math;function S(e,t,n,r){e.save(),e.translate(t,n),e.scale(r,r);for(let t=-2;t<=2;t++){let n=-.96+t*t*.11;e.beginPath(),e.moveTo(t*.147-.085,.71),e.lineTo(t*.4,n),e.lineTo(t*.147+.085,.71),e.fill(),e.beginPath(),e.arc(t*.4,n,.104,0,o),e.fill()}e.beginPath(),e.ellipse(0,.71,.411,.263,0,0,o),e.fill(),e.fillStyle=`#060609`,e.beginPath(),e.ellipse(0,.77,.3,.092,0,0,o),e.fill(),e.restore()}function C(e){e.save(),e.translate(-3.48,-4.99),e.scale(.0109,.01065);for(let t of[`M0 0H77C126 0 126 48 88 52L108 84H120V98H85L60 57H37V84H51V98H0V84H13V14H0Z M37 14V43H72C95 43 95 14 72 14Z`,`M192 -2C268 -2 268 100 192 100C116 100 116 -2 192 -2Z M192 12C151 12 151 86 192 86C233 86 233 12 192 12Z`,`M273 0H325V14H311V84H350Q360 84 363 64H374L371 98H273V84H287V14H273Z`,`M394 0H498L501 26H490Q488 14 479 14H431V42H460V34H471V64H460V56H431V84H479Q490 84 492 70H503L500 98H394V84H407V14H394Z`,`M519 0H568V14H559L580 37L602 14H593V0H636V14H624L591 48L625 84H638V98H587V84H597L574 59L551 84H561V98H517V84H528L563 48L530 14H519Z`])e.fill(new Path2D(t),`evenodd`);e.restore()}var w=new Map;function T(e=0xffffff){let n=w.get(e);if(n)return n;let r=w.get(0xffffff);return r||(r=new t({side:2,metalness:.72,roughness:.28,envMapIntensity:.85,map:p(8192,192,e=>{let t=e.createLinearGradient(0,0,0,192);t.addColorStop(0,`#d8dadc`),t.addColorStop(.25,`#a6a8ac`),t.addColorStop(.9,`#46484e`),t.addColorStop(1,`#1c1d20`),e.fillStyle=t,e.fillRect(0,0,8192,192),e.fillStyle=`#bfc2c6`;for(let t=0;t<60;t++)t?a(e,`ROLEX`[(t+4)%5],8192*t/60,94,53,62):(S(e,0,92,48),S(e,8192,92,48))})}),r.userData.shared=!0,w.set(0xffffff,r)),e===0xffffff?r:((n=r.clone()).color.setHex(e),n.userData.shared=!0,w.set(e,n),n)}function E(e,t=329741,r=[4.8,3.36],a=1.15,o=!0){let s=new d({uniforms:{stamp:{value:e},tint:f,surround:{value:new n(t)},scale:{value:new i(r[0],r[1])},parallax:{value:a},shaded:{value:+!!o}},vertexShader:`
   varying vec2 coord;
   varying vec3 eye;
   void main(){
    coord=position.xy;
    eye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,fragmentShader:`
   varying vec2 coord;
   varying vec3 eye;
   uniform sampler2D stamp;
   uniform vec3 tint,surround;
   uniform vec2 scale;
   uniform float parallax,shaded;
   void main(){
    vec2 p=coord*(1.+.009*dot(coord,coord))-eye.xy/max(.23*length(eye),eye.z)*parallax;
    vec2 q=p/scale+.5;
    float edge=max(abs(q.x-.5),abs(q.y-.5));
    vec3 rim=mix(surround,surround*(.74+.44*smoothstep(-1.,1.,p.y)),shaded);
    vec3 col=mix(texture2D(stamp,q).rgb,rim,smoothstep(.482,.50,edge));
    gl_FragColor=vec4(col*tint,1.);
    #include <colorspace_fragment>
   }`});return s.userData.shared=!0,s}var D;function O(t,n,i,a=!1,d=23.4,f=1.73,p=!1){p&&!D&&(D=l(0,m.ROLEX_EVEROSE));for(let l of[-1,1]){let m=c(t);m.rotation.z=l<0?v:0;let S=e(n,i,d,f,1.95),C=S.getLength(),w=e=>S.getPointAt(r.clamp(e/C,0,1));for(let e of[-1,0,1]){let t=p&&!e?D:u.steelMirror,n=a&&!e?p?D:u.linkPolish:u.linkSatin,r=e*7.45,i=e?5.92:8.85,c=d+(e?.05:2.25);function l(e,t){let n=14+(c-14)*t,a=Math.max(0,n-d+5.4),o=f+5.19-.12*a-.054*a*a-.28*y(t,12)-.12*y(2*e-1,6);return[r+i*(e-.5),n,o]}s(m,h(24,84,l),n);for(let r of[0,1]){let i=e===-1&&r===0||e===1&&r===1;s(m,h(4,84,(e,t)=>{let[n,i,a]=l(r,t);return[n,i,a-e*3.25]}),i?t:n)}s(m,h(24,32,(e,t)=>{let[n,r,i]=l(e,1);return[n,r+.38*g(t*v),i-3.25*t]}),n);let S=Math.max(4,Math.round(C/6.35)),T=C/S;for(let r=0;r<S;r++){let a=r*T+(e?0:T*.49);if(a>=C-.1)break;let c=w(a),l=w(a+T),u=c.clone().lerp(l,.5),d=Math.min(1,a/33),f=e?i-1.18*d:i-1.64*d,p=c.distanceTo(l),v=h(28,88,(e,t)=>{let n=t*o,r=Math.sign(g(n))*y(b(g(n)),.3),i=Math.sign(_(n))*y(b(_(n)),.22),a=1-.022*y(2*e-1,2)-.045*y(2*e-1,10);return[(e-.5)*(f-.14*r*(1-d)),r*(p-.08)*.5*a,1.62*i*a]}),S=s(m,v,n,e*(7.45-1.41*d),u.y,u.z+(e?0:.09));S.rotation.x=x(l.z-c.z,l.y-c.y);for(let e of[-1,1]){let n=h(1,88,(t,n)=>{let r=v.attributes.position,i=Math.round(n*88)*29+(e===1?28:0);return[r.getX(i),r.getY(i)*t,r.getZ(i)*t]});s(S,n,t)}}}}}export{C as a,T as i,E as n,O as r,S as t};