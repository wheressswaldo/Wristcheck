import * as T from 'three'
import {Links} from './links.ts'
import type {BandPath,Frame} from './links.ts'
import {polar} from './geometry.ts'
import {MAT,canvasTex,once,sharedStd} from './materials.ts'
import {metal} from './metal.ts'
import type {Alloy} from './metal.ts'
import {appliedCoronet} from './brands/rolex.ts'
import {inscription,signature} from './dial-print.ts'
import {omega,wordmark} from './brands/omega.ts'
import {paintMonogram} from './monogram.ts'

const {abs,ceil,max,min}=Math
const {lerp}=T.MathUtils

// Clasps sit under the wrist. They are described on the bracelet's own surface:
// X runs across, S along the bracelet with 0 at the middle of the clasp and
// positive toward 6 o'clock, and H is the height above the path of the links.

type Edge=number|((x:number)=>number)
const edgeAt=(e:Edge,x:number)=>typeof e==='number'?e:e(x)

/** Depth, length along the bracelet and height. */
type Size=[number,number,number]

export interface Tile {
 /** Flanks. Curved ones are given for each S, and then the ends have to be straight. */
 x:[Edge,Edge]
 s:[Edge,Edge]
 top:number
 /** Bottom of the side walls. */
 low:number
 face:T.Material
 edge?:T.Material
 bevel?:number
 /** Height added along the bracelet, for an arm that climbs. */
 rise?:(s:number)=>number
}

export class ClaspSpace {
 readonly group=new T.Group()
 readonly path:BandPath
 /** Width of the last links. */
 readonly width:number
 /** Outer and inner face of the links. */
 readonly top:number
 readonly low:number
 constructor(path:BandPath,width:number,top:number,low:number){
  this.group.name='clasp'
  this.group.userData.width=width
  this.path=path; this.width=width; this.top=top; this.low=low
 }
 surface(s:number,h:number){
  const p=this.path.above(this.path.length-abs(s),h),side=s>0?-1:1
  return {y:side*p.y,z:p.z,upY:-side*p.slope.z,upZ:p.slope.y}
 }
 /** A part that turns about X on its own hinge. `half` is the side it stays on when open. */
 piece(name:string,half:12|6,s=0,h=0,open=0){return new Piece(this,name,half,s,h,open)}
}

