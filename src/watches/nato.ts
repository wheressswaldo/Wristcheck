import * as T from 'three'
import {ClaspSpace} from './clasp.ts'
import {grid,groupAt,put,tau} from './geometry.ts'
import type {BandPath} from './links.ts'
import {MAT,canvasTex,seeded,sharedStd} from './materials.ts'
import {buildBuckle} from './strap.ts'
import type {Buckle} from './strap.ts'

const {sin,cos,PI:pi,pow,abs,max,min,sign,sqrt,hypot,atan2}=Math
const {lerp,clamp,smoothstep}=T.MathUtils

// A NATO strap: one long piece of webbing that runs over the bar at 12, behind the case and over the bar at 6.
// A second, short piece is sewn on beyond the 12 o'clock bar. It lies on the skin and ends in the keeper that the
// long piece runs through beyond 6. The watch comes off like one on a plain strap with a pin buckle.

/** Distance between the ribs of the webbing. */
const RIB=1.14
export interface NatoSpec {
 path:BandPath
 /** Half axes of the wrist. */
 a:number
 b:number
 width:number
 thick:number
 /** Spring bar at 12: Y, Z and radius. The path starts at `overBar`. */
 bar:{y:number;z:number;r:number}
 /** Height of the caseback. Both layers have to fit below it, see `natoLift`. */
 lift:number
 webbing:T.Material
 /** For the keepers, the tip and the strip around the holes. */
 leather:T.Material
 /** The strip around the holes, with its seam. One tile is its width by 2.6 mm. */
 strip:T.Material
 thread:T.Material
 /** The tip of the long piece, when it isn't the leather of the keepers. */
 tip?:T.Material
 /** Names on the keepers: the one by the buckle, then the two that hold the short piece. */
 keeperMarks?:{materials:[T.Material,T.Material];w:number;h:number}
 /** Width and length of an adjusting hole, for slits in place of ovals. */
 hole?:[number,number]
 /** Distance from the bar to a row of stitches across the long piece, on both sides. */
 stitches?:number
 /** Distance from the bar to the seam at 12, the keeper beside it, and the keeper at 6. */
 seam:number
 keepers:[number,number]
 buckle:Buckle
}
/** How far webbing of a thickness lifts the caseback off the wrist. */
export const natoLift=(thick:number)=>2*thick+.2
/** Where the path of the strap starts: Y and Z of the webbing where it leaves the spring bar. */
export const overBar=({y,z,r}:NatoSpec['bar'],thick:number):[number,number]=>[y+.64*(r+thick/2+.1),z+.77*(r+thick/2+.1)]

/** Woven nylon. One tile covers the width of the strap and two ribs. */
export function webbing(width:number,yarn:string,shade:string){
 const w=1024,h=128,columns=Math.round(width/.6)
 const paint=(relief:boolean)=>canvasTex(w,h,c=>{
  c.fillStyle=relief?'#202020':shade;c.fillRect(0,0,w,h)
  const step=w/columns
  // Neighbouring ribs are half a yarn apart.
  for(let row=-1;row<4;row++)for(let i=-1;i<=columns;i++){
   const x=(i+.5+(row&1)/2)*step,y=(row+.5)*h/2
   const shine=c.createLinearGradient(0,y-h*.3,0,y+h*.3)
   shine.addColorStop(0,relief?'#303030':shade);shine.addColorStop(.3,relief?'#c0c0c0':yarn)
   shine.addColorStop(.7,relief?'#c0c0c0':yarn);shine.addColorStop(1,relief?'#303030':shade)
   c.fillStyle=shine
   c.beginPath();c.ellipse(x,y,step*.44,h*.29,0,0,tau);c.fill()
   if(!relief){
    c.strokeStyle='rgba(0,0,0,.16)';c.lineWidth=1.5
    for(const d of [-.16,.1]){c.beginPath();c.moveTo(x+(d-.05)*step,y-h*.2);c.lineTo(x+(d+.05)*step,y+h*.2);c.stroke()}
   }
  }
 })
 const map=paint(false),bumpMap=paint(true)
 bumpMap.colorSpace=T.NoColorSpace
 for(const t of [map,bumpMap])t.wrapS=t.wrapT=T.RepeatWrapping
 return sharedStd({map,bumpMap,bumpScale:1.1,roughness:.78,metalness:0,envMapIntensity:.55})
}

