import * as T from 'three'
import {grid,groupAt,put,tau} from './geometry.ts'
import type {Pair} from './geometry.ts'
import {BandPath} from './links.ts'
import {canvasTex,sharedStd} from './materials.ts'
import {wristCurve} from './wrist.ts'

const {sin,cos,PI:pi,pow,abs,max,min,sign,sqrt,exp,round:nearest,ceil,hypot,atan2}=Math
const {lerp,clamp,smoothstep}=T.MathUtils

// A strap with a hook-and-loop closure. The half at 6 is short and carries a ring. The one at 12 runs under
// the wrist, through the ring and back over itself, where its lining sticks to its own outside.

export interface VelcroSpec {
 /** Half axes of the wrist. */
 a:number
 b:number
 /** Where the strap turns round the spring bars: Y and Z. */
 bar:Pair
 width:number
 /** Thickness of the padded ends at the lugs, and of the long strap. */
 pad:number
 thick:number
 /** Length of the short half from the bar, and of the pad on the long half. */
 short:number
 patch:number
 /** The whole long half, as far as the wrist leaves room for it. */
 length:number
 /** Seam round each pad: its half width, and where it starts and ends along the strap. */
 seam:{half:number;from:number;to:number}
 /** Outside of the ring, from the middle of its inner bar to the middle of its outer bar, and the size of its wire. */
 ring:{width:number;length:number;wire:Pair;at:number}
 fabric:T.Material
 loops:T.Material
 thread:T.Material
 ringMaterial:T.Material
 /** Print, drawn upright toward the lug on each pad. On the end it reads from the tip on, with its top toward 9 o'clock. */
 print:{twelve:Label;six:Label;end:Label}
}
export interface Label {material:T.Material;/** Across the text, and its height. */size:Pair;/** Middle of it, as X and the distance from the bar or from the tip. */at:Pair}

/** Fine synthetic canvas. One tile covers 5 mm. */
export function canvasFabric(){
 const size=256,n=14,paint=(relief:boolean)=>canvasTex(size,size,c=>{
  c.fillStyle=relief?'#383838':'#0b0b0c';c.fillRect(0,0,size,size)
  const step=size/n
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const flat=(x+y)%2
   c.fillStyle=relief?flat?'#b4b4b4':'#8c8c8c':flat?'#1d1d1f':'#161618'
   const w=step*(flat?.86:.62),h=step*(flat?.62:.86)
   c.beginPath();c.roundRect((x+.5)*step-w/2,(y+.5)*step-h/2,w,h,3);c.fill()
  }
 })
 const map=paint(false),bumpMap=paint(true)
 bumpMap.colorSpace=T.NoColorSpace
 for(const t of [map,bumpMap]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(.2,.2)}
 return sharedStd({map,bumpMap,bumpScale:.5,roughness:.5,metalness:0,envMapIntensity:.6})
}
/** The fluffy side of the closure. One tile covers 8 mm. */
export function loopPile(){
 const paint=(relief:boolean)=>canvasTex(512,512,c=>{
  let seed=911
  const random=()=>(seed=seed*16807%2147483647)/2147483647
  c.fillStyle=relief?'#303030':'#070708';c.fillRect(0,0,512,512)
  c.lineWidth=2.4
  for(let i=0;i<5200;i++){
   const x=random()*512,y=random()*512,r=4+random()*9,from=random()*tau,v=relief?70+random()*170:14+random()*22
   c.strokeStyle=`rgb(${v},${v},${v+(relief?0:1)})`
   for(const dx of x<14?[0,512]:x>498?[0,-512]:[0])for(const dy of y<14?[0,512]:y>498?[0,-512]:[0]){c.beginPath();c.arc(x+dx,y+dy,r,from,from+2.4);c.stroke()}
  }
 })
 const map=paint(false),bumpMap=paint(true)
 bumpMap.colorSpace=T.NoColorSpace
 for(const t of [map,bumpMap]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(.125,.125)}
 return sharedStd({map,bumpMap,bumpScale:2.2,roughness:.95,metalness:0,envMapIntensity:.4})
}
/** Print of one or more grays on clear ground, in a field of so many mm. The middle is the origin. */
export function label(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void){
 const k=min(48,2048/w),alphaMap=canvasTex(nearest(w*k),nearest(h*k),c=>{
  c.fillStyle='#000';c.fillRect(0,0,w*k,h*k)
  c.scale(k,k);c.translate(w/2,h/2)
  c.fillStyle=c.strokeStyle='#fff'
  paint(c)
 })
 alphaMap.colorSpace=T.NoColorSpace
 const material=sharedStd({color:0xe6e7e8,alphaMap,transparent:true,depthWrite:false,roughness:.6,metalness:0,envMapIntensity:.4})
 material.userData.noShadow=true
 return material
}

