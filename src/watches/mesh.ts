import * as T from 'three'
import type {BandPath} from './links.ts'
import {MAT} from './materials.ts'

// A coarse woven steel band, often called Milanese or shark mesh. Flat wires turn around each other, and
// their crowns show as rows of leaning ovals that are ground flat. Every crown is a solid of its own that
// stays rigid while the band bends, over a dark sheet that closes the gaps between them.

const {sin,cos,PI:pi,ceil,hypot}=Math

export interface MeshSpec {
 /** Along the middle of the band's thickness. */
 path:BandPath
 /** Stations where the weave starts and ends. The end may lie past the end of the path, under the other half. */
 from:number
 to:number
 width:number
 thick:number
 /** Distance between two crowns along the band, and between two columns. */
 pitch:number
 column:number
 /** Share of the pitch by which each column runs ahead of the one before it. */
 shift:number
 /** Half sizes of a crown across and along, and how far its long axis leans, in radians. */
 crown:[number,number]
 lean:number
 metal:T.Material
 /** Between the crowns. */
 floor:T.Material
 /** Eyelets for the pin of the clasp: stations, outer radius and radius of the opening. */
 eyelets?:{at:number[];outer:number;inner:number}
}

/** Collects vertices on the band. X runs across, V along and H away from the wrist. */
class Weave {
 private data:Record<'position'|'normal'|'outward'|'occlusion'|'station',number[]>={position:[],normal:[],outward:[],occlusion:[],station:[]}
 private index:number[]=[]
 count=0
 private spots=new Map<number,number[]>()
 private place:(s:number)=>number[]
 constructor(place:(s:number)=>number[]){this.place=place}
 /** Y, Z and the slope of the band at a station. */
 private spot(s:number){
  const key=Math.round(s*1e4),known=this.spots.get(key)
  if(known)return known
  const made=this.place(s)
  this.spots.set(key,made)
  return made
 }
 /** A point beside a station that belongs to it. */
 add(s:number,x:number,v:number,h:number,nx:number,nv:number,nh:number,dark=0){
  const [y,z,c,d]=this.spot(s),{position,normal,outward,occlusion,station}=this.data
  position.push(x,y+c*v-d*h,z+d*v+c*h)
  normal.push(nx,c*nv-d*nh,d*nv+c*nh)
  outward.push(0,-d,c)
  occlusion.push(dark)
  station.push(s)
  return this.count++
 }
 triangle(...corners:[number,number,number]){this.index.push(...corners)}
 /** Close the strip between two rings of N points that run counterclockwise seen from outside. */
 strip(outer:number,inner:number,n:number){
  for(let i=0;i<n;i++){
   const k=(i+1)%n
   this.triangle(outer+i,outer+k,inner+k)
   this.triangle(outer+i,inner+k,inner+i)
  }
 }
 fan(ring:number,n:number){for(let i=2;i<n;i++)this.triangle(ring,ring+i-1,ring+i)}
 build(parent:T.Object3D,material:T.Material){
  const g=new T.BufferGeometry()
  for(const [name,values] of Object.entries(this.data))g.setAttribute(name,new T.Float32BufferAttribute(values,name==='occlusion'||name==='station'?1:3))
  g.setIndex(this.index)
  const mesh=new T.Mesh(g,material)
  mesh.castShadow=mesh.receiveShadow=true
  parent.add(mesh)
 }
}

