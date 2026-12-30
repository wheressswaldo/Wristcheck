import * as T from 'three'
import {buildBracelet} from '../../bracelet.ts'
import {figures,windowTex} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving,fold} from '../../clasp.ts'
import type {ClaspStyle} from '../../clasp.ts'
import {along} from '../../dial-print.ts'
import {around,engravedInsert,pathRecess,plainRecess} from '../../engraving.ts'
import {box,coin,crownRib,facets,flutes,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau,wire} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {canvasTex,MAT,once,seeded,sharedStd} from '../../materials.ts'
import {polishedCeramic,metal} from '../../metal.ts'
import {fifty,forty,glow,lines,name,numerals,ten,thirty,twenty,wings} from '../../print/hydroconquest-print.ts'
import {sunray} from '../../sunray.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

// L3.781.4.96.6, the ceramic HydroConquest of 2018 to 2026. Sizes in mm, measured on Longines' own pictures.

const {sin,cos,PI:pi,abs,min}=Math
const {smoothstep}=T.MathUtils
const {steel:polish,steelSatin:satin,steelHand:hand,lumeCyan:lume}=MAT
const turned=metal('steel','turned'),frosted=metal('steel','frosted')
const DIAL=7.9,FACE=15.35

/* ---------- Case ---------- */

const deck=traced([[0,8.2],[13,8.05],[17,7.6],[20,6.9],[22.5,5.85],[25,4.25]])
const edge=traced([[0,20],[6,19.35],[11,17.4],[13,16.65],[14.9,16.02],[16.7,15.5],[18.6,15.03],[20.5,14.6],[22.3,14.2],[25,13.55]])
/** Straight guards that run from beside the crown to the case, then turn in sharply. */
const guard={shoulder:3.3,width:(y:number)=>{
 if(y<=3.3||y>=10.7)return 0
 const line=23.55-(y-3.4)*.605
 return Math.max(0,line-edge(y))*min(1,.9+(y-3.3)*.5)*(1-smoothstep(y,9.15,10.7))
}}

const crownMark=once(()=>engraving(4.6,2,c=>{
 c.scale(.68,.68);c.translate(0,5.15);c.fill(new Path2D(wings),'evenodd')
}))
function housing(root:T.Group){
 put(root,polar([[15,8.25],[19.4,8.25],[19.8,8],[19.95,7.6],[19.95,4.2],[19.7,3.5],[18.9,2.5],[17.5,2.1],[14,2.1]]),satin)
 buildLugs(root,{inner:10.6,length:25,clip:19.3,edge,top:deck,guard,
  bottom:traced([[0,3.3],[13,3],[19,2.1],[25,.75]]),
  tip:.9,rake:.85,bevel:.2,fall:.3,belly:.06,face:satin,flank:satin,edgeFinish:polish})
 const crown=groupAt(root,20.2,0,5.75)
 crown.rotation.y=pi/2
 put(crown,polar([[2.3,.5],[1.9,.4],[1.9,-.6]]),polish)
 flutes(crown,28,[crownRib(2.6,.42,.02),crownRib(2.95,.7,.42),crownRib(2.95,3.55,.42),crownRib(2.62,3.8,.02)],polish)
 put(crown,polar([[0,5.3],[1.5,5.24],[2.5,5.02],[2.88,4.8],[2.98,4.6],[2.88,4.42],[2.5,4.2],[2.42,3.95],[2.65,3.76]]),polish)
 const mark=groupAt(crown,0,0,5.26,pi/2)
 put(mark,new T.PlaneGeometry(4.6,2),crownMark())
}

/* ---------- Bezel ---------- */

