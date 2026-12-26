import * as T from 'three'
import {engraving} from '../clasp.ts'
import {SAYS,buildScreen,isPm,lcdPanel} from '../digital.ts'
import {facing,grid,groupAt,polar,put,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,once,sharedStd} from '../materials.ts'
import {squareType} from '../square-type.ts'
import type {Letter} from '../square-type.ts'
import {blackResin,buildStrap,slotShape} from '../strap.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,PI:pi,abs,min,max,hypot,ceil}=Math

const black=sharedStd({color:0x030304,roughness:.6,envMapIntensity:.12})
/** A part of the case, with the grain of the mold at one size everywhere. */
function mold(parent:T.Object3D,g:T.BufferGeometry){
 const {position:p}=g.attributes,uv=new Float32Array(p.count*2)
 for(let i=0;i<p.count;i++)uv.set([(p.getX(i)+p.getZ(i)*.7)/8,(p.getY(i)+p.getZ(i)*.7)/8],i*2)
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
 return put(parent,g,blackResin())
}

/* ---------- Outlines ---------- */

/** An octagon with slightly bowed sides: half its width and height, and where the cut corners end on each. */
interface Frame {hx:number;hy:number;cx:number;cy:number;r?:number;bow?:number}
/** Points clockwise from the middle of the top. Every frame has as many, so that they can be joined. */
function outline({hx,hy,cx,cy,r=1.2,bow=.18}:Frame):Pair[]{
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
 return grid(n,rings.length-1,(u,v)=>rings[Math.round(v*(rings.length-1))][Math.round((1-u)*n)%n])
}
const loft=(parent:T.Object3D,material:T.Material,...frames:[Frame,number][])=>put(parent,loops(frames),material)

/* ---------- Face ---------- */

// Heights above the wrist: the top of the crystal, the raised rim, the print under the crystal and the reflector of the screen.
const TOP=8.5,RIM=7.95,FACE=7.25,LCD=6.6
const OPENING:Frame={hx:14.1,hy:12.2,cx:10.7,cy:8.2,r:1.4}
const GLASS:Frame={...OPENING,hx:13.85,hy:11.95,cx:10.55,cy:8.1}
const WINDOW:Pair=[9.8,4.75],WINDOW_Y=-.6

const WHITE='#dfe6f2',GOLD='#c6a470',RED='#bd1730',BLUE='#0b7bd0'
// Edges of every letter, measured on a 2000 px photo at 23.25 px per mm.
const CASIO:Letter[]=[['C',-8.55,-7.1],['A',-7.13,-5.6],['S',-5.57,-4.28],['I',-4.1,-3.75],['O',-3.53,-2.1]]
const MODEL:Letter[]=[['F',2.02,2.98],['-',3.17,3.87],['9',4.12,5.2],['1',5.44,6.02],['W',6.4,8]]
const CHRONO:Letter[]=[
 ['A',-3.5,-2.8],['L',-2.65,-2.1],['A',-2.03,-1.32],['R',-1.18,-.51],['M',-.36,.56],['C',1.15,1.84],['H',1.99,2.67],['R',2.84,3.5],['O',3.64,4.32],
 ['N',4.5,5.18],['O',5.35,6.04],['G',6.2,6.88],['R',7.03,7.7],['A',7.81,8.55],['P',8.65,9.31],['H',9.45,10.13]
]
const LIGHT:Letter[]=[['L',-9.32,-8.82],['I',-8.76,-8.67],['G',-8.57,-7.93],['H',-7.84,-7.17],['T',-7.12,-6.53]]
const MODE:Letter[]=[['M',-9.15,-8.31],['O',-8.2,-7.54],['D',-7.44,-6.76],['E',-6.68,-6.18]]
const ALARM:Letter[]=[
 ['A',-2.93,-2.26],['L',-2.19,-1.72],['A',-1.65,-.99],['R',-.9,-.28],['M',-.19,.62],['O',1.42,2.08],['N',2.19,2.85],['O',3.45,4.11],
 ['F',4.25,4.75],['F',4.81,5.31],['/',5.47,5.87],['2',6.08,6.65],['4',6.72,7.35],['H',7.46,8.08],['R',8.19,8.78]
]
const WATER:Letter[]=[['W',-9.95,-8.45],['A',-8.52,-7.49],['T',-7.59,-6.68],['E',-6.52,-5.68],['R',-5.52,-4.59]]
const RESIST:Letter[]=[['R',4.24,5.13],['E',5.32,6.15],['S',6.29,7.26],['I',7.43,7.65],['S',7.83,8.78],['T',8.92,9.78]]

