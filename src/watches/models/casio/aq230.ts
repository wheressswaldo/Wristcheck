import * as T from 'three'
import {buildBracelet} from '../../bracelet.ts'
import {engraving} from '../../clasp.ts'
import {SAYS,buildScreen,lcdPanel} from '../../digital.ts'
import {facing,grid,groupAt,handAt,polar,put,slab} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import {casioStamp,claspWith} from '../a168w.ts'
import * as PRINT from '../../print/aq230-print.ts'
import type {Models} from '../../index.ts'

// Casio AQ-230A-1 (module 5154): a chrome-plated resin case on a steel bracelet, two hands and a small screen.
// Lengths count from the middle of the case. The pivot of the hands lies PIVOT above it. Outline and face are measured
// on Casio's straight front photo at 21.6 px/mm. The thickness of 8.1 mm is published, the single heights are estimates.

const {PI:pi,hypot,min}=Math
const chrome=metal('steel','polish'),satin=metal('steel','satin')
const black=sharedStd({color:0x08090a,roughness:.55,envMapIntensity:.2})
const PIVOT=2.27,FACE=6.55,LCD=6.05,TOP=8.1,END=19.45,NOTCH=17.3

/** Rounds the corners of a closed line. Every corner gives the same number of points, so lines can be joined. */
function rounded(all:Pair[],r=.45):Pair[]{
 const out:Pair[]=[]
 all.forEach(([x,y],i)=>{
  const [px,py]=all.at(i-1)!,[qx,qy]=all[(i+1)%all.length],p=hypot(px-x,py-y),q=hypot(qx-x,qy-y),back=min(r,p*.45,q*.45)
  for(let k=0;k<=5;k++){
   const t=k/5,u=1-t,a=back/p*u*u,b=back/q*t*t
   out.push([x+(px-x)*a+(qx-x)*b,y+(py-y)*a+(qy-y)*b])
  }
 })
 return out
}
/** A line that is the same left and right, given as its right half from the top down. */
const both=(right:Pair[])=>[...right,...right.map(([x,y]):Pair=>[-x,y]).reverse()]
/** Moves every edge of a closed line in by `d`, so that a ring keeps one width round its corners. */
function inset(line:Pair[],d:number):Pair[]{
 const area=line.reduce((sum,[x,y],i)=>{const [u,v]=line[(i+1)%line.length];return sum+x*v-u*y},0),turn=area<0?-1:1
 // The unit normal of an edge that points inward.
 const normal=([x,y]:Pair,[u,v]:Pair):Pair=>{const l=hypot(u-x,v-y);return [-(v-y)/l*turn,(u-x)/l*turn]}
 return line.map((p,i)=>{
  const [a,b]=normal(line.at(i-1)!,p),[c,e]=normal(p,line[(i+1)%line.length]),k=d/(1+a*c+b*e)
  return [p[0]+(a+c)*k,p[1]+(b+e)*k]
 })
}
const BODY=both([[10.9,15.6],[13.7,12.5],[14.6,10.4],[14.9,7.7],[14.9,-5.4],[14.4,-8.1],[13.5,-9.6],[10.9,-15.6]])
const BEZEL=both([[8.9,14.5],[10.1,14.1],[13.5,10.6],[13.9,8.6],[13.9,-9.2],[13.3,-10.4],[10.1,-13.55],[8.7,-13.85]])
const OPENING=both([[8.4,12.9],[9.2,12.7],[10,11.9],[11.6,9],[11.6,8.4],[11.6,-9.1],[10.9,-10.6],[9.5,-12.1]])

const ring=(line:Pair[],z:number):Point[]=>rounded(line).map(([x,y])=>[x,y,z])
/** A surface through closed lines, from the outer and lower one to the inner and upper one. */
function skin(root:T.Object3D,m:T.Material,rows:Point[][]){
 const n=rows[0].length
 // The lines run clockwise, so they are read backwards to face out. Each band is flat across and soft along.
 let mesh!:T.Mesh
 for(let j=1;j<rows.length;j++){
  const g=grid(n,1,(u,v)=>rows[j-1+v][Math.round((1-u)*n)%n])
  mesh=put(root,g,m)
 }
 return mesh
}
const shapeOf=(line:Pair[])=>new T.Shape(line.map(([x,y])=>new T.Vector2(x,y)))
/** A flat plate with a closed outline, facing up. */
const plate=(root:T.Object3D,m:T.Material,line:Pair[],z:number,hole?:Pair[])=>{
 const shape=shapeOf(rounded(line))
 if(hole)shape.holes.push(new T.Path(rounded(hole).map(([x,y])=>new T.Vector2(x,y))))
 return put(root,new T.ShapeGeometry(shape),m,0,0,z)
}

