import * as T from 'three'
import {caseSkin,seikoMark} from '../../brands/seiko-diver.ts'
import {buildBracelet} from '../../bracelet.ts'
import {WEEKDAYS,typed,windowTex} from '../../calendar.ts'
import {engraving,fold} from '../../clasp.ts'
import {mask} from '../../dial-print.ts'
import type {ClaspStyle} from '../../clasp.ts'
import {box,coin,flutedCrown,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau,wire} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath,linkProfile} from '../../links.ts'
import {MAT,dialCanvas,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {AUTOMATIC,CHRONOGRAPH,SEIKO,SUWA,WATER} from '../../print/pogue-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

// Seiko 6139-6002 "Pogue", the yellow chronograph of 1969 to 1979. Plan and dial measured on Analog:Shift's
// straight front photo at 28.6 px/mm, heights on its two side photos.

const {PI:pi,sin,cos,min,max,abs}=Math
const {steel,steelSatin:satin,steelHand}=MAT

/* ---------- Case ---------- */

const L=22.3,INNER=9.55
/** Half width of the barrel case along Y. */
const WIDTHS:Pair[]=[[0,20.55],[4,20.25],[8,19.65],[10,19.1],[12,18.45],[14,17.5],[16,16.5],[18,15.35],[20,14.1],[22,12.75],[L,12.4]]
function flank(y:number){
 const t=min(abs(y),L),i=max(1,WIDTHS.findIndex(([at])=>at>=t))
 const [a,x]=WIDTHS[i-1],[b,z]=WIDTHS[i]
 return x+(z-x)*(t-a)/(b-a)
}
/** High over most of the length, then a flat facet down to each lug tip. */
const deck=(y:number)=>abs(y)<17.7?8.9-1.1*(y/17.7)**2:7.8-(abs(y)-17.7)*.69
const foot=(y:number)=>2.8-.7*(y/L)**2

const stamp=once(()=>engraving(24,24,c=>{
 c.font='400 1.15px Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='middle'
 seikoMark(c,0,.6,7)
 c.save();c.translate(0,-2.2);c.scale(1.5,1.5);c.translate(0,3.07);c.fill(new Path2D(SUWA),'evenodd');c.restore()
 // One band frames the model and what the case is, open beside the serial number.
 c.strokeStyle='#fff';c.lineWidth=.09
 const from=-pi/2+40*pi/180,to=-pi/2+320*pi/180
 c.beginPath();c.arc(0,0,9.6,from,to);c.arc(0,0,6.9,to,from,true);c.closePath();c.stroke()
 // Words stand with their tops outward. The serial number is left as zeros.
 for(const [word,middle] of [['STAINLESS STEEL',85],['6139-6002',180],['WATER RESISTANT',-85],['JAPAN J',20],['000000',-19]] as const){
  const letters=[...word],step=5.3*pi/180
  letters.forEach((letter,i)=>{
   c.save();c.rotate(middle*pi/180+(i-(letters.length-1)/2)*step);c.fillText(letter,0,-8.25);c.restore()
  })
 }
},0x8b8d91))

function housing(root:T.Object3D){
 const tip:Pair[]=[[INNER,L],[10.6,L],[11.6,L-.05],[12.1,L-.22]]
 const from=L-.4
 const side=Array.from({length:121},(_,i):Pair=>{const y=from*(1-i/60);return [flank(y),y]})
 const edge=[...tip,...side,...tip.map(([x,y]):Pair=>[x,-y]).reverse()]
 for(const s of [1,-1] as const)
  caseSkin(root,s,edge,{inner:INNER,length:L,clip:19,flank,deck,foot,steep:()=>false,flankFace:satin})
 put(root,polar([[15,9.2],[19.1,9.2],[19.1,8.4],[17.9,8.2],[17.9,2.9],[17.2,2.6]]),steel)
 for(const t of [-1,1])put(root,new T.CylinderGeometry(.7,.7,19.1,24).rotateZ(pi/2),steel,0,t*21.3,3.2)

 // A broad polished ring around a raised, frosted middle with the lettering, and six notches.
 const back=groupAt(root);back.rotation.y=pi
 put(back,polar([[12.1,0],[12.4,-.15],[15.2,-1.2],[16.4,-1.7],[17.3,-2.65]]),steel)
 put(back,polar([[0,0],[12.1,0]]),metal('steel','turned'))
 for(let i=0;i<6;i++){
  const notch=groupAt(groupAt(back,0,0,0,i*pi/3),0,14.95,-1.08)
  notch.rotation.x=-.35
  box(notch,MAT.darkVoid,0,0,0,1.9,1.5,.06,.02)
  box(notch,steelHand,0,.1,.01,1.55,1.05,.07,.02)
 }
 put(back,new T.PlaneGeometry(24,24),stamp(),0,0,.012)

 // Barrel pushers at 2 and 4, pointing away from the pinion, and a knurled crown sunk into the case.
 const buttons=groupAt(root)
 for(const s of [1,-1]){
  const at=groupAt(buttons,0,0,5.6)
  at.rotation.order='ZYX';at.rotation.z=s*30.5*pi/180;at.rotation.y=pi/2
  put(at,polar([[1.6,20.2],[1.65,20.75],[2.3,20.8],[2.4,20.66],[2.4,17]]),steel)
  put(at,polar([[0,23.35],[1.7,23.33],[2,23.2],[2.1,22.95],[2.1,21.1],[1.95,20.95],[1.55,20.93],[1.55,20]]),steel)
 }
 const crown=flutedCrown(root,{x:19.05,z:6,radius:2.45,length:1.75,neckLen:.3,flutes:34,cut:.2,dome:.25,body:steel})
 coin(crown,metal('steel','turned'),1.35,1.73,.08)
}

/* ---------- Bezel ---------- */

const OUT=18.5,IN=16.18
/** Text set round a circle, its tops outward. Angles in degrees clockwise from 12. */
function ringText(c:CanvasRenderingContext2D,text:string,degrees:number,r:number,size:number,condense=1,spacing=0){
 c.font=`700 ${size}px Arial, Helvetica, sans-serif`;c.textAlign='center';c.textBaseline='middle'
 const widths=[...text].map(letter=>c.measureText(letter).width*condense+spacing)
 let at=-widths.reduce((a,b)=>a+b,0)/2
 ;[...text].forEach((letter,i)=>{
  c.save();c.rotate(degrees*pi/180+(at+widths[i]/2)/r);c.translate(0,-r);c.scale(condense,1);c.fillText(letter,0,0);c.restore()
  at+=widths[i]
 })
}
/** The tachymeter: units an hour, at the angle of the seconds that gives them. */
const TACHY=[250,220,200,180,170,160,150,140,130,120,110,100,90,85,80,75,70,65,60,59,58,57,56,55,54,53,52,51,50]
const insert=once(()=>sharedStd({roughness:.28,metalness:.35,envMapIntensity:.55,map:dialCanvas(2048,OUT,c=>{
 c.fillStyle='#0a55ad';c.fillRect(-OUT,-OUT,2*OUT,2*OUT)
 // The real ring sits a little clockwise of the dial.
 c.rotate(1.6*pi/180)
 // Red from 60 units back to 50, between 12 and 3.
 c.fillStyle='#d5202f';c.beginPath();c.moveTo(0,0);c.arc(0,0,OUT+1,-pi/2,-pi/2+78.4*pi/180);c.fill()
 c.fillStyle='#f2f3f2'
 for(const units of TACHY){
  const degrees=units===60?0:(3600/units*6)%360,a=degrees*pi/180
  // The numbers stand upright all the way round.
  c.font='700 1.12px Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText(String(units),17.65*sin(a),-17.65*cos(a))
 }
 const fine=[...Array.from({length:40},(_,i)=>61+i),105,115,125]
 for(const units of new Set([...TACHY.filter(u=>u!==60&&u<200),...fine])){
  c.save();c.rotate((3600/units*6%360)*pi/180);c.fillRect(-.12,-17,.24,.6);c.restore()
 }
 ringText(c,'TACHYMETER',-14.6,17.65,1.05,.84,.02)
})}))
const chrome=sharedStd({color:0xc9ccd0,roughness:.18,metalness:.9,envMapIntensity:.9})
const gap=sharedStd({color:0x151618,roughness:.35,metalness:.4,envMapIntensity:.5})

function bezel(root:T.Object3D){
 put(root,polar([[19.15,9.2],[19.3,9.45],[19.3,10.55],[19.15,10.85],[18.65,11.42],[OUT,11.4]]),steel)
 const ring=polar([[IN,11.8],[OUT,11.4]]),{position:p,uv}=ring.attributes
 for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/(2*OUT)+.5,p.getY(i)/(2*OUT)+.5)
 put(root,ring,insert())
 put(root,polar([[15.75,11.75],[15.82,12.05],[16.02,12.08],[IN,11.8]]),chrome)
 put(root,polar([[15.4,11.75],[15.75,11.75]]),gap)
 put(root,grid(256,24,(u,v)=>[15.5*v*sin(tau*u),15.5*v*cos(tau*u),12.6-.25*v*v-.55*v**20]),MAT.crystal).renderOrder=1
}

