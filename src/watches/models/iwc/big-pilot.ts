import * as T from 'three'
import {calendarTex} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {inscription} from '../../dial-print.ts'
import {box,coin,crownRib,flutes,grid,groupAt,handAt,polar,put,shapeWithHoles,slab,tau,wire} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,dialCanvas,once,sharedStd} from '../../materials.ts'
import * as print from '../../print/big-pilot-print.ts'
import {blackCalf,buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {PI:pi,sin,cos}=Math
const {steel,steelSatin:satin,markXXPlots:lume,darkVoid}=MAT
const paint=sharedStd({color:0xffffff,roughness:.55,envMapIntensity:.4})
const frame=sharedStd({color:0x262629,metalness:.61,roughness:.27})
const leather=once(()=>sharedStd({color:0x171719,bumpMap:blackCalf().bumpMap,bumpScale:.23,roughness:.49,envMapIntensity:.58}))
const radius=20.43
const face=once(()=>sharedStd({roughness:.67,envMapIntensity:.38,map:dialCanvas(2048,radius,c=>{
 c.fillStyle='#1c1b1d';c.fillRect(-21,-21,42,42)
 c.fillStyle='#fff'
 for(let i=0;i<60;i++){
  if(i%15===0)continue
  c.save();c.rotate(i*tau/60)
  const w=i%5?.36:1.21
  c.fillRect(-w/2,i>=28&&i<=32?-18.16:-19.13,w,i>=28&&i<=32?.59:i%5?1.59:2.49)
  c.restore()
 }
 for(const path of Object.values(print))c.fill(new Path2D(path),'evenodd')
 // The hour hand covers the right edge of the zero in the front photo.
 c.beginPath();c.ellipse(-10.81,-7.07,1.26,1.96,0,0,tau)
 c.ellipse(-10.81,-7.07,.58,1.28,0,0,tau);c.fill('evenodd')
 inscription(c,'SCHAFFHAUSEN',-7.45,10.24,.62,19)
 for(const side of [-1,1]){
  c.save();c.rotate(side*.159);inscription(c,side>0?'SWISS':'MADE',18.96,2.62,.51,16);c.restore()
 }
 c.strokeStyle='#fff';c.lineWidth=.72;c.lineCap='round';c.lineJoin='round'
 c.stroke(new Path2D('M-8.06 10.1H-6.17L-7.33 13.24 M11.04 -8.08C11.28 -9.14 13.2 -8.99 12.82 -7.8Q12.6 -7.25 11 -5.55H12.9'))
})}))
const reserve=once(()=>sharedStd({roughness:.59,envMapIntensity:.41,map:dialCanvas(1024,6.26,c=>{
 c.fillStyle='#19191b';c.fillRect(-7,-7,14,14)
 for(let i=0;i<=12;i++){
  const t=(6-i)*pi/9
  c.fillStyle=i<2?'#b32330':'white'
  if(i%2){
   c.save();c.rotate(t);c.fillRect(-.072,4.83,.144,.91);c.restore()
  }else inscription(c,String(i/2+1),5.24*cos(t),.78,1.13,14,-5.24*sin(t))
 }
 c.fillStyle='#eee';inscription(c,'DAYS',-5.01,3.48,.81,12)
})}))
const date=once(()=>sharedStd({roughness:.55,envMapIntensity:.36,map:calendarTex(300,400,{date:25},(c,roll)=>{
 c.fillStyle='#08080a';c.fillRect(0,0,300,400)
 c.fillStyle='#fff';c.font='388px Arial';c.textAlign='center';c.textBaseline='middle'
 roll('date',[0,0,300,400],value=>c.fillText(String(value),150,219,246))
})}))
function dial(root:T.Group){
 const p=groupAt(root,0,0,11.94)
 put(p,new T.CircleGeometry(radius,224),face())
 for(let i=0;i<4;i++)box(groupAt(p,0,0,0,i*pi/2),lume,0,17.84,.054,1.23,2.56,.097,.018)
 slab(p,[[-1.74,12.91],[1.74,12.91],[0,15.92]],lume,.01,.08,.015)
 for(const x of [-1.54,1.54])coin(p,paint,.41,.01,.055,x,15.17)
 box(p,frame,0,-14.19,.06,3.44,4.23,.115,.05)
 put(p,new T.PlaneGeometry(2.9,3.61),date(),0,-14.19,.124)
 const r=groupAt(p,10.36,.16,.03)
 put(r,new T.CircleGeometry(6.26,128),reserve())
 wire(r,satin,6.27,.072,.035)
 const pointer=groupAt(r,0,0,.09,-.54)
 slab(pointer,[[-.45,0],[-.53,1.45],[0,5.4],[.53,1.45],[.45,0]],frame,0,.08,.026)
 slab(pointer,[[-.34,1.18],[.34,1.18],[.35,1.57],[0,4.94],[-.35,1.57]],paint,.09,.03,.01)
 coin(pointer,frame,.72,0,.15);coin(pointer,steel,.24,.15,.074)
 for(const [name,angle,z,len,w,bend] of [['hour',51.7,.51,11.62,1.56,4.6],['minute',-58.25,1,18.2,1.22,7.5]] as const){
  const h=handAt(p,name,z,angle*pi/180)
  const hole:Pair[]=[[-.88,2.92],[-w+.29,bend],[0,len-1.11],[w-.29,bend],[.88,2.92]]
  put(h,shapeWithHoles([[-.72,0],[-w,bend],[0,len],[w,bend],[.72,0]],[hole],.14,.025),frame)
  slab(h,hole,MAT.markXXHands,.015,.117,.008)
  coin(h,frame,1.66,0,.23)
 }
 const s=handAt(p,'seconds',1.54,-213.3*pi/180)
 slab(s,[[-.69,-8.21],[-.12,0],[-.096,19.36],[.096,19.36],[.12,0],[.69,-8.21]],paint,0,.087,.009)
 coin(s,paint,1.05,.08,.22);coin(s,steel,.31,.3,.12);coin(s,darkVoid,.126,.42,.02)
}

function housing(root:T.Group){
 put(root,polar([[20.37,11.91],[22.91,11.91],[23.1,11.69],[23.1,3.54],[22.52,3.12],[19.92,2.28]]),satin)
 buildLugs(root,{inner:11.04,length:28.1,clip:22.53,
  edge:traced([[0,23.04],[8,21.71],[12,19.74],[16,17.6],[20,15.88],[24,14.49],[26,13.69],[27.63,12.92],[28.1,11.48]]),
  top:traced([[0,11.9],[15,11.81],[20,10.68],[24,8.72],[28.1,5.35]]),
  bottom:traced([[0,3.56],[16,3.32],[22,2.05],[28.1,.27]]),
  face:satin,flank:satin,edgeFinish:steel,fall:.14,bevel:.23,belly:.06,rake:.84,tip:.61})
 put(root,polar([[20.34,11.91],[20.88,13.91],[21.33,14.31],[21.55,14.33],[22.74,13.48],[22.86,13.16],[22.86,11.82]]),steel)
 put(root,grid(256,32,(u,v)=>[21.36*v*sin(tau*u),21.36*v*cos(tau*u),15.6-1.03*v*v-.32*v**18]),MAT.crystal).renderOrder=1
 const c=groupAt(root,22.8,0,7.81);c.rotation.y=pi/2
 put(c,polar([[2.21,.94],[2.21,-1],[0,-1]]),steel)
 flutes(c,30,[crownRib(2.1,.53,0),crownRib(2.65,.75,.19),crownRib(4.83,3.56,.48),
  crownRib(4.83,4.89,.48),crownRib(3,5.97,.15),crownRib(2.58,6.04,0)],steel)
 coin(c,satin,2.61,5.94,.14)
 put(c,new T.PlaneGeometry(5.22,5.22),seal(),0,0,6.09).castShadow=false
}

const seal=once(()=>engraving(5.22,5.22,c=>{
 c.fillStyle=c.strokeStyle='#55585b';c.lineWidth=.08
 for(const r of [2.16,2.32]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 c.textAlign='center';c.font='bold 1.24px Georgia';c.fillText('IWC',0,.41)
 inscription(c,'PROBUS',-1.04,2.35,.37,13);inscription(c,'SCAFUSIA',1.02,2.73,.35,14)
}))
const buckleMark=once(()=>engraving(6,2.8,c=>{
 c.fillStyle='#484747';c.textAlign='center';c.font='2.28px Georgia';c.fillText('IWC',0,.8,5.6)
}))
const rear=once(()=>engraving(29,29,c=>{
 c.fillStyle=c.strokeStyle='#55575a';c.lineWidth=.1
 for(const r of [10.58,11,13.1]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 const text="INTERNATIONAL WATCH CO. • PILOT’S WATCH • 6 BAR • "
 c.textAlign='center';c.font='1.49px Arial'
 for(const [i,ch] of [...text].entries()){
  c.save();c.rotate((i-12)*tau/text.length);c.fillText(ch,0,-11.52);c.restore()
 }
 c.rotate(-.6)
 c.fill(new Path2D('M0 -6Q.6 -6 .67 -2L9 -.6V.44L.61 .32 .21 5.1 3 5.53V6L.16 5.91 0 7 -.16 5.91 -3 6V5.53L-.21 5.1 -.61 .32 -9 .44V-.6L-.67 -2Q-.6 -6 0 -6'))
 c.fillRect(-1.86,-6.21,3.72,.12)
}))
function bigPilot(a:number,b:number){
 const root=new T.Group()
 housing(root);dial(root)
 put(root,polar([[17.82,0],[0,0]]),satin)
 put(root,polar([[20.4,2.55],[20.22,1.91],[18.21,.13],[17.79,0]]),steel)
 const back=groupAt(root);back.rotation.y=pi
 put(back,new T.PlaneGeometry(29,29),rear(),0,0,.015).castShadow=false
 for(let i=0;i<8;i++){
  const g=groupAt(back,0,0,0,i*tau/8)
  coin(g,frame,1.02,.003,.02,0,15.23);coin(g,satin,.91,.024,.013,0,15.16)
 }
 fitBand(root,a,b,(band,a,b)=>{
  buildStrap(band,{
   path:new BandPath(wristCurve(a,b,23.95,4.18,1.92)),width:21.94,buckleWidth:18,thick:3.41,
   rolled:true,padding:.41,round:.31,material:leather(),loops:[14,21],
   buckle:{metal:satin,bow:()=>0,bar:4.4,depth:1.88,bent:{at:6.5,build(cover,inner,base){
    const seat=cover.mount(0,base-.46)
    const outer=inner+1.62
    const shape=new T.Shape()
    shape.moveTo(-outer,-5.9);shape.lineTo(-outer,7.3);shape.lineTo(-inner+1,9.28)
    shape.lineTo(inner-1,9.28);shape.lineTo(outer,7.3);shape.lineTo(outer,-5.9);shape.closePath()
    const hole=new T.Path()
    hole.moveTo(-inner,-4.08);hole.lineTo(inner,-4.08);hole.lineTo(inner,2.45);hole.lineTo(-inner,2.45);hole.closePath()
    shape.holes.push(hole)
    put(seat,new T.ExtrudeGeometry(shape,{depth:1.24,bevelThickness:.28,bevelSize:.28,bevelOffset:-.28,bevelSegments:4}),satin,0,0,.28)
    put(seat,new T.PlaneGeometry(7.3,3.4),buckleMark(),0,5.79,1.82)
   }}},
   holes:{pitch:6.5,before:4,after:2,shape:()=>new T.CircleGeometry(.86,24)},
   deployant:{metal:steel,matt:satin,folds:1,length:36,buttons:false}
  })
  for(const name of ['band-12','band-6']){
   const side=band.getObjectByName(name)!
   const path:BandPath=side.userData.path
   const s=7.8,p=path.above(s,1.91),q=path.above(s+.2,1.91)
   for(const x of [-4.88,4.88]){
    const rivet=polar([[0,.54],[1.71,.47],[2.42,.31],[2.66,.14],[2.66,-.5]])
    rivet.rotateX(Math.atan2(q.z-p.z,q.y-p.y))
    rivet.setAttribute('station',new T.Float32BufferAttribute(new Array(rivet.attributes.position.count).fill(s),1))
    put(side,rivet,steel,x,p.y,p.z)
   }
  }
 })
 return root
}
export const models:Models={
 'iwc-big-pilot-46':bigPilot
}
