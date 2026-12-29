import * as T from 'three'
import {engraving} from '../clasp.ts'
import {SAYS,buildScreen} from '../digital.ts'
import {facing,grid,groupAt,polar,put,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,once,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {buildStrap,slotShape} from '../strap.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import * as PRINT from '../print/ironman-print.ts'
import type {Models} from '../index.ts'

// Timex IRONMAN Classic 30 Full-Size (T5H591, 38 mm).
// Plan, LCD layout, and bezel lettering measured from Timex's straight-on front photo (1000x1200, 18.08 px/mm).
// Profile, caseback, and buckle geometry from Timex's official B/C/D/E product photos.

const {PI:pi,abs,sin,cos,hypot,min,max}=Math
const {lerp,smoothstep}=T.MathUtils

/* ---------- Materials ---------- */

let grainTex:T.CanvasTexture|undefined
function moldGrain(){
 if(grainTex)return grainTex
 const size=256
 const tex=canvasTex(size,size,c=>{
  const img=c.createImageData(size,size)
  let seed=591
  for(let i=0;i<size*size;i++){
   const v=112+(seed=seed*16807%2147483647)/2147483647*66
   img.data.set([v,v,v,255],i*4)
  }
  c.putImageData(img,0,0)
 })
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.colorSpace=T.NoColorSpace
 return grainTex=tex
}

let blueResinMat:T.MeshStandardMaterial|undefined
function blueResin(){
 return blueResinMat??=sharedStd({
  color:0x324d6e,bumpMap:moldGrain(),bumpScale:.26,
  roughness:.54,metalness:.06,envMapIntensity:.65
 })
}

const BEZEL_SPAN=44
const SCREWS:Pair[]=[[-9.24,14.75],[9.24,14.75],[-9.62,-14.28],[9.62,-14.28]],SCREW_HOLE=1.68
let charcoalBezelMat:T.MeshStandardMaterial|undefined
function charcoalBezel(){
 return charcoalBezelMat??=sharedStd({
  roughness:.56,metalness:.02,envMapIntensity:.46,alphaTest:.5,
  map:canvasTex(2048,2048,c=>{
   c.fillStyle='#262a30';c.fillRect(0,0,2048,2048)
   const sc=2048/BEZEL_SPAN
   c.translate(1024,1024);c.scale(sc,sc)

   // Subtle molded recess border around the 12 o'clock TIMEX plaque and subtle inner bezel ring.
   c.strokeStyle='#15181d';c.lineWidth=.24
   c.beginPath()
   for(const [x,y] of makeWellLoop(96,1.06))c.lineTo(x,-y)
   c.closePath();c.stroke()
   // Plaque around TIMEX: narrow at the top, with a lit lower lip.
   const plaque=(w:number,top:number,bottom:number,color:string)=>{
    c.fillStyle=color;c.beginPath()
    c.moveTo(-w+.45,top);c.lineTo(w-.45,top);c.lineTo(w,bottom-.5);c.quadraticCurveTo(w,bottom,w-.6,bottom)
    c.lineTo(-w+.6,bottom);c.quadraticCurveTo(-w,bottom,-w,bottom-.5);c.closePath();c.fill()
   }
   plaque(5.3,-17.95,-15.0,'#1b1e23')
   plaque(4.95,-17.95,-15.25,'#2b3038')

   const print=(path:string,color:string)=>{c.fillStyle=color;c.fill(new Path2D(path),'evenodd')}
   for(const path of [PRINT.TIMEX,PRINT.WR,PRINT.SET,PRINT.INDIGLO,PRINT.STOP])print(path,'#eef2f6')
   print(PRINT.MODE,'#7c828a')

   // Molded bridge seam lines flanking START/SPLIT (6 o'clock) and TIMEX (12 o'clock), matching T5H591.png.
   c.lineCap='round'
   for(const sx of [-1,1]){
    c.strokeStyle='#111317';c.lineWidth=.58
    c.beginPath();c.moveTo(sx*6.8,10.8);c.lineTo(sx*5.6,20.5);c.stroke()
    c.strokeStyle='#373c45';c.lineWidth=.26
    c.beginPath();c.moveTo(sx*7.2,10.8);c.lineTo(sx*6.0,20.5);c.stroke()
    c.strokeStyle='#111317';c.lineWidth=.48
    c.beginPath();c.moveTo(sx*6.3,-14.6);c.lineTo(sx*5.7,-20.6);c.stroke()
   }

   // Shaded recess round START / SPLIT.
   c.fillStyle='#16181c';c.beginPath();c.moveTo(-6.0,10.45);c.lineTo(6.0,10.45);c.quadraticCurveTo(6.9,10.5,6.75,11.6)
   c.quadraticCurveTo(6.1,15.2,4.9,16.6);c.quadraticCurveTo(4.4,17.2,3.4,17.2);c.lineTo(-3.4,17.2);c.quadraticCurveTo(-4.4,17.2,-4.9,16.6)
   c.quadraticCurveTo(-6.1,15.2,-6.75,11.6);c.quadraticCurveTo(-6.9,10.5,-6.0,10.45);c.fill()
   // The strap's end shows beyond the seam at both ends of the bezel.
   for(const side of [-1,1]){
    c.fillStyle='#1b1e23';c.beginPath()
    c.moveTo(-6.9,side*20.0);c.lineTo(-5.2,side*20.0);c.quadraticCurveTo(0,side*20.45,5.2,side*20.0);c.lineTo(6.9,side*20.0)
    c.lineTo(6.9,side*23);c.lineTo(-6.9,side*23);c.closePath();c.fill()
   }

   // Real holes for the four screws.
   c.globalCompositeOperation='destination-out'
   for(const [x,y] of SCREWS){c.beginPath();c.arc(x,-y,SCREW_HOLE,0,tau);c.fill()}
  })
 })
}

let strapResinMat:T.MeshStandardMaterial|undefined
function strapResin(){
 return strapResinMat??=sharedStd({
  color:0x25282e,bumpMap:moldGrain(),bumpScale:.25,
  roughness:.58,metalness:0,envMapIntensity:.52
 })
}

const DARK_BTN=sharedStd({color:0x26292e,roughness:.52,metalness:.02,envMapIntensity:.48})
const GREY_BTN=sharedStd({color:0x74787e,roughness:.52,metalness:.02,envMapIntensity:.55})
const LCD_INK=sharedStd({color:0x0b0e10,roughness:.55,envMapIntensity:.18})
const STEEL=metal('steel','polish')
const BRUSHED=metal('steel','satin')
const BLASTED=metal('steel','blasted')

function moldUV(g:T.BufferGeometry){
 const {position:p}=g.attributes,uv=new Float32Array(p.count*2)
 for(let i=0;i<p.count;i++)uv.set([(p.getX(i)+p.getZ(i)*.7)/8,(p.getY(i)+p.getZ(i)*.7)/8],i*2)
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
 return g
}

/* ---------- Plan Curves ---------- */

// Resample and lightly smooth a closed clockwise loop starting at 12 o'clock.
function resampleLoop(full:Pair[],n:number,smoothPasses=1):Pair[]{
 const lens=[0]
 for(let i=0;i<full.length;i++){
  const [x0,y0]=full[i],[x1,y1]=full[(i+1)%full.length]
  lens.push(lens.at(-1)!+hypot(x1-x0,y1-y0))
 }
 const total=lens.at(-1)!,res:Pair[]=[]
 for(let k=0;k<n;k++){
  const d=k/n*total
  let j=0
  while(j<full.length-1&&lens[j+1]<d)j++
  const t=(d-lens[j])/max(1e-6,lens[j+1]-lens[j])
  const [x0,y0]=full[j],[x1,y1]=full[(j+1)%full.length]
  res.push([lerp(x0,x1,t),lerp(y0,y1,t)])
 }
 let pts=res
 for(let pass=0;pass<smoothPasses;pass++){
  pts=pts.map((p,i)=>{
   const prev=pts[(i-1+n)%n],next=pts[(i+1)%n]
   return [p[0]*.65+(prev[0]+next[0])*.175,p[1]*.65+(prev[1]+next[1])*.175]
  })
 }
 return pts
}

// Outer blue case half-width x(y) in mm (in unscaled 18.08-px/mm grid, scaled by K=18.08/18.66 in ironman() to true 38.0 mm case width):
// Flat pinched waist (y=0..3.0, x=18.65), crisp blue button-guard ears at y=4.6..5.8 (x=19.62 -> exact 38.0 mm after K), tapering behind buttons into lug shoulders.
const OUTER_PTS:Pair[]=[
 [0,18.65],[1.5,18.62],[2.9,18.50],[3.7,19.08],[4.6,19.62],[5.6,19.62],[6.6,19.15],
 [8.0,18.52],[9.5,17.75],[11.0,16.95],[12.5,16.15],[14.0,15.30],[15.5,14.30],
 [17.0,13.10],[18.5,11.80],[20.0,10.95],[21.5,10.55],[22.90,10.30]
]

function makeOuterLoop(n=160):Pair[]{
 const right:Pair[]=[[0,22.90],[5.5,22.90],[9.6,22.88]]
 for(let i=OUTER_PTS.length-1;i>=1;i--)right.push([OUTER_PTS[i][1],OUTER_PTS[i][0]])
 right.push([OUTER_PTS[0][1],0])
 for(let i=1;i<OUTER_PTS.length;i++)right.push([OUTER_PTS[i][1],-OUTER_PTS[i][0]])
 right.push([9.6,-22.88],[5.5,-22.90],[0,-22.90])
 const full:Pair[]=[...right]
 for(let i=right.length-2;i>=1;i--)full.push([-right[i][0],right[i][1]])
 return resampleLoop(full,n,1)
}

// Bezel outer contour (clockwise from 12 o'clock), measured directly from T5H591.png (bridge12):
// Straight sides from the waist to the screws, then wide flat-ended 12/6 charcoal bridges (half-width ~6.45 mm all the way to y = ±22.90) meet the resin strap flush with no blue bar in between, while blue lug wings flank |x| > 6.5 mm.
const BEZEL_PTS:Pair[]=[
 [0,18.45],[1.5,18.38],[3.0,18.20],[4.0,17.85],[5.0,17.30],[6.0,16.82],[8.0,15.93],[10.0,15.04],
 [12.0,14.05],[14.0,12.94],[16.0,11.81],[17.0,11.22],[18.0,10.42],[18.7,9.4],[19.2,8.2],[19.7,6.95],[20.4,6.72],[21.2,6.6],[22.90,6.42]
]

function makeBezelLoop(n=160):Pair[]{
 const right:Pair[]=[[0,22.90],[3.5,22.90]]
 for(let i=BEZEL_PTS.length-1;i>=1;i--)right.push([BEZEL_PTS[i][1],BEZEL_PTS[i][0]])
 right.push([BEZEL_PTS[0][1],0])
 for(let i=1;i<BEZEL_PTS.length;i++)right.push([BEZEL_PTS[i][1],-BEZEL_PTS[i][0]])
 right.push([3.5,-22.90],[0,-22.90])
 const full:Pair[]=[...right]
 for(let i=right.length-2;i>=1;i--)full.push([-right[i][0],right[i][1]])
 return resampleLoop(full,n,1)
}

// Inner crystal well opening of the charcoal bezel: frames BOTH the LCD window AND '30 LAP' below it.
function makeWellLoop(n=160,scale=1):Pair[]{
 const pts:Pair[]=[]
 const cy0=1.55,rx=13.25*scale,ryTop=10.55*scale,ryBot=10.55*scale
 for(let k=0;k<n;k++){
  const a=k/n*tau,sx=sin(a),cy=cos(a)
  const exp=cy>=0?2.15:3.4
  const r=Math.pow(Math.pow(abs(sx),exp)+Math.pow(abs(cy),exp),-1/exp)
  pts.push([sx*r*rx,cy0+cy*r*(cy>=0?ryTop:ryBot)])
 }
 return pts
}

// LCD window contour (clockwise from 12 o'clock): centered at y = +2.15 mm, x in [-12.05, 12.05], y in [-7.05, 11.15].
function makeLcdLoop(n=120,scale=1):Pair[]{
 const pts:Pair[]=[]
 const cy0=2.15,rx=12.05*scale,ryTop=9.0*scale,ryBot=9.25*scale
 for(let k=0;k<n;k++){
  const a=k/n*tau,sx=sin(a),cy=cos(a)
  const exp=cy>=0?2.02:3.8
  const r=Math.pow(Math.pow(abs(sx),exp)+Math.pow(abs(cy),exp),-1/exp)
  pts.push([sx*r*rx,cy0+cy*r*(cy>=0?ryTop:ryBot)])
 }
 return pts
}

/* ---------- Heights ---------- */

const HEIGHT=12.7
const CRYSTAL_Z=12.25
const FACE_Z=11.75
const LCD_Z=11.35

/* ---------- Case Construction ---------- */

function buildBlueShell(root:T.Object3D){
 const outer=makeOuterLoop(160),bezel=makeBezelLoop(160),n=outer.length
 const rings:{t:number;part:string}[]=[
  {t:0,part:'seat'},{t:.5,part:'seat'},{t:1,part:'seat'},
  {t:.2,part:'top'},{t:.5,part:'top'},{t:.8,part:'top'},{t:1,part:'top'},
  {t:.25,part:'flank'},{t:.55,part:'flank'},{t:.85,part:'flank'},{t:1,part:'flank'},
  {t:.35,part:'tuck'},{t:.7,part:'tuck'},{t:1,part:'tuck'},{t:1.15,part:'tuck'}
 ]
 const point=(u:number,v:number):Point=>{
  const i=Math.round(u*n)%n,{t,part}=rings[Math.round(v*(rings.length-1))]
  const [ox,oy]=outer[i],[bx,by]=bezel[i]
  const ay=abs(oy),lug=smoothstep(ay,15.5,22.90)
  // Under the 12/6 charcoal bridge (|x| < 6.4), step blue resin slightly below the charcoal bridge so zero blue sliver peeks through at the strap junction.
  const inBridge=(1-smoothstep(abs(ox),5.8,7.0))*smoothstep(ay,19.0,21.5)
  const topZ=lerp(9.2,5.6,lug**1.2)-inBridge*1.1
  const seatZ=lerp(9.6,6.4,lug)-inBridge*1.1
  const botZ=lerp(3.2,3.7,lug)
  const backZ=lerp(1.45,3.5,lug)

  if(part==='seat'){
   const x=lerp(bx*.92,bx,t),y=lerp(by*.92,by,t)
   return [x,y,lerp(seatZ,topZ+.2,t)]
  }
  if(part==='top'){
   const x=lerp(bx,ox,t),y=lerp(by,oy,t)
   const dome=sin(t*pi/2)
   return [x,y,lerp(topZ+.2,topZ-.6,dome**1.3)]
  }
  if(part==='flank'){
   const swell=1+.005*sin(t*pi)
   return [ox*swell,oy*swell,lerp(topZ-.6,botZ,t)]
  }
  const k=min(1,t)
  const tuckScale=lerp(1,lerp(.965,.95,lug),smoothstep(k,0,1))
  if(t>1)return [ox*.55,oy*.55,backZ]
  return [ox*tuckScale,oy*tuckScale,lerp(botZ,backZ,k**.85)]
 }
 const g=grid(n,rings.length-1,(u,v)=>point(u,v))
 const nm=g.attributes.normal
 for(let j=0;j<rings.length;j++){
  const a=j*(n+1),b=a+n,x=nm.getX(a)+nm.getX(b),y=nm.getY(a)+nm.getY(b),z=nm.getZ(a)+nm.getZ(b),l=hypot(x,y,z)||1
  nm.setXYZ(a,x/l,y/l,z/l);nm.setXYZ(b,x/l,y/l,z/l)
 }
 put(root,moldUV(g),blueResin())
}

function buildCharcoalBezel(root:T.Object3D){
 const bezel=makeBezelLoop(160),well=makeWellLoop(160,1.0),n=bezel.length
 const rings:{t:number;part:string}[]=[
  {t:0,part:'well'},{t:.5,part:'well'},{t:1,part:'well'},
  {t:.15,part:'deck'},{t:.35,part:'deck'},{t:.55,part:'deck'},{t:.78,part:'deck'},{t:.92,part:'deck'},{t:1,part:'deck'},
  {t:.3,part:'wall'},{t:.7,part:'wall'},{t:1,part:'wall'}
 ]
 const point=(u:number,v:number):Point=>{
  const i=Math.round(u*n)%n,{t,part}=rings[Math.round(v*(rings.length-1))]
  const [bx,by]=bezel[i],[lx,ly]=well[i]
  const ay=abs(by),bridge=smoothstep(ay,15.5,22.4)
  const rimZ=HEIGHT
  const outerTopZ=lerp(11.15,7.3,bridge)
  const outerBotZ=lerp(8.7,5.4,bridge)

  if(part==='well'){
   const k=t*.06
   return [lerp(lx,bx,k),lerp(ly,by,k),lerp(FACE_Z-.1,rimZ,t**.75)]
  }
  if(part==='deck'){
   const k=lerp(.06,1,t)
   const slope=t**1.35
   return [lerp(lx,bx,k),lerp(ly,by,k),lerp(rimZ,outerTopZ,slope)]
  }
  const flare=lerp(.012,0,bridge)
  return [bx*(1+flare*t),by,lerp(outerTopZ,outerBotZ,t)]
 }
 const g=grid(n,rings.length-1,(u,v)=>point(u,v))
 const nm=g.attributes.normal
 for(let j=0;j<rings.length;j++){
  const a=j*(n+1),b=a+n,x=nm.getX(a)+nm.getX(b),y=nm.getY(a)+nm.getY(b),z=nm.getZ(a)+nm.getZ(b),l=hypot(x,y,z)||1
  nm.setXYZ(a,x/l,y/l,z/l);nm.setXYZ(b,x/l,y/l,z/l)
 }
 const {position,uv}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/BEZEL_SPAN,.5+position.getY(i)/BEZEL_SPAN)
 put(root,g,charcoalBezel())

 buildScrews(root,g)

 // Front-facing START / SPLIT pusher at 6 o'clock.
 buildStartSplitButton(root)
}

