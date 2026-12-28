import * as T from 'three'
import {windowTex} from '../calendar.ts'
import {buildBracelet} from '../bracelet.ts'
import {buildLugs,traced} from '../case.ts'
import {base,engraving,foldTwice} from '../clasp.ts'
import type {ClaspStyle} from '../clasp.ts'
import {box,coin,flutes,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,sharedStd,once} from '../materials.ts'
import {metal} from '../metal.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI:pi,min,max}=Math

// Bulova Lunar Pilot Chronograph 96B258 (45 mm, bead-blasted steel on brushed 3-link steel bracelet).
// Plan, dial, tachymeter, markers, hands and bracelet measured on Bulova's 1243x2048 straight-on cutout (22.83 px/mm);
// profile heights measured on Bulova's 1657x2048 side cutout scaled to 13.5 mm total height.

const blasted=metal('steel','blasted')
const satin=metal('steel','satin')
const satinAcross=metal('steel','satinAcross')
const polish=metal('steel','polish')
const whitePaint=sharedStd({color:0xf8f9fb,roughness:.30,metalness:.05,envMapIntensity:.45})
const markerRim=sharedStd({color:0xdcdfe3,roughness:.28,metalness:.62,envMapIntensity:.85})
const handHub=sharedStd({color:0xc4c8cc,roughness:.36,metalness:.42,envMapIntensity:.65})
const dateFrameMat=sharedStd({color:0x1b1c1f,roughness:.55,metalness:.1,envMapIntensity:.2})

const DIAL_R=16.26,STEP_R=14.88,TACHY_R=19.65,SUB_R=4.10
const SUB_X=8.72,SUB_6Y=-8.50
const DIAL_Z=9.45,THICK=13.5

const open=(mesh:T.Mesh)=>{
 mesh.geometry.setAttribute('outward',mesh.geometry.attributes.normal.clone())
 return mesh
}

/** Draw the iconic Bulova tuning-fork ("bifurcate device") centered at (cx, cy) with height h. */
function tuningFork(c:CanvasRenderingContext2D,cx:number,cy:number,h:number,strokeOnly=false){
 const s=h/100
 c.save()
 c.translate(cx,cy)
 c.scale(s,s)
 c.beginPath()
 c.moveTo(-27,-50)
 c.lineTo(-10,-50);c.lineTo(-10,-43);c.lineTo(-17,-43)
 c.lineTo(-22,12)
 c.quadraticCurveTo(-22,31,0,31)
 c.quadraticCurveTo(22,31,22,12)
 c.lineTo(17,-43);c.lineTo(10,-43);c.lineTo(10,-50);c.lineTo(27,-50)
 c.lineTo(27,-43);c.lineTo(22,-43)
 c.lineTo(28,13)
 c.quadraticCurveTo(29,38,5,40)
 c.lineTo(5,45);c.lineTo(12,45);c.lineTo(12,50)
 c.lineTo(-12,50);c.lineTo(-12,45);c.lineTo(-5,45)
 c.lineTo(-5,40)
 c.quadraticCurveTo(-29,38,-28,13)
 c.lineTo(-22,-43);c.lineTo(-27,-43)
 c.closePath()
 if(strokeOnly)c.stroke()
 else c.fill()
 c.restore()
}

/** Draw the 1971 vintage serif BULOVA wordmark spanning measured letter edges at canvas y. */
function drawBulovaWordmark(c:CanvasRenderingContext2D,yMid:number,h:number){
 const glyphs:Record<string,[number,string]>={
  B:[86,'M0 0H47C76 0 82 14 82 25C82 37 74 45 60 48C78 51 86 61 86 74C86 90 73 100 48 100H0V94H12V6H0ZM29 6V45H44C60 45 65 37 65 25C65 13 58 6 43 6ZM29 51V94H46C63 94 69 86 69 73C69 59 61 51 45 51Z'],
  U:[94,'M0 0H39V6H28V64C28 84 36 93 50 93C64 93 72 84 72 64V6H60V0H94V6H82V64C82 91 68 101 48 101C26 101 12 91 12 64V6H0Z'],
  L:[78,'M0 0H41V6H29V93H52Q68 93 73 72H78L74 100H0V94H12V6H0Z'],
  O:[96,'M48 -1C17 -1 0 21 0 50C0 79 17 101 48 101C79 101 96 79 96 50C96 21 79 -1 48 -1ZM48 6C69 6 78 24 78 50C78 76 69 94 48 94C27 94 18 76 18 50C18 24 27 6 48 6Z'],
  V:[92,'M0 0H39V6H28L49 74L70 6H58V0H92V6H80L50 101H42L10 6H0Z'],
  A:[92,'M0 100V94H10L42 -1H50L82 94H92V100H52V94H63L55 68H29L20 94H31V100ZM31 61H53L42 26Z']
 }
 const spans:[string,number,number][]=[
  ['B',-3.97,-2.74],
  ['U',-2.57,-1.17],
  ['L',-1.03,0.02],
  ['O',0.12,1.50],
  ['V',1.56,2.84],
  ['A',2.76,4.09]
 ]
 c.save()
 for(const [ch,l,r] of spans){
  const [gw,path]=glyphs[ch]
  const p=new Path2D()
  p.addPath(new Path2D(path),new DOMMatrix([(r-l)/gw,0,0,h/100,l,yMid-h/2]))
  c.fill(p,'evenodd')
 }
 c.restore()
}

