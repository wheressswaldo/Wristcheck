import * as T from 'three'
import {ClaspSpace,middle} from './clasp.ts'
import type {ClaspStyle} from './clasp.ts'
import {Links,caseFrame,linkProfile} from './links.ts'
import type {BandPath,Frame,LinkShape,Vertex} from './links.ts'
import {metal} from './metal.ts'

const {sin,cos,PI:pi,abs,min,max,round}=Math
const {lerp,smoothstep,clamp}=T.MathUtils

// Bracelets are described as data: a path around the wrist and a set of columns.

export interface Column {
 /** Centre and width at the case, in millimetres. */
 x:number
 width:number
 face:T.Material
 edge?:T.Material
 side?:T.Material
 /** Fraction of the pitch by which this column trails the outer links. */
 phase?:number
 lift?:number
 crown?:number
 bevel?:number
 shape?:Partial<LinkShape>
 /** Part of the links only, not of the end link. */
 loose?:boolean
 /** The part of each link's length that this column covers, from the case end. All of it if left out. */
 span?:[number,number]
}

export interface BandSpec extends LinkShape {
 path:BandPath
 pitch:number
 columns:Column[]
 /** Width at the clasp as a fraction of the width at the case. */
 taper:number
 /** Distance over which the taper happens. */
 taperLength?:number
 /** Half of the middle that keeps its width while the rest tapers. */
 core?:number
 gap?:number
 /** Height of the end link where it leaves the case, or false without one. */
 endLink?:EndLink
 clasp:ClaspStyle
 /** Extra parts on each link, such as screws or rivets. */
 detail?:(links:Links,frame:Frame,link:{column:number;index:number;length:number;x:number;width:number})=>void
}
interface EndLink {
 /** Hidden start of the end link, under the bezel. */
 from:number
 /** Top of the end link while it runs between the lugs. */
 top:(y:number)=>number
 /** Y at which it starts to bend down to the first link. */
 bend:number
 thick?:number
 /**
  * For columns that end at the first joint: round their ends off cleanly, and cut the `joint` groove
  * across them in place of the trailing columns.
  */
 trim?:boolean
 /** Crown of the end link's columns, when they are flatter than the links. */
 crown?:number
 /** Half width, when the end link is wider than the first link. */
 half?:number
 /** Y of a joint in the part that runs on over the start of the bracelet. */
 joint?:number
}