const SCREW=sharedStd({color:0x202328,roughness:.6,metalness:0,envMapIntensity:.4})

/** Hex socket screws, sunk into holes that the bezel's texture leaves open. Each stands square to the bezel around it. */
function buildScrews(root:T.Object3D,bezel:T.BufferGeometry){
 const p=bezel.attributes.position,nm=bezel.attributes.normal,up=new T.Vector3(0,0,1)
 for(const [x,y] of SCREWS){
  const n=new T.Vector3();let z=0,sum=0
  for(let i=0;i<p.count;i++){
   const d=hypot(p.getX(i)-x,p.getY(i)-y)
   if(d>3.2||nm.getZ(i)<.5)continue
   const w=1/(d+.3)**2,m=new T.Vector3().fromBufferAttribute(nm,i)
   n.addScaledVector(m,w);sum+=w
   z+=w*(p.getZ(i)+(m.x*(p.getX(i)-x)+m.y*(p.getY(i)-y))/m.z)
  }
  const screw=groupAt(root,x,y,z/sum)
  screw.quaternion.setFromUnitVectors(up,n.normalize())
  // Wall of the hole, with a fine rounded lip.
  put(screw,polar([[1.58,-1.1],[1.60,-.04],[1.68,.035],[1.80,.0]],0,0,40),SCREW)
  put(screw,polar([[0,-1.05],[1.6,-1.05]],0,0,40),MAT.darkVoid)
  put(screw,polar([[.68,-.9],[.74,-.42],[1.0,-.42],[1.16,-.58],[1.16,-1.05]],0,0,40),SCREW)
  put(screw,polar([[0,-.88],[.7,-.88]],0,0,6),SCREW).rotation.z=.3
  // The hexagon's flat sides.
  const ring=new T.Shape();ring.absarc(0,0,.9,0,tau,false)
  const hex=new T.Path();for(let i=0;i<6;i++){const a=i*pi/3;hex[i?'lineTo':'moveTo'](.72*cos(a),.72*sin(a))}
  hex.closePath();ring.holes.push(hex)
  put(screw,new T.ExtrudeGeometry(ring,{depth:.4,bevelEnabled:false,curveSegments:24}),SCREW,0,0,-.81)
 }
}