let cached:{
 dial:T.MeshStandardMaterial
 tachy:T.MeshStandardMaterial
 backCenter:T.MeshStandardMaterial
 backRing:T.MeshStandardMaterial
 crownMark:T.MeshStandardMaterial
 claspMark:T.MeshStandardMaterial
}|undefined

function materials(){
 if(cached)return cached

 const print='#f5f7f9'

 // Main dial + stepped minute track + 3 recessed concentric-grooved subdials.
 const dialMap=canvasTex(2048,2048,c=>{
  c.translate(1024,1024);c.scale(1024/DIAL_R,1024/DIAL_R)

  // Velvety matte dark charcoal-black dial ground.
  const bg=c.createRadialGradient(-2.5,-3,0,0,0,DIAL_R)
  bg.addColorStop(0,'#212326');bg.addColorStop(.75,'#181a1c');bg.addColorStop(1,'#131416')
  c.fillStyle=bg;c.fillRect(-DIAL_R,-DIAL_R,DIAL_R*2,DIAL_R*2)

  // Stepped outer 1/5-second minute track ring (r = 14.88..16.26 mm).
  c.fillStyle='#16181a'
  c.beginPath();c.arc(0,0,DIAL_R,0,tau);c.arc(0,0,STEP_R,0,tau,true);c.fill()
  c.strokeStyle='rgba(0,0,0,.70)';c.lineWidth=.14
  c.beginPath();c.arc(0,0,STEP_R+.04,0,tau);c.stroke()
  // Thin inner white baseline circle of the minute track at r = 14.95.
  c.strokeStyle='rgba(238,241,245,.62)';c.lineWidth=.045
  c.beginPath();c.arc(0,0,14.95,0,tau);c.stroke()

  // 300 precision ticks (5 per second = 1/5 sec).
  c.fillStyle=print
  for(let i=0;i<300;i++){
   c.save();c.rotate(i*tau/300)
   if(i%25===0)c.fillRect(-.078,-16.04,.156,1.10)
   else if(i%5===0)c.fillRect(-.052,-16.04,.104,1.08)
   else c.fillRect(-.036,-16.04,.072,.60)
   c.restore()
  }

  // Vintage 1971 serif BULOVA wordmark centered at y = -7.28 (canvas Y down).
  c.fillStyle='#f6f8fa'
  drawBulovaWordmark(c,-7.28,1.42)

  // Three recessed concentric-grooved (azurage) subdials.
  const subBowl=(sx:number,sy:number)=>{
   c.save();c.translate(sx,sy)
   c.fillStyle='#131416'
   c.beginPath();c.arc(0,0,SUB_R,0,tau);c.fill()
   const sheen=c.createConicGradient(-.45,0,0)
   sheen.addColorStop(0,'rgba(255,255,255,.12)')
   sheen.addColorStop(.16,'rgba(255,255,255,.01)')
   sheen.addColorStop(.32,'rgba(255,255,255,.11)')
   sheen.addColorStop(.50,'rgba(255,255,255,.01)')
   sheen.addColorStop(.66,'rgba(255,255,255,.12)')
   sheen.addColorStop(.82,'rgba(255,255,255,.01)')
   sheen.addColorStop(1,'rgba(255,255,255,.12)')
   c.fillStyle=sheen
   c.beginPath();c.arc(0,0,SUB_R-.08,0,tau);c.fill()
   c.lineWidth=.032
   for(let r=.80;r<SUB_R-.06;r+=.125){
    c.strokeStyle=Math.round(r*100)%2?'rgba(244,247,250,.14)':'rgba(0,0,0,.38)'
    c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
   }
   c.strokeStyle='rgba(0,0,0,.58)';c.lineWidth=.09
   c.beginPath();c.arc(0,0,SUB_R-.02,0,tau);c.stroke()
   c.restore()
  }

  const subFont=(size:number,italic=false)=>`${italic?'italic ':''}500 ${size}px "Helvetica Neue", Arial, sans-serif`
  c.textAlign='center';c.textBaseline='middle'

  // 1) 9 o'clock subdial: 60-minute chronograph counter.
  subBowl(-SUB_X,0)
  c.save();c.translate(-SUB_X,0);c.fillStyle=print
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*tau/60)
   if(i%5===0)c.fillRect(-.065,-SUB_R+.06,.13,1.02)
   else c.fillRect(-.035,-SUB_R+.06,.07,.48)
   c.restore()
  }
  c.font=subFont(1.38)
  c.fillText('60',0,-4.92)
  c.fillText('20',4.24,2.54)
  c.fillText('40',-4.26,2.54)
  c.restore()

  // 2) 3 o'clock subdial: 1/10th (and 1/20th) second counter.
  subBowl(SUB_X,0)
  c.save();c.translate(SUB_X,0);c.fillStyle=print
  for(let i=0;i<20;i++){
   c.save();c.rotate(i*tau/20)
   if(i%2===0)c.fillRect(-.065,-SUB_R+.06,.13,1.02)
   else c.fillRect(-.04,-SUB_R+.06,.08,.48)
   c.restore()
  }
  c.font=subFont(1.36)
  c.fillText('.0',0,-4.92)
  c.fillText('.2',4.72,-1.54)
  c.fillText('.4',2.95,4.02)
  c.fillText('.6',-2.95,4.02)
  c.fillText('.8',-4.72,-1.54)
  c.restore()

  // 3) 6 o'clock subdial: running seconds + 262 kHz.
  subBowl(0,-SUB_6Y)
  c.save();c.translate(0,-SUB_6Y);c.fillStyle=print
  for(let i=0;i<12;i++){
   if(i%3===0)continue
   c.save();c.rotate(i*tau/12)
   c.fillRect(-.065,-SUB_R+.06,.13,.98)
   c.restore()
  }
  c.font=subFont(1.32)
  c.fillText('60',0,-3.44)
  c.fillText('15',3.44,0.02)
  c.fillText('30',0,3.44)
  c.fillText('45',-3.44,0.02)
  c.save()
  c.translate(0,1.58)
  c.scale(1.16,1)
  c.font='italic 500 1.14px "Helvetica Neue", Arial, sans-serif'
  c.fillText('262 kHz',0,0)
  c.restore()
  c.restore()

  // 4:30 date window measured at (8.45, -8.46) in dial coords -> (8.45, +8.46) in canvas coords!
  // Rotated +45 deg clockwise so "1" is upper-left and "8" is lower-right along the 4:30 tangent.
  c.save()
  c.translate(8.45,8.46)
  c.rotate(pi/4)
  c.fillStyle='#08090b'
  c.fillRect(-1.34,-1.06,2.68,2.12)
  c.strokeStyle='#2f3237';c.lineWidth=.08
  c.strokeRect(-1.38,-1.10,2.76,2.20)
  c.restore()
 })

 // Sloped black tachymeter chapter ring (r = 16.22..19.65 mm), with exact angles & radii measured on Bulova's front photo!
 const tachyMap=canvasTex(2048,2048,c=>{
  c.translate(1024,1024);c.scale(1024/TACHY_R,1024/TACHY_R)
  const bg=c.createRadialGradient(-2,-3,15,0,0,TACHY_R)
  bg.addColorStop(0,'#1b1d20');bg.addColorStop(.65,'#131417');bg.addColorStop(1,'#0c0d0f')
  c.fillStyle=bg;c.fillRect(-TACHY_R,-TACHY_R,TACHY_R*2,TACHY_R*2)

  c.fillStyle='#ffffff';c.strokeStyle='#ffffff'
  c.textAlign='center';c.textBaseline='middle'

  // Curved "TACHYMETER" between 12:00 (60) and 500.
  const word='TACHYMETER'
  c.font='700 1.24px "Arial Narrow", "Helvetica Neue", Arial, sans-serif'
  const a0=7.8,a1=33.8
  for(let i=0;i<word.length;i++){
   const deg=a0+(a1-a0)*i/(word.length-1)
   c.save();c.rotate(deg*pi/180)
   c.fillText(word[i],0,-18.02)
   c.restore()
  }

  // Exact measured [label, numDeg, numR, dotDeg, dotR, isSquare] from Bulova's 96B258 straight-on front photo.
  const dotItems:[string,number,number,number,number,boolean][]=[
   ['60',  359.7, 18.42,   0.0, 16.94, true],
   ['500',  41.5, 18.14,  41.2, 17.24, false],
   ['400',  51.5, 18.15,  51.5, 17.24, false],
   ['350',  58.8, 18.17,  58.8, 17.24, false],
   ['300',  68.4, 18.20,  68.5, 17.12, false],
   ['275',  74.4, 18.25,  75.0, 17.04, false],
   ['250',  82.3, 18.24,  84.5, 17.12, false],
   ['240',  91.8, 18.26,  90.0, 17.02, true],
   ['220',  99.6, 18.22,  99.5, 17.12, false],
   ['200', 108.2, 18.16, 108.8, 17.12, false],
   ['190', 114.0, 18.18, 114.5, 17.12, false],
   ['180', 120.4, 18.15, 120.6, 17.12, false],
   ['170', 126.9, 18.17, 127.3, 17.10, false],
   ['160', 134.7, 18.12, 134.8, 17.08, false],
   ['150', 143.2, 18.12, 143.5, 17.08, false],
   ['140', 152.6, 18.17, 152.8, 16.98, false],
   ['130', 164.3, 18.21, 164.2, 17.04, false],
   ['120', 178.4, 18.30, 178.5, 16.90, true],
   ['110', 193.2, 18.08, 194.2, 16.92, false],
   ['100', 212.3, 17.96, 212.5, 16.94, false]
  ]

  for(const [label,numDeg,numR,dotDeg,dotR,sq] of dotItems){
   c.save();c.rotate(dotDeg*pi/180)
   if(sq)c.fillRect(-.18,-dotR-.18,.36,.36)
   else{c.beginPath();c.arc(0,-dotR,.17,0,tau);c.fill()}
   c.restore()
   const a=numDeg*pi/180
   c.save()
   c.translate(sin(a)*numR,-cos(a)*numR)
   c.scale(.86,1)
   c.font='700 1.32px "Helvetica Neue", Arial, sans-serif'
   c.fillText(label,0,.04)
   c.restore()
  }

  // Lower-left graduated sector (99 down to 61): smooth angular map matching measured landmarks (100..60).
  const landmarks:[number,number][]=[[100,212.5],[90,238.8],[85,253.0],[80,269.1],[75,287.6],[70,308.3],[65,331.7],[60,360.0]]
  const sectorDeg=(rate:number)=>{
   for(let i=0;i<landmarks.length-1;i++){
    const [r0,d0]=landmarks[i],[r1,d1]=landmarks[i+1]
    if(rate<=r0&&rate>=r1){
     const t=(1/rate-1/r0)/(1/r1-1/r0)
     return d0+(d1-d0)*t
    }
   }
   return (60/rate)*360
  }
  const tickLabels:Record<number,number>={90:18.00,85:18.02,80:18.06,75:17.98,70:17.98,65:18.20}
  for(let rate=99;rate>=61;rate--){
   const deg=sectorDeg(rate),a=deg*pi/180
   c.save();c.rotate(a)
   if(rate===80){
    c.fillRect(-.22,-17.08,.44,.34)
   }else if(rate in tickLabels||rate===95){
    c.fillRect(-.10,-17.30,.20,.88)
   }else{
    c.fillRect(-.075,-17.24,.15,.68)
   }
   c.restore()
   if(rate in tickLabels){
    const rNum=tickLabels[rate]
    c.save()
    c.translate(sin(a)*rNum,-cos(a)*rNum)
    c.scale(.88,1)
    c.font='700 1.32px "Helvetica Neue", Arial, sans-serif'
    c.fillText(String(rate),0,.04)
    c.restore()
   }
  }
 })

 // Caseback center medallion engraving (Apollo 15 mission inscription + Bulova tuning fork) directly on steel.
 const backCenter=engraving(27.2,27.2,c=>{
  c.fillStyle=c.strokeStyle='#18191b'
  c.lineWidth=.16
  c.beginPath();c.arc(0,0,13.1,0,tau);c.stroke()
  // Crisp etched Bulova tuning fork emblem at upper center
  c.lineWidth=.32
  tuningFork(c,0,-6.6,6.3,true)
  // Apollo 15 commemorative text lines (verified verbatim from Bulova 96B258 official back photo)
  c.textAlign='center';c.textBaseline='middle'
  c.font='600 1.28px "Helvetica Neue", Arial, sans-serif'
  c.fillText('APOLLO 15',0,-1.15)
  c.font='500 1.10px "Helvetica Neue", Arial, sans-serif'
  c.fillText('JULY 26, 1971 - AUGUST 7, 1971',0,0.52)
  c.fillText('EVA-3',0,2.40)
  c.fillText('AUGUST 2, 1971',0,3.98)
  c.fillText('HADLEY RILLE / APENNINES',0,5.88)
  c.fillText('26.13N 3.63E',0,7.52)
 },0x464a4e)

 // Outer sloped caseback ring circular text (neatly spaced with zero overlap).
 const backRing=engraving(35,35,c=>{
  c.fillStyle=c.strokeStyle='#1e2022'
  c.textAlign='center';c.textBaseline='middle'
  const arcText=(text:string,startDeg:number,stepDeg:number,r:number,flip=false)=>{
   c.font='500 .98px "Helvetica Neue", Arial, sans-serif'
   for(let i=0;i<text.length;i++){
    const a=(startDeg+i*stepDeg)*pi/180
    c.save()
    c.rotate(a)
    c.translate(0,-r)
    if(flip)c.rotate(pi)
    c.fillText(text[i],0,0)
    c.restore()
   }
  }
  const rText=15.05
  // Top: ULTRA HIGH FREQUENCY flanked by 4-bar emblems
  arcText('ULTRA HIGH FREQUENCY',-33,3.5,rText,false)
  for(const deg of [-41,41]){
   c.save();c.rotate(deg*pi/180)
   for(let k=-1.5;k<=1.5;k++)c.fillRect(-1.05,-rText+k*.24,2.1,.1)
   c.restore()
  }
  // Right side: STAINLESS STEEL
  arcText('STAINLESS STEEL',66,3.7,rText,false)
  // Bottom: WATER RESISTANT 50m (upright from below)
  arcText('WATER RESISTANT 50m',210,-3.5,rText,true)
  // Left side: C8691596   00000000 (cleanly separated from top emblem and bottom text)
  arcText('C8691596  00000000',-122,3.4,rText,false)
 },0x4a4e52)

 // Crown cap tuning fork mark (crisp dark etched outline).
 const crownMark=engraving(5.2,5.2,c=>{
  c.fillStyle=c.strokeStyle='#1a1c1e'
  c.lineWidth=.26
  tuningFork(c,0,0,3.8,true)
 },0x464a4e)

 // Clasp tuning fork engraving (centered on the 6 o'clock center clasp link, pointing toward the clasp slit).
 const claspMark=engraving(5.4,6.4,c=>{
  c.fillStyle=c.strokeStyle='#141618'
  c.lineWidth=.30
  tuningFork(c,0,0,4.2,true)
 },0x383c40)

 cached={
  dial:sharedStd({side:T.DoubleSide,map:dialMap,roughness:.84,metalness:.03,envMapIntensity:.18}),
  tachy:sharedStd({side:T.DoubleSide,map:tachyMap,roughness:.70,metalness:.04,envMapIntensity:.22}),
  backCenter,
  backRing,
  crownMark,
  claspMark
 }
 return cached
}

