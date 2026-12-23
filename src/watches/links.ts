import * as T from 'three'
import {grid} from './geometry.ts'

const {sin,cos,PI:pi,abs,min,max,hypot}=Math
const {lerp,smoothstep,clamp}=T.MathUtils

// The solids that bracelets and clasps are made of. Every link is a closed solid, so nothing is left open at a hinge, and all the
// links of one metal end up in a single mesh.

export interface Vertex {y:number;z:number;occlusion?:number;t?:number}
type Edge={y:number;z:number;ny:number;nz:number;occlusion:number;t:number}

/** Points and triangles of one material. Bands are rebuilt while a finger moves the tape, and plain arrays of this size take too long. */
class Skin {
 count=0
 private room=1024
 private position=new Float32Array(this.room*3)
 private normal=new Float32Array(this.room*3)
 private outward=new Float32Array(this.room*3)
 private occlusion=new Float32Array(this.room)
 private station=new Float32Array(this.room)
 private corners=0
 private index=new Uint32Array(this.room*6)
 private grow(){
  this.room*=2
  for(const name of ['position','normal','outward','occlusion','station'] as const){
   const larger=new Float32Array(this[name].length*2)
   larger.set(this[name])
   this[name]=larger
  }
 }
 add(x:number,y:number,z:number,nx:number,ny:number,nz:number,oy:number,oz:number,occlusion:number,station:number){
  if(this.count===this.room)this.grow()
  const {position,normal,outward}=this,at=this.count*3
  position[at]=x;position[at+1]=y;position[at+2]=z
  normal[at]=nx;normal[at+1]=ny;normal[at+2]=nz
  outward[at+1]=oy;outward[at+2]=oz
  this.occlusion[this.count]=occlusion
  this.station[this.count]=station
  return this.count++
 }
 triangle(a:number,b:number,c:number){
  if(this.corners+3>this.index.length){
   const larger=new Uint32Array(this.index.length*2)
   larger.set(this.index)
   this.index=larger
  }
  this.index[this.corners++]=a
  this.index[this.corners++]=b
  this.index[this.corners++]=c
 }
 get geometry(){return this.made??=this.make()}
 private made:T.BufferGeometry|null=null
 private make(){
  const g=new T.BufferGeometry(),{count}=this
  for(const name of ['position','normal','outward','occlusion','station'] as const){
   const size=this[name].length/this.room
   g.setAttribute(name,new T.BufferAttribute(this[name].slice(0,count*size),size))
  }
  const index=this.index.subarray(0,this.corners)
  return g.setIndex(new T.BufferAttribute(count<65535?new Uint16Array(index):index.slice(),1))
 }
}

