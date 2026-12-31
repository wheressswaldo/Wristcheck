import * as T from 'three'
import {calendarTex} from '../../calendar.ts'
import {engraving} from '../../clasp.ts'
import {box,coin,flutedCrown,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau,type Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,dialCanvas,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {BASE,BELL,LEFT,MODEL,RIGHT,ROSS,TOP} from '../../print/br03-print.ts'
import {buildStrap,slotShape} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const ceramic=sharedStd({color:0x222226,roughness:.55,envMapIntensity:.31})
const black=sharedStd({color:0x121216,roughness:.57,envMapIntensity:.094})
const rubber=sharedStd({color:0x202024,roughness:.84,envMapIntensity:.36})
const pvd=metal('pvd','blasted'),lume=MAT.whiteLume

function emblem(c:CanvasRenderingContext2D){
 c.textAlign='center';c.font='bold 2.25px Arial';c.fillText('&',0,.76)
 c.beginPath();c.arc(0,0,1.35,0,tau);c.lineWidth=.24;c.stroke()
}
const dial=once(()=>sharedStd({roughness:.8,envMapIntensity:.031,map:dialCanvas(2048,16.55,c=>{
 c.fillStyle='#151518';c.fillRect(-17,-17,34,34)
 c.fillStyle=c.strokeStyle='#fff'
 for(let i=0;i<60;i++){
  if(i%5)c.fillRect(-.095,-15.52,.19,[1,2].includes(Math.abs(30-i))?.67:1.29)
  c.rotate(tau/60)
 }
 for(const path of [BELL,ROSS,MODEL])c.fill(new Path2D(path),'evenodd')
 c.save();c.translate(.04,-5.77);emblem(c);c.restore()
 c.font='bold .73px Arial';c.textAlign='center'
 for(const side of [-1,1]){
  c.save();c.rotate(-side*.18);c.fillText(side<0?'SWISS':'MADE',0,14.55);c.restore()
 }
})}))
const date=once(()=>sharedStd({roughness:.7,envMapIntensity:.12,map:calendarTex(300,300,{date:28},(c,roll)=>{
 c.fillStyle='#09090c';c.fillRect(0,0,300,300)
 c.font='209px Arial';c.textAlign='center';c.fillStyle='white'
 roll('date',[0,0,300,300],n=>c.fillText(String(n),150,224,146))
})}))
function face(root:T.Group){
 const p=groupAt(root,0,0,7.55)
 put(p,new T.CircleGeometry(16.55,192),dial())
 for(const {outer,holes} of [...TOP,...LEFT,...BASE,...RIGHT])
  put(p,shapeWithHoles(outer,holes,.065,.006),lume,0,0,.01)
 for(let i=0;i<12;i++){
  const g=groupAt(p,0,0,0,i*tau/12),inner=i%3?11.92:14.16
  const bar=new T.Shape()
  bar.absarc(0,15.38,.34,0,Math.PI,false)
  bar.absarc(0,inner,.34,Math.PI,tau,false)
  put(g,new T.ExtrudeGeometry(bar,{depth:.09,bevelEnabled:false}),lume)
 }
 put(p,polar([[1.09,.025],[1.34,.115],[1.41,.01]]),black,7.18,-7.18)
 put(p,new T.CircleGeometry(1.12,64),date(),7.18,-7.18,.031)
 for(const [name,z,deg,start,w,shoulder,end] of [['hour',.39,56,3.35,.92,6.05,10.12],['minute',.91,-53,3.61,.49,13.1,15.44]] as const){
  const h=handAt(p,name,z,deg*tau/360)
  slab(h,mirror([[.62,-1],[w,start+.04]]),black,-.08,.16)
  slab(h,mirror([[w,start],[w*1.34,shoulder],[.025,end]]),lume,-.08,.16,.008)
  if(name==='minute'){
   const tail:Pair[]=Array.from({length:10},(_,i)=>[.94*Math.sin((i+.04)*Math.PI/18),-4.32-.94*Math.cos((i+.04)*Math.PI/18)])
   slab(h,mirror([...tail,[.41,-.65]]),black,-.08,.16)
  }
  coin(h,black,1.42,-.11,.27)
 }
 const s=handAt(p,'seconds',1.45,-222*tau/360)
 slab(s,mirror([[.73,-5.2],[.18,-1],[.17,3.35]]),black,-.06,.12)
 box(s,sharedStd({color:0xffffff,roughness:.6}),0,9.33,0,.31,12.1,.1)
 coin(s,black,.82,-.15,.48);coin(s,pvd,.44,.33,.21)
}

function square(half:number,r:number){
 const pts:Pair[]=[]
 for(let i=0;i<4;i++)for(let j=0;j<=16;j++){
  const a=(i+j/16)*tau/4
  pts.push([(i===0||i===3?1:-1)*(half-r)+r*Math.cos(a),(i<2?1:-1)*(half-r)+r*Math.sin(a)])
 }
 return pts
}
const plate=once(()=>engraving(31,31,c=>{
 c.strokeStyle=c.fillStyle='#77777b';c.lineWidth=.12;c.beginPath();c.roundRect(-14,-14,28,28,1.5);c.stroke()
 for(const y of [-9.7,-5.55,3.95])c.fillRect(-14,y,28,.12)
 c.textAlign='center';c.font='2.21px Arial';c.fillText('AVIATION TYPE',0,-11.1)
 c.font='1.48px Arial';c.textAlign='left';c.fillText('BR03A-BL-CE',-12.5,-6.86);c.fillRect(-1.1,-9.7,.12,4.15)
 c.save();c.translate(0,-.76);c.scale(2,2)
 c.translate(0,5.77);for(const path of [BELL,ROSS])c.fill(new Path2D(path),'evenodd')
 c.translate(0,-5.77);emblem(c);c.restore()
 c.font='1.43px Arial';c.textAlign='left'
 ;['CERAMIC [ZrO₂/Y₂O₃]','AUTOMATIC MOVEMENT','WATER RESISTANT 100M / 325FT','SWISS MADE'].forEach((line,i)=>c.fillText(line,-12.5,6.5+2*i,25))
}))
const cap=once(()=>engraving(5,5,c=>{
 c.fillStyle=c.strokeStyle='#aaaaae';c.scale(1.45,1.45);emblem(c)
}))
const mark=once(()=>engraving(20,4,c=>{
 c.font='bold 3.65px Arial';c.fillStyle='#88888a';c.fillText('BR',4,1.3)
}))
const tip=once(()=>engraving(10,6,c=>{
 c.font='bold 6px Arial';c.textAlign='center';c.fillStyle='#111115';c.fillText('BR',0,2.1)
}))
function frame(w:number){
 const s=new T.Shape()
 s.moveTo(-w,-5);s.lineTo(-w-3.9,-5);s.lineTo(-w-2.7,7.1)
 s.quadraticCurveTo(-w-2.25,11,-w+1.6,11);s.lineTo(w-1.6,11)
 s.quadraticCurveTo(w+2.25,11,w+2.7,7.1);s.lineTo(w+3.9,-5)
 s.lineTo(w,-5);s.lineTo(w,5.2);s.lineTo(3,5.2)
 s.quadraticCurveTo(3,6.3,2.3,6.3);s.lineTo(-2.3,6.3)
 s.quadraticCurveTo(-3,6.3,-3,5.2);s.lineTo(-w,5.2);s.closePath()
 return s
}
function instrument(a:number,b:number){
 const root=new T.Group()
 slab(root,square(20.24,4.75),ceramic,1.13,5.68,.26)
 const opening:Pair[]=Array.from({length:128},(_,i)=>[17.7*Math.cos(i*tau/128),17.7*Math.sin(i*tau/128)])
 put(root,shapeWithHoles(square(19.43,3.94),[opening],.35,1.04),ceramic,0,0,7.01)
 slab(root,square(19.98,4.55),black,.71,.18,.09)
 slab(root,square(19.67,4.28),ceramic,.18,.44,.18)
 const back=groupAt(root);back.rotation.y=Math.PI
 put(back,new T.PlaneGeometry(31,31),plate(),0,0,.008)
 for(const p of [root,back])for(const x of [-1,1])for(const y of [-1,1]){
  const g=groupAt(p,x*16.07,y*16.07,p===root?8.4:0,x*y*tau/8)
  coin(g,MAT.darkVoid,1.69,-.06,.07);coin(g,ceramic,1.55,.01,.051)
  box(g,MAT.darkVoid,0,0,.065,3.08,.29,.013)
 }
 put(root,polar([[16.32,7.5],[17.38,10.1],[17.4,10.15],[17.92,10.38],[17.96,10.38],
  [19.51,10.38],[19.55,10.37],[20.47,9.61],[20.48,9.57],[20.48,8.12]]),ceramic)
 coin(root,MAT.crystal,17.66,10.13,.47).renderOrder=1
 const crown=flutedCrown(root,{x:20.44,z:4.43,radius:3.19,length:3.46,neck:2.66,neckLen:.85,flutes:36,cut:.29,dome:.36,body:pvd})
 for(let i=0;i<4;i++){
  const z=1.22+.51*i
  put(crown,polar([[3.12,z+.29],[3.5,z],[3.12,z-.29]],36,.32,360),pvd)
 }
 put(crown,new T.PlaneGeometry(5,5),cap(),0,0,3.47)
 for(const side of [-1,1]){
  const end=groupAt(root,0,0,0,side===1?0:Math.PI)
  for(const sign of [-1,1]){
   const lug=groupAt(end,sign*13.9,0,0)
   lug.rotation.y=Math.PI/2
   slab(lug,[[-1.65,20],[-1.65,23],[-2.04,24.22],[-2.83,24.83],[-4.16,24.83],[-5.3,24.1],[-6.22,21.61],[-6.22,20]],ceramic,-1.74,3.48,.17)
   const pin=groupAt(lug,-3.49,23,sign*1.915)
   if(sign<0)pin.rotation.y=Math.PI
   coin(pin,black,.75,-.04,.06);coin(pin,MAT.darkVoid,.49,.02,.012)
  }
 }
 face(root)
 fitBand(root,a,b,(band,a,b)=>{
  for(const side of [-1,1]){
   const end=groupAt(band,0,side*22.18,3.49)
   end.name='band-end'
   box(end,rubber,0,0,.01,23.98,4.64,3.21,.64)
  }
  const path=new BandPath(wristCurve(a,b,23,3.49,2.08))
  const spread=(s:number)=>Math.max(0,1-(s-2.6)/37)
  buildStrap(band,{path,width:24,buckleWidth:22,thick:3.2,material:rubber,tail:39,keepers:[{at:14,length:5,thick:1.3},{at:23,length:5,thick:1.3}],
   resin:{half:s=>s<2.6?12:11+4.7*spread(s),steps:[2.5,2.6,39.6],edge:.19,
    relief:(x,s)=>Math.abs(x)<7.45+4.55*spread(s)?0:-.48},
   holes:{pitch:6.25,before:3,after:4,shape:()=>slotShape(6.6,3.15)},
   buckle:{metal:pvd,bow:()=>0,bar:5.8,frame:{shape:frame,reach:6.28,rim:.23},depth:2.16,square:true,prong:5.1,mark:{material:mark(),w:20,h:4,y:8.25}}
  })
  // Follow the loose tail, including its bend as the pin comes free.
  const stations:number[]=[]
  const stamp=grid(1,16,(u,v)=>{
   const offset=35-6*v,p=path.above(path.length-offset,3.2*1.48+.048)
   stations.push(path.length+offset)
   return [5-10*u,-p.y,p.z]
  })
  stamp.setAttribute('station',new T.Float32BufferAttribute(stations,1))
  put(band.getObjectByName('band-6')!,stamp,tip())
 })
 return root
}
export const models:Models={
 'bell-ross-br03':instrument
}
