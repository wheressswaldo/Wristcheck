import * as T from 'three'
import {calendarTex,figures} from '../calendar.ts'
import {traced} from '../case.ts'
import {engraving} from '../clasp.ts'
import {along,spaced} from '../dial-print.ts'
import {coin,facets,grid,groupAt,handAt,polar,put,slab,tau,wire} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {squareType} from '../square-type.ts'
import type {Letter} from '../square-type.ts'
import {blackResin,buildStrap,slotShape} from '../strap.ts'
import {sunray} from '../sunray.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

// Casio MDV-106, the "Duro" with the marlin. Measured on Casio's front photo, turned straight by 8 degrees.

const {sin,cos,sqrt,abs,min,max,floor,PI:pi}=Math
const {lerp,clamp,smoothstep}=T.MathUtils

/* ---------- Case ---------- */

const L=24.25,INNER=11.05,CLIP=20,DIAL=8.4,TOP=12.1
/** Where the tip of a lug starts on its outside. The tip is cut at a slant, and leans in toward the wrist. */
const TIP:Pair=[13.35,23.4],LEAN=1.5
const flank=traced([[0,21.2],[4,21.15],[8,20.7],[11,19.65],[13.5,18.45],[17,16.95],[20,15.4],[TIP[1],TIP[0]]])
const deck=traced([[0,8.1],[6,8],[9,7.75],[13,7.2],[17.5,6.2],[21,4.8],[L,3.1]])
const foot=traced([[0,2.95],[10,2.95],[13.5,2.8],[16.5,2.25],[19.5,1.35],[22.7,.35],[L,.3]])

/** One side of the case: brushed on top, polished around the outside, with a hard edge where the lugs are cut. */
function caseSide(root:T.Object3D,side:1|-1){
 const rows:Pair[]=[]
 for(let i=-80;i<=80;i++){const y=TIP[1]*i/80;rows.push([flank(abs(y)),y])}
 const start=(y:number)=>{const wall=sqrt(CLIP**2-INNER**2);return abs(y)>wall?INNER:sqrt(CLIP**2-y*y)}
 const sheet=(columns:number,n:number,point:(u:number,v:number)=>Point,m:T.Material)=>
  put(root,grid(columns,n,(u,v)=>{const [x,y,z]=point(u,side>0?v:1-v);return [side*x,y,z]}),m)
 const row=(v:number)=>rows[Math.round(v*160)]
 const EDGE=.14,rim=(y:number)=>deck(abs(y))-.1
 const lean=(z:number)=>LEAN*clamp((3.3-z)/3,0,1)
 sheet(10,160,(u,v)=>{const [x,y]=row(v),t=lerp(start(y),x-EDGE,u);return [t,y,deck(abs(y))]},MAT.steelSatin)
 sheet(2,160,(u,v)=>{const [x,y]=row(v);return [x-EDGE*(1-u),y,lerp(deck(abs(y)),rim(y),u)]},MAT.steel)
 const low=(y:number)=>foot(min(abs(y),22.7))
 sheet(8,160,(u,v)=>{
  const [,y]=row(v),z=lerp(rim(y),low(y),u),end=min(abs(y),TIP[1]-lean(z))
  return [flank(end)-.2*u*u,Math.sign(y)*end,z]
 },MAT.steel)
 const under=(y:number)=>min(abs(y),TIP[1]-LEAN)
 sheet(4,160,(u,v)=>{const [,y]=row(v),q=under(y);return [lerp(flank(q)-.2,start(q),u),Math.sign(y)*q,low(y)]},MAT.steelSatin)
 for(const s of [1,-1]){
  const wall=sqrt(CLIP**2-INNER**2)
  // From the corner of the tip to its inner end, then the wall between the lugs.
  const line=(u:number):Pair=>[lerp(TIP[0],INNER,u),lerp(TIP[1],L,u)]
  const flip=s*side>0
  const lug=(columns:number,n:number,point:(u:number,v:number)=>Point,m:T.Material)=>
   put(root,grid(columns,n,(u,v)=>{const [x,y,z]=point(flip?1-u:u,v);return [side*x,s*y,z]}),m)
  lug(6,1,(u,v)=>{const [x,y]=line(u);return v?[x,TIP[1],deck(TIP[1])]:[x,y,deck(y)]},MAT.steelSatin)
  lug(6,4,(u,v)=>{const [x,y]=line(u),z=lerp(deck(y),.33,v);return [x-.2*v*(1-u),y-lean(z),z]},MAT.steel)
  lug(6,1,(u,v)=>{const [x,y]=line(u);return [x-.2*(1-u),(v?TIP[1]:y)-LEAN,.33]},MAT.steelSatin)
  lug(12,3,(u,v)=>{const y=lerp(wall,L,1-u),z=lerp(deck(y),y>22.7?.33:foot(y),v);return [INNER,min(y,L-lean(z)),z]},MAT.steel)
 }
}

