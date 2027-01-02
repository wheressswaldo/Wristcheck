import * as T from 'three'
import {engraving} from '../../clasp.ts'
import {grid,groupAt,handAt,polar,put,slab,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {metal} from '../../metal.ts'
import {MAT,canvasTex,needsPaint,seeded,sharedStd} from '../../materials.ts'
import {layPattern,preparePattern} from '../../patterns.ts'
import {PRINT} from '../../print/baignoire-print.ts'
import {PRINT as BANGLE_PRINT} from '../../print/baignoire-bangle-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models,Prepare} from '../../index.ts'

const {PI:pi,abs,sign,sin,cos,max,min}=Math
const {lerp}=T.MathUtils

// Baignoire small model, WGBA0007. The plan is measured on the maker's photos of the front
// (38.45 px/mm) and of the dial (112 px/mm), the heights on its side view. All in mm.
/** Half sizes of the case and of the dial opening, and how far their ovals are from ellipses. */
const CASE:Pair=[11.55,15.7],OPENING:Pair=[7.55,12.2],FULL=2.12
const DIAL_Z=4,PINION=.25,STRAP_Y=10.4,STRAP=1.8
const gold=metal('yellowGold','polish'),satin=metal('yellowGold','satin')

/** The case curves: its underside is hollow along the wrist and its front falls toward 12 and 6. */
const along=(y:number)=>(y/CASE[1])**2
const under=(y:number)=>1.1*max(0,1-along(y))
const crest=(y:number)=>6.6-2.6*along(y)
/** A point of an oval at angle `a`. */
const oval=(a:number,[w,h]:Pair):Pair=>{
 const c=cos(a),s=sin(a)
 return [w*sign(c)*abs(c)**(2/FULL),h*sign(s)*abs(s)**(2/FULL)]
}

/* ---------- Dial ---------- */

let dialFace:T.MeshStandardMaterial|undefined
function getDial(){
 const w=OPENING[0]+.2,h=OPENING[1]+.2,W=1024,H=Math.round(W*h/w),scale=W/2/w
 return dialFace??=sharedStd({roughness:.62,metalness:.12,envMapIntensity:.45,map:canvasTex(W,H,c=>{
  c.translate(W/2,H/2);c.scale(scale,scale)
  c.fillStyle='#e6e4dd';c.fillRect(-w,-h,2*w,2*h)
  // Silver with a fine grain.
  const rand=seeded(1958)
  for(let i=0;i<9000;i++){
   c.fillStyle=rand()<.5?'rgba(255,255,255,.55)':'rgba(120,116,104,.18)'
   c.fillRect(-w+2*w*rand(),-h+2*h*rand(),.07,.07)
  }
  // The dial photo is a little narrower than the front photos.
  c.scale(1.03,1);c.fillStyle='#141211';c.fill(new Path2D(PRINT),'evenodd')
 })})
}

/* ---------- Case ---------- */

/** Across the ring from the dial to the underside: share of the way out, share of the height. */
const SECTION:Pair[]=[[0,.56],[0,.855],[.025,.885],[.06,.862],[.1,.875],[.19,.945],[.33,.992],[.48,1],[.65,.96],[.8,.87],[.92,.73],[.985,.56],[1,.42],[.975,.26],[.9,.12],[.76,.025],[.55,0],[.25,0],[0,0]]

function buildCase(root:T.Object3D){
 const section=new T.SplineCurve(SECTION.map(([t,z])=>new T.Vector2(t,z))),rows=section.getSpacedPoints(96)
 put(root,grid(180,96,(u,v)=>{
  const a=u*tau,from=oval(a,OPENING),to=oval(a,CASE),p=rows[Math.round(v*96)]
  const x=lerp(from[0],to[0],p.x),y=lerp(from[1],to[1],p.x)
  return [x,y,lerp(under(y),crest(y),p.y)]
 }),gold)
 // The floor under the movement.
 put(root,grid(96,12,(u,v)=>{
  const [x,y]=oval(u*tau,OPENING),k=1-v
  return [x*k,y*k,under(y*k)]
 }),satin)

 // A curved plate with four screws closes the back between the two strap ends.
 const [px,py]=[7.7,9.2],face=(y:number)=>under(y)-.35
 const half=(y:number)=>px-.2+Math.sqrt(max(0,.04-max(0,abs(y)-py+.2)**2))
 put(root,grid(2,48,(u,v)=>{const y=(2*v-1)*py;return [(1-2*u)*half(y),y,face(y)]}),gold)
 const rim=Array.from({length:49},(_,i)=>(i/24-1)*py)
 const edge:Pair[]=[...rim.map((y):Pair=>[half(y),y]),...[...rim].reverse().map((y):Pair=>[-half(y),y])]
 edge.push(edge[0])
 put(root,grid(edge.length-1,1,(u,v)=>{const [x,y]=edge[Math.round(u*(edge.length-1))];return [x,y,face(y)+v*.4]}),gold)

 const back=groupAt(root,0,0,0);back.rotation.y=pi
 const plate=new T.PlaneGeometry(2*px,2*py,2,48),{position}=plate.attributes
 for(let i=0;i<position.count;i++)position.setZ(i,.015-face(position.getY(i)))
 put(back,plate,engraved())
 for(const x of [-1,1])for(const y of [-1,1]){
  const seat=groupAt(back,x*6.4,y*7.6,-face(7.6)+.01)
  put(seat,polar([[.5,0],[.45,.08],[.3,.14],[0,.15]]),gold)
  const slot=put(seat,new T.BoxGeometry(.75,.13,.04),MAT.darkVoid,0,0,.15)
  slot.rotation.z=.6*x+.4*y
 }
}
let engravedMat:T.Material|undefined
const engraved=()=>engravedMat??=engraving(15.4,18.4,c=>{
 c.fillStyle='rgba(92,62,20,.95)';c.textAlign='center';c.textBaseline='middle'
 // The lines run across the case, "Cartier" at the 12 end.
 c.scale(.01,.01)
 c.font='italic 330px "Snell Roundhand","Segoe Script",cursive';c.fillText('Cartier',0,-480)
 c.font='105px Arial,sans-serif'
 for(const [text,y] of [['WATER RESISTANT',-90],['000000XX  4194',90],['SWISS MADE',270],['⚜ Au750 ⚜',450]] as const)c.fillText(text,0,y,1050)
},0xffffff)

function buildCrown(root:T.Object3D){
 const crown=groupAt(root,CASE[0]-.25,0,3.3)
 crown.rotation.y=pi/2
 // Beads against the case, a plain collar, then the sapphire cabochon.
 put(crown,polar([[1.5,0],[1.5,.3]]),gold)
 put(crown,polar([[1.6,.2],[2.05,.25],[2.22,.45],[2.22,.75],[2.05,.95],[1.6,1]],16,.26,undefined,.5),gold)
 put(crown,polar([[1.8,.95],[1.84,1.05],[1.72,1.7],[1.55,1.82],[1.36,1.8],[1.36,1.65]]),gold)
 put(crown,polar([[0,2.75],[.35,2.72],[.75,2.6],[1.12,2.35],[1.32,2],[1.36,1.7]]),MAT.blueCabochon)
}

/* ---------- Strap ---------- */

/** Cartier's ardillon buckle: leaf-shaped arms, a round arch inside and a point outside. */
function buckleFrame(inner:number){
 const s=new T.Shape()
 s.moveTo(-inner,-5)
 s.bezierCurveTo(-inner-.9,-5.3,-inner-1.1,-4.4,-inner-.9,-3.6)
 s.bezierCurveTo(-inner-1.7,0,-inner-1.6,4,-inner-.7,6.2)
 s.bezierCurveTo(-inner,7.8,-1.4,7.6,0,9)
 s.bezierCurveTo(1.4,7.6,inner,7.8,inner+.7,6.2)
 s.bezierCurveTo(inner+1.6,4,inner+1.7,0,inner+.9,-3.6)
 s.bezierCurveTo(inner+1.1,-4.4,inner+.9,-5.3,inner,-5)
 s.lineTo(inner,3.4)
 s.bezierCurveTo(inner,7,-inner,7,-inner,3.4)
 s.closePath()
 return s
}

const LEATHER=['alligator',768,1536] as const
let strapMat:T.MeshStandardMaterial|undefined,liningMat:T.Material|undefined
/** Half-matt taupe alligator without stitching. */
function strapFinish(){
 const paint=(relief:boolean)=>canvasTex(768,1536,c=>{
  layPattern(c,LEATHER,true)
  if(!relief){c.globalCompositeOperation='multiply';c.fillStyle='#cfaa86';c.fillRect(0,0,768,1536);c.globalCompositeOperation='source-over';c.fillStyle='rgba(150,118,90,.5)';c.fillRect(0,0,768,1536)}
 })
 const map=paint(false),bumpMap=paint(true)
 bumpMap.colorSpace=T.NoColorSpace
 for(const t of [map,bumpMap]){t.wrapT=T.RepeatWrapping;t.repeat.set(.45,1.4)}
 return sharedStd({map,bumpMap,bumpScale:.7,roughness:.52,envMapIntensity:.5,side:T.DoubleSide})
}

export function baignoire(a:number,b:number){
 const root=new T.Group()
 buildCase(root)

 const face=new T.ShapeGeometry(new T.Shape(Array.from({length:96},(_,i)=>new T.Vector2(...oval(i/96*tau,[OPENING[0]+.05,OPENING[1]+.05])))))
 const {position,uv}=face.attributes,w=OPENING[0]+.2,h=OPENING[1]+.2
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/(2*w),.5+position.getY(i)/(2*h))
 put(root,face,getDial(),0,0,DIAL_Z).receiveShadow=true

 // Blued sword hands, set at 10:08 as in the photo.
 const p=groupAt(root,0,PINION,DIAL_Z)
 for(const [name,z,angle,reach,wide,half] of [['hour',.3,48.5,4.5,3.7,.27],['minute',.5,-48,6.35,5.2,.2]] as const){
  const hand=handAt(p,name,z,angle*pi/180)
  slab(hand,[[-.16,0],[-half,wide],[0,reach],[half,wide],[.16,0]],MAT.bluedHand,0,.08,.02)
  put(hand,polar([[.92,0],[.92,.1],[.86,.14],[0,.14]]),MAT.bluedHand)
 }
 put(p,polar([[.22,.62],[.22,.7],[.16,.74],[0,.75]]),MAT.steel)

 // A domed sapphire that meets the inner lip of the ring.
 put(root,grid(96,12,(u,v)=>{
  const [x,y]=oval(u*tau,[OPENING[0]+.02,OPENING[1]+.02]),k=1-v,lip=lerp(under(y),crest(y),.855)
  return [x*k,y*k,lerp(6.85,lip,k*k)]
 }),MAT.crystal).renderOrder=1

 buildCrown(root)
 const material=strapMat??=strapFinish(),lining=liningMat??=sharedStd({color:0xa79d90,roughness:.75,envMapIntensity:.4,side:T.DoubleSide})
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,STRAP_Y,.9,1.5)),width:10.5,buckleWidth:9,thick:STRAP,padding:.2,rolled:true,material,lining,
  // Cartier's ardillon buckle: the far bar swells into a point.
  buckle:{metal:gold,bow:()=>0,bar:1.6,depth:1.7,frame:{shape:buckleFrame,rim:.45,reach:7}}
 }))
 return root
}