const insert=polishedCeramic(0x002e47)
const enamel=sharedStd({color:0xf4f6f7,roughness:.4,envMapIntensity:.55})
const rehaut=sharedStd({color:0x1b2a36,metalness:.8,roughness:.22,envMapIntensity:.8})
function bezel(root:T.Group){
 put(root,polar([[15.3,8.3],[15.3,10.9],[15.45,11.2],[15.78,11.24]]),rehaut)
 // Sixty round notches between flat teeth. They leave a smooth ring beside the insert, and a tooth stands at 12.
 put(root,polar([[19.48,10.7],[19.56,10.8],[19.9,10.78]]),polish)
 const rows:Pair[]=[[19.9,10.78],[20.15,10.7],[20.38,10.52],[20.5,10.25],[20.5,8.8],[20.38,8.55],[19.9,8.4],[19.2,8.35]]
 put(root,grid(60*28,rows.length-1,(u,v)=>{
  const [radius,z]=rows[Math.round(v*(rows.length-1))],away=1.074*(1-abs((u*60%1)*2-1))
  const notch=away>.53?.58*Math.sqrt(1-((1.074-away)/.545)**2):0
  const reach=Math.max(min(radius,19.9),radius-notch)
  return [sin(u*tau)*reach,cos(u*tau)*reach,z]
 }),polish)
 const bar=(r0:number,r1:number,half:number)=>plainRecess([[-half,r0-17],[half,r0-17],[half,r1-17],[-half,r1-17]])
 const marks=[ten,twenty,thirty,forty,fifty].flatMap(path=>pathRecess(path,1))
 for(let i=1;i<60;i++){
  if(i%10===0||i>8&&i<12||i>15&&i%5)continue
  marks.push(around(i%5?bar(16.2,i===1?16.85:17.5,.08):bar(16.25,19.02,.2),17,i*tau/60))
 }
 marks.push(around(plainRecess([[0,-1.62],[2.62,1.12],[-2.62,1.12]]),17.77,0,true))
 engravedInsert(root,[[15.75,11.26],[19.52,10.74]],marks,insert,enamel,{depth:.05,draft:.012})
 coin(root,polish,.74,10.9,.2,0,17.72)
 coin(root,lume,.62,10.95,.2,0,17.72)
 // Sapphire, with a bevel that stands above the insert.
 put(root,grid(256,20,(u,v)=>[15.45*v*sin(u*tau),15.45*v*cos(u*tau),11.9-.22*v*v-.45*smoothstep(v,.955,1)]),MAT.crystal).renderOrder=1
 put(root,polar([[15.2,DIAL-.05],[15.32,9.6],[15.4,11]]),rehaut)
}

/* ---------- Dial ---------- */

const face=once(()=>sunray(canvasTex(3072,3072,c=>{
 c.translate(1536,1536);c.scale(1536/FACE,1536/FACE)
 c.fillStyle='#fff'
 c.fill(new Path2D(name),'evenodd')
 c.fill(new Path2D(lines),'evenodd')
 for(let i=0;i<60;i++){
  if(i&&i%5===0&&i!==30)continue
  const low=i>26&&i<34&&i!==30
  c.save();c.rotate(i*tau/60)
  if(i===0)c.fillRect(-.21,-14.85,.42,1.02)
  else if(i===30)c.fillRect(-.2,-14.9,.4,.95)
  else c.fillRect(-.055,-14.85,.11,low?.42:1)
  c.restore()
 }
 // The words follow the ring, upright at 6.
 c.textAlign='center';c.textBaseline='alphabetic'
 for(const [word,at] of [['SWISS',-9.7],['MADE',9.5]] as const){
  const letters=[...word],step=word==='SWISS'?2.02:2.55
  letters.forEach((l,i)=>{
   const w=l==='I'?.1:l==='W'||l==='M'?.62:.46
   const shift=word==='SWISS'?[-2.05,-.85,.2,1,2.02][i]*1.02:(i-1.5)*step/2.55*1
   c.save();c.rotate(-(at+shift*(word==='SWISS'?2.02:2.45))*pi/180);c.translate(0,14.3)
   c.font='400 1px Arial, Arimo, "Liberation Sans", sans-serif'
   const m=c.measureText(l),ink=m.actualBoundingBoxLeft+m.actualBoundingBoxRight
   c.scale(w/ink,.52/m.actualBoundingBoxAscent)
   c.fillText(l,0,0);c.lineWidth=.05;c.strokeStyle='#fff';c.strokeText(l,0,0)
   c.restore()
  })
 }
 // The line around the date.
 c.lineWidth=.13;c.strokeStyle='#fff';c.strokeRect(8.23,-1.54,3.76,3.08)
}),{shade:new T.Color(0x001c33),highlight:new T.Color(0x005a9c),lettering:new T.Color(0xf0f3f5)}))