const SHEET:Pair=[28.4,24.4]
let faceMaterial:T.MeshStandardMaterial|undefined
function face(){
 return faceMaterial??=sharedStd({roughness:.95,envMapIntensity:0,map:canvasTex(2272,1952,c=>{
  c.fillStyle='#050506';c.fillRect(0,0,2272,1952)
  c.translate(1136,976);c.scale(80,80)
  const trace=(frame:Frame,width:number,color:string)=>{
   c.beginPath()
   for(const [x,y] of outline(frame))c.lineTo(x,-y)
   c.closePath();c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  trace({hx:13.15,hy:11.25,cx:10.35,cy:7.75,r:1.5},.6,BLUE)
  trace({hx:12.3,hy:10.36,cx:9.95,cy:7.35,r:1.1,bow:.16},.09,WHITE)
  c.strokeStyle=WHITE;c.lineWidth=.1
  c.beginPath();c.roundRect(-10.35,-4.75,20.7,10.65,1.6);c.stroke()
  // The camera stood a little to the side and below, which moves the raised face against the case.
  c.translate(.17,.45)
  const fill=(color:string,...points:Pair[])=>{
   c.fillStyle=color;c.beginPath()
   for(const [x,y] of points)c.lineTo(x,-y)
   c.closePath();c.fill()
  }
  fill(BLUE,[-11.45,7.62],[11.05,7.62],[11.25,7.28],[-11.65,7.28])
  fill(BLUE,[-11.4,-7.15],[-4.02,-7.15],[-4.02,-7.48],[-11.15,-7.48])
  fill(BLUE,[3.82,-7.15],[11.3,-7.15],[11.05,-7.48],[3.82,-7.48])
  fill(RED,[-10.83,6.02],[-9.7,6.27],[-9.7,5.77])
  fill(RED,[-10.82,-6.28],[-9.65,-6.03],[-9.65,-6.54])
  fill(RED,[10.45,-6.3],[9.28,-6.05],[9.28,-6.56])
  c.strokeStyle=BLUE;c.lineWidth=.21;c.lineJoin='round'
  c.stroke(new Path2D('M-3.25 7.1H3.1Q3.45 7.1 3.45 7.45V8.25Q3.45 8.5 3.28 8.68L2.62 9.33Q2.48 9.47 2.28 9.47H-2.43Q-2.63 9.47 -2.77 9.33L-3.42 8.68Q-3.6 8.5 -3.6 8.25V7.45Q-3.6 7.1 -3.25 7.1Z'))
  c.strokeStyle=WHITE
  squareType(c,CASIO,[9.82,8.64],[.29,.22])
  squareType(c,LIGHT,[6.36,5.76],.09)
  squareType(c,MODE,[-6,-6.6],.09)
  squareType(c,ALARM,[-6,-6.58],.09)
  c.fillStyle=WHITE;c.beginPath();c.arc(3.17,6.28,.09,0,tau);c.fill()
  squareType(c,WATER,[-7.79,-8.62],[.23,.17])
  squareType(c,RESIST,[-7.83,-8.67],[.23,.17])
  c.strokeStyle=GOLD
  squareType(c,MODEL,[9.72,8.7],[.4,.27],.14)
  squareType(c,CHRONO,[6.58,5.79],[.16,.14])
  c.strokeStyle=RED
  squareType(c,[['W',-2.42,-.12]],[-7.6,-8.89],[.42,.36])
  squareType(c,[['R',.28,2.22]],[-7.6,-8.89],[.38,.3],.3)
 })})
}

function buildFace(root:T.Object3D){
 const [w,h]=WINDOW,plate=shapeOf(outline(OPENING)),hole=new T.Path(),r=1.05
 hole.absarc(w-r,WINDOW_Y+h-r,r,0,pi/2);hole.absarc(-w+r,WINDOW_Y+h-r,r,pi/2,pi)
 hole.absarc(-w+r,WINDOW_Y-h+r,r,pi,1.5*pi);hole.absarc(w-r,WINDOW_Y-h+r,r,1.5*pi,tau)
 plate.holes.push(hole)
 const g=new T.ShapeGeometry(plate,16),{uv,position}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/SHEET[0]+.5,position.getY(i)/SHEET[1]+.5)
 put(root,g,face(),0,0,FACE)
 const edge=hole.getPoints(16)
 put(root,grid(edge.length,1,(u,v)=>{const p=edge[Math.round(u*edge.length)%edge.length];return [p.x,p.y,v?LCD-.05:FACE]}),black)
 put(root,new T.PlaneGeometry(2*w+.4,2*h+.4),lcdPanel,0,WINDOW_Y,LCD)

 // Places are the lower left corners of the segments, from the same photo.
 const x=.17,y=-.45,slant=.045
 buildScreen(root,LCD+.05,[
  {name:'hours',at:[-9.48+x,-4.24+y],width:2.33,height:4.58,stroke:.62,gap:.09,slant,places:[3.26],text:SAYS.hours},
  {name:'minutes',at:[-1.97+x,-4.24+y],width:2.33,height:4.58,stroke:.62,gap:.09,slant,places:[3.25],text:SAYS.minutes},
  {name:'seconds',at:[4.46+x,-4.22+y],width:1.78,height:3.48,stroke:.48,gap:.08,slant,places:[2.42],text:SAYS.seconds},
  {name:'weekday',at:[-3.38+x,1.47+y],width:1.47,height:2.13,stroke:.31,gap:.08,slant,places:[2.2],text:SAYS.weekday},
  {name:'date',at:[4.84+x,1.21+y],width:1.52,height:2.42,stroke:.38,gap:.08,slant,places:[2.1],text:SAYS.date}
 ],[
  {name:'colon',dots:[[-2.84+x,-.93+y,.3],[-2.93+x,-2.97+y,.3]],on:()=>true},
  // PM stands above the hour.
  {name:'pm',pen:.15,lines:[
   [[-8.2,.75],[-8.2,1.42],[-7.86,1.42],[-7.7,1.33],[-7.66,1.2],[-7.7,1.08],[-7.86,1],[-8.2,1]],
   [[-7.32,.75],[-7.32,1.42],[-7.02,.85],[-6.72,1.42],[-6.72,.75]]
  ],on:isPm}
 ])

 loft(root,MAT.crystal,[GLASS,FACE+.1],[GLASS,TOP-.25],[inset(GLASS,.08),TOP-.08],[inset(GLASS,.26),TOP]).renderOrder=1
 const flatTop=outline(inset(GLASS,.26)),n=flatTop.length
 put(root,grid(n,1,(u,v)=>{const [x,y]=flatTop[Math.round((1-u)*n)%n];return v?[0,0,TOP]:[x,y,TOP]}),MAT.crystal).renderOrder=1
}
const inset=(f:Frame,d:number):Frame=>({...f,hx:f.hx-d,hy:f.hy-d,cx:f.cx-d*.6,cy:f.cy-d*.6})