export class Piece {
 readonly links=new Links()
 private hinge=new T.Group()
 private body=new T.Group()
 private space:ClaspSpace
 constructor(space:ClaspSpace,name:string,half:12|6,s:number,h:number,open:number){
  const {y,z}=space.surface(s,h)
  this.space=space
  this.hinge.name=name
  this.hinge.position.set(0,y,z)
  this.body.position.set(0,-y,-z)
  Object.assign(this.hinge.userData,{half,open})
  this.hinge.add(this.body)
  space.group.add(this.hinge)
 }
 /** Seat an ornament on the surface. Its Y axis points toward 6 o'clock. */
 mount(s:number,h:number,x=0){
  const {y,z,upY,upZ}=this.space.surface(s,h),g=new T.Group()
  g.position.set(x,y,z)
  g.rotation.x=Math.atan2(-upY,upZ)
  this.body.add(g)
  return g
 }
 /** A bevelled plate that follows the curve of the bracelet. Its ends or its flanks may be curved lines. */
 tile({x:[x0,x1],s:[from,to],top,low,face,edge=face,bevel=.2,rise}:Tile){
  const {space,links}=this
  const curved=typeof from!=='number'||typeof to!=='number',waisted=typeof x0!=='number'||typeof x1!=='number'
  const columns=curved?20:1,length=abs(edgeAt(to,0)-edgeAt(from,0)),rows=max(1,ceil(length/(waisted||rise?.4:1.1)))
  const at=(u:number,v:number,inset:number,h:number)=>{
   const along=(x:number)=>lerp(edgeAt(from,x)+inset,edgeAt(to,x)-inset,v),middle=along(0)
   const x=lerp(edgeAt(x0,middle)+inset,edgeAt(x1,middle)-inset,u)
   const p=space.surface(along(x),h+(rise?.(along(x))??0))
   return [x,p.y,p.z,p.upY,p.upZ]
  }
  const rim:[number,number][]=[[bevel,top],[0,top-bevel],[0,low]]
  links.sheet(face,columns,rows,(u,v)=>at(u,v,...rim[0]))
  links.sheet(edge,columns,rows,(u,v)=>at(u,v,0,low))
  for(const k of [0,1])for(const side of [0,1]){
   links.sheet(edge,rows,1,(u,v)=>at(side,u,...rim[k+v]))
   links.sheet(edge,columns,1,(u,v)=>at(u,side,...rim[k+v]))
  }
 }
 /** Rounded button on each flank, which pushes in along X. */
 pushers(s:number,h:number,x:number,size:Size,material:T.Material=MAT.steel){
  for(const side of [-1,1]){
   const [w,l,d]=size,g=new T.CapsuleGeometry(d/2,max(.01,l-d),8,20).scale(w/d*2,1,1)
   const mesh=new T.Mesh(g,material)
   mesh.name='pusher'
   mesh.userData.side=side
   mesh.castShadow=mesh.receiveShadow=true
   this.mount(s,h,side*x).add(mesh)
  }
 }
 /** Round domed button on each flank. */
 buttons(s:number,h:number,x:number,radius:number,rise:number,material:T.Material=MAT.steel){
  const profile=polar([[radius,-.3],[radius,rise-.3],[radius-.12,rise-.1],[radius-.4,rise],[0,rise+.14]])
  for(const side of [-1,1]){
   const mesh=new T.Mesh(profile,material)
   mesh.name='pusher'
   mesh.userData.side=side
   mesh.castShadow=mesh.receiveShadow=true
   mesh.rotation.y=side*Math.PI/2
   this.mount(s,h,side*x).add(mesh)
  }
 }
 decal(material:T.Material,w:number,l:number,s:number,h:number,x=0){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,l),material)
  mesh.receiveShadow=true
  this.mount(s,h+.02,x).add(mesh)
 }
 done(){this.links.build(this.body)}
}

/** Lines cut or etched into metal, painted on a transparent square of the given shape. */
export function engraving(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void,color=0xffffff){
 const scale=1024/max(w,h)
 return sharedStd({
  color,transparent:true,roughness:.5,metalness:.35,envMapIntensity:.5,polygonOffset:true,polygonOffsetFactor:-2,
  map:canvasTex(ceil(w*scale),ceil(h*scale),c=>{
   c.scale(scale,scale)
   c.translate(w/2,h/2)
   c.fillStyle=c.strokeStyle='#3b3a39'
   c.lineWidth=.16
   paint(c)
  })
 })
}

export interface ClaspStyle {
 /** Length of bracelet it hides on each half. */
 half:number
 build:(space:ClaspSpace)=>void
}

/** Where the folding blades turn, as [S, H]. The first pin is on the 12 o'clock side, the last on the 6 o'clock side. */
export function fold(space:ClaspSpace,...pins:[number,number][]){
 space.group.userData.fold=pins.map(([s,h])=>{
  const {y,z}=space.surface(s,space.low+h)
  return new T.Vector3(0,y,z)
 })
}
/** Two blades under a cover. The upper one turns inside the cover, the lower one carries the 6 o'clock links. */
export const foldOver=(space:ClaspSpace,end:number)=>fold(space,[end*.4,1.3],[-end*.88,.9],[end*.88,.5])
/** A centre plate with a blade at each end. Both fold inward and hold the bracelet where it parts. */
export const foldTwice=(space:ClaspSpace,half=0)=>fold(space,[-half,0],[-half-12.5,-.4],[half+12.5,-.4],[half,0])