/** Shapes beside the crown, seen from above: a straight outer side and a long slope back to the case. */
const GUARD:Pair[]=[[19.5,3.55],[24.15,3.55],[24.15,5.8],[23.8,6.2],[20.7,8.9],[19.5,9.2]]
function guards(root:T.Object3D){
 const high=7.45,low=3.25,cut=.22
 for(const s of [1,-1]){
  const plan=GUARD.map(([x,y]):Pair=>[x,s*y]),inset=GUARD.map(([x,y],i):Pair=>[x-(i>0&&i<5?cut:0),s*(y+(i<2?0:i<5?-cut*.6:0))])
  const face=(points:Point[],m:T.Material)=>facets(root,[s>0?points:[...points].reverse()],m)
  face(inset.map(([x,y]):Point=>[x,y,high]),MAT.steelSatin)
  face(plan.map(([x,y]):Point=>[x,y,low]).reverse(),MAT.steelSatin)
  for(let i=0;i<5;i++){
   const [a,b]=[plan[i],plan[i+1]],[c,d]=[inset[i],inset[i+1]]
   face([[...a,low],[...b,low],[...b,high-cut],[...a,high-cut]],MAT.steel)
   face([[...a,high-cut],[...b,high-cut],[...d,high],[...c,high]],MAT.steel)
  }
 }
}
function crown(root:T.Object3D){
 const p=groupAt(root,0,0,4.7);p.rotation.set(0,pi/2,0)
 put(p,polar([[1.9,20.5],[1.9,21.5],[2.6,21.5]]),MAT.steel)
 put(p,polar([[2.6,21.5],[2.98,21.75],[3.05,22],[3.05,23.9],[2.92,24.3]],22,.13),MAT.steel)
 put(p,polar([[2.93,24.25],[2.88,24.4],[2.68,24.62],[2.58,25],[2.45,25.15],[2.2,25.2],[0,25.22]]),MAT.steel)
}

/* ---------- Marlin ---------- */

/** The leaping marlin in mm, with Y down, traced from a macro. Head, sail and body, and both fins of the chest. */
const MARLIN=['M-2.8 6.98Q-2.76 7.1 -2.62 7.05L-1.3 6.38L-.82 6.08L-1.24 6.31Q-1.36 6.42 -1.26 6.46L-.36 6.4Q-.3 5.95 -.5 5.8Q-.62 5.98 -.76 5.92L-.58 5.52Q-.62 5.38 -.74 5.44C-.92 5.7 -1.1 5.98 -1.34 6.12Q-1.7 6.32 -2.68 6.78Q-2.84 6.86 -2.8 6.98Z',
 'M-.5 5.52L-.6 4.95Q-.6 4.86 -.48 4.86C.1 4.78 .2 4.68 .4 4.44Q.68 4.2 .94 4.4C1.4 4.8 1.76 4.84 2.1 4.98C2.6 5.2 2.8 5.95 2.76 6.6Q2.74 7.1 2.68 7.26Q2.6 7.34 2.53 7.2C2.52 6.5 2.3 6.06 1.7 6Q1.6 5.86 1.76 5.8L2.3 5.86C2.1 5.6 1.8 5.52 1.58 5.7Q1.45 5.8 1.3 5.72Q.95 5.86 .27 6.22L.52 6.38Q.56 6.54 .44 6.54L.08 6.3L-.26 6.34Q-.24 5.95 -.4 5.75C-.1 5.6 .1 5.32 .46 5.32Q.54 5.32 .5 5.42L.38 5.74C1 5.35 1.6 5.16 2.14 5.36C1.6 4.9 .7 4.82 -.5 5.52Z',
 'M-.16 6.42Q-.06 6.34 .04 6.42L.42 6.68Q.4 6.82 .28 6.8Q0 6.68 -.16 6.42Z']