const startSplitBody=sharedStd({color:0x30343c,roughness:.52,metalness:0,envMapIntensity:.48})
let startSplitCapMat:T.MeshStandardMaterial|undefined
function buildStartSplitButton(root:T.Object3D){
 const grp=groupAt(root,0,-13.48,11.42)
 grp.rotation.x=.13
 const trap=(topW:number,botW:number,hh:number,r:number)=>{
  const s=new T.Shape()
  s.moveTo(-topW+r,hh);s.lineTo(topW-r,hh);s.quadraticCurveTo(topW,hh,topW-.2,hh-r)
  s.lineTo(botW+.2,-hh+r);s.quadraticCurveTo(botW,-hh,botW-r,-hh)
  s.lineTo(-botW+r,-hh);s.quadraticCurveTo(-botW,-hh,-botW-.2,-hh+r)
  s.lineTo(-topW+.2,hh-r);s.quadraticCurveTo(-topW,hh,-topW+r,hh)
  return s
 }
 put(grp,new T.ExtrudeGeometry(trap(6.3,4.75,3.1,1.4),{depth:.55,bevelEnabled:false}),MAT.darkVoid,0,0,-.15)
 const btnGeo=new T.ExtrudeGeometry(trap(5.65,4.15,2.58,1.2),{depth:.70,bevelEnabled:true,bevelThickness:.26,bevelSize:.24,bevelSegments:4})
 put(grp,moldUV(btnGeo),startSplitBody,0,0,.04)

 const capMat=startSplitCapMat??=sharedStd({
  roughness:.52,metalness:0,envMapIntensity:.42,
  map:canvasTex(1024,480,c=>{
   c.fillStyle='#2b2f36';c.fillRect(0,0,1024,480)
   c.translate(512,240);c.scale(1024/11.4,480/5.3);c.translate(0,-13.48)
   c.fillStyle='#f0f4f8'
   c.fill(new Path2D(PRINT.START),'evenodd');c.fill(new Path2D(PRINT.SPLIT),'evenodd')
  })
 })
 const capGeo=new T.ShapeGeometry(trap(5.55,4.05,2.48,1.0),8)
 const {position:cp,uv:cuv}=capGeo.attributes
 for(let i=0;i<cuv.count;i++)cuv.setXY(i,.5+cp.getX(i)/11.4,.5+cp.getY(i)/5.3)
 const cap=put(grp,capGeo,capMat,0,0,1.015)
 cap.castShadow=false
}

