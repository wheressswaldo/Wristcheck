import * as T from 'three'
import {b01Movement} from '../../brands/breitling.ts'
import {calendarTex,figures} from '../../calendar.ts'
import {printWide} from '../../bezel-type.ts'
import {buildBracelet} from '../../bracelet.ts'
import {buildLugs,traced} from '../../case.ts'
import {base,engraving,foldTwice} from '../../clasp.ts'
import {along,inscription} from '../../dial-print.ts'
import {box,coin,flutes,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau,wire} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath,linkProfile} from '../../links.ts'
import {dialCanvas,MAT,once,sharedStd} from '../../materials.ts'
import {BRAND,MONOGRAM} from '../../print/chronomat-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {sin,cos,PI:pi}=Math
const {steel,steelSatin,steelHand,lumeCyan:lume}=MAT
const DIAL=10.9,R=14.78,REGISTER=7.85
const ink='#141315',paper='#f3f2ef'
const black=sharedStd({color:0x101013,roughness:.55,envMapIntensity:.12})
const red=sharedStd({color:0xd20e15,roughness:.39})
const top=traced([[0,10.28],[12,10.12],[17,9.55],[20,8.65],[23,6.91],[25.25,5.1]])

function shell(root:T.Group){
 put(root,polar([[13.5,.21],[14,0],[16.55,0],[17,.21],[18,2.12],[18.3,2.44],[20.27,2.6],[20.62,2.93],[20.62,9.86],[20.32,10.25],[16,10.33],[13.5,10.2]]),steel)
 buildLugs(root,{
  inner:11.03,length:25.25,clip:20.24,top,bottom:y=>2.88-2.23*(y/25.25)**2,
  edge:traced([[0,20.62],[7,19.55],[12,17.9],[18,15.55],[24.9,12.83],[25.25,12.54]]),
  face:steelSatin,flank:steelSatin,edgeFinish:steel,bevel:.33,rake:.32,fall:.12,tip:.22
 })
 const crown=groupAt(root,0,-.08,6.5)
 crown.rotation.y=pi/2
 put(crown,polar([[1.92,19.8],[1.92,21.1],[2.89,21.16]]),steel)
 flutes(crown,16,[[21.12,3.12],[22.2,3.33],[23.9,3.33],[24.64,3.1],[25.45,2.72],[26.11,1.96]].map(([z,r])=>({ridge:[r,z],valley:[r-.32,z]})),steel)
 put(crown,polar([[1.98,26.08],[1.71,26.28],[0,26.34]]),steel)
 monogram(groupAt(crown,0,-5.97,26.3),.69)
 for(const side of [-1,1]){
  const guard=groupAt(root)
  if(side<0){guard.rotation.x=pi;guard.position.z=13}
  const seat=slab(guard,[[18.6,3.45],[23.29,3.52],[23.07,5.2],[22.71,6.14],[22.16,6.88],[20.09,9.58],[18.36,13.91],[17.97,14.67],[17.46,15.04],[16.93,15.1],[16.35,14.98],[15.6,12]],steel,4.18,4.64,.34)
  // The guard rolls down into the flank beyond the circular pusher seat.
  const g=seat.geometry,vertices=g.attributes.position
  for(let i=0;i<vertices.count;i++){
   const t=Math.max(0,(vertices.getY(i)-10)/5.55)
   vertices.setZ(i,2.32+(vertices.getZ(i)-2.32)*Math.sqrt(Math.max(.04,1-t*t)))
  }
  g.computeVertexNormals()
  const p=groupAt(root,0,0,6.5)
  p.rotation.set(0,pi/2,side*.518,'ZYX')
  put(p,polar([[2.79,19.2],[2.79,22.49],[2.6,22.69],[2.29,22.69],[2.29,24.97],[2.07,25.29],[0,25.26]]),steel)
 }
}

