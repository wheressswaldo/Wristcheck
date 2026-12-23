import * as T from 'three'
import {royalOakLinks} from './bracelet-styles.ts'
import {inscription,signature} from './dial-print.ts'
import {box,coin,grid,groupAt,polar,put,tau} from './geometry.ts'
import {MAT,canvasTex,sharedStd} from './materials.ts'
import {eachSquare,squareRelief} from './tapisserie.ts'
import {fitBand} from './wrist.ts'

const {sin,cos,PI:pi,pow,abs,min,hypot}=Math

interface RoyalOakSpec {
 size: 37|41
 width: number
 caseLength: number
 thickness: number
 bezelR: number      // Radius through the midpoint of each bowed side
 dialRadius: number
 strapStartW: number
 strapEndW: number
 waffleCols: number
}

// Audemars Piguet Royal Oak 37mm (15550ST) & 41mm (15510ST)
// - Wide dial opening (~80.5% of case width), slim ~2.8-3.0 mm brushed octagonal bezel
// - Compact tonneau shoulders (~2.8-3.1 mm from bezel flat edge to first twin polished plots)
const ROYALOAK_SPECS:Record<'37'|'41',RoyalOakSpec>={
 '37':{size:37,width:37.0,caseLength:40.2,thickness:9.0,bezelR:18.5,dialRadius:14.05,strapStartW:24.8,strapEndW:16.0,waffleCols:22},
 '41':{size:41,width:41.0,caseLength:44.6,thickness:10.5,bezelR:20.5,dialRadius:15.55,strapStartW:27.4,strapEndW:17.4,waffleCols:24}
}

const appliedSilver=sharedStd({color:0xf3f3ef,roughness:.29,metalness:.48,envMapIntensity:1.1})
const roDialCache=new Map<number,T.Material>()
function getRoDial(spec:RoyalOakSpec){
 if(roDialCache.has(spec.size))return roDialCache.get(spec.size)!
 const R=spec.dialRadius, S=2048, half=S/2, sc=half/(R*1.03)
 const tex=canvasTex(S,S,c=>{
  c.translate(half,half); c.scale(sc,sc)
  // Charcoal Grande Tapisserie with a lighter upper quadrant
  const bg=c.createRadialGradient(-R*.18,-R*.22,0,0,0,R*1.06)
  bg.addColorStop(0,'#858685'); bg.addColorStop(.52,'#494b4c'); bg.addColorStop(1,'#222324')
  c.fillStyle=bg; c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)

  // Grande Tapisserie raised truncated pyramids running all the way to the slim chapter ring
  const step=(R*1.92)/spec.waffleCols
  const pad=step*.085, inner=step-pad*2
  eachSquare(step,R*.965,(cx,cy)=>{
   // Deep fine groove between squares
   c.fillStyle='rgba(10,10,10,.52)'; c.fillRect(cx-step/2,cy-step/2,step,step)
   const x0=cx-inner/2, y0=cy-inner/2
   const tone=Math.round(132-75*min(1,hypot(cx+R*.15,cy+R*.6)/(R*1.18)))
   c.fillStyle=`rgb(${tone},${tone+1},${tone+2})`
   c.fillRect(x0,y0,inner,inner)
   // Subtle machined top-left highlight & bottom-right bevel shadow
   c.fillStyle='rgba(245,245,242,.26)'
   c.fillRect(x0,y0,inner,inner*.15); c.fillRect(x0,y0,inner*.15,inner)
   c.fillStyle='rgba(6,6,7,.48)'
   c.fillRect(x0,y0+inner*.84,inner,inner*.16); c.fillRect(x0+inner*.84,y0,inner*.16,inner)
  })

  // Slim sloped outer minute-track chapter ring
  c.beginPath(); c.arc(0,0,R*1.04,0,tau); c.arc(0,0,R*.942,0,tau,true)
  c.fillStyle='#222324'; c.fill('evenodd')
  c.strokeStyle='rgba(255,255,255,.16)'; c.lineWidth=.08
  c.beginPath(); c.arc(0,0,R*.942,0,tau); c.stroke()

  c.fillStyle='#edf2f8'
  for(let i=0;i<60;i++){
   c.save(); c.rotate(i*pi/30)
   const maj=i%5===0
   c.fillRect(maj?-.065:-.035,-R*.988,maj?.13:.07,maj?.62:.42)
   c.restore()
  }

  c.fillStyle='#292929'
  c.fillRect(-R*.37,-R*.405,R*.74,R*.112)
  c.fillStyle='#f3f3ef'
  signature(c,'AUDEMARS PIGUET',0,-R*.35,R*.69,R*.083,1)
  inscription(c,'SWISS',R*.895,R*.16,R*.031,16,-R*.16)
  inscription(c,'MADE',R*.895,R*.15,R*.031,16,R*.16)
 })

 const step=R*1.92/spec.waffleCols,bump=squareRelief(R,step,step*.085,R*.94)
 const m=sharedStd({map:tex,bumpMap:bump,bumpScale:.34,roughness:.50,metalness:.26,envMapIntensity:.60})
 roDialCache.set(spec.size,m)
 return m
}

