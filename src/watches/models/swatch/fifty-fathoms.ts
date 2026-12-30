import * as T from 'three'
import {calendarTex,figures} from '../../calendar.ts'
import {buildLugs,squareGuard,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {along,inscription} from '../../dial-print.ts'
import {around,engravedInsert,pathRecess,plainRecess} from '../../engraving.ts'
import {coin,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,smooth,tau,wire} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {ceramic} from '../../metal.ts'
import {buildNato,natoLift,overBar,squareFrame} from '../../nato.ts'
import {FIFTEEN,FORTY_FIVE,N12_LUME,N12_RIM,N3_LUME,N3_RIM,N6_LUME,N6_RIM,N9_LUME,N9_RIM,NAME,SCRIPT,THIRTY} from '../../print/fifty-fathoms-print.ts'
import {SWATCH} from '../../print/swatch-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import {grip} from '../blancpain/fifty-fathoms.ts'

// Sizes are measured on Swatch's straight front picture at 15.23 px/mm. The lettering of the
// dial and bezel is Blancpain's own, traced for the 45 mm watch and set to this one's places.
const {sin,cos,sqrt,max,PI:pi}=Math
const dialZ=8.7,flank=19.4
/** White by day, ice blue at night. */
const white=MAT.lumeCyan

/** Black bioceramic: a matt mix of ceramic powder and plastic. */
const body=once(()=>sharedStd({color:0x141416,roughness:.56,metalness:.08,envMapIntensity:.6}))
const gloss=once(()=>sharedStd({color:0x17171a,roughness:.3,metalness:.15,envMapIntensity:.6}))
const hand=once(()=>sharedStd({color:0xf6f7f8,roughness:.34,metalness:.3,envMapIntensity:.9}))

/** The word "swatch" in a box of a width, centred on the origin of a canvas. */
const swatchWord=(c:CanvasRenderingContext2D,width:number)=>{
 c.save();c.scale(width/4.56,width/4.56);c.translate(.09,7.43);c.fill(new Path2D(SWATCH),'evenodd');c.restore()
}
const script=(c:CanvasRenderingContext2D,width:number)=>{
 c.save();c.scale(width/9.31,width/9.31);c.translate(0,-6.65);c.fill(new Path2D(SCRIPT),'evenodd');c.restore()
}
const marks=once(()=>({
 side:engraving(20,4,c=>{c.fillStyle='#55555a';swatchWord(c,13)}),
 crown:engraving(5,5,c=>{
  c.fillStyle='#66666b';c.textAlign='center';c.textBaseline='middle'
  c.font='600 1.4px Georgia, "Times New Roman", serif';c.fillText('JB',0,-1.2);c.fillText('S',0,1.3)
  c.font='600 1.1px Arial, Helvetica, sans-serif';c.fillText('– × –',0,.05)
 }),
 buckle:engraving(22,4.6,c=>{c.fillStyle='#47474c';script(c,21)}),
 keeper:engraving(14,3.6,c=>{c.fillStyle='#55555a';swatchWord(c,11)}),
 scuba:engraving(14,3.6,c=>{
  c.fillStyle='#55555a';c.textAlign='center';c.textBaseline='middle';c.letterSpacing='.4px'
  c.font='700 2px Arial, Helvetica, sans-serif';c.fillText('SCUBA',.2,0)
 })
}))

const edge=traced([[0,16.8],[8,16.7],[12,16.2],[16,15.2],[18,14.6],[20,14.15],[22,13.65],[24,13.1]])
function housing(root:T.Group){
 const m=body()
 put(root,polar([[16,6.65],[19,6.65],[flank,6.4],[flank,2.9],[flank-.3,2.5],[18.2,2.3],[17.3,2.15]]),m)
 buildLugs(root,{inner:11.05,length:24,clip:19,edge,
  top:traced([[0,6.45],[13,6.45],[16,6.2],[19,5.35],[21.5,4.2],[24,2.6]]),
  bottom:traced([[0,2.4],[12,2.35],[16,1.55],[19.5,.45],[22,0],[24,.05]]),
  guard:squareGuard(edge,22.5,2.9,4.4,8.1,1),tip:1.1,rake:1.5,bevel:.3,fall:.5,belly:.12,face:m,flank:m})
 const {side,crown}=marks()
 // The name stands on the flank at 9 o'clock and reads from outside with the dial up.
 put(root,grid(64,2,(u,v)=>{
  const a=(.5-u)*20/flank
  return [-(flank+.02)*cos(a),(flank+.02)*sin(a),2.6+v*4]
 }),side)
 const top=groupAt(root,20.9,0,4.5)
 top.rotation.y=pi/2
 put(top,polar([[3,-.1],[2.45,-.15],[2.45,-1.5]]),m)
 put(top,polar([[2.9,3.45],[3.4,3.45],[3.61,3.33],[3.66,3.15],[3.66,.15],[3.56,-.05],[3.2,-.15]],10,.4,240,.5),m)
 put(top,polar([[0,3.95],[1.7,3.9],[2.6,3.8],[3,3.6],[3.1,3.4]]),m)
 put(top,new T.PlaneGeometry(4.6,4.6),crown,0,0,3.965)
}

const insert=ceramic(0x020203)
const wall=once(()=>sharedStd({color:0x2e2f32,roughness:.24,metalness:.7,envMapIntensity:.55}))
/** Blancpain's numerals are set for a ring of 18.9 mm. */
const SCALE=.93
function bezel(root:T.Group){
 put(root,grip().scale(.94,.94,.915),body())
 const R=18.1
 const bar=(half:number,from:number,to:number,i:number)=>around(plainRecess([[-half,from-R],[half,from-R],[half,to-R],[-half,to-R]]),R,i*tau/60)
 const cuts=[FIFTEEN,THIRTY,FORTY_FIVE].flatMap(path=>pathRecess(path,SCALE))
 cuts.push(plainRecess([[0,16.45],[1.5,18.1],[0,19.75],[-1.5,18.1]]))
 // Minute marks stop at 13: the 1 of the 15 stands where the fourteenth would.
 for(let i=1;i<60;i++)if(i%5===0){if(i%15)cuts.push(bar(.3,16.75,19.4,i))}else if(i<14)cuts.push(bar(.21,18,19.3,i))
 // A glossy domed ring, lower than the 45 mm watch's sapphire.
 const dome=smooth([[15.45,10.95],[15.7,11.4],[16.3,11.72],[17.25,11.85],[18.2,11.68],[18.95,11.32],[19.5,10.85],[19.8,10.4]],4)
 engravedInsert(root,dome,cuts,insert,white,{depth:.012,draft:.004})
 put(root,polar([[19.8,10.4],[20.08,10.1],[20.25,9.7]]),insert)
 put(root,polar(dome.map(([r,z]):Pair=>[r,z+.015])),MAT.crystal).renderOrder=1
 put(root,polar([[13.95,dialZ-.1],[14.1,11]]),wall())
 put(root,polar([[14.1,11],[14.2,11.18],[14.45,11.3],[14.95,11.32],[15.25,11.22],[15.45,10.95]]),body())
 put(root,grid(256,30,(u,v)=>{
  // A tall edge that rolls over into the dome.
  const r=14.4*sin(v*pi/2)**.8,z=12.2+2.2*sqrt(max(0,1-(r/14.52)**2))-.12*v**30
  return [r*sin(u*tau),r*cos(u*tau),v>.98?11.15:z]
 }),MAT.crystal).renderOrder=1
}

const radius=13.95
/** A traced word stretched into a box. Canvas coordinates, Y down. */
function fit(c:CanvasRenderingContext2D,path:string,[l,r,t,b]:number[],x:number,y:number,w:number,h:number){
 c.save();c.translate(x,y);c.scale(w/(r-l),h/(b-t));c.translate(-(l+r)/2,-(t+b)/2);c.fill(new Path2D(path),'evenodd');c.restore()
}
function print(c:CanvasRenderingContext2D){
 c.fillStyle='#050506';c.fillRect(-15,-15,30,30)
 const random=seeded(3540)
 for(let i=0;i<4200;i++){
  const a=random()*tau
  c.strokeStyle=random()<.5?'rgba(255,250,255,.05)':'rgba(0,0,0,.16)'
  c.lineWidth=.014;c.beginPath();c.moveTo(0,0);c.lineTo(15*sin(a),15*cos(a));c.stroke()
 }
 c.fillStyle='#d9dadb'
 // A tick at every minute.
 c.textAlign='center'
 for(let i=0;i<60;i++){
  c.save();c.rotate(i*tau/60);c.fillRect(-.06,-13.6,.12,.42)
  c.restore()
 }
 c.strokeStyle='#d9dadb';c.lineWidth=.04
 fit(c,NAME,[-4.67,4.91,-8.9,-6.26],0,-6.9,9.1,1.95)
 c.strokeStyle='#d9dadb';c.lineWidth=.12;c.beginPath()
 for(const s of [1,-1]){c.moveTo(-.3,-5.22-.3*s);c.lineTo(.3,-5.22+.3*s)}
 c.stroke()
 fit(c,SWATCH,[-2.37,2.19,-7.91,-6.95],0,-3.95,5.6,1.18)
 fit(c,SCRIPT,[-4.65,4.66,5.8,7.5],0,4.95,8.9,1.63)
 const line=(text:string,y:number,width:number,font:string)=>{
  c.save();c.font=font;c.translate(0,y);c.scale(width/c.measureText(text).width,1);c.fillText(text,0,0);c.restore()
 }
 c.textBaseline='alphabetic'
 c.letterSpacing='.2px';line('SCUBA',3.78,4.3,'600 1.05px Arial, Helvetica, sans-serif');c.letterSpacing='0px'
 c.fillStyle='#d09a30';line('91m / 300ft',6.85,5.7,'600 1px Arial, Helvetica, sans-serif')
 c.fillStyle='#d9dadb'
 for(const [word,s] of [['SWISS',1],['MADE',-1]] as const){
  c.save();c.rotate(s*13*pi/180);inscription(c,word,12.55,1.9,.7,17);c.restore()
 }
 c.fillStyle='#4a4a50'
 for(const [word,s] of [['SWATCH',1],['AG 2023',-1]] as const){
  c.save();c.rotate(s*30*pi/180);inscription(c,word,12.3,.7,.3,15);c.restore()
 }
}
const faces=once(()=>({
 dial:sharedStd({map:dialCanvas(2048,radius,print),roughness:.48,metalness:.14,envMapIntensity:.14}),
 date:sharedStd({map:calendarTex(320,320,{date:28},(c,roll)=>{
  c.fillStyle='#0d0e11';c.fillRect(0,0,320,320)
  c.translate(160,160);c.scale(142,142);c.strokeStyle='#eeefef'
  roll('date',[-1.13,-1.13,2.26,2.26],value=>figures(c,value,{x:0,y:0,height:1.4,pen:.18,one:1.1,two:1.95}))
 }),roughness:.6,envMapIntensity:.25}),
 gold:sharedStd({color:0xd99a20,roughness:.45}),
 frame:sharedStd({color:0x45464a,roughness:.3,metalness:.7,envMapIntensity:.6})
}))

const square=(from:number,to:number,half:number):Pair[]=>[[from,-half],[to,-half],[to,half],[from,half]]
function dial(root:T.Group){
 const p=groupAt(root,0,0,dialZ),{dial:face,date,frame}=faces()
 const plane=(g:T.BufferGeometry)=>{
  const {uv,position}=g.attributes
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/(2*radius),.5+position.getY(i)/(2*radius))
  return g
 }
 const plate=new T.Shape(),hole=new T.Path(),turn=([x,y]:Pair)=>new T.Vector2((x+y)*Math.SQRT1_2,(y-x)*Math.SQRT1_2)
 const from=9.35,to=12.75,tall=1.45
 plate.absarc(0,0,radius,0,tau,false)
 hole.setFromPoints(square(from,to,tall).map(turn));hole.closePath();plate.holes.push(hole)
 put(p,plane(new T.ShapeGeometry(plate,160)),face)
 // The date reads outward between 4 and 5, in a frame that slopes down to the wheel.
 const at=groupAt(p,0,0,0,-pi/4),outer=square(from,to,tall),inner=square(from+.35,to-.35,tall-.32)
 for(let i=0;i<4;i++){
  const j=(i+1)%4
  put(at,grid(1,1,(u,v)=>{
   const [a,b]=v?[inner[i],inner[j]]:[outer[i],outer[j]]
   return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,.06-.3*v]
  }),frame)
 }
 put(at,new T.PlaneGeometry(3.8,3.2),MAT.darkVoid,(from+to)/2,0,-.29)
 put(at,new T.PlaneGeometry(2.4,2.4),date,(from+to)/2,0,-.25)

 // Applied numerals, each scaled about its own middle and moved to its place.
 for(const [rim,fill,[cx,cy],[x,y]] of [[N12_RIM,N12_LUME,[-.15,12.57],[0,11.5]],[N3_RIM,N3_LUME,[12.58,-.17],[11.6,0]],
  [N6_RIM,N6_LUME,[.12,-12.31],[0,-11.25]],[N9_RIM,N9_LUME,[-12.65,.09],[-11.7,0]]] as const){
  const g=groupAt(p,x-.92*cx,y-.92*cy,.03)
  g.scale.set(.92,.92,1)
  for(const {outer,holes} of rim)put(g,shapeWithHoles(outer,holes,.22,.07),hand())
  for(const {outer,holes} of fill)put(g,shapeWithHoles(outer,holes,.05,.01),white,0,0,.27)
 }
 for(let i=1;i<12;i++)if(i%3){
  const g=groupAt(p,0,0,0,-i*tau/12)
  slab(g,mirror([[.12,10],[.91,12.95],[.56,13.08]]),hand(),.05,.22,.06)
  slab(g,mirror([...smooth([[.02,10.7],[.27,10.72],[.37,11.3]],4),[.68,12.75],[.42,12.85]]),white,.3,.06,.012)
 }
 hands(p)
}

