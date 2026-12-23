import * as T from 'three'
import {SVGLoader} from 'three/addons/loaders/SVGLoader.js'
import {put,tau} from './geometry.ts'
import type {Pair} from './geometry.ts'

// Ceramic bezels have their numerals moulded into the surface. The maker coats
// the whole insert with metal and polishes it off again, so metal is left only
// on the floor and walls of the recesses.

const {sin,cos,hypot,max,round}=Math

/** The top of an insert: radius and height at its inner and outer edge. */
export type Cone=[Pair,Pair]
/** A marking seen from above. Islands are the parts inside it that stay ceramic. */
export interface Recess {outline:Pair[];islands:Pair[][]}

/** Corners of a closed path. Repeated points, as at its end, would upset the triangulation. */
const corners=(points:T.Vector2[]):Pair[]=>points.filter((p,i)=>p.distanceTo(points.at(i-1)!)>1e-4).map(({x,y})=>[x,y])
const turned=(points:Pair[],clockwise:boolean)=>
 T.ShapeUtils.isClockWise(points.map(p=>new T.Vector2(...p)))===clockwise?points:[...points].reverse()

/** An SVG glyph, drawn around its own centre with Y down, as recesses in mm. */
export function glyphRecess(path:string,scale:number,x=0):Recess[]{
 const {paths}=new SVGLoader().parse('<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="'+path+'"/></svg>')
 const place=(points:T.Vector2[])=>corners(points).map(([px,py]):Pair=>[x+px*scale,-py*scale])
 return paths[0].toShapes().map(shape=>{
  const {shape:outline,holes}=shape.extractPoints(12)
  return {outline:place(outline),islands:holes.map(place)}
 })
}
export function discRecess(r:number):Recess{
 return {outline:Array.from({length:48},(_,i):Pair=>[r*cos(i*tau/48),r*sin(i*tau/48)]),islands:[]}
}
export function plainRecess(outline:Pair[]):Recess{
 return {outline,islands:[]}
}
/** Move a marking out to a radius and turn it clockwise around the dial. */
export function around({outline,islands}:Recess,radius:number,angle:number):Recess{
 const move=(points:Pair[])=>points.map(([x,y]):Pair=>[
  x*cos(angle)+(radius+y)*sin(angle),(radius+y)*cos(angle)-x*sin(angle)
 ])
 return {outline:move(outline),islands:islands.map(move)}
}

/** Step to the left of the direction of travel: into the metal, for an outline and an island alike. */
function inset(points:Pair[],by:number):Pair[]{
 return points.map(([x,y],i)=>{
  const [ax,ay]=points.at(i-1)!,[bx,by_]=points[(i+1)%points.length]
  const a=hypot(x-ax,y-ay)||1,b=hypot(bx-x,by_-y)||1
  const nx=-(y-ay)/a-(by_-y)/b,ny=(x-ax)/a+(bx-x)/b
  // Mitred corners, kept short where a corner is sharp.
  const k=2*by/max(.5,nx*nx+ny*ny)
  return [x+nx*k,y+ny*k]
 })
}

/**
 * Top of a ceramic insert with recessed, metal-filled markings. The ring is cut
 * into equal sectors, the first one centred at 12, and no marking may cross from
 * one to the next.
 */
export function engravedInsert(parent:T.Object3D,[[r0,z0],[r1,z1]]:Cone,recesses:Recess[],ceramic:T.Material,fill:T.Material,{sectors=24,depth=.13,draft=.035}={}){
 const slope=(z1-z0)/(r1-r0),tilt=hypot(slope,1)
 const height=(x:number,y:number)=>z0+(hypot(x,y)-r0)*slope
 const sheet=()=>({position:[] as number[],normal:[] as number[],occlusion:[] as number[]})
 const top=sheet(),metal=sheet()

 function face(to:typeof top,outline:Pair[],holes:Pair[][],drop:number){
  const all=[outline,...holes].flat()
  const vectors=[outline,...holes].map(ring=>ring.map(p=>new T.Vector2(...p)))
  for(const triangle of T.ShapeUtils.triangulateShape(vectors[0],vectors.slice(1)))for(const i of triangle){
   const [x,y]=all[i],r=hypot(x,y)
   to.position.push(x,y,height(x,y)-drop)
   to.normal.push(-slope*x/r/tilt,-slope*y/r/tilt,1/tilt)
   to.occlusion.push(0)
  }
 }
 function wall(rim:Pair[],foot:Pair[]){
  for(let i=0;i<rim.length;i++){
   const j=(i+1)%rim.length,[ax,ay]=rim[i],[bx,by]=rim[j],length=hypot(bx-ax,by-ay)
   if(!length)continue
   const steep=hypot(depth,draft),nx=-(by-ay)/length*depth/steep,ny=(bx-ax)/length*depth/steep
   const quad=[[...rim[i],0],[...foot[i],depth],[...foot[j],depth],[...rim[i],0],[...foot[j],depth],[...rim[j],0]]
   for(const [x,y,drop] of quad){
    metal.position.push(x,y,height(x,y)-drop)
    metal.normal.push(nx,ny,draft/steep)
    metal.occlusion.push(drop?.45:.15)
   }
  }
 }

 const step=tau/sectors
 const inSector:Pair[][][]=Array.from({length:sectors},()=>[])
 for(const recess of recesses){
  const outline=turned(recess.outline,false),islands=recess.islands.map(island=>turned(island,true))
  const foot=inset(outline,draft),feet=islands.map(island=>inset(island,draft))
  const x=outline.reduce((sum,p)=>sum+p[0],0),y=outline.reduce((sum,p)=>sum+p[1],0)
  inSector[(round(Math.atan2(x,y)/step)+sectors)%sectors].push(turned(outline,true))
  for(const island of islands)face(top,turned(island,false),[],0)
  face(metal,foot,feet,depth)
  wall(outline,foot)
  islands.forEach((island,i)=>wall(island,feet[i]))
 }
 const arc=(r:number,i:number,from:number,to:number)=>Array.from({length:33},(_,k):Pair=>{
  const t=(i+from+(to-from)*k/32)*step
  return [r*sin(t),r*cos(t)]
 })
 inSector.forEach((holes,i)=>face(top,[...arc(r1,i,.5,-.5),...arc(r0,i,-.5,.5)],holes,0))

 for(const [{position,normal,occlusion},material] of [[top,ceramic],[metal,fill]] as const){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('occlusion',new T.Float32BufferAttribute(occlusion,1))
  put(parent,g,material)
 }
}
