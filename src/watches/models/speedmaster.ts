import * as T from 'three'
import {moonwatch} from '../bracelet-styles.ts'
import {printWide} from '../bezel-type.ts'
import {buildLugs,traced} from '../case.ts'
import {inscription} from '../dial-print.ts'
import {SCRIPT,tachymeter} from '../print/moonwatch-print.ts'
import {box,coin,flutes,grid,groupAt,handAt,polar,put,slab,smooth,tau} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {omega} from '../brands/omega.ts'
import {fitBand} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI:pi}=Math

// The same letter as an outline, for the emblem on the clasp.
export const emblem=(w:number)=>{
 const k=w/100,at=(...v:number[])=>v.map((n,i)=>i%2?(44-n)*k:(n-50)*k),s=new T.Shape()
 const go=(...to:number[][])=>{for(const [x,y] of to.map(p=>at(...p)))s.lineTo(x,y)}
 const curve=(...v:number[])=>{const [a,b,c,d,e,f]=at(...v);s.bezierCurveTo(a,b,c,d,e,f)}
 const [x,y]=at(0,70);s.moveTo(x,y)
 go([10,70],[10,77],[29,77]);curve(-16,54,2,0,50,0);curve(98,0,116,54,71,77)
 go([90,77],[90,70],[100,70],[96,88],[58,88],[58,74]);curve(93,53,82,10,50,10);curve(18,10,7,53,42,74)
 go([42,88],[4,88])
 return s
}
const logo=canvasTex(256,256,c=>{
 c.fillStyle='#44474b'
 omega(c,128,128,158)
})
const crownMark=new T.MeshBasicMaterial({map:logo,transparent:true})
crownMark.userData.shared=true
export const whiteLacquer=sharedStd({color:0xf4f6f8,roughness:.36,metalness:.06,envMapIntensity:.45})

