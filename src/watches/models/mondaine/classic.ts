import * as T from 'three'
import {buildLugs,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {coin,groupAt,handAt,polar,put,slab,tau} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {MONDAINE} from '../../print/mondaine-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {PI:pi}=Math
const {steel,steelSatin}=MAT

// Mondaine Official Swiss Railways Classic 36 mm (Ref. A660.30314.11SBBV).
// 36.0 x 43.0 x 7.5 mm polished 316L steel cylindrical case, straight drilled 18 mm bar lugs,
// signature red-cap "M" crown, flat hardened mineral crystal, Ronda 513 Swiss quartz,
// stitchless black vegan grape-leather strap with red lining and engraved MONDAINE steel pin buckle.

const DIAL=15.54,DIAL_Z=5.45

const rehautSteel=sharedStd({color:0xf3f5f7,metalness:.30,roughness:.32,envMapIntensity:1.05})
const blackHand=sharedStd({color:0x0b0b0c,roughness:.54,metalness:0,envMapIntensity:.16})
const redHand=sharedStd({color:0xe01b16,roughness:.36,metalness:.04,envMapIntensity:.36})
const redCrownCap=once(()=>{
 const map=canvasTex(256,256,c=>{
  c.fillStyle='#cc1e1a';c.fillRect(0,0,256,256)
  // Crisp white Mondaine "M" emblem on the red crown face
  c.strokeStyle='#f5f5f5';c.lineWidth=24;c.lineJoin='miter';c.lineCap='butt'
  c.beginPath()
  c.moveTo(64,178);c.lineTo(82,78);c.lineTo(128,144);c.lineTo(174,78);c.lineTo(192,178)
  c.stroke()
 })
 return sharedStd({map,roughness:.34,metalness:.04,envMapIntensity:.42})
})

/** Draw the official SBB CFF FFS double-arrow Swiss cross emblem in a red rectangle. */
function drawSbbEmblem(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number){
 c.fillStyle='#dc1e18'
 c.fillRect(x,y,w,h)
 const cx=x+w/2,cy=y+h/2
 c.fillStyle='#fafafa'
 // Vertical Swiss cross bar
 const vw=h*.165,vh=h*.66
 c.fillRect(cx-vw/2,cy-vh/2,vw,vh)
 // Horizontal central bar spanning between arrowheads
 const hh=h*.165,hw=w*.58
 c.fillRect(cx-hw/2,cy-hh/2,hw,hh)
 // Left & right chevron arrowheads
 const tip=w*.40,inner=w*.20,wing=h*.33,st=h*.155
 for(const s of [-1,1]){
  c.beginPath()
  c.moveTo(cx+s*tip,cy)
  c.lineTo(cx+s*inner,cy-wing)
  c.lineTo(cx+s*(inner-st*.85),cy-wing)
  c.lineTo(cx+s*(tip-st*1.15),cy)
  c.lineTo(cx+s*(inner-st*.85),cy+wing)
  c.lineTo(cx+s*inner,cy+wing)
  c.closePath();c.fill()
 }
}

const dialMat=once(()=>sharedStd({
 roughness:.74,metalness:0,envMapIntensity:.26,
 map:dialCanvas(2048,DIAL,c=>{
  c.fillStyle='#fafafa';c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
  c.fillStyle='#0a0a0b'
  // 12 bold Bauhaus hour bars (r = 10.80..14.41 mm, w = 1.18 mm) & 48 minute ticks (r = 13.53..14.41 mm, w = 0.38 mm)
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*tau/60)
   if(i%5===0)c.fillRect(-.59,-14.41,1.18,3.61)
   else c.fillRect(-.19,-14.41,.38,.88)
   c.restore()
  }
  // Traced MONDAINE wordmark
  c.fill(new Path2D(MONDAINE),'evenodd')
  // Official red SBB emblem box (measured: x=[-3.375,-1.209], y_up=[5.945,6.707] -> canvas y=[-6.707,-5.945])
  drawSbbEmblem(c,-3.375,-6.707,2.166,.762)
  // Crisp SBB CFF FFS text (canvas y center -6.32, height ~0.58 mm, x=[-0.86,+3.38])
  c.save()
  c.scale(.01,.01)
  c.fillStyle='#0a0a0b'
  c.font='700 74px Arial, Helvetica, sans-serif'
  c.textAlign='left';c.textBaseline='middle'
  const sbb='SBB CFF FFS'
  const sbbW=c.measureText(sbb).width
  c.translate(-86,-632)
  c.scale(424/sbbW,1)
  c.fillText(sbb,0,0)
  c.restore()
  // Curved SWISS MADE flanking 6h bar along r = 14.88 mm
  c.fillStyle='#0a0a0b'
  const drawArc=(text:string,startDeg:number,stepDeg:number)=>{
   for(let i=0;i<text.length;i++){
    const a=(startDeg+i*stepDeg)*pi/180
    c.save()
    c.rotate(-a)
    c.translate(0,14.88)
    c.scale(.01,.01)
    c.font='700 54px Arial, Helvetica, sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    c.fillText(text[i],0,0)
    c.restore()
   }
  }
  drawArc('SWISS',-10.8,1.55)
  drawArc('MADE',4.4,1.65)
 })
}))

