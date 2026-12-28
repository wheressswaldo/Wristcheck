import * as T from 'three'
import {windowTex} from '../../calendar.ts'
import {engraving} from '../../clasp.ts'
import type {Piece} from '../../clasp.ts'
import {
 box,coin,flutes,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau
} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'

const {sin,cos,PI:pi}=Math
const {lerp}=T.MathUtils

const steel=metal('steel','polish')
const satin=metal('steel','satin')
const satinAcross=metal('steel','satinAcross')
const soft=metal('steel','soft')
const handSteel=MAT.steelHand
const rhodiumMarker=sharedStd({color:0xf7f9fc,roughness:.24,metalness:.18,envMapIntensity:1.10})
const brightLume=sharedStd({color:0xf8fafc,roughness:.32,metalness:.04,envMapIntensity:.48})

const ceramicMat=once(()=>{
 const tex=canvasTex(512,512,c=>{
  c.fillStyle='#1d2025';c.fillRect(0,0,512,512)
  const rand=seeded(301131)
  c.lineWidth=1.1
  for(let r=6;r<256;r+=1.35){
   const v=25+Math.floor(rand()*16)
   c.strokeStyle=`rgba(${v+12},${v+14},${v+18},0.22)`
   c.beginPath();c.arc(256,256,r,0,tau);c.stroke()
  }
 })
 return sharedStd({
  color:0x1b1e23,map:tex,roughness:.28,metalness:.14,envMapIntensity:.78
 })
})
const ceramicEdge=sharedStd({color:0x14161a,roughness:.14,metalness:.22,envMapIntensity:.95})
const resinMat=sharedStd({color:0x141518,roughness:.58,metalness:.04,envMapIntensity:.38})
const redLacquer=sharedStd({color:0xd81f26,roughness:.28,metalness:.06,envMapIntensity:.45})
const rubberGrip=sharedStd({color:0x121316,roughness:.76,metalness:0,envMapIntensity:.28})
const darkRotor=sharedStd({color:0x23262c,roughness:.36,metalness:.78,envMapIntensity:.85})

const DIAL_R=14.18
const REHAUT_OUT=16.34
const DIAL_Z=10.65
const CRYSTAL_Z=14.32
const TOTAL_H=14.50
const BAR_Y=23.1
const BAR_Z=4.65

// Draw Hublot's iconic slanted serifed H mark centered at (cx, cy) with given height h.
function drawHublotH(c:CanvasRenderingContext2D,cx:number,cy:number,h:number,color:string){
 c.save();c.translate(cx,cy)
 const k=h/100
 c.fillStyle=color
 // Two vertical posts with slight italic slant and hooked serifs
 c.beginPath()
 // Left post
 c.moveTo(-26*k,-50*k);c.lineTo(-8*k,-50*k);c.lineTo(-14*k,-8*k)
 c.lineTo(14*k,-8*k);c.lineTo(20*k,-50*k);c.lineTo(38*k,-50*k)
 c.lineTo(24*k,50*k);c.lineTo(6*k,50*k);c.lineTo(12*k,8*k)
 c.lineTo(-16*k,8*k);c.lineTo(-22*k,50*k);c.lineTo(-40*k,50*k)
 c.closePath();c.fill()
 // Curved signature tail arcs (top-right and bottom-left flourishes)
 c.strokeStyle=color;c.lineWidth=7.5*k;c.lineCap='round'
 c.beginPath();c.moveTo(16*k,-6*k);c.quadraticCurveTo(46*k,-14*k,50*k,-44*k);c.stroke()
 c.beginPath();c.moveTo(-18*k,6*k);c.quadraticCurveTo(-48*k,14*k,-52*k,44*k);c.stroke()
 c.restore()
}

// 3D machined titanium Hublot H-screw head at local origin (sits flush from z=0 to +0.07 mm).
function buildHScrew(parent:T.Object3D,x:number,y:number,z:number,r:number,angle=0){
 const g=groupAt(parent,x,y,z,angle)
 // Recessed dark counterbore rim
 coin(g,MAT.darkVoid,r*1.08,-.10,.13)
 // Authentic Hublot split-slot head: two semicircular titanium D-halves joined by a central bridge
 const bv=Math.min(.02,r*.04)
 const r0=r-bv,w=r*.17+bv,b=r*.24-bv
 const a0=Math.asin(w/r0),xr=r0*cos(a0)
 const head=new T.Shape()
 head.absarc(0,0,r0,a0,pi-a0,false)
 head.lineTo(-b,w);head.lineTo(-b,-w);head.lineTo(-xr,-w)
 head.absarc(0,0,r0,pi+a0,tau-a0,false)
 head.lineTo(b,-w);head.lineTo(b,w);head.closePath()
 put(g,new T.ExtrudeGeometry(head,{
  depth:.05,bevelEnabled:true,bevelThickness:.02,bevelSize:bv,bevelSegments:2
 }),soft)
}

/* ---------- Carbon-Fiber Dial & Chapter Ring ---------- */