/** Smooth leather for keepers and tips, and the strip around the holes with a seam along both edges. */
export function strapLeather(color:number,thread:string,ground:string){
 const grain=canvasTex(256,256,c=>{
  const random=seeded(77)
  c.fillStyle='#808080';c.fillRect(0,0,256,256)
  for(let i=0;i<2600;i++){
   c.fillStyle=`rgba(${random()<.5?'0,0,0':'255,255,255'},${.06+random()*.12})`
   c.beginPath();c.arc(random()*256,random()*256,1+random()*3,0,tau);c.fill()
  }
 })
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.colorSpace=T.NoColorSpace
 const seam=canvasTex(256,96,c=>{
  c.fillStyle=ground;c.fillRect(0,0,256,96)
  for(const x of [30,226]){
   c.fillStyle='rgba(0,0,0,.5)';c.fillRect(x-9,0,18,96)
   c.fillStyle=thread;c.beginPath();c.roundRect(x-6,12,12,72,6);c.fill()
  }
 })
 seam.wrapS=seam.wrapT=T.RepeatWrapping
 const look={roughness:.52,metalness:0,envMapIntensity:.5}
 return {
  leather:sharedStd({color,bumpMap:grain,bumpScale:.6,...look}),
  strip:sharedStd({map:seam,...look}),
  thread:sharedStd({color:thread,roughness:.8,envMapIntensity:.4})
 }
}

/** Middle of a layer and the direction along it, in the YZ plane. */
interface Spot {y:number;z:number}
interface Ribbon {from:number;to:number;half:(s:number)=>number;thick:number;/** Distance between ribs, or 0 for a smooth layer. */ribs?:number;/** Width of one tile of the material. */tile:number;pitch:number;shut?:boolean}

/** An open frame with square corners outside and round ones inside, for the `frame` of a buckle. */
export const squareFrame=(bar:number,arm:number)=>(inner:number)=>{
 const near=-5.6,far=5.2,r=1.7,out=inner+arm,s=new T.Shape()
 s.moveTo(-out+.5,near);s.lineTo(-out,near+3);s.lineTo(-out,far+bar);s.lineTo(out,far+bar);s.lineTo(out,near+3);s.lineTo(out-.5,near)
 s.lineTo(inner,near);s.lineTo(inner,far-r);s.absarc(inner-r,far-r,r,0,pi/2,false)
 s.absarc(r-inner,far-r,r,pi/2,pi,false);s.lineTo(-inner,near);s.closePath()
 return s
}

/** A flat layer with round edges along a line. Its Y runs up with `s`. */
function ribbon(at:(s:number)=>Spot,{from,to,half,thick,ribs=0,tile,pitch,shut=false}:Ribbon){
 const across=40,rows=Math.ceil((to-from)/(ribs?ribs/6:.5)),station:number[]=[],along:number[]=[]
 const g=grid(across,rows,(u,v)=>{
  const s=lerp(from,to,v),p=at(s),q=at(s+.05),o=at(s-.05),l=hypot(q.y-o.y,q.z-o.z)
  const a=-u*tau,c=cos(a),d=sin(a),end=shut?sqrt(clamp(min(s-from,to-s)/.35,0,1)):1
  const x=sign(c)*pow(abs(c),.22)*half(s),h=sign(d)*pow(abs(d),.5)*(thick/2+(ribs?.09*cos(s/ribs*tau)-.05:0))*end
  station.push(s);along.push(s/pitch)
  return [x,p.y-(q.z-o.z)/l*h,p.z+(q.y-o.y)/l*h]
 })
 const {uv,position}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/tile,along[i])
 g.setAttribute('station',new T.Float32BufferAttribute(station,1))
 return g
}

