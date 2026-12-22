import {signature,inscription} from './dial-print.ts'
import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js'
import * as T from 'three'
import {MAT,braceletLink,cartierRomans,canvasTex,grid,put,groupAt,box,coin,polar,slab,wristCurve,sharedStd} from './watch-kit.ts'

const {PI:pi,min,atan2}=Math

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
 medium:{variant:'medium',width:35.1,lugToLug:41.9,thickness:8.83,dialSize:25.0,lugW:18.5,claspW:16.0,hasDate:false},
 large:{variant:'large',width:39.8,lugToLug:47.5,thickness:9.38,dialSize:28.3,lugW:21.0,claspW:18.0,hasDate:true}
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

// The polished bezel ends at the inboard edge of the first screwed link.
const archK=.0033
const bezelEnd=(spec:SantosSpec)=>spec.width*.485

function santosCaseShape(spec:SantosSpec){
 const hw=spec.width/2-.78
 const hl=spec.lugToLug/2-.78
 const slot=spec.lugW/2+.83
 const seat=bezelEnd(spec)-.55
 const lugOut=slot+1.44
 const s=new T.Shape()
 s.moveTo(-slot,hl)
 s.lineTo(-slot,seat)
 s.lineTo(slot,seat)
 s.lineTo(slot,hl)
 // Top-right rounded lug tip -> S-curve out to right flank
 s.lineTo(lugOut-.65,hl)
 s.quadraticCurveTo(lugOut+.2,hl,lugOut+.6,hl-1.8)
 s.bezierCurveTo(lugOut+1.1,hl-4.8,hw,hl-5.8,hw,hl-10.2)
 // Straight-ish right flank down to bottom S-curve
 s.lineTo(hw,-(hl-10.2))
 s.bezierCurveTo(hw,-(hl-5.8),lugOut+1.1,-(hl-4.8),lugOut+.6,-(hl-1.8))
 s.quadraticCurveTo(lugOut+.2,-hl,lugOut-.65,-hl)
 // The link sits between two lug ears at both ends.
 s.lineTo(slot,-hl)
 s.lineTo(slot,-seat)
 s.lineTo(-slot,-seat)
 s.lineTo(-slot,-hl)
 s.lineTo(-lugOut+.65,-hl)
 s.quadraticCurveTo(-lugOut-.2,-hl,-lugOut-.6,-(hl-1.8))
 s.bezierCurveTo(-lugOut-1.1,-(hl-4.8),-hw,-(hl-5.8),-hw,-(hl-10.2))
 // Left flank back up to top-left lug
 s.lineTo(-hw,hl-10.2)
 s.bezierCurveTo(-hw,hl-5.8,-lugOut-1.1,hl-4.8,-lugOut-.6,hl-1.8)
 s.quadraticCurveTo(-lugOut-.2,hl,-lugOut+.65,hl)
 s.closePath()
 return s
}