// Dial of the 3861 Moonwatch, measured on Omega's picture at 26.9 px/mm.
const DIAL=16.2,STEP=12.45,subR=4.57
export const registers=[[-6.85,0,-pi/3],[6.85,0,0],[0,-6.85,0]] as const
/** What an edition of the Moonwatch changes about the dial. */
export interface Face {ground:[string,string];register:string;/** Track and lines of text. */ink:string;/** Print in the registers. */light:string;/** Drawn in place of the seconds scale at 9 o'clock. */patch?:(c:CanvasRenderingContext2D)=>void;/** The emblem is a part of its own. */applied?:boolean;/** The connected script, as centre lines in mm with Y down. */script?:Pair[][]}
export const face=({ground:[inner,outer],register,ink,light,patch,applied,script}:Face)=>canvasTex(2048,2048,c=>{
 c.translate(1024,1024);c.scale(1024/DIAL,1024/DIAL)
 const ground=c.createRadialGradient(-3,-4,0,0,0,DIAL)
 ground.addColorStop(0,inner);ground.addColorStop(1,outer)
 c.fillStyle=ground;c.fillRect(-DIAL,-DIAL,DIAL*2,DIAL*2)

 // Three divisions to a second, as the movement beats.
 c.fillStyle=ink
 for(let i=0;i<180;i++){
  if(i%15===0){if(!applied)c.fillRect(-.09,-15,.18,.55)}
  else if(i%3===0)c.fillRect(-.036,-14.95,.072,2.37)
  else c.fillRect(-.035,-14.95,.07,.54)
  c.rotate(tau/180)
 }

 // Labels: text and place. Lines beside a label are cut short.
 const subs:[number,number,number,[string,number,number][]][]=[
  [-6.85,0,12,[['60',0,-2.83],['20',1.99,1.24],['40',-1.99,1.24]]],
  [6.85,0,30,[['30',0,-2.6],['10',2,1.14],['20',-1.75,1.14]]],
  [0,6.85,12,[['12',0,-2.83],['3',2.86,0],['6',0,2.93],['9',-2.88,0]]]
 ]
 for(const [x,y,ticks,labels] of subs){
  c.save();c.translate(x,y)
  c.fillStyle=register;c.beginPath();c.arc(0,0,subR,0,tau);c.fill()
  c.strokeStyle='rgba(255,255,255,.085)';c.lineWidth=.035
  for(let r=.75;r<subR-.1;r+=.125){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
  c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=.09
  c.beginPath();c.arc(0,0,subR-.06,0,tau);c.stroke()
  if(patch&&x<0){patch(c);c.restore();continue}
  c.fillStyle=light
  for(let i=0;i<ticks;i++){
   const label=i%(ticks/labels.length)===0
   c.save();c.rotate(i*tau/ticks)
   if(label)c.fillRect(-.04,-4.34,.08,.42)
   else c.fillRect(-.035,-4.34,.07,ticks===12||i%5===0?1:.8)
   c.restore()
  }
  for(const [label,lx,ly] of labels){
   c.save();c.translate(lx,ly)
   printWide(c,label,label==='12'?26:40,label.length===1?.92:label[0]==='1'?1.38:1.99,.92)
   c.restore()
  }
  c.restore()
 }

 const line=(text:string,y:number,w:number,h:number,weight:number)=>{
  const stroke=h*weight/(100+weight)
  inscription(c,text,y,w-stroke,h-stroke,weight)
 }
 c.fillStyle=ink
 if(!applied)omega(c,0,-9.46,1.64)
 line('OMEGA',-7.77,6.13,1.17,15)
 c.strokeStyle=ink;c.lineJoin=c.lineCap='round'
 if(script){
  c.lineWidth=.095
  for(const points of script){c.beginPath();for(const [x,y] of smooth(points))c.lineTo(x,y);c.stroke()}
 }else{
  // One stroke in a field 300 wide.
  c.save();c.translate(-4.02,-6.87);c.transform(.0284,0,-.0085,.0284,0,0)
  c.lineWidth=3.3;c.stroke(new Path2D(SCRIPT))
  c.restore()
 }
 line('PROFESSIONAL',-4.99,8.54,.6,16)
 for(const side of [-1,1]){c.save();c.rotate(-side*.085);line(side<0?'SWISS':'MADE',15.62,2.05,.46,14);c.restore()}
})
const dialFace=sharedStd({side:T.DoubleSide,map:face({ground:['#0e0f11','#060708'],register:'#07080a',ink:'#f6f8fa',light:'#f6f8fa'}),roughness:.84,metalness:.02,envMapIntensity:.16})

export const RIM=19.65
const insert=sharedStd({map:tachymeter(RIM,-.18,1,'#f8fafc'),roughness:.42,metalness:.04,envMapIntensity:.36})
// Thick domed Hesalite crystal wall refracts a bright translucent rim around the dial edge.
const hesaliteEdge=sharedStd({roughness:.28,metalness:.14,envMapIntensity:.75,map:canvasTex(512,64,c=>{
 const g=c.createLinearGradient(0,64,0,0)
 for(const [at,col] of [[0,'#2a2d33'],[.18,'#7f858f'],[.44,'#c5cbd3'],[.62,'#dde2e8'],[.76,'#a3aab5'],[.90,'#4f545d'],[1,'#181a1e']] as const)g.addColorStop(at,col)
 c.fillStyle=g;c.fillRect(0,0,512,64)
})})

const side=traced([[-2,20.85],[0,20.95],[2,20.85],[3.5,20.6],[5,20.25],[6.5,19.8],[8,19.27],[9.5,18.7],[11,18.13],[12.5,17.55],[14,16.9],[15.5,16.27],[17,15.65],[18.5,15.02],[20,14.37],[21.5,13.68],[23.75,12.45]])
// Where the brushed top of a lug meets the polished facet beside it.
const facet=traced([[-2,21.2],[0,21.2],[4,20.6],[6.5,19.9],[8,19.2],[11.4,16.87],[13.4,15.8],[16.7,14.2],[18.4,13.2],[20,12.05],[22.5,10.1],[24,8.9]])
export const outline=(points:Pair[]):Pair[]=>[...points,...[...points].reverse().filter(([x])=>x).map(([x,y]):Pair=>[-x,y])]

const halfL=23.75
/** Height of the top of a lug above the bottom of the case. */
export const lugTop=(y:number)=>{
 const t=Math.min(1,y/halfL)
 return 9.15-4.45*t*t-.45*t**12
}
const {steel,mintLume:lume}=MAT
/** Case with crown and pushers, bezel and wall of the crystal, without the caseback. */
export function housing(root:T.Object3D,insert:T.Material,wall:T.Material){
 put(root,polar([[19.75,8.75],[20.1,8.95],[19.95,9.35],[19.62,9.45]]),steel)

 // Lyre lugs. The brushed top narrows toward the tip while a polished facet
 // widens beside it. The right flank steps back for the crown and swells
 // beside it, with a shallow relief at each pusher.
 const {lerp,smoothstep}=T.MathUtils
 buildLugs(root,{
  inner:10,length:halfL,clip:19.55,edge:side,
  top:lugTop,bottom:y=>2.75-1.35*(y/halfL)**1.9,
  guard:{shoulder:3.35,width:y=>lerp(-.95,.9*(1-smoothstep(y,5,21)),smoothstep(y,3.3,3.5))-.5*Math.exp(-(((y-8.7)/1.7)**2))},
  fall:.2,face:MAT.steelSatin,flank:MAT.steelSatin,edgeFinish:steel,
  rake:1.5,lyre:{from:facet,slope:.42,finish:steel}
 })

 const crown=groupAt(root,19.6,0,5.75);crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.9,0],[2.9,.6]]),steel)
 const rib=(edge:number,z:number,rise:number)=>({valley:[edge-.32,z+rise] as Pair,ridge:[edge,z] as Pair})
 flutes(crown,24,[rib(3.05,.4,-.1),rib(3.33,.75,-.22),rib(3.33,3,.22),rib(3.05,3.4,.1)],steel)
 put(crown,polar([[2.9,3.1],[2.88,3.5],[2.7,3.66],[2.4,3.7],[2.3,3.86],[0,3.88]]),steel)
 put(crown,new T.PlaneGeometry(3.6,3.6),crownMark,0,0,3.9).castShadow=false

 // Pump pushers with wide plain caps. They lean out by 19 degrees.
 for(const sign of [1,-1]){
  const pusher=groupAt(root,19.3,sign*8.4,5.85)
  pusher.rotation.order='ZYX'
  pusher.rotation.z=sign*19*pi/180;pusher.rotation.y=pi/2
  put(pusher,polar([
   [.01,-2],[1.85,-2],[1.85,-.55],[1.72,-.42],[1.35,-.4],[1.35,0],
   [2.2,0],[2.32,.12],[2.35,.3],[2.33,2.6],[2.2,2.82],[1.95,2.9],[.01,3]
  ]),steel)
 }

 put(root,polar([[19.85,9.35],[20.02,9.6],[20.02,10.3],[19.98,10.95],[19.84,11.16],[RIM,11.18],[RIM-.02,11.12]]),steel)
 const bezelRing=new T.RingGeometry(17.16,RIM,192),{position,uv}=bezelRing.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/(RIM*2)+.5,position.getY(i)/(RIM*2)+.5)
 put(root,bezelRing,insert,0,0,11.14)
 put(root,polar([[16.36,10.95],[16.6,11.18],[16.95,11.20],[17.14,11.16],[17.16,11.10]]),wall)
 put(root,polar([[16.38,11.0],[16.35,10.72]]),MAT.pvd)
}
const dialZ=9.45
/** Stepped dial with three recessed registers, under a domed crystal. */
export function stepped(root:T.Object3D,dialFace:T.Material){
 const p=groupAt(root,0,0,dialZ)
 function printed(g:T.BufferGeometry,x=0,y=0){
  const {position,uv}=g.attributes
  for(let i=0;i<position.count;i++)
   uv.setXY(i,.5+(position.getX(i)+x)/(DIAL*2),.5+(position.getY(i)+y)/(DIAL*2))
  put(p,g,dialFace,x,y).receiveShadow=true
 }
 const dial=new T.Shape()
 dial.absarc(0,0,STEP,0,tau,false)
 for(const [x,y] of registers){
  const hole=new T.Path()
  hole.absarc(x,y,subR,0,tau,true)
  dial.holes.push(hole)
 }
 printed(new T.ShapeGeometry(dial,128))
 printed(polar([[STEP,0],[STEP+.12,-.13],[DIAL,-.13]]))
 put(p,polar([[16.05,-.13],[16.3,1.69]]),MAT.pvd)
 for(const [x,y] of registers)printed(polar([[0,-.22],[subR-.32,-.22],[subR-.16,-.18],[subR,0]]),x,y)
 // Domed crystal, which rises to the full thickness.
 put(p,grid(320,40,(u,v)=>{
  const t=u*tau,r=16.38*v
  return [sin(t)*r,cos(t)*r,13.58-dialZ-1.04*v*v-1.41*v**18]
 }),MAT.crystal).renderOrder=1
 return p
}