const dialMat=once(()=>sharedStd({
 side:T.DoubleSide,roughness:.58,metalness:.14,envMapIntensity:.55,
 map:dialCanvas(2048,DIAL_R,c=>{
  // Deep jet-black base
  c.fillStyle='#050608';c.fillRect(-DIAL_R,-DIAL_R,DIAL_R*2,DIAL_R*2)

  // Stamped carbon-fiber checkerboard weave matching the real watch (subtle graphite twill vs deep matte black)
  const pitchX=1.271,pitchY=1.467,xOff=.254,yOff=.472
  const nx=Math.ceil(DIAL_R/pitchX)+2,ny=Math.ceil(DIAL_R/pitchY)+2
  for(let iy=-ny;iy<=ny;iy++){
   for(let ix=-nx;ix<=nx;ix++){
    const x0=ix*pitchX+xOff,y0=iy*pitchY+yOff
    if(Math.hypot(x0+pitchX*.5,y0+pitchY*.5)>DIAL_R+1.6)continue
    const bright=((ix+iy+1000)&1)===0
    if(bright){
     // Authentic subtle dark-graphite carbon-fiber weave (matches real photographs wb_front.png & 04_url.jpg)
     c.fillStyle='#0a0c0f'
     c.fillRect(x0+.03,y0+.03,pitchX-.07,pitchY-.07)
     c.fillStyle='#101318'
     for(let f=0;f<5;f++){
      c.fillRect(x0+.07+f*(pitchX-.14)/5,y0+.05,.11,pitchY-.12)
     }
    }else{
     // Deep matte black carbon square
     c.fillStyle='#050608'
     c.fillRect(x0,y0,pitchX-.02,pitchY-.02)
     c.fillStyle='#08090c'
     for(let f=0;f<4;f++){
      c.fillRect(x0+.05,y0+.10+f*(pitchY-.18)/4,pitchX-.10,.09)
     }
    }
   }
  }

  // Subtle radial vignette so outer carbon edge frames cleanly
  const vig=c.createRadialGradient(0,0,DIAL_R*.55,0,0,DIAL_R)
  vig.addColorStop(0,'rgba(0,0,0,0)')
  vig.addColorStop(1,'rgba(0,0,0,0.28)')
  c.fillStyle=vig;c.beginPath();c.arc(0,0,DIAL_R,0,tau);c.fill()

  // 3 recessed snailed matte-black subdials (y-down in canvas!)
  const drawSnailed=(sx:number,sy:number,sr:number)=>{
   c.save();c.translate(sx,sy)
   c.fillStyle='#060709';c.beginPath();c.arc(0,0,sr,0,tau);c.fill()
   c.strokeStyle='rgba(255,255,255,0.045)';c.lineWidth=.035
   for(let r=.65;r<sr-.15;r+=.15){
    c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
   }
   c.strokeStyle='rgba(255,255,255,0.05)';c.lineWidth=.06
   c.beginPath();c.arc(0,0,sr-.04,0,tau);c.stroke()
   c.restore()
  }

  // 9h Running seconds (-8.05, 0), R = 4.05 mm: clean white crosshair
  drawSnailed(-8.05,0,4.05)
  c.save();c.translate(-8.05,0)
  c.fillStyle='#f0f4f8'
  c.fillRect(-3.88,-.08,7.76,.16)
  c.fillRect(-.08,-3.88,.16,7.76)
  c.restore()

  // 3h 30-min chronograph (+8.05, 0), R = 4.70 mm: 30 ticks (deep crimson 1m, white 5m) + 30/10/20
  drawSnailed(8.05,0,4.70)
  c.save();c.translate(8.05,0)
  for(let i=0;i<30;i++){
   c.save();c.rotate(i*tau/30)
   if(i%10===0){
    c.fillStyle='#f2f5f8';c.fillRect(-.09,-4.50,.18,.68)
   }else if(i%5===0){
    c.fillStyle='#f2f5f8';c.fillRect(-.09,-4.50,.18,1.12)
   }else{
    c.fillStyle='#7e1b21';c.fillRect(-.045,-4.46,.09,.52)
   }
   c.restore()
  }
  c.fillStyle='#f6f8fa';c.textAlign='center';c.textBaseline='middle'
  c.font='600 1.52px "Arial Narrow",Arial,sans-serif'
  c.fillText('30',0,-2.65)
  c.fillText('10',2.25,1.25)
  c.fillText('20',-2.25,1.25)
  c.restore()

  // 6h 12-hour chronograph (0, +7.95 in canvas), R = 4.65 mm: 24 ticks (white hr, deep crimson half) + 12/4/8
  drawSnailed(0,7.95,4.65)
  c.save();c.translate(0,7.95)
  for(let i=0;i<24;i++){
   c.save();c.rotate(i*tau/24)
   if(i%8===0){
    c.fillStyle='#f2f5f8';c.fillRect(-.09,-4.45,.18,.68)
   }else if(i%4===0){
    c.fillStyle='#f2f5f8';c.fillRect(-.09,-4.45,.18,1.10)
   }else if(i%2===0){
    c.fillStyle='#7e1b21';c.fillRect(-.05,-4.42,.10,.62)
   }else{
    c.fillStyle='#7e1b21';c.fillRect(-.04,-4.42,.08,.42)
   }
   c.restore()
  }
  c.fillStyle='#f6f8fa';c.textAlign='center';c.textBaseline='middle'
  c.font='600 1.52px "Arial Narrow",Arial,sans-serif'
  c.fillText('12',0,-2.62)
  c.fillText('4',2.25,1.25)
  c.fillText('8',-2.25,1.25)
  c.restore()

  // Angled 4:30 date aperture at (+7.55, +7.45 in canvas), rotated +45° clockwise to match photo
  c.save();c.translate(7.55,7.45);c.rotate(pi/4)
  c.fillStyle='#242830';c.fillRect(-1.55,-1.35,3.10,2.70)
  c.restore()

  // Hublot H emblem & HUBLOT wordmark under 12 o'clock (canvas y is negative toward 12h)
  drawHublotH(c,0,-7.85,2.30,'#edf1f6')
  c.fillStyle='#f6f8fa';c.textAlign='center';c.textBaseline='middle'
  c.font='700 1.44px Arial,sans-serif'
  const letters='HUBLOT',xs=[-2.96,-1.70,-.48,.66,1.84,3.00]
  for(let i=0;i<letters.length;i++)c.fillText(letters[i],xs[i],-5.62)

  // Curved SWISS MADE flanking 6 o'clock
  c.fillStyle='#e4e8ee';c.font='600 .58px Arial,sans-serif'
  const swiss:[string,number][]=[
   ['S',-18.0],['W',-14.6],['I',-11.6],['S',-9.2],['S',-6.4],
   ['M',6.8],['A',10.2],['D',13.4],['E',16.4]
  ]
  for(const [ch,deg] of swiss){
   c.save();c.rotate(-deg*pi/180);c.fillText(ch,0,13.68);c.restore()
  }
 })
}))

