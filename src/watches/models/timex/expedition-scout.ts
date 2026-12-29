import * as T from 'three'
import {calendarTex,figures} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {coin,facing,flutedCrown,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {DATE,EXPEDITION,INDIGLO,INNER_NUMERALS,OUTER_NUMERALS,TIMEX,WR50M} from '../../print/expedition-scout-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'

const {sin,cos,PI:pi,sqrt}=Math

// Timex Expedition Scout 40 mm (Ref. T49963).
// Plan, bezel tiers, dial print, date aperture and hands measured on Timex's 1000x1200 front photo
// at 16.993 px/mm; heights, lug arch, buckle and caseback measured on T49963_B, T49963_C and T49963_D.

const DIAL_R=16.04,DIAL_Z=8.45
const WINDOW={x:9.08,y:.01,w:2.38,h:1.72}
const BAR={y:20.15,z:2.15}
const INK='#222321'

function matteBlackBrass(){
 const size=256,bump=canvasTex(size,size,c=>{
  const img=c.createImageData(size,size),rand=seeded(499631)
  for(let i=0;i<size*size;i++){const v=116+rand()*40;img.data.set([v,v,v,255],i*4)}
  c.putImageData(img,0,0)
 })
 bump.wrapS=bump.wrapT=T.RepeatWrapping;bump.repeat.set(4,4);bump.colorSpace=T.NoColorSpace
 return sharedStd({color:0x2d2f31,bumpMap:bump,bumpScale:.12,roughness:.66,metalness:.30,envMapIntensity:.72})
}
let caseMatCache:T.Material|undefined
const getCaseMat=()=>caseMatCache??=matteBlackBrass()
const backSteel=metal('steel','turned')
const handInk=sharedStd({color:0x1b1c1e,roughness:.44,metalness:.08,envMapIntensity:.28})

/* ---------- Case & Crown ---------- */

const lugEdge=traced([
 [10,17.32],[12,16.01],[14,14.82],[16,13.83],[18,13.06],[20,12.45],[22,12.03],[23.5,11.72],[24.05,11.58]
])
const lugTop=traced([
 [-4,7.45],[12,7.35],[15,6.85],[18,5.95],[20.5,4.75],[22.5,3.35],[24.05,2.05]
])
const lugFloor=traced([
 [-4,2.25],[12,2.15],[15,1.70],[18,.95],[20.8,.15],[22.8,-.22],[24.05,-.25]
])

function buildCase(root:T.Object3D){
 const caseMat=getCaseMat()
 // Matte black brass midcase with stepped upper bezel tier (inner wall -> up -> bezel top -> step -> shoulder -> flank -> underside tuck).
 const shell=put(root,polar([
  [15.96,8.42],[15.98,10.38],[16.10,10.54],[16.85,10.56],[17.52,10.42],[17.86,10.16],
  [17.98,9.80],[18.02,9.02],[18.22,8.84],[19.05,8.25],[19.68,7.48],[19.96,6.65],
  [20.00,5.95],[20.00,3.55],[19.72,2.72],[19.08,2.10],[18.20,1.72],[17.40,1.52]
 ]),caseMat)
 shell.geometry.setAttribute('outward',shell.geometry.attributes.normal.clone())

 // Slender downward-curving lugs matching T49963 & T49963_B.
 buildLugs(root,{
  inner:10.04,length:24.05,clip:17.85,tip:.45,rake:0,bevel:.22,fall:.26,belly:.05,
  edge:y=>y<12?sqrt(19.96**2-y*y):lugEdge(y),top:lugTop,bottom:lugFloor,
  face:caseMat,flank:caseMat
 })
 for(const sy of [-1,1])put(root,new T.CylinderGeometry(.5,.5,20.2,20).rotateZ(pi/2),caseMat,0,sy*BAR.y,BAR.z)

 // Coarsely fluted matte black Indiglo push-crown at 3 o'clock (extends to x = 23.37 mm, D = 6.77 mm).
 flutedCrown(root,{
  x:19.92,z:5.45,radius:3.38,length:3.39,neck:2.05,neckLen:.58,
  flutes:20,cut:.30,dome:.18,body:caseMat,cap:caseMat
 })

 // Flat mineral glass crystal sitting proud of the matte bezel (total height 11.0 mm).
 put(root,polar([
  [15.98,10.42],[15.95,10.76],[15.72,10.92],[15.20,10.97],[8,10.99],[.001,11.0]
 ]),MAT.crystal).renderOrder=1
}

/* ---------- Caseback ---------- */

const backMark=()=>engraving(32,32,c=>{
 c.strokeStyle=c.fillStyle='rgba(56,60,64,.82)'
 c.textAlign='center';c.textBaseline='middle'
 // Fine concentric engraved ring seen on T49963_D.
 c.lineWidth=.16
 c.beginPath();c.arc(0,0,10.45,0,tau);c.stroke()
 // Center TIMEX wordmark scaled cleanly across the middle.
 c.save();c.translate(0,0);c.scale(2.55,2.55);c.translate(-.02,5.22);c.fill(new Path2D(TIMEX),'evenodd');c.restore()
 // Outer ring arc labels matching T49963_D (with crown on left when viewing caseback).
 const arcText=(text:string,fromDeg:number,toDeg:number,r:number,bottom=false)=>{
  c.font='500 1.25px Arial,Helvetica,sans-serif'
  const chars=[...text]
  chars.forEach((ch,i)=>{
   const deg=fromDeg+(toDeg-fromDeg)*(i+.5)/chars.length,ang=deg*pi/180
   c.save()
   if(bottom){c.translate(r*sin(ang),r*cos(ang));c.rotate(-ang)}
   else{c.translate(r*sin(ang),-r*cos(ang));c.rotate(ang)}
   c.fillText(ch,0,0)
   c.restore()
  })
 }
 arcText('STAINLESS STEEL',-74,-34,12.5,false)
 arcText('WR50 METERS',36,78,12.5,false)
 arcText('WWW.TIMEX.COM',32,76,12.5,true)
},0xc9cccf)

let backMat:T.Material|undefined
function buildBack(root:T.Object3D){
 // Brushed radial stainless steel snap-on caseback with outer bevel step (T49963_B & T49963_D).
 put(root,polar([
  [.01,0],[14.8,0],[15.6,.12],[16.35,.55],[16.55,.82],[16.95,1.12],[17.40,1.52]
 ]),backSteel)
 put(root,new T.CircleGeometry(15.2,96),backMat??=backMark(),0,0,-.012).rotation.y=pi
}

/* ---------- Dial & Hands ---------- */

let faces:{dial:T.Material;date:T.Material;wall:T.Material;rehaut:T.Material}|undefined
function finishes(){
 const map=dialCanvas(2048,DIAL_R,c=>{
  // Warm cream/natural matte dial sampled from T49963 (#cec9aa with subtle center warmth).
  c.fillStyle='#d2cdad';c.fillRect(-DIAL_R,-DIAL_R,2*DIAL_R,2*DIAL_R)
  // Soft inner vignette right under the bezel shadow wall.
  const rim=c.createRadialGradient(0,0,14.2,0,0,DIAL_R)
  rim.addColorStop(0,'rgba(40,38,30,0)')
  rim.addColorStop(.68,'rgba(40,38,30,.04)')
  rim.addColorStop(1,'rgba(30,28,22,.22)')
  c.fillStyle=rim;c.beginPath();c.arc(0,0,DIAL_R,0,tau);c.fill()

  // Outer 60-minute track: 12 bold hour blocks + minute ticks (shortened beside INDIGLO and WR 50M).
  c.fillStyle=c.strokeStyle=INK
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*tau/60)
   if(i%5===0){
    c.fillRect(-.46,-15.48,.92,1.70)
   }else{
    const short=(i>=26&&i<=29)||(i>=31&&i<=34)
    c.lineWidth=.195;c.lineCap='butt'
    c.beginPath();c.moveTo(0,short?-14.86:-13.90);c.lineTo(0,-15.48);c.stroke()
   }
   c.restore()
  }

  // Crisp traced numerals and signatures.
  for(const path of [OUTER_NUMERALS,INNER_NUMERALS,TIMEX,EXPEDITION,INDIGLO,WR50M]){
   c.fill(new Path2D(path),'evenodd')
  }

  // Rectangular date aperture at 3 o'clock.
  c.clearRect(WINDOW.x-WINDOW.w/2,-WINDOW.y-WINDOW.h/2,WINDOW.w,WINDOW.h)
 })

 const date=calendarTex(512,384,{date:14},(c,roll)=>{
  c.fillStyle='#e8e8e6';c.fillRect(0,0,512,384)
  c.translate(256,192);c.scale(512/2.6,512/2.6);c.translate(-WINDOW.x,WINDOW.y)
  c.fillStyle=c.strokeStyle=INK
  roll('date',[WINDOW.x-1.3,-WINDOW.y-.975,2.6,1.95],(value,posed)=>
   posed?c.fill(new Path2D(DATE),'evenodd'):figures(c,value,{x:WINDOW.x,y:-WINDOW.y,height:1.34,pen:.18,one:1.05,two:1.95})
  )
 })

 return {
  dial:sharedStd({map,alphaTest:.5,roughness:.86,metalness:0,envMapIntensity:.16}),
  date:sharedStd({map:date,roughness:.76,metalness:0,envMapIntensity:.22}),
  wall:sharedStd({color:0xa8a59c,roughness:.78,metalness:0,envMapIntensity:.18,side:T.DoubleSide}),
  rehaut:sharedStd({color:0x242527,roughness:.62,metalness:.25,envMapIntensity:.35})
 }
}