const tabNumbers=once(()=>[15,30,45].map(n=>engraving(6,3,c=>{
 c.strokeStyle=ink;figures(c,n,{x:0,y:0,height:2.04,pen:.33,one:1.73,two:4.08})
})))
function bezel(root:T.Group){
 put(root,polar([[16.73,10.28],[16.73,13.35],[16.97,13.52],[17.21,13.46],[20.6,12.91],[20.97,12.58],[21,10.88],[20.73,10.53],[20.26,10.4],[16.73,10.28]]),steel)
 for(let i=0;i<60;i++){
  const at=groupAt(root,0,0,0,-i*tau/60)
  if(i%15===0){
   const tab=groupAt(at,0,19.22,13.28)
   tab.rotation.x=-.155
   slab(tab,[[-2.34,-1.45],[2.34,-1.45],[3.29,1.34],[2.02,1.54],[0,1.64],[-2.02,1.54],[-3.29,1.34]],steelSatin,-.32,.61,.115)
   if(i)put(tab,new T.PlaneGeometry(6,3),tabNumbers()[i/15-1],0,0,.414)
   else{
    coin(tab,steel,1.14,.37,.16)
    coin(tab,lume,.81,.53,.035)
   }
  }else if((i>1&&i<14)||i%5===0){
   const major=i%5===0
   box(at,black,0,19.06,13.19,major?.5:.24,major?2.24:1.34,.068,.022).rotation.x=-.16
  }
  if(i%5===0){
   const pin=groupAt(at,0,20.94,11.65)
   pin.rotation.x=-pi/2
   coin(pin,steel,.56,0,.13)
   box(pin,black,0,0,.14,.86,.081,.02)
  }
 }
}

type Pen=CanvasRenderingContext2D
function number(c:Pen,n:number,x:number,y:number,w:number,h:number){
 c.save();c.translate(x,y);printWide(c,String(n),35,w,h);c.restore()
}
function uv(g:T.BufferGeometry,span:number){
 const {position:q,uv}=g.attributes
 for(let i=0;i<q.count;i++)uv.setXY(i,.5+q.getX(i)/span,.5+q.getY(i)/span)
 return g
}
const track=once(()=>sharedStd({roughness:.75,envMapIntensity:.12,map:dialCanvas(3072,17,c=>{
 c.fillStyle='#201f21';c.fillRect(-17,-17,34,34)
 for(let i=0;i<100;i++){
  c.save();c.rotate(i*tau/100);c.fillStyle='#de3232'
  if(i%10)c.fillRect(-.035,-15.22,.07,i%5?.17:.32)
  else number(c,i||100,0,-15.16,i?.91:1.21,.38)
  c.restore()
 }
 c.fillStyle=paper
 for(const [i,letter] of [...'TACHYMETER'].entries()){
  c.save();c.rotate(.35+(i-4.5)*.041)
  inscription(c,letter,-16.08,letter==='M'?.54:.47,.61,14)
  c.restore()
 }
 for(let i=12;i<100;i++){
  c.save();c.rotate(i*tau/100)
  c.fillRect(-.037,-16.38,.074,.49);c.restore()
 }
 for(const n of [60,65,70,75,80,85,90,95,100,105,110,120,130,140,150,160,170,180,200,250,300,400,500]){
  c.save();c.rotate(tau*60/n)
  c.fillStyle='#201f21';c.fillRect(-.79,-16.65,1.58,1)
  c.fillStyle=paper;number(c,n,0,-16.12,n<100?1.05:1.45,.67);c.restore()
 }
})}))
const face=once(()=>sharedStd({roughness:.66,envMapIntensity:.07,map:dialCanvas(2048,R,c=>{
 c.fillStyle=ink;c.fillRect(-R,-R,2*R,2*R)
 c.fillStyle=paper
 for(let i=0;i<240;i++){
  const w=i%4?.061:.119
  if(i%20&&i>3&&i<237&&Math.abs(i-120)>10)c.fillRect(-w/2,-14.58,w,i%4?.47:.86)
  c.rotate(tau/240)
 }
 c.fill(new Path2D(BRAND),'evenodd')
 c.fillRect(-.36,-6.62,.84,.168)
 c.fillRect(-.058,-6.59,.194,.87)
 inscription(c,'1884',-4.97,2.2,.68,13)
 inscription(c,'CHRONOMETRE',-3.71,7.28,.52,13)
 inscription(c,'CHRONOMAT',-2.94,5.93,.5,13)
 for(const side of [-1,1]){
  c.save();c.rotate(-side*.187)
  inscription(c,side<0?'SWISS':'MADE',14.3,2.61,.48,13);c.restore()
 }
})}))
const registers=once(()=>[60,30,12].map(count=>sharedStd({roughness:.49,map:dialCanvas(768,5.1,c=>{
 c.fillStyle='#e0dfdd';c.fillRect(-6,-6,12,12)
 for(let i=1;i<=12;i++){
  c.strokeStyle='#b5b4b3';c.lineWidth=.065
  c.beginPath();c.arc(0,0,i*.267,0,tau);c.stroke()
 }
 c.strokeStyle='#faf9f5';c.lineWidth=.14;c.beginPath();c.arc(0,0,4.86,0,tau);c.stroke()
 c.strokeStyle=c.fillStyle=ink
 const label=(n:number,x:number,y:number)=>figures(c,n,{x,y,height:1.04,pen:.13,one:.68,two:1.51})
 const ticks=count===60?12:count===30?30:24
 for(let i=0;i<ticks;i++){
  const major=i%(count===60?1:count===30?5:2)===0
  if(count!==12||Math.abs(i-12)>1)c.fillRect(major?-.054:-.033,-4.57,major?.108:.066,major?.93:.59)
  c.rotate(tau/ticks)
 }
 label(count,0,-3)
 for(const s of [-1,1]){
  if(count===12)label(s<0?9:3,s*3.13,0)
  else label(s<0?count*2/3:count/3,2.23*s,1.38)
 }
})})))
const calendar=once(()=>sharedStd({map:calendarTex(256,320,{date:8},(c,roll)=>{
 c.fillStyle=paper;c.fillRect(0,0,256,320)
 c.strokeStyle=ink;c.translate(128,160)
 roll('date',[-128,-160,256,320],value=>figures(c,value,{x:0,y:0,height:261,pen:22,one:136,two:214}),'left')
})}))

