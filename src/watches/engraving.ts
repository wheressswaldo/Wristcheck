import * as T from 'three'
import {SVGLoader} from 'three/addons/loaders/SVGLoader.js'
import {put,tau} from './geometry.ts'
import type {Pair} from './geometry.ts'

// Ceramic bezels have their numerals moulded into the surface. The maker coats
// the whole insert with metal and polishes it off again, so metal is left only
// on the floor and walls of the recesses.

const {sin,cos,asin,hypot,max,ceil}=Math

/** The top of an insert: radius and height at its inner and outer edge. */
export type Cone=[Pair,Pair]
/** A marking seen from above. Islands are the parts inside it that stay ceramic. */
export interface Recess {outline:Pair[];islands:Pair[][]}

const turned=(points:Pair[],clockwise:boolean)=>
 T.ShapeUtils.isClockWise(points.map(p=>new T.Vector2(...p)))===clockwise?points:[...points].reverse()
const change=({outline,islands}:Recess,move:(points:Pair[])=>Pair[]):Recess=>({outline:move(outline),islands:islands.map(move)})

export function plainRecess(outline:Pair[]):Recess{
 return {outline,islands:[]}
}
export function discRecess(r:number):Recess{
 return plainRecess(Array.from({length:48},(_,i):Pair=>[r*cos(i*tau/48),r*sin(i*tau/48)]))
}
/** SVG outlines with Y down, as recesses in mm. */
export function pathRecess(path:string,scale:number,x=0):Recess[]{
 const {paths}=new SVGLoader().parse('<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="'+path+'"/></svg>')
 // Repeated points, as at the end of a closed path, would upset the triangulation.
 const place=(points:T.Vector2[])=>points.filter((p,i)=>p.distanceTo(points.at(i-1)!)>1e-4).map((p):Pair=>[x+p.x*scale,-p.y*scale])
 return paths[0].toShapes().map(shape=>{
  const {shape:outline,holes}=shape.extractPoints(8)
  return {outline:place(outline),islands:holes.map(place)}
 })
}

/**
 * Move a marking out to a radius and turn it clockwise around the dial. Its
 * horizontal lines always follow the ring. Its vertical lines point to the
 * centre, or stay parallel when it is `upright`.
 */
export function around(mark:Recess,radius:number,angle:number,upright=false):Recess{
 return change(mark,points=>points.flatMap(([x,y],i)=>{
  const [nx,ny]=points[(i+1)%points.length],steps=ceil(hypot(nx-x,ny-y)/.6)||1
  return Array.from({length:steps},(_,k):Pair=>{
   const u=x+(nx-x)*k/steps,r=radius+y+(ny-y)*k/steps
   const t=angle+(upright?asin(u/r):u/radius)
   return [r*sin(t),r*cos(t)]
  })
 }))
}

/** Step to the left of the direction of travel: into the metal, for an outline and an island alike. */
function inset(points:Pair[],by:number):Pair[]{
 return points.map(([x,y],i)=>{
  const [px,py]=points.at(i-1)!,[qx,qy]=points[(i+1)%points.length]
  const a=hypot(x-px,y-py)||1,b=hypot(qx-x,qy-y)||1
  const nx=-(y-py)/a-(qy-y)/b,ny=(x-px)/a+(qx-x)/b
  // Mitred corners, kept short where a corner is sharp.
  const k=2*by/max(.5,nx*nx+ny*ny)
  return [x+nx*k,y+ny*k]
 })
}

/** Height and slope along a profile that runs outward. The slope turns smoothly from point to point. */
function along(profile:Pair[]){
 const fall=profile.slice(1).map(([r,z],i)=>(z-profile[i][1])/(r-profile[i][0]))
 const at=profile.map((_,i)=>((fall[i-1]??fall[i])+(fall[i]??fall[i-1]))/2)
 return (r:number):Pair=>{
  let i=0
  while(i<profile.length-2&&r>profile[i+1][0])i++
  const [a,z]=profile[i],[b,y]=profile[i+1],u=(r-a)/(b-a)
  return [z+(y-z)*u,at[i]+(at[i+1]-at[i])*u]
 }
}

const within=([x,y]:Pair,ring:Pair[])=>ring.reduce((odd,[ax,ay],i)=>{
 const [bx,by]=ring.at(i-1)!
 return (ay>y)!==(by>y)&&x<ax+(y-ay)/(by-ay)*(bx-ax)?!odd:odd
},false)

/** A place where two markings run into each other. The top then breaks through the paint. */
function clashOf(recesses:Recess[]){
 const boxes=recesses.map(({outline})=>{
  const xs=outline.map(p=>p[0]),ys=outline.map(p=>p[1])
  return [Math.min(...xs),max(...xs),Math.min(...ys),max(...ys)]
 })
 for(const [i,a] of recesses.entries())for(const [j,b] of recesses.entries()){
  const [l,r,d,u]=boxes[i],[l2,r2,d2,u2]=boxes[j]
  if(i===j||l>r2||l2>r||d>u2||d2>u)continue
  // Stepped in a little, so that markings which only touch pass.
  const at=inset(turned(a.outline,false),.02).find(p=>within(p,b.outline)&&!b.islands.some(island=>within(p,island)))
  if(at)return at
 }
}