/** Height of the outside and depth of the inside at a place on a layer. */
type Section=(x:number,s:number)=>Pair
interface Layer {path:BandPath;end:number;half:number;section:Section;/** Radius with which it turns round a bar at its start and at its end. */turn:[number,number]}

/** A closed layer of cloth. Its UVs are in mm. */
function cloth({path,end,half,section,turn:[r0,r1]}:Layer,edges:number[]){
 const at=new Set<number>()
 for(let i=0,n=ceil(end/.8);i<=n;i++)at.add(end*i/n)
 for(const e of edges)for(let i=-4;i<=4;i++)at.add(clamp(e+i*.16,0,end))
 const straight=[...at].sort((p,q)=>p-q).filter((s,i,all)=>!i||s-all[i-1]>.03),ARC=8
 const rows=[...Array.from({length:ARC},(_,i)=>({s:0,turn:pi/2*(1-i/ARC),r:r0})),...straight.map(s=>({s,turn:0,r:0})),...Array.from({length:ARC},(_,i)=>({s:end,turn:-pi/2*(i+1)/ARC,r:r1}))]
 const TOP=72,EDGE=8,nx=2*TOP+2*EDGE,station:number[]=[]
 // Across the outside, round one edge, back along the inside and round the other edge.
 const place=(i:number):[number,number]=>{
  const e=.35
  if(i<=TOP)return [(2*i/TOP-1)*(half-e),1]
  if(i<TOP+EDGE){const t=(i-TOP)/EDGE*pi;return [half-e+e*sin(t),cos(t)]}
  if(i<=2*TOP+EDGE)return [(1-2*(i-TOP-EDGE)/TOP)*(half-e),-1]
  const t=(i-2*TOP-EDGE)/EDGE*pi
  return [-(half-e)-e*sin(t),-cos(t)]
 }
 const uv:number[]=[]
 const g=grid(nx,rows.length-1,(u,v)=>{
  const {s,turn,r}=rows[nearest(v*(rows.length-1))],[x,side]=place(nearest(u*nx)),[high,low]=section(x,s)
  const middle=(high+low)/2,h=middle+(high-low)/2*side*cos(turn),p=path.above(s,h),{y,z}=p.slope,along=-r*sin(turn)
  station.push(s)
  uv.push(x+(side<0?half:0),s+along)
  return [x,p.y+y*along,p.z+z*along]
 })
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('station',new T.Float32BufferAttribute(station,1))
 return g
}
/** A sheet just above one face of a layer. `side` is 1 for the outside of the wrist, and `uv` maps X and S. */
function sheet({path,section}:Layer,[x0,x1]:Pair,[s0,s1]:Pair,side:1|-1,lift:number,uv:(x:number,s:number)=>Pair,round=0){
 const station:number[]=[],map:number[]=[],ny=ceil(abs(s1-s0)/.8),reach=(x1-x0)/2,middle=(x0+x1)/2
 const g=grid(20,ny,(u,v)=>{
  // Turned round for the inside, so that it always faces outward.
  const s=lerp(s0,s1,v),end=round?reach-round*(1-sqrt(1-(1-clamp(min(s-s0,s1-s)/round,0,1))**2)):reach,x=middle+(side>0?2*u-1:1-2*u)*end
  const [high,low]=section(x,s),p=path.above(s,side>0?high+lift:low-lift)
  station.push(s);map.push(...uv(x,s))
  return [x,p.y,p.z]
 })
 g.setAttribute('uv',new T.Float32BufferAttribute(map,2))
 g.setAttribute('station',new T.Float32BufferAttribute(station,1))
 return g
}
/** Stitches along a line of points on a face, in one mesh. */
function stitches({path,section}:Layer,lines:[Pair,Pair][],side:1|-1){
 const position:number[]=[],normal:number[]=[],index:number[]=[],station:number[]=[]
 for(const [[x0,s0],[x1,s1]] of lines){
  const long=hypot(x1-x0,s1-s0),n=nearest(long/3.2)
  for(let i=0;i<n;i++){
   const t=(i+.5)/n,x=lerp(x0,x1,t),s=lerp(s0,s1,t),[high,low]=section(x,s),p=path.above(s,side>0?high+.05:low-.05)
   const g=new T.CapsuleGeometry(.17,2.1,3,6).rotateZ(-atan2(x1-x0,s1-s0)-.1).applyMatrix4(new T.Matrix4().makeRotationX(atan2(p.slope.z,p.slope.y))).translate(x,p.y,p.z),base=position.length/3
   position.push(...g.attributes.position.array);normal.push(...g.attributes.normal.array)
   index.push(...[...g.index!.array].map(k=>k+base))
   for(let k=0;k<g.attributes.position.count;k++)station.push(s)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(position,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(new Array(position.length/3*2).fill(0),2))
 g.setAttribute('station',new T.Float32BufferAttribute(station,1))
 g.setIndex(index)
 return g
}
const box=(half:number,from:number,to:number):[Pair,Pair][]=>[[[-half,from],[half,from]],[[half,from],[half,to]],[[half,to],[-half,to]],[[-half,to],[-half,from]]]

/** Distance from the bar around the ring to the pad, so that the end never lies on it. */
const CLEAR=4

export function buildVelcro(root:T.Object3D,spec:VelcroSpec){
 const {a,b,bar:[y0,z0],width,pad,thick,short,patch,seam,ring,fabric,loops,thread,ringMaterial,print}=spec
 const half=width/2,wrist=new BandPath(wristCurve(a,b,y0,z0,thick/2+.35)),middle=wrist.length
 /** Along the wrist from the bar at 12, over the middle, to the one at 6. */
 const above=(s:number,h:number)=>{
  if(s<=middle)return wrist.above(s,h)
  const p=wrist.above(2*middle-s,h)
  return {y:-p.y,z:p.z}
 }
 // The strap turns back round the outer bar of the ring.
 const outer=ring.at+ring.length,turn=2*middle-outer,wire=ring.wire[1]/2,r=wire+thick/2+.05,back=turn+1.2
 const points:T.Vector3[]=[],push=(p:{y:number;z:number})=>points.push(new T.Vector3(0,p.y,p.z))
 for(let i=0,n=nearest(turn);i<=n;i++)push(above(turn*i/n,0))
 for(let i=1;i<12;i++){const t=i/12*pi;push(above(turn+r*sin(t),r*(1-cos(t))))}
 const free=clamp(spec.length-turn,20,turn-patch-CLEAR),layer=thick+.06
 for(let d=0;d<=free+1;d+=1)push(above(turn-d,lerp(2*r,layer,smoothstep(d,0,12))))
 const path=new BandPath(new T.CatmullRomCurve3(points,false,'centripetal')),end=path.length-1.2
 // The apex of the turn is where the strap leaves the ring.
 let fold=0
 for(let s=turn-4,most=-Infinity;s<turn+12;s+=.1){
  const p=path.at(s),q=above(back,0),o=above(back-.5,0),out=(p.y-q.y)*(q.y-o.y)+(p.z-q.z)*(q.z-o.z)
  if(out>most){most=out;fold=s}
 }
 // A pressed line runs under every seam.
 const groove=(d:number)=>.22*exp(-((d/.42)**2))
 const pressed=(x:number,s:number)=>{
  const inside=min(seam.half-abs(x),s-seam.from,seam.to-s),outside=hypot(max(0,abs(x)-seam.half),max(0,seam.from-s,s-seam.to))
  return groove(inside>=0?inside:outside)
 }
 const padded=(s:number)=>lerp(thick,pad,1-smoothstep(s,patch-3,patch+3))
 const long:Layer={path,end,half,turn:[pad/2,.35],section:(x,s)=>{
  // The lining lies flat on the skin, and the padding is on top. The end is closed by a rounded edge.
  const close=sqrt(1-(1-clamp((end-s)/.6,0,1))**2)*.75+.25,swell=padded(s)-thick,tip=end-s
  const rim=s>fold?groove(hypot(max(0,seam.half+.35-abs(x)),0))*(tip>1.4?1:0)+(abs(x)<seam.half+.35?groove(tip-1.7):0):0
  return [(thick/2+swell-pressed(x,s))*close,-(thick/2-rim)*close]
 }}
 const reach=short-pad/2-.8
 const stub:Layer={path:wrist,end:reach,half,turn:[pad/2,(pad+.5)/2],section:(x,s)=>{
  const more=.25*smoothstep(s,reach-4,reach)
  return [pad-thick/2+2*more-pressed(x,s),-thick/2]
 }}
 for(const twelve of [true,false]){
  const side=groupAt(root,0,0,0,twelve?0:pi),layer=twelve?long:stub
  side.name=twelve?'band-12':'band-6'
  side.userData.path=layer.path
  side.userData.reach=twelve?fold:reach
  const edges=[seam.from,seam.to,...twelve?[end-.3,end-1.7]:[]]
  put(side,cloth(layer,edges),fabric)
  put(side,stitches(layer,box(seam.half,seam.from,seam.to),1),thread)
  const {material,size:[w,h],at:[x,s]}=twelve?print.twelve:print.six
  // Upright toward the lug: its right is at -X.
  put(side,sheet(layer,[x-w/2,x+w/2],[s-h/2,s+h/2],1,.03,(px,ps)=>[.5-(px-x)/w,.5-(ps-s)/h]),material).castShadow=false
  if(!twelve)continue
  put(side,sheet(layer,[-half+.5,half-.5],[patch+1.6,end-1.2],1,.14,(px,ps)=>[px,ps],1.5),loops)
  const edge=seam.half+.35,tip=end-1.7
  put(side,stitches(layer,[[[-edge,fold+5],[-edge,tip]],[[-edge,tip],[edge,tip]],[[edge,tip],[edge,fold+5]]],-1),thread)
  {
   const {material,size:[w,h],at:[x,d]}=print.end,from=end-d,to=max(fold+3,from-w)
   put(side,sheet(layer,[x-h/2,x+h/2],[to,from],-1,.03,(px,ps)=>[(from-ps)/w,.5-(px-x)/h]),material).castShadow=false
  }
 }
 // The ring hangs in the end of the short half.
 const clasp=new T.Group(),hinge=new T.Group(),hold=wrist.above(ring.at,(pad-thick)/2+.25),far=wrist.above(outer,r)
 clasp.name='clasp';hinge.name='clasp-ring'
 Object.assign(hinge.userData,{half:6,open:0})
 hinge.position.set(0,-hold.y,hold.z)
 const dy=-far.y+hold.y,dz=far.z-hold.z,l=hypot(dy,dz),[ww,wh]=ring.wire,X=ring.width/2-ww/2,corner=3
 // Along the middle of the wire, with Y from the inner to the outer bar.
 const outline=new T.Shape()
 outline.moveTo(0,0);outline.lineTo(X-corner,0);outline.absarc(X-corner,corner,corner,-pi/2,0,false)
 outline.lineTo(X,l-corner);outline.absarc(X-corner,l-corner,corner,0,pi/2,false)
 outline.lineTo(corner-X,l);outline.absarc(corner-X,l-corner,corner,pi/2,pi,false)
 outline.lineTo(-X,corner);outline.absarc(corner-X,corner,corner,pi,1.5*pi,false);outline.closePath()
 const line=outline.getSpacedPoints(160)
 const g=grid(20,160,(u,v)=>{
  const i=nearest(v*160)%160,p=line[i],n=line[(i+1)%160].clone().sub(line[(i+159)%160]).normalize(),t=-u*tau
  const across=sign(cos(t))*pow(abs(cos(t)),.75)*ww/2,up=sign(sin(t))*pow(abs(sin(t)),.75)*wh/2
  return [p.x+n.y*across,p.y-n.x*across,up]
 })
 const flat=put(hinge,g,ringMaterial)
 // Its Y runs along the strap, away from the lug, and its Z away from the wrist.
 const along=new T.Vector3(0,dy/l,dz/l),out=new T.Vector3(0,-far.slope.z*-1,far.slope.y)
 out.addScaledVector(along,-out.dot(along)).normalize()
 flat.setRotationFromMatrix(new T.Matrix4().makeBasis(along.clone().cross(out),along,out))
 clasp.add(hinge)
 root.add(clasp)
}