function monogram(p:T.Group,scale=1){
 p.scale.setScalar(scale)
 for(const {outer,holes} of MONOGRAM)put(p,shapeWithHoles(outer,holes,.095,.008),steelHand)
 // Complete the strokes obscured by the parked chronograph hand.
 for(const [y,a] of [[9.46,.48],[8.18,.95],[8.85,.29]])box(p,steelHand,0,y,.05,.52,.13,.097,.02).rotation.z=a
}
function dial(root:T.Group){
 const p=groupAt(root,0,0,DIAL)
 put(p,uv(polar([[R-.01,0],[15.5,.56],[16.79,1.93]]),34),track())
 const plate=new T.Shape();plate.absarc(0,0,R,0,tau)
 for(const [i,[x,y]] of [[-REGISTER,0],[REGISTER,0],[0,-REGISTER]].entries()){
  const cut=new T.Path();cut.absarc(x,y,4.95,0,tau,true);plate.holes.push(cut)
  put(p,uv(polar([[0,-.26],[3.24,-.26],[3.35,-.14],[4.75,-.13],[4.97,.01]]),10.2),registers()[i],x,y)
  const h=i===0?handAt(p,'seconds',.17,0,x,y):groupAt(p,x,y,.17)
  slab(h,mirror([[.115,0],[.115,1.02],[.31,1.41],[.31,3.87],[.06,4.23]]),steelHand,0,.08,.018)
  box(h,lume,0,2.67,.116,.22,2.34,.042,.02)
  coin(p,steel,.51,-.26,.56,x,y);coin(p,steelHand,.19,.3,.05,x,y)
 }
 put(p,uv(new T.ShapeGeometry(plate,128),2*R),face()).receiveShadow=true
 box(p,steelSatin,0,-10.88,-.086,2.25,2.94,.3,.09)
 put(p,new T.PlaneGeometry(2.02,2.71),calendar(),0,-10.88,.078)
 monogram(groupAt(p,0,0,.04))
 for(let i=0;i<12;i++){
  const at=groupAt(p,0,0,0,-i*pi/6)
  const start=i&&i%3===0?13.1:10.53,end=14.53,l=end-start
  for(const x of i===0?[-.72,.72]:[0]){
   box(at,steel,x,start+l/2,.134,1.22,l,.25,.05)
   for(const s of [-1,1])box(at,steelHand,x+s*.37,start+l/2,.299,.45,l-.07,.082,.02).rotation.y=s*.45
   box(at,lume,x,start+l/2,.355,.4,l-.05,.066,.015)
   box(at,lume,x,end-.17,.39,1.12,.33,.065,.015)
  }
 }
 hands(p)
 put(root,grid(256,44,(u,v)=>{
  const r=16.82*v
  return [sin(tau*u)*r,cos(tau*u)*r,15.1-1.14*v*v-.63*v**24]
 }),MAT.crystal).renderOrder=1
}
function hands(p:T.Group){
 for(const [name,angle,z,tip,w] of [['hour',56,.68,10.03,.73],['minute',-48,1.08,14.06,.58]] as const){
  const h=handAt(p,name,z,angle*pi/180)
  const hole=mirror([[.16,2.41],[.216,2.57],[.216,tip-.81],[.045,tip-.59]])
  put(h,shapeWithHoles(mirror([[.26,0],[.26,1.96],[w,2.53],[w,tip-.73],[.085,tip]]),[hole],.154,.033),steelHand)
  slab(h,hole,lume,.034,.109,.009)
  coin(h,steel,1.37,0,.19)
 }
 // Running seconds are at nine. The central chronograph hand rests at twelve.
 box(p,steelHand,0,-1.85,1.56,.29,3.8,.11,.016)
 monogram(groupAt(p,0,-13.96,1.59),1.18)
 box(p,red,0,5.91,1.6,.33,11.87,.115,.014)
 const hole=mirror([[.04,11.38],[.289,11.77],[.04,13.08]])
 put(p,shapeWithHoles(mirror([[.045,11.06],[.561,11.66],[.049,14.63]]),[hole],.108,.014),red,0,0,1.65)
 slab(p,hole,lume,1.66,.057,.007)
 coin(p,steelHand,.91,1.25,.53);wire(p,steel,.83,.074,1.78);coin(p,steel,.24,1.76,.16)
}

