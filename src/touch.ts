import * as T from 'three'
import type {Arm} from './arm/index.ts'

// What hands and watches feel like to each other: how far a point is from skin,
// cloth or steel, and which way leads out.

export interface Near {
 /** Negative inside. */
 distance:number
 /** Away from the surface. */
 normal:T.Vector3
}
export interface Surface {
 /** The surface around a point, or null when it is further than `within`. */
 near(point:T.Vector3,within:number):Near|null
}

const {floor,hypot,max,min,sqrt}=Math

/** Millimetres between the points that stand for the skin. */
const GRAIN=3.2
/** Side of the cells that the points are sorted into. */
const CELL=9
/** The part of the arm that anything touches starts here, on the axis of the forearm. */
const BEHIND=-120

/** The skin and sleeve of a posed arm, as points with a direction. Follows every joint. */
export class Skin implements Surface {
 private space:T.Object3D
 private parts:{bones:T.Bone[];inverses:T.Matrix4[];count:number;rest:Float32Array;facing:Float32Array;joint:Uint16Array;weight:Float32Array}[]=[]
 readonly count:number
 /** Places and directions in the space of `space`, three numbers each. */
 readonly points:Float32Array
 readonly normals:Float32Array
 /** Points of one cell form a chain: the first by the hash of the cell, then the next of each. */
 private first=new Int32Array(BUCKETS)
 private next:Int32Array
 private cells:Int32Array
 /** The cells that hold any points at all, lowest and highest along each axis. */
 private span=new Int32Array(6)

 constructor(arm:Arm,space:T.Object3D){
  this.space=space
  // Hair casts no shadow and stops nothing.
  arm.traverse(o=>{if(o instanceof T.SkinnedMesh&&o.castShadow)this.add(o)})
  this.count=this.parts.reduce((sum,p)=>sum+p.count,0)
  this.points=new Float32Array(this.count*3)
  this.normals=new Float32Array(this.count*3)
  this.next=new Int32Array(this.count)
  this.cells=new Int32Array(this.count)
 }
 private add(mesh:T.SkinnedMesh){
  const {position,normal,skinIndex,skinWeight}=mesh.geometry.attributes,taken=new Set<string>(),picked:number[]=[]
  const used=new Set(mesh.geometry.index?.array??[])
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
   if(x<BEHIND||!used.has(i))continue
   // The lining of a sleeve faces the arm and is never touched.
   if(x<0&&y*normal.getY(i)+z*normal.getZ(i)<0)continue
   const key=[x,y,z].map(v=>floor(v/GRAIN)).join()
   if(taken.has(key))continue
   taken.add(key)
   picked.push(i)
  }
  const pick=<A extends Float32Array|Uint16Array>(to:A,from:T.BufferAttribute|T.InterleavedBufferAttribute,size:number)=>{
   picked.forEach((i,k)=>{for(let j=0;j<size;j++)to[k*size+j]=from.getComponent(i,j)})
   return to
  }
  const n=picked.length
  this.parts.push({
   bones:mesh.skeleton.bones,inverses:mesh.skeleton.boneInverses,count:n,
   rest:pick(new Float32Array(n*3),position,3),facing:pick(new Float32Array(n*3),normal,3),
   joint:pick(new Uint16Array(n*4),skinIndex,4),weight:pick(new Float32Array(n*4),skinWeight,4)
  })
 }
 /** Follow the joints. Needs up to date world matrices. */
 refresh(){
  const {points,normals,cells,first,next,span,count:total}=this,toSpace=this.space.matrixWorld.clone().invert(),matrix=new T.Matrix4()
  let at=0
  for(const {bones,inverses,count,rest,facing,joint,weight} of this.parts){
   const all=new Float64Array(bones.length*16)
   bones.forEach((b,i)=>matrix.multiplyMatrices(toSpace,b.matrixWorld).multiply(inverses[i]).toArray(all,i*16))
   for(let i=0;i<count;i++,at+=3){
    let xx=0,xy=0,xz=0,yx=0,yy=0,yz=0,zx=0,zy=0,zz=0,px=0,py=0,pz=0
    for(let k=i*4;k<i*4+4;k++){
     const w=weight[k]
     if(!w)continue
     const e=joint[k]*16
     xx+=all[e]*w;xy+=all[e+1]*w;xz+=all[e+2]*w
     yx+=all[e+4]*w;yy+=all[e+5]*w;yz+=all[e+6]*w
     zx+=all[e+8]*w;zy+=all[e+9]*w;zz+=all[e+10]*w
     px+=all[e+12]*w;py+=all[e+13]*w;pz+=all[e+14]*w
    }
    const x=rest[i*3],y=rest[i*3+1],z=rest[i*3+2],a=facing[i*3],b=facing[i*3+1],c=facing[i*3+2]
    const nx=xx*a+yx*b+zx*c,ny=xy*a+yy*b+zy*c,nz=xz*a+yz*b+zz*c,l=sqrt(nx*nx+ny*ny+nz*nz)||1
    points[at]=xx*x+yx*y+zx*z+px
    points[at+1]=xy*x+yy*y+zy*z+py
    points[at+2]=xz*x+yz*y+zz*z+pz
    normals[at]=nx/l;normals[at+1]=ny/l;normals[at+2]=nz/l
   }
  }
  first.fill(-1)
  span.fill(511,0,3).fill(-512,3)
  for(let i=total-1;i>=0;i--){
   const cx=floor(points[i*3]/CELL),cy=floor(points[i*3+1]/CELL),cz=floor(points[i*3+2]/CELL),key=cells[i]=cell(cx,cy,cz),b=bucket(key)
   if(cx<span[0])span[0]=cx
   if(cy<span[1])span[1]=cy
   if(cz<span[2])span[2]=cz
   if(cx>span[3])span[3]=cx
   if(cy>span[4])span[4]=cy
   if(cz>span[5])span[5]=cz
   next[i]=first[b]
   first[b]=i
  }
 }
 near({x,y,z}:T.Vector3,within:number):Near|null{
  const {points,normals,cells,first,next,span}=this,reach=within*within
  let best=reach,closest=-1,found=0
  const x0=max(span[0],floor((x-within)/CELL)),x1=min(span[3],floor((x+within)/CELL))
  const y0=max(span[1],floor((y-within)/CELL)),y1=min(span[4],floor((y+within)/CELL))
  const z0=max(span[2],floor((z-within)/CELL)),z1=min(span[5],floor((z+within)/CELL))
  for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++)for(let k=z0;k<=z1;k++){
   const key=cell(i,j,k)
   for(let p=first[bucket(key)];p>=0;p=next[p]){
    if(cells[p]!==key)continue
    const dx=points[p*3]-x,dy=points[p*3+1]-y,dz=points[p*3+2]-z,d=dx*dx+dy*dy+dz*dz
    if(d>reach)continue
    nearby[found]=p;far[found++]=d
    if(d<best){best=d;closest=p}
   }
  }
  if(closest<0)return null
  // Average the planes of the closest points, which rounds off the grain. The other side of a thin part has no say.
  const limit=(sqrt(best)+GRAIN*1.2)**2,normal=new T.Vector3()
  const ax=normals[closest*3],ay=normals[closest*3+1],az=normals[closest*3+2]
  let distance=0,sum=0
  for(let i=0;i<found;i++){
   if(far[i]>limit)continue
   const p=nearby[i],nx=normals[p*3],ny=normals[p*3+1],nz=normals[p*3+2]
   if(nx*ax+ny*ay+nz*az<.3)continue
   const w=1-far[i]/limit+.02
   distance+=w*((x-points[p*3])*nx+(y-points[p*3+1])*ny+(z-points[p*3+2])*nz)
   normal.x+=w*nx;normal.y+=w*ny;normal.z+=w*nz
   sum+=w
  }
  distance/=sum
  return distance>within?null:{distance,normal:normal.normalize()}
 }
}
/** What `near` found, kept between calls so that it makes no garbage. */
const nearby:number[]=[],far:number[]=[]
/** As many as the 12 bits that `bucket` keeps. */
const BUCKETS=4096
const bucket=(key:number)=>Math.imul(key,0x9e3779b1)>>>20
const cell=(i:number,j:number,k:number)=>((i+512)*1024+j+512)*1024+k+512

