import * as T from 'three'
import {buildBracelet} from '../../bracelet.ts'
import {windowTex} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving,foldOver,type ClaspStyle} from '../../clasp.ts'
import {along} from '../../dial-print.ts'
import {around,discRecess,engravedInsert,pathRecess,plainRecess} from '../../engraving.ts'
import {box,coin,flutedCrown,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau,type Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {DEPTH_FIGURES,MINUTE_FIGURES} from '../../print/doxa-sub-300-bezel-print.ts'
import {AUTO,DOXA,MADE,PROF,SUB,SWISS} from '../../print/doxa-sub-300-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {PI:pi,abs}=Math
const {steel,steelSatin:satin,creamLume:lume,darkVoid:dark,crystal}=MAT
const radial=metal('steel','radial')
const turned=metal('steel','turned')

// DOXA SUB 300 Professional (ref. 821.10.351.10), 42.5 x 45.0 x 13.4 mm.
const DIAL_Z=8.95
const ORANGE='#ff5c04'
const INK='#07080a'

const handMat=sharedStd({color:0x0d0e11,roughness:.40,metalness:.12,envMapIntensity:.42})

// Outer 12h orange bezel pip: vivid orange in daylight, warm yellow-green glow at night.
const orangePipMat=once(()=>{
 const m=sharedStd({color:0xff5e06,emissive:0x2a0c00,emissiveIntensity:.15,roughness:.36,metalness:.04,envMapIntensity:.28})
 const dayC=new T.Color(0xff5e06),nightC=new T.Color(0xd2ea72)
 const dayE=new T.Color(0x2a0c00),nightE=new T.Color(0x8cd62c)
 m.userData.sync=()=>{
  const p=T.MathUtils.clamp((lume.emissiveIntensity-1)/1.65,0,1)
  m.color.lerpColors(dayC,nightC,p)
  m.emissive.lerpColors(dayE,nightE,p)
  m.emissiveIntensity=.15+p*1.45
 }
 return m
})

// Curled head, forked tail and dot from the bracelet clasp.
function drawDoxaFish(c:CanvasRenderingContext2D,scale:number){
 c.save();c.scale(scale,scale)
 c.fill(new Path2D('M-2 .78 Q-1.55 -.25 -.13 -.99 C-.35 .22 -.98 .97 -1.44 .65 C-1.78 .37 -1.31 -.02 -1.14 .36 C-.84 .12 -.16 -.69 .21 -.54 Q.66 -.39 1.19 .05 L2 -.71 L1.74 .89 L1.15 .22 Q-.59 1.46 -2 .78Z'))
 c.globalCompositeOperation='destination-out'
 c.beginPath();c.arc(-1.26,.42,.25,0,tau);c.fill()
 c.strokeStyle='#000';c.lineWidth=.11
 c.beginPath();c.moveTo(-1.25,.65);c.quadraticCurveTo(-.6,.91,.09,-.72);c.stroke()
 c.globalCompositeOperation='source-over'
 c.beginPath();c.arc(.28,-1.16,.34,0,tau);c.fill()
 c.restore()
}

// The depth scale's ring is smooth and near white in every light, which a mirror metal isn't from above.
const bright=once(()=>sharedStd({color:0xf1f3f4,metalness:.32,roughness:.28,envMapIntensity:1.7}))

// Outer bezel no-decompression depth scale (meters) at measured CW angles from 12h.
const DEPTHS:[number,string][]=[
 [28.25,'60'],[38.5,'55'],[48,'50'],[60,'45'],
 [89.75,'40'],[107.5,'35'],[150.25,'30'],[204.35,'25'],[300.85,'20']
]

// Lacquer lying in the recesses of the steel bezel.
const blackPaint=once(()=>sharedStd({color:0x07080a,roughness:.22,metalness:.05,envMapIntensity:.35}))
const orangePaint=once(()=>sharedStd({color:0xff5e06,roughness:.22,metalness:.04,envMapIntensity:.4,emissive:0x3a1200,emissiveIntensity:.2}))

// A figure or number of one scale, its head pointing outward. `widths` spaces the figures by their own width.
function bezelNumber(glyphs:string[],txt:string,radius:number,deg:number,widths:(d:string)=>number,gap:number){
 const total=[...txt].reduce((sum,d)=>sum+widths(d),gap*(txt.length-1))
 let left=-total/2
 return [...txt].flatMap(d=>{
  const x=left+widths(d)/2
  left+=widths(d)+gap
  return pathRecess(glyphs[Number(d)],1,x)
 }).map(m=>around(m,radius,deg*pi/180,true))
}
// A minute tick with rounded ends.
function tick(w:number,from:number,to:number,deg:number){
 const h=w/2,end=(y:number,a0:number)=>[0,1,2,3,4].map((i):Pair=>[h*Math.cos(a0+i*pi/4),y+h*Math.sin(a0+i*pi/4)])
 const mid=(from+to)/2,half=(to-from)/2-h
 return around(plainRecess([...end(half,0),...end(-half,pi)]),mid,deg*pi/180,true)
}
function minuteScale(){
 const cuts=[around(discRecess(.76),15.02,0,true)]
 for(let m=1;m<60;m++){
  // The figure 1 is a plain bar.
  if(m%5===0)cuts.push(...bezelNumber(MINUTE_FIGURES,String(m),15.06,m*6,d=>d==='1'?.16:1,.42))
  else cuts.push(tick(.20,14.36,15.82,m*6))
 }
 return cuts
}
const depthScale=()=>[
 around(discRecess(.88),17.55,0,true),
 ...DEPTHS.flatMap(([deg,txt])=>bezelNumber(DEPTH_FIGURES,txt,17.50,deg,()=>.92,.36))
]

const dialMat=once(()=>sharedStd({
 roughness:.82,metalness:0,envMapIntensity:.08,
 map:dialCanvas(2048,13.85,c=>{
  c.fillStyle=ORANGE;c.fillRect(-14.5,-14.5,29,29)
  // Subtle matte dial grain (seeded, never Math.random).
  const rand=seeded(82110)
  for(let i=0;i<2400;i++){
   const x=(rand()*2-1)*13.6,y=(rand()*2-1)*13.6
   c.fillStyle=rand()>.5?'rgba(255,175,80,.035)':'rgba(180,55,0,.03)'
   c.fillRect(x,y,.22,.22)
  }
  // Subtle optical refraction rim inside the box crystal wall.
  c.strokeStyle='rgba(255,220,170,.35)';c.lineWidth=.20
  c.beginPath();c.arc(0,0,12.62,0,tau);c.stroke()
  // Classic DOXA broken target crosshair (open center circle, 4 cardinal ticks only).
  c.fillStyle=INK
  c.fillRect(-9.34,-.08,3.14,.16)
  c.fillRect(5.55,-.08,2.50,.16)
  c.fillRect(-.08,-9.34,.16,3.79)
  c.fillRect(-.08,6.00,.16,3.34)
  // Minute track ticks (measured r = 10.40..11.96, skipping 5-min markers and 14/16 behind date).
  for(let i=0;i<60;i++){
   if(i%5===0||i===14||i===16)continue
   c.save();c.rotate(i*tau/60)
   c.fillRect(-.062,-11.96,.124,1.56)
   c.restore()
  }
  // Painted black rectangular backing for hour markers (measured r = 9.34..11.90 / 9.75..11.90).
  for(let i=0;i<12;i++){
   if(i===3)continue
   c.save();c.rotate(i*tau/12)
   const major=i%3===0
   const w=major?2.44:1.68,len=major?2.56:2.15
   const gap=major?.49:.41
   c.fillRect(-w/2,-11.90,w/2-gap,len)
   c.fillRect(gap,-11.90,w/2-gap,len)
   c.restore()
  }
  // Compressed reflection of the track in the vertical wall of the box crystal.
  c.save()
  c.globalAlpha=.58
  c.strokeStyle='#fff9ef';c.lineWidth=.13
  c.beginPath();c.arc(0,0,12.94,0,tau);c.stroke()
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*tau/60)
   if(i===15){c.restore();continue}
   const w=i%5?.13:i%15?1.87:2.68
   c.fillStyle=INK;c.fillRect(-w/2,-13.76,w,.72)
   if(i%5===0){
    c.fillStyle='#fff2ce';c.fillRect(-.4,-13.76,.8,.72)
   }
   c.restore()
  }
  c.restore()
  // Traced dial lettering (offset +0.27 mm to match true pinion y=961 vs initial trace y=967).
  c.save();c.translate(0,.272)
  c.fillStyle=INK;c.strokeStyle=INK;c.lineWidth=.03
  for(const path of [DOXA,AUTO,SUB,PROF,SWISS,MADE]){
   const p=new Path2D(path);c.fill(p,'evenodd');c.stroke(p)
  }
  c.restore()
  // Thin black outline frame around 3 o'clock date window, showing orange dial margin inside.
  c.strokeStyle=INK;c.lineWidth=.26
  c.strokeRect(8.08,-1.68,3.62,3.36)
  // Black surround for the 3 o'clock lume dot on the left border of the date frame.
  c.fillStyle=INK
  c.beginPath();c.arc(8.12,0,.46,0,tau);c.fill()
 })
}))