/** The date wheel in the angled window. */
const dateWheel=once(()=>sharedStd({roughness:.58,metalness:.14,envMapIntensity:.55,map:windowTex(2.64,2.24,{date:12},(c,roll)=>{
 c.fillStyle='#050608';c.fillRect(-2,-2,4,4)
 c.fillStyle='#f6f8fa';c.textAlign='center';c.textBaseline='middle'
 c.font='600 1.75px Arial,sans-serif'
 roll('date',[-1.32,-1.12,2.64,2.24],value=>c.fillText(String(value),0,.06))
})}))

const rehautMat=once(()=>sharedStd({
 side:T.DoubleSide,roughness:.52,metalness:.06,envMapIntensity:.34,
 map:dialCanvas(2048,REHAUT_OUT,c=>{
  c.fillStyle='#06070a';c.fillRect(-REHAUT_OUT,-REHAUT_OUT,REHAUT_OUT*2,REHAUT_OUT*2)

  // 48 fine deep-crimson 1-minute radial ticks + 12 white tangential two-digit numerals (60, 05..55)
  const labels=['60','05','10','15','20','25','30','35','40','45','50','55']
  c.textAlign='center';c.textBaseline='middle'
  c.font='600 1.18px Arial,sans-serif'
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*tau/60)
   if(i%5===0){
    const lbl=labels[i/5]
    c.fillStyle='#eef1f5'
    if(i>=20&&i<=40){
     c.save();c.translate(0,-15.58);c.rotate(pi);c.fillText(lbl,0,0);c.restore()
    }else{
     c.fillText(lbl,0,-15.58)
    }
   }else{
    c.fillStyle='#781a20'
    c.fillRect(-.038,-15.86,.076,.92)
   }
   c.restore()
  }
 })
}))

/* ---------- 3D Applied Arabic Numerals & Hour Indices ---------- */

function extrudeDigit(parent:T.Object3D,ch:string,x:number,y:number,scale:number){
 // Bold rounded geometric numerals matching Hublot Big Bang's signature applied steel typography
 const s=scale
 const make=(outer:Pair[],holes:Pair[][]=[])=>{
  const shape=new T.Shape(outer.map(([px,py])=>new T.Vector2(px*s,py*s)))
  for(const h of holes)shape.holes.push(new T.Path(h.map(([px,py])=>new T.Vector2(px*s,py*s))))
  const g=new T.ExtrudeGeometry(shape,{depth:.30,bevelEnabled:true,bevelThickness:.045,bevelSize:.04,bevelSegments:2})
  put(parent,g,rhodiumMarker,x,y,.02)
 }
 if(ch==='1'){
  make([[-.22,.82],[.26,1.0],[.54,1.0],[.54,-1.0],[.06,-1.0],[.06,.48],[-.22,.36]])
 }else if(ch==='2'){
  make([
   [-.68,.42],[-.55,.82],[-.15,1.0],[.32,1.0],[.64,.80],[.74,.44],[.68,.06],[.38,-.24],
   [-.14,-.56],[.74,-.56],[.74,-1.0],[-.74,-1.0],[-.74,-.64],[.16,-.06],[.30,.18],[.28,.44],
   [.12,.58],[-.12,.58],[-.26,.42],[-.28,.24],[-.68,.24]
  ])
 }else if(ch==='4'){
  make(
   [[.10,1.0],[.56,1.0],[.56,-.22],[.82,-.22],[.82,-.60],[.56,-.60],[.56,-1.0],[.12,-1.0],[.12,-.60],[-.78,-.60],[-.78,-.18]],
   [[[.12,.42],[.12,-.22],[-.32,-.22]]]
  )
 }else if(ch==='8'){
  make(
   [
    [-.36,1.0],[.36,1.0],[.66,.80],[.72,.44],[.56,.12],[.36,.02],[.62,-.14],[.76,-.48],[.66,-.84],[.34,-1.0],
    [-.34,-1.0],[-.66,-.84],[-.76,-.48],[-.62,-.14],[-.36,.02],[-.56,.12],[-.72,.44],[-.66,.80]
   ],
   [
    [[-.18,.64],[.18,.64],[.28,.46],[.18,.22],[-.18,.22],[-.28,.46]],
    [[-.22,-.18],[.22,-.18],[.32,-.44],[.22,-.66],[-.22,-.66],[-.32,-.44]]
   ]
  )
 }else if(ch==='0'){
  make(
   [[-.34,1.0],[.34,1.0],[.66,.74],[.74,0],[.66,-.74],[.34,-1.0],[-.34,-1.0],[-.66,-.74],[-.74,0],[-.66,.74]],
   [[[-.20,.60],[.20,.60],[.30,0],[.20,-.60],[-.20,-.60],[-.30,0]]]
  )
 }
}

function buildMarkers(dial:T.Group){
 // Applied brushed rhodium Arabic numerals: 12, 2, 4, 8, 10 (matched to real watch proportions)
 extrudeDigit(dial,'1',-1.44,12.02,1.82)
 extrudeDigit(dial,'2',1.00,12.02,1.82)
 extrudeDigit(dial,'2',10.52,6.26,1.78)
 extrudeDigit(dial,'4',10.52,-5.96,1.78)
 extrudeDigit(dial,'8',-10.58,-5.96,1.78)
 extrudeDigit(dial,'1',-11.28,6.28,1.78)
 extrudeDigit(dial,'0',-8.86,6.28,1.78)

 // Applied brushed rhodium radial batons at 1, 5, 7, 11 o'clock
 for(const hr of [1,5,7,11]){
  const g=groupAt(dial,0,0,0,-hr*pi/6)
  box(g,rhodiumMarker,0,11.88,.18,1.22,3.12,.36,.05)
 }
 // Small square markers at 3, 6, 9 o'clock outside the subdials
 box(dial,rhodiumMarker,-13.38,0,.18,1.06,.98,.34,.05)
 box(dial,rhodiumMarker,13.45,0,.18,.90,.94,.34,.05)
 box(dial,rhodiumMarker,0,-13.38,.18,1.14,1.08,.34,.05)
}