export const models:Models={
 'cartier-baignoire-small':baignoire,
 'cartier-baignoire-bangle':baignoireBangle
}
export const prepare:Prepare=()=>needsPaint(strapMat?.map)?preparePattern(LEATHER):undefined

/* ---------- Mini Bangle (WGBA0021) ---------- */

// Baignoire Mini Model on rigid 18K yellow gold bangle (WGBA0021, Size 16; identical 24.6 x 18.7 x 7.2 mm head across sizes 15/16/17).
// Front measured from Cartier's straight-on studio photo (26.74 px/mm), dial traced from the 2835 px macro (126 px/mm),
// side heights and bangle thickness measured on Cartier's 2835 px profile (39.31 px/mm).
const M_CASE:Pair=[9.35,12.3],M_OPEN:Pair=[5.4,8.2],M_DIAL_Z=4.15,M_PINION=.54
const mAlong=(y:number)=>(y/M_CASE[1])**2
const mUnder=(y:number)=>.85*max(0,1-mAlong(y))
const mCrest=(y:number)=>6.45-1.55*mAlong(y)
/** Smooth monotonic domed bezel section for the Mini Bangle (no inner lip ridge). */
const M_SECTION:Pair[]=[[0,.56],[0,.86],[.06,.915],[.16,.965],[.31,.995],[.48,1],[.65,.96],[.8,.87],[.92,.73],[.985,.56],[1,.42],[.975,.26],[.9,.12],[.76,.025],[.55,0],[.25,0],[0,0]]