/** Everything that hangs on one station turns with it. */
function rides(g:T.BufferGeometry,s:number){
 g.setAttribute('station',new T.Float32BufferAttribute(new Array(g.attributes.position.count).fill(s),1))
 return g
}

export function buildNato(root:T.Object3D,spec:NatoSpec){
 const {path,a,b,width,thick,bar,lift,webbing:web,leather,strip,thread,seam,keepers,buckle,tip,keeperMarks,hole:slit,stitches}=spec
 const length=path.length,tail=min(length*.62,40),half=width/2
 const place=(s:number,h:number)=>{
  const over=h+thick*.98*smoothstep(s,length-4,length+5)
  if(s<=length)return path.above(max(0,s),over)
  const p=path.above(max(0,2*length-s),over)
  return {y:-p.y,z:p.z}
 }
 const woven={thick,ribs:RIB,tile:width+.3,pitch:2*RIB}
 // The short piece lies on the skin and rises to the long one where they are held together.
 const skin=(t:number)=>{
  const l=hypot(sin(t)/a,cos(t)/b),out=thick/2+.12
  return {y:a*sin(t)+sin(t)/a/l*out,z:b*cos(t)-b+cos(t)/b/l*out}
 }
 const angle=(s:number)=>{const p=path.at(s);return atan2(p.y/a,(p.z+b)/b)}
 const under=(s:number,end:number)=>{
  const p=path.at(max(0,s)),room=hypot(p.y,p.z+b)*(1-1/hypot(p.y/a,(p.z+b)/b))
  // On a small wrist the seam lies so close to the skin that it is pressed into the long piece.
  const low=skin(angle(max(0,s))),high=path.above(max(0,s),-clamp(room-thick/2-.12,0,thick)),k=smoothstep(s,3,end-2)
  return {y:lerp(low.y,high.y,k),z:lerp(low.z,high.z,k)}
 }
 const ring=(s0:number)=>{
  // A closed loop of leather, with room for a second layer.
  const high=thick*1.5+.5,low=-thick/2-.22
  const g=grid(72,16,(u,v)=>{
   const t=-u*tau,c=cos(t),d=sin(t),e=v*tau,wall=d<-.3?.2:.55
   const x=sign(c)*pow(abs(c),.3)*(half+.95),h=(high+low)/2+sign(d)*pow(abs(d),.42)*(high-low)/2
   const n=hypot(c,d*1.6),out=sign(cos(e))*pow(abs(cos(e)),.5)*wall,side=sign(sin(e))*pow(abs(sin(e)),.4)*2.1
   const p=path.above(s0+side,h+d*1.6/n*out)
   return [x+c/n*out,p.y,p.z]
  })
  const {uv,position}=g.attributes
  for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/9,uv.getY(i)*1.1)
  return rides(g,s0)
 }
 /** A row of thick stitches across the top of the long piece. */
 const stitch=(side:T.Object3D,s:number,n:number,r:number)=>{
  for(let i=0;i<n;i++){
   const p=place(s+(i%2?.12:-.12),thick/2+.06)
   put(side,rides(new T.CapsuleGeometry(r,width/n*.72,4,8).rotateZ(pi/2-.12).translate((i+.5-n/2)*width/n,p.y,p.z),s),thread)
  }
 }
 for(const twelve of [true,false]){
  const side=groupAt(root,0,0,0,twelve?0:pi)
  side.name=twelve?'band-12':'band-6'
  side.userData.path=path
  const end=twelve?length-5:length+tail,hold=twelve?min(keepers[0],length-22):min(keepers[1],length-8)
  put(side,ribbon(s=>place(s,0),{...woven,from:0,to:end,half:()=>half,shut:false}),web)
  const last=twelve?min(seam,hold-3)+1.2:hold+1.6
  put(side,ribbon(s=>under(s,last),{...woven,from:0,to:last,half:()=>half-.1}),web)
  put(side,ring(hold),leather)
  const name=(at:number,i:0|1)=>{
   if(!keeperMarks)return
   put(side,rides(grid(24,4,(u,v)=>{
    const p=path.above(at+(v-.5)*keeperMarks.h,thick*1.5+1.08)
    return [(u-.5)*keeperMarks.w,p.y,p.z]
   }),at),keeperMarks.materials[i])
  }
  name(hold,1)
  if(stitches)stitch(side,stitches,7,.14)
  if(twelve){
   put(side,ring(length-11.5),leather)
   name(length-11.5,0)
   // Seam of the short piece, and the one that holds the buckle.
   for(const s of [last-1.2,length-7.6])stitch(side,s,9,.17)
   continue
  }
  // Leather around the holes and at the tip.
  const lay=thick/2+.12,from=max(2,length-31),to=length+tail-14,r=3.6
  put(side,ribbon(s=>place(s,lay),{from,to,half:s=>max(.05,r*sqrt(1-max(0,1-min(s-from,to-s)/r)**2)),thick:.7,tile:2*r,pitch:2.6}),strip)
  put(side,ribbon(s=>place(s,0),{from:length+tail-9,to:length+tail+.2,half:()=>half+.12,thick:thick+.5,...(tip?{tile:width+.3,pitch:2*RIB}:{tile:9,pitch:9}),shut:true}),tip??leather)
  for(let at=-28;at<=21;at+=7){
   const s=length+at,h=lay+.4,p=place(s,h),q=place(s+.4,h),o=place(s-.4,h)
   if(s<from+2||s>to-2)continue
   const hole=(slit?new T.PlaneGeometry(...slit):new T.CircleGeometry(1,28).scale(1.45,.95,1)).rotateX(atan2(q.z-o.z,q.y-o.y)).translate(0,p.y,p.z)
   put(side,rides(hole,s),MAT.darkVoid)
  }
 }
 // Behind the case. The long piece comes round the inside of both bars.
 const first=path.at(0),round=hypot(first.y-bar.y,first.z-bar.z),line:T.Vector3[]=[]
 const start=atan2(first.z-bar.z,first.y-bar.y),flat=lift-thick/2-.06
 for(let i=0;i<=8;i++){const t=lerp(start,1.16*pi,i/8);line.push(new T.Vector3(0,bar.y+round*cos(t),bar.z+round*sin(t)))}
 line.push(new T.Vector3(0,16.5,flat),new T.Vector3(0,12,flat),new T.Vector3(0,5,flat))
 const back=new T.CatmullRomCurve3([...line.map(p=>new T.Vector3(0,-p.y,p.z)),...[...line].reverse()],false,'centripetal'),run=back.getLength()
 const spot=(s:number):Spot=>{
  if(s<0||s>run){const e=s<0?0:1,p=back.getPointAt(e),t=back.getTangentAt(e);return {y:p.y+t.y*(s-e*run),z:p.z+t.z*(s-e*run)}}
  return back.getPointAt(s/run)
 }
 // A whole number of ribs, so that they line up with both halves.
 const ribs=run/(2*Math.round(run/RIB/2))
 put(root,ribbon(spot,{...woven,ribs,pitch:2*ribs,from:-.4,to:run+.4,half:()=>half}),web)
 const t0=angle(0),long=2*t0*a
 put(root,ribbon(s=>skin((s/long*2-1)*t0),{...woven,from:0,to:long,half:()=>half-.1}),web)
 buildBuckle(root,new ClaspSpace(path,width,thick/2,-thick/2),buckle,12)
}