/** Rolex Oysterlock: a full-length stepped cover, held by a safety catch that carries the coronet. */
export const oysterlock=(polished:boolean):ClaspStyle=>({half:16.7,build(space){
 const w=space.width/2+.4,c=w*.52,{top}=space,low=space.low+.5
 const satin=metal('steel','satin'),polish=metal('steel','polish'),centre=polished?polish:satin
 const joint=8,end=17.6
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 for(const side of [-1,1])cover.tile({x:side<0?[-w,-c]:[c,w],s:[-end,joint-.06],top:top+.5,low,face:satin,edge:polish})
 // A fingernail recess lets the catch lift.
 const recess=(x:number)=>joint-.06-(abs(x)<2.7?1.25*(1-(x/2.7)**2):0)
 cover.tile({x:[-c,c],s:[-end,recess],top:top+.92,low,face:centre,edge:polish,bevel:.26})
 // Stepped-down under-nose hidden beneath the safety catch, revealed once the catch flips open.
 for(const side of [-1,1])cover.tile({x:side<0?[-w+.65,-3]:[3,w-.65],s:[joint-.5,joint+.4],top:top+.16,low,face:satin,edge:polish,bevel:.1})
 cover.tile({x:[-w+.65,w-.65],s:[joint+.35,end-1.6],top:top+.16,low,face:satin,edge:polish,bevel:.14})
 cover.done()
 const lock=space.piece('clasp-lock',6,end,top,-1.9),step=13.3
 // The flip-lock catch wraps over the cover's nose with thin outer cheeks.
 for(const side of [-1,1])lock.tile({x:side<0?[-w,-w+.6]:[w-.6,w],s:[joint+.06,end],top:top+.5,low,face:satin,edge:polish,bevel:.14})
 for(const side of [-1,1])lock.tile({x:side<0?[-w+.55,-c]:[c,w-.55],s:[joint+.06,end],top:top+.5,low:top+.22,face:satin,edge:polish,bevel:.16})
 lock.tile({x:[-c,c],s:[joint+.06,step],top:top+.92,low:top+.22,face:centre,edge:polish,bevel:.24})
 lock.tile({x:[-c,c],s:[step+.02,end],top:top+.6,low:top+.22,face:centre,edge:polish,bevel:.18})
 lock.tile({x:[-2.9,2.9],s:[joint-1.6,joint+.2],top:top+.1,low:top-.05,face:metal('steel','frosted')})
 appliedCoronet(lock.mount(10.35,top+.9),1.72,polish)
 lock.done()
 foldOver(space,end)
}})

/** Rolex Oysterclasp: one full-length cover with a polished centre and arched lifting end carrying the coronet. */
export const oysterclasp:ClaspStyle={half:14.3,build(space){
 const w=space.width/2+.4,c=w*.5,{top}=space,low=space.low+.5
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 const joint=8,end=15.2,arch=(x:number)=>joint+1.15*(1-(x/c)**2)
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 // The whole cover lifts as one piece; an inner backing seals the lever seam so no gap opens when lifted.
 cover.tile({x:[-w+.3,w-.3],s:[joint-.4,joint+1.4],top:top+.18,low:low+.04,face:satin,edge:polish,bevel:.1})
 for(const side of [-1,1]){
  cover.tile({x:side<0?[-w,-c]:[c,w],s:[-end,joint-.06],top:top+.5,low,face:satin,edge:polish})
  cover.tile({x:side<0?[-w,-c]:[c,w],s:[joint+.06,end],top:top+.5,low,face:satin,edge:polish})
 }
 cover.tile({x:[-c,c],s:[-end,x=>arch(x)-.06],top:top+.9,low,face:polish,edge:polish,bevel:.28})
 cover.tile({x:[-c,c],s:[x=>arch(x)+.08,end],top:top+.9,low,face:polish,edge:polish,bevel:.28})
 appliedCoronet(cover.mount(4.9,top+.88),1.62,polish)
 cover.done()
 foldOver(space,end)
}}

