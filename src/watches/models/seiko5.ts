import * as T from 'three'
import {calendarTex,typed} from '../calendar.ts'
import {buildBracelet} from '../bracelet.ts'
import {seikoClasp} from '../clasp.ts'
import {BandPath} from '../links.ts'
import {cyclops,dateLens} from '../brands/rolex.ts'
import {seikoThree} from '../bracelet-styles.ts'
import {along,mask} from '../dial-print.ts'
import {coin,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {MAT,canvasTex,once,sharedStd} from '../materials.ts'
import {movementPlate} from '../brands/seiko-back.ts'
import {FIVE,HEIGHT,dialCode,diverBezel,diverCase,diverDial,minuteInsert,seikoMark} from '../brands/seiko-diver.ts'
import type {DiverDial} from '../brands/seiko-diver.ts'
import {sunray} from '../sunray.ts'
import {fitBand,wristCurve} from '../wrist.ts'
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
function applied(at:T.Object3D,outer:T.Shape,inner:T.Shape,bevel=.05){
 const ring=new T.Shape(outer.getPoints(24));ring.holes.push(new T.Path(inner.getPoints(24)))
 put(at,new T.ExtrudeGeometry(ring,{depth:.2,bevelThickness:.09,bevelSize:.09,bevelOffset:-.09,bevelSegments:4}),MAT.steelHand,0,0,.02)
 slab(at,pairs(inner),MAT.lumeGreen,.02,.2,bevel)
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
function markers(p:T.Object3D,gmt=false){
 for(let i=0;i<12;i++){
  if(i===3)continue
  const at=groupAt(p,0,0,0,-i*pi/6)
  if(!i)applied(at,TRIANGLE,TRIANGLE_LUME,gmt?.021:.05)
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
const rotor=sharedStd({color:0x9a9c9f,metalness:.55,roughness:.42,envMapIntensity:.7})
const paintMovement=(gmt=false)=>({
 plate:sharedStd({roughness:.42,metalness:.55,envMapIntensity:.8,map:canvasTex(1024,1024,c=>{
  c.translate(512,512);c.scale(512/GLASS,512/GLASS)
  movementPlate(c)
 })}),
 rotor:sharedStd({color:0x2b2c2e,transparent:true,roughness:.6,alphaMap:mask(1024,2*GLASS,c=>{
  along(c,'TWENTY·FOUR JEWELS',-82,82,3.15,'600 .74px Arial, Helvetica, sans-serif')
  along(c,gmt?'4R34A SEIKO TIME CORP. JAPAN':'4R36A SEIKO TIME CORP. JAPAN',-98,-262,3.15,'600 .5px Arial, Helvetica, sans-serif')
  seikoMark(c,0,7.5,3.9)
  c.save();c.translate(0,11.2);c.scale(.62,.62);c.beginPath();for(const [x,y] of FIVE)c.lineTo(x,-y);c.fill();c.restore()
  c.lineWidth=.95;c.lineCap='round'
  for(const s of [-1,1]){c.beginPath();c.moveTo(s*2.6,5.2);c.lineTo(s*5.4,4);c.stroke()}
 })}),
 glass:sharedStd({color:0x1b1c1e,transparent:true,roughness:.6,alphaMap:mask(1024,2*GLASS,c=>{
  along(c,'SEIKO',28,78,11.6,'700 2.3px "Times New Roman", Tinos, serif')
  const font='600 .98px Arial, Helvetica, sans-serif'
  along(c,'WATER RESISTANT 10BAR',96,176,12.35,font);along(c,'STAINLESS STEEL',184,240,12.35,font)
  along(c,gmt?'4R34-00A0':'4R36-07G0',246,280,12.35,font);along(c,gmt?'MADE IN JAPAN':'MOVEMENT JAPAN',300,358,12.35,font)
 })})
})
const srpdBack=once(()=>paintMovement()),sskBack=once(()=>paintMovement(true))
function seeThrough(root:T.Object3D,gmt=false){
 // Ring with a polished slope down to the glass, screwed into the case.
 put(root,polar(([[17.9,2.2],[17.6,1.95],[16.1,1.75],[15.3,.3],[15,.04],[13.75,0],[GLASS+.1,.12],[GLASS+.1,1.5]] as Pair[]).reverse()),MAT.steel)
 const movement=gmt?sskBack():srpdBack()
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

/* ---------- SSK001, calibre 4R34 ---------- */

const charcoal=once(()=>sunray(canvasTex(2048,2048,c=>{
 c.translate(1024,1024);c.scale(1024/RADIUS,1024/RADIUS)
 c.fillStyle=c.strokeStyle='white'
 c.save();c.translate(0,-1.34);script(c);c.restore()
 const code=(text:string,from:number,to:number)=>dialCode(c,[...text].map((l,i):[string,number]=>[l,from+(to-from)*i/(text.length-1)]),13.13)
 code('MADE IN JAPAN',-5.9,-1.42);code('4R34-00A2 R5 3',1.23,4.58)
}),{shade:new T.Color(0x0b0b0c),highlight:new T.Color(0x28282b),lettering:new T.Color(0xe9e9ea)}))
const gmtPrint=once(()=>sharedStd({color:0xe11e32,transparent:true,depthWrite:false,roughness:.75,
 alphaMap:mask(512,6,c=>{
  c.font='1.48px "Times New Roman",serif';c.textAlign='center';c.textBaseline='middle';c.fillText('GMT',0,0)
 })}))

// Both scales read clockwise, including the inverted 12 at the bottom.
function hours(c:CanvasRenderingContext2D,r:number,outer:boolean){
 c.fillStyle='#f2f2f4';c.textAlign='center'
 c.font='bold 100px Arial'
 for(let i=0;i<24;i++){
  if(i%2===0){
   if(!i&&outer){
    c.beginPath();c.moveTo(-2.25,-18.48);c.quadraticCurveTo(0,-18.73,2.25,-18.48)
    c.lineTo(0,-16.43);c.fill()
   }else{
    const s=String(i||24),m=c.measureText(s),w=m.actualBoundingBoxLeft+m.actualBoundingBoxRight
    const h=outer?2.04:.88
    c.save();c.translate(0,-r+h/2)
    c.scale((outer?(s.length===1?2.24:4.03):s.length===1?.99:1.91)/w,h/m.actualBoundingBoxAscent)
    c.fillText(s,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,0);c.restore()
   }
  }else if(outer){
   c.beginPath();c.arc(0,-r,.305,0,tau);c.fill()
  }
  c.rotate(tau/24)
 }
}
const dualTone=once(()=>sharedStd({roughness:.22,metalness:.28,envMapIntensity:.37,map:canvasTex(2048,2048,c=>{
 c.fillStyle='#08090c';c.fillRect(0,0,2048,1024)
 c.fillStyle='#58595e';c.fillRect(0,1024,2048,1024)
 c.translate(1024,1024);c.scale(1024/19.05,1024/19.05)
 hours(c,17.36,true)
})}))
const chapterScale=once(()=>sharedStd({roughness:.55,envMapIntensity:.45,map:canvasTex(2048,2048,c=>{
 c.fillStyle='#101013';c.fillRect(0,0,2048,2048)
 c.translate(1024,1024);c.scale(1024/15,1024/15)
 c.fillStyle='#aaaab0'
 for(let i=0;i<60;i++){
  if(i%5)c.fillRect(-.085,-14.62,.17,.69)
  c.rotate(tau/60)
 }
 hours(c,14.16,false)
})}))
const magnifiedSix=once(()=>dateLens(0x1d1d21,calendarTex(768,512,{date:6},(c,roll)=>{
 roll('date',[0,0,768,512],value=>typed(c,value,{font:'398px Arial',x:384,y:399,one:2.07,two:1.32}))
}),[2.3,1.74],[1.93,1.31]))
const red=sharedStd({color:0xd91b2c,roughness:.32,metalness:.18})
const gmtDial:DiverDial={
 ...dial,hands:{...dial.hands!,hour:{...dial.hands!.hour,angle:52.2}},ground:'#101013',day:' ',date:' ',face:{
  radius:RADIUS,material:charcoal,markers:p=>{
   markers(p,true)
   put(p,new T.PlaneGeometry(3.25,2.67),MAT.darkVoid,10.635,0,-.22)
   put(p,new T.PlaneGeometry(6,6),gmtPrint(),0,-5.77,.025).castShadow=false
   const scale=polar([[13.59,.03],[14.75,1.53]]),{position,uv}=scale.attributes
   for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/30,.5+position.getY(i)/30)
   put(p,scale,chapterScale())
   const arrow=handAt(p,'gmt',.64,-150*pi/180)
   slab(arrow,[[-.36,0],[-.31,7.78],[-1.5,7.78],[-.14,11.55],[-.09,12.97],[.09,12.97],[.14,11.55],[1.5,7.78],[.31,7.78],[.36,0]],red,0,.07,.017)
   slab(arrow,[[-1.06,8.13],[0,10.99],[1.06,8.13]],MAT.lumeGreen,.076,.021,.01)
  },
  track:{ring:[13.6,14.75],from:13.8,length:.68,half:[.08,.1],ink:'#101013'},
  window:{x:[9.25,12.02],y:[-1.08,1.08],lip:.19,split:8,day:[6,7],date:[9.64,11.53]}
 }
}

function fiveRow(band:T.Group,a:number,b:number){
 const path=new BandPath(wristCurve(a,b,22.86,1.93,1.87))
 buildBracelet(band,{
  path,pitch:5.18,thick:3.1,arch:.52,roll:1.23,gap:.07,taper:18/22,core:4.05,
  columns:[-2,-1,0,1,2].map(row=>Math.abs(row)===2
   ?{x:row*3.75,width:6.9,face:MAT.steelSatin,edge:MAT.steel,side:MAT.steel,bevel:.16}
   :{x:row*2.7,width:2.7,phase:row?.5:0,face:MAT.steel,bevel:.14,crown:.1,lift:.08}),
  endLink:{from:15.6,bend:18.5,top:y=>HEIGHT.deck-.32-4.3*Math.max(0,(y-7)/16)**1.75},
  clasp:seikoClasp
 })
}
function ssk001(a:number,b:number){
 const watch=new T.Group(),body=groupAt(watch),rim=groupAt(watch),face=groupAt(watch)
 diverCase(body,p=>seeThrough(p,true),true)
 // The GMT case broadens at the waist but keeps the 22 mm opening between the lugs.
 for(const mesh of body.children){
  if(mesh instanceof T.Group&&mesh.rotation.order==='ZYX'){
   mesh.translateZ(.56)
   continue
  }
  if(!(mesh instanceof T.Mesh)||mesh.geometry.type!=='BufferGeometry')continue
  mesh.geometry.computeBoundingBox()
  if(mesh.geometry.boundingBox!.max.y<22)continue
  const pos=mesh.geometry.attributes.position
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=Math.abs(pos.getY(i))
   const shoulder=T.MathUtils.smoothstep(Math.abs(x),17.6,20.35)*(1-T.MathUtils.smoothstep(y,2,13))
   const lug=T.MathUtils.smoothstep(Math.abs(x),11.1,13.7)*T.MathUtils.smoothstep(y,14,21)
   pos.setX(i,x+Math.sign(x)*(.9*shoulder+.21*lug))
  }
  mesh.geometry.computeVertexNormals()
 }
 body.scale.set(1,46/45.5,13.6/13.25)
 diverBezel(rim,dualTone(),false)
 rim.scale.set(1.019,1.019,13.6/13.25)
 diverDial(face,gmtDial)
 // Leave room below the hour hand for the additional 24-hour wheel.
 for(const name of ['hour','minute','seconds'])face.getObjectByName(name+'-hand')!.position.z+=.26
 coin(face,MAT.steelHand,.24,HEIGHT.dial+1.77,.25)
 coin(face,MAT.steelHand,.55,HEIGHT.dial+1.38,.36)
 cyclops(face,10.55,HEIGHT.crystal+.015,magnifiedSix(),.97)
 face.scale.set(1.013,1.013,13.6/13.25)
 fitBand(watch,a,b,fiveRow)
 return watch
}

export const models:Models={
 'seiko-5-srpd51':srpd51,
 'seiko-5-ssk001':ssk001
}
