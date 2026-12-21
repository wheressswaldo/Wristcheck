import * as T from 'three'
import {MAT,tau,canvasTex,grid,polar,put,groupAt,box,coin,wristCurve,sharedStd} from './watch-kit.ts'

const {sin,cos,PI:pi,pow,abs,min,atan2,hypot}=Math

export interface RoyalOakSpec {
 size: 37|41
 width: number
 caseLength: number
 thickness: number
 bezelR: number      // circumradius of octagonal bezel
 dialRadius: number
 strapStartW: number
 strapEndW: number
 waffleCols: number
}

// Official Audemars Piguet Royal Oak 37mm (15550ST) & 41mm (15510ST)
export const ROYALOAK_SPECS:Record<'37'|'41',RoyalOakSpec>={
 '37':{size:37,width:37.0,caseLength:41.2,thickness:9.0,bezelR:17.8,dialRadius:13.8,strapStartW:24.6,strapEndW:16.0,waffleCols:13},
 '41':{size:41,width:41.0,caseLength:45.6,thickness:10.5,bezelR:19.8,dialRadius:15.4,strapStartW:27.4,strapEndW:17.5,waffleCols:15}
}

const roDialCache=new Map<number,T.Material>()
function getRoDial(spec:RoyalOakSpec){
 if(roDialCache.has(spec.size))return roDialCache.get(spec.size)!
 const R=spec.dialRadius, S=2048, half=S/2, sc=half/(R*1.04)
 const tex=canvasTex(S,S,c=>{
  c.translate(half,half); c.scale(sc,sc)
  // Bleu Nuit, Nuage 50 deep midnight slate-blue Grande Tapisserie
  const bg=c.createRadialGradient(-R*.2,-R*.25,0,0,0,R*1.05)
  bg.addColorStop(0,'#213b63'); bg.addColorStop(.55,'#152847'); bg.addColorStop(1,'#0b1629')
  c.fillStyle=bg; c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)

  // Grande Tapisserie raised truncated pyramids
  const step=(R*1.90)/spec.waffleCols
  const pad=step*.10, inner=step-pad*2
  const halfC=Math.ceil(R*1.05/step)+1
  for(let gx=-halfC;gx<=halfC;gx++)for(let gy=-halfC;gy<=halfC;gy++){
   const cx=gx*step, cy=gy*step
   if(hypot(cx,cy)>R*.95)continue
   c.fillStyle='rgba(4,9,18,.78)'; c.fillRect(cx-step/2,cy-step/2,step,step)
   const x0=cx-inner/2, y0=cy-inner/2
   const fade=1-.28*min(1,hypot(cx+R*.15,cy+R*.2)/(R*1.2))
   c.fillStyle=`rgb(${Math.round(28*fade+10)},${Math.round(52*fade+16)},${Math.round(92*fade+24)})`
   c.fillRect(x0,y0,inner,inner)
   c.fillStyle='rgba(170,205,245,.30)'
   c.fillRect(x0,y0,inner,inner*.15); c.fillRect(x0,y0,inner*.15,inner)
   c.fillStyle='rgba(3,7,14,.60)'
   c.fillRect(x0,y0+inner*.84,inner,inner*.16); c.fillRect(x0+inner*.84,y0,inner*.16,inner)
  }

  // Smooth minute track chapter ring around perimeter
  c.beginPath(); c.arc(0,0,R*1.04,0,tau); c.arc(0,0,R*.90,0,tau,true)
  c.fillStyle='#10203b'; c.fill('evenodd')
  c.fillStyle='#e8edf5'
  for(let i=0;i<60;i++){
   if(i>=28&&i<=32)continue
   c.save(); c.rotate(i*pi/30)
   const maj=i%5===0
   c.fillRect(maj?-.065:-.035,-R*.965,maj?.13:.07,maj?.68:.44)
   c.restore()
  }

  // Applied-style AUDEMARS PIGUET wordmark below 12 o'clock (clean 15510ST layout)
  c.fillStyle='#f0f3f8'; c.textAlign='center'; c.textBaseline='middle'
  function txt(str:string,y:number,w:number,h:number,font:string){
   c.save(); c.font=font; c.translate(0,y)
   c.scale(w/c.measureText(str).width,h/72); c.fillText(str,0,0); c.restore()
  }
  txt('AUDEMARS PIGUET',-R*.38,R*.72,R*.058,'600 100px Georgia,serif')
  txt('SWISS MADE',R*.935,R*.24,R*.034,'600 100px Arial,sans-serif')
 })

 const bump=canvasTex(1024,1024,c=>{
  const bHalf=512, bSc=bHalf/(R*1.04)
  c.translate(bHalf,bHalf); c.scale(bSc,bSc)
  c.fillStyle='#808080'; c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)
  const step=(R*1.90)/spec.waffleCols, pad=step*.12, inner=step-pad*2
  const halfC=Math.ceil(R/step)+1
  for(let gx=-halfC;gx<=halfC;gx++)for(let gy=-halfC;gy<=halfC;gy++){
   const cx=gx*step, cy=gy*step
   if(hypot(cx,cy)>R*.90)continue
   c.fillStyle='#202020'; c.fillRect(cx-step/2,cy-step/2,step,step)
   c.fillStyle='#f0f0f0'; c.fillRect(cx-inner/2,cy-inner/2,inner,inner)
  }
 })

 const m=sharedStd({map:tex,bumpMap:bump,bumpScale:.32,roughness:.52,metalness:.26,envMapIntensity:.58})
 roDialCache.set(spec.size,m)
 return m
}

