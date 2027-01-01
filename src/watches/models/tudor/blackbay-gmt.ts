import * as T from 'three'
import {blackbay} from '../blackbay.ts'
import {figures,windowTex} from '../../calendar.ts'
import {engraving as etch,foldOver,type ClaspStyle} from '../../clasp.ts'
import {metal} from '../../metal.ts'
import {along,inscription,signature} from '../../dial-print.ts'
import {box,groupAt,handAt,mirror,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import {MAT,dialCanvas,once,sharedStd} from '../../materials.ts'
import {HOURS,SHIELD} from '../../print/bb-gmt-print.ts'
import type {Models} from '../../index.ts'

const insert=once(()=>{
 const map=dialCanvas(2048,19.88,c=>{
  c.fillStyle='#233e55';c.fillRect(-20,-20,40,20)
  c.fillStyle='#84242c';c.fillRect(-20,0,40,20)
  c.fillStyle='#eceae4'
  c.beginPath();c.moveTo(-1.68,-19.5);c.lineTo(1.68,-19.5);c.lineTo(0,-16.66);c.fill()
  for(const path of HOURS)c.fill(new Path2D(path),'evenodd')
  c.rotate(-tau/24)
  for(let h=1;h<24;h+=2){
   c.rotate(tau/12)
   c.beginPath();c.arc(0,-17.06,.47,0,tau);c.fill()
  }
 })
 return sharedStd({map,roughness:.52,metalness:.24,envMapIntensity:.42})
})

const dial=once(()=>{
 const map=dialCanvas(2048,13.7,c=>{
  c.fillStyle='#030305';c.fillRect(-14,-14,28,28)
  c.fillStyle=c.strokeStyle='#efefed'
  c.lineWidth=.09;c.beginPath();c.arc(0,0,12.89,0,tau);c.stroke()
  for(let i=0;i<60;i++){
   if(i%5)c.fillRect(-.045,-12.9,.09,1.08)
   else c.fillRect(-.28,-12.9,.56,i%15?1:.52)
   c.rotate(tau/60)
  }
  c.save();c.scale(1/1.055,1/1.055);c.fill(new Path2D(SHIELD),'evenodd');c.restore()
  signature(c,'TUDOR',0,-4.84,5.35,.95,4)
  inscription(c,'GENEVE',-3.9,3.44,.48,14)
  inscription(c,'GMT',4.91,2.12,.68,12)
  inscription(c,'CHRONOMETER',6.08,7.05,.49,14)
  inscription(c,'OFFICIALLY CERTIFIED',6.96,10.1,.54,14)
  inscription(c,'SWISS MADE',13.25,3.55,.33,14)
 })
 return sharedStd({map,roughness:.72,metalness:.24,envMapIntensity:.08})
})

const date=once(()=>{
 const map=windowTex(2.6,1.93,{date:28},(c,roll)=>{
  c.fillStyle='#f4f3ef';c.fillRect(-1.3,-.965,2.6,1.93)
  c.strokeStyle='#111'
  roll('date',[-1.3,-.965,2.6,1.93],value=>figures(c,value,{x:0,y:0,height:1.48,pen:.18,one:1.04,two:2.29,gap:.17}))
 })
 return sharedStd({map,roughness:.65,envMapIntensity:.2})
})

const engraving=once(()=>{
 const map=dialCanvas(2048,14,c=>{
  c.fillStyle='#44474b'
  c.strokeStyle=c.fillStyle;c.lineWidth=.09
  c.beginPath();c.arc(0,0,11.45,0,tau);c.stroke()
  for(const a of [0,180]){
   along(c,'CALIBRE MANUFACTURE',a-58,a+50,12.35,'1.35px Georgia')
   along(c,'TUDOR GENEVE',a+58,a+114,12.35,'1.35px Georgia')
   for(const at of [a+54,a+118]){
    c.save();c.rotate(at*tau/360);c.translate(0,-6.9);c.scale(.8,.8)
    c.fill(new Path2D(SHIELD),'evenodd');c.restore()
   }
  }
 })
 return sharedStd({map,transparent:true,depthWrite:false})
})

const red=sharedStd({color:0xb01f2a,roughness:.45})
function details(face:T.Group,root:T.Group){
 box(face,MAT.darkVoid,10.57,0,.045,2.95,2.28,.08,.04)
 put(face,new T.PlaneGeometry(2.6,1.93),date(),10.57,0,.09)
 const gmt=handAt(face,'gmt',.48,-152.7*tau/360)
 const outline=mirror([[.11,.4],[.11,10.89],[1.1,11.88],[.12,12.86],[.12,13.42]])
 const fill=[[0,11.1],[.78,11.88],[0,12.66],[-.78,11.88]] as [number,number][]
 put(gmt,shapeWithHoles(outline,[fill],.12,.012),red)
 slab(gmt,fill,MAT.whiteLume,.11,.04,.01)
 const back=groupAt(root,0,0,-.001);back.rotation.y=Math.PI
 put(back,new T.RingGeometry(11.3,14,192),engraving())
}

// Original safety catch with a polished hinge and projecting shield tongue.
const signed=once(()=>etch(7,2,c=>signature(c,'TUDOR',0,0,6,1.04,4)))
const clasp:ClaspStyle={half:14.8,build(space){
 const w=space.width/2+.4,{top}=space,low=space.low+.5,joint=9,end=15.6
 const satin=metal('steel','satin'),polish=metal('steel','polish')
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-w,w],s:[x=>-end-1.4+1.4*T.MathUtils.smoothstep(Math.abs(x),w*.35,w),joint-.06],top:top+.62,low,face:satin,edge:polish,bevel:.24})
 cover.done()
 const lock=space.piece('clasp-lock',6,end,top,-1.9)
 lock.tile({x:[-w,w],s:[joint+.06,end],top:top+.62,low,face:satin,edge:polish,bevel:.24})
 lock.tile({x:[-3.7,3.7],s:[end-2.7,end+.15],top:top+1.02,low:top+.45,face:polish,bevel:.28})
 lock.tile({x:[-3.7,3.7],s:[joint+.1,end-2.78],top:top+.84,low:top+.45,face:satin,edge:polish,bevel:.13})
 lock.tile({x:[-3.6,3.6],s:[x=>joint-3.8+3.6*(Math.abs(x)/3.6)**1.55,joint+.12],top:top+.92,low:top+.68,face:polish,bevel:.08})
 lock.decal(signed(),7,2,joint+2,top+.84)
 lock.done()
 foldOver(space,end)
}}

export const models:Models={
 'tudor-bb-gmt':(a,b)=>blackbay(a,b,{insert:insert(),dial:dial(),details,clasp})
}
