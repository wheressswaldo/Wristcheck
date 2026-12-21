import * as T from 'three'
import {MAT,tau,canvasTex,put,groupAt,box,coin,polar,slab,wristCurve,sharedStd} from './watch-kit.ts'

const {sin,cos,PI:pi,min,atan2}=Math

export interface SantosSpec {
 variant: 'medium'|'large'
 width: number
 lugToLug: number
 thickness: number
 dialSize: number
 lugW: number
 claspW: number
 hasDate: boolean
}

// Official Cartier Santos de Cartier Medium (WSSA0029, 35.1x41.9x8.83mm, no date)
// & Large (WSSA0018, 39.8x47.5x9.38mm, 6h date)
export const SANTOS_SPECS:Record<'medium'|'large',SantosSpec>={
 medium:{variant:'medium',width:35.1,lugToLug:41.9,thickness:7.6,dialSize:22.4,lugW:19.0,claspW:16.0,hasDate:false},
 large:{variant:'large',width:39.8,lugToLug:47.5,thickness:8.1,dialSize:25.6,lugW:21.0,claspW:18.0,hasDate:true}
}

// Build a smooth rounded-rectangle (squircle) 2D shape centered at (0,0)
function roundedRectShape(w:number,h:number,r:number){
 const hw=w/2, hh=h/2, cr=min(r,hw,hh)
 const s=new T.Shape()
 s.moveTo(-hw+cr,-hh)
 s.lineTo(hw-cr,-hh); s.quadraticCurveTo(hw,-hh,hw,-hh+cr)
 s.lineTo(hw,hh-cr);  s.quadraticCurveTo(hw,hh,hw-cr,hh)
 s.lineTo(-hw+cr,hh); s.quadraticCurveTo(-hw,hh,-hw,hh-cr)
 s.lineTo(-hw,-hh+cr);s.quadraticCurveTo(-hw,-hh,-hw+cr,-hh)
 return s
}

// Authentic Cartier Santos sculpted S-curved case outline (measured directly from official WSSA0029 photo):
// Rounded-square flanks sweeping smoothly via an S-curve into graceful rounded lugs flanking the bracelet.
function santosCaseShape(spec:SantosSpec){
 const hw=spec.width/2
 const hl=spec.lugToLug/2
 const lugOut=spec.lugW/2+2.35 // slim sculpted lug ear outside the bracelet
 const s=new T.Shape()
 // Trace clockwise starting at top-left lug inner corner
 s.moveTo(-spec.lugW/2,hl)
 s.lineTo(spec.lugW/2,hl)
 // Top-right rounded lug tip -> S-curve out to right flank
 s.lineTo(lugOut-1.1,hl)
 s.quadraticCurveTo(lugOut+.2,hl,lugOut+.6,hl-1.8)
 s.bezierCurveTo(lugOut+1.1,hl-4.8,hw,hl-5.8,hw,hl-10.2)
 // Straight-ish right flank down to bottom S-curve
 s.lineTo(hw,-(hl-10.2))
 s.bezierCurveTo(hw,-(hl-5.8),lugOut+1.1,-(hl-4.8),lugOut+.6,-(hl-1.8))
 s.quadraticCurveTo(lugOut+.2,-hl,lugOut-1.1,-hl)
 // Bottom flat bracelet edge
 s.lineTo(-lugOut+1.1,-hl)
 s.quadraticCurveTo(-lugOut-.2,-hl,-lugOut-.6,-(hl-1.8))
 s.bezierCurveTo(-lugOut-1.1,-(hl-4.8),-hw,-(hl-5.8),-hw,-(hl-10.2))
 // Left flank back up to top-left lug
 s.lineTo(-hw,hl-10.2)
 s.bezierCurveTo(-hw,hl-5.8,-lugOut-1.1,hl-4.8,-lugOut-.6,hl-1.8)
 s.quadraticCurveTo(-lugOut-.2,hl,-lugOut+1.1,hl)
 s.closePath()
 return s
}

