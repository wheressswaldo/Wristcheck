import * as T from 'three'
import {Drape,Wall} from './drape.ts'
import type {Hold,Joint,Point} from './drape.ts'
import type {BandPath} from './links.ts'
import {Plate} from '../touch.ts'
import {ALLOYS,metal} from './metal.ts'
import type {Alloy} from './metal.ts'

const {sin,cos,atan2,min,max,PI:pi}=Math
const {MathUtils}=T
const {lerp,clamp}=MathUtils

// Bends a finished bracelet or strap without rebuilding it. Every vertex knows
// how far along the band it sits (its station), so a chain of bones one
// millimetre apart can carry whole links rigidly and leather smoothly.
// The closed pose is the identity: an unposed watch looks exactly as built.

interface Path {length:number;at(s:number):T.Vector3}
/** Angle of the band at every millimetre from the lugs, in the YZ plane. */
type Shape=Float32Array

/** The shortest piece of a band that counts as a rigid link, in mm. */
const LINK=1.2
/** How far apart the ends of two links may lie along the band and still be pinned together. */
const ABUT=1.2
/** Where a link turns on its neighbour: a station, and how far out from the path. */
interface Pin {s:number;depth:number}

class Half {
 readonly group:T.Object3D
 /** To the middle of the clasp. */
 readonly length:number
 /** The end of a strap turns back round a ring at `length` and lies on its own half. */
 readonly back:boolean
 /** Bones up to there. A strap's tail has more. */
 readonly count:number
 readonly total:number
 /** Where the band leaves the lugs. */
 readonly start:T.Vector3
 readonly rest:Shape
 readonly side:1|-1
 readonly step:number
 private bones:T.Bone[]=[]
 /** Rigid links by their station: the bone that carries each, and the stations of its two ends. */
 private rigid=new Map<number,{bone:number;from:Pin;to:Pin;length:number}>()
 private skeleton:T.Skeleton
 private swapped:[T.Mesh,T.SkinnedMesh][]=[]
 /** Loops for the tail, which slide along the strap. */
 readonly keepers:Keeper[]=[]
 readonly restPoints:T.Vector3[]=[]
 /** Where the links end. What follows up to `length` is part of the clasp. */
 readonly links:number

 /** Only a bracelet is `linked`: the small parts of a strap ride on the leather. */
 constructor(group:T.Object3D,linked=false){
  this.group=group
  this.side=group.name==='band-12'?1:-1
  const path=group.userData.path as Path
  this.length=group.userData.reach??path.length
  this.count=Math.ceil(this.length)
  this.step=this.length/this.count
  this.start=path.at(0)
  let end=this.length,links=0
  for(const mesh of group.children){
   const station=mesh instanceof T.Mesh&&mesh.geometry.attributes.station as T.BufferAttribute|undefined
   if(station)for(let i=0;i<station.count;i++)links=max(links,station.getX(i))
  }
  end=max(end,links)
  this.links=min(links,this.length)
  this.back=path.length>this.length+20&&end>this.length+20
  this.total=Math.ceil(end/this.step-1e-3)
  // The tail lies over the other half, which is this one mirrored.
  const at=(s:number)=>{
   if(s<=path.length||this.back)return path.at(max(0,s))
   const p=path.at(2*path.length-s)
   return new T.Vector3(p.x,-p.y,p.z)
  }
  this.rest=new Float32Array(this.total+1)
  const inverses:T.Matrix4[]=[]
  for(let i=0;i<=this.total;i++){
   const s=i*this.step,p=at(s),a=at(s-.4),b=at(s+.4),bone=new T.Bone()
   const angle=atan2(b.z-a.z,b.y-a.y)
   // Keep the angle continuous on its way around the wrist.
   this.rest[i]=i?angle-2*pi*Math.round((angle-this.rest[i-1])/(2*pi)):angle
   bone.position.copy(p)
   this.restPoints.push(p)
   inverses.push(new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z))
   this.bones.push(bone)
   group.add(bone)
  }
  if(linked)this.span(inverses)
  this.skeleton=new T.Skeleton(this.bones,inverses)
  for(const mesh of [...group.children])if(mesh instanceof T.Mesh&&mesh.geometry.attributes.station){
   const loop=mesh.userData.keeper as {at:number;length:number}|undefined
   if(loop){
    mesh.updateMatrix()
    this.keepers.push({mesh,...loop,rest:mesh.matrix.clone()})
   }else this.skin(mesh)
  }
 }
 /** A rigid link gets a bone of its own that spans it from pin to pin. Turned about its middle, it would pull away from its neighbours wherever the band bends. */
 private span(inverses:T.Matrix4[]){
  // How far each reaches along the band, and in and out from it.
  const spans=new Map<number,[number,number,number,number]>(),p=new T.Vector3()
  for(const mesh of this.group.children){
   const station=mesh instanceof T.Mesh&&!mesh.userData.keeper&&mesh.geometry.attributes.station as T.BufferAttribute|undefined
   if(!station)continue
   mesh.updateMatrix()
   const {position}=(mesh as T.Mesh).geometry.attributes
   for(let i=0;i<station.count;i++){
    const s=station.getX(i),at=this.bone(s),{y,z}=this.restPoints[at]
    p.fromBufferAttribute(position as T.BufferAttribute,i).applyMatrix4(mesh.matrix)
    const along=(p.y-y)*cos(this.rest[at])+(p.z-z)*sin(this.rest[at])+at*this.step-s
    const out=(p.z-z)*cos(this.rest[at])-(p.y-y)*sin(this.rest[at]),span=spans.get(s)
    if(!span)spans.set(s,[along,along,out,out])
    else{span[0]=min(span[0],along);span[1]=max(span[1],along);span[2]=min(span[2],out);span[3]=max(span[3],out)}
   }
  }
  // Mesh has many stations close together, each with no length of its own, and bends as before.
  const links=[...spans].filter(([s,[low,high]])=>s>0&&high-low>=LINK).map(([s,[low,high,under,over]])=>({s,from:max(0,s+low),to:min(this.total*this.step,s+high),depth:(under+over)/2}))
  // Links that abut share the pin between them: one place along the band, halfway through both.
  const ends=links.map(l=>({from:{s:l.from,depth:l.depth},to:{s:l.to,depth:l.depth}}))
  links.forEach((a,i)=>{
   let next=-1,near=ABUT
   links.forEach((b,j)=>{if(b.s>a.s&&Math.abs(b.from-a.to)<near){next=j;near=Math.abs(b.from-a.to)}})
   if(next>=0)ends[i].to=ends[next].from={s:(a.to+links[next].from)/2,depth:(a.depth+links[next].depth)/2}
  })
  links.forEach(({s},i)=>{
   const {from,to}=ends[i],a=this.joint(this.restPoints,this.rest,from.s,from.depth),b=this.joint(this.restPoints,this.rest,to.s,to.depth)
   const middle=a.clone().add(b).multiplyScalar(.5),bone=new T.Bone()
   const angle=atan2(b.z-a.z,b.y-a.y)
   this.rigid.set(s,{bone:this.bones.length,from,to,length:a.distanceTo(b)})
   // Its own Y runs from pin to pin.
   bone.position.copy(middle)
   bone.rotation.x=angle
   inverses.push(new T.Matrix4().makeRotationX(-angle).multiply(new T.Matrix4().makeTranslation(-middle.x,-middle.y,-middle.z)))
   this.bones.push(bone)
   this.group.add(bone)
  })
 }
 /** The place `depth` mm out from a path at a station. */
 private joint(path:T.Vector3[],shape:Shape,s:number,depth:number){
  const at=clamp(s/this.step,0,this.total),low=min(Math.floor(at),this.total-1),angle=lerp(shape[low],shape[low+1],at-low),p=path[low].clone().lerp(path[low+1],at-low)
  p.y-=sin(angle)*depth
  p.z+=cos(angle)*depth
  return p
 }
 private skin(mesh:T.Mesh){
  const g=mesh.geometry as T.BufferGeometry
  if(!g.attributes.skinIndex){
   const station=g.attributes.station,index=new Uint16Array(station.count*4),weight=new Float32Array(station.count*4)
   for(let i=0;i<station.count;i++){
    const link=this.rigid.get(station.getX(i))
    if(link){index[i*4]=link.bone;weight[i*4]=1;continue}
    const at=clamp(station.getX(i)/this.step,0,this.total),low=min(Math.floor(at),this.total-1)
    index[i*4]=low; index[i*4+1]=low+1
    weight[i*4]=1-(at-low); weight[i*4+1]=at-low
   }
   g.setAttribute('skinIndex',new T.BufferAttribute(index,4))
   g.setAttribute('skinWeight',new T.BufferAttribute(weight,4))
  }
  const skinned=new T.SkinnedMesh(g,mesh.material)
  skinned.castShadow=mesh.castShadow
  skinned.receiveShadow=mesh.receiveShadow
  // The bounds of the closed band say nothing about where the open one is.
  skinned.frustumCulled=false
  mesh.updateMatrix()
  skinned.bind(this.skeleton,mesh.matrix)
  this.group.add(skinned)
  mesh.removeFromParent()
  this.swapped.push([mesh,skinned])
 }
 bone(s:number){return clamp(Math.round(s/this.step),0,this.total)}
 /** A point on the closed band and the direction away from the wrist there, in the space of the watch. */
 at(s:number){
  const i=this.bone(s),{y,z}=this.restPoints[i],angle=this.rest[i]
  return {point:new T.Vector3(0,this.side*y,z),normal:new T.Vector3(0,-this.side*sin(angle),cos(angle))}
 }
 /** The space around a place on the closed band, between the bones too: X across, Z away from the wrist. */
 frame(s:number){
  const at=clamp(s/this.step,0,this.total),i=min(Math.floor(at),this.total-1),p=this.restPoints[i].clone().lerp(this.restPoints[i+1],at-i)
  return new T.Matrix4().makeRotationX(this.side*lerp(this.rest[i],this.rest[i+1],at-i)).setPosition(0,this.side*p.y,p.z)
 }
 /** Half of the width of the strap at a station. */
 width(s:number){
  let most=0
  for(const [mesh] of this.swapped){
   const {position,station}=mesh.geometry.attributes
   for(let i=0;i<position.count;i++)if(Math.abs(station.getX(i)-s)<1)most=max(most,Math.abs(position.getX(i)+mesh.position.x))
  }
  return most
 }
 /** Station nearest to a point of the watch. */
 nearest(p:T.Vector3){
  let best=0,distance=Infinity
  for(let i=0;i<=this.count;i++){
   const {y,z}=this.restPoints[i],d=Math.hypot(this.side*y-p.y,z-p.z)
   if(d<distance){distance=d;best=i}
  }
  return best*this.step
 }
 /** Points of the band for a shape, in the space of the half. */
 trace(shape:Shape){
  const at=this.start.clone(),path=[at.clone()]
  for(let i=1;i<=this.total;i++){
   const angle=(shape[i-1]+shape[i])/2
   at.y+=cos(angle)*this.step
   at.z+=sin(angle)*this.step
   path.push(at.clone())
  }
  return path
 }
 pose(shape:Shape){
  const path=this.trace(shape)
  for(let i=0;i<=this.total;i++){
   this.bones[i].position.copy(path[i])
   this.bones[i].rotation.x=shape[i]-this.rest[i]
  }
  // A bending band would still open a slit at a pin, where the path is longer than the link. It gives that little.
  for(const {bone,from,to,length} of this.rigid.values()){
   const a=this.joint(path,shape,from.s,from.depth),b=this.joint(path,shape,to.s,to.depth),link=this.bones[bone]
   link.position.copy(a).add(b).multiplyScalar(.5)
   link.rotation.x=atan2(b.z-a.z,b.y-a.y)
   link.scale.y=a.distanceTo(b)/length
  }
 }
 /** How far the band has turned at a station. */
 turn(s:number){return this.bones[this.bone(s)].rotation.x}
 /** How the band at a station has moved, for parts that ride on it. In the space of the watch. */
 carry(s:number){
  const i=this.bone(s),bone=this.bones[i],rest=this.restPoints[i]
  bone.updateMatrix()
  const turn=new T.Matrix4().makeRotationZ(this.side<0?pi:0)
  return turn.clone().multiply(bone.matrix).multiply(new T.Matrix4().makeTranslation(-rest.x,-rest.y,-rest.z)).multiply(turn.invert())
 }
 /** The band cut into short plates, with the matrix that takes each one to the watch. */
 plates(length:number){
  const chunks=new Map<number,T.Box3>(),p=new T.Vector3()
  for(const [mesh,skinned] of this.swapped){
   const {position,station}=mesh.geometry.attributes
   for(let i=0;i<position.count;i++){
    const k=Math.floor(clamp(station.getX(i),0,this.total*this.step-.01)/length),at=this.bone((k+.5)*length)
    p.fromBufferAttribute(position,i).applyMatrix4(skinned.bindMatrix).sub(this.restPoints[at]).applyAxisAngle(AXIS,-this.rest[at])
    if(!chunks.has(k))chunks.set(k,new T.Box3())
    chunks.get(k)!.expandByPoint(p)
   }
  }
  return [...chunks].sort(([a],[b])=>a-b).map(([k,box])=>{
   const bone=this.bones[this.bone((k+.5)*length)],level=new T.Matrix4().makeRotationX(this.rest[this.bone((k+.5)*length)])
   const side=new T.Matrix4().makeRotationZ(this.side<0?pi:0)
   return {plate:Plate.box(box),matrix:()=>{
    bone.updateMatrix()
    return side.clone().multiply(bone.matrix).multiply(level)
   }}
  })
 }
 dispose(){
  for(const {mesh,rest} of this.keepers)rest.decompose(mesh.position,mesh.quaternion,mesh.scale)
  for(const [mesh,skinned] of this.swapped){
   this.group.add(mesh)
   skinned.removeFromParent()
  }
  this.swapped.length=0
  this.bones.forEach(b=>b.removeFromParent())
  this.skeleton.dispose()
 }
}

