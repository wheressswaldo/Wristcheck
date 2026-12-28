import * as T from 'three'
import {calendarTex,figures} from '../calendar.ts'
import {traced} from '../case.ts'
import {along,mask} from '../dial-print.ts'
import {pathRecess} from '../engraving.ts'
import {coin,facing,grid,groupAt,handAt,polar,put,tau} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {metal} from '../metal.ts'
import {MAT,canvasTex,needsPaint,sharedStd} from '../materials.ts'
import {layPattern,preparePattern} from '../patterns.ts'
import {caseSkin,curve,seikoMark} from '../brands/seiko-diver.ts'
import {buildStrap} from '../strap.ts'
import {sunray} from '../sunray.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models,Prepare} from '../index.ts'

const {sin,cos,max,PI:pi}=Math
const {lerp,smoothstep}=T.MathUtils
const {steel}=MAT

// Seiko Mechanical Alpinist SARB017 (2006 JDM classic, case 6R15-00E0, dial 6R15-00H0/00H1).
// Plan, dial layout, date window and typography measured on Seiko's official cutout (WatchBase, 15.57 px/mm)
// and Analog Shift's 2500x1667 studio macro (34.15 px/mm); profile heights, signed S crown, solid mountain
// caseback and unsigned brushed steel pin buckle verified against Analog Shift and WristReview photos.

const DIAL_Z=8.15,DIAL=14.42,TOP=12

/* ---------- Case ---------- */

const L=23.2,INNER=10.05,CLIP=18.2
const flank=traced([[0,19.75],[2.5,19.62],[5,19.2],[7.5,18.35],[10,17.2],[13,15.85],[16.3,14.6],[20,13.2],[22.4,12.25],[L,11.95]])
// Slimmer 12.0 mm profile with solid screw-down steel caseback (no exhibition glass).
const deck=traced([[0,8.95],[10,8.9],[14.5,8.55],[18.3,7.5],[20.5,5.95],[22.2,4.25],[L,3.15]])
const foot=traced([[0,1.65],[14,1.95],[17.2,2.25],[20.5,1.75],[L,.95]])
/** The crown at 4 o'clock turns the internal compass ring. */
const SECOND=30*pi/180,CROWN_Z=5.5
const beside=(t:number,n:number):Pair=>[t*cos(SECOND)+n*sin(SECOND),-t*sin(SECOND)+n*cos(SECOND)]

/** One side of the case from above, from the lug at 12 to the lug at 6. */
function outline(crowns:boolean):Pair[]{
 const down=(from:number,to:number,n:number)=>Array.from({length:n+1},(_,i):Pair=>{const y=lerp(from,to,i/n);return [flank(Math.abs(y)),y]})
 const tip:Pair[]=[[INNER,L],[INNER+.2,L-.04],[11,L-.32],[11.6,L-.53],[12,L-.7],[12.2,L-.88]],end=tip.map(([x,y]):Pair=>[x,-y]).reverse()
 if(!crowns)return [...tip,...down(L-1.1,1.1-L,90),...end]
 return [
  ...tip,...down(L-1.1,7.6,34),
  ...curve([[flank(7.3),7.3],[18.85,6.85],[19.87,6],[20.8,5.05],[21.35,4.4],[21.55,3.8],[21.53,3.15]],26),
  ...curve([[21.4,3.02],[20.7,2.8],[20.1,2.45],[19.92,1.6],[19.88,0],[19.92,-1.6],[20.1,-2.45],[20.7,-2.8],[21.4,-3.02]],24),
  ...curve([[21.53,-3.15],[21.55,-3.8],[21.35,-4.4],[20.8,-5.05],[19.87,-6],[18.85,-6.85],beside(19.5,3.12)],26),
  // The case is cut away around the second crown.
  ...[19.1,18.7,18.4].map(t=>beside(t,3.05)),...[2.2,1.1,0,-1.1,-2.2].map(n=>beside(18.3,n)),...[18.4,18.8,19.3,19.8].map(t=>beside(t,-3.02)),
  ...down(-13,1.1-L,24),...end
 ]
}

let crownMark:T.Material|undefined
/** Deeply engraved serifed Seiko "S" on the 3 o'clock crown cap. */
function crownSMark(){
 return crownMark??=sharedStd({
  color:0x1a1c1f,metalness:.35,roughness:.58,envMapIntensity:.45,transparent:true,depthWrite:false,
  polygonOffset:true,polygonOffsetFactor:-2,
  alphaMap:mask(512,4.4,c=>{
   // Stylized Seiko "S" from the SARB017 3 o'clock crown macro: bold curved spine with flared serifs.
   c.lineCap='butt';c.lineJoin='round'
   c.lineWidth=.38
   c.stroke(new Path2D('M.88 -.84C.64 -1.26 -.64 -1.30 -.82 -.74C-1.0 -.16 1.02 .14 .88 .76C.74 1.32 -.68 1.32 -.90 .84'))
   // Upper-right and lower-left flared terminal serifs.
   c.fill(new Path2D('M.60 -1.20L1.06 -1.24L1.10 -.50L.78 -.50C.76 -.82 .68 -1.00 .60 -1.20Z'))
   c.fill(new Path2D('M-.60 1.20L-1.06 1.24L-1.10 .50L-.78 .50C-.76 .82 -.68 1.00 -.60 1.20Z'))
  })
 })
}

