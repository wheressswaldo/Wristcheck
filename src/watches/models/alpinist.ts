import * as T from 'three'
import {calendarTex,figures} from '../calendar.ts'
import {traced} from '../case.ts'
import {engraving} from '../clasp.ts'
import type {Piece} from '../clasp.ts'
import {along,mask} from '../dial-print.ts'
import {pathRecess} from '../engraving.ts'
import {coin,facing,grid,groupAt,handAt,polar,put,tau} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {metal} from '../metal.ts'
import {MAT,canvasTex,needsPaint,sharedStd} from '../materials.ts'
import {layPattern,preparePattern} from '../patterns.ts'
import {cyclops,dateLens} from '../brands/rolex.ts'
import {movementPlate} from '../brands/seiko-back.ts'
import {caseSkin,curve,seikoMark} from '../brands/seiko-diver.ts'
import {buildStrap} from '../strap.ts'
import {sunray} from '../sunray.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models,Prepare} from '../index.ts'

const {sin,cos,max,PI:pi}=Math
const {lerp,smoothstep}=T.MathUtils
const {steel}=MAT

// Seiko Prospex Alpinist SPB121J1. The plan is measured on the maker's front photo at 28.45 px/mm, with the
// dial 0.1 mm right of and below the pinion there. Heights are read from two photos of the crown side.

const DIAL_Z=9.1,DIAL=14.42,TOP=13.1

/* ---------- Case ---------- */

const L=23.2,INNER=10.05,CLIP=18.2
const flank=traced([[0,19.75],[2.5,19.62],[5,19.2],[7.5,18.35],[10,17.2],[13,15.85],[16.3,14.6],[20,13.2],[22.4,12.25],[L,11.95]])
const deck=traced([[0,9.9],[10,9.85],[14.5,9.5],[18.3,8.4],[20.5,6.8],[22.2,5],[L,3.8]])
const foot=traced([[0,2.5],[14,2.75],[17.2,3],[20.5,2.4],[L,1.25]])
/** The crown at 4 o'clock turns the compass ring. */
const SECOND=30*pi/180,CROWN_Z=6.4
const beside=(t:number,n:number):Pair=>[t*cos(SECOND)+n*sin(SECOND),-t*sin(SECOND)+n*cos(SECOND)]