let bangleDialFace:T.MeshStandardMaterial|undefined
function getBangleDial(){
 const w=M_OPEN[0]+.2,h=M_OPEN[1]+.2,W=1024,H=Math.round(W*h/w),scale=W/2/w
 return bangleDialFace??=sharedStd({roughness:.62,metalness:.12,envMapIntensity:.45,map:canvasTex(W,H,c=>{
  c.translate(W/2,H/2);c.scale(scale,scale)
  c.fillStyle='#e6e4dd';c.fillRect(-w,-h,2*w,2*h)
  const rand=seeded(2023)
  for(let i=0;i<7500;i++){
   c.fillStyle=rand()<.5?'rgba(255,255,255,.55)':'rgba(120,116,104,.18)'
   c.fillRect(-w+2*w*rand(),-h+2*h*rand(),.06,.06)
  }
  c.translate(0,-.42);c.scale(1,1.02)
  c.fillStyle='#141211';c.fill(new Path2D(BANGLE_PRINT),'evenodd')
 })})
}

let bangleEngravedMat:T.Material|undefined
const bangleEngraved=()=>bangleEngravedMat??=engraving(14.4,19.2,c=>{
 c.fillStyle='rgba(72,46,14,.95)';c.strokeStyle='rgba(72,46,14,.95)'
 c.textAlign='center';c.textBaseline='middle'
 // Caseback lines run across 3h-9h with "Cartier" toward 12h (clearing the corner screws) and "Au750" toward 6h.
 // On this flipped back canvas (-x = 3h/crown, +x = 9h), the fish head points left (3h) and its V-tail right (toward 4596).
 c.scale(.01,.01)
 c.font='italic 225px "Snell Roundhand","Segoe Script",cursive';c.fillText('Cartier',0,-355)
 c.font='88px Arial,sans-serif'
 c.fillText('SWISS MADE',0,-115,820)
 // Water-resistant fish symbol (head toward 3h left, V-tail right toward 4596, no eye)
 c.lineWidth=13
 c.beginPath()
 c.ellipse(-225,75,115,46,0,0,tau)
 c.moveTo(-112,75);c.lineTo(-42,32);c.lineTo(-42,118);c.closePath()
 c.stroke()
 c.beginPath();c.arc(-295,65,13,0,tau);c.fill()
 c.fillText('4596',165,75,460)
 c.font='125px Arial,sans-serif'
 c.fillText('000000XX',0,260,900)
 // Au750 flanked by Swiss gold hallmark stamps (oval St. Bernard left, diamond & oval right, as on 4596 caseback).
 c.font='78px Arial,sans-serif'
 c.fillText('Au750',-40,440,520)
 c.lineWidth=10
 c.beginPath();c.ellipse(-265,440,44,30,0,0,tau);c.stroke()
 c.beginPath();c.arc(-265,440,14,0,tau);c.fill()
 c.beginPath();c.moveTo(155,410);c.lineTo(192,440);c.lineTo(155,470);c.lineTo(118,440);c.closePath();c.stroke()
 c.beginPath();c.ellipse(270,440,40,30,0,0,tau);c.stroke()
},0xffffff)

