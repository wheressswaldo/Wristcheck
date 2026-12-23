import * as T from 'three'
import {signature} from './dial-print.ts'
import {ALLOYS,MAT,box,canvasTex,grid,groupAt,lightColor,metalShader,polar,put,tau,wristCurve} from './watch-kit.ts'
import type {Point} from './watch-kit.ts'

const {sin,cos,PI:pi,pow,abs,atan2}=Math

// Rolex 2D dial coronet and wordmark paths (shared by Submariner, GMT, Datejust, Day-Date, Daytona).
export function coronet(c:CanvasRenderingContext2D,x:number,y:number,s:number){
 c.save();c.translate(x,y);c.scale(s,s)
 for(let j=-2;j<=2;j++){
  const h=-.96+j*j*.11
  c.beginPath();c.moveTo(j*.147-.085,.71);c.lineTo(j*.4,h);c.lineTo(j*.147+.085,.71);c.fill()
  c.beginPath();c.arc(j*.4,h,.104,0,tau);c.fill()
 }
 c.beginPath();c.ellipse(0,.71,.411,.263,0,0,tau);c.fill()
 c.fillStyle='#060609';c.beginPath();c.ellipse(0,.77,.30,.092,0,0,tau);c.fill()
 c.restore()
}

export function wordmark(c:CanvasRenderingContext2D){
 c.save()
 c.translate(-3.48,-4.99);c.scale(.0109,.01065)
 const letters=[
  'M0 0H77C126 0 126 48 88 52L108 84H120V98H85L60 57H37V84H51V98H0V84H13V14H0Z M37 14V43H72C95 43 95 14 72 14Z',
  'M192 -2C268 -2 268 100 192 100C116 100 116 -2 192 -2Z M192 12C151 12 151 86 192 86C233 86 233 12 192 12Z',
  'M273 0H325V14H311V84H350Q360 84 363 64H374L371 98H273V84H287V14H273Z',
  'M394 0H498L501 26H490Q488 14 479 14H431V42H460V34H471V64H460V56H431V84H479Q490 84 492 70H503L500 98H394V84H407V14H394Z',
  'M519 0H568V14H559L580 37L602 14H593V0H636V14H624L591 48L625 84H638V98H587V84H597L574 59L551 84H561V98H517V84H528L563 48L530 14H519Z'
 ]
 for(const letter of letters)c.fill(new Path2D(letter),'evenodd')
 c.restore()
}

// Shared lighting-reactive engraved ROLEX rehaut (lazy-initialized and cached per alloy).
const rehautCache=new Map<number,T.MeshStandardMaterial>()
export function rolexRehaut(alloy=0xffffff){
 let mat=rehautCache.get(alloy)
 if(mat)return mat
 let base=rehautCache.get(0xffffff)
 if(!base){
  base=new T.MeshStandardMaterial({
   side:T.DoubleSide,metalness:.72,roughness:.28,envMapIntensity:.85,
   map:canvasTex(8192,192,c=>{
    const g=c.createLinearGradient(0,0,0,192)
    g.addColorStop(0,'#d8dadc');g.addColorStop(.25,'#a6a8ac');g.addColorStop(.9,'#46484e');g.addColorStop(1,'#1c1d20')
    c.fillStyle=g;c.fillRect(0,0,8192,192)
    c.fillStyle='#bfc2c6'
    for(let i=0;i<60;i++){
     if(!i){coronet(c,0,92,48);coronet(c,8192,92,48)}
     else signature(c,'ROLEX'[(i+4)%5],8192*i/60,94,53,62)
    }
   })
  })
  base.userData.shared=true
  rehautCache.set(0xffffff,base)
 }
 if(alloy===0xffffff)return base
 mat=base.clone()
 mat.color.setHex(alloy)
 mat.userData.shared=true
 rehautCache.set(alloy,mat)
 return mat
}

// Shared parallax Cyclops date-lens shader (used by Submariner, GMT, Datejust, Day-Date).
export function cyclopsLens(stamp:T.Texture,surround=0x05080d,scale:[number,number]=[4.8,3.36],parallax=1.15,shadedSurround=true){
 const material=new T.ShaderMaterial({
  uniforms:{
   stamp:{value:stamp},
   tint:lightColor,
   surround:{value:new T.Color(surround)},
   scale:{value:new T.Vector2(scale[0],scale[1])},
   parallax:{value:parallax},
   shaded:{value:shadedSurround?1:0}
  },
  vertexShader:`
   varying vec2 coord;
   varying vec3 eye;
   void main(){
    coord=position.xy;
    eye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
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
   }`
 })
 material.userData.shared=true
 return material
}

