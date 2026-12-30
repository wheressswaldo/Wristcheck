import * as T from 'three'
import {buildBracelet} from '../../bracelet.ts'
import {engraving,fold,type ClaspStyle} from '../../clasp.ts'
import {buildScreen,SAYS} from '../../digital.ts'
import {box,coin,groupAt,handAt,put,shapeWithHoles,slab,wire,type Pair} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {canvasTex,MAT,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {BADGE,CITIZEN} from '../../print/ana-digi-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'

const satin=metal('steel','satinAcross'),polish=metal('steel','polish'),white=sharedStd({color:0xfaf7ef,roughness:.5})
const pi=Math.PI,scale=12.54
// Citizen's front plate has a common datum for the two registers, windows and legends.
const x=(u:number)=>(u-480)/scale,y=(v:number)=>(446-v)/scale
const plate:Pair[]=[[308,285],[338,245],[622,245],[652,285],[652,553],[648,562],[638,568],[322,568],[312,562],[308,553]]
function outline(inset:number):Pair[]{
 return plate.map(([u,v])=>[x(u)-Math.sign(u-480)*inset,y(v)+Math.sign(v-405)*inset])
}

function paint(c:CanvasRenderingContext2D){
 c.scale(2048/360,2048/360)
 c.translate(-300,-226)
 const paper='#f7f5ed',black='#060707',gold='#efb66b'
 function line(points:Pair[],color=paper,width=2,fill=false){
  c.beginPath()
  for(const [u,v] of points)c.lineTo(u,v)
  if(fill){c.fillStyle=color;c.fill()}
  else{c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 }
 function rect(u:number,v:number,w:number,h:number,r:number,color:string){
  c.fillStyle=color;c.beginPath();c.roundRect(u,v,w,h,r);c.fill()
 }
 function disc(u:number,v:number,r:number,color:string){
  c.fillStyle=color;c.beginPath();c.arc(u,v,r,0,2*pi);c.fill()
 }
 function label(s:string,u:number,v:number,w:number,h=10,color=paper,angle=0){
  c.save();c.translate(u,v);c.rotate(angle)
  c.font='bold 100px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle=color
  c.scale(w/c.measureText(s).width,h/100);c.fillText(s,0,0);c.restore()
 }
 rect(300,226,360,360,0,'#202426')
 line([[310,402],[310,289],[339,250],[621,250],[650,289],[650,402],[639,414],[321,414],[310,402]],paper,3)
 line([[310,433],[321,422],[438,422],[449,433],[449,557],[438,568],[310,568],[310,433]],paper,3)
 line([[455,433],[466,422],[639,422],[650,433],[650,568],[466,568],[455,557],[455,433]],paper,3)
 rect(327,266,306,142,21,black)
 for(const u of [412,555]){
  disc(u,339,70,'#070809');disc(u,339,67,'#292a29');disc(u,339,65,black)
  const left=u===412
  if(left){disc(u,339,46,paper);disc(u,339,44,black)}
  for(let i=0;i<60;i++){
   const a=i*pi/30,s=Math.sin(a),t=-Math.cos(a)
   c.save();c.translate(u,339);c.rotate(a)
   if(left){
    rect(-.75,-61,1.5,i%5?5:12,0,paper)
    if(i%15===0)disc(0,-45,3.6,paper)
   }else{
    rect(-1.2,-47,2.4,5,0,paper)
    if(i%15===0)line([[-7,-40],[7,-40],[0,-28]],paper,1,true)
   }
   c.restore()
   if(!left&&i%5===0)label(String(i/5||12),u+54*s,339+54*t,i===0||i>=50?14:8,16)
  }
  label(left?'A1':'A2',u,361,23,14,left?paper:gold)
 }
 label('MODE',325,339,23,9,paper,-pi/2)
 label('START/STOP',629,340,53,9,paper,-pi/2)
 label('SELECT/RESET',638,344,65,9,paper,-pi/2)
 label('LIGHT',324,511,24,9,paper,-pi/2)
 label('SPLIT/RESET/SET',635,511,75,9,paper,-pi/2)
 c.save();c.translate(480,446);c.scale(scale,scale);c.fillStyle=paper;c.fill(new Path2D(CITIZEN),'evenodd');c.restore()
 label('DATE ALM DU.T',390,467,69,10)
 label('TIME',345,485,24,10);label('ST.W',431,485,23,10)
 for(const [u,v] of [[345,500],[367,487],[390,483],[413,487],[436,500]]){
  rect(u-1,v-10,2,8,0,paper);line([[u-3,v-4],[u+3,v-4],[u,v]],paper,1,true)
 }
 // Mode indicator sits under a curved mask.
 c.beginPath();c.moveTo(343,555);c.lineTo(343,510);c.quadraticCurveTo(390,470,439,510);c.lineTo(439,555);c.closePath()
 c.fillStyle='#8c7767';c.fill();c.lineWidth=5;c.strokeStyle=black;c.stroke()
 line([[344,534],[439,534]],black,4);line([[394,533],[394,556]],black,5)
 line([[377,534],[384,526],[407,526],[413,534]],black,1,true)
 line([[394,532],[375,500],[384,509],[381,510]],black,1,true)
 line([[394,532],[378,506]],black,1.8)
 label('ALM',374,546.5,30,11,black);label('CHI',416,546.5,27,11,black)
 label('SEC   ALM   DU.T   ST.W',559,433,103,10,gold)
 line([[616,433],[629,433],[629,440]],gold,2)
 line([[614,433],[621,429],[621,437]],gold,1,true);label('A2',633,447,19,12,gold)
 for(const [u,v,w,h] of [[469,445,149,48],[481,512,138,46]]){
  rect(u-4,v-5,w+7,h+8,10,'#080909')
  const g=c.createLinearGradient(0,v,0,v+h)
  g.addColorStop(0,'#676961');g.addColorStop(.34,'#b5b8a9');g.addColorStop(1,'#c6c5b7')
  c.fillStyle=g;c.beginPath();c.roundRect(u,v,w,h,7);c.fill()
 }
 line([[516,458],[520,450],[525,458]],black,1,true)
 label('TEMP °C     1/1000 SEC',552,503,110,10)
 label('°C',590,544,20,18,black)
 disc(550,548,2,black)
}

function face(root:T.Group){
 const geom=new T.ShapeGeometry(new T.Shape(outline(0).map(([a,b])=>new T.Vector2(a,b))))
 const {position:p,uv}=geom.attributes
 for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)*scale/360,(140+p.getY(i)*scale)/360)
 put(root,geom,sharedStd({map:canvasTex(2048,2048,paint),roughness:.68}),0,0,6.55)
 buildScreen(root,6.59,[
  {name:'weekday',at:[x(493),y(490)],width:1.42,height:2.22,stroke:.23,places:[1.9],slant:.09,text:SAYS.weekday},
  {name:'date',at:[x(551),y(490)],width:1.42,height:2.22,stroke:.23,places:[1.84],slant:.09,text:SAYS.date},
  {name:'temperature',at:[x(503),y(550)],width:1.36,height:2.2,stroke:.22,places:[1.94,4.17],slant:.11,text:()=>'256'}
 ])
 for(const [u,v,angle] of [[340,280,-.8],[622,282,.8],[327,394,.8],[634,394,-.8]]){
  const screw=groupAt(root,x(u),y(v),6.55,angle)
  coin(screw,MAT.darkVoid,1.06,0,.04);coin(screw,satin,.56,.04,.08)
  box(screw,MAT.darkVoid,0,0,.13,1.11,.15,.03,.01)
 }
 for(const u of [412,555]){
  const a=x(u),b=y(339)
  wire(root,metal('steel','blasted'),5.47,.055,6.59,a,b)
  coin(root,polish,.37,6.5,.96,a,b)
  coin(root,satin,.22,7.45,.05,a,b)
 }
 for(const [name,z,length,angle] of [['hour',6.8,3.05,55],['minute',7.06,4.86,-60],['seconds',6.94,4.7,-204]] as const){
  const sec=name==='seconds',h=handAt(root,name,z,angle*pi/180,x(sec?555:412),y(339))
  const w=sec?.53:.45
  slab(h,[[-w,.7],[-.19,length-.84],[-.07,length],[.07,length],[.19,length-.84],[w,.7]],white,0,.1,.015)
  box(h,sec?MAT.darkVoid:polish,0,sec?.04:.38,.05,w*2,sec?1.9:.94,.1,.01)
  if(!sec)slab(h,[[-.19,1],[0,length-.85],[.19,1]],satin,.105,.018,.005)
  coin(h,polish,sec?.44:.76,0,.14)
 }
 slab(root,outline(-.2),MAT.crystal,7.78,.18,.04).renderOrder=1
}