function buildMiniCase(root:T.Object3D){
 const section=new T.SplineCurve(M_SECTION.map(([t,z])=>new T.Vector2(t,z))),rows=section.getSpacedPoints(96)
 const ring=grid(180,96,(u,v)=>{
  const a=u*tau,from=oval(a,M_OPEN),to=oval(a,M_CASE),p=rows[Math.round(v*96)]
  const x=lerp(from[0],to[0],p.x),y=lerp(from[1],to[1],p.x)
  return [x,y,lerp(mUnder(y),mCrest(y),p.y)]
 })
 const normal=ring.attributes.normal,n=new T.Vector3()
 for(let j=0;j<=96;j++){
  const first=j*181,last=first+180
  n.fromBufferAttribute(normal,first).add(new T.Vector3().fromBufferAttribute(normal,last)).normalize()
  for(const i of [first,last])normal.setXYZ(i,n.x,n.y,n.z)
 }
 put(root,ring,gold)
 put(root,grid(96,12,(u,v)=>{
  const [x,y]=oval(u*tau,M_OPEN),k=1-v
  return [x*k,y*k,mUnder(y*k)]
 }),satin)

 // Inset caseback plate: long sides bowed with the case, short straight ends, four screws, a groove round it.
 const [px,py]=[7.4,9.6],face=(y:number)=>max(.04,mUnder(y)-.15)
 const half=(y:number)=>px*(1-(min(abs(y),py)/11.4)**2.2)**(1/2.2)
 put(root,grid(2,48,(u,v)=>{const y=(2*v-1)*py;return [(1-2*u)*half(y),y,face(y)]}),gold)
 const rim=Array.from({length:49},(_,i)=>(i/24-1)*py)
 const edge:Pair[]=[...rim.map((y):Pair=>[half(y),y]),...[...rim].reverse().map((y):Pair=>[-half(y),y])]
 edge.push(edge[0])
 put(root,grid(edge.length-1,1,(u,v)=>{const [x,y]=edge[Math.round(u*(edge.length-1))];return [x,y,face(y)+v*.32]}),gold)
 put(root,grid(edge.length-1,1,(u,v)=>{const [x,y]=edge[Math.round(u*(edge.length-1))],k=1-.022*v;return [x*k,y*k,face(y*k)-.012]}),MAT.darkVoid)

 const back=groupAt(root,0,0,0);back.rotation.y=pi
 const plate=new T.PlaneGeometry(2*px,2*py,2,48),{position}=plate.attributes
 for(let i=0;i<position.count;i++)position.setZ(i,.015-face(position.getY(i)))
 put(back,plate,bangleEngraved())
 for(const x of [-1,1])for(const y of [-1,1]){
  const seat=groupAt(back,x*4.7,y*6.6,-face(6.6)+.01)
  put(seat,polar([[.8,0],[.73,.08],[.48,.14],[0,.15]]),gold)
  const slot=put(seat,new T.BoxGeometry(1.16,.17,.04),MAT.darkVoid,0,0,.15)
  slot.rotation.z=.45*x+.35*y
 }
}