/** Add one half of a mesh band to its group. */
export function weave(parent:T.Object3D,spec:MeshSpec){
 const {path,from,to,width,thick,pitch,column,shift,crown:[a,b],lean,metal,floor,eyelets}=spec
 const place=(s:number)=>{
  // Past its end the band goes on along the other half, which mirrors this one.
  const over=s>path.length,q=path.above(over?2*path.length-s:s,0)
  return over?[-q.y,q.z,q.slope.y,-q.slope.z]:[q.y,q.z,q.slope.y,q.slope.z]
 }
 const top=thick/2,skin=new Weave(place),dark=new Weave(place)
 const near=(x:number,s:number,room:number)=>eyelets?.at.some(e=>hypot(x,s-e)<eyelets.outer+room)

 const columns=Math.round(width/column),step=width/columns
 for(const face of [1,-1]){
  const n=face>0?14:8
  for(let j=0;j<columns;j++){
   const x=(j+.5)*step-width/2,start=from+((j*shift)%1-.5)*pitch
   for(let i=0;i<=ceil((to-from)/pitch)+1;i++){
    const s=start+i*pitch
    if(s+b*.5<from||s-b*.5>to||near(x,s,-.35))continue
    // From the ground face over a rounded shoulder down between the neighbours.
    const rings=([[.84,0,.1],[.95,.07,.75],[1.02,.3,1.35]] as const).map(([k,deep,tilt])=>{
     const first=skin.count
     for(let q=0;q<n;q++){
      const t=q/n*2*pi*face,p=cos(t),r=sin(t)
      const u=k*(a*p*cos(lean)+b*r*sin(lean)),v=k*(b*r*cos(lean)-a*p*sin(lean))
      const nu=p/a*cos(lean)+r/b*sin(lean),nv=r/b*cos(lean)-p/a*sin(lean),l=hypot(nu,nv)
      const edge=Math.max(-width/2-x,Math.min(width/2-x,u))
      skin.add(s,x+edge,Math.max(from-s,Math.min(to-s,v)),face*(top-deep),nu/l*sin(tilt),nv/l*sin(tilt),face*cos(tilt),deep>.2?.55:0)
     }
     return first
    })
    skin.strip(rings[2],rings[1],n)
    skin.strip(rings[1],rings[0],n)
    skin.fan(rings[0],n)
   }
  }
 }

 // Seen from the side the turns of the outermost wires lie one over the other like shingles.
 const n=12
 for(const side of [-1,1])for(let i=0;i<(to-from)/pitch-.4;i++){
  const s=from+(i+.6)*pitch,ring=(k:number,out:number,tilt:number)=>{
   const first=skin.count
   for(let q=0;q<n;q++){
    const t=-side*q/n*2*pi,h=k*(top-.12)*cos(t),v=k*pitch*.62*sin(t)+h*.3
    skin.add(s,side*(width/2+out-v*.09),v,h,side*cos(tilt),sin(t)*sin(tilt),cos(t)*sin(tilt),out<0?.6:0)
   }
   return first
  }
  const foot=ring(1,-.35,1.3),rim=ring(1,.02,.8),flat=ring(.86,.1,.1)
  skin.strip(foot,rim,n)
  skin.strip(rim,flat,n)
  skin.fan(flat,n)
 }

 // The sheet between the crowns, open to neither side.
 const rows=ceil((to-from)/(pitch/2)),half=width/2-.12,depth=top-.42
 const line=(x:number,h:number,nx:number,nh:number)=>Array.from({length:rows+1},(_,i)=>dark.add(from+(to-from)*i/rows,x,0,h,nx,0,nh,.8))
 const quad=(p:number[],q:number[])=>{for(let i=0;i<rows;i++){dark.triangle(p[i],q[i],q[i+1]);dark.triangle(p[i],q[i+1],p[i+1])}}
 quad(line(-half,depth,0,1),line(half,depth,0,1))
 quad(line(half,-depth,0,-1),line(-half,-depth,0,-1))
 quad(line(half,depth,1,0),line(half,-depth,1,0))
 quad(line(-half,-depth,-1,0),line(-half,depth,-1,0))

 // A soldered bar closes the free end.
 for(const [h0,h1] of [[top-.05,-top+.05]]){
  const w=width/2,ring=([[-w,h0],[w,h0],[w,h1],[-w,h1]] as const),front=ring.map(([x,h])=>skin.add(to,x,.1,h,0,1,0))
  skin.triangle(front[0],front[2],front[1]);skin.triangle(front[0],front[3],front[2])
  for(let i=0;i<4;i++){
   const [p,q]=[ring[i],ring[(i+1)%4]],nx=i===1?1:i===3?-1:0,nh=i===0?1:i===2?-1:0
   const [k,l,m,o]=[skin.add(to,p[0],-.7,p[1],nx,0,nh),skin.add(to,q[0],-.7,q[1],nx,0,nh),skin.add(to,q[0],.1,q[1],nx,0,nh),skin.add(to,p[0],.1,p[1],nx,0,nh)]
   skin.triangle(k,l,m);skin.triangle(k,m,o)
  }
 }

 if(eyelets){
  const hole=new Weave(place),n=32,{outer,inner}=eyelets
  for(const s of eyelets.at)if(s+outer<to)for(const face of [1,-1]){
   const ring=(to:Weave,r:number,h:number,out:number,up:number,shade=0)=>{
    const first=to.count
    for(let q=0;q<n;q++){const t=q/n*2*pi*face;to.add(s,r*cos(t),r*sin(t),face*h,out*cos(t),out*sin(t),face*up,shade)}
    return first
   }
   const h=top+.1,rings=[ring(skin,outer,h-.45,1,0,.4),ring(skin,outer,h-.1,.9,.45),ring(skin,outer-.14,h,.1,1),ring(skin,inner+.18,h,-.1,1),ring(skin,inner,h-.15,-.9,.45),ring(skin,inner,h-1,-1,.1,.7)]
   for(let i=1;i<rings.length;i++)skin.strip(rings[i-1],rings[i],n)
   hole.fan(ring(hole,inner,h-.95,0,1),n)
  }
  if(hole.count)hole.build(parent,MAT.darkVoid)
 }
 dark.build(parent,floor)
 skin.build(parent,metal)
}