function hands(p:T.Object3D){
 const {gold}=faces(),m=hand()
 for(const [name,z,angle,tip,wide,from,to] of [['hour',.66,54.9,8.7,6.65,1.6,6.35],['minute',1.06,-45.1,12.6,10.4,1.75,10.05]] as const){
  const g=handAt(p,name,z,angle*pi/180)
  const spear=smooth([[1,wide],[.57,wide+(tip-wide)*.32],[.22,wide+(tip-wide)*.66],[.05,tip]],6)
  const outline=mirror([[.33,.3],[.39,1],...spear])
  const slot=mirror([...smooth([[.02,from],[.18,from+.02],[.23,from+.45]],4),...smooth([[.73,to-.5],[.75,to-.1],[.5,to],[.02,to+.03]],5)])
  put(g,shapeWithHoles(outline,[slot],.15,.05),m)
  slab(g,slot,white,.03,.145,.01)
  coin(g,m,name==='hour'?.95:.8,-.06,.3)
 }
 const g=handAt(p,'seconds',1.46,-230.5*pi/180)
 slab(g,mirror([[.16,-4.05],[.15,0],[.12,9.4]]),m,0,.09,.02)
 // The lozenge at the tip, with paint in it and an orange point.
 slab(g,mirror([[.12,9.38],[.7,9.85],[.3,11.35]]),m,0,.1,.02)
 slab(g,mirror([[.46,9.95],[.18,11.2]]),white,.115,.025,.005)
 slab(g,mirror([[.3,11.35],[.13,13.05]]),gold,0,.1,.015)
 slab(g,mirror([[.09,-4],[.43,-4.4],[.24,-4.75],[.03,-5.35]]),m,0,.1,.02)
 coin(g,m,.66,-.08,.27)
 wire(g,MAT.steel,.36,.07,.2)
 coin(g,MAT.darkVoid,.24,.17,.05);coin(g,m,.15,.2,.05)
}