/** Pressed satin stainless steel caseback engraving matching A660.30314.11SBBV (ref 07_wn.jpg). */
const backEngraving=once(()=>engraving(29,29,c=>{
 c.fillStyle='rgba(58,58,62,.86)'
 c.textAlign='center';c.textBaseline='middle'
 // Center 3-line inscription
 c.font='500 1.04px Arial, Helvetica, sans-serif'
 const stretch=(txt:string,y:number,w:number)=>{
  c.save();c.translate(0,y);c.scale(w/c.measureText(txt).width,1);c.fillText(txt,0,0);c.restore()
 }
 stretch('OFFICIAL SWISS',-1.45,10.2)
 stretch('RAILWAYS WATCH',.05,10.8)
 // Small monochrome SBB emblem + SBB CFF FFS on line 3
 c.strokeStyle='rgba(58,58,62,.86)';c.lineWidth=.095
 c.strokeRect(-4.95,1.08,2.15,.85)
 c.beginPath()
 c.moveTo(-3.88,1.22);c.lineTo(-3.88,1.79)
 c.moveTo(-4.65,1.505);c.lineTo(-3.10,1.505)
 c.moveTo(-4.40,1.26);c.lineTo(-4.68,1.505);c.lineTo(-4.40,1.75)
 c.moveTo(-3.35,1.26);c.lineTo(-3.07,1.505);c.lineTo(-3.35,1.75)
 c.stroke()
 c.font='500 .88px Arial, Helvetica, sans-serif'
 c.save();c.translate(1.25,1.52);c.scale(6.8/c.measureText('SBB CFF FFS').width,1);c.fillText('SBB CFF FFS',0,0);c.restore()
 // Continuous clockwise perimeter circular engraving (all bottoms facing center, matching ref 07_wn.jpg)
 c.font='400 .96px Arial, Helvetica, sans-serif'
 const ring=(txt:string,startDeg:number,stepDeg:number)=>{
  for(let i=0;i<txt.length;i++){
   c.save();c.rotate((startDeg+i*stepDeg)*pi/180)
   c.fillText(txt[i],0,-12.80)
   c.restore()
  }
 }
 // Total 360 deg around circle with clean 10-17 deg gaps between all 5 phrases
 ring('Water Resistant 3 ATM',-8,3.25)          // -8..+57 deg
 ring('30314',76,3.5)                           // +76..+90 deg
 ring('Stainless Steel Case',109,3.25)          // +109..+171 deg
 ring('All Rights',192,3.25)                    // +192..+221 deg
 ring('Mondaine Watch Ltd. Switzerland',245,2.95) // +245..+334 deg
 // Small encircled M mark right before Mondaine (at 235 deg)
 c.save();c.rotate(235*pi/180)
 c.lineWidth=.08
 c.beginPath();c.arc(0,-12.80,.52,0,tau);c.stroke()
 c.font='600 .66px Arial, Helvetica, sans-serif'
 c.fillText('M',0,-12.78)
 c.restore()
},0xdcdddf))