/** Eight broad pads with finely ribbed hollows between them, a neck and a smooth cap. */
function crown(root:T.Object3D,name:string,angle:number,at:number,dimple:boolean){
 const p=groupAt(root,0,0,CROWN_Z);p.name=name
 p.rotation.order='ZYX';p.rotation.set(0,pi/2,-angle)
 // Neck listed top-to-bottom along crown axis so outward normals face +R.
 put(p,polar([[2.5,at-.05],[1.9,at-.1],[1.9,16.8]]),steel)
 const pads=8,steps=36,rows:[number,number,number][]=[[2.45,0,0],[2.72,.06,.6],[2.87,.24,1],[2.87,2.72,1],[2.78,2.92,.7],[2.5,3.02,0]]
 put(p,facing(grid(pads*steps,rows.length-1,(u,v)=>{
  const i=Math.round(u*pads*steps),t=i/steps*tau/pads,share=Math.abs(i%steps/steps-.5)*2,[r,z,cut]=rows[Math.round(v*(rows.length-1))]
  const hollow=smoothstep(share,.42,.58),ribs=share>.6?(i%2)*.09:0
  const q=r-cut*(.3*hollow+ribs-.05*(1-hollow)*(1-(share/.42)**2))
  return [sin(t)*q,cos(t)*q,at+z]
 }),[0,0,1]),steel)
 // Crown cap listed inside-to-outside so normals face outward (+Z along crown axis).
 put(p,polar(dimple
  ?[[.001,at+3.24],[.6,at+3.28],[1.2,at+3.4],[1.7,at+3.6],[2.05,at+3.66],[2.3,at+3.55],[2.46,at+3.3],[2.52,at+3]]
  :[[.001,at+4.14],[1.95,at+4.08],[2.2,at+4],[2.36,at+3.8],[2.46,at+3.3],[2.52,at+3]]),steel)
 if(!dimple){
  // Conforming dome overlay (inside-to-outside so front face points outward) carrying the engraved Seiko "S".
  const cap=polar([[.001,at+4.156],[.65,at+4.142],[1.3,at+4.122],[1.95,at+4.098],[2.1,at+4.045]],0,0,64)
  const {position,uv}=cap.attributes
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/4.4,.5+position.getY(i)/4.4)
  put(p,cap,crownSMark()).castShadow=false
 }
}

const crystalEdge=sharedStd({color:0x687270,roughness:.18,metalness:.32,envMapIntensity:.55})
function casework(root:T.Object3D){
 const skin={inner:INNER,length:L,clip:CLIP,flank,deck:(y:number)=>deck(Math.abs(y)),foot:(y:number)=>foot(Math.abs(y)),facet:.55,steep:(x:number,y:number)=>x>18.5&&Math.abs(y)<3.3||Math.abs(x*sin(SECOND)+y*cos(SECOND))<3.4&&y<-5}
 caseSkin(root,1,outline(true),skin);caseSkin(root,-1,outline(false),skin)
 // Midcase barrel between lugs (listed top-to-bottom so outward normals face +R).
 put(root,polar([[18,9.0],[18.25,8.75],[18.25,2.15],[18.2,1.8],[17.6,1.5]]),steel)
 // Broad single-slope mirror-polished bezel (listed inside-to-outside with outward normals so reflections stay bright).
 const bezel=polar([[16.98,11.3],[17,11.56],[17.1,11.6],[17.25,11.54],[18.1,10.88],[19,10.08],[19.04,9.98],[19.02,9.88],[18.85,9.1],[18.6,9.03],[17.9,9.0]])
 bezel.setAttribute('outward',bezel.attributes.normal)
 put(root,bezel,steel)
 crown(root,'',0,19.95,false);crown(root,'buttons',SECOND,18.75,true)
 for(const s of [-1,1])put(root,new T.CylinderGeometry(.75,.75,20.4,24).rotateZ(pi/2),steel,0,s*BAR.y,BAR.z)
}
const BAR={y:20.55,z:2.9}

/* ---------- Dial ---------- */

/** Cursive Automatic, DIASHOCK 23 JEWELS, and 20BAR (no Prospex X), in mm from the pinion with Y down. */
function script(c:CanvasRenderingContext2D){
 // 1. Cursive "Automatic" centered at y=5.06 mm, width ~7.6 mm.
 c.save()
 c.translate(0,-.43)
 c.scale(1.015,1.02)
 c.lineCap=c.lineJoin='round'
 const line=(pen:number,...paths:string[])=>{c.lineWidth=pen;for(const p of paths)c.stroke(new Path2D(p))}
 line(.115,'M-2.18 4.92C-2.62 4.86 -2.82 5.28 -3.1 5.6C-3.38 5.93 -3.74 5.98 -3.74 5.78C-3.74 5.6 -3.4 5.56 -2.9 5.57L-2.1 5.57',
  'M-2.15 5.85Q-2.1 5.97 -1.95 5.94Q-1.75 5.88 -1.63 5.6M-1.7 5.85Q-1.65 5.97 -1.45 5.93Q-1.25 5.86 -1.12 5.65M-1.18 5.8Q-1.15 5.97 -1 5.94Q-.8 5.88 -.68 5.76',
  'M-.12 5.62Q0 5.72 .08 5.62M.08 5.72Q.32 5.42 .47 5.52M.45 5.72Q.68 5.42 .85 5.52M.78 5.85Q.82 5.97 1.05 5.86M1.62 5.85Q1.68 5.97 1.85 5.92Q2.02 5.86 2.14 5.7M2.1 5.8Q2.1 5.97 2.28 5.94Q2.48 5.88 2.6 5.72M2.65 5.85Q2.68 5.97 2.85 5.93Q3.02 5.87 3.12 5.75',
  'M-1.25 5.2H-.77M2.04 5.2H2.5')
 line(.165,'M-2.18 4.95L-2.64 5.95','M-2.08 5.52L-2.15 5.85M-1.62 5.52L-1.7 5.85','M-.98 5.04L-1.2 5.82','M.16 5.52L0 5.95M.5 5.55L.38 5.95M.87 5.55L.78 5.88','M1.72 5.52L1.62 5.86','M2.3 5.04L2.08 5.82','M2.76 5.52L2.65 5.86')
 line(.15,'M3.74 5.62Q3.66 5.46 3.42 5.51Q3.12 5.6 3.12 5.8Q3.16 5.99 3.42 5.95Q3.62 5.92 3.78 5.83')
 for(const x of [-.4,1.36]){c.beginPath();c.ellipse(x,5.72,.27,.18,-.6,0,tau);c.stroke()}
 c.beginPath();c.arc(2.86,5.27,.1,0,tau);c.fill()
 c.restore()

 // 2. "DIASHOCK 23 JEWELS" & 3. "20BAR" (no space) in crisp serifed capitals.
 const fitSerif=(text:string,y:number,targetW:number,size:number)=>{
  c.save()
  c.font=`700 ${size}px Georgia, "Times New Roman", serif`
  c.textAlign='center';c.textBaseline='middle'
  const measured=c.measureText(text).width
  c.translate(0,y)
  c.scale(targetW/measured,1)
  c.fillText(text,0,0)
  c.restore()
 }
 fitSerif('DIASHOCK 23 JEWELS',6.44,10.75,1.02)
 fitSerif('20BAR',7.50,4.05,1.10)
}

