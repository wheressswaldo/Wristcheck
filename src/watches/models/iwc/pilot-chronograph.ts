import * as T from 'three'
import {windowTex,WEEKDAYS} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {inscription} from '../../dial-print.ts'
import {box,coin,mirror,shapeWithHoles,flutes,grid,groupAt,handAt,polar,put,slab,tau,wire} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {blackCalf,buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'

import {ONE,TWO,FOUR,FIVE,SEVEN,EIGHT,TEN,ELEVEN,LOGO} from '../../print/iwc3777-print.ts'

const {PI:pi,cos,sin}=Math
const {steel,steelSatin:satin,steelHand:hand,markXXPlots:lume,darkVoid}=MAT
const soft=metal('steel','soft')
const radius=18.88
const paint=sharedStd({color:0xffffff,roughness:.55,envMapIntensity:.46})
const red=sharedStd({color:0xd50923,roughness:.52})
const black=sharedStd({color:0x161518,metalness:.34,roughness:.37})
const dialMat=once(()=>sharedStd({roughness:.68,envMapIntensity:.38,map:dialCanvas(2048,radius,c=>{
 c.fillStyle='#151414';c.fillRect(-19,-19,38,38)
 c.fillStyle='#fff'
 for(let i=0;i<60;i++){
  if(i%15===0||i===1||i===59)continue
  c.save();c.rotate(i*tau/60)
  const w=i%5?.37:1.1
  c.fillRect(-w/2,i>=28&&i<=32?-17.4:-18.23,w,i%5?i>=28&&i<=32?.67:1.52:2.57)
  c.restore()
 }
 for(const path of [ONE,TWO,FOUR,FIVE,SEVEN,EIGHT,TEN,ELEVEN,LOGO])c.fill(new Path2D(path),'evenodd')
 // Complete the shoulder hidden behind the minute hand.
 c.lineCap='round';c.beginPath();c.arc(11.6,-7.68,.93,pi,1.72*pi);c.lineWidth=.62;c.strokeStyle='#fff';c.stroke()
 c.save();c.translate(8.97,0);inscription(c,'SCHAFFHAUSEN',2.1,7.62,.53,17);c.restore()
 for(const side of [-1,1]){
  c.save();c.rotate(side*.154)
  inscription(c,side===1?'SWISS':'MADE',18,2.59,.55,8);c.restore()
 }
 function register(x:number,y:number,r:number,n:number,labels:string[]){
  c.save();c.translate(x,y)
  const sheen=c.createConicGradient(.4,0,0)
  for(let i=0;i<=8;i++)sheen.addColorStop(i/8,i%2?'#494848':'#080809')
  c.fillStyle=sheen;c.beginPath();c.arc(0,0,r,0,tau);c.fill()
  c.lineWidth=.052;c.strokeStyle='#757575';c.stroke()
  c.strokeStyle='#040405'
  for(let a=.7;a<r;a+=.136){c.beginPath();c.arc(0,0,a,0,tau);c.stroke()}
  c.fillStyle='#fff'
  for(let i=0;i<n;i++){
   c.save();c.rotate(tau*i/n)
   const major=n===12||i%(n===24?6:5)===0
   c.fillRect(major?-.11:-.064,-r+.26,major?.22:.128,major?1.02:.62)
   c.restore()
  }
  c.font='1.86px Arial';c.textAlign='center';c.textBaseline='middle'
  labels.forEach((s,i)=>{
   const a=i*tau/labels.length
   c.fillText(s,(n===12?2.42:n===30?2.86:3.31)*sin(a),-(n===30?3.17:3.31)*cos(a)+.09,1.86)
  })
  c.restore()
 }
 register(-8.69,0,5.39,12,['60','20','40'])
 register(-.15,-8.36,5.74,30,['30','10','20'])
 register(-.15,8.24,5.53,24,['12','3','6','9'])
})}))
const calendar=once(()=>sharedStd({roughness:.64,envMapIntensity:.38,map:windowTex(7.52,2.16,{weekday:1,date:25},(c,roll)=>{
 c.fillStyle='#070708';c.fillRect(-4,-2,8,4)
 c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.font='2px Arial'
 roll('weekday',[-3.76,-1.08,4,2.16],v=>c.fillText(WEEKDAYS[v],-1.76,.1,3.55))
 roll('date',[.76,-1.08,3,2.16],v=>c.fillText(String(v),2.26,.1,2.42))
})}))
function dial(root:T.Group){
 const p=groupAt(root,0,0,12.3)
 put(p,new T.CircleGeometry(radius,192),dialMat())
 for(let i=1;i<4;i++)box(groupAt(p,0,0,0,i*pi/2),lume,0,16.72,.05,1.44,3.29,.09,.03)
 slab(p,[[-2,14.85],[2,14.85],[0,18.33]],lume,.015,.06,.01)
 for(const x of [-1.75,1.75])coin(p,paint,.45,.01,.05,x,17.7)
 box(p,black,8.97,0,.047,8.23,2.94,.086,.042)
 put(p,new T.PlaneGeometry(7.52,2.16),calendar(),8.97,0,.103)
 box(p,black,9.47,0,.11,.52,2.32,.03)
 for(const [x,y,angle] of [[-8.69,0,240],[-.15,8.36,40],[-.15,-8.24,144]]){
  const running=x < -1
  const g=running?handAt(p,'seconds',.16,-angle*pi/180,x,y):groupAt(p,x,y,.16,-angle*pi/180)
  slab(g,mirror([[.26,0],[.65,2.21],[.01,5.08]]),black,0,.063,.013)
  slab(g,mirror([[.29,1],[.49,2.26],[.01,4.75]]),running?red:paint,.07,.028,.006)
  coin(g,black,.63,0,.12);coin(g,soft,.18,.12,.02)
 }
 function blade(name:'hour'|'minute',angle:number,z:number,w:number,elbow:number,tip:number){
  const g=handAt(p,name,z,angle*pi/180)
  const centre=mirror([[.77,2.07],[w-.24,elbow],[.01,tip-.82]])
  put(g,shapeWithHoles(mirror([[.92,.25],[w,elbow],[.01,tip]]),[centre],.12,.017),black)
  slab(g,centre,MAT.markXXHands,.015,.099,.006)
  coin(g,black,1.31,0,.17);wire(g,hand,1.27,.034,.171)
 }
 blade('hour',55.6,.51,1.39,4.34,10.62)
 blade('minute',-51.2,.94,1.18,6.1,17.54)
 // The stopwatch is parked. Only the red subdial hand runs with local time.
 const s=groupAt(p,0,0,1.41)
 slab(s,mirror([[.55,-6.74],[.12,-.6],[.088,18.04]]),paint,0,.09,.008)
 coin(s,paint,.76,.07,.17);coin(s,steel,.31,.24,.12);coin(s,darkVoid,.14,.36,.04)
}

const seal=once(()=>engraving(5.22,5.22,c=>{
 c.fillStyle=c.strokeStyle='#55585b';c.lineWidth=.08
 for(const r of [2.16,2.32]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 c.textAlign='center';c.font='bold 1.24px Georgia';c.fillText('IWC',0,.41)
 inscription(c,'PROBUS',-1.04,2.35,.37,13);inscription(c,'SCAFUSIA',1.02,2.73,.35,14)
}))
const edge=traced([[0,21.5],[8,19.96],[12,17.98],[14,17.11],[18,15.68],[22,14.36],[25,13.42],[25.44,13.13],[26.75,10.59]])
const top=traced([[0,11.8],[12,11.65],[17,11],[21,9.75],[24,8],[26.75,5.26]])
const bottom=traced([[0,3.05],[15,2.9],[19,2.43],[23,1.52],[26.75,.46]])
function housing(root:T.Group){
 put(root,polar([[20.9,11.79],[21.4,11.79],[21.5,11.63],[21.5,3.15],[21.31,2.97],[19,2.03]]),satin)
 buildLugs(root,{inner:10.54,length:26.75,clip:21.18,edge,top,bottom,
  face:satin,flank:satin,edgeFinish:steel,fall:.18,bevel:.26,belly:.055,rake:.94,tip:.42})
 put(root,polar([[19.28,13.98],[19.36,14.18],[19.61,14.23],[20.32,13.93]]),steel)
 put(root,polar([[20.32,13.93],[21.19,13.37],[21.26,13.25],[21.26,11.89],[21.08,11.75]]),metal('steel','turned'))
 put(root,polar([[18.83,12.28],[19.28,14.02]]),soft)
 put(root,grid(224,26,(u,v):Point=>[19.32*v*sin(u*tau),19.32*v*cos(u*tau),15.4-.94*v*v-.4*v**20]),MAT.crystal).renderOrder=1
 for(const side of [-1,1]){
  const a=.522*side
  const button=groupAt(root,20*cos(a),20*sin(a),8.51)
  button.rotation.set(0,pi/2,a,'ZYX')
  put(button,polar([[0,5.04],[1.64,5.04],[1.8,4.9],[1.8,2.83],[2.44,2.83],[2.54,2.7],[2.54,0]]),steel)
 }
 const crown=groupAt(root,21.28,0,7.46)
 crown.rotation.y=pi/2
 const rib=(r:number,z:number,d:number)=>({ridge:[r,z] as Pair,valley:[r-d,z] as Pair})
 put(crown,polar([[.01,-1],[2,-1],[2,.34],[2.63,.34]]),steel)
 flutes(crown,20,[rib(2.6,.32,.035),rib(3.54,.72,.28),rib(3.54,3.69,.28),rib(3.16,4,.03)],steel)
 put(crown,polar([[3.16,3.96],[2.52,4.17],[0,4.17]]),steel)
 put(crown,new T.PlaneGeometry(5.22,5.22),seal(),0,0,4.193).castShadow=false
}

const rear=once(()=>engraving(25,25,c=>{
 c.strokeStyle=c.fillStyle='#494a4b';c.lineWidth=.11
 for(const r of [9.25,9.66,11.71]){
  c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
 }
 c.textAlign='center';c.textBaseline='middle';c.font='bold 1.6px Arial'
 const text="INTERNATIONAL WATCH CO. • PILOT'S WATCH • 2345678 •   6 BAR • "
 for(const [i,ch] of [...text].entries()){
  c.save();c.rotate((i-7)*tau/text.length);if(i===text.indexOf('   ')+1){
   c.beginPath();c.moveTo(.59,-10.68)
   c.bezierCurveTo(-1.33,-12.21,-1.33,-9.15,.59,-10.68)
   c.lineTo(1.08,-11.03);c.lineTo(1.08,-10.33);c.closePath();c.stroke()
  }else c.fillText(ch,0,-10.68);c.restore()
 }
}))
function caseback(root:T.Group){
 put(root,polar([[0,.12],[9,.12],[9.26,.03],[9.43,0],[15.32,0],[15.56,.09]]),satin)
 put(root,polar([[15.55,.09],[19.37,1.55],[20.17,2.11],[20.17,2.65]]),steel)
 const p=groupAt(root);p.rotation.y=pi
 put(p,new T.PlaneGeometry(25,25),rear(),0,0,.013).castShadow=false
 for(let i=0;i<6;i++){
  const at=groupAt(p,0,0,0,i*tau/6+.05)
  // Follow the bevel instead of tilting the flat end of each tool slot into the wrist.
  put(at,grid(16,32,(u,v)=>{
   const x=(2*u-1)*.84,y=12.74+4.55*v+(1-v)*(.84-Math.sqrt(.84**2-x*x))
   const r=Math.hypot(x,y)
   return [x,y,.018-.09*T.MathUtils.smoothstep(r,15.32,15.56)-Math.max(0,r-15.56)*1.46/3.81]
  }),metal('steel','blasted'))
 }
 // Twin engines and tapered wing of the aircraft on the recessed medallion.
 coin(p,metal('steel','blasted'),8.93,-.14,.043)
 const plane=groupAt(p,0,0,-.093,-1.06)
 for(const side of [-1,1]){
  const wing:Pair[]=[[.28,2.94],[7.65,1.1],[7.78,.32],[.28,.12]]
  slab(plane,wing.map(([x,y])=>[side*x,y]),steel,0,.041,.022)
  slab(plane,[[side*.1,-4.55],[side*2.53,-5.21],[side*2.49,-5.83],[side*.1,-5.84]],steel,0,.038,.023)
  slab(plane,[[side*1.36,1.09],[side*1.24,3.84],[side*2.01,3.84],[side*1.85,1.09]],satin,.042,.041,.02)
  box(plane,steel,side*1.63,4.12,.067,1.5,.079,.053,.016)
 }
 slab(plane,[[-.11,-6.94],[-.6,2.96],[-.48,4.6],[0,5.48],[.48,4.6],[.6,2.96],[.11,-6.94]],steel,.043,.044,.021)
}
function calfskin(inside:boolean){
 const map=canvasTex(512,2048,c=>{
  c.fillStyle=inside?'#ce702f':'#171719';c.fillRect(0,0,512,2048)
  const x=inside?44:62,y=inside?1946:1888
  c.lineCap='round';c.lineJoin='round'
  c.beginPath();c.moveTo(x,0);c.lineTo(x,y);c.lineTo(512-x,y);c.lineTo(512-x,0)
  c.lineWidth=13;c.strokeStyle=inside?'#b46129':'#080809';c.stroke()
  c.setLineDash([40,12]);c.lineWidth=7;c.strokeStyle=inside?'#28201a':'#343437';c.stroke()
 })
 // Lining UVs cover 12 mm per unit. Keep the cross seam at 6 mm.
 if(inside)map.repeat.y=.1
 return sharedStd({roughness:.54,envMapIntensity:.58,bumpMap:blackCalf().bumpMap,bumpScale:.16,map})
}
const leather=once(()=>calfskin(false)),lining=once(()=>calfskin(true))
const buckleMark=once(()=>engraving(6,2.8,c=>{
 c.fillStyle='#484747';c.textAlign='center';c.font='2.28px Georgia';c.fillText('IWC',0,.8,5.6)
}))
const frame={reach:4.8,shape(inner:number){
 const g=new T.Shape(),w=inner+1.84
 g.moveTo(-inner,-5);g.lineTo(-w,-5);g.lineTo(-w,4.13)
 g.quadraticCurveTo(-w,5.1,-w+.9,5.51)
 g.lineTo(-inner,8.05);g.quadraticCurveTo(0,9.93,inner,8.05)
 g.lineTo(w-.9,5.51);g.quadraticCurveTo(w,5.1,w,4.13)
 g.lineTo(w,-5);g.lineTo(inner,-5);g.lineTo(inner,1.99)
 g.lineTo(1,1.99);g.lineTo(1,4.89);g.lineTo(-1,4.89);g.lineTo(-1,1.99);g.lineTo(-inner,1.99);g.closePath()
 return g
}}
function pilotChronograph(a:number,b:number){
 const root=new T.Group()
 housing(root);caseback(root);dial(root)
 fitBand(root,a,b,(band,a,b)=>{
  buildStrap(band,{
   path:new BandPath(wristCurve(a,b,22.85,4.8,1.94)),width:20.96,buckleWidth:18,thick:2.97,rolled:true,
   padding:.43,round:.31,taper:44,material:leather(),lining:lining(),loops:[14,21],
   buckle:{metal:satin,bar:2,depth:1.88,prong:1.48,frame,bow:()=>0,mark:{material:buckleMark(),w:6,h:2.8,y:6.69}}
  })
 })
 return root
}

export const models:Models={
 'iwc-pilot-chronograph':pilotChronograph
}