/** Smooth stitchless matte black vegan grape-leather strap finish (ref 18_mondaine.jpg). */
const strapLeather=once(()=>{
 const size=512
 const bump=canvasTex(size,size,c=>{
  const rand=seeded(660)
  c.fillStyle='#969696';c.fillRect(0,0,size,size)
  for(let i=0;i<6200;i++){
   const x=rand()*size,y=rand()*size,v=Math.round(108+rand()*96),r=1.1+rand()*2.3,turn=rand()*pi
   c.fillStyle=`rgba(${v},${v},${v},.58)`
   for(const oy of [0,y<8?size:y>size-8?-size:0]){c.beginPath();c.ellipse(x,y+oy,r,r*.58,turn,0,tau);c.fill()}
  }
 })
 bump.wrapS=bump.wrapT=T.RepeatWrapping
 bump.repeat.set(1,3.2)
 bump.colorSpace=T.NoColorSpace
 return sharedStd({color:0x141415,bumpMap:bump,bumpScale:.65,roughness:.52,metalness:0,envMapIntensity:.54})
})

/** Signature Mondaine red inner lining with 9.5 mm black folded wrap at the spring bar (ref 07_wn.jpg & 18_mondaine.jpg). */
const redLining=once(()=>{
 const map=canvasTex(256,1536,c=>{
  c.fillStyle='#d21c26';c.fillRect(0,0,256,1536)
  // Subtle leather grain noise in the red lining
  const rand=seeded(314)
  for(let i=0;i<4000;i++){
   const x=rand()*256,y=rand()*1536,a=.04+rand()*.06
   c.fillStyle=rand()>.5?`rgba(140,10,16,${a})`:`rgba(245,70,75,${a})`
   c.fillRect(x,y,2.5,2.5)
  }
  // Black leather folded around spring bar for the first ~9.5 mm (16 px/mm at 96 mm tile)
  c.fillStyle='#161618';c.fillRect(0,1536-9.5*16,256,9.5*16)
 })
 map.wrapT=T.ClampToEdgeWrapping
 map.repeat.set(1,12/96)
 return sharedStd({map,roughness:.68,metalness:0,envMapIntensity:.36,side:T.DoubleSide})
})

/** Engraved wide-bar MONDAINE pin buckle mark reusing the traced brand wordmark (ref 18_mondaine.jpg). */
const buckleMark=once(()=>engraving(15,3.2,c=>{
 c.fillStyle='rgba(70,70,74,.82)'
 c.save()
 c.scale(1.65,1.65)
 c.translate(.0155,7.767)
 c.fill(new Path2D(MONDAINE),'evenodd')
 c.restore()
},0xe2e4e8))

/** Straight rectangular polished pin buckle frame with gentle wrist curve and wide engraved top bar (ref 18_mondaine.jpg). */
const buckleFrame={
 reach:5.65,
 rim:.38,
 sink:(y:number)=>.014*(y-2)**2,
 shape(inner:number){
  const out=inner+1.85,near=-5.0,far=5.2,top=9.4,r=.55
  const s=new T.Shape()
  s.moveTo(-out,near);s.lineTo(-out,top-r);s.absarc(-out+r,top-r,r,pi,pi/2,true)
  s.lineTo(out-r,top);s.absarc(out-r,top-r,r,pi/2,0,true)
  s.lineTo(out,near);s.lineTo(inner,near);s.lineTo(inner,far);s.lineTo(-inner,far);s.lineTo(-inner,near)
  s.closePath()
  return s
 }
}

const lugEdge=traced([[0,17.95],[10,14.8],[14,11.35],[15,11.24],[17,11.14],[19,11.02],[21,10.88],[21.5,10.75]])
const lugTop=traced([[0,5.25],[14.5,5.15],[17.5,4.95],[21.5,4.55]])
const lugBottom=traced([[0,1.65],[14.5,1.62],[18,1.50],[21.5,1.32]])

