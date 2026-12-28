import * as T from 'three'
import {calendarTex,figures} from '../calendar.ts'
import {buildLugs,traced} from '../case.ts'
import {engraving} from '../clasp.ts'
import type {Piece} from '../clasp.ts'
import {along,mask} from '../dial-print.ts'
import {coin,facets,facing,flutes,grid,groupAt,handAt,polar,put,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {seikoMark} from '../brands/seiko-diver.ts'
import {buildStrap} from '../strap.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI:pi,min,max,hypot,sqrt,atan,atan2,abs}=Math
const {lerp,smoothstep}=T.MathUtils
const {steel,steelHand}=MAT

// Seiko Presage Cocktail Time "Skydiving" (SRPB43 / SRPB43J1, Caliber 4R35B).
// Published 40.5 x 47.5 x 11.8 mm, 20 mm lugs.
// Plan and dial measured from Seiko's straight-on front PNG (14.11 px/mm) and 1968 px Seiko USA macro (23.51 px/mm);
// profile heights, cupcake crown, gold skeletonized rotor, and deployant clasp from Seiko USA's official _2/_3 PNGs.

const HALF_W=20.25,HALF_L=23.75,CROWN_Z=4.45
const DIAL=16.82
// Gently domed ice-blue pressed sunburst dial sitting beneath the tall proud box-shaped Hardlex crystal.
const DIAL_TOP=7.95,DIAL_DROP=.74,DIAL_BEND=2.3
const dome=(r:number)=>DIAL_TOP-DIAL_DROP*(min(r,DIAL)/DIAL)**DIAL_BEND
const slope=(r:number)=>DIAL_DROP*DIAL_BEND/DIAL*(min(r,DIAL)/DIAL)**(DIAL_BEND-1)

/** Seat a local frame tangent to the domed dial at radius `r` and clock hour `hour` (Y points outward). */
function seat(root:T.Object3D,r:number,hour:number){
 const t=hour*pi/6,turn=groupAt(root,r*sin(t),r*cos(t),dome(r),-t)
 const g=groupAt(turn)
 g.rotation.x=-atan(slope(r))
 return g
}

/* ---------- Materials ---------- */

// Blued metallic steel for the Cocktail Time needle seconds hand, hub collar & open diamond tail.
const bluedSteel=sharedStd({color:0x163c85,metalness:.68,roughness:.22,envMapIntensity:1.18})
// Gleaming rhodium-silver top face for applied faceted dagger tables and beveled date frame.
const rhodiumTop=sharedStd({color:0xe8edf2,metalness:.66,roughness:.14,envMapIntensity:1.32})
// Gold-plated brushed Presage 4R35B oscillating weight.
const goldRotor=metal('yellowGold','satin')

/* ---------- Case & Flared "Cupcake" Crown ---------- */

const BAR={y:20.65,z:2.85}
// Smoothly tapered dress-watch lugs narrowing gracefully to slender rounded tips.
const lugEdge=traced([
 [10,17.64],[12,16.42],[14,14.72],[16,13.95],[18,13.34],[20,12.76],
 [21.4,12.36],[22.4,12.02],[23.1,11.42],[23.5,10.68],[HALF_L,10.22]
])
const lugTop=traced([[0,6.32],[14,6.30],[16.8,6.18],[18.8,5.72],[20.6,4.82],[22.2,3.68],[HALF_L,2.62]])
const lugBottom=traced([[0,2.22],[14,2.26],[17.5,2.18],[20.2,1.82],[22.2,1.52],[HALF_L,1.42]])

function buildCase(root:T.Object3D){
 // Slim mirror-polished cylindrical midcase band (z = 2.25..6.35 mm, matching shopify_2.png so the crown overhangs above & below).
 const side:Pair[]=[
  [18.8,6.38],[19.98,6.36],[20.16,6.28],[HALF_W,6.12],
  [HALF_W,2.42],[20.16,2.28],[19.96,2.20],[18.6,2.15]
 ]
 const n=256
 const mid=grid(n,side.length-1,(u,v)=>{
  const [r,z]=side[Math.round(v*(side.length-1))],t=u*tau
  return [min(19.95,r*sin(t)),r*cos(t),z]
 })
 // Weld seam normals at u=0 / u=1 (12 o'clock) so the mirror-polished case band has no vertical crease.
 const nm=mid.attributes.normal
 for(let j=0;j<side.length;j++){
  const a=j*(n+1),b=a+n,x=nm.getX(a)+nm.getX(b),y=nm.getY(a)+nm.getY(b),z=nm.getZ(a)+nm.getZ(b),l=hypot(x,y,z)||1
  nm.setXYZ(a,x/l,y/l,z/l);nm.setXYZ(b,x/l,y/l,z/l)
 }
 put(root,facing(mid,[0,0,1]),steel)

 // Slender curved mirror-polished dress lugs with refined tips.
 buildLugs(root,{
  inner:10.05,length:HALF_L,clip:19.25,tip:.24,rake:.38,bevel:.14,fall:.18,belly:.02,
  edge:y=>y<10?sqrt(HALF_W**2-y*y)-.02:lugEdge(y),
  top:lugTop,bottom:lugBottom,face:steel,flank:steel,edgeFinish:steel
 })

 // Spring bars between the lugs.
 for(const sy of [-1,1])put(root,new T.CylinderGeometry(.62,.62,20.2,20).rotateZ(pi/2),steel,0,sy*BAR.y,BAR.z)

 // Narrow stepped mirror-polished bezel framing the tall box-shaped Hardlex crystal (rises to z = 8.24 mm, listed inside-out).
 put(root,polar([
  [17.56,7.80],[17.60,8.14],[17.72,8.24],[18.02,8.24],[18.48,8.14],
  [18.96,7.92],[19.40,7.58],[19.72,7.15],[19.88,6.76],[19.90,6.50],[19.82,6.34]
 ]),steel)

 buildCrown(root)
}

let crownSMat:T.Material|undefined
function buildCrown(root:T.Object3D){
 // Signature Presage flared "cupcake" crown (overhangs midcase top & bottom, 24 bold scalloped flutes, wide Presage 'S' in metallic relief).
 const crown=groupAt(root,19.95,0,CROWN_Z)
 crown.rotation.y=pi/2
 put(crown,polar([[1.62,-.2],[1.66,.52],[2.48,.98]]),steel)
 flutes(crown,24,[
  {valley:[2.48,.98],ridge:[2.48,.98]},
  {valley:[2.55,1.16],ridge:[2.80,1.20]},
  {valley:[2.84,3.26],ridge:[3.16,3.22]},
  {valley:[2.88,3.68],ridge:[3.12,3.62]},
  {valley:[2.76,3.92],ridge:[2.76,3.92]}
 ],steel)
 // Thicker gleaming rounded chrome lip framing the recessed circular medallion carrying the embossed Presage 'S'.
 put(crown,polar([
  [2.76,3.92],[2.68,4.12],[2.46,4.25],[2.14,4.25],[1.96,4.15],[1.90,4.02],[.01,4.02]
 ]),steel)
 crownSMat??=engraving(4.0,4.0,c=>{
  // Wide square-shouldered Presage 'S' in crisp metallic relief (soft dark recess shadow + bright satin chrome top).
  const sPath=new Path2D('M1.08 -.52C1.08 -.96 .74 -1.16 0 -1.16C-.78 -1.16 -1.12 -.92 -1.12 -.50C-1.12 -.12 -.78 .04 0 .06C.78 .08 1.12 .24 1.12 .60C1.12 1.00 .78 1.18 -.02 1.18C-.82 1.18 -1.14 .96 -1.14 .54')
  c.lineCap='butt';c.lineJoin='round'
  // Subtle recessed dark outline halo around the raised metallic 'S'
  c.strokeStyle='#5a6068';c.lineWidth=.58;c.stroke(sPath)
  // Raised bright brushed-silver face of the 'S'
  c.strokeStyle='#d4d8de';c.lineWidth=.36;c.stroke(sPath)
  // Top highlight gleam on horizontal shoulders
  c.strokeStyle='#edf0f4';c.lineWidth=.14;c.stroke(sPath)
 },0xbfc4ca)
 const cap=put(crown,new T.CircleGeometry(1.88,48),crownSMat,0,0,4.035)
 cap.castShadow=false
}

/* ---------- Exhibition Caseback (Caliber 4R35B with Gold Skeletonized Rotor & 6 Notches) ---------- */

const GLASS=12.1
let backMats:Record<'plate'|'rotorPrint'|'ring',T.Material>|undefined
const notchWall=sharedStd({color:0x2b2e33,metalness:.55,roughness:.40,envMapIntensity:.55})
const notchEdge=sharedStd({color:0x8a9096,metalness:.75,roughness:.30,envMapIntensity:.85})

function paintBack(){
 // Bright silver-rhodium Caliber 4R35B movement plate filling the entire exposed upper half (matching shopify_3.png!).
 const plate=sharedStd({roughness:.34,metalness:.66,envMapIntensity:.95,map:canvasTex(1024,1024,c=>{
  c.translate(512,512);c.scale(512/13.4,512/13.4)
  const disc=(x:number,y:number,r:number,col:string)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
  const screw=(x:number,y:number,r:number,ang:number)=>{
   disc(x,y,r+.12,'#50545a');disc(x,y,r,'#e2e6ea')
   c.save();c.translate(x,y);c.rotate(ang);c.fillStyle='#3a3e44';c.fillRect(-r*.84,-r*.16,r*1.68,r*.32);c.restore()
  }
  const jewel=(x:number,y:number,r:number)=>{
   disc(x,y,r*1.55,'#c8b074');disc(x,y,r,'#a81d48');disc(x-r*.22,y-r*.22,r*.35,'#f07aa0')
  }
  // Outer movement holder ring + deep recess floor.
  disc(0,0,13.4,'#cfd3d8');disc(0,0,11.9,'#6f7378')
  // Fine circular brushing on the silver-rhodium mainplate.
  c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=.16
  for(let r=2;r<11.6;r+=.42){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}

  // Note: Canvas -Y renders in the UPPER half of the exhibition window (above the gold rotor hanging at 6 o'clock!).
  // Upper-left balance wheel recess + gleaming brass/gold 4R35 balance wheel & hairspring + regulator arm.
  disc(-5.6,-4.4,3.85,'#44484e')
  c.strokeStyle='#cfb472';c.lineWidth=.58;c.beginPath();c.arc(-5.6,-4.4,3.15,0,tau);c.stroke()
  c.strokeStyle='#b49a5c';c.lineWidth=.28;c.beginPath();c.moveTo(-8.75,-4.4);c.lineTo(-2.45,-4.4);c.stroke()
  // Balance cock bridge arching over the balance wheel with ruby Diashock jewel!
  c.fillStyle='#d8dce0';c.strokeStyle='#5a5f66';c.lineWidth=.16
  const cock=new Path2D('M-11.2 -2.6Q-9.2 -5.8 -5.4 -5.4Q-4.1 -5.2 -4.0 -4.1Q-4.0 -3.0 -5.6 -3.0Q-8.2 -3.1 -10.8 -0.8Z')
  c.fill(cock);c.stroke(cock)
  jewel(-5.6,-4.4,.52)

  // Upper-right toothed steel ratchet wheel & crown wheel (clearly visible in shopify_3.png!).
  const gear=(gx:number,gy:number,r:number,teeth:number,col:string)=>{
   c.fillStyle=col
   for(let i=0;i<teeth;i++){c.save();c.translate(gx,gy);c.rotate(i*tau/teeth);c.fillRect(-.15,-r-.38,.30,.52);c.restore()}
   disc(gx,gy,r,col)
   c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=.18;c.beginPath();c.arc(gx,gy,r*.72,0,tau);c.stroke()
   disc(gx,gy,r*.34,'#52565c');screw(gx,gy,r*.28,.45)
  }
  gear(5.2,-4.6,3.85,54,'#c2c6cc')
  gear(1.4,-8.4,2.05,30,'#b6bac0')

  // Bright silver-rhodium main barrel & gear-train bridge spanning upper center & flanks (matching shopify_3.png!).
  c.fillStyle='#d4d8dc';c.strokeStyle='#5c6168';c.lineWidth=.16
  const train=new Path2D('M-9.8 1.5Q-9.5 -2.2 -6.2 -1.2L-2.2 -2.5Q-1.8 -7.8 .6 -10.8Q3.6 -11.6 6.8 -9.6Q3.2 -8.6 1.8 -4.8Q1.2 -2.0 3.4 -.4L9.8 .5Q9.2 4.8 5.2 8.2L-6.2 7.8Q-9.6 4.8 -9.8 1.5Z')
  c.fill(train);c.stroke(train)
  // Subtle linear Tokyo-stripe sheen across the silver bridge.
  c.save();c.clip(train)
  for(let sx=-12;sx<=12;sx+=1.2){
   c.fillStyle=sx%2.4===0?'rgba(255,255,255,.16)':'rgba(90,96,104,.08)'
   c.fillRect(sx,-12,.6,24)
  }
  c.restore()

  // Lower-half visible gears & rubies peeking through the 4 cutouts of the gold 4R35B rotor!
  gear(-5.0,5.0,2.7,36,'#b8bcc2')
  gear(4.8,5.2,2.5,32,'#c0c4ca')
  jewel(-1.6,-6.2,.44);jewel(0.2,-3.0,.40);jewel(-3.6,3.8,.42);jewel(3.2,4.2,.40)
  // Crisp slotted stainless screws across the upper bridge & plate.
  for(const [sx,sy,sr,sa] of [[-8.6,-2.4,.68,.6],[-2.4,-9.2,.68,-.4],[7.6,-7.2,.64,.9],[8.6,-1.6,.68,-.2],[2.6,-1.4,.62,.3],[-.6,-8.0,.58,1.1]])
   screw(sx,sy,sr,sa)
 })})
 // Crisp black engraving on the gold-plated 4R35B rotor matching Seiko's official SRPB43_3 photo.
 const rotorPrint=sharedStd({color:0x1f1d18,transparent:true,depthWrite:false,roughness:.50,alphaMap:mask(1024,2*GLASS,c=>{
  const lower=(text:string,from:number,to:number,r:number,font:string)=>{
   c.font=font;c.textAlign='center';c.textBaseline='middle'
   ;[...text].forEach((l,i)=>{
    c.save();c.rotate(-lerp(from,to,(i+.5)/text.length)*pi/180);c.fillText(l,0,r);c.restore()
   })
  }
  lower('SEIKO TIME CORP.',-68,68,4.05,'600 .70px Arial, Helvetica, sans-serif')
  seikoMark(c,0,6.85,5.9)
  const f='600 .78px Arial, Helvetica, sans-serif'
  lower('4R35B',-80,-60,9.35,f)
  lower('TWENTY-THREE JEWELS',-42,42,9.35,f)
  lower('JAPAN',60,78,9.35,f)
 })})
 // Transparent crisp dark laser engraving floating directly on the mirror-polished steel caseback ring!
 const ring=sharedStd({color:0x2b2f35,transparent:true,depthWrite:false,roughness:.52,alphaMap:mask(1024,32,c=>{
  const font='600 .98px Arial, Helvetica, sans-serif'
  along(c,'SEIKO',-14,14,13.45,'700 1.28px Georgia, serif')
  along(c,'WATER RESISTANT 5 BAR',32,110,13.45,font)
  along(c,'MADE IN JAPAN',130,192,13.45,font)
  along(c,'STAINLESS STEEL',212,280,13.45,font)
  along(c,'4R35-01T0',296,338,13.45,font)
 })})
 return {plate,rotorPrint,ring}
}

function buildBack(root:T.Object3D){
 // Mirror-polished screw-down exhibition caseback ring (listed inside-out from glass seat to outer case joint).
 put(root,polar([
  [GLASS+.05,1.45],[GLASS+.05,.12],[12.45,0],[14.65,0],[15.20,.10],
  [17.55,1.30],[18.45,1.92],[18.75,2.20]
 ]),steel)
 backMats??=paintBack()
 const back=groupAt(root,0,0,1.45)
 back.rotation.y=pi
 // Six crisp trapezoidal screw-down case-opener notches seated visibly on the outer sloped steel bevel!
 // At r = 16.38 mm, the cone runs from (15.20, local z=1.35) down to (17.55, local z=0.15), slope angle ~0.47 rad.
 const trap=new T.Shape(([[-1.08,-.52],[1.08,-.52],[.82,.52],[-.82,.52]] as Pair[]).map(p=>new T.Vector2(...p)))
 const trapGeo=new T.ExtrudeGeometry(trap,{depth:.16,bevelThickness:.04,bevelSize:.04,bevelSegments:1})
 for(let i=0;i<6;i++){
  const at=groupAt(back,0,0,0,(i+.5)*pi/3)
  const slot=groupAt(at,0,16.38,.78)
  slot.rotation.x=-.47
  put(slot,trapGeo,notchEdge,0,0,-.02)
  put(slot,new T.ShapeGeometry(trap),notchWall,0,0,.17)
  put(slot,new T.PlaneGeometry(1.65,.30),MAT.darkVoid,0,-.26,.185)
 }
 // Silver-rhodium Caliber 4R35B movement plate rotated so the detailed upper bridges, ratchet wheel & balance fill the exposed upper half!
 const plateMesh=put(back,new T.CircleGeometry(GLASS+.12,96),backMats.plate)
 plateMesh.rotation.z=pi

 // Iconic Presage gold-plated skeletonized 4R35B rotor with gracefully winged upper contour & 4 cutouts, hanging at 6 o'clock!
 const rotorGrp=groupAt(back,0,0,0,pi)
 const half=new T.Shape()
 half.absarc(0,0,10.75,pi*1.03,-pi*.03)
 half.quadraticCurveTo(7.4,-.55,4.62,.30)
 half.absarc(0,0,4.65,.06,pi-.06)
 half.quadraticCurveTo(-7.4,-.55,-10.75*cos(pi*.03),-10.75*sin(pi*.03))
 half.closePath()
 const cutArc=(a0:number,a1:number,r0:number,r1:number)=>{
  const h=new T.Path()
  const steps=12
  for(let i=0;i<=steps;i++){const a=lerp(a0,a1,i/steps);if(!i)h.moveTo(r0*cos(a),r0*sin(a));else h.lineTo(r0*cos(a),r0*sin(a))}
  for(let i=steps;i>=0;i--){const a=lerp(a0,a1,i/steps);h.lineTo(r1*cos(a),r1*sin(a))}
  h.closePath()
  return h
 }
 half.holes.push(
  cutArc(pi*1.06,pi*1.12,5.5,7.4),
  cutArc(pi*1.17,pi*1.36,5.3,7.7),
  cutArc(pi*1.64,pi*1.83,5.3,7.7),
  cutArc(pi*1.88,pi*1.94,5.5,7.4)
 )
 put(rotorGrp,new T.ExtrudeGeometry(half,{depth:.30,bevelThickness:.05,bevelSize:.05,bevelSegments:2,curveSegments:64}),goldRotor,0,0,.14)
 put(rotorGrp,new T.PlaneGeometry(2*GLASS,2*GLASS),backMats.rotorPrint,0,0,.51).castShadow=false
 // Machined silver-steel ball-bearing hub & recessed screw center (no dark eyeball!).
 coin(back,steel,2.10,.44,.14)
 coin(back,notchWall,1.65,.58,.02)
 coin(back,steel,1.52,.59,.07)
 coin(back,metal('steel','satin'),.92,.66,.04)

 // Clear Hardlex exhibition glass & transparent laser-engraved text floating over the mirror-polished steel caseback ring!
 put(back,new T.CircleGeometry(GLASS+.1,96),MAT.crystal,0,0,1.32).renderOrder=1
 const ringMesh=put(back,new T.PlaneGeometry(32,32),backMats.ring,0,0,1.465)
 ringMesh.rotation.z=pi
 ringMesh.castShadow=false
}

/* ---------- Ice-Blue Sunburst Dial, Applied Faceted Daggers & Date ---------- */

const DATE_WIN={x:10.90,w:3.32,h:2.48}

let dialAssets:{dial:T.Material;date:T.Material;wall:T.Material;rim:T.Material;mark:T.Material[]}|undefined
function finishes(){
 if(dialAssets)return dialAssets
 const SIZE=2048

 // 60-pleat pressed Cocktail Time ice-blue radial sunburst color map with crisp 360-groove metallic micro-striations!
 const map=canvasTex(SIZE,SIZE,c=>{
  const img=c.createImageData(SIZE,SIZE),d=img.data
  const half=SIZE/2,scale=DIAL/half
  for(let py=0;py<SIZE;py++){
   const y=(py-half)*scale
   for(let px=0;px<SIZE;px++){
    const x=(px-half)*scale
    const r=hypot(x,y)
    const ang=atan2(y,x)
    const inner=smoothstep(r,.45,1.75)
    // Real Cocktail Time pleats are crisp and high-contrast near the pinion, softening gracefully toward the outer dial while keeping crisp micro-striations.
    const outerSoft=lerp(1,.36,smoothstep(r,4.6,13.5))
    const pleatAmp=inner*outerSoft
    // 60 sharp radial pressed pleats (5 per 5-min sector) with sharp facet ridge + light/shadow slopes.
    const phase=((ang*60/tau)%1+1)%1
    const tri=1-2*abs(phase-.5)
    const sharp=tri**1.25
    const sideSlope=phase<.5?1:-1
    // Ultra-fine radial metallic micro-grooves etched across every pleat (clearly visible in dial_crops.png!).
    const micro=sin(ang*360)*.024*smoothstep(r,1.2,4.5)
    const sheen=cos(2*(ang+pi*.20))*.5+.5
    const edgeShade=1-.042*(min(r,DIAL)/DIAL)**2.4
    const val=(.925+.065*sheen+pleatAmp*(.138*(sharp-.48)+.056*sideSlope*cos(ang+pi*.25))+micro)*edgeShade
    // Bright luminous silvery ice-blue Cocktail Time "Skydiving" palette matching Seiko's official photos.
    const R=min(255,max(0,Math.round(234*val)))
    const G=min(255,max(0,Math.round(242*val)))
    const B=min(255,max(0,Math.round(252*val)))
    const i=(py*SIZE+px)*4
    d[i]=R;d[i+1]=G;d[i+2]=B;d[i+3]=255
   }
  }
  c.putImageData(img,0,0)

  // Paint crisp pure-black dial print directly on top of the sunburst texture.
  c.translate(half,half);c.scale(half/DIAL,half/DIAL)
  c.fillStyle=c.strokeStyle='#05070a'

  // Outer 300-tick 1/5-second minute track (r = 15.14..16.46), cleanly omitted around every hour dagger.
  for(let i=0;i<300;i++){
   const deg=i*1.2
   const mod30=min(deg%30,30-(deg%30))
   const isCardinal=(Math.round(deg/30)%3)===0
   if(mod30<(isCardinal?2.2:1.35))continue
   const fullMin=i%5===0
   const inMicro=(deg>=188&&deg<=206.5)||(deg>=155&&deg<=172.5)
   c.save();c.rotate(deg*pi/180)
   const w=fullMin?.164:.104
   const rIn=fullMin?(inMicro?15.50:15.14):15.70
   const rOut=16.46
   c.fillRect(-w/2,-rOut,w,rOut-rIn)
   c.restore()
  }

  // PRESAGE & AUTOMATIC — BOTH classic flared-serif capitals matching Seiko's dial_crops.png macro!
  // Measured on Seiko's front photo at 14.11 px/mm: PRESAGE yMid=+7.04, w=6.62 (wider lower-profile serif); AUTOMATIC yMid=+8.22, w=5.96 (refined serif).
  const drawTracked=(text:string,y:number,totalW:number,font:string,sx=1,strokeW=0)=>{
   c.save()
   c.font=font;c.textAlign='center';c.textBaseline='middle'
   const chars=[...text],ws=chars.map(ch=>c.measureText(ch).width*sx)
   const sum=ws.reduce((a,b)=>a+b,0)
   const extra=chars.length>1?(totalW-sum)/(chars.length-1):0
   let x=-totalW/2
   for(let i=0;i<chars.length;i++){
    c.save();c.translate(x+ws[i]/2,y);c.scale(sx,1)
    if(strokeW>0){c.lineWidth=strokeW;c.strokeText(chars[i],0,0)}
    c.fillText(chars[i],0,0);c.restore()
    x+=ws[i]+extra
   }
   c.restore()
  }
  drawTracked('PRESAGE',7.04,6.62,'700 1.24px Georgia, "Times New Roman", serif',1.14,.018)
  drawTracked('AUTOMATIC',8.22,5.96,'600 .96px Georgia, "Times New Roman", serif',1.02,.020)

  // 6 o'clock curved micro-print in crisp black just inside the minute track (read verbatim from Seiko's 1968 px macro!).
  const lower=(text:string,from:number,to:number,r:number,font:string)=>{
   c.font=font;c.textAlign='center';c.textBaseline='middle'
   ;[...text].forEach((l,i)=>{
    c.save()
    c.rotate((180-lerp(from,to,i/max(1,text.length-1)))*-pi/180)
    c.fillText(l,0,r)
    c.restore()
   })
  }
  lower('MADE IN JAPAN',205.5,189.0,15.02,'700 .58px Arial, Helvetica, sans-serif')
  lower('4R35-01N2 R 2',171.2,156.2,15.02,'700 .44px Arial, Helvetica, sans-serif')

  // Subtle dark contact shadow lip directly beneath the 3 o'clock gleaming chrome date frame.
  c.fillStyle='#1c222a'
  c.beginPath();c.roundRect(DATE_WIN.x-DATE_WIN.w/2-.39,-DATE_WIN.h/2-.39,DATE_WIN.w+.78,DATE_WIN.h+.78,.32);c.fill()
  // Cut out the 3 o'clock date aperture cleanly so the recessed white date wheel shows through.
  c.clearRect(DATE_WIN.x-DATE_WIN.w/2,-DATE_WIN.h/2,DATE_WIN.w,DATE_WIN.h)
 })

 // Full-res 2048x2048 matching radial pleat + 360-groove micro-striation bump map!
 const bump=canvasTex(SIZE,SIZE,c=>{
  const img=c.createImageData(SIZE,SIZE),d=img.data
  const half=SIZE/2,scale=DIAL/half
  for(let py=0;py<SIZE;py++){
   const y=(py-half)*scale
   for(let px=0;px<SIZE;px++){
    const x=(px-half)*scale
    const r=hypot(x,y),ang=atan2(y,x)
    const inner=smoothstep(r,.45,1.75)
    const outerSoft=lerp(1,.36,smoothstep(r,4.6,13.5))
    const phase=((ang*60/tau)%1+1)%1
    const tri=1-2*abs(phase-.5)
    const micro=sin(ang*360)*smoothstep(r,1.2,4.5)
    const v=Math.round(128+inner*(outerSoft*92*(tri-.5)+22*micro))
    const i=(py*SIZE+px)*4
    d[i]=d[i+1]=d[i+2]=v;d[i+3]=255
   }
  }
  c.putImageData(img,0,0)
 })
 bump.colorSpace=T.NoColorSpace

 // Date wheel showing Seiko's signature wide bold black 4R35 '6' on crisp satin white.
 const dateTex=calendarTex(512,384,{date:6},(c,roll)=>{
  c.fillStyle='#f4f6f8';c.fillRect(0,0,512,384)
  c.translate(256,192);c.scale(148,144)
  c.strokeStyle='#0d0f12';c.lineWidth=.29;c.lineCap='butt'
  roll('date',[-1.73,-1.34,3.46,2.68],(value,posed)=>posed?c.stroke(new Path2D('M.84 -.48C.58 -.60 .28 -.65 -.02 -.65C-.64 -.65 -1.00 -.26 -1.00 .18C-1.00 .66 -.56 .88 .04 .88C.70 .88 1.04 .66 1.04 .32C1.04 -.02 .68 -.16 .04 -.16C-.46 -.16 -.90 .04 -.98 .28')):figures(c,value,{x:.02,y:.115,height:1.82,pen:.29,one:2.3,two:2.85,gap:.22}))
 })

 // Refractive rim gradient visible through the steep outer wall of the box Hardlex crystal.
 const rimTex=canvasTex(16,256,c=>{
  const g=c.createLinearGradient(0,256,0,0)
  for(const [at,col] of [[0,'#c6d4e2'],[.24,'#dbe6f0'],[.46,'#aebbc9'],[.68,'#cfd9e4'],[.88,'#909ba8'],[1,'#616a74']] as const)g.addColorStop(at,col)
  c.fillStyle=g;c.fillRect(0,0,16,256)
 })

 // Applied 3D polished silver SEIKO wordmark: crisp dark shadow bevel skirt + stepped gleaming chrome walls + mirror-silver top face!
 const mark=[
  {col:0x222830,m:.55,r:.30,e:.60,w:8.18},
  {col:0x66707c,m:.82,r:.20,e:1.05,w:8.08},
  {col:0xc4ccd6,m:.82,r:.15,e:1.28,w:7.98},
  {col:0xecf0f5,m:.62,r:.12,e:1.35,w:7.90}
 ].map(({col,m,r,e,w})=>sharedStd({
  color:col,metalness:m,roughness:r,envMapIntensity:e,
  transparent:true,depthWrite:false,
  alphaMap:mask(1024,9.2,c=>{c.scale(1.03,.96);seikoMark(c,0,0,w)})
 }))

 return dialAssets={
  dial:sharedStd({map,bumpMap:bump,bumpScale:.52,alphaTest:.5,roughness:.26,metalness:.10,envMapIntensity:.82}),
  date:sharedStd({map:dateTex,roughness:.6,metalness:0,envMapIntensity:.3}),
  wall:sharedStd({color:0xc8d3de,roughness:.5,metalness:.2,envMapIntensity:.5,side:T.DoubleSide}),
  rim:sharedStd({map:rimTex,roughness:.28,metalness:.08,envMapIntensity:.72,side:T.DoubleSide}),
  mark
 }
}

/**
 * 5-facet crystal-cut Cocktail Time dagger marker, seated in local dial-tangent space (Y outward toward bezel).
 * Gleaming rhodium-silver flat top table flanked by mirror-polished angled side bevels catching crisp contrast.
 */
function dagger(parent:T.Object3D,yIn:number,yShoulder:number,yOut:number,wBase:number,wTop:number,h:number){
 const topF:Point[][]=[],sideF:Point[][]=[]
 const bIn:Point=[0,yIn,-.02],bOut:Point=[0,yOut,-.02]
 const bL:Point=[-wBase/2,yShoulder,-.02],bR:Point=[wBase/2,yShoulder,-.02]
 const tInL:Point=[-wTop*.24,yIn+.42,h*.70],tInR:Point=[wTop*.24,yIn+.42,h*.70]
 const tShL:Point=[-wTop/2,yShoulder,h],tShR:Point=[wTop/2,yShoulder,h]
 const tOut:Point=[0,yOut-.34,h*.84]
 // Bright gleaming rhodium-silver flat top table + nose triangle.
 topF.push([tInL,tInR,tShR,tShL],[tShL,tShR,tOut])
 // Mirror-polished diamond-cut beveled flanks.
 sideF.push([bIn,tInL,tShL,bL],[bL,tShL,tOut,bOut])
 sideF.push([bIn,bR,tShR,tInR],[bR,bOut,tOut,tShR])
 sideF.push([bIn,tInR,tInL])
 facets(parent,topF,rhodiumTop)
 facets(parent,sideF,steel)
}

/** Beveled arrow marker at 3 o'clock seated right outside the date frame (~0.45 mm clearance, matching dial_crops.png!). */
function shortMarker3(parent:T.Object3D){
 const yIn=-1.52,ySh=.62,yOut=1.50,wB=1.24,wT=.52,h=.44
 const topF:Point[][]=[],sideF:Point[][]=[]
 const bIL:Point=[-wB*.34,yIn,-.02],bIR:Point=[wB*.34,yIn,-.02]
 const bSL:Point=[-wB/2,ySh,-.02],bSR:Point=[wB/2,ySh,-.02],bO:Point=[0,yOut,-.02]
 const tIL:Point=[-wT*.42,yIn+.16,h*.95],tIR:Point=[wT*.42,yIn+.16,h*.95]
 const tSL:Point=[-wT/2,ySh,h],tSR:Point=[wT/2,ySh,h],tO:Point=[0,yOut-.30,h*.84]
 topF.push([tIL,tIR,tSR,tSL],[tSL,tSR,tO])
 sideF.push([bIL,tIL,tSL,bSL],[bSL,tSL,tO,bO])
 sideF.push([bIR,bSR,tSR,tIR],[bSR,bO,tO,tSR])
 sideF.push([bIL,bIR,tIR,tIL])
 facets(parent,topF,rhodiumTop)
 facets(parent,sideF,steel)
}

function buildDial(root:T.Object3D){
 const {dial,date,wall,rim,mark}=finishes(),n=64
 const plate=polar([...Array(n+1)].map((_,i):Pair=>{const r=max(.001,DIAL*i/n);return [r,dome(r)]}))
 const {position:p,uv}=plate.attributes
 for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/(2*DIAL),.5+p.getY(i)/(2*DIAL))
 put(root,plate,dial).castShadow=false
 // Outer refractive crystal wall seat between dial edge and bezel.
 put(root,polar([[DIAL-.02,dome(DIAL)],[17.12,7.38],[17.44,7.78],[17.58,8.14]]),rim).castShadow=false

 // Recessed 3 o'clock date window + gleaming bright rhodium-chrome beveled 3D frame!
 const {x,w,h}=DATE_WIN,deep=.46,high=(px:number,py:number)=>dome(hypot(px,py))
 for(const [a,b] of [[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]]])
  put(root,facing(grid(6,1,(u,v)=>{
   const px=x+lerp(a[0],b[0],u)*(w/2+.02),py=lerp(a[1],b[1],u)*(h/2+.02)
   return [px,py,high(px,py)-v*deep]
  }),[-(a[0]+b[0]),-(a[1]+b[1]),0]),wall).castShadow=false
 const disc=put(root,new T.PlaneGeometry(w+.14,h+.14),date,x,0,dome(x)-deep+.03)
 disc.rotation.y=atan(slope(x))

 // Gleaming 3D beveled bright chrome date frame seated on the dial slope at 3 o'clock.
 const frameGrp=seat(root,x,3)
 const fo=new T.Shape(),fw=w/2+.36,fh=h/2+.36,fr=.32
 fo.moveTo(-fh+fr,-fw);fo.lineTo(fh-fr,-fw);fo.quadraticCurveTo(fh,-fw,fh,-fw+fr)
 fo.lineTo(fh,fw-fr);fo.quadraticCurveTo(fh,fw,fh-fr,fw)
 fo.lineTo(-fh+fr,fw);fo.quadraticCurveTo(-fh,fw,-fh,fw-fr)
 fo.lineTo(-fh,-fw+fr);fo.quadraticCurveTo(-fh,-fw,-fh+fr,-fw)
 const fi=new T.Path(),iw=w/2-.04,ih=h/2-.04
 fi.moveTo(-ih,-iw);fi.lineTo(ih,-iw);fi.lineTo(ih,iw);fi.lineTo(-ih,iw);fi.closePath()
 fo.holes.push(fi)
 put(frameGrp,new T.ExtrudeGeometry(fo,{depth:.24,bevelThickness:.09,bevelSize:.08,bevelOffset:-.05,bevelSegments:3}),rhodiumTop,0,0,-.04)

 // Applied 3D polished silver SEIKO wordmark seated on the dome at y = +6.94 mm.
 const seikoGrp=seat(root,6.94,0)
 mark.forEach((m,i)=>{
  const pl=put(seikoGrp,new T.PlaneGeometry(9.2,9.2),m,0,0,.03+i*.05)
  pl.castShadow=false
 })

 // 12 applied faceted Cocktail Time markers seated along the dome.
 for(let hour=0;hour<12;hour++){
  if(hour===3){
   // Sits at r = 13.38..16.40 mm (clean ~0.46 mm gap outside the date frame right edge at 12.92 mm!).
   shortMarker3(seat(root,14.90,3))
  }else if(hour%3===0){
   // Bold cardinal daggers at 12, 6, and 9 o'clock (r = 10.42..16.44, centered at r=13.42).
   dagger(seat(root,13.42,hour),-3.00,1.62,3.02,1.52,.60,.44)
  }else{
   // Slender faceted daggers at 1, 2, 4, 5, 7, 8, 10, 11 o'clock (r = 10.90..16.42, centered at r=13.62).
   dagger(seat(root,13.62,hour),-2.72,1.62,2.80,.80,.28,.40)
  }
 }
}

