import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const {sin,cos,PI:pi,min,hypot}=Math
export const tau=pi*2
export type Pair=[number,number]
export type Point=[number,number,number]

export function grid(nx:number,ny:number,point:(u:number,v:number)=>Point){
 const p:number[]=[],uv:number[]=[],idx:number[]=[]
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const u=i/nx,v=j/ny
  p.push(...point(u,v)); uv.push(u,v)
  const k=j*(nx+1)+i
  if(i*j)idx.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx); g.computeVertexNormals()
 return g
}

export function polar(profile:Pair[],flutes=0,depth=0,segments?:number,sharpness=.82){
 const nx=segments??(flutes?flutes*20:256), ny=profile.length-1
 const g=grid(nx,ny,(u,v)=>{
  const [radius,z]=profile[Math.round(v*ny)]
  const t=u*tau
  const cut=flutes?(1-T.MathUtils.smoothstep(Math.acos(cos(flutes*t))/pi,0,sharpness)):0
  const r=radius-min(radius,depth)*cut
  return [sin(t)*r,cos(t)*r,z]
 })
 const n=g.attributes.normal
 for(let j=0;j<=ny;j++){
  const a=j*(nx+1), b=a+nx
  const x=n.getX(a)+n.getX(b), y=n.getY(a)+n.getY(b), z=n.getZ(a)+n.getZ(b)
  const len=hypot(x,y,z)||1
  n.setXYZ(a,x/len,y/len,z/len); n.setXYZ(b,x/len,y/len,z/len)
 }
 return g
}

/** A soft line through the middles between points, as script and rounded strokes need. */
export function smooth(points:Pair[],steps=6):Pair[]{
 const mid=([a,b]:Pair,[c,d]:Pair):Pair=>[(a+c)/2,(b+d)/2],out:Pair[]=[points[0]]
 for(let i=1;i<points.length-1;i++){
  const from=i>1?mid(points[i-1],points[i]):points[0],by=points[i],to=i<points.length-2?mid(by,points[i+1]):points[i+1]
  for(let k=1;k<=steps;k++){
   const t=k/steps,u=1-t
   out.push([u*u*from[0]+2*u*t*by[0]+t*t*to[0],u*u*from[1]+2*u*t*by[1]+t*t*to[1]])
  }
 }
 if(points.length===2)out.push(points[1])
 return out
}

export function put(parent:T.Object3D,g:T.BufferGeometry,m:T.Material|T.Material[],x=0,y=0,z=0){
 const mesh=new T.Mesh(g,m); mesh.position.set(x,y,z); parent.add(mesh)
 mesh.castShadow=mesh.receiveShadow=Array.isArray(m)||!m.userData.noShadow
 return mesh
}

export function groupAt(parent:T.Object3D,x=0,y=0,z=0,angle=0){
 const g=new T.Group(); g.position.set(x,y,z); g.rotation.z=angle; parent.add(g); return g
}

/** A hand that the app turns, about the origin of `parent` or another pivot. `angle` is its pose in photos, which stand near ten past ten. At 0 it points to 12. */
export function handAt(parent:T.Object3D,name:'hour'|'minute'|'seconds'|'gmt'|'day'|'date',z:number,angle:number,x=0,y=0){
 const hand=groupAt(parent,x,y,z,angle)
 hand.name=name+'-hand'
 hand.userData.baseAngle=angle
 return hand
}

export function box(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,b=.04){
 return put(p,new RoundedBoxGeometry(w,h,d,4,b),m,x,y,z)
}

export function coin(p:T.Object3D,m:T.Material,r:number,z:number,h:number,x=0,y=0){
 return put(p,new T.CylinderGeometry(r,r,h,96).rotateX(pi/2),m,x,y,z+h/2)
}

export function wire(p:T.Object3D,m:T.Material,r:number,w:number,z:number,x=0,y=0){
 return put(p,new T.TorusGeometry(r,w,16,128),m,x,y,z)
}