// The face is painted in the pixels of an enlargement of the photo, 41 to the millimetre, with the pivot at 657, 622.
const PX=41,px=(x:number)=>(x-657)/PX,py=(y:number)=>PIVOT+(622-y)/PX
const LCD_BOX={left:px(352),right:px(990),top:py(1008),bottom:py(1147)}
const SIZE=26
const face=once(()=>sharedStd({roughness:.85,envMapIntensity:.1,map:canvasTex(2048,2304,c=>{
 const k=2048/SIZE
 c.translate(1024,1152);c.scale(k,-k)
 c.fillStyle='#0a0b0c';c.fillRect(-13,-15,26,30)
 // The grained black dial inside its dark wall.
 c.fillStyle='#202326';c.beginPath()
 for(const [x,y] of [[-9.3,12.36],[9.3,12.36],[10,11.8],[11.4,9],[11.4,-9],[10.9,-10.2],[9.8,-11.8],[-9.8,-11.8],[-10.9,-10.2],[-11.4,-9],[-11.4,9],[-10,11.8]])c.lineTo(x,y)
 c.fill()
 const bar=(a:Pair,b:Pair,w:number,color:string)=>{c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(px(a[0]),py(a[1]));c.lineTo(px(b[0]),py(b[1]));c.stroke()}
 const BARS:[Pair,Pair][]=[[[458,268],[510,357]],[[247,383],[347,442]],[[235,626],[330,626]],[[247,862],[348,804]],[[455,990],[510,895]],[[667,902],[667,992]]]
 for(const [a,b] of BARS){
  bar(a,b,.37,'#cfdcde')
  if(a[0]!==667)bar([1314-a[0],a[1]],[1314-b[0],b[1]],.37,'#cfdcde')
 }
 // Minute dashes along the sides, each on the line to the pivot.
 const DASH:Pair[]=[[505,265],[548,265],[590,265],[628,265],[405,268],[345,270],[293,294],[268,340],[245,439],[245,489],[245,537],[245,581],[245,669],[245,713],[248,759],[249,808],
  [262,918],[295,957],[347,978],[407,978],[510,978],[550,978],[590,978],[628,978]]
 for(const [x,y] of DASH)for(const at of [x,1314-x]){
  const dx=at-657,dy=y-622,d=hypot(dx,dy),a=12/d
  bar([at-dx*a,y-dy*a],[at+dx*a,y+dy*a],.15,'#bfc6c8')
 }
 c.translate(0,PIVOT);c.scale(1,-1);c.fillStyle='#dfe3e2'
 for(const path of [PRINT.CASIO,PRINT.QUARTZ,PRINT.WATER,PRINT.SMALL])c.fill(new Path2D(path),'evenodd')
})}))

function buildFace(root:T.Group){
 const {left,right,top,bottom}=LCD_BOX,r=.3
 const hole:Pair[]=[[left+r,top],[right-r,top],[right,top-r],[right,bottom+r],[right-r,bottom],[left+r,bottom],[left,bottom+r],[left,top-r]]
 const g=plate(root,face(),inset(OPENING,-.15),FACE,hole).geometry,{uv,position}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/SIZE+.5,position.getY(i)/(SIZE*1.125)+.5)
 const edge=rounded(hole)
 put(root,grid(edge.length,1,(u,v)=>{const [x,y]=edge[Math.round(u*edge.length)%edge.length];return [x,y,v?LCD-.05:FACE]}),black)
 put(root,new T.PlaneGeometry(right-left+.3,top-bottom+.3),lcdPanel,(left+right)/2,(top+bottom)/2,LCD)
 const digit=(x:number,y:number,width:number,height:number,stroke:number,pitch:number)=>({
  at:[px(x),py(y)] as Pair,width:width/PX,height:height/PX,stroke:stroke/PX,places:[pitch/PX],slant:.07,lens:true,gap:.06
 })
 // The screen shows month, date and weekday while the hands tell the time.
 buildScreen(root,LCD+.04,[
  {name:'month',...digit(402,1122,68,96,17,86),text:SAYS.month},
  {name:'date',...digit(590,1122,68,96,17,85),text:SAYS.date},
  {name:'weekday',...digit(757,1120,62,83,14,77),text:SAYS.weekday}
 ],[
  {name:'signal',pen:.13,lines:[0,1,2,3].map(i=>[[px(919+i*15),py(1051)],[px(925+i*15),py(1067)],[px(919+i*15),py(1083)]] as Pair[]),on:()=>true},
  {name:'bell',pen:.12,lines:[
   [[922,1118],[928,1110],[929,1098],[936,1092],[944,1092],[951,1098],[952,1110],[958,1118],[922,1118]].map(([x,y]):Pair=>[px(x),py(y)])
  ],dots:[[px(940),py(1125),.1]],on:()=>true}
 ])
 // Applied baton at 12, with a groove down its middle.
 const x=px(663),y=(py(246)+py(345))/2,h=py(246)-py(345)
 put(root,new T.BoxGeometry(.98,h,.32),hand,x,y,FACE+.16)
 put(root,new T.PlaneGeometry(.3,h-.25),satin,x,y,FACE+.325)
 // Flat glass with a small bevel, standing a little proud of the bezel.
 const glass=(d:number)=>inset(OPENING,d)
 skin(root,MAT.crystal,[ring(glass(0),7.75),ring(glass(0),7.98),ring(glass(.25),TOP)]).renderOrder=1
 plate(root,MAT.crystal,glass(.25),TOP).renderOrder=1
}