// Outer tonneau case silhouette measured from Bulova's 1243x2048 straight-on front photo.
const caseEdge=traced([
 [-2,22.41],[0,22.50],[2,22.41],[4,22.13],[6,21.66],[8,21.01],[10,20.22],
 [12,19.32],[14,18.42],[16,17.48],[18,16.52],[20,15.56],[22,14.54],
 [24,13.42],[25,12.76],[25.7,12.05],[26.15,11.15],[26.35,10.12]
])
const halfL=26.35
// Graceful curved lug deck sweeping down from z = 10.25 at bezel seat to z = 2.45 at lug tip.
const lugTop=traced([
 [-4,10.25],[0,10.25],[10,10.25],[18,10.18],[20.8,9.85],[22.5,8.75],
 [24.0,7.25],[25.2,5.25],[26.0,3.45],[26.35,2.45]
])
const lugBottom=traced([
 [-4,2.85],[0,2.85],[12,2.75],[18,2.50],[22,2.15],[24.5,1.75],[26.35,1.35]
])

// Elongated rocker pusher outer contour in plan (measured from Bulova's front photo, |y| = 5.4..17.5 mm).
const pusherEdge=traced([
 [5.2,22.02],[5.8,22.38],[6.5,22.48],[8.0,22.27],[10.0,21.88],
 [12.0,21.48],[14.0,21.04],[15.5,20.56],[16.4,19.96],[17.0,19.30],[17.5,18.25]
])

