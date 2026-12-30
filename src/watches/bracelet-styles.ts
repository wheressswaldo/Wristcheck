import * as T from 'three'
import {buildBracelet,buildPlates} from './bracelet.ts'
import type {Column} from './bracelet.ts'
import {apMark,butterfly,cartierMark,citizenClasp,crownclasp,evolutionClasp,grandSeikoClasp,base,foldTwice,middle,moonwatchClasp,planetOceanClasp,seamasterClasp,seikoClasp,tudorClasp} from './clasp.ts'
import type {ClaspStyle} from './clasp.ts'
import {BandPath,linkProfile} from './links.ts'
import type {Frame,Links} from './links.ts'
import {MAT} from './materials.ts'
import {metal} from './metal.ts'
import type {Alloy} from './metal.ts'
import {integratedCurve,wristCurve} from './wrist.ts'

const {abs,min,max}=Math

export interface Fit {
 /** Height of the lugs along Y. The end link follows it. */
 top:(y:number)=>number
 /** Where the first joint sits. */
 startY:number
 startZ:number
 width:number
 claspWidth:number
 /** Hidden start of the end link, below the bezel. */
 from?:number
 bend?:number
 alloy?:Alloy
 centre?:Alloy
}
const path=(a:number,b:number,fit:Fit,thick:number)=>new BandPath(wristCurve(a,b,fit.startY,fit.startZ,thick/2+.3))
const endLink=({top,startY,from=13,bend=startY-6}:Fit)=>({from,top:(y:number)=>top(y)-.14,bend})

/** Lay columns out side by side from their shares of the total width. */
function columns(width:number,shares:number[],style:(row:number)=>Omit<Column,'x'|'width'>):Column[]{
 const total=shares.reduce((sum,share)=>sum+share,0),middle=(shares.length-1)/2
 let x=-width/2
 return shares.map((share,i)=>{
  const w=width*share/total
  x+=w
  return {x:x-w/2,width:w,...style(i-middle)}
 })
}

/** Three flat links whose tops arch along the bracelet. The centre row trails by `phase` of a link. */
export function oyster(root:T.Object3D,a:number,b:number,fit:Fit,clasp:ClaspStyle,polishedCentre=false,{pitch=6.3,phase=.5,centreShare=.424}={}){
 const {alloy='steel',centre=alloy}=fit
 const satin=metal(alloy,'satin'),polish=metal(alloy,'polish')
 buildBracelet(root,{
  path:path(a,b,fit,3.3),pitch,thick:3.3,arch:.38,roll:.7,taper:fit.claspWidth/fit.width,
  columns:columns(fit.width,[(1-centreShare)/2,centreShare,(1-centreShare)/2],row=>row
   ? {face:satin,edge:polish,side:polish}
   : {face:metal(centre,polishedCentre?'polish':'satin'),edge:metal(centre,'polish'),phase,lift:.06}),
  endLink:endLink(fit),
  clasp
 })
}

/** Seiko 5 Sports: long brushed links with a broad middle. The end link closes in a plain line before the first one. */
export function seikoThree(root:T.Object3D,a:number,b:number,fit:Fit){
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 buildBracelet(root,{
  path:path(a,b,fit,3.1),pitch:9.3,thick:3.1,arch:.3,roll:.75,taper:fit.claspWidth/fit.width,
  columns:columns(fit.width,[.242,.516,.242],row=>row
   ? {face:satin,edge:polish,side:polish,bevel:.14}
   : {face:satin,edge:polish,phase:.5,lift:.05,bevel:.14}),
  endLink:{...endLink(fit),joint:fit.startY+.35},clasp:seikoClasp
 })
}

/** Five rows. Brushed half-round outer links and three small polished beads, laid like bricks. */
export function jubilee(root:T.Object3D,a:number,b:number,fit:Fit,clasp:ClaspStyle,
 {shares=[.276,.149,.15,.149,.276],thick=2.9,joint,...size}:{shares?:number[];thick?:number;pitch?:number;arch?:number;core?:number;joint?:number}={}){
 // The two outer beads of the end link can have a joint of their own at `joint`.
 const satin=metal(fit.alloy??'steel','satin'),polish=metal(fit.alloy??'steel','polish')
 buildBracelet(root,{
  path:path(a,b,fit,thick),pitch:3.55,thick,arch:.34,roll:1.05,gap:.06,taper:fit.claspWidth/fit.width,...size,
  columns:columns(fit.width,shares,row=>Math.abs(row)===2
   ? {face:satin,edge:polish,side:polish,bevel:.2}
   : {face:polish,phase:row?.5:0,lift:.1,crown:.1,bevel:.22}),
  endLink:{...endLink(fit),joint},clasp
 })
}

