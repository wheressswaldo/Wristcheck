import * as T from 'three'
import {buildBracelet} from '../../bracelet.ts'
import {calendarTex,figures} from '../../calendar.ts'
import {buildLugs,squareGuard,traced} from '../../case.ts'
import {engraving,fold} from '../../clasp.ts'
import type {ClaspStyle} from '../../clasp.ts'
import {inscription} from '../../dial-print.ts'
import {around,discRecess,engravedInsert,pathRecess,plainRecess} from '../../engraving.ts'
import {box,coin,flutedCrown,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau,wire} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {dialCanvas,MAT,seeded,sharedStd} from '../../materials.ts'
import {ceramic,metal} from '../../metal.ts'
import {depth,fifty,forty,logo,thirty,twenty} from '../../print/aquis-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {sin,cos,PI:pi}=Math
const {steel,steelSatin:satin,steelHand:hand,lumeCyan:lume}=MAT
const turned=metal('steel','turned')
const top=traced([[0,8.4],[12,8.35],[18,8],[21,7.45],[23,6.65],[24.75,5.2]])
const edge=traced([[0,20.58],[5,20],[10,18.05],[14,15.55],[17,14.05],[21,12.7],[24.75,11.4]])
const mark=(w:number)=>engraving(w,w*.33,c=>{
 c.scale(w/5.9,w/5.9)
 c.translate(-.18,6.32)
 c.fill(new Path2D(logo),'evenodd')
})
let signature:T.Material,crownMark:T.Material
const clasp:ClaspStyle={half:15,build(space){
 const {top,low}=space,w=space.width/2+.6
 const cover=space.piece('clasp-cover',12,-15,top,-1.5)
 cover.tile({x:[-w,w],s:[-15.2,15.2],top:top+.65,low:low+.35,face:satin,edge:steel,bevel:.32})
 cover.decal(signature??=mark(11),11,3.63,0,top+.65)
 cover.pushers(8,(top+low)/2+.32,w+.36,[1.8,4.5,2.5],steel)
 cover.done()
 fold(space,[6,1.3],[-13.2,.9],[15.65,1.1])
}}

function housing(root:T.Group){
 put(root,polar([[15,8.45],[20.1,8.45],[20.48,8.2],[20.65,7.8],[20.75,6.1],[20.65,4],[20.45,3.55],[19,2.65],[16,2.1],[13,2.1]]),satin)
 buildLugs(root,{inner:5.55,length:24.75,clip:19.5,edge,top,
  bottom:traced([[0,3.1],[14,2.85],[20,2.1],[24.75,1.05]]),
  guard:squareGuard(edge,22.5,3.52,7.8,11.8,1.15),tip:1.1,bevel:.44,fall:.38,face:steel,flank:satin,edgeFinish:steel})
 const crown=flutedCrown(root,{x:20.1,z:5.9,radius:3.34,length:4.4,flutes:16,cut:.36,dome:.46,body:steel,cap:satin})
 put(crown,new T.PlaneGeometry(4.1,1.36),crownMark??=mark(4.1),0,0,4.41)
 for(const sign of [-1,1]){
  const screw=groupAt(root,22.47,sign*5.9,5.88)
  screw.rotation.y=pi/2
  coin(screw,MAT.darkVoid,1.09,0,.15)
  coin(screw,steel,.94,.11,.12)
  for(let k=0;k<3;k++)box(groupAt(screw,0,0,0,k*tau/3),MAT.darkVoid,0,.34,.24,.2,.72,.04,.015)
 }
}

const insert=ceramic(0x001e2e)
const enamel=sharedStd({color:0xf4f6fa,roughness:.34,envMapIntensity:.58})
function bezel(root:T.Group){
 put(root,polar([[15.05,8.7],[15.35,11.45],[15.65,11.73],[16,11.73],[19.43,11.12],[19.9,11.09],[20.08,10.96],[20.08,8.53],[19.9,8.4],[15,8.4]]),turned)
 put(root,polar([[19.92,11.1],[20.58,10.79],[20.68,10.54],[20.68,8.95],[20.55,8.7],[19.82,8.53]],60,.61),steel)
 const marks=[twenty,thirty,forty,fifty].flatMap(path=>pathRecess(path,1))
 for(let i=1;i<60;i++){
  if(i>15&&i%10!==5)continue
  const w=i%5?.083:.205,h=i%5?1.08:1.42
  const end=i===1?.44:h
  marks.push(around(plainRecess([[-w,-h],[w,-h],[w,end],[-w,end]]),17.84,i*tau/60))
 }
 marks.push({outline:[[-2.56,19.18],[2.56,19.18],[0,16.42]],islands:[[[-1.65,18.83],[0,17.04],[1.65,18.83]]]})
 engravedInsert(root,[[15.68,12.13],[19.61,11.21]],marks,insert,enamel,{depth:.063,draft:.012})
 coin(root,lume,.5,11.42,.22,0,18.14)
 put(root,grid(256,24,(u,v)=>[15.55*v*sin(u*tau),15.55*v*cos(u*tau),12.9-.83*v*v-.46*v**16]),MAT.crystal).renderOrder=1
}