const BLOCK=.78
function printDial(c:CanvasRenderingContext2D){
 c.fillStyle=c.strokeStyle='#fff'
 script(c)
 // Inner white continuous ring of the minute/degree track.
 c.lineWidth=.14;c.beginPath();c.arc(0,0,12.96,0,tau);c.stroke()
 for(let i=0;i<360;i++){
  const near=(i+15)%30-15
  c.save();c.rotate(i*pi/180)
  if(!near)c.fillRect(-BLOCK/2,-14.32,BLOCK,1.36)
  else if(Math.abs(near)>2){
   const long=i%6===0
   // 6-degree minute ticks reach near the inner ring; 1-degree ticks start further outward.
   c.fillRect(long?-.078:-.055,-14.32,long?.156:.11,long?1.18:.76)
  }
  c.restore()
 }
 // 6 o'clock micro-print: JAPAN 6R15-  00H0 R 2
 const lower=(text:string,from:number,to:number,size=.39)=>[...text].forEach((l,i)=>{
  c.save();c.rotate((180-lerp(from,to,i/max(1,text.length-1)))*-pi/180)
  c.font=`600 ${size}px Arial, Helvetica, sans-serif`;c.textAlign='center';c.textBaseline='middle'
  c.fillText(l,0,12.52);c.restore()
 })
 lower('JAPAN',203.2,195.4,.47);lower('6R15-',192.0,186.2,.38);lower('00H0',174.4,169.8,.38);lower('R',166.8,166.8,.38);lower('2',163.8,163.8,.38)
}

const COLORS={shade:new T.Color(0x062013),highlight:new T.Color(0x205d36),lettering:new T.Color(0xf6f8f5)}
let dialMat:T.Material|undefined
const dialFace=()=>dialMat??=sunray(canvasTex(3072,3072,c=>{
 c.translate(1536,1536);c.scale(1536/DIAL,1536/DIAL);printDial(c)
}),COLORS)

/** The internal rotating compass ring under the crystal, turned by the 4 o'clock crown. */
const RING=15.75
let compassMat:T.Material|undefined
const compassFace=()=>compassMat??=sharedStd({roughness:.56,envMapIntensity:.22,map:canvasTex(3072,3072,c=>{
 // Deep dark charcoal-forest compass ring so white ticks and coral-red N pop sharply.
 c.fillStyle='#111815';c.fillRect(0,0,3072,3072)
 c.translate(1536,1536);c.scale(1536/RING,1536/RING)
 c.textAlign='center';c.textBaseline='middle'
 const white='#f6f8f6',red='#e26448',names=['N','NE','E','SE','S','SW','W','NW']
 const at=(degrees:number,paint:()=>void)=>{c.save();c.rotate(degrees*pi/180);paint();c.restore()}
 for(let i=0;i<360;i+=5){
  const point=names[i/45]
  if(i%90===0)at(i,()=>{
   c.fillStyle=c.strokeStyle=i?white:red;c.lineJoin='round';c.lineWidth=.2
   const tri=new Path2D('M-.78 -15.4H.78L0 -14.6Z');c.fill(tri);c.stroke(tri)
   c.fillStyle='#0e1311';c.font='700 .78px Arial, Helvetica, sans-serif';c.fillText(point,0,-15.08)
  })
  else if(point){
   at(i,()=>{c.fillStyle=white;c.beginPath();c.moveTo(-.28,-14.74);c.lineTo(.28,-14.74);c.lineTo(0,-14.42);c.fill()})
   c.font='700 .94px Arial, Helvetica, sans-serif'
   for(const [k,letter] of [...point].entries())at(i+(k?1.75:-1.75)*(point[1]==='W'?1.15:1),()=>{c.fillStyle=letter==='N'?red:white;c.fillText(letter,0,-15.08)})
  }else if(i%30===0){
   at(i,()=>{c.fillStyle=white;c.fillRect(-.17,-14.7,.34,.29)})
   c.font='700 1px Arial, Helvetica, sans-serif'
   const digits=[...String(i)];digits.forEach((d,k)=>at(i+(k-(digits.length-1)/2)*2.45,()=>{c.fillStyle=white;c.fillText(d,0,-15.09)}))
  }else if(i%10===0){
   const short=names[(i+5)/45]||names[(i-5)/45]
   at(i,()=>{c.fillStyle=white;c.fillRect(-.14,short?-14.72:-15,.28,short?.31:.6)})
  }
 }
})})

