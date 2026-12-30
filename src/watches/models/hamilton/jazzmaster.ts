import * as T from 'three'
import {jazzmaster} from '../../bracelet-styles.ts'
import {buildLugs,traced} from '../../case.ts'
import {base,engraving,foldTwice} from '../../clasp.ts'
import type {ClaspStyle} from '../../clasp.ts'
import {inscription} from '../../dial-print.ts'
import {box,coin,facets,flutes,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {MAT,canvasTex,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {VIEWMATIC} from '../../print/jazzmaster-print.ts'
import {NAME} from '../../print/murph-print.ts'
import {sunray} from '../../sunray.ts'
import {fitBand} from '../../wrist.ts'
import type {Models} from '../../index.ts'
import {exhibition} from '../murph.ts'

const {PI:pi,sin,cos}=Math
const satin=metal('steel','satin'),polish=metal('steel','polish'),soft=metal('steel','soft')
const gilt=metal('yellowGold','polish'),dark=metal('pvd','satin')
// The hands are a petrol blue, lighter than heat-blued steel.
const blued=sharedStd({color:0x1f4766,metalness:.72,roughness:.3})
const dialZ=8.5,faceR=18.45,discR=13.35

// The openings, read off the front picture in its crop: 37.2 px/mm with the pinion at (498,515).
const read=(points:Pair[]):Pair[]=>points.map(([u,v])=>{
 const x=(u-498)/37.2,y=(515-v)/37.2,k=Math.min(1,13.22/Math.hypot(x,y))
 return [x*k,y*k]
})
// Twelve o'clock and three o'clock are one opening, joined by a band outside the disc.
const upper:Pair[]=[
 ...read([
  [470,441],[420,390],[310,236],[352,194],[353,60],[430,32],[505,22],[580,27],[660,48],[740,76],[815,118],[885,168]
 ]),
 // The beige ring reaches in here with a round bite.
 [11.2,6.34],[11.75,5.9],[11.8,5.6],[11.4,5.3],[10.95,4.95],[10.65,4.55],[10.5,4.05],[10.52,3.5],[10.72,3.05],
 [11.02,2.68],[11.45,2.42],[12.0,2.34],[12.45,2.3],[12.85,2.02],[13.08,1.55],[13.18,.9],[13.24,-.26],
 ...read([
  [1002,560],[992,640],[965,715],[936,748],
  [880,725],[822,690],[846,628],[861,560],[861,480],[846,402],[820,345],[768,278],[712,226],[640,328],[572,422],[540,440]
 ])
]
const lower=read([
 [478,590],[440,578],[385,590],[290,617],[232,636],[190,673],[170,701],[126,745],[215,860],[290,906],[345,935],
 [380,924],[396,866],[428,851],[440,782]
])
const holes=[upper,lower]

function pierced(radius:number){
 const shape=new T.Shape()
 shape.absarc(0,0,radius,0,tau,false)
 for(const hole of holes)shape.holes.push(new T.Path(hole.map(([x,y])=>new T.Vector2(x,y))))
 return shape
}
function flat(shape:T.Shape,radius:number){
 const g=new T.ShapeGeometry(shape,192),at=g.getAttribute('position'),uv=g.getAttribute('uv')
 for(let i=0;i<at.count;i++)uv.setXY(i,at.getX(i)/radius/2+.5,at.getY(i)/radius/2+.5)
 return g
}

// Taupe sunray disc with the name on it.
const disc=once(()=>sunray(canvasTex(2048,2048,c=>{
 c.translate(1024,1024)
 c.scale(1024/discR,1024/discR)
 c.fillStyle='white'
 c.save(); c.translate(-8.05,-1.04); c.scale(.8,.9); c.translate(0,5.92)
 c.fill(new Path2D(NAME),'evenodd')
 c.restore()
 const script=new Path2D(VIEWMATIC)
 c.fill(script,'evenodd')
 c.strokeStyle='white'; c.lineWidth=.035; c.stroke(script)
}),{shade:new T.Color(0x817466),highlight:new T.Color(0xd9cfc1),lettering:new T.Color(0x1b1a19)}))

// Grained beige chapter ring with a track of thirds of a second.
const ring=once(()=>sharedStd({roughness:.62,metalness:.05,map:dialCanvas(2048,faceR,c=>{
 const random=seeded(32705)
 c.fillStyle='#c6beae'; c.fillRect(-faceR,-faceR,faceR*2,faceR*2)
 for(let i=0;i<26000;i++){
  c.fillStyle=random()<.5?'rgba(255,255,255,.14)':'rgba(80,70,55,.1)'
  c.fillRect((random()-.5)*faceR*2,(random()-.5)*faceR*2,.07,.07)
 }
 c.fillStyle='#17181a'
 for(let i=0;i<180;i++){
  if(Math.abs(i-90)<8&&i%15!==0)continue
  if(i===90)continue
  const five=i%15===0,one=i%3===0,w=five?.14:.09,from=five?16.3:one?16.5:17.02
  c.save(); c.rotate(i*tau/180); c.fillRect(-w/2,-17.62,w,17.62-from); c.restore()
 }
 for(const [text,side] of [['SWISS',-1],['MADE',1]] as const){
  c.save(); c.rotate(-side*.19)
  inscription(c,text,17.2,side<0?2.45:2.4,.6,17)
  c.restore()
 }
})}))

// Numerals are bent from a round polished section, as the applied ones are.
type Stroke=Pair[]
const loop:Stroke=Array.from({length:25},(_,i)=>[.45*sin(i*tau/24),-.2+.3*cos(i*tau/24)])
const DIGITS:Record<string,Stroke[]>={
 1:[[[0,.5],[0,-.5]]],
 2:[[[-.46,.24],[-.34,.44],[0,.5],[.34,.43],[.46,.23],[.34,.03],[-.05,-.23],[-.44,-.48]],[[-.46,-.5],[.48,-.5]]],
 3:[[[-.42,.37],[-.12,.5],[.27,.46],[.41,.26],[.27,.08],[-.1,.02],[.3,-.05],[.46,-.25],[.33,-.45],[-.05,-.5],[-.45,-.37]]],
 6:[[[.36,.49],[-.04,.42],[-.33,.2],[-.45,-.2]],loop]
}
DIGITS[9]=DIGITS[6].map(s=>s.map(([x,y]):Pair=>[-x,-y]))
// A flat bar along a stroke, with a bevel round its top.
function ribbon(line:Pair[],half:number){
 const closed=Math.hypot(line[0][0]-line[line.length-1][0],line[0][1]-line[line.length-1][1])<1e-6
 const side=(k:number)=>line.map(([x,y],i):Pair=>{
  const last=line.length-1
  const a=line[i>0?i-1:closed?last-1:0],b=line[i<last?i+1:closed?1:last]
  const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy)
  return [x-dy/n*half*k,y+dx/n*half*k]
 })
 return closed
  ? {outer:side(1).slice(0,-1),holes:[side(-1).slice(0,-1)]}
  : {outer:[...side(1),...side(-1).reverse()],holes:[]}
}
function numeral(p:T.Group,digit:string,x:number,y:number,w:number,h:number){
 const g=groupAt(p,x,y,0)
 for(const stroke of DIGITS[digit]){
  const points=stroke.map(([u,v])=>new T.Vector3(u*w,v*h,0))
  let line:Pair[]=points.map(q=>[q.x,q.y])
  if(points.length>2)line=new T.CatmullRomCurve3(points).getSpacedPoints(48).map((q):Pair=>[q.x,q.y])
  const {outer,holes}=ribbon(line,.2)
  put(g,shapeWithHoles(outer,holes,.3,.13),MAT.steelHand)
 }
}

// The winged H, about its middle, in millimetres on the dial.
const EMBLEM:Pair[]=[[-1.27,0],[-.66,.09],[-.6,.81],[-.35,.13],[.1,.13],[.5,.86],[.55,.13],[1.22,.04],[.55,-.11],[.45,-.99],[.1,-.29],[-.3,-.29],[-.65,-.99],[-.7,-.11]]
function markers(p:T.Group){
 numeral(p,'1',-1.7,15.78,1,3.1); numeral(p,'2',.55,15.78,2.45,3.05)
 numeral(p,'3',15.95,0,2.4,3.1)
 numeral(p,'6',0,-15.8,2.65,3.15)
 numeral(p,'9',-16,0,2.65,3.15)
 // Long daggers: two polished slopes on a ridge, pointing inward.
 for(const i of [1,2,4,5,7,8,10,11]){
  const g=groupAt(p,0,0,0,-i*tau/12)
  const a:Point=[-.55,17.3,.05],b:Point=[0,17.3,.42],c:Point=[.55,17.3,.05],tip:Point=[0,13.95,.07]
  facets(g,[[a,tip,b],[a,b,c]],polish)
  facets(g,[[b,tip,c]],satin)
 }
 // The winged H.
 slab(groupAt(p,-7.75,2.9),EMBLEM,polish,.02,.24,.03)
}

function hands(p:T.Group){
 const hand=(name:'hour'|'minute',z:number,angle:number,outline:Pair[],slot:Pair[])=>{
  const g=handAt(p,name,z,angle*pi/180)
  put(g,shapeWithHoles(mirror(outline),[slot],.12,.02),blued)
  slab(g,slot,MAT.whiteLume,.02,.08,.006)
  coin(g,blued,name==='hour'?1.02:.82,-.02,.17)
 }
 hand('hour',.34,55.6,[[0,-3.1],[.3,-2.3],[.66,-1.5],[.24,-.8],[.42,.4],[.74,2.2],[0,10.85]],[[0,1.75],[.34,2.9],[0,7],[-.34,2.9]])
 hand('minute',.64,-52.2,[[0,-3.7],[.22,-2.7],[.52,-1.8],[.2,-.8],[.34,.5],[.62,3.1],[0,17]],[[0,2.9],[.29,4.5],[0,11.6],[-.29,4.5]])
 const seconds=handAt(p,'seconds',.94,-222.7*pi/180)
 slab(seconds,mirror([[.14,-4.7],[.3,-3.6],[.17,-.6],[.16,1],[.075,17.2]]),blued,0,.06,.01)
 coin(seconds,blued,.55,-.04,.17)
 coin(seconds,polish,.2,.13,.06)
 coin(seconds,MAT.darkVoid,.09,.19,.012)
}

// The H-10 under the openings: a grained plate, then bridges, wheels and jewels at their own heights.
const perlage=(c:CanvasRenderingContext2D,span:number,base:string)=>{
 c.fillStyle=base; c.fillRect(-span,-span,span*2,span*2)
 for(let row=-span;row<span;row+=1.15)for(let x=-span;x<span;x+=1.15){
  const at=x+(Math.round(row/1.15)%2)*.57
  const g=c.createLinearGradient(at-.8,row-.8,at+.8,row+.8)
  g.addColorStop(0,'rgba(255,255,255,.75)'); g.addColorStop(.5,'rgba(95,95,100,.4)'); g.addColorStop(1,'rgba(255,255,255,.5)')
  c.fillStyle=g; c.beginPath(); c.arc(at,row,.8,0,tau); c.fill()
 }
}
const plate=once(()=>sharedStd({roughness:.45,metalness:.3,map:dialCanvas(1024,faceR,c=>perlage(c,faceR,'#b6b8ba'))}))
const bridge=once(()=>{
 const map=canvasTex(512,512,c=>{c.translate(256,256); c.scale(256/8,256/8); perlage(c,8,'#e2e3e4')})
 // A slab counts its picture in millimetres, so one tile covers 16 of them.
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.repeat.set(1/16,1/16)
 return sharedStd({roughness:.28,metalness:.5,map})
})
// A soft closed outline through the middles between the points.
const soften=(points:Pair[]):Pair[]=>points.flatMap((p,i)=>{
 const a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length]
 const from=[(a[0]+p[0])/2,(a[1]+p[1])/2],to=[(b[0]+p[0])/2,(b[1]+p[1])/2]
 return [0,1,2,3,4].map((j):Pair=>{
  const t=j/5,u=1-t
  return [u*u*from[0]+2*u*t*p[0]+t*t*to[0],u*u*from[1]+2*u*t*p[1]+t*t*to[1]]
 })
})
const ruby=sharedStd({color:0xa2195f,roughness:.2})