/** A plate with a convex outline, standing for a case, a link or a blade. */
export class Plate implements Surface {
 /** From the space of the plate to the space things are measured in. Never scales. */
 readonly matrix=new T.Matrix4()
 private inverse=new T.Matrix4()
 readonly middle=new T.Vector3()
 private center:T.Vector3
 readonly radius:number
 private edges:{x:number;y:number;nx:number;ny:number;length:number}[]
 readonly outline:T.Vector2[]
 readonly low:number
 readonly high:number
 constructor(points:T.Vector2[],low:number,high:number){
  const outline=this.outline=hull(points),box=new T.Box2().setFromPoints(outline),size=box.getSize(new T.Vector2()),at=box.getCenter(new T.Vector2())
  this.low=low
  this.high=high
  this.center=new T.Vector3(at.x,at.y,(low+high)/2)
  this.radius=hypot(size.x,size.y,high-low)/2
  this.edges=outline.map((p,i)=>{
   const q=outline[(i+1)%outline.length],dx=q.x-p.x,dy=q.y-p.y,length=hypot(dx,dy)||1
   return {x:p.x,y:p.y,nx:dy/length,ny:-dx/length,length}
  })
  this.place(this.matrix)
 }
 static box(box:T.Box3){
  const {min:a,max:b}=box
  return new Plate([new T.Vector2(a.x,a.y),new T.Vector2(b.x,a.y),new T.Vector2(b.x,b.y),new T.Vector2(a.x,b.y)],a.z,b.z)
 }
 place(matrix:T.Matrix4){
  this.matrix.copy(matrix)
  this.inverse.copy(matrix).invert()
  this.middle.copy(this.center).applyMatrix4(matrix)
 }
 near(point:T.Vector3,within:number):Near|null{
  if(point.distanceTo(this.middle)>this.radius+within)return null
  const p=point.clone().applyMatrix4(this.inverse),flat=this.across(p.x,p.y)
  const above=p.z>(this.low+this.high)/2,dz=above?p.z-this.high:this.low-p.z,up=above?1:-1
  let distance:number,normal:T.Vector3
  if(flat.distance>0&&dz>0){
   distance=hypot(flat.distance,dz)
   normal=new T.Vector3(flat.x*flat.distance,flat.y*flat.distance,up*dz).divideScalar(distance)
  }else if(flat.distance>dz){
   distance=flat.distance
   normal=new T.Vector3(flat.x,flat.y,0)
  }else{
   distance=dz
   normal=new T.Vector3(0,0,up)
  }
  return distance>within?null:{distance,normal:normal.transformDirection(this.matrix)}
 }
 private across(x:number,y:number){
  let inside=-Infinity,nx=0,ny=0
  for(const e of this.edges){
   const d=(x-e.x)*e.nx+(y-e.y)*e.ny
   if(d>inside){inside=d;nx=e.nx;ny=e.ny}
  }
  if(inside<=0)return {distance:inside,x:nx,y:ny}
  let best=Infinity
  for(const e of this.edges){
   // An edge runs along (-ny, nx).
   const t=max(0,min(e.length,(y-e.y)*e.nx-(x-e.x)*e.ny)),dx=x-e.x+t*e.ny,dy=y-e.y-t*e.nx,d=hypot(dx,dy)
   if(d<best){best=d;nx=dx/(d||1);ny=dy/(d||1)}
  }
  return {distance:best,x:nx,y:ny}
 }
}
/** Convex outline, counterclockwise. */
function hull(points:T.Vector2[]){
 const sorted=[...points].sort((a,b)=>a.x-b.x||a.y-b.y)
 const half=(list:T.Vector2[])=>{
  const out:T.Vector2[]=[]
  for(const p of list){
   while(out.length>1){
    const a=out[out.length-2],b=out[out.length-1]
    if((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x)>1e-3)break
    out.pop()
   }
   out.push(p)
  }
  out.pop()
  return out
 }
 return [...half(sorted),...half(sorted.reverse())]
}