const roDateMat=new T.MeshBasicMaterial({map:canvasTex(256,256,c=>{
 // Color-matched navy date wheel with white numerals
 c.fillStyle='#10203a'; c.fillRect(0,0,256,256)
 c.fillStyle='#f2f5fa'; c.font='600 162px Arial,sans-serif'
 c.textAlign='center'; c.textBaseline='middle'; c.fillText('21',128,136)
})})
roDateMat.userData.shared=true

// Iconic Royal Oak octagonal bezel with 8 tangent-aligned hexagonal white-gold screws
function buildOctagonalBezel(parent:T.Object3D,spec:RoyalOakSpec){
 const R=spec.bezelR, rIn=spec.dialRadius*1.02
 const zDeck=spec.thickness-2.25, zTop=spec.thickness-.12
 // Build crisp 8-sided outer polygon + circular inner dial opening
 const shape=new T.Shape()
 for(let i=0;i<8;i++){
  const ang=i*pi/4+pi/8 // flat faces at 12, 3, 6, 9 o'clock!
  const x=cos(ang)*R, y=sin(ang)*R
  if(i===0)shape.moveTo(x,y); else shape.lineTo(x,y)
 }
 shape.closePath()
 const hole=new T.Path()
 hole.absarc(0,0,rIn,0,tau,true)
 shape.holes.push(hole)

 // Black rubber gasket peeking between case and octagonal bezel
 const gasketGeo=new T.ExtrudeGeometry(shape,{depth:.35,bevelEnabled:false})
 put(parent,gasketGeo,MAT.darkVoid,0,0,zDeck-.15)

 // Beveled octagonal bezel body (mirror-polished outer bevels)
 const bezGeo=new T.ExtrudeGeometry(shape,{depth:zTop-zDeck-.55,bevelEnabled:true,bevelThickness:.48,bevelSize:.62,bevelSegments:2})
 put(parent,bezGeo,MAT.steelMirror,0,0,zDeck+.20)

 // Flat vertically brushed top face of the octagonal bezel
 const capGeo=new T.ShapeGeometry(shape)
 put(parent,capGeo,MAT.steelBrushedV,0,0,zTop+.14)

 // 8 recessed hexagonal white-gold bezel screws with slots aligned tangent to the circle!
 const screwR=(R*.92+rIn)*.51
 for(let i=0;i<8;i++){
  const ang=i*pi/4+pi/8
  const sx=cos(ang)*screwR, sy=sin(ang)*screwR
  // Recessed dark hexagonal socket
  const sock=put(parent,new T.CylinderGeometry(.92,.92,.14,6).rotateX(pi/2),MAT.darkVoid,sx,sy,zTop+.11)
  sock.rotation.z=ang
  // Polished hexagonal white-gold screw head
  const head=put(parent,new T.CylinderGeometry(.78,.78,.16,6).rotateX(pi/2),MAT.steelMirror,sx,sy,zTop+.13)
  head.rotation.z=ang
  // Screw slot tangent to circle!
  const slot=box(parent,MAT.darkVoid,sx,sy,zTop+.23,1.25,.14,.04,.01)
  slot.rotation.z=ang+pi/2
 }
}

// Iconic Royal Oak integrated tapering bracelet with twin mirror-polished intermediate plots!
function buildRoyalOakBracelet(root:T.Group,spec:RoyalOakSpec,a:number,b:number){
 const halfL=spec.caseLength/2
 const linkThick=2.55
 for(const sign of [-1,1]){
  const p=groupAt(root); p.rotation.z=sign<0?pi:0
  const curve=wristCurve(a,b,halfL+.3,spec.thickness-3.4,1.6)
  const len=curve.getLength()
  const at=(s:number)=>curve.getPointAt(T.MathUtils.clamp(s/len,0,1))
  const pitch=4.35
  const n=Math.max(8,Math.round(len/pitch)), step=len/n
  for(let i=0;i<n;i++){
   const from=at(i*step), to=at((i+1)*step)
   const mid=from.clone().lerp(to,.5)
   const h=from.distanceTo(to)
   const taper=min(1,(i*step)/44)
   const w=T.MathUtils.lerp(spec.strapStartW,spec.strapEndW,taper)
   const o=groupAt(p,0,mid.y,mid.z)
   o.rotation.x=atan2(to.z-from.z,to.y-from.y)
   // Tightly fitted wide brushed main link with mirror-polished beveled edges
   box(o,MAT.steelMirror,0,0,-.04,w,h*.84,linkThick,.22)
   box(o,MAT.steelBrushedV,0,0,linkThick*.44,w-.50,h*.76,.22,.04)
   // Twin iconic Royal Oak intermediate polished connector plots between links!
   const plotW=T.MathUtils.lerp(3.2,2.3,taper)
   const plotOff=w*.22
   for(const sx of [-1,1]){
    box(o,MAT.steelMirror,sx*plotOff,h*.48,.04,plotW,h*.34,linkThick*.90,.12)
   }
  }
 }
}

