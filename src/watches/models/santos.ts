import * as T from 'three'
import {figures,windowTex} from '../calendar.ts'
import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js'
import {screwed,screws} from '../bracelet-styles.ts'
import {cartierDial,seat} from '../brands/cartier.ts'
import type {CartierDial} from '../brands/cartier.ts'
import {traced} from '../case.ts'
import {inscription,signature} from '../dial-print.ts'
import {box,facets,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {Links,linkProfile} from '../links.ts'
import {MAT,canvasTex,sharedStd,once} from '../materials.ts'
import {fitBand} from '../wrist.ts'
import type {Models} from '../index.ts'

const {PI:pi,sin,cos,min,max,hypot}=Math
const {lerp,smoothstep}=T.MathUtils

const LARGE:CartierDial={
 lines:[[9.16,12.03],[8.95,11.74],[9.13,11.96],[8.91,11.68]],
 serif:.09,hair:.075,
 railway:{outer:[8.01,8.23],inner:[7.3,7.49],corner:.37,line:.075,five:.59},
 numerals:[
  [
   {bars:[[-5.91,-4.58,-8.31,-7.3],[-4.58,-3.77,-5.95,-5.1]],hairs:[[-7.01,-6.35]],inner:[[-7.33,-6.69],[-6.01,-3.51]],outer:[[-8.75,-7.19],[-6.69,-5.07]]},
   {bars:[[-.82,.13,-2.06,-1.09],[.32,.91,.32,.91],[1.5,2.12,1.5,2.12]],hairs:[[-2.12,.06]],inner:[[-2.4,-1.74],[-1,2.39]],outer:[[-2.33,-1.02],[-.21,2.39]]},
   {bars:[[4.89,5.68,6.29,7.13]],inner:[[4.52,5.88]],outer:[[6.1,7.42]]}
  ],
  [
   {bars:[[6.51,5.74,7.95,7.22],[4.98,4.3,6.48,5.74]],inner:[[6.77,3.95]],outer:[[8.28,5.55]]},
   {bars:[[1.55,.85,1.55,.85],[.27,-.38,.27,-.38],[-.91,-1.59,-.91,-1.59]],inner:[[1.8,-1.84]],outer:[[1.8,-1.84]]},
   {bars:[[-2.95,-3.65,-4.45,-5.15],[-4.32,-5.02,-5.83,-6.54],[-5.68,-6.39,-7.22,-7.91],[-7.05,-7.76,-8.59,-9.31]],inner:[[-2.62,-8.07]],outer:[[-4.23,-9.62]]}
  ],
  [
   {wedge:[5.15,5.33,6.54,7.5],inner:[],outer:[[4.99,5.66],[6.32,7.79]]},
   {bars:[[-7.45,-6.75,-8.9,-8.16],[-6.27,-5.54,-7.57,-6.83]],wedge:[-4.42,-6.49,-5.1,-4.43,.42],inner:[[-7.75,-5.1]],outer:[[-9.26,-6.3],[-5.42,-4.21]]}
  ],
  [
   {bars:[[-2.8,-3.53,-4.34,-5.04],[-4.2,-4.89,-5.74,-6.44],[-5.57,-6.26,-7.11,-7.81]],wedge:[-7.07,-8,-9.23,-10.16],inner:[[-2.39,-6.45]],outer:[[-3.95,-8.35],[-8.91,-10.5]]},
   {bars:[[1.62,.88,.37,-.37],[-.59,-1.25,-.59,-1.25]],hairs:[[-.22,1.84]],inner:[[2.18,1.22],[.04,-1.55]],outer:[[2.18,1.47],[.74,-1.55]]},
   {bars:[[6.6,5.86,6.44,5.67]],hairs:[[3.98,8.25]],inner:[[6.95,5.64],[4.3,3.65]],outer:[[8.54,7.78],[6.66,5.35]]}
  ]
 ]
}
const MEDIUM:CartierDial={
 lines:[[7.89,10.41],[7.77,10.22],[7.93,10.47],[7.74,10.16]],
 serif:.09,hair:.075,
 railway:{outer:[6.97,7.11],inner:[6.38,6.49],corner:.43,line:.075,five:.5},
 numerals:[
  [
   {bars:[[-5.01,-3.98,-7.21,-6.3],[-3.98,-3.3,-5.19,-4.39]],hairs:[[-6.03,-5.5]],inner:[[-6.34,-5.78],[-5.16,-3.03]],outer:[[-7.56,-6.18],[-5.81,-4.39]]},
   {bars:[[-.69,.11,-1.71,-.91],[.3,.92,.3,.92],[1.32,1.91,1.32,1.91]],hairs:[[-1.84,.07]],inner:[[-2.06,-1.48],[-.79,2.13]],outer:[[-1.97,-.88],[-.14,2.13]]},
   {bars:[[4.27,4.95,5.48,6.19]],inner:[[4,5.14]],outer:[[5.32,6.5]]}
  ],
  [
   {bars:[[5.56,4.88,6.82,6.18],[4.23,3.57,5.56,4.88]],inner:[[5.77,3.35]],outer:[[7.11,4.73]]},
   {bars:[[1.28,.62,1.28,.62],[.2,-.43,.2,-.43],[-.83,-1.48,-.83,-1.48]],inner:[[1.49,-1.67]],outer:[[1.49,-1.67]]},
   {bars:[[-2.63,-3.25,-3.93,-4.55],[-3.83,-4.45,-5.15,-5.77],[-5.02,-5.65,-6.34,-6.96],[-6.2,-6.82,-7.53,-8.18]],inner:[[-2.36,-7.08]],outer:[[-3.73,-8.47]]}
  ],
  [
   {wedge:[4.45,4.55,5.61,6.44],inner:[],outer:[[4.31,4.85],[5.14,6.72]]},
   {bars:[[-1.29,-.72,-1.29,-.72]],wedge:[.36,-.55,.61,1.19],inner:[[-1.5,-.57]],outer:[[-1.5,-.3],[.42,1.44]]},
   {bars:[[-6.38,-5.72,-7.62,-7.02],[-5.37,-4.73,-6.5,-5.88]],wedge:[-3.7,-5.53,-4.32,-3.73,.42],inner:[[-6.65,-4.35]],outer:[[-8.01,-5.41],[-4.6,-3.57]]}
  ],
  [
   {bars:[[-2.42,-3.04,-3.68,-4.31],[-3.6,-4.27,-4.9,-5.52],[-4.8,-5.42,-6.08,-6.7]],wedge:[-6.14,-6.89,-8.09,-8.83],inner:[[-2.07,-5.61]],outer:[[-3.46,-7.22],[-7.78,-9.14]]},
   {bars:[[1.38,.78,.35,-.33],[-.5,-1.1,-.5,-1.1]],hairs:[[-.27,1.61]],inner:[[1.9,.74],[.04,-1.33]],outer:[[1.9,1.32],[.62,-1.33]]},
   {bars:[[5.68,5.06,5.58,4.88]],hairs:[[3.49,7.01]],inner:[[5.99,4.88],[3.67,3.19]],outer:[[7.38,6.74],[5.74,4.67]]}
  ]
 ]
}

interface Hands {
 /** Length, place of the widest point, half width there and at the hub. */
 hour:[number,number,number,number]
 minute:[number,number,number,number]
 /** Length and half width at the hub and tip. */
 seconds:[number,number,number]
 /** Length of the counterweight and its half width at the hub and end. */
 tail:[number,number,number]
 hub:number
}
interface SantosSpec {
 length:number
 thickness:number
 lugW:number
 claspW:number
 pitch:number
 /** Outer edge of the case as [X, Y], from 3 o'clock to the lug. */
 outline:Pair[]
 /** Edge of the bezel, from 3 o'clock to the first link. */
 bezel:Pair[]
 /** What the crown guards add to the case, as [Y, X], and the notch between them as half height and floor. */
 guard:Pair[]
 notch:Pair
 crown:{radius:number;from:number;to:number;stone:number}
 /** Half sizes of the bezel opening and of the dial that shows, with their corner radii. */
 window:Pair
 windowCorner:number
 visible:Pair
 dialCorner:number
 screws:{end:Pair;side:Pair}
 print:CartierDial
 /** Width, height and Y of CARTIER and AUTOMATIC. */
 name:[number,number,number]
 line:[number,number,number]
 hands:Hands
 date?:{y:number;w:number;h:number}
}

// Measured on straight-on photos at 14.2 px/mm (Large) and 17.05 px/mm (Medium).
// The published widths, 39.8 and 35.1 mm, include the crown guards.
const SPECS:Record<'medium'|'large',SantosSpec>={
 large:{
  length:47.5,thickness:9.38,lugW:21,claspW:18,pitch:5.25,
  outline:[[18.97,0],[18.97,5],[18.96,8],[18.9,10],[18.8,11.5],[18.65,12.25],[18.4,13],[18.1,13.75],[17.7,14.5],[17.18,15.25],[16.6,16],[15.98,16.75],[15.4,17.5],[14.9,18.25],[14.47,19],[14.12,19.75],[13.85,20.5],[13.6,21.25],[13.3,21.95],[12.9,22.55],[12.35,23.05],[11.7,23.45],[11.1,23.68],[10.55,23.75]],
  bezel:[[16.55,0],[16.55,5],[16.55,9],[16.45,10.5],[16.2,12],[15.7,13.1],[15,14.1],[14,15.02],[13,15.65],[12,16.32],[11.3,17],[10.9,17.7],[10.62,18.4],[10.5,18.75]],
  guard:[[3.6,1.95],[4.2,1.9],[4.8,1.7],[5.45,1.3],[6.2,.75],[7,.35],[7.8,.12],[8.8,0]],
  notch:[3.6,18.2],crown:{radius:3.4,from:18.1,to:21.2,stone:22.7},
  window:[13.73,13.55],windowCorner:3.5,visible:[12.74,12.77],dialCorner:2.9,
  screws:{end:[7.68,16.25],side:[15.1,7.55]},
  print:LARGE,name:[6.9,.84,5.08],line:[6,.57,-5.26],
  hands:{hour:[8.1,7.05,.47,.23],minute:[11.7,10.75,.37,.21],seconds:[11.75,.11,.055],tail:[4.2,.13,.38],hub:1.15},
  date:{y:-10.55,w:2.9,h:3.64}
 },
 medium:{
  length:41.9,thickness:8.83,lugW:18.5,claspW:16,pitch:4.56,
  outline:[[16.8,0],[16.8,5],[16.8,8.5],[16.72,10],[16.6,10.75],[16.38,11.5],[16.05,12.25],[15.6,13],[15.02,13.75],[14.42,14.5],[13.82,15.25],[13.3,16],[12.9,16.75],[12.55,17.5],[12.24,18.25],[11.93,19],[11.5,19.7],[10.95,20.25],[10.3,20.65],[9.7,20.87],[9.3,20.95]],
  bezel:[[14.4,0],[14.4,5],[14.4,9],[14.27,10],[13.9,11.3],[13,12.62],[12,13.48],[11,14.08],[10,14.92],[9.55,15.6],[9.33,16.1],[9.25,16.55]],
  guard:[[3.15,1.85],[4,1.72],[4.75,1.25],[5.5,.72],[6.25,.35],[7,.12],[8,0]],
  notch:[3.15,16.2],crown:{radius:3,from:16.1,to:18.85,stone:19.95},
  window:[11.75,11.68],windowCorner:3,visible:[11,10.95],dialCorner:2.45,
  screws:{end:[7,14.35],side:[13.35,7]},
  print:MEDIUM,name:[6.45,.8,4.33],line:[5.5,.53,-4.55],
  hands:{hour:[7.13,6.15,.47,.25],minute:[10.25,9.3,.42,.26],seconds:[10.25,.13,.11],tail:[3.05,.15,.19],hub:1.12}
 }
}

/** Points along an outline, evenly spaced, with the unit normal that points out of the watch. */
function follow(points:Pair[],n:number){
 const curve=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,0)),false,'centripetal')
 curve.arcLengthDivisions=400
 return Array.from({length:n+1},(_,i)=>{
  const {x,y}=curve.getPointAt(i/n),t=curve.getTangentAt(i/n)
  return {x,y,nx:t.y,ny:-t.x}
 })
}
// The case and bezel arch around the wrist.
const ARCH=.0033