// Iconic modern Santos bezel: smooth rounded square whose top & bottom flare seamlessly into the bracelet gap
function santosBezelShape(spec:SantosSpec){
 const bw=spec.width*.847
 const hw=bw/2, hh=bw/2
 const lugH=bezelEnd(spec)-.47
 const lugX=spec.lugW/2-.35
 const cr=5.2
 const s=new T.Shape()
 s.moveTo(-lugX,lugH)
 s.lineTo(lugX,lugH)
 // Smooth sweeping Bezier from bracelet seam into the rounded bezel corner (no inward kink)
 s.bezierCurveTo(lugX+.65,hh+.12,hw,hh,hw,hh-cr)
 s.lineTo(hw,-(hh-cr))
 s.bezierCurveTo(hw,-hh,lugX+.65,-(hh+.12),lugX,-lugH)
 s.lineTo(-lugX,-lugH)
 s.bezierCurveTo(-lugX-.65,-(hh+.12),-hw,-hh,-hw,-(hh-cr))
 s.lineTo(-hw,hh-cr)
 s.bezierCurveTo(-hw,hh,-lugX-.65,hh+.12,-lugX,lugH)
 s.closePath()

 // Rounded-square ("squircle") dial cutout
 const d=spec.dialSize/2+.17, dr=3.7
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
  // Silvered opaline. The crystal seat casts its own shadow at the edge.
  const bg=c.createRadialGradient(S*.46,S*.42,20,half,half,S*.68)
  bg.addColorStop(0,'#f0f0ef'); bg.addColorStop(.7,'#e6e6e4'); bg.addColorStop(1,'#d3d4d2')
  c.fillStyle=bg; c.fillRect(0,0,S,S)

  // Measure the railway against the visible aperture, allowing for the seat
  // which masks about 3% of the texture. Fifteen divisions cross each side.
  const outer=S*.30, inner=S*.273
  c.save()
  c.translate(half,half)
  c.strokeStyle='#29282a'
  for(const r of [outer,inner]){
   c.lineWidth=S*.002
   c.beginPath(); c.roundRect(-r,-r,2*r,2*r,S*.023); c.stroke()
  }
  for(let side=0;side<4;side++){
   for(let i=-7;i<=7;i++){
    const slope=Math.tan(i*pi/30)
    // Clip both ends parallel to the rails, including the broad diagonal marks.
    const halfTick=S*(i%5===0?.01:.0013)
    c.fillStyle=c.strokeStyle
    c.beginPath()
    c.moveTo(outer*slope-halfTick,-outer)
    c.lineTo(outer*slope+halfTick,-outer)
    c.lineTo(inner*slope+halfTick,-inner)
    c.lineTo(inner*slope-halfTick,-inner)
    c.fill()
   }
   c.rotate(pi/2)
  }
  c.restore()

  cartierRomans(c,S,S,true,spec.hasDate)
  // The Cartier micro-signature forms the hairline of VII. Follow the
  // sheared V from its inner point towards the edge of the dial.
  c.save()
  c.translate(S*.302,S*.884)
  c.rotate(-.844)
  c.fillStyle=bg
  c.fillRect(-S*.046,-S*.0055,S*.092,S*.011)
  c.fillStyle='#18191c'
  signature(c,'CARTIER',0,0,S*.09,S*.010,5)
  c.restore()

  // The Large replaces VI with an outlined frame, sloped bevel and date disc.
  if(spec.hasDate){
   c.save()
   c.translate(half,S*.885)
   const w=S*.102,h=S*.132
   c.beginPath(); c.roundRect(-w/2,-h/2,w,h,S*.009)
   c.fillStyle='#eceae6'; c.fill()
   c.lineWidth=S*.0025; c.strokeStyle='#242426'; c.stroke()
   const bevel=c.createLinearGradient(-w/2,h/2,w/2,-h/2)
   bevel.addColorStop(0,'#ffffff'); bevel.addColorStop(1,'#878581')
   c.fillStyle=bevel; c.fillRect(-w*.432,-h*.442,w*.864,h*.884)
   const shade=c.createRadialGradient(-w*.22,h*.22,0,-w*.22,h*.22,h*.78)
   shade.addColorStop(0,'#f0f0ee'); shade.addColorStop(.78,'#cdcdcb'); shade.addColorStop(1,'#858581')
   c.fillStyle=shade; c.fillRect(-w*.36,-h*.385,w*.72,h*.77)
   c.fillStyle='#101114'
   inscription(c,'18',0,S*.053,S*.057,12)
   c.restore()
  }
  c.fillStyle='#141519'
  signature(c,'CARTIER',half,S*.316,S*.269,S*.033,4)
  inscription(c,'AUTOMATIC',S*.695,S*.226,S*.021,12,half)
  if(spec.hasDate){
   inscription(c,'SWISS',S*.954,S*.065,S*.009,13,S*.397)
   inscription(c,'MADE',S*.954,S*.060,S*.009,13,S*.603)
  }else inscription(c,'SWISS MADE',S*.957,S*.139,S*.010,14,half)
 })
 const m=sharedStd({map:tex,roughness:.52,metalness:.05,envMapIntensity:.38})
 santosDialCache.set(spec.variant,m)
 return m
}

// Bend a BufferGeometry downward along Y so the Santos case & bezel arch ergonomically around the wrist!
function archAlongY(g:T.BufferGeometry,k:number){
 // Long triangles across the face would bend into diagonal facets.
 g=new TessellateModifier(2.4,12).modify(g)
 const {position:pos,normal}=g.attributes
 const n=new T.Vector3()
 for(let i=0;i<pos.count;i++){
  const y=pos.getY(i)
  pos.setZ(i,pos.getZ(i)-k*y*y)
  n.fromBufferAttribute(normal,i)
  n.y+=2*k*y*n.z
  n.normalize()
  normal.setXYZ(i,n.x,n.y,n.z)
 }
 return g
}