/* ---------- Back ---------- */

const CASIO:Letter[]=[['C',-3.02,-1.68],['A',-1.63,-.28],['S',-.25,1],['I',1.19,1.45],['O',1.65,3.02]]
let backText:T.Material|undefined
const writeBack=()=>backText??=engraving(33,33,c=>{
 c.textAlign='center';c.textBaseline='middle'
 const font='500 1.35px "Arial Narrow",Arial,Helvetica,sans-serif'
 along(c,'WATER RESISTANT  20BAR',-62,53,13.2,font);along(c,'2784',84,104,13.2,font);along(c,'MDV-106',112,151,13.2,font);along(c,'STAINLESS STEEL',199,271,13.2,font)
 c.lineWidth=.13;c.beginPath();c.arc(0,0,14.15,(82-90)*pi/180,(106-90)*pi/180);c.arc(0,0,12.3,(106-90)*pi/180,(82-90)*pi/180,true);c.closePath();c.stroke()
 // The marlin of the dial, in outline and with the pattern of its sail.
 c.save();c.translate(-.9,1.4);c.scale(3.5,3.5);c.translate(0,-7);c.lineWidth=.05;c.lineJoin='round'
 for(const part of MARLIN)c.stroke(new Path2D(part))
 c.clip(new Path2D('M-.5 5.4L-.6 4.86L.2 4.7L.68 4.25L1.2 4.7L1.5 4.85C.8 4.85 .1 5.05 -.5 5.4Z'))
 for(let i=0;i<7;i++)for(let j=0;j<5;j++){c.beginPath();c.moveTo(-.5+i*.3+j%2*.15,4.3+j*.26);c.lineTo(-.56+i*.3+j%2*.15,4.48+j*.26);c.lineTo(-.4+i*.3+j%2*.15,4.48+j*.26);c.stroke()}
 c.restore()
 c.save();c.translate(.2,5.05);c.scale(1.25,1.25);squareType(c,CASIO,[.56,-.56],.17);c.restore()
 const line=(text:string,x:number,y:number,width:number,size:number)=>{
  c.font=`500 ${size}px "Arial Narrow",Arial,Helvetica,sans-serif`
  c.save();c.translate(x,y);c.scale(width/c.measureText(text).width,1);c.fillText(text,0,0);c.restore()
 }
 line("JAPAN MOV'T",.5,7.35,7.8,1.25);line('CASED IN CHINA',.5,8.95,7.6,.95);line('DY',.6,10.5,1.5,1.2)
},0x55585c)
function caseBack(root:T.Object3D){
 // The round body, which steps in below the lugs, and the screwed cover with a polished slope.
 put(root,polar([[19.55,1.5],[19.65,1.65],[19.65,2.95],[20.6,2.97],[20.75,3.1],[20.75,8],[20.5,8.35],[16.5,8.45]]),MAT.steelSatin)
 put(root,polar([[16.75,.02],[16.95,.12],[19.25,1.42],[19.56,1.52]]),MAT.steel)
 put(root,polar([[0,0],[16.75,.02]]),MAT.steelSatin)
 const back=groupAt(root);back.rotation.y=pi
 for(let i=0;i<6;i++)put(groupAt(back,0,0,0,(i+.3)*pi/3),new T.PlaneGeometry(2.1,1.35).rotateX(-.53),MAT.darkVoid,0,18.1,-.74)
 put(back,new T.PlaneGeometry(33,33),writeBack(),0,0,.012)
}

/* ---------- Bezel ---------- */