function buildDial(root:T.Object3D){
 const {dial,date,wall,rehaut}=faces??=finishes(),g=groupAt(root,0,0,DIAL_Z)
 put(g,new T.CircleGeometry(DIAL_R,128),dial).castShadow=false
 // Dark matte inner bezel wall rising from dial edge to crystal seat.
 put(g,polar([[15.86,.01],[15.96,.12],[15.98,2.0]]),rehaut).castShadow=false
 // Recessed date window walls and live date disc.
 const {x,y,w,h}=WINDOW,deep=.36
 for(const [a,b] of [[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]]]){
  put(g,facing(grid(1,1,(u,v)=>[x+(a[0]+(b[0]-a[0])*u)*w/2,y+(a[1]+(b[1]-a[1])*u)*h/2,-v*deep]),[-(a[0]+b[0]),-(a[1]+b[1]),0]),wall).castShadow=false
 }
 put(g,new T.PlaneGeometry(2.6,1.95),date,x,y,-deep+.02)
}

function buildHands(root:T.Object3D){
 const dial=groupAt(root,0,0,DIAL_Z)

 // Matte black luminous syringe/pencil hour hand (posed at 304.2 deg CW -> +55.8 deg CCW).
 const hour=handAt(dial,'hour',.48,55.8*pi/180)
 const hOuter=mirror([[.60,0],[.72,1.6],[.80,7.55],[.05,9.32]])
 const hHole=mirror([[.24,2.05],[.41,7.42],[.03,8.58]])
 put(hour,shapeWithHoles(hOuter,[hHole],.12,.015),handInk,0,0,0)
 slab(hour,hHole,MAT.lumeGreen,.015,.08,.01)
 coin(hour,handInk,1.38,0,.15)

 // Matte black luminous syringe/pencil minute hand (posed at 58.2 deg CW -> -58.2 deg CCW).
 const minute=handAt(dial,'minute',.78,-58.2*pi/180)
 const mOuter=mirror([[.54,0],[.64,1.6],[.78,10.75],[.05,12.78]])
 const mHole=mirror([[.24,2.60],[.40,10.62],[.03,11.90]])
 put(minute,shapeWithHoles(mOuter,[mHole],.12,.015),handInk,0,0,0)
 slab(minute,mHole,MAT.lumeGreen,.015,.08,.01)
 coin(minute,handInk,1.12,0,.15)

 // Signature Expedition arrow-tip seconds hand with fletched counterbalance tail (216.0 deg CW -> +144.0 deg CCW).
 const seconds=handAt(dial,'seconds',1.06,144.0*pi/180)
 // Long slim needle + compact barbed arrowhead reaching r = 13.30 mm.
 slab(seconds,mirror([[.125,0],[.105,12.56],[.49,12.42],[.04,13.30]]),handInk,0,.07,.01)
 // Arrow-feather fletched counterbalance tail along -y to -5.95 mm with rear V-notch.
 slab(seconds,mirror([[.16,0],[.27,-3.45],[.75,-4.25],[.78,-5.95],[0,-5.32]]),handInk,0,.07,.01)
 coin(seconds,handInk,.72,-.03,.15)

 // Center pinion cap: crisp steel ring with dark center pin.
 coin(dial,MAT.steel,.24,1.18,.04)
 coin(dial,MAT.darkVoid,.11,1.22,.012)
}