/** Three rows of semi-circular links with polished centres and a hidden clasp. */
export function president(root:T.Object3D,a:number,b:number,fit:Fit){
 const satin=metal(fit.alloy??'yellowGold','satin'),polish=metal(fit.alloy??'yellowGold','polish')
 buildBracelet(root,{
  path:path(a,b,fit,3.1),pitch:6.1,core:fit.width*.222,thick:3.1,arch:.52,roll:1.25,gap:.06,taper:fit.claspWidth/fit.width,
  columns:columns(fit.width,[.278,.444,.278],row=>row
   ? {face:satin,edge:polish,side:polish,bevel:.2}
   : {face:polish,phase:.5,lift:.08,bevel:.24}),
  endLink:endLink(fit),clasp:crownclasp(fit.alloy??'yellowGold')
 })
}

/**
 * Tudor's take on a fifties folded bracelet. The long middle links keep their
 * width. The outer links end in a stepped flank with two rivet heads each.
 */
export function riveted(root:T.Object3D,a:number,b:number,fit:Fit,clasp=tudorClasp){
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 const rivet=new T.SphereGeometry(.85,18,6,0,Math.PI*2,0,Math.PI/2).rotateX(Math.PI/2).scale(1,1,.45)
 buildBracelet(root,{
  path:path(a,b,fit,3),pitch:9.7,thick:3,arch:.45,roll:.6,taper:fit.claspWidth/fit.width,taperLength:40,core:fit.width*.224,
  columns:columns(fit.width,[.026,.25,.448,.25,.026],row=>!row
   ? {face:satin,side:satin,phase:.33,lift:.12}
   : Math.abs(row)===1?{face:satin,side:satin}:{face:satin,edge:polish,side:satin,lift:-.3,bevel:.16,loose:true}),
  endLink:{...endLink(fit),joint:fit.startY-2,half:fit.width/2+.45},
  clasp,
  detail:(links,frame,{column,x,width,length})=>{
   if(column%4)return
   const side=column?1:-1
   for(const end of [-1,1]){
    const head=rivet.clone().rotateY(side*Math.PI/2).translate(0,end*length*.36,0)
    links.part(frame,head,polish,x+side*(width/2-.03))
   }
  }
 })
}

/** Omega's Moonwatch bracelet. Each centre link is one piece with its two polished bars. */
export function moonwatch(root:T.Object3D,a:number,b:number,fit:Fit,emblem:T.Shape){
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 buildBracelet(root,{
  path:path(a,b,fit,2.9),pitch:4.9,thick:2.9,arch:.4,roll:.95,gap:.06,taper:fit.claspWidth/fit.width,core:fit.width*.214,
  columns:columns(fit.width,[.286,.065,.298,.065,.286],row=>Math.abs(row)===2
   ? {face:satin,edge:polish,side:polish}
   : row
    ? {face:polish,phase:.5,lift:.08,bevel:.16}
    : {face:satin,edge:satin,phase:.5,lift:.05}),
  endLink:{...endLink(fit),joint:fit.startY-1.1},
  clasp:moonwatchClasp(emblem)
 })
}

/** Omega's Diver 300M: broad brushed links, and between them narrower ones with a polished bar along each side. */
export function diver300(root:T.Object3D,a:number,b:number,fit:Fit){
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 const ring=new T.CylinderGeometry(.72,.72,.06,20).rotateZ(Math.PI/2),slot=new T.BoxGeometry(.08,1.2,.2)
 const inner=(row:number):Omit<Column,'x'|'width'>=>row===2
  ? {face:satin,phase:.74,lift:.02,bevel:.1}
  : {face:polish,phase:.74,lift:.08,crown:.04,bevel:.07}
 buildBracelet(root,{
  path:path(a,b,fit,3.1),pitch:7.6,thick:3.1,arch:.3,roll:.75,gap:.07,taper:fit.claspWidth/fit.width,
  columns:columns(fit.width,[3.45,.68,2,.72,6.3,.72,2,.68,3.45],row=>row===0||abs(row)===4
   ? {face:satin,edge:polish,side:satin,bevel:.16}
   : inner(abs(row))),
  endLink:{...endLink(fit),joint:fit.startY},
  clasp:seamasterClasp,
  // A slotted screw in the flank of every outer link.
  detail:(links,frame,{column,x,width,length})=>{
   if(column%8)return
   const side=column?1:-1,at=x+side*(width/2+.03),y=length/2-1.35
   links.part(frame,ring.clone().translate(0,y,0),polish,at)
   links.part(frame,slot.clone().rotateX(.6).translate(0,y,0),MAT.darkVoid,at+side*.03)
  }
 })
}