function wheel(p:T.Object3D,x:number,y:number,z:number,r:number,teeth:number,spokes:number){
 const outer:Pair[]=[]
 for(let i=0;i<teeth*4;i++){
  const a=i*tau/teeth/4,k=i%4<2?r:r-.24
  outer.push([k*sin(a),k*cos(a)])
 }
 const gaps:Pair[][]=Array.from({length:spokes},(_,n)=>{
  const at=(a:number,k:number):Pair=>[k*sin(a),k*cos(a)]
  const from=n*tau/spokes+.16,to=(n+1)*tau/spokes-.16,arc=[0,1,2,3,4,5,6].map(i=>from+(to-from)*i/6)
  return [...arc.map(a=>at(a,r*.72)),...arc.reverse().map(a=>at(a,r*.3))]
 })
 const g=groupAt(p,x,y,z)
 put(g,shapeWithHoles(outer,gaps,.22,.02),gilt)
 coin(g,polish,r*.16,.22,.12)
}
function jewel(p:T.Object3D,x:number,y:number,z:number,r:number){
 coin(p,gilt,r*1.6,z,.12,x,y)
 coin(p,ruby,r,z+.1,.12,x,y)
 coin(p,MAT.darkVoid,r*.22,z+.2,.03,x,y)
}
function screw(p:T.Object3D,x:number,y:number,z:number,r=.42,turn=.6){
 coin(p,polish,r,z,.18,x,y)
 box(p,MAT.darkVoid,x,y,z+.12,r*1.7,r*.26,.08,.01).rotation.z=turn
}