/* ---------- Faceted Dauphine Hands & Metallic Blue Diamond-Tail Seconds Hand ---------- */

function buildHands(root:T.Object3D){
 // Razor-sharp ridged polished steel Dauphine hour & minute hands with compact hubs tucked neatly under the blued seconds collar.
 for(const [name,angle,length,w,tail,z,hub,bend] of [
  ['hour',58.2,10.35,.87,2.30,8.62,.62,0],
  ['minute',-54.6,15.10,.71,2.40,9.02,.58,.24]
 ] as const){
  const hand=handAt(root,name,z,angle*pi/180),f:Point[][]=[]
  for(const s of [-1,1]){
   const at=(x:number,y:number,h=.06):Point=>[s*x,y,h]
   const shoulder=at(w,.38),mid=at(w*.34,length*.68),tip=at(.06,length,.04-bend)
   const end=at(0,-tail,.05),ridge=at(0,.38,.24),midRidge=at(0,length*.68,.18),nose=at(0,length,.07-bend)
   f.push([shoulder,mid,midRidge,ridge],[mid,tip,nose,midRidge],[end,shoulder,ridge])
   for(const [a,b] of [[end,shoulder],[shoulder,mid],[mid,tip],[tip,nose]])
    f.push([a,b,[b[0],b[1],b[2]-.08],[a[0],a[1],a[2]-.08]])
   f.push([at(0,-tail,-.03),at(w,.38,-.03),at(w*.34,length*.68,-.03),at(.06,length,-.03-bend),at(0,length,-.03-bend)])
  }
  facets(hand,f,steelHand)
  put(hand,polar([[hub,-.04],[hub,.14],[hub-.06,.20],[.01,.20]],0,0,64),steelHand)
 }

 // Metallic cobalt-blue slender needle seconds hand with open pierced diamond counterbalance & compact blued steel collar!
 const seconds=handAt(root,'seconds',9.40,-252*pi/180)
 const needle=new T.Shape(([
  [-.045,15.62],[-.075,.55],[-.11,-.65],[-.13,-3.20],
  [.13,-3.20],[.11,-.65],[.075,.55],[.045,15.62]
 ] as Pair[]).map(p=>new T.Vector2(...p)))
 put(seconds,new T.ExtrudeGeometry(needle,{depth:.055,bevelThickness:.014,bevelSize:.014,bevelOffset:-.014,bevelSegments:1}),bluedSteel)
 // Open pierced diamond counterbalance tail (y = -3.05 to -5.48, width 1.14 mm with hollow diamond window).
 const dia=new T.Shape(([
  [0,-3.05],[.57,-4.26],[0,-5.48],[-.57,-4.26]
 ] as Pair[]).map(p=>new T.Vector2(...p)))
 const diaHole=new T.Path(([
  [0,-3.50],[.29,-4.26],[0,-5.02],[-.29,-4.26]
 ] as Pair[]).map(p=>new T.Vector2(...p)))
 dia.holes.push(diaHole)
 put(seconds,new T.ExtrudeGeometry(dia,{depth:.06,bevelThickness:.015,bevelSize:.015,bevelOffset:-.015,bevelSegments:1}),bluedSteel)
 // Compact domed metallic blued-steel seconds collar completely hiding the lower hubs, topped by a tiny gleaming silver pinhole!
 put(seconds,polar([[.76,-.06],[.76,.13],[.66,.21],[.26,.21],[.01,.21]],0,0,64),bluedSteel)
 put(seconds,polar([[.24,.20],[.22,.27],[.01,.28]],0,0,48),rhodiumTop)
 coin(root,steel,.52,dome(0)-.04,.58)
 coin(root,steel,.30,dome(0),1.42)
}