/** Applied gold even Arabic numerals and faceted wedges, in mm with Y down. */
const BAR_ONE=(x:number)=>`M${x-.25} -11.9C${x-.25} -12.22 ${x+.25} -12.22 ${x+.25} -11.9V-9.7C${x+.25} -9.38 ${x-.25} -9.38 ${x-.25} -9.7Z`
const TWO='M-.82 -11.48C-.72 -11.95 -.5 -12.28 .12 -12.28C.68 -12.28 1 -11.95 1 -11.42C1 -11.05 .85 -10.86 .52 -10.6L-.02 -10.18C-.14 -10.06 -.14 -9.88 0 -9.88L.82 -9.88C1.02 -9.88 1.02 -9.42 .82 -9.42L-.62 -9.42C-.86 -9.42 -.92 -9.86 -.68 -10.12L.32 -10.95C.5 -11.1 .56 -11.22 .56 -11.45C.56 -11.75 .4 -11.9 .12 -11.9C-.18 -11.9 -.3 -11.75 -.38 -11.45C-.46 -11.18 -.88 -11.2 -.82 -11.48Z'
const FOUR='M.1 9.64C.3 9.34 .66 9.38 .66 9.68L.64 11.2L.78 11.22C1.02 11.28 1.02 11.5 .8 11.6L.64 11.7L.62 12.05C.6 12.32 .24 12.32 .22 12.05L.18 11.74C.16 11.66 .1 11.64 0 11.64L-.98 11.64C-1.18 11.6 -1.2 11.36 -1.08 11.16ZM.17 10.55C.17 10.38 .06 10.38 -.02 10.48L-.52 11.06C-.56 11.14 -.52 11.2 -.44 11.2L.08 11.2C.15 11.2 .16 11.16 .16 11.1Z'
const SIX='M0 9.38C.45 9.38 .68 9.56 .85 9.84C.96 10.02 .95 10.2 .75 10.24C.55 10.28 .48 10.06 .38 9.96C.28 9.86 .15 9.84 0 9.84C-.36 9.84 -.55 10.05 -.55 10.44C-.35 10.38 -.15 10.38 .05 10.4C.65 10.42 1 10.8 1 11.42C1 12.02 .62 12.34 0 12.34C-.72 12.34 -1.12 11.95 -1.12 11.15C-1.12 9.95 -.82 9.38 0 9.38ZM-.06 10.82C-.4 10.82 -.6 11 -.6 11.38C-.6 11.76 -.4 11.92 -.06 11.92C.3 11.92 .48 11.76 .48 11.38C.48 11 .3 10.82 -.06 10.82Z'
const EIGHT='M-.08 9.4C.48 9.4 .82 9.66 .82 10.12C.82 10.42 .72 10.62 .58 10.74C.82 10.88 .96 11.12 .96 11.46C.96 11.98 .55 12.28 -.08 12.28C-.7 12.28 -1.08 11.98 -1.08 11.46C-1.08 11.12 -.92 10.88 -.7 10.74C-.86 10.62 -.96 10.42 -.96 10.12C-.96 9.66 -.62 9.4 -.08 9.4ZM-.07 9.85C-.32 9.85 -.48 9.95 -.48 10.15C-.48 10.34 -.32 10.44 -.07 10.44C.18 10.44 .34 10.34 .34 10.15C.34 9.95 .18 9.85 -.07 9.85ZM-.07 10.98C-.42 10.98 -.62 11.14 -.62 11.42C-.62 11.72 -.42 11.86 -.07 11.86C.28 11.86 .5 11.72 .5 11.42C.5 11.14 .28 10.98 -.07 10.98Z'
const ZERO='M.83 -12.27C1.5 -12.27 1.86 -11.8 1.86 -10.86C1.86 -9.9 1.5 -9.4 .83 -9.4C.14 -9.4 -.22 -9.9 -.22 -10.86C-.22 -11.8 .14 -12.27 .83 -12.27ZM.83 -11.87C.38 -11.87 .2 -11.55 .2 -10.86C.2 -10.15 .38 -9.82 .83 -9.82C1.26 -9.82 1.43 -10.15 1.43 -10.86C1.43 -11.55 1.26 -11.87 .83 -11.87Z'
const WEDGE='M-.5 -12.26H.5C.64 -12.26 .67 -12.16 .64 -12.05L.2 -9.62C.15 -9.42 -.15 -9.42 -.2 -9.62L-.64 -12.05C-.67 -12.16 -.64 -12.26 -.5 -12.26Z'

const gold=MAT.giltHand
// SARB017 uses warm off-white Seiko LumiBrite that glows bright green at night.
const lume=MAT.creamLume

/** An applied gold figure with a flat top and a polished bevel around it. */
function applied(parent:T.Object3D,path:string,x=0){
 for(const {outline,islands} of pathRecess(path,1,x)){
  const at=(points:Pair[])=>points.map(p=>new T.Vector2(...p)),shape=new T.Shape(at(outline))
  shape.holes=islands.map(points=>new T.Path(at(points)))
  put(parent,new T.ExtrudeGeometry(shape,{depth:.14,bevelThickness:.11,bevelSize:.08,bevelOffset:-.08,bevelSegments:3}),gold,0,0,.02)
 }
}
const mirror=(points:Pair[]):Pair[]=>[...points,...points.filter(([x])=>x>.001).reverse().map(([x,y]):Pair=>[-x,y])]
const vectors=(points:Pair[])=>points.map(p=>new T.Vector2(...p))