/** One side of the case from above, from the lug at 12 to the lug at 6. */
function outline(crowns:boolean):Pair[]{
 const down=(from:number,to:number,n:number)=>Array.from({length:n+1},(_,i):Pair=>{const y=lerp(from,to,i/n);return [flank(Math.abs(y)),y]})
 // The lugs are cut at a slant, longer on the inside.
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

const ring=(points:Pair[])=>polar([...points].reverse())
/** Eight broad pads with finely ribbed hollows between them, a neck and a smooth cap. */
function crown(root:T.Object3D,name:string,angle:number,at:number,dimple:boolean){
 const p=groupAt(root,0,0,CROWN_Z);p.name=name
 p.rotation.order='ZYX';p.rotation.set(0,pi/2,-angle)
 put(p,polar([[1.9,16.8],[1.9,at-.1],[2.5,at-.05]]),steel)
 const pads=8,steps=36,rows:[number,number,number][]=[[2.45,0,0],[2.72,.06,.6],[2.87,.24,1],[2.87,2.72,1],[2.78,2.92,.7],[2.5,3.02,0]]
 put(p,facing(grid(pads*steps,rows.length-1,(u,v)=>{
  const i=Math.round(u*pads*steps),t=i/steps*tau/pads,share=Math.abs(i%steps/steps-.5)*2,[r,z,cut]=rows[Math.round(v*(rows.length-1))]
  const hollow=smoothstep(share,.42,.58),ribs=share>.6?(i%2)*.09:0
  const q=r-cut*(.3*hollow+ribs-.05*(1-hollow)*(1-(share/.42)**2))
  return [sin(t)*q,cos(t)*q,at+z]
 }),[0,0,1]),steel)
 put(p,polar(dimple
  ?[[2.52,at+3],[2.46,at+3.3],[2.3,at+3.55],[2.05,at+3.66],[1.7,at+3.6],[1.2,at+3.4],[.6,at+3.28],[.001,at+3.24]]
  :[[2.52,at+3],[2.46,at+3.3],[2.36,at+3.8],[2.2,at+4],[1.95,at+4.08],[.001,at+4.14]]),steel)
}

const crystalEdge=sharedStd({color:0x59625f,roughness:.16,metalness:.35,envMapIntensity:.55})
function casework(root:T.Object3D){
 const skin={inner:INNER,length:L,clip:CLIP,flank,deck:(y:number)=>deck(Math.abs(y)),foot:(y:number)=>foot(Math.abs(y)),facet:.55,steep:(x:number,y:number)=>x>18.5&&Math.abs(y)<3.3||Math.abs(x*sin(SECOND)+y*cos(SECOND))<3.4&&y<-5}
 caseSkin(root,1,outline(true),skin);caseSkin(root,-1,outline(false),skin)
 put(root,polar([[17.6,2.2],[18.2,2.55],[18.25,2.9],[18.25,9.7],[18,9.95]]),steel)
 // The polished bezel slopes in one broad face from its edge to the crystal.
 put(root,polar([[17.9,9.95],[18.6,9.98],[18.85,10.05],[19.02,10.85],[19.04,10.95],[19,11.06],[18.1,11.86],[17.25,12.56],[17.1,12.62],[17,12.58],[16.98,12.3]]),steel)
 crown(root,'',0,19.95,false);crown(root,'buttons',SECOND,18.75,true)
 for(const s of [-1,1])put(root,new T.CylinderGeometry(.75,.75,20.4,24).rotateZ(pi/2),steel,0,s*BAR.y,BAR.z)
}
const BAR={y:20.9,z:3.5}

/* ---------- Dial ---------- */

/** Prospex sign, script and depth rating, in mm from the pinion with Y down. */
const SIGN=new Path2D('M-1 2.83L-.19 2.83L-.08 2.93L-.5 3.47L-.56 3.43ZM-.6 3.02L-.42 3.27L-.24 3.02ZM.12 2.83L1.02 2.83L.48 3.54L0 3.54L-.7 4.43L-1.05 4.43ZM.28 3.04L.06 3.35L.36 3.35L.59 3.04ZM-.06 3.67L.52 3.67L1.04 4.43L.22 4.43L.02 4.24L.02 4L.1 3.9L-.14 3.88ZM.2 3.98L.38 4.22L.62 4.22L.36 3.9ZM-.4 4.17L-.03 4.17L-.2 4.43L-.58 4.43Z')
function script(c:CanvasRenderingContext2D){
 c.fill(SIGN,'evenodd')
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
 c.lineCap='butt';c.lineJoin='miter'
 line(.19,'M-2.2 6.88Q-2.2 6.64 -1.98 6.64H-1.72Q-1.52 6.64 -1.52 6.8T-1.72 6.96H-1.98Q-2.2 6.97 -2.2 7.14V7.25H-1.43',
  'M-1.02 6.64H-.78Q-.57 6.64 -.57 6.85V7.04Q-.57 7.25 -.78 7.25H-1.02Q-1.23 7.25 -1.23 7.04V6.85Q-1.23 6.64 -1.02 6.64Z',
  'M-.15 6.72H.25Q.42 6.72 .42 6.85T.25 6.99H-.15M.25 6.99Q.46 6.99 .46 7.13T.25 7.27H-.15V6.62','M1.6 7.36V6.72H2Q2.2 6.72 2.2 6.87T2 7.03H1.6M1.95 7.03Q2.2 7.04 2.2 7.36')
 line(.17,'M.65 7.36L1 6.7H1.04L1.39 7.36M.8 7.17H1.24')
}
const BLOCK=.8
function printDial(c:CanvasRenderingContext2D){
 c.fillStyle=c.strokeStyle='#fff'
 script(c)
 c.lineWidth=.12;c.beginPath();c.arc(0,0,12.96,0,tau);c.stroke()
 for(let i=0;i<360;i++){
  const near=(i+15)%30-15
  c.save();c.rotate(i*pi/180)
  if(!near)c.fillRect(-BLOCK/2,-14.32,BLOCK,1.4)
  else if(Math.abs(near)>2){const long=i%6===0;c.fillRect(long?-.075:-.055,-14.32,long?.15:.11,long?1.17:.72)}
  c.restore()
 }
 const font='600 .42px Arial, Helvetica, sans-serif'
 // Upright along the lower edge, so the letters run counterclockwise.
 const lower=(text:string,from:number,to:number)=>[...text].forEach((l,i)=>{
  c.save();c.rotate((180-lerp(from,to,i/max(1,text.length-1)))*-pi/180);c.font=font;c.textAlign='center';c.textBaseline='middle';c.fillText(l,0,12.5);c.restore()
 })
 lower('JAPAN',202.6,195);lower('6R35-',191.6,186);lower('00F0',174.2,169.9);lower('R',167,167);lower('2',164,164)
}
const COLORS={shade:new T.Color(0x0c201b),highlight:new T.Color(0x2b5039),lettering:new T.Color(0xeef2ee)}
let dialMat:T.Material|undefined
const dialFace=()=>dialMat??=sunray(canvasTex(3072,3072,c=>{
 c.translate(1536,1536);c.scale(1536/DIAL,1536/DIAL);printDial(c)
}),COLORS)

/** The compass ring under the crystal, which the second crown turns. */
const RING=15.75
let compassMat:T.Material|undefined
const compassFace=()=>compassMat??=sharedStd({roughness:.42,envMapIntensity:.45,map:canvasTex(3072,3072,c=>{
 c.fillStyle='#243f38';c.fillRect(0,0,3072,3072)
 c.translate(1536,1536);c.scale(1536/RING,1536/RING)
 c.textAlign='center';c.textBaseline='middle'
 const white='#ffffff',red='#d8626a',names=['N','NE','E','SE','S','SW','W','NW']
 const at=(degrees:number,paint:()=>void)=>{c.save();c.rotate(degrees*pi/180);paint();c.restore()}
 for(let i=0;i<360;i+=5){
  const point=names[i/45]
  if(i%90===0)at(i,()=>{
   c.fillStyle=c.strokeStyle=i?white:red;c.lineJoin='round';c.lineWidth=.2
   const tri=new Path2D('M-.78 -15.4H.78L0 -14.6Z');c.fill(tri);c.stroke(tri)
   c.fillStyle='#10181a';c.font='700 .78px Arial, Helvetica, sans-serif';c.fillText(point,0,-15.08)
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

/** Outlines traced from the photo, in the direction of each hour, with Y down. */
const BAR_ONE=(x:number)=>`M${x-.25} -11.9C${x-.25} -12.22 ${x+.25} -12.22 ${x+.25} -11.9V-9.7C${x+.25} -9.38 ${x-.25} -9.38 ${x-.25} -9.7Z`
const TWO='M-.82 -11.48C-.72 -11.95 -.5 -12.28 .12 -12.28C.68 -12.28 1 -11.95 1 -11.42C1 -11.05 .85 -10.86 .52 -10.6L-.02 -10.18C-.14 -10.06 -.14 -9.88 0 -9.88L.82 -9.88C1.02 -9.88 1.02 -9.42 .82 -9.42L-.62 -9.42C-.86 -9.42 -.92 -9.86 -.68 -10.12L.32 -10.95C.5 -11.1 .56 -11.22 .56 -11.45C.56 -11.75 .4 -11.9 .12 -11.9C-.18 -11.9 -.3 -11.75 -.38 -11.45C-.46 -11.18 -.88 -11.2 -.82 -11.48Z'
const FOUR='M.1 9.64C.3 9.34 .66 9.38 .66 9.68L.64 11.2L.78 11.22C1.02 11.28 1.02 11.5 .8 11.6L.64 11.7L.62 12.05C.6 12.32 .24 12.32 .22 12.05L.18 11.74C.16 11.66 .1 11.64 0 11.64L-.98 11.64C-1.18 11.6 -1.2 11.36 -1.08 11.16ZM.17 10.55C.17 10.38 .06 10.38 -.02 10.48L-.52 11.06C-.56 11.14 -.52 11.2 -.44 11.2L.08 11.2C.15 11.2 .16 11.16 .16 11.1Z'
const SIX='M0 9.38C.45 9.38 .68 9.56 .85 9.84C.96 10.02 .95 10.2 .75 10.24C.55 10.28 .48 10.06 .38 9.96C.28 9.86 .15 9.84 0 9.84C-.36 9.84 -.55 10.05 -.55 10.44C-.35 10.38 -.15 10.38 .05 10.4C.65 10.42 1 10.8 1 11.42C1 12.02 .62 12.34 0 12.34C-.72 12.34 -1.12 11.95 -1.12 11.15C-1.12 9.95 -.82 9.38 0 9.38ZM-.06 10.82C-.4 10.82 -.6 11 -.6 11.38C-.6 11.76 -.4 11.92 -.06 11.92C.3 11.92 .48 11.76 .48 11.38C.48 11 .3 10.82 -.06 10.82Z'
const EIGHT='M-.08 9.4C.48 9.4 .82 9.66 .82 10.12C.82 10.42 .72 10.62 .58 10.74C.82 10.88 .96 11.12 .96 11.46C.96 11.98 .55 12.28 -.08 12.28C-.7 12.28 -1.08 11.98 -1.08 11.46C-1.08 11.12 -.92 10.88 -.7 10.74C-.86 10.62 -.96 10.42 -.96 10.12C-.96 9.66 -.62 9.4 -.08 9.4ZM-.07 9.85C-.32 9.85 -.48 9.95 -.48 10.15C-.48 10.34 -.32 10.44 -.07 10.44C.18 10.44 .34 10.34 .34 10.15C.34 9.95 .18 9.85 -.07 9.85ZM-.07 10.98C-.42 10.98 -.62 11.14 -.62 11.42C-.62 11.72 -.42 11.86 -.07 11.86C.28 11.86 .5 11.72 .5 11.42C.5 11.14 .28 10.98 -.07 10.98Z'
const ZERO='M.83 -12.27C1.5 -12.27 1.86 -11.8 1.86 -10.86C1.86 -9.9 1.5 -9.4 .83 -9.4C.14 -9.4 -.22 -9.9 -.22 -10.86C-.22 -11.8 .14 -12.27 .83 -12.27ZM.83 -11.87C.38 -11.87 .2 -11.55 .2 -10.86C.2 -10.15 .38 -9.82 .83 -9.82C1.26 -9.82 1.43 -10.15 1.43 -10.86C1.43 -11.55 1.26 -11.87 .83 -11.87Z'
const WEDGE='M-.5 -12.26H.5C.64 -12.26 .67 -12.16 .64 -12.05L.2 -9.62C.15 -9.42 -.15 -9.42 -.2 -9.62L-.64 -12.05C-.67 -12.16 -.64 -12.26 -.5 -12.26Z'

const gold=MAT.giltHand
/** An applied figure with a flat top and a polished bevel around it. */
function applied(parent:T.Object3D,path:string,x=0){
 for(const {outline,islands} of pathRecess(path,1,x)){
  const at=(points:Pair[])=>points.map(p=>new T.Vector2(...p)),shape=new T.Shape(at(outline))
  shape.holes=islands.map(points=>new T.Path(at(points)))
  put(parent,new T.ExtrudeGeometry(shape,{depth:.14,bevelThickness:.11,bevelSize:.08,bevelOffset:-.08,bevelSegments:3}),gold,0,0,.02)
 }
}
const mirror=(points:Pair[]):Pair[]=>[...points,...points.filter(([x])=>x>.001).reverse().map(([x,y]):Pair=>[-x,y])]
const vectors=(points:Pair[])=>points.map(p=>new T.Vector2(...p))
/** A gold hand with cells of lume and open slots, 0.2 mm thick. */
function blade(hand:T.Object3D,edge:Pair[],cells:Pair[][],slots:Pair[][]=[]){
 const shape=new T.Shape(vectors(mirror(edge)));shape.holes=[...cells,...slots].map(points=>new T.Path(vectors(points)))
 put(hand,new T.ExtrudeGeometry(shape,{depth:.1,bevelThickness:.05,bevelSize:.05,bevelOffset:-.05,bevelSegments:3}),gold,0,0,.05)
 for(const cell of cells)put(hand,new T.ExtrudeGeometry(new T.Shape(vectors(cell)),{depth:.1,bevelEnabled:false}),MAT.lumeBlue,0,0,.04)
}
const box=(w0:number,y0:number,w1:number,y1:number):Pair[]=>[[-w0,y0],[w0,y0],[w1,y1],[-w1,y1]]
const hub=(hand:T.Object3D,r:number,z:number,h:number)=>put(hand,polar([[r,z],[r,z+h-.07],[r-.07,z+h],[.001,z+h]],0,0,96),gold)

const LEAF:Pair[]=[[.08,6.2],[.12,5.98],[.38,5.5],[.7,5.12],[.96,4.98],[1.08,5.12],[1.13,5.45],[1.1,5.9],[.95,6.36],[.68,6.8],[.3,7.1],[.12,7.14],[.08,7.05]]
function hands(p:T.Object3D){
 const hour=handAt(p,'hour',.62,55.5*pi/180)
 blade(hour,[[.5,.6],[.53,2],[.6,3.75],[.66,3.86],[.85,4.05],[1.12,4.5],[1.33,5.06],[1.41,5.5],[1.36,6],[1.2,6.5],[.93,7],[.6,7.35],[.34,7.65],[.2,7.98],[.14,8.3],[.12,9.05]],
  [LEAF,LEAF.map(([x,y]):Pair=>[-x,y]).reverse(),mirror([[.23,2.95],[.26,3.75],[.32,3.95],[.68,4.3],[.88,4.66],[.5,4.95],[.18,5.32],[0,5.66]])],[box(.2,1.12,.21,2.62)])
 const minute=handAt(p,'minute',1.05,-52.3*pi/180)
 blade(minute,[[.5,.6],[.53,1.2],[.62,4],[.72,7],[.8,10.55],[.74,10.66],[.42,10.98],[.24,11.2],[.17,11.45],[.13,12],[.11,12.88]],
  [box(.36,4.05,.42,6.98),mirror([[.42,7.24],[.52,10.5],[.5,10.58],[0,10.96]])],[box(.27,1.15,.31,3.84)])
 hub(hour,1.08,-.02,.2);hub(minute,1.08,-.02,.2)
 const seconds=handAt(p,'seconds',1.45,107.5*pi/180)
 blade(seconds,[[.03,-5],[.44,-4.12],[.42,-4],[.2,-3.3],[.13,-2.8],[.13,0],[.105,7.9],[.4,8.12],[.66,8.42],[.78,8.76],[.56,9.26],[.34,9.75],[.2,10.2],[.13,10.7],[.1,11.2],[.075,13.75]],
  [mirror([[0,8.16],[.3,8.3],[.46,8.52],[.51,8.74],[.36,9.12],[0,9.66]])])
 hub(seconds,.7,0,.22)
 put(seconds,polar([[.3,.2],[.3,.27],[.22,.32],[.12,.32],[.09,.26],[.001,.26]],0,0,48),gold)
 coin(p,gold,.42,.05,1.42)
}

const letters=()=>{
 let marks:T.Material[]|undefined
 return ()=>marks??=[.42,.68,1].map(tone=>sharedStd({color:new T.Color(0xc9ab66).multiplyScalar(tone),metalness:.35,roughness:.38,envMapIntensity:.75,transparent:true,depthWrite:false,
  alphaMap:mask(1024,8,c=>{c.scale(1,1.13);seikoMark(c,0,0,7.2)})}))
}
const mark=letters()
const LENS_X=10.35
/** The 6 as Seiko's pictures show it, wide and magnified. */
const six=(c:CanvasRenderingContext2D)=>{
 c.strokeStyle='#000';c.lineWidth=.32;c.lineCap='butt'
 c.stroke(new Path2D('M1.62 -.72C1.2 -.86 .75 -.92 .35 -.92C-.55 -.92 -1.05 -.4 -1.05 .25C-1.05 .9 -.45 1.22 .38 1.22C1.25 1.22 1.72 .95 1.72 .48C1.72 .02 1.2 -.15 .4 -.15C-.35 -.15 -.95 .08 -1.05 .42'))
}
const WINDOW:Pair=[2.42,1.68]
let lens:T.Material|undefined
function dialwork(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z)
 put(p,new T.CircleGeometry(DIAL,192),dialFace()).castShadow=false
 for(const [hour,path] of [[1,WEDGE],[2,TWO],[4,FOUR],[5,WEDGE],[6,SIX],[7,WEDGE],[8,EIGHT],[9,WEDGE],[11,WEDGE]] as const)
  applied(groupAt(p,0,0,0,(hour>3&&hour<9&&path!==WEDGE?pi:0)-hour*pi/6),path)
 applied(p,BAR_ONE(-.8));applied(p,TWO,.66)
 const ten=groupAt(p,0,0,0,pi/3);applied(ten,BAR_ONE(-.87));applied(ten,ZERO)
 for(let i=0;i<12;i++){
  const at=groupAt(p,0,0,0,-i*pi/6)
  coin(at,steel,.43,0,.04,0,13.5);coin(at,MAT.lumeBlue,.36,.03,.09,0,13.5)
 }
 mark().forEach((m,i)=>{put(p,new T.PlaneGeometry(8,8),m,.03,5.96,.03+i*.05).castShadow=false})
 // From the flat dial the ring rises to the polished wall under the crystal.
 const compass=polar([[RING,.95],[14.42,.4]]),{position,uv}=compass.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/(2*RING),.5+position.getY(i)/(2*RING))
 put(p,facing(compass,[0,0,1]),compassFace()).castShadow=false
 put(p,polar([[14.42,.4],[14.4,0]]),MAT.darkVoid)
 put(p,polar([[RING-.02,.95],[15.82,1.15],[16.02,1.35],[16.2,1.9],[16.2,2.6]]),steel).receiveShadow=false
 hands(p)
 // Sapphire with a broad polished bevel, which looks grey from the front.
 put(root,polar([[16.2,DIAL_Z+2.3],[17.02,12.35],[17,12.46]]),crystalEdge)
 put(root,polar([[17,12.42],[16.95,12.55],[16.25,TOP-.02]]),crystalEdge)
 put(root,polar([[16.27,TOP-.03],[16.15,TOP],[.001,TOP]]),MAT.crystal).renderOrder=1
 lens??=dateLens(0xb9c2bf,calendarTex(768,533,{date:6},(c,roll)=>{
  c.translate(384,266.5);c.scale(768/(2*WINDOW[0]),533/(2*WINDOW[1]));c.strokeStyle='#000'
  roll('date',[-WINDOW[0],-WINDOW[1],2*WINDOW[0],2*WINDOW[1]],(value,posed)=>posed?six(c):figures(c,value,{x:value>9?.12:.33,y:.15,height:2.46,pen:.32,one:3,two:3.7}))
 }),[WINDOW[0]+.05,WINDOW[1]+.05],WINDOW)
 cyclops(root,LENS_X,TOP+.01,lens,.8)
}

/* ---------- Back ---------- */

const GLASS=10.9
let movement:Record<'plate'|'print'|'glass'|'ring',T.Material>|undefined
const notch=sharedStd({color:0x707274,metalness:.6,roughness:.45,envMapIntensity:.6})
const rotor=sharedStd({color:0xa3a5a8,metalness:.55,roughness:.4,envMapIntensity:.75})
const paintBack=()=>({
 plate:sharedStd({roughness:.42,metalness:.55,envMapIntensity:.8,map:canvasTex(1024,1024,c=>{
  c.translate(512,512);c.scale(512/13.4,512/13.4);movementPlate(c)
 })}),
 print:sharedStd({color:0x2b2c2e,transparent:true,roughness:.6,alphaMap:mask(1024,2*GLASS,c=>{
  // Read with 6 o'clock down, as in the maker's picture of the back.
  const lower=(text:string,from:number,to:number,r:number,font:string)=>{
   c.font=font;c.textAlign='center';c.textBaseline='middle'
   ;[...text].forEach((l,i)=>{c.save();c.rotate(-lerp(from,to,(i+.5)/text.length)*pi/180);c.fillText(l,0,r);c.restore()})
  }
  lower('SEIKO TIME CORP.',-72,72,3.7,'600 .72px Arial, Helvetica, sans-serif')
  seikoMark(c,0,6.35,6)
  const font='600 .78px Arial, Helvetica, sans-serif'
  lower('6R35A',-82,-62,8.3,font);lower('TWENTY-FOUR JEWELS',-42,42,8.3,font);lower('JAPAN',62,82,8.3,font)
  c.lineWidth=1.15;c.lineCap='round'
  for(const s of [-1,1]){c.beginPath();c.moveTo(s*2.2,4.6);c.quadraticCurveTo(s*3.6,4.4,s*4.2,3.5);c.stroke()}
 })}),
 glass:sharedStd({color:0x1b1c1e,transparent:true,roughness:.6,alphaMap:mask(1024,2*GLASS,c=>{
  c.rotate(.62);seikoMark(c,-.2,-1.55,7.6);c.translate(-.1,-3.4);c.scale(.95,.95);c.fill(SIGN,'evenodd')
 })}),
 ring:engraving(30,30,c=>{
  const font='600 1.05px Arial, Helvetica, sans-serif'
  c.fillStyle='#d9dbdd'
  along(c,'MADE IN JAPAN',-24,28,12.35,font);along(c,'WATER RESISTANT 20BAR',38,112,12.35,font);along(c,'TOP SAPPHIRE CRYSTAL',120,190,12.35,font)
  along(c,'000001',200,222,12.35,font);along(c,'ST.STEEL',240,266,12.35,font);along(c,'6R35-00E0',274,308,12.35,font)
  along(c,'A6',318,325,12.35,font)
 },0xe2e4e6)
})
function buildBack(root:T.Object3D){
 // A polished slope with six notches for the key, then a flat ring around the glass.
 put(root,ring([[17.65,2.5],[17.62,1.75],[17.3,1.35],[14.4,.12],[14,.02],[13.8,0],[11.15,0],[GLASS+.05,.1],[GLASS+.05,1.4]]),steel)
 movement??=paintBack()
 // The engraving reads with the crown up.
 const turned=groupAt(root,0,0,1.4);turned.rotation.y=pi
 const back=groupAt(turned,0,0,0,pi/2)
 for(let i=0;i<6;i++){
  const at=groupAt(back,0,0,0,(i+.5)*pi/3),slot=groupAt(at,0,16.6,.38);slot.rotation.x=-.4
  put(slot,new T.PlaneGeometry(2,1.15),notch,0,0,.03)
  put(slot,new T.PlaneGeometry(2,.3),MAT.darkVoid,0,-.44,.04)
 }
 put(back,new T.CircleGeometry(GLASS+.1,96),movement.plate)
 const half=new T.Shape();half.absarc(0,0,9.75,pi*1.01,-pi*.01);half.lineTo(4.2,.5);half.absarc(0,0,4.25,.12,pi-.12);half.closePath()
 put(back,new T.ExtrudeGeometry(half,{depth:.3,bevelThickness:.06,bevelSize:.06,bevelSegments:2,curveSegments:64}),rotor,0,0,.12)
 const flat=()=>new T.PlaneGeometry(2*GLASS,2*GLASS)
 put(back,flat(),movement.print,0,0,.5).castShadow=false
 coin(back,steel,1.5,.48,.12);coin(back,MAT.darkVoid,1.1,.6,.01);coin(back,steel,.75,.6,.06)
 put(back,new T.CircleGeometry(GLASS+.1,96),MAT.crystal,0,0,1.3).renderOrder=1
 put(back,flat(),movement.glass,0,0,1.27).castShadow=false
 put(back,new T.RingGeometry(11.2,13.75,128),movement.ring,0,0,1.42).castShadow=false
 const {position,uv}=(back.children.at(-1) as T.Mesh).geometry.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/30,.5+position.getY(i)/30)
}

/* ---------- Strap ---------- */

const LEATHER=['alligator',768,1536] as const
let strapMat:T.MeshStandardMaterial|undefined,plain:Record<'loop'|'lining',T.Material>|undefined
/** Dark brown calf with an alligator print and a seam in the same brown. One tile is 20 by 45 mm. */
function strapFinish(){
 const w=768,h=1536
 const paint=(relief:boolean)=>canvasTex(w,h,c=>{
  layPattern(c,LEATHER,relief)
  if(!relief){c.globalCompositeOperation='multiply';c.fillStyle='#d8b8ae';c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over'}
  for(const x of [76,692])for(let y=0;y<h;y+=96){
   c.fillStyle=relief?'rgba(0,0,0,.45)':'rgba(18,8,4,.6)';c.fillRect(x-7,y,14,96)
   c.fillStyle=relief?'#e4e4e4':'#3a1c12';c.beginPath();c.roundRect(x-5,y+8,10,78,5);c.fill()
  }
 })
 const map=paint(false),bump=paint(true)
 bump.colorSpace=T.NoColorSpace
 for(const t of [map,bump]){t.wrapT=T.RepeatWrapping;t.repeat.set(1,1.65)}
 return sharedStd({map,bumpMap:bump,bumpScale:1.4,roughness:.46,envMapIntensity:.5,side:T.DoubleSide})
}
const plainLeather=()=>{
 const map=canvasTex(512,320,c=>{
  c.fillStyle='#46291f';c.fillRect(0,0,512,320)
  for(const x of [40,472])for(let y=0;y<320;y+=64){c.fillStyle='#6d4433';c.beginPath();c.roundRect(x-4,y+6,8,50,4);c.fill()}
 })
 map.wrapT=T.RepeatWrapping
 return {loop:sharedStd({color:0x4a2a1f,roughness:.48,envMapIntensity:.5}),lining:sharedStd({map,roughness:.7,envMapIntensity:.4,side:T.DoubleSide})}
}

const BAR_AT=11.15
let stamp:T.Material|undefined
/** Seiko's buckle: curved arms that climb from the hinge to a broad brushed bar over the strap. */
function bow(cover:Piece,inner:number,base:number){
 const out=inner+.95,climb=(s:number)=>-1.9*(1-smoothstep(s,-5,7.5)),satin=metal('steel','satinAcross')
 for(const side of [-1,1])cover.tile({x:side<0?[-out,-inner]:[inner,out],s:[-5,8.95],top:base+1.35,low:base-.35,face:steel,bevel:.2,rise:climb})
 // Round ends about the pin that joins them to the blade.
 for(const side of [-1,1])put(cover.mount(-5,base-1.4,side*(inner+out)/2),new T.CylinderGeometry(1.2,1.2,out-inner,40).rotateZ(pi/2),steel)
 cover.tile({x:[-out,out],s:[8.75,13.4],top:base+1.35,low:base+.02,face:satin,edge:steel,bevel:.22})
 for(const side of [-1,1])cover.tile({x:side<0?[-out,-inner]:[inner,out],s:[8.75,13.4],top:base+1.1,low:base-.35,face:steel,bevel:.2})
 stamp??=engraving(13,3,c=>{c.fillStyle=c.strokeStyle='#85878a';c.rotate(pi);c.scale(1,1.02);seikoMark(c,0,0,12.2)},0xcfd2d4)
 cover.decal(stamp,13,3,BAR_AT,base+1.35)
}

export function alpinist(a:number,b:number){
 const root=new T.Group()
 casework(root);buildBack(root);dialwork(root)
 const material=strapMat??=strapFinish(),{loop,lining}=plain??=plainLeather()
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,BAR.y,BAR.z,1.5)),width:19.8,buckleWidth:18,thick:2.9,padding:.6,rolled:true,material,lining,
  loops:[15.5,22.5],
  holes:{pitch:6.5,from:-BAR_AT,before:4,after:2,shape:()=>new T.CircleGeometry(.8,24)},
  buckle:{metal:steel,bow:()=>0,bar:4.6,depth:1.5,loop,bent:{at:BAR_AT,build:bow}},
  deployant:{metal:steel,matt:metal('steel','frosted'),folds:1,length:40,buttons:true,housing:9.4}
 }))
 return root
}

export const models:Models={
 'seiko-alpinist-spb121':alpinist
}
export const prepare:Prepare=()=>needsPaint(strapMat?.map)?preparePattern(LEATHER):undefined