/** Collects geometry by material and turns it into one mesh each. */
export class Links {
 private skins=new Map<T.Material,Skin>()
 private skin(material:T.Material){
  let skin=this.skins.get(material)
  if(!skin)this.skins.set(material,skin=new Skin())
  return skin
 }
 private vertex(skin:Skin,x:number,y:number,z:number,nx:number,ny:number,nz:number,out:Frame,occlusion:number){
  const {along,up,origin,station=0}=out,len=hypot(nx,ny,nz)||1
  return skin.add(
   x,origin.y+along.y*y+up.y*z,origin.z+along.z*y+up.z*z,
   nx/len,(along.y*ny+up.y*nz)/len,(along.z*ny+up.z*nz)/len,
   up.y,up.z,occlusion,station
  )
 }
 /** Sweep a side profile across the bracelet and close both flanks. */
 bar(frame:Frame,profile:Vertex[],bar:Bar){
  const {left,right,face,edge=face,side=edge,bevel=.12,crown=0,open=[true,true]}=bar
  const ring=withNormals(profile)
  const n=ring.length
  const span=(t:number,u:number)=>{
   const [a0,a1]=left,[b0,b1]=right
   return lerp(lerp(a0,a1,t),lerp(b0,b1,t),u)
  }
  const mid=(abs(right[0]-left[0])+abs(right[1]-left[1]))/2
  const inset=min(bevel,mid*.24)
  const strip=(material:T.Material,stations:{u:number;dx:number;drop:number;slope:number;flank:number}[])=>{
   const skin=this.skin(material),first=skin.count
   for(const s of stations)for(const p of ring){
    const keep=1-abs(s.flank)
    this.vertex(skin,span(p.t,s.u)+s.dx,p.y-p.ny*s.drop,p.z-p.nz*s.drop,
     s.flank+s.slope*keep,p.ny*keep,p.nz*keep,frame,p.occlusion)
   }
   for(let j=0;j<stations.length-1;j++)for(let i=0;i<n;i++){
    const k=(i+1)%n,a=first+j*n
    if(hypot(ring[i].y-ring[k].y,ring[i].z-ring[k].z)<1e-6)continue
    skin.triangle(a+i,a+n+i,a+n+k)
    skin.triangle(a+i,a+n+k,a+k)
   }
  }
  const steps=crown?8:1
  strip(face,Array.from({length:steps+1},(_,j)=>{
   const u=j/steps,c=2*u-1
   return {u,dx:inset*-c,drop:crown*c*c,slope:crown*4*c/mid,flank:0}
  }))
  for(const flank of [-1,1]){
   const u=flank<0?0:1
   const stations=[0,.5,1].map(q=>{
    const a=q*pi/2
    return {u,dx:-flank*inset*(1-sin(a)),drop:crown+inset*(1-cos(a)),slope:0,flank:flank*sin(a)}
   })
   strip(edge,flank<0?stations.reverse():stations)
   const skin=this.skin(side),shut=open[u]?0:.42
   const ids=ring.map(p=>this.vertex(skin,span(p.t,u),p.y-p.ny*(crown+inset),p.z-p.nz*(crown+inset),flank,0,0,frame,max(p.occlusion*.6,shut)))
   const shape=ring.map(p=>new T.Vector2(p.y-p.ny*(crown+inset),p.z-p.nz*(crown+inset)))
   for(const [a,b,c] of T.ShapeUtils.triangulateShape(shape,[]))
    skin.triangle(ids[a],ids[flank<0?b:c],ids[flank<0?c:b])
  }
 }
 /** Place any other geometry, such as a screw or a notched plate, on the path. */
 part(frame:Frame,geometry:T.BufferGeometry,materials:T.Material|T.Material[],x=0,occlusion:(z:number)=>number=()=>0){
  const g=geometry.index?geometry.toNonIndexed():geometry
  const p=g.attributes.position,n=g.attributes.normal
  const groups=Array.isArray(materials)?g.groups:[{start:0,count:p.count,materialIndex:0}]
  for(const {start,count,materialIndex=0} of groups){
   const skin=this.skin(Array.isArray(materials)?materials[materialIndex]:materials)
   const corner=(i:number)=>this.vertex(skin,p.getX(i)+x,p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),frame,occlusion(p.getZ(i)))
   for(let i=start;i<start+count;i+=3)skin.triangle(corner(i),corner(i+1),corner(i+2))
  }
  geometry.dispose()
  if(g!==geometry)g.dispose()
 }
 /** A curved face. `at` gives X, Y and Z, then the Y and Z of the direction away from the wrist. */
 sheet(material:T.Material,nx:number,ny:number,at:(u:number,v:number)=>number[]){
  const up:number[]=[]
  const g=grid(nx,ny,(u,v)=>{
   const [x,y,z,uy,uz]=at(u,v)
   up.push(uy,uz)
   return [x,y,z]
  })
  const skin=this.skin(material),p=g.attributes.position,n=g.attributes.normal,first=skin.count
  for(let i=0;i<p.count;i++)skin.add(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),up[2*i],up[2*i+1],0,0)
  const corners=g.index!.array
  for(let i=0;i<corners.length;i+=3)skin.triangle(first+corners[i],first+corners[i+1],first+corners[i+2])
  g.dispose()
 }
 /** Add the meshes to a parent. Both halves of a band share their geometry. */
 build(parent:T.Object3D){
  for(const [material,skin] of this.skins){
   const mesh=new T.Mesh(skin.geometry,material)
   mesh.castShadow=mesh.receiveShadow=true
   parent.add(mesh)
  }
 }
}

export interface Bar {
 /** X of each flank at the start and end of the part. */
 left:[number,number]
 right:[number,number]
 face:T.Material
 edge?:T.Material
 side?:T.Material
 bevel?:number
 /** Height lost from the middle to the flanks. */
 crown?:number
 /** False where another column hides the flank. */
 open?:[boolean,boolean]
}

