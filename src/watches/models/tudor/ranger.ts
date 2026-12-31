import * as T from 'three'
import {buildBracelet} from '../../bracelet.ts'
import {BandPath} from '../../links.ts'
import {buildLugs,traced} from '../../case.ts'
import {foldOver,type ClaspStyle} from '../../clasp.ts'
import {inscription,signature} from '../../dial-print.ts'
import {box,coin,flutedCrown,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau,type Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {MAT,canvasTex,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {BRAND,NAME,TWELVE,THREE,SIX,NINE} from '../../print/ranger-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const satin=metal('steel','satin'),turned=metal('steel','turned'),lume=MAT.creamLume
const edge=traced([[0,19.5],[4,19.08],[8,17.78],[12,16.2],[16,14.65],[20,13.25],[22,12.55],[23.5,11.9]])
const top=(y:number)=>8.76-3.75*(y/23.5)**2-.48*(y/23.5)**12

const stamp=once(()=>sharedStd({transparent:true,map:canvasTex(512,128,c=>{
 c.fillStyle='#464548'
 signature(c,'TUDOR',256,64,460,98)
})}))

// The Ranger has a signed crossbar and a rounded thumb lip on the safety.
const tFit:ClaspStyle={half:14.8,build(space){
 const w=space.width/2+.4,mid=w*.52,{top}=space,low=space.low+.5,end=15.6
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-w,w],s:[-end,9],top:top+.62,low,face:satin,edge:MAT.steel,bevel:.2})
 const recess=(x:number)=>Math.min(9,6.72+2.4*(x/mid)**2)
 cover.tile({x:[-mid,mid],s:[-end,recess],top:top+.81,low:top+.5,face:satin,bevel:.12})
 cover.tile({x:[-mid,mid],s:[recess,9.01],top:top+.64,low:top+.55,face:MAT.darkVoid})
 cover.done()
 const lock=space.piece('clasp-lock',6,end,top,-1.9)
 lock.tile({x:[-w,w],s:[9.12,end],top:top+.63,low,face:satin,edge:MAT.steel,bevel:.2})
 lock.tile({x:[-mid,mid],s:[x=>7.35+1.8*(x/mid)**2,12.95],top:top+1.12,low:top+.85,face:satin,edge:MAT.steel,bevel:.1})
 lock.tile({x:[-mid,mid],s:[9.2,12.95],top:top+.95,low:top+.5,face:satin})
 lock.tile({x:[-mid,mid],s:[13.06,end],top:top+1.22,low:top+.5,face:satin,edge:MAT.steel,bevel:.24})
 lock.decal(stamp(),6.7,1.68,11,top+1.13)
 lock.done()
 foldOver(space,end)
}}

const dial=once(()=>{
 const map=dialCanvas(2048,15.75,c=>{
  c.fillStyle='#111112'
  c.fillRect(-16,-16,32,32)
  const random=seeded(79950)
  c.fillStyle='rgba(200,195,180,.08)'
  for(let i=0;i<170000;i++)c.fillRect(random()*32-16,random()*32-16,.026,.026)
  c.fillStyle='#f4f0db'
  for(let i=0;i<60;i++){
   const w=i%5?.084:.29
   c.fillRect(-w/2,-15.07,w,1)
   c.rotate(tau/60)
  }
  for(const path of [BRAND,NAME])c.fill(new Path2D(path),'evenodd')
  for(const s of [-1,1]){
   c.save();c.rotate(-s*.203)
   inscription(c,s<0?'SWISS':'MADE',13.49,1.96,.44,12)
   c.restore()
  }
 })
 return sharedStd({map,roughness:.82,envMapIntensity:.035})
})

function face(root:T.Group){
 const p=groupAt(root,0,0,8.5)
 put(p,new T.CircleGeometry(15.75,256),dial())
 for(const {outer,holes} of [...TWELVE,...THREE,...SIX,...NINE])
  put(p,shapeWithHoles(outer,holes,.07,0),lume,0,0,.01)
 for(let i=1;i<12;i++)if(i%3)
  box(groupAt(p,0,0,0,i*tau/12),lume,0,12.15,.045,.92,3.05,.08,.012)

 const steel=metal('steel','hand')
 function blade(g:T.Group,outline:Pair[],inset:Pair[]){
  put(g,shapeWithHoles(mirror(outline),[mirror(inset)],.12,.012),steel)
  slab(g,mirror(inset),lume,.015,.098,.005)
 }
 const hour=handAt(p,'hour',.66,55*tau/360)
 blade(hour,[[.58,.48],[.58,4.74],[1.68,5.56],[1.02,7.38],[.035,9.38]],
  [[.34,1.94],[.34,4.88],[1.39,5.65],[.8,7.25],[.03,8.87]])
 coin(hour,steel,1.47,0,.14)
 const minute=handAt(p,'minute',1.1,-64*tau/360)
 blade(minute,[[.64,.5],[.64,10.98],[.045,14.08]],[[.4,1.92],[.4,10.83]])
 coin(minute,steel,1.15,0,.15)
 const seconds=handAt(p,'seconds',1.54,141*tau/360)
 slab(seconds,mirror([[.22,-4.52],[.11,7.96]]),steel,0,.09)
 blade(seconds,[[.62,7.83],[.62,10.06],[.34,10.36]],[[.44,8.02],[.44,9.97],[.25,10.18]])
 slab(seconds,mirror([[.16,10.32],[.12,14.05]]),sharedStd({color:0xa21c19,roughness:.5}),0,.1)
 coin(seconds,steel,.82,0,.21)
 coin(seconds,turned,.4,.21,.23)
}

