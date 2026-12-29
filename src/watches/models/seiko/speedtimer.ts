import * as T from 'three'
import {caseSkin,seikoMark} from '../../brands/seiko-diver.ts'
import {buildBracelet} from '../../bracelet.ts'
import {figures,windowTex} from '../../calendar.ts'
import {engraving,fold} from '../../clasp.ts'
import type {ClaspStyle} from '../../clasp.ts'
import {mask} from '../../dial-print.ts'
import {box,coin,flutedCrown,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau,wire} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {FORTY,H16,H24,H8,RESERVE,SIXTY,TACHY,TRACK,TWENTY} from '../../print/speedtimer-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

// Seiko Prospex Speedtimer Solar SSC961, 39 mm. Plan and dial measured on Seiko's front photo at 15.68 px/mm,
// heights on Long Island Watch's crown side photo, scaled to the published 13.3 mm.

const {PI:pi,sin,cos,abs,min,max}=Math
const {steel,steelSatin:satin,steelHand}=MAT
const turned=metal('steel','turned')

/* ---------- Case ---------- */

const L=22.75,INNER=10.08
/** An arc beside the crown that runs out into straight lugs. */
const flank=(y:number)=>{const t=min(1,max(0,(y-2)/9));return 19.35-.425*(9*(t**3-t**4/2)+max(0,y-11))}
const deck=(y:number)=>8.75-5*(y/L)**2.6
const foot=(y:number)=>2.8-2.25*(y/L)**2

const stamp=once(()=>engraving(25,25,c=>{
 seikoMark(c,0,-1.55,9.4)
 c.save();c.translate(0,2.3);c.scale(1.35,1.35);prospex(c);c.restore()
 c.font='500 1.02px Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='middle'
 // The words stand around the edge with their tops outward, clockwise from 12.
 const words=['STAINLESS STEEL','SAPPHIRE CRYSTAL','SOLAR','000000','V192-0AF0','MADE IN JAPAN','WATER RESISTANT 10 BAR'],step=.0605
 const gap=(tau-words.join('').length*step)/words.length
 let at=-words[0].length*step/2
 for(const word of words){
  for(const letter of word){c.save();c.rotate(at+step/2);c.fillText(letter,0,-11.35);c.restore();at+=step}
  at+=gap
 }
},0x7a7c80))

function housing(root:T.Object3D){
 const tip:Pair[]=[[INNER,L],[10.5,L],[11.6,L-.02],[12.05,L-.18],[12.4,L-.42],[12.68,L-.75]]
 const from=L-1.05
 const side=Array.from({length:121},(_,i):Pair=>{const y=from*(1-i/60);return [flank(abs(y)),y]})
 const edge=[...tip,...side,...tip.map(([x,y]):Pair=>[x,-y]).reverse()]
 for(const s of [1,-1] as const)
  caseSkin(root,s,edge,{inner:INNER,length:L,clip:17.6,flank,deck:y=>deck(abs(y)),foot,steep:()=>false})
 put(root,polar([[14.6,9.3],[18.7,9.3],[18.75,9.1],[18.75,8.4],[17.95,8.2],[17.95,2.5],[17.7,2.2]]),steel)
 for(const t of [-1,1])put(root,new T.CylinderGeometry(.75,.75,20.1,24).rotateZ(pi/2),steel,0,t*21.2,2.5)

 const back=groupAt(root);back.rotation.y=pi
 put(back,polar([[0,0],[12.7,0],[13,-.08],[15.75,-1.2],[16.2,-1.35],[16.45,-1.75],[17.8,-2.25]]),turned)
 for(let i=0;i<6;i++){
  // Pockets for the tool, square to the sloping rim.
  const notch=groupAt(groupAt(back,0,0,0,(i+.5)*pi/3),0,15.05,-.93)
  notch.rotation.x=-.387
  box(notch,MAT.darkVoid,0,0,0,2,1.3,.06,.02)
  box(notch,steelHand,0,.08,.01,1.7,.95,.07,.02)
 }
 put(back,new T.PlaneGeometry(25,25),stamp(),0,0,.012)

 // The pushers point away from the pinion. A plain sleeve stands in the flank and the cap slides out of it.
 const buttons=groupAt(root)
 for(const s of [1,-1]){
  const at=groupAt(buttons,0,0,4.45)
  at.rotation.order='ZYX';at.rotation.z=s*28.6*pi/180;at.rotation.y=pi/2
  put(at,polar([[1.75,21.15],[1.8,21.55],[2.36,21.58],[2.5,21.44],[2.5,17]]),steel)
  put(at,polar([[0,24.02],[1.95,24],[2.18,23.9],[2.28,23.68],[2.28,22],[2.16,21.86],[1.72,21.84],[1.72,21]]),turned)
 }
 const crown=flutedCrown(root,{x:19.1,z:4.35,radius:3.48,length:4.02,neckLen:.6,flutes:28,cut:.38,dome:.5,body:steel})
 coin(crown,turned,2.25,4,.08)
}