function housing(root:T.Group){
 const shell:Pair[]=[[-12.45,18.12],[12.45,18.12],[15.92,13.1],[15.92,-10],[12.6,-18.12],[-12.6,-18.12],[-15.92,-10],[-15.92,13.1]]
 slab(root,shell,polish,1.97,3.78,.33)
 slab(root,shell,satin,6.15,.14,.2)
 put(root,shapeWithHoles(outline(-.8),[outline(-.16)],1.32,.14),polish,0,0,6.49)
 put(root,shapeWithHoles(outline(-.19),[outline(.01)],1.15,.015),MAT.darkVoid,0,0,6.52)
 for(const side of [-1,1])for(const v of [331,513]){
  const button=groupAt(root,side*16.2,y(v),3.75)
  button.name='buttons'
  button.rotation.y=side*pi/2
  const seat:Pair[]=[[-1.56,-2.44],[.75,-2.44],[1.38,-1.76],[1.38,1.76],[.75,2.44],[-1.56,2.44]]
  slab(button,seat,satin,-.16,.4,.22)
  coin(button,polish,1.88,.16,.32)
  coin(button,MAT.darkVoid,1.75,.48,.1)
  coin(button,polish,1.44,.53,1.35)
  coin(button,satin,1.23,1.88,.15)
 }
 function plaque(u:number,v:number,w:number,h:number,z:number,mat:T.Material){
  const r=.59,a=w/2-r,b=h/2-r,points:Pair[]=[]
  for(let i=0;i<4;i++)for(let j=0;j<=6;j++){
   const t=(i+j/6)*pi/2
   points.push([x(u)+(i===0||i===3?a:-a)+r*Math.cos(t),y(v)+(i<2?b:-b)+r*Math.sin(t)])
  }
  slab(root,points,mat,z-.19,.15,.04)
 }
 plaque(416,626,8.94,5.84,6.66,MAT.darkVoid)
 plaque(416,626,8.5,5.42,6.88,satin)
 for(let i=-3;i<=3;i++){
  const v=y(626+i*7.6)
  box(root,MAT.darkVoid,x(416),v,6.89,7.28,.19,.045,.02)
  box(root,MAT.darkVoid,x(416),v,6.91,3.89-i*i*.21,.42,.05,.02)
 }
 plaque(559,627,11.72,4.43,6.68,MAT.darkVoid)
 put(root,new T.PlaneGeometry(11.5,4.23),engraving(11.5,4.23,c=>{
  c.translate(-x(559),y(627));c.fillStyle='#ffffff';c.fill(new Path2D(BADGE),'evenodd')
 }),x(559),y(627),6.69)
 const back=groupAt(root,0,0,0)
 back.rotation.y=pi
 const cover:Pair[]=[[-10.7,16.4],[10.7,16.4],[13.8,13.4],[13.8,-9],[10.4,-16.4],[-10.4,-16.4],[-13.8,-9],[-13.8,13.4]]
 slab(back,cover,satin,-1.66,1,.32)
 slab(back,[[-9.6,15.4],[9.6,15.4],[11.9,13.1],[11.9,-9.3],[9.6,-11.5],[-9.6,-11.5],[-11.9,-9.3],[-11.9,13.1]],metal('steel','satin'),-.42,.24,.18)
 put(back,new T.PlaneGeometry(15,12),engraving(15,12,c=>{
  c.textAlign='center';c.scale(.01,.01);c.font='80px Arial'
  ;['CITIZEN WATCH CO.','WATER RESIST','ST.STEEL','8989-S116864','GN-4-S','JAPAN MOV’T','CASED IN CHINA'].forEach((s,i)=>c.fillText(s,0,i*122-320))
 }),0,0,.01)
}

