import * as T from 'three'
import {ClaspSpace} from './clasp.ts'
import {groupAt,polar,put} from './geometry.ts'
import type {Pair} from './geometry.ts'
import type {BandPath} from './links.ts'
import {MAT,sharedStd} from './materials.ts'

// The soft strap of a sports smartwatch, closed by a pin and a tuck. A pin near the round end of the 12 o'clock half goes
// through a hole of the other half, which lies outside, and the rest of that half goes through a slot to the inside.

const {sin,cos,PI:pi,abs,min,max,sqrt,floor}=Math
const {smoothstep,clamp}=T.MathUtils

export interface TuckSpec {
 path:BandPath
 /** Half the width along the band, without the round ends and the wider part around the slot. */
 half:(s:number)=>number
 /** Thickness along the band. It should be even from 10 mm on. */
 thick:(s:number)=>number
 material:T.Material
 metal:T.Material
 /** Clear distance along the band from the pin to the middle of the slot, and half the length and width of the slot. */
 slot:{at:number;half:Pair}
 /** Half the width of the band around the slot. */
 wide:number
 /** Length of the 12 o'clock half beyond the pin. */
 end:number
 /** Length of the other half beyond the pin. A small wrist takes less of it. */
 tail:number
 holes:{pitch:number;radius:number;/** From the case to the first one. */from:number;/** Beyond the pin. */after:number;/** At most this many towards the case. */before?:number}
 /** Radius of the plate that holds the pin, on the side of the wrist. */
 plate:number
 /** The head of the pin, where it isn't a steel one that fits its hole. */
 stud?:{radius:number;material:T.Material}
}

/** Shade at the bottom of a hole in a light strap. */
const hollow=sharedStd({color:0x4a4643,roughness:.9,envMapIntensity:.2})
const RIDE=3.6

export function buildTuck(root:T.Object3D,spec:TuckSpec){
 const {path,material,slot,end,holes}=spec,{length}=path,t=spec.thick(length),layer=t+.08,tail=min(spec.tail,length-14)
 const across=length-slot.at
 // The inner layer lies on the skin: first the 12 o'clock half and its end, then the tail that came through the slot.
 const lift=(s:number,twelve:boolean)=>layer*(twelve?smoothstep(s,length-tail-10,length-tail)*(1-smoothstep(s,across-RIDE,across+RIDE))
  :smoothstep(s,length-slot.at-2,length-end-.5)*(1-smoothstep(s,length+slot.at-RIDE,length+slot.at+RIDE)))
 const place=(s:number,h:number)=>{
  if(s<=length)return path.above(s,h)
  const p=path.above(max(0,2*length-s),h)
  return {y:-p.y,z:p.z}
 }
 for(const twelve of [true,false]){
  const side=groupAt(root,0,0,0,twelve?0:pi),stop=length+(twelve?end:tail)
  side.name=twelve?'band-12':'band-6'
  side.userData.path=path
  const half=(s:number)=>{
   const near=max(0,1-abs(s-across)/13),w=spec.half(s)+(twelve?(spec.wide-spec.half(s))*near*near*(3-2*near):0)
   // Both ends are round.
   const left=stop-s
   return left<w?sqrt(max(0,w*w-(w-left)**2)):w
  }
  put(side,skin(stop,half,s=>spec.thick(s)*sqrt(1-(1-clamp((stop-s)/.9,0,1))**2),(s,h)=>place(s,h+lift(s,twelve)),twelve?{at:across,half:slot.half}:null),material)
  if(!twelve){
   const before=Math.min(holes.before??99,max(0,floor((length-holes.from)/holes.pitch)))
   for(let i=-before;i<=holes.after;i++)for(const face of i?[1,-1]:[-1]){
    const s=length+i*holes.pitch,g=new T.CircleGeometry(holes.radius,28),at=g.attributes.position
    if(face<0)g.rotateY(pi)
    // Every point follows the strap, which bends over the layer inside.
    for(let j=0;j<at.count;j++){
     const along=s+at.getY(j),{y,z}=place(along,face*(t/2+.03)+lift(along,false))
     at.setXYZ(j,at.getX(j),y,z)
    }
    g.computeVertexNormals()
    g.setAttribute('station',new T.Float32BufferAttribute(new Array(at.count).fill(s),1))
    put(side,g,hollow)
   }
  }
 }
 const space=new ClaspSpace(path,2*spec.half(length),t/2,-t/2)
 root.add(space.group)
 // For the animation: where the strap leaves the pin, where it enters the slot, and how much has to come out.
 space.group.userData.tuck={from:end,to:slot.at,slack:tail-slot.at+4,hold:end+3}
 const pin=space.piece('buckle-pin',12,0,0,0),inside=pin.mount(0,-t/2),outside=pin.mount(0,layer+t/2),r=holes.radius
 inside.rotateY(pi)
 put(inside,polar([[0,.12],[spec.plate-.5,.12],[spec.plate-.12,.06],[spec.plate,-.1],[spec.plate,-.5]],0,0,72),spec.metal)
 const head=spec.stud?.radius??r
 put(outside,polar([[0,.12],[head*.6,.08],[head*.9,-.12],[head,-.4],[min(head,r)*.7,-t-layer+.4]],0,0,40),spec.stud?.material??MAT.steel)
 pin.done()
}