const radius=15.22
function sunray(c:CanvasRenderingContext2D){
 const wash=c.createConicGradient(-.72,0,0)
 for(let i=0;i<=8;i++)wash.addColorStop(i/8,['#001729','#033450','#0382bd','#023651'][i%4])
 c.fillStyle=wash;c.fillRect(-16,-16,32,32)
 const random=seeded(7787)
 for(let i=0;i<5400;i++){
  const a=random()*tau
  c.strokeStyle=random()<.5?'#9edfff08':'#00132520'
  c.lineWidth=.012;c.beginPath();c.moveTo(0,0);c.lineTo(16*sin(a),16*cos(a));c.stroke()
 }
 const shade=c.createRadialGradient(0,0,8,0,0,15.2)
 shade.addColorStop(0,'#00132200');shade.addColorStop(1,'#0013229a')
 c.fillStyle=shade;c.fillRect(-16,-16,32,32)
 c.fillStyle='#fafbff'
 for(let i=0;i<60;i++)if(i%5){
  c.save();c.rotate(tau*i/60);c.fillRect(-.05,-14.78,.1,i>26&&i<34?.43:1.1);c.restore()
 }
 c.save();c.translate(-.17,0);c.fill(new Path2D(logo),'evenodd');c.restore()
 c.fill(new Path2D(depth),'evenodd')
 for(const s of [-1,1]){
  c.save();c.rotate(-s*.205);inscription(c,s<0?'SWISS':'MADE',13.82,2.19,.61,12);c.restore()
 }
}

let face:T.Material,date:T.Material
function dial(root:T.Group){
 const p=groupAt(root,0,0,8.77)
 face??=sharedStd({map:dialCanvas(2048,radius,sunray),roughness:.45,envMapIntensity:.17})
 date??=sharedStd({map:calendarTex(256,384,{date:28},(c,roll)=>{
  c.fillStyle='#031e34';c.fillRect(0,0,256,384)
  c.translate(128,192);c.scale(128,128);c.strokeStyle='#ffffff'
  roll('date',[-1,-1.5,2,3],value=>figures(c,value,{x:0,y:0,height:2,pen:.16,one:.95,two:1.48}),'left')
 }),roughness:.6,envMapIntensity:.28})
 const plate=new T.Shape()
 plate.absarc(0,0,radius,0,tau,false)
 const hole=new T.Path()
 hole.moveTo(-1,-11.86);hole.lineTo(1,-11.86);hole.lineTo(1,-9.08);hole.lineTo(-1,-9.08);hole.closePath()
 plate.holes.push(hole)
 const geo=new T.ShapeGeometry(plate,160),{uv,position}=geo.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/(2*radius),.5+position.getY(i)/(2*radius))
 put(p,geo,face)
 put(p,new T.PlaneGeometry(2.12,3.18),date,0,-10.47,-.14)
 for(let i=0;i<12;i++){
  const g=groupAt(p,0,0,0,i*tau/12),y=i===6?12.55:i===0?10.2:10.75,w=i===0?1.08:.83
  slab(g,mirror([[w*.53,y],[w*.84,y+.65],[w,14.73]]),hand,.06,.31,.06)
  slab(g,mirror([[.27,y+.03],[.33,y+.44],[.4,14.75]]),lume,.38,.068,.013)
 }
 for(const hour of [true,false]){
  const g=handAt(p,hour?'hour':'minute',hour?.62:1.08,(hour?126:41.6)*pi/180)
  const end=hour?9.22:14.21,w=hour?.86:.65
  const outer=mirror([[.32,.25],[w,2.5],[w*.67,end-1.15],[.29,end-.1],[.12,end]])
  const holes:Pair[][]=[mirror([[w*.66,2.94],[w*.39,end-1.48]])]
  if(hour)holes.push(mirror([[.33,end-1.19],[.21,end-.36]]))
  put(g,shapeWithHoles(outer,holes,.18,.044),hand)
  for(const h of holes)slab(g,h,lume,.025,.155,.012)
  coin(g,hand,hour?1.26:1.04,-.09,.32)
 }
 const sec=handAt(p,'seconds',1.55,-41*pi/180)
 box(sec,hand,0,6.35,.05,.16,16.55,.1,.02)
 coin(sec,hand,.86,.01,.12,0,8.26)
 coin(sec,lume,.7,.14,.04,0,8.26)
 coin(sec,steel,.73,-.12,.36)
 wire(sec,hand,.49,.095,.245)
 coin(sec,MAT.darkVoid,.34,.24,.09)
 coin(sec,hand,.19,.33,.09)
}

