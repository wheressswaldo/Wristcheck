import * as T from 'three'
import {buildBracelet,buildPlates} from './bracelet.ts'
import type {Column} from './bracelet.ts'
import {apMark,butterfly,cartierMark,crownclasp,grandSeikoClasp,base,foldTwice,middle,moonwatchClasp,tudorClasp} from './clasp.ts'
import type {ClaspStyle} from './clasp.ts'
import {BandPath,linkProfile} from './links.ts'
import type {Frame,Links} from './links.ts'
import {MAT} from './materials.ts'
import {metal} from './metal.ts'
import type {Alloy} from './metal.ts'
import {integratedCurve,wristCurve} from './wrist.ts'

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

/** Three flat links whose tops arch along the bracelet. The centre row trails by half a link. */
export function oyster(root:T.Object3D,a:number,b:number,fit:Fit,clasp:ClaspStyle,polishedCentre=false){
 const {alloy='steel',centre=alloy}=fit
 const satin=metal(alloy,'satin'),polish=metal(alloy,'polish')
 buildBracelet(root,{
  path:path(a,b,fit,3.3),pitch:6.3,thick:3.3,arch:.38,roll:.7,taper:fit.claspWidth/fit.width,
  columns:columns(fit.width,[.288,.424,.288],row=>row
   ? {face:satin,edge:polish,side:polish}
   : {face:metal(centre,polishedCentre?'polish':'satin'),edge:metal(centre,'polish'),phase:.5,lift:.06}),
  endLink:endLink(fit),
  clasp
 })
}

/** Five rows. Brushed half-round outer links and three small polished beads, laid like bricks. */
export function jubilee(root:T.Object3D,a:number,b:number,fit:Fit,clasp:ClaspStyle){
 const satin=metal(fit.alloy??'steel','satin'),polish=metal(fit.alloy??'steel','polish')
 buildBracelet(root,{
  path:path(a,b,fit,2.9),pitch:3.55,thick:2.9,arch:.34,roll:1.05,gap:.06,taper:fit.claspWidth/fit.width,
  columns:columns(fit.width,[.276,.149,.15,.149,.276],row=>Math.abs(row)===2
   ? {face:satin,edge:polish,side:polish,bevel:.2}
   : {face:polish,phase:row?.5:0,lift:.1,crown:.1,bevel:.22}),
  endLink:endLink(fit),clasp
 })
}

/** Three rows of semi-circular links with polished centres and a hidden clasp. */
export function president(root:T.Object3D,a:number,b:number,fit:Fit){
 const satin=metal(fit.alloy??'yellowGold','satin'),polish=metal(fit.alloy??'yellowGold','polish')
 buildBracelet(root,{
  path:path(a,b,fit,3.1),pitch:4.5,thick:3.1,arch:.52,roll:1.25,gap:.06,taper:fit.claspWidth/fit.width,
  columns:columns(fit.width,[.278,.444,.278],row=>row
   ? {face:satin,edge:polish,side:polish,bevel:.2}
   : {face:polish,phase:.5,lift:.08,bevel:.24}),
  endLink:endLink(fit),clasp:crownclasp(fit.alloy??'yellowGold')
 })
}

/** Tudor's take on a fifties folded bracelet. Rivet heads sit on the stepped flanks. */
export function riveted(root:T.Object3D,a:number,b:number,fit:Fit,rivet:()=>T.BufferGeometry){
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 buildBracelet(root,{
  path:path(a,b,fit,3),pitch:6.1,thick:3,arch:.3,roll:.6,taper:fit.claspWidth/fit.width,
  columns:columns(fit.width,[.29,.42,.29],row=>row
   ? {face:satin,side:satin}
   : {face:satin,phase:.5,lift:.12}),
  endLink:endLink(fit),
  clasp:tudorClasp,
  detail:(links,frame,{column,x,width})=>{
   if(column===1)return
   const side=column?1:-1
   links.part(frame,rivet().rotateY(side*Math.PI/2),polish,x+side*(width/2+.02))
  }
 })
}

/** Omega's Moonwatch bracelet. Each centre link is one piece with its two polished bars. */
export function moonwatch(root:T.Object3D,a:number,b:number,fit:Fit,omega:Parameters<typeof moonwatchClasp>[0]){
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 buildBracelet(root,{
  path:path(a,b,fit,2.9),pitch:4.9,thick:2.9,arch:.4,roll:.95,gap:.06,taper:fit.claspWidth/fit.width,
  columns:columns(fit.width,[.295,.068,.274,.068,.295],row=>Math.abs(row)===2
   ? {face:satin,edge:polish,side:polish}
   : row
    ? {face:polish,phase:.5,lift:.08,bevel:.16}
    : {face:satin,edge:satin,phase:.5,lift:.05}),
  endLink:endLink(fit),
  clasp:moonwatchClasp(omega)
 })
}