const date=once(()=>sharedStd({map:windowTex(2.8,2.4,{date:23},(c,roll)=>{
 c.fillStyle='#ffffff';c.fillRect(-2,-2,4,4)
 c.strokeStyle='#0b0c0e'
 roll('date',[-1.4,-1.2,2.8,2.4],value=>figures(c,value,{x:0,y:.02,height:1.5,pen:.235,one:1,two:2.2}))
}),roughness:.6,envMapIntensity:.55}))
const slope=sharedStd({color:0x0c3c60,roughness:.35,metalness:.4,envMapIntensity:.7})

function dial(root:T.Group){
 const p=groupAt(root,0,0,DIAL)
 const outer:Pair[]=[[8.42,-1.42],[11.8,-1.42],[11.8,1.42],[8.42,1.42]],inner:Pair[]=[[8.84,-1.06],[11.38,-1.06],[11.38,1.06],[8.84,1.06]]
 const plate=new T.Shape()
 plate.absarc(0,0,FACE,0,tau,false)
 plate.holes.push(new T.Path(outer.map(([x,y])=>new T.Vector2(x,y))))
 const geo=new T.ShapeGeometry(plate,160),{uv,position}=geo.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/(2*FACE),.5+position.getY(i)/(2*FACE))
 put(p,geo,face())
 // The frame of the date slopes down to the disc.
 facets(p,outer.map(([x,y],i):Point[]=>{
  const k=(i+1)%4
  return [[x,y,0],[...outer[k],0],[...inner[k],-.38],[...inner[i],-.38]]
 }),slope)
 put(p,new T.PlaneGeometry(2.8,2.4),date(),10.11,0,-.4)

 for(const {outer,holes} of numerals)put(p,shapeWithHoles(outer,holes,.24,.05).translate(0,0,.05),hand)
 for(const {outer,holes} of glow)put(p,shapeWithHoles(outer,holes,.1,.015),lume,0,0,.26)
 for(let i=1;i<12;i++)if(i!==6){
  const at=groupAt(p,13.92*sin(i*pi/6),13.92*cos(i*pi/6))
  put(at,polar([[.7,.38],[.8,.4],[.88,.36],[.98,.22],[.98,0]],0,0,64),hand)
  coin(at,lume,.71,.1,.31)
 }
 for(const {outline,islands} of pathRecess(wings,1)){
  const g=new T.ExtrudeGeometry(new T.Shape(outline.map(q=>new T.Vector2(...q))),{depth:.07,bevelThickness:.02,bevelSize:.015,bevelSegments:2})
  put(p,g,frosted)
  for(const island of islands)put(p,new T.ShapeGeometry(new T.Shape(island.map(q=>new T.Vector2(...q)))),MAT.darkVoid,0,0,.095)
 }
 hands(p)
}

/* ---------- Hands ---------- */