/** Build one elongated curved rectangular rocker pusher (sign = +1 at 2 o'clock, -1 at 4 o'clock). */
function buildRockerPusher(root:T.Object3D,sign:1|-1){
 const y0=5.55,y1=17.42,zMid=6.50,halfH=1.18,bevel=.26
 const ny=40,nt=24

 const pockY0=5.25,pockY1=17.65,pockH=1.52
 const pock=grid(12,28,(u,v)=>{
  const y=T.MathUtils.lerp(pockY0,pockY1,v)
  const cap=min(1,min((y-pockY0)/.9,(pockY1-y)/.9))
  const h=pockH*Math.sqrt(max(0,1-(1-cap)**2))
  const xBase=caseEdge(y)-.04
  const a=u*pi
  const z=zMid+cos(a)*h
  const x=xBase-.35*sin(a)
  return [x,sign*y,z]
 })
 if(sign<0){
  const idx=pock.index!
  for(let i=0;i<idx.count;i+=3){const a=idx.getX(i);idx.setX(i,idx.getX(i+1));idx.setX(i+1,a)}
  pock.computeVertexNormals()
 }
 put(root,pock,MAT.darkVoid)

 const section=(y:number,u:number):Pair=>{
  const endT=min(1,min((y-y0)/1.0,(y1-y)/1.1))
  const roundY=Math.sqrt(max(0,1-(1-endT)**2))
  const xIn=caseEdge(y)-1.4
  const xOut=T.MathUtils.lerp(caseEdge(y)+.15,pusherEdge(y),roundY)
  const h=halfH*(.72+.28*roundY)
  if(u<=.30){
   const t=u/.30
   return [T.MathUtils.lerp(xIn,xOut-bevel,t),zMid+h]
  }
  if(u<=.42){
   const a=(u-.30)/.12*(pi/2)
   return [xOut-bevel+bevel*sin(a),zMid+h-bevel*(1-cos(a))]
  }
  if(u<=.58){
   const t=(u-.42)/.16
   return [xOut,T.MathUtils.lerp(zMid+h-bevel,zMid-h+bevel,t)]
  }
  if(u<=.70){
   const a=(u-.58)/.12*(pi/2)
   return [xOut-bevel+bevel*cos(a),zMid-h+bevel*(1-sin(a))]
  }
  const t=(u-.70)/.30
  return [T.MathUtils.lerp(xOut-bevel,xIn,t),zMid-h]
 }

 const buildStrip=(u0:number,u1:number,nu:number,mat:T.Material)=>{
  const g=grid(nu,ny,(u,v)=>{
   const y=T.MathUtils.lerp(y0,y1,v)
   const [x,z]=section(y,T.MathUtils.lerp(u0,u1,u))
   return [x,sign*y,z]
  })
  if(sign>0){
   const idx=g.index!
   for(let i=0;i<idx.count;i+=3){const a=idx.getX(i);idx.setX(i,idx.getX(i+1));idx.setX(i+1,a)}
   g.computeVertexNormals()
  }
  put(root,g,mat)
 }
 buildStrip(0,.41,10,blasted)
 buildStrip(.41,.59,8,polish)
 buildStrip(.59,1,10,blasted)

 for(const endY of [y0,y1]){
  const capG=grid(nt,2,(u,v)=>{
   const [x,z]=section(endY,u)
   return [T.MathUtils.lerp(caseEdge(endY)-1.4,x,v),sign*endY,T.MathUtils.lerp(zMid,z,v)]
  })
  put(root,capG,blasted)
 }

 // Two tiny slotted mounting screws visible on the underside flange behind each pusher.
 for(const sy of [8.2,10.2]){
  const sx=caseEdge(sy)-1.75
  const sz=lugBottom(sy)-.02
  coin(root,satin,.58,sz-.05,.05,sx,sign*sy)
  put(root,new T.BoxGeometry(.85,.14,.04),MAT.darkVoid,sx,sign*sy,sz-.06)
 }
}