/* ---------- Dial ---------- */

const DIAL=12.95,DIAL_Z=9.6,RIM=15.45,SUB:Pair=[0,-8.08],SUBR=4.33

/** The inner bezel, turned by the crown, that counts minutes. */
const inner=once(()=>sharedStd({roughness:.55,metalness:.1,envMapIntensity:.45,map:dialCanvas(2048,RIM,c=>{
 c.fillStyle='#ead9a4';c.fillRect(-RIM,-RIM,2*RIM,2*RIM)
 c.fillStyle='#17140f'
 for(let i=1;i<60;i++){
  c.save();c.rotate(i*tau/60)
  if(i%10===5)c.fillRect(-.24,-15.1,.48,2.05)
  else if(i%10)c.fillRect(-.07,-13.75,.14,.7)
  c.restore()
 }
 for(let i=1;i<6;i++)ringText(c,String(i*10),i*60,14.1,2.1,.82,.05)
 c.fillStyle='#cbc4ac';c.strokeStyle='#17140f';c.lineWidth=.1;c.lineJoin='round'
 c.beginPath();c.moveTo(-1.02,-14.8);c.lineTo(1.02,-14.8);c.lineTo(0,-13.05);c.closePath();c.fill();c.stroke()
})}))

const face=once(()=>{
 const print=dialCanvas(3072,DIAL,c=>{
  // A sunburst: light falls in two broad fans.
  const sheen=c.createConicGradient(.35,0,0)
  for(const [at,color] of [[0,'#f6ae05'],[.12,'#fdc21c'],[.3,'#ee9c00'],[.5,'#f8b208'],[.63,'#fdc11a'],[.82,'#e89600'],[1,'#f6ae05']] as const)sheen.addColorStop(at,color)
  c.fillStyle=sheen;c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
  c.fillStyle='#14100a'
  for(let i=0;i<300;i++){
   c.save();c.rotate(i*tau/300)
   if(i%5)c.fillRect(-.03,-12.95,.06,.68)
   else c.fillRect(-.07,-12.95,.14,1.02)
   c.restore()
  }
  for(const path of [CHRONOGRAPH,AUTOMATIC,WATER,SUWA])c.fill(new Path2D(path),'evenodd')
  c.font='600 .56px Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='middle'
  for(const [text,middle] of [['JAPAN 6139',223],['-6030T',137.5]] as const){
   const letters=[...text],step=1.75
   letters.forEach((letter,i)=>{
    c.save();c.rotate((middle-(i-(letters.length-1)/2)*step-180)*pi/180);c.fillText(letter,0,11.2);c.restore()
   })
  }
 })
 const counter=dialCanvas(1024,SUBR,c=>{
  c.fillStyle='#f3ab06';c.fillRect(-SUBR,-SUBR,2*SUBR,2*SUBR)
  for(let r=.3;r<SUBR;r+=.14){c.strokeStyle='rgba(120,70,0,.1)';c.lineWidth=.05;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
  c.fillStyle='#14100a'
  for(let i=0;i<30;i++){
   c.save();c.rotate(i*tau/30)
   if(i%5)c.fillRect(-.055,-4.12,.11,.62)
   else c.fillRect(-.17,-4.12,.34,.82)
   c.restore()
  }
  c.font='700 1.3px Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText('30',0,-2.5);c.fillText('10',2.15,1.28);c.fillText('20',-2.15,1.28)
 })
 const surface=(map:T.Texture)=>sharedStd({map,roughness:.4,metalness:.28,envMapIntensity:.55})
 return {dial:surface(print),counter:surface(counter)}
})

/** The window frame, and the outer and inner edge of the bevel into each opening. */
const FRAME={x:[3.3,12.2],y:[-1.95,1.42]},MOUTH={y:[-1.68,1.07],day:[3.66,7.88],date:[8.7,11.88]} as const
const DAY=[4,7.5] as const,DATE=[9.02,11.5] as const,OPEN=[-1.26,.66] as const
const wheel=(width:number,weekday:boolean)=>sharedStd({roughness:.62,map:windowTex(width,OPEN[1]-OPEN[0],weekday?{weekday:3}:{date:5},(c,roll)=>{
 const h=OPEN[1]-OPEN[0]
 c.fillStyle='#26272a';c.fillRect(-width,-h,2*width,2*h)
 c.fillStyle='#b4c8cd'
 roll(weekday?'weekday':'date',[-width/2,-h/2,width,h],value=>{
  if(weekday)typed(c,WEEKDAYS[value],{font:'700 1.82px Arial, Helvetica, sans-serif',x:0,y:.65,one:.63})
  else typed(c,value,{font:'400 1.75px Arial, Helvetica, sans-serif',x:0,y:.63,one:1.55,two:1.05})
 })
})})
const wheels=once(()=>[wheel(DAY[1]-DAY[0],true),wheel(DATE[1]-DATE[0],false)])
/** The applied name, raised in a few thin layers. */
const wordmark=once(()=>[.45,.75,1].map(t=>sharedStd({
 color:new T.Color(0xf4f5f6).multiplyScalar(t),metalness:.45,roughness:.3,transparent:true,depthWrite:false,
 alphaMap:mask(1024,16,c=>c.fill(new Path2D(SEIKO),'evenodd'))
})))

function dial(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z),{dial,counter}=face()
 const printed=(g:T.BufferGeometry,m:T.Material,r:number)=>{
  const {position,uv}=g.attributes
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/(2*r),.5+position.getY(i)/(2*r))
  put(p,g,m)
 }
 const rect=([l,r]:readonly number[],[b,t]:readonly number[]):Pair[]=>[[l,b],[r,b],[r,t],[l,t]]
 const plate=new T.Shape();plate.absarc(0,0,DIAL,0,tau)
 const sunk=new T.Path();sunk.absarc(SUB[0],SUB[1],SUBR,0,tau,true);plate.holes.push(sunk)
 for(const x of [MOUTH.day,MOUTH.date])plate.holes.push(new T.Path(rect(x,MOUTH.y).map(([a,b])=>new T.Vector2(a,b)).reverse()))
 printed(new T.ShapeGeometry(plate,128),dial,DIAL)
 const sub=new T.CircleGeometry(SUBR+.02,96),{position,uv}=sub.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/(2*SUBR),.5+position.getY(i)/(2*SUBR))
 put(p,sub,counter,SUB[0],SUB[1],-.22)
 put(p,polar([[SUBR,-.23],[SUBR,0]]),gap,SUB[0],SUB[1])
 put(p,polar([[SUBR+.17,.008],[SUBR,.01]]),gap,SUB[0],SUB[1])
 const ring=polar([[DIAL,0],[RIM,1.6]]),a=ring.attributes
 for(let i=0;i<a.position.count;i++)a.uv.setXY(i,.5+a.position.getX(i)/(2*RIM),.5+a.position.getY(i)/(2*RIM))
 put(p,ring,inner())

 const [day,date]=wheels()
 for(const [[l,r],m] of [[DAY,day],[DATE,date]] as const)
  put(p,new T.PlaneGeometry(r-l,OPEN[1]-OPEN[0]),m,(l+r)/2,(OPEN[0]+OPEN[1])/2,-.2)
 // One polished frame with cut corners, and a wide bevel that falls into each opening.
 const [x0,x1]=FRAME.x,[y0,y1]=FRAME.y,cut=.5
 const outline:Pair[]=[[x0+cut,y0],[x1-cut,y0],[x1,y0+cut],[x1,y1-cut],[x1-cut,y1],[x0+cut,y1],[x0,y1-cut],[x0,y0+cut]]
 put(p,shapeWithHoles(outline,[rect(MOUTH.day,MOUTH.y).reverse(),rect(MOUTH.date,MOUTH.y).reverse()],.28,.05),steel,0,0,.02)
 for(const [mouth,open] of [[MOUTH.day,DAY],[MOUTH.date,DATE]] as const){
  const outer=rect(mouth,MOUTH.y),low=rect(open,OPEN)
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   put(p,grid(1,1,(u,v)=>{
    const [a,b]=v?[low[i],low[j]]:[outer[i],outer[j]]
    return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,v?-.19:.3]
   }),satin)
  }
 }
 wordmark().forEach((m,i)=>{put(p,new T.PlaneGeometry(16,16),m,0,0,.03+i*.05).castShadow=false})
 // Applied markers: lume blocks with a polished cap at the outer end. The window, the counter and the lettering take 3, 6 and 9.
 for(let i=0;i<12;i++){
  if(i===3||i===6||i===9)continue
  const at=groupAt(p,0,0,0,-i*pi/6),w=i?.56:1.04
  slab(at,[[-w*.88,9.78],[w*.88,9.78],[w,11.4],[-w,11.4]],MAT.whiteLume,.02,.3,.05)
  box(at,steel,0,11.57,.2,2*w+.02,.36,.4,.07)
 }
 hands(p)
}