// The back is a window on the Sistem51 movement: a plate printed with the moon around one brass screw.
const WINDOW=14.3
function movement(c:CanvasRenderingContext2D){
 const random=seeded(51)
 c.fillStyle='#4a4a4b';c.fillRect(-16,-16,32,32)
 // The moon: a mottled grey of soft seas and many small craters.
 for(const [n,small,large,alpha] of [[60,1.2,3.4,.1],[900,.12,.7,.16],[2600,.04,.18,.3]] as const)for(let i=0;i<n;i++){
  c.fillStyle=`rgba(${random()<.55?'25,25,28':'200,198,192'},${alpha*(.4+random())})`
  c.beginPath();c.arc(random()*30-15,random()*30-15,small+random()**2*(large-small),0,tau);c.fill()
 }
 // Openings with brass wheels, and the seams between the plates.
 for(const [x,y,r] of [[-7.6,6.4,4.2],[9.2,3.6,3.6],[6.6,-7,3.4]]){
  c.fillStyle='#141416';c.beginPath();c.arc(x,y,r,0,tau);c.fill()
  c.strokeStyle='#a5853a';c.lineWidth=.55;c.beginPath();c.arc(x,y,r*.7,0,tau);c.stroke()
  for(let i=0;i<30;i++){c.save();c.translate(x,y);c.rotate(i*tau/30);c.fillStyle='#a5853a';c.fillRect(-.1,r*.72,.2,.4);c.restore()}
  c.lineWidth=.35;for(let i=0;i<4;i++){c.beginPath();c.moveTo(x,y);c.lineTo(x+r*.7*cos(i*pi/2+.4),y+r*.7*sin(i*pi/2+.4));c.stroke()}
 }
 c.strokeStyle='#b9b9b6';c.lineWidth=.12
 c.beginPath();c.arc(0,0,8.2,-2.6,1.9);c.stroke()
 for(const a of [-2.6,-.5,1.9]){c.beginPath();c.moveTo(3.4*cos(a),3.4*sin(a));c.lineTo(15*cos(a),15*sin(a));c.stroke()}
 for(const [x,y] of [[-10.5,-3],[-3,10.8],[6,9.6],[11,-5],[-6.4,-9],[5.4,-2.4]]){
  c.fillStyle='#bdbdba';c.beginPath();c.arc(x,y,.55,0,tau);c.fill()
  c.strokeStyle='#333';c.lineWidth=.14;c.beginPath();c.moveTo(x-.35,y-.2);c.lineTo(x+.35,y+.2);c.stroke()
 }
 // The sea slug: a long pale body fringed with pointed gills that end in yellow.
 c.save();c.translate(-.6,-8);c.rotate(.22);c.lineCap='round'
 for(let i=0;i<26;i++){
  const t=i/25*tau,x=4.5*cos(t),y=1.5*sin(t),out=1.25+random()*.9
  const tx=x+cos(t)*out+random()*.5,ty=y+sin(t)*out*1.1
  c.fillStyle='#d9dbd8';c.beginPath();c.moveTo(x*.75-.45*sin(t),y*.75+.45*cos(t));c.lineTo(tx,ty);c.lineTo(x*.75+.45*sin(t),y*.75-.45*cos(t));c.fill()
  c.fillStyle='#e0bc45';c.beginPath();c.arc(tx,ty,.24,0,tau);c.fill()
 }
 c.fillStyle='#e8e8e3';c.beginPath();c.ellipse(0,0,4.6,1.5,0,0,tau);c.fill()
 for(let i=0;i<90;i++){
  c.fillStyle=`rgba(110,112,116,${.15+random()*.3})`
  c.beginPath();c.arc((random()*2-1)*3.8,(random()*2-1)*.9,.08+random()*.2,0,tau);c.fill()
 }
 c.strokeStyle='#c9cac6';c.lineWidth=.35
 for(const k of [-1,1]){c.beginPath();c.moveTo(-4.3,k*.5);c.quadraticCurveTo(-5.6,k*.7,-6.2,k*1.6);c.stroke()}
 c.restore()
 // The brass wheel in the middle, lettered round the screw.
 c.fillStyle='#c2a14c';c.beginPath();c.arc(0,0,3.1,0,tau);c.fill()
 c.strokeStyle='#5a4719';c.lineWidth=.16;c.stroke()
 c.fillStyle='#3c2f0e';inscription(c,'SISTEM51 SWISS',1.85,4.6,.62,14)
 c.save();c.rotate(pi);inscription(c,'NINETEEN JEWELS',1.85,4.6,.62,14);c.restore()
 c.fillStyle='#161616';c.beginPath();c.arc(0,0,1.05,0,tau);c.fill()
 c.strokeStyle='#8c8c8c';c.lineWidth=.22;c.beginPath();c.moveTo(-.7,.5);c.lineTo(.7,-.5);c.stroke()
 c.fillStyle='#f4f4f0';c.textAlign='center';c.textBaseline='alphabetic'
 c.font='700 1.7px Arial, Helvetica, sans-serif';c.fillText('S C U B A',0,6.1)
 c.save();c.translate(0,8.2);script(c,16);c.restore()
 c.font='600 1.15px Arial, Helvetica, sans-serif';c.fillText('OCEAN OF STORMS',0,11.2)
}
function back(root:T.Group){
 const b=groupAt(root),m=body()
 b.rotation.y=pi
 const face=sharedPlate()
 put(b,new T.CircleGeometry(WINDOW,128),face,0,0,-1.3)
 put(b,new T.CircleGeometry(WINDOW,128),MAT.crystal,0,0,-.12).renderOrder=1
 put(b,polar([[WINDOW,-1.4],[WINDOW,-.05]]),gloss())
 put(b,polar([[WINDOW-.55,-.2],[WINDOW-.3,-.02],[WINDOW,-.02]]),MAT.steel)
 // A flat ring round the window, lettered all round, and a slope out to the case.
 const ring=grid(160,3,(u,v)=>{const r=WINDOW+v*3.1;return [r*sin(u*tau),r*cos(u*tau),-.02+.02*v]})
 const {uv,position}=ring.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/35,.5+position.getY(i)/35)
 put(b,polar([[WINDOW,-.02],[17.4,0]]),m)
 put(b,ring,lettering(),0,0,.015)
 put(b,polar([[17.4,0],[18,-.5],[18.3,-2.3]]),m)
}
const sharedPlate=once(()=>sharedStd({map:dialCanvas(1024,WINDOW,movement),roughness:.45,metalness:.25,envMapIntensity:.5}))
const lettering=once(()=>engraving(35,35,c=>{
 c.fillStyle='#8d8d92'
 let at=-180
 const texts=['IMMERSE YOURSELF','PROTECT WHAT YOU LOVE','PASSION FOR DIVING','LICENCE TO EXPLORE','OCEAN OF STORMS']
 const letters=texts.reduce((n,text)=>n+text.length+3,0)
 for(const text of texts){
  const share=(text.length+3)/letters*360
  along(c,text,at+share*1.5/(text.length+3),at+share*(text.length+1.5)/(text.length+3),15.85,'600 1.35px Arial, Helvetica, sans-serif')
  at+=share
 }
}))