/** A gold cathedral hand with warm-ivory LumiBrite cells and open slots. */
function blade(hand:T.Object3D,edge:Pair[],cells:Pair[][],slots:Pair[][]=[]){
 const shape=new T.Shape(vectors(mirror(edge)));shape.holes=[...cells,...slots].map(points=>new T.Path(vectors(points)))
 put(hand,new T.ExtrudeGeometry(shape,{depth:.1,bevelThickness:.05,bevelSize:.05,bevelOffset:-.05,bevelSegments:3}),gold,0,0,.05)
 for(const cell of cells)put(hand,new T.ExtrudeGeometry(new T.Shape(vectors(cell)),{depth:.1,bevelEnabled:false}),lume,0,0,.04)
}
const box=(w0:number,y0:number,w1:number,y1:number):Pair[]=>[[-w0,y0],[w0,y0],[w1,y1],[-w1,y1]]
const hub=(hand:T.Object3D,r:number,z:number,h:number)=>put(hand,polar([[.001,z+h],[r-.07,z+h],[r,z+h-.07],[r,z]],0,0,96),gold)

const LEAF:Pair[]=[[.08,6.2],[.12,5.98],[.38,5.5],[.7,5.12],[.96,4.98],[1.08,5.12],[1.13,5.45],[1.1,5.9],[.95,6.36],[.68,6.8],[.3,7.1],[.12,7.14],[.08,7.05]]
function hands(p:T.Object3D){
 const hour=handAt(p,'hour',.60,54.8*pi/180)
 blade(hour,[[.5,.6],[.53,2],[.6,3.75],[.66,3.86],[.85,4.05],[1.12,4.5],[1.33,5.06],[1.41,5.5],[1.36,6],[1.2,6.5],[.93,7],[.6,7.35],[.34,7.65],[.2,7.98],[.14,8.3],[.12,9.05]],
  [LEAF,LEAF.map(([x,y]):Pair=>[-x,y]).reverse(),mirror([[.23,2.95],[.26,3.75],[.32,3.95],[.68,4.3],[.88,4.66],[.5,4.95],[.18,5.32],[0,5.66]])],[box(.2,1.12,.21,2.62)])
 const minute=handAt(p,'minute',1.02,-53.2*pi/180)
 blade(minute,[[.5,.6],[.53,1.2],[.62,4],[.72,7],[.8,10.55],[.74,10.66],[.42,10.98],[.24,11.2],[.17,11.45],[.13,12],[.11,12.88]],
  [box(.36,4.05,.42,6.98),mirror([[.42,7.24],[.52,10.5],[.5,10.58],[0,10.96]])],[box(.27,1.15,.31,3.84)])
 hub(hour,1.08,-.02,.2);hub(minute,1.08,-.02,.2)
 const seconds=handAt(p,'seconds',1.42,107.6*pi/180)
 blade(seconds,[[.03,-5],[.44,-4.12],[.42,-4],[.2,-3.3],[.13,-2.8],[.13,0],[.105,7.9],[.4,8.12],[.66,8.42],[.78,8.76],[.56,9.26],[.34,9.75],[.2,10.2],[.13,10.7],[.1,11.2],[.075,13.75]],
  [mirror([[0,8.16],[.3,8.3],[.46,8.52],[.51,8.74],[.36,9.12],[0,9.66]])])
 hub(seconds,.7,0,.22)
 put(seconds,polar([[.001,.26],[.09,.26],[.12,.32],[.22,.32],[.3,.27],[.3,.2]],0,0,48),gold)
 coin(p,gold,.42,.05,1.4)
}

const letters=()=>{
 let marks:T.Material[]|undefined
 return ()=>marks??=[.52,.78,1.08].map(tone=>sharedStd({color:new T.Color(0xe6c874).multiplyScalar(tone),metalness:.44,roughness:.30,envMapIntensity:.92,transparent:true,depthWrite:false,
  alphaMap:mask(1024,8,c=>{c.scale(1,.95);seikoMark(c,0,0,7.15)})}))
}
const mark=letters()

/** Rounded rectangle path helper centered at (cx, cy). */
function roundRectPath(cx:number,cy:number,w:number,h:number,r:number,ccw=false){
 const p=new T.Path(),x0=cx-w/2,x1=cx+w/2,y0=cy-h/2,y1=cy+h/2
 if(!ccw){
  p.moveTo(x0+r,y0);p.lineTo(x1-r,y0);p.quadraticCurveTo(x1,y0,x1,y0+r)
  p.lineTo(x1,y1-r);p.quadraticCurveTo(x1,y1,x1-r,y1)
  p.lineTo(x0+r,y1);p.quadraticCurveTo(x0,y1,x0,y1-r)
  p.lineTo(x0,y0+r);p.quadraticCurveTo(x0,y0,x0+r,y0)
 }else{
  p.moveTo(x0+r,y0);p.quadraticCurveTo(x0,y0,x0,y0+r);p.lineTo(x0,y1-r)
  p.quadraticCurveTo(x0,y1,x0+r,y1);p.lineTo(x1-r,y1)
  p.quadraticCurveTo(x1,y1,x1,y1-r);p.lineTo(x1,y0+r)
  p.quadraticCurveTo(x1,y0,x1-r,y0);p.lineTo(x0+r,y0)
 }
 p.closePath()
 return p
}