const dateMat=once(()=>sharedStd({
 roughness:.56,
 map:windowTex(2.58,2.16,{date:16},(c,roll)=>{
  c.fillStyle='#f8f8f6';c.fillRect(-2,-2,4,4)
  c.font='500 1.90px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#0d0e11'
  roll('date',[-1.29,-1.08,2.58,2.16],v=>c.fillText(String(v),0,.08,2.18))
 })
}))

// Solid filled orange DOXA fish on crown cap (non-transparent alpha cutout, never glass).
const crownFish=once(()=>sharedStd({
 alphaTest:.35,polygonOffset:true,polygonOffsetFactor:-2,
 roughness:.36,metalness:.04,envMapIntensity:.32,
 map:dialCanvas(512,2.4,c=>{
  c.fillStyle='#ff5e06'
  drawDoxaFish(c,.92)
 })
}))

const backEngraving=once(()=>engraving(29,29,c=>{
 c.fillStyle='#4b4e53';c.strokeStyle='#4b4e53'
 c.scale(.84,.84)
 along(c,'CERTIFIED CHRONOMETER',-52,52,11.6,'600 1.04px Arial')
 along(c,'•  821.10  •  SWISS MADE  •',64,152,11.6,'600 1.04px Arial')
 along(c,'300M / 30 ATM  •',164,218,11.6,'600 1.04px Arial')
 along(c,'SUB 300  •  STEEL BEZEL',225,301,11.6,'600 1.04px Arial')
 // Concentric medallion rings.
 c.lineWidth=.14
 c.beginPath();c.arc(0,0,9.1,0,tau);c.stroke()
 c.beginPath();c.arc(0,0,7.85,0,tau);c.stroke()
 // Heritage DOXA sailing schooner graphic (sleek slanted hull, tall asymmetric billowing sails).
 c.lineWidth=.20;c.lineCap='round';c.lineJoin='round'
 // Slanted schooner hull & long bowsprit pointing right
 c.beginPath()
 c.moveTo(-4.8,2.45);c.quadraticCurveTo(0,2.75,4.3,1.85)
 c.lineTo(3.45,3.25);c.quadraticCurveTo(-.5,3.55,-4.0,3.15);c.closePath()
 c.stroke()
 c.beginPath();c.moveTo(4.0,1.92);c.lineTo(6.15,.85);c.stroke()
 // Raked foremast & taller mainmast
 c.beginPath()
 c.moveTo(-1.1,2.48);c.lineTo(-1.6,-5.65)
 c.moveTo(1.45,2.22);c.lineTo(1.05,-4.45)
 c.stroke()
 // Tall sweeping asymmetric gaff mainsail, foresail & triangular jib sails
 c.beginPath()
 c.moveTo(-1.6,-5.35);c.quadraticCurveTo(-5.1,-1.9,-4.3,1.95);c.lineTo(-1.1,2.05)
 c.moveTo(-1.55,-4.75);c.quadraticCurveTo(.55,-2.3,.95,1.85);c.lineTo(-1.1,2.05)
 c.moveTo(1.05,-4.25);c.quadraticCurveTo(3.75,-1.85,3.65,1.65);c.lineTo(1.45,1.85)
 c.moveTo(1.15,-3.85);c.lineTo(5.75,1.05);c.lineTo(3.65,1.65)
 c.stroke()
 // Clean subtle waterline beneath hull
 c.lineWidth=.16
 c.beginPath()
 c.moveTo(-5.0,3.65);c.quadraticCurveTo(0,3.95,4.8,3.55)
 c.moveTo(-3.6,4.25);c.quadraticCurveTo(.2,4.45,3.8,4.15)
 c.stroke()
 // DOXA wordmark below schooner
 c.font='800 1.65px Arial';c.textAlign='center';c.textBaseline='middle'
 c.fillText('DOXA',0,5.85,5.6)
}))