/** One closed outline from a quarter, with every point moved in by the given distance. */
function mirrored(points:Pair[],inset:number){
 const quarter=follow(points,48).map(({x,y,nx,ny}):Pair=>[x-nx*inset,y-ny*inset])
 // The corner at the first link stays square.
 quarter[quarter.length-1]=[points.at(-1)![0]-inset,points.at(-1)![1]-inset]
 const flipped=[...quarter].reverse()
 const all:Pair[]=[
  ...quarter,...flipped.map(([x,y]):Pair=>[-x,y]).slice(0,-1),
  ...quarter.map(([x,y]):Pair=>[-x,-y]),...flipped.map(([x,y]):Pair=>[x,-y]).slice(0,-1)
 ]
 return all
}
const shapeOf=(points:Pair[])=>new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))

function roundedRect([hw,hh]:Pair,r:number){
 const s=new T.Shape(),k=r*.5523
 s.moveTo(-hw+r,-hh)
 s.lineTo(hw-r,-hh);s.bezierCurveTo(hw-r+k,-hh,hw,-hh+r-k,hw,-hh+r)
 s.lineTo(hw,hh-r);s.bezierCurveTo(hw,hh-r+k,hw-r+k,hh,hw-r,hh)
 s.lineTo(-hw+r,hh);s.bezierCurveTo(-hw+r-k,hh,-hw,hh-r+k,-hw,hh-r)
 s.lineTo(-hw,-hh+r);s.bezierCurveTo(-hw,-hh+r-k,-hw+r-k,-hh,-hw+r,-hh)
 return s
}