/** Rolex Crownclasp: nothing shows but a coronet on one of the centre links. */
export const crownclasp=(alloy:Alloy):ClaspStyle=>({half:0,build(space){
 const cover=space.piece('clasp-lock',6,3,space.top,-.6)
 appliedCoronet(cover.mount(.1,space.top+.02),1.72,metal(alloy,'polish'))
 cover.done()
 fold(space,[0,0],[-23,-.4],[0,-.8])
}})

const shield=once(()=>engraving(5,5.6,c=>{
 c.beginPath();c.moveTo(-1.7,-2.05);c.lineTo(0,-1.75);c.lineTo(1.7,-2.05)
 c.bezierCurveTo(1.72,.7,1.45,1.3,0,2.15)
 c.bezierCurveTo(-1.45,1.3,-1.72,.7,-1.7,-2.05)
 c.closePath();c.lineWidth=.2;c.stroke()
}))
/** Tudor: a plain brushed cover and a small catch with the shield across the joint. */
export const tudorClasp:ClaspStyle={half:14.8,build(space){
 const w=space.width/2+.4,{top}=space,low=space.low+.5,joint=9,end=15.6
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-w,w],s:[x=>-end-1.4+1.4*T.MathUtils.smoothstep(abs(x),w*.35,w),joint-.06],top:top+.62,low,face:satin,edge:polish,bevel:.24})
 cover.done()
 const lock=space.piece('clasp-lock',6,end,top,-1.9)
 lock.tile({x:[-w,w],s:[joint+.06,end],top:top+.62,low,face:satin,edge:polish,bevel:.24})
 lock.decal(shield(),5,5.6,joint+.3,top+.62)
 lock.done()
 foldOver(space,end)
}}

const solidShield=once(()=>engraving(5,5.6,c=>{
 c.beginPath();c.moveTo(-1.7,-2.05);c.lineTo(0,-1.75);c.lineTo(1.7,-2.05)
 c.bezierCurveTo(1.72,.7,1.45,1.3,0,2.15)
 c.bezierCurveTo(-1.45,1.3,-1.72,.7,-1.7,-2.05)
 c.closePath();c.fill()
 c.globalCompositeOperation='destination-out';c.fillRect(-1.8,-.65,3.6,.34);c.fillRect(-.17,-2.1,.34,2.4)
}))
/** Tudor's T-fit: a straight cover with a raised middle strip, and the solid shield between two polished bars. */
export const tudorTfitClasp:ClaspStyle={half:14.8,build(space){
 const w=space.width/2+.4,{top}=space,low=space.low+.5,joint=9,end=15.6,mid=w*.52
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-w,w],s:[-end,joint-.06],top:top+.62,low,face:satin,edge:polish,bevel:.24})
 cover.tile({x:[-mid,mid],s:[-end+.05,joint-.1],top:top+.82,low:top+.5,face:satin,edge:polish,bevel:.14})
 cover.done()
 const lock=space.piece('clasp-lock',6,end,top,-1.9)
 lock.tile({x:[-w,w],s:[joint+.06,end],top:top+.62,low,face:satin,edge:polish,bevel:.24})
 for(const s of [joint+.15,joint+4.9])lock.tile({x:[-mid,mid],s:[s,s+.85],top:top+.95,low:top+.5,face:polish,edge:polish,bevel:.24})
 lock.decal(solidShield(),4.2,4.6,joint+2.95,top+.63)
 lock.done()
 foldOver(space,end)
}}
const seikoStamp=once(()=>engraving(11,4,c=>inscription(c,'SEIKO',0,6.4,1.25,16)))
/** Seiko: a plain brushed cover between two buttons, with a second flap that folds over its end. */
export const seikoClasp:ClaspStyle={half:17,build(space){
 const w=space.width/2+.4,{top}=space,low=space.low+.4,joint=4.6,end=18
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-w,w],s:[-end,end-.5],top:top+.55,low,face:satin,edge:polish,bevel:.22})
 cover.pushers(8.4,(top+low)/2+.05,w+.1,[.8,4.6,1.5],polish)
 cover.done()
 const lock=space.piece('clasp-lock',6,end,top+.6,-1.9)
 lock.tile({x:[-w-.05,w+.05],s:[x=>joint+1.5*T.MathUtils.smoothstep(abs(x),w*.55,w),end],top:top+1.35,low:top+.6,face:satin,edge:polish,bevel:.24})
 lock.decal(seikoStamp(),11,4,11.6,top+1.35)
 lock.done()
 foldOver(space,end)
}}

