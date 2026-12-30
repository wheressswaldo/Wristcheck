import * as T from 'three'
import {buildBracelet} from '../../bracelet.ts'
import {windowTex,figures} from '../../calendar.ts'
import {buildLugs,squareGuard,traced} from '../../case.ts'
import {engraving,fold,type ClaspStyle} from '../../clasp.ts'
import {inscription} from '../../dial-print.ts'
import {around,engravedInsert,pathRecess,plainRecess} from '../../engraving.ts'
import {box,coin,flutedCrown,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau,wire,type Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {dialCanvas,MAT,seeded,sharedStd} from '../../materials.ts'
import {polishedCeramic,metal} from '../../metal.ts'
import {nameplate,logo,depth,ten,twenty,thirty,forty,fifty} from '../../print/aquaracer-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {sin,cos,PI:pi}=Math
const {steel,steelSatin:satin,steelHand:hand,lumeGreen:green,lumeCyan:cyan}=MAT
const turned=metal('steel','turned')
const top=traced([[0,8.5],[13,8.45],[18,8],[21,7.2],[23.3,5.6]])
const edge=traced([[0,21],[4,20.86],[7,20.1],[10,18.4],[14,16.5],[20,13.75],[22,12.7],[23.3,10.94]])
const shield=(w:number)=>engraving(w,w,c=>{
 c.scale(w/6,w/6);c.strokeStyle='#73777c';c.lineWidth=.29
 c.stroke(new Path2D('M-2.4 -2.2H2.4V.55L0 2.2L-2.4 .55ZM-2.4 -.6H2.4'))
})
let signature:T.Material,crownMark:T.Material
const clasp:ClaspStyle={half:17,build(space){
 const {top,low}=space,w=space.width/2+.55
 const cover=space.piece('clasp-cover',12,-17,top,-1.5)
 cover.tile({x:[-w,w],s:[-17.1,17.1],top:top+.42,low:low+.32,face:satin,edge:steel,bevel:.36})
 cover.tile({x:[-5.1,5.1],s:[-13,13],top:top+.65,low:top+.25,face:satin,edge:steel,bevel:.15})
 cover.decal(signature??=shield(8),8,8,0,top+.65)
 cover.pushers(7,(top+low)/2+.25,w+.36,[1.8,4.7,2.4],steel)
 for(const side of [-1,1]){
  const slide=cover.mount(-6,(top+low)/2+.25,side*w)
  box(slide,turned,0,0,0,.024,7.8,1.4,.01)
  slide.rotation.y=side*pi/2
  coin(slide,steel,.68,0,.42)
 }
 cover.done()
 fold(space,[7,1.3],[-15,.9],[17.55,1.1])
}}

function housing(root:T.Group){
 put(root,polar([[15,8.6],[20.5,8.6],[20.96,8.19],[21,7.9],[21,3.96],[20.68,3.52],[18,2.4],[14,2.4]]),satin)
 buildLugs(root,{inner:10.54,length:23.3,clip:19.7,edge,top,
  bottom:traced([[0,3.5],[14,3.2],[20,2.3],[23.3,1.54]]),
  guard:squareGuard(edge,22.62,3.34,5.1,9.8,1.4),tip:.85,bevel:.55,fall:.4,face:satin,flank:satin,edgeFinish:steel})
 const crown=flutedCrown(root,{x:20.8,z:5.96,radius:3.19,length:4.32,flutes:14,cut:.29,dome:.35,body:steel,cap:satin})
 put(crown,new T.PlaneGeometry(3.85,3.85),crownMark??=shield(3.85),0,0,4.33)
}

const insert=polishedCeramic(0x0a0a0c)
const enamel=sharedStd({color:0xf8f8fa,roughness:.34,envMapIntensity:.59})
function bezel(root:T.Group){
 put(root,polar([[15.36,8.74],[15.49,11.56],[15.75,11.88],[16,11.88],[16,8.6]]),turned)
 // The inner lip is round. Only the outer margin beyond the engraving follows the twelve flats.
 const rim=groupAt(root)
 put(rim,polar([[19.8,11.46],[20.05,11.51],[20.29,11.5],[20.88,11.16],[20.88,10.82],[20.62,10.6],[20.62,8.69],[19.8,8.55],[16,8.55]],0,0,360),steel)
 put(rim,polar([[20.54,10.82],[20.92,10.54],[20.92,9],[20.5,8.69]],72,.34),steel)
 const marks=[ten,twenty,thirty,forty,fifty].flatMap(path=>pathRecess(path,1))
 for(let i=1;i<60;i++){
  if((i>15&&i%10!==5)||Math.abs(i-10)<=1)continue
  const w=i%5?.154:.26,h=i%5?.65:1.1
  marks.push(around(plainRecess([[-w,-h],[w,-h],[w,h],[-w,h]]),i%5?17.43:17.8,i*tau/60))
 }
 engravedInsert(rim,[[15.91,11.95],[19.91,11.51]],marks,insert,enamel,{depth:.046,draft:.008})
 for(const child of rim.children){
  const geo=(child as T.Mesh).geometry,p=geo.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),r=Math.hypot(x,y)
   if(r<19.38)continue
   const a=Math.atan2(x,y),delta=a-Math.round(a*6/pi)*pi/6
   const stretch=1+(1/cos(delta)-1)*Math.min(1,(r-19.38)/.5)
   p.setXY(i,x*stretch,y*stretch)
  }
  if(rim.children.indexOf(child)<2)geo.computeVertexNormals()
 }
 const triangle=mirror([[.01,16.47],[2.14,19.14]])
 put(root,shapeWithHoles(triangle,[mirror([[.01,17.26],[1.2,18.7]])],.12,.013),cyan,0,0,13.67).rotation.x=-.108
 put(root,grid(160,8,(u,v)=>[15.65*v*sin(u*tau),15.65*v*cos(u*tau),12-.22*v**12]),MAT.crystal).renderOrder=1
}