/** The gaps between the teeth stay in shade. */
const shaded=sharedStd({color:0x5a5c5f,roughness:.35,metalness:.7,envMapIntensity:.6})
const TEETH=72,INSERT:Pair=[16.65,20.6],RING:Pair=[11.98,11.5]
function bezel(root:T.Object3D){
 // A round lip below, and square teeth above it with flat gaps between them.
 put(root,polar([[20.6,8.62],[21.2,8.62],[21.75,8.85],[22.02,9.25],[22.1,9.6],[22.1,9.98]]),MAT.steel)
 const rows:Pair[]=[[22.1,9.98],[22.1,10.6],[22.02,10.9],[21.75,11.12],[21.4,11.32]],FLOOR=21.4,pitch=tau/TEETH
 const at=(r:number,t:number,z:number):Point=>[r*sin(t),r*cos(t),z]
 const faces:Point[][]=[],gaps:Point[][]=[]
 for(let i=0;i<TEETH;i++){
  const t=(i+.5)*pitch,a=t-.27*pitch,b=t+.27*pitch,next=t+.73*pitch
  for(let j=1;j<rows.length;j++){
   const [r,z]=rows[j-1],[q,y]=rows[j]
   faces.push([at(r,b,z),at(r,next,z),at(q,next,y),at(q,b,y)])
   gaps.push([at(r,b,z),at(q,b,y),at(FLOOR,b,y),at(FLOOR,b,z)],[at(r,a,z),at(FLOOR,a,z),at(FLOOR,a,y),at(q,a,y)])
  }
  gaps.push([at(FLOOR,a,9.98),at(FLOOR,b,9.98),at(FLOOR,b,11.32),at(FLOOR,a,11.32)],[at(22.1,a,9.98),at(22.1,b,9.98),at(FLOOR,b,10.1),at(FLOOR,a,10.1)])
 }
 // `facets` wants every face turned outward.
 facets(root,faces.map(f=>[...f].reverse()),MAT.steel);facets(root,gaps.map(f=>[...f].reverse()),shaded)
 put(root,polar([[21.41,11.31],[21.15,11.47],[20.8,11.66],[20.68,11.66],[20.6,11.45]]),MAT.steel)
 const ring=polar([[INSERT[0],RING[0]],[INSERT[1],RING[1]]]),{position:p,uv}=ring.attributes
 for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/41.4+.5,p.getY(i)/41.4+.5)
 put(root,ring,paintInsert())
 put(root,polar([[16.66,RING[0]],[16.62,11.6]]),dark)
 // The pearl at 12 stands clear of the insert.
 wire(root,MAT.steel,.76,.05,11.78,0,18.65)
 put(root,new T.SphereGeometry(.74,40,14,0,tau,0,pi/2).rotateX(pi/2).scale(1,1,.6),MAT.lumeGreen,0,18.65,11.72)
}
// Numerals as skeletons, 1.33 wide and 2.33 high.
const DIGITS:Record<string,[number,string]>={
 0:[1.33,'M.26 0H1.07Q1.33 0 1.33 .26V2.07Q1.33 2.33 1.07 2.33H.26Q0 2.33 0 2.07V.26Q0 0 .26 0Z'],1:[0,'M0 -.25V2.58'],
 2:[1.33,'M.02 .72V.26Q.02 0 .28 0H1.07Q1.33 0 1.33 .26V.86Q1.33 1.14 1.05 1.18L.3 1.26Q.02 1.3 .02 1.56V2.33H1.58'],
 3:[1.33,'M.02 .7V.26Q.02 0 .28 0H1.07Q1.33 0 1.33 .26V.82L1.02 1.14H.4M1.02 1.14L1.33 1.48V2.07Q1.33 2.33 1.07 2.33H.28Q.02 2.33 .02 2.07V1.64'],
 4:[1.5,'M1.2 2.58V0H1.02L0 1.55V1.8H1.55'],5:[1.33,'M1.5 0H.02V1.02H1.05Q1.33 1.02 1.33 1.3V2.07Q1.33 2.33 1.07 2.33H.28Q.02 2.33 .02 2.07V1.62']
}
let insert:T.Material|undefined
const paintInsert=()=>insert??=sharedStd({map:canvasTex(2048,2048,c=>{
 const R=20.7
 c.translate(1024,1024);c.scale(1024/R,1024/R)
 c.fillStyle='#0b0b0d';c.fillRect(-R,-R,2*R,2*R)
 const bar=(outer:number,inner:number,from:number,to:number)=>{c.beginPath();c.moveTo(-outer,-to);c.lineTo(outer,-to);c.lineTo(inner,-from);c.lineTo(-inner,-from);c.fill()}
 c.fillStyle=c.strokeStyle='#dfe1e3'
 for(let i=1;i<60;i++){
  c.save();c.rotate(i*tau/60)
  if(i%5){if(i<15)bar(.18,.18,17.2,18.55)}
  else if(i%10)bar(.62,.43,17.15,20)
  else{
   const [ten]=String(i),pen=.5,gap=.24,[w]=DIGITS[ten],all=w+1.33+2*pen+gap
   c.lineWidth=pen;c.lineJoin='round'
   let x=-all/2+pen/2
   for(const digit of [ten,'0']){
    c.save();c.beginPath();c.rect(x-pen/2-.01,-20,DIGITS[digit][0]+pen+.02,2.83);c.clip()
    c.translate(x,-20+pen/2);c.stroke(new Path2D(DIGITS[digit][1]));c.restore();x+=DIGITS[digit][0]+pen+gap
   }
  }
  c.restore()
 }
 bar(2.95,1.15,17.25,19.9)
}),roughness:.4,metalness:.15,envMapIntensity:.5})

