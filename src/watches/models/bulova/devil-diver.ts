import * as T from 'three'
import {buildBracelet} from '../../bracelet.ts'
import {windowTex} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving,foldOver,type ClaspStyle} from '../../clasp.ts'
import {along} from '../../dial-print.ts'
import {box,coin,flutedCrown,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,dialCanvas,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {NAME,OCEAN,ER} from '../../print/devil-diver-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {PI:pi}=Math
const steel=MAT.steel,satin=MAT.steelSatin,lume=MAT.creamLume,hand=metal('steel','hand')
const ink=sharedStd({color:0x121521,roughness:.4})
let plate:T.Material,date:T.Material,insert:T.Material

function bezel(root:T.Group){
 put(root,polar([[16.21,9],[16.21,12.75],[16.55,12.91],[16.96,12.7],[20.18,12.14],[20.64,12.04],[20.78,11.8],[20.78,9.06],[20.48,8.8],[16.21,8.8]]),steel)
 put(root,polar([[20.61,11.96],[21,11.65],[21,10.21],[20.63,10.03]],180,.24,1080),steel)
 put(root,polar([[20.72,10.15],[20.88,10],[20.88,9.02],[20.68,8.89]]),metal('steel','turned'))
 insert??=sharedStd({roughness:.23,metalness:.12,map:dialCanvas(2048,20.22,c=>{
  c.fillStyle='#09090d';c.fillRect(-21,-21,42,42)
  c.fillStyle='#c7111b';c.beginPath();c.moveTo(0,0);c.arc(0,0,21,-pi/2+.08,-.016);c.fill()
  c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle'
  for(let i=1;i<60;i++){
   c.save();c.rotate(i*tau/60-(i===15?.014:0))
   if([5,10,15,30,45].includes(i)){
    c.font='3.2px Arial';c.fillText(String(i),0,-18.34,i===5?1.88:3.18)
   }else{
    const w=i%5?.21:.64
    c.fillRect(-w/2,-19.32,w,i%5?1.65:2.48)
   }
   c.restore()
  }
 })})
 const ring=new T.RingGeometry(16.76,20.22,256,8)
 const pos=ring.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),t=(Math.hypot(x,y)-16.76)/3.46
  ring.attributes.uv.setXY(i,.5+x/40.44,.5+y/40.44)
  pos.setZ(i,12.78-.56*t+.14*Math.sin(pi*t))
 }
 ring.computeVertexNormals()
 put(root,ring,insert)
 const pip=groupAt(root,0,18.65,12.67)
 pip.rotation.x=-.17
 slab(pip,[[0,-1.21],[1.38,1.14],[-1.38,1.14]],lume,0,.07,.02)
 put(root,polar([[0,14.55],[12.8,14.51],[14.45,14.39],[15.35,14.16],[15.91,13.74],[16.19,13.13],[16.23,12.4]]),MAT.crystal).renderOrder=1
}