function casework(root:T.Object3D){
 const {backCenter,backRing,crownMark}=materials()

 // Caseback + lower bead-blasted barrel.
 const backProfile:Pair[]=[
  [20.95,10.25],[21.25,9.95],[21.4,4.2],[20.6,2.85],[18.6,2.2],
  [17.6,1.45],[16.8,1.25],[14.0,0.06],[13.6,0],[.01,0]
 ]
 put(root,polar(backProfile),blasted)

 // Center Apollo 15 caseback engraving directly over bead-blasted steel.
 // rotateX(pi) faces -Z AND puts +Y at bottom so in palm-up `head back` view it reads RIGHT-SIDE UP & LEFT-TO-RIGHT!
 const centerEng=new T.PlaneGeometry(27.2,27.2)
 centerEng.rotateX(pi)
 put(root,centerEng,backCenter,0,0,-.016).castShadow=false

 // Outer sloped caseback ring engraving conformed to the conical caseback bevel (also right-side up in `head back`!).
 const ringGeo=polar([[16.95,1.26],[13.95,0.03]],0,0,160)
 const {position:rp,uv:ru}=ringGeo.attributes
 for(let i=0;i<rp.count;i++){
  ru.setXY(i,.5+rp.getX(i)/35,.5-rp.getY(i)/35)
 }
 put(root,ringGeo,backRing,0,0,-.022).castShadow=false

 // 6 rectangular screw-down caseback opener notches around the sloped bevel ring (every 60 deg).
 for(let i=0;i<6;i++){
  const a=i*tau/6
  const holder=groupAt(root,0,0,.98,a)
  const slot=new T.BoxGeometry(2.15,1.15,.28)
  slot.rotateX(-.38)
  put(holder,slot,MAT.darkVoid,0,16.25,0)
 }

 // Sculpted bead-blasted tonneau case body & sweeping lugs.
 buildLugs(root,{
  inner:10.0,length:halfL,clip:20.3,edge:caseEdge,
  top:lugTop,bottom:lugBottom,
  bevel:.45,fall:.26,belly:.12,tip:.48,
  face:blasted,flank:blasted,edgeFinish:blasted
 })

 // Tall cylindrical brushed steel bezel (r = 20.95, z = 10.10..12.42) + narrow chamfered top lip.
 open(put(root,polar([
  [19.62,11.20],[19.96,12.66],[20.12,12.68],[20.72,12.56],[20.95,12.36],[20.95,10.10]
 ]),satinAcross))

 // Subtle dark gasket ring tucked between bezel lip and boxed sapphire crystal.
 put(root,polar([[19.62,11.22],[19.95,12.64]]),MAT.pvd)

 // Proud flat-topped boxed sapphire crystal rising to total height 13.50 mm with crisp narrow top chamfer.
 put(root,polar([
  [0,THICK],[19.62,THICK],[19.82,13.42],[19.94,13.18],[19.95,12.55]
 ]),MAT.crystal).renderOrder=1

 // Elongated curved rectangular rocker pushers at 2 and 4 o'clock.
 buildRockerPusher(root,1)
 buildRockerPusher(root,-1)

 // Signed knurled crown at 3 o'clock (r = 3.56, centered at z = 6.50, projecting to x = 25.80).
 const crown=groupAt(root,22.15,0,6.50)
 crown.rotation.y=pi/2
 put(crown,polar([[.01,-1.0],[2.55,-1.0],[2.55,.45],[3.32,.55]]),satin)
 const rib=(r:number,z:number,cut:number)=>({valley:[r-cut,z] as Pair,ridge:[r,z] as Pair})
 flutes(crown,28,[
  rib(3.38,.48,.05),rib(3.56,.78,.26),rib(3.56,2.84,.26),rib(3.38,3.10,.05)
 ],satin)
 put(crown,polar([[0,3.65],[2.4,3.58],[3.00,3.42],[3.32,3.14],[3.38,3.02]]),blasted)
 put(crown,new T.PlaneGeometry(5.2,5.2),crownMark,0,0,3.66).castShadow=false
}