/** The fourth Planet Ocean: flat three links, brushed outer rows round a broad mirror-polished one, with a screw in each flank. */
export function planetOcean(root:T.Object3D,a:number,b:number,fit:Fit){
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 const ring=new T.CylinderGeometry(.6,.6,.06,20).rotateZ(Math.PI/2),slot=new T.BoxGeometry(.08,1,.18)
 buildBracelet(root,{
  path:path(a,b,fit,3.2),pitch:6.4,thick:3.2,arch:.14,roll:.55,gap:.07,taper:fit.claspWidth/fit.width,
  columns:columns(fit.width,[.262,.476,.262],row=>row
   ? {face:satin,edge:polish,side:satin,bevel:.2}
   : {face:polish,phase:.5,lift:.04,bevel:.1}),
  endLink:{...endLink(fit),joint:fit.startY},
  clasp:planetOceanClasp,
  detail:(links,frame,{column,x,width,length})=>{
   if(column===1)return
   const side=column?1:-1,at=x+side*(width/2+.03),y=length/2-1.2
   links.part(frame,ring.clone().translate(0,y,0),polish,at)
   links.part(frame,slot.clone().rotateX(.6).translate(0,y,0),MAT.darkVoid,at+side*.03)
  }
 })
}

/** Hamilton Jazzmaster: five brushed rows with polished edges. The second and fourth trail by half a link. */
export function jazzmaster(root:T.Object3D,a:number,b:number,fit:Fit,clasp:ClaspStyle){
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 buildBracelet(root,{
  path:path(a,b,fit,3.2),pitch:8.8,thick:3.2,arch:.3,roll:.8,taper:fit.claspWidth/fit.width,
  columns:columns(fit.width,[.205,.19,.21,.19,.205],row=>Math.abs(row)===1
   ? {face:satin,edge:polish,side:polish,phase:.5}
   : {face:satin,edge:polish,side:polish,lift:.08,bevel:.2}),
  endLink:endLink(fit),clasp
 })
}

/** Grand Seiko's titanium five-row bracelet: broad flat links and two mirror strips. */
export function grandSeikoFive(root:T.Object3D,a:number,b:number,fit:Fit,monogram:Parameters<typeof grandSeikoClasp>[0]){
 const satin=metal('titanium','satin'),polish=metal('titanium','polish')
 buildBracelet(root,{
  path:path(a,b,fit,2.8),pitch:8.1,thick:2.8,arch:.34,roll:.85,taper:fit.claspWidth/fit.width,
  columns:columns(fit.width,[.248,.077,.35,.077,.248],row=>Math.abs(row)===2
   ? {face:satin,edge:polish,side:polish,bevel:.2}
   : row
    ? {face:polish,phase:.33,lift:.05,bevel:.14}
    : {face:satin,phase:.33,lift:.05}),
  endLink:endLink(fit),clasp:grandSeikoClasp(monogram)
 })
}

/** Grand Seiko's Evolution 9 bracelet: three brushed rows. A line along each side of the middle row marks its bevels, and it keeps its width. */
export function evolutionNine(root:T.Object3D,a:number,b:number,fit:Fit,half:number,monogram:Parameters<typeof grandSeikoClasp>[0]){
 const satin=metal('steel','satin'),polish=metal('steel','polish'),middle=9.6,side=(fit.width-middle)/2
 buildBracelet(root,{
  path:path(a,b,fit,3),pitch:7.4,thick:3,arch:.32,roll:.75,taper:fit.claspWidth/fit.width,core:middle/2,
  columns:[...columns(fit.width,[side,1.1,middle-2.2,1.1,side],row=>abs(row)===2
   ? {face:satin,edge:polish,side:satin,bevel:.18}
   : {face:satin,edge:satin,phase:.35,lift:.05,bevel:.03}),
   // The floor of the lines between the rows, so that no skin shows through the end link.
   {x:0,width:middle+.3,face:metal('steel','frosted'),phase:.35,lift:-.08}],
  endLink:{...endLink(fit),joint:fit.startY,half},
  clasp:evolutionClasp(monogram,middle-.1)
 })
}