// The DOXA fish on the clasp cover, engraved as a fine outline (10_exq.jpg).
const claspFish=once(()=>engraving(14,14,c=>{
 c.strokeStyle='#5a5d62';c.lineWidth=.22;c.lineJoin='round';c.scale(2.75,2.75)
 c.lineWidth/=2.75
 c.stroke(new Path2D('M-2 .78 Q-1.55 -.25 -.13 -.99 C-.35 .22 -.98 .97 -1.44 .65 C-1.78 .37 -1.31 -.02 -1.14 .36 C-.84 .12 -.16 -.69 .21 -.54 Q.66 -.39 1.19 .05 L2 -.71 L1.74 .89 L1.15 .22 Q-.59 1.46 -2 .78Z'))
 c.beginPath();c.arc(.28,-1.16,.34,0,tau);c.stroke()
 c.beginPath();c.arc(-1.26,.42,.25,0,tau);c.stroke()
}))

const claspDoxa=once(()=>engraving(13,4.5,c=>{
 c.fillStyle='#3a3d42'
 c.font='700 3.08px Arial';c.textAlign='center';c.textBaseline='middle'
 c.scale(1.36,1)
 c.fillText('DOXA',0,.15,9.6)
}))

const caseEdge=traced([
 [-4,21.25],[0,21.25],[4,21.05],[8,20.34],[12,19.03],[16,17.15],
 [18,15.92],[20,14.45],[21,13.6],[22,12.74],[22.5,12.05]
])
const caseTop=traced([
 [-4,7.85],[12,7.8],[16,7.32],[19,6.4],[21,5.48],[22.5,4.45]
])
const caseBottom=traced([
 [-4,3.15],[12,3.1],[16,2.68],[19,2.12],[21.5,1.48],[22.5,1.15]
])