/* ---------- Bezel ---------- */

const RIM=19.45,EDGE=17.66
const insert=once(()=>sharedStd({roughness:.4,metalness:.3,envMapIntensity:.5,map:dialCanvas(2048,RIM,c=>{
 const random=seeded(961),sheen=c.createConicGradient(-.6,0,0)
 for(let i=0;i<=8;i++)sheen.addColorStop(i/8,i%2?'#17191a':'#0a0b0c')
 c.fillStyle=sheen;c.fillRect(-RIM,-RIM,2*RIM,2*RIM)
 c.lineWidth=.02
 for(let i=0;i<220;i++){
  c.strokeStyle=`rgba(150,150,150,${random()*.1})`
  c.beginPath();c.arc(0,0,15.9+random()*3.6,0,tau);c.stroke()
 }
 c.strokeStyle='#4b403c';c.lineWidth=.07
 c.beginPath();c.arc(0,0,EDGE,0,tau);c.stroke()
 c.fillStyle='#eceeee'
 c.fill(new Path2D(TACHY),'evenodd')
})}))
const black=metalBlack()
function metalBlack(){return sharedStd({color:0x151618,roughness:.3,metalness:.55,envMapIntensity:.7})}
const glassEdge=sharedStd({color:0x8c8f92,roughness:.4,metalness:.25,envMapIntensity:.55})
const rehaut=sharedStd({color:0x3c3d3f,roughness:.42,metalness:.45,envMapIntensity:.7})

function bezel(root:T.Object3D){
 put(root,polar([[RIM,10.36],[19.52,10.26],[19.52,9.62],[19.4,9.5],[18.6,9.46],[18.3,9.2]]),black)
 const ring=polar([[15.95,12.14],[EDGE,11.86],[EDGE,11.86],[RIM,10.36]]),{position:p,uv}=ring.attributes
 for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/(2*RIM)+.5,p.getY(i)/(2*RIM)+.5)
 put(root,ring,insert())
 put(root,polar([[15.62,11.8],[15.7,12.1],[15.82,12.17],[15.95,12.14]]),black)
 // The edge of the sapphire catches the light as a pale ring.
 put(root,polar([[15.12,11.62],[15.62,11.82]]),glassEdge)
 put(root,polar([[14.08,DIAL_Z],[15.12,11.62]]),rehaut)
 put(root,grid(256,28,(u,v)=>[15.62*v*sin(tau*u),15.62*v*cos(tau*u),13.3-.45*v*v-.75*v**24]),MAT.crystal).renderOrder=1
}

/* ---------- Dial ---------- */

const DIAL=14.15,DIAL_Z=9.55,SIDE=7.44,SMALL=-7.43
/** Middle and radius of the 60-minute counter, the 24-hour hand and the running seconds. */
const registers=[[-SIDE,0,4.44],[SIDE,-.04,4.46],[0,SMALL,3.78]] as const