/** A hand with a ridge along its middle. `side` is the right edge from tail to tip, and `fill` that of its lume. */
function ridged(at:T.Object3D,side:Pair[],fill:Pair[]|null,wide:number,thick:number,rise:number){
 const height=(x:number)=>thick+rise*(1-abs(x)/wide)
 const half=fill?[...side,...[...fill].reverse()]:side
 const faces:Point[][]=[]
 for(const s of [1,-1]){
  const contour=half.map(([x,y])=>new T.Vector2(x*s,y))
  for(const tri of T.ShapeUtils.triangulateShape(contour,[])){
   const q=tri.map((k):Point=>[contour[k].x,contour[k].y,height(contour[k].x)])
   const turn=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0])
   if(abs(turn)>1e-9)faces.push(turn>0?q:[q[0],q[2],q[1]])
  }
  const wall=(line:Pair[],flip:number)=>{
   for(let i=1;i<line.length;i++){
    const [ax,ay]=line[i-1],[bx,by]=line[i]
    const q:Point[]=[[ax*s,ay,0],[bx*s,by,0],[bx*s,by,height(bx)],[ax*s,ay,height(ax)]]
    faces.push(s*flip>0?q:q.reverse())
   }
  }
  wall(side,1)
  if(fill)wall(fill,-1)
 }
 facets(at,faces,hand)
 if(fill){
  const reach=Math.max(...fill.map(([x])=>x))
  slab(at,mirror(fill).filter(([x,y],i,all)=>i===0||x!==all[i-1][0]||y!==all[i-1][1]),lume,.02,height(reach)-.03,.004)
 }
}
function hands(p:T.Object3D){
 const hour=handAt(p,'hour',.62,56.6*pi/180)
 ridged(hour,[[0,-3.3],[.3,-3.24],[.66,-2.92],[.66,4.8],[1.56,6.06],[.72,7.3],[.68,8.9],[.12,9.62],[0,9.64]],[[0,4.42],[1.12,6.05],[0,7.7]],1.56,.16,.17)
 coin(hour,hand,1.02,0,.3)
 const minute=handAt(p,'minute',1.05,-48.2*pi/180)
 ridged(minute,[[0,-3.36],[.12,-3.32],[.55,-3.02],[.6,0],[.58,13.05],[.12,13.62],[0,13.66]],[[0,3.94],[.12,3.96],[.38,4.25],[.37,11.94],[.08,12.3],[0,12.32]],.6,.15,.13)
 coin(minute,hand,1,0,.26)
 const second=handAt(p,'seconds',1.44,108.1*pi/180)
 box(second,hand,0,5.25,.07,.2,10.6,.1,.03)
 slab(second,mirror([[.1,11.9],[.1,14.1],[.03,14.34]]),hand,.02,.09,.01)
 put(second,shapeWithHoles(circle(.78),[circle(.58).reverse()],.12,.025),hand,0,11.33,.02)
 coin(second,lume,.6,.03,.11,0,11.33)
 slab(second,mirror([[.62,-3.2],[.52,-.3],[.52,0]]).concat([[-.3,-3.52],[0,-3.66],[.3,-3.52]]),hand,.02,.1,.012)
 coin(second,hand,.78,0,.16)
 wire(second,polish,.23,.05,.17)
 coin(second,MAT.darkVoid,.2,.1,.08)
 coin(second,hand,.09,.1,.1)
}
const circle=(r:number)=>Array.from({length:48},(_,i):Pair=>[r*cos(i*tau/48),r*sin(i*tau/48)])

/* ---------- Caseback ---------- */