const dialCache=new Map<SantosSpec,T.Material>()
function getDial(spec:SantosSpec){
 const cached=dialCache.get(spec)
 if(cached)return cached
 const half=spec.visible[0]+.4
 const map=canvasTex(2048,2048,c=>{
  c.translate(1024,1024);c.scale(1024/half,1024/half)
  // Silvered opaline.
  const ground=c.createRadialGradient(-1,-2,0,0,0,half*1.3)
  ground.addColorStop(0,'#f1f1f0');ground.addColorStop(.7,'#e8e8e6');ground.addColorStop(1,'#d8d9d7')
  c.fillStyle=ground;c.fillRect(-half,-half,2*half,2*half)
  cartierDial(c,spec.print)
  c.fillStyle='#141519'
  const [nw,nh,ny]=spec.name,[lw,lh,ly]=spec.line,[near,far]=spec.print.lines[2]
  signature(c,'CARTIER',0,-ny,nw,nh,9)
  inscription(c,'AUTOMATIC',-ly,lw,lh,11)
  // The tiny signature stands in for the thin stroke of VII.
  const {wedge}=spec.print.numerals[2].at(-1)!,[apex,end]=wedge!
  const at=(t:number)=>[lerp(apex,end,t),lerp(near,far,t)],[x,y]=at(.7),[x1,y1]=at(1)
  c.save();c.translate(x,y);c.rotate(Math.atan2(y-y1,x-x1))
  inscription(c,'CARTIER',0,hypot(x-x1,y-y1)*1.95,.24,20)
  c.restore()
  const foot=far+.62
  if(spec.date){
   // A framed window with a sloping edge around the date disc.
   const {y,w,h}=spec.date
   c.save();c.translate(0,-y)
   c.beginPath();c.roundRect(-w/2,-h/2,w,h,.26)
   c.fillStyle='#f3f3f1';c.fill();c.lineWidth=.1;c.strokeStyle='#17181b';c.stroke()
   const slope=c.createLinearGradient(0,-h/2,0,h/2)
   slope.addColorStop(0,'#cfcfcc');slope.addColorStop(1,'#ffffff')
   c.fillStyle=slope;c.fillRect(-w/2+.26,-h/2+.26,w-.52,h-.52)
   c.restore();c.fillStyle='#141519'
   inscription(c,'SWISS',foot,1.95,.29,15,-2.8);inscription(c,'MADE',foot,1.78,.29,15,2.77)
  }else inscription(c,'SWISS MADE',foot-.3,4,.29,16)
 })
 const m=sharedStd({map,roughness:.52,metalness:.05,envMapIntensity:.38})
 dialCache.set(spec,m)
 return m
}