/* ---------- Hands ---------- */

function buildHands(dial:T.Group){
 const lume=MAT.whiteLume

 // Subdial hands: 9h (running seconds, animated), 3h (30-min), 6h (12-hr) — grounded solidly into dial!
 const subSpecs:[number,number,number,number,boolean][]=[
  [-8.05,0,3.30,0,true],
  [8.05,0,3.50,0,false],
  [0,-7.95,3.50,0,false]
 ]
 for(const [sx,sy,len,ang,isSec] of subSpecs){
  const h=isSec?handAt(dial,'seconds',.38,ang,sx,sy):groupAt(dial,sx,sy,.38,ang)
  slab(h,mirror([[.36,-.45],[.38,len-.55],[.06,len]]),brightLume,.02,.13,.02)
  coin(h,steel,.62,-.40,.60)
  coin(h,MAT.darkVoid,.16,.20,.03)
 }

 // Hour hand: semi-skeletonized brushed/polished baton (open inner cutout + white lume outer half)
 const hr=handAt(dial,'hour',.76,55*pi/180)
 const hrOuter=mirror([[.92,-1.55],[.98,7.80],[.06,9.52]])
 const hrCut:Pair[]=[[-.46,1.95],[.46,1.95],[.46,4.65],[-.46,4.65]]
 const hrLume:Pair[]=[[-.52,5.05],[.52,5.05],[.52,7.62],[0,8.68],[-.52,7.62]]
 put(hr,shapeWithHoles(hrOuter,[hrCut,hrLume],.16,.025),rhodiumMarker)
 slab(hr,hrLume,lume,.03,.13,.01)
 put(hr,polar([[0,.24],[1.56,.24],[1.68,.12],[1.68,0]],0,0,64),rhodiumMarker)

 // Minute hand: longer semi-skeletonized baton reaching inner chapter ring
 const mn=handAt(dial,'minute',1.16,-51*pi/180)
 const mnOuter=mirror([[.80,-1.45],[.82,12.88],[.06,14.36]])
 const mnCut:Pair[]=[[-.38,2.10],[.38,2.10],[.38,5.75],[-.38,5.75]]
 const mnLume:Pair[]=[[-.44,6.15],[.44,6.15],[.44,12.70],[0,13.56],[-.44,12.70]]
 put(mn,shapeWithHoles(mnOuter,[mnCut,mnLume],.16,.025),rhodiumMarker)
 slab(mn,mnLume,lume,.03,.13,.01)
 put(mn,polar([[0,.24],[1.32,.24],[1.42,.12],[1.42,0]],0,0,64),rhodiumMarker)

 // Central chronograph seconds hand: RED pointer shaft + polished steel Hublot H counterweight
 const chrono=groupAt(dial,0,0,1.52,0)
 slab(chrono,mirror([[.22,-2.25],[.17,6.0],[.09,14.95]]),redLacquer,.02,.10,.012)
 // Metallic steel Hublot H counterweight centered at y = -3.75 mm
 const hw=groupAt(chrono,0,-3.75,0)
 box(hw,handSteel,-.56,0,.06,.30,2.85,.10,.02)
 box(hw,handSteel,.56,0,.06,.30,2.85,.10,.02)
 box(hw,handSteel,0,0,.06,1.25,.30,.10,.02)
 // Stylized diagonal flourishes of the Hublot H counterweight
 slab(hw,[[.42,.08],[1.22,.48],[1.48,1.35],[1.26,1.42],[1.02,.65],[.42,.32]],handSteel,.02,.10,.015)
 slab(hw,[[-.42,-.08],[-1.22,-.48],[-1.48,-1.35],[-1.26,-1.42],[-1.02,-.65],[-.42,-.32]],handSteel,.02,.10,.015)
 // Center pinion cap (white/silver hub ring + tiny dark center)
 coin(dial,steel,.76,1.46,.22)
 coin(dial,redLacquer,.34,1.68,.06)
}

/* ---------- Sandwich Case, Hooded Lugs, Ceramic Bezel, Crown & Pushers ---------- */