/* ---------- Hands ---------- */

const white=sharedStd({color:0xe9ebee,roughness:.3,metalness:.55,envMapIntensity:.85})
const orange=sharedStd({color:0xe0461b,roughness:.45,metalness:.1,envMapIntensity:.5})

function hands(p:T.Object3D){
 const sword=(name:'hour'|'minute',z:number,degrees:number,half:number,length:number,slot:[number,number])=>{
  const hand=handAt(p,name,z,degrees*pi/180)
  const outer=mirror([[half*.8,-2.35],[half,-2.05],[half,0],[half*.92,length-.25],[half*.55,length]])
  const lume=mirror([[half*.45,slot[0]],[half*.45,slot[1]]])
  put(hand,shapeWithHoles(outer,[[...lume].reverse()],.14,.02),white)
  slab(hand,lume,MAT.beigeLume,.015,.1,.004)
  coin(hand,white,1.02,0,.15)
 }
 sword('hour',.55,60,.56,8.2,[3,6.5])
 sword('minute',.85,-45,.5,11.7,[4,10.4])

 // The 30-minute counter rests at 30.
 const small=groupAt(p,SUB[0],SUB[1],.05)
 slab(small,mirror([[.09,-.3],[.42,.15],[.34,.7],[.08,1.7],[.06,3.3]]),orange,0,.07,.012)
 coin(small,orange,.36,.06,.1)
 coin(p,MAT.darkVoid,.12,.17,.02,...SUB)

 // The long hand is the chronograph's. This watch has no running seconds, so it is shown timing.
 const seconds=handAt(p,'seconds',1.2,-211*pi/180)
 slab(seconds,[[-.33,-2.85],[.33,-2.85],[.3,0],[-.3,0]],orange,0,.09,.012)
 slab(seconds,mirror([[.2,-.2],[.08,12.75]]),orange,0,.09,.012)
 coin(seconds,orange,.58,0,.15)
 wire(seconds,steel,.28,.09,.06)
 coin(p,steelHand,.22,1.3,.14)
 coin(p,MAT.darkVoid,.1,1.43,.015)
}