// The strap: black woven nylon with a broad white stripe between two narrow grey ones.
const WIDTH=22,THICK=1.05,LIFT=natoLift(THICK),BAR={y:21,z:1.5,r:.75}
/** Twill nylon in slanted cords. The tile is as wide as the strap and two cords high. */
function twill(left:number,span:number,relief:boolean){
 const W=Math.round(span*46),H=128,random=seeded(1953)
 const texture=canvasTex(W,H,c=>{
  c.fillStyle=relief?'#202020':'#08080a';c.fillRect(0,0,W,H)
  const column=span/Math.round(span/.8),k=W/span
  for(let x=left;x<left+span;x+=column){
   const middle=x+column/2,lean=middle<0?1:-1
   const tone=([[0,2.8,'#e6e6e2'],[-5.15,1.35,'#a2a2a0'],[4.85,1.35,'#a2a2a0']] as const).find(([at,wide])=>Math.abs(middle-at)<wide/2)?.[2]??'#232326'
   const px=(x-left)*k,w=column*k
   // Each yarn runs slantwise across its cord. The rows repeat with the tile.
   for(let row=-2;row<6;row++){
    const y=row*H/4+random()*3
    c.strokeStyle=relief?'#c8c8c8':tone;c.lineWidth=H/4*.62;c.lineCap='round'
    c.beginPath();c.moveTo(px+w*.12,y+lean*H*.13);c.lineTo(px+w*.88,y-lean*H*.13);c.stroke()
   }
  }
 })
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 if(relief)texture.colorSpace=T.NoColorSpace
 return texture
}
const cloth=once(()=>{
 const make=(left:number,span:number)=>sharedStd({map:twill(left,span,false),bumpMap:twill(left,span,true),bumpScale:1.1,roughness:.74,metalness:0,envMapIntensity:.55})
 return {
  web:make(-(WIDTH+.3)/2,WIDTH+.3),
  // The strip round the holes is 7.2 mm of the same stripe.
  strip:make(-3.6,7.2),
  thread:sharedStd({color:0x151517,roughness:.7,envMapIntensity:.45})
 }
})

function scubaFiftyFathoms(a:number,b:number){
 const root=new T.Group(),watch=groupAt(root,0,0,LIFT)
 housing(watch);back(watch);bezel(watch);dial(watch)
 const {web,strip,thread}=cloth(),{buckle,keeper,scuba}=marks()
 const bar={...BAR,z:BAR.z+LIFT}
 fitBand(root,a,b,(band,a,b)=>buildNato(band,{
  path:new BandPath(wristCurve(a,b,...overBar(bar,THICK),1.25)),a,b,width:WIDTH,thick:THICK,bar,lift:LIFT,
  webbing:web,leather:body(),strip,thread,tip:web,keeperMarks:{materials:[keeper,scuba],w:14,h:3.6},hole:[4,.9],stitches:2.6,
  seam:13.5,keepers:[17.8,19.6],
  buckle:{metal:body(),bow:()=>0,bar:4.6,depth:2,square:true,prong:3.6,frame:{shape:squareFrame(4.6,2.3),reach:6.7},mark:{material:buckle,w:22,h:4.6}}
 }))
 return root
}

export const models:Models={
 'swatch-scuba-fifty-fathoms':scubaFiftyFathoms
}