/** The winged hourglass struck in relief. White stands highest. */
function relief(c:CanvasRenderingContext2D){
 const random=seeded(1867)
 c.fillStyle='#303030';c.fillRect(-12,-12,24,24)
 const grain=(n:number,r0:number,r1:number,size:number,tones:string[])=>{
  for(let i=0;i<n;i++){
   const a=random()*tau,r=Math.sqrt(r0*r0+random()*(r1*r1-r0*r0))
   c.fillStyle=tones[i%tones.length];c.beginPath();c.arc(r*cos(a),r*sin(a),size*(.5+random()),0,tau);c.fill()
  }
 }
 grain(30000,6.7,10.9,.03,['#343434','#2c2c2c'])
 grain(26000,0,6.7,.055,['#444','#262626','#383838'])
 c.lineJoin=c.lineCap='round'
 // Soft shoulders: the same shape drawn narrower and higher.
 const raise=(path:Path2D,pen:number,top=1)=>{
  for(let i=0;i<=5;i++){
   const v=Math.round(48+(150*top)*Math.sqrt(i/5))
   c.strokeStyle=`rgb(${v},${v},${v})`;c.lineWidth=pen*(1-.62*i/5);c.stroke(path)
  }
 }
 const letters:Record<string,string>={E:'M.75 0H0V1H.78M0 .49H.68',F:'M.75 0H0V1M0 .49H.66',C:'M.9 .2C.7 -.08 0 -.12 0 .5S.7 1.08 .9 .8',o:'M.3 0C-.1 0 -.1 .6 .3 .6S.7 0 .3 0Z',
  L:'M0 0V1H.68',O:'M.5 0C-.17 0 -.17 1 .5 1S1.17 0 .5 0Z',N:'M0 1V0L.8 1V0',G:'M.88 .2C.68 -.08 0 -.12 0 .5S.7 1.08 .9 .82V.55H.55',I:'M0 0V1',S:'M.66 .16C.5 -.06 .04 -.06 .04 .25C.04 .56 .68 .42 .68 .74C.68 1.06 .16 1.07 0 .82'}
 const wide:Record<string,number>={E:.76,F:.72,C:.9,o:.6,L:.68,O:1,N:.8,G:.9,I:0,S:.68}
 const letter=(l:string,angle:number,r:number,h:number,low:boolean)=>{
  const at=new DOMMatrix().rotate(angle).translate(0,low?r:-r).scale(h,h).translate(-wide[l]/2,-.5)
  const path=new Path2D();path.addPath(new Path2D(letters[l]),at);raise(path,.42)
 }
 for(const [l,a] of [['E',-29],['F',-10],['C',10],['o',25]] as const)letter(l,a,l==='o'?9.15:8.75,1.75,false)
 for(const [l,a] of [['L',51],['O',36.5],['N',21],['G',5],['I',-7.5],['N',-19.5],['E',-34.5],['S',-49]] as const)letter(l,a,8.75,1.7,true)
 for(const a of [-60,54]){
  const star=new Path2D()
  for(let i=0;i<10;i++){const r=i%2?.36:.9,t=i*pi/5;star[i?'lineTo':'moveTo'](r*sin(t),-r*cos(t))}
  star.closePath()
  const path=new Path2D();path.addPath(star,new DOMMatrix().rotate(a).translate(0,-8.6))
  c.fillStyle='#8a8a8a';c.fill(path);raise(path,.3)
 }
 // Wings: three rows of feathers, the longest at the back and lowest.
 for(const s of [-1,1]){
  c.save();c.scale(s,1)
  const feather=(x:number,y:number,length:number,angle:number,w:number,tone:number)=>{
   c.save();c.translate(x,y);c.rotate(angle)
   const blade=new Path2D(`M${-w} 0C${-w*1.15} ${length*.6} ${-w*.7} ${length*.92} 0 ${length}C${w*.8} ${length*.9} ${w*1.15} ${length*.6} ${w} 0Z`)
   c.fillStyle=`rgb(${tone},${tone},${tone})`;c.fill(blade)
   c.strokeStyle='#3a3a3a';c.lineWidth=.09;c.stroke(blade)
   c.lineWidth=.045;c.strokeStyle='#7a7a7a'
   for(let y=.3;y<length*.86;y+=.17){c.beginPath();c.moveTo(-w*.75,y);c.lineTo(0,y+.2);c.lineTo(w*.75,y);c.stroke()}
   c.strokeStyle='#e8e8e8';c.lineWidth=.08;c.beginPath();c.moveTo(0,0);c.lineTo(0,length*.93);c.stroke()
   c.restore()
  }
  for(let i=8;i>=0;i--)feather(2.5+i*.43,-1.5-i*.12,2.4+i*.62,-.12-i*.045,.36,150-i*4)
  for(let i=6;i>=0;i--)feather(2.6+i*.45,-2.1-i*.12,1.7+i*.26,-.1-i*.05,.33,172)
  for(let i=5;i>=0;i--)feather(2.7+i*.46,-2.6-i*.1,1.15+i*.1,-.08-i*.05,.31,192)
  raise(new Path2D('M2 -1.5C2.3 -2.6 2.9 -3.5 4 -3.6C5 -3.65 5.7 -3 6 -1.6'),.75)
  c.restore()
 }
 // The hourglass on its stand.
 const bars=new Path2D('M-2 -2.05H2M-1.8 -1.7H1.8');raise(bars,.3)
 raise(new Path2D('M-2.3 3.4H2.3'),.62)
 raise(new Path2D('M-1.62 -1.6V3M1.62 -1.6V3'),.26)
 const glass=new Path2D('M-1.25 -1.45H1.25L.12 .75L1.25 2.95H-1.25L-.12 .75Z')
 c.fillStyle='#5a5a5a';c.fill(glass);raise(glass,.12)
 c.strokeStyle='#c8c8c8';c.lineWidth=.07
 for(let i=0;i<5;i++){
  const y=-.55+i*.2,w=.12+(.75-y)*.5
  c.beginPath();c.moveTo(-w,y);c.lineTo(w,y);c.stroke()
  const z=1.95+i*.2,v=.12+(z-.75)*.5
  c.beginPath();c.moveTo(-v,z);c.lineTo(v,z);c.stroke()
 }
}
const medal=once(()=>{
 const bump=canvasTex(1536,1536,c=>{c.translate(768,768);c.scale(768/10.9,768/10.9);relief(c)})
 bump.colorSpace=T.NoColorSpace
 return sharedStd({color:0xd2d2d0,metalness:.6,roughness:.42,envMapIntensity:1,bumpMap:bump,bumpScale:6})
})
const ring=once(()=>engraving(32,32,c=>{
 const sans='Arial, Arimo, "Liberation Sans", sans-serif'
 c.fillStyle='#55565a'
 along(c,'HYDRO CONQUEST',-35,47,11.95,'400 1.6px '+sans)
 c.fillStyle='#6a6b6e'
 along(c,'L3.781.4',55,84,11.95,'400 1.15px '+sans)
 along(c,'ALL STAINLESS STEEL',104,160,11.95,'400 .98px '+sans)
 along(c,'SWISS MADE',166,196,11.95,'400 .98px '+sans)
 along(c,'WATER-RESISTANT',202,250,11.95,'400 .98px '+sans)
 along(c,'50681451',281,313,11.95,'400 1.15px '+sans)
 c.strokeStyle='#6a6b6e';c.lineWidth=.09
 for(const a of [94,265]){
  c.save();c.rotate(a*pi/180);c.translate(0,-11.95)
  c.beginPath();c.roundRect(-.85,-.62,1.7,1.24,.2);c.stroke()
  c.beginPath()
  if(a<180){c.moveTo(-.6,-.36);c.lineTo(.6,-.36);c.moveTo(-.6,.36);c.lineTo(.6,.36);c.moveTo(.18,-.17);c.lineTo(-.18,-.12);c.lineTo(.18,.12);c.lineTo(-.18,.17)}
  else for(const y of [-.3,0,.3]){c.moveTo(-.6,y);c.quadraticCurveTo(-.3,y-.18,0,y);c.quadraticCurveTo(.3,y+.18,.6,y)}
  c.stroke();c.restore()
 }
}))
function back(root:T.Group){
 const p=groupAt(root)
 p.rotation.y=pi
 put(p,polar([[10.8,-.45],[10.86,-.05],[10.98,0]]),polish)
 const slots=Array.from({length:6},(_,i)=>around(plainRecess([[-1.02,-1.15],[-.85,-1.3],[.85,-1.3],[1.02,-1.15],[1.55,1.72],[-1.55,1.72]]),15.05,i*tau/6,true))
 engravedInsert(p,[[10.98,0],[16.95,-.52]],slots,turned,satin,{depth:.62,draft:.16})
 put(p,polar([[16.95,-.52],[17.2,-.66],[17.45,-1.05],[17.6,-1.6],[17.6,-3]]),turned)
 put(p,new T.CircleGeometry(10.85,128),medal(),0,0,-.42)
 // The texts lie on the gently sloping ring.
 const text=new T.RingGeometry(11.05,12.9,160,2),{uv,position}=text.attributes
 for(let i=0;i<uv.count;i++){
  const x=position.getX(i),y=position.getY(i)
  uv.setXY(i,.5+x/32,.5+y/32);position.setZ(i,.018-(Math.hypot(x,y)-10.98)*.52/5.97)
 }
 put(p,text,ring())
}

