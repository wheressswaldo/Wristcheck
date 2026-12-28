
import * as T from 'three'
import {calendarTex} from '../calendar.ts'
import {printWide,wideWidth} from '../bezel-type.ts'
import {buildBracelet} from '../bracelet.ts'
import {buildLugs,traced} from '../case.ts'
import {base,engraving,foldTwice} from '../clasp.ts'
import {along,inscription} from '../dial-print.ts'
import {box,coin,flutes,grid,groupAt,handAt,polar,put,slab,tau,wire} from '../geometry.ts'
import type {Models} from '../index.ts'
import {BandPath} from '../links.ts'
import {canvasTex,MAT,once,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {fitBand,wristCurve} from '../wrist.ts'

const {cos,sin,PI:pi,log10}=Math
const {steel,steelSatin,steelHand,whiteLume}=MAT
const DIAL=9.44,R=16.87,REGISTER=7.84
const black=sharedStd({color:0x09090b,roughness:.54,envMapIntensity:.18})
const red=sharedStd({color:0xc01318,roughness:.4})
const gold=metal('yellowGold','hand')
const lugs=traced([[0,8.85],[13,8.61],[17,7.98],[20,6.91],[23,4.85],[24.4,3.66]])

function shell(root:T.Group){
 put(root,polar([[13.62,.2],[14.1,0],[16.25,0],[16.68,.22],[17.75,1.41],[18.7,1.65],[19.45,2.11],[19.68,2.6],[19.9,2.71],[20.07,3.08],[20.07,8.28],[19.79,8.53],[19.77,8.94],[20.42,9.05],[20.6,9.4],[16.72,9.43],[16.72,9.1],[13.6,8.97]]),steel)
 buildLugs(root,{
  inner:11.04,length:24.4,clip:19.83,top:lugs,bottom:y=>2.96-2.37*(y/24.4)**2,
  edge:traced([[0,19.7],[10,17.6],[14,16.07],[17,15],[20,14.29],[23.2,13.62],[24.4,13.24]]),
  face:steelSatin,flank:steel,rake:1.33,bevel:.14,tip:.53,fall:.35,
  lyre:{from:y=>12.36+.23*(23.2-y),slope:.61,finish:steel}
 })
 put(root,polar([[20.57,9.37],[21.33,9.64],[21.5,9.91],[21.5,11.14],[21.42,11.36],[21.24,11.49]],54,.46,1080,.64),steel)
 put(root,polar([[21.25,11.47],[20.6,11.61],[20.48,11.75],[20.36,11.73],[20.23,11.5],[20.18,10.31]]),steel)
 const spindle=(angle:number)=>{
  const g=groupAt(root,0,0,5.76)
  g.rotation.set(0,pi/2,angle,'ZYX')
  return g
 }
 const crown=spindle(0);crown.translateZ(.36)
 put(crown,polar([[2.06,19.44],[2.06,21.23],[3.12,21.36]]),steel)
 flutes(crown,16,[[21.3,3.12],[21.64,3.53],[23.46,3.53],[23.77,3.03]].map(([z,r])=>({ridge:[r,z],valley:[r-.42,z]})),steel)
 put(crown,polar([[3.01,23.68],[2.72,23.92],[2.38,24.12],[1.5,24.23],[0,24.26]]),steel)
 for(const side of [-1,1]){
  const p=spindle(side*.51)
  put(p,polar([[1.19,19.68],[1.19,22.08],[1.83,22.08],[1.99,22.22]]),steel)
  put(p,polar([[1.99,22.22],[1.99,24.99]]),steelSatin)
  put(p,polar([[1.99,24.99],[1.86,25.11],[0,25.11]]),steel)
 }
}

type Pen=CanvasRenderingContext2D
const ink='#070708',paper='#f4f2ed',scarlet='#bd1117'
function number(c:Pen,n:number,x:number,y:number,w:number,h:number){
 c.save();c.translate(x,y);printWide(c,String(n),35,w,h);c.restore()
}
function pointer(c:Pen,r:number,h:number){
 c.beginPath();c.moveTo(-.34,-r);c.lineTo(.34,-r);c.lineTo(0,-r+h);c.fill()
}
// 60 on the outer scale aligns with MPH. Tick intervals change by decade segment.
function rule(c:Pen,outside:boolean){
 const main=outside?ink:paper
 for(let k=100;k<1000;k++){
  const n=k/10,step=n<25?2:n<60?5:10
  if(k%step)continue
  const label=n<=25?k%10===0:k%50===0
  const major=label||k%10===0&&n<60
  const h=label?1:major?.81:k%5===0?.72:.49
  c.save();c.rotate(tau*log10(n/60))
  c.fillStyle=main
  if(k===600||k===100){
   c.fillStyle=scarlet
   if(outside)pointer(c,R+1.07,1)
   else if(k===100)pointer(c,R-.97,-.88)
  }else{
   const w=label?.118:major?.081:.054
   c.fillRect(-w/2,-R,w,outside?-h:h)
  }
  if(label&&(outside||n<60||n>60&&n%10===0)){
   const digit=!outside&&n>60
   const w=digit?.86:n<20?1.59:n<=25?(outside?1.76:1.53):1.88
   number(c,digit?n/10:n,0,outside?-18.62:-15.36,w,outside?.83:.77)
  }
  c.restore()
 }
}
const outside=once(()=>sharedStd({roughness:.47,metalness:.26,map:canvasTex(3072,3072,c=>{
 c.fillStyle=paper;c.fillRect(0,0,3072,3072)
 c.translate(1536,1536);c.scale(1536/20.5,1536/20.5)
 rule(c,true)
 c.rotate(-1.402);c.fillStyle=scarlet;pointer(c,R+.92,.86)
})}))
const face=once(()=>sharedStd({roughness:.81,envMapIntensity:.04,map:canvasTex(3072,3072,c=>{
 c.fillStyle=ink;c.fillRect(0,0,3072,3072)
 c.translate(1536,1536);c.scale(1536/R,1536/R)
 rule(c,false)
 c.fillStyle=c.strokeStyle=paper
 c.lineWidth=.08;c.beginPath();c.arc(0,0,14.68,0,tau);c.stroke()
 for(let i=0;i<240;i++){
  const w=i%4?.057:.105
  if(i>3&&i<237)c.fillRect(-w/2,-14.36,w,i%4?.52:.97)
  c.rotate(tau/240)
 }
 inscription(c,'MPH',-13.91,1.72,.64,11)
 inscription(c,'BREITLING',-5.46,7.88,.72,15)
 inscription(c,'1884',-4.23,2.03,.54,13)
 inscription(c,'NAVITIMER',2.23,5.05,.46,13)
 for(const side of [-1,1]){
  c.save();c.rotate(-side*.164)
  inscription(c,side<0?'SWISS':'MADE',13.33,2,.36,14);c.restore()
 }
 c.fillStyle=scarlet
 c.save();c.rotate(.044);pointer(c,15.99,-.71);inscription(c,'KM',-15.32,1.3,.53,13,.73);c.restore()
 for(const d of [-1.36,-1.63]){c.save();c.rotate(d);pointer(c,15.94,-.75);c.restore()}
 c.fillStyle=paper;c.save();c.rotate(-1.273);inscription(c,'STAT',-15.25,2.28,.58,12);c.restore()
 c.save();c.rotate(-1.673);inscription(c,'NAUT',-15.25,2.88,.58,12);c.restore()
})}))

const registers=once(()=>[60,30,12].map(count=>sharedStd({roughness:.56,map:canvasTex(768,768,c=>{
 c.translate(384,384);c.scale(384/4.9,384/4.9)
 c.fillStyle=paper;c.fillRect(-5,-5,10,10)
 for(let i=0;i<51;i++){
  c.strokeStyle=i%2?'#e1dfda':'#faf8f2';c.lineWidth=.068
  c.beginPath();c.arc(0,0,i*.071,0,tau);c.stroke()
 }
 c.fillStyle=ink
 const ticks=count===60?12:count===30?30:24
 for(let i=0;i<ticks;i++){
  const thick=i%(ticks===30?5:2)===0
  if(count!==12||Math.abs(i-12)>1)c.fillRect(thick?-.075:-.037,-4.68,thick?.15:.074,thick?.93:.65)
  c.rotate(tau/ticks)
 }
 number(c,count,0,-3,count===12?1.31:1.84,.83)
 if(count===12){
  for(const side of [-1,1])number(c,side<0?9:3,3.09*side,0,.86,.81)
 }else for(const side of [-1,1])number(c,side<0?count*2/3:count/3,2.17*side,1.41,1.84,.83)
})})))
const calendar=once(()=>sharedStd({map:calendarTex(256,320,{date:8},(c,roll)=>{
 c.fillStyle=paper;c.fillRect(0,0,256,320)
 c.fillStyle=ink;c.translate(128,160);roll('date',[-128,-160,256,320],value=>printWide(c,String(value),56,wideWidth(String(value),56)*(value>9?210/640:128/292),233),'left')
})}))

function wings(p:T.Group){
 // Two open wings with a scalloped lower edge and a shield at the centre.
 for(const sign of [-1,1]){
  const wing=new T.Shape()
  wing.moveTo(.52,8.15);wing.bezierCurveTo(1.62,9.67,2.05,8.01,4.34,7.45)
  wing.quadraticCurveTo(4.66,7.2,4.24,7.05)
  for(let i=0;i<8;i++)wing.quadraticCurveTo(4.02-i*.46,7.22,3.78-i*.46,7.05)
  wing.closePath()
  const upper=new T.Path()
  upper.moveTo(1.02,7.69);upper.bezierCurveTo(1.52,9.15,2.15,8.09,3.16,7.74);upper.closePath()
  wing.holes.push(upper)
  const lower=new T.Path();lower.moveTo(.96,7.2);lower.lineTo(1.19,7.52);lower.lineTo(3.36,7.54);lower.lineTo(4.34,7.25);lower.lineTo(4.25,7.16);lower.closePath()
  wing.holes.push(lower)
  const points=wing.extractPoints(18)
  const reflect=(v:T.Vector2)=>new T.Vector2(sign*v.x,v.y)
  const s=new T.Shape(points.shape.map(reflect));s.holes=points.holes.map(h=>new T.Path(h.map(reflect)))
  put(p,new T.ExtrudeGeometry(s,{depth:.09,bevelSize:.018,bevelThickness:.026,bevelSegments:3}),gold,0,0,.06)
 }
 slab(p,[[-.91,8.42],[0,8.62],[.91,8.42],[.72,7.42],[0,6.84],[-.72,7.42]],gold,.05,.12,.027)
 slab(p,[[-.4,8.4],[.66,8.31],[.57,7.95]],black,.18,.02,.008)
 slab(p,[[-.57,7.73],[.23,7.37],[0,7.04]],black,.18,.02,.008)
}

function uv(g:T.BufferGeometry,span:number){
 const {position:q,uv}=g.attributes
 for(let i=0;i<q.count;i++)uv.setXY(i,.5+q.getX(i)/span,.5+q.getY(i)/span)
 return g
}
function dial(root:T.Group){
 const p=groupAt(root,0,0,DIAL)
 put(p,uv(polar([[R-.02,0],[20.22,1.09]]),41),outside())
 const plate=new T.Shape();plate.absarc(0,0,R,0,tau)
 for(const [i,[x,y]] of [[-REGISTER,0],[REGISTER,0],[0,-REGISTER]].entries()){
  const cut=new T.Path();cut.absarc(x,y,4.83,0,tau,true);plate.holes.push(cut)
  put(p,uv(polar([[0,-.24],[3.66,-.24],[3.8,-.13],[4.66,-.1],[4.84,.01]]),9.8),registers()[i],x,y)
  const h=i===0?handAt(p,'seconds',.18,0,x,y):groupAt(p,x,y,.18)
  slab(h,[[-.124,0],[-.104,3.91],[0,4.62],[.104,3.91],[.124,0]],black,0,.095,.01)
  coin(p,black,.56,-.24,.57,x,y)
 }
 put(p,uv(new T.ShapeGeometry(plate,128),2*R),face()).receiveShadow=true
 box(p,steelSatin,0,-10.77,-.075,2.27,2.86,.31,.13)
 put(p,new T.PlaneGeometry(2.06,2.63),calendar(),0,-10.77,.086)
 wings(p)
 for(let i=0;i<12;i++){
  const at=groupAt(p,0,0,0,-i*pi/6)
  const start=i%3?10.15:i===0?10.33:12.83
  for(const x of i===0?[-.49,.49]:[0]){
   const end=i?14.35:13.24,length=end-start
   box(at,steel,x,start+length/2,.145,.82,length,.27,.055)
   for(const s of [-1,1])box(at,steelHand,x+s*.19,start+length/2,.284,.389,length-.08,.08,.021).rotation.y=s*.59
   box(at,whiteLume,x,end-.45,.417,.62,.86,.063,.02)
  }
 }
 for(const [name,angle,z,tip,w,last] of [['hour',56,.68,9.18,.63,7.96],['minute',-48,1.08,13.41,.48,12.16]] as const){
  const h=handAt(p,name,z,angle*pi/180)
  slab(h,[[-.44,0],[-.36,1.22],[-w,2.12],[-w,last],[0,tip],[w,last],[w,2.12],[.36,1.22],[.44,0]],steelHand,0,.14,.038)
  box(h,whiteLume,0,(last+2.08)/2,.17,w*1.23,last-2.12,.075,.03)
  coin(h,steel,1.31,0,.17)
 }
 // The chronograph stays at zero. The left register carries running seconds.
 slab(p,[[-.12,-3.94],[-.12,12.94],[-.106,14.38],[0,16.51],[.106,14.38],[.12,12.94],[.12,-3.94]],red,1.55,.09,.012)
 slab(p,[[0,-4.15],[-.33,-3.49],[-.1,-.35],[.1,-.35],[.33,-3.49]],steelHand,1.65,.056,.01)
 slab(p,[[-.55,14.33],[0,16.52],[.55,14.33]],steelHand,1.645,.042,.01)
 coin(p,steelHand,.9,1.27,.49);wire(p,steel,.81,.085,1.77);coin(p,steel,.27,1.76,.15)
 put(root,grid(256,44,(u,v)=>{
  const r=20.29*v
  return [sin(tau*u)*r,cos(tau*u)*r,13.69-.99*v*v-1.22*v**24]
 }),MAT.crystal).renderOrder=1
}

const backText=once(()=>engraving(34,34,c=>{
 const font='600 1.24px Arial'
 along(c,'AB0138 · 3 BAR',-34,34,15.2,font)
 along(c,'CHRONOMETRE',52,118,15.2,font)
 along(c,'MANUFACTURE EN SUISSE',212,316,15.2,font)
}))
const movement=once(()=>sharedStd({roughness:.46,metalness:.56,map:canvasTex(1536,1536,c=>{
 c.translate(768,768);c.scale(768/14,768/14)
 c.fillStyle='#57575a';c.fillRect(-14,-14,28,28)
 const circle=(x:number,y:number,r:number,color:string)=>{
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 for(const [x,y,r] of [[-5,7.5,4.5],[6,6.2,3.6],[1,-7,3.2],[-8,-2,3.1],[8,-3,2.1]]){
  c.save();c.translate(x,y)
  for(let i=0;i<56;i++){
   c.fillStyle='#caa461';c.fillRect(-.084,r-.55,.17,.65);c.rotate(tau/56)
  }
  circle(0,0,r-.15,'#d2ae65');circle(0,0,r-.59,'#29282a')
  for(let i=0;i<5;i++){c.fillStyle='#d2ae65';c.fillRect(-.15,0,.3,r-.4);c.rotate(tau/5)}
  circle(0,0,.82,'#cbc7bc');c.restore()
 }
 const bridge=new Path2D('M-12 4Q-10 11 -5 10L-3 8Q-1 4 4 4L9 1Q12 -5 9 -8L6 -10Q7 -5 4 -4L-1 -2Q-4 -5 -8 -7Q-11 -8 -12 -4L-7 1Z')
 c.save();c.clip(bridge);c.rotate(-.69)
 for(let x=-20;x<20;x+=1.96){
  const g=c.createLinearGradient(x,0,x+1.96,0);g.addColorStop(0,'#67676a');g.addColorStop(.72,'#efefec');g.addColorStop(1,'#a6a6a7')
  c.fillStyle=g;c.fillRect(x,-19,2,38)
 }
 c.restore()
 for(const [x,y] of [[-8,6],[3,2],[8,-6],[5,-4],[-4,5],[-6,-3]]){
  circle(x,y,.83,'#838085');circle(x,y,.59,'#63205b');circle(x-.15,y-.16,.19,'#f59edc')
 }
 for(let i=0;i<11;i++){
  circle(0,11.78,.91,'#343335');circle(0,11.78,.79,'#dad9d7')
  c.fillStyle='#252529';c.fillRect(-.8,11.66,1.6,.17);c.rotate(tau/11)
 }
})}))
const rotorText=once(()=>engraving(26,26,c=>{
 const arc=(text:string,angle:number,r:number,font:string)=>{
  c.font=font;c.textAlign='center';c.textBaseline='middle'
  for(const [i,ch] of [...text].entries()){
   c.save();c.rotate(angle*(1-(2*i+1)/text.length));c.fillText(ch,0,r);c.restore()
  }
 }
 c.fillStyle='#aa8141';arc('BREITLING',.66,10.74,'bold 1.7px Arial')
 c.fillStyle=ink;arc('CHRONOMETRE OFFICIELLEMENT CERTIFIE',1.13,12.28,'.78px Arial')
}))
function back(root:T.Group){
 const p=groupAt(root,0,0,1.81);p.rotation.y=pi
 put(p,new T.CircleGeometry(13.92,160),movement())
 const rotor=new T.Shape()
 rotor.absarc(0,0,12.99,pi+.29,-.29)
 rotor.lineTo(3.5,.72);rotor.absarc(0,0,3.57,.2,pi-.2);rotor.closePath()
 const cut=new T.Path()
 cut.absarc(0,0,9.54,pi+.48,-.48)
 cut.lineTo(4,-2.02);cut.absarc(0,0,4.49,-.465,-pi+.465,true);cut.closePath()
 rotor.holes.push(cut)
 put(p,new T.ExtrudeGeometry(rotor,{depth:.34,bevelThickness:.06,bevelSize:.045,bevelSegments:3,curveSegments:64}),steelSatin,0,0,.22)
 put(p,new T.PlaneGeometry(26,26),rotorText(),0,0,.64)
 coin(p,steel,3.47,.55,.21);wire(p,steelSatin,2.6,.23,.78);coin(p,steelSatin,2.07,.76,.19)
 for(let i=0;i<3;i++)coin(p,steel,.47,.95,.14,1.28*sin(i*tau/3),1.28*cos(i*tau/3))
 put(p,new T.CircleGeometry(13.66,128),MAT.crystal,0,0,1.57).renderOrder=1
 put(p,new T.PlaneGeometry(34,34),backText(),0,0,1.83)
}

function bracelet(band:T.Group,a:number,b:number){
 const path=new BandPath(wristCurve(a,b,23.67,2.48,1.94))
 buildBracelet(band,{
  path,pitch:7.06,thick:3.22,taper:18/22,arch:.27,roll:.81,gap:.092,
  columns:[-3,-2,-1,0,1,2,3].map(row=>({
   x:Math.abs(row)===3?Math.sign(row)*8.72:row*2.58,
   width:Math.abs(row)===3?4.54:2.58,face:row%2?steelSatin:steel,edge:steel,side:steel,
   bevel:.14,phase:row%2?0:.5,lift:row%2?0:.07
  })),
  endLink:{from:16.3,bend:20.6,top:y=>lugs(y)-.12},
  clasp:{half:0,build(space){
   base(space,0,space.width/2+.19,[1.16,6.8,1.94],steel)
   foldTwice(space)
  }}
 })
 // The three polished rows have oblique joints. Follow the local link tangent on each wrist.
 for(const half of band.children)if(half.name.startsWith('band-')){
  for(const mesh of half.children)if(mesh instanceof T.Mesh){
   const {position,outward,station}=mesh.geometry.attributes
   for(let i=0;i<position.count;i++){
    const x=position.getX(i),s=station.getX(i),row=Math.round(x/2.58)
    if(!s||Math.abs(row)>2||row%2)continue
    const shift=(x-row*2.58)*.113
    position.setY(i,position.getY(i)+shift*outward.getZ(i))
    position.setZ(i,position.getZ(i)-shift*outward.getY(i))
   }
  }
 }
}

export const models:Models={
 'breitling-navitimer-43':(a,b)=>{
  const watch=new T.Group()
  shell(watch);back(watch);dial(watch)
  fitBand(watch,a,b,bracelet)
  return watch
 }
}