const citizenStamp=once(()=>engraving(13,3,c=>{c.fillStyle='#e9e9e7';signature(c,'CITIZEN',0,0,12.2,1.9,9)},0xffffff))
/** Citizen: a pressed cover with polished flanks, a long button on each and the name near the end that opens. */
export const citizenClasp:ClaspStyle={half:12.2,build(space){
 const w=space.width/2+.45,{top}=space,low=space.low+.3,end=12.5
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-w,w],s:[-end,end],top:top+.6,low,face:satin,edge:polish,bevel:.35})
 cover.decal(citizenStamp(),13,3,8.4,top+.6)
 cover.pushers(.4,(top+low)/2,w+.1,[.9,5.6,1.5],polish)
 cover.done()
 foldOver(space,end)
}}

/** Omega: a ribbed cover with the emblem standing in a recess at its end, released by round buttons. */
export const moonwatchClasp=(emblem:T.Shape):ClaspStyle=>({half:12.4,build(space){
 const w=space.width/2+.45,{top}=space,low=space.low+.4,end=13.2,ribs=6,recess=end-4.5
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 for(let i=0;i<ribs;i++){
  const x=lerp(-w,w,i/ribs),next=lerp(-w,w,(i+1)/ribs),outer=i%(ribs-1)===0
  cover.tile({x:[x+(i?.05:0),next-(i<ribs-1?.05:0)],s:[-end,i===2||i===3?recess:end],top:top+.72,low,face:satin,edge:outer?polish:satin,bevel:outer?.2:.1})
 }
 cover.tile({x:[-w/3-.05,w/3+.05],s:[recess-.2,end],top:top+.12,low,face:metal('steel','frosted'),edge:polish,bevel:.06})
 const mark=new T.Mesh(new T.ExtrudeGeometry(emblem,{depth:.6,bevelThickness:.08,bevelSize:.07,bevelSegments:3,curveSegments:24}),polish)
 mark.castShadow=mark.receiveShadow=true
 cover.mount(end-2.25,top+.1).add(mark)
 cover.buttons(5.2,(top+low)/2+.2,w,1.6,1.05)
 cover.done()
 foldOver(space,end)
}})

const seamasterMark=once(()=>engraving(15,8,c=>{
 c.fillStyle='#8a8988'
 omega(c,0,-1.05,3.7)
 wordmark(c,0,2.1,13)
}))
/** Omega Seamaster: one long brushed cover whose ends bow out, with the name cut into it and a button on each flank. */
export const seamasterClasp:ClaspStyle={half:17.6,build(space){
 const w=space.width/2+.65,{top}=space,low=space.low+.4,end=17.9
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 const bow=(x:number)=>end+1.6*(1-(x/w)**2)
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-w,w],s:[x=>-bow(x),bow],top:top+.75,low,face:satin,edge:polish,bevel:.3})
 cover.decal(seamasterMark(),15,8,5.6,top+.75)
 cover.pushers(9.8,(top+low)/2+.15,w+.35,[1.8,4.1,2.6],polish)
 cover.done()
 foldOver(space,end)
}}