/* ---------- Case ---------- */

const END=19.1,HOOD=14.9,BLOCK=14.3,STRAP=18.2
/** Half the width of the case along Y, without the pads that carry the buttons. */
const wide=(y:number)=>{
 const t=abs(y),points:Pair[]=[[0,16.45],[8.2,16.35],[9.4,15.85],[14.9,12.85],[19.1,11.3]]
 const i=max(1,points.findIndex(([v])=>v>=t-1e-6)),[[a,p],[b,q]]=[points[i-1],points[i]]
 return p+(q-p)*(t-a)/(b-a)
}
/** Top of the case: level around the bezel, then falling to the strap. */
const upper=(y:number)=>abs(y)<HOOD?6.62:6.62-(abs(y)-HOOD)/(END-HOOD)*2.4
/** Underside: level around the back, with the ears that hold the strap reaching down. */
const lower=(y:number)=>{
 const t=abs(y)
 if(t<BLOCK)return 1.85
 if(t<15.9)return 1.85-1.1*(t-BLOCK)/(15.9-BLOCK)
 return t<18.1?.75-.1*sin((t-15.9)/2.2*pi):.75+1.7*((t-18.1)/(END-18.1))**2
}
const rows=(from:number,to:number,step=.35)=>{
 const n=ceil((to-from)/step),corners=[8.2,9.4,BLOCK,HOOD,15.9,18.1].flatMap(v=>[v,-v]).filter(v=>v>from&&v<to)
 return [...new Set([...Array.from({length:n+1},(_,i)=>from+(to-from)*i/n),...corners])].sort((a,b)=>a-b)
}
/** A sheet through lines of points, turned to face a direction. */
const sheet=(parent:T.Object3D,lines:Point[][],out:Point)=>
 mold(parent,facing(grid(lines[0].length-1,lines.length-1,(u,v)=>lines[Math.round(v*(lines.length-1))][Math.round(u*(lines[0].length-1))]),out))

