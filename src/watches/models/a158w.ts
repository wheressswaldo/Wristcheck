import * as T from 'three'
import {buildBracelet} from '../bracelet.ts'
import {engraving,fold} from '../clasp.ts'
import type {ClaspStyle} from '../clasp.ts'
import {SAYS,buildScreen,isPm,lcdPanel} from '../digital.ts'
import {facing,grid,groupAt,polar,put,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {squareType} from '../square-type.ts'
import type {Letter} from '../square-type.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,PI:pi,abs,min,max,hypot,ceil}=Math

// Casio A158WA-1 (Module 593). Published size 36.8 x 33.2 x 8.2 mm.
// Measured from Casio's 2000 px front PNG at 26.75 px/mm.

const black=sharedStd({color:0x030304,roughness:.6,envMapIntensity:.12})
const chrome=metal('steel','polish')
const satin=metal('steel','satin')
const hoodSatin=metal('steel','satinAcross')

/* ---------- Outlines ---------- */

interface Frame {hx:number;hy:number;cx:number;cy:number;r?:number;bow?:number}
function outline({hx,hy,cx,cy,r=1.2,bow=.14}:Frame):Pair[]{
 const quarter:Pair[]=[]
 const line=(a:Pair,b:Pair,n:number,bend:(t:number)=>Pair)=>{for(let i=0;i<n;i++){const t=i/n,[u,v]=bend(t);quarter.push([a[0]+(b[0]-a[0])*t+u,a[1]+(b[1]-a[1])*t+v])}}
 const round=(a:Pair,b:Pair,c:Pair,n:number)=>{for(let i=0;i<n;i++){const t=i/n,s=1-t;quarter.push([s*s*a[0]+2*s*t*b[0]+t*t*c[0],s*s*a[1]+2*s*t*b[1]+t*t*c[1]])}}
 const top:Pair=[cx,hy-bow],side:Pair=[hx-bow,cy],d=hypot(side[0]-top[0],side[1]-top[1]),k=min(.45,r/d)
 const along=(t:number):Pair=>[top[0]+(side[0]-top[0])*t,top[1]+(side[1]-top[1])*t]
 const before:Pair=[cx-r,hy-bow*((cx-r)/cx)**2],after:Pair=[hx-bow*((cy-r)/cy)**2,cy-r]
 line([0,hy],[cx-r,hy],10,t=>[0,-bow*(t*(cx-r)/cx)**2])
 round(before,top,along(k),8)
 line(along(k),along(1-k),4,()=>[0,0])
 round(along(1-k),side,after,8)
 line([hx,cy-r],[hx,0],10,t=>[-bow*((1-t)*(cy-r)/cy)**2,0])
 const right=[...quarter,...[...quarter.slice(1),[hx,0] as Pair].reverse().map(([x,y]):Pair=>[x,-y])]
 return [...right,...right.map(([x,y]):Pair=>[-x,-y])]
}
const shapeOf=(points:Pair[])=>new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
const loops=(frames:[Frame,number][])=>{
 const rings=frames.map(([frame,z])=>outline(frame).map(([x,y]):Point=>[x,y,z])),n=rings[0].length
 const g=grid(n,rings.length-1,(u,v)=>rings[Math.round(v*(rings.length-1))][Math.round((1-u)*n)%n])
 // Weld seam normals at u=0 / u=1 (12 o'clock) so the mirror-polished chrome bezel has no vertical crease.
 const nm=g.attributes.normal
 for(let j=0;j<rings.length;j++){
  const a=j*(n+1),b=a+n,x=nm.getX(a)+nm.getX(b),y=nm.getY(a)+nm.getY(b),z=nm.getZ(a)+nm.getZ(b),l=hypot(x,y,z)||1
  nm.setXYZ(a,x/l,y/l,z/l);nm.setXYZ(b,x/l,y/l,z/l)
 }
 return g
}
const loft=(parent:T.Object3D,material:T.Material,...frames:[Frame,number][])=>put(parent,loops(frames),material)
const inset=(f:Frame,d:number):Frame=>({...f,hx:f.hx-d,hy:f.hy-d,cx:f.cx-d*.6,cy:f.cy-d*.6})

/* ---------- Face ---------- */

const TOP=8.2,RIM=7.75,FACE=7.05,LCD=6.45
const OPENING:Frame={hx:14.08,hy:12.15,cx:10.65,cy:7.85,r:1.5}
const GLASS:Frame={...OPENING,hx:13.83,hy:11.9,cx:10.5,cy:7.75}
const WINDOW:Pair=[9.75,5.0],WINDOW_Y=-.55

const WHITE='#eef2f7',GOLD='#cfb060',RED='#a61a2a',TEAL='#145c84'

const CASIO:Letter[]=[['C',-9.05,-7.68],['A',-7.65,-6.22],['S',-6.18,-5.05],['I',-4.95,-4.65],['O',-4.45,-3.2]]
const ALARM_CHRONO:Letter[]=[
 ['A',-1.38,-.71],['L',-.45,0],['A',.19,.86],['R',1.12,1.72],['M',1.98,2.8],
 ['C',3.51,4.11],['H',4.37,5.01],['R',5.27,5.87],['O',6.13,6.77],['N',7.03,7.7],['O',7.96,8.6]
]
const LIGHT_LAP:Letter[]=[
 ['L',-9.42,-9.08],['I',-8.9,-8.82],['G',-8.64,-8.22],['H',-8.02,-7.6],['T',-7.42,-7.03],['/',-6.84,-6.54],
 ['L',-6.32,-5.96],['A',-5.8,-5.38],['P',-5.2,-4.79],
 ['R',-4.15,-3.74],['E',-3.55,-3.21],['S',-3.03,-2.65],['E',-2.47,-2.1],['T',-1.95,-1.57]
]
const MODE_L:Letter[]=[['M',-9.42,-8.86],['O',-8.64,-8.22],['D',-8.0,-7.59],['E',-7.4,-7.07]]
const START_STOP:Letter[]=[
 ['S',-.56,-.19],['T',0,.37],['A',.56,1.01],['R',1.2,1.61],['T',1.76,2.17],
 ['S',2.77,3.14],['T',3.29,3.7],['O',3.89,4.3],['P',4.52,4.9],['/',5.12,5.42],
 ['1',5.64,5.87],['2',6.09,6.47],['2',7.14,7.51],['4',7.7,8.15],['H',8.34,8.75]
]
const WATER_RESIST:Letter[]=[
 ['W',-9.31,-8.26],['A',-8.04,-7.24],['T',-7.05,-6.28],['E',-6.06,-5.32],['R',-5.05,-4.22],
 ['R',-3.25,-2.47],['E',-2.17,-1.46],['S',-1.2,-.41],['I',-.15,.02],['S',.26,1.05],['T',1.25,2.02]
]

const SHEET:Pair=[28.8,24.6]
let faceMaterial:T.MeshStandardMaterial|undefined
function face(){
 return faceMaterial??=sharedStd({roughness:.92,envMapIntensity:.04,map:canvasTex(2304,1968,c=>{
  c.fillStyle='#060708';c.fillRect(0,0,2304,1968)
  c.translate(1152,984);c.scale(80,80)
  const trace=(frame:Frame,width:number,color:string)=>{
   c.beginPath()
   for(const [x,y] of outline(frame))c.lineTo(x,-y)
   c.closePath();c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  // Outer white hairline, teal octagonal frame, inner white hairline.
  trace({hx:13.33,hy:11.2,cx:10.3,cy:7.5,r:1.45,bow:.14},.09,WHITE)
  trace({hx:12.73,hy:10.56,cx:9.9,cy:7.18,r:1.3,bow:.14},.55,TEAL)
  trace({hx:12.17,hy:10.02,cx:9.55,cy:6.9,r:1.15,bow:.14},.09,WHITE)
  // Thin white divider lines above and below the LCD.
  c.strokeStyle=WHITE;c.lineWidth=.09
  c.beginPath();c.moveTo(-11.1,-7.78);c.lineTo(11.1,-7.78);c.stroke()
  c.beginPath();c.moveTo(-11.0,7.02);c.lineTo(11.0,7.02);c.stroke()
  // Rounded white frame around the LCD aperture.
  c.beginPath();c.roundRect(-10.15,-4.85,20.3,10.7,1.35);c.stroke()
  // Red dashes for the button labels.
  c.fillStyle=RED
  c.fillRect(-10.6,-6.82,.95,.32)
  c.fillRect(-10.6,-5.78,.95,.32)
  c.fillRect(8.9,-5.78,.95,.32)
  // Teal pill behind WATER RESIST.
  c.fillStyle=TEAL
  c.beginPath();c.roundRect(-10.15,7.88,12.6,1.62,.25);c.fill()
  // Red beveled octagon frame for WR.
  c.strokeStyle=RED;c.lineWidth=.15;c.lineJoin='round'
  c.stroke(new Path2D('M4.23 7.95H8.83L9.43 8.4V9.05L8.83 9.5H4.23L3.63 9.05V8.4Z'))
  // Top row print.
  c.strokeStyle=WHITE
  squareType(c,CASIO,[9.36,8.28],[.25,.21])
  c.strokeStyle=GOLD
  squareType(c,ALARM_CHRONO,[9.34,8.36],[.13,.115])
  // Middle row print.
  c.strokeStyle=WHITE
  squareType(c,LIGHT_LAP,[6.92,6.38],.075)
  c.fillStyle=WHITE;c.beginPath();c.arc(-4.48,-6.65,.075,0,tau);c.fill()
  squareType(c,MODE_L,[5.90,5.36],.075)
  squareType(c,START_STOP,[5.90,5.36],.075)
  c.fillStyle=WHITE
  c.beginPath();c.arc(2.43,-5.63,.07,0,tau);c.fill()
  c.beginPath();c.arc(6.78,-5.64,.07,0,tau);c.fill()
  // Lithium in crisp regular gold sans.
  c.fillStyle=GOLD;c.font='400 1.02px Arial,Helvetica,sans-serif';c.textAlign='left';c.textBaseline='alphabetic'
  c.save();c.translate(4.35,-6.32);c.scale(1.04,1);c.fillText('Lithium',0,0);c.restore()
  // Bottom row print: taller, sleeker WATER RESIST inside teal pill and crisp medium-stroke WR.
  c.strokeStyle=GOLD
  squareType(c,WATER_RESIST,[-8.26,-9.12],[.14,.12])
  c.strokeStyle=RED
  squareType(c,[['W',4.56,6.36]],[-8.24,-9.22],[.24,.20])
  squareType(c,[['R',6.68,8.38]],[-8.24,-9.22],[.23,.19],.28)
 })})
}

function buildFace(root:T.Object3D){
 const [w,h]=WINDOW,plate=shapeOf(outline(OPENING)),hole=new T.Path(),r=1.0
 hole.absarc(w-r,WINDOW_Y+h-r,r,0,pi/2);hole.absarc(-w+r,WINDOW_Y+h-r,r,pi/2,pi)
 hole.absarc(-w+r,WINDOW_Y-h+r,r,pi,1.5*pi);hole.absarc(w-r,WINDOW_Y-h+r,r,1.5*pi,tau)
 plate.holes.push(hole)
 const g=new T.ShapeGeometry(plate,16),{uv,position}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/SHEET[0]+.5,position.getY(i)/SHEET[1]+.5)
 put(root,g,face(),0,0,FACE)
 const edge=hole.getPoints(16)
 put(root,grid(edge.length,1,(u,v)=>{const p=edge[Math.round(u*edge.length)%edge.length];return [p.x,p.y,v?LCD-.05:FACE]}),black)
 put(root,new T.PlaneGeometry(2*w+.4,2*h+.4),lcdPanel,0,WINDOW_Y,LCD)

 const slant=.045
 buildScreen(root,LCD+.05,[
  {name:'hours',at:[-9.25,-4.45],width:2.32,height:4.58,stroke:.62,gap:.09,slant,places:[3.22],text:SAYS.hours},
  {name:'minutes',at:[-1.85,-4.45],width:2.32,height:4.58,stroke:.62,gap:.09,slant,places:[3.22],text:SAYS.minutes},
  {name:'seconds',at:[4.55,-4.42],width:1.78,height:3.5,stroke:.48,gap:.08,slant,places:[2.42],text:SAYS.seconds},
  {name:'weekday',at:[-3.45,1.35],width:1.38,height:1.95,stroke:.3,gap:.08,slant,places:[2.08],text:SAYS.weekday},
  {name:'date',at:[4.85,1.35],width:1.38,height:1.95,stroke:.34,gap:.08,slant,places:[1.9],text:SAYS.date}
 ],[
  {name:'colon',dots:[[-2.75,-1.1,.3],[-2.84,-3.15,.3]],on:()=>true},
  {name:'pm',pen:.15,lines:[
   [[-8.7,1.1],[-8.7,1.82],[-8.32,1.82],[-8.16,1.72],[-8.12,1.59],[-8.16,1.46],[-8.32,1.36],[-8.7,1.36]],
   [[-7.75,1.1],[-7.75,1.82],[-7.42,1.22],[-7.1,1.82],[-7.1,1.1]]
  ],on:isPm},
  // Chime bars and alarm bell icons top-left of the LCD.
  {name:'chime',pen:.17,lines:[
   [[-8.75,2.45],[-8.75,3.1]],[[-8.4,2.4],[-8.35,2.78],[-8.4,3.15]],[[-8.05,2.38],[-7.98,2.78],[-8.05,3.18]],
   [[-7.7,2.35],[-7.62,2.78],[-7.7,3.2]],[[-7.35,2.32],[-7.25,2.78],[-7.35,3.22]]
  ],on:()=>true},
  {name:'bell',pen:.16,lines:[
   [[-6.0,2.35],[-5.85,3.1],[-5.55,3.25],[-5.25,3.1],[-5.1,2.35],[-6.0,2.35]],
   [[-5.55,3.25],[-5.55,3.4]],[[-5.68,2.15],[-5.42,2.15]]
  ],on:()=>true}
 ])

 loft(root,MAT.crystal,[GLASS,FACE+.1],[GLASS,TOP-.22],[inset(GLASS,.08),TOP-.07],[inset(GLASS,.24),TOP]).renderOrder=1
 const flatTop=outline(inset(GLASS,.24)),n=flatTop.length
 put(root,grid(n,1,(u,v)=>{const [x,y]=flatTop[Math.round((1-u)*n)%n];return v?[0,0,TOP]:[x,y,TOP]}),MAT.crystal).renderOrder=1
}

/* ---------- Case ---------- */

const END=18.4,HOOD=14.4,BLOCK=13.8,STRAP=18.0
const wide=(y:number)=>{
 const t=abs(y),points:Pair[]=[[0,16.4],[6.8,16.4],[8.5,15.55],[14.4,12.6],[18.4,11.1]]
 const i=max(1,points.findIndex(([v])=>v>=t-1e-6)),[[a,p],[b,q]]=[points[i-1],points[i]]
 return p+(q-p)*(t-a)/(b-a)
}
const upper=(y:number)=>abs(y)<HOOD?6.5:6.5-(abs(y)-HOOD)/(END-HOOD)*2.1
const lower=(y:number)=>{
 const t=abs(y)
 if(t<BLOCK)return 1.7
 if(t<15.5)return 1.7-.95*(t-BLOCK)/(15.5-BLOCK)
 return t<17.5?.75-.08*sin((t-15.5)/2*pi):.75+1.6*((t-17.5)/(END-17.5))**2
}
const rows=(from:number,to:number,step=.35)=>{
 const n=ceil((to-from)/step),corners=[6.8,8.5,BLOCK,HOOD,15.5,17.5].flatMap(v=>[v,-v]).filter(v=>v>from&&v<to)
 return [...new Set([...Array.from({length:n+1},(_,i)=>from+(to-from)*i/n),...corners])].sort((a,b)=>a-b)
}
const sheet=(parent:T.Object3D,lines:Point[][],out:Point)=>
 put(parent,facing(grid(lines[0].length-1,lines.length-1,(u,v)=>lines[Math.round(v*(lines.length-1))][Math.round(u*(lines[0].length-1))]),out),chrome)

function flat(parent:T.Object3D,faces:Point[][],out:Point){
 const g=new T.BufferGeometry(),p:number[]=[],a=new T.Vector3(),b=new T.Vector3(),o=new T.Vector3(...out)
 for(const f of faces)for(let i=2;i<f.length;i++){
  const [u,v,w]=[f[0],f[i-1],f[i]]
  a.set(...v).sub(b.set(...u));b.set(...w).sub(new T.Vector3(...u))
  p.push(...a.cross(b).dot(o)>=0?[...u,...v,...w]:[...u,...w,...v])
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.computeVertexNormals()
 return put(parent,g,chrome)
}

function buildCase(root:T.Object3D){
 const all=rows(-END,END)
 const flank=(y:number):Pair[]=>{
  const w=wide(y),lo=lower(y),hi=upper(y),inward=abs(y)>=HOOD-.6?w-.32:w-1.3
  return [[w-.8,lo],[w-.3,lo],[w-.08,lo+.1],[w,lo+.3],[w,(lo+hi)/2],[w,hi-.3],[w-.08,hi-.1],[w-.3,hi],[inward,hi]]
 }
 for(const s of [-1,1]){
  sheet(root,all.map(y=>flank(y).map(([x,z]):Point=>[s*x,y,z])),[s,0,0])
  for(const e of [-1,1]){
   if(s>0){
    const deck=rows(HOOD-.6,END),lay=(z:(y:number)=>number,up:number,mat=chrome)=>put(root,facing(grid(8,deck.length-1,(u,v)=>{const y=deck[Math.round(v*(deck.length-1))];return [(u*2-1)*(wide(y)-.3),e*y,z(y)]}),[0,0,up]),mat)
    lay(upper,1,hoodSatin)
    const under=(y:number)=>upper(y)-1.05
    sheet(root,rows(BLOCK,END).map(y=>[-1,1].map((k):Point=>[k*STRAP/2,e*y,under(y)])),[0,0,-1])
    sheet(root,[-1,1].map(k=>[[k*STRAP/2,e*END,upper(END)],[k*STRAP/2,e*END,under(END)]] as Point[]),[0,e,0])
    sheet(root,[-1,1].map(k=>[[k*STRAP/2,e*BLOCK,1.7],[k*STRAP/2,e*BLOCK,5.9]] as Point[]),[0,e,0])
   }
   const ear=rows(BLOCK,END)
   sheet(root,ear.map(y=>[lower(y),upper(y)-.9].map((z):Point=>[s*STRAP/2,e*y,z])),[-s,0,0])
   sheet(root,ear.map(y=>[STRAP/2,wide(y)-.3].map((x):Point=>[s*x,e*y,lower(y)])),[0,0,-1])
   flat(root,[([[STRAP/2,lower(END)],...flank(END),[STRAP/2,upper(END)]] as Pair[]).map(([x,z]):Point=>[s*x,e*END,z])],[0,e,0])
  }
 }
 put(root,new T.ShapeGeometry(shapeOf(outline({hx:16.0,hy:BLOCK+.1,cx:12.4,cy:8.2,r:.4}))).rotateX(pi).translate(0,0,1.7),chrome)

 // Stepped chrome octagonal bezel.
 const foot:Frame={hx:15.5,hy:14.3,cx:11.95,cy:8.5,r:1.0,bow:.1},rim:Frame={hx:14.95,hy:13.0,cx:11.35,cy:8.25,r:1.2,bow:.12}
 loft(root,chrome,[foot,6.25],[foot,6.65],[inset(foot,.08),6.8],[inset(foot,.25),6.95],[{...rim,hx:rim.hx+.15,hy:rim.hy+.2},RIM-.12],[rim,RIM-.03],[inset(rim,.16),RIM],[{...OPENING,hx:OPENING.hx+.1,hy:OPENING.hy+.1},RIM],[OPENING,RIM-.08],[OPENING,FACE-.1])

 // Subtle side bosses for the three pushers.
 for(const [s,from,to] of [[-1,2.0,6.1],[-1,-6.1,-2.0],[1,-6.1,-2.0]] as const){
  const at=(d:number,z:number,cut:number):Point[]=>[[15.8,from-d],[16.3,from-d],[16.65+d*.4-cut*.2,from+.6-d*.3],[16.65+d*.4-cut*.2,to-.6+d*.3],[16.3,to+d],[15.8,to+d]].map(([x,y])=>[s*x,y,z])
  const layers=[at(-.25,2.2,.6),at(0,2.5,0),at(0,5.8,0),at(-.3,6.3,.8)]
  const faces=layers.slice(1).flatMap((ring,j)=>ring.slice(1).map((_,i)=>[layers[j][i],layers[j][i+1],ring[i+1],ring[i]]))
  for(const f of faces){const [x,y]=[0,1].map(k=>(f[0][k]+f[1][k])/2);flat(root,[f],[(x-s*14)*.6,y-(from+to)/2,0])}
  flat(root,[layers.at(-1)!],[0,0,1]);flat(root,[layers[0]],[0,0,-1])
 }

 const buttons=groupAt(root);buttons.name='buttons'
 for(const [s,y] of [[-1,4.05],[-1,-4.15],[1,-4.15]]){
  const button=groupAt(buttons,s*16.45,y,4.35)
  button.rotation.y=s*pi/2
  put(button,polar([[1.25,0],[1.25,.55],[1.18,.62],[1.06,.65],[1.06,.75],[1.18,.8],[1.22,.88],[1.22,1.35],[1.12,1.45],[0,1.48]]),chrome)
  put(button,new T.RingGeometry(1.24,1.48,48),MAT.darkVoid,0,0,.38)
 }
}

/* ---------- Back ---------- */

let backMaterial:T.Material|undefined
const backText=()=>backMaterial??=engraving(15,11,c=>{
 const line=(text:string,x:number,y:number,width:number,size:number,weight=500)=>{
  c.font=`${weight} ${size}px "Arial Narrow",Arial,sans-serif`
  c.save();c.translate(x,-y);c.scale(width/c.measureText(text).width,1);c.fillText(text,0,0);c.restore()
 }
 c.textAlign='center';c.textBaseline='middle'
 c.save();c.lineWidth=.16
 squareType(c,[['C',-2.9,-1.65],['A',-1.6,-.3],['S',-.2,.9],['I',1.05,1.25],['O',1.42,2.7]],[4.4,3.4],.16);c.restore()
 line('593',-2.8,2.05,2.4,1.25);c.lineWidth=.1;c.strokeRect(-4.3,-2.75,3.0,1.4)
 line('A158W',1.8,2.05,4.8,1.25)
 line('STAINLESS STEEL BACK',0,.35,12.8,1.1)
 line('WATER RESISTANT',0,-1.1,9.8,1.1)
 line('MADE IN CHINA',0,-2.55,7.4,.9)
 line('DH',0,-3.85,1.5,.95)
})

function buildBack(root:T.Object3D){
 const plate:Frame={hx:14.7,hy:13.5,cx:9.5,cy:6.7,r:.5,bow:0}
 loft(root,satin,[inset(plate,.1),.92],[plate,1.02],[plate,1.75])
 const back=groupAt(root);back.rotation.y=pi
 const ring=shapeOf(outline(inset(plate,.1)));ring.holes.push(new T.Path().absarc(0,0,12.2,0,tau))
 put(back,new T.ShapeGeometry(ring,96),satin,0,0,-.92)
 put(back,polar([[12.2,-.92],[12.1,-1.0],[11.95,-1.02],[11.85,-.94],[11.7,-.78],[11.45,-.42],[11.25,-.14],[11.0,-.04],[10.7,0],[0,0]]),satin)
 put(back,new T.PlaneGeometry(15,11),backText(),0,0,.012).rotation.z=pi
 for(const x of [-8.8,8.8])for(const y of [-12.1,12.1]){
  const screw=groupAt(back,x,y,-.92)
  put(screw,polar([[.88,0],[.88,.12],[.8,.19],[0,.22]]),chrome)
  for(const turn of [.3,.3+pi/2])put(screw,new T.PlaneGeometry(1.1,.22).rotateZ(turn+x),MAT.darkVoid,0,0,.23)
 }
}

/* ---------- Bracelet ---------- */

let stamp:T.Material|undefined
/** Casio's thin stamped stainless steel adjustable sliding clasp. */
const clasp:ClaspStyle={half:14.8,build(space){
 const w=space.width/2+.4,{top}=space,low=space.low+.35,end=15.0
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-w,w],s:[-end,end],top:top+.55,low,face:satin,edge:satin,bevel:.25})
 stamp??=engraving(9.5,2.5,c=>squareType(c,[['C',-4.1,-2.45],['A',-2.3,-.65],['S',-.45,1.05],['I',1.35,1.7],['O',2.05,3.85]],[.75,-.75],[.26,.22]))
 cover.decal(stamp,9.5,2.5,9.5,top+.55)
 // Small locking flap at the 12 o'clock end of the clasp.
 cover.tile({x:[-w+.7,w-.7],s:[-end+1.2,-end+7.2],top:top+.8,low:top+.5,face:satin,edge:chrome,bevel:.12})
 cover.done()
 fold(space,[end*.4,1.1],[-end*.88,.8],[end*.88,.45])
}}