/* ---------- Side Buttons ---------- */

function buildSideButtons(root:T.Object3D){
 const buttons=groupAt(root)
 buttons.name='buttons'
 // 4 smooth sculpted curved lozenge pushers (crop_buttons.png & T5H591_B.png).
 // Parameterized as a smooth 32x14 curved dome grid along the angled upper/lower flank: zero polygonal facets!
 const defs:[number,number,T.Material][]=[
  [-1, 1,DARK_BTN], // SET/RECALL (top-left)
  [-1,-1,DARK_BTN], // MODE (bottom-left)
  [ 1, 1,GREY_BTN], // INDIGLO (top-right, matte medium grey)
  [ 1,-1,DARK_BTN]  // STOP/RESET (bottom-right)
 ]
 // Smooth curve along the real upper/lower flank behind the blue cheeks (y from 6.1 up to 15.2 mm, matching T5H591.png & T5H591_B.png).
 const flankAt=(t:number):[number,number,number,number]=>{
  const u=1-t
  const x=u*u*u*19.00 + 3*u*u*t*18.30 + 3*u*t*t*16.65 + t*t*t*14.55
  const y=u*u*u*6.1   + 3*u*u*t*8.8   + 3*u*t*t*12.0  + t*t*t*15.2
  const dx=3*u*u*(18.30-19.00)+6*u*t*(16.65-18.30)+3*t*t*(14.55-16.65)
  const dy=3*u*u*(8.8-6.1)+6*u*t*(12.0-8.8)+3*t*t*(15.2-12.0)
  const l=hypot(dx,dy)||1
  return [x,y,dy/l,-dx/l]
 }
 for(const [sx,sy,mat] of defs){
  const g=grid(32,14,(u,v)=>{
   const [bx,by,nx,ny]=flankAt(u)
   const along=Math.pow(sin(u*pi),.42)
   const th=(v-.5)*pi
   const reach=cos(th),lift=sin(th)
   // Smooth sculpted D-profile pusher protruding ~1.65 mm outside the tapered blue flank (matching measured opaque silhouette in T5H591.png).
   const push=-.45+2.12*along*Math.pow(max(0,reach),.48)
   const z=6.85+1.82*along*lift*(1-.08*(1-reach))
   return [sx*(bx+nx*push),sy*(by+ny*push),z]
  })
  put(buttons,facing(g,[sx,sy*.45,0]),mat)
 }
}