/** The date wheel in the framed window that is painted on the dial. */
const dateWheel=once(()=>sharedStd({roughness:.52,metalness:.05,envMapIntensity:.38,map:windowTex(...DISC,{date:18},(c,roll)=>{
 const [w,h]=DISC
 c.fillStyle='#d2d2d0';c.fillRect(-w/2,-h/2,w,h)
 const shade=c.createLinearGradient(0,-h/2,0,0)
 shade.addColorStop(0,'rgba(60,60,60,.4)');shade.addColorStop(1,'rgba(60,60,60,0)')
 c.fillStyle=shade;c.fillRect(-w/2,-h/2,w,h/2)
 c.fillStyle=c.strokeStyle='#101114'
 roll('date',[-w/2,-h/2,w,h],(value,posed)=>posed?inscription(c,'18',.02,1.35,1.5,11):figures(c,value,{x:0,y:.02,height:1.64,pen:.11,one:.72,two:1.42}),'left')
})}))
const DISC:Pair=[2.06,2.74]

// Bend a shape made of long triangles without creasing it.
function arched(g:T.BufferGeometry,k:number){
 g=new TessellateModifier(2.4,12).modify(g)
 const {position,normal}=g.attributes,n=new T.Vector3()
 for(let i=0;i<position.count;i++){
  const y=position.getY(i)
  position.setZ(i,position.getZ(i)-k*y*y)
  n.fromBufferAttribute(normal,i)
  n.y+=2*k*y*n.z
  n.normalize()
  normal.setXYZ(i,n.x,n.y,n.z)
 }
 return g
}