function buildCase(root:T.Group){
 // Main brushed stainless steel cylindrical midcase + underside caseback step (strictly >= z=0.22 so caseback screws clear wrist!)
 put(root,polar([
  [13.8,.24],[18.6,.24],[20.6,1.05],[21.25,2.20],
  [21.85,3.25],[21.85,10.55],[21.50,10.94],[16.0,10.94],[16.0,9.8],[13.8,9.8]
 ],0,0,160),satin)

 // Black composite resin sandwich ring & textured Kevlar-look bezel collar (clear of midcase top & bezel bottom!)
 put(root,polar([
  [20.86,11.06],[21.52,11.06],[21.62,10.92],[21.55,10.35],
  [22.12,9.60],[22.12,4.10],[21.60,3.20],[21.35,3.20]
 ],0,0,160),resinMat)

 // Iconic left (9h) and right (3h) black composite resin lateral ears (beveled outer width = exactly 47.00 mm!)
 for(const sx of [-1,1]){
  const earShape=new T.Shape()
  const pts:Pair[]=[
   [sx*20.1,9.35],[sx*21.65,7.35],[sx*22.80,5.85],[sx*23.18,2.80],
   [sx*23.18,-2.80],[sx*22.80,-5.85],[sx*21.65,-7.35],[sx*20.1,-9.35]
  ]
  const ordered=sx>0?pts:[...pts].reverse()
  earShape.moveTo(ordered[0][0],ordered[0][1])
  for(let i=1;i<ordered.length;i++)earShape.lineTo(ordered[i][0],ordered[i][1])
  earShape.closePath()
  put(root,new T.ExtrudeGeometry(earShape,{
   depth:6.70,bevelEnabled:true,bevelThickness:.36,bevelSize:.32,bevelSegments:3
  }),resinMat,0,0,4.15)
  // Two small titanium screws on each lateral ear (flush on the 11.21 mm resin ear top)
  for(const sy of [-1,1]){
   buildHScrew(root,sx*21.85,sy*5.35,11.19,.54,0)
  }
 }

 // Two-plane faceted hooded integrated lugs (12h and 6h, spanning y = ±27.0 mm)
 // Flat upper deck out to y = 22.3 mm, crisp fold sloping down to y = 27.0 mm (clearing the 23.4 mm strap on 13–22 cm wrists)
 const HOOD_Y0=18.4,HOOD_BEND=22.3,HOOD_END=27.0
 const HOOD_Z0=11.00,HOOD_Z1=10.92,HOOD_Z2=8.45
 const hoodTop=(y:number)=>y<=HOOD_BEND
  ?lerp(HOOD_Z0,HOOD_Z1,(y-HOOD_Y0)/(HOOD_BEND-HOOD_Y0))
  :lerp(HOOD_Z1,HOOD_Z2,(y-HOOD_BEND)/(HOOD_END-HOOD_BEND))
 const hoodTilt=Math.atan2(HOOD_Z1-HOOD_Z2,HOOD_END-HOOD_BEND)
 const bw=.72,bh=1.05,topDrop=.10
 const rearWing:[number,number,number,number,number][]=[
  [10.0,14.8,19.15,10.94,3.25],
  [14.0,12.2,16.95,10.94,3.25],
  [18.0,9.56,14.65,10.94,3.25],
  [20.2,9.56,13.75,10.92,4.60],
  [21.4,9.56,13.32,10.91,6.10],
  [HOOD_BEND,9.56,13.05,10.90,6.55]
 ]
 const frontWing:[number,number,number,number,number][]=[
  [HOOD_BEND,9.56,13.05,10.90,6.55],
  [24.7,9.56,12.72,9.65,6.25],
  [26.85,9.56,12.55,8.45,5.95]
 ]

 for(const sy of [-1,1]){
  // Flanking steel lug wings (split at y = 22.3 mm for crisp two-plane facet shading)
  for(const sx of [-1,1]){
   for(const span of [rearWing,frontWing]){
    const ny=span.length-1
    const topG=grid(6,ny,(u,v)=>{
     const [y,xi,xo,zt]=span[Math.round(v*ny)]
     return [sx*lerp(xi,xo-bw,u),sy*y,zt-u*topDrop]
    })
    ensureFacing(topG,[0,0,1])
    put(root,topG,satin)

    const chamG=grid(4,ny,(u,v)=>{
     const [y,,xo,zt]=span[Math.round(v*ny)]
     return [sx*lerp(xo-bw,xo,u),sy*y,lerp(zt-topDrop,zt-bh,u)]
    })
    ensureFacing(chamG,[sx*.65,sy*.15,.72])
    put(root,chamG,steel)

    const flkG=grid(4,ny,(u,v)=>{
     const [y,,xo,zt,zb]=span[Math.round(v*ny)]
     return [sx*xo,sy*y,lerp(zt-bh,zb,u)]
    })
    ensureFacing(flkG,[sx,sy*.2,0])
    put(root,flkG,satin)

    const botG=grid(4,ny,(u,v)=>{
     const [y,xi,xo,,zb]=span[Math.round(v*ny)]
     return [sx*lerp(xi,xo,u),sy*y,zb]
    })
    ensureFacing(botG,[0,0,-1])
    put(root,botG,soft)

    const inG=grid(4,ny,(u,v)=>{
     const [y,xi,,zt,zb]=span[Math.round(v*ny)]
     return [sx*xi,sy*y,lerp(zt,zb,u)]
    })
    ensureFacing(inG,[-sx,0,0])
    put(root,inG,steel)
   }

   // Watertight 5-vertex beveled end cap matching the exact wing cross-section at y = 26.85 mm
   const [yEnd,xi,xo,zt,zb]=frontWing[frontWing.length-1]
   const capPts:Pair[]=[[sx*xi,zb],[sx*xo,zb],[sx*xo,zt-bh],[sx*(xo-bw),zt-topDrop],[sx*xi,zt]]
   const capOrdered=sx>0?capPts:[...capPts].reverse()
   const capShape=new T.Shape()
   capShape.moveTo(capOrdered[0][0],capOrdered[0][1])
   for(let i=1;i<capOrdered.length;i++)capShape.lineTo(capOrdered[i][0],capOrdered[i][1])
   capShape.closePath()
   const cap=new T.ShapeGeometry(capShape)
   cap.rotateX(pi/2)
   cap.translate(0,sy*yEnd,0)
   ensureFacing(cap,[0,sy,0])
   put(root,cap,steel)
  }

  // Central vertically-brushed rectangular lug hood (x = ±9.38 mm, crisp two-plane fold at y = 22.3 mm)
  const hw=9.38
  const hoodSpans:[number,number,number][][]=[
   [[HOOD_Y0,HOOD_Z0,6.85],[HOOD_BEND,HOOD_Z1,6.85]],
   [[HOOD_BEND,HOOD_Z1,6.85],[24.7,hoodTop(24.7),6.40],[HOOD_END,HOOD_Z2,6.00]]
  ]
  for(const span of hoodSpans){
   const nh=span.length-1
   const hTop=grid(10,nh,(u,v)=>{
    const [y,zt]=span[Math.round(v*nh)]
    return [lerp(-hw,hw,u),sy*y,zt]
   })
   ensureFacing(hTop,[0,0,1])
   put(root,hTop,satin)

   const hBot=grid(8,nh,(u,v)=>{
    const [y,,zb]=span[Math.round(v*nh)]
    return [lerp(-hw,hw,u),sy*y,zb]
   })
   ensureFacing(hBot,[0,0,-1])
   put(root,hBot,soft)

   for(const sx of [-1,1]){
    const hSide=grid(3,nh,(u,v)=>{
     const [y,zt,zb]=span[Math.round(v*nh)]
     return [sx*hw,sy*y,lerp(zt,zb,u)]
    })
    ensureFacing(hSide,[sx,0,0])
    put(root,hSide,steel)
   }
  }
  const hEnd=grid(10,3,(u,v)=>[lerp(-hw,hw,u),sy*HOOD_END,lerp(HOOD_Z2,6.00,v)])
  ensureFacing(hEnd,[0,sy,0])
  put(root,hEnd,steel)

  // Flush recessed dark shadow seam floor in the 0.18 mm channel between central hood and outer wings
  const seamYs=[18.6,HOOD_BEND,26.85]
  for(const sx of [-1,1]){
   const seamG=grid(2,2,(u,v)=>{
    const y=seamYs[Math.round(v*2)]
    return [sx*lerp(hw-.02,9.58,u),sy*y,hoodTop(y)-.24]
   })
   ensureFacing(seamG,[0,0,1])
   put(root,seamG,resinMat)
  }

  // Fitted black composite resin lug-pocket bridge tucked behind the rolled strap end (y <= 21.25, zero strap overlap)
  box(root,resinMat,0,sy*19.8,4.98,18.7,2.85,3.15,.08)

  // Two large titanium H-screws seated flush on the sloped front facet of each lug hood
  const screwY=24.55
  const screwZ=hoodTop(screwY)
  for(const sx of [-1,1]){
   const sg=groupAt(root,sx*5.45,sy*screwY,screwZ)
   sg.rotation.x=-sy*hoodTilt
   buildHScrew(sg,0,0,.01,1.15,0)
  }
 }

 // Black Ceramic Bezel (satin flat top + polished angled outer bevel + inner lip, zero Z-overlap!)
 put(root,polar([
  [16.32,13.55],[16.32,13.98],[16.72,14.18],[20.18,14.18]
 ],0,0,192),ceramicMat())
 put(root,polar([
  [20.18,14.18],[20.85,12.82],[20.85,11.18]
 ],0,0,192),ceramicEdge)

 // 6 signature titanium H-screws on the black ceramic bezel (12, 2, 4, 6, 8, 10 o'clock!)
 for(let i=0;i<6;i++){
  const ang=i*pi/3 // 0 = 12h (+Y), 60° = 2h, etc.
  const sx=sin(ang)*18.50,sy=cos(ang)*18.50
  buildHScrew(root,sx,sy,14.19,1.24,-ang)
 }

 // Crown at 3 o'clock (steel core + black grooved rubber grip ring + raised Hublot H cap)
 const crown=groupAt(root,22.8,0,7.15)
 crown.rotation.y=pi/2
 put(crown,polar([[0,0],[3.05,0],[3.05,.55]],0,0,48),steel)
 const crib=(r:number,z:number,cut:number)=>({valley:[r-cut,z] as Pair,ridge:[r,z] as Pair})
 flutes(crown,24,[crib(3.48,.45,.25),crib(3.75,.85,.32),crib(3.75,2.75,.32),crib(3.48,3.10,.25)],steel)
 // Black rubber center band wrapped around crown waist
 put(crown,polar([[3.80,1.05],[3.84,1.20],[3.84,2.45],[3.80,2.60]],0,0,64),rubberGrip)
 // Crown end cap with raised polished H
 put(crown,polar([[3.48,3.10],[3.22,3.32],[0,3.35]],0,0,48),steel)
 box(crown,satin,-.52,0,3.38,.28,2.1,.12,.02)
 box(crown,satin,.52,0,3.38,.28,2.1,.12,.02)
 box(crown,satin,0,0,3.38,1.15,.28,.12,.02)

 // Rectangular Chronograph Pushers at 2h & 4h (±32.5° from 3h) with black rubber pads
 for(const sy of [1,-1]){
  const ang=sy*32.5*pi/180
  const pg=groupAt(root,cos(ang)*21.3,sin(ang)*21.3,7.25,ang)
  // Brushed steel rectangular pusher body
  box(pg,satin,1.05,0,0,3.40,6.25,3.45,.24)
  // Black textured rubber push-face cap on the outer tip
  box(pg,rubberGrip,2.62,0,0,.78,5.55,2.80,.18)
 }
}

