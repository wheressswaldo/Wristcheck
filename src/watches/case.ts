import * as T from 'three'
import {grid,put} from './geometry.ts'
import type {Pair,Point} from './geometry.ts'

const {sin,cos,PI:pi,max,min,sqrt}=Math
const {lerp,smoothstep}=T.MathUtils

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
 /** Polished band on the inner side of the top, as a share of its width. */
 lyre?:{share:(y:number)=>number;finish:T.Material}
}

export function buildLugs(root:T.Object3D,spec:LugSpec){
 const {inner,length,clip,bevel=.14,fall=.2,belly=.12,tip=.7,face,flank,edgeFinish=flank,lyre,guard}=spec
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
   const outer=spec.edge(row.y)+wing
   const start=row.y<clip?max(inner,sqrt(clip*clip-row.y*row.y)):inner
   const table=max(start,outer-bevel)
   return {...row,wing,outer:max(start,outer),start,table,top:spec.top(row.at)-row.drop,bottom:min(spec.bottom(row.at),spec.top(row.at)-row.drop-.4)}
  }
  const n=rows.length-1
  // Guards fall away from the case, so their tops stay below the lug line.
  const height=(s:ReturnType<typeof slice>,x:number)=>{
   const u=(x-s.start)/max(.01,s.outer-s.start)
   const out=max(0,x-(s.outer-s.wing))
   return s.top-fall*u*u-.24*out
  }
  const add3=(columns:number,point:(u:number,s:ReturnType<typeof slice>)=>Point,material:T.Material)=>
   put(root,grid(columns,n,(u,v)=>{
    const [x,y,z]=point(u,slice(v))
    return [sx*x,sy*y,z]
   }),material)
  const split=(s:ReturnType<typeof slice>)=>lyre?lerp(s.start,s.table,lyre.share(s.at)):s.start
  if(lyre)add3(8,(u,s)=>{
   const x=lerp(s.start,split(s),u)
   return [x,s.y,height(s,x)-.4*(1-u)**1.4]
  },lyre.finish)
  add3(14,(u,s)=>{
   const x=lerp(split(s),s.table,u)
   return [x,s.y,height(s,x)]
  },face)
  const corner=bevel*.85
  add3(4,(u,s)=>[lerp(s.table,s.outer,u),s.y,height(s,s.table)-corner*u],edgeFinish)
  add3(10,(u,s)=>[s.outer+belly*sin(pi*u)*smoothstep(s.y,0,2),s.y,lerp(height(s,s.table)-corner,s.bottom,u)],flank)
  add3(4,(u,s)=>[lerp(s.outer,s.start,u),s.y,s.bottom],flank)
  add3(3,(u,s)=>[s.start,s.y,lerp(s.bottom,height(s,s.start)-(lyre?.4:0),u)],flank)
  // Close the tip.
  const end=slice(1)
  put(root,grid(8,3,(u,v)=>{
   const x=lerp(end.start,end.outer,u)
   const z=x>end.table?height(end,end.table)-corner*(x-end.table)/bevel:height(end,x)
   return [sx*x,sy*length,lerp(z,end.bottom,v)]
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