// Recessed black-disc date window at 3 o'clock with beveled gold rounded border (NO cyclops!).
const DATE={x:10.75,ow:3.88,oh:2.74,iw:3.06,ih:1.90,midW:3.38,midH:2.24,deep:.34}
let dateDiscMat:T.Material|undefined,dateWallMat:T.Material|undefined
function dateMaterials(){
 dateWallMat??=sharedStd({color:0x17321e,roughness:.5,metalness:.06,envMapIntensity:.38,side:T.DoubleSide})
 dateDiscMat??=sharedStd({roughness:.66,metalness:0,envMapIntensity:.22,map:calendarTex(512,384,{date:6},(c,roll)=>{
  c.fillStyle='#090c0b';c.fillRect(0,0,512,384)
  c.translate(256,192);c.scale(512/3.18,384/2.02)
  // Bold wide white Seiko 6R15 "6" matching Seiko's official cutout.
  c.strokeStyle='#f8faf9';c.lineWidth=.28;c.lineCap='butt';c.lineJoin='round'
  roll('date',[-1.59,-1.01,3.18,2.02],(value,posed)=>posed?c.stroke(new Path2D('M.62 -.46C.46 -.58 .26 -.62 .06 -.62C-.38 -.62 -.66 -.32 -.66 .06C-.66 .44 -.34 .64 .08 .64C.52 .64 .74 .46 .74 .22C.74 -.04 .48 -.15 .08 -.15C-.28 -.15 -.58 -.02 -.64 .19')):figures(c,value,{x:.02,y:.01,height:1.54,pen:.28,one:1.66,two:2.5,gap:.2}))
 })})
 return {disc:dateDiscMat,wall:dateWallMat}
}

function dateWindow(p:T.Object3D){
 const {x,ow,oh,midW,midH,iw,ih,deep}=DATE,{disc,wall}=dateMaterials()
 // 1. Applied gleaming beveled gold rounded-rectangle border frame.
 const frame=new T.Shape()
 const x0=x-ow/2,x1=x+ow/2,y0=-oh/2,y1=oh/2,r=.34
 frame.moveTo(x0+r,y0);frame.lineTo(x1-r,y0);frame.quadraticCurveTo(x1,y0,x1,y0+r)
 frame.lineTo(x1,y1-r);frame.quadraticCurveTo(x1,y1,x1-r,y1)
 frame.lineTo(x0+r,y1);frame.quadraticCurveTo(x0,y1,x0,y1-r)
 frame.lineTo(x0,y0+r);frame.quadraticCurveTo(x0,y0,x0+r,y0);frame.closePath()
 frame.holes.push(roundRectPath(x,0,midW,midH,.18,true))
 put(p,new T.ExtrudeGeometry(frame,{depth:.08,bevelThickness:.055,bevelSize:.055,bevelOffset:-.055,bevelSegments:3}),gold,0,0,.01)

 // 2. Dark forest-green beveled inner aperture walls stepping down to the black date disc.
 const outerPts=roundRectPath(x,0,midW+.04,midH+.04,.18).getPoints(16)
 const innerPts=roundRectPath(x,0,iw,ih,.12).getPoints(16)
 const n=outerPts.length-1
 put(p,facing(grid(n,2,(u,v)=>{
  const i=Math.round(u*n),o=outerPts[i],inP=innerPts[i]
  return [lerp(o.x,inP.x,v),lerp(o.y,inP.y,v),lerp(.01,-deep,v)]
 }),[0,0,1]),wall).castShadow=false

 // 3. Matte black lighting-reactive date wheel with crisp white "6".
 put(p,new T.PlaneGeometry(iw+.22,ih+.22),disc,x,0,-deep+.01).castShadow=false
}

function dialwork(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z)
 // Cut real aperture in the green sunray dial plate for the recessed date window.
 const plate=new T.Shape();plate.absarc(0,0,DIAL,0,tau)
 plate.holes.push(roundRectPath(DATE.x,0,DATE.midW,DATE.midH,.18,true))
 const plateGeo=new T.ShapeGeometry(plate,192),{position:pp,uv:pu}=plateGeo.attributes
 for(let i=0;i<pp.count;i++)pu.setXY(i,.5+pp.getX(i)/(2*DIAL),.5+pp.getY(i)/(2*DIAL))
 put(p,plateGeo,dialFace()).castShadow=false
 dateWindow(p)

 for(const [hour,path] of [[1,WEDGE],[2,TWO],[4,FOUR],[5,WEDGE],[6,SIX],[7,WEDGE],[8,EIGHT],[9,WEDGE],[11,WEDGE]] as const)
  applied(groupAt(p,0,0,0,(hour>3&&hour<9&&path!==WEDGE?pi:0)-hour*pi/6),path)
 applied(p,BAR_ONE(-.8));applied(p,TWO,.66)
 const ten=groupAt(p,0,0,0,pi/3);applied(ten,BAR_ONE(-.87));applied(ten,ZERO)

 // 12 warm-ivory Seiko LumiBrite domed pips sitting on the white radial hour blocks.
 for(let i=0;i<12;i++){
  const at=groupAt(p,0,0,0,-i*pi/6)
  coin(at,steel,.41,0,.03,0,13.52)
  put(at,new T.SphereGeometry(.38,28,12,0,tau,0,pi/2).rotateX(pi/2).scale(1,1,.28),lume,0,13.52,.025)
 }
 mark().forEach((m,i)=>{put(p,new T.PlaneGeometry(8,8),m,0,6.24,.03+i*.05).castShadow=false})

 // Internal compass ring sloping up to the polished wall under the sapphire.
 const compass=polar([[14.42,.4],[RING,.95]]),{position,uv}=compass.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/(2*RING),.5+position.getY(i)/(2*RING))
 put(p,facing(compass,[0,0,1]),compassFace()).castShadow=false
 put(p,polar([[14.4,0],[14.42,.4]]),MAT.darkVoid)
 put(p,polar([[RING-.02,.95],[15.82,1.15],[16.02,1.35],[16.2,1.88],[16.2,2.52]]),steel).receiveShadow=false
 hands(p)

 // Flat sapphire crystal with a polished bevel — NO cyclops magnifier on SARB017.
 put(root,polar([[16.2,DIAL_Z+2.2],[17.02,11.32],[17,11.44]]),crystalEdge)
 put(root,polar([[16.25,TOP-.02],[16.95,11.52],[17,11.4]]),crystalEdge)
 put(root,polar([[.001,TOP],[16.15,TOP],[16.27,TOP-.03]]),MAT.crystal).renderOrder=1
}