/* ---------- LCD Face & Display ---------- */

let lensPrintMat:T.MeshStandardMaterial|undefined
function lensFaceMaterial(){
 return lensPrintMat??=sharedStd({
  roughness:.4,metalness:0,envMapIntensity:.25,
  map:canvasTex(1024,1024,c=>{
   const SPAN=28
   c.fillStyle='#101216';c.fillRect(0,0,1024,1024)
   c.translate(512,512);c.scale(1024/SPAN,1024/SPAN)
   c.strokeStyle='#2c3038';c.lineWidth=.22
   c.beginPath()
   for(const [x,y] of makeLcdLoop(96,1.02))c.lineTo(x,-y)
   c.closePath();c.stroke()
   c.fillStyle='#a2a8b0'
   c.fill(new Path2D(PRINT.LAP),'evenodd')
  })
 })
}

/** The M of the logo with its dot, as in the row of letters at y = -10.43 to -9.2. */
function logoM(c:CanvasRenderingContext2D){
 c.beginPath();c.arc(.91,-10.82,.33,0,tau);c.fill()
 c.beginPath()
 for(const [x,y] of [[.2,-10.43],[1.66,-10.43],[1.66,-9.2],[1.3,-9.2],[1.27,-9.78],[1.05,-9.2],[.81,-9.2],[.59,-9.78],[.56,-9.2],[.2,-9.2]])c.lineTo(x,y)
 c.closePath();c.fill()
}

let reflectorMat:T.MeshStandardMaterial|undefined
function lcdReflectorMaterial(){
 return reflectorMat??=sharedStd({
  roughness:.62,metalness:0,envMapIntensity:.45,
  map:canvasTex(1024,1024,c=>{
   const SPAN=25
   c.fillStyle='#a4a89e';c.fillRect(0,0,1024,1024)
   c.translate(512,512);c.scale(1024/SPAN,1024/SPAN)

   // The M and its dot are silver, the other letters charcoal. The print throws a soft shadow on the panel.
   const drawLogo=(dx:number,dy:number,dark:string,light:string)=>{
    c.save();c.translate(dx,dy)
    c.fillStyle=dark
    c.fill(new Path2D(PRINT.IRON),'evenodd');c.fill(new Path2D(PRINT.AN),'evenodd')
    c.fillStyle=light
    c.fill(new Path2D(PRINT.TRI),'evenodd');logoM(c)
    c.restore()
   }
   c.save();c.globalAlpha=.22;drawLogo(-.12,.14,'#141618','#222628');c.restore()
   drawLogo(0,0,'#1b1e21','#d9dee0')
  })
 })
}