const roDateMat=sharedStd({map:canvasTex(256,256,c=>{
 // Charcoal date wheel with white numerals
 c.fillStyle='#1e1e1e'; c.fillRect(0,0,256,256)
 c.fillStyle='#f2f5fa'
 inscription(c,'8',127,128,163,12,128)
}),roughness:.75,metalness:0,envMapIntensity:.25})

// Royal Oak slim octagonal bezel with wide 45° polished outer bevel & 8 large hexagonal screws
// Built WITHOUT ExtrudeGeometry inward bevel shrinkage so the dial opening stays full-width
function buildOctagonalBezel(parent:T.Object3D,spec:RoyalOakSpec){
 const R=spec.bezelR, bevel=R*.071
 const rIn=spec.dialRadius*1.008
 const zDeck=spec.thickness-2.30, zTop=spec.thickness-.12

 // Eight shallow arcs. Their centres lie across the dial from each face.
 // Ease the last few degrees of each arc into the next one.
 function contour(t:number,r:number){
  const half=pi/8, roll=.047
  const gap=Math.abs(t%(pi/4)-half)
  const a=half-(gap<roll?(roll+gap*gap/roll)/2:gap)
  const offset=.61*R
  return Math.sqrt((r+offset)**2-(offset*sin(a))**2)-offset*cos(a)
 }
 function band(profile:[number,number][],mat:T.Material){
  const segments=640
  const g=grid(segments,profile.length-1,(u,v)=>{
   const [rad,z]=profile[Math.round(v*(profile.length-1))]
   const t=u*tau, r=rad===rIn?rIn:contour(t,rad)
   return [r*cos(t),r*sin(t),z]
  })
  // The first and last vertices share one reflection normal.
  const n=g.attributes.normal
  for(let j=0;j<profile.length;j++){
   const a=j*(segments+1), b=a+segments
   const avg=new T.Vector3().fromBufferAttribute(n,a).add(new T.Vector3().fromBufferAttribute(n,b)).normalize()
   n.setXYZ(a,avg.x,avg.y,avg.z); n.setXYZ(b,avg.x,avg.y,avg.z)
  }
  put(parent,g,mat)
 }
 band([[rIn,zDeck-.28],[R-.24,zDeck-.28],[R-.24,zDeck+.2],[rIn,zDeck+.2]],MAT.darkVoid)
 band([[R-.24,zDeck+.18],[R-.04,zDeck+.30],[R,zDeck+.41],[R,zTop-1.25]],MAT.steelSatin)
 // Roll both edges of the mirror bevel, leaving a broad reflecting face.
 band([[R,zTop-1.25],[R-.018,zTop-1.16],[R-.072,zTop-1.06],
  [R-.17,zTop-.95],[R-bevel*.52,zTop-.46],[R-bevel+.19,zTop-.07],
  [R-bevel+.09,zTop-.019],[R-bevel,zTop]],MAT.steel)
 band([[R-bevel,zTop],[rIn,zTop]],MAT.steelSatin)

 // Polished inner crystal bezel lip
 put(parent,polar([[rIn,zTop],[rIn-.18,zTop-.35],[rIn-.20,zDeck+.20]]),MAT.steel)

 // 8 large recessed hexagonal white-gold bezel screws
 const screwR=(contour(pi/8,R-bevel)+rIn)*.5
 const scRad=spec.size===41?1.08:.96
 for(let i=0;i<8;i++){
  const ang=i*pi/4+pi/8
  const sx=cos(ang)*screwR, sy=sin(ang)*screwR
  // Recessed dark hexagonal socket
  const sock=put(parent,new T.CylinderGeometry(scRad*1.035,scRad*1.035,.14,6).rotateX(pi/2),MAT.darkVoid,sx,sy,zTop-.02)
  sock.rotation.z=ang
  // Polished hexagonal white-gold screw head
  const head=put(parent,new T.CylinderGeometry(scRad*.96,scRad*.96,.16,6).rotateX(pi/2),appliedSilver,sx,sy,zTop+.00)
  head.rotation.z=ang
  // Screw slot aligned strictly tangent to the dial circle
  const slot=box(parent,MAT.darkVoid,sx,sy,zTop+.09,scRad*1.83,.24,.04,.01)
  slot.rotation.z=ang+pi/2
 }
}