/** Points no further apart than `step`, so that walls follow a curved top. */
const dense=(points:Pair[],step:number)=>points.flatMap(([x,y],i)=>{
 const [nx,ny]=points[(i+1)%points.length],n=ceil(hypot(nx-x,ny-y)/step)||1
 return Array.from({length:n},(_,k):Pair=>[x+(nx-x)*k/n,y+(ny-y)*k/n])
})

/**
 * Top of a ceramic insert with recessed, metal-filled markings. Two points make
 * a cone. More make a domed insert, given from the inner edge to the outer.
 */
export function engravedInsert(parent:T.Object3D,profile:Cone|Pair[],recesses:Recess[],ceramic:T.Material,fill:T.Material,{depth=.13,draft=.035,walls}:{depth?:number;draft?:number;walls?:T.Material}={}){
 const r0=profile[0][0],r1=profile.at(-1)![0],curved=profile.length>2,section=along(profile)
 const height=(x:number,y:number)=>section(hypot(x,y))[0]
 const edge=curved?.6:1.6
 const sheet=()=>({position:[] as number[],normal:[] as number[],occlusion:[] as number[]})
 const top=sheet(),metal=sheet(),sides=walls?sheet():metal

 function face(to:typeof top,outline:Pair[],holes:Pair[][],drop:number){
  const rings=[outline,...holes],all=rings.flat()
  const [contour,...inner]=rings.map(ring=>ring.map(p=>new T.Vector2(...p)))
  // Flat triangles cut through the cone, so halve every edge that is too long.
  // Both neighbours of an edge halve it at the same point.
  const add=(a:Pair,b:Pair,c:Pair)=>{
   const ab=hypot(a[0]-b[0],a[1]-b[1]),bc=hypot(b[0]-c[0],b[1]-c[1]),ca=hypot(c[0]-a[0],c[1]-a[1]),longest=max(ab,bc,ca)
   if(longest>edge){
    if(longest===bc)[a,b,c]=[b,c,a]
    else if(longest===ca)[a,b,c]=[c,a,b]
    const m:Pair=[(a[0]+b[0])/2,(a[1]+b[1])/2]
    add(a,m,c)
    add(m,b,c)
    return
   }
   for(const [x,y] of [a,b,c]){
    const r=hypot(x,y),slope=section(r)[1],tilt=hypot(slope,1)
    to.position.push(x,y,height(x,y)-drop)
    to.normal.push(-slope*x/r/tilt,-slope*y/r/tilt,1/tilt)
    to.occlusion.push(0)
   }
  }
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(contour,inner))add(all[a],all[b],all[c])
 }
 function wall(rim:Pair[],foot:Pair[]){
  const steep=hypot(depth,draft)
  for(let i=0;i<rim.length;i++){
   const j=(i+1)%rim.length,[ax,ay]=rim[i],[bx,by]=rim[j],length=hypot(bx-ax,by-ay)
   if(!length)continue
   const nx=-(by-ay)/length*depth/steep,ny=(bx-ax)/length*depth/steep
   for(const [[x,y],drop] of [[rim[i],0],[foot[i],depth],[foot[j],depth],[rim[i],0],[foot[j],depth],[rim[j],0]] as [Pair,number][]){
    sides.position.push(x,y,height(x,y)-drop)
    sides.normal.push(nx,ny,draft/steep)
    sides.occlusion.push(drop?.45:.15)
   }
  }
 }
 const circle=(r:number)=>Array.from({length:360},(_,i):Pair=>[r*cos(i*tau/360),r*sin(i*tau/360)])
 const holes=[circle(r0).reverse()]
 for(const recess of recesses){
  const fine=(points:Pair[])=>curved?dense(points,edge):points
  const outline=fine(turned(recess.outline,false)),islands=recess.islands.map(island=>fine(turned(island,true)))
  const foot=inset(outline,draft),feet=islands.map(island=>inset(island,draft))
  holes.push([...outline].reverse())
  for(const island of islands)face(top,[...island].reverse(),[],0)
  face(metal,foot,feet,depth)
  wall(outline,foot)
  islands.forEach((island,i)=>wall(island,feet[i]))
 }
 face(top,circle(r1),holes,0)

 const sheets:[typeof top,T.Material][]=[[top,ceramic],[metal,fill]]
 if(walls)sheets.push([sides,walls])
 for(const [{position,normal,occlusion},material] of sheets){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('occlusion',new T.Float32BufferAttribute(occlusion,1))
  const mesh=put(parent,g,material)
  // For the checks.
  if(material===ceramic)mesh.userData.clash=clashOf(recesses)
 }
}