/* ---------- Dial ---------- */

const dark=sharedStd({color:0x0a0a0b,roughness:.5,envMapIntensity:.35}),white=sharedStd({color:0xeceff0,roughness:.5,envMapIntensity:.5}),red=sharedStd({color:0xd3142a,roughness:.42,envMapIntensity:.6})
const seat=sharedStd({color:0x75736f,roughness:.45,metalness:.35,envMapIntensity:.5})
const FACE=14.5
let dialMat:T.Material|undefined
const face=()=>dialMat??=sunray(canvasTex(2048,2048,c=>{
 c.translate(1024,1024);c.scale(1024/FACE,1024/FACE)
 c.fillStyle=c.strokeStyle='#fff'
 squareType(c,CASIO,[7.38,6.26],[.25,.2])
 c.save();c.translate(0,-.13);for(const part of MARLIN)c.fill(new Path2D(part),'evenodd');c.restore()
 water(c)
 // Each letter stands upright on a circle around the pinion.
 const small=(letters:[string,number][])=>{for(const [l,x] of letters){
  const y=sqrt(13.93**2-x*x);c.save();c.translate(x,y);c.rotate(-Math.asin(x/13.93))
  if(l==="'")c.fillRect(-.05,-.22,.1,.16)
  else{const w=l==='M'?.38:l==='O'?.38:l==='J'?.26:.33;if(l==='J'){c.lineWidth=.075;c.stroke(new Path2D('M.1 -.21V.06C.1 .2 -.12 .22 -.13 .03'))}else spaced(c,[[l,-w/2,w/2]],0,.42,.075)}
  c.restore()
 }}
 small([['J',-2.9],['A',-2.54],['P',-2.16],['A',-1.82],['N',-1.45],['M',1.5],['O',1.93],['V',2.32],["'",2.58],['T',2.86]])
}),{shade:new T.Color(0x0a0a0c),highlight:new T.Color(0x37373a),lettering:new T.Color(0xe6eaeb)})
/** WR 200M in heavy serif letters. */
function water(c:CanvasRenderingContext2D){
 const mid=7.58,h=.74
 c.save();c.font='700 100px "Times New Roman", Tinos, "Liberation Serif", serif';c.textBaseline='alphabetic'
 for(const [l,a,b] of [['W',-2.32,-1.32],['R',-1.28,-.56],['2',-.28,.2],['0',.24,.72],['0',.8,1.28],['M',1.36,2.28]] as const){
  const m=c.measureText(l),up=m.actualBoundingBoxAscent,wide=m.actualBoundingBoxLeft+m.actualBoundingBoxRight
  c.save();c.translate(a,mid+h/2);c.scale((b-a)/wide,h/(up+m.actualBoundingBoxDescent));c.fillText(l,m.actualBoundingBoxLeft,-m.actualBoundingBoxDescent);c.restore()
 }
 c.restore()
}