/** Build both halves of a bracelet. */
export function buildBracelet(parent:T.Object3D,spec:BandSpec){
 const links=new Links()
 const {path,columns,gap=.07,clasp}=spec
 const usable=path.length-clasp.half
 const count=max(4,round(usable/spec.pitch)),pitch=usable/count
 const taperLength=spec.taperLength??min(48,usable*.85)
 const scale=(s:number)=>lerp(1,spec.taper,smoothstep(s,0,taperLength))
 const outer=max(...columns.map(c=>abs(c.x))),core=spec.core??0
 const solid=max(...columns.map(c=>c.loose?0:abs(c.x)))
 const edge=max(...columns.map(c=>abs(c.x)+c.width/2))
 const across=(x:number,s:number)=>abs(x)<=core?x:Math.sign(x)*(core+(abs(x)-core)*(edge*scale(s)-core)/(edge-core))
 for(const [column,c] of columns.entries()){
  const shape={...spec,...c.shape}
  const phase=c.phase??0,lift=c.lift??0
  const bounds=(s0:number,s1:number)=>({
   left:[across(c.x-c.width/2,s0)+gap/2,across(c.x-c.width/2,s1)+gap/2] as [number,number],
   right:[across(c.x+c.width/2,s0)-gap/2,across(c.x+c.width/2,s1)-gap/2] as [number,number],
   face:c.face,edge:c.edge,side:c.side,bevel:c.bevel,crown:c.crown,
   open:[c.x===-outer,c.x===outer] as [boolean,boolean]
  })
  if(spec.endLink&&!c.loose){
   const at=bounds(0,phase*pitch),{half}=spec.endLink
   if(half&&abs(c.x)>solid-.01){
    if(c.x<0)at.left=[-half,-half]
    else at.right=[half,half]
    at.open=[c.x<0,c.x>0]
   }
   at.crown=spec.endLink.crown??at.crown
   links.bar(caseFrame,endLinkProfile(path,spec.endLink,shape,phase*pitch-gap/2,lift),at)
  }
  for(let i=0;i<count;i++){
   const s0=(i+phase)*pitch,s1=min(s0+pitch,usable)
   // Half a link is left over at the end. A cover hides it, or one whole link
   // bridges the middle of the wrist below.
   if(s1-s0<(clasp.half?.8:pitch*.8))continue
   const [from,to]=c.span??[0,1],a0=s0+(s1-s0)*from,a1=s0+(s1-s0)*to
   const frame=path.frame(a0,a1)
   frame.origin.addScaledVector(frame.up,lift)
   const length=path.at(a0).distanceTo(path.at(a1))-gap
   const at=bounds(a0,a1)
   if(c.span)at.open=[true,true]
   links.bar(frame,linkProfile(length,shape),at)
   spec.detail?.(links,frame,{column,index:i,length,x:(at.left[0]+at.right[1])/2,width:at.right[1]-at.left[1]})
  }
 }
 // Folded hinge plates fill the joints, so no skin shows between two links.
 const half=edge-.5
 const plate=metal('steel','frosted')
 for(let i=0;i<count*2;i++){
  const s0=i*pitch/2,s1=s0+pitch/2,frame=path.frame(s0,s1)
  frame.origin.addScaledVector(frame.up,-spec.thick*.18)
  const y=frame.origin.distanceTo(path.at(s0))+.05,z=spec.thick*.2
  links.bar(frame,[{y:-y,z:-z,t:0},{y:-y,z,t:0},{y,z,t:1},{y,z:-z,t:1}].map(p=>({...p,occlusion:.86})),{
   left:[-half*scale(s0),-half*scale(s1)],right:[half*scale(s0),half*scale(s1)],face:plate,bevel:.02
  })
 }
 addHalves(parent,links,path)
 const space=new ClaspSpace(path,(half+.5)*2*spec.taper,spec.thick/2,-spec.thick/2)
 parent.add(space.group)
 if(!clasp.half)middle(space,'clasp-cover',0,(piece,frame)=>{
  for(const c of columns)if(c.phase){
   const left=across(c.x-c.width/2,usable)+gap/2,right=across(c.x+c.width/2,usable)-gap/2
   const lifted={...frame,origin:frame.origin.clone().addScaledVector(frame.up,c.lift??0)}
   piece.links.bar(lifted,linkProfile(pitch-gap,{...spec,...c.shape}),{...c,left:[left,left],right:[right,right],open:[false,false]})
  }
 })
 clasp.build(space)
}

// Both halves are the same part, turned around. Each is a group of its own.
function addHalves(parent:T.Object3D,links:Links,path:BandPath){
 for(const half of [12,6]){
  const side=new T.Group()
  side.name='band-'+half
  side.userData.path=path
  side.rotation.z=half===6?pi:0
  links.build(side)
  parent.add(side)
 }
}