function buildMiniCrown(root:T.Object3D){
 const crown=groupAt(root,M_CASE[0]-.36,0,3.25)
 crown.rotation.y=pi/2
 // Stem collar, 14 plump nearly touching perlee beads (~4.2 mm OD), short 0.25 mm gold lip, and wide 2.65 mm sapphire cabochon.
 put(crown,polar([[1.42,0],[1.42,.24]]),gold)
 put(crown,polar([[1.48,.2],[1.66,.34],[1.66,.78],[1.48,.92]],64),gold)
 const beadGeo=new T.SphereGeometry(.38,14,10)
 for(let i=0;i<14;i++){
  const a=i/14*tau
  const b=put(crown,beadGeo,gold,cos(a)*1.72,sin(a)*1.72,.56)
  b.scale.set(1,1,1.08)
 }
 put(crown,polar([[1.48,.88],[1.52,.98],[1.42,1.16],[1.32,1.22],[1.3,1.12]]),gold)
 put(crown,polar([[0,2.28],[.42,2.24],[.84,2.08],[1.16,1.8],[1.3,1.46],[1.32,1.14]]),MAT.blueCabochon)
}

/** Add a station attribute to a bangle geometry so checks and wrist refits see its position along the arc. */
function withStation(geo:T.BufferGeometry,value:number|((i:number)=>number)){
 const n=geo.attributes.position.count,a=new Float32Array(n)
 for(let i=0;i<n;i++)a[i]=typeof value==='function'?value(i):value
 geo.setAttribute('station',new T.BufferAttribute(a,1))
 return geo
}

/** Half width and outer radial thickness of the bangle at \`s\`. The inner thickness is the same everywhere. */
const bangleWidth=(s:number,L:number)=>lerp(6.4,6.0,min(1,s/L))/2
const bangleOuter=(s:number,L:number)=>1.9+.28*max(0,(s/L-.7)/.3)**2
const B_IN=1.82

/** How far the domed flank stands from the middle of the bangle at height \`h\` above its core. */
function flankX(path:BandPath,s:number,h:number){
 const sn=min(1,max(0,(h+B_IN-.52)/(bangleOuter(s,path.length)+B_IN-.52))**(1/.82))
 return bangleWidth(s,path.length)*Math.sqrt(1-sn*sn)**.88
}