const AXIS=new T.Vector3(1,0,0)
/** A loop for the tail, or a part of one: its middle and length in mm along the strap, and where it is drawn when worn. */
interface Keeper {mesh:T.Mesh;at:number;length:number;rest:T.Matrix4}
/** Where a keeper goes when it is pushed off the tail, and how much it widens on the way. */
interface Slide {keeper:Keeper;to:number;wider:number}
/** A plate that stands for a part of the watch. */
interface Shell {plate:Plate;matrix:()=>T.Matrix4}
/** A place on the clasp for a fingertip, with the way out of the surface, in the space of the watch. */
export interface Spot {point:T.Vector3;normal:T.Vector3}

/** A straight piece of a strand between two points: the angle it has when worn, and the stations whose bones turn with it. */
interface Piece {a:number;b:number;rest:number;at:number[]}
/** Half of the band as a chain of points. `tail` is the loose end of a strap that stays in its buckle. */
interface Strand {half:Half;nodes:number[];stations:number[];rest:number[];pieces:Piece[];tail:{node:number;station:number}[]}
interface Ride {piece:T.Object3D;half:Half;at:number;position:T.Vector3;quaternion:T.Quaternion}
interface Blade {mesh:T.Mesh;length:number}

/**
 * How the band is fastened. A `fold` has two blades that open in a V, under a
 * cover or, on the Day-Date, under the links. A `butterfly` has a centre plate
 * with a blade at each end. A `buckle` has a pin through a strap. A `deployant`
 * is a buckle on the blade of a folding clasp, so the strap stays threaded and
 * opens into a loop. It folds once, with two blades, or twice, with a centre plate.
 * A `buckle` can also be the pin and tuck of a soft strap, see `Tuck`.
 * A `velcro` strap runs through a ring and sticks to its own outside.
 */
export type Fastening='coil'|'bangle'|'fold'|'butterfly'|'buckle'|'velcro'|'deployant'

/** Where the clasp is in its movement. Everything runs from 0, closed, to 1. */
export interface Clasp {
 /** Buttons on the flanks. */
 press:number
 /** Safety catch or coronet. */
 catch:number
 /** The cover, or the end of the bracelet, on its way up between two fingers. */
 lift:number
 /** How firmly they hold it. */
 hold:number
 /** How far they have brought a band that hung loose from where they met it to where they want it. */
 gather:number
 /** Deployant: how far the blade of the 12 o'clock half has come free of the plate, after that of the buckle. */
 wing:number
 /** Strap: keepers pushed off the tail (or the tail drawn out of its slot), tail bent away, pin swung out, and the strap drawn through the buckle. */
 tail:number
 peel:number
 pin:number
 draw:number
 /** Keeps the buckle half of a strap out of the way of the wrist while the watch comes down on it. */
 brace:number
 /** How far a finger keeps the tail of a folding clasp out of the way of the other half. */
 clear:number
 /** 1 while the band is fastened. Below that it falls by its own weight. */
 closed:number
}
export interface Room {
 seconds:number
 /** From the space of the watch one frame ago to now, for things that stand still. */
 moved:T.Matrix4
 /** Gravity in the space of the watch, in mm/s². */
 fall:T.Vector3
 wall:Wall|null
}

/** Distance between the points of a strand. */
const PITCH=4
/** Where the fingers hold the tail, in mm beyond the buckle, and how much of a tucked tail comes out of its slot. */
const TAIL=30
/** How firmly an open strap keeps its shape while the watch comes down on the wrist. */
const HELD=.018
/** The most that leather bends, in radians per mm: around a finger, but not flat on itself. */
const BEND=.08
/** Share of the time for the keepers in which they move. */
const SLIP=.6
/** A strap that tucks its tail through a slot to the inside, in mm beyond the pin: where it lies free between the pin and
 *  the slot, how much comes out of the slot, and where the fingers hold it. The clasp has it in `userData.tuck`. */
interface Tuck {from:number;to:number;slack:number;hold:number}
/** Distance from the tip of a strap that sticks to itself to the fingers that peel it off. */
const END=6
/** How far past the middle of a button a fingertip reaches, in mm. */
const REACH=3.4
/** The fastest a link turns against the case, in radians per second. */
const SWING=14

/** A place that a part of the watch carries along: how the part has moved since the band was closed, and the place then. */
interface Held {move:()=>T.Matrix4;spot:Spot}
const carried=({move,spot:{point,normal}}:Held):Spot=>{
 const m=move()
 return {point:point.clone().applyMatrix4(m),normal:normal.clone().transformDirection(m)}
}
/** Two edges for thumb and finger to pinch, in the space of the watch. */
export interface Grip {width:number;normal:T.Vector3;point:T.Vector3}

export class BandRig {
 readonly watch:T.Object3D
 readonly kind:Fastening
 /** Has a safety catch or a lever to lift before the clasp opens. */
 readonly latched:boolean
 readonly buttons:boolean
 /** The buttons are those of a butterfly clasp, on its centre plate. */
 get plated(){return this.kind==='butterfly'&&!!this.base&&this.buttons}
 /** On the clasp, or on the tail of a strap with a plain buckle. */
 readonly grip:Grip
 /** On the tail of a strap. */
 readonly tailGrip:Grip|null
 private halves:Half[]
 private strands:Strand[]
 private rides:Ride[]=[]
 private cover:Ride|undefined
 private lock:Ride|undefined
 private base:Ride|undefined
 /** The half of a butterfly clasp whose end reaches over the other: 0 for the one at 12 o'clock. */
 private upper=1
 /** Blades that are part of the model, by the hinge they start from and the one they end at. */
 private wings:{ride:Ride;from:number;to:number}[]=[]
 /** Holds the 12 o'clock blade of a deployant on its plate until it is pulled free. */
 private latch:{joint:Joint;low:number;high:number;shut:number}|null=null
 private pushers:{mesh:T.Object3D;x:number;side:number}[]=[]
 private blades:Blade[]=[]
 private knuckles:T.Mesh[]=[]
 /** Hinges of the clasp, closed, and their points in the drape. */
 private pins:T.Vector3[]
 private hinges:number[]=[]
 private drape=new Drape()
 private tuck:Tuck|undefined
 /** Keepers that the fingers push off the tail, and the places between which the fingers go for that. */
 private slides:Slide[]=[]
 private track={from:0,to:0}
 /** How far the keepers are off, and the place of the fingers along the 12 o'clock half meanwhile. */
 private slid=0
 private atKeeper:Spot[]=[]
 /** Both halves of a strap, half opened. */
 private braced:Hold[]=[]
 /** Hinged rigid bangle: the 6 o'clock half pivots around the underside hinge. */
 private bangle:{hinge:T.Vector3;open:number;arm:T.Object3D;restPos:T.Vector3;restQuat:T.Quaternion;matrix:T.Matrix4;angle:number;start:T.Vector3}|null=null