function movement(root:T.Group){
 put(root,new T.CircleGeometry(faceR,192),plate(),0,0,dialZ-1.7)
 // Above three o'clock the plate is plain.
 put(root,new T.RingGeometry(8.3,13.4,96,1,-.62,2.55),soft,0,0,dialZ-1.69)
 const m=groupAt(root,0,0,dialZ-1.55)
 // Twelve o'clock: the balance under its cock, with the hairspring.
 // The dark well it swings in, then the rim and three arms, standing clear of the plate.
 put(m,new T.RingGeometry(2.6,4.05,96),MAT.darkVoid,.4,6.7,-.12)
 put(m,new T.TorusGeometry(4.3,.27,10,96),gilt,.4,6.7,.5)
 for(let i=0;i<3;i++)box(groupAt(m,.4,6.7,.45,i*tau/3+.2),gilt,0,2.1,0,.42,4.2,.2)
 coin(m,satin,.6,-.16,.7,.4,6.7)
 for(let r=.7;r<2.6;r+=.2)put(m,new T.RingGeometry(r,r+.07,64),soft,.4,6.7,.24)
 // The cock: round lobes, standing over the lower half of the balance.
 slab(m,soften(read([[336,262],[375,232],[425,238],[455,215],[505,222],[525,245],[520,285],[575,250],[640,246],[668,272],[640,300],[668,328],[630,358],[575,352],[545,378],[545,412],[500,428],[470,410],[455,378],[420,380],[400,345],[348,310]])),bridge(),-.16,1.14,.08)
 slab(m,read([[452,118],[488,108],[505,135],[500,228],[478,226],[476,196],[458,188]]),gilt,.7,.34,.05)
 slab(m,read([[470,235],[540,228],[560,265],[530,310],[480,300],[462,262]]),bridge(),-.16,1.02,.06)
 jewel(m,.4,6.6,1.0,.48); jewel(m,-1.3,4.25,1.0,.3)
 screw(m,-2.7,6.9,1.0); screw(m,3.6,5.6,1.0); screw(m,-.6,5.0,1.0,.3,-.4)
 wheel(m,.1,1.55,.05,2.55,40,4)
 // Holes in the cock and the plate's small parts.
 for(const [u,v,r] of [[430,250,.42],[618,330,.4],[470,322,.3]] as const){
  const [[x,y]]=read([[u,v]]); coin(m,polish,r,.96,.12,x,y); coin(m,MAT.darkVoid,r*.55,1.05,.05,x,y)
 }
 // Three o'clock: the winding and setting work under its own bridge.
 slab(m,soften(read([[712,150],[790,158],[880,235],[890,300],[868,330],[885,380],[850,400],[825,330],[775,255],[722,205]])),bridge(),-.16,.91,.08)
 slab(m,soften(read([[852,418],[905,430],[918,470],[890,500],[892,545],[935,590],[945,630],[915,668],[870,672],[845,640],[880,615],[878,585],[855,550],[850,480]])),satin,-.16,.96,.08)
 for(const [u,v,r] of [[758,197,.5],[845,305,.42],[885,625,.4],[855,672,.34]] as const){
  const [[x,y]]=read([[u,v]]); screw(m,x,y,.8,r,x)
 }
 for(let i=0;i<13;i++)box(m,polish,10.35,-.1-i*.19,.3,.95,.09,.3,.01)
 // The broad plain rail round the outside, then the setting lever and the small wheel.
 put(m,new T.RingGeometry(11.75,12.55,128,1,-.62,2.55),satin,0,0,.55)
 put(m,new T.RingGeometry(12.55,12.9,128,1,-.62,2.55),polish,0,0,.62)
 put(m,new T.RingGeometry(12.9,13.3,128,1,-.62,2.55),dark,0,0,.3)
 slab(m,soften(read([[860,440],[890,450],[886,505],[910,540],[945,575],[925,605],[892,578],[860,522]])),satin,.45,.46,.1)
 slab(m,soften(read([[838,600],[882,582],[900,625],[872,664],[843,640]])),polish,.55,.4,.06)
 wheel(m,9.35,-3.55,.25,1.15,20,3)
 // Seven o'clock: a train wheel under a grained bridge.
 wheel(m,-4.45,-7.35,.62,3.3,56,5)
 wheel(m,-1.35,-2.95,.08,1.55,24,4)
 slab(m,soften(read([[240,640],[320,610],[392,584],[468,615],[462,660],[448,720],[425,800],[390,812],[345,775],[300,728],[258,690]])),bridge(),-.16,1.22,.08)
 jewel(m,-4.15,-6.1,1.1,.55); jewel(m,-2.7,-2.45,1.1,.26)
 // The thin curved arm at the edge of the opening.
 slab(m,soften(read([[188,688],[232,655],[250,672],[206,715],[212,800],[292,872],[372,892],[370,915],[285,900],[200,830],[150,745]])),satin,-.16,.56,.06)
 for(const [u,v] of [[190,692],[268,882],[350,915]] as const){
  const [[x,y]]=read([[u,v]]); screw(m,x,y,-.1,.45,y)
 }
}