function housing(root:T.Group){
 // Inner cushion midcase core under the bezel (radial brushed top deck).
 put(root,polar([[0,8.25],[19.45,8.25],[19.75,7.82],[19.8,3.2],[17.8,2.22],[0,2.22]]),radial)
 // Cushion case & hooded lugs: radial sunburst top, mirror-polished vertical flank, 3h milled crown pocket.
 buildLugs(root,{
  inner:10.04,length:22.5,clip:19.4,
  edge:caseEdge,top:caseTop,bottom:caseBottom,
  bevel:.22,tip:.34,rake:.24,fall:.55,belly:.08,
  face:radial,flank:steel,edgeFinish:steel,
  guard:{shoulder:3.4,width:y=>-1.25*(1-T.MathUtils.smoothstep(y,3.1,4.4))}
 })
 // Fluted screw-down crown at 3 o'clock nestled in the milled crown recess, with solid orange DOXA fish.
 const crown=flutedCrown(root,{
  x:19.72,z:5.45,radius:3.14,length:3.88,
  neck:2.25,neckLen:.45,flutes:24,cut:.27,dome:.44,
  body:steel,cap:steel
 })
 put(crown,new T.PlaneGeometry(4.8,4.8),crownFish(),0,0,3.9)
 // Solid screw-down caseback with 6 full-bevel recessed wrench channels and engraved schooner medallion.
 const back=groupAt(root,0,0,0)
 back.rotation.y=pi
 put(back,polar([[0,-.06],[11.85,-.06],[12.05,-.02],[12.3,-.14],[17.85,-1.52],[18.4,-2.05],[18.4,-2.45],[0,-2.45]]),steel)
 coin(back,turned,11.9,-.12,.10)
 put(back,new T.PlaneGeometry(29,29),backEngraving(),0,0,-.005)
 for(let i=0;i<6;i++){
  const slot=groupAt(groupAt(back,0,0,0,tau*i/6+pi/6),0,15.2,-.86)
  slot.rotation.x=-.244
  box(slot,steel,0,0,0,2.10,5.42,.26,.06)
  box(slot,dark,0,0,.09,1.76,5.18,.12,.02)
  box(slot,metal('steel','blasted'),0,0,.15,1.62,5.06,.04,.01)
 }
}