// Iconic modern Santos bezel: smooth rounded square whose top & bottom flare seamlessly into the bracelet gap
function santosBezelShape(spec:SantosSpec){
 const bw=spec.dialSize+6.4
 const hw=bw/2, hh=bw/2
 const lugH=spec.lugToLug/2-3.0
 const lugX=spec.lugW/2+.15
 const cr=5.2
 const s=new T.Shape()
 s.moveTo(-lugX,lugH)
 s.lineTo(lugX,lugH)
 // Smooth sweeping Bezier from bracelet seam into the rounded bezel corner (no inward kink)
 s.bezierCurveTo(lugX+.4,hh+.6,hw-cr*.5,hh,hw,hh-cr)
 s.lineTo(hw,-(hh-cr))
 s.bezierCurveTo(hw,-hh,lugX+.4,-(hh+.6),lugX,-lugH)
 s.lineTo(-lugX,-lugH)
 s.bezierCurveTo(-lugX-.4,-(hh+.6),-hw,-hh,-hw,-(hh-cr))
 s.lineTo(-hw,hh-cr)
 s.bezierCurveTo(-hw,hh,-lugX-.4,hh+.6,-lugX,lugH)
 s.closePath()

 // Rounded-square ("squircle") dial cutout
 const d=spec.dialSize/2, dr=3.4
 const hole=new T.Path()
 hole.moveTo(-d+dr,-d)
 hole.lineTo(d-dr,-d); hole.quadraticCurveTo(d,-d,d,-d+dr)
 hole.lineTo(d,d-dr);  hole.quadraticCurveTo(d,d,d-dr,d)
 hole.lineTo(-d+dr,d); hole.quadraticCurveTo(-d,d,-d,d-dr)
 hole.lineTo(-d,-d+dr);hole.quadraticCurveTo(-d,-d,-d+dr,-d)
 s.holes.push(hole)
 return s
}

const santosDialCache=new Map<string,T.Material>()
function getSantosDial(spec:SantosSpec){
 if(santosDialCache.has(spec.variant))return santosDialCache.get(spec.variant)!
 const S=2048, half=S/2
 const tex=canvasTex(S,S,c=>{
  // Crisp bright silvered-white opaline Cartier dial
  const bg=c.createRadialGradient(S*.46,S*.42,20,half,half,S*.68)
  bg.addColorStop(0,'#fbfbf9'); bg.addColorStop(.7,'#f2f1ed'); bg.addColorStop(1,'#e4e2dc')
  c.fillStyle=bg; c.fillRect(0,0,S,S)

  // Inner square chemin-de-fer (railroad minute track) — tighter & bolder like real Santos!
  const pad=S*.265, rw=S-pad*2, railW=30
  c.strokeStyle='#111214'; c.lineWidth=7
  c.strokeRect(pad,pad,rw,rw)
  c.strokeRect(pad+railW,pad+railW,rw-railW*2,rw-railW*2)
  for(let i=0;i<60;i++){
   const ang=(i/60)*tau-pi/2
   const dx=cos(ang), dy=sin(ang)
   const t1=min(dx?Math.abs((rw/2)/dx):1e9,dy?Math.abs((rw/2)/dy):1e9)
   const t2=min(dx?Math.abs((rw/2-railW)/dx):1e9,dy?Math.abs((rw/2-railW)/dy):1e9)
   c.beginPath(); c.moveTo(half+dx*t2,half+dy*t2); c.lineTo(half+dx*t1,half+dy*t1)
   c.lineWidth=i%5===0?14:6; c.stroke()
  }

  // High-contrast elongated Cartier Roman numerals filling the full outer border (Didone/Bodoni proportions)
  const romans=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI']
  c.fillStyle='#0a0b0d'; c.textAlign='center'; c.textBaseline='middle'
  const numR=S*.392
  for(let i=0;i<12;i++){
   if(i===6&&spec.hasDate)continue
   const ang=(i/12)*tau-pi/2
   const dx=cos(ang), dy=sin(ang)
   const dist=min(dx?numR/Math.abs(dx):1e9,dy?numR/Math.abs(dy):1e9)
   c.save(); c.translate(half+dx*dist,half+dy*dist)
   let rot=ang+pi/2
   if(i>=5&&i<=7) rot+=pi
   c.rotate(rot)
   // Bold high-contrast Times/Didone elongated strokes matching official Cartier Santos numerals
   c.font='700 250px "Times New Roman",Bodoni,Didot,Georgia,serif'
   const squeeze=romans[i].length>=3?.68:.84
   c.scale(squeeze,1.28)
   c.fillText(romans[i],0,0)
   c.restore()
  }

  // 6 o'clock date aperture on Large Santos with crisp fine-stroke Cartier date font
  if(spec.hasDate){
   c.fillStyle='#f7f8fa'; c.fillRect(half-82,S*.765,164,178)
   const dg=c.createLinearGradient(0,S*.765,0,S*.765+42)
   dg.addColorStop(0,'rgba(0,0,0,.32)'); dg.addColorStop(1,'rgba(0,0,0,0)')
   c.fillStyle=dg; c.fillRect(half-82,S*.765,164,42)
   c.strokeStyle='#18191d'; c.lineWidth=7; c.strokeRect(half-82,S*.765,164,178)
   c.fillStyle='#101114'; c.font='500 132px "Times New Roman",Georgia,serif'
   c.save(); c.translate(half,S*.812); c.scale(1.06,1); c.fillText('18',0,0); c.restore()
  }

  // Authentic wide-tracked Cartier wordmark & fine AUTOMATIC inside the railroad track
  c.fillStyle='#0e0f12'
  c.font='700 72px "Times New Roman",Georgia,serif'
  c.save(); c.translate(half,S*.382); c.scale(1.16,.84); c.fillText('C A R T I E R',0,0); c.restore()
  c.font='500 38px Arial,Helvetica,sans-serif'
  c.save(); c.translate(half,S*.618); c.scale(1.05,1); c.fillText('A U T O M A T I C',0,0); c.restore()
  c.font='600 24px Arial,sans-serif'
  c.fillText('SWISS   MADE',half,S*.972)
 })
 const m=sharedStd({map:tex,roughness:.52,metalness:.05,envMapIntensity:.38})
 santosDialCache.set(spec.variant,m)
 return m
}

