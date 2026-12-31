import * as T from 'three'
import {caseBack,dialCode,divers200,seikoMark} from '../../brands/seiko-diver.ts'
import {buildBracelet} from '../../bracelet.ts'
import {windowTex} from '../../calendar.ts'
import {buildLugs,squareGuard,traced} from '../../case.ts'
import {engraving,foldOver,type ClaspStyle} from '../../clasp.ts'
import {coin,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,dialCanvas,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {NAME,PRINT,B2,B3,B4,B5} from '../../print/samurai-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {PI:pi,sin,cos,abs}=Math
const steel=MAT.steel,satin=MAT.steelSatin,lume=MAT.creamLume,hand=metal('steel','hand')
const red=sharedStd({color:0xb81512,roughness:.4})
let plate:T.Material,date:T.Material,insert:T.Material

// Two crossing sets of diagonal cuts leave small diamond peaks.
function knurl(p:T.Group,r:number,z:number,h:number,n:number,rows:number){
 const cut=(v:number)=>abs(v-Math.round(v))
 const surface=grid(n*4,rows*4,(u,v)=>{
  const radius=r+.32*Math.min(cut(n*u+rows*v),cut(n*u-rows*v))
  return [radius*cos(u*tau),radius*sin(u*tau),z+h*v]
 })
 const facets=surface.toNonIndexed()
 facets.computeVertexNormals()
 put(p,facets,steel)
}

function bezel(root:T.Group){
 put(root,polar([[16.1,10],[16.1,13.15],[16.5,13.38],[20.7,12.78],[21.65,12.44],[21.76,12.2],[21.76,9.35],[21.46,9.1],[19,9.1],[19,10]]),metal('steel','turned'))
 knurl(root,21.77,9.48,2.65,114,2)
 insert??=sharedStd({roughness:.44,metalness:.36,map:dialCanvas(2048,20.7,c=>{
  c.fillStyle='#101012';c.fillRect(-21,-21,42,42)
  c.fillStyle='#55534e';c.beginPath();c.moveTo(0,0);c.arc(0,0,20.3,-pi/2,0);c.fill()
  c.fillStyle=c.strokeStyle='#deddd8';c.lineWidth=.14
  for(const r of [17.14,20.28]){
   c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
  }
  c.fill(new Path2D('M-1.95 -20.2L1.95 -20.2L.55 -17.1L-.55 -17.1Z'))
  for(let i=1;i<60;i++){
   c.save();c.rotate(i*tau/60)
   if(i>=20&&i%10===0)c.fill(new Path2D([B2,B3,B4,B5][i/10-2]),'evenodd')
   else if(i%5===0||i<15){
    const w=i%5?.33:.82
    c.fillRect(-w/2,-20.26,w,3.13)
   }else if(i<19||i%10!==1&&i%10!==9)c.fillRect(-.16,-18.39,.32,1.04)
   c.restore()
  }
 })})
 const ring=new T.RingGeometry(16.58,20.68,240)
 const pos=ring.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i)
  ring.attributes.uv.setXY(i,.5+x/41.4,.5+y/41.4)
  pos.setZ(i,13.4-(Math.hypot(x,y)-16.5)/7)
 }
 ring.computeVertexNormals()
 put(root,ring,insert)
 coin(root,steel,.8,13,.27,0,18.65)
 coin(root,lume,.61,13.27,.1,0,18.65)
}