interface IntegratedFit {
 /** Top of the case where the bracelet leaves it. */
 y:number
 z:number
 /** Slope of the case at that point. */
 slope:number
 width:number
 claspWidth:number
 pitch:number
 first?:number
 alloy?:Alloy
}
const shade=(thick:number)=>(z:number)=>T.MathUtils.smoothstep(thick/2-z,.25,thick*.7)*.8

/**
 * Citizen Tsuyosa: half-round links like a President. The polished middle row keeps its width and starts in a
 * notch of the case, `from` the middle of the watch. The brushed outer rows start at the end of the case.
 */
export function halfRound(root:T.Object3D,a:number,b:number,fit:IntegratedFit,middle:number,from:number){
 const thick=3.1,satin=metal('steel','satin'),polish=metal('steel','polish')
 const side=(fit.width-middle)/2,top=(y:number)=>fit.z+(fit.y-y)*fit.slope
 const outer=(s:number):Column=>({x:s*(middle+side)/2,width:side,face:satin,edge:polish,side:polish,bevel:.14,loose:true})
 buildBracelet(root,{
  path:new BandPath(integratedCurve(a,b,fit.y+.06,fit.z-thick/2-.15,thick/2,.55)),
  pitch:fit.pitch,thick,arch:.62,roll:1.75,gap:.06,taper:fit.claspWidth/fit.width,core:middle/2,
  columns:[outer(-1),{x:0,width:middle,face:polish,phase:.5,lift:-.1,bevel:.12},outer(1)],
  endLink:{from,top:y=>top(y)+.06,bend:fit.y-.7},clasp:citizenClasp
 })
}

/**
 * Tissot PRX: one flat plate per link. A wide tongue sits in the notch of the plate before it, and the
 * first one in a notch of the case, `depth` long in plan. Edges toward the case have a wide polished chamfer.
 */
export function interlocking(root:T.Object3D,a:number,b:number,fit:IntegratedFit,tongue:number,depth:number){
 const thick=2.3,alloy=fit.alloy??'steel',bevel=.15,gap=.04
 const satin=metal(alloy,'satin'),polish=metal(alloy,'polish')
 const half=(w:number)=>tongue*.465*(w/fit.width)**.25
 buildPlates(root,{
  ...fit,thick,path:new BandPath(integratedCurve(a,b,fit.y,fit.z,thick,min(.72,fit.slope-.1))),evenTaper:22,
  clasp:butterfly(fit.pitch,alloy),
  plate(links,frame,{index,last,length,start,end}){
   const y=length/2-gap,reach=fit.pitch*.34
   const near=start/2,far=end/2,into=index?reach:depth*Math.hypot(1,fit.slope)-gap
   const inner=(index?half(start):tongue/2)-gap,outer=half(end)
   const outline=[
    [near,-y],[far,y],
    // Notch for the next tongue. The halves meet in a plain line.
    ...last?[]:[[outer,y],[outer,y-reach-gap],[-outer,y-reach-gap],[-outer,y]],
    [-far,y],[-near,-y],[-inner,-y],[-inner,-y-into],[inner,-y-into],[inner,-y]
   ].map(([x,py])=>new T.Vector2(x,py))
   const plate=new T.ExtrudeGeometry(rounded(outline,.25),{
    depth:thick-2*bevel,curveSegments:3,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:1
   }).translate(0,0,bevel-thick/2)
   reshape(plate,(x,py,z)=>{
    if(z<thick/2-.001)return [x,py,z]
    if(abs(x)>inner+.1)return [x,max(py,bevel+.2-y),z]
    return [x,py<-y?max(py,bevel+.34-y-into):py,z]
   })
   if(!index){
    // The first tongue follows the slope of the case, whatever the angle of its link.
    const {position}=plate.attributes,run=Math.tan(Math.atan(fit.slope)-Math.atan2(frame.up.y,frame.up.z))
    for(let i=0;i<position.count;i++)position.setZ(i,position.getZ(i)+run*max(0,-y-position.getY(i)))
   }
   links.part(frame,plate,[satin,polish],0,shade(thick))
  }
 })
}

