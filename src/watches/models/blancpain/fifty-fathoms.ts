import * as T from 'three'
import {calendarTex,figures} from '../../calendar.ts'
import {buildLugs,squareGuard,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {along,inscription} from '../../dial-print.ts'
import {around,discRecess,engravedInsert,pathRecess,plainRecess} from '../../engraving.ts'
import {coin,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,smooth,tau,wire} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {ceramic,metal} from '../../metal.ts'
import {FIFTEEN,FORTY_FIVE,N12_LUME,N12_RIM,N3_LUME,N3_RIM,N6_LUME,N6_RIM,N9_LUME,N9_RIM,NAME,SCRIPT,THIRTY} from '../../print/fifty-fathoms-print.ts'
import {buildStrap,roundEnds} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

// Plan sizes come from Blancpain's front picture at 22.2 px/mm and a straight dealer photo at 14.85.
const {sin,cos,sqrt,round,max,PI:pi}=Math
const {steel,steelHand:hand,lumeGreen:lume,mintLume}=MAT
const soft=metal('steel','soft'),satin=metal('steel','satin')
const dialZ=9.4,flank=20.7

const edge=traced([[0,17.6],[8,17.5],[12,17.05],[16,16.05],[18,15.6],[20,15.2],[22,14.75],[24.8,14]])
const shallow='#747376'
const wordmark=(c:CanvasRenderingContext2D,width:number)=>{
 // The name alone, without the monogram and the year above it.
 c.save();c.scale(width/9.6,width/9.6);c.translate(-.12,6.8)
 c.beginPath();c.rect(-6,-7.42,12,2);c.clip();c.fill(new Path2D(NAME),'evenodd');c.restore()
}
const monogram=(c:CanvasRenderingContext2D,height:number)=>{
 c.save();c.scale(height/.96,height/.96);c.translate(-.08,8.42)
 c.beginPath();c.rect(-1.2,-8.95,2.4,1.03);c.clip();c.fill(new Path2D(NAME),'evenodd');c.restore()
}
const script=(c:CanvasRenderingContext2D,width:number)=>{
 c.save();c.scale(width/9.3,width/9.3);c.translate(0,-6.65);c.fill(new Path2D(SCRIPT),'evenodd');c.restore()
}
const marks=once(()=>({
 side:engraving(22,3.2,c=>{c.fillStyle=shallow;wordmark(c,21.4)}),
 crown:engraving(5,5,c=>{c.fillStyle=shallow;monogram(c,2.9)}),
 buckle:engraving(17,4,c=>{c.fillStyle='#59585a';script(c,15.6)}),
 back:engraving(38,38,c=>{
  c.fillStyle=shallow
  c.save();c.rotate(-.62)
  c.save();c.translate(0,-1.2);script(c,28.5);c.restore()
  inscription(c,'ANTIMAGNETIC',4.6,13.6,1.5,17,1.4)
  c.restore()
  along(c,'BLANCPAIN',-79,-19,16.1,'600 2.5px Georgia, "Times New Roman", serif')
  along(c,'N° 000',152,128,16,'italic 1.9px Georgia, "Times New Roman", serif')
 })
}))

function housing(root:T.Group){
 put(root,polar([[17,7.15],[20.4,7.15],[flank,6.9],[flank,3],[flank-.3,2.6],[19.3,2.35],[18.4,2.2]]),steel)
 buildLugs(root,{inner:11.5,length:24.8,clip:20.3,edge,
  top:traced([[0,6.95],[14,6.95],[17,6.7],[20,5.75],[22.5,4.35],[24.8,2.7]]),
  bottom:traced([[0,2.5],[13,2.45],[17,1.55],[20.5,.4],[23,0],[24.8,.05]]),
  guard:squareGuard(edge,23.9,3.05,4.75,8.7,1.05),tip:1.15,rake:1.6,bevel:.3,fall:.5,belly:.12,face:steel,flank:steel})
 const {side,crown}=marks()
 // The name is cut into the flank at 9 o'clock and reads from the outside with the dial up.
 put(root,grid(64,2,(u,v)=>{
  const a=(.5-u)*22/flank
  return [-(flank+.02)*cos(a),(flank+.02)*sin(a),3.32+v*3.2]
 }),side)
 const top=groupAt(root,22.2,0,4.9)
 top.rotation.y=pi/2
 put(top,polar([[3.3,1.05],[2.7,1],[2.7,-1.6]]),steel)
 // Ten broad ribs with rounded grooves between them.
 put(top,polar([[2.9,3.8],[3.45,3.8],[3.66,3.68],[3.7,3.5],[3.7,1.35],[3.6,1.12],[3.3,1.05]],10,.42,240,.5),steel)
 put(top,polar([[0,4.85],[1.5,4.8],[2.4,4.62],[2.95,4.32],[3.14,4],[3.14,3.7]]),steel)
 put(top,new T.PlaneGeometry(5,5),crown,0,0,4.865)
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const screw=groupAt(root,sx*(edge(21.55)+.08),sy*21.55,1.95)
  screw.rotation.y=sx*pi/2
  coin(screw,MAT.darkVoid,1.02,0,.06);coin(screw,soft,.86,.02,.08)
  put(screw,new T.CircleGeometry(.42,6),MAT.darkVoid,0,0,.105)
 }
}

