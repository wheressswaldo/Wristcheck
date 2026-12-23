import * as T from 'three'
import {grid,put} from './geometry.ts'
import type {Pair,Point} from './geometry.ts'

const {sin,cos,PI:pi,max,min,sqrt}=Math
const {clamp,lerp,smoothstep}=T.MathUtils

/** A smooth line through measured points, given as [y, half width]. */
export function traced(points:Pair[]){
 const n=points.length
 const step=(i:number)=>(points[i+1][1]-points[i][1])/(points[i+1][0]-points[i][0])
 const slope=points.map((_,i)=>i===0?step(0):i===n-1?step(n-2):(step(i-1)+step(i))/2)
 return (y:number)=>{
  let i=0
  while(i<n-2&&y>points[i+1][0])i++
  const [y0,x0]=points[i],[y1,x1]=points[i+1],h=y1-y0,u=(y-y0)/h
  if(u>1)return x1+slope[n-1]*(y-y1)
  const v=1-u
  return x0*v*v*(1+2*u)+x1*u*u*(3-2*u)+h*u*v*(slope[i]*v-slope[i+1]*u)
 }
}

// One builder shapes the lugs of every round watch. Crown guards are part of
// the outer edge, not separate blocks pushed into it, so nothing can intersect.
interface LugSpec {
 /** Half of the space between the lugs. */
 inner:number
 /** Half of the lug-to-lug length. */
 length:number
 /** Radius hidden below the bezel. */
 clip:number
 edge:(y:number)=>number
 top:(y:number)=>number
 bottom:(y:number)=>number
 /** Extra width on the crown side. Shoulder is where it rises beside the crown. */
 guard?:{shoulder:number;width:(y:number)=>number}
 /** Width of the bevel between the top and the flank. */
 bevel?:number
 /** Height lost from the middle of the top to its outer edge. */
 fall?:number
 /** Bulge of the flank. */
 belly?:number
 /** Radius of the lug tip. */
 tip?:number
 face:T.Material
 flank:T.Material
 edgeFinish?:T.Material
 /** Polished facet beyond the given X, which falls toward the outer edge. */
 lyre?:{from:(y:number)=>number;slope:number;finish:T.Material}
 /** How much earlier the tip ends on the outside than on the inside. */
 rake?:number
}

export function buildLugs(root:T.Object3D,spec:LugSpec){
 const {inner,length,clip,bevel=.14,fall=.2,belly=.12,tip=.7,face,flank,edgeFinish=flank,lyre,rake=0,guard}=spec
 const straight=length-tip
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const swell=sx>0?guard:undefined
  // Each row is a slice across the lug: y, drop over the rounded tip.
  const rows:{y:number;drop:number;at:number}[]=[]
  const add=(at:number)=>rows.push({y:at,drop:0,at})
  if(swell){
   for(let i=0;i<=6;i++)add(swell.shoulder*i/6)
   for(let i=1;i<=14;i++)add(swell.shoulder+.7*i/14)
   for(let i=1;i<=64;i++)add(lerp(swell.shoulder+.7,straight,i/64))
  }else for(let i=0;i<=72;i++)add(straight*i/72)
  for(let i=1;i<=8;i++){
   const a=i/8*pi/2
   rows.push({y:straight+tip*sin(a),drop:tip*(1-cos(a)),at:straight})
  }
  const slice=(v:number)=>{
   const row=rows[Math.round(v*(rows.length-1))]
   const wing=swell?swell.width(row.at):0
   // The outer edge is read where the raked slice meets it.
   const back=rake*smoothstep(row.y,length-3*rake,length)
   const outer=spec.edge(row.y-back)+wing
   const start=row.y<clip?max(inner,sqrt(clip*clip-row.y*row.y)):inner
   const table=max(start,outer-bevel)
   return {...row,back,wing,outer:max(start,outer),start,table,floor:(u:number)=>min(spec.bottom(row.at-back*u),spec.top(row.at-back*u)-row.drop-.4)}
  }
  const n=rows.length-1
  type Slice=ReturnType<typeof slice>
  const across=(s:Slice,x:number)=>(x-s.start)/max(.01,s.outer-s.start)
  const split=(s:Slice)=>{
   if(!lyre)return s.table
   let x=s.start
   for(let i=0;i<4;i++)x=clamp(lyre.from(s.y-s.back*across(s,x)),s.start,s.table)
   return x
  }
  // Guards fall away from the case, so their tops stay below the lug line.
  const height=(s:Slice,x:number)=>{
   const u=across(s,x)
   const out=max(0,x-(s.outer-s.wing))
   return spec.top(s.at-s.back*u)-s.drop-fall*u*u-.24*out-(lyre?lyre.slope*max(0,x-split(s)):0)
  }
  const add3=(columns:number,point:(u:number,s:Slice)=>Point,material:T.Material)=>
   put(root,grid(columns,n,(u,v)=>{
    const row=slice(v),[x,y,z]=point(u,row)
    return [sx*x,sy*(y-row.back*max(0,across(row,x))),z]
   }),material)
  const strip=(from:(s:Slice)=>number,to:(s:Slice)=>number,material:T.Material)=>
   add3(12,(u,s)=>{
    const x=lerp(from(s),to(s),u)
    return [x,s.y,height(s,x)]
   },material)
  strip(s=>s.start,split,face)
  if(lyre)strip(split,s=>s.table,lyre.finish)
  const corner=bevel*.85
  add3(4,(u,s)=>[lerp(s.table,s.outer,u),s.y,height(s,s.table)-corner*u],edgeFinish)
  add3(10,(u,s)=>[s.outer+belly*sin(pi*u),s.y,lerp(height(s,s.table)-corner,s.floor(1),u)],flank)
  add3(4,(u,s)=>[lerp(s.outer,s.start,u),s.y,s.floor(1-u)],flank)
  add3(3,(u,s)=>[s.start,s.y,lerp(s.floor(0),height(s,s.start),u)],flank)
  // Close the tip.
  const end=slice(1)
  put(root,grid(8,3,(u,v)=>{
   const x=lerp(end.start,end.outer,u)
   const z=x>end.table?height(end,end.table)-corner*(x-end.table)/bevel:height(end,x)
   return [sx*x,sy*(length-end.back*u),lerp(z,end.floor(u),v)]
  }),flank)
 }
}

/** A crown guard with a straight outer side, parallel to the crown, that then falls back to the lug. */
export function squareGuard(edge:(y:number)=>number,reach:number,shoulder:number,flat:number,end:number,fall=2.2){
 return {
  shoulder,
  width:(y:number)=>{
   if(y<=shoulder||y>=end)return 0
   const rise=min(1,(y-shoulder)/.3),back=1-max(0,(y-flat)/(end-flat))
   return (reach-edge(y))*(.86+.14*sqrt(rise*(2-rise)))*back**fall
  }
 }
}