/** The polished lip round each opening. */
function lips(root:T.Group){
 for(const hole of holes){
  const path=new T.CurvePath<T.Vector3>()
  hole.forEach(([x,y],i)=>{
   const [u,v]=hole[(i+1)%hole.length]
   path.add(new T.LineCurve3(new T.Vector3(x,y,0),new T.Vector3(u,v,0)))
  })
  put(root,new T.TubeGeometry(path,480,.17,8,true),polish,0,0,dialZ+.02)
 }
}

const logo=once(()=>engraving(17,2.4,c=>{c.fillStyle=c.strokeStyle='#8b8c8e'; inscription(c,'HAMILTON',0,15.6,1.75,18)}))
// A butterfly clasp with a button on each side.
const clasp:ClaspStyle={half:7.4,build(space){
 const {top,low}=space,w=space.width/2
 for(const side of [-1,1]){
  const upper=side>0,piece=space.piece(upper?'clasp-lock':'clasp-link',upper?6:12)
  const plate={top,low,face:satin,edge:polish,bevel:.14}
  piece.tile({...plate,x:[-w,w],s:upper?[.05,4.4]:[-4.4,-.05]})
  // The second and fourth rows of links reach into the end of each plate.
  for(const [from,to,into] of [[-1,-.59,0],[-.59,-.21,1],[-.21,.21,0],[.21,.59,1],[.59,1,0]]){
   const s:Pair=upper?[4.4,7.4]:[-7.4,-4.4]
   piece.tile({...plate,top:into?top-.18:top,x:[w*from,w*to],s,bevel:into?.3:.14})
  }
  if(upper)piece.decal(logo(),w*1.6,w*1.6*2.4/17,2.3,top)
  piece.done()
 }
 base(space,(top+low)/2,w+.05,[.8,7,1.7],polish)
 foldTwice(space)
}}

