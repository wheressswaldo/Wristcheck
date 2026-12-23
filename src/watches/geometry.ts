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

export function put(parent:T.Object3D,g:T.BufferGeometry,m:T.Material|T.Material[],x=0,y=0,z=0){
 const mesh=new T.Mesh(g,m); mesh.position.set(x,y,z); parent.add(mesh)
 mesh.castShadow=mesh.receiveShadow=Array.isArray(m)||!m.userData.noShadow
 return mesh
}

export function groupAt(parent:T.Object3D,x=0,y=0,z=0,angle=0){
 const g=new T.Group(); g.position.set(x,y,z); g.rotation.z=angle; parent.add(g); return g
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

/** Flat faces with hard edges, for diamond-cut hands and markers. */
export function facets(parent:T.Object3D,faces:Point[][],material:T.Material){
 const positions:number[]=[]
 for(const face of faces)for(let i=2;i<face.length;i++)positions.push(...face[0],...face[i-1],...face[i])
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.computeVertexNormals()
 return put(parent,geometry,material)
}