/* ---------- Bracelet ---------- */

// The raised name: a dark shadow and a bright face a little above it.
const shine=once(()=>engraving(10,2.4,c=>seikoMark(c,0,0,8.6),0x3c3e42))
const name=once(()=>engraving(10,2.4,c=>seikoMark(c,0,0,8.6),0xeef0f2))
/** A folded cover with the name standing near its end. It snaps shut by friction and has no buttons. */
const clasp:ClaspStyle={half:13.5,build(space){
 const w=space.width/2+.25,{top}=space,low=space.low+.35,end=13.5
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-w,w],s:[-end,end-1.6],top:top+.4,low,face:steel,edge:satin,bevel:.3})
 // Holes in the flanks move the end of the bracelet.
 for(const side of [-1,1])for(let i=0;i<5;i++)cover.tile({x:[side*w-.03,side*w+.03],s:[end-9+i*1.5,end-8.4+i*1.5],top:top-.55,low:top-1.15,face:MAT.darkVoid,edge:MAT.darkVoid,bevel:.01})
 cover.tile({x:[-w-.1,w+.1],s:[end-1.6,x=>end+1.2*max(0,1-(x/3.4)**2)],top:top+.75,low,face:steel,edge:steel,bevel:.3})
 cover.decal(shine(),10,2.4,end-3.32,top+.41)
 cover.decal(name(),10,2.4,end-3.4,top+.43)
 cover.done()
 fold(space,[end*.4,1.1],[-end*.88,.8],[end*.88,.45])
}}