const always=()=>true
const isAm=({hours}:{hours:number})=>hours<12
const arcPts=(cx:number,cy:number,r:number,a0:number,a1:number,n=10)=>
 Array.from({length:n+1},(_,i):Pair=>{const a=lerp(a0,a1,i/n);return [cx+r*cos(a),cy+r*sin(a)]})

function crescentWedges(cx:number,cy:number,r:number):Pair[][]{
 const wedges:Pair[][]=[],n=12
 const a0=.95,a1=5.32
 for(let i=0;i<n;i++){
  const t0=lerp(a0,a1,i/n),t1=lerp(a0,a1,(i+1)/n)
  const o0:Pair=[cx+r*cos(t0),cy+r*sin(t0)],o1:Pair=[cx+r*cos(t1),cy+r*sin(t1)]
  const ix0=cx+.42*r+r*.64*cos(lerp(1.45,4.82,i/n)),iy0=cy+.10*r+r*.64*sin(lerp(1.45,4.82,i/n))
  const ix1=cx+.42*r+r*.64*cos(lerp(1.45,4.82,(i+1)/n)),iy1=cy+.10*r+r*.64*sin(lerp(1.45,4.82,(i+1)/n))
  wedges.push([o0,o1,[ix1,iy1],[ix0,iy0]])
 }
 return wedges
}

function buildFace(root:T.Object3D){
 const outerPts=makeWellLoop(96,1.03)
 const innerPts=makeLcdLoop(96,1.0)
 const plate=new T.Shape(outerPts.map(([x,y])=>new T.Vector2(x,y)))
 plate.holes.push(new T.Path(innerPts.map(([x,y])=>new T.Vector2(x,y))))
 const g=new T.ShapeGeometry(plate,8),{uv,position}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/28,.5+position.getY(i)/28)
 put(root,g,lensFaceMaterial(),0,0,FACE_Z)

 const wall=grid(innerPts.length,1,(u,v)=>{
  const [x,y]=innerPts[Math.round(u*innerPts.length)%innerPts.length]
  return [x,y,lerp(LCD_Z-.05,FACE_Z,v)]
 })
 put(root,facing(wall,[0,0,1]),MAT.darkVoid)

 const refl=new T.ShapeGeometry(new T.Shape(makeLcdLoop(64,1.03).map(([x,y])=>new T.Vector2(x,y))))
 const ruv=refl.attributes.uv,rp=refl.attributes.position
 for(let i=0;i<ruv.count;i++)ruv.setXY(i,.5+rp.getX(i)/25,.5+rp.getY(i)/25)
 put(root,refl,lcdReflectorMaterial(),0,0,LCD_Z)

 const slant=.045
 buildScreen(root,LCD_Z+.04,[
  {name:'weekday',at:[-7.62,2.45],width:2.12,height:5.02,stroke:.60,gap:.08,slant,places:[2.52],text:SAYS.weekday},
  {name:'date',at:[-2.35,2.45],width:2.18,height:5.02,stroke:.60,gap:.08,slant,places:[2.78,4.58,6.08,8.42],text:SAYS.monthDay},
  {name:'hours',at:[-9.18,-6.18],width:3.12,height:7.96,stroke:.82,gap:.09,slant,places:[3.30],text:SAYS.hours},
  {name:'minutes',at:[-1.55,-6.14],width:3.25,height:7.92,stroke:.82,gap:.09,slant,places:[3.75],text:SAYS.minutes},
  {name:'seconds',at:[5.92,-5.12],width:2.02,height:5.76,stroke:.62,gap:.07,slant,places:[2.16],text:SAYS.seconds}
 ],[
  {name:'colon',dots:[[-1.88,-.47,.36],[-2.13,-3.32,.36]],on:always},
  {name:'am',pen:.28,lines:[
   [[7.82,.88],[8.38,2.14],[8.94,.88]],
   [[8.04,1.32],[8.72,1.32]]
  ],on:isAm},
  {name:'alarm',pen:.21,lines:[
   arcPts(-10.26,.85,.56,0,tau,12),
   [[-10.26,.85],[-10.26,1.18]],
   [[-10.26,.85],[-10.02,.72]],
   [[-10.72,1.32],[-10.48,1.48]],
   [[-9.80,1.32],[-10.04,1.48]],
   [[-10.65,.38],[-10.82,.16]],
   [[-9.87,.38],[-9.70,.16]]
  ],on:always},
  {name:'night',areas:crescentWedges(9.32,4.08,.79),on:always}
 ],LCD_INK)

 const pane=new T.Shape(makeWellLoop(96,.995).map(([x,y])=>new T.Vector2(x,y)))
 put(root,new T.ShapeGeometry(pane,4),MAT.crystal,0,0,CRYSTAL_Z).renderOrder=1
}

/* ---------- Caseback (T5H591_D.png) ---------- */