const mirror=(points:Pair[]):Pair[]=>[...points,...[...points].reverse().filter(([x])=>x).map(([x,y]):Pair=>[-x,y])]
const shapeOf=(points:Pair[])=>new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
const rect=(x0:number,x1:number,y0:number,y1:number):Pair[]=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]
const round=(r:number,y:number)=>{const s=new T.Shape();s.absarc(0,y,r,0,tau);return s.getPoints(28).slice(0,-1).map(({x,y}):Pair=>[x,y])}
/** A steel frame around lume. */
function framed(at:T.Object3D,outer:Pair[],fills:Pair[][],depth:number){
 const s=shapeOf(outer);for(const fill of fills)s.holes.push(new T.Path(fill.map(([x,y])=>new T.Vector2(x,y))))
 put(at,new T.ExtrudeGeometry(s,{depth,bevelThickness:.06,bevelSize:.06,bevelOffset:-.06,bevelSegments:3}),MAT.steelHand,0,0,.06)
 for(const fill of fills)slab(at,fill,MAT.lumeGreen,.03,depth,.02)
}
function markers(p:T.Object3D){
 const F=.22,DOT=12.66
 for(let i=0;i<12;i++){
  const at=groupAt(p,0,0,0,-i*pi/6)
  if(!i)for(const s of [-1,1]){
   const order=(points:Pair[]):Pair[]=>s>0?points:points.map(([x,y]):Pair=>[-x,y]).reverse()
   framed(at,order([[.14,10.22],[1.32,10.22],[2.17,14.28],[.14,14.28]]),[order([[.36,10.44],[1.13,10.44],[1.9,14.06],[.36,14.06]])],.3)
  }else if(i%3)framed(at,round(1.18,DOT),[round(.94,DOT)],.3)
  else{
   const y0=i===3?11.88:10.2,w=.99
   framed(at,rect(-w,w,y0,14.24),[rect(F-w,w-F,y0+F,14.24-F)],.3)
  }
 }
}
const WINDOW={x:[7.58,10.93] as Pair,y:1.35,to:[8.1,10.42] as Pair,half:.88}
let paper:T.Material|undefined
function calendar(p:T.Object3D){
 const {x:[x0,x1],y,to:[u0,u1],half}=WINDOW,deep=.4,a=rect(x0,x1,-y,y),b=rect(u0,u1,-half,half)
 for(let i=0;i<4;i++){
  const j=(i+1)%4
  put(p,grid(1,1,(u,v):Point=>{const from=(v?b:a)[i],to=(v?b:a)[j];return [lerp(from[0],to[0],u),lerp(from[1],to[1],u),-deep*v]}),dark)
 }
 const frame=shapeOf(rect(x0-.17,x1+.17,-y-.17,y+.17));frame.holes.push(new T.Path(a.map(([x,y])=>new T.Vector2(x,y))))
 put(p,new T.ExtrudeGeometry(frame,{depth:.03,bevelEnabled:false}),white,0,0,.005)
 const w=2.6,h=2
 paper??=sharedStd({roughness:.75,map:calendarTex(512,Math.round(512*h/w),{date:5},(c,roll)=>{
  c.scale(512/w,512/w);c.fillStyle='#f1f2f2';c.fillRect(0,0,w,h)
  // The wide 5 of Casio's date wheels.
  c.translate(w/2-.78,h/2-.62);c.strokeStyle='#15161a';c.lineWidth=.15;c.lineJoin='round'
  roll('date',[-.52,-.38,w,h],(value,posed)=>posed?c.stroke(new Path2D('M1.42 .06H.32L.2 .56C.5 .42 .8 .4 1 .4C1.4 .4 1.52 .58 1.52 .78C1.52 1.05 1.3 1.18 .85 1.18C.4 1.18 .14 1.08 .08 .86')):figures(c,value,{x:.78,y:.62,height:1.27,pen:.15,one:1.55,two:2.05}))
 })})
 put(p,new T.PlaneGeometry(w,h),paper,(u0+u1)/2,0,-deep)
}
function track(p:T.Object3D){
 const ring=polar([[FACE-.03,.04],[15.98,.75]]),{position:q,uv}=ring.attributes,span=16.1
 for(let i=0;i<q.count;i++)uv.setXY(i,q.getX(i)/(2*span)+.5,q.getY(i)/(2*span)+.5)
 put(p,ring,paintTrack()).receiveShadow=true
 put(p,polar([[15.98,.75],[16,2.65]]),dark)
 // The steel seat of the crystal frames the dial with a grey line.
 put(p,polar([[16,2.62],[16.1,2.85],[16.62,3.2]]),seat)
}
let trackMat:T.Material|undefined
const paintTrack=()=>trackMat??=sharedStd({map:canvasTex(2048,2048,c=>{
 const span=16.1
 c.translate(1024,1024);c.scale(1024/span,1024/span)
 c.fillStyle='#060608';c.fillRect(-span,-span,2*span,2*span);c.fillStyle='#d5dade'
 for(let i=0;i<60;i++){const w=i%5?.065:.21;c.fillRect(-w,-15.42,2*w,.4);c.rotate(tau/60)}
}),roughness:.6,envMapIntensity:.16})