// Helper to ensure a BufferGeometry's outward triangle winding matches desired normal direction.
function ensureFacing(g:T.BufferGeometry,dir:[number,number,number]){
 const pos=g.attributes.position,idx=g.index
 if(!idx)return
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 let dot=0
 for(let i=0;i<idx.count;i+=3){
  a.fromBufferAttribute(pos,idx.getX(i))
  b.fromBufferAttribute(pos,idx.getX(i+1))
  c.fromBufferAttribute(pos,idx.getX(i+2))
  b.sub(a);c.sub(a);b.cross(c)
  dot+=b.x*dir[0]+b.y*dir[1]+b.z*dir[2]
 }
 if(dot<0){
  for(let i=0;i<idx.count;i+=3){
   const tmp=idx.getX(i+1)
   idx.setX(i+1,idx.getX(i+2))
   idx.setX(i+2,tmp)
  }
  idx.needsUpdate=true
 }
 g.computeVertexNormals()
}

/* ---------- Exhibition Caseback (HUB4100 + Skeletonized Tungsten Rotor) ---------- */

const backRingMat=once(()=>sharedStd({
 roughness:.34,metalness:.86,envMapIntensity:.85,
 map:dialCanvas(1024,20.5,c=>{
  c.fillStyle='#bfc5ce';c.fillRect(-20.5,-20.5,41,41)
  // Subtle circular satin graining
  const rand=seeded(4100)
  for(let r=13.6;r<20.2;r+=.16){
   c.strokeStyle=rand()>.5?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.06)'
   c.lineWidth=.08
   c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
  }
  const arcText=(text:string,r:number,a0:number,step:number,bottom:boolean)=>{
   c.fillStyle='#3d424a';c.textAlign='center';c.textBaseline='middle'
   c.font='700 1.45px Arial,sans-serif'
   const mid=(text.length-1)/2
   for(let i=0;i<text.length;i++){
    const a=a0+(i-mid)*(bottom?-step:step)
    c.save();c.rotate(a)
    c.fillText(text[i],0,bottom?r:-r)
    c.restore()
   }
  }
  arcText('HUBLOT',16.9,0,.115,false)
  arcText('BIG BANG',16.9,0,.112,true)
  c.font='600 1.05px Arial,sans-serif'
  arcText('WATER RESISTANT 100M',15.4,-pi/2,.085,false)
  arcText('STAINLESS STEEL',15.4,pi/2,.085,false)
 })
}))