// Crown each link across its pitch so the brushing rolls through the light.
function linkBody(link:T.Group,w:number,h:number,depth:number){
 braceletLink(link,MAT.steelBrushedH,w,h,depth,.66,.48)
}

function braceletScrews(link:T.Group,w:number,top:number,index:number){
 top-=.18*.69**2 // crown drop at the screw centres
 for(const side of [-1,1]){
  const x=side*w*.345
  coin(link,MAT.darkVoid,1.08,top-.06,.08,x)
  coin(link,MAT.flatMirror,1.01,top+.02,.065,x)
  box(link,MAT.darkVoid,x,0,top+.09,1.87,.17,.03,.01).rotation.z=(index%3-.8)*.58
 }
}

function buildSantosBracelet(root:T.Group,spec:SantosSpec,a:number,b:number){
 const halfL=spec.lugToLug/2
 const seam=bezelEnd(spec)
 const linkTop=(y:number)=>spec.thickness-archK*y*y-.31
 for(const sign of [-1,1]){
  const p=groupAt(root); p.rotation.z=sign<0?pi:0
  const midY=(seam+halfL)/2
  const first=groupAt(p,0,midY,linkTop(midY)-2.35)
  first.rotation.x=-Math.atan(2*archK*midY)
  linkBody(first,spec.lugW,halfL-seam-.08,4.7)
  braceletScrews(first,spec.lugW,2.35,0)

  const curve=wristCurve(a,b,halfL-.28,linkTop(halfL)-1.58,1.45)
  const len=curve.getLength()
  const at=(s:number)=>curve.getPointAt(T.MathUtils.clamp(s/len,0,1))
  const pitch=spec.width*.13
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
   linkBody(o,w,h-.10,2.45)
   if(i<9)braceletScrews(o,w,1.225,i+1)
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
 const caseShape=santosCaseShape(spec)
 // The flat back bears on the wrist. Leave clearance for the curved ends.
 box(root,MAT.steelBrushedV,0,0,1.27,spec.width-4,spec.width-4,2.54,1.2)
 const caseGeo=archAlongY(new T.ExtrudeGeometry(caseShape,{
  depth:dialZ-2.65,
  bevelEnabled:true,
  bevelThickness:.52,
  bevelSize:.78,
  bevelSegments:4,
  curveSegments:32
 }),archK)
 put(root,caseGeo,MAT.steelMirror,0,0,2.35)
 // Brushed shoulder above the polished edge
 const caseRimGeo=archAlongY(new T.ExtrudeGeometry(caseShape,{
  depth:.33,
  bevelEnabled:true,
  bevelThickness:.18,
  bevelSize:.23,
  bevelSegments:3,
  curveSegments:32
 }),archK)
 put(root,caseRimGeo,MAT.steelBrushedV,0,0,dialZ-.16)

 // Sculpted tapered crown guards + 7-sided crown with faceted blue spinel
 const guardShape=new T.Shape()
 guardShape.moveTo(halfW-1.2,-6.8); guardShape.quadraticCurveTo(halfW+1.8,-5.2,halfW+1.8,-2.8)
 guardShape.quadraticCurveTo(halfW-.55,0,halfW+1.8,2.8); guardShape.quadraticCurveTo(halfW+1.8,5.2,halfW-1.2,6.8)
 guardShape.lineTo(halfW-1.2,-6.8)
 put(root,new T.ExtrudeGeometry(guardShape,{depth:dialZ*.62,bevelEnabled:true,bevelThickness:.30,bevelSize:.30,bevelSegments:3}),MAT.steelMirror,0,0,dialZ*.18)

 const crown=groupAt(root,halfW+1.15,0,dialZ*.52); crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.1,0],[2.45,.45],[2.45,1.85],[2.0,2.25],[.01,2.35]],7,.22),MAT.steelMirror)
 const cab=put(crown,new T.SphereGeometry(1.25,24,16),MAT.blueCabochon,0,0,2.20)
 cab.scale.set(1,1,.75)

 // A narrow shadow reveal separates the polished bezel and brushed shoulder.
 const bezShape=santosBezelShape(spec)
 const reveal=archAlongY(new T.ExtrudeGeometry(bezShape,{
  depth:.085,bevelThickness:.035,bevelSize:.61,bevelSegments:2,curveSegments:24
 }),archK)
 put(root,reveal,MAT.darkPvd,0,0,dialZ+.33)
 const bezGeo=archAlongY(new T.ExtrudeGeometry(bezShape,{
  depth:.82,
  bevelEnabled:true,
  bevelThickness:.32,
  bevelSize:.47,
  bevelSegments:4,
  curveSegments:32
 }),archK)
 put(root,bezGeo,MAT.cartierPolish,0,0,dialZ+.44)

 // 8 prominent circular domed screws on the bezel
 const screwOff=spec.width*.401
 const endScrew=spec.width*.430
 const screwSpan=spec.width*.20
 const screwCoords:[number,number][]=[
  [-screwSpan,endScrew],[screwSpan,endScrew],[-screwSpan,-endScrew],[screwSpan,-endScrew],
  [screwOff,screwSpan],[screwOff,-screwSpan],[-screwOff,screwSpan],[-screwOff,-screwSpan]
 ]
 for(let i=0;i<screwCoords.length;i++){
  const [sx,sy]=screwCoords[i]
  const sz=zTop-.07-archK*sy*sy
  const head=groupAt(root,sx,sy,sz)
  head.rotation.x=-Math.atan(2*archK*sy)
  coin(head,MAT.darkVoid,.87,-.09,.115)
  put(head,polar([[.82,.02],[.79,.065],[.71,.10],[0,.105]]),MAT.flatMirror)
  const slot=box(head,MAT.darkVoid,0,0,.11,1.52,.17,.025,.01)
  slot.rotation.z=(i%4-1.5)*.55
 }

 // 3. Squircle opaline dial + heat-blued sword hands + slim blued seconds + curved sapphire
 const dGroup=groupAt(root,0,0,dialZ)
 put(dGroup,new T.PlaneGeometry(spec.dialSize-1.35,spec.dialSize-1.35),getSantosDial(spec),0,0,.40).receiveShadow=true

 const hLen=spec.dialSize*.262
 const hour=groupAt(dGroup,0,0,.48,58*pi/180)
 slab(hour,[[-.26,-.5],[-.52,hLen*.30],[-.34,hLen*.86],[0,hLen],[.34,hLen*.86],[.52,hLen*.30],[.26,-.5]],MAT.bluedHand,0,.11,.025)

 const mLen=spec.dialSize*.396
 const minute=groupAt(dGroup,0,0,.78,-56*pi/180)
 slab(minute,[[-.22,-.6],[-.41,mLen*.28],[-.29,mLen*.90],[0,mLen],[.29,mLen*.90],[.41,mLen*.28],[.22,-.6]],MAT.bluedHand,0,.11,.025)

 const seconds=groupAt(dGroup,0,0,1.08,2.85)
 seconds.name='seconds-hand'
 seconds.userData.baseAngle=seconds.rotation.z
 box(seconds,MAT.bluedHand,0,spec.dialSize*.172,.04,.139,spec.dialSize*.514,.07,.015)
 coin(dGroup,MAT.bluedHand,spec.dialSize*.04,.44,.78)
 coin(dGroup,MAT.flatMirror,.21,1.22,.04)

 // The dial sits below a sloping silver frame and a fine dark crystal seal.
 const d=spec.dialSize/2
 function seat(outer:number,inner:number,high:number,low:number,material:T.Material){
  const contours=[outer,inner].map(r=>roundedRectShape(2*r,2*r,3.65+r-d).getPoints(32))
  const n=contours[0].length-1
  put(dGroup,grid(n,1,(u,v)=>{
   const {x,y}=contours[v][Math.round(u*n)]
   return [x,y,(v?low:high)-.0018*y*y]
  }),material)
 }
 seat(d-.26,d-.41,1.46,1.43,MAT.darkPvd)
 seat(d-.41,d-.94,1.43,1.03,MAT.flatMirror)
 seat(d-.94,d-.99,1.03,.41,MAT.steelMirror)
 const crysShape=roundedRectShape(spec.dialSize-.73,spec.dialSize-.73,3.25)
 put(dGroup,archAlongY(new T.ShapeGeometry(crysShape,24),.0018),MAT.crystal,0,0,1.65).renderOrder=1

 // 4. Rounded barrel-link SmartLink bracelet with prominent screws
 buildSantosBracelet(root,spec,a,b)

 return root
}