const WIDTH=21.0,START=END+.15,REACH=19.2
function bracelet(band:T.Object3D,a:number,b:number){
 const thick=2.1,side=.21
 const path=new BandPath(wristCurve(a,b,START,upper(END)-.2-thick/2,thick/2+.25))
 const outer={width:WIDTH*side,face:satin,edge:chrome,side:satin,bevel:.12,loose:true}
 buildBracelet(band,{
  path,pitch:7.8,thick,arch:.24,roll:.85,taper:15.4/WIDTH,taperLength:42,
  columns:[
   {...outer,x:-WIDTH*(1-side)/2},
   {x:0,width:WIDTH*(1-2*side),face:satin,edge:chrome,phase:.3,lift:.04,bevel:.12},
   {...outer,x:WIDTH*(1-side)/2}
  ],
  endLink:{from:REACH-.4,top:y=>upper(min(END,y))-.1-1.0*max(0,REACH-.08-y),bend:REACH,thick:1.95},
  clasp
 })
}

function buildEnds(root:T.Object3D){
 for(const s of [0,pi]){
  const g=new T.BoxGeometry(17.7,1,1,1,1,1).toNonIndexed(),p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const above=p.getZ(i)>0,y=p.getY(i)>0?above?REACH:END:above?BLOCK+.2:BLOCK-.1
   p.setXYZ(i,p.getX(i),y,above?upper(min(END,y))-.08:1.65)
  }
  g.computeVertexNormals()
  const end=groupAt(root,0,0,0,s);end.name='band-end'
  put(end,g,satin)
 }
}

function a158w(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildFace(root)
 buildBack(root)
 fitBand(root,a,b,(band,a,b)=>{bracelet(band,a,b);buildEnds(band)})
 return root
}

export const models:Models={
 'casio-a158w':a158w
}