// Bend a BufferGeometry downward along Y so the Santos case & bezel arch ergonomically around the wrist!
function archAlongY(g:T.BufferGeometry,k:number){
 const pos=g.attributes.position
 for(let i=0;i<pos.count;i++){
  const y=pos.getY(i)
  pos.setZ(i,pos.getZ(i)-k*y*y)
 }
 g.computeVertexNormals()
 return g
}

// Rounded barrel-profile Santos SmartLink bracelet with prominent domed slotted screws!
function buildSantosBracelet(root:T.Group,spec:SantosSpec,a:number,b:number){
 const halfL=spec.lugToLug/2
 const archK=.0032
 const endDrop=archK*halfL*halfL
 for(const sign of [-1,1]){
  const p=groupAt(root); p.rotation.z=sign<0?pi:0
  const startZ=Math.max(1.5,spec.thickness*.46-endDrop)
  const curve=wristCurve(a,b,halfL-2.2,startZ,1.45)
  const len=curve.getLength()
  const at=(s:number)=>curve.getPointAt(T.MathUtils.clamp(s/len,0,1))
  const pitch=4.65
  const n=Math.max(8,Math.round(len/pitch)), step=len/n
  for(let i=0;i<n;i++){
   const from=at(i*step), to=at((i+1)*step)
   const mid=from.clone().lerp(to,.5)
   const h=from.distanceTo(to)
   const taper=min(1,(i*step)/46)
   const w=T.MathUtils.lerp(spec.lugW,spec.claspW,taper)
   const o=groupAt(p,0,mid.y,mid.z)
   o.rotation.x=atan2(to.z-from.z,to.y-from.y)
   // Smoothly rounded cylindrical-top brushed Santos link (catches horizontal highlight!)
   box(o,MAT.steelBrushedH,0,0,0,w,h-.14,2.45,.88)
   // Prominent domed silver screws with crisp angled slots (2 per link)
   if(i<9){
    for(const sx of [-1,1]){
     const scX=sx*(w*.33)
     const screw=put(o,new T.SphereGeometry(.82,20,12),MAT.steelMirror,scX,0,1.02)
     screw.scale.set(1.15,.95,.42)
     const slot=box(o,MAT.darkVoid,scX,0,1.34,1.15,.15,.05,.01)
     slot.rotation.z=(i%3-.8)*.45
    }
   }
  }
 }
}