const hand=sharedStd({color:0xeceee6,metalness:.4,roughness:.3})
function buildHands(root:T.Group){
 const blade=(parent:T.Object3D,length:number,w:number)=>slab(parent,[[-w/2,.6],[-w*.42,length-.9],[0,length],[w*.42,length-.9],[w/2,.6]],hand,0,.14,.03)
 blade(handAt(root,'hour',6.85,pi/3,0,PIVOT),5.75,.55)
 blade(handAt(root,'minute',7.12,-50.8*pi/180,0,PIVOT),9,.45)
 put(root,polar([[0,.9],[.28,.9],[.3,1.02],[.4,1.08],[.82,1.08],[.93,.98],[.93,.1]],0,0,48),chrome,0,PIVOT,6.4)
 put(root,new T.CircleGeometry(.29,24),black,0,PIVOT,7.36)
}

/** The top of the hood over the spring bar. */
const hood=(y:number)=>6-(y-15.4)*.42
function buildCase(root:T.Group){
 skin(root,chrome,[ring(inset(BODY,1),1.15),ring(inset(BODY,.15),1.6),ring(BODY,2.1),ring(BODY,4.5),ring(inset(BODY,.25),4.95),ring(inset(BODY,1.1),5.95)])
 plate(root,chrome,inset(BODY,1.1),5.95,OPENING)
 const under=plate(root,chrome,inset(BODY,1),1.15)
 facing(under.geometry,[0,0,-1])
 // The raised bezel: a chamfer, a polished top and a dark wall down to the dial.
 skin(root,chrome,[ring(BEZEL,5.95),ring(BEZEL,6.95),ring(inset(BEZEL,.55),7.8),ring(inset(BEZEL,.7),7.88)])
 skin(root,satin,[ring(inset(BEZEL,.7),7.88),ring(inset(OPENING,-.45),7.88)])
 skin(root,chrome,[ring(inset(OPENING,-.45),7.88),ring(inset(OPENING,-.2),7.72)])
 skin(root,chrome,[ring(inset(OPENING,-.2),7.72),ring(inset(OPENING,-.04),FACE+.25)])
 skin(root,black,[ring(inset(OPENING,-.04),FACE+.25),ring(OPENING,FACE-.05)])
 for(const turn of [0,pi]){
  const end=groupAt(root,0,0,0,turn)
  // The hood over the strap: a flat top across and two ears that carry the spring bar.
  const wall=(rows:Point[][],out:Point,m:T.Material=chrome)=>put(end,facing(grid(rows.length-1,rows[0].length-1,(u,v)=>rows[Math.round(u*(rows.length-1))][Math.round(v*(rows[0].length-1))]),out),m)
  const ys=[14.5,15.6,16.4,NOTCH,18.4,19,END]
  // The flanks run on from the corners of the case.
  const width=(y:number)=>y<15.6?10.9+(15.6-y)*.9:10.9-(y-15.6)*.07
  const top=(y:number)=>hood(Math.max(15.4,y))-(y===END?.35:0)
  const bridge=ys.filter(y=>y<=NOTCH)
  wall(bridge.map(y=>[-1,1].map(s=>[s*9.2,y,top(y)])),[0,0,1])
  wall(bridge.map(y=>[-9.2,9.2].map(x=>[x,y,top(y)-.9])),[0,0,-1])
  wall([-1,1].map(s=>[[9.2*s,NOTCH,top(NOTCH)],[9.2*s,NOTCH,top(NOTCH)-.9]]),[0,1,0])
  for(const s of [-1,1]){
   const section=(y:number):Point[]=>{
    const w=width(y),h=top(y),lo=1.2+Math.max(0,y-18)*.8
    return [[s*9.2,y,lo],[s*(w-.3),y,lo],[s*w,y,lo+.3],[s*w,y,h-.25],[s*(w-.2),y,h]]
   }
   wall(ys.map(section),[s,0,0])
   wall(ys.map(y=>[[s*9.2,y,top(y)],section(y)[4]]),[0,0,1])
   wall(ys.map(y=>[section(y)[0],[s*9.2,y,top(y)-.8]]),[-s,0,0])
   const nose=shapeOf([...section(END).map(([x,,z]):Pair=>[x,-z]),[s*9.2,-top(END)]])
   put(end,new T.ShapeGeometry(nose).rotateX(-pi/2),chrome,0,END,0)
   const hole=groupAt(end,s*(width(17.7)+.01),17.7,2.9)
   hole.rotation.y=s*pi/2
   put(hole,new T.CircleGeometry(.5,32),MAT.darkVoid)
   put(hole,new T.CircleGeometry(.3,32),satin,0,0,.02)
  }
 }
 const buttons=groupAt(root);buttons.name='buttons'
 // Two pushers on the left, each in a collar.
 for(const y of [5.35,-4.9]){
  const collar=groupAt(root,-14.75,y,3.4)
  collar.rotation.y=-pi/2
  put(collar,polar([[0,.22],[1.2,.22],[1.38,.12],[1.42,-.3]],0,0,48),chrome)
  put(collar,new T.RingGeometry(.86,1.08,48),MAT.darkVoid,0,0,.23)
  const button=groupAt(buttons,-14.9,y,3.4)
  button.rotation.y=-pi/2
  put(button,polar([[0,1.35],[.72,1.35],[.84,1.24],[.84,.5],[.98,.4],[.98,.1]],0,0,48),chrome)
 }
 // The small button that sets the hands.
 const crown=groupAt(buttons,14.85,1.9,3.5)
 crown.rotation.y=pi/2
 put(crown,polar([[0,1],[.85,1],[1.08,.84],[1.08,0]],0,0,48),chrome)
}