/** The emblem of Prospex, 1.98 mm wide, around its middle. Y down. */
function prospex(c:CanvasRenderingContext2D){
 c.save();c.scale(1/324,1/324);c.translate(-393,-392)
 c.lineWidth=45;c.lineCap='butt';c.lineJoin='miter';c.miterLimit=5
 c.fill(new Path2D('M78 140H345L316 192H172L262 302L234 330Z'))
 c.fill(new Path2D('M60 642L442 142H728L552 347H372L142 642Z M392 302L532 304L640 186L468 184Z'),'evenodd')
 c.fill(new Path2D('M384 420H564L728 642H474L418 560H470L496 598H650L542 464H384Z'))
 c.fill(new Path2D('M228 642L268 582H342L376 642Z'))
 c.restore()
}
const face=once(()=>{
 const print=dialCanvas(3072,DIAL,c=>{
  c.fillStyle='#e8e6e4';c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
  c.fillStyle='#17191a'
  for(let i=0;i<300;i++){
   const beside=i%25
   // Numerals stand in the track except at the four markers that reach it.
   const numeral=i%75>1&&i%75<74?.055*(i===25?.62:1):0
   const away=min(beside,25-beside)*tau/300
   if(i%75&&away<numeral)continue
   if(!(i%75))continue
   c.save();c.rotate(i*tau/300)
   if(i%5)c.fillRect(-.032,-13.6,.064,.44)
   else c.fillRect(-.045,-13.6,.09,.76)
   c.restore()
  }
  c.fill(new Path2D(TRACK),'evenodd');c.fill(new Path2D(RESERVE),'evenodd')
  c.save();c.translate(.02,-4.1);prospex(c);c.restore()
  c.font='500 .5px Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='middle'
  for(const [text,from,to] of [["MOV'T JAPAN",173.7,157.9],['V192-00AB R5 2',144.6,126.6]] as const){
   const letters=[...text]
   letters.forEach((letter,i)=>{
    c.save();c.rotate((from+(to-from)*i/(letters.length-1)-180)*pi/180);c.fillText(letter,0,12.76);c.restore()
   })
  }
  // The solar cells show through the three small dials.
  for(const [n,[x,y,r]] of registers.entries()){
   c.save();c.translate(x,-y)
   c.fillStyle='#2c2430';c.beginPath();c.arc(0,0,r+.05,0,tau);c.fill()
   c.fillStyle='rgba(10,8,14,.55)';c.beginPath();c.arc(0,0,1.12,0,tau);c.fill()
   c.fillStyle='#eceaec'
   const hours=n===1,count=hours?24:60,end=n===2?3.68:4.12
   for(let i=0;i<count;i++){
    const third=i%(count/3)===0
    c.save();c.rotate(i*tau/count)
    if(third)c.fillRect(-.075,-end,.15,n===2?.62:.8)
    else if(!hours&&i%5===0)c.fillRect(-.07,-end,.14,n===2?.42:.5)
    else c.fillRect(-.032,-end,.064,n===2?.38:hours?.44:.46)
    c.restore()
   }
   c.restore()
  }
  c.fillStyle='#eceaec'
  const text=(path:string,x=0,y=0)=>{c.save();c.translate(x,y);c.fill(new Path2D(path),'evenodd');c.restore()}
  for(const path of [SIXTY,FORTY,TWENTY,H24,H16,H8])text(path)
  text(SIXTY,7.25,7.68);text(FORTY,7.42,7.44);text(TWENTY,7.2,7.59)
 })
 return {
  white:sharedStd({map:print,roughness:.74,metalness:.03,envMapIntensity:.36}),
  cell:sharedStd({map:print,roughness:.42,metalness:.12,envMapIntensity:.4})
 }
})
const wall=sharedStd({color:0x807d7b,roughness:.6,metalness:.2,envMapIntensity:.4})

/** The wheel is read from outside, so it lies 40 degrees round. */
const TURN=-39*pi/180,WINDOW=[7.83,-7.06,1.92,2.12] as const
const date=once(()=>sharedStd({roughness:.65,map:windowTex(2.1,2.3,{date:6},(c,roll)=>{
 c.fillStyle='#f0f0f1';c.fillRect(-2,-2,4,4)
 c.strokeStyle='#101112'
 roll('date',[-1.05,-1.15,2.1,2.3],(value,posed)=>{
  if(!posed)return figures(c,value,{x:0,y:.06,height:1.02,pen:.17,one:1.32,two:1.62,gap:.12})
  c.lineWidth=.2;c.lineCap='round'
  c.stroke(new Path2D('M.69 -.27C.5 -.4 .1 -.44 -.18 -.41C-.52 -.35 -.68 -.1 -.7 .17C-.7 .46 -.4 .55 -.02 .54C.42 .54 .66 .42 .68 .2C.68 -.02 .42 -.1 .05 -.1C-.3 -.1 -.58 0 -.66 .14'))
 })
})}))
const wordmark=once(()=>[.35,.7,1].map(t=>sharedStd({
 color:new T.Color(0x34373a).multiplyScalar(t),metalness:.5,roughness:.3,transparent:true,depthWrite:false,
 alphaMap:mask(1024,8.4,c=>seikoMark(c,0,0,7.76))
})))