/* ---------- Bracelet ---------- */

const flapMark=once(()=>engraving(11,3.4,c=>{
 c.scale(1.5,1.5);c.translate(0,5.2);c.fill(new Path2D(wings),'evenodd')
},0xd8d8d8))
const depthMark=once(()=>engraving(13,2.4,c=>{
 c.font='400 1px Arial, Arimo, "Liberation Sans", sans-serif';c.textAlign='center';c.textBaseline='middle'
 c.save();c.scale(1.25,1.9);c.fillText('30bar(300meter)',0,0);c.restore()
}))
/** A pressed cover, held by a flap with the emblem that folds over its end. A pocket in the cover lets a fingernail under the flap. */
const clasp:ClaspStyle={half:16.6,build(space){
 const w=space.width/2+.4,{top}=space,low=space.low+.25,end=11.6,far=16.9
 const cover=space.piece('clasp-cover',12,-far,top,-1.5)
 const pocket=(x:number)=>-.1-2.3*(1-smoothstep(abs(x),4.1,4.9))
 cover.tile({x:[-w,w],s:[-end-1,pocket],top:top+.72,low,face:satin,edge:polish,bevel:.28})
 cover.tile({x:[-w+.35,w-.35],s:[-2.7,10.2],top:top+.12,low,face:satin,edge:satin,bevel:.1})
 // The solid end piece, with a slot for the last middle link.
 const slot=(x:number)=>-far+2.9*(1-smoothstep(abs(x),5.05,5.35))
 cover.tile({x:[-w+.35,w-.35],s:[slot,-end-.9],top:top+.12,low,face:satin,edge:satin,bevel:.14})
 cover.tile({x:[-5,5],s:[-far-.2,-far+2.8],top:top-.02,low,face:polish,edge:polish,bevel:.14})
 // Closes the view of the wrist past the middle link.
 cover.tile({x:[-6.4,6.4],s:[-far-.5,-far+3],top:top-1.5,low:low+.1,face:satin,edge:satin,bevel:.05})
 cover.decal(depthMark(),13,2.4,-5.1,top+.72)
 for(const x of [-w,w])for(const [i,s] of [-8.2,-6.9,-5.6].entries())
  put(cover.mount(s,(top+low)/2+.1,x),new T.CylinderGeometry(.36,.36,.03,24).rotateZ(pi/2),i?MAT.darkVoid:frosted)
 cover.done()
 const lock=space.piece('clasp-lock',6,end-.2,top,-1.9)
 lock.tile({x:[-w-.02,w+.02],s:[.02,end],top:top+.78,low:low+.05,face:satin,edge:polish,bevel:.28})
 lock.decal(flapMark(),11,3.4,5,top+.78)
 lock.done()
 const link=space.piece('clasp-link',6,far,top)
 link.tile({x:[-w+.35,w-.35],s:[end+.08,x=>-slot(x)],top:top+.12,low,face:satin,edge:satin,bevel:.14})
 link.tile({x:[-5,5],s:[far-2.8,far+.2],top:top-.02,low,face:polish,edge:polish,bevel:.14})
 link.tile({x:[-6.4,6.4],s:[far-3,far+.5],top:top-1.5,low:low+.1,face:satin,edge:satin,bevel:.05})
 for(const x of [-w+.35,w-.35])put(link.mount(end+1,(top+low)/2,x),new T.CylinderGeometry(.5,.5,.06,24).rotateZ(pi/2),polish)
 link.done()
 fold(space,[end*.55,1.2],[-14.6,.8],[15.2,.6])
}}

function hydroConquest(a:number,b:number){
 const root=new T.Group()
 housing(root)
 bezel(root)
 dial(root)
 back(root)
 fitBand(root,a,b,(band,a,b)=>{
  const side={width:4.98,face:satin,edge:satin,bevel:.16}
  buildBracelet(band,{
   path:new BandPath(wristCurve(a,b,25,3.1,1.9)),pitch:8.4,thick:3.2,arch:.5,roll:.95,taper:19.2/21.1,core:5.5,
   columns:[{...side,x:-8.06},{x:0,width:11.1,face:polish,edge:polish,phase:.27,lift:.05,bevel:.14},{...side,x:8.06}],
   endLink:{from:16.5,bend:21,top:y=>deck(y)-.25,joint:23.05},clasp
  })
 })
 return root
}

export const models:Models={
 'longines-hydroconquest-41':hydroConquest
}