/** One closed skin, thick in the middle and round at its edges, with a slot cut through. */
function skin(stop:number,half:(s:number)=>number,thick:(s:number)=>number,place:(s:number,h:number)=>{y:number;z:number},slot:{at:number;half:Pair}|null){
 const rows=new Set<number>([0,stop])
 for(let s=.35;s<12;s+=.35)rows.add(s)
 for(let s=12;s<stop-12;s+=.9)rows.add(s)
 // Close together where the end turns round.
 for(let i=0;i<=40;i++)rows.add(stop-12*(1-cos(i/40*pi/2)))
 for(const i of [-1,1])if(slot)rows.add(slot.at+i*slot.half[0])
 const all=[...rows].sort((a,b)=>a-b).filter((s,i,list)=>!i||s-list[i-1]>.004),NX=40,ring=2*NX
 // Around the section: across the top from left to right, and back underneath.
 const columns=Array.from({length:ring},(_,i)=>{const a=(i<NX?i/NX-.5:1.5-i/NX)*pi;return {u:sin(a),up:i%NX?i<NX?1:-1:0}})
 const position:number[]=[],station:number[]=[],index:number[]=[]
 for(const s of all)for(const {u,up} of columns){
  const p=place(s,up*thick(s)/2*(1-abs(u)**9)**.5)
  position.push(u*half(s),p.y,p.z)
  station.push(s)
 }
 const w=slot?half(slot.at):1,cut=(i:number)=>slot&&abs(columns[i].u)*w<slot.half[1]
 const open=(j:number)=>slot&&all[j]>=slot.at-slot.half[0]-1e-3&&all[j+1]<=slot.at+slot.half[0]+1e-3
 // Walls have points of their own, or they would round off the faces.
 const wall=(a:number,b:number)=>{
  const at=(k:number)=>(floor(k/ring)*ring+(ring+NX-k%ring)%ring),first=position.length/3
  for(const k of [a,b,at(b),at(a)]){
   position.push(...position.slice(k*3,k*3+3))
   station.push(station[k])
  }
  index.push(first,first+1,first+2,first,first+2,first+3)
 }
 for(let j=0;j<all.length-1;j++)for(let i=0;i<ring;i++){
  const n=(i+1)%ring,a=j*ring+i,b=j*ring+n,c=a+ring,d=b+ring
  if(open(j)&&cut(i)&&cut(n)){
   if(i<NX){
    if(!open(j-1))wall(b,a)
    if(!open(j+1))wall(c,d)
    if(!cut(i-1))wall(a,c)
    if(!cut(n+1))wall(d,b)
   }
   continue
  }
  index.push(a,b,d,a,d,c)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(position,3))
 g.setAttribute('station',new T.Float32BufferAttribute(station,1))
 g.setAttribute('uv',new T.Float32BufferAttribute(station.flatMap((s,i)=>[position[i*3]/8,s/8]),2))
 g.setIndex(index)
 g.computeVertexNormals()
 return g
}