function dial(root:T.Group){
 const p=groupAt(root,0,0,9.3)
 plate??=sharedStd({roughness:.69,envMapIntensity:.055,map:dialCanvas(2048,15.6,c=>{
  c.fillStyle='#101013';c.fillRect(-16,-16,32,32)
  c.save();c.beginPath();c.arc(0,0,13.87,0,tau);c.clip()
  for(let i=-23;i<=23;i++)for(let j=-23;j<=23;j++){
   const x=i*.62,y=j*.62
   for(const color of ['#626368','#242528','#020203','#0a0b0d']){
    c.fillStyle=color;c.beginPath();c.moveTo(x-.3,y-.3);c.lineTo(x+.3,y-.3);c.lineTo(x,y);c.fill()
    c.rotate(pi/2)
   }
  }
  c.restore()
  c.fillStyle=c.strokeStyle='#fafafa'
  c.save();c.scale(.82,.87);divers200(c,7.75);c.restore()
  for(const path of [NAME,PRINT])c.fill(new Path2D(path),'evenodd')
  for(let i=0;i<300;i++){
   const w=i%25===0?.6:i%5===0?.105:.058
   c.fillRect(-w/2,-15.38,w,i%5?.5:1.16)
   c.rotate(tau/300)
  }
  for(const [s,x] of [['4R35-',-3.8],['01M4  R  2',2.25]] as const)
   dialCode(c,[...s].map((ch,i)=>[ch,x+i*.31]),13.52)
 })})
 put(p,new T.CircleGeometry(15.6,192),plate)
 put(p,polar([[15.44,0],[15.77,2.1],[16.22,3.46]]),MAT.darkVoid)
 coin(p,MAT.crystal,16.1,3.49,.3).renderOrder=1
 date??=sharedStd({roughness:.7,map:windowTex(2.84,2,{date:2},(c,roll)=>{
  c.fillStyle='#f8f8f8';c.fillRect(-2,-2,4,4)
  c.font='2px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#101010'
  roll('date',[-1.42,-1,2.84,2],v=>{c.scale(v<10?1.92:1.65,1);c.fillText(String(v),0,.09,1.48)})
 })})
 put(p,new T.PlaneGeometry(2.84,2),date,10.68,0,.02)
 for(let i=0;i<12;i++){
  const at=groupAt(p,0,0,0,-i*pi/6)
  const marker=(d:number)=>mirror(i===0?[[0,8.61+d],[1.26-d,9.4+d],[2.8-d*1.5,13.31-d],[0,13.5-d]]:
   i===3?[[1.46-d,12.63+d],[1.54-d,13.54-d]]:
   i%3?[[.72-d,9.41+d],[.72-d,13.53-d]]:[[.76-d,8.92+d],[1.48-d,13.48-d]])
  slab(at,marker(0),hand,.03,.31,.075)
  if(i===0){
   for(const s of [-1,1])slab(at,[[.23*s,9.16],[1.05*s,9.68],[2.43*s,13.1],[.23*s,13.2]],lume,.35,.07,.035)
  }else slab(at,marker(.23),lume,.35,.07,.04)
 }
 hands(p)
}

function hands(p:T.Group){
 const hour=handAt(p,'hour',.61,55*pi/180)
 const cell:Pair[]=[[.13,2.87],[1.18,2.7],[1.72,2.46],[.13,6.21]]
 put(hour,shapeWithHoles(mirror([[.85,-.4],[.85,2.04],[1.7,1.85],[2.45,1.45],[0,7.55]]),[cell,cell.map(([x,y])=>[-x,y])],.16,.025),hand)
 for(const s of [-1,1])slab(hour,cell.map(([x,y])=>[x*s,y]),lume,.02,.11)
 const minute=handAt(p,'minute',1.02,-51*pi/180)
 const fill=mirror([[.79,2.84],[.69,10.56],[.51,11.21],[0,11.97]])
 put(minute,shapeWithHoles(mirror([[.53,-.3],[.53,2.37],[1.04,2.37],[.92,10.71],[.75,11.4],[0,12.68]]),[fill],.16,.025),hand)
 slab(minute,fill,lume,.02,.11)
 const sec=handAt(p,'seconds',1.44,108*pi/180)
 slab(sec,mirror([[.24,-4.66],[.52,-4.38],[.16,0],[.11,5.2]]),hand,0,.09)
 slab(sec,mirror([[.47,4.85],[.59,5.08],[.12,6.92],[.095,12.53]]),red,.09,.07)
 slab(sec,mirror([[.32,5.06],[.39,5.23],[.08,6.57]]),lume,.16,.045)
 coin(p,hand,1.25,.54,.4);coin(p,hand,.67,.94,.8);coin(p,steel,.39,1.74,.05);coin(p,MAT.darkVoid,.14,1.79,.01)
}