export function slab(parent:T.Object3D,points:Pair[],mat:T.Material,z:number,h:number,bevel=.025){
 const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
 return put(parent,new T.ExtrudeGeometry(path,{depth:h,bevelThickness:bevel,bevelSize:bevel,bevelSegments:4}),mat,0,0,z)
}

/** Mirror a right-half 2D outline across X = 0 (never mirror 3D parts with negative scale). */
export const mirror=(points:Pair[]):Pair[]=>[...points,...[...points].reverse().map(([x,y]):Pair=>[-x,y])]

/** Extrude a 2D outline with cut-out holes (for windowed hands and 3D numerals with counters). */
export function shapeWithHoles(outer:Pair[],holes:Pair[][],depth:number,bevel=.02){
 const s=new T.Shape(outer.map(([x,y])=>new T.Vector2(x,y)))
 for(const h of holes)s.holes.push(new T.Path(h.map(([x,y])=>new T.Vector2(x,y))))
 return new T.ExtrudeGeometry(s,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3})
}

/** One flute row for `flutes()`, cutting `cut` mm inward from ridge radius `r` at height `z`. */
export const crownRib=(r:number,z:number,cut:number):FluteRow=>({valley:[r-cut,z],ridge:[r,z]})

export interface CrownSpec {
 x:number;z:number;radius:number;length:number
 neck?:number;neckLen?:number;flutes?:number;cut?:number;dome?:number;angle?:number
 body:T.Material;cap?:T.Material
}
/** Standard fluted crown (local +Z points radially outward). Returns the crown group for adding an emblem or cabochon at `z = length`. */
export function flutedCrown(parent:T.Object3D,{x,z,radius:r,length:L,neck=r*.6,neckLen=.38,flutes:n=36,cut=.24,dome=.52,angle=0,body,cap=body}:CrownSpec){
 const g=groupAt(parent,x,0,z)
 if(angle){g.rotation.order='ZYX';g.rotation.z=angle}
 g.rotation.y=pi/2
 put(g,polar([[r*.82,neckLen],[neck,neckLen*.92],[neck,0]]),body)
 const gripEnd=L-dome
 flutes(g,n,[
  crownRib(r*.86,neckLen-.02,.02),
  crownRib(r,neckLen+.26,cut),
  crownRib(r,gripEnd-.22,cut),
  crownRib(r*.91,gripEnd,.02)
 ],body)
 put(g,polar([[0,L],[r*.78,L-dome*.12],[r*.87,L-dome*.42],[r*.92,gripEnd-.02]]),cap)
 return g
}

/** Flat faces with hard edges, for diamond-cut hands and markers. */
export function facets(parent:T.Object3D,faces:Point[][],material:T.Material){
 const positions:number[]=[]
 for(const face of faces)for(let i=2;i<face.length;i++)positions.push(...face[0],...face[i-1],...face[i])
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.computeVertexNormals()
 return put(parent,geometry,material)
}

/** One step of a fluted ring: radius and height in the valleys and on the ridges. */
export interface FluteRow {valley:Pair;ridge:Pair}
/** A ring of straight V-shaped flutes with flat faces, as on bezels and crowns. */
export function flutes(parent:T.Object3D,count:number,rows:FluteRow[],material:T.Material){
 const at=({valley,ridge}:FluteRow,i:number):Point=>{
  const t=i*pi/count,[r,z]=i%2?ridge:valley
  return [sin(t)*r,cos(t)*r,z]
 }
 const faces:Point[][]=[]
 for(let i=0;i<count*2;i++)for(let j=1;j<rows.length;j++)
  faces.push([at(rows[j-1],i),at(rows[j],i),at(rows[j],i+1),at(rows[j-1],i+1)])
 return facets(parent,faces,material)
}

/** A bar with a flat top and polished chamfers, as used for applied markers. */
export function chamfered(parent:T.Object3D,m:T.Material,y:number,w:number,length:number,h:number,cut:number,z=0){
 const ring=(inset:number,z:number):Point[]=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[a*(w/2-inset),y+b*(length/2-inset),z])
 const rings=[ring(0,z),ring(0,z+h-cut),ring(cut,z+h)]
 return facets(parent,[rings[2],...[0,1].flatMap(j=>[0,1,2,3].map(i=>{
  const k=(i+1)%4
  return [rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]]
 }))],m)
}