function dial(root:T.Group){
 const p=groupAt(root,0,0,9.3)
 plate??=sharedStd({roughness:.65,map:dialCanvas(2048,14.75,c=>{
  c.fillStyle='#171b26';c.fillRect(-15,-15,30,30)
  c.strokeStyle=c.fillStyle='#c62a31';c.lineWidth=.14
  c.beginPath();c.arc(0,0,13.13,0,tau);c.stroke()
  c.fillRect(-12.6,-.06,21,.12)
  for(const [y,h] of [[-13,5.55],[-4.87,8.4],[6.97,6]])c.fillRect(-.06,y,.12,h)
  c.fillStyle='#f8f8f7'
  for(let i=0;i<60;i++){
   if(i!==15){
    const w=i%5?.095:.23
    c.fillRect(-w/2,-11.33,w,.71)
   }
   c.rotate(tau/60)
  }
  c.fill(new Path2D(OCEAN+ER),'evenodd')

  c.textAlign='center';c.textBaseline='middle'
  c.scale(1.32,1)
  c.font='bold .92px Arial';c.fillText('AUTOMATIC',0,4.25,4.85)
  c.font='italic bold .98px Arial';c.fillText('SNORKEL',0,5.25,4.45)
  c.font='bold 1px Arial';c.fillText('6 6 6  F E E T',0,6.25,4.65)
 })})
 for(const letter of NAME){
  const [outer,...holes]=letter.map(loop=>loop.map(([x,y]):[number,number]=>[(x-177)/34,6.56+(100-y)/34-.47]))
  put(p,shapeWithHoles(outer,holes,.13,.014),hand,0,0,.025)
 }
 put(p,new T.CircleGeometry(14.75,192),plate)
 put(p,polar([[14.52,0],[14.82,1.9],[15.54,3.4],[16.34,3.54]]),metal('steel','turned'))
 for(let i=0;i<12;i++){
  if(i===3)continue
  const at=groupAt(p,0,0,0,-i*pi/6)
  box(at,steel,0,12.55,.18,2.04,2.04,.33,.055)
  const tube=groupAt(at,0,12.55,.33)
  put(tube,polar([[.66,0],[.66,1.28],[.86,1.35],[.94,1.28],[.94,0]]),MAT.crystal).renderOrder=1
  coin(tube,lume,.655,0,1.06)
  put(tube,polar([[.79,1.22],[.82,1.34],[.95,1.28],[.96,1.15]]),steel)
 }
 date??=sharedStd({roughness:.51,map:windowTex(3,2.5,{date:18},(c,roll)=>{
  c.fillStyle='#fafafa';c.fillRect(-2,-2,4,4)
  c.font='bold 2.05px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#131313'
  roll('date',[-1.5,-1.25,3,2.5],v=>c.fillText(String(v),0,.12,2.48))
 })})
 box(p,steel,10.23,0,.21,4.3,4.13,.4,.16)
 box(p,ink,10.23,0,.43,3.43,3.11,.08,.03)
 put(p,new T.PlaneGeometry(3,2.5),date,10.23,0,.48)
 box(p,MAT.crystal,10.23,0,.61,3.37,3.05,.29,.14).renderOrder=1
 hands(p)
}

function hands(p:T.Group){
 for(const [kind,z,angle,len] of [['hour',.98,60,7.58],['minute',1.42,-58,10.42]] as const){
  const h=handAt(p,kind,z,angle*pi/180)
  slab(h,mirror([[.85,-.4],[.85,2.6]]),ink,0,.14,.02)
  const cell=mirror([[.59,2.98],[.59,len-.68]])
  put(h,shapeWithHoles(mirror([[.87,2.43],[.87,len-.55],[0,len]]),[cell],.16,.024),hand)
  slab(h,cell,lume,.02,.13)
 }
 const sec=handAt(p,'seconds',2.07,-211*pi/180)
 slab(sec,mirror([[.16,-3.1],[.14,7.68],[.07,10.52]]),hand,0,.1)
 coin(sec,hand,.77,.11,.11,0,7.65)
 coin(sec,lume,.55,.225,.06,0,7.65)
 coin(p,ink,.94,.89,1.15)
 coin(p,hand,.72,2.04,.36)
 coin(p,steel,.34,2.4,.17)
}

