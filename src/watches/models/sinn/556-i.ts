import * as T from 'three'
import {calendarTex} from '../../calendar.ts'
import {buildLugs,squareGuard,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {box,coin,flutedCrown,groupAt,handAt,polar,put,slab,tau} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {LOGO,AUTO} from '../../print/sinn-556-print.ts'
import {blackCalf,buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const satin=MAT.steelSatin,turned=metal('steel','turned'),black=sharedStd({color:0x17161c,roughness:.53})
const white=sharedStd({color:0xffffff,roughness:.48,envMapIntensity:.44})
const dial=once(()=>sharedStd({roughness:.31,envMapIntensity:.055,map:dialCanvas(2048,15.34,c=>{
 c.fillStyle='#070709';c.fillRect(-16,-16,32,32)
 c.fillStyle='white'
 for(let i=0;i<60;i++){
  if(i%5)c.fillRect(-.12,-14.95,.24,1.17)
  c.rotate(tau/60)
 }
 for(const path of [LOGO,AUTO])c.fill(new Path2D(path),'evenodd')
 c.font='bold 10px Arial';c.textAlign='center'
 for(const side of [-1,1]){
  c.save();c.rotate(-side*.196);c.translate(0,13.18);c.scale(.082,.066)
  c.fillText(side<0?'Made in':'Germany',0,0);c.restore()
 }
})}))
const date=once(()=>sharedStd({roughness:.52,map:calendarTex(390,280,{date:8},(c,roll)=>{
 c.fillStyle='#17161b';c.fillRect(0,0,390,280)
 c.font='261px Arial';c.textAlign='center';c.fillStyle='white'
 roll('date',[0,0,390,280],n=>c.fillText(String(n),195,234,338))
})}))
function face(root:T.Group){
 const p=groupAt(root,0,0,8.05)
 put(p,new T.CircleGeometry(15.34,192),dial())
 for(let i=0;i<12;i++){
  const at=groupAt(p,0,0,0,i*tau/12),inner=i===9?11.71:11
  box(at,MAT.whiteLume,0,(inner+15)/2,.047,.87,15-inner,.09,.012)
 }
 box(p,MAT.darkVoid,10.12,0,.059,2.95,2.14,.115,.06)
 put(p,new T.PlaneGeometry(2.65,1.87),date(),10.12,0,.123)
 for(const [name,z,angle,start,end,w] of [['hour',.4,56,3.46,8.18,.82],['minute',.94,-49,4,12.87,.62]] as const){
  const h=handAt(p,name,z,angle*tau/360)
  box(h,black,0,start/2,0,w*1.84,start+.05,.16,.018)
  slab(h,[[-w,start],[-w,end-2.6],[0,end],[w,end-2.6],[w,start]],MAT.whiteLume,-.08,.16,.01)
  coin(h,black,1.04,-.1,.23)
 }
 const s=handAt(p,'seconds',1.48,135*tau/360)
 box(s,black,0,-1.1,0,.39,6.1,.14)
 slab(s,[[-.2,1.9],[-.116,13.34],[.116,13.34],[.2,1.9]],white,-.07,.14,.01)
 coin(s,black,.81,-.13,.44);coin(s,satin,.23,.31,.16)
}

const ring=once(()=>engraving(32,32,c=>{
 c.textAlign='center';c.font='bold 1px Arial'
 const line='SINN SPEZIALUHREN   •   EDELSTAHL   •   WASSERDICHT 20 BAR   •   556   •   '
 for(const ch of line){c.fillText(ch,0,-13.86);c.rotate(tau/line.length)}
}))
const mark=once(()=>engraving(8,3,c=>{
 c.translate(.28,6.85);c.fill(new Path2D(LOGO),'evenodd')
}))
function back(root:T.Group){
 const p=groupAt(root);p.rotation.y=Math.PI
 put(p,polar([[12,-.96],[12,-.19],[12.28,0],[15.51,0],[16.29,-.46],[17.88,-1.8],[17.88,-2.53]]),turned)
 put(p,new T.PlaneGeometry(32,32),ring(),0,0,.01)
 for(let i=0;i<6;i++)box(groupAt(p,0,0,0,i*tau/6),black,0,15.29,-.028,1.34,.43,.07)
 coin(p,satin,12.25,-2.12,.4)
 const gold=metal('gilt','turned')
 for(const [x,y,r] of [[-5,4,4],[2,6,2.8],[6,2,3.8],[-6,-3,2.7],[1,-6,3.6]]){
  put(p,polar([[.72*r,-.17],[.72*r,0],[r,0],[r,-.17]],48,.16),gold,x,y,-1.51)
  const wheel=new T.Shape()
  wheel.absarc(0,0,.91*r,0,tau,false)
  for(let j=0;j<5;j++){
   const slot=new T.Path(),a=j*tau/5,b=(j+1)*tau/5
   slot.absarc(0,0,.77*r,a+.07,b-.07,false)
   slot.absarc(0,0,.85,b-.21,a+.21,true)
   slot.closePath();wheel.holes.push(slot)
  }
  put(p,new T.ExtrudeGeometry(wheel,{depth:.07,bevelEnabled:false}),turned,x,y,-1.48)
  coin(p,turned,.76,-1.5,.11,x,y);coin(p,black,.46,-1.39,.07,x,y)
  coin(p,metal('violet','polish'),.28,-1.32,.05,x,y)
 }
 put(p,new T.RingGeometry(3,11.72,96,1,Math.PI,Math.PI),turned,0,0,-.89)
 coin(p,turned,3.16,-1.23,.46);coin(p,satin,1.58,-.77,.13)
 put(p,new T.PlaneGeometry(8,3),mark(),0,-7.6,-.86)
 coin(p,MAT.crystal,12.1,-.59,.25).renderOrder=1
}
const calf=once(()=>sharedStd({roughness:.62,bumpMap:blackCalf().bumpMap,bumpScale:.74,map:canvasTex(512,2048,c=>{
 c.fillStyle='#121316';c.fillRect(0,0,512,2048)
 c.lineCap='round';c.setLineDash([42,21]);c.lineWidth=7;c.strokeStyle='#ece8da'
 for(const x of [35,477]){c.beginPath();c.moveTo(x,0);c.lineTo(x,2048);c.stroke()}
})}))
const lining=sharedStd({color:0xc1a27a,roughness:.79})
function instrument(a:number,b:number){
 const root=new T.Group()
 const edge=traced([[0,19.2],[4,18.78],[8,17.46],[10,16.4],[12,15.11],[14,14.04],[16,13.18],[18,12.5],[20,11.99],[22.75,11.66]])
 put(root,polar([[17,8.26],[19.16,8.26],[19.2,8.12],[19.2,2.5],[17.82,2.12],[16,1.82]]),satin)
 buildLugs(root,{edge,inner:10.05,length:22.75,clip:18.96,face:satin,flank:satin,tip:.38,bevel:.11,
  top:traced([[0,8.28],[11,8.26],[16,7.58],[20,6.34],[22.75,4.89]]),
  bottom:traced([[0,2.56],[15,2.46],[20,1.55],[22.75,.75]]),guard:squareGuard(edge,20.62,3.02,4.37,7.48,1.1)})
 put(root,polar([[15.16,8.02],[15.74,10.41],[16.16,10.51],[16.4,10.72],[18.82,10.72],[19.25,10.38],[19.25,8.58],[19,8.3],[18.5,8.18]]),turned)
 coin(root,MAT.crystal,16.07,10.52,.48).renderOrder=1
 const crown=flutedCrown(root,{x:19.04,z:5.48,radius:2.87,length:4.42,flutes:12,cut:.37,dome:.6,body:satin})
 put(crown,new T.PlaneGeometry(3.8,3.8),monogram(),0,0,4.43)
 face(root);back(root)
 fitBand(root,a,b,(band,a,b)=>{
  for(const side of [-1,1]){
   const end=groupAt(band,0,side*18.27,3.45)
   end.name='band-end'
   put(end,new T.CylinderGeometry(.72,.72,18.66,24).rotateZ(Math.PI/2),satin)
  }
  buildStrap(band,{
   path:new BandPath(wristCurve(a,b,19.65,3.6,1.91)),width:20,buckleWidth:18,thick:2.92,padding:.54,rolled:true,
   holes:{pitch:6,before:3,after:4,shape:()=>new T.CircleGeometry(.86,24)},
   material:calf(),lining,
   buckle:{metal:satin,bow:x=>.42*(1-x*x),bar:2.85,depth:1.66,square:true,mark:{material:mark(),w:5.7,h:2.12,y:6.98}}
  })
 })
 return root
}
const monogram=once(()=>engraving(3.8,3.8,c=>{
 c.font='italic bold 3px Georgia';c.textAlign='center';c.fillText('S',0,1)
}))
export const models:Models={
 'sinn-556-i':instrument
}