 constructor(watch:T.Object3D){
  this.watch=watch
  const coil=watch.getObjectByName('band-coil')
  if(coil){
   const spring=new Half(coil)
   this.kind='coil'
   this.halves=[spring]
   this.strands=[]
   this.pins=[]
   this.buttons=this.latched=false
   this.tailGrip=null
   this.grip={...spring.at(0),width:16}
   this.enclose()
   return
  }
  const clasp=watch.getObjectByName('clasp')
  if(!clasp)throw Error('A watch without a clasp cannot be opened')
  const bangleSpec=clasp.userData.bangle as {hinge:T.Vector3;open:number;latch:number;width?:number}|undefined
  if(bangleSpec){
   const twelve=watch.getObjectByName('band-12')!,six=watch.getObjectByName('band-6')!
   const path12=twelve.userData.path as BandPath,path6=six.userData.path as BandPath
   const hinge=bangleSpec.hinge.clone(),s=bangleSpec.latch,w=bangleSpec.width??6.2
   const p6=path6.at(s),a6=path6.above(s,1)
   const pt=new T.Vector3(0,-p6.y,p6.z),norm=new T.Vector3(0,-(a6.y-p6.y),a6.z-p6.z).normalize()
   this.kind='bangle'
   this.halves=[]
   this.strands=[]
   this.pins=[]
   this.buttons=this.latched=false
   this.bangle={hinge,open:bangleSpec.open,arm:six,restPos:six.position.clone(),restQuat:six.quaternion.clone(),matrix:new T.Matrix4(),angle:0,start:path12.at(0)}
   for(const piece of clasp.children){
    this.rides.push({piece,half:null as unknown as Half,at:0,position:piece.position.clone(),quaternion:piece.quaternion.clone()})
   }
   this.tailGrip={point:pt,normal:norm,width:w}
   this.grip=this.tailGrip
   this.enclose()
   return
  }
  const linked=!clasp.getObjectByName('buckle-pin')&&!clasp.getObjectByName('clasp-ring')
  this.halves=['band-12','band-6'].map(name=>new Half(watch.getObjectByName(name)!,linked))
  for(const piece of clasp.children){
   const half=this.halves[piece.userData.half===6?1:0]
   this.rides.push({piece,half,at:half.nearest(piece.position),position:piece.position.clone(),quaternion:piece.quaternion.clone()})
  }
  clasp.traverse(o=>{if(o.name==='pusher')this.pushers.push({mesh:o,x:o.position.x,side:o.userData.side as number})})
  const find=(name:string)=>this.rides.find(r=>r.piece.name===name)
  this.tuck=clasp.userData.tuck as Tuck|undefined
  this.pins=(clasp.userData.fold as T.Vector3[]|undefined)?.map(p=>p.clone())??[]
  this.kind=find('clasp-ring')?'velcro':find('buckle-pin')?this.pins.length?'deployant':'buckle':this.pins.length===3?'fold':'butterfly'
  const cover=find('clasp-cover')
  this.cover=this.kind==='fold'&&cover?.half===this.halves[0]?cover:undefined
  const lock=find('clasp-lock')
  this.lock=lock?.piece.userData.open?lock:undefined
  this.latched=!!this.lock
  this.buttons=this.pushers.length>0
  this.base=find('clasp-base')
  // Which end reaches past the middle, in the space of the watch.
  watch.updateMatrixWorld(true)
  const back=watch.matrixWorld.clone().invert(),past=(half:number)=>{
   let most=0
   for(const {piece} of this.rides)if(piece!==this.base?.piece&&piece.userData.half===(half?6:12))piece.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    o.geometry.computeBoundingBox()
    const {min:a,max:b}=(o.geometry.boundingBox as T.Box3).clone().applyMatrix4(back.clone().multiply(o.matrixWorld))
    most=max(most,half?b.y:-a.y)
   })
   return most
  }
  this.upper=past(0)>past(1)?0:1
  const last=this.pins.length-1
  this.wings=this.rides.filter(r=>r.piece.name==='clasp-blade').map(ride=>ride.half===this.halves[0]?{ride,from:0,to:1}:{ride,from:last,to:last-1})
  this.strands=this.halves.map((half,i)=>this.string(half,i))
  if(this.leather)this.soften()
  this.slides=this.plan()
  if(this.pins.length)this.fold(clasp)
  this.tailGrip=this.leather?this.findGrip(true):null
  this.grip=this.opens?this.tailGrip!:this.findGrip()
  this.enclose()
 }
 /** Whether the fingers push keepers off the tail before it is free. */
 get slips(){return this.slides.length>0}
 private get leather(){return this.opens||this.kind==='deployant'}
 /** A strap or rigid bangle whose halves come apart. */
 get opens(){return this.kind==='buckle'||this.kind==='velcro'||this.kind==='bangle'}
 /** The half with the loose end, and the place on it that the fingers take. */
 private get loose(){
  const half=this.halves[this.kind==='velcro'?0:1]
  return {half,at:half.back?half.total*half.step-END:half.length+(this.tuck?.hold??min(TAIL,half.total*half.step-half.length-5))}
 }
 /** Find room for the keepers between the tip of the tail and the case. */
 private plan():Slide[]{
  const [twelve,six]=this.halves,loops=[...new Set(twelve.keepers.map(k=>k.at))].sort((a,b)=>b-a)
  if(!this.leather||this.kind==='velcro'||this.tuck||!loops.length)return []
  const tip=2*twelve.length-six.total*six.step,sizes=loops.map(at=>twelve.keepers.find(k=>k.at===at)!.length)
  const places:number[]=[]
  let edge=tip-.8
  for(const size of sizes){places.push(edge-size/2);edge-=size+.6}
  // On a small wrist they stop at the case.
  const short=max(0,3-edge)
  const to=places.map(p=>p+short)
  this.track={from:(loops[0]+loops[loops.length-1])/2,to:(to[0]+to[to.length-1])/2}
  return twelve.keepers.map(keeper=>{
   const place=to[loops.indexOf(keeper.at)]
   return {keeper,to:place,wider:max(1,twelve.width(place)/twelve.width(keeper.at))}
  })
 }
 /** Slide the keepers along, on a band that may have opened. */
 private slip(){
  const [twelve]=this.halves
  for(const {keeper:{mesh,at,rest},to,wider} of this.slides){
   const s=lerp(at,to,this.off),scale=new T.Matrix4().makeScale(lerp(1,wider,this.off),1,1)
   twelve.carry(s).multiply(twelve.frame(s)).multiply(twelve.frame(at).invert()).multiply(scale).multiply(rest).decompose(mesh.position,mesh.quaternion,mesh.scale)
  }
 }
 /** Share of their way that the keepers have gone. The fingers need the rest of the time to go back to the tail. */
 private get off(){return MathUtils.smootherstep(this.slid,0,SLIP)}
 private get back(){return MathUtils.smootherstep(this.slid,SLIP,1)}
 /** Where thumb and index finger are along the 12 o'clock half while they do that. */
 private get reached(){
  const {track:{from,to},halves:[twelve]}=this
  return lerp(lerp(from,to,this.off),2*twelve.length-this.loose.at,this.back)
 }
 /** Stand-ins for every part that a hand can touch. */
 private enclose(){
  const {watch,shell}=this,still=new T.Matrix4(),slabs:T.Vector3[][]=[[],[],[]],points:T.Vector3[]=[]
  watch.updateMatrixWorld(true)
  const inverse=watch.matrixWorld.clone().invert(),add=(plate:Plate,matrix:()=>T.Matrix4,list?:Plate[])=>{
   shell.push({plate,matrix})
   this.plates.push(plate)
   list?.push(plate)
  }
  const parts=(root:T.Object3D,to:T.Matrix4,out:T.Vector3[])=>{
   if(root instanceof T.Mesh){
    const {position}=root.geometry.attributes,m=to.clone().multiply(root.matrixWorld)
    for(let i=0;i<position.count;i++)out.push(new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(m))
   }
   root.children.forEach(child=>parts(child,to,out))
  }
  // The case narrows toward its back, so it is cut into three slabs.
  const bandRoot=this.bangle?this.bangle.arm.parent!:this.halves[0].group.parent!
  const others=new Set<T.Object3D>([bandRoot,...this.blades.map(b=>b.mesh),...this.knuckles])
  watch.children.forEach(o=>{if(!others.has(o))parts(o,inverse,points)})
  const {min:{z:low},max:{z:high}}=new T.Box3().setFromPoints(points),tall=(high-low)/3
  for(const p of points)slabs[clamp(Math.floor((p.z-low)/tall),0,2)].push(p)
  slabs.forEach((slab,i)=>add(new Plate(slab.map(p=>new T.Vector2(p.x,p.y)),low+i*tall,low+(i+1)*tall),()=>still,this.case))
  if(this.bangle){
   const {arm}=this.bangle,twelve=watch.getObjectByName('band-12')!
   const chunk=(group:T.Object3D,move:()=>T.Matrix4)=>{
    const path=group.userData.path as BandPath,bins=new Map<number,T.Vector3[]>()
    group.traverse(o=>{
     if(!(o instanceof T.Mesh))return
     const {position,station}=o.geometry.attributes,m=inverse.clone().multiply(o.matrixWorld)
     for(let i=0;i<position.count;i++){
      const s=station?station.getX(i):0,k=Math.floor(s/8)
      if(!bins.has(k))bins.set(k,[])
      bins.get(k)!.push(new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(m))
     }
    })
    const keys=[...bins.keys()].sort((a,b)=>a-b)
    keys.forEach((k,idx)=>{
     const pts=bins.get(k)!
     if(pts.length<3)return
     const box=new T.Box3().setFromPoints(pts),plate=Plate.box(box)
     add(plate,move,this.band)
     if(!idx&&path)this.roots.push(plate)
    })
   }
   chunk(twelve,()=>still)
   chunk(arm,()=>this.bangle!.matrix)
   const {point,normal,width}=this.tailGrip!
   this.end=[-1,1].map(side=>({move:()=>this.bangle!.matrix,spot:this.flank([arm],point,normal,side,width/2)}))
   this.held=this.end
   this.fill()
   return
  }
  this.guard(points)
  for(const half of this.halves)half.plates(6).forEach(({plate,matrix},i)=>{
   add(plate,matrix,this.band)
   if(!i)this.roots.push(plate)
  })
  const blocks=(object:T.Object3D,length:number)=>{
   const all:T.Vector3[]=[],pieces=new Map<number,T.Box3>()
   parts(object,object.matrixWorld.clone().invert(),all)
   for(const p of all){
    const k=Math.floor(p.y/length)
    if(!pieces.has(k))pieces.set(k,new T.Box3())
    pieces.get(k)!.expandByPoint(p)
   }
   for(const box of pieces.values())add(Plate.box(box),()=>{
    object.updateMatrix()
    return object.matrix
   })
  }
  for(const {piece} of this.rides)blocks(piece,6)
  for(const {mesh} of this.blades)blocks(mesh,8)
  for(const {mesh} of this.halves[0].keepers)blocks(mesh,6)
  if(this.kind!=='coil'){
   this.spots=this.findSpots()
   if(this.tailGrip){
    const {half,at}=this.loose,{normal,width}=this.tailGrip
    this.end=[-1,1].map(side=>({move:()=>this.tail,spot:this.flank([half.group],half.at(at).point,normal,side,width/2)}))
    if(this.slips){
     const [twelve]=this.halves,{from}=this.track,{point:on,normal:up}=twelve.at(from),there=twelve.frame(2*twelve.length-at),here=twelve.frame(from).invert()
     const loops=this.slides.map(s=>s.keeper.mesh),one=loops.reduce((a,b)=>Math.abs(a.userData.keeper.at-from)<=Math.abs(b.userData.keeper.at-from)?a:b).userData.keeper.at as number
     // Two loops leave a gap in the middle. Both are equally wide, so the flank of one will do.
     const at0=twelve.frame(one).multiply(here)
     this.atKeeper=[-1,1].map(side=>{
      const spot=this.flank(loops,on.clone().applyMatrix4(at0),up.clone().transformDirection(at0),side,width/2),move=there.clone().multiply(twelve.frame(one).invert())
      // Written down as if the tail were held there.
      return {point:spot.point.applyMatrix4(move),normal:spot.normal}
     })
    }
   }
   this.held=this.opens?this.end:this.findHold()
   if(this.latched)this.beside=this.flank([this.lock!.piece,...this.cover?[this.cover.piece]:[]],this.grip.point,this.grip.normal,1,this.grip.width/2)
  }
  this.fill()
 }
 /** The outline of the case seen from the side, for the band to knock against. */
 private guard(points:T.Vector3[]){
  const {drape,strands,hinges}=this,side=points.filter(p=>Math.abs(p.x)<9),{min:a,max:b}=new T.Box3().setFromPoints(side),z=(a.z+b.z)/2
  const rays=48,far=Array.from({length:rays},(_,i)=>{
   const c=cos(i/rays*2*pi),s=sin(i/rays*2*pi)
   return side.reduce((most,p)=>max(most,p.y*c+(p.z-z)*s),0)
  })
  drape.shield=new Wall(0,z,far.map((_,i)=>{
   let least=Infinity
   for(let k=1-rays/4;k<rays/4;k++)least=min(least,far[(i+k+rays)%rays]/cos(k/rays*2*pi))
   return least
  }))
  for(const [i,{nodes,stations}] of strands.entries()){
   const free=nodes.filter((_,k)=>k>0&&stations[k-1]>12)
   drape.loose.push(...i?free.reverse():[...free,...hinges.slice(1,-1)])
  }
 }
 /** Bring the stand-ins to where their parts are, in the space that holds the watch. */
 fill(){for(const {plate,matrix} of this.shell)plate.place(matrix().clone().premultiply(this.watch.matrix))}
 /**
  * Where the fingers go. The catch lifts by its lip, which faces 12 o'clock and the
  * thumb. The cover, or the end of the band, lifts by the one that faces 6 and the
  * index finger, with the thumb on its back.
  */
 private findSpots(){
  const {lock,cover,halves:[twelve,six]}=this,inverse=this.watch.matrixWorld.clone().invert()
  // A flat part has corners at its sides only, so its outline is cut across the middle as well.
  const edge=(root:T.Object3D,toward:1|-1)=>{
   const all:T.Vector3[]=[]
   root.traverse(o=>{
    if(!(o instanceof T.Mesh)||o instanceof T.SkinnedMesh)return
    const {index,attributes:{position}}=o.geometry as T.BufferGeometry,m=inverse.clone().multiply(o.matrixWorld)
    const points=Array.from({length:position.count},(_,i)=>new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(m))
    all.push(...points.filter(q=>Math.abs(q.x)<5))
    const corner=(i:number)=>points[index?index.getX(i):i]
    for(let i=0,n=index?.count??position.count;i<n;i++){
     const a=corner(i),b=corner(i%3<2?i+1:i-2)
     if(a.x*b.x<0)all.push(a.clone().lerp(b,a.x/(a.x-b.x)))
    }
   })
   const last=all.reduce((most,q)=>max(most,q.y*toward),-Infinity),lip=all.filter(q=>q.y*toward>last-1)
   return new T.Vector3(0,last*toward,lip.reduce((sum,q)=>sum+q.z,0)/lip.length)
  }
  const middle=twelve.at(twelve.length).point
  const lip=cover?edge(cover.piece,-1):middle.clone().setY(middle.y-.5)
  const past=lip.y<0?six.length-six.nearest(lip):0
  const back=past>=11?six.at(six.length-(past-11)):twelve.at(twelve.nearest(lip)-(11-past))
  const atLip=lip.y<0?six.at(six.nearest(lip)):twelve.at(twelve.nearest(lip))
  const tLip=AXIS.clone().cross(atLip.normal).normalize()
  const lipNormal=tLip.multiplyScalar(-.8).addScaledVector(atLip.normal,.6).normalize()
  const out=cover?2:1.2
  return [
   {ride:lock??null,half:six,spot:{point:lock?edge(lock.piece,1):middle,normal:new T.Vector3(-.3,.95,0)}},
   {ride:cover??null,half:twelve,spot:{point:lip,normal:lipNormal}},
   {ride:cover??null,half:twelve,spot:{point:back.point.addScaledVector(back.normal,out+1.6),normal:back.normal}}
  ]
 }
 /** Where one of the spots is now. */
 spot(which:'catch'|'lip'|'back'):Spot{
  const {ride,half,spot:{point,normal}}=this.spots[['catch','lip','back'].indexOf(which)]
  let m:T.Matrix4
  if(ride){
   ride.piece.updateMatrix()
   m=ride.piece.matrix.clone().multiply(new T.Matrix4().compose(ride.position,ride.quaternion,ONE).invert())
  }else m=half.carry(half.length)
  return {point:point.clone().applyMatrix4(m),normal:normal.clone().transformDirection(m)}
 }
 /**
  * Where thumb and index finger hold the clasp once it is free to open, now: on its buttons,
  * or else on the flanks of the cover, the buckle or the last link. The thumb comes first.
  */
 get hold(){return this.opens?this.pinched:this.held.map(carried)}
 /** Where they hold the tail of a strap now. */
 get pinched():Spot[]{
  const {slid,back,off}=this
  if(!this.slips||slid>=1)return this.end.map(carried)
  return this.end.map(({move,spot},i)=>{
   const {point,normal}=this.atKeeper[i],wider=lerp(1,this.slides[0].wider,off)
   return carried({move,spot:{point:point.clone().setX(point.x*wider).lerp(spot.point,back),normal:normal.clone().lerp(spot.normal,back).normalize()}})
  })
 }
 /** The flank of the closed clasp beside its catch, for the finger that braces it. */
 get brace(){return carried({move:()=>this.halves[1].carry(this.halves[1].length),spot:this.beside})}
 private findHold():Held[]{
  const {cover,kind,watch,halves:[twelve,six]}=this
  if(this.buttons)return [-1,1].map(side=>{
   const {mesh}=this.pushers.find(p=>p.side===side)!,inside=()=>{
    const m=new T.Matrix4()
    for(let o:T.Object3D=mesh;o!==watch;o=o.parent!){o.updateMatrix();m.premultiply(o.matrix)}
    return m
   }
   const rest=inside(),back=rest.clone().invert(),{position}=(mesh as T.Mesh).geometry.attributes
   const point=new T.Vector3(),p=new T.Vector3(),box=new T.Box3()
   for(let i=0;i<position.count;i++)box.expandByPoint(p.fromBufferAttribute(position,i).applyMatrix4(rest))
   box.getCenter(point).setX(side>0?box.max.x:box.min.x)
   // Both fingers come in at a slant, the index finger from 6 o'clock and the thumb from 12. Each reaches past the middle, so its pad covers the button.
   point.y+=side*min(REACH,(box.max.y-box.min.y)*.45)
   return {move:()=>inside().multiply(back),spot:{point,normal:new T.Vector3(side,0,0)}}
  })
  const buckle=kind==='deployant',lip=this.spot('lip').point,{normal,point}=this.spot('back')
  const at=buckle?this.grip:{normal,point:lip.lerp(point.addScaledVector(normal,-2.4),.45)}
  const half=buckle?six:twelve,on=cover?[cover.piece]:[half.group,...this.rides.filter(r=>r.half===half).map(r=>r.piece)]
  const move=()=>{
   if(!cover)return half.carry(half.length)
   cover.piece.updateMatrix()
   return cover.piece.matrix.clone().multiply(new T.Matrix4().compose(cover.position,cover.quaternion,ONE).invert())
  }
  return [-1,1].map(side=>({move,spot:this.flank(on,at.point,at.normal,side,this.grip.width/2)}))
 }
 /** The outermost place of some parts on one side of the watch, where a plane across the band cuts them. All as they are when the band is closed. */
 private flank(parts:T.Object3D[],at:T.Vector3,up:T.Vector3,side:number,width:number):Spot{
  const inverse=this.watch.matrixWorld.clone().invert(),along=AXIS.clone().cross(up).normalize(),found:[x:number,h:number][]=[]
  for(const part of parts)part.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   const {index,attributes:{position}}=o.geometry as T.BufferGeometry,m=inverse.clone().multiply(o.matrixWorld)
   if('bindMatrix' in o)m.multiply(o.bindMatrix as T.Matrix4)
   const points=Array.from({length:position.count},(_,i)=>new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(m).sub(at)),off=points.map(p=>p.dot(along))
   const corner=(i:number)=>index?index.getX(i):i
   for(let i=0,n=index?.count??position.count;i<n;i++){
    const a=corner(i),b=corner(i%3<2?i+1:i-2)
    if(off[a]*off[b]>0||off[a]===off[b])continue
    const p=points[a].clone().lerp(points[b],off[a]/(off[a]-off[b])),h=p.dot(up)
    if(Math.abs(h)<5)found.push([p.x*side,h])
   }
  })
  const far=found.reduce((most,[x])=>max(most,x),0),edge=found.filter(([x])=>x>far-.4)
  if(far<width*.5)return {point:at.clone().setX(side*width),normal:new T.Vector3(side,0,0)}
  const h=(edge.reduce((most,[,v])=>max(most,v),-Infinity)+edge.reduce((least,[,v])=>min(least,v),Infinity))/2
  return {point:at.clone().addScaledVector(up,h).setX(side*far),normal:new T.Vector3(side,0,0)}
 }
 /** Where the band leaves the lugs at 12 o'clock. */
 get start(){return this.bangle?this.bangle.start:this.halves[0].start}
 /** How far the band pulls at the lugs. */
 get tug(){return this.drape.tug}
 /** Around the opened band and the case, in millimetres. */
 get girth(){return 2*this.start.y+this.halves.reduce((sum,h)=>sum+h.length,0)+this.pins.reduce((sum,p,i,all)=>i?sum+p.distanceTo(all[i-1]):0,0)}
 /** How far under the dial the closed clasp lies. */
 get depth(){return -max(...this.pins.map(p=>p.z))}

 private string(half:Half,i:number):Strand{
  const {drape,cover,leather}=this,strap=this.opens
  const hinge=strap?0:half.nearest(this.pins[i?this.pins.length-1:0])
  const end=strap?half.total*half.step:i||!cover?this.kind==='butterfly'?min(hinge-2.5,half.links):hinge-2.5:cover.at
  const count=Math.round(end/PITCH),stations=Array.from({length:count+1},(_,k)=>end*k/count)
  const {start,rest,side,restPoints}=half
  const before=drape.add(side*(start.y-cos(rest[0])*PITCH),start.z-sin(rest[0])*PITCH,0,true)
  const nodes=[before,...stations.map((s,k)=>{
   const {y,z}=restPoints[half.bone(s)]
   return drape.add(side*y,z,leather?1.4:1.9,!k)
  })]
  if(!strap){
   const pin=this.pins[i?this.pins.length-1:0]
   nodes.push(drape.add(pin.y,pin.z,.8))
   stations.push(end+Math.hypot(pin.y-drape.y[nodes[nodes.length-2]],pin.z-drape.z[nodes[nodes.length-2]]))
  }
  const angles:number[]=[]
  for(let k=1;k<nodes.length;k++){
   if(k>1)drape.rod(nodes[k-1],nodes[k])
   angles.push(drape.angle(nodes[k-1],nodes[k]))
  }
  if(!leather)for(let k=2;k<nodes.length;k++){
   // Links curl toward the wrist and hardly the other way. A cover also pivots on its last link.
   const hinge=!i&&!!cover&&k===nodes.length-1,rest=wrap(angles[k-1]-angles[k-2])
   this.limit(nodes[k-2],nodes[k-1],nodes[k],side,hinge?-.7:-.05,hinge?.7:.55,rest)
  }
  const pieces=angles.map((angle,k):Piece=>({a:nodes[k],b:nodes[k+1],rest:angle,at:[k?(stations[k-1]+stations[k])/2:0]})),tail:Strand['tail']=[]
  // The end link of a butterfly clasp is as stiff as any other, and hangs on the last one of the bracelet.
  if(this.kind==='butterfly'&&half.links<hinge-2.5)pieces[pieces.length-1].at=[end,half.length]
  if(this.kind==='deployant'&&i){
   // The strap lies flat in the buckle and turns with it. Behind that its tail hangs from the buckle's bar.
   const out=half.trace(tailShape(half,OUT,true)),bar=stations[stations.length-1],free=half.total*half.step-bar,steps=Math.round(free/8)
   pieces[pieces.length-1].at=[end,bar]
   let prior=nodes[nodes.length-2],last=nodes[nodes.length-1],turn=drape.angle(prior,last)
   for(let k=1,before=out[half.bone(bar)];k<=steps;k++){
    const station=bar+free*k/steps,{y,z}=restPoints[half.bone(station)],node=drape.add(side*y,z,1.4),rest=drape.angle(last,node),at=out[half.bone(station)]
    const open=atan2(at.z-before.z,side*(at.y-before.y))
    drape.rod(last,node)
    drape.joint(prior,last,node,-BEND*8,BEND*8,wrap(open-turn),.04)
    pieces.push({a:last,b:node,rest,at:[bar+free*(k-.5)/steps]})
    tail.push({node,station})
    prior=last;last=node;turn=open;before=at
   }
  }
  return {half,nodes,stations,rest:angles,pieces,tail}
 }
 /** Limit a turn. Positive is toward the wrist on a path that starts at the lugs of `side`. */
 private limit(a:number,b:number,c:number,side:number,low:number,high:number,rest:number){
  const inward=-side*rest,[l,h]=[min(low,inward-.01),max(high,inward+.01)]
  return this.drape.joint(a,b,c,side>0?-h:l,side>0?-l:h)
 }
 /** Leather keeps some of its curl and bends evenly. */
 private soften(){
  this.drape.drag=this.opens?9:6
  if(this.opens)this.braced=this.strands.flatMap(({half,nodes,stations})=>{
   if(half.back)return []
   // Keep some wrist curvature while the fingers hold the strap open. The halves for a small wrist spread more, or they land on the hand.
   const small=1-MathUtils.smoothstep(half.length,57,77),open=half.trace(half.rest.map((a,i)=>lerp(half.rest[0],a,lerp(.45,.28,small))+.1*small*MathUtils.smoothstep(i*half.step,0,12)))
   return stations.slice(1).map((s,k)=>{
    const {y,z}=open[half.bone(s)]
    // Toward its tip it gives way more easily, so it bends as a whole when it touches the hand.
    return {point:nodes[k+2],at:[half.side*y,z] as Point,firm:HELD*(1-.97*MathUtils.smoothstep(s,15,half.length+8))}
   })
  })
  for(const {half,nodes,stations,rest} of this.strands)for(let k=2;k<nodes.length;k++){
   const turn=half.back?0:wrap(rest[k-1]-rest[k-2])*(stations[k-1]>half.length?.15:.4),most=half.back?.7:BEND*PITCH
   this.drape.joint(nodes[k-2],nodes[k-1],nodes[k],-most,most,turn,half.back?.03:.12)
  }
 }
 /** The folded steel that joins both halves. */
 private fold(clasp:T.Object3D){
  const {drape,pins,strands:[twelve,six]}=this,last=pins.length-1
  const inner=pins.slice(1,last).map(p=>drape.add(p.y,p.z,this.kind==='butterfly'?1:.4))
  const first=twelve.nodes[twelve.nodes.length-1],end=six.nodes[six.nodes.length-1]
  this.hinges=[first,...inner,end]
  this.hinges.forEach((b,i)=>{if(i)drape.rod(this.hinges[i-1],b,bow(pins[i].distanceTo(pins[i-1])))})
  const path=[twelve.nodes[twelve.nodes.length-2],...this.hinges,six.nodes[six.nodes.length-2]]
  // Folded flat the blades lie on top of each other, and they open to one side only.
  // A buckle's frame tilts a quarter turn on its blade: any further, and it snaps over as the loop passes a small hand.
  const ranges:[number,number][]=this.kind==='deployant'?last===2?[[-1.2,1.2],[-3.1,-.05],[-.1,1.55]]:[[-.1,3.1],[-3.1,-.05],[-3.1,-.05],[-.1,1.55]]:last===2?[[-.1,3.1],[-3.1,-.12],[-.6,1.9]]:[[-.1,3.1],[-3.1,-.05],[-3.1,-.05],[-.1,3.1]]
  ranges.forEach(([low,high],i)=>{
   const [a,b,c]=path.slice(i,i+3),middle=-(low+high)/2,raw=drape.angle(b,c)-drape.angle(a,b)
   const shut=raw+2*pi*Math.round((middle-raw)/(2*pi)),joint=this.limit(a,b,c,1,low,high,shut)
   if(this.kind==='deployant'&&last===3&&i===1)this.latch={joint,low:joint.low,high:joint.high,shut}
  })
  if(this.wings.length)return
  // A cover may span only the middle of the bracelet, as on the Ballon Bleu. The blades don't narrow with it.
  const width=max(new T.Box3().setFromObject(clasp).getSize(new T.Vector3()).x,clasp.userData.width??0)*.56,material=metal(this.alloy(clasp),'polish')
  for(let i=1;i<=last;i++){
   const length=pins[i].distanceTo(pins[i-1]),toward=pins[i].y<pins[i-1].y?1:-1
   // The upper blade nests in the lower one.
   const g=new T.BoxGeometry(last===2&&i===1?width*.72:width,length+1.4,.55,1,16,1),{position}=g.attributes
   for(let k=0;k<position.count;k++){
    const t=position.getY(k)/length*2
    position.setZ(k,position.getZ(k)+toward*bow(length)*max(0,1-t*t))
   }
   g.computeVertexNormals()
   g.setAttribute('outward',new T.Float32BufferAttribute(Array.from({length:position.count*3},(_,k)=>+(k%3===2)),3))
   this.blades.push({mesh:this.steel(g,material),length})
  }
  if(this.base)this.bridge(material)
  for(const _ of this.hinges)this.knuckles.push(this.steel(new T.CylinderGeometry(.75,.75,width+.5,16).rotateZ(pi/2),material))
 }
 /** The buttons of a butterfly clasp stand on a bar across the centre plate. */
 private bridge(material:T.Material){
  const {pins,pushers,blades}=this,plate=blades[1].mesh,middle=pins[1].clone().add(pins[2]).multiplyScalar(.5)
  this.watch.updateMatrixWorld(true)
  const inverse=this.watch.matrixWorld.clone().invert(),button=pushers[0].mesh.getWorldPosition(new T.Vector3()).applyMatrix4(inverse)
  const height=middle.z-button.z,reach=Math.abs(button.x)-.55,sag=bow(blades[1].length)
  const box=(w:number,d:number,x:number,z:number)=>{
   const part=this.steel(new T.BoxGeometry(w,4.2,d).translate(x,0,z),material)
   part.visible=true
   plate.add(part)
  }
  box(reach*2,.55,0,sag)
  for(const side of [-1,1])box(.7,max(.6,height-sag+.6),side*reach,(height+sag)/2)
 }
 private steel(geometry:T.BufferGeometry,material:T.Material){
  if(!geometry.attributes.outward)geometry.setAttribute('outward',geometry.attributes.normal.clone())
  const mesh=new T.Mesh(geometry,material)
  mesh.castShadow=mesh.receiveShadow=true
  mesh.frustumCulled=false
  mesh.visible=false
  this.watch.add(mesh)
  return mesh
 }
 /** Blades are made of the metal of the band. */
 private alloy(clasp:T.Object3D):Alloy{
  let found:Alloy='steel'
  clasp.traverse(o=>{
   const [name]=o instanceof T.Mesh?(o.material as T.Material).name.split(' '):['']
   if(name in ALLOYS)found=name as Alloy
  })
  return found
 }
 /** Where thumb and finger take hold of the closed clasp, in the space of the watch. */
 private findGrip(tail=false):Grip{
  const [twelve,six]=this.halves,on=this.cover&&(this.lock??this.cover)
  this.watch.updateMatrixWorld(true)
  const inverse=this.watch.matrixWorld.clone().invert(),p=new T.Vector3()
  // On a strap they take the end of the tail, on a cover its lip, and else the middle.
  const {half,at}=this.loose,{point,normal}=tail?half.at(at):six.at(six.length-(this.lock&&this.cover?9:this.cover?5:0))
  if(tail&&half.back)normal.negate()
  let width=0,height=0
  if(this.buttons&&!tail){
   const [a,b]=this.pushers.map(({mesh})=>new T.Box3().setFromObject(mesh)),center=a.union(b).getCenter(new T.Vector3()).applyMatrix4(inverse)
   width=this.pushers.reduce((w,{mesh})=>max(w,Math.abs(mesh.getWorldPosition(new T.Vector3()).applyMatrix4(inverse).x)),0)+.5
   return {width:width*2,normal,point:center.setX(0)}
  }
  for(const part of on?[on.piece]:tail?[half.group]:[twelve.group,six.group])part.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   const {position}=o.geometry.attributes,m=inverse.clone().multiply(o.matrixWorld)
   for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i).applyMatrix4(m)
    if(p.z>point.z+8||Math.abs(p.y-point.y)>3)continue
    width=max(width,Math.abs(p.x))
    height=max(height,p.sub(point).dot(normal))
   }
  })
  return {width:width*2,normal,point:point.clone().addScaledVector(normal,height*.45)}
 }

 /** Let an open strap start hanging down along `fall`, instead of uncoiling from a closed loop. */
 hang(fall:T.Vector3){
  if(!this.opens)return
  const down=atan2(fall.z,fall.y)
  for(const {half,nodes,stations} of this.strands){
   let y=this.drape.y[nodes[1]],z=this.drape.z[nodes[1]]
   const out=half.side>0?half.rest[0]:pi-half.rest[0]
   for(let k=1;k<stations.length;k++){
    const step=stations[k]-stations[k-1],t=clamp(stations[k]/30,0,1)
    const angle=out+wrap(down-out)*t
    y+=cos(angle)*step;z+=sin(angle)*step
    this.drape.y[nodes[k+1]]=y;this.drape.z[nodes[k+1]]=z
   }
  }
 }
 /** A coil unwinds at its tip. Offset the hand's outline by the thickness
  * of the spring, then walk it at the original distance between ribs. */
 private coilShape(spring:Half,wall:Wall|null,closed:number){
  const {rest,restPoints,step}=spring
  if(!wall||closed===1)return rest
  const centre=Math.min(...restPoints.map(p=>p.z))/2
  const normals=wall.edge.map((_,i)=>{
   const a=i/wall.edge.length*2*pi,c=cos(a),s=sin(a)
   return {c,s,limit:wall.support(-c,s)+2.8-centre*s}
  })
  const curve=restPoints.map(({y,z},i)=>{
   const h=z-centre
   let scale=Infinity
   for(const {c,s,limit} of normals){
    const along=y*c+h*s
    if(along>0)scale=min(scale,limit/along)
   }
   const k=1+max(0,scale-1)*MathUtils.smoothstep(i*step,0,8)
   return new T.Vector2(k*y,centre+k*h)
  })
  // Smooth over several turns of the tubing so a knuckle can't kink one rib.
  const smoothed=curve.map((p,i)=>{
   const r=min(6,i,curve.length-1-i)
   const sum=p.clone()
   for(let k=1;k<=r;k++)sum.add(curve[i-k]).add(curve[i+k])
   return sum.multiplyScalar(1/(2*r+1))
  })
  const arc=new T.SplineCurve(smoothed)
  const length=max(arc.getLength(),spring.length)
  const path=restPoints.map((_,i)=>arc.getPointAt(i*step/length))
  const angles=rest.slice()
  for(let i=0;i<angles.length;i++){
   const a=path[max(0,i-1)],b=path[min(path.length-1,i+1)]
   const angle=atan2(b.y-a.y,b.x-a.x),before=i?angles[i-1]:rest[0]
   angles[i]=lerp(rest[i],before+wrap(angle-before),1-closed)
  }
  return angles
 }
 /** Move the clasp and let everything loose hang from it. */
 update(clasp:Clasp,room:Room){
  if(this.kind==='coil'){
   const [spring]=this.halves
   spring.pose(this.coilShape(spring,room.wall,clasp.closed))
   this.fill()
   return
  }
  if(this.bangle){
   const {hinge,open,arm,restPos,restQuat,matrix}=this.bangle
   const angle=this.bangle.angle=open*(1-clasp.closed)
   const rot=new T.Quaternion().setFromAxisAngle(AXIS,angle)
   matrix.compose(hinge.clone().sub(hinge.clone().applyQuaternion(rot)),rot,ONE)
   arm.quaternion.copy(rot).multiply(restQuat)
   arm.position.copy(restPos).sub(hinge).applyQuaternion(rot).add(hinge)
   arm.updateMatrix()
   for(const {piece,position,quaternion} of this.rides){
    if(piece.userData.half!==6)continue
    piece.quaternion.copy(rot).multiply(quaternion)
    piece.position.copy(position).sub(hinge).applyQuaternion(rot).add(hinge)
    piece.updateMatrix()
   }
   this.fill()
   return
  }
  const {drape,strands}=this,{closed}=clasp,shapes=this.halves.map(h=>h.back?peeled(h,clasp):h.side<0&&this.leather&&this.kind!=='velcro'?tailShape(h,clasp,this.kind==='deployant',this.tuck):h.rest)
  strands.forEach(({half,nodes,stations,tail},i)=>{
   if(shapes[i]===half.rest&&!tail.length)return
   const path=half.trace(shapes[i])
   if(tail.length){
    for(const {node,station} of tail){
     const {y,z}=path[half.bone(station)]
     drape.guide[node]=[half.side*y,z]
    }
    return
   }
   stations.forEach((s,k)=>{
    const {y,z}=path[half.bone(s)]
    drape.guide[nodes[k+1]]=[half.side*y,z]
   })
  })
  this.slid=clasp.tail
  const e=room.moved.elements,held=this.hinges[0]??0,last=this.pins.length-1
  // Leather is light for how stiff it is.
  const weight=this.opens?.6:this.leather?.7:1,{latch}=this
  if(latch)for(const end of ['low','high'] as const)latch.joint[end]=lerp(latch.shut+(end==='low'?-.02:.02),latch[end],clasp.wing)
  drape.move({
   seconds:room.seconds,turn:Math.atan2(e[6],e[5]),shift:[e[13],e[14]],fall:[room.fall.y*weight,room.fall.z*weight],
   wall:room.wall,follow:closed,
   holds:this.kind==='deployant'?[
    ...this.met([
     {point:this.hinges[last],at:this.swung(last,last-1,clasp.lift,latch?1.9:1.3),firm:clasp.hold},
     // The other half lies on the wrist until the tail is out of its way, and is back there before the tail comes down on it.
     ...strands[0].nodes.slice(2).map(point=>({point,at:drape.guide[point] as Point,firm:clasp.hold*(clasp.gather<1?1:1-MathUtils.smoothstep(clasp.lift,.6,.95))*.6}))
    ],clasp),
    ...latch&&clasp.gather>=1?[{point:held,at:this.swung(0,1,clasp.wing,1.2),firm:clasp.hold*Math.sign(clasp.wing)*.3}]:[],
    ...this.aside(clasp)
   ]:this.plated?this.met([
    // Thumb and index finger keep the centre plate where it is by its buttons, and springs push both wings up from it.
    ...[1,2].map(i=>({point:this.hinges[i],at:[this.pins[i].y,this.pins[i].z] as Point,firm:clasp.hold})),
    {point:held,at:this.swung(0,1,this.wing(clasp.lift,0),WING),firm:clasp.hold*.6},
    {point:this.hinges[3],at:this.swung(3,2,this.wing(clasp.lift,1),WING),firm:clasp.hold*.6}
   ],clasp):this.hinges.length?this.met([
    {point:held,at:this.raised(clasp.lift),firm:clasp.hold},
    // Springs push the other wing of a butterfly clasp open as well.
    ...(this.kind==='butterfly'?[{point:this.hinges[3],at:this.sprung(clasp.lift),firm:clasp.hold*.5}]:[]),
    // The lower blade stays on the wrist while the end of the bracelet comes around, or it would be pushed over to its other side.
    ...(this.kind==='fold'?[{point:this.hinges[1],at:[this.pins[1].y,this.pins[1].z] as Point,firm:clasp.hold*(1-clasp.gather)*LAID}]:[])
   ],clasp):this.braced.map(hold=>({...hold,firm:hold.firm*clasp.brace}))
  })
  strands.forEach(({half,pieces},i)=>{
   let last=half.back?half.rest[0]:0
   const before=this.bends[i],most=SWING*room.seconds,bend=this.bends[i]=pieces.map(({a,b,rest},k)=>{
    const raw=half.back?drape.angle(a,b):drape.angle(a,b)-rest
    last=raw+2*pi*Math.round((last-raw)/(2*pi))
    // A long clasp plate on a short link would whip around when the link snaps over.
    const far=before?last-before[k]:0
    if(Math.abs(far)<pi)last-=far-clamp(far,-most,most)
    return last
   })
   const turns=pieces.flatMap(({at},k)=>at.map(()=>bend[k])),at=pieces.flatMap(p=>p.at)
   let k=0
   half.pose(half.rest.map((angle,b)=>{
    const s=b*half.step
    while(k<at.length-2&&at[k+1]<s)k++
    const value=lerp(turns[k],turns[k+1],clamp((s-at[k])/(at[k+1]-at[k]),0,1))
    const free=half.back?value:angle+value*half.side
    return lerp(free,shapes[i][b],closed)
   }))
   if(!i)this.coverTurn=((half.back?bend[bend.length-1]-half.rest[half.rest.length-1]:bend[bend.length-1])*(1-closed))
  })
  this.slip()
  this.follow(clasp)
  this.unfold(clasp)
  this.fill()
 }
 /** How the hinges hung when the fingers met them, from how they want them: distances and angles around the watch, or for a centre plate its middle and the angles of plate and wings. */
 private hung:number[]|null=null
 /** Fingers take a hanging band where it is and bring it along. Even the lightest pull straight to its place would snatch it up. */
 private met(holds:Hold[],{hold,gather}:Clasp):Hold[]{
  if(!hold||gather>=1){
   this.hung=null
   return holds
  }
  const {drape:{y,z}}=this,now=holds.map(({point}):Point=>[y[point],z[point]]),goal=holds.map(({at})=>at)
  // An end goes around the wrist and blades swing around their hinges. Straight across, they would fold the wrong way and snap back.
  const [read,write]=this.plated?[swings,swung]:[rounds,placed],turns=(i:number)=>this.plated?i===2:i%2===1
  // Until they have a grip it still swings, and they go along with it.
  const want=read(goal)
  if(!this.hung||hold<GRIPPED)this.hung=read(now).map((v,i)=>(turns(i)?wrap(v-want[i]):v-want[i])/(1-gather))
  const off=this.hung
  const at=write(want.map((v,i)=>v+off[i]*(1-gather)),goal)
  return holds.map((h,i)=>({...h,at:at[i]}))
 }
 private coverTurn=0
 /** How far each link of both halves is turned from the closed band. */
 private bends:number[][]=[]
 /** Case first, then the band, then the clasp. */
 private shell:Shell[]=[]
 readonly plates:Plate[]=[]
 /** The part of `plates` that stands for the case, and for the band. */
 readonly case:Plate[]=[]
 readonly band:Plate[]=[]
 /** The first plate of each half, at the lugs. */
 readonly roots:Plate[]=[]
 private held:Held[]=[]
 private end:Held[]=[]
 private beside:Spot={point:new T.Vector3(),normal:new T.Vector3(1,0,0)}
 private spots:{ride:Ride|null;half:Half;spot:Spot}[]=[]
 /** Where the fingers bring the first hinge: up from the wrist and toward 12 o'clock. */
 private raised(lift:number):Point{
  const [pin]=this.pins
  if(!pin)return [0,0]
  const wide=this.kind==='fold'?1:.8
  return [pin.y+16*wide*lift*lift,pin.z-26*wide*lift]
 }
 /** A finger keeps the tail out of the way while the other half goes under it, most firmly on a short strap. */
 private aside({clear,hold}:Clasp):Hold[]{
  const {half,tail}=this.strands[1],bar=this.hinges[this.hinges.length-1],{y,z}=this.drape,firm=lerp(.8,.25,MathUtils.smoothstep(half.length,57,77))
  if(!clear||!tail.length)return []
  const {node,station}=tail[tail.length-1],far=station-half.length
  return [{point:node,at:[y[bar]+far*.75,z[bar]-far*.6],firm:Math.max(hold,.25)*clear*firm}]
 }
 /** Where a hinge goes when its blade swings away from the wrist around another, up to `most` radians. */
 private swung(end:number,around:number,part:number,most:number):Point{
  const {y,z}=this.pins[around],from=this.pins[end],turn=part*most*Math.sign(from.y-y)
  const [dy,dz]=[from.y-y,from.z-z],c=cos(turn),s=sin(turn)
  return [y+c*dy+s*dz,z+c*dz-s*dy]
 }
 /** How far a wing is up. The one whose end lies over the other goes first, and comes down last. */
 private wing(lift:number,half:number){return clamp(lift*1.25-(half===this.upper?0:.25),0,1)}
 private sprung(lift:number):Point{
  const pin=this.pins[3]
  return [pin.y-5*lift,pin.z-13*lift]
 }
 private follow(clasp:Clasp){
  const strap=this.opens
  for(const ride of this.rides){
   const {piece,half,at,position,quaternion}=ride
   const open=(piece.userData.open as number|undefined)??0
   let turn=0
   if(ride===this.cover)turn=this.coverTurn-(half.turn(at))
   else if(ride===this.lock)turn=open*clasp.catch
   else if(strap)turn=open*.6*clasp.draw
   const hinge=new T.Quaternion(),from=position.clone()
   if(open&&this.kind==='buckle'&&piece.name==='buckle-pin')from.add(this.unpin(piece,open,clasp,hinge).applyQuaternion(quaternion))
   else hinge.setFromAxisAngle(AXIS,turn)
   new T.Matrix4().compose(from,quaternion.clone().multiply(hinge),ONE).premultiply(half.carry(at)).decompose(piece.position,piece.quaternion,piece.scale)
  }
  for(const {mesh,x,side} of this.pushers)mesh.position.x=x-side*.5*clasp.press
 }
 /** Where the pin of a buckle comes out of its hole, and from there to its tip, in its own space. */
 private peg:{hole:T.Vector3;out:T.Vector3}|null=null
 /** The pin tips up in its hole and the strap comes off it. It folds back over its bar when the strap has left the buckle, or it would cut through the leather. Sets its turn, and returns how far it has moved. */
 private unpin(piece:T.Object3D,open:number,{pin,closed}:Clasp,turn:T.Quaternion){
  if(!this.peg){
   // It points to 6 o'clock, and away from the wrist is down.
   const points:T.Vector3[]=[]
   piece.updateWorldMatrix(true,true)
   const inverse=piece.matrixWorld.clone().invert()
   piece.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const {position}=o.geometry.attributes,m=inverse.clone().multiply(o.matrixWorld)
    for(let i=0;i<position.count;i++)points.push(new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(m))
   })
   const {min:a,max:b}=new T.Box3().setFromPoints(points),tip=points.filter(p=>p.y<a.y+.6),hole=new T.Vector3(0,b.y-1.2,b.z-1.1)
   this.peg={hole,out:new T.Vector3(0,a.y,tip.reduce((sum,p)=>sum+p.z,0)/tip.length).sub(hole)}
  }
  const {hole,out}=this.peg,back=1-MathUtils.smoothstep(closed,.6,1),up=MathUtils.smootherstep(pin,0,.55),off=MathUtils.smootherstep(pin,.45,1)
  turn.setFromAxisAngle(AXIS,lerp(TIPPED*up,open,back))
  const way=out.clone().applyQuaternion(turn),shift=hole.clone().sub(hole.clone().applyQuaternion(turn)).addScaledVector(way,-1.2*off)
  // It stays low while it turns.
  shift.z+=max(0,-way.z*(1-1.2*off))*back
  return shift.multiplyScalar(1-back)
 }
 private unfold({closed,catch:open}:Clasp){
  const {pins,hinges,blades,drape}=this
  if(!hinges.length)return
  const last=pins.length-1,[twelve,six]=this.halves
  const joints=pins.map((p,i)=>new T.Vector3(0,lerp(drape.y[hinges[i]],p.y,closed),lerp(drape.z[hinges[i]],p.z,closed)))
  // The outer hinges sit in parts that have been posed already.
  if(this.cover){
   const {piece,position,quaternion}=this.cover
   piece.updateMatrix()
   joints[0].copy(pins[0]).applyMatrix4(new T.Matrix4().compose(position,quaternion,ONE).invert()).applyMatrix4(piece.matrix)
  }else joints[0].copy(pins[0]).applyMatrix4(twelve.carry(twelve.nearest(pins[0])))
  joints[last].copy(pins[last]).applyMatrix4(six.carry(six.nearest(pins[last])))
  const shown=open>.05||joints[0].distanceTo(joints[last])-pins[0].distanceTo(pins[last])>1.5
  blades.forEach(({mesh,length},i)=>{
   const along=joints[i+1].clone().sub(joints[i])
   mesh.visible=shown
   mesh.position.copy(joints[i]).addScaledVector(along,.5)
   mesh.rotation.x=atan2(along.z,along.y)
   mesh.scale.y=along.length()/length
  })
  this.knuckles.forEach((mesh,i)=>{mesh.visible=shown;mesh.position.copy(joints[i])})
  for(const {ride:{piece,position},from,to} of this.wings){
   const shut=pins[to].clone().sub(pins[from]),now=joints[to].clone().sub(joints[from]),turn=new T.Quaternion().setFromAxisAngle(AXIS,atan2(now.z,now.y)-atan2(shut.z,shut.y))
   piece.quaternion.copy(turn)
   piece.position.copy(position).sub(pins[from]).applyQuaternion(turn).add(joints[from])
  }
  if(this.base){
   // The centre plate carries the buttons.
   const {piece,position}=this.base,rest=atan2(pins[2].z-pins[1].z,pins[2].y-pins[1].y),turn=atan2(joints[2].z-joints[1].z,joints[2].y-joints[1].y)-rest
   const middle=pins[1].clone().add(pins[2]).multiplyScalar(.5),q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),turn)
   piece.quaternion.copy(q)
   piece.position.copy(position).sub(middle).applyQuaternion(q).add(joints[1].clone().add(joints[2]).multiplyScalar(.5))
  }
 }
 /** Where the tail of a strap has gone, from the place it has when worn. */
 get tail(){
  if(this.bangle)return this.bangle.matrix.clone()
  const {half,at}=this.loose
  if(this.slips&&this.slid<1){
   // On its way along the keepers, the hand goes over a strap that is still closed.
   const [twelve]=this.halves
   return twelve.frame(this.reached).multiply(twelve.frame(2*twelve.length-at).invert())
  }
  return half.carry(at)
 }
 /** Continuous angle that the strap tail has turned around X from its closed pose. */
 get tailTurn(){
  if(this.bangle)return this.bangle.angle
  const {half,at}=this.loose
  return half.side*half.turn(at)
 }
 /** How the buckle has moved from the place it has when worn. */
 get buckle(){
  const [,six]=this.halves
  return six.carry(six.length)
 }
 /** Continuous angle that the buckle has turned around X from its closed pose. */
 get buckleTurn(){
  const [,six]=this.halves
  return six.side*six.turn(six.length)
 }
 /** Put the original meshes back, closed. */
 dispose(){
  if(this.bangle){
   this.bangle.arm.position.copy(this.bangle.restPos)
   this.bangle.arm.quaternion.copy(this.bangle.restQuat)
   this.bangle.arm.updateMatrix()
  }
  this.halves.forEach(h=>h.dispose())
  for(const {piece,position,quaternion} of this.rides){
   piece.position.copy(position); piece.quaternion.copy(quaternion); piece.scale.setScalar(1)
  }
  for(const {mesh,x} of this.pushers)mesh.position.x=x
  for(const mesh of [...this.blades.map(b=>b.mesh),...this.knuckles]){
   mesh.removeFromParent()
   mesh.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
  }
  this.blades.length=this.knuckles.length=0
 }
}
/** How far the wings of a butterfly clasp swing up from the centre plate, in radians. */
const WING=1.75
/** How far the pin of a buckle tips up before it leaves its hole, in radians. */
const TIPPED=1.05
/** How firmly the lower blade is kept on the wrist meanwhile. */
const LAID=.3
/** How firm a hold is a grip. */
const GRIPPED=.4
/** Blades are as round as the wrist. */
const bow=(length:number)=>length*length/300
const ONE=new T.Vector3(1,1,1)
/** The tail of a deployant strap out of its keepers. */
const OUT={tail:1,peel:1,draw:0}
const wrap=(angle:number)=>angle-2*pi*Math.round(angle/(2*pi))
/** Places as distances and angles around the middle of the watch, and back. */
const rounds=(at:Point[])=>at.flatMap(([y,z])=>[Math.hypot(y,z),atan2(z,y)])
const placed=(v:number[],like:Point[])=>like.map((_,i):Point=>[cos(v[2*i+1])*v[2*i],sin(v[2*i+1])*v[2*i]])
/** The hinges of a butterfly clasp, given as its two on the centre plate, then the ends of both wings: the middle of the plate, its angle, and how far each wing is turned from lying straight on. */
function swings([p,q,a,b]:Point[]):number[]{
 const angle=([y,z]:Point,[v,w]:Point)=>atan2(w-z,v-y),plate=angle(p,q)
 // A wing opens to one side only, so its turn is counted within that side.
 const side=(turn:number,middle:number)=>middle+wrap(turn-middle)
 return [(p[0]+q[0])/2,(p[1]+q[1])/2,plate,side(angle(p,a)-plate-pi,WING_SIDE),side(angle(q,b)-plate,-WING_SIDE)]
}
/** Back to places, as far apart as in `like`. */
function swung([y,z,plate,first,second]:number[],like:Point[]):Point[]{
 const far=(i:number,k:number)=>Math.hypot(like[i][0]-like[k][0],like[i][1]-like[k][1]),half=far(0,1)/2
 const p:Point=[y-cos(plate)*half,z-sin(plate)*half],q:Point=[y+cos(plate)*half,z+sin(plate)*half]
 const out=([v,w]:Point,angle:number,length:number):Point=>[v+cos(angle)*length,w+sin(angle)*length]
 return [p,q,out(p,plate+pi+first,far(0,2)),out(q,plate+second,far(1,3))]
}
/** The middle of the range in which the 12 o'clock wing turns against the plate. The other one mirrors it. */
const WING_SIDE=-pi/2