/* ---------- Solid Alpinist Mountain Caseback ---------- */

const notchMat=sharedStd({color:0x868a8e,metalness:.72,roughness:.38,envMapIntensity:.75})
let solidBackMat:T.Material|undefined

/** Solid circular-brushed stainless steel backplate with concentric rings, Alpinist mountain logo and perimeter text. */
function paintSolidBack(){
 const D=28.6
 return solidBackMat??=sharedStd({
  roughness:.40,metalness:.80,envMapIntensity:.86,
  map:canvasTex(2048,2048,c=>{
   const S=2048/D
   c.fillStyle='#cacdd0';c.fillRect(0,0,2048,2048)
   c.translate(1024,1024);c.scale(S,S)
   // Rotate 180 deg so the mountain emblem and inscriptions read right-side-up when flipped over X.
   c.rotate(pi)

   // Fine circular brushing with seeded PRNG so texture rebuilds deterministically.
   let seed=1706
   const rand=()=>(seed=seed*16807%2147483647)/2147483647
   for(let r=.4;r<14.3;r+=.08){
    const tone=190+Math.round((rand()-.5)*22)
    c.strokeStyle=`rgba(${tone},${tone+1},${tone+3},.42)`
    c.lineWidth=.06
    c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
   }
   // Subtle radial satin sheen across the brushed steel disc.
   const sheen=c.createLinearGradient(-14,-14,14,14)
   sheen.addColorStop(0,'rgba(255,255,255,.18)')
   sheen.addColorStop(.5,'rgba(128,132,136,.05)')
   sheen.addColorStop(1,'rgba(255,255,255,.15)')
   c.fillStyle=sheen;c.beginPath();c.arc(0,0,14.3,0,tau);c.fill()

   const etch='#55595e',hi='rgba(246,248,250,.48)'
   // Three fine concentric medallion rings around the Alpinist emblem.
   for(const [r,w] of [[5.85,.13],[6.45,.12],[7.05,.09]] as const){
    c.strokeStyle=hi;c.lineWidth=w+.08;c.beginPath();c.arc(.04,.04,r,0,tau);c.stroke()
    c.strokeStyle=etch;c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
   }

   // Iconic Seiko Alpinist three-peak mountain logo with diagonal "Alpinist" script along the right ridge.
   const drawMountain=(dx:number,dy:number,color:string,w:number)=>{
    c.save();c.translate(dx,dy);c.strokeStyle=c.fillStyle=color;c.lineWidth=w;c.lineCap='round';c.lineJoin='round'
    // Left sweeping concave ridge rising to the tall summit, plus upper-right slope down to "Alpinist".
    c.stroke(new Path2D('M-4.1 2.45C-2.4 -.2 -1.05 -2.5 -.15 -4.45L.65 -2.95'))
    // Double angular mountain snow-ridge strokes forming the stylized three peaks inside the base.
    c.stroke(new Path2D('M-3.55 2.45L-2.6 1.25L2.1 1.25'))
    c.stroke(new Path2D('M-2.2 2.85L-1.5 2.05L4.05 2.05L3.35 .92'))
    // Diagonal "Alpinist" script climbing up-left along the right ridge of the mountain (A at lower-right, t near summit).
    c.save()
    c.translate(2.02,-.62)
    c.rotate(-121*pi/180)
    c.font='italic 700 1.44px Georgia, "Times New Roman", serif'
    c.textAlign='center';c.textBaseline='middle'
    c.fillText('Alpinist',0,0)
    c.restore()
    c.restore()
   }
   drawMountain(.05,.05,hi,.24)
   drawMountain(0,0,etch,.19)

   // Perimeter circular engraving at r=10.95 mm (exact SARB017 6R15-00E0 caseback layout).
   const ringText=(text:string,from:number,to:number,r:number,font:string)=>{
    c.fillStyle=etch;along(c,text,from,to,r,font)
   }
   const pFont='600 1.12px Arial, Helvetica, sans-serif'
   ringText('WATER RESISTANT 20BAR',-72,18,10.95,pFont)
   ringText('ST.STEEL',28,60,10.95,pFont)
   ringText('6R15-00E0',88,128,10.95,pFont)
   ringText('MADE IN JAPAN',160,214,10.95,pFont)

   // Boxed [A6] mark at 143 deg on the perimeter ring.
   c.save()
   c.rotate(143*pi/180)
   c.strokeStyle=etch;c.lineWidth=.12
   c.strokeRect(-1.02,-11.55,2.04,1.2)
   c.fillStyle=etch;c.font='600 .92px Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='middle'
   c.fillText('A6',0,-10.94)
   c.restore()

   // Official SEIKO wordmark along the lower-left arc (~252 deg).
   c.save()
   c.rotate(252*pi/180)
   c.fillStyle=c.strokeStyle=etch
   seikoMark(c,0,-10.95,6.4)
   c.restore()

   // Inner 6-digit serial arc inside ST.STEEL / 6R15-00E0.
   ringText('690017',48,84,8.65,'600 1.05px Arial, Helvetica, sans-serif')
  })
 })
}