const clasp:ClaspStyle={half:8.6,build(space){
 const w=space.width/2+.45,{top,low}=space
 const cover=space.piece('clasp-cover',12,-8.6,top,-1.5)
 cover.tile({x:[-w,w],s:[-8.6,7.25],top:top+.5,low:low+.22,face:satin,edge:polish,bevel:.35})
 const barrel=new T.CylinderGeometry(1.12,1.12,w*2-.4,40).rotateZ(pi/2)
 put(cover.mount(7.22,top-.62),barrel,satin)
 for(const side of [-1,1]){
  const cheek=cover.mount(7.22,top-.62,side*(w-.15))
  cheek.rotation.y=side*pi/2
  coin(cheek,polish,.88,0,.36)
  coin(cheek,satin,.65,.36,.04)
 }
 cover.tile({x:[-w+.55,w-.55],s:[-7,0],top:top+.81,low:top+.45,face:satin,edge:polish,bevel:.13})
 cover.decal(engraving(12,3,c=>{
  c.scale(.018,.018);c.font='bold 136px Georgia';c.textAlign='center';c.fillText('CITIZEN',0,46,630)
 }),12,3,-3.5,top+.81)
 cover.done()
 fold(space,[3.4,1.1],[-7.5,.8],[7.5,.45])
}}

function anaDigi(a:number,b:number){
 const root=new T.Group()
 housing(root)
 face(root)
 fitBand(root,a,b,(band,a,b)=>{
  for(const side of [-1,1]){
   const end=groupAt(band,0,18.84*side,2.9)
   end.name='band-end'
   put(end,new T.CylinderGeometry(.55,.55,18,24).rotateZ(pi/2),polish)
   for(const u of [-8,8])box(end,satin,u,-side*.68,.05,1.9,2.8,1.75,.5)
   box(end,satin,0,side*.4,.42,6,2,2,.52)
  }
  buildBracelet(band,{
   path:new BandPath(wristCurve(a,b,18.51,4.76,1.15)),pitch:3.4,thick:1.83,arch:.07,roll:.58,
   taper:16/24.8,taperLength:28,columns:[{x:0,width:24.8,face:satin,edge:polish,side:satin,bevel:.16}],
   detail(links,frame,{width}){
    for(const side of [-1,1]){
     const seam=new T.BoxGeometry(.055,.075,1.24).translate(0,0,-.08)
     links.part(frame,seam,MAT.darkVoid,side*width/2)
    }
   },
   clasp
  })
 })
 return root
}

export const models:Models={
 'citizen-ana-digi-temp':anaDigi
}