/** The Planet Ocean: straight ends, a polished middle framed by broad brushed bevels, and the letter alone. */
export const planetOceanClasp:ClaspStyle={half:17.6,build(space){
 const w=space.width/2+.65,{top}=space,low=space.low+.4,end=18.2
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-w,w],s:[-end,end],top:top+.75,low,face:satin,edge:satin,bevel:.5})
 cover.tile({x:[-w+2,w-2],s:[-end+2,end-2],top:top+.85,low:top,face:polish,edge:satin,bevel:.3})
 cover.decal(planetOceanMark(),15,8,5.6,top+.86)
 cover.pushers(9.8,(top+low)/2+.15,w+.35,[1.8,4.1,2.6],polish)
 cover.done()
 foldOver(space,17.9)
}}
const planetOceanMark=once(()=>engraving(15,8,c=>{c.fillStyle='#6e6d6c';omega(c,0,0,4.2)}))

/** Grand Seiko: a flat cover with a framed monogram and two push buttons. */
export const grandSeikoClasp=(monogram:(c:CanvasRenderingContext2D)=>void):ClaspStyle=>({half:10.6,build(space){
 const w=space.width/2+.4,{top}=space,low=space.low+.4,joint=-5.8,end=11.4
 const satin=metal('titanium','satin'),polish=metal('titanium','polish')
 const cover=space.piece('clasp-cover',12,joint,top,-1.5)
 cover.tile({x:[-w,w],s:[joint+.07,end],top:top+.6,low,face:satin,edge:polish,bevel:.26})
 cover.decal(gsMark(monogram,'#8b8782'),8.8,7,2.8,top+.6)
 cover.pushers(2.7,(top+low)/2+.1,w+.12,[.75,4.6,1.6],metal('titanium','polish'))
 cover.done()
 const link=space.piece('clasp-link',12,-end,top)
 link.tile({x:[-w+.25,w-.25],s:[-end,joint-.07],top:top+.3,low,face:satin,edge:polish,bevel:.24})
 link.done()
 foldOver(space,end)
}})
/** Grand Seiko Evolution 9: the long cover stays on the 12 o'clock links. Its end with the monogram and the buttons lifts off a solid link, in which the last middle link sits, `nest` wide. */
export const evolutionClasp=(monogram:(c:CanvasRenderingContext2D)=>void,nest:number):ClaspStyle=>({half:19.2,build(space){
 const w=space.width/2+.4,{top}=space,low=space.low+.4,joint=13,end=19.7
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-w,w],s:[-end,joint-.07],top:top+.6,low,face:satin,edge:polish,bevel:.26})
 cover.decal(gsMark(monogram,'#a3a4a6'),8.8,7,5.6,top+.6)
 cover.pushers(6,(top+low)/2+.1,w+.12,[.75,4.6,1.6],polish)
 cover.done()
 const link=space.piece('clasp-link',6,end,top)
 link.tile({x:[-w+.25,w-.25],s:[joint+.07,end],top:top+.3,low,face:satin,edge:polish,bevel:.24})
 link.tile({x:[-nest/2,nest/2],s:[joint+2.9,end+.3],top:top+.4,low,face:satin,edge:polish,bevel:.14})
 link.done()
 foldOver(space,end)
}})
const gsPlates=new Map<string,T.Material>()
/** A frame pressed into the cover, with the initials standing on its frosted floor. */
function gsMark(monogram:(c:CanvasRenderingContext2D)=>void,floor:string){
 const known=gsPlates.get(floor)
 if(known)return known
 const plate=engraving(8.8,7,c=>{
 const frame=(inset:number,radius:number)=>{c.beginPath();c.roundRect(inset-4.3,inset-3.4,8.6-2*inset,6.8-2*inset,radius)}
 c.lineWidth=.12;c.strokeStyle='#4a4846';frame(0,1);c.stroke()
 c.strokeStyle='#efece6';frame(.16,.9);c.stroke()
 c.fillStyle=floor;frame(.55,.7);c.fill()
 c.strokeStyle='#3c3a38';c.lineWidth=.16;frame(.55,.7);c.stroke()
 for(const [x,y,tone] of [[.12,.12,'#35332f'],[-.07,-.07,'#fbf9f4'],[0,0,'#d9d5ce']] as const){
  c.save();c.translate(x,y);c.fillStyle=tone;monogram(c);c.restore()
 }
 })
 gsPlates.set(floor,plate)
 return plate
}