/** The frame of a buckle reaches this many mm to both sides of its middle. The strap stays flat in it. */
const BAR=8
/** The 6 o'clock half of a strap while its tail comes free and out of the buckle. */
function tailShape(half:Half,{tail,peel,draw}:Pick<Clasp,'tail'|'peel'|'draw'>,loose=false,tuck?:Tuck):Shape{
 const {length,step,total,rest}=half
 if(tuck){
  if(!tail&&!peel&&!draw)return rest
  // Between pin and slot the tail arches up until its end is free. Then it is bent away from the wrist.
  const from=length+tuck.from,hump=arch(half,rest,from,length+tuck.to,tail*tuck.slack,1.3),root=Math.round(from/step)
  const out=hump.map((angle,i)=>i<=root?angle:lerp(angle,hump[root]+1.9*MathUtils.smoothstep(i*step,from,from+16),peel))
  return arch(half,out,0,length,draw*5,.35)
 }
 if(!peel&&!draw)return rest
 const from=length+BAR,curl=Math.abs(rest[rest.length-1]-rest[Math.round(from/step)]),lift=loose?.32:Math.min(.85,curl+.45)
 const out=rest.map((angle,i)=>{
  if(i*step<=from)return angle
  // Fingers lift it off in an arch, and its end droops. On a buckle that stays closed nobody holds it, so it only comes a little loose.
  return angle+lift*peel*MathUtils.smoothstep(i*step,from,from+16)
 })
 // At last the strap is pushed back under the far bar, and bulges until its tip is out.
 return arch(half,out,0,length-BAR-2,draw*(total*step-length+LEFT),.35)
}
/** How far the tip of the tail is beyond the middle of the buckle, or short of it, when the halves part, in mm. */
const LEFT=2
/** The half of a strap that sticks to itself: peeled off from its tip on, straightened and drawn back through the ring. */
function peeled(half:Half,{tail,peel,pin,draw}:Pick<Clasp,'tail'|'peel'|'pin'|'draw'>):Shape{
 const {length,step,total,rest}=half
 if(!tail&&!peel)return rest
 // Behind this place the strap is free. It keeps part of its curl and bends away over a few millimetres.
 // Interpolate the release point between bones. Snapping it to a bone
 // jerks the free end each time another millimetre comes loose.
 const root=length+4,front=lerp(total*step+8,root,tail*.75+peel*.25)
 const at=clamp(front/step,0,total),i0=Math.floor(at),angle=lerp(rest[i0],rest[min(i0+1,total)],at-i0),out=new Float32Array(rest)
 for(let i=i0+1;i<=total;i++)out[i]=lerp(angle,rest[i],.35)-lerp(1.7,2.5,pin)*(1-Math.exp(-(i-at)*step/11))
 return arch(half,out,0,length,draw*36,.35)
}
/**
 * A band with `slack` millimetres pushed in between two stations, which stay where they are. Both ends lift
 * off by an angle. In between the band keeps its own curve and takes the extra turn evenly, as leather does.
 */