/* ---------- Leather Strap & Buckle ---------- */

function leatherMat(stitched:boolean){
 const w=512,h=512
 const map=canvasTex(w,h,c=>{
  const rand=seeded(49963)
  // Rich dark espresso matte brown leather matching T49963 & T49963_C.
  c.fillStyle='#3d2d21';c.fillRect(0,0,w,h)
  for(let i=0;i<3600;i++){
   const x=rand()*w,y=rand()*h,r=1+rand()*3.5,v=rand()>.5?1:-1
   c.fillStyle=v>0?'rgba(84,64,48,.18)':'rgba(32,22,15,.18)'
   c.beginPath();c.ellipse(x,y,r,r*.6,rand()*pi,0,tau);c.fill()
  }
  if(stitched){
   // Warm tan/caramel contrast stitching along both edges (~1.9 mm inset on a 20 mm strap).
   for(const x of [48,464]){
    c.fillStyle='rgba(26,18,12,.72)';c.fillRect(x-7,0,14,h)
    for(let y=0;y<h;y+=56){
     c.fillStyle='#8c6745'
     c.beginPath();c.roundRect(x-5.5,y+7,11,40,5);c.fill()
     c.fillStyle='#a8805a'
     c.beginPath();c.roundRect(x-3,y+11,6,30,3);c.fill()
    }
   }
  }
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.repeat.set(1,5)

 const bump=canvasTex(w,h,c=>{
  const rand=seeded(49964)
  c.fillStyle='#969696';c.fillRect(0,0,w,h)
  for(let i=0;i<4200;i++){
   const x=rand()*w,y=rand()*h,v=Math.round(115+rand()*75),r=1.1+rand()*2.4
   c.fillStyle=`rgba(${v},${v},${v},.45)`
   c.beginPath();c.ellipse(x,y,r,r*.6,rand()*pi,0,tau);c.fill()
  }
  if(stitched)for(const x of [48,464]){
   c.fillStyle='rgba(45,45,45,.85)';c.fillRect(x-7,0,14,h)
   for(let y=0;y<h;y+=56){
    c.fillStyle='#efefef';c.beginPath();c.roundRect(x-5.5,y+7,11,40,5);c.fill()
   }
  }
 })
 bump.wrapS=bump.wrapT=T.RepeatWrapping
 bump.repeat.set(1,5)
 bump.colorSpace=T.NoColorSpace

 return sharedStd({map,bumpMap:bump,bumpScale:.75,roughness:.74,metalness:0,envMapIntensity:.32})
}

function liningMat(){
 const map=canvasTex(256,1536,c=>{
  // Warm tan leather lining with dark brown folded lug return & cream edge stitch (T49963_E).
  c.fillStyle='#b89e80';c.fillRect(0,0,256,1536)
  c.fillStyle='#3a2a1e';c.fillRect(0,1536-13*16,256,13*16)
  c.fillStyle='#8c7356'
  for(const x of [24,232])for(let y=0;y<1536;y+=44){
   c.fillRect(x-2,y+7,4,30)
  }
 })
 map.wrapT=T.ClampToEdgeWrapping
 map.repeat.set(1,12/96)
 return sharedStd({map,roughness:.82,metalness:0,envMapIntensity:.24,side:T.DoubleSide})
}

/** Rounded oblong stadium hole matching T49963_C. */
function slotHole(){
 const w=2.7,h=1.45,r=h/2,s=new T.Shape()
 s.moveTo(-w/2+r,-r);s.lineTo(w/2-r,-r);s.absarc(w/2-r,0,r,-pi/2,pi/2,false)
 s.lineTo(-w/2+r,r);s.absarc(-w/2+r,0,r,pi/2,3*pi/2,false)
 return new T.ShapeGeometry(s,12)
}

/** Wide arched matte black pin buckle frame with engraved TIMEX on the curved far bar (T49963_C). */
const buckleFrame={
 reach:7.4,
 shape(inner:number){
  const arm=2.0,out=inner+arm,near=-5.4,far=5.8,bar=5.4,rIn=1.6,rOut=3.2
  const s=new T.Shape()
  s.moveTo(-out,near)
  s.lineTo(-out,far+bar-rOut)
  s.quadraticCurveTo(-out,far+bar,-out+rOut,far+bar+1.1)
  s.quadraticCurveTo(0,far+bar+2.4,out-rOut,far+bar+1.1)
  s.quadraticCurveTo(out,far+bar,out,far+bar-rOut)
  s.lineTo(out,near)
  s.lineTo(inner,near)
  s.lineTo(inner,far-rIn);s.absarc(inner-rIn,far-rIn,rIn,0,pi/2,false)
  s.quadraticCurveTo(0,far+.8,-inner+rIn,far)
  s.absarc(-inner+rIn,far-rIn,rIn,pi/2,pi,false)
  s.lineTo(-inner,near);s.closePath()
  return s
 }
}

const buckleMark=()=>engraving(12.5,3.5,c=>{
 c.fillStyle='rgba(10,11,12,.92)'
 c.save();c.translate(0,0);c.scale(1.82,1.82);c.translate(-.02,5.22);c.fill(new Path2D(TIMEX),'evenodd');c.restore()
},0x0d0e10)

let strapMats:{strap:T.Material;loop:T.Material;lining:T.Material;mark:T.Material}|undefined

export function expeditionScout(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildBack(root)
 buildDial(root)
 buildHands(root)

 const {strap,loop,lining,mark}=strapMats??={
  strap:leatherMat(true),
  loop:leatherMat(false),
  lining:liningMat(),
  mark:buckleMark()
 }

 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,BAR.y,BAR.z,1.92)),
  width:19.7,buckleWidth:19.7,thick:2.9,padding:.35,round:.36,rolled:true,
  material:strap,lining,
  holes:{pitch:7.2,before:4,after:2,from:0,shape:slotHole},
  keepers:[{at:13.5,length:8.8,thick:1.05},{at:26.5,length:8.8,thick:1.05}],
  buckle:{
   metal:getCaseMat(),bow:x=>1.6*(1-x*x),bar:5.4,depth:2.0,square:true,prong:2.2,
   frame:buckleFrame,loop,
   mark:{material:mark,w:11.2,h:3.1,y:9.7}
  }
 }))
 return root
}

export const models:Models={
 'timex-expedition-scout':expeditionScout
}