const radius=15.55
function waves(c:CanvasRenderingContext2D){
 c.fillStyle='#101114';c.fillRect(-16,-16,32,32)
 for(let j=-14;j<=14;j++){
  for(let k=0;k<42;k++){
   const f=k/42,b=Math.round(9+42*sin(pi*f)**2+35*Math.exp(-((f-.81)**2)*115))
   c.strokeStyle='rgb('+b+','+b+','+(b+2)+')';c.lineWidth=.065;c.beginPath()
   for(let i=-160;i<=160;i++){
    const x=i/10,y=j*1.32+f*1.32
    c.lineTo(x,y+.45*sin(.27*x+y*1.34)+.17*sin(.49*x+y*.74))
   }
   c.stroke()
  }
 }
 c.fillStyle='#ffffff24'
 const random=seeded(5110)
 for(let i=0;i<65000;i++)c.fillRect(random()*31-15.5,random()*31-15.5,.017,.017)
 c.fillStyle='#fafbff'
 for(const path of [nameplate,logo])c.fill(new Path2D(path),'evenodd')
 inscription(c,'OFFICIALLY CERTIFIED',4.57,9.5,.56,13)
 c.fillStyle='#67cff7';inscription(c,'CHRONOMETER',5.46,6.8,.55,13)
 c.fillStyle='#fff';c.fill(new Path2D(depth),'evenodd')
 for(const s of [-1,1]){
  c.save();c.rotate(-s*.213);inscription(c,s<0?'SWISS':'MADE',13.1,1.66,.4,14);c.restore()
 }
 c.strokeStyle='#16171a';c.lineWidth=1.69;c.beginPath();c.arc(0,0,14.75,0,tau);c.stroke()
 for(let i=0;i<60;i++){
  c.save();c.rotate(i*tau/60)
  if(i%5)c.fillRect(-.105,-15,.21,.7)
  else c.fill(new Path2D('M-.38 -15H.38L0 -14.34Z'))
  c.restore()
 }
}
const blue=sharedStd({color:0x28b7ea,roughness:.32,envMapIntensity:.5})
let face:T.Material,date:T.Material
function dial(root:T.Group){
 const p=groupAt(root,0,0,8.75)
 face??=sharedStd({map:dialCanvas(2048,radius,waves),roughness:.49,envMapIntensity:.09})
 put(p,new T.CircleGeometry(radius,192),face)
 date??=sharedStd({map:windowTex(2.77,3.75,{date:8},(c,roll)=>{
  c.fillStyle='#111';c.fillRect(-2,-2,4,4);c.fillStyle='#e8e8e8';c.beginPath();c.roundRect(-1.38,-1.87,2.76,3.74,.21);c.fill();c.strokeStyle='#090909'
  roll('date',[-1.38,-1.87,2.76,3.74],value=>figures(c,value,{x:0,y:0,height:2.84,pen:.274,one:1.42,two:2.36}))
 }),roughness:.6,envMapIntensity:.31})
 box(p,MAT.darkVoid,0,-11.93,.06,3.1,4,.1,.04)
 put(p,new T.PlaneGeometry(2.77,3.75),date,0,-11.93,.12)
 wire(p,steel,2.57,.07,2.6,0,-11.93)
 const lens=put(p,new T.SphereGeometry(2.56,64,16),MAT.crystal,0,-11.93,2.64)
 lens.scale.z=.15;lens.renderOrder=2
 for(let i=0;i<12;i++){
  if(i===6)continue
  const g=groupAt(p,0,0,0,i*tau/12)
  const marker=(d:number)=>i%3?Array.from({length:8},(_,k):Pair=>{
   const a=(k+.5)*pi/4
   return [(1.44-d)*sin(a),11.69+(1.44-d)*cos(a)]
  }):mirror([[.71-d,8.83+d],[(i===0?1.23:1.07)-d,13.19-d]])
  slab(g,marker(0),hand,.09,.22,.095)
  slab(g,marker(.31),green,.425,.054,.018)
 }
 for(const hour of [true,false]){
  const g=handAt(p,hour?'hour':'minute',hour?.68:1.16,(hour?54.5:-61)*pi/180)
  const outer=hour?mirror([[.4,0],[.4,1.5],[.8,1.95],[1.28,7.16],[.01,8.56]]):
   mirror([[.44,0],[.78,2.36],[.56,12.41],[.01,13.55]])
  const holes=hour?[mirror([[.49,2.03],[.87,5.51]]),mirror([[.9,5.78],[.98,7.02],[.01,8.02]])]:
   [mirror([[.5,2.6],[.35,12.26],[.01,12.95]])]
  put(g,shapeWithHoles(outer,holes,.18,.046),hand)
  for(const h of holes)slab(g,h,hour?green:cyan,.03,.153,.012)
  coin(g,hand,hour?1.2:.95,-.1,.32)
 }
 const sec=handAt(p,'seconds',1.59,136.5*pi/180)
 slab(sec,mirror([[.34,-5.05],[.15,0],[.084,14.49]]),blue,0,.1,.016)
 slab(sec,mirror([[.64,8.6],[.43,11.02]]),blue,.05,.08,.025)
 slab(sec,mirror([[.42,8.84],[.25,10.82]]),cyan,.14,.04,.01)
 coin(sec,blue,.69,-.11,.38)
 coin(sec,steel,.16,.27,.11)
}