function arch(half:Half,shape:Shape,s0:number,s1:number,slack:number,lift:number):Shape{
 const {step,total}=half,i0=Math.round(s0/step),i1=Math.round(s1/step),shift=Math.round(slack/step)
 if(!shift)return shape
 const path=half.trace(shape),span=i1-i0,across=path[i1].y-path[i0].y,up=path[i1].z-path[i0].z
 let more=0,skew=0,angles:number[]=[]
 // Let the slack in bit by bit, so the bow grows out of the band and never turns over.
 const parts=Math.ceil(shift/3)
 for(let part=1;part<=parts;part++){
  const now=slack*part/parts,run=span+shift*part/parts,length=run*step,ends=lift*min(1,now/10)
  for(let round=0;round<4;round++){
   const sum=[0,0,0,0,0,0]
   angles=Array.from({length:PARTS+1},(_,k)=>{
    const u=k/PARTS,at=i0+u*span,low=min(Math.floor(at),total-1),bow=4*u*(1-u),lean=bow*(1-2*u)
    const angle=lerp(shape[low],shape[low+1],at-low)+ends*(1-u-(i0?u:0))+more*bow+skew*lean,weight=length/PARTS*(k%PARTS?1:.5),c=cos(angle)*weight,s=sin(angle)*weight
    ;[c,s,-s*bow,-s*lean,c*bow,c*lean].forEach((v,j)=>{sum[j]+=v})
    return angle
   })
   const [y,z,a,b,c,d]=sum,det=a*d-b*c
   if(Math.abs(det)<1e-6)break
   more+=clamp((d*(across-y)-b*(up-z))/det,-.6,.6)
   skew+=clamp((a*(up-z)-c*(across-y))/det,-.6,.6)
  }
 }
 const out=new Float32Array(total+1),run=span+shift
 for(let i=0;i<=total;i++){
  if(i<i0)out[i]=shape[i]
  else if(i>=i0+run)out[i]=shape[i-shift]
  else{
   const at=(i-i0)/run*PARTS,low=min(Math.floor(at),PARTS-1)
   out[i]=lerp(angles[low],angles[low+1],at-low)
  }
 }
 return out
}
/** Steps along a bow of leather. */
const PARTS=48