export function santos(a:number,b:number,variant:'medium'|'large'){
 const spec=SANTOS_SPECS[variant]
 const root=new T.Group()
 const halfW=spec.width/2
 const zTop=spec.thickness
 const dialZ=zTop-1.65

 // 1. Slim arched S-curved brushed Santos case body (gentle crease-free wrist arch)
 const archK=.0032
 const caseShape=santosCaseShape(spec)
 const caseGeo=archAlongY(new T.ExtrudeGeometry(caseShape,{
  depth:dialZ-1.25,
  bevelEnabled:true,
  bevelThickness:.32,
  bevelSize:.38,
  bevelSegments:4,
  curveSegments:32
 }),archK)
 put(root,caseGeo,MAT.steelBrushedV,0,0,.35)
 // Mirror-polished outer chamfer rim following the same wrist arch
 const caseRimGeo=archAlongY(new T.ExtrudeGeometry(caseShape,{
  depth:.20,
  bevelEnabled:true,
  bevelThickness:.18,
  bevelSize:.22,
  bevelSegments:3,
  curveSegments:32
 }),archK)
 put(root,caseRimGeo,MAT.flatMirror,0,0,dialZ-.70)

 // Sculpted tapered crown guards + 7-sided crown with faceted blue spinel
 const guardShape=new T.Shape()
 guardShape.moveTo(halfW-1.2,-6.8); guardShape.quadraticCurveTo(halfW+1.8,-5.2,halfW+1.8,-2.8)
 guardShape.lineTo(halfW+1.8,2.8); guardShape.quadraticCurveTo(halfW+1.8,5.2,halfW-1.2,6.8)
 guardShape.lineTo(halfW-1.2,-6.8)
 put(root,new T.ExtrudeGeometry(guardShape,{depth:dialZ*.62,bevelEnabled:true,bevelThickness:.30,bevelSize:.30,bevelSegments:3}),MAT.steelMirror,0,0,dialZ*.18)

 const crown=groupAt(root,halfW+.7,0,dialZ*.52); crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.1,0],[2.45,.45],[2.45,1.85],[2.0,2.25],[.01,2.35]],7,.22),MAT.steelMirror)
 const cab=put(crown,new T.SphereGeometry(1.25,24,16),MAT.blueCabochon,0,0,2.20)
 cab.scale.set(1,1,.75)

 // 2. Slim swooping mirror-polished Santos bezel (flat top avoids diagonal extrusion creases!)
 const bezShape=santosBezelShape(spec)
 const bezGeo=new T.ExtrudeGeometry(bezShape,{
  depth:.75,
  bevelEnabled:true,
  bevelThickness:.22,
  bevelSize:.26,
  bevelSegments:4,
  curveSegments:32
 })
 put(root,bezGeo,MAT.flatMirror,0,0,dialZ+.12)

 // 8 prominent circular domed screws on the bezel
 const screwOff=spec.dialSize/2+1.82
 const screwSpan=spec.dialSize*.27
 const screwCoords:[number,number][]=[
  [-screwSpan,screwOff],[screwSpan,screwOff],[-screwSpan,-screwOff],[screwSpan,-screwOff],
  [screwOff,screwSpan],[screwOff,-screwSpan],[-screwOff,screwSpan],[-screwOff,-screwSpan]
 ]
 for(let i=0;i<screwCoords.length;i++){
  const [sx,sy]=screwCoords[i]
  const sz=zTop-.38
  const sc=put(root,new T.SphereGeometry(.86,20,12),MAT.steelMirror,sx,sy,sz)
  sc.scale.set(1,1,.42)
  const slot=box(root,MAT.darkVoid,sx,sy,sz+.34,1.12,.14,.05,.01)
  slot.rotation.z=(i%4-1.5)*.55
 }

 // 3. Squircle opaline dial + heat-blued sword hands + slim blued seconds + curved sapphire
 const dGroup=groupAt(root,0,0,dialZ)
 put(dGroup,new T.PlaneGeometry(spec.dialSize+1.2,spec.dialSize+1.2),getSantosDial(spec)).receiveShadow=true

 const hLen=spec.dialSize*.28
 const hour=groupAt(dGroup,0,0,.48,58*pi/180)
 slab(hour,[[-.26,-.5],[-.58,hLen*.42],[0,hLen],[.58,hLen*.42],[.26,-.5]],MAT.bluedSteel,0,.11,.025)

 const mLen=spec.dialSize*.43
 const minute=groupAt(dGroup,0,0,.78,-56*pi/180)
 slab(minute,[[-.22,-.6],[-.46,mLen*.45],[0,mLen],[.46,mLen*.45],[.22,-.6]],MAT.bluedSteel,0,.11,.025)

 const seconds=groupAt(dGroup,0,0,1.08,2.85)
 box(seconds,MAT.bluedSteel,0,spec.dialSize*.14,.04,.16,spec.dialSize*.58,.07,.015)
 coin(dGroup,MAT.bluedSteel,.68,.44,.78)

 const crysShape=roundedRectShape(spec.dialSize+.2,spec.dialSize+.2,3.4)
 put(dGroup,new T.ShapeGeometry(crysShape,24),MAT.crystal,0,0,1.58).renderOrder=1

 // 4. Rounded barrel-link SmartLink bracelet with prominent screws
 buildSantosBracelet(root,spec,a,b)

 return root
}