/** Local axes of a part: along the bracelet and away from the wrist. */
export interface Frame {
 origin:T.Vector3
 along:T.Vector3
 up:T.Vector3
 /** Distance along the band, so an animation can bend it link by link. */
 station?:number
}
export const caseFrame:Frame={origin:new T.Vector3(),along:new T.Vector3(0,1,0),up:new T.Vector3(0,0,1)}
function frameBetween(from:T.Vector3,to:T.Vector3):Frame{
 const along=to.clone().sub(from).normalize()
 return {origin:from.clone().lerp(to,.5),along,up:new T.Vector3(0,-along.z,along.y)}
}

function withNormals(profile:Vertex[]):Edge[]{
 // Profiles run from the start, over the top, to the end and back underneath.
 const n=profile.length,edges:{y:number;z:number}[]=[]
 for(let i=0;i<n;i++){
  const a=profile[i],b=profile[(i+1)%n],dy=b.y-a.y,dz=b.z-a.z,len=hypot(dy,dz)||1
  edges.push({y:-dz/len,z:dy/len})
 }
 const out:Edge[]=[]
 for(let i=0;i<n;i++){
  const {y,z,occlusion=0,t=.5}=profile[i],a=edges[(i+n-1)%n],b=edges[i]
  if(a.y*b.y+a.z*b.z<.8)for(const e of [a,b])out.push({y,z,ny:e.y,nz:e.z,occlusion,t})
  else{
   const len=hypot(a.y+b.y,a.z+b.z)
   out.push({y,z,ny:(a.y+b.y)/len,nz:(a.z+b.z)/len,occlusion,t})
  }
 }
 return out
}

export interface LinkShape {
 thick:number
 /** Fall of the top surface from the middle of the link to its ends. */
 arch:number
 /** Radius that rolls the top into the hinge. */
 roll:number
 /** Rounds the whole end like a bead. */
 bead?:boolean
}
/** Side profile of one link, centred on its frame. */
export function linkProfile(length:number,{thick,arch,roll,bead=false}:LinkShape):Vertex[]{
 const h=length/2,half=thick/2,out:Vertex[]=[]
 const r=min(roll,h*.9,bead?thick:half+.2)
 const add=(y:number,z:number)=>{
  const depth=half-arch-z
  const end=smoothstep(abs(y),h-.55*r,h)
  out.push({y,z,t:clamp(y/length+.5,0,1),occlusion:z<-half+.02?.7:.88*end*smoothstep(depth,.1*r,.12*r+.8)})
 }
 const top=(y:number)=>half-arch*(y/h)**2
 // Start and finish the roll on the slope of the arch.
 const lean=Math.atan(2*arch*(h-r)/(h*h))
 const cy=h-r,cz=top(cy)-r*cos(lean)
 const corner=(side:number)=>{
  const pts:[number,number][]=[]
  for(let i=1;i<=10;i++){
   const a=lean+(pi/2-lean)*i/10
   pts.push([side*(cy-r*sin(lean)+r*sin(a)),cz+r*cos(a)])
  }
  return pts
 }
 const low=.22,ends=corner(1)
 const last=ends[ends.length-1][0]
 out.length=0
 for(const [y,z] of corner(-1).reverse())add(y,z)
 for(let i=0;i<=14;i++)add(lerp(-cy,cy,i/14),top(lerp(-cy,cy,i/14)))
 for(const [y,z] of ends)add(y,z)
 for(const side of [1,-1]){
  const corner=[0,1,2,3,4].map(i=>i*pi/8)
  const pts=corner.map(a=>[side*(last-low+low*cos(a)),-half+low-low*sin(a)] as const)
  for(const [y,z] of side>0?pts:pts.reverse())add(y,z)
 }
 return out
}

export class BandPath {
 readonly length:number
 private curve:T.Curve<T.Vector3>
 constructor(curve:T.Curve<T.Vector3>){
  curve.arcLengthDivisions=800
  this.curve=curve
  this.length=curve.getLength()
 }
 at(s:number){return this.curve.getPointAt(clamp(s/this.length,0,1))}
 frame(s0:number,s1:number):Frame{
  return {...frameBetween(this.at(s0),this.at(s1)),station:(s0+s1)/2}
 }
 /** Point on a surface at a height above the centre of the bracelet. */
 above(s:number,height:number){
  const t=this.curve.getTangentAt(clamp(s/this.length,0,1))
  const p=this.at(s)
  return {y:p.y-t.z*height,z:p.z+t.y*height,slope:t}
 }
}