interface PlateSpec {
 /** Runs along the top of the bracelet. */
 path:BandPath
 /** Length of the first link, when it differs. */
 first?:number
 pitch:number
 /** Fewest plates after the first, six unless the links are long. */
 least?:number
 thick:number
 width:number
 claspWidth:number
 taperLength?:number
 /** Length over which the band narrows evenly from the case, in place of the eased taper. */
 evenTaper?:number
 clasp:ClaspStyle
 plate:(links:Links,frame:Frame,plate:Plate)=>void
}
interface Plate {
 index:number
 /** The last plate before the clasp. */
 last:boolean
 length:number
 /** Width at either end. */
 start:number
 end:number
}
/** Build a bracelet whose links span its full width. */
export function buildPlates(parent:T.Object3D,spec:PlateSpec){
 const links=new Links()
 const {path,thick,pitch:ideal,first=ideal}=spec
 const usable=path.length-spec.clasp.half
 const count=max(spec.least??6,round((usable-first)/ideal)),pitch=(usable-first)/count
 const share=(s:number)=>spec.evenTaper?1-max(0,1-s/spec.evenTaper)**1.3:smoothstep(s,0,spec.taperLength??52)
 const width=(s:number)=>lerp(spec.width,spec.claspWidth,share(s))
 for(let index=0;index<=count;index++){
  const s0=index?first+(index-1)*pitch:0,s1=first+index*pitch
  const frame=path.frame(s0,s1)
  frame.origin.addScaledVector(frame.up,-thick/2)
  spec.plate(links,frame,{index,last:index===count,length:path.at(s0).distanceTo(path.at(s1)),start:width(s0),end:width(s1)})
 }
 addHalves(parent,links,path)
 const space=new ClaspSpace(path,spec.claspWidth,0,-thick)
 parent.add(space.group)
 spec.clasp.build(space)
}

// The solid end link leaves the lugs level with their tops, then bends down to
// the first joint. Trailing columns run on over the start of the bracelet.
function endLinkProfile(path:BandPath,end:EndLink,shape:LinkShape,reach:number,lift:number):Vertex[]{
 const half=shape.thick/2+lift,top:Vertex[]=[],bottom:Vertex[]=[]
 const start=path.above(0,half)
 const y0=end.bend,z0=end.top(y0),slope0=(end.top(y0+.05)-end.top(y0-.05))/.1
 const slope1=start.slope.z/max(.25,start.slope.y),run=start.y-y0
 for(let i=0;i<=6;i++){
  const y=lerp(end.from,y0,i/6)
  top.push({y,z:end.top(y)+lift})
 }
 for(let i=1;i<=16;i++){
  // Cubic Hermite from the lug line to the first link.
  const u=i/16,u2=u*u,u3=u2*u
  top.push({y:y0+run*u,z:(2*u3-3*u2+1)*(z0+lift)+(u3-2*u2+u)*run*slope0+(3*u2-2*u3)*start.z+(u3-u2)*run*clamp(slope1,-1.5,0)})
 }
 for(let s=.6;s<reach-shape.roll*.4;s+=.6)top.push(path.above(s,half))
 const {joint}=end
 if(joint&&(end.trim?reach<=0:reach>0)){
  const i=top.findIndex(p=>p.y>joint),a=top[i-1],b=top[i]
  const z=(y:number)=>lerp(a.z,b.z,(y-a.y)/(b.y-a.y))
  top.splice(i,0,...[[-.2,0],[-.09,.12],[-.05,.5],[.05,.5],[.09,.12],[.2,0]].map(([dy,deep])=>({y:joint+dy,z:z(joint+dy)-deep,occlusion:deep*1.6})))
 }
 const s=max(0,reach),r=min(shape.roll,.8)
 // A rounding that starts before the first joint runs straight on back from it.
 const back=(at:number,height:number)=>{
  const p=path.above(at,height),on=end.trim?min(0,at):0
  return {y:p.y+p.slope.y*on,z:p.z+p.slope.z*on}
 }
 if(end.trim){
  const first=back(s-r*.5,half).y
  while(top.at(-1)!.y>first-.05)top.pop()
 }
 for(let i=1;i<=6;i++){
  const a=i/6*pi/2,p=back(s-r*.5+r*.5*sin(a),half-r*(1-cos(a)))
  top.push({y:p.y,z:p.z,occlusion:.75*i/6})
 }
 const low=path.above(s,-shape.thick/2)
 bottom.push({y:low.y,z:low.z,occlusion:.85})
 const inner=path.above(0,-shape.thick/2)
 if(reach>.8)bottom.push({y:inner.y,z:inner.z,occlusion:.85})
 bottom.push({y:end.from,z:min(end.top(end.from)-(end.thick??3),inner.z+2),occlusion:.85})
 return [...top.map(p=>({...p,t:0})),...bottom.map(p=>({...p,t:0}))]
}