/** The bezel's grip: 48 pockets cut into the flank from above, each with a floor. */
export function grip(){
 const across:Pair[]=[[-.5,0],[-.29,0],[-.27,.12],[-.24,.62],[-.17,.9],[-.08,1],[.08,1],[.17,.9],[.24,.62],[.27,.12],[.29,0]]
 const rows:[number,number,number][]=[[21.45,10.62,0],[21.95,10.6,0],[21.97,10.6,.02],[22.4,10.45,.44],[22.5,10.22,.55],[22.5,8.42,.55],[22.5,8.4,0],[22.5,7.4,0],[22.3,7.16,0],[20.6,7.16,0]]
 const n=48*across.length
 return grid(n,rows.length-1,(u,v)=>{
  const i=round(u*n),[at,cut]=across[i%across.length],t=(Math.floor(i/across.length)+at)*tau/48
  const [r,z,depth]=rows[round(v*(rows.length-1))],q=r-depth*cut
  return [q*sin(t),q*cos(t),z]
 })
}
const sapphire=ceramic(0x020203)
/** The polished wall round the dial mirrors black, so it is dark from every side. */
const sharedWall=once(()=>sharedStd({color:0x3c3d40,roughness:.24,metalness:.75,envMapIntensity:.55}))
function bezel(root:T.Group){
 put(root,grip(),steel)
 const bar=(half:number,from:number,to:number,i:number)=>around(plainRecess([[-half,from-18.9],[half,from-18.9],[half,to-18.9],[-half,to-18.9]]),18.9,i*tau/60)
 const cuts=[FIFTEEN,THIRTY,FORTY_FIVE].flatMap(path=>pathRecess(path,1))
 cuts.push(plainRecess([[0,17.02],[1.65,18.9],[0,20.78],[-1.65,18.9]]))
 for(let i=1;i<60;i++)if(i%5===0){if(i%15)cuts.push(bar(.33,17.4,20.5,i))}else if(i<15)cuts.push(bar(.24,17.4,i===1?18.28:19.1,i))
 // Luminous paint under a domed sapphire ring: the recess is only as deep as it takes to give it an edge.
 const dome=smooth([[16.75,11.7],[17,12.2],[17.6,12.55],[18.5,12.68],[19.4,12.52],[20.2,12.1],[20.75,11.6],[21.05,11.15]],4)
 engravedInsert(root,dome,cuts,sapphire,mintLume,{depth:.012,draft:.004})
 put(root,polar([[21.05,11.15],[21.28,10.85],[21.4,10.55]]),sapphire)
 // The gloss of the sapphire runs over the ring and the paint under it alike.
 put(root,polar(dome.map(([r,z]):Pair=>[r,z+.015])),MAT.crystal).renderOrder=1
 put(root,polar([[15.38,9.68],[15.5,11.9]]),sharedWall())
 put(root,polar([[15.5,11.9],[15.62,12.02],[15.9,12.08],[16.3,12.04],[16.6,11.9],[16.76,11.7]]),steel)
 put(root,grid(256,30,(u,v)=>{
  // A tall edge that rolls over into the dome.
  const r=15.72*sin(v*pi/2)**.8,z=13.1+2.4*sqrt(max(0,1-(r/15.85)**2))-.12*v**30
  return [r*sin(u*tau),r*cos(u*tau),v>.98?12.05:z]
 }),MAT.crystal).renderOrder=1
}