// Two-step z-profile of the dual-scale bezel top surface.
function bezelZ(r:number){
 if(r<=16.05)return 10.82-(r-14.15)*.038
 return 10.57-(r-16.32)*.072
}

// Thirty ratchet teeth round the rim, each with four small points, sloped one way and steep the other.
function teeth(){
 const points:[number,number][]=[]
 for(let i=0;i<30;i++){
  const at=(deg:number,r:number)=>points.push(polarXY(r,i*12+deg))
  at(6.4,18.93);at(7.7,18.90);at(9,18.93)
  for(let k=0;k<4;k++){
   const from=10.2+k*1.875
   at(from,19.27);at(from+.55,19.45);at(from+1.3,19.45)
  }
  at(17.75,19.36);at(18.05,18.93)
 }
 return points
}
const polarXY=(r:number,deg:number):[number,number]=>[r*Math.sin(deg*pi/180),r*Math.cos(deg*pi/180)]
const circle=(r:number)=>Array.from({length:180},(_,i)=>polarXY(r,i*2))

function bezel(root:T.Group){
 // Smooth polished cylindrical lower bezel collar (z = 8.18..9.25) & recessed carrier below bezelZ(r).
 put(root,polar([
  [14.15,8.25],[14.15,10.02],[18.9,10.02],[18.9,9.3],[19.1,9.14],
  [19.1,8.32],[18.9,8.18],[14.15,8.18]
 ]),steel)
 // The serrated grip ring, with its top level with the depth scale.
 put(root,shapeWithHoles(teeth(),[circle(18.75)],1.02,.08),steel,0,0,9.28)
 put(root,polar([[18.72,bezelZ(18.9)],[18.9,bezelZ(18.9)],[18.9,10.3]]),steel)
 // Brushed inner ring with the minute scale and polished outer ring with the depths, every mark cut
 // into the steel and filled with paint.
 engravedInsert(root,[[14.23,bezelZ(14.23)],[15.98,bezelZ(15.98)]],minuteScale(),turned,blackPaint(),{depth:.22,draft:.045,walls:steel})
 engravedInsert(root,[[16.28,bezelZ(16.28)],[18.9,bezelZ(18.9)]],depthScale(),bright(),orangePaint(),{depth:.22,draft:.045,walls:steel})
 // Black gap beside the crystal and black groove between the scales, with a dot by every depth.
 put(root,polar([[14.13,10.6],[14.23,bezelZ(14.23)]]),blackPaint())
 put(root,polar([[15.98,bezelZ(15.98)],[16.01,10.5],[16.25,10.5],[16.28,bezelZ(16.28)]]),blackPaint())
 // The dots stand at the minute they belong to, not under the middle of their number.
 for(const deg of [30.5,36.8,48.5,60.5,90,108,150,204.3,300.7])coin(root,blackPaint(),.15,bezelZ(16.36)-.02,.026,...polarXY(16.36,deg))
 // 12 o'clock: black enamel in the minute scale, and in the depth scale a dot that glows at night.
 const pip=coin(root,orangePipMat(),.85,bezelZ(17.55)-.23,.12,0,17.55)
 pip.onBeforeRender=()=>orangePipMat().userData.sync()
 // Iconic tall vintage box-shaped domed sapphire crystal (total watch height 13.40 mm).
 put(root,polar([
  [0,13.40],[5.5,13.37],[9.5,13.27],[12.0,13.09],
  [13.35,12.82],[13.88,12.46],[14.08,11.98],[14.14,11.15],[14.15,10.65]
 ]),crystal).renderOrder=1
}