/** The case: a brushed top and flank with a broad polished chamfer between them. */
function buildCase(root:T.Object3D,spec:SantosSpec,top:number){
 const {outline,bezel,guard,notch:[notchY,floor],lugW}=spec
 const edge=follow(outline,150),slot=lugW/2+.05,bottom=1.85,cut=1.05,drop=.78
 const bezelAt=(y:number)=>{
  let i=0
  while(i<bezel.length-2&&y>bezel[i+1][1])i++
  const [x0,y0]=bezel[i],[x1,y1]=bezel[i+1]
  return max(slot,y>bezel.at(-1)![1]?slot:lerp(x0,x1,min(1,(y-y0)/(y1-y0)))-.5)
 }
 const bulge=traced(guard),guardAt=(y:number)=>y<guard.at(-1)![0]?bulge(y):0
 const height=(y:number)=>top-ARCH*y*y
 for(const sx of [1,-1]){
  const wing=sx>0
  // Rows run along the outline. The notch for the crown splits the right side.
  type Row={outer:Pair;inner:Pair;hidden:Pair}
  const row=({x,y,nx,ny}:{x:number;y:number;nx:number;ny:number}):Row=>{
   const w=wing?guardAt(y):0,slope=wing?(guardAt(y+.1)-guardAt(max(notchY,y-.1)))/.2:0
   const flat=1-smoothstep(y,13,17),level=cut*hypot(1,slope)/max(.6,nx)
   const ix=max(slot,lerp(x-nx*cut,x-level,flat)+w),iy=lerp(y-ny*cut,y,flat)
   return {outer:[x+w,y],inner:[ix,iy],hidden:[min(ix,bezelAt(iy)),iy]}
  }
  const low=(y:number,x:number):Row=>({outer:[x,y],inner:[x-.25,y],hidden:[min(x-.3,bezelAt(y)),y]})
  const mainRows=(wing?[{...edge[0],x:edge[0].x,y:notchY},...edge.filter(p=>p.y>notchY+.05)]:edge).map(row)
  const parts=wing?[mainRows,[low(0,floor),low(notchY,floor)]]:[mainRows]
  for(const sy of [1,-1])for(const rows of parts){
   const n=rows.length-1,inNotch=rows!==mainRows
   const strip=(columns:number,point:(r:Row,u:number)=>Point,material:T.Material)=>put(root,grid(columns,n,(u,v)=>{
    // Mirrored sheets run the other way, so that all of them face outward.
    const [x,y,z]=point(rows[Math.round(v*n)],sx*sy>0?u:1-u)
    return [sx*x,sy*y,z]
   }),material)
   strip(8,({hidden,inner},u)=>{
    const x=lerp(hidden[0],inner[0],u),y=inner[1]
    return [x,y,height(y)]
   },MAT.steelSatin)
   strip(3,({inner,outer},u)=>[lerp(inner[0],outer[0],u),lerp(inner[1],outer[1],u),lerp(height(inner[1]),height(outer[1])-(inNotch?.2:drop),u)],MAT.steel)
   strip(8,({outer},u)=>[outer[0]-.25*u*u,outer[1],lerp(height(outer[1])-(inNotch?.2:drop),bottom-ARCH*outer[1]**2,u)],MAT.steelSatin)
   strip(3,({outer,hidden},u)=>[lerp(outer[0]-.25,hidden[0],u),outer[1],bottom-ARCH*outer[1]**2],MAT.steelSatin)
   if(inNotch)continue
   // Inner wall of the lug, and the end face beside the crown.
   const last=rows.filter(r=>r.hidden[0]<=slot+.001),m=last.length-1
   put(root,grid(3,m,(u,v)=>{
    const {hidden:[,y]}=last[Math.round(v*m)]
    return [sx*slot,sy*y,lerp(height(y),bottom-ARCH*y*y,sx*sy>0?1-u:u)]
   }),MAT.steelSatin)
   if(wing){
    const {outer:[xo],inner:[xi]}=rows[0],y=notchY,z=height(y)
    const profile:Pair[]=[[xi,z],[xo,z-drop],[xo-.25,bottom-ARCH*y*y]]
    const face=[...profile.map(([x,z]):Point=>[x,sy*y,z]),[floor-1,sy*y,bottom-ARCH*y*y] as Point,[floor-1,sy*y,z] as Point]
    facets(root,[sy>0?face.reverse():face],MAT.steelSatin)
   }
  }
 }
}