const PITCH=9.3,THICK=2.8
function pogue(a:number,b:number){
 const root=new T.Group()
 housing(root);bezel(root);dial(root)
 fitBand(root,a,b,(band,a,b)=>{
  const rail={width:4.4,face:satin,side:steel,edge:steel,bevel:.14}
  const block=linkProfile(5,{thick:THICK,arch:.3,roll:.9})
  buildBracelet(band,{
   path:new BandPath(wristCurve(a,b,23,3,THICK/2+.3)),
   pitch:PITCH,thick:THICK,arch:.12,roll:.55,taper:.86,gap:.16,
   // H links: two rails joined by a flat bar, and a rounded block over each joint.
   columns:[{...rail,x:-6.5},{x:0,width:9.3,face:satin,edge:satin,lift:-.02,bevel:.01},{...rail,x:6.5}],
   endLink:{from:17,top:y=>deck(y)-.5,bend:20.6,joint:22.4,half:9.45},
   detail:(links,frame,link)=>{
    if(link.column!==1)return
    const origin=frame.origin.clone().addScaledVector(frame.along,(link.length+.16)/2).addScaledVector(frame.up,.22)
    links.bar({...frame,origin},block,{left:[-link.width/2+.05,-link.width/2+.05],right:[link.width/2-.05,link.width/2-.05],face:satin,edge:steel,bevel:.2,open:[true,true]})
   },
   clasp
  })
 })
 return root
}

export const models:Models={
 'seiko-6139-pogue':pogue
}