function dial(root:T.Group){
 const p=groupAt(root,0,0,DIAL_Z)
 // Dial plate with compact cut-out 3 o'clock date aperture (showing orange margin inside black outline).
 const plate=new T.Shape()
 plate.absarc(0,0,13.82,0,tau,false)
 const hole=mirror([[1.26,-1.05],[1.26,1.05]])
 plate.holes.push(new T.Path(hole.map(([x,y])=>new T.Vector2(x+9.95,y))))
 const geom=new T.ShapeGeometry(plate,192),{uv,position}=geom.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/27.7,.5+position.getY(i)/27.7)
 put(p,geom,dialMat()).receiveShadow=true
 // Thin brushed steel inner rehaut / crystal tension ring.
 put(p,polar([[13.78,0],[13.94,.85],[14.15,1.82]]),turned)
 // 3D Super-LumiNova central bars inside the painted black hour markers.
 for(let i=0;i<12;i++){
  if(i===3)continue
  const at=groupAt(p,0,0,.012,-i*tau/12)
  const major=i%3===0
  const hw=major?.43:.35,y0=major?9.36:9.76,y1=11.88
  slab(at,mirror([[hw,y0],[hw,y1]]),lume,0,.095,.012)
 }
 // 3 o'clock circular Super-LumiNova dot on the left border of the date frame.
 coin(p,lume,.34,.012,.095,8.12,0)
 // Recessed 3 o'clock date wheel and thin bevel wall.
 const outerBorder=mirror([[1.36,-1.15],[1.36,1.15]])
 put(p,shapeWithHoles(outerBorder,[hole],.22,.02),dark,9.95,0,-.20)
 put(p,new T.PlaneGeometry(2.58,2.16),dateMat(),9.95,0,-.21)
 hands(p)
}

function hands(p:T.Group){
 // Dwarf hour hand: shorter lume bar (r = 2.05..5.55 mm) leaving authentic solid-black rectangular tip.
 const hour=handAt(p,'hour',.58,84.4*pi/180)
 const hSlot=mirror([[.32,2.05],[.32,5.55]])
 put(hour,shapeWithHoles(mirror([[.62,-1.25],[.62,8.14],[0,8.43]]),[hSlot],.16,.02),handMat)
 slab(hour,hSlot,lume,.02,.14,.01)
 // Iconic oversized Doxa minute hand: straight parallel body + pointed pentagonal lume tip.
 const minute=handAt(p,'minute',1.02,-48.6*pi/180)
 const mSlot=mirror([[.62,5.45],[.62,8.98],[0,9.53]])
 put(minute,shapeWithHoles(mirror([[.76,-1.65],[1.04,1.65],[1.04,10.95],[0,11.98]]),[mSlot],.16,.022),handMat)
 slab(minute,mSlot,lume,.02,.14,.01)
 // Seconds hand: wide rectangular counterweight tail + luminous square block at r = 8.70 mm.
 const sec=handAt(p,'seconds',1.46,-220.3*pi/180)
 slab(sec,mirror([[.32,-3.15],[.32,-.45],[.14,-.35],[.11,7.68]]),handMat,0,.095,.01)
 slab(sec,mirror([[.09,9.72],[.06,12.15]]),handMat,0,.09,.01)
 const sqIn=mirror([[.60,8.10],[.60,9.30]])
 put(sec,shapeWithHoles(mirror([[1.02,7.68],[1.02,9.72]]),[sqIn],.11,.015),handMat)
 slab(sec,sqIn,lume,.015,.095,.01)
 // Pinion stack (total top = DIAL_Z + 1.70 = 10.65 mm).
 coin(p,handMat,.96,.52,1.08)
 coin(p,steel,.17,1.60,.10)
}