const movementMat=once(()=>sharedStd({
 roughness:.42,metalness:.76,envMapIntensity:.75,
 map:dialCanvas(1024,13.6,c=>{
  c.fillStyle='#5c616a';c.beginPath();c.arc(0,0,13.6,0,tau);c.fill()
  // Machine perlage on baseplate
  c.strokeStyle='rgba(255,255,255,0.16)';c.lineWidth=.08
  for(let r=1.5;r<13.2;r+=1.55){
   const cnt=Math.max(6,Math.round(tau*r/1.55))
   for(let i=0;i<cnt;i++){
    const a=i*tau/cnt
    c.beginPath();c.arc(cos(a)*r,sin(a)*r,.9,0,tau);c.stroke()
   }
  }
  // Brushed bridges with Geneva-style stripes
  c.fillStyle='#8c939e'
  c.beginPath();c.arc(-3.5,-2.5,5.8,0,tau);c.fill()
  c.beginPath();c.arc(4.2,2.2,5.0,0,tau);c.fill()
  // Golden balance wheel + brass gears
  c.strokeStyle='#caa44c';c.lineWidth=.72
  c.beginPath();c.arc(-5.2,5.8,3.2,0,tau);c.stroke()
  c.strokeStyle='#b89038';c.lineWidth=.45
  c.beginPath();c.arc(5.4,-4.8,2.6,0,tau);c.stroke()
  // Ruby jewels & blued screws
  for(const [jx,jy] of [[-5.2,5.8],[0,0],[5.4,-4.8],[-4.1,-4.2],[4.2,3.5]]){
   c.fillStyle='#c41845';c.beginPath();c.arc(jx,jy,.68,0,tau);c.fill()
  }
  for(const [bx,by] of [[-7.2,-1.4],[-1.5,-7.5],[7.4,1.2],[1.6,7.6],[-2.2,3.2],[3.2,-2.2]]){
   c.fillStyle='#3b424d';c.beginPath();c.arc(bx,by,.55,0,tau);c.fill()
  }
 })
}))

function buildBack(root:T.Group){
 const back=groupAt(root,0,0,.22)
 back.rotation.y=pi

 // Outer engraved steel caseback ring
 const ring=new T.RingGeometry(13.5,20.4,128)
 const {position,uv}=ring.attributes
 for(let i=0;i<position.count;i++){
  uv.setXY(i,position.getX(i)/41+.5,position.getY(i)/41+.5)
 }
 put(back,ring,backRingMat(),0,0,.02)

 // 6 caseback screws around perimeter (top stays flush above z=0 so zero wrist sink!)
 for(let i=0;i<6;i++){
  const a=i*pi/3+pi/6
  buildHScrew(back,sin(a)*18.9,cos(a)*18.9,.03,.95,-a)
 }

 // Recessed HUB4100 movement plate
 put(back,new T.CircleGeometry(13.55,96),movementMat(),0,0,-1.45)

 // Hublot signature dark-coated skeletonized tungsten rotor
 const rotor=groupAt(back,0,0,-.90,.55)
 const rShape=new T.Shape()
 rShape.absarc(0,0,12.6,pi*1.08,pi*1.92,false)
 rShape.lineTo(2.4,-.4);rShape.absarc(0,0,2.4,0,pi,false);rShape.closePath()
 // 3 skeletonized cutouts in the rotor web
 for(const ang of [1.26*pi,1.50*pi,1.74*pi]){
  const hole=new T.Path()
  const r0=4.2,r1=9.2,da=.13
  hole.moveTo(cos(ang-da)*r0,sin(ang-da)*r0)
  hole.lineTo(cos(ang-da)*r1,sin(ang-da)*r1)
  hole.lineTo(cos(ang+da)*r1,sin(ang+da)*r1)
  hole.lineTo(cos(ang+da)*r0,sin(ang+da)*r0)
  hole.closePath()
  rShape.holes.push(hole)
 }
 put(rotor,new T.ExtrudeGeometry(rShape,{depth:.36,bevelEnabled:true,bevelThickness:.04,bevelSize:.04,bevelSegments:2}),darkRotor)
 coin(rotor,satin,2.35,.22,.28)
 coin(rotor,MAT.darkVoid,.75,.50,.06)

 // Exhibition sapphire glass
 put(back,new T.CircleGeometry(13.55,96),MAT.crystal,0,0,-.12).renderOrder=1
}

/* ---------- Structured Quadrille Rubber Strap & Twin-Trigger Deployant Clasp ---------- */