const red=sharedStd({color:0xb20c20,metalness:.32,roughness:.4})
let rear:T.Material
function back(root:T.Group){
 const p=groupAt(root)
 p.rotation.y=pi
 put(p,polar([[11.5,-.52],[12,-.12],[12.4,0]]),turned)
 put(p,polar([[15.9,0],[16.18,-.18],[17.3,-1.4],[17.65,-2.68],[11.5,-2.68]]),turned)
 const sockets=Array.from({length:6},(_,i)=>around(discRecess(.86),14.25,tau*(i+.5)/6,true))
 engravedInsert(p,[[12.4,0],[15.9,0]],sockets,turned,satin,{depth:.45,draft:.12})
 coin(p,satin,11.65,-2.92,1.08)
 for(const [x,y,r] of [[-5.35,3.8,4.16],[.35,5.1,2.2],[4.4,2.7,2.36]]){
  put(p,polar([[0,-1.61],[r,-1.61],[r,-1.82]],48,.12),turned,x,y,0)
  wire(p,metal('gilt','soft'),r-.35,.16,-1.54,x,y)
  const wheel=new T.Shape()
  wheel.absarc(0,0,r-.31,0,tau,false)
  for(let i=0;i<6;i++){
   const angle=i*pi/3,hole=new T.Path()
   hole.absarc(0,0,r-.52,angle+.065,angle+pi/3-.065,false)
   hole.absarc(0,0,.76,angle+pi/3-.19,angle+.19,true)
   hole.closePath()
   wheel.holes.push(hole)
  }
  put(p,new T.ExtrudeGeometry(wheel,{depth:.1,bevelEnabled:false}),steel,x,y,-1.58)
  coin(p,steel,.59,-1.6,.26,x,y)
  coin(p,red,.31,-1.35,.06,x,y)
 }
 const bridge=new T.Shape()
 bridge.absarc(0,0,9.8,-.11,1.64,false)
 bridge.lineTo(-1,7.2)
 bridge.absarc(0,0,7.14,1.71,-.11,true)
 bridge.closePath()
 put(p,new T.ExtrudeGeometry(bridge,{depth:.15,bevelSize:.06,bevelThickness:.04}),satin,0,0,-1.49)
 for(const [x,y] of [[.5,8.46],[4.25,7.24],[8.54,1.45],[-8.7,.53]]){
  coin(p,turned,.72,-1.37,.16,x,y)
  box(p,MAT.darkVoid,x,y,-1.2,1.17,.12,.026,.01)
 }
 const rotor=new T.Shape()
 rotor.absarc(0,0,11.17,pi,tau,false)
 rotor.lineTo(3.5,0);rotor.absarc(0,0,3.5,0,pi,false);rotor.closePath()
 put(p,new T.ExtrudeGeometry(rotor,{depth:.24,bevelThickness:.05,bevelSize:.05,bevelSegments:3,curveSegments:80}),red,0,0,-1.13)
 put(p,new T.RingGeometry(6.85,11.15,128,1,pi,pi),turned,0,0,-.8)
 wire(p,steel,11.22,.09,-.72)
 coin(p,turned,2.45,-.88,.31)
 wire(p,steel,1.74,.14,-.53)
 coin(p,steel,.96,-.62,.19)
 rear??=engraving(32,32,c=>{
  for(const [text,r,sign,angle] of [['STAINLESS STEEL',14.25,-1,0],['WASSERDICHT',14.25,-1,-pi/3],['AQUIS',14.25,-1,pi/3],['SAPPHIRE',14.25,1,pi/3],['SWISS MADE',14.25,1,-pi/3],['SWISS MADE ORIS HIGH MECH',8.3,1,0]] as const){
   Array.from(text).forEach((ch,i)=>{
    if(ch===' ')return
    c.save();c.rotate(angle-sign*(i-(text.length-1)/2)*(r>12?.74:.96)/r)
    c.fillStyle=r>12?'#858482':'#26272a'
    inscription(c,ch,sign*r,ch==='I'?.14:r>12?.47:.61,r>12?.81:1.12,13)
    c.restore()
   })
  }
 })
 put(p,new T.PlaneGeometry(32,32),rear,0,0,.009)
 put(p,new T.CircleGeometry(11.7,128),MAT.crystal,0,0,-.25).renderOrder=1
}

function aquis(a:number,b:number){
 const root=new T.Group()
 housing(root)
 back(root)
 bezel(root)
 dial(root)
 fitBand(root,a,b,(band,a,b)=>{
  const outer={width:5.5,face:steel,edge:steel,side:satin,loose:true}
  buildBracelet(band,{
   path:new BandPath(wristCurve(a,b,24.95,3.13,1.93)),pitch:7.1,thick:3.2,arch:.44,roll:.89,taper:18/22,
   columns:[{...outer,x:-8.25},{x:0,width:11,face:satin,edge:steel,phase:.48,lift:.06},{...outer,x:8.25}],
   endLink:{from:16,bend:20.8,top:y=>top(y)-.2},clasp
  })
 })
 return root
}

export const models:Models={
 'oris-aquis-date-415':aquis
}
