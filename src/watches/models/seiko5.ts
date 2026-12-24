import * as T from 'three'
import {seikoThree} from '../bracelet-styles.ts'
import {mask} from '../dial-print.ts'
import {coin,groupAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {FIVE,HEIGHT,dialCode,diverBezel,diverCase,diverDial,minuteInsert,seikoMark} from '../seiko-diver.ts'
import type {DiverDial} from '../seiko-diver.ts'
import {sunray} from '../sunray.ts'
import {fitBand} from '../wrist.ts'
import type {Models} from '../index.ts'

const {PI:pi}=Math
const pairs=(shape:T.Shape):Pair[]=>shape.getPoints(24).map(({x,y})=>[x,y])

/* ---------- Dial. Sizes in mm from the maker's front photo at 15.93 px/mm. ---------- */

const RADIUS=13.7,DOT=11.38
/** The script under the pinion, drawn in the pixels of an enlarged photo, 150 to the millimetre. */
function script(c:CanvasRenderingContext2D){
 c.save();c.translate(0,5);c.scale(1/150,1/150);c.translate(-694,-1000)
 c.lineCap=c.lineJoin='round'
 const line=(path:string,pen:number)=>{c.lineWidth=pen;c.stroke(new Path2D(path))}
 line('M168 1092C140 1100 148 1122 172 1120C225 1112 290 985 352 982M176 1088C215 1072 290 1082 384 1078',17)
 for(const stem of ['M366 988L317 1120','M404 1050L388 1100Q386 1122 408 1118','M470 1050L452 1100Q448 1122 474 1118','M560 992L532 1098Q530 1122 556 1118',
  'M730 1054L710 1120','M776 1060L756 1120','M824 1062L808 1104Q808 1120 826 1116','M954 1054L938 1100Q936 1122 960 1116','M1044 992L1014 1098Q1012 1122 1038 1118','M1108 1056L1092 1100Q1090 1122 1114 1116'])line(stem,26)
 line('M408 1118Q432 1116 454 1092M474 1118Q505 1114 532 1090M556 1118Q580 1114 600 1094M660 1088Q690 1096 716 1080M718 1086Q748 1046 776 1060M766 1086Q796 1046 824 1062M826 1116Q850 1112 868 1096M960 1116Q990 1112 1014 1092M1038 1118Q1066 1112 1092 1092M1114 1116Q1140 1112 1160 1096',15)
 line('M524 1012H590M1004 1010H1072',18)
 for(const x of [634,908]){c.lineWidth=22;c.beginPath();c.ellipse(x,1086,31,29,-.5,0,tau);c.stroke()}
 line('M1246 1068C1236 1044 1196 1050 1180 1082C1166 1118 1200 1130 1256 1106',22)
 c.beginPath();c.arc(1118,1016,16,0,tau);c.fill()
 c.restore()
}
let dialMat:T.Material|undefined
const material=()=>dialMat??=sunray(canvasTex(2048,2048,c=>{
 c.translate(1024,1024);c.scale(1024/RADIUS,1024/RADIUS)
 c.fillStyle=c.strokeStyle='#fff'
 script(c)
 const code=(text:string,from:number,to:number)=>dialCode(c,[...text].map((l,i):[string,number]=>[l,from+(to-from)*i/(text.length-1)]),13.2)
 code("MOV'T JAPAN",-3.85,-.95);code('4R36-07E8 R5 2',1.45,4.4)
}),{shade:new T.Color(0x0b1233),highlight:new T.Color(0x22388f),lettering:new T.Color(0xdfe4ea)})

/** A plot with a steel rim around raised lume. */
function applied(at:T.Object3D,outer:T.Shape,inner:T.Shape){
 const ring=new T.Shape(outer.getPoints(24));ring.holes.push(new T.Path(inner.getPoints(24)))
 put(at,new T.ExtrudeGeometry(ring,{depth:.2,bevelThickness:.09,bevelSize:.09,bevelOffset:-.09,bevelSegments:4}),MAT.steelHand,0,0,.02)
 slab(at,pairs(inner),MAT.lumeGreen,.02,.2,.05)
}
const round=(r:number)=>{const s=new T.Shape();s.absarc(0,DOT,r,0,tau);return s}
const pill=(r:number)=>{
 const s=new T.Shape(),k=1.22
 s.absarc(0,13.08-k,r,0,pi);s.absarc(0,8.78+k,r,pi,tau);s.closePath();return s
}
const outline=(points:Pair[])=>new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
const TRIANGLE=outline([[-.22,8.5],[.22,8.5],[2.44,12.24],[2.12,12.86],[-2.12,12.86],[-2.44,12.24]])
const TRIANGLE_LUME=outline([[0,8.68],[2.12,12.24],[1.92,12.58],[-1.92,12.58],[-2.12,12.24]])
const plated={metalness:.25,roughness:.4,envMapIntensity:.7},silver=sharedStd({color:0xd6d9dc,...plated})
let mark:T.Material[]|undefined
function markers(p:T.Object3D){
 for(let i=0;i<12;i++){
  if(i===3)continue
  const at=groupAt(p,0,0,0,-i*pi/6)
  if(!i)applied(at,TRIANGLE,TRIANGLE_LUME)
  else if(i%3)applied(at,round(1.3),round(1.03))
  else applied(at,pill(1.22),pill(.95))
  if(i%3)continue
  const tip=i?7.36:6.95,base=i?8.86:8.6,stem=new T.Shape()
  stem.moveTo(.2,base);stem.lineTo(-.2,base);stem.lineTo(-.2,tip+.2);stem.absarc(0,tip+.2,.2,pi,tau);stem.closePath()
  put(at,new T.ExtrudeGeometry(stem,{depth:.12,bevelThickness:.09,bevelSize:.09,bevelOffset:-.09,bevelSegments:4}),MAT.steelHand,0,0,.02)
 }
 // The wordmark and the 5 are cut from metal and stand on the dial.
 mark??=[.35,.6,1].map(tone=>sharedStd({color:new T.Color(0xd6d9dc).multiplyScalar(tone),...plated,transparent:true,depthWrite:false,
  alphaMap:mask(1024,8,c=>{c.scale(1,.94);seikoMark(c,0,0,7.03)})}))
 slab(p,FIVE,silver,.02,.1,.01)
 mark.forEach((m,i)=>{put(p,new T.PlaneGeometry(8,8),m,0,5.28,.03+i*.05).castShadow=false})
}

const white=sharedStd({color:0xf0f3f3,roughness:.5,envMapIntensity:.5})
const dial:DiverDial={
 ground:'#101a40',day:'MON',dayColor:'#141517',date:'6',seconds:white,print:()=>{},
 face:{material,markers,radius:RADIUS,
  track:{ring:[13.6,14.75],from:13.8,length:.68,half:[.1,.25],ink:'#aeb4bd',wall:sharedStd({color:0x0b122e,roughness:.35,envMapIntensity:.5})},
  window:{x:[4.95,11.72],y:[-1.08,.9],lip:.24,split:8.85,day:[5.35,8.42],date:[9.5,11.25]}},
 hands:{
  hour:{angle:56.2,
   outline:[[0,-1.75],[.7,-1.4],[1.05,-.6],[1.05,.9],[.55,1.55],[.5,1.8],[.82,2.12],[1.215,6.9],[.2,7.87],[.11,8.1],[.1,8.95]],
   lume:[[.58,2.4],[.95,6.8],[.02,7.62]]},
  minute:{angle:-52.7,
   outline:[[0,-2.35],[1.4,-1.6],[1.36,.4],[.97,3.92],[.51,4.32],[.51,8.6],[1.75,8.55],[.2,11.45],[.11,11.7],[.1,12.35]],
   lume:[[.8,1.5],[.7,3.85],[.3,4.2],[.3,8.85],[1.4,8.78],[.02,11.15]]},
  seconds:{angle:107.1,length:12.95,half:.09,counter:6.03,radius:.86,lume:.73}
 }
}

/* ---------- The back, with the 4R36 behind glass ---------- */

const GLASS=13.4
/** Text along a circle. `from` and `to` are degrees clockwise from 12, as seen from behind. */
function along(c:CanvasRenderingContext2D,text:string,from:number,to:number,r:number,font:string){
 c.font=font;c.textAlign='center';c.textBaseline='middle'
 ;[...text].forEach((l,i)=>{c.save();c.rotate((from+(to-from)*(i+.5)/text.length)*pi/180);c.fillText(l,0,-r);c.restore()})
}
const rotor=sharedStd({color:0x9a9c9f,metalness:.55,roughness:.42,envMapIntensity:.7})
let movement:Record<'plate'|'rotor'|'glass',T.Material>|undefined
const paintMovement=()=>({
 plate:sharedStd({roughness:.42,metalness:.55,envMapIntensity:.8,map:canvasTex(1024,1024,c=>{
  const disc=(x:number,y:number,r:number,color:string)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
  c.translate(512,512);c.scale(512/GLASS,512/GLASS)
  disc(0,0,GLASS,'#c2c4c6');disc(0,0,11.75,'#5e6063')
  // Ratchet wheel, train bridge and balance.
  c.fillStyle='#b9babc'
  for(let i=0;i<60;i++){c.save();c.translate(-5.2,-5.4);c.rotate(i*tau/60);c.fillRect(-.12,-4.75,.24,.5);c.restore()}
  disc(-5.2,-5.4,4.4,'#a7a9ab');disc(-5.2,-5.4,1.7,'#2c2d30');disc(-5.2,-5.4,1,'#c9cacb')
  c.fillStyle='#c3c4c5';c.strokeStyle='#4b4c4e';c.lineWidth=.14
  const bridge=new Path2D('M-1.6 -2.5L-3.4 -8.6Q-3.4 -10.6 -1 -11.2L2.2 -11.4Q3.6 -10 2.6 -8.4L3.2 -2.5Z');c.fill(bridge);c.stroke(bridge)
  disc(6.4,-3.7,3.5,'#3a3b3d');c.lineWidth=.5;c.strokeStyle='#d8c58c';c.beginPath();c.arc(6.4,-3.7,2.9,0,tau);c.stroke()
  c.lineWidth=.3;c.beginPath();c.moveTo(3.6,-3.7);c.lineTo(9.2,-3.7);c.stroke();disc(6.4,-3.7,.7,'#c9cacb');disc(6.4,-3.7,.25,'#c01f4e')
  for(const [x,y] of [[-.9,-9.6],[1.4,-8.9],[-9.6,-1.2],[-1.8,-3.4]]){disc(x,y,.72,'#dcdddd');c.save();c.translate(x,y);c.rotate(x);c.fillStyle='#3c3d3f';c.fillRect(-.62,-.1,1.24,.2);c.restore()}
 })}),
 rotor:sharedStd({color:0x2b2c2e,transparent:true,roughness:.6,alphaMap:mask(1024,2*GLASS,c=>{
  along(c,'TWENTY·FOUR JEWELS',-82,82,3.15,'600 .74px Arial, Helvetica, sans-serif')
  along(c,'4R36A SEIKO TIME CORP. JAPAN',-98,-262,3.15,'600 .5px Arial, Helvetica, sans-serif')
  seikoMark(c,0,7.5,3.9)
  c.save();c.translate(0,11.2);c.scale(.62,.62);c.beginPath();for(const [x,y] of FIVE)c.lineTo(x,-y);c.fill();c.restore()
  c.lineWidth=.95;c.lineCap='round'
  for(const s of [-1,1]){c.beginPath();c.moveTo(s*2.6,5.2);c.lineTo(s*5.4,4);c.stroke()}
 })}),
 glass:sharedStd({color:0x1b1c1e,transparent:true,roughness:.6,alphaMap:mask(1024,2*GLASS,c=>{
  along(c,'SEIKO',28,78,11.6,'700 2.3px "Times New Roman", Tinos, serif')
  const font='600 .98px Arial, Helvetica, sans-serif'
  along(c,'WATER RESISTANT 10BAR',96,176,12.35,font);along(c,'STAINLESS STEEL',184,240,12.35,font)
  along(c,'4R36-07G0',246,280,12.35,font);along(c,'MOVEMENT JAPAN',300,358,12.35,font)
 })})
})
function seeThrough(root:T.Object3D){
 // Ring with a polished slope down to the glass, screwed into the case.
 put(root,polar(([[17.9,2.2],[17.6,1.95],[16.1,1.75],[15.3,.3],[15,.04],[13.75,0],[GLASS+.1,.12],[GLASS+.1,1.5]] as Pair[]).reverse()),MAT.steel)
 movement??=paintMovement()
 const back=groupAt(root,0,0,1.5);back.rotation.y=pi
 for(let i=0;i<6;i++){
  const at=groupAt(back,0,0,0,(i+.5)*pi/3)
  put(at,new T.PlaneGeometry(2.4,.62).rotateX(-1.08),MAT.darkVoid,0,15.72,.52)
 }
 put(back,new T.CircleGeometry(GLASS+.12,96),movement.plate)
 // The rotor is a heavy half disc on a round hub.
 const half=new T.Shape();half.absarc(0,0,11.7,pi*1.02,-pi*.02);half.lineTo(4,.9);half.absarc(0,0,4.05,.22,pi-.22);half.closePath()
 put(back,new T.ExtrudeGeometry(half,{depth:.3,bevelThickness:.06,bevelSize:.06,bevelSegments:2,curveSegments:64}),rotor,0,0,.12)
 put(back,new T.PlaneGeometry(2*GLASS,2*GLASS),movement.rotor,0,0,.5).castShadow=false
 coin(back,MAT.steel,1.5,.48,.12);coin(back,MAT.darkVoid,1.1,.6,.01);coin(back,MAT.steel,.75,.6,.06)
 put(back,new T.CircleGeometry(GLASS+.1,96),MAT.crystal,0,0,1.36).renderOrder=1
 const print=put(back,new T.PlaneGeometry(2*GLASS,2*GLASS),movement.glass,0,0,1.34);print.castShadow=false
}

/* ---------- Watch ---------- */

let insert:T.Material|undefined
function srpd51(a:number,b:number){
 const watch=new T.Group()
 insert??=minuteInsert('#0b2660','#d3d7da',{dots:20})
 diverCase(watch,seeThrough,true)
 diverBezel(watch,insert,false)
 diverDial(watch,dial)
 const fit={top:(y:number)=>HEIGHT.deck-.25-4.3*Math.max(0,(Math.abs(y)-7)/15.75)**1.75,startY:22.7,startZ:1.75,width:21.9,claspWidth:20,from:15.6}
 fitBand(watch,a,b,(band,a,b)=>seikoThree(band,a,b,fit))
 return watch
}

export const models:Models={
 'seiko-5-srpd51':srpd51
}