const hublotRubber=once(()=>{
 const size=512
 const bump=canvasTex(size,size,c=>{
  c.fillStyle='#444444';c.fillRect(0,0,size,size)
  // Two deep vertical channels splitting strap into 3 columns of diamond/quadrille studs
  const colW=size/3
  for(let col=0;col<3;col++){
   const xStart=col*colW+20,xEnd=(col+1)*colW-20
   const nCols=4,cellW=(xEnd-xStart)/nCols,cellH=cellW*1.12
   const nRows=Math.ceil(size/cellH)+1
   for(let r=0;r<nRows;r++){
    for(let k=0;k<nCols;k++){
     const cx=xStart+(k+.5)*cellW,cy=(r+.5)*cellH
     // Raised faceted diamond/pyramid stud
     c.fillStyle='#c8c8c8'
     c.beginPath()
     c.moveTo(cx,cy-cellH*.46)
     c.lineTo(cx+cellW*.46,cy)
     c.lineTo(cx,cy+cellH*.46)
     c.lineTo(cx-cellW*.46,cy)
     c.closePath();c.fill()
     c.fillStyle='#efefef'
     c.beginPath()
     c.moveTo(cx,cy-cellH*.22)
     c.lineTo(cx+cellW*.22,cy)
     c.lineTo(cx,cy+cellH*.22)
     c.lineTo(cx-cellW*.22,cy)
     c.closePath();c.fill()
    }
   }
  }
  // Two crisp longitudinal channels
  c.fillStyle='#101010'
  c.fillRect(colW-15,0,30,size)
  c.fillRect(colW*2-15,0,30,size)
 })
 bump.wrapS=bump.wrapT=T.RepeatWrapping
 bump.repeat.set(1,5.5)
 bump.colorSpace=T.NoColorSpace
 return sharedStd({
  color:0x17181c,bumpMap:bump,bumpScale:1.45,
  roughness:.66,metalness:0,envMapIntensity:.38
 })
})

let claspStamp:T.MeshStandardMaterial|undefined
const CLASP_PEG_AT=5.2

function hublotBuckle(cover:Piece,inner:number,base:number){
 const out=inner+1.45
 const climb=(s:number)=>.95*(10.8-s)/14.5
 // Brushed steel side rails wrapping around the rubber strap
 for(const side of [-1,1]){
  const xs:[number,number]=side<0?[-out,-inner+.1]:[inner-.1,out]
  cover.tile({x:xs,s:[-4.5,11.2],top:base+1.55,low:base-1.85,face:satin,edge:steel,bevel:.22,rise:climb})
 }
 // Wide satin-brushed rectangular Hublot deployant cover plate
 cover.tile({
  x:[-out,out],s:[-3.8,11.0],
  top:base+1.72,low:base+.28,
  face:satinAcross,edge:steel,bevel:.26,rise:climb
 })
 // Twin rectangular push-button release triggers flanking the cover
 cover.pushers(4.2,base+.12,out+.30,[1.45,4.2,1.65],steel)

 // Two small H-screws on the clasp cover plate (matching 06_url.jpg)
 for(const sx of [-1,1]){
  const sy=7.8,sz=base+1.73+climb(sy)
  const sm=cover.mount(sy,sz,sx*(out-2.3))
  const sg=groupAt(sm,0,0,0)
  sg.rotation.x=-Math.atan(.95/14.5)
  buildHScrew(sg,0,0,.01,.78,0)
 }

 // Crisp engraved HUBLOT / GENEVE on the brushed cover plate
 claspStamp??=engraving(16.0,8.2,c=>{
  c.fillStyle='#595f68';c.textAlign='center';c.textBaseline='middle'
  c.font='700 3.0px Arial,sans-serif'
  c.fillText('HUBLOT',0,-1.25)
  c.font='600 1.45px Arial,sans-serif'
  c.fillText('GENEVE',0,1.75)
 },0xd4d8de)
 const decY=2.4,decH=base+1.76+climb(decY)
 const dec=new T.Mesh(new T.PlaneGeometry(16.0,8.2),claspStamp)
 dec.rotation.x=-Math.atan(.95/14.5)
 cover.mount(decY,decH).add(dec)
}

/* ---------- Main Model ---------- */

export function hublotBigBang44(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildBack(root)

 const dial=groupAt(root,0,0,DIAL_Z)
 // Flat stamped carbon-fiber dial disc
 put(dial,new T.CircleGeometry(DIAL_R,128),dialMat()).receiveShadow=true
 put(groupAt(dial,7.55,-7.45,.006,-pi/4),new T.PlaneGeometry(2.64,2.24),dateWheel()).castShadow=false

 // Sloped black chapter ring (rehaut) rising from DIAL_R to REHAUT_OUT
 const rehaut=polar([[DIAL_R,0],[REHAUT_OUT,2.75]],0,0,160)
 const rp=rehaut.attributes.position,ruv=rehaut.attributes.uv
 for(let i=0;i<rp.count;i++){
  ruv.setXY(i,rp.getX(i)/(REHAUT_OUT*2)+.5,rp.getY(i)/(REHAUT_OUT*2)+.5)
 }
 put(dial,rehaut,rehautMat()).receiveShadow=true

 buildMarkers(dial)
 buildHands(dial)

 // Flat sapphire crystal with subtle chamfered rim (strictly above rehaut & inner bezel step!)
 put(root,polar([
  [0,TOTAL_H],[15.96,TOTAL_H],[16.30,CRYSTAL_Z],[16.30,CRYSTAL_Z-.20]
 ],0,0,128),MAT.crystal).renderOrder=1

 // Structured vulcanized rubber strap with minderless twin-trigger steel deployant clasp
 fitBand(root,a,b,(band,a,b)=>{
  buildStrap(band,{
   path:new BandPath(wristCurve(a,b,BAR_Y,BAR_Z,1.6)),
   width:23.4,buckleWidth:20.0,thick:3.45,padding:.35,round:.24,rolled:true,taper:54,
   material:hublotRubber(),
   loops:[],
   holes:{pitch:6.5,from:-CLASP_PEG_AT,before:4,after:2,shape:()=>new T.CircleGeometry(.88,20)},
   buckle:{metal:steel,bow:()=>0,bar:4.2,depth:1.6,bent:{at:CLASP_PEG_AT,build:hublotBuckle}},
   deployant:{metal:steel,matt:satin,folds:1,length:34,buttons:false}
  })
 })

 return root
}

export const models:Models={
 'hublot-big-bang-44':hublotBigBang44
}