const radius=15.45
function print(c:CanvasRenderingContext2D){
 c.fillStyle='#0c0c0e';c.fillRect(-16,-16,32,32)
 const random=seeded(5015)
 for(const [r,n,light] of [[14.5,2600,.05],[10.44,3200,.055]] as const){
  c.save();c.beginPath();c.arc(0,0,r,0,tau);c.clip()
  c.fillStyle=r>12?'#161518':'#0e0e10';c.fillRect(-16,-16,32,32)
  for(let i=0;i<n;i++){
   const a=random()*tau
   c.strokeStyle=random()<.5?`rgba(255,250,255,${light})`:'rgba(0,0,0,.14)'
   c.lineWidth=.014;c.beginPath();c.moveTo(0,0);c.lineTo(16*sin(a),16*cos(a));c.stroke()
  }
  c.restore()
 }
 c.strokeStyle='#55555a';c.lineWidth=.045
 for(const r of [10.44,14.5]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 c.save();c.rotate(pi/4);c.strokeStyle='#47474c';c.lineWidth=.05;c.strokeRect(10.37,-1.53,3.11,3.06);c.restore()
 c.fillStyle='#f1f1f0'
 for(let i=0;i<60;i++){
  const w=i%5?.1:.17
  c.save();c.rotate(i*tau/60);c.fillRect(-w/2,-15.25,w,.52);c.restore()
 }
 c.strokeStyle='#f1f1f0';c.lineWidth=.03
 for(const [path,wide] of [[NAME,1.055],[SCRIPT,1.02]] as const){
  const line=new Path2D(path)
  c.save();c.translate(-.05,0);c.scale(wide,1);c.fill(line,'evenodd');c.stroke(line);c.restore()
 }
 c.font='500 1.13px Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='alphabetic'
 const text='300m/1000ft'
 c.save();c.translate(0,8.68);c.scale(6.02/c.measureText(text).width,1.04);c.fillText(text,0,0);c.restore()
 for(const [word,s] of [['SWISS',1],['MADE',-1]] as const){
  c.save();c.rotate(s*12.85*pi/180);inscription(c,word,13.75,2.15,.6,17);c.restore()
 }
}
const faces=once(()=>({
 dial:sharedStd({map:dialCanvas(2048,radius,print),roughness:.5,metalness:.12,envMapIntensity:.3}),
 date:sharedStd({map:calendarTex(320,320,{date:4},(c,roll)=>{
  c.fillStyle='#121317';c.fillRect(0,0,320,320)
  c.translate(160,160);c.scale(142,142);c.strokeStyle='#f0f1f1'
  roll('date',[-1.13,-1.13,2.26,2.26],value=>figures(c,value,{x:0,y:0,height:1.72,pen:.19,one:1.15,two:1.8}))
 }),roughness:.6,envMapIntensity:.25}),
 red:sharedStd({color:0xd32017,roughness:.45})
}))

const square=(from:number,to:number,half:number):Pair[]=>[[from,-half],[to,-half],[to,half],[from,half]]
function dial(root:T.Group){
 const p=groupAt(root,0,0,dialZ),{dial:face,date}=faces()
 const plane=(g:T.BufferGeometry)=>{
  const {uv,position}=g.attributes
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/(2*radius),.5+position.getY(i)/(2*radius))
  return g
 }
 const plate=new T.Shape(),hole=new T.Path(),turn=([x,y]:Pair)=>new T.Vector2((x+y)*Math.SQRT1_2,(y-x)*Math.SQRT1_2)
 plate.absarc(0,0,14.5,0,tau,false)
 hole.setFromPoints(square(10.4,13.45,1.5).map(turn));hole.closePath();plate.holes.push(hole)
 put(p,plane(new T.ShapeGeometry(plate,160)),face)
 put(p,plane(polar([[14.5,0],[14.62,.12],[15.4,.3]])),face)
 // The date reads outward between 4 and 5. Its frame slopes down to the wheel.
 const at=groupAt(p,0,0,0,-pi/4),outer=square(10.4,13.45,1.5),inner=square(10.93,13,1.07)
 const slope=sharedSlope()
 for(let i=0;i<4;i++){
  const j=(i+1)%4
  put(at,grid(1,1,(u,v)=>{
   const [a,b]=v?[inner[i],inner[j]]:[outer[i],outer[j]]
   return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,-.24*v]
  }),slope)
 }
 put(at,new T.PlaneGeometry(2.26,2.26),date,11.97,0,-.25)

 for(const [rim,fill,x,y] of [[N12_RIM,N12_LUME,0,.04],[N3_RIM,N3_LUME,-.15,.25],[N6_RIM,N6_LUME,-.15,-.06],[N9_RIM,N9_LUME,.04,-.05]] as const){
  for(const {outer,holes} of rim)put(p,shapeWithHoles(outer,holes,.22,.07),soft,x,y,.03)
  for(const {outer,holes} of fill)put(p,shapeWithHoles(outer,holes,.05,.01),lume,x,y,.3)
 }
 for(let i=1;i<12;i++)if(i%3){
  const g=groupAt(p,0,0,0,-i*tau/12)
  slab(g,mirror([[.29,11],[.97,14.02],[.6,14.14]]),soft,.05,.22,.06)
  slab(g,mirror([...smooth([[.02,11.72],[.3,11.74],[.4,12.3]],4),[.74,13.88],[.45,13.97]]),lume,.3,.06,.012)
 }
 hands(p)
}
const sharedSlope=once(()=>sharedStd({color:0x34343a,roughness:.35,metalness:.4,envMapIntensity:.5}))