/** The bare end of a hand behind the pinion, ridged along its middle and cut to a blunt point. */
function tail(h:T.Object3D,z:number,half:number,from:number,end:number,tip:number){
 const low=z,top=z+.12,ridge=z+.26,x=half
 facets(h,[
  [[0,from,ridge],[-x,from,top],[-x,-end,top],[0,-tip+.25,ridge]],[[0,from,ridge],[0,-tip+.25,ridge],[x,-end,top],[x,from,top]],
  [[0,-tip+.25,ridge],[-x,-end,top],[0,-tip,top]],[[0,-tip+.25,ridge],[0,-tip,top],[x,-end,top]],
  [[-x,from,top],[-x,from,low],[-x,-end,low],[-x,-end,top]],[[x,from,top],[x,-end,top],[x,-end,low],[x,from,low]],
  [[-x,-end,top],[-x,-end,low],[0,-tip,low],[0,-tip,top]],[[0,-tip,top],[0,-tip,low],[x,-end,low],[x,-end,top]],
  [[-x,from,low],[x,from,low],[x,-end,low],[0,-tip,low],[-x,-end,low]]
 ],MAT.steelHand)
}
function hands(p:T.Object3D){
 const hour=handAt(p,'hour',.72,53.9*pi/180)
 framed(hour,mirror([[.8,.2],[.8,4.95],[1.54,4.8],[.05,8.95]]),[mirror([[.55,1.95],[.55,4.68]]),mirror([[1.16,5.1],[.03,8.2]])],.1)
 tail(hour,.03,.8,.25,3.25,3.8)
 const minute=handAt(p,'minute',1.14,-49.5*pi/180)
 framed(minute,mirror([[.44,.3],[.44,2.1],[.68,2.45],[.66,10.7],[.05,13.1]]),[mirror([[.46,2.55],[.45,10.65],[.03,12.4]])],.1)
 tail(minute,.03,.74,.3,3.35,3.94)
 const seconds=handAt(p,'seconds',1.62,143.7*pi/180)
 slab(seconds,mirror([[.4,-4],[.24,-.4],[.2,.6],[.12,3.92]]),MAT.steelHand,.02,.07,.02)
 slab(seconds,mirror([[.1,3.9],[.1,8.55],[.56,8.7],[.1,10.45],[.07,13]]),red,.02,.07,.02)
 slab(seconds,mirror([[.33,8.86],[.03,9.98]]),MAT.lumeGreen,.1,.02,.01)
 coin(seconds,MAT.steelHand,.6,0,.16)
 coin(p,MAT.steelHand,1.05,.7,.62)
 coin(p,MAT.steelHand,.8,1.3,.36);coin(p,MAT.steelHand,.3,1.76,.12);coin(p,MAT.darkVoid,.12,1.875,.01)
}
function dial(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL),plate=new T.Shape(),{x:[x0,x1],y}=WINDOW
 plate.absarc(0,0,FACE,0,tau);plate.holes.push(new T.Path(rect(x0,x1,-y,y).map(([x,y])=>new T.Vector2(x,y))))
 const g=new T.ShapeGeometry(plate,128),{position:q,uv}=g.attributes
 for(let i=0;i<q.count;i++)uv.setXY(i,.5+q.getX(i)/(2*FACE),.5+q.getY(i)/(2*FACE))
 put(p,g,face()).receiveShadow=true
 calendar(p);track(p);markers(p);hands(p)
 const top=TOP-DIAL
 put(p,polar([[16.6,3.22],[16.6,top-.12],[16.4,top-.01],[16.3,top],[0,top]]),MAT.crystal).renderOrder=1
}

