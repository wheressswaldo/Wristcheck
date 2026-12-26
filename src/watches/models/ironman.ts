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
let charcoalBezelMat:T.MeshStandardMaterial|undefined
function charcoalBezel(){
 return charcoalBezelMat??=sharedStd({
  roughness:.56,metalness:.02,envMapIntensity:.46,
  map:canvasTex(2048,2048,c=>{
   c.fillStyle='#262a30';c.fillRect(0,0,2048,2048)
   const sc=2048/BEZEL_SPAN
   c.translate(1024,1024);c.scale(sc,sc)

   // Subtle molded recess border around the 12 o'clock TIMEX plaque and subtle inner bezel ring.
   c.strokeStyle='#15181d';c.lineWidth=.24
   c.beginPath()
   for(const [x,y] of makeWellLoop(96,1.06))c.lineTo(x,-y)
   c.closePath();c.stroke()
   c.fillStyle='#1d2026'
   c.beginPath();c.roundRect(-5.7,-18.0,11.4,3.0,.55);c.fill()
   c.fillStyle='#2b3038'
   c.beginPath();c.roundRect(-5.25,-17.6,10.5,2.25,.42);c.fill()

   // Crisp white TIMEX wordmark at 12 o'clock (exact measured box: x=[-4.01,3.79], y=[15.76,17.20] -> canvas y=-16.48).
   c.fillStyle='#f0f4f8'
   c.font='600 1.76px Arial,Helvetica,sans-serif'
   c.textAlign='center';c.textBaseline='middle'
   const timexLetters=['T','I','M','E','X'],timexX=[-3.10,-1.72,-0.14,1.54,3.04]
   for(let i=0;i<timexLetters.length;i++){
    c.save();c.translate(timexX[i],-16.48);c.scale(1.26,1);c.fillText(timexLetters[i],0,0);c.restore()
   }

   // Crisp white WR 100M at 6 o'clock (exact measured box: x=[-4.78,4.62], y=[-19.63,-18.25] -> canvas y=+18.94).
   c.fillStyle='#eef2f6'
   c.font='600 1.66px Arial,Helvetica,sans-serif'
   c.save();c.translate(0,18.94);c.scale(1.28,1);c.fillText('WR 100M',0,0);c.restore()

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

   // Dark circular sockets painted beneath all 4 bezel screws for crisp contrast.
   for(const [sx,sy] of [[-8.85,14.2],[8.85,14.2],[-9.05,-13.75],[9.05,-13.75]]){
    c.fillStyle='#0c0e11'
    c.beginPath();c.arc(sx,-sy,2.15,0,tau);c.fill()
   }

   // Curved arc text helper: angle 0 = 12 o'clock, positive = clockwise, sxScale widens glyphs to match Timex's wide sans.
   const arcText=(text:string,r:number,startDeg:number,stepDeg:number,font:string,color:string,flip=false,sxScale=1.16)=>{
    c.font=font;c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
    for(let i=0;i<text.length;i++){
     const ang=(startDeg+i*stepDeg)*pi/180
     c.save()
     c.rotate(ang)
     c.translate(0,-r)
     if(flip)c.rotate(pi)
     c.scale(sxScale,1)
     c.fillText(text[i],0,0)
     c.restore()
    }
   }

   // Top-left arc: SET/RECALL (measured deg -90.6 to -44.3, shifted inward to match curved bezel slope).
   arcText('SET/RECALL',15.58,-89.2,4.58,'700 1.46px Arial,Helvetica,sans-serif','#f0f4f8',false,1.18)

   // Top-right arc: INDIGLO (measured deg +44.6 to +74.4).
   arcText('INDIGLO',15.95,46.8,4.23,'700 1.48px Arial,Helvetica,sans-serif','#f0f4f8',false,1.22)

   // Bottom-right arc: STOP/RESET (measured deg +86.1 to +135.1, outward-reading so T reaches above 3 o'clock).
   arcText('STOP/RESET',15.97,132.8,-4.95,'700 1.46px Arial,Helvetica,sans-serif','#f0f4f8',true,1.18)

   // Bottom-left MODE pill: curved concentric rounded capsule matching crop_mode.png (deg -106.5 to -134.9, R=15.95).
   // Drawn as a smooth curved arc band with rounded corner fillets, with M O D E dead-center along the same arc.
   const a0=-106.5*pi/180,a1=-134.9*pi/180,rMid=15.95,rHalf=1.02,rIn=rMid-rHalf,rOut=rMid+rHalf,cr=.42
   const pArc=(r:number,a:number):Pair=>[r*sin(a),-r*cos(a)]
   const dA=cr/rMid
   c.fillStyle='#7c828a'
   c.beginPath()
   // Outer arc from a0-dA down to a1+dA (note a1 < a0, so counter-clockwise on screen).
   for(let i=0;i<=16;i++){
    const a=lerp(a0-dA,a1+dA,i/16),[px,py]=pArc(rOut,a)
    if(i===0)c.moveTo(px,py);else c.lineTo(px,py)
   }
   // Rounded bottom-right end at a1
   c.quadraticCurveTo(...pArc(rOut,a1),...pArc(rOut-cr,a1))
   c.lineTo(...pArc(rIn+cr,a1))
   c.quadraticCurveTo(...pArc(rIn,a1),...pArc(rIn,a1+dA))
   // Inner arc back from a1+dA up to a0-dA
   for(let i=1;i<=16;i++){
    const a=lerp(a1+dA,a0-dA,i/16),[px,py]=pArc(rIn,a)
    c.lineTo(px,py)
   }
   // Rounded top-left end at a0
   c.quadraticCurveTo(...pArc(rIn,a0),...pArc(rIn+cr,a0))
   c.lineTo(...pArc(rOut-cr,a0))
   c.quadraticCurveTo(...pArc(rOut,a0),...pArc(rOut,a0-dA))
   c.closePath();c.fill()

   // MODE text centered evenly along R=15.95 (mid angle -120.7 deg, equal margins at M and E).
   arcText('MODE',rMid,-110.8,-6.6,'700 1.40px Arial,Helvetica,sans-serif','#21252b',true,1.26)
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
// Wide flat-ended 12/6 charcoal bridges (half-width ~6.45 mm all the way to y = ±22.90) meet the resin strap flush with no blue bar in between, while blue lug wings flank |x| > 6.5 mm.
const BEZEL_PTS:Pair[]=[
 [0,18.00],[2.5,17.95],[5.0,17.85],[7.5,17.60],[10.0,16.90],[12.5,15.70],
 [14.5,14.25],[16.0,12.60],[17.5,10.90],[18.8,8.70],[19.8,6.75],[21.2,6.55],[22.90,6.42]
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
  const exp=cy>=0?2.35:3.4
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
  const exp=cy>=0?2.35:3.8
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
  const tuckScale=lerp(1,lerp(.82,.90,lug),smoothstep(k,0,1))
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

 // 4 prominent recessed black hex-socket bezel screws at the 4 corners (polar listed INSIDE-OUT so +Z faces up!).
 for(const [sx,sy] of [[-8.85,14.2],[8.85,14.2],[-9.05,-13.75],[9.05,-13.75]]){
  const screw=groupAt(root,sx,sy,12.14)
  screw.rotation.set(sy>0?-.11:.11,sx>0?.09:-.09,0)
  // Outer bevelled collar ring (inside-out).
  put(screw,polar([[1.36,-.18],[1.42,.04],[1.56,.20],[1.86,.20],[2.06,.02],[2.06,-.35]],0,0,36),screwCollar)
  // Dark moat floor inside collar.
  put(screw,polar([[0,-.15],[1.38,-.15]],0,0,36),MAT.darkVoid)
  // Raised hex-socket screw head (inside-out).
  put(screw,polar([[.56,.06],[.62,.28],[1.06,.28],[1.24,.16],[1.24,-.12]],0,0,6),screwHead)
  // Deep black hex recess center.
  put(screw,polar([[0,.06],[.56,.06]],0,0,6),MAT.darkVoid)
 }

 // Front-facing START / SPLIT pusher at 6 o'clock.
 buildStartSplitButton(root)
}

const screwCollar=sharedStd({color:0x363b44,roughness:.44,metalness:.2,envMapIntensity:.55})
const screwHead=sharedStd({color:0x2d323b,roughness:.38,metalness:.28,envMapIntensity:.65})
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
  map:canvasTex(512,320,c=>{
   c.fillStyle='#2b2f36';c.fillRect(0,0,512,320)
   c.fillStyle='#f0f4f8'
   c.textAlign='center';c.textBaseline='middle'
   c.font='700 88px Arial,Helvetica,sans-serif'
   c.save();c.translate(256,104);c.scale(1.06,1);c.fillText('START',0,0);c.restore()
   c.save();c.translate(256,216);c.scale(1.04,1);c.fillText('SPLIT',0,0);c.restore()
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
   c.font='italic 700 1.24px Arial,Helvetica,sans-serif'
   c.textAlign='center';c.textBaseline='middle'
   // Exact measured box in T5H591.png: x=[-3.35, 3.46], y=[-8.30, -7.41] -> canvas y=+7.88.
   c.save();c.translate(.04,7.88);c.scale(1.38,1);c.fillText('30 LAP',0,0);c.restore()
  })
 })
}

let reflectorMat:T.MeshStandardMaterial|undefined
function lcdReflectorMaterial(){
 return reflectorMat??=sharedStd({
  roughness:.62,metalness:0,envMapIntensity:.45,
  map:canvasTex(1024,1024,c=>{
   const SPAN=25
   c.fillStyle='#a4a89e';c.fillRect(0,0,1024,1024)
   c.translate(512,512);c.scale(1024/SPAN,1024/SPAN)

   // Exact IRONMAN + M-dot + TRIATHLON measured from T5H591.png & crop_ironman.png:
   // Ultra-heavy flat-top charcoal IRON and AN flanking the iconic solid silver-grey M-dot block, with subtle underside-glass shadow.
   const yTop=-10.42,yBot=-9.28,yMid=(yTop+yBot)/2
   const drawLogo=(dx:number,dy:number,darkCol:string,lightCol:string)=>{
    c.fillStyle=darkCol
    c.font='900 1.54px "Arial Black",Impact,Arial,sans-serif'
    c.textBaseline='middle'
    c.textAlign='right'
    c.save();c.translate(.16+dx,yMid+.04+dy);c.scale(.98,1.02);c.fillText('IRON',0,0);c.restore()
    c.textAlign='left'
    c.save();c.translate(1.62+dx,yMid+.04+dy);c.scale(.98,1.02);c.fillText('AN',0,0);c.restore()

    // Iconic Ironman M-dot silhouette from crop_ironman.png: flat horizontal top, straight side legs, two narrow upward V-notches framing the central downward point, and circular dot above.
    c.fillStyle=lightCol
    c.beginPath();c.arc(.90+dx,yTop-.29+dy,.25,0,tau);c.fill()
    c.beginPath()
    c.moveTo(.25+dx,yTop+dy);c.lineTo(1.55+dx,yTop+dy)
    c.lineTo(1.55+dx,yBot+dy);c.lineTo(1.22+dx,yBot+dy)
    c.lineTo(1.10+dx,yBot-.36+dy);c.lineTo(.90+dx,yBot-.03+dy)
    c.lineTo(.70+dx,yBot-.36+dy);c.lineTo(.58+dx,yBot+dy)
    c.lineTo(.25+dx,yBot+dy)
    c.closePath();c.fill()

    // Italic heavy TRIATHLON cleanly centered below IRONMAN (measured x=[-3.01,3.07], y=[8.30,9.02]).
    c.font='italic 800 .94px Arial,Helvetica,sans-serif'
    c.textAlign='center'
    c.save();c.translate(.03+dx,-8.66+dy);c.scale(1.16,1);c.fillText('TRIATHLON',0,0);c.restore()
   }
   c.save();c.globalAlpha=.18;drawLogo(-.14,.14,'#141618','#3a3e40');c.restore()
   drawLogo(0,0,'#1b1e21','#bfc4be')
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
  {name:'am',pen:.26,lines:[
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

const backEngraving=once(()=>engraving(26,26,c=>{
 c.strokeStyle='#000';c.fillStyle='#000'
 c.lineWidth=.14
 // Continuous stepped rounded outline matching T5H591_D.png (upper-left IRONMAN lobe + lower-right box), with zero overlapping text.
 c.beginPath()
 c.moveTo(-7.6,-5.8);c.lineTo(.2,-5.8)
 c.arcTo(2.2,-5.8,2.2,-3.8,2.0);c.lineTo(2.2,-2.0)
 c.arcTo(2.2,-.5,3.7,-.5,1.5);c.lineTo(7.8,-.5)
 c.arcTo(9.8,-.5,9.8,1.5,2.0);c.lineTo(9.8,3.2)
 c.arcTo(9.8,5.2,7.8,5.2,2.0);c.lineTo(1.4,5.2)
 c.arcTo(-.6,5.2,-.6,3.2,2.0);c.lineTo(-.6,2.2)
 c.arcTo(-.6,.6,-2.2,.6,1.6);c.lineTo(-7.6,.6)
 c.arcTo(-9.6,.6,-9.6,-1.4,2.0);c.lineTo(-9.6,-3.8)
 c.arcTo(-9.6,-5.8,-7.6,-5.8,2.0)
 c.closePath();c.stroke()
 // Inner rounded frame enclosing IRONMAN (matching T5H591_D.png).
 c.lineWidth=.11
 c.beginPath();c.roundRect(-9.1,-5.3,10.7,5.3,1.7);c.stroke()
 // IRONMAN with M-dot centered cleanly inside the inner frame.
 c.textAlign='center';c.textBaseline='middle'
 c.font='900 1.80px "Arial Black",Arial,sans-serif'
 c.save();c.translate(-3.75,-2.35);c.scale(.92,1);c.fillText('IRONMAN',0,0);c.restore()
 c.beginPath();c.arc(-2.72,-3.85,.34,0,tau);c.fill()
 // WATER RESISTANT 100 METERS cleanly to the right of the upper lobe.
 c.textAlign='left'
 c.font='600 1.05px Arial,Helvetica,sans-serif'
 c.fillText('WATER',3.1,-4.4)
 c.fillText('RESISTANT',3.1,-3.1)
 c.fillText('100 METERS',3.1,-1.8)
 // CR2025 BATTERY and STAINLESS STEEL BACK right-aligned strictly to the left of x=-1.4 (never crossing the outline!).
 c.textAlign='right'
 c.font='600 .96px Arial,Helvetica,sans-serif'
 c.fillText('CR2025 BATTERY',-1.4,2.1)
 c.fillText('STAINLESS',-1.4,3.5)
 c.fillText('STEEL BACK',-1.4,4.8)
 // www.timex.com cleanly below the right box.
 c.textAlign='center'
 c.font='italic 600 1.12px Arial,Helvetica,sans-serif'
 c.fillText('www.timex.com',4.5,6.4)
},0x5a5d62))

function buildBack(root:T.Object3D){
 const back=groupAt(root,0,0,1.45)
 back.rotation.y=pi
 // Flat-topped steel caseback plateau (circular sides cropped flat horizontally at 12 and 6 o'clock, matching T5H591_D.png).
 const plateauLoop=(rx:number,yClip:number,n=96):Pair[]=>{
  const pts:Pair[]=[]
  for(let k=0;k<n;k++){
   const a=k/n*tau,x=rx*sin(a),y=rx*cos(a)
   // Smoothly flatten |y| above yClip with a clean rounded transition and exact circular equator.
   const ay=abs(y)
   const flat=ay>yClip?yClip+(ay-yClip)*.12:ay
   pts.push([x,Math.sign(y)*flat])
  }
  return pts
 }
 const rings:{r:number;clip:number;z:number}[]=[
  {r:14.7,clip:13.0,z:0},
  {r:14.5,clip:12.8,z:.20},
  {r:13.9,clip:12.2,z:.60},
  {r:13.1,clip:11.4,z:1.15},
  {r:12.4,clip:10.7,z:1.36},
  {r:0,clip:0,z:1.38}
 ]
 const n=96
 const loops=rings.map(rg=>rg.r>0?plateauLoop(rg.r,rg.clip,n):Array.from({length:n},():Pair=>[0,0]))
 const backGeo=grid(n,rings.length-1,(u,v)=>{
  const i=Math.round(u*n)%n,j=Math.round(v*(rings.length-1))
  const [x,y]=loops[j][i]
  return [x,y,rings[j].z]
 })
 put(back,facing(backGeo,[0,0,1]),BRUSHED)
 const ears=new T.Shape(),ex=11.4,ey=16.8,er=2.8
 ears.moveTo(-ex+er,ey);ears.lineTo(ex-er,ey);ears.quadraticCurveTo(ex,ey,ex,ey-er)
 ears.lineTo(ex,-ey+er);ears.quadraticCurveTo(ex,-ey,ex-er,-ey)
 ears.lineTo(-ex+er,-ey);ears.quadraticCurveTo(-ex,-ey,-ex,-ey+er)
 ears.lineTo(-ex,ey-er);ears.quadraticCurveTo(-ex,ey,-ex+er,ey)
 put(back,new T.ExtrudeGeometry(ears,{depth:.35,bevelEnabled:true,bevelThickness:.08,bevelSize:.08,bevelSegments:2}),BRUSHED,0,0,-.15)
 const plate=put(back,new T.PlaneGeometry(22.5,22.5),backEngraving(),0,0,1.41)
 plate.rotation.z=pi
 plate.castShadow=false
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const screw=groupAt(back,sx*8.9,sy*15.1,.22)
  put(screw,polar([[1.2,0],[1.2,.18],[1.0,.28],[0,.3]],0,0,32),STEEL)
  for(const turn of [0,pi/2])put(screw,new T.PlaneGeometry(1.1,.22),MAT.darkVoid,0,0,.31).rotation.z=turn
 }
}

/* ---------- Molded Resin Strap & Silver Pin Buckle (T5H591_B/C/E.png) ---------- */

const HEAD_SCALE=18.08/18.66 // Scales the 18.08-px/mm measured coordinates to true published 38.0 mm case width (18.66 px/mm).
const HOLE_PITCH=6.6
const STRAP_WIDTHS:Pair[]=[[0,7.7],[1.6,7.7],[2.4,10.25],[6.5,9.9],[12,9.4],[20,8.95],[36,8.65],[60,8.55],[80,8.5]]

// Smooth rounded horseshoe pin buckle matching T5H591_B/C/E.png.
function ironmanBuckleShape(inner:number){
 const near=-5.0,outX=inner+2.65,farIn=5.8,farOut=9.0
 const s=new T.Shape()
 s.moveTo(-inner,near)
 s.lineTo(-outX,near)
 // Outer left side curving smoothly over a rounded horseshoe arch to outer right side.
 s.lineTo(-outX,1.6)
 s.bezierCurveTo(-outX,7.2,-outX*.52,farOut,0,farOut)
 s.bezierCurveTo(outX*.52,farOut,outX,7.2,outX,1.6)
 s.lineTo(outX,near)
 s.lineTo(inner,near)
 // Inner arch returning cleanly from right to left.
 s.lineTo(inner,1.8)
 s.bezierCurveTo(inner,4.9,inner*.48,farIn,0,farIn)
 s.bezierCurveTo(-inner*.48,farIn,-inner,4.9,-inner,1.8)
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
   bar:3.2,depth:2.3,prong:3.8,
   frame:{shape:ironmanBuckleShape,reach:7.4,sink:(y:number)=>.008*max(0,y)**2}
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