const backText=once(()=>engraving(34,34,c=>{
 const font='600 1.56px Arial'
 c.strokeStyle='#767477';c.lineWidth=.06
 for(const [a,b] of [[-86,39],[108,216],[219,272]]){
  const start=(a-90)*pi/180,end=(b-90)*pi/180
  c.beginPath();c.arc(0,0,16.36,start,end);c.arc(0,0,14.15,end,start,true);c.closePath();c.stroke()
 }
 along(c,'✶',31,39,15.3,font)
 along(c,'CERTIFIE CHRONOMETRE',-84,32,15.3,font)
 along(c,'AB0134 · 200M',41,100,15.3,font)
 along(c,'MANUFACTURE EN SUISSE',110,214,15.3,font)
 along(c,'BREITLING',221,269,15.3,font)
}))
const rotorText=once(()=>engraving(26,26,c=>{
 c.fillStyle='#b08138'
 along(c,'BREITLING',133,227,7.5,'bold 1.52px Arial')
 along(c,'CHRONOGRAPHE CERTIFIE CHRONOMETRE',105,255,9,'.71px Arial')
}))
const screw=once(()=>engraving(1.2,1.2,c=>{
 c.rotate(-.68);c.fillStyle=ink;c.fillRect(-.49,-.06,.98,.12)
}))
function back(root:T.Group){
 const p=groupAt(root,0,0,1.81);p.rotation.y=pi
 put(p,new T.CircleGeometry(13.92,160),b01Movement())
 // The back leaves the train visible between the upper bridges.
 put(p,new T.RingGeometry(11.06,13.62,128),steelSatin,0,0,.055)
 slab(p,[[-11.3,3],[-8.83,8.38],[-5.12,10.64],[1.6,10.89],[3.61,8.33],[1.66,6.01],[-1.58,6.74],[-4.72,8.16],[-8.35,3.07]],steelSatin,.027,.042,.018)
 for(const [x,y,r] of [[-7.84,6.86,2.25],[1,8,2.51],[9,3,2.07],[-7,1,1.73]]){
  coin(p,steelSatin,r,.055,.074,x,y)
  coin(p,steel,.62,.13,.06,x,y)
  put(p,new T.PlaneGeometry(1.2,1.2),screw(),x,y,.195)
 }
 const rotor=new T.Shape()
 rotor.absarc(0,0,12.99,pi+.24,-.24)
 rotor.lineTo(4.6,.77);rotor.absarc(0,0,4.68,.166,pi-.166);rotor.closePath()
 for(let i=0;i<8;i++){
  const a=i*pi/4,slot=new T.Path()
  slot.absarc(0,0,4.19,a+.06,a+.72)
  slot.absarc(0,0,3.72,a+.72,a+.06,true);slot.closePath()
  rotor.holes.push(slot)
 }
 put(p,new T.RingGeometry(10.16,12.91,96,1,pi+.27,pi-.54),steel,0,0,.67)
 put(p,new T.RingGeometry(11.64,12.88,96,1,pi+.27,pi-.54),steelSatin,0,0,.72)
 put(p,new T.ExtrudeGeometry(rotor,{depth:.34,bevelThickness:.06,bevelSize:.045,bevelSegments:3,curveSegments:64}),steelSatin,0,0,.22)
 put(p,new T.PlaneGeometry(26,26),rotorText(),0,0,.64)
 coin(p,steel,3.47,.55,.21);wire(p,steelSatin,2.6,.23,.78);coin(p,steelSatin,2.07,.76,.19)
 for(let i=0;i<3;i++)coin(p,steel,.47,.95,.14,1.28*sin(i*tau/3),1.28*cos(i*tau/3))
 put(p,new T.CircleGeometry(13.66,128),MAT.crystal,0,0,1.57).renderOrder=1
 put(p,new T.PlaneGeometry(34,34),backText(),0,0,1.83)
}