export type Surface=(p:number,q:number)=>Point
type Bound=number|((p:number)=>number)

/** Part of a surface. Its normals come from the surface, so neighbouring parts join without a seam. */
export function patch(surface:Surface,nx:number,ny:number,at:(u:number,v:number)=>Pair){
 const g=grid(nx,ny,(u,v)=>surface(...at(u,v))),n=g.attributes.normal
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),e=.004
 for(let i=0;i<n.count;i++){
  const [p,q]=at(i%(nx+1)/nx,Math.floor(i/(nx+1))/ny)
  a.set(...surface(p+e,q)).sub(c.set(...surface(p-e,q)))
  b.set(...surface(p,q+e)).sub(c.set(...surface(p,q-e)))
  a.cross(b).normalize()
  if(a.dot(c.fromBufferAttribute(n,i))<0)a.negate()
  if(a.lengthSq())n.setXYZ(i,a.x,a.y,a.z)
 }
 return g
}

/** Turn a sheet so that it faces a direction. Mirrored parts come out inside out, and shadows then fall on them. */
export function facing(g:T.BufferGeometry,[x,y,z]:Point){
 const n=g.attributes.normal,index=g.index
 let sum=0
 for(let i=0;i<n.count;i++)sum+=n.getX(i)*x+n.getY(i)*y+n.getZ(i)*z
 if(sum>=0||!index)return g
 for(let i=0;i<n.count;i++)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i))
 for(let i=0;i<index.count;i+=3){
  const a=index.getX(i)
  index.setX(i,index.getX(i+1))
  index.setX(i+1,a)
 }
 return g
}

export interface Hole {p:number;q:number;r:number}
/** A surface around a round hole. P and Q are in millimetres, so the hole stays round. */
export function pierced(surface:Surface,[p0,p1]:Pair,[from,to]:[Bound,Bound],{p,q,r}:Hole,step=.3){
 const edge=(b:Bound,p:number)=>typeof b==='number'?b:b(p)
 const count=(length:number)=>Math.max(2,Math.ceil(length/step))
 const rows=count(Math.abs(edge(to,p)-edge(from,p)))
 const side=(a:number,b:number)=>patch(surface,count(b-a),rows,(u,v)=>{
  const x=a+(b-a)*u
  return [x,edge(from,x)+(edge(to,x)-edge(from,x))*v]
 })
 const strip=(sign:number)=>patch(surface,48,rows,(u,v)=>{
  const x=p-r*cos(u*pi),rim=q+sign*r*sin(u*pi),end=edge(sign<0?from:to,x)
  const start=sign<0?Math.max(rim,end):min(rim,end)
  return [x,start+(end-start)*v]
 })
 return [side(p0,p-r),side(p+r,p1),strip(-1),strip(1)]
}
/** Wall of a hole in a surface. Returns a group on its floor, whose Z axis points out of the hole. */
export function bore(parent:T.Object3D,surface:Surface,{p,q,r}:Hole,depth:number,out:Point,wall:T.Material){
 const e=.01,centre=new T.Vector3(...surface(p,q))
 const along=new T.Vector3(...surface(p+e,q)).sub(centre),up=new T.Vector3(...surface(p,q+e)).sub(centre)
 const normal=along.cross(up).normalize()
 if(normal.dot(new T.Vector3(...out))<0)normal.negate()
 put(parent,grid(64,3,(u,v)=>{
  // The rim follows the surface and the floor is flat.
  const rim=new T.Vector3(...surface(p+r*cos(u*tau),q+r*sin(u*tau)))
  rim.addScaledVector(normal,-v*(depth+rim.clone().sub(centre).dot(normal)))
  return [rim.x,rim.y,rim.z]
 }),wall)
 const floor=groupAt(parent,...centre.addScaledVector(normal,-depth).toArray())
 floor.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal)
 return floor
}