function dial(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z),{white,cell}=face()
 const printed=(g:T.BufferGeometry,m:T.Material,x=0,y=0)=>{
  const {position,uv}=g.attributes
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+(position.getX(i)+x)/(2*DIAL),.5+(position.getY(i)+y)/(2*DIAL))
  put(p,g,m,x,y)
 }
 const plate=new T.Shape();plate.absarc(0,0,DIAL,0,tau)
 for(const [x,y,r] of registers){const hole=new T.Path();hole.absarc(x,y,r,0,tau,true);plate.holes.push(hole)}
 const [wx,wy,ww,wh]=WINDOW,corner=(x:number,y:number)=>new T.Vector2(wx+x*cos(TURN)-y*sin(TURN),wy+x*sin(TURN)+y*cos(TURN))
 plate.holes.push(new T.Path([[-1,-1],[-1,1],[1,1],[1,-1]].map(([x,y])=>corner(x*ww/2,y*wh/2))))
 printed(new T.ShapeGeometry(plate,128),white)
 for(const [x,y,r] of registers){
  printed(new T.CircleGeometry(r+.02,96).translate(0,0,-.24),cell,x,y)
  put(p,polar([[r,-.25],[r,0]]),wall,x,y)
 }
 const sight=groupAt(p,wx,wy,0,TURN)
 put(sight,new T.PlaneGeometry(2.1,2.3),date(),0,0,-.26)
 for(const s of [-1,1]){
  box(sight,wall,s*(ww/2+.05),0,-.15,.1,wh+.2,.28,.01)
  box(sight,wall,0,s*(wh/2+.05),-.15,ww+.2,.1,.28,.01)
 }
 wordmark().forEach((m,i)=>{put(p,new T.PlaneGeometry(8.4,8.4),m,.07,6.62,.03+i*.05).castShadow=false})

 // Polished bars. Their inner end is cut at a slant, and the four at the quarters end in lume at the track.
 const bar=(at:T.Object3D,x:number,w:number,from:number,to:number)=>{
  const h=.5,cut=.5,b=.05,l=x-w/2,r=x+w/2
  const g=new T.ExtrudeGeometry(new T.Shape([[from,0],[to,0],[to,h],[from+cut,h],[from,.12]].map(([s,z])=>new T.Vector2(s,z))),{depth:w-2*b,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2})
  // S runs along the bar, the outline stands on its flank.
  g.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0)).setPosition(l+b,0,0))
  void r
  put(at,g,steel)
 }
 const plot=(at:T.Object3D,x:number,y:number,w:number,h:number)=>{
  const ring=(a:number,b:number):Pair[]=>[[x-a,y-b],[x+a,y-b],[x+a,y+b],[x-a,y+b]]
  put(at,shapeWithHoles(ring(w/2-.02,h/2-.02),[ring(w/2-.1,h/2-.1).reverse()],.42,.02),steel,0,0,.02)
  box(at,MAT.beigeLume,x,y,.23,w-.22,h-.22,.46,.04)
 }
 for(let i=0;i<12;i++){
  const at=groupAt(p,0,0,0,-i*pi/6)
  if(i===3||i===9)plot(at,0,13.17,1.28,.92)
  else if(i===6){bar(at,0,1.52,11.7,12.68);plot(at,0,13.2,1.52,.98)}
  else if(i===0)for(const s of [-1,1]){bar(at,s*.39,.73,9.85,12.68);plot(at,s*.39,13.2,.73,.98)}
  else bar(at,0,.84,10.1,12.58)
 }
 hands(p)
}

const lacquer=sharedStd({color:0x17181a,roughness:.55,metalness:.1,envMapIntensity:.35})
const whiteLacquer=sharedStd({color:0xf2f2f3,roughness:.4,metalness:.05,envMapIntensity:.45})
const beige=MAT.beigeLume