// Reusable fluted crown at 3 o'clock with smooth signature cap.
export function flutedCrown(parent:T.Group,x:number,z:number,r:number,h:number,flutes:number,depth:number,bodyMat:T.Material,capMat:T.Material=bodyMat){
 const crown=groupAt(parent,x,0,z)
 crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[r*.88,0],[r,h*.18],[r,h*.88],[r*.89,h]],flutes,depth),bodyMat)
 put(crown,polar([[r*.89,h*.98],[r*.85,h*1.02],[r*.79,h*1.04],[0,h*1.04]]),capMat)
 return crown
}

// Reusable applied baton hour marker with optional 3D lume inlay.
export function batonMarker(parent:T.Group,x:number,y:number,z:number,w:number,len:number,h:number,bodyMat:T.Material,lumeMat?:T.Material){
 box(parent,bodyMat,x,y,z,w,len,h,.06)
 if(lumeMat)box(parent,lumeMat,x,y,z+h*.5,w*.60,len*.86,.06,.02)
}

// Reusable baton hand with optional 3D lume inlay.
export function batonHand(parent:T.Group,y:number,w:number,len:number,h:number,bodyMat:T.Material,lumeMat?:T.Material){
 box(parent,bodyMat,0,y,h*.5,w,len,h,.035)
 if(lumeMat)box(parent,lumeMat,0,y+len*.05,h+.01,w*.54,len*.66,.045,.012)
}

// Shared Rolex Oyster 3-link bracelet (used by Submariner, GMT-Master II, Cosmograph Daytona).
let everoseMirror:T.Material|undefined
export function oysterBracelet(root:T.Group,a:number,b:number,polishedCenter=false,startY=23.4,startZ=1.73,rose=false){
 if(rose&&!everoseMirror)everoseMirror=metalShader(0,ALLOYS.ROLEX_EVEROSE)
 for(const sign of [-1,1]){
  const p=groupAt(root);p.rotation.z=sign<0?pi:0
  const path=wristCurve(a,b,startY,startZ,1.95)
  const len=path.getLength()
  const at=(s:number)=>path.getPointAt(T.MathUtils.clamp(s/len,0,1))
  for(const row of [-1,0,1]){
   const sideMetal=rose&&!row?everoseMirror!:MAT.steelMirror
   const face=polishedCenter&&!row?(rose?everoseMirror!:MAT.linkPolish):MAT.linkSatin
   const x=row*7.45
   const width=row?5.92:8.85
   const endY=startY+(row?.05:2.25)
   function endLink(u:number,v:number):Point{
    const y=14+(endY-14)*v
    const d=Math.max(0,y-startY+5.4)
    const z=startZ+5.19-.12*d-.054*d*d-.28*pow(v,12)-.12*pow(2*u-1,6)
    return [x+width*(u-.5),y,z]
   }
   put(p,grid(24,84,endLink),face)
   for(const side of [0,1]){
    const outerFlank=(row===-1&&side===0)||(row===1&&side===1)
    put(p,grid(4,84,(u,v)=>{
     const [px,y,z]=endLink(side,v)
     return [px,y,z-u*3.25]
    }),outerFlank?sideMetal:face)
   }
   put(p,grid(24,32,(u,v)=>{
    const [px,y,z]=endLink(u,1)
    return [px,y+.38*sin(v*pi),z-3.25*v]
   }),face)
   const n=Math.max(4,Math.round(len/6.35)),pitch=len/n
   for(let i=0;i<n;i++){
    const s=i*pitch+(row?0:pitch*.49)
    if(s>=len-.1)break
    const from=at(s),to=at(s+pitch)
    const mid=from.clone().lerp(to,.5)
    const taper=Math.min(1,s/33)
    const w=row?width-1.18*taper:width-1.64*taper
    const h=from.distanceTo(to)
    const g=grid(28,88,(u,v)=>{
     const t=v*tau, y=Math.sign(sin(t))*pow(abs(sin(t)),.30)
     const z=Math.sign(cos(t))*pow(abs(cos(t)),.22)
     const d=1-.022*pow(2*u-1,2)-.045*pow(2*u-1,10)
     return [(u-.5)*(w-.14*y*(1-taper)),y*(h-.08)*.5*d,1.62*z*d]
    })
    const o=put(p,g,face,row*(7.45-1.41*taper),mid.y,mid.z+(row?0:.09))
    o.rotation.x=atan2(to.z-from.z,to.y-from.y)
    for(const side of [-1,1]){
     const plate=grid(1,88,(u,v)=>{
      const q=g.attributes.position,j=Math.round(v*88)*29+(side===1?28:0)
      return [q.getX(j),q.getY(j)*u,q.getZ(j)*u]
     })
     put(o,plate,sideMetal)
    }
   }
  }
 }
}