const sym=(pts:Pair[]):Pair[]=>[...pts,...[...pts].reverse().map(([x,y]):Pair=>[-x,y])]

/** The date wheel in the angled window. */
const dateWheel=once(()=>sharedStd({roughness:.84,metalness:.03,envMapIntensity:.18,map:windowTex(2.6,2.04,{date:18},(c,roll)=>{
 c.fillStyle='#08090b';c.fillRect(-2,-2,4,4)
 c.fillStyle='#f4f6f8';c.textAlign='center';c.textBaseline='middle'
 c.font='400 1.62px "Helvetica Neue", Arial, sans-serif'
 roll('date',[-1.3,-1.02,2.6,2.04],value=>c.fillText(String(value),0,.08))
})}))

function dialwork(root:T.Object3D){
 const {dial:dialMat,tachy:tachyMat}=materials()
 const p=groupAt(root,0,0,DIAL_Z)

 const projectDial=(g:T.BufferGeometry,x=0,y=0)=>{
  const {position,uv}=g.attributes
  for(let i=0;i<position.count;i++)
   uv.setXY(i,.5+(position.getX(i)+x)/(DIAL_R*2),.5+(position.getY(i)+y)/(DIAL_R*2))
  put(p,g,dialMat,x,y).receiveShadow=true
 }

 // Main dial plate pierced with 3 real circular apertures for the recessed subdials.
 const plate=new T.Shape()
 plate.absarc(0,0,STEP_R,0,tau,false)
 const registers:[number,number,boolean][]=[[-SUB_X,0,false],[SUB_X,0,false],[0,SUB_6Y,true]]
 for(const [x,y] of registers){
  const hole=new T.Path()
  hole.absarc(x,y,SUB_R,0,tau,true)
  plate.holes.push(hole)
 }
 projectDial(new T.ShapeGeometry(plate,128))

 // Three recessed concentric-grooved subdial bowls (-0.22 mm below main dial plane).
 for(const [x,y] of registers){
  projectDial(polar([[0,-.22],[SUB_R-.26,-.22],[SUB_R-.12,-.16],[SUB_R,0]],0,0,96),x,y)
 }

 // Stepped outer 1/5-second minute track ring rising +0.34 mm above main dial.
 projectDial(polar([[STEP_R,0],[STEP_R+.08,.34],[DIAL_R,.38]],0,0,192))

 // Sloped black tachymeter chapter ring (r = 16.22..19.65, rising from +0.50 to +1.76 above dialZ).
 const tachyGeo=polar([[16.22,.50],[19.65,1.76]],0,0,192)
 const {position:tp,uv:tu}=tachyGeo.attributes
 for(let i=0;i<tp.count;i++)tu.setXY(i,.5+tp.getX(i)/(TACHY_R*2),.5+tp.getY(i)/(TACHY_R*2))
 put(p,tachyGeo,tachyMat).receiveShadow=true
 put(p,polar([[16.22,.36],[16.22,.52]],0,0,128),MAT.pvd)

 // Applied 3D silver-rimmed luminous baton hour markers.
 const lume=MAT.lumeGreen
 for(let i=0;i<12;i++){
  const h=groupAt(p,0,0,0,-i*pi/6)
  if(i===0){
   box(h,markerRim,0,12.76,.14,2.26,3.62,.28,.04)
   box(h,lume,0,12.76,.26,1.62,2.96,.11,.025)
  }else if(i%3===0){
   box(h,markerRim,0,14.00,.14,2.10,1.18,.28,.035)
   box(h,lume,0,14.00,.26,1.50,.62,.10,.02)
  }else{
   box(h,markerRim,0,12.84,.14,1.06,3.48,.28,.035)
   box(h,lume,0,12.84,.26,.62,2.94,.10,.02)
  }
 }

 // 3D bevelled surround around the angled 4:30 date aperture at (8.45, -8.46), rotated -pi/4 (+45 deg CW).
 const dd=groupAt(p,8.45,-8.46,0,-pi/4)
 const dOut=new T.Shape([new T.Vector2(-1.46,-1.18),new T.Vector2(1.46,-1.18),new T.Vector2(1.46,1.18),new T.Vector2(-1.46,1.18)])
 const dHole=new T.Path([new T.Vector2(-1.30,-1.02),new T.Vector2(-1.30,1.02),new T.Vector2(1.30,1.02),new T.Vector2(1.30,-1.02)])
 dOut.holes.push(dHole)
 put(dd,new T.PlaneGeometry(2.6,2.04),dateWheel(),0,0,.006).castShadow=false
 put(dd,new T.ExtrudeGeometry(dOut,{depth:.07,bevelEnabled:true,bevelThickness:.02,bevelSize:.02,bevelSegments:2}),dateFrameMat,0,0,.01)

 // Three subdial hands (6 o'clock drives running seconds via handAt!).
 for(const [x,y,isSeconds] of registers){
  const hand=isSeconds?handAt(p,'seconds',.28,0,x,y):groupAt(p,x,y,.28,0)
  slab(hand,sym([[.19,-.4],[.19,3.72],[.08,3.88]]),whitePaint,0,.09,.015)
  coin(p,handHub,.72,-.22,.64,x,y)
  coin(p,satin,.30,.42,.05,x,y)
  coin(p,MAT.darkVoid,.14,.47,.02,x,y)
 }

 // Main hour hand (10:09 pose = +56.5 deg CCW = 303.5 deg CW; length 10.0 mm).
 const hour=handAt(p,'hour',.68,56.5*pi/180)
 slab(hour,sym([[.42,.85],[.48,1.50]]),handHub,0,.13,.015)
 slab(hour,sym([[.55,1.35],[.54,8.95],[.06,10.00]]),whitePaint,0,.15,.02)
 slab(hour,sym([[.34,1.65],[.33,8.70],[.05,9.45]]),lume,.15,.05,.012)
 coin(hour,handHub,1.10,-.02,.18)

 // Main minute hand (10:09 pose = -56.5 deg CCW = 56.5 deg CW; length 14.35 mm).
 const minute=handAt(p,'minute',1.12,-56.5*pi/180)
 slab(minute,sym([[.38,.85],[.44,1.50]]),handHub,0,.13,.015)
 slab(minute,sym([[.51,1.35],[.49,13.15],[.06,14.35]]),whitePaint,0,.15,.02)
 slab(minute,sym([[.30,1.65],[.29,12.90],[.05,13.68]]),lume,.15,.05,.012)
 coin(minute,handHub,1.02,-.02,.18)

 // Central chronograph seconds hand: parked cleanly at 12 o'clock (angle = 0).
 const chrono=groupAt(p,0,0,1.55,0)
 slab(chrono,sym([[.26,0],[.36,-4.15],[.22,-4.45],[0,-4.52]]),whitePaint,0,.09,.015)
 slab(chrono,sym([[.15,0],[.13,8.85],[.74,10.55],[.10,12.25],[.05,14.65]]),whitePaint,0,.09,.015)
 slab(chrono,[[0,9.12],[.50,10.55],[0,11.98],[-.50,10.55]],lume,.09,.045,.01)
 coin(p,handHub,.84,.42,1.24)
 coin(p,satin,.38,1.66,.08)
 coin(p,MAT.darkVoid,.15,1.74,.02)
}