/* ---------- Tall Proud Box-Shaped Domed Hardlex Crystal (Rises 3.56 mm above Bezel to 11.80 mm) ---------- */

const CRYSTAL:Pair[]=[
 [17.58,8.05],[17.54,8.95],[17.40,9.85],[17.02,10.52],[16.32,11.02],
 [15.18,11.35],[13.30,11.56],[10.40,11.70],[6.8,11.77],[3.0,11.795],[.001,11.80]
]

/* ---------- High-Gloss Patent Black Calfskin with Tight Dark Royal-Blue Stitching & Seiko Deployant Clasp ---------- */

let strapMats:{leather:T.Material;loop:T.Material;lining:T.Material}|undefined
function strapFinishes(){
 if(strapMats)return strapMats
 const w=512,h=512
 // High-gloss glazed black patent calfskin with tight, refined dark royal-blue recessed saddle stitching.
 const map=canvasTex(w,h,c=>{
  c.fillStyle='#090b0f';c.fillRect(0,0,w,h)
  let seed=4343
  const rand=()=>(seed=seed*16807%2147483647)/2147483647
  for(let i=0;i<500;i++){
   const v=8+Math.round(rand()*7)
   c.fillStyle=`rgba(${v},${v+2},${v+4},.22)`
   c.fillRect(rand()*w,rand()*h,6+rand()*18,4+rand()*12)
  }
  // Tight recessed dark royal-blue edge saddle stitching matching shopify_2 / shopify_3.
  for(const sx of [38,w-38]){
   c.fillStyle='rgba(3,4,6,.90)';c.fillRect(sx-3.8,0,7.6,h)
   c.fillStyle='#1c3474'
   for(let y=5;y<h;y+=24){
    c.beginPath();c.roundRect(sx-2.3,y,4.6,15,2.2);c.fill()
   }
  }
 })
 const bump=canvasTex(w,h,c=>{
  const img=c.createImageData(w,h),d=img.data
  let seed=4319
  for(let i=0;i<w*h;i++){
   const v=125+Math.round((seed=seed*16807%2147483647)/2147483647*8)
   d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255
  }
  c.putImageData(img,0,0)
  for(const sx of [38,w-38]){
   c.fillStyle='#363636';c.fillRect(sx-3.8,0,7.6,h)
   c.fillStyle='#e2e2e2'
   for(let y=5;y<h;y+=24){c.beginPath();c.roundRect(sx-2.3,y,4.6,15,2.2);c.fill()}
  }
 })
 map.wrapT=bump.wrapT=T.RepeatWrapping
 map.repeat.set(1,3.2);bump.repeat.set(1,3.2)
 bump.colorSpace=T.NoColorSpace

 const liningTex=canvasTex(256,256,c=>{
  c.fillStyle='#1b1c1f';c.fillRect(0,0,256,256)
  for(const sx of [20,236]){
   c.fillStyle='#121315';c.fillRect(sx-2,0,4,256)
   c.fillStyle='#2a2c31'
   for(let y=5;y<256;y+=22){c.beginPath();c.roundRect(sx-1.4,y,2.8,14,1.3);c.fill()}
  }
 })
 liningTex.wrapT=T.RepeatWrapping
 return strapMats={
  leather:sharedStd({map,bumpMap:bump,bumpScale:.48,roughness:.11,metalness:.06,envMapIntensity:1.25,side:T.DoubleSide}),
  // Plain high-gloss black patent leather keepers — zero stitching (matching shopify_2 / shopify_3!).
  loop:sharedStd({color:0x0a0c10,roughness:.12,metalness:.06,envMapIntensity:1.22}),
  lining:sharedStd({map:liningTex,roughness:.76,metalness:0,envMapIntensity:.24,side:T.DoubleSide})
 }
}