export function royaloak(a:number,b:number,size:'37'|'41'){
 const spec=ROYALOAK_SPECS[size]
 const root=new T.Group()
 const R=spec.dialRadius, halfL=spec.caseLength/2

 // Angular Royal Oak tonneau case with wide 45° mirror-polished chamfers
 function roHalfW(y:number){
  const t=min(1,abs(y)/halfL), k=.24
  const s=(hypot(t,k)-k)/(hypot(1,k)-k)
  return T.MathUtils.lerp(spec.width/2,spec.strapStartW/2,s)
 }
 const deckZ=spec.thickness-2.30
 for(const sy of [-1,1])for(const sx of [-1,1]){
  const topZ=(v:number)=>deckZ-1.45*pow(v,5)
  // Top brushed deck sloping smoothly down into the integrated first link (cut out inside rIn so dial is clear)
  put(root,grid(12,48,(u,v)=>{
   const y=halfL*v, out=roHalfW(y)-.95
   const rClip=R*.96
   const xMin=y<rClip?Math.sqrt(rClip*rClip-y*y):0
   const x=T.MathUtils.lerp(xMin,Math.max(xMin,out),u)
   return [sx*x,sy*y,topZ(v)]
  }),MAT.steelSatin)
  // Wide 45° mirror-polished AP case bevel
  put(root,grid(8,48,(u,v)=>{
   const y=halfL*v, out=roHalfW(y), zT=topZ(v)
   return [sx*(out-.95*(1-u)+.09*sin(pi*u)),sy*y,zT-.95*u+.09*sin(pi*u)]
  }),MAT.steel)
  // Vertical brushed mid-case flank
  put(root,grid(6,48,(u,v)=>{
   const y=halfL*v, out=roHalfW(y), zT=topZ(v)-.95
   return [sx*out,sy*y,T.MathUtils.lerp(zT,1.8-.8*pow(v,2),u)]
  }),MAT.steelSatin)
 }
 // Exhibition caseback base (strictly below dialZ)
 put(root,polar([[.01,0],[spec.bezelR*.80,0],[spec.bezelR*.90,1.8],[.01,1.8]]),MAT.steelSatin)

 // Hexagonal AP crown at 3 o'clock
 const crown=groupAt(root,spec.width/2-.35,0,deckZ*.54); crown.rotation.y=pi/2
 const hex=new T.Shape()
 for(let i=0;i<6;i++){
  const x=2.37*cos(i*pi/3), y=2.37*sin(i*pi/3)
  if(i===0)hex.moveTo(x,y)
  else hex.lineTo(x,y)
 }
 hex.closePath()
 put(crown,new T.ExtrudeGeometry(hex,{depth:2.12,bevelSize:.18,bevelThickness:.22,bevelSegments:5}),MAT.steel,0,0,.22)
 coin(crown,MAT.steel,1.84,2.56,.045)
 coin(crown,MAT.steel,1.70,2.605,.035)

 // Slim octagonal bezel + 8 large tangent-slotted hexagonal screws
 buildOctagonalBezel(root,spec)

 // Grande Tapisserie dial, bold rounded white-gold batons & hands, color-matched date + 3h stub
 const dialZ=spec.thickness-2.18
 const p=groupAt(root,0,0,dialZ)
 put(p,new T.CircleGeometry(R*1.02,256),getRoDial(spec)).receiveShadow=true
 put(p,polar([[R*.985,.01],[R*1.015,2.05]]),MAT.steelSatin)

 // Raised AP monogram on the charcoal dial, drawn in local dial coordinates.
 const monogram=groupAt(p,0,R*.543,.035)
 monogram.scale.set(R*.00156,R*.00156,1)
 const letterA=new T.Shape()
 letterA.moveTo(-61,-50);letterA.lineTo(-61,-45);letterA.lineTo(-52,-45)
 letterA.lineTo(-23,50);letterA.lineTo(-7,50);letterA.lineTo(7,-45)
 letterA.lineTo(14,-45);letterA.lineTo(14,-50);letterA.lineTo(-22,-50)
 letterA.lineTo(-22,-45);letterA.lineTo(-13,-45);letterA.lineTo(-17,-17)
 letterA.lineTo(-36,-17);letterA.lineTo(-44,-45);letterA.lineTo(-35,-45)
 letterA.lineTo(-35,-50);letterA.closePath()
 const counter=new T.Path()
 counter.moveTo(-34,-10);counter.lineTo(-18,-10);counter.lineTo(-23,28);counter.closePath()
 letterA.holes.push(counter)
 const letterP=new T.Shape()
 letterP.moveTo(1,50);letterP.lineTo(39,50);letterP.bezierCurveTo(73,50,73,-4,39,-4)
 letterP.lineTo(27,-4);letterP.lineTo(27,-45);letterP.lineTo(37,-45)
 letterP.lineTo(37,-50);letterP.lineTo(2,-50);letterP.lineTo(2,-45)
 letterP.lineTo(10,-45);letterP.lineTo(10,45);letterP.lineTo(1,45);letterP.closePath()
 const bowl=new T.Path()
 bowl.moveTo(27,44);bowl.lineTo(35,44);bowl.bezierCurveTo(49,44,49,2,35,2)
 bowl.lineTo(27,2);bowl.closePath()
 letterP.holes.push(bowl)
 put(monogram,new T.ExtrudeGeometry([letterA,letterP],{
  depth:.14,bevelThickness:.025,bevelSize:1.2,bevelSegments:3
 }),appliedSilver)

 // Applied bold rounded-tip white-gold baton hour indices (double at 12, color-matched date + short stub at 3)
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i===3){
   // Short white-gold baton stub right outside the 3 o'clock date window
   box(holder,MAT.steelHand,0,R*.897,.18,R*.066,R*.085,.34,.12)
   box(holder,MAT.lumeGreen,0,R*.897,.35,R*.034,R*.055,.05,.03)
   continue
  }
  const len=i===6?R*.262:R*.268, w=R*.066
  const rMid=R*.803
  if(i===0){
   for(const sx of [-1,1]){
    box(holder,MAT.steelHand,sx*R*.048,rMid,.18,w,len*1.06,.34,.14)
    box(holder,MAT.lumeGreen,sx*R*.048,rMid,.35,w*.54,len*.82,.05,.05)
   }
  }else{
   box(holder,MAT.steelHand,0,rMid,.18,w,len,.34,.14)
   box(holder,MAT.lumeGreen,0,rMid,.35,w*.54,len*.78,.05,.05)
  }
 }

 // 3 o'clock charcoal date window with metallic frame
 box(p,MAT.darkVoid,R*.745,0,.02,R*.185,R*.152,.04,.01)
 put(p,new T.PlaneGeometry(R*.175,R*.142),roDateMat,R*.745,0,.05)

 // Bold rounded-tip Royal Oak baton hands (~10:10)
 const hour=groupAt(p,0,0,.72,55*pi/180)
 box(hour,MAT.steelHand,0,R*.24,.08,R*.076,R*.56,.16,.12)
 box(hour,MAT.lumeGreen,0,R*.28,.165,R*.038,R*.40,.04,.04)

 const minute=groupAt(p,0,0,1.12,-49*pi/180)
 box(minute,MAT.steelHand,0,R*.39,.08,R*.060,R*.88,.15,.10)
 box(minute,MAT.lumeGreen,0,R*.43,.16,R*.030,R*.66,.04,.03)

 const seconds=groupAt(p,0,0,1.52,2.45)
 seconds.name='seconds-hand'
 seconds.userData.baseAngle=seconds.rotation.z
 box(seconds,MAT.steelHand,0,R*.32,.05,R*.014,R*1.08,.08,.015)
 coin(p,MAT.steelHand,R*.060,.46,1.18)
 coin(p,MAT.steelHand,R*.030,1.64,.07)

 put(p,new T.CircleGeometry(R*1.01,256),MAT.crystal,0,0,2.10).renderOrder=1

 // Royal Oak tightly interlocked tapering bracelet with twin polished connector plots
 fitBand(root,a,b,(band,a,b)=>royalOakLinks(band,a,b,{y:halfL,z:spec.thickness-3.78,slope:.33,width:spec.strapStartW,claspWidth:spec.strapEndW,pitch:4.3}))

 return root
}