function hands(p:T.Object3D){
 // Small hands: silver bosses with a white, tapering pointer.
 for(const [n,[x,y]] of registers.entries()){
  const angle=[107.5,-152.7,83][n]*pi/180,length=[3.5,3.62,3.22][n]
  const hand=n===2?handAt(p,'seconds',.12,angle,x,y):n===1?handAt(p,'gmt',.12,angle,x,y):groupAt(p,x,y,.12,angle)
  slab(hand,mirror([[.17,0],[.11,length-.12],[.05,length]]),whiteLacquer,0,.07,.015)
  coin(hand,steel,.56,-.02,.14)
  wire(hand,steel,.5,.05,.13)
  coin(p,steelHand,.34,-.24,.62,x,y)
  coin(p,MAT.darkVoid,.12,.38,.015,x,y)
 }
 const sword=(name:'hour'|'minute',z:number,degrees:number,half:number,shoulder:number,tip:number,tail:[number,number],lume:Pair[])=>{
  const hand=handAt(p,name,z,degrees*pi/180)
  const [w,back]=tail
  const outer=mirror([[w,-back],[w*.86,0],[.34,1.9],[.34,2],[half,2.02],[half,shoulder],[.05,tip]])
  put(hand,shapeWithHoles(outer,[mirror(lume).reverse()],.14,.015),lacquer)
  slab(hand,mirror(lume.map(([x,y]):Pair=>[x,y])),beige,.015,.1,.004)
  coin(hand,lacquer,1.16,0,.15)
 }
 sword('hour',.72,57,.64,7.68,8.98,[.38,2],[[.42,2.72],[.42,7.5],[.03,8.35]])
 sword('minute',1.06,-52.2,.43,12.25,13.42,[.29,2.05],[[.215,2.86],[.215,11.95],[.03,12.35]])
 const chrono=groupAt(p,0,0,1.42)
 slab(chrono,[[-.33,-5.65],[.33,-5.65],[.24,0],[-.24,0]],lacquer,0,.08,.01)
 slab(chrono,mirror([[.07,0],[.055,13.2]]),lacquer,0,.08,.01)
 put(chrono,shapeWithHoles([[-.53,7.84],[.53,7.84],[.05,9.26],[-.05,9.26]],[[[0,8.88],[.29,8.03],[-.29,8.03]]],.09,.01),lacquer)
 slab(chrono,[[-.28,8.04],[.28,8.04],[0,8.86]],beige,.05,.03,.004)
 coin(chrono,lacquer,.82,0,.14)
 coin(p,steelHand,.24,1.5,.14)
 coin(p,MAT.darkVoid,.11,1.63,.015)
}

/* ---------- Bracelet ---------- */

const name=once(()=>engraving(11,3,c=>seikoMark(c,0,0,9.6)))
/** One plain brushed cover, 24 mm long, with a button in each polished flank and the name cut across it. */
const clasp:ClaspStyle={half:11.8,build(space){
 const w=space.width/2+.35,{top}=space,low=space.low+.3,end=12
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-w,w],s:[-end,end],top:top+.5,low,face:satin,edge:steel,bevel:.22})
 cover.decal(name(),11,3,0,top+.5)
 cover.pushers(1.4,(top+low)/2+.1,w+.12,[.8,7,1.7],steel)
 cover.done()
 fold(space,[end*.4,1.3],[-end*.88,.9],[end*.88,.5])
}}

function speedtimer(a:number,b:number){
 const root=new T.Group()
 housing(root);bezel(root);dial(root)
 fitBand(root,a,b,(band,a,b)=>{
  const outside={width:5,face:satin,side:steel,edge:steel,bevel:.16}
  buildBracelet(band,{
   path:new BandPath(wristCurve(a,b,23,2.35,2.05)),
   pitch:9.4,thick:3.4,arch:.55,roll:.95,taper:.9,
   columns:[{...outside,x:-7.4},{x:0,width:9.8,face:satin,edge:steel,phase:.42,lift:.06,bevel:.16},{...outside,x:7.4}],
   endLink:{from:15.2,top:y=>deck(y)-.3,bend:20.4,joint:22.6,half:10.02},
   clasp
  })
 })
 return root
}

export const models:Models={
 'seiko-speedtimer-solar':speedtimer
}