/* ---------- Strap ---------- */

const BAR={y:22.1,z:2.35},START=18.4
/** Distances from the case: middle of each groove, and where the last wave falls to the plain strap. */
const GROOVES=[12.9,20.1],WAVE:Pair=[26.1,30.1]
const groove=(s:number)=>Math.max(...GROOVES.map(at=>1-smoothstep(abs(s-at),.55,1.45)))
const WIDTHS:Pair[]=[[6,12.75],[12,12.7],[20,12.2],[28,11.6],[36,11],[51,10.4],[74,10],[110,10]]
function widthAt(s:number){
 const found=WIDTHS.findIndex(([v])=>v>s),i=found<0?WIDTHS.length-1:max(1,found),[p,u]=WIDTHS[i-1],[q,v]=WIDTHS[i]
 return lerp(u,v,clamp((s-p)/(q-p),0,1))
}
function strap(band:T.Object3D,a:number,b:number){
 const thick=2.9,path=new BandPath(new T.CatmullRomCurve3([new T.Vector3(0,START,3.15),new T.Vector3(0,20.4,2.95),...wristCurve(a,b,BAR.y,BAR.z,1.8).points])),{length}=path
 const pitch=7,plain=WAVE[1],keeper=clamp(length-plain-9,13,24)
 buildStrap(band,{
  path,width:22,buckleWidth:20,thick,material:blackResin(),tail:clamp(length-plain-3,26,46),
  resin:{
   half:s=>s<6.6?10.95:widthAt(s)-.5*groove(s),
   relief:(_,s)=>.95*smoothstep(s,2.8,6.2)*(1-smoothstep(s,...WAVE))-2.3*groove(s),
   steps:[6.6,...GROOVES.flatMap(at=>[at-.85,at+.85])],edge:.6
  },
  holes:{pitch,before:max(1,min(4,floor((length+6.5-plain-3)/pitch))),after:4,shape:()=>slotShape(4.2,2.3)},
  keepers:[{at:keeper,length:13.5,thick:1.6,slot:[15.4,3.4]}],
  buckle:{metal:MAT.steelSatin,bow:()=>0,bar:4.2,depth:2.3,frame:{shape:frame,reach:7.6}}
 })
}
/** The buckle: a broad bar with large round corners, and arms that draw in to the strap. */
function frame(inner:number){
 const s=new T.Shape(),far=9,near=4.9,out=inner+2.6
 s.moveTo(inner,-6);s.lineTo(inner+1.2,-6);s.quadraticCurveTo(inner+1.9,-5.8,inner+1.8,-4.8)
 s.bezierCurveTo(inner+1.6,-2.5,out,-1.5,out,1.2);s.bezierCurveTo(out,6.6,out-3.4,far,out-7,far)
 s.lineTo(7-out,far);s.bezierCurveTo(3.4-out,far,-out,6.6,-out,1.2);s.bezierCurveTo(-out,-1.5,-inner-1.6,-2.5,-inner-1.8,-4.8)
 s.quadraticCurveTo(-inner-1.9,-5.8,-inner-1.2,-6);s.lineTo(-inner,-6)
 s.lineTo(-inner,1.4);s.bezierCurveTo(-inner,near-.6,1.8-inner,near,4-inner,near);s.lineTo(inner-4,near);s.bezierCurveTo(inner-1.8,near,inner,near-.6,inner,1.4);s.closePath()
 return s
}

function duro(a:number,b:number){
 const watch=new T.Group()
 caseSide(watch,1);caseSide(watch,-1);guards(watch);crown(watch);caseBack(watch)
 for(const s of [-1,1])put(watch,new T.CylinderGeometry(.75,.75,22.2,24).rotateZ(pi/2),MAT.steel,0,s*BAR.y,BAR.z)
 bezel(watch);dial(watch)
 fitBand(watch,a,b,strap)
 return watch
}

export const models:Models={
 'casio-mdv-106':duro
}