/** A fine dark cut on the flat inner face, through points given as [along the band, across it]. */
function inlay(path:BandPath,line:Pair[],wide=.15){
 const points:Pair[]=[]
 for(let i=1;i<line.length;i++)for(let k=i>1?1:0;k<=6;k++)
  points.push([lerp(line[i-1][0],line[i][0],k/6),lerp(line[i-1][1],line[i][1],k/6)])
 const n=points.length-1
 const geo=grid(1,n,(u,v)=>{
  const i=Math.round(v*n),from=points[max(0,i-1)],to=points[min(n,i+1)]
  const ds=to[0]-from[0],dx=to[1]-from[1],long=Math.hypot(ds,dx)||1,o=(u-.5)*wide
  const s=min(path.length,points[i][0]-dx/long*o),x=points[i][1]+ds/long*o,h=-B_IN-.025
  const p=path.at(s),a=path.above(s,1)
  return [x,p.y+(a.y-p.y)*h,p.z+(a.z-p.z)*h]
 })
 const both=geo.index!.array,back=[]
 for(let i=0;i<both.length;i+=3)back.push(both[i],both[i+2],both[i+1])
 geo.setIndex([...both,...back])
 return withStation(geo,i=>points[Math.floor(i/2)][0])
}

/** A fine dark cut on one flank, through points given as [along the band, height above its core]. */
function scribe(path:BandPath,side:number,line:Pair[],wide=.13){
 const points:Pair[]=[]
 for(let i=1;i<line.length;i++)for(let k=i>1?1:0;k<=10;k++)
  points.push([lerp(line[i-1][0],line[i][0],k/10),lerp(line[i-1][1],line[i][1],k/10)])
 const n=points.length-1
 const geo=grid(1,n,(u,v)=>{
  const i=Math.round(v*n),from=points[max(0,i-1)],to=points[min(n,i+1)]
  const ds=to[0]-from[0],dh=to[1]-from[1],long=Math.hypot(ds,dh)||1,o=(side>0?.5-u:u-.5)*wide
  const s=min(path.length,points[i][0]-dh/long*o),h=points[i][1]+ds/long*o
  const p=path.at(s),a=path.above(s,1)
  return [side*(flankX(path,s,h)+.025),p.y+(a.y-p.y)*h,p.z+(a.z-p.z)*h]
 })
 return withStation(geo,i=>points[Math.floor(i/2)][0])
}

/** Sweeps one solid D-section half of the rigid gold bangle with a subtle inner hollow channel. */
function sweepBangleHalf(path:BandPath,startS:number,endS:number,steps=72){
 const L=path.length,nu=64,span=endS-startS
 const geo=grid(nu,steps,(u,v)=>{
  const s=startS+v*span,p=path.at(s),a=path.above(s,1)
  const ny=a.y-p.y,nz=a.z-p.z
  // Width tapers very gently from 6.4 mm near the case to 6.0 mm at the underside hinge,
  // and the section thickens slightly at the hinge block.
  const w=bangleWidth(s,L),hOut=bangleOuter(s,L),hIn=B_IN
  // Inner concave hollow channel (visible on the inside of the bangle), flattening near the case and hinge.
  const hollow=Math.sin(Math.min(1,Math.max(0,(s-8)/(L-22)))*pi)*1.1
  // Clockwise cross-section in (x, h) so grid normals (dp/du x dp/dv) point strictly outward!
  let x:number,h:number
  if(u<=.6){
   // Domed outer D-arch from (-w, -hIn+.55) over top (0, +hOut) to (+w, -hIn+.55)
   const t=u/.6,ang=pi*(1-t),c=cos(ang),sn=sin(ang)
   x=w*sign(c)*abs(c)**.88
   h=-hIn+.52+(hOut+hIn-.52)*sn**.82
  }else if(u<=.68){
   // Soft bottom-right chamfer into the inner flat rim
   const t=(u-.6)/.08
   x=lerp(w,w-.45,t);h=lerp(-hIn+.52,-hIn,t)
  }else if(u<=.92){
   // Inner face against wrist with gentle concave channel in the middle
   const t=(u-.68)/.24,k=1-2*t
   x=k*(w-.45)
   const groove=Math.min(1,Math.max(0,1-(k/.72)**2)*2.4)
   h=-hIn+hollow*groove
  }else{
   // Soft bottom-left chamfer closing back to (-w, -hIn+.52)
   const t=(u-.92)/.08
   x=lerp(-(w-.45),-w,t);h=lerp(-hIn,-hIn+.52,t)
  }
  return [x,p.y+ny*h,p.z+nz*h]
 })
 return withStation(geo,i=>startS+Math.floor(i/(nu+1))/steps*span)
}

