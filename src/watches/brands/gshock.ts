import * as T from 'three'
import {tau} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import type {BandPath} from '../links.ts'
import {metal} from '../metal.ts'
import type {Letter} from '../square-type.ts'
import {blackResin,buildStrap,slotShape} from '../strap.ts'

// What the G-Shocks share: outlines with rounded corners for the resin, the dimples, and the ribbed strap.

const {PI:pi,abs,sin,cos,tan,atan2,hypot,min,max}=Math
const {lerp,clamp,smoothstep}=T.MathUtils

/** A quarter of an outline as corners from 3 to 12 o'clock with a radius each, mirrored into a whole one. */
export type Corner=[x:number,y:number,r:number]
export function outline(quarter:Corner[]){
 const back=[...quarter].reverse(),flip=(c:Corner[],x:number,y:number)=>c.map(([a,b,r]):Corner=>[a*x,b*y,r])
 const all=[...quarter,...flip(back,-1,1),...flip(quarter,-1,-1),...flip(back,1,-1)],out:Pair[]=[]
 all.forEach(([x,y,r],i)=>{
  const [px,py]=all.at(i-1)!,[qx,qy]=all[(i+1)%all.length],p=hypot(px-x,py-y),q=hypot(qx-x,qy-y)
  const a=new T.Vector2((px-x)/p,(py-y)/p),b=new T.Vector2((qx-x)/q,(qy-y)/q)
  const half=Math.acos(clamp(a.dot(b),-1,1))/2,back=min(r/tan(half),p*.49,q*.49)
  const n=back<.02?0:Math.ceil((pi-2*half)*max(r,.2)/.16)+1
  for(let k=0;k<=n;k++){
   const t=n?k/n:0,u=1-t
   out.push([x+back*(a.x*u*u+b.x*t*t),y+back*(a.y*u*u+b.y*t*t)])
  }
 })
 return out
}
/** Radius of an outline in each direction, clockwise from 12. */
export function reach(points:Pair[]){
 const at=points.map(([x,y])=>({a:(atan2(x,y)+tau)%tau,x,y})).sort((p,q)=>p.a-q.a)
 return (angle:number):Pair=>{
  const a=(angle+tau)%tau
  let i=at.findIndex(p=>p.a>a)
  if(i<0)i=0
  const p=at.at(i-1)!,q=at[i],dx=q.x-p.x,dy=q.y-p.y,s=sin(a),c=cos(a),r=(p.x*dy-p.y*dx)/(s*dy-c*dx)
  return [s*r,c*r]
 }
}
/** The dimples of case and strap: a ring-shaped hollow around a flat stud. */
export const dimple=(d:number,r:number,deep:number)=>-deep*smoothstep(r-d,0,.4)*smoothstep(d,r*.52,r*.74)

export const line=(text:string,edges:Pair[])=>edges.map(([a,b],i):Letter=>[text[i],a,b])

/** Ends of the two thick ribs of the strap and the start of its flat part, from the case. */
export type Ribs=[number,number,number,number,number]
function relief([a,b,c,d,e]:Ribs,x:number,s:number){
 const rib=(from:number,to:number)=>s<from-.3||s>to+.3?-1.1:-1.1+(.35+.75*smoothstep(s,from+.9,from+1.6))*smoothstep(s,from-.2,from+.1)-1.05*(1-Math.sqrt(1-clamp((s-to+.9)/.95,0,1)**2*.999))
 if(s<(b+c)/2)return max(-1.1,rib(a,b)+.75)+dimple(hypot(abs(x)-8.8,s-a-3.2),1.45,.4)
 if(s<(d+e)/2)return max(-1.1,rib(c,d)+.7)+dimple(hypot(abs(x)-7.8,s-c-3.1),1.4,.4)
 // The flat part has a raised border.
 const start=-1.1+(.35+.75*smoothstep(s,e+.8,e+1.5))*smoothstep(s,e-.2,e+.1),panel=smoothstep(6.1-abs(x),0,.25)*smoothstep(s,e+4.3,e+4.6)
 return max(-1.1,start+.35)-.22*panel
}
const corner=(s:number,end:number)=>.75*(1-Math.sqrt(1-clamp((s-end+1.1)/1.1,0,1)**2*.999))
function halfWidth([a,b,c,d,e]:Ribs,s:number){
 if(s<a)return 8+4*smoothstep(s,a-.25,a)
 if(s<(b+c)/2)return lerp(12.65,12.2,(s-a)/(b-a))-corner(s,b)
 if(s<(d+e)/2)return lerp(11.65,11.15,(s-c)/(d-c))-corner(s,d)
 return lerp(10.5,9,smoothstep(s,e-6,e+26))
}

/** The buckle is a wide bar whose arms sweep in to the pin. */
function buckleFrame(inner:number){
 const s=new T.Shape(),far=5.4,bar=3.9,out=inner+2.6
 s.moveTo(-inner-.9,-5.6)
 s.bezierCurveTo(-inner-1,-2.6,-out,-1,-out,2)
 s.lineTo(-out,far+bar-3.4);s.quadraticCurveTo(-out,far+bar,-out+3.6,far+bar)
 s.lineTo(out-3.6,far+bar);s.quadraticCurveTo(out,far+bar,out,far+bar-3.4)
 s.lineTo(out,2);s.bezierCurveTo(out,-1,inner+1,-2.6,inner+.9,-5.6)
 s.lineTo(inner,-5.6);s.bezierCurveTo(inner,-2.4,inner+.2,-1.4,inner+.2,1)
 s.lineTo(inner+.2,far-2.6);s.quadraticCurveTo(inner+.2,far,inner-2.4,far)
 s.lineTo(-inner+2.4,far);s.quadraticCurveTo(-inner-.2,far,-inner-.2,far-2.6)
 s.lineTo(-inner-.2,1);s.bezierCurveTo(-inner-.2,-1.4,-inner,-2.4,-inner,-5.6);s.closePath()
 return s
}

/** The resin strap of the slim G-Shocks, with a steel buckle and a wide slotted keeper. */
export function gShockStrap(band:T.Object3D,path:BandPath,ribs:Ribs){
 const [a,b,c,d,e]=ribs
 buildStrap(band,{
  path,width:25.2,buckleWidth:18,thick:2.9,material:blackResin(),
  resin:{relief:(x,s)=>relief(ribs,x,s),half:s=>halfWidth(ribs,s),steps:[a,a+2.1,a+3.2,a+4.3,c+2,c+3.1,c+4.2,a+1.2,b-.3,(b+c)/2,c+1.2,d-.3,(d+e)/2,e+1.1,e+4.4]},
  tail:33,holes:{pitch:6.6,before:8,after:3,shape:()=>slotShape(3.6,2),both:true},
  keepers:[{at:12.4,length:12.4,thick:1,slot:[11,1.9]}],
  buckle:{metal:metal('steel','satin'),bow:()=>0,bar:3.9,depth:1.9,square:true,prong:2.6,frame:{shape:buckleFrame,reach:7.4}}
 })
}