export function royaloak(a:number,b:number,size:'37'|'41'){
 const spec=ROYALOAK_SPECS[size]
 const root=new T.Group()
 const R=spec.dialRadius, halfL=spec.caseLength/2

 // 1. Angular Royal Oak tonneau case with wide polished double bevels
 function roHalfW(y:number){
  const t=min(1,abs(y)/halfL), k=.20
  const s=(hypot(t,k)-k)/(hypot(1,k)-k)
  return T.MathUtils.lerp(spec.width/2,spec.strapStartW/2,s)
 }
 const deckZ=spec.thickness-2.25
 for(const sy of [-1,1])for(const sx of [-1,1]){
  const topZ=(v:number)=>deckZ-1.55*pow(v,2.35)
  // Top brushed deck sloping smoothly down into the integrated first link
  put(root,grid(12,48,(u,v)=>{
   const y=halfL*v, out=roHalfW(y)-.95
   return [sx*out*u,sy*y,topZ(v)]
  }),MAT.steelBrushedV)
  // Signature wide 45-degree mirror-polished AP case bevel
  put(root,grid(8,48,(u,v)=>{
   const y=halfL*v, out=roHalfW(y), zT=topZ(v)
   return [sx*(out-.95*(1-u)),sy*y,zT-.95*u]
  }),MAT.steelMirror)
  // Vertical brushed mid-case flank
  put(root,grid(6,48,(u,v)=>{
   const y=halfL*v, out=roHalfW(y), zT=topZ(v)-.95
   return [sx*out,sy*y,T.MathUtils.lerp(zT,1.9-.9*pow(v,2),u)]
  }),MAT.steelBrushedV)
 }
 // Exhibition caseback base
 put(root,polar([[.01,0],[spec.bezelR*.82,0],[spec.bezelR*.92,1.9],[.01,1.9]]),MAT.steelBrushedV)

 // Hexagonal AP crown at 3 o'clock
 const crown=groupAt(root,spec.width/2-.35,0,deckZ*.55); crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.3,0],[2.6,.5],[2.6,2.3],[2.3,2.6],[.01,2.65]],6,.28),MAT.steelMirror)

 // 2. Octagonal bezel + 8 hexagonal tangent-slotted screws
 buildOctagonalBezel(root,spec)

 // 3. Grande Tapisserie dial, rounded white-gold batons & hands, color-matched date
 const dialZ=spec.thickness-2.15
 const p=groupAt(root,0,0,dialZ)
 put(p,new T.CircleGeometry(R*1.03,256),getRoDial(spec)).receiveShadow=true
 put(p,polar([[R*.985,.01],[R*1.02,2.05]]),MAT.steelBrushedV)

 // Applied rounded-tip white-gold baton hour indices (double at 12, color-matched date at 3)
 for(let i=0;i<12;i++){
  if(i===3)continue
  const holder=groupAt(p,0,0,0,-i*pi/6)
  const len=i===6?R*.15:R*.20, w=R*.055
  if(i===0){
   for(const sx of [-1,1]){
    box(holder,MAT.steelMirror,sx*R*.044,R*.75,.18,w,len,.34,.14)
    box(holder,MAT.lume,sx*R*.044,R*.75,.35,w*.52,len*.76,.05,.05)
   }
  }else{
   box(holder,MAT.steelMirror,0,R*.75,.18,w,len,.34,.14)
   box(holder,MAT.lume,0,R*.75,.35,w*.52,len*.76,.05,.05)
  }
 }

 // 3 o'clock color-matched date window
 put(p,new T.PlaneGeometry(R*.19,R*.16),roDateMat,R*.72,0,.05)

 // Rounded-tip Royal Oak baton hands (~10:10)
 const hour=groupAt(p,0,0,.72,58*pi/180)
 box(hour,MAT.steelMirror,0,R*.23,.08,R*.072,R*.54,.16,.12)
 box(hour,MAT.lume,0,R*.27,.165,R*.036,R*.38,.04,.04)

 const minute=groupAt(p,0,0,1.12,-58*pi/180)
 box(minute,MAT.steelMirror,0,R*.38,.08,R*.056,R*.84,.15,.10)
 box(minute,MAT.lume,0,R*.42,.16,R*.028,R*.64,.04,.03)

 const seconds=groupAt(p,0,0,1.52,2.45)
 box(seconds,MAT.steelMirror,0,R*.32,.05,R*.013,R*1.06,.08,.015)
 coin(p,MAT.steelMirror,R*.058,.46,1.18)

 put(p,new T.CircleGeometry(R*1.02,256),MAT.crystal,0,0,2.10).renderOrder=1

 // 4. Royal Oak tapering integrated bracelet with twin polished connector plots
 buildRoyalOakBracelet(root,spec,a,b)

 return root
}