function mondaineClassic(a:number,b:number){
 const root=new T.Group()

 // Cylindrical polished 316L stainless steel midcase + flat polished top bezel + smooth bottom curve
 put(root,polar([
  [16.48,7.38],[16.58,7.49],[17.55,7.49],[17.85,7.40],[18.00,7.20],
  [18.00,1.68],[17.85,1.32],[17.45,.90],[16.80,.52],[16.10,.26],[15.60,.14]
 ]),steel)

 // Steep bright steel rehaut wall catching white-dial bounce cleanly outside DIAL edge
 put(root,polar([[15.50,5.42],[15.56,5.50],[16.28,7.28],[16.48,7.42]]),rehautSteel)

 // Pressed satin-brushed stainless steel snap-on caseback
 put(root,polar([[0,0],[15.10,0],[15.42,.08],[15.65,.18]]),steelSatin)
 const back=groupAt(root,0,0,-.012);back.rotation.y=pi
 put(back,new T.CircleGeometry(14.8,96),backEngraving()).castShadow=false

 // Straight polished bar lugs (18 mm inner opening, 43.0 mm lug-to-lug)
 buildLugs(root,{
  inner:9.04,length:21.5,clip:17.2,
  edge:lugEdge,top:lugTop,bottom:lugBottom,
  face:steel,flank:steel,edgeFinish:steel,
  fall:.18,bevel:.22,belly:.04,rake:.12,tip:.18
 })
 // Drilled lug holes on outer lug flanks aligned on shared spring-bar axis
 const holeGeo=new T.CylinderGeometry(.43,.43,.20,24).rotateZ(pi/2)
 for(const sy of [-1,1]){
  put(root,new T.CylinderGeometry(.45,.45,18.2,18).rotateZ(pi/2),steel,0,sy*19.05,2.60)
  for(const sx of [-1,1]){
   put(root,holeGeo,MAT.darkVoid,sx*11.00,sy*19.05,2.60)
  }
 }

 // Signature smooth polished steel crown at 3 o'clock with flush red "M" enamel cap
 const crown=groupAt(root,17.92,0,3.25)
 crown.rotation.y=pi/2
 put(crown,polar([
  [1.48,2.34],[1.66,2.34],[1.84,2.30],[1.96,2.22],[2.02,2.10],
  [2.02,.28],[1.96,.22],[1.48,.22],[1.48,-.12]
 ],0,0,96),steel)
 put(crown,new T.CircleGeometry(1.50,48),redCrownCap(),0,0,2.345)

 // Flat hardened mineral crystal flush with top bezel
 put(root,polar([[0,7.50],[15.90,7.50],[16.40,7.48],[16.48,7.38]]),MAT.crystal).renderOrder=1

 // Matte white Bauhaus dial
 const dial=groupAt(root,0,0,DIAL_Z)
 put(dial,new T.CircleGeometry(DIAL,192),dialMat()).castShadow=false

 // Hans Hilfiker tapered flat black baton hour & minute hands
 const hour=handAt(dial,'hour',.46,55.5*pi/180)
 slab(hour,[[-.95,-3.40],[.95,-3.40],[.80,9.62],[-.80,9.62]],blackHand,0,.14,.016)
 coin(hour,blackHand,1.04,0,.16)

 const minute=handAt(dial,'minute',.86,-47.0*pi/180)
 slab(minute,[[-.79,-3.40],[.79,-3.40],[.52,13.65],[-.52,13.65]],blackHand,0,.13,.015)
 coin(minute,blackHand,.86,0,.15)

 // Iconic red Swiss railway paddle ("lollipop") seconds hand
 const sec=handAt(dial,'seconds',1.26,-222.1*pi/180)
 slab(sec,[[-.23,-4.50],[.23,-4.50],[.19,9.52],[-.19,9.52]],redHand,0,.09,.012)
 coin(sec,redHand,1.16,-.005,.10,0,9.52)
 // Center red pinion cap with silver pivot ring and dark pinhole
 coin(sec,redHand,.62,-.02,.18)
 coin(sec,steel,.24,.16,.05)
 coin(sec,MAT.darkVoid,.09,.21,.015)

 // Straight 18 mm stitchless black vegan grape-leather strap with red lining & MONDAINE pin buckle
 const leather=strapLeather()
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,18.75,2.55,1.52)),
  width:17.85,buckleWidth:17.8,thick:2.35,padding:.22,rolled:true,
  material:leather,lining:redLining(),
  holes:{pitch:5.9,before:4,after:4,from:-1,shape:()=>new T.CircleGeometry(.95,24)},
  keepers:[{at:13.5,length:5.5},{at:21.5,length:5.3}],
  buckle:{
   metal:steel,bow:()=>0,bar:4.2,depth:1.85,loop:leather,
   frame:buckleFrame,
   mark:{material:buckleMark(),w:15,h:3.2,y:7.3}
  }
 }))

 return root
}

export const models:Models={
 'mondaine-classic':mondaineClassic
}