function buildCase(root:T.Object3D){
 // Flanks, from the underside round to the top.
 const all=rows(-END,END)
 const flank=(y:number):Pair[]=>{
  const w=wide(y),lo=lower(y),hi=upper(y)
  return [[w-.9,lo],[w-.35,lo],[w-.1,lo+.1],[w,lo+.35],[w,(lo+hi)/2],[w,hi-.35],[w-.1,hi-.1],[w-.35,hi],[w-1.4,hi]]
 }
 for(const s of [-1,1]){
  sheet(root,all.map(y=>flank(y).map(([x,z]):Point=>[s*x,y,z])),[s,0,0])
  for(const e of [-1,1]){
   // The hood over the end of the strap, its edge, and the ears on both sides of it.
   if(s>0){
    const deck=rows(HOOD-.6,END),flat=(z:(y:number)=>number,up:number)=>sheet(root,deck.map(y=>Array.from({length:9},(_,i):Point=>[(i/4-1)*(wide(y)-.35),e*y,z(y)])),[0,0,up])
    flat(upper,1)
    const under=(y:number)=>upper(y)-1.15
    sheet(root,rows(BLOCK,END).map(y=>[-1,1].map((k):Point=>[k*STRAP/2,e*y,under(y)])),[0,0,-1])
    sheet(root,[-1,1].map(k=>[[k*STRAP/2,e*END,upper(END)],[k*STRAP/2,e*END,under(END)]] as Point[]),[0,e,0])
    sheet(root,[-1,1].map(k=>[[k*STRAP/2,e*BLOCK,1.8],[k*STRAP/2,e*BLOCK,6]] as Point[]),[0,e,0])
   }
   const ear=rows(BLOCK,END)
   sheet(root,ear.map(y=>[lower(y),upper(y)-1].map((z):Point=>[s*STRAP/2,e*y,z])),[-s,0,0])
   sheet(root,ear.map(y=>[STRAP/2,wide(y)-.35].map((x):Point=>[s*x,e*y,lower(y)])),[0,0,-1])
   flat(root,[([[STRAP/2,lower(END)],...flank(END),[STRAP/2,upper(END)]] as Pair[]).map(([x,z]):Point=>[s*x,e*END,z])],[0,e,0])
   // The pin of the strap ends in the ear.
   const y=17.55,hole=groupAt(root,s*(wide(y)+.015),e*y,2.55)
   hole.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(s*(END-HOOD),e*(wide(HOOD)-wide(END)),0).normalize())
   put(hole,new T.CircleGeometry(.5,24),MAT.darkVoid)
   put(hole,new T.CircleGeometry(.24,16),MAT.steelSatin,0,0,.02)
  }
 }
 mold(root,new T.ShapeGeometry(shapeOf(outline({hx:16.1,hy:BLOCK+.1,cx:12.6,cy:8.8,r:.4}))).rotateX(pi).translate(0,0,1.85))

 // The bezel: a step, a slope and a level rim around the crystal.
 const foot:Frame={hx:15.55,hy:14.75,cx:12.15,cy:9.05,r:.9,bow:.1},rim:Frame={hx:14.95,hy:13.2,cx:11.35,cy:8.75,r:1.1,bow:.12}
 mold(root,loops([[foot,6.4],[foot,6.75],[inset(foot,.06),6.87],[inset(foot,.2),6.95],[{...rim,hx:rim.hx+.12,hy:rim.hy+.2},RIM-.12],[rim,RIM-.03],[inset(rim,.18),RIM],[{...OPENING,hx:OPENING.hx+.1,hy:OPENING.hy+.1},RIM],[OPENING,RIM-.08],[OPENING,FACE-.1]]))

 // Pads that carry the buttons, two on each side.
 for(const s of [-1,1])for(const [from,to] of [[1.45,8.75],[-8.55,-1.05]]){
  const at=(d:number,z:number,cut:number):Point[]=>[[15.6,from-d],[16.35,from-d],[17.6+d*.9-cut*.4,from+.85-d*.5],[17.6+d*.9-cut*.4,to-.95+d*.5],[16.35,to+d],[15.6,to+d]].map(([x,y])=>[s*x,y,z])
  const layers=[at(-.35,2.1,1),at(-.08,2.25,0),at(0,2.5,0),at(0,5.9,0),at(-.1,6.25,.3),at(-.5,6.6,1.4)]
  const faces=layers.slice(1).flatMap((ring,j)=>ring.slice(1).map((_,i)=>[layers[j][i],layers[j][i+1],ring[i+1],ring[i]]))
  for(const face of faces){const [x,y]=[0,1].map(k=>(face[0][k]+face[1][k])/2);flat(root,[face],[(x-s*14)*.6,y-(from+to)/2,0])}
  flat(root,[layers.at(-1)!],[0,0,1]);flat(root,[layers[0]],[0,0,-1])
 }
 // Stainless buttons. Light and mode on the left, alarm on the right.
 const buttons=groupAt(root);buttons.name='buttons'
 for(const [s,y] of [[-1,4.6],[-1,-4.3],[1,-4.3]]){
  const button=groupAt(buttons,s*17.2,y,4.75)
  button.rotation.y=s*pi/2
  put(button,polar([[1.3,0],[1.3,.62],[1.24,.68],[1.12,.7],[1.12,.8],[1.2,.84],[1.26,.92],[1.26,1.4],[1.16,1.5],[0,1.52]]),MAT.steel)
  put(button,new T.RingGeometry(1.28,1.55,48),MAT.darkVoid,0,0,.42)
 }
}
/** Flat faces, each turned toward a direction. */
function flat(parent:T.Object3D,faces:Point[][],out:Point){
 const g=new T.BufferGeometry(),p:number[]=[],a=new T.Vector3(),b=new T.Vector3(),o=new T.Vector3(...out)
 for(const f of faces)for(let i=2;i<f.length;i++){
  const [u,v,w]=[f[0],f[i-1],f[i]]
  a.set(...v).sub(b.set(...u));b.set(...w).sub(new T.Vector3(...u))
  p.push(...a.cross(b).dot(o)>=0?[...u,...v,...w]:[...u,...w,...v])
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.computeVertexNormals()
 return mold(parent,g)
}

/* ---------- Back ---------- */

const backText=once(()=>engraving(16,12,c=>{
 const line=(text:string,x:number,y:number,width:number,size:number,weight=500)=>{
  c.font=`${weight} ${size}px "Arial Narrow",Arial,sans-serif`
  c.save();c.translate(x,-y);c.scale(width/c.measureText(text).width,1);c.fillText(text,0,0);c.restore()
 }
 c.textAlign='center';c.textBaseline='middle'
 c.save();c.lineWidth=.17
 squareType(c,[['C',-3.05,-1.75],['A',-1.7,-.35],['S',-.25,.95],['I',1.12,1.32],['O',1.5,2.85]],[4.7,3.65],.17);c.restore()
 line('593',-2.95,2.2,2.6,1.35);c.lineWidth=.1;c.strokeRect(-4.6,-2.95,3.3,1.55)
 line('F-91W',1.9,2.2,4.6,1.35)
 line('STAINLESS STEEL BACK',0,.4,13.6,1.2)
 line('WATER RESISTANT',0,-1.15,10.4,1.2)
 line('MADE IN THAILAND',0,-2.7,8.4,.95)
 line('ED',0,-4.15,1.4,1.05)
}))

function buildBack(root:T.Object3D){
 const plate:Frame={hx:15.15,hy:14.05,cx:9.9,cy:7.1,r:.5,bow:0},satin=MAT.steelSatin
 loft(root,satin,[inset(plate,.1),.98],[plate,1.08],[plate,1.9])
 // The plate is pressed outward in the middle.
 const back=groupAt(root);back.rotation.y=pi
 const ring=shapeOf(outline(inset(plate,.1)));ring.holes.push(new T.Path().absarc(0,0,12.95,0,tau))
 put(back,new T.ShapeGeometry(ring,96),satin,0,0,-.98)
 put(back,polar([[12.95,-.98],[12.85,-1.06],[12.7,-1.08],[12.6,-1],[12.45,-.85],[12.2,-.45],[12,-.16],[11.75,-.05],[11.4,0],[0,0]]),satin)
 put(back,new T.PlaneGeometry(16,12),backText(),0,0,.012)
 for(const x of [-9.2,9.2])for(const y of [-12.75,12.75]){
  const screw=groupAt(back,x,y,-.98)
  put(screw,polar([[.92,0],[.92,.12],[.84,.2],[0,.24]]),MAT.steel)
  for(const turn of [.3,.3+pi/2])put(screw,new T.PlaneGeometry(1.15,.24).rotateZ(turn+x),MAT.darkVoid,0,0,.25)
 }
}

/* ---------- Strap ---------- */

/** The buckle: a plate over the strap, with slim arms along its sides that reach back to the hinge. */
const frame=(inner:number)=>{
 const s=new T.Shape(),out=inner+1.15,far=10,near=5.1
 s.moveTo(inner,-5.6);s.lineTo(out-.3,-5.6);s.lineTo(out,-4);s.lineTo(out,far-.8);s.quadraticCurveTo(out,far,out-.8,far)
 s.lineTo(-out+.8,far);s.quadraticCurveTo(-out,far,-out,far-.8);s.lineTo(-out,-4);s.lineTo(-out+.3,-5.6);s.lineTo(-inner,-5.6)
 s.lineTo(-inner,near);s.lineTo(inner,near);s.closePath()
 return s
}
/** The buckle carries the name in raised outlines. */
const name=once(()=>engraving(13,2.4,c=>{
 c.strokeStyle='#000'
 squareType(c,[['C',-5.9,-3.4],['A',-3.2,-.7],['S',-.5,1.8],['I',2.15,2.65],['O',3,5.6]],[.95,-.95],.5)
 c.globalCompositeOperation='destination-out'
 squareType(c,[['C',-5.75,-3.55],['A',-3.02,-.88],['S',-.35,1.65],['I',2.3,2.5],['O',3.15,5.45]],[.8,-.8],.2)
},0x303033))
const HOLE=6.2,GROOVES=[7.3,12.6,18.2],WIDTHS:Pair[]=[[2.2,10.9],[7,10.5],[12.5,10.05],[18,9.6],[25,9.25],[40,9],[60,8.7],[80,8.5]]
function resinStrap(band:T.Object3D,a:number,b:number){
 const path=new BandPath(wristCurve(a,b,17.4,2.35,1.5)),{length}=path,thick=2.6
 // The first hole keeps clear of the grooves, so a small wrist uses one nearer to the case.
 const before=min(6,Math.floor((length+6.5-30)/HOLE)),panel=length+6.5-before*HOLE-5.6,{smoothstep}=T.MathUtils
 const half=(s:number)=>{
  if(s<1.85)return 8.95
  const i=WIDTHS.findIndex(([v])=>v>s),[[p,u],[q,v]]=i<0?[WIDTHS.at(-1)!,WIDTHS.at(-1)!]:[WIDTHS[max(0,i-1)],WIDTHS[i]]
  return q===p?v:u+(v-u)*T.MathUtils.clamp((s-p)/(q-p),0,1)
 }
 const relief=(x:number,s:number,twelve:boolean)=>{
  // Each groove is a line that widens in the middle, away from the case.
  for(const at of GROOVES){
   const wideness=.45+.75*(1-smoothstep(abs(x),4.7,5.2))
   if(s>at-.1&&s<at+wideness+.1)return -.55*smoothstep(s,at-.1,at+.1)*(1-smoothstep(s,at+wideness-.1,at+wideness+.1))
  }
  if(twelve||s<panel-1)return 0
  // A line around the holes.
  const corner=1,side=abs(x)-3.7,end=panel-s,d=side>-corner&&end>-corner?hypot(side+corner,end+corner)-corner:max(side,end)
  return -.28*(1-smoothstep(abs(d),.1,.32))
 }
 buildStrap(band,{
  path,width:18,buckleWidth:17,thick,material:blackResin(),tail:38,
  resin:{relief,half,steps:[1.85,...GROOVES.flatMap(at=>[at,at+.45,at+1.2]),panel]},
  holes:{pitch:HOLE,before,after:4,shape:()=>slotShape(3.7,2.2)},
  keepers:[{at:13,length:4,thick:1}],
  buckle:{metal:blackResin(),bow:()=>0,bar:4.6,depth:2.2,square:true,frame:{shape:frame,reach:6.3},mark:{material:name(),w:13,h:2.4}}
 })
}

function f91w(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildFace(root)
 buildBack(root)
 fitBand(root,a,b,resinStrap)
 return root
}

export const models:Models={
 'casio-f91w':f91w
}