/** Several surfaces as one. */
export class Group implements Surface {
 parts:Surface[]
 constructor(parts:Surface[]){this.parts=parts}
 near(point:T.Vector3,within:number){
  let best:Near|null=null
  for(const part of this.parts){
   const found=part.near(point,best?best.distance:within)
   if(found&&(!best||found.distance<best.distance))best=found
  }
  return best
 }
}

/** A round piece of flesh inside a hand, around a point of the open hand. */
export interface Ball {bone:string;at:T.Vector3;radius:number}
const FLESH=/finger|thumb|wrist|forearm-8/
/** Balls smaller than this add nothing to their neighbours. */
const SMALL=4
/** Fill the hand with balls that touch the skin from inside, measured from the open hand. */
export function flesh(arm:Arm):Ball[]{
 const mesh=arm.getObjectByProperty('isSkinnedMesh',true) as T.SkinnedMesh
 const {position,skinIndex,skinWeight}=mesh.geometry.attributes,{bones,boneInverses}=mesh.skeleton
 const groups=bones.map(():T.Vector3[]=>[]),all:T.Vector3[]=[]
 for(let i=0;i<position.count;i++){
  let most=0,bone=0
  for(let k=0;k<4;k++){
   const w=skinWeight.getComponent(i,k)
   if(w>most){most=w;bone=skinIndex.getComponent(i,k)}
  }
  if(!FLESH.test(bones[bone].name))continue
  const p=new T.Vector3().fromBufferAttribute(position,i)
  all.push(p)
  groups[bone].push(p.clone().applyMatrix4(boneInverses[bone]))
 }
 const balls:Ball[]=[]
 for(const [b,points] of groups.entries()){
  if(points.length<20)continue
  const rest=boneInverses[b].clone().invert(),{min:{x:from},max:{x:to}}=new T.Box3().setFromPoints(points)
  const fit=(at:T.Vector3)=>{
   at.applyMatrix4(rest)
   const radius=sqrt(all.reduce((least,p)=>min(least,p.distanceToSquared(at)),Infinity))
   if(radius>SMALL)balls.push({bone:bones[b].name,at,radius})
  }
  for(let x=from+2;x<to-SMALL;x+=4.5){
   const slice=new T.Box3().setFromPoints(points.filter(p=>Math.abs(p.x-x)<3.5))
   if(slice.isEmpty())continue
   const half=slice.getSize(new T.Vector3()).multiplyScalar(.5),middle=slice.getCenter(new T.Vector3()).setX(x)
   // The palm is wider than it is thick, so it takes several side by side.
   const wide=half.y>half.z?'y':'z',thin=min(half.y,half.z),room=half[wide]-thin,count=room<2?1:Math.ceil(room/(thin*.7+1))+1
   for(let i=0;i<count;i++){
    const at=middle.clone()
    if(count>1)at[wide]+=room*(2*i/(count-1)-1)
    fit(at)
   }
  }
 }
 return balls
}
