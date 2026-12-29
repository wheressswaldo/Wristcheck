import * as T from 'three'
import {buildLugs,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {box,coin,flutedCrown,grid,groupAt,handAt,polar,put,slab,tau,wire} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,dialCanvas,once,sharedStd} from '../../materials.ts'
import {inscription} from '../../dial-print.ts'
import {blackCalf,buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {steel,steelSatin,creamLume}=MAT
const lining=sharedStd({color:0xb9a992,roughness:.8})
const ink=sharedStd({color:0x19191a,metalness:.32,roughness:.32})
const leather=once(()=>sharedStd({color:0x171719,bumpMap:blackCalf().bumpMap,bumpScale:.23,roughness:.49,envMapIntensity:.58}))
const radius=16.2
const dial=once(()=>sharedStd({roughness:.6,envMapIntensity:.39,map:dialCanvas(2048,radius,c=>{
 c.fillStyle='#e5e4e7';c.fillRect(-17,-17,34,34)
 c.fillStyle='#202023'
 for(let i=0;i<60;i++){
  c.save();c.rotate(i*tau/60)
  const w=i%15===0?.15:i%5===0?.085:.079
  if(i%5)c.fillRect(-w/2,-14.61,w,1.24)
  else c.fillRect(-w/2,-15.85,w,7.57)
  c.restore()
 }
 inscription(c,'JUNGHANS',-5,7.46,.39,17)
 c.save();c.scale(.01,.01);c.font='87px Arial';c.textAlign='center'
 for(const [i,ch] of [...'design'].entries())c.fillText(ch,(i-2.5)*104,-369)
 c.restore()
 for(const [i,ch] of [...'MADE IN  GERMANY'].entries()){
  if(ch===' ')continue
  c.save();c.rotate((7.5-i)*.029)
  if(ch==='I')c.fillRect(-.034,14.7,.068,.34)
  else inscription(c,ch,14.87,.299,.302,19)
  c.restore()
 }
})}))
const rear=once(()=>engraving(27,27,c=>{
 c.fillStyle=c.strokeStyle='#646466';c.textAlign='center';c.font='1.12px Arial'
 for(const [text,step] of [['5 BAR  SAPPHIRE  STEEL  27/3700.02',.082],['JUNGHANS  GERMANY',-.09]] as const){
  for(const [i,ch] of [...text].entries()){
   c.save();c.rotate((i-(text.length-1)/2)*step);c.fillText(ch,0,step>0?-10.65:11.55);c.restore()
  }
 }
 c.fillText('DESIGN BY',0,-1.65)
 c.lineWidth=.105
 c.stroke(new Path2D('M-5 1.4l.4-1.6 .2 1 .7-.7 .1 1 .7-.8 .1.8 .6-.5 .2.5 .6-.8 M-2 .3l.7 1 1 .2 M.5-1l.1 2.3q1.1-1.4 1.2-.2l.8-.5 .1.6 .6-.4 .2-1.6 .2 2 1 .1 .1-2.2 .2 3 M-3 2.2l7 .2'))
}))
function maxBill(a:number,b:number){
 const root=new T.Group()
 put(root,polar([[15.93,5.48],[16.2,5.78],[16.48,5.79],[16.94,5.44],[17,5.23],[16.97,4.8],[16.52,3.47],[14.84,1.03],[14.3,.76]]),steel)
 buildLugs(root,{inner:9.03,length:18.3,clip:16.58,
  edge:traced([[0,16.9],[8,14.85],[12,11.94],[14,10.49],[17.9,10.25],[18.3,9.32]]),
  top:traced([[0,4.98],[13,4.79],[18.3,3.05]]),bottom:traced([[0,1.72],[13,1.6],[18.3,.36]]),
  face:steel,flank:steel,edgeFinish:steel,fall:.06,bevel:.085,belly:.03,rake:.3,tip:.16})
 put(root,polar([[0,0],[13.62,0],[14.19,.2],[14.62,.85],[14.62,1.1]]),steelSatin)
 const back=groupAt(root);back.rotation.y=Math.PI
 put(back,new T.PlaneGeometry(27,27),rear(),0,0,.012).castShadow=false
 for(let i=0;i<4;i++){
  const s=groupAt(back,0,0,0,(i+.5)*tau/4)
  coin(s,ink,.53,0,.018,0,12.91);coin(s,steel,.43,.02,.04,0,12.91)
  box(s,ink,0,12.91,.066,.68,.09,.02)
 }
 flutedCrown(root,{x:16.7,z:3.62,radius:2.14,length:2.1,flutes:30,cut:.14,dome:.18,body:steel})
 put(root,grid(224,48,(u,v)=>[16.36*v*Math.sin(tau*u),16.36*v*Math.cos(tau*u),9-.92*v*v-2.38*v**16]),MAT.crystal).renderOrder=1
 const p=groupAt(root,0,0,5.5)
 put(p,new T.CircleGeometry(radius,192),dial())
 for(const [x,y] of [[-.7,13.9],[.7,13.9],[13.86,0],[-13.86,0],[0,-13.86]]){
  coin(p,ink,.54,.005,.046,x,y);coin(p,creamLume,.436,.052,.048,x,y)
 }
 for(const [name,angle,z,len] of [['hour',54.6,.34,8.65],['minute',-47.7,.83,13.02]] as const){
  const h=handAt(p,name,z,angle*tau/360)
  slab(h,[[-.24,0],[-.28,len-1.32],[0,len],[.28,len-1.32],[.24,0]],ink,0,.094,.016)
  box(h,creamLume,0,len/2,.12,.194,len-3.24,.04,.016)
  coin(h,ink,1.02,0,.14);wire(h,steel,.9,.044,.14)
 }
 const s=handAt(p,'seconds',1.32,-190.34*tau/360)
 slab(s,[[-.18,-3.45],[-.06,0],[-.036,13.45],[.036,13.45],[.06,0],[.18,-3.45]],ink,0,.075,.009)
 coin(s,ink,.56,.06,.27);coin(s,steel,.24,.33,.1);coin(s,ink,.15,.43,.03)
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,17.64,2,1.27)),width:17.92,buckleWidth:16,thick:2.22,
  rolled:true,padding:.28,material:leather(),lining,
  buckle:{metal:steel,bow:x=>.65*(1-x*x),bar:1.8,depth:1.46}
 }))
 return root
}
export const models:Models={
 'junghans-max-bill':maxBill
}