function buildBack(root:T.Object3D){
 // Outer polished beveled ring of the screw-down solid caseback (listed outside-in so normals face outward/-Z).
 put(root,polar([[17.65,1.65],[17.62,1.15],[17.3,.82],[14.8,.12],[14.4,.02],[14.25,0]]),steel)
 // Flat solid circular-brushed stainless steel backplate resting at Z=0.
 const back=groupAt(root,0,0,0);back.rotation.y=pi
 put(back,new T.CircleGeometry(14.28,128),paintSolidBack(),0,0,.005).castShadow=false
 // Six crisp rectangular opener notches evenly spaced around the polished caseback bevel.
 const slopeTilt=Math.atan2(.7,2.5)
 for(let i=0;i<6;i++){
  const t=(i+.5)*pi/3,at=groupAt(back,16.15*sin(t),16.15*cos(t),-.52,-t)
  const slot=groupAt(at);slot.rotation.x=-slopeTilt
  put(slot,new T.PlaneGeometry(2.15,1.22),MAT.darkVoid,0,0,.01)
  put(slot,new T.PlaneGeometry(1.92,.96),notchMat,0,.04,.022)
 }
}

/* ---------- Strap & Unsigned Pin Buckle ---------- */

const LEATHER=['alligator',768,1536] as const
let strapMat:T.MeshStandardMaterial|undefined,plain:Record<'loop'|'lining',T.Material>|undefined

/** Dark reddish-brown alligator-embossed calfskin strap (20 mm tapering to 18 mm) with dark brown stitching. */
function strapFinish(){
 const w=768,h=1536
 const paint=(relief:boolean)=>canvasTex(w,h,c=>{
  layPattern(c,LEATHER,relief)
  if(!relief){
   c.globalCompositeOperation='multiply'
   c.fillStyle='#c49588'
   c.fillRect(0,0,w,h)
   c.globalCompositeOperation='source-over'
  }
  for(const x of [76,692])for(let y=0;y<h;y+=96){
   c.fillStyle=relief?'rgba(0,0,0,.45)':'rgba(18,8,4,.62)';c.fillRect(x-7,y,14,96)
   c.fillStyle=relief?'#e4e4e4':'#381a10';c.beginPath();c.roundRect(x-5,y+8,10,78,5);c.fill()
  }
 })
 const map=paint(false),bump=paint(true)
 bump.colorSpace=T.NoColorSpace
 for(const t of [map,bump]){t.wrapT=T.RepeatWrapping;t.repeat.set(1,1.65)}
 return sharedStd({map,bumpMap:bump,bumpScale:1.4,roughness:.42,envMapIntensity:.52,side:T.DoubleSide})
}

const plainLeather=()=>{
 const map=canvasTex(512,320,c=>{
  c.fillStyle='#42251b';c.fillRect(0,0,512,320)
  for(const x of [40,472])for(let y=0;y<320;y+=64){c.fillStyle='#643c2c';c.beginPath();c.roundRect(x-4,y+6,8,50,4);c.fill()}
 })
 map.wrapT=T.RepeatWrapping
 return {loop:sharedStd({color:0x46261b,roughness:.46,envMapIntensity:.5}),lining:sharedStd({map,roughness:.72,envMapIntensity:.38,side:T.DoubleSide})}
}

/**
 * OEM SARB017 unsigned brushed stainless steel pin buckle:
 * tapered curved side arms meeting a broad gently arched front bar with a small U-notch for the round tang.
 */
const buckleFrame={
 reach:7.0,
 sink:(y:number)=>.01*(y+1)**2,
 shape(inner:number){
  const outNear=inner+1.45,outFar=inner+1.85,near=-5.2,barIn=5.0,barOut=9.3,r=1.6
  const shape=new T.Shape()
  // Outer silhouette with smooth rounded corners and broad gently curved front bar.
  shape.moveTo(-outNear,near+.6)
  shape.quadraticCurveTo(-outNear,near,-outNear+.6,near)
  shape.lineTo(-inner,near);shape.lineTo(-inner,barIn)
  // Inner edge of front bar with a crisp central U-notch where the pin tip seats.
  shape.lineTo(-1.15,barIn);shape.quadraticCurveTo(-.78,barIn,-.72,barIn+.88)
  shape.quadraticCurveTo(0,barIn+1.15,.72,barIn+.88)
  shape.quadraticCurveTo(.78,barIn,1.15,barIn)
  shape.lineTo(inner,barIn);shape.lineTo(inner,near)
  shape.lineTo(outNear-.6,near);shape.quadraticCurveTo(outNear,near,outNear,near+.6)
  shape.quadraticCurveTo(outFar+.1,1.5,outFar,barOut-r)
  shape.absarc(outFar-r,barOut-r,r,0,pi/2,false)
  shape.quadraticCurveTo(0,barOut+.38,-outFar+r,barOut)
  shape.absarc(-outFar+r,barOut-r,r,pi/2,pi,false)
  shape.quadraticCurveTo(-outFar-.1,1.5,-outNear,near+.6)
  shape.closePath()
  return shape
 }
}

export function sarb017(a:number,b:number){
 const root=new T.Group()
 casework(root);buildBack(root);dialwork(root)
 const material=strapMat??=strapFinish(),{loop,lining}=plain??=plainLeather()
 const buckleMetal=metal('steel','satinAcross')
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,BAR.y,BAR.z,1.5)),
  width:19.8,buckleWidth:18,thick:2.9,padding:.6,rolled:true,material,lining,
  loops:[13.5,20.5],
  holes:{pitch:6.5,before:4,after:2,shape:()=>new T.CircleGeometry(.8,24)},
  buckle:{metal:buckleMetal,bow:()=>0,bar:4.3,depth:1.85,loop,frame:buckleFrame}
 }))
 return root
}

export const models:Models={
 'seiko-alpinist-sarb017':sarb017
}
export const prepare:Prepare=()=>needsPaint(strapMat?.map)?preparePattern(LEATHER):undefined
