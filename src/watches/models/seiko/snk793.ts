import * as T from 'three'
import {snkCase} from '../snk809.ts'
import {buildBracelet} from '../../bracelet.ts'
import {BandPath} from '../../links.ts'
import {dialCode,seikoMark} from '../../brands/seiko-diver.ts'
import {fitted,WEEKDAYS,windowTex} from '../../calendar.ts'
import {engraving,foldOver,type ClaspStyle} from '../../clasp.ts'
import {box,facets,coin,groupAt,handAt,mirror,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {dialCanvas,MAT,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {SHIELD} from '../../print/snk793-print.ts'
import {sunray} from '../../sunray.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const white=sharedStd({color:0xf4f4f4,roughness:.5})
const silver=metal('steel','hand')
function badge(c:CanvasRenderingContext2D){
 c.fillStyle=c.strokeStyle='#fff'
 seikoMark(c,0,-6.4,6.25)
 c.fill(new Path2D(SHIELD),'evenodd')
}
const stamp=once(()=>engraving(12,7,c=>{
 c.scale(1.65,1.65);c.translate(0,5.35)
 c.fillStyle=c.strokeStyle='#fff'
 seikoMark(c,0,-6.4,6.25)
 c.lineWidth=.1
 c.stroke(new Path2D(SHIELD))
}))
const clasp:ClaspStyle={half:13,build(space){
 const w=space.width/2+.45,{top}=space,low=space.low+.3
 const cover=space.piece('clasp-cover',12,-13,top,-1.5)
 cover.tile({x:[-w,w],s:[-13,13],top:top+.6,low,face:metal('steel','satin'),edge:MAT.steel,bevel:.32})
 cover.decal(stamp(),12,7,7,top+.6)
 cover.pushers(1,(top+low)/2,w+.1,[.9,5.4,1.5],MAT.steel)
 for(const side of [-1,1])for(const s of [-10.5,-8,-5.5,6.5]){
  put(cover.mount(s,(top+low)/2,side*(w+.01)),new T.CircleGeometry(.39,20).rotateY(side*Math.PI/2),MAT.darkVoid)
 }
 cover.done()
 foldOver(space,13)
}}

const dial=once(()=>sunray(dialCanvas(2048,14.65,c=>{
 c.fillStyle='#fff'
 for(let i=0;i<60;i++){
  const major=i%5===0
  c.fillRect(major?-.14:-.045,-14.22,major?.28:.09,major?1.32:.86)
  c.rotate(tau/60)
 }
 c.textAlign='center'
 c.font='600 .82px Arial'
 for(const [i,line] of ['AUTOMATIC','21 JEWELS'].entries()){
  c.save();c.translate(0,6.78+i*.94);c.scale(5.35/c.measureText(line).width,1)
  c.fillText(line,0,0);c.restore()
 }
 const code=(s:string,x:number)=>dialCode(c,[...s].map((l,i):[string,number]=>[l,x+i*.32]),13.05)
 code('7S26-',-2.6);code('02F4 R 2',1.2)
}),{shade:new T.Color('#0d142a'),highlight:new T.Color('#345298'),lettering:new T.Color('#e0e6ed')}))
const logo=once(()=>sharedStd({alphaMap:dialCanvas(768,3.5,c=>{c.translate(0,5.35);badge(c)}),transparent:true,metalness:.4,roughness:.32}))
const calendar=once(()=>sharedStd({map:windowTex(7.1,2.22,{weekday:6,date:7},(c,roll)=>{
 c.fillStyle='#f7f7f3';c.fillRect(-4,-2,8,4)
 const font='600 200px Arial'
 roll('weekday',[-3.55,-1.11,4.15,2.22],v=>{
  c.fillStyle=v===0?'#bc2424':v===6?'#18799a':'#11131a'
  fitted(c,WEEKDAYS[v],[-3.3,.34],.74,1.5,font,'TUE')
 })
 c.fillStyle='#11131a';c.fillRect(.55,-1.11,.05,2.22)
 roll('date',[.6,-1.11,2.95,2.22],v=>fitted(c,String(v),v>9?[.87,3.29]:[1.45,2.72],.74,1.5,font,v>9?'15':'8'))
}),roughness:.8,envMapIntensity:.32}))

function snk793(a:number,b:number){
 const root=new T.Group(),top=snkCase(root,true)
 const p=groupAt(root,0,0,8.4)
 put(p,new T.CircleGeometry(14.65,192),dial()).castShadow=false
 put(p,new T.PlaneGeometry(7,7),logo(),0,5.35,.09).castShadow=false
 for(let i=0;i<12;i++){
  const at=groupAt(p,0,0,0,-i*tau/12)
  coin(at,MAT.lumeGreen,.37,.01,.1,0,13.18)
  if(i===3)continue
  const inner=i%3?9.55:8.92
  if(i===0){
   slab(at,mirror([[.78,inner],[1.17,12.8]]),silver,.02,.21,.04)
   facets(at,[[[-.18,inner,.29],[.18,inner,.29],[.26,12.8,.29],[-.26,12.8,.29]]],MAT.steel)
   for(const side of [-1,1]){
    const face:[number,number,number][]=[[side*.18,inner,.29],[side*.78,inner,.4],[side*1.17,12.8,.4],[side*.26,12.8,.29]]
    facets(at,[side>0?face:face.reverse()],silver)
   }
  }else{
   const bar=at,w=.69
   box(bar,MAT.steel,0,(inner+12.8)/2,.12,2*w,12.8-inner,.24,.05)
   // Two polished bevels catch the light independently of the flat centre.
   for(const sign of [-1,1]){
    const x=sign*w,y0=sign>0?inner:12.8,y1=inner+12.8-y0
    facets(bar,[[[0,y0,.38],[x*.64,y0,.38],[x*.64,y1,.38],[0,y1,.38]],
     [[x*.64,y0,.38],[x,y0,.23],[x,y1,.23],[x*.64,y1,.38]]],MAT.steel)
   }
  }
 }
 const frame=new T.Shape()
 frame.moveTo(-3.32,-1.52);frame.lineTo(3.32,-1.52)
 frame.absarc(3.32,-.85,.67,-tau/4,0);frame.absarc(3.32,.85,.67,0,tau/4)
 frame.absarc(-3.32,.85,.67,tau/4,tau/2);frame.absarc(-3.32,-.85,.67,tau/2,3*tau/4)
 put(p,new T.ExtrudeGeometry(frame,{depth:.1,bevelSize:.09,bevelThickness:.08}),silver,8.42,0,.06)
 put(p,new T.PlaneGeometry(7.1,2.22),calendar(),8.42,0,.25).castShadow=false
 for(const [name,z,angle,len,w,start] of [['hour',.56,53,7.9,.69,3.05],['minute',.95,-64,12.95,.54,3.6]] as const){
  const hand=handAt(p,name,z,angle*tau/360)
  const outer=mirror([[w-.1,.36],[w,len-.4],[w-.25,len-.12],[.04,len]])
  const light=mirror([[w-.28,start],[w-.28,len-.62]])
  put(hand,shapeWithHoles(outer,[light],.12),silver)
  slab(hand,light,MAT.lumeGreen,.01,.09,.01)
  coin(hand,silver,.95,0,.13)
 }
 const seconds=handAt(p,'seconds',1.35,0)
 slab(seconds,mirror([[.17,-3],[.105,.4],[.046,12.5]]),white,0,.07,.012)
 coin(seconds,white,.62,0,.12)
 coin(seconds,MAT.darkVoid,.26,.12,.08)
 const satin=metal('steel','satin')
 fitBand(root,a,b,(band,a,b)=>buildBracelet(band,{
  path:new BandPath(wristCurve(a,b,21.4,2.25,1.95)),
  pitch:6.65,thick:3.3,arch:.38,roll:.7,taper:16/18,
  columns:[-1,0,1].map(side=>side
   ? {x:side*6.975,width:4.05,face:satin,side:MAT.steel,edge:MAT.steel}
   : {x:0,width:9.9,face:satin,edge:MAT.steel,phase:.35,lift:.06,bevel:.46}),
  endLink:{from:16.8,bend:15.4,top:y=>top(y)-.14},clasp
 }))
 return root
}

export const models:Models={
 'seiko-snk793':snk793
}