/** How far the ends of a Royal Oak stud bow out, and the crescent left open beyond them. */
const BOW=.42,SLOT=.28
/** A stud with bowed ends, brushed on top. `hidden` is the end that lies flush in the case. */
export function royalOakStud(length:number,half:number,thick:number,hidden=0){
 const y=length/2,outline:T.Vector2[]=[]
 for(const side of [1,-1])for(let i=0;i<=10;i++){
  const u=side*(1-i/5)
  outline.push(new T.Vector2(u*half,side*(y-BOW*u*u)))
 }
 const g=new T.ExtrudeGeometry(new T.Shape(outline),{depth:thick-.08,bevelThickness:.04,bevelSize:.04,bevelOffset:-.04,bevelSegments:1}).translate(0,0,.04-thick/2)
 // Both ends fall away in a polished chamfer.
 return reshape(g,(x,py,z)=>{
  const side=Math.sign(py),end=y-BOW*(x/half)**2-abs(py)
  if(z<0||side===hidden||end>.5)return [x,py,z]
  return z>thick/2-.01?[x,side*(y-BOW*(x/half)**2-.5),z]:[x,py,z-.34*(1-end/.5)]
 })
}
/** Move the corners of a flat-shaded solid. */
function reshape(g:T.BufferGeometry,move:(x:number,y:number,z:number)=>[number,number,number]){
 const p=g.attributes.position
 for(let i=0;i<p.count;i++)p.setXYZ(i,...move(p.getX(i),p.getY(i),p.getZ(i)))
 g.computeVertexNormals()
 // Slivers on the flat top would otherwise get a random normal.
 const n=g.attributes.normal
 for(let i=0;i<p.count;i+=3)if(p.getZ(i)>0&&p.getZ(i)===p.getZ(i+1)&&p.getZ(i)===p.getZ(i+2))
  for(let k=0;k<3;k++)n.setXYZ(i+k,0,0,1)
 return g
}

/** Royal Oak: broad plates with polished flanks, hinged on pairs of studs. The case carries the first pair. */
export function royalOakLinks(root:T.Object3D,a:number,b:number,fit:IntegratedFit){
 const thick=2.55,bevel=.14,gap=.09,stud=4.3,chamfer=.82,half=7.4
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 const at=(w:number)=>w*.247,wide=(w:number)=>.6+w*.049
 const notch=(w:number,y:number,sign:number)=>[1,-1].flatMap(side=>{
  const centre=side*sign*at(w),h=wide(w)+.05,deep=y-sign*(stud/2+SLOT-gap)
  return [new T.Vector2(centre+sign*h,y),...Array.from({length:9},(_,i)=>{
   const u=1-i/4
   return new T.Vector2(centre+sign*u*h,deep+sign*BOW*u*u)
  }),new T.Vector2(centre-sign*h,y)]
 })
 const plate=(links:Links,frame:Frame,length:number,start:number,end:number,open=[true,true])=>{
  const y=length/2-gap,edge=(py:number)=>T.MathUtils.lerp(start,end,py/length+.5)/2
  const point=(x:number,py:number)=>new T.Vector2(x,py)
  const outline=[
   point(edge(-y),-y),point(edge(y),y),point(edge(y)-chamfer,y),...open[1]?notch(end,y,1):[],point(chamfer-edge(y),y),
   point(-edge(y),y),point(-edge(-y),-y),point(chamfer-edge(-y),-y),...open[0]?notch(start,-y,-1):[],point(edge(-y)-chamfer,-y)
  ]
  const g=new T.ExtrudeGeometry(new T.Shape(outline),{
   depth:thick-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:1
  }).translate(0,0,bevel-thick/2)
  // The flanks lose a broad polished chamfer, the joints only a thin one.
  links.part(frame,reshape(g,(x,py,z)=>{
   const rim=edge(py),inside=rim-abs(x)
   if(z<0||inside>chamfer)return [x,py,z]
   return z>thick/2-.01?[Math.sign(x)*(rim-chamfer),py,z]:[x,py,z-.62*(1-inside/chamfer)]
  }),[satin,polish],0,shade(thick))
 }
 const studs=(links:Links,frame:Frame,y:number,w:number)=>{
  const joint={...frame,origin:frame.origin.clone().addScaledVector(frame.along,y)}
  for(const side of [-1,1])links.part(joint,royalOakStud(stud,wide(w),thick),[satin,polish],side*at(w))
 }
 buildPlates(root,{
  ...fit,thick,path:new BandPath(integratedCurve(a,b,fit.y,fit.z,thick,fit.slope)),
  // Two links meet under a square plate with the monogram, which covers the folding clasp.
  clasp:{half,build:space=>{
   const w=space.width,piece=space.piece('clasp-cover',6)
   const spot=(s:number)=>{const {y,z}=space.surface(s,-thick/2);return new T.Vector3(0,y,z)}
   for(const side of [-1,1]){
    const from=spot(side<0?-half:0),to=spot(side<0?0:half),along=to.clone().sub(from).normalize()
    const frame={origin:from.clone().lerp(to,.5),along,up:new T.Vector3(0,-along.z,along.y)}
    plate(piece.links,frame,from.distanceTo(to),w,w,[side<0,side>0])
    studs(piece.links,frame,side*half/2,w)
   }
   piece.tile({x:[-4,4],s:[-4,4],top:.34,low:-.6,face:satin,edge:polish,bevel:.16})
   piece.decal(apMark(),8,8,0,.34)
   piece.done()
   base(space,-thick*.62,w/2+.1,[1.4,6.4,1.5],polish)
   foldTwice(space,half)
  }},
  plate(links,frame,{index,length,start,end}){
   plate(links,frame,length,start,end)
   if(index)studs(links,frame,-length/2,start)
  }
 })
}