/** Grand Seiko's titanium five-row bracelet: broad flat links and two mirror strips. */
export function grandSeikoFive(root:T.Object3D,a:number,b:number,fit:Fit,monogram:Parameters<typeof grandSeikoClasp>[0]){
 const satin=metal('titanium','satin'),polish=metal('titanium','polish')
 buildBracelet(root,{
  path:path(a,b,fit,2.8),pitch:5.7,thick:2.8,arch:.24,roll:.6,taper:fit.claspWidth/fit.width,
  columns:columns(fit.width,[.255,.07,.35,.07,.255],row=>Math.abs(row)===2
   ? {face:satin,edge:polish,side:polish,bevel:.2}
   : row
    ? {face:polish,phase:.5,lift:.05,bevel:.14}
    : {face:satin,phase:.5,lift:.05}),
  endLink:endLink(fit),clasp:grandSeikoClasp(monogram)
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

/** Tissot PRX: one flat plate per link. A wide tongue sits in the notch of the next plate. */
export function interlocking(root:T.Object3D,a:number,b:number,fit:IntegratedFit,tongue:number){
 const thick=2.3,alloy=fit.alloy??'steel',bevel=.17,gap=.05
 const satin=metal(alloy,'satin'),polish=metal(alloy,'polish')
 buildPlates(root,{
  ...fit,thick,path:new BandPath(integratedCurve(a,b,fit.y,fit.z,thick,fit.slope)),
  clasp:butterfly(fit.pitch,alloy),
  plate(links,frame,{index,last,length,start,end}){
   const y=length/2-gap,reach=fit.pitch*.32,t=tongue/fit.width
   const half=(w:number)=>w*t/2
   const near=start/2,far=end/2
   const outline=[
    [near,-y],[far,y],
    // Notch for the next tongue. The halves meet in a plain line.
    ...last?[]:[[half(end)+gap,y],[half(end)+gap,y-reach-gap],[-half(end)-gap,y-reach-gap],[-half(end)-gap,y]],
    [-far,y],[-near,-y],
    ...index?[[-half(start)+gap,-y],[-half(start)+gap,-y-reach],[half(start)-gap,-y-reach],[half(start)-gap,-y]]:[]
   ].map(([x,py])=>new T.Vector2(x,py))
   const plate=new T.ExtrudeGeometry(rounded(outline,.3),{
    depth:thick-2*bevel,curveSegments:4,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:1
   }).translate(0,0,bevel-thick/2)
   links.part(frame,plate,[satin,polish],0,shade(thick))
  }
 })
}

/** Royal Oak: broad plates with polished bevels, hinged on pairs of rounded studs. */
export function royalOakLinks(root:T.Object3D,a:number,b:number,fit:IntegratedFit){
 const thick=2.65,bevel=.3,gap=.06,long=fit.pitch*1.9,stud=.62*fit.pitch
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 const notch=(w:number,at:number,sign:number)=>[1,-1].flatMap(side=>{
  const centre=side*sign*w*.225,half=sign*(w*.0725+gap),deep=at-sign*(stud/2-.02)
  return [[centre+half,at],[centre+half,deep],[centre-half,deep],[centre-half,at]]
 })
 const plate=(links:Links,frame:Frame,length:number,start:number,end:number)=>{
  const y=length/2-gap
  const outline=[[start/2,-y],[end/2,y],...notch(end,y,1),[-end/2,y],[-start/2,-y],...notch(start,-y,-1)]
   .map(([x,py])=>new T.Vector2(x,py))
  links.part(frame,new T.ExtrudeGeometry(rounded(outline,.26),{
   depth:thick-2*bevel,curveSegments:4,bevelThickness:bevel,bevelSize:bevel*.8,bevelOffset:-bevel*.8,bevelSegments:1
  }).translate(0,0,bevel-thick/2),[satin,polish],0,shade(thick))
 }
 const studs=(links:Links,frame:Frame,at:number,w:number,length=stud)=>{
  const joint={...frame,origin:frame.origin.clone().addScaledVector(frame.along,at)}
  for(const side of [-1,1]){
   const x=side*w*.225,half=w*.0725
   links.bar(joint,linkProfile(length,{thick:thick+.1,arch:.16,roll:.62}),
    {left:[x-half,x-half],right:[x+half,x+half],face:polish,bevel:.26,open:[false,false]})
  }
 }
 buildPlates(root,{
  ...fit,thick,path:new BandPath(integratedCurve(a,b,fit.y,fit.z,thick,fit.slope)),
  // The clasp hides under one long link that carries the monogram.
  clasp:{half:long/2,build:space=>middle(space,'clasp-cover',-thick/2,(piece,frame)=>{
   const w=space.width
   plate(piece.links,frame,long,w,w)
   for(const end of [-1,1])studs(piece.links,frame,end*long/2,w)
   piece.decal(apMark(),long*.68,long*.68,0,0)
   base(space,-thick*.62,w/2+.1,[.8,4.6,1.5],polish)
   foldTwice(space,long/2)
  })},
  plate(links,frame,{index,length,start,end}){
   plate(links,frame,length,start,end)
   studs(links,frame,-length/2,start,index?stud:stud*1.1)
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
   piece.links.bar(frame,linkProfile(long-.08,{thick,arch:.22,roll:.75}),{left:[-w,-w],right:[w,w],face:satin,edge:polish,side:polish,bevel:.3})
   piece.decal(cartierMark(),space.width-.6,(space.width-.6)*5/16,0,thick/2)
   base(space,-.1,w+.15,[.9,3.4,1.6],polish)
   foldTwice(space,long/2)
  })},
  plate(links,frame,{index,length,start,end}){
   links.bar(frame,linkProfile(length-.08,{thick,arch:.3,roll:.75}),{
    left:[-start/2,-end/2],right:[start/2,end/2],face:satin,edge:polish,side:polish,bevel:.3
   })
   screws(links,frame,start,thick/2,index+1)
  }
 })
}
export function screws(links:Links,frame:Frame,width:number,top:number,index:number){
 for(const side of [-1,1]){
  const x=side*width*.345,ring=(radius:number,height:number,z:number)=>new T.CylinderGeometry(radius,radius,height,40).rotateX(Math.PI/2).translate(0,0,z)
  links.part(frame,ring(1.06,.1,top-.055),MAT.darkVoid,x)
  links.part(frame,ring(.99,.1,top-.02),MAT.steel,x)
  links.part(frame,new T.BoxGeometry(1.86,.18,.02).rotateZ((index%3-.8)*.58).translate(0,0,top+.035),MAT.darkVoid,x)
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