const tissot=once(()=>engraving(9.5,2.4,c=>inscription(c,'TISSOT',0,7.6,1.35,20)))
const founded=once(()=>engraving(5,2.2,c=>{
 c.font='1.75px Arial';c.textAlign='center';c.textBaseline='middle'
 c.fillText('1853',0,.1)
}))
/** Tissot: a butterfly clasp. The two last links meet in a plain line over the buttons. */
export const butterfly=(pitch:number,alloy:Alloy):ClaspStyle=>({half:0,build(space){
 const w=space.width/2,{top,low}=space,polish=metal(alloy,'polish')
 const name=space.piece('clasp-lock',6)
 name.decal(tissot(),w*.96,w*.96*2.4/9.5,pitch*.42,top)
 name.done()
 const year=space.piece('clasp-link',12)
 year.decal(founded(),w*.5,w*.5*2.2/5,-pitch*.4,top)
 year.done()
 base(space,(top+low)/2,w+.05,[.8,min(7,pitch*1.5),1.7],polish)
 foldTwice(space)
}})

/** Buttons that sit on the centre plate of a clasp that folds twice, and move with it. */
export function base(space:ClaspSpace,h:number,x:number,size:Size,material:T.Material){
 const piece=space.piece('clasp-base',6)
 piece.pushers(0,h,x,size,material)
 piece.done()
}

/** Position a link of the clasp itself across the middle. */
export function middle(space:ClaspSpace,name:string,height:number,build:(piece:Piece,frame:Frame)=>void){
 const piece=space.piece(name,6)
 const {y,z}=space.surface(0,height)
 build(piece,{origin:new T.Vector3(0,y,z),along:new T.Vector3(0,-1,0),up:new T.Vector3(0,0,-1)})
 piece.done()
}

/** Santos: the two links in the middle meet around a tongue that carries the interlaced Cs. */
export const cartierMark=once(()=>engraving(16,5,c=>{
 c.fillStyle='#161615'
 c.fillRect(-5.8,-2.45,11.6,.13)
 c.fillRect(-5.8,2.15,11.6,.3)
 for(const side of [-1,1]){
  c.fillRect(side*5.8-.05,side<0?-2.45:0,.1,2.45)
  c.fillRect(side<0?-8:5.8,-.06,2.2,.12)
 }
 // Each C bulges to a point in the middle and ends in a flared serif.
 c.fillStyle='#d9d7d3';c.strokeStyle='rgba(40,38,36,.75)';c.lineWidth=.045
 for(const flip of [-1,1])for(const end of [-1,1]){
  c.save();c.scale(end,flip)
  c.beginPath()
  c.moveTo(0,-1.6);c.bezierCurveTo(.6,-1.05,1.5,-.98,2.9,-.5)
  c.bezierCurveTo(3.75,-.22,4.1,.35,3.95,1.18);c.lineTo(4.5,1.42);c.lineTo(2.75,1.5);c.lineTo(3.72,1.2)
  c.bezierCurveTo(3.85,.5,3.6,.1,2.9,-.1);c.bezierCurveTo(1.9,-.42,1,-.55,0,-.55)
  c.fill();c.stroke()
  c.restore()
 }
}))
/** The Royal Oak's monogram, cut into a raised square plate of 8 mm. */
export const apMark=once(()=>engraving(8,8,c=>{
 c.fillStyle='rgba(38,38,38,.9)'
 paintMonogram(c,2.45)
}))
