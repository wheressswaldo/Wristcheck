import * as T from 'three'
import {Drape,Wall} from './drape.ts'
import type {Hold,Point} from './drape.ts'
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

class Half {
 readonly group:T.Object3D
 /** To the middle of the clasp. */
 readonly length:number
 /** Bones up to there. A strap's tail has more. */
 readonly count:number
 readonly total:number
 /** Where the band leaves the lugs. */
 readonly start:T.Vector3
 readonly rest:Shape
 readonly side:1|-1
 readonly step:number
 private bones:T.Bone[]=[]
 private skeleton:T.Skeleton
 private swapped:[T.Mesh,T.SkinnedMesh][]=[]
 readonly restPoints:T.Vector3[]=[]

 constructor(group:T.Object3D){
  this.group=group
  this.side=group.name==='band-6'?-1:1
  const path=group.userData.path as Path
  this.length=path.length
  this.count=Math.ceil(path.length)
  this.step=path.length/this.count
  this.start=path.at(0)
  let end=path.length
  for(const mesh of group.children){
   const station=mesh instanceof T.Mesh&&mesh.geometry.attributes.station as T.BufferAttribute|undefined
   if(station)for(let i=0;i<station.count;i++)end=max(end,station.getX(i))
  }
  this.total=Math.ceil(end/this.step-1e-3)
  // The tail lies over the other half, which is this one mirrored.
  const at=(s:number)=>{
   if(s<=path.length)return path.at(max(0,s))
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
  this.skeleton=new T.Skeleton(this.bones,inverses)
  for(const mesh of [...group.children])if(mesh instanceof T.Mesh&&mesh.geometry.attributes.station)this.skin(mesh)
 }
 private skin(mesh:T.Mesh){
  const g=mesh.geometry as T.BufferGeometry
  if(!g.attributes.skinIndex){
   const station=g.attributes.station,index=new Uint16Array(station.count*4),weight=new Float32Array(station.count*4)
   for(let i=0;i<station.count;i++){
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
  for(const [i,bone] of this.bones.entries()){
   bone.position.copy(path[i])
   bone.rotation.x=shape[i]-this.rest[i]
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
/** A plate that stands for a part of the watch. */
interface Shell {plate:Plate;matrix:()=>T.Matrix4}
/** A place on the clasp for a fingertip, with the way out of the surface, in the space of the watch. */
export interface Spot {point:T.Vector3;normal:T.Vector3}

/** Half of the band as a chain of points. */
interface Strand {half:Half;nodes:number[];stations:number[];rest:number[]}
interface Ride {piece:T.Object3D;half:Half;at:number;position:T.Vector3;quaternion:T.Quaternion}
interface Blade {mesh:T.Mesh;length:number}

/**
 * How the band is fastened. A `fold` has two blades that open in a V, under a
 * cover or, on the Day-Date, under the links. A `butterfly` has a centre plate
 * with a blade at each end. A `buckle` has a pin through a strap.
 */
export type Fastening='fold'|'butterfly'|'buckle'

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
 /** Strap: tail drawn out of the keepers, bent away, pin swung out, and the strap drawn through the buckle. */
 tail:number
 peel:number
 pin:number
 draw:number
 /** Keeps the buckle half of a strap out of the way of the wrist while the watch comes down on it. */
 brace:number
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
/** Tail that is drawn back to clear both keepers. */
const TAIL=30
/** The fastest a link turns against the case, in radians per second. */
const SWING=14

export class BandRig {
 readonly watch:T.Object3D
 readonly kind:Fastening
 /** Has a safety catch or a lever to lift before the clasp opens. */
 readonly latched:boolean
 readonly buttons:boolean
 readonly grip:{width:number;normal:T.Vector3;point:T.Vector3}
 private halves:Half[]
 private strands:Strand[]
 private rides:Ride[]=[]
 private cover:Ride|undefined
 private lock:Ride|undefined
 private base:Ride|undefined
 private pushers:{mesh:T.Object3D;x:number;side:number}[]=[]
 private blades:Blade[]=[]
 private knuckles:T.Mesh[]=[]
 /** Hinges of the clasp, closed, and their points in the drape. */
 private pins:T.Vector3[]
 private hinges:number[]=[]
 private drape=new Drape()
 /** Both halves of a strap, half opened. */
 private braced:Hold[]=[]

 constructor(watch:T.Object3D){
  this.watch=watch
  const clasp=watch.getObjectByName('clasp')
  if(!clasp)throw Error('A watch without a clasp cannot be opened')
  this.halves=['band-12','band-6'].map(name=>new Half(watch.getObjectByName(name)!))
  for(const piece of clasp.children){
   const half=this.halves[piece.userData.half===6?1:0]
   this.rides.push({piece,half,at:half.nearest(piece.position),position:piece.position.clone(),quaternion:piece.quaternion.clone()})
  }
  clasp.traverse(o=>{if(o.name==='pusher')this.pushers.push({mesh:o,x:o.position.x,side:o.userData.side as number})})
  const find=(name:string)=>this.rides.find(r=>r.piece.name===name)
  this.pins=(clasp.userData.fold as T.Vector3[]|undefined)?.map(p=>p.clone())??[]
  this.kind=find('buckle-pin')?'buckle':this.pins.length===3?'fold':'butterfly'
  const cover=find('clasp-cover')
  this.cover=this.kind==='fold'&&cover?.half===this.halves[0]?cover:undefined
  const lock=find('clasp-lock')
  this.lock=lock?.piece.userData.open?lock:undefined
  this.latched=!!this.lock
  this.buttons=this.pushers.length>0
  this.base=find('clasp-base')
  this.strands=this.halves.map((half,i)=>this.string(half,i))
  if(this.kind==='buckle')this.soften()
  else this.fold(clasp)
  this.grip=this.findGrip()
  this.enclose()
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
  const others=new Set<T.Object3D>([this.halves[0].group.parent!,...this.blades.map(b=>b.mesh),...this.knuckles])
  watch.children.forEach(o=>{if(!others.has(o))parts(o,inverse,points)})
  const {min:{z:low},max:{z:high}}=new T.Box3().setFromPoints(points),tall=(high-low)/3
  for(const p of points)slabs[clamp(Math.floor((p.z-low)/tall),0,2)].push(p)
  slabs.forEach((slab,i)=>add(new Plate(slab.map(p=>new T.Vector2(p.x,p.y)),low+i*tall,low+(i+1)*tall),()=>still,this.case))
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
  this.spots=this.findSpots()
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
  const {lock,cover,halves:[twelve,six]}=this,inverse=this.watch.matrixWorld.clone().invert(),p=new T.Vector3()
  const edge=(root:T.Object3D,toward:1|-1)=>{
   const all:T.Vector3[]=[]
   root.traverse(o=>{
    if(!(o instanceof T.Mesh)||o instanceof T.SkinnedMesh)return
    const {position}=o.geometry.attributes,m=inverse.clone().multiply(o.matrixWorld)
    for(let i=0;i<position.count;i++)if(Math.abs(p.fromBufferAttribute(position,i).applyMatrix4(m).x)<5)all.push(p.clone())
   })
   const last=all.reduce((most,q)=>max(most,q.y*toward),-Infinity),lip=all.filter(q=>q.y*toward>last-1)
   return new T.Vector3(0,last*toward,lip.reduce((sum,q)=>sum+q.z,0)/lip.length)
  }
  const middle=twelve.at(twelve.length).point
  const lip=cover?edge(cover.piece,-1):middle.clone().setY(middle.y-.5)
  const back=twelve.at(twelve.nearest(lip)-11)
  const out=cover?2:1.2
  return [
   {ride:lock??null,half:six,spot:{point:lock?edge(lock.piece,1):middle,normal:new T.Vector3(-.3,.95,0)}},
   {ride:cover??null,half:twelve,spot:{point:lip,normal:new T.Vector3(0,-.8,-.6)}},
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
 /** Where the band leaves the lugs at 12 o'clock. */
 get start(){return this.halves[0].start}
 /** How far the band pulls at the lugs. */
 get tug(){return this.drape.tug}
 /** Around the opened band and the case, in millimetres. */
 get girth(){return 2*this.start.y+this.halves.reduce((sum,h)=>sum+h.length,0)+this.blades.reduce((sum,b)=>sum+b.length,0)}

 private string(half:Half,i:number):Strand{
  const {drape,cover}=this,strap=this.kind==='buckle'
  const end=strap?half.total*half.step:i||!cover?half.nearest(this.pins[i?this.pins.length-1:0])-2.5:cover.at
  const count=Math.round(end/PITCH),stations=Array.from({length:count+1},(_,k)=>end*k/count)
  const {start,rest,side,restPoints}=half
  const before=drape.add(side*(start.y-cos(rest[0])*PITCH),start.z-sin(rest[0])*PITCH,0,true)
  const nodes=[before,...stations.map((s,k)=>{
   const {y,z}=restPoints[half.bone(s)]
   return drape.add(side*y,z,strap?1.4:1.9,!k)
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
  if(!strap)for(let k=2;k<nodes.length;k++){
   // Links curl toward the wrist and hardly the other way. A cover also pivots on its last link.
   const hinge=!i&&!!cover&&k===nodes.length-1,rest=wrap(angles[k-1]-angles[k-2])
   this.limit(nodes[k-2],nodes[k-1],nodes[k],side,hinge?-.7:-.05,hinge?.7:.55,rest)
  }
  return {half,nodes,stations,rest:angles}
 }
 /** Limit a turn. Positive is toward the wrist on a path that starts at the lugs of `side`. */
 private limit(a:number,b:number,c:number,side:number,low:number,high:number,rest:number){
  const inward=-side*rest,[l,h]=[min(low,inward-.01),max(high,inward+.01)]
  this.drape.joint(a,b,c,side>0?-h:l,side>0?-l:h)
 }
 /** Leather keeps some of its curl and bends evenly. */
 private soften(){
  this.drape.drag=9
  this.braced=this.strands.flatMap(({half,nodes,stations})=>{
   const open=half.trace(half.rest.map(a=>lerp(half.rest[0],a,.35)))
   return stations.slice(1).map((s,k)=>{
    const {y,z}=open[half.bone(s)]
    return {point:nodes[k+2],at:[half.side*y,z] as Point,firm:0}
   })
  })
  for(const {half,nodes,stations,rest} of this.strands)for(let k=2;k<nodes.length;k++){
   const turn=wrap(rest[k-1]-rest[k-2])*(stations[k-1]>half.length?.15:.4)
   this.drape.joint(nodes[k-2],nodes[k-1],nodes[k],-.7,.7,turn,.12)
  }
 }
 /** The folded steel that joins both halves. */
 private fold(clasp:T.Object3D){
  const {drape,pins,strands:[twelve,six]}=this,last=pins.length-1
  const inner=pins.slice(1,last).map(p=>drape.add(p.y,p.z,.4))
  const first=twelve.nodes[twelve.nodes.length-1],end=six.nodes[six.nodes.length-1]
  this.hinges=[first,...inner,end]
  this.hinges.forEach((b,i)=>{if(i)drape.rod(this.hinges[i-1],b,bow(pins[i].distanceTo(pins[i-1])))})
  const path=[twelve.nodes[twelve.nodes.length-2],...this.hinges,six.nodes[six.nodes.length-2]]
  // Folded flat the blades lie on top of each other, and they open to one side only.
  const ranges:[number,number][]=last===2?[[-.1,3.1],[-3.1,-.12],[-.6,1.9]]:[[-.1,3.1],[-3.1,-.05],[-3.1,-.05],[-.1,3.1]]
  ranges.forEach(([low,high],i)=>{
   const [a,b,c]=path.slice(i,i+3),middle=-(low+high)/2,raw=drape.angle(b,c)-drape.angle(a,b)
   this.limit(a,b,c,1,low,high,raw+2*pi*Math.round((middle-raw)/(2*pi)))
  })
  const width=new T.Box3().setFromObject(clasp).getSize(new T.Vector3()).x*.56,material=metal(this.alloy(clasp),'polish')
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
 private findGrip(){
  const [twelve,six]=this.halves,on=this.cover&&(this.lock??this.cover)
  this.watch.updateMatrixWorld(true)
  const inverse=this.watch.matrixWorld.clone().invert(),p=new T.Vector3()
  // On a strap they take the end of the tail, on a cover its lip, and else the middle.
  const {point,normal}=six.at(this.kind==='buckle'?six.length+TAIL:six.length-(this.lock&&this.cover?9:this.cover?5:0))
  let width=0,height=0
  if(this.buttons){
   const [a,b]=this.pushers.map(({mesh})=>new T.Box3().setFromObject(mesh)),center=a.union(b).getCenter(new T.Vector3()).applyMatrix4(inverse)
   width=this.pushers.reduce((w,{mesh})=>max(w,Math.abs(mesh.getWorldPosition(new T.Vector3()).applyMatrix4(inverse).x)),0)+.5
   return {width:width*2,normal,point:center.setX(0)}
  }
  for(const part of on?[on.piece]:this.kind==='buckle'?[six.group]:[twelve.group,six.group])part.traverse(o=>{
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

 /** Move the clasp and let everything loose hang from it. */
 update(clasp:Clasp,room:Room){
  const {drape,strands}=this,{closed}=clasp,shapes=this.halves.map(h=>h.side<0&&this.kind==='buckle'?tailShape(h,clasp):h.rest)
  strands.forEach(({half,nodes,stations},i)=>{
   if(shapes[i]===half.rest)return
   const path=half.trace(shapes[i])
   stations.forEach((s,k)=>{
    const {y,z}=path[half.bone(s)]
    drape.guide[nodes[k+1]]=[half.side*y,z]
   })
  })
  const e=room.moved.elements,held=this.hinges[0]??0
  // Leather is light for how stiff it is.
  const weight=this.kind==='buckle'?.3:1
  drape.move({
   seconds:room.seconds,turn:Math.atan2(e[6],e[5]),shift:[e[13],e[14]],fall:[room.fall.y*weight,room.fall.z*weight],
   wall:room.wall,follow:closed,
   holds:this.hinges.length?[
    {point:held,at:this.raised(clasp.lift),firm:clasp.hold},
    // Springs push the other wing of a butterfly clasp open as well.
    ...(this.kind==='butterfly'?[{point:this.hinges[3],at:this.sprung(clasp.lift),firm:clasp.hold*.5}]:[])
   ]:this.braced.map(hold=>({...hold,firm:.005*clasp.brace}))
  })
  strands.forEach(({half,nodes,stations,rest},i)=>{
   let last=0
   const before=this.bends[i],most=SWING*room.seconds,bend=this.bends[i]=rest.map((angle,k)=>{
    const raw=drape.angle(nodes[k],nodes[k+1])-angle
    last=raw+2*pi*Math.round((last-raw)/(2*pi))
    // A long clasp plate on a short link would whip around when the link snaps over.
    const far=before?last-before[k]:0
    if(Math.abs(far)<pi)last-=far-clamp(far,-most,most)
    return last
   })
   const at=[0,...stations.slice(1).map((s,k)=>(s+stations[k])/2)]
   let k=0
   half.pose(half.rest.map((angle,b)=>{
    const s=b*half.step
    while(k<at.length-2&&at[k+1]<s)k++
    const free=lerp(bend[k],bend[k+1],clamp((s-at[k])/(at[k+1]-at[k]),0,1))*half.side
    return lerp(angle+free,shapes[i][b],closed)
   }))
   if(!i)this.coverTurn=(bend[bend.length-1]*(1-closed))
  })
  this.follow(clasp)
  this.unfold(clasp)
  this.fill()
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
 private spots:{ride:Ride|null;half:Half;spot:Spot}[]=[]
 /** Where the fingers bring the first hinge: up from the wrist and toward 12 o'clock. */
 private raised(lift:number):Point{
  const [pin]=this.pins
  if(!pin)return [0,0]
  const wide=this.kind==='fold'?1:.8
  return [pin.y+16*wide*lift*lift,pin.z-26*wide*lift]
 }
 private sprung(lift:number):Point{
  const pin=this.pins[3]
  return [pin.y-5*lift,pin.z-13*lift]
 }
 private follow(clasp:Clasp){
  const strap=this.kind==='buckle'
  for(const ride of this.rides){
   const {piece,half,at,position,quaternion}=ride
   const open=(piece.userData.open as number|undefined)??0
   let turn=0
   if(ride===this.cover)turn=this.coverTurn-(half.turn(at))
   else if(ride===this.lock)turn=open*clasp.catch
   else if(strap)turn=open*(piece.name==='buckle-pin'?clasp.pin:.6*clasp.draw)
   const hinge=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),turn)
   new T.Matrix4().compose(position,quaternion.clone().multiply(hinge),ONE).premultiply(half.carry(at)).decompose(piece.position,piece.quaternion,piece.scale)
  }
  for(const {mesh,x,side} of this.pushers)mesh.position.x=x-side*.5*clasp.press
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
  const [,six]=this.halves
  return six.carry(six.length+TAIL)
 }
 /** Put the original meshes back, closed. */
 dispose(){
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
/** Blades are as round as the wrist. */
const bow=(length:number)=>length*length/300
const ONE=new T.Vector3(1,1,1)
const wrap=(angle:number)=>angle-2*pi*Math.round(angle/(2*pi))

/** The 6 o'clock half of a strap while its tail comes out of the keepers and the buckle. */
function tailShape(half:Half,{tail,peel,draw}:Clasp):Shape{
 const {length,step,total,rest}=half
 if(!tail&&!peel&&!draw)return rest
 // Between buckle and keepers the tail arches up until its end is free.
 const from=length+3.5,hump=arch(half,rest,from,length+10.5,tail*TAIL,1.3)
 const root=Math.round(from/step),out=new Float32Array(total+1)
 for(let i=0;i<=total;i++){
  // Then it is bent away from the wrist.
  const away=hump[min(i,root)]+1.9*MathUtils.smoothstep(i*step,from,from+16)
  out[i]=i<=root?hump[i]:lerp(hump[i],away,peel)
 }
 // At last the strap is pushed back through the buckle.
 return arch(half,out,0,length,draw*24,.35)
}
/** A band with `slack` millimetres pushed in between two stations, which stay where they are. */
function arch(half:Half,shape:Shape,s0:number,s1:number,slack:number,lift:number):Shape{
 const {step,total}=half,i0=Math.round(s0/step),i1=Math.round(s1/step),shift=Math.round(slack/step)
 if(!shift)return shape
 const path=half.trace(shape),a=shape[i0]+lift*min(1,slack/10),b=shape[i1]-(i0?lift*min(1,slack/10):0)
 const start=new T.Vector2(path[i0].y,path[i0].z),end=new T.Vector2(path[i1].y,path[i1].z)
 // A curve whose handles grow until it is long enough.
 const curve=(m:number)=>new T.CubicBezierCurve(start,
  start.clone().add(new T.Vector2(cos(a)*m,sin(a)*m)),end.clone().sub(new T.Vector2(cos(b)*m,sin(b)*m)),end)
 let low=.5,high=160
 for(let i=0;i<18;i++){
  const m=(low+high)/2
  if(curve(m).getLength()<(i1-i0+shift)*step)low=m
  else high=m
 }
 const c=curve(low),out=new Float32Array(total+1),run=i1-i0+shift
 c.arcLengthDivisions=160
 for(let i=0;i<=total;i++){
  if(i<i0){out[i]=shape[i];continue}
  if(i>=i0+run){out[i]=shape[i-shift];continue}
  const t=c.getTangentAt((i-i0)/run),angle=atan2(t.y,t.x),near=i?out[i-1]:shape[0]
  out[i]=angle-2*pi*Math.round((angle-near)/(2*pi))
 }
 return out
}