const stamp=engraving(13,3.5,c=>{
 c.fillStyle=c.strokeStyle='#55565a'
 seikoMark(c,0,0,11)
})
export const clasp:ClaspStyle={half:17,build(space){
 const w=space.width/2+.4,{top}=space,low=space.low+.4,end=18
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-w,w],s:[-end,end-.5],top:top+.55,low,face:satin,edge:steel,bevel:.22})
 cover.pushers(8.4,(top+low)/2+.05,w+.1,[.8,4.6,1.5],steel)
 cover.done()
 const lock=space.piece('clasp-lock',6,end,top+.6,-1.9)
 // The rounded lifting tab moves with the safety catch.
 lock.tile({x:[-3.6,3.6],s:[x=>1.55+1.2*(x/3.6)**4,5.1],top:top+1.24,low:top+.6,face:satin,edge:steel,bevel:.18})
 lock.tile({x:[-w-.05,w+.05],s:[x=>4.6+1.7*(x/w)**4,end],top:top+1.35,low:top+.6,face:satin,edge:steel,bevel:.24})
 lock.decal(stamp,13,3.5,11.6,top+1.35)
 lock.done()
 foldOver(space,end)
}}

function samurai(a:number,b:number){
 const root=new T.Group()
 // Average the two sides of the slightly oblique factory photo.
 const edge=traced([[-4,21.6],[0,21.6],[8,20.3],[17.8,16.75],[21,14.96],[22,14.38],[23.6,13.36],[24,12.72]])
 const top=traced([[-4,8.94],[16.9,8.94],[17.7,8.78],[24,3.71]])
 put(root,polar([[0,8.97],[20.58,8.97],[20.58,3.43],[18,2],[0,2]]),steel)
 buildLugs(root,{inner:11.04,length:24,clip:20.3,edge,top,bottom:y=>2.18-.062*y,
  face:satin,flank:satin,edgeFinish:steel,bevel:.16,tip:.45,guard:squareGuard(edge,24,3.81,5.58,8.57,1)})
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const hole=groupAt(root,sx*edge(22.32),sy*22.32,2.56)
  hole.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(sx,.62*sy,0).normalize())
  put(hole,polar([[.51,.055],[.61,.085],[.72,-.04]]),steel)
  coin(hole,MAT.darkVoid,.53,.026,.031)
 }
 caseBack(root,"DIVER'S WATCH 200m • SEIKO • STAINLESS STEEL • 4R35-01V0 • ")
 const crown=groupAt(root,20.55,0,5.56)
 crown.rotation.y=pi/2
 put(crown,polar([[0,5.57],[2.39,5.57],[3.25,4.96],[3.33,4.77],[3.33,.38],[2.9,0],[0,0]]),steel)
 knurl(crown,3.34,.48,4.17,28,5)
 bezel(root);dial(root)
 fitBand(root,a,b,(band,a,b)=>{
  const outside={width:5.5,face:satin,side:steel,edge:steel,bevel:.16}
  buildBracelet(band,{
   path:new BandPath(wristCurve(a,b,24.2,2.5,1.9)),
   pitch:8.46,thick:3.18,arch:.35,roll:1.07,taper:20/22,
   columns:[{...outside,x:-8.25},{x:0,width:11,face:satin,edge:steel,phase:.5,lift:.08,bevel:.17},{...outside,x:8.25}],
   endLink:{from:16.9,top:y=>top(y)-.17,bend:21.8},
   clasp
  })
 })
 return root
}

export const models:Models={
 'seiko-samurai':samurai
}