export function speedmaster(a:number,b:number){
 const root=new T.Group()
 put(root,polar([[.01,0],[13.2,0],[16.8,1.4],[19.3,2.6],[19.6,4.4],[19.6,8.2],[19.6,9.15],[.01,9.15]]),MAT.steelSatin)
 housing(root,insert,hesaliteEdge)
 const p=stepped(root,dialFace)
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  box(holder,lume,0,12.95,-.03,.65,2.72,.13,.05)
  if(!i)for(const x of [-.82,.82])coin(holder,lume,.33,.0,.07,x,11.87)
 }
 for(const [x,y,angle] of registers){
  const hand=x<0?handAt(p,'seconds',.24,angle,x,y):groupAt(p,x,y,.24,angle)
  slab(hand,outline([[.15,0],[.15,3.45],[0,3.97]]),whiteLacquer,.02,.1,.015)
  coin(p,whiteLacquer,.67,-.22,.6,x,y)
  coin(p,steel,.24,.38,.05,x,y)
  coin(p,MAT.darkVoid,.1,.43,.02,x,y)
 }

 // White hands with a narrow channel of lume and a bare point.
 for(const [name,z,angle,tip,half,lume1] of [['hour',.68,55.1,9.7,.45,8.5],['minute',1.12,-60,14.5,.38,13.3]] as const){
  const hand=handAt(p,name,z,angle*pi/180)
  slab(hand,outline([[half*.82,0],[half,tip-1.1],[0,tip]]),whiteLacquer,.02,.15,.02)
  box(hand,lume,0,(2.3+lume1)/2,.21,half*.9,lume1-2.3,.05,.01)
  coin(hand,whiteLacquer,1.4,0,.17)
 }
 const chrono=groupAt(p,0,0,1.58)
 slab(chrono,outline([[.17,0],[.42,-3.5],[0,-4.2]]),whiteLacquer,.02,.09,.015)
 slab(chrono,outline([[.13,0],[.1,8.35],[.63,9.05],[.08,11],[.045,14.6]]),whiteLacquer,.02,.09,.015)
 slab(chrono,[[-.42,9.12],[0,8.72],[.42,9.12],[0,10.55]],lume,.1,.035,.01)
 coin(p,whiteLacquer,.87,.44,1.29)
 coin(p,steel,.35,1.73,.06)
 coin(p,MAT.darkVoid,.1,1.79,.02)

 fitBand(root,a,b,(band,a,b)=>moonwatch(band,a,b,{top:y=>lugTop(y)-.35,startY:22.7,startZ:2.5,width:20,claspWidth:15,from:15},emblem(4.7)))
 return root
}

export const models:Models={
 'omega-speedmaster':speedmaster
}