const backEngraving=once(()=>engraving(32,32,c=>{
 // Shallow stamping in the steel's own tone: a dark edge with a light one below it.
 const stamp=(draw:()=>void)=>{
  for(const [d,color] of [[.07,'#eceef0'],[0,'#66686b']] as [number,string][]){
   c.save();c.translate(d,d);c.strokeStyle=c.fillStyle=color;draw();c.restore()
  }
 }
 c.lineJoin='round'
 stamp(()=>{
  c.lineWidth=.13
  c.beginPath()
  c.moveTo(-10.7,-7.9);c.arcTo(4.3,-7.9,4.3,-5.9,2);c.arcTo(4.3,-.85,6.3,-.85,1.6)
  c.arcTo(13.6,-.85,13.6,1.1,1.9);c.arcTo(13.6,7.15,11.6,7.15,1.9);c.arcTo(1.1,7.15,1.1,5.2,1.9)
  c.arcTo(1.1,1.4,-.9,1.4,1.4);c.arcTo(-12.7,1.4,-12.7,-.6,2);c.arcTo(-12.7,-7.9,-10.7,-7.9,2)
  c.closePath();c.stroke()
  c.beginPath();c.roundRect(-12.05,-7.25,15.75,7.7,1.7);c.stroke()
  // The logo of the dial, larger.
  c.save();c.translate(-4.05,-3.2);c.scale(1.79,1.93);c.translate(-.02,9.82);c.lineWidth=.06
  c.stroke(new Path2D(PRINT.IRON));c.stroke(new Path2D(PRINT.AN))
  c.beginPath();c.arc(.91,-10.82,.29,0,tau);c.stroke();c.beginPath()
  for(const [x,y] of [[.26,-10.38],[1.6,-10.38],[1.6,-9.25],[1.3,-9.25],[1.25,-9.78],[1.03,-9.25],[.83,-9.25],[.61,-9.78],[.56,-9.25],[.26,-9.25]])c.lineTo(x,y)
  c.closePath();c.stroke();c.restore()
  // Each line is stretched to its measured width.
  const line=(text:string,left:number,width:number,y:number,style='')=>{
   c.font=style+'700 1.3px Arial,Helvetica,sans-serif';c.textAlign='left';c.textBaseline='middle'
   c.save();c.translate(left,y);c.scale(width/c.measureText(text).width,1);c.fillText(text,0,0);c.restore()
  }
  line('WATER',5.3,4.6,-5.5);line('RESISTANT',5.3,7.3,-4.02);line('100 METERS',5.3,8.1,-2.6)
  line('CR2025 BATTERY',-11.8,12.1,2.9);line('STAINLESS',-7.3,7.6,4.85);line('STEEL BACK',-7.9,8.2,6.35)
  line('www.timex.com',2.1,10.2,8.05,'italic ')
 })
},0xffffff))

/** Closed grid between loops of the same number of points, one per height. */
function lofted(rows:{loop:Pair[];z:number}[]){
 const n=rows[0].loop.length
 const g=facing(grid(n,rows.length-1,(u,v)=>{
  const {loop,z}=rows[Math.round(v*(rows.length-1))],[x,y]=loop[Math.round(u*n)%n]
  return [x,y,z]
 }),[0,0,1]),nm=g.attributes.normal
 // One normal on both sides of the seam.
 for(let j=0;j<rows.length;j++){
  const a=j*(n+1),b=a+n,m=new T.Vector3().fromBufferAttribute(nm,a).add(new T.Vector3().fromBufferAttribute(nm,b)).normalize()
  nm.setXYZ(a,m.x,m.y,m.z);nm.setXYZ(b,m.x,m.y,m.z)
 }
 return g
}

function buildBack(root:T.Object3D){
 const back=groupAt(root,0,0,1.45)
 back.rotation.y=pi
 // Measured at the scale of the case, but the back lies nearer to the camera in Timex's photo.
 back.scale.set(.95,.95,1)
 // Round sides, cut flat at 12 and 6 o'clock with rounded corners.
 const barrel=(r:number,clip:number,n=128):Pair[]=>Array.from({length:n},(_,k)=>{
  const a=k/n*tau,x=r*sin(a),y=r*cos(a),over=max(0,abs(y)-clip+.5)
  return [x,Math.sign(y)*(abs(y)-over+.5*(1-Math.exp(-over/.5)))]
 })
 put(back,lofted([
  {loop:barrel(16.85,15.45),z:.1},{loop:barrel(16.8,15.4),z:.55},{loop:barrel(16.55,15.15),z:.98},
  {loop:barrel(16.15,14.75),z:1.24},{loop:barrel(15.6,14.2),z:1.36},{loop:barrel(.01,.01),z:1.38}
 ]),BRUSHED)
 // Plate under it: a circle that runs into four ears for the screws, open in the middle for the strap.
 const R=17.6,ex=11.75,ey=18.75,er=1.8,quarter:Pair[]=[[0,16.0],[6.2,16.0],[6.6,16.4],[6.6,ey-.4],[7.0,ey]]
 for(let i=0;i<=8;i++){const a=pi/2*(1-i/8);quarter.push([ex-er+er*cos(a),ey-er+er*sin(a)])}
 // The neck between ear and circle.
 const neck=new T.CubicBezierCurve(new T.Vector2(ex,ey-er-.2),new T.Vector2(ex,14.6),new T.Vector2(12.2,13.7),new T.Vector2(13.6,Math.sqrt(R*R-13.6*13.6)))
 for(const {x,y} of neck.getPoints(8))quarter.push([x,y])
 const from=Math.asin(13.6/R)
 for(let i=1;i<=20;i++){const a=lerp(from,pi/2,i/20);quarter.push([R*sin(a),R*cos(a)])}
 const right=[...quarter,...quarter.slice(0,-1).reverse().map(([x,y]):Pair=>[x,-y])]
 const plate=new T.Shape([...right,...right.slice(1,-1).reverse().map(([x,y]):Pair=>[-x,y])].map(([x,y])=>new T.Vector2(x,y)))
 put(back,new T.ExtrudeGeometry(plate,{depth:.4,bevelEnabled:true,bevelThickness:.08,bevelSize:.08,bevelSegments:2}),BRUSHED,0,0,-.33)
 put(back,new T.PlaneGeometry(32,32),backEngraving(),0,0,1.41).castShadow=false
 // Screws with four short slots round a small centre.
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const screw=groupAt(back,sx*9.95,sy*17.0,.2)
  put(screw,polar([[0,.12],[1.24,.12]],0,0,32),MAT.darkVoid)
  put(screw,polar([[0,.22],[.98,.22],[1.12,.14],[1.12,-.05]],0,0,32),STEEL)
  put(screw,new T.CircleGeometry(.26,20),MAT.darkVoid,0,0,.235)
  for(let i=0;i<4;i++){
   const a=i*pi/2
   put(screw,new T.PlaneGeometry(.46,.24),MAT.darkVoid,.8*cos(a),.8*sin(a),.235).rotation.z=a
  }
 }
 // The strap's ends come in under the case between the screws.
 for(const side of [-1,1]){
  const tab=groupAt(root,0,side*19.0,2.38);tab.rotation.x=side*.27
  put(tab,moldUV(new T.BoxGeometry(12.2,7.4,1.6)),strapResin())
 }
}

