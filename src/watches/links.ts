import * as T from 'three'
import {grid} from './geometry.ts'

const {sin,cos,PI:pi,abs,min,max,hypot}=Math
const {lerp,smoothstep,clamp}=T.MathUtils

// The solids that bracelets and clasps are made of. Every link is a closed solid, so nothing is left open at a hinge, and all the
// links of one metal end up in a single mesh.

export interface Vertex {y:number;z:number;occlusion?:number;t?:number}
type Edge={y:number;z:number;ny:number;nz:number;occlusion:number;t:number}
type Skin={position:number[];normal:number[];outward:number[];occlusion:number[];station:number[];index:number[]}

/** Collects geometry by material and turns it into one mesh each. */
export class Links {
 private skins=new Map<T.Material,Skin>()
 private skin(material:T.Material){
  let skin=this.skins.get(material)
  if(!skin){
   skin={position:[],normal:[],outward:[],occlusion:[],station:[],index:[]}
   this.skins.set(material,skin)
  }
  return skin
 }
 private vertex(skin:Skin,x:number,y:number,z:number,nx:number,ny:number,nz:number,out:Frame,occlusion:number){
  const {along,up,origin,station=0}=out
  skin.position.push(x,origin.y+along.y*y+up.y*z,origin.z+along.z*y+up.z*z)
  const len=hypot(nx,ny,nz)||1
  skin.normal.push(nx/len,(along.y*ny+up.y*nz)/len,(along.z*ny+up.z*nz)/len)
  skin.outward.push(0,up.y,up.z)
  skin.occlusion.push(occlusion)
  skin.station.push(station)
  return skin.position.length/3-1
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
   const skin=this.skin(material),first=skin.position.length/3
   for(const s of stations)for(const p of ring){
    const keep=1-abs(s.flank)
    this.vertex(skin,span(p.t,s.u)+s.dx,p.y-p.ny*s.drop,p.z-p.nz*s.drop,
     s.flank+s.slope*keep,p.ny*keep,p.nz*keep,frame,p.occlusion)
   }
   for(let j=0;j<stations.length-1;j++)for(let i=0;i<n;i++){
    const k=(i+1)%n,a=first+j*n
    if(hypot(ring[i].y-ring[k].y,ring[i].z-ring[k].z)<1e-6)continue
    skin.index.push(a+i,a+n+i,a+n+k,a+i,a+n+k,a+k)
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
    skin.index.push(...flank<0?[ids[a],ids[b],ids[c]]:[ids[a],ids[c],ids[b]])
  }
 }
 /** Place any other geometry, such as a screw or a notched plate, on the path. */
 part(frame:Frame,geometry:T.BufferGeometry,materials:T.Material|T.Material[],x=0,occlusion:(z:number)=>number=()=>0){
  const g=geometry.index?geometry.toNonIndexed():geometry
  const p=g.attributes.position,n=g.attributes.normal
  const groups=Array.isArray(materials)?g.groups:[{start:0,count:p.count,materialIndex:0}]
  for(const {start,count,materialIndex=0} of groups){
   const skin=this.skin(Array.isArray(materials)?materials[materialIndex]:materials)
   for(let i=start;i<start+count;i++)
    skin.index.push(this.vertex(skin,p.getX(i)+x,p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),frame,occlusion(p.getZ(i))))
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
  const skin=this.skin(material),p=g.attributes.position,n=g.attributes.normal,first=skin.position.length/3
  for(let i=0;i<p.count;i++){
   skin.position.push(p.getX(i),p.getY(i),p.getZ(i))
   skin.normal.push(n.getX(i),n.getY(i),n.getZ(i))
   skin.outward.push(0,up[2*i],up[2*i+1])
   skin.occlusion.push(0)
   skin.station.push(0)
  }
  for(const i of g.index!.array)skin.index.push(first+i)
  g.dispose()
 }
 build(parent:T.Object3D){
  for(const [material,skin] of this.skins){
   const g=new T.BufferGeometry()
   for(const [name,size] of [['position',3],['normal',3],['outward',3],['occlusion',1],['station',1]] as const)
    g.setAttribute(name,new T.Float32BufferAttribute(skin[name],size))
   g.setIndex(skin.index)
   const mesh=new T.Mesh(g,material)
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