const deck=traced([[-4,8.6],[0,8.65],[6,8.5],[12,8.0],[17,6.9],[22,5.0],[25,3.6]])

function openheart(a:number,b:number){
 const root=new T.Group()
 exhibition(root,{id:'jazzmaster',back:{winR:12.22,outR:18.5,rimR:19.85,ringR:14.85,notchR:17.25,code:'H327050',codeR:15.05,rotorR:11.75,moveScale:1,water:'WATER RESISTANT 5 bar/72.5 psi',slots:true,emblem:EMBLEM}})
 put(root,polar([[19.7,8.55],[20.3,8.55],[20.45,8.4],[20.5,7.4],[20.4,5.6],[19.95,3.6],[18.8,2.2],[16.6,1.65]]),polish)
 buildLugs(root,{
  inner:11.04,length:25,clip:20.2,
  edge:traced([[-4,20.35],[0,20.7],[2,20.66],[4,20.4],[6,19.9],[8,19.37],[10,18.57],[12,17.82],[14,16.74],[16,15.78],[18,14.95],[20,14.25],[22,13.62],[24,12.6],[25,11.5]]),
  top:deck,
  bottom:traced([[-4,3.4],[0,3.45],[6,3.3],[12,2.8],[17,1.95],[22,.95],[25,.45]]),
  fall:.3,belly:.3,bevel:.75,tip:.3,rake:1.06,face:satin,flank:satin,edgeFinish:polish
 })
 // Each lug starts as a raised, bevelled point beside the case ring.
 for(const x of [-1,1])for(const y of [-1,1]){
  const point:Pair[]=[[17.2,11.9],[18.1,10.4],[18.45,10.35],[18.4,10.8],[17.55,12.3]]
  const turned=point.map(([u,v]):Pair=>[u*x,v*y])
  slab(root,x*y>0?turned:turned.reverse(),polish,8.1,.6,.16)
 }
 for(const side of [-1,1])put(root,new T.CylinderGeometry(.68,.68,22.4,32).rotateZ(pi/2),soft,0,side*21.4,3.1)
 put(root,polar([[18.45,9.95],[18.55,10.3],[18.75,10.45],[19.35,10.32],[19.9,10.03],[20.35,9.62],[20.6,9.15],[20.65,8.6],[20,8.5]]),polish)
 put(root,polar([[18.3,dialZ-.1],[18.5,10],[18.48,10.1]]),satin)
 put(root,grid(256,28,(u,v)=>[sin(u*tau)*18.6*v,cos(u*tau)*18.6*v,11.44-.99*v*v]),MAT.crystal).renderOrder=1

 const crown=groupAt(root,20.9,0,5.8)
 crown.rotation.y=pi/2
 put(crown,polar([[2.9,.38],[2.14,.35],[2.14,0]]),polish)
 const rib=(r:number,z:number,cut:number)=>({valley:[r-cut,z] as Pair,ridge:[r,z] as Pair})
 flutes(crown,30,[rib(3.05,.36,.02),rib(3.53,.62,.26),rib(3.53,2.8,.26),rib(3.22,3.05,.02)],polish)
 put(crown,polar([[0,3.36],[2.75,3.3],[3.05,3.18],[3.22,3.03]]),satin)
 slab(crown,EMBLEM.map(([x,y]):Pair=>[x*1.95,y*1.95]),polish,3.34,.26,.05)

 movement(root)
 const face=groupAt(root,0,0,dialZ)
 const outer=new T.Shape(),inner=new T.Path()
 outer.absarc(0,0,faceR,0,tau,false); inner.absarc(0,0,discR,0,tau,true); outer.holes.push(inner)
 put(face,flat(outer,faceR),ring()).castShadow=false
 put(face,flat(pierced(discR),discR),disc(),0,0,.004)
 lips(root)
 markers(face)
 hands(face)

 fitBand(root,a,b,(band,a,b)=>jazzmaster(band,a,b,{
  top:deck,startY:23.6,startZ:2.9,width:21.96,claspWidth:20,from:17,bend:20.5
 },clasp))
 return root
}

export const models:Models={
 'hamilton-jazzmaster-open-heart':openheart
}