function buildBangle(root:T.Object3D,a:number,b:number){
 fitBand(root,a,b,(band,a,b)=>{
  // Curve runs through the bangle core (1.82 mm above the inner skin face -> clearance 2.05 leaves 0.23 mm clear of skin).
  const path=new BandPath(wristCurve(a,b,10.6,2.15,2.05)),L=path.length
  const twelve=groupAt(band,0,0,0),six=groupAt(band,0,0,0,pi)
  twelve.name='band-12';six.name='band-6'
  twelve.userData.path=six.userData.path=path

  // 12 o'clock rigid half: runs cleanly from inside the 12h case end to the underside knuckle hinge.
  put(twelve,sweepBangleHalf(path,0,L-.05),gold)
  // Recessed central hinge knuckle bridging inside the curved 0.10 mm underside seam (never pokes past the D-flanks).
  const hEnd=path.at(L),hUp=path.above(L,1),hnY=hUp.y-hEnd.y,hnZ=hUp.z-hEnd.z
  const hingeBlock=groupAt(twelve,0,hEnd.y,hEnd.z)
  hingeBlock.rotation.x=Math.atan2(hnZ,hnY)-pi/2
  put(hingeBlock,withStation(new T.BoxGeometry(2.1,2.2,2.1),L),gold,0,.55,-.45)
  put(hingeBlock,withStation(new T.BoxGeometry(4.8,.18,2.7),L),MAT.darkVoid,0,0,-.15)
  // Inner bangle end plate with screw near 12h case junction (as on 4596 caseback photo).
  const s12=path.at(3.6),s12Up=path.above(3.6,1),sc12=groupAt(twelve,0,s12.y-(s12Up.y-s12.y)*1.78,s12.z-(s12Up.z-s12.z)*1.78)
  sc12.rotation.x=Math.atan2(s12Up.z-s12.z,s12Up.y-s12.y)+pi/2
  put(sc12,withStation(new T.BoxGeometry(3.8,3.6,.12),3.6),satin,0,0,.02)
  put(sc12,withStation(polar([[.48,0],[.44,.07],[.28,.12],[0,.13]]),3.6),gold,0,0,.04)
  put(sc12,withStation(new T.BoxGeometry(.66,.11,.035),3.6),MAT.darkVoid,0,0,.17)

  // 6 o'clock swinging half: starts cleanly under the 6h oval case (s = 0) with the forked internal latch tongue
  // tucked inside the 6h case socket when closed and revealed when swung open.
  put(six,sweepBangleHalf(path,0,L-.05),gold)
  const tip=path.at(0),tipUp=path.above(0,1),cap6=groupAt(six,0,tip.y,tip.z)
  cap6.rotation.x=Math.atan2(tipUp.z-tip.z,tipUp.y-tip.y)-pi/2
  put(cap6,withStation(new T.BoxGeometry(5.6,.22,3.1),0),gold,0,0,0)
  put(cap6,withStation(new T.BoxGeometry(2.4,2.0,1.2),0),gold,0,-1.05,-.1)
  put(cap6,withStation(new T.BoxGeometry(.85,.9,1.22),0),MAT.darkVoid,0,-1.32,-.1)
  // A long cut on both flanks of the 6 o'clock half frees the spring that the fingers pinch to open the bangle,
  // rounded off toward the inner face (Cartier's side view). It starts where the half leaves the case.
  const slot:Pair[]=[[1.7,-.35],[9.6,-.35],[10.2,-.45],[10.6,-.7],[10.8,-1.1],[10.85,-1.6]]
  const gap:Pair[]=[[1.95,-.35],[1.95,-1.6]]
  for(const side of [-1,1]){
   put(six,scribe(path,side,slot,.2),MAT.darkVoid)
   put(six,scribe(path,side,gap,.24),MAT.darkVoid)
   put(six,scribe(path,side,slot.map(([s,h]):Pair=>[s-.04,h-.2]),.12),gold)
  }
  // The hinge shows on the inner face only: a U-shaped plate of one half reaching into the other, held by a screw.
  const plate:Pair[]=[[L,-1.6],[L-2.6,-1.6],[L-3.05,-1.25],[L-3.2,-.7],[L-3.2,.7],[L-3.05,1.25],[L-2.6,1.6],[L,1.6]]
  put(six,inlay(path,plate),MAT.darkVoid)
  // Inner bangle end plate + screw near 6h clasp and inner underside hinge screw (19_cjcharle & 25_1stdibs).
  const s6=path.at(4.4),s6Up=path.above(4.4,1),sc6=groupAt(six,0,s6.y-(s6Up.y-s6.y)*1.78,s6.z-(s6Up.z-s6.z)*1.78)
  sc6.rotation.x=Math.atan2(s6Up.z-s6.z,s6Up.y-s6.y)+pi/2
  put(sc6,withStation(new T.BoxGeometry(3.8,3.6,.12),4.4),satin,0,0,.02)
  put(sc6,withStation(polar([[.48,0],[.44,.07],[.28,.12],[0,.13]]),4.4),gold,0,0,.04)
  put(sc6,withStation(new T.BoxGeometry(.66,.11,.035),4.4),MAT.darkVoid,0,0,.17)
  const h6=path.at(L-1.8),h6Up=path.above(L-1.8,1),sh6=groupAt(six,0,h6.y-(h6Up.y-h6.y)*1.78,h6.z-(h6Up.z-h6.z)*1.78)
  sh6.rotation.x=Math.atan2(h6Up.z-h6.z,h6Up.y-h6.y)+pi/2
  put(sh6,withStation(polar([[.48,0],[.44,.07],[.28,.12],[0,.13]]),L-1.8),gold)
  put(sh6,withStation(new T.BoxGeometry(.68,.11,.035),L-1.8),MAT.darkVoid,0,0,.13)

  // Clasp group: defines the underside hinge pivot & 6h swinging half for BandRig.
  const clasp=groupAt(band,0,0,0)
  clasp.name='clasp'
  const hingePoint=new T.Vector3(0,hEnd.y,hEnd.z)
  clasp.userData.bangle={hinge:hingePoint,open:1.82,latch:L*.62,width:6.3}
  // Hinged catch marker on the 6h side so structure checks see the moving clasp piece and its open angle.
  const latch=groupAt(clasp,0,-s6.y,s6.z)
  latch.name='clasp-link'
  latch.userData={open:1.82,half:6}
  put(latch,new T.BoxGeometry(5.8,.12,.12),MAT.darkVoid)
 })
}