const engraving=once(()=>sharedStd({transparent:true,map:canvasTex(2048,2048,c=>{
 c.translate(1024,1024)
 c.font='bold 105px Georgia,serif'
 c.textBaseline='middle'
 c.textAlign='center'
 c.lineWidth=8
 const legend='◆ TUDOR GENEVE ◆ CALIBRE MANUFACTURE '
 const widths=[...legend].map(ch=>c.measureText(ch).width+8)
 const total=widths.reduce((a,b)=>a+b)
 for(let i=0;i<2*legend.length;i++){
  const j=i%legend.length,half=tau*widths[j]/(4*total)
  c.rotate(half)
  for(const dy of [4,-3]){
   c.fillStyle=c.strokeStyle=dy>0?'#eeeeeb':'#626366'
   if(legend[j]==='◆'){
    c.beginPath();c.moveTo(-34,dy-931);c.lineTo(34,dy-931)
    c.quadraticCurveTo(34,dy-866,0,dy-850);c.quadraticCurveTo(-34,dy-866,-34,dy-931);c.stroke()
   }else c.fillText(legend[j],0,dy-890)
  }
  c.rotate(half)
 }
})}))

function ranger(a:number,b:number){
 const root=new T.Group()
 put(root,polar([[15.85,1.97],[15.85,.82],[15.29,.14]],144,.22),turned)
 put(root,polar([[15.34,.16],[14.98,.03],[12.52,.03],[12.45,.1],[12.38,0],[0,0]]),satin)
 put(root,new T.RingGeometry(12.56,15,256),engraving(),0,0,.017).rotation.y=Math.PI
 put(root,polar([[15.5,8.78],[19.26,8.78],[19.5,8.54],[19.5,2.58],[19.15,2.24],[15.5,1.86],[0,1.86]]),metal('steel','satinAcross'))
 buildLugs(root,{inner:10,length:23.5,clip:19.1,edge,top,bottom:y=>2.34-1.26*(y/23.5)**2,
  bevel:.34,fall:0,belly:.05,face:satin,flank:metal('steel','satinAcross')})
 put(root,polar([[15.63,8.48],[16.32,10.84],[16.91,10.84]]),turned)
 put(root,polar([[16.84,10.73],[16.84,11.02],[17.04,11.06],[19.24,9.95]]),turned)
 put(root,polar([[19.24,9.95],[19.38,9.78],[19.38,8.92],[19.21,8.76]]),MAT.steel)
 put(root,polar([[0,12],[6,11.92],[12,11.68],[16.45,11.36],[16.85,11.11],[16.85,10.82]]),MAT.crystal).renderOrder=1
 const crown=flutedCrown(root,{x:19.23,z:5.59,radius:3.32,length:3.32,flutes:36,cut:.23,dome:.38,body:satin,cap:turned})
 for(let i=0;i<5;i++){
  const petal=groupAt(crown,0,0,3.32,i*tau/5)
  for(const r of [.88,.42])
   put(petal,new T.TorusGeometry(r,.09,6,24,tau*.62).rotateZ(-.06*tau),MAT.steel,0,r*1.27)
  slab(groupAt(petal,0,0,0,tau/10),[[-.25,1.5],[.25,1.5],[0,2.23]],MAT.steel,0,.1,.02)
 }
 coin(crown,MAT.steel,.32,3.32,.12)
 face(root)
 const side={width:4.9,face:satin,edge:MAT.steel,side:MAT.steel}
 fitBand(root,a,b,(band,a,b)=>buildBracelet(band,{
  path:new BandPath(wristCurve(a,b,23.1,2.54,1.95)),pitch:7.7,thick:3.3,arch:.38,roll:.7,taper:16/19.9,
  columns:[{...side,x:-7.5},{x:0,width:10.1,face:satin,edge:MAT.steel,phase:.5,lift:.06},{...side,x:7.5}],
  endLink:{from:13,top:y=>top(y)-.14,bend:17.1,joint:21.5},clasp:tFit
 }))
 return root
}

export const models:Models={
 'tudor-ranger-39':ranger
}