const inscription=engraving(29,29,c=>{
 c.fillStyle='#515357'
 along(c,'BULOVA',-53,2,12.58,'bold 1.91px Arial')
 along(c,'SAPPHIRE CRYSTAL    98B320    DIVERS WATCH 200m    ST. STEEL',12,301,12.56,'1.11px Arial')
 c.font='bold 1.37px Arial';c.textAlign='center'
 c.rotate(-.57)
 ;['JAPAN','MOVEMENT','CHINA','BAND'].forEach((line,i)=>c.fillText(line,0,-2.1+i*1.75))
})
const stamp=engraving(13,3.5,c=>{
 c.fillStyle='#64676a';c.scale(.052,.052);c.translate(-177,-79)
 for(const letter of NAME){
  c.beginPath()
  for(const loop of letter){
   c.moveTo(...loop[0])
   for(const [x,y] of loop)c.lineTo(x,y)
   c.closePath()
  }
  c.fill('evenodd')
 }
})
const signature=engraving(4.2,1.55,c=>{
 c.fillStyle=c.strokeStyle='#56575b';c.lineWidth=.09
 c.strokeRect(-2,-.66,4,1.32)
 c.font='bold .89px Arial';c.textAlign='center';c.fillText('BULOVA',0,.32,3.72)
})
const clasp:ClaspStyle={half:17,build(space){
 const w=space.width/2+.48,{top}=space,low=space.low+.4,end=18
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-w,w],s:[-end,end-.5],top:top+.55,low,face:satin,edge:steel,bevel:.26})
 cover.pushers(2.5,(top+low)/2+.05,w+.25,[1.36,5.35,1.8],steel)
 cover.done()
 const lock=space.piece('clasp-lock',6,end,top+.6,-1.9)
 lock.tile({x:[-5,5],s:[x=>4+2.2*(x/5)**2,8.2],top:top+1.21,low:top+.6,face:satin,edge:steel,bevel:.16})
 lock.tile({x:[-w-.05,w+.05],s:[7.5,11.48],top:top+1.27,low:top+.6,face:satin,edge:steel,bevel:.19})
 lock.tile({x:[-w+.33,w-.33],s:[11.51,end],top:top+1.54,low:top+.6,face:satin,edge:steel,bevel:.23})
 lock.decal(stamp,13,3.5,14.71,top+1.54)
 lock.done()
 foldOver(space,end)
}}

function devilDiver(a:number,b:number){
 const root=new T.Group()
 const edge=traced([[-4,22],[0,22],[4,21.78],[8,20.94],[12,19.41],[16,17.19],[18,15.67],[20,13.98],[22,11.94],[23,10.78]])
 const top=traced([[-4,8.84],[13,8.84],[17,8.46],[20,6.63],[23,4.41]])
 put(root,polar([[0,8.88],[20.23,8.88],[20.28,3.6],[18.8,2.33],[0,2.33]]),steel)
 buildLugs(root,{inner:10.04,length:23,clip:20.14,edge,top,bottom:y=>2.96-.072*y,
  bevel:.26,tip:.29,face:steel,flank:steel,edgeFinish:steel})
 const back=groupAt(root,0,0,0)
 back.rotation.y=pi
 put(back,polar([[0,-.08],[13.64,-.08],[13.84,0],[14.14,-.15],[17.9,-1.43],[18.55,-1.94],[18.55,-2.55],[0,-2.55]]),steel)
 coin(back,metal('steel','turned'),13.7,-.12,.12)
 put(back,new T.PlaneGeometry(29,29),inscription,0,0,.014)
 for(let i=0;i<6;i++){
  const recess=groupAt(groupAt(back,0,0,0,tau*i/6+pi/6),0,16.1,-.81)
  recess.rotation.x=-.33
  box(recess,steel,0,0,0,2.19,3.11,.19,.085)
  box(recess,metal('steel','blasted'),0,0,.092,1.88,2.82,.048,.02)
 }
 const crown=flutedCrown(root,{x:21.16,z:5.6,radius:3,length:3.48,flutes:22,cut:.29,dome:.39,body:steel})
 put(crown,new T.PlaneGeometry(4.2,1.55),signature,0,0,3.49)
 bezel(root);dial(root)
 fitBand(root,a,b,(band,a,b)=>{
  const outer={width:5.45,face:steel,edge:steel,bevel:.15}
  const strip={width:1.45,face:steel,edge:steel,bevel:.11}
  buildBracelet(band,{
   path:new BandPath(wristCurve(a,b,23.3,2.85,1.68)),
   pitch:4.68,thick:3.13,arch:.16,roll:1.12,taper:.9,
   columns:[{...outer,x:-7.275},{...strip,x:-3.825},{x:0,width:6.2,phase:.5,face:satin,edge:steel,bevel:.14},{...strip,x:3.825},{...outer,x:7.275}],
   endLink:{from:17.1,top:y=>top(y)-.11,bend:21.64},clasp
  })
 })
 return root
}

export const models:Models={
 'bulova-devil-diver':devilDiver
}