const signatures=once(()=>[
 engraving(14,1.62,c=>{c.fillStyle='#595959';inscription(c,'BREITLING',0,13.6,1.19,12)}),
 engraving(2.4,2.12,c=>{
  c.rotate(pi);c.scale(.9,.9);c.translate(.16,8.65);c.fillStyle='#616161'
  for(const {outer,holes} of MONOGRAM){
   c.beginPath()
   for(const path of [outer,...holes]){
    c.moveTo(path[0][0],-path[0][1])
    for(const [x,y] of path)c.lineTo(x,-y)
    c.closePath()
   }
   c.fill('evenodd')
  }
 })
])

function bracelet(band:T.Group,a:number,b:number){
 const path=new BandPath(wristCurve(a,b,22.05,4.18,2.05))
 const shape={thick:3.59,arch:.17,roll:1.76,bead:true}
 const pitch=path.length/Math.max(4,Math.round(path.length/7.36))
 buildBracelet(band,{
  path,pitch,...shape,taper:18/22,taperLength:29,gap:.032,
  columns:[
   ...[-2,-1,0,1,2].map(i=>({
    x:Math.sign(i)*[0,4.97,8.99][Math.abs(i)],width:[6.98,2.96,4.06][Math.abs(i)],
    face:i%2?steel:steelSatin,edge:steel,side:steelSatin,bevel:.038,loose:true,span:[0,.5] as [number,number]
   })),
   {x:0,width:22.04,face:steelSatin,edge:steel,side:steelSatin,bevel:.16,span:[.5,1]}
  ],
  detail(links,frame,{column,x,width}){
   if(column!==0&&column!==4)return
   const side=Math.sign(x)
   links.part(frame,new T.CircleGeometry(.43,24).rotateY(side*pi/2),black,x+side*(width/2+.012))
  },
  endLink:{from:16.4,bend:20.87,top:y=>top(y)-.16},
  clasp:{half:0,build(space){
   base(space,0,space.width/2+.18,[1.16,5.85,2.01],steel)
   foldTwice(space)
  }}
 })
 // The engraving wraps around the two solid rollers that meet over the buttons.
 const frame=path.frame(path.length-pitch/2,path.length)
 const profile=linkProfile(path.at(path.length).distanceTo(path.at(path.length-pitch/2))-.032,shape)
 for(const [i,name] of ['band-12','band-6'].entries()){
  const stations:number[]=[]
  const stamp=grid(1,24,(u,v)=>{
   const y=(v-.5)*(i?2.12:1.62)
   const j=profile.findIndex(pt=>pt.y>=y)
   const left=profile[j-1],right=profile[j]
   const z=left.z+(right.z-left.z)*(y-left.y)/(right.y-left.y)+.018
   const p=frame.origin.clone().addScaledVector(frame.along,y).addScaledVector(frame.up,z)
   stations.push(frame.station!)
   return [(u-.5)*(i?2.4:14),p.y,p.z]
  })
  stamp.setAttribute('station',new T.Float32BufferAttribute(stations,1))
  put(band.getObjectByName(name)!,stamp,signatures()[i])
 }
}

export const models:Models={
 'breitling-chronomat-42':(a,b)=>{
  const watch=new T.Group()
  shell(watch);back(watch);bezel(watch);dial(watch)
  fitBand(watch,a,b,bracelet)
  return watch
 }
}