/** Santos: brushed bars that arch along the bracelet, each held by two screws. */
export function screwed(root:T.Object3D,a:number,b:number,fit:Omit<Fit,'top'>,pitch:number){
 const thick=2.5,long=pitch*1.9,satin=metal('steel','satin'),polish=metal('steel','polish')
 const curve=wristCurve(a,b,fit.startY,fit.startZ,1.5)
 buildPlates(root,{
  path:new BandPath(curve),pitch,thick:0,width:fit.width,claspWidth:fit.claspWidth,
  // A longer bar without screws covers the folding clasp.
  clasp:{half:long/2,build:space=>middle(space,'clasp-cover',0,(piece,frame)=>{
   const w=space.width/2
   piece.links.bar(frame,linkProfile(long-.08,{thick,arch:.22,roll:.75}),{left:[-w,-w],right:[w,w],face:satin,edge:polish,side:satin,bevel:.3})
   piece.decal(cartierMark(),space.width-.6,(space.width-.6)*4.7/16,0,thick/2)
   base(space,-.1,w+.15,[1.3,4.2,2.1],polish)
   foldTwice(space,long/2)
  })},
  plate(links,frame,{index,length,start,end}){
   links.bar(frame,linkProfile(length-.08,{thick,arch:.3,roll:.75}),{
    left:[-start/2,-end/2],right:[start/2,end/2],face:satin,edge:polish,side:satin,bevel:.3
   })
   screws(links,frame,start,thick/2,index+1)
  }
 })
}
export function screws(links:Links,frame:Frame,width:number,top:number,index:number){
 for(const side of [-1,1]){
  const x=side*width*.345,ring=(radius:number,height:number,z:number)=>new T.CylinderGeometry(radius,radius,height,40).rotateX(Math.PI/2).translate(0,0,z)
  links.part(frame,ring(1.2,.1,top-.036),MAT.darkVoid,x)
  links.part(frame,ring(1.13,.1,top-.02),MAT.steel,x)
  links.part(frame,new T.BoxGeometry(2.14,.18,.02).rotateZ((index%3-.8)*.58).translate(0,0,top+.035),MAT.darkVoid,x)
 }
}

/** Round the corners of an outline. */
function rounded(points:T.Vector2[],radius:number){
 const shape=new T.Shape()
 points.forEach((p,i)=>{
  const next=points[(i+1)%points.length],previous=points[(i+points.length-1)%points.length]
  const ease=(q:T.Vector2)=>p.clone().lerp(q,Math.min(radius/p.distanceTo(q),.45))
  const from=ease(previous),to=ease(next)
  if(i)shape.lineTo(from.x,from.y)
  else shape.moveTo(from.x,from.y)
  shape.quadraticCurveTo(p.x,p.y,to.x,to.y)
 })
 shape.closePath()
 return shape
}