/* ---------- Molded Resin Strap & Silver Pin Buckle (T5H591_B/C/E.png) ---------- */

const HEAD_SCALE=18.08/18.66 // Scales the 18.08-px/mm measured coordinates to true published 38.0 mm case width (18.66 px/mm).
const HOLE_PITCH=6.6
const STRAP_WIDTHS:Pair[]=[[0,7.7],[1.6,7.7],[2.4,10.25],[6.5,9.9],[12,9.4],[20,8.95],[36,8.65],[60,8.55],[80,8.5]]

// Smooth rounded horseshoe pin buckle matching T5H591_B/C/E.png.
function ironmanBuckleShape(inner:number){
 // Arms 2.4 wide with round ends just past the bar, a deep far bar and square-shouldered corners inside.
 const near=-6.2,outX=inner+2.4,farIn=5.8,farOut=10.6
 const s=new T.Shape()
 s.moveTo(-inner,near)
 s.quadraticCurveTo(-outX+.5,near,-outX+.2,near+2.6)
 s.lineTo(-outX,1.6)
 s.bezierCurveTo(-outX,8.0,-outX*.62,farOut,0,farOut)
 s.bezierCurveTo(outX*.62,farOut,outX,8.0,outX,1.6)
 s.lineTo(outX-.2,near+2.6)
 s.quadraticCurveTo(outX-.5,near,inner,near)
 s.lineTo(inner,2.6)
 s.bezierCurveTo(inner,5.2,inner*.8,farIn,inner*.45,farIn)
 s.lineTo(-inner*.45,farIn)
 s.bezierCurveTo(-inner*.8,farIn,-inner,5.2,-inner,2.6)
 s.closePath()
 return s
}

function ironmanStrap(band:T.Object3D,a:number,b:number){
 const path=new BandPath(wristCurve(a,b,20.15,3.4,1.85)),{length}=path,thick=2.8
 const before=min(6,Math.floor((length+6.5-26)/HOLE_PITCH))

 const half=(s:number)=>{
  if(s<=0)return STRAP_WIDTHS[0][1]
  for(let i=1;i<STRAP_WIDTHS.length;i++){
   const [s0,w0]=STRAP_WIDTHS[i-1],[s1,w1]=STRAP_WIDTHS[i]
   if(s<=s1)return lerp(w0,w1,(s-s0)/(s1-s0))
  }
  return STRAP_WIDTHS.at(-1)![1]
 }

 const relief=(x:number,s:number,_twelve:boolean)=>{
  const ridgeFade=smoothstep(s,1.5,3.5)*(1-smoothstep(s,11,22))
  if(ridgeFade<=0)return 0
  const center=1-smoothstep(abs(x),4.0,5.2)
  return .55*ridgeFade*center
 }

 buildStrap(band,{
  path,width:20.5,buckleWidth:17.0,thick,material:strapResin(),tail:38,
  resin:{relief,half,steps:[1.6,2.4,11,22],edge:.45},
  holes:{pitch:HOLE_PITCH,before,after:4,shape:()=>slotShape(5.0,2.4)},
  keepers:[{at:16,length:6.8,thick:1.5}],
  buckle:{
   metal:BLASTED,
   bow:(x:number)=>3.2*(1-x*x),
   bar:4.8,depth:2.6,prong:4.4,
   frame:{shape:ironmanBuckleShape,reach:8.4,rim:.85,sink:(y:number)=>.008*max(0,y)**2}
  }
 })
}

function ironman(a:number,b:number){
 const root=new T.Group()
 const head=groupAt(root)
 head.scale.set(HEAD_SCALE,HEAD_SCALE,1)
 buildBlueShell(head)
 buildCharcoalBezel(head)
 buildSideButtons(head)
 buildFace(head)
 buildBack(head)
 fitBand(root,a,b,ironmanStrap)
 return root
}

export const models:Models={
 'timex-ironman-classic-30':ironman
}