let lettering:T.Material,honeycomb:T.Material
function back(root:T.Group){
 put(root,polar([[13,3],[17.6,2.65],[18,2.16],[17.6,1.67],[15.5,.2],[15,0],[12,0],[11.8,.55],[.01,.55]]),turned)
 const p=groupAt(root,0,0,.54);p.rotation.y=pi
 honeycomb??=engraving(24,24,c=>{
  c.strokeStyle='#5a5c5e';c.lineWidth=.06
  for(let j=-14;j<=14;j++)for(let i=-12;i<=12;i++){
   const x=(i+(j%2)*.5)*.96,y=j*.83
   if(Math.hypot(x,y)>11.3)continue
   c.beginPath()
   for(let k=0;k<=6;k++)c.lineTo(x+.51*sin(k*pi/3),y+.51*cos(k*pi/3))
   c.stroke()
  }
 })
 put(p,new T.PlaneGeometry(24,24),honeycomb,0,0,.012)
 lettering??=engraving(31,31,c=>{
  c.fillStyle='#555759';c.font='bold 1.15px Arial';c.textAlign='center';c.textBaseline='middle'
  for(const [text,angle] of [['TAG HEUER',0],['AQUARACER',90],['300 METERS',-90],['SWISS MADE SINCE 1860',180]] as const){
   const step=.071*(angle===180?-1:1)
   ;[...text].forEach((l,i)=>{
    c.save();c.rotate(angle*pi/180+(i-(text.length-1)/2)*step);c.translate(0,-13.55)
    if(angle===180)c.rotate(pi)
    c.fillText(l,0,0);c.restore()
   })
  }
 })
 put(p,new T.PlaneGeometry(31,31),lettering,0,0,.55)
 // Faceted diving helmet, collar and air ports.
 slab(p,mirror([[4.5,-2.55],[5,2],[3.8,5.6],[1.7,6.8]]),satin,.02,.25,.12)
 slab(p,[[-5,-2.48],[4.8,-2.48],[7,-4.7],[1,-7.3],[-3,-7.3],[-6,-4.6]],satin,.03,.24,.11)
 for(const x of [-4.4,1.1,3.65]){
  const ridge=groupAt(p,x,-4.31,.27,x<0?.46:-.61)
  box(ridge,steel,0,0,0,.29,x===1.1?4.2:3.1,.21,.08)
 }
 for(const [x,y,r] of [[-1.35,2,3.3],[3.25,2.95,.83],[3.25,.55,.83],[-1.7,-4.8,1.12]]){
  coin(p,turned,r,.26,.13,x,y);wire(p,steel,r*.9,.12,.39,x,y)
  if(r>2){
   wire(p,steel,r*.74,.15,.38,x,y)
   for(let k=0;k<8;k++)coin(p,steel,.12,.39,.11,x+r*.83*sin(k*pi/4),y+r*.83*cos(k*pi/4))
  }
 }
}

function aquaracer(a:number,b:number){
 const root=new T.Group()
 housing(root);back(root);bezel(root);dial(root)
 fitBand(root,a,b,(band,a,b)=>{
  const outer={width:5.15,face:satin,edge:steel,side:satin,bevel:.16}
  buildBracelet(band,{
   path:new BandPath(wristCurve(a,b,24.5,3.25,1.9)),pitch:7.75,thick:3.12,arch:.45,roll:.92,taper:18/21,
   columns:[{...outer,x:-7.925},{x:0,width:10.7,face:satin,edge:steel,phase:.38,lift:.09,bevel:.36},{...outer,x:7.925}],
   endLink:{from:16,bend:20.6,top:y=>top(y)-.22,joint:22.7},clasp
  })
 })
 return root
}

export const models:Models={
 'tag-heuer-aquaracer-300':aquaracer
}