function hands(p:T.Object3D){
 const {red}=faces()
 for(const [name,z,angle,tip,wide,from,to] of [['hour',.72,54.8,9.45,7.25,1.75,6.95],['minute',1.16,-63.4,14.2,11.7,1.95,11.35]] as const){
  const g=handAt(p,name,z,angle*pi/180)
  const spear=smooth([[1.1,wide],[.62,wide+(tip-wide)*.32],[.24,wide+(tip-wide)*.66],[.05,tip]],6)
  const outline=mirror([[.36,.3],[.42,1],...spear])
  const slot=mirror([...smooth([[.02,from],[.2,from+.02],[.25,from+.5]],4),...smooth([[.8,to-.55],[.82,to-.1],[.55,to],[.02,to+.03]],5)])
  put(g,shapeWithHoles(outline,[slot],.15,.05),hand)
  slab(g,slot,lume,.03,.145,.01)
  coin(g,hand,name==='hour'?1.02:.86,-.06,.3)
 }
 const g=handAt(p,'seconds',1.62,-230.1*pi/180)
 slab(g,mirror([[.12,-4.55],[.1,0],[.075,10.62]]),hand,0,.09,.02)
 // The arrow at the tip, with paint in its base and a red point.
 slab(g,mirror([[.08,10.6],[.47,10.92],[.24,12.72]]),hand,0,.1,.02)
 slab(g,mirror([[.31,11.05],[.13,12.6]]),lume,.115,.025,.005)
 slab(g,mirror([[.235,12.72],[.02,14.65]]),red,0,.1,.015)
 slab(g,mirror([[.1,-4.5],[.47,-4.95],[.26,-5.3],[.03,-6]]),hand,0,.1,.02)
 coin(g,hand,.72,-.08,.27)
 wire(g,steel,.4,.07,.2)
 coin(g,MAT.darkVoid,.26,.17,.05);coin(g,hand,.17,.2,.05)
}

function back(root:T.Group){
 const b=groupAt(root)
 b.rotation.y=pi
 const cone=(r:number)=>r<14.2?-.1*(r/14.2)**2:-.1-(r-14.2)*.265
 put(b,polar([0,5,10,14.2].map((r):Pair=>[r,cone(r)])),steel)
 const notches=Array.from({length:8},(_,i)=>around(discRecess(.95),17.35,(Math.floor(i/2)*90+(i%2?12:-12)-3)*pi/180,true))
 engravedInsert(b,[[14.2,cone(14.2)],[18.9,cone(18.9)]],notches,steel,satin,{depth:.42,draft:.03})
 put(b,polar([[18.9,cone(18.9)],[19.2,-1.5],[19.25,-2.35]]),steel)
 put(b,polar([[19.55,-1.95],[20.3,-2.15],[21,-2.5]]),steel)
 const g=grid(96,24,(u,v)=>{const r=18.9*v;return [r*sin(u*tau),r*cos(u*tau),cone(r)+.012]})
 const {uv,position}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/38,.5+position.getY(i)/38)
 put(b,g,marks().back)
}