const clasp:ClaspStyle={half:16.5,build(space){
 const w=space.width/2+.42,{top}=space,low=space.low+.45,joint=8.2,end=16.8
 // Matching chevron seam curve between cover and flip-lock catch (zero gap).
 const seam=(x:number)=>joint-2.1*(1-abs(x)/w)
 // Brushed main folding cover with chevron nose and engraved DOXA fish.
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({
  x:[-w,w],
  s:[-end,x=>seam(x)-.04],
  top:top+.54,low,face:satin,edge:steel,bevel:.22
 })
 // Under-nose hidden beneath the flip-lock safety catch.
 cover.tile({x:[-w+.6,w-.6],s:[joint-2.25,end-1.4],top:top+.16,low,face:satin,edge:steel,bevel:.12})
 // Four micro-adjustment pin holes along both clasp flanks.
 for(const side of [-1,1])for(const s of [-14.2,-11.8,-9.4,-7.0]){
  const hole=cover.mount(s,(top+low)/2+.1,side*(w+.01))
  hole.rotation.y=side*pi/2
  coin(hole,dark,.32,-.04,.07)
 }
 cover.decal(claspFish(),14,14,-4.4,top+.54)
 cover.done()
 // Raised flip-lock safety catch with forward-pointing chevron nose mating flush with cover.
 const lock=space.piece('clasp-lock',6,end,top+.18,-1.9)
 for(const side of [-1,1])lock.tile({x:side<0?[-w,-w+.58]:[w-.58,w],s:[joint-.02,end],top:top+.66,low:top-.1,face:satin,edge:steel,bevel:.14})
 lock.tile({x:[-w+.52,w-.52],s:[x=>seam(x)+.04,end-5.24],top:top+.72,low:top+.22,face:steel,edge:steel,bevel:.18})
 lock.tile({x:[-w+.52,w-.52],s:[end-5.22,end],top:top+.68,low:top+.22,face:satin,edge:steel,bevel:.14})
 lock.decal(claspDoxa(),13,4.5,joint+.96,top+.72)
 lock.done()
 foldOver(space,end)
}}

function sub300(a:number,b:number){
 const root=new T.Group()
 housing(root)
 bezel(root)
 dial(root)
 fitBand(root,a,b,(band,a,b)=>{
  const outer={width:5.65,face:satin,edge:steel,bevel:.16}
  buildBracelet(band,{
   path:new BandPath(wristCurve(a,b,22.50,2.65,1.70)),
   pitch:5.05,thick:3.10,arch:.30,roll:.95,taper:18/22.9,taperLength:26,core:5.72,gap:.08,
   columns:[
    {...outer,x:-8.625},
    ...[-2,-1,0,1,2].map(i=>({x:i*2.28,width:2.24,face:steel,edge:steel,phase:i%2?.48:0,crown:.56,bevel:.20})),
    {...outer,x:8.625}
   ],
   endLink:{half:9.96,from:16.2,bend:19.3,top:y=>caseTop(y)-.12,joint:21.15,trim:true,crown:.22},
   clasp
  })
 })
 return root
}

export const models:Models={
 'doxa-sub-300':sub300
}