const backText=once(()=>engraving(16,14,c=>{
 c.textAlign='center';c.textBaseline='middle'
 const line=(text:string,y:number,width:number,size:number)=>{
  c.font='500 '+size+'px Arial'
  c.save();c.translate(0,y);c.scale(width/c.measureText(text).width,1);c.fillText(text,0,0);c.restore()
 }
 line('CASIO',-4.5,6,1.8)
 line('5154   AQ-230',-2.2,10,1.4);c.lineWidth=.11;c.strokeRect(-5,-2.95,3.5,1.5)
 line('STAINLESS STEEL BACK',-.1,13,1.3)
 line('WATER RESISTANT',1.8,11,1.25)
 line('JAPAN MOV’T   GA',3.6,10,1.2)
 line('CASED IN CHINA',5.2,7.5,1)
}))
function buildBack(root:T.Group){
 const back=groupAt(root)
 back.rotation.y=pi
 const PLATE=both([[9.4,14.2],[12.8,10.8],[13.1,9.5],[13.1,-9.5],[12.8,-10.8],[9.4,-14.2]])
 // In this group +z points at the wrist, and the back of the watch lies at z = 0.
 const brushed=metal('steel','satinAcross')
 skin(back,brushed,[ring(PLATE,-1.2),ring(PLATE,-.6),ring(inset(PLATE,.8),-.55),ring(inset(PLATE,1.05),-.12),ring(inset(PLATE,1.6),0)])
 plate(back,brushed,inset(PLATE,1.6),0)
 put(back,new T.PlaneGeometry(16,14),backText(),0,0,.015)
}

const clasp=claspWith((cover,h)=>cover.decal(casioStamp(),12,3,5.02,h))
function bracelet(band:T.Object3D,a:number,b:number){
 const thick=2,width=20.4
 const path=new BandPath(wristCurve(a,b,END+.55,2.9,thick/2+.31))
 const side={width:6.45,face:satin,edge:chrome,side:satin,bevel:.12,loose:true}
 buildBracelet(band,{
  path,pitch:4.8,gap:.05,thick,arch:.2,roll:.75,taper:17.4/width,taperLength:34,core:3.6,
  columns:[
   {...side,x:-6.9},
   {x:0,width:7.35,face:satin,edge:chrome,phase:.45,lift:.04,bevel:.1},
   {...side,x:6.9}
  ],
  endLink:{from:17,top:y=>3.45+(y-17)*.12,bend:20.3,thick:1.85},
  clasp
 })
 for(const turn of [0,pi]){
  const end=groupAt(band,0,0,0,turn);end.name='band-end'
  put(end,new T.CylinderGeometry(.75,.75,18.3,32).rotateZ(pi/2),satin,0,17.7,2.9)
  // The brushed end piece fills the notch between the two ears.
  put(end,new T.BoxGeometry(18.2,3.3,1.3).rotateX(-.17),satin,0,18.9,4.1)
  // The side links turn on the bar, under it.
  for(const s of [-1,1])put(end,new T.BoxGeometry(5.4,4.2,1.6).rotateX(-.08),satin,s*6.3,18.2,2.45)
 }
}

function aq230(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildFace(root)
 buildHands(root)
 buildBack(root)
 fitBand(root,a,b,bracelet)
 return root
}

export const models:Models={
 'casio-aq-230':aq230
}