/** Seven polished flats around a faceted spinel. */
function buildCrown(root:T.Object3D,{radius,from,to,stone}:SantosSpec['crown'],z:number){
 const crown=groupAt(root,from,0,z),long=to-from,cap=stone-from
 crown.rotation.y=pi/2
 const ring=(r:number,h:number,n=7,turn=0):Point[]=>Array.from({length:n},(_,i)=>{
  const a=(i+turn)/n*tau
  return [cos(a)*r,sin(a)*r,h]
 })
 const wall=(low:Point[],high:Point[])=>low.map((p,i)=>[p,low[(i+1)%low.length],high[(i+1)%low.length],high[i]])
 const foot=ring(radius*.9,-.2),base=ring(radius,.35),shoulder=ring(radius,long-.45),neck=ring(radius*.84,long)
 facets(crown,[...wall(foot,base),...wall(base,shoulder),...wall(shoulder,neck),neck],MAT.steel)
 const rim=cap-.45
 put(crown,polar([[radius*.82,long-.05],[radius*.8,long+.2],[radius*.7,rim],[radius*.64,rim+.1],[radius*.58,rim]]),MAT.steel)
 const girdle=ring(radius*.6,rim-.05,9),table=ring(radius*.36,cap,9,.5)
 facets(crown,[
  ...girdle.map((p,i)=>[p,girdle[(i+1)%9],table[i]]),
  ...table.map((p,i)=>[p,girdle[(i+1)%9],table[(i+1)%9]]),
  table
 ],MAT.blueCabochon)
}