const BAR_AT=11.15
let claspStamp:T.Material|undefined
/** Seiko's Presage single-fold push-button deployant buckle: sleek curved polished U-arms climbing to a slim beveled satin SEIKO crossbar. */
function seikoDeployantBow(cover:Piece,inner:number,base:number){
 const out=inner+.88,climb=(s:number)=>-1.85*(1-smoothstep(s,-5,8.0)),satin=metal('steel','satinAcross')
 // Sleek curved polished side arms tapering gracefully from hinge pin to crossbar.
 for(const side of [-1,1])cover.tile({x:side<0?[-out,-inner]:[inner,out],s:[-5,9.45],top:base+1.28,low:base-.35,face:steel,bevel:.26,rise:climb})
 for(const side of [-1,1])put(cover.mount(-5,base-1.35,side*(inner+out)/2),new T.CylinderGeometry(1.12,1.12,out-inner,40).rotateZ(pi/2),steel)
 // Slim softly beveled satin-brushed crossbar matching shopify_3.png (3.7 mm wide instead of chunky 4.65 mm).
 cover.tile({x:[-out,out],s:[9.30,13.00],top:base+1.28,low:base+.04,face:satin,edge:steel,bevel:.26})
 for(const side of [-1,1])cover.tile({x:side<0?[-out,-inner]:[inner,out],s:[9.30,13.00],top:base+1.06,low:base-.35,face:steel,bevel:.24})
 // Refined smaller engraved SEIKO wordmark reading right-side up on the brushed deployant crossbar.
 claspStamp??=engraving(11.5,2.4,c=>{c.fillStyle=c.strokeStyle='#888c92';c.scale(1,1.02);seikoMark(c,0,0,8.8)},0xd4d7da)
 cover.decal(claspStamp,11.5,2.4,BAR_AT,base+1.285)
}

export function presage(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildBack(root)
 buildDial(root)
 buildHands(root)
 put(root,polar(CRYSTAL),MAT.crystal).renderOrder=1
 const {leather,loop,lining}=strapFinishes()
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,BAR.y,BAR.z,1.45)),
  width:20.0,buckleWidth:18,thick:2.85,padding:.75,rolled:true,
  material:leather,lining,
  loops:[15.5,22.5],
  holes:{pitch:6.5,from:-BAR_AT,before:4,after:2,shape:()=>new T.CircleGeometry(.8,24)},
  buckle:{metal:steel,bow:()=>0,bar:4.0,depth:1.4,loop,bent:{at:BAR_AT,build:seikoDeployantBow}},
  deployant:{metal:steel,matt:metal('steel','frosted'),folds:1,length:40,buttons:true,housing:9.4}
 }))
 return root
}

export const models:Models={
 'seiko-presage-srpb43':presage
}