/** Bulova 96B258 hidden butterfly deployant clasp with twin rectangular push-buttons and engraved tuning fork. */
const bulovaButterfly=(pitch:number):ClaspStyle=>({
 half:0,
 build(space){
  const w=space.width/2,{top,low}=space
  const lock=space.piece('clasp-lock',6)
  lock.decal(materials().claspMark,5.4,6.4,pitch*.5,top+.09)
  lock.done()
  base(space,(top+low)/2,w+.08,[.85,6.2,1.75],satin)
  foldTwice(space)
 }
})

export function lunarpilot(a:number,b:number){
 const root=new T.Group()
 casework(root)
 dialwork(root)

 // Untapered 20 mm solid 3-link brushed steel bracelet (straight rows, phase = 0) with hidden butterfly clasp.
 fitBand(root,a,b,(band,a,b)=>{
  const thick=3.2,pitch=6.4
  const path=new BandPath(wristCurve(a,b,25.2,3.1,thick/2+.3))
  buildBracelet(band,{
   path,pitch,thick,arch:.42,roll:1.12,gap:.08,taper:1,
   columns:[
    {x:-7.30,width:5.40,face:satin,edge:polish,side:satin,bevel:.16},
    {x:0,width:9.20,face:satin,edge:polish,lift:.08,bevel:.18},
    {x:7.30,width:5.40,face:satin,edge:polish,side:satin,bevel:.16}
   ],
   endLink:{from:18.5,top:y=>lugTop(y)-.18,bend:23.2},
   clasp:bulovaButterfly(pitch)
  })
 })

 return root
}

export const models:Models={
 'bulova-lunar-pilot':lunarpilot
}