// Sail canvas: a plain weave of thick yarns, with one seam along each side. A tile is 23 mm wide and holds six stitches.
const WIDE=1056,LONG=1152
function weave(c:CanvasRenderingContext2D,relief:boolean,sewn:boolean){
 const cell=24,random=seeded(1953)
 c.fillStyle=relief?'#282828':'#0c0c0d';c.fillRect(0,0,WIDE,LONG)
 for(let y=0;y<LONG;y+=cell)for(let x=0;x<WIDE;x+=cell){
  const along=(x/cell+y/cell)%2===0,v=(relief?(along?210:150):(along?62:38))+random()*(relief?24:9)
  const shade=c.createLinearGradient(x,y,along?x+cell:x,along?y:y+cell)
  const tone=(k:number)=>{const g=round(v*k);return `rgb(${g},${g},${relief?g:g+1})`}
  shade.addColorStop(0,tone(.45));shade.addColorStop(.5,tone(1));shade.addColorStop(1,tone(.45))
  c.fillStyle=shade
  c.beginPath();c.roundRect(x+(along?2:-1),y+(along?-1:2),along?cell-4:cell+2,along?cell+2:cell-4,5);c.fill()
 }
 if(!sewn)return
 for(const x of [WIDE*.152,WIDE*.848]){
  c.fillStyle=relief?'rgba(20,20,20,.55)':'rgba(0,0,0,.5)';c.fillRect(x-17,0,34,LONG)
  for(let y=0;y<LONG;y+=LONG/6){
   c.save();c.translate(x,y+LONG/12);c.rotate(.1)
   c.fillStyle=relief?'#101010':'#050505';c.beginPath();c.roundRect(-13,-80,26,160,13);c.fill()
   for(let k=0;k<8;k++){
    // Twisted thread.
    c.fillStyle=relief?'#e6e6e6':k%2?'#868c90':'#6b7175'
    c.beginPath();c.ellipse(0,-59+k*17,11,7.5,.62,0,tau);c.fill()
   }
   c.restore()
  }
 }
}
const cloth=once(()=>{
 const make=(sewn:boolean)=>{
  const map=canvasTex(WIDE,LONG,c=>weave(c,false,sewn)),bumpMap=canvasTex(WIDE,LONG,c=>weave(c,true,sewn))
  bumpMap.colorSpace=T.NoColorSpace
  for(const t of [map,bumpMap]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1,2.9)}
  return sharedStd({map,bumpMap,bumpScale:1.1,roughness:.62,envMapIntensity:.55})
 }
 return {strap:make(true),loop:make(false),lining:sharedStd({color:0x17181a,roughness:.72})}
})
/** The buckle: a broad plate with the name over the strap, on two arms that turn on the bar. */
const frame={reach:.1,shape(inner:number){
 const out=inner+1.7,hole=new T.Path()
 const s=new T.Shape([...smooth([[-out+.5,-6.1],[-out+.35,-3],[-out,.6],[-out,5.1]],6),[-out+.75,6.1],[0,6.5],[out-.75,6.1],...smooth([[out,5.1],[out,.6],[out-.35,-3],[out-.5,-6.1]],6)].map(q=>new T.Vector2(...q as Pair)))
 hole.setFromPoints([[-inner,-6.0],[inner,-6.0],[inner,.7],[-inner,.7]].map(q=>new T.Vector2(...q as Pair)));hole.closePath()
 s.closePath();s.holes.push(hole)
 return s
}}

function fiftyFathoms(a:number,b:number){
 const root=new T.Group()
 housing(root);back(root);bezel(root);dial(root)
 const {strap,loop,lining}=cloth()
 fitBand(root,a,b,(band,a,b)=>{
  buildStrap(band,{
  path:new BandPath(wristCurve(a,b,21.4,1.9,1.95)),width:22.8,buckleWidth:20,thick:3.1,padding:1.05,rolled:true,material:strap,lining,
  loops:[13.5,19.5],holes:{pitch:6.2,before:3,after:2,shape:()=>new T.CircleGeometry(1,24)},
  buckle:{metal:steel,bow:()=>0,bar:2,depth:1.75,loop,frame,mark:{material:marks().buckle,w:17,h:4,y:3.6}},
  deployant:{metal:steel,matt:satin,folds:2,length:38,buttons:false}
  })
  roundEnds(band,21.4,.75)
 })
 return root
}

export const models:Models={
 'blancpain-fifty-fathoms-45':fiftyFathoms
}