// The first link lies between the lugs and belongs to the case.
function buildBand(root:T.Group,spec:SantosSpec,a:number,b:number){
 const end=spec.length/2,seam=spec.bezel.at(-1)![1],thick=4.7
 const top=(y:number)=>spec.thickness-ARCH*y*y-.31
 const y=(seam+end)/2,tilt=2*ARCH*y
 const up=new T.Vector3(0,tilt,1).normalize(),along=new T.Vector3(0,up.z,-up.y)
 const frame={origin:new T.Vector3(0,y,top(y)).addScaledVector(up,-thick/2),along,up}
 const w=spec.lugW/2,links=new Links()
 links.bar(frame,linkProfile(end-seam-.12,{thick,arch:.3,roll:.75}),{left:[-w,-w],right:[w,w],face:MAT.steelSatin,edge:MAT.steel,bevel:.3})
 screws(links,frame,spec.lugW,thick/2,0)
 for(const angle of [0,pi]){
  const side=groupAt(root,0,0,0,angle)
  links.build(side)
 }
 screwed(root,a,b,{startY:end-.2,startZ:top(end)-1.55,width:spec.lugW,claspWidth:spec.claspW},spec.pitch)
}

export function santos(a:number,b:number,variant:'medium'|'large'){
 const spec=SPECS[variant],{thickness,window,visible,hands}=spec
 const root=new T.Group(),dialZ=thickness-1.65
 // The flat back bears on the wrist. Leave clearance for the curved ends.
 const back=2*spec.bezel[0][0]-.6
 box(root,MAT.steelSatin,0,0,1.27,back,back,2.54,1.2)
 box(root,MAT.steelSatin,0,0,dialZ/2,back,back,dialZ-1.4,2)
 buildCase(root,spec,dialZ+.35)
 buildCrown(root,spec.crown,dialZ*.56)

 // A narrow shadow line separates the polished bezel and the brushed top.
 const reveal=shapeOf(mirrored(spec.bezel,.04))
 put(root,arched(new T.ExtrudeGeometry(reveal,{depth:.08,bevelEnabled:false}),ARCH),MAT.pvd,0,0,dialZ+.3)
 // The flat top is a sheet, and its rounded edges are lofted so that they shine without a break.
 const rim=.24,high=dialZ+1.65,open=(t:number)=>roundedRect([window[0]+t,window[1]+t],spec.windowCorner+t).getPoints(24).slice(0,-1).map(({x,y}):Pair=>[x,y])
 const face=shapeOf(mirrored(spec.bezel,.13+rim))
 face.holes.push(new T.Path(open(rim).map(([x,y])=>new T.Vector2(x,y))))
 put(root,arched(new T.ShapeGeometry(face),ARCH),MAT.steel,0,0,high)
 const edge=(top:Pair[],side:Pair[],foot:number,inward:boolean)=>{
  const n=top.length,rows=10
  put(root,grid(n,rows,(u,v)=>{
   const i=Math.round((inward?u:1-u)*n)%n,k=min(1,v*rows/8)*pi/2
   const x=lerp(top[i][0],side[i][0],sin(k)),y=lerp(top[i][1],side[i][1],sin(k))
   return [x,y,(v*rows>8?lerp(high-rim,foot,v*rows/2-4):high-rim*(1-cos(k)))-ARCH*y*y]
  }),MAT.steel)
 }
 edge(mirrored(spec.bezel,.13+rim),mirrored(spec.bezel,.13),dialZ+.2,false)
 edge(open(rim),open(0),dialZ+1.1,true)

 // Eight slotted screws, sunk level with the bezel.
 const {end:[ex,ey],side:[wx,wy]}=spec.screws
 const places:[number,number,number][]=[[-ex,ey,.75],[ex,ey,1.35],[-ex,-ey,.6],[ex,-ey,2.5],[wx,wy,1.45],[wx,-wy,1],[-wx,wy,1.5],[-wx,-wy,2.4]]
 for(const [x,y,turn] of places){
  const head=groupAt(root,x,y,thickness+.02-ARCH*y*y)
  head.rotation.x=-Math.atan(2*ARCH*y)
  put(head,polar([[.92,.005],[.88,.03],[.84,.005]]),MAT.steel)
  put(head,polar([[.84,.012],[.75,.012]]),MAT.darkVoid)
  put(head,polar([[.78,.01],[.75,.045],[0,.05]]),MAT.steel)
  box(head,MAT.darkVoid,0,0,.05,1.46,.17,.02,.005).rotation.z=turn
 }

 const p=groupAt(root,0,0,dialZ)
 put(p,new T.PlaneGeometry(2*visible[0]+.8,2*visible[0]+.8),getDial(spec),0,0,.4).receiveShadow=true
 if(spec.date)put(p,new T.PlaneGeometry(...DISC),dateWheel(),0,spec.date.y,.406).castShadow=false

 // Blued sword hands, widest near the point.
 for(const [name,z,angle,[reach,wide,half,foot]] of [['hour',.5,56.6,hands.hour],['minute',.8,-52.6,hands.minute]] as const){
  const hand=handAt(p,name,z,angle*pi/180)
  slab(hand,[[-foot,0],[-half,wide],[0,reach],[half,wide],[foot,0]],MAT.bluedHand,0,.11,.025)
 }
 const seconds=handAt(p,'seconds',1.08,2.85)
 const [reach,near,far]=hands.seconds,[tail,neck,end]=hands.tail
 slab(seconds,[[near,0],[far,reach],[-far,reach],[-near,0],[-neck,-.4],[-end,-tail],[end,-tail],[neck,-.4]],MAT.bluedHand,.02,.05,.012)
 for(const [r,z,h] of [[hands.hub,.5,.18],[hands.hub*.86,.78,.2],[hands.hub*.66,1.06,.16]]){
  put(p,polar([[r,z],[r,z+h-.04],[r-.05,z+h],[0,z+h]]),MAT.bluedHand)
 }
 put(p,polar([[.27,1.2],[.27,1.27],[.2,1.3],[.12,1.3],[.1,1.24],[0,1.24]]),MAT.steel)

 // The dial sits below a sloping silver frame and a fine dark seal around the crystal.
 const slope=(outer:number,inner:number,high:number,low:number,material:T.Material)=>{
  // 0 is the bezel opening and 1 is the edge of the dial that shows.
  const contours=[outer,inner].map(t=>roundedRect([lerp(window[0],visible[0],t),lerp(window[1],visible[1],t)],lerp(spec.windowCorner,spec.dialCorner,t)).getPoints(24))
  const n=contours[0].length-1
  put(p,grid(n,1,(u,v)=>{
   const {x,y}=contours[v][Math.round(u*n)]
   return [x,y,(v?low:high)-.0018*y*y]
  }),material)
 }
 slope(-.05,.12,1.5,1.46,MAT.pvd)
 slope(.12,.95,1.46,1.02,seat)
 slope(.95,1,1.02,.41,seat)
 put(p,arched(new T.ShapeGeometry(roundedRect([window[0]-.1,window[1]-.1],spec.windowCorner),24),.0018),MAT.crystal,0,0,1.62).renderOrder=1

 fitBand(root,a,b,(band,a,b)=>buildBand(band,spec,a,b))
 return root
}

export const models:Models={
 'cartier-santos-medium':(a,b)=>santos(a,b,'medium'),
 'cartier-santos-large':(a,b)=>santos(a,b,'large')
}
