import * as T from 'three'
import {buildBracelet} from '../bracelet.ts'
import type {Column} from '../bracelet.ts'
import {moonwatch} from '../bracelet-styles.ts'
import {printWide} from '../bezel-type.ts'
import {buildLugs,traced} from '../case.ts'
import {engraving,fold} from '../clasp.ts'
import type {ClaspStyle} from '../clasp.ts'
import {inscription} from '../dial-print.ts'
import {SCRIPT,tachymeter} from '../print/moonwatch-print.ts'
import {box,coin,flutes,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,dialCanvas,once,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {omega} from '../brands/omega.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI:pi}=Math

// The same letter as an outline, for the emblem on the clasp.
const emblem=(w:number)=>{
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
const whiteLacquer=sharedStd({color:0xf4f6f8,roughness:.36,metalness:.06,envMapIntensity:.45})

// Dial of the Moonwatch: 3861 uses 180 divisions (1/3s) + stepped dial; 1861 uses 300 divisions (1/5s) + flat dial.
const DIAL=16.2,STEP=12.45,subR=4.57
const makeDialPrint=(ticksPerRev:180|300)=>canvasTex(2048,2048,c=>{
 c.translate(1024,1024);c.scale(1024/DIAL,1024/DIAL)
 const ground=c.createRadialGradient(-3,-4,0,0,0,DIAL)
 ground.addColorStop(0,'#0e0f11');ground.addColorStop(1,'#060708')
 c.fillStyle=ground;c.fillRect(-DIAL,-DIAL,DIAL*2,DIAL*2)

 c.fillStyle='#f6f8fa'
 const perMin=ticksPerRev/60
 for(let i=0;i<ticksPerRev;i++){
  if(i%(perMin*5)===0)c.fillRect(-.09,-15,.18,.55)
  else if(i%perMin===0)c.fillRect(-.036,-14.95,.072,2.37)
  else c.fillRect(-.032,-14.95,.064,.54)
  c.rotate(tau/ticksPerRev)
 }

 const print='#f6f8fa'
 // Labels: text and place. Lines beside a label are cut short.
 const subs:[number,number,number,[string,number,number][]][]=[
  [-6.85,0,12,[['60',0,-2.83],['20',1.99,1.24],['40',-1.99,1.24]]],
  [6.85,0,30,[['30',0,-2.6],['10',2,1.14],['20',-1.75,1.14]]],
  [0,6.85,12,[['12',0,-2.83],['3',2.86,0],['6',0,2.93],['9',-2.88,0]]]
 ]
 for(const [x,y,ticks,labels] of subs){
  c.save();c.translate(x,y)
  c.fillStyle='#07080a';c.beginPath();c.arc(0,0,subR,0,tau);c.fill()
  c.strokeStyle='rgba(255,255,255,.085)';c.lineWidth=.035
  for(let r=.75;r<subR-.1;r+=.125){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
  c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=.09
  c.beginPath();c.arc(0,0,subR-.06,0,tau);c.stroke()
  c.fillStyle=print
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
 c.fillStyle=print
 if(ticksPerRev===300){
  // 1861 (311.30.42.30.01.005): slightly lower & tighter OMEGA/Speedmaster/PROFESSIONAL lockup.
  omega(c,0,-8.72,1.62)
  line('OMEGA',-7.18,5.58,1.12,15)
  c.save();c.translate(-3.88,-6.32);c.transform(.0274,0,-.0082,.0274,0,0)
  c.strokeStyle=print;c.lineWidth=3.3;c.lineJoin=c.lineCap='round'
  c.stroke(new Path2D(SCRIPT))
  c.restore()
  line('PROFESSIONAL',-4.58,8.18,.58,16)
 }else{
  omega(c,0,-9.46,1.64)
  line('OMEGA',-7.77,6.13,1.17,15)
  // Connected script, drawn with one stroke in a field 300 wide.
  c.save();c.translate(-4.02,-6.87);c.transform(.0284,0,-.0085,.0284,0,0)
  c.strokeStyle=print;c.lineWidth=3.3;c.lineJoin=c.lineCap='round'
  c.stroke(new Path2D(SCRIPT))
  c.restore()
  line('PROFESSIONAL',-4.99,8.54,.6,16)
 }
 for(const side of [-1,1]){c.save();c.rotate(-side*.085);line(side<0?'SWISS':'MADE',15.62,2.05,.46,14);c.restore()}
})
const dialFace3861=once(()=>sharedStd({side:T.DoubleSide,map:makeDialPrint(180),roughness:.84,metalness:.02,envMapIntensity:.16}))
const dialFace1861=once(()=>sharedStd({side:T.DoubleSide,map:makeDialPrint(300),roughness:.84,metalness:.02,envMapIntensity:.16}))

const RIM=19.65
const insert3861=once(()=>sharedStd({map:tachymeter(RIM,-.18,1,'#f8fafc',false),roughness:.42,metalness:.04,envMapIntensity:.36}))
const insert1861=once(()=>sharedStd({map:tachymeter(RIM,-.18,1,'#f8fafc',true),roughness:.42,metalness:.04,envMapIntensity:.36}))
// Thick domed Hesalite crystal wall refracts a bright translucent rim around the dial edge.
const hesaliteEdge=sharedStd({roughness:.28,metalness:.14,envMapIntensity:.75,map:canvasTex(512,64,c=>{
 const g=c.createLinearGradient(0,64,0,0)
 for(const [at,col] of [[0,'#2a2d33'],[.18,'#7f858f'],[.44,'#c5cbd3'],[.62,'#dde2e8'],[.76,'#a3aab5'],[.90,'#4f545d'],[1,'#181a1e']] as const)g.addColorStop(at,col)
 c.fillStyle=g;c.fillRect(0,0,512,64)
})})

const side=traced([[-2,20.85],[0,20.95],[2,20.85],[3.5,20.6],[5,20.25],[6.5,19.8],[8,19.27],[9.5,18.7],[11,18.13],[12.5,17.55],[14,16.9],[15.5,16.27],[17,15.65],[18.5,15.02],[20,14.37],[21.5,13.68],[23.75,12.45]])
// Where the brushed top of a lug meets the polished facet beside it.
const facet=traced([[8,19.2],[11.4,16.87],[13.4,15.8],[16.7,14.2],[18.4,13.2],[20,12.05],[22.5,10.1],[24,8.9]])
const outline=(points:Pair[]):Pair[]=>[...points,...[...points].reverse().filter(([x])=>x).map(([x,y]):Pair=>[-x,y])]

// Solid Moonwatch caseback for 1861 (311.30.42.30.01.005): raised Seahorse medallion + NASA flight-qualified inscription.
const moonwatchBackMat=once(()=>sharedStd({
 roughness:.34,metalness:.86,envMapIntensity:.85,
 map:dialCanvas(1024,16.8,c=>{
  c.fillStyle='#c4cad2';c.fillRect(-16.8,-16.8,33.6,33.6)
  // Central Seahorse medallion circle
  c.fillStyle='#b8bec7';c.beginPath();c.arc(0,0,7.4,0,tau);c.fill()
  c.strokeStyle='#7a808a';c.lineWidth=.22
  c.beginPath();c.arc(0,0,7.4,0,tau);c.stroke()
  c.beginPath();c.arc(0,0,13.6,0,tau);c.stroke()
  // Stylized Seahorse emblem + Ω inside central medallion
  c.strokeStyle='#5a606a';c.fillStyle='#686f7a';c.lineWidth=.38;c.lineCap='round'
  c.beginPath()
  c.moveTo(.4,-3.2);c.bezierCurveTo(2.4,-2.8,2.8,-.6,1.2,.8)
  c.bezierCurveTo(-.4,2.2,.2,4.0,2.2,3.4)
  c.moveTo(.4,-3.2);c.bezierCurveTo(-1.4,-3.2,-2.2,-1.8,-1.2,-1.0)
  c.bezierCurveTo(-2.4,-.2,-2.2,2.4,-.4,3.4)
  c.stroke()
  omega(c,0,4.7,1.45)

  const arcText=(text:string,r:number,step:number,size:number,bottom:boolean)=>{
   c.fillStyle='#3b4048';c.textAlign='center';c.textBaseline='middle'
   c.font=`700 ${size}px Arial,sans-serif`
   const mid=(text.length-1)/2
   for(let i=0;i<text.length;i++){
    const a=(i-mid)*(bottom?-step:step)
    c.save();c.rotate(a);c.fillText(text[i],0,bottom?r:-r);c.restore()
   }
  }
  arcText('SPEEDMASTER',5.6,.175,1.08,false)
  arcText('FLIGHT-QUALIFIED BY NASA FOR ALL',11.8,.094,1.22,false)
  arcText('MANNED SPACE MISSIONS',9.9,.112,1.18,false)
  arcText('THE FIRST WATCH',9.9,.112,1.18,true)
  arcText('WORN ON THE MOON',11.8,.096,1.22,true)
 })
}))

// Classic 2014 1861 wide brushed push-button clasp engraved Ω OMEGA / Speedmaster / PROFESSIONAL (matches 14_url.jpg).
const clasp1861Mark=once(()=>engraving(14.5,10.5,c=>{
 c.fillStyle='#727780'
 omega(c,0,-3.25,2.65)
 c.textAlign='center';c.textBaseline='middle'
 c.font='700 2.05px Arial,sans-serif'
 c.fillText('OMEGA',0,-.85)
 c.save();c.translate(-4.45,.85);c.transform(.031,0,-.009,.031,0,0)
 c.strokeStyle='#727780';c.lineWidth=4.2;c.lineJoin=c.lineCap='round'
 c.stroke(new Path2D(SCRIPT))
 c.restore()
 c.font='600 .98px Arial,sans-serif'
 c.fillText('PROFESSIONAL',0,3.65)
}))

const speedmaster1861Clasp:ClaspStyle={half:16.8,build(space){
 const w=space.width/2+.65,{top}=space,low=space.low+.4,end=17.4
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 const bow=(x:number)=>end+1.3*(1-(x/w)**2)
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-w,w],s:[x=>-bow(x),bow],top:top+.72,low,face:satin,edge:polish,bevel:.28})
 cover.decal(clasp1861Mark(),14.5,10.5,3.2,top+.72)
 cover.buttons(6.2,(top+low)/2+.15,w,1.85,1.25)
 cover.done()
 fold(space,[end*.4,1.3],[-end*.88,.9],[end*.88,.5])
}}

// Iconic 1861 5-piece wide-link steel bracelet (1958/957): 20 mm -> 18 mm, 8.4 mm pitch, twin polished accents + flank screws.
function moonwatch1861Band(root:T.Object3D,a:number,b:number,lugTop:(y:number)=>number,startY:number){
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 const width=20,claspWidth=18,thick=3.3
 const shares=[.285,.058,.314,.058,.285]
 const cols:Column[]=[]
 let x=-width/2
 const mid=(shares.length-1)/2
 shares.forEach((share,i)=>{
  const w=width*share,row=i-mid
  const style=Math.abs(row)===2
   ? {face:satin,edge:polish,side:polish}
   : row
    ? {face:polish,phase:.5,lift:.06,bevel:.14}
    : {face:satin,edge:satin,phase:.5,lift:.04}
  cols.push({x:x+w/2,width:w,...style})
  x+=w
 })
 const screwRing=new T.CylinderGeometry(.68,.68,.06,20).rotateZ(pi/2)
 const screwSlot=new T.BoxGeometry(.08,1.1,.18)
 buildBracelet(root,{
  path:new BandPath(wristCurve(a,b,startY,2.5,thick/2+.3)),
  pitch:8.4,thick,arch:.36,roll:.85,gap:.06,taper:claspWidth/width,core:width*.22,
  columns:cols,
  endLink:{from:15,top:y=>lugTop(y)-.45,bend:startY-5.5,joint:startY-.8},
  clasp:speedmaster1861Clasp,
  detail:(links,frame,{column,x:cx,width:cw})=>{
   if(column!==0&&column!==4)return
   const side=column?1:-1,at=cx+side*(cw/2+.03)
   links.part(frame,screwRing.clone(),polish,at)
   links.part(frame,screwSlot.clone().rotateX(.4),MAT.darkVoid,at+side*.03)
  }
 })
}

export function speedmaster(a:number,b:number,gen:'3861'|'1861'='3861'){
 const is1861=gen==='1861'
 const root=new T.Group()
 const thickness=is1861?13.80:13.58,steel=MAT.steel
 put(root,polar([[.01,.06],[13.2,.06],[16.8,1.4],[19.3,2.6],[19.6,4.4],[19.6,8.2],[19.6,9.15],[.01,9.15]]),MAT.steelSatin)
 put(root,polar([[19.75,8.75],[20.1,8.95],[19.95,9.35],[19.62,9.45]]),steel)
 if(is1861){
  const back=groupAt(root,0,0,.04)
  back.rotation.y=pi
  put(back,new T.CircleGeometry(13.3,96),moonwatchBackMat(),0,0,.01)
 }

 // Lyre lugs. The brushed top narrows toward the tip while a polished facet
 // widens beside it. The right flank steps back for the crown and swells
 // beside it, with a shallow relief at each pusher.
 const halfL=is1861?24.10:23.75
 const lugTop=(y:number)=>{
  const t=Math.min(1,y/halfL)
  return 9.15-4.45*t*t-.45*t**12
 }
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
 put(root,bezelRing,is1861?insert1861():insert3861(),0,0,11.14)
 put(root,polar([[16.36,10.95],[16.6,11.18],[16.95,11.20],[17.14,11.16],[17.16,11.10]]),hesaliteEdge)
 put(root,polar([[16.38,11.0],[16.35,10.72]]),MAT.pvd)

 // Dial: 3861 has a stepped perimeter; 1861 (311.30.42.30.01.005) has a flat matte dial with three recessed registers.
 const dialZ=9.45
 const p=groupAt(root,0,0,dialZ),lume=MAT.mintLume
 const dialMat=is1861?dialFace1861():dialFace3861()
 const registers:readonly [number,number,number][]=[[-6.85,0,is1861?-pi/2:-pi/3],[6.85,0,0],[0,-6.85,0]]
 function printed(g:T.BufferGeometry,x=0,y=0){
  const {position,uv}=g.attributes
  for(let i=0;i<position.count;i++)
   uv.setXY(i,.5+(position.getX(i)+x)/(DIAL*2),.5+(position.getY(i)+y)/(DIAL*2))
  put(p,g,dialMat,x,y).receiveShadow=true
 }
 const dial=new T.Shape()
 dial.absarc(0,0,is1861?DIAL:STEP,0,tau,false)
 for(const [x,y] of registers){
  const hole=new T.Path()
  hole.absarc(x,y,subR,0,tau,true)
  dial.holes.push(hole)
 }
 printed(new T.ShapeGeometry(dial,128))
 if(!is1861)printed(polar([[STEP,0],[STEP+.12,-.13],[DIAL,-.13]]))
 put(p,polar([[16.05,is1861?0:-.13],[16.3,1.69]]),MAT.pvd)
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  box(holder,lume,0,12.95,is1861?.05:-.03,.65,2.72,.13,.05)
  if(!i)for(const x of [-.82,.82])coin(holder,lume,.33,is1861?.02:0,.07,x,11.87)
 }
 for(const [x,y,angle] of registers){
  printed(polar([[0,-.22],[subR-.32,-.22],[subR-.16,-.18],[subR,0]]),x,y)
  const hand=x<0?handAt(p,'seconds',.24,angle,x,y):groupAt(p,x,y,.24,angle)
  slab(hand,outline([[.15,0],[.15,3.45],[0,3.97]]),whiteLacquer,.02,.1,.015)
  coin(p,whiteLacquer,.67,-.22,.6,x,y)
  coin(p,steel,.24,.38,.05,x,y)
  coin(p,MAT.darkVoid,.1,.43,.02,x,y)
 }

 // White hands with a narrow channel of lume and a bare point.
 const hrAng=is1861?57.4:55.1,mnAng=is1861?-67.0:-60
 for(const [name,z,angle,tip,half,lume1] of [['hour',.68,hrAng,9.7,.45,8.5],['minute',1.12,mnAng,14.5,.38,13.3]] as const){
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

 // Domed Hesalite rises to the full thickness.
 const dome=grid(320,40,(u,v)=>{
  const t=u*tau,r=16.38*v
  return [sin(t)*r,cos(t)*r,thickness-dialZ-1.04*v*v-1.41*v**18]
 })
 put(p,dome,MAT.crystal).renderOrder=1

 fitBand(root,a,b,(band,a,b)=>{
  if(is1861)moonwatch1861Band(band,a,b,lugTop,23.1)
  else moonwatch(band,a,b,{top:y=>lugTop(y)-.35,startY:22.7,startZ:2.5,width:20,claspWidth:15,from:15},emblem(4.7))
 })
 return root
}

export const models:Models={
 'omega-speedmaster':(a,b)=>speedmaster(a,b,'3861'),
 'omega-speedmaster-1861':(a,b)=>speedmaster(a,b,'1861')
}