export function baignoireBangle(a:number,b:number){
 const root=new T.Group()
 buildMiniCase(root)

 const face=new T.ShapeGeometry(new T.Shape(Array.from({length:96},(_,i)=>new T.Vector2(...oval(i/96*tau,[M_OPEN[0]+.05,M_OPEN[1]+.05])))))
 const {position,uv}=face.attributes,w=M_OPEN[0]+.2,h=M_OPEN[1]+.2
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/(2*w),.5+position.getY(i)/(2*h))
 put(root,face,getBangleDial(),0,0,M_DIAL_Z).receiveShadow=true

 // Blued steel sword hands, set at 10:09 as in the photo.
 const p=groupAt(root,0,M_PINION,M_DIAL_Z)
 for(const [name,z,angle,reach,wide,half] of [['hour',.28,55.5,3.05,2.4,.28],['minute',.48,-53.5,4.1,3.1,.24]] as const){
  const hand=handAt(p,name,z,angle*pi/180)
  slab(hand,[[-.16,0],[-half,wide],[0,reach],[half,wide],[.16,0]],MAT.bluedHand,0,.07,.02)
  put(hand,polar([[.88,0],[.88,.09],[.82,.13],[0,.13]]),MAT.bluedHand)
 }
 put(p,polar([[.25,.58],[.25,.66],[.18,.7],[0,.71]]),MAT.steel)

 // Domed sapphire crystal rising smoothly from the inner bezel lip to 7.20 mm apex.
 put(root,grid(96,12,(u,v)=>{
  const [x,y]=oval(u*tau,[M_OPEN[0]+.02,M_OPEN[1]+.02]),k=1-v,lip=lerp(mUnder(y),mCrest(y),.855)
  return [x*k,y*k,lerp(7.2,lip,k*k)]
 }),MAT.crystal).renderOrder=1

 buildMiniCrown(root)
 buildBangle(root,a,b)
 return root
}
