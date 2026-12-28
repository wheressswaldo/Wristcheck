import * as T from 'three'
import {calendarTex,figures} from '../../calendar.ts'
import {buildPlates} from '../../bracelet.ts'
import {traced} from '../../case.ts'
import {base,engraving,fold} from '../../clasp.ts'
import type {ClaspSpace,ClaspStyle,Piece} from '../../clasp.ts'
import {along,capitals} from '../../dial-print.ts'
import {coin,facets,facing,flutedCrown,grid,groupAt,handAt,mirror,patch,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {BandPath,linkProfile} from '../../links.ts'
import type {Frame,Links,Vertex} from '../../links.ts'
import {MAT,dialCanvas,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {DATE,INGEN,IWC,SCHAFF} from '../../print/ingenieur-print.ts'
import {fitBand,integratedCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'

const {sin,cos,PI:pi,abs,max,sqrt}=Math
const {lerp}=T.MathUtils

// IWC Ingenieur Automatic 40, IW328901. Plan sizes come from IWC's front photo at 31.9 px/mm, which
// agrees with the published 40 mm and 45.7 mm. Heights are read from a side photo and add up to 10.8 mm.
const HEIGHT=10.8,BEZEL_Z=10.45,DIAL_Z=7.7,BACK_R=19.2
const satin=metal('steel','satin'),polish=metal('steel','polish'),turned=metal('steel','turned'),hand=metal('steel','hand')
/** The ring around the dial mirrors the bright inside of the bezel. */
const rehaut=sharedStd({color:0xb9bbbd,metalness:.55,roughness:.42,envMapIntensity:1})
const wall=sharedStd({color:0x77797c,metalness:.85,roughness:.35,envMapIntensity:.75})

/* ---------- Case ---------- */

const END=22.85,NOTCH=21.1,POCKET=6.98
const edge=traced([[0,20],[2,19.93],[4,19.68],[6,19.2],[8,18.5],[10,17.7],[13,16.45],[16,15.16],[19,13.98],[21,13.12],[22.3,12.5],[END,12.2]])
const deckZ=traced([[0,8.1],[14,8],[18,7.62],[20,7.15],[21.4,6.5],[22.3,5.85],[END,5.1]])
const underZ=traced([[0,1.95],[16,2],[20,2.1],[22.3,2.5],[END,2.95]])
/** Polished facet between the deck and the flank. */
const FACET=.45

function buildCase(root:T.Object3D){
 const inside=(y:number)=>edge(y)-FACET
 for(const sy of [-1,1]){
  const deck=(x:number,y:number):Point=>[x,sy*y,deckZ(y)]
  // The deck starts under the bezel.
  put(root,facing(patch(deck,48,48,(u,v)=>{
   const start=(x:number)=>sqrt(max(0,17.6**2-x*x)),x=lerp(-1,1,u)
   const y=lerp(start(x*inside(8)),NOTCH,v)
   return [x*inside(y),y]
  }),[0,0,1]),satin)
  for(const sx of [-1,1]){
   put(root,facing(patch(deck,8,16,(u,v)=>{
    const y=lerp(NOTCH,END,v)
    return [sx*lerp(POCKET,inside(y),u),y]
   }),[0,0,1]),satin)
   put(root,facing(grid(2,72,(u,v)=>{
    const y=END*v
    return [sx*lerp(inside(y),edge(y),u),sy*y,deckZ(y)-.42*u]
   }),[sx,0,1]),polish)
   put(root,facing(patch((y,z)=>[sx*edge(y),sy*y,z],72,6,(u,v)=>[END*u,lerp(underZ(END*u),deckZ(END*u)-.42,v)]),[sx,0,0]),satin)
   put(root,facing(grid(1,8,(u,v)=>{
    const y=lerp(NOTCH,END,v)
    return [sx*POCKET,sy*y,lerp(deckZ(y),underZ(y),u)]
   }),[-sx,0,0]),wall)
   put(root,facing(grid(1,4,(u,v)=>[sx*lerp(POCKET,edge(END),u),sy*END,lerp(underZ(END),deckZ(END)-(u>.5?.42:0),v)]),[0,sy,0]),satin)
   put(root,facing(patch((x,y)=>[x,sy*y,underZ(y)],4,8,(u,v)=>{
    const y=lerp(NOTCH,END,v)
    return [sx*lerp(POCKET,edge(y),u),y]
   }),[0,0,-1]),satin)
  }
  put(root,facing(grid(1,1,(u,v)=>[lerp(-POCKET,POCKET,u),sy*NOTCH,lerp(underZ(NOTCH),deckZ(NOTCH),v)]),[0,sy,0]),wall)
  put(root,facing(patch((x,y)=>[x,sy*y,underZ(y)],24,48,(u,v)=>[lerp(-1,1,u)*edge(NOTCH*v),NOTCH*v]),[0,0,-1]),satin)
 }
 // Two brushed wings guard the crown.
 for(const sy of [-1,1]){
  const line:Pair[]=[[16.2,11.4],[17.15,11.62],[17.5,11.4],[20.95,6.3],[21.55,5.25],[21.74,4.6],[21.78,3.2],[19,3.2]]
  const points=sy>0?line:line.map(([x,y]):Pair=>[x,-y])
  const low=2.75,high=6.3,cut=.17
  slab(root,points.map(([x,y]):Pair=>[x-(x>17&&x<19?.1:cut),y-Math.sign(y)*(abs(y)>10?.1:abs(y)<4?-cut:.08)]),polish,low+cut,high-low-2*cut,cut)
  const side=new T.ExtrudeGeometry(new T.Shape(points.map(([x,y])=>new T.Vector2(x,y))),{depth:high-low-2*cut-.06,bevelEnabled:false})
  put(root,lookOut(side),satin,0,0,low+cut+.03)
  const top=new T.ShapeGeometry(new T.Shape(points.map(([x,y])=>new T.Vector2(x-.2,y-Math.sign(y)*(abs(y)>10?.14:abs(y)<4?-.2:.1)))))
  put(root,top,satin,0,0,high+.004)
 }
}

/** Tell the metal that these faces look past the wrist and not at it. */
function lookOut(g:T.BufferGeometry){
 const n=g.attributes.normal,out=new Float32Array(n.count*3)
 for(let i=0;i<n.count;i++)out.set([n.getX(i)*.7,n.getY(i)*.7,.7],i*3)
 return g.setAttribute('outward',new T.BufferAttribute(out,3))
}
function buildBezel(root:T.Object3D){
 // Polished wall and slope. The normals look past the wrist, or the slope turns black.
 const slope=polar([[18.42,BEZEL_Z],[19.3,9.45],[19.35,9.36],[19.35,7.7]])
 put(root,lookOut(slope),polish)
 // Brushed ring with five holes, one of them at 12 o'clock.
 const ring=new T.Shape().absarc(0,0,18.44,0,tau,false),opening=new T.Path().absarc(0,0,15.72,0,tau,true)
 ring.holes.push(opening)
 for(let i=0;i<5;i++){
  const a=i*tau/5,x=17.15*sin(a),y=17.15*cos(a),r=1.08
  ring.holes.push(new T.Path().absarc(x,y,r,0,tau,true))
  const hole=groupAt(root,x,y,BEZEL_Z)
  put(hole,polar([[r,-.62],[r,-.06],[r+.07,.004]],0,0,48),wall)
  put(hole,new T.CircleGeometry(r,48),wall,0,0,-.6)
  // A hexagon head with a rounded edge. All five are turned alike.
  put(hole,new T.CylinderGeometry(.62,.76,.14,6).rotateX(pi/2),polish,0,0,-.2)
  put(hole,new T.CylinderGeometry(.76,.76,.34,6).rotateX(pi/2),polish,0,0,-.43)
 }
 put(root,new T.ShapeGeometry(ring,128),turned,0,0,BEZEL_Z)
 // Gasket, then the polished ring that holds the sapphire.
 put(root,polar([[15.6,BEZEL_Z-.5],[15.72,BEZEL_Z-.3],[15.72,BEZEL_Z]]),MAT.darkVoid)
 put(root,polar([[15.1,HEIGHT-.05],[15.3,HEIGHT-.08],[15.62,BEZEL_Z-.02],[15.63,BEZEL_Z-.4]]),polish)
 put(root,polar([[14.45,DIAL_Z],[14.62,8.8],[14.75,9.1],[15.06,HEIGHT-.12],[15.1,HEIGHT-.05]]),rehaut).receiveShadow=false
 const glass=put(root,new T.CircleGeometry(15.1,128),MAT.crystal,0,0,HEIGHT-.05)
 glass.renderOrder=1
}

const backMark=once(()=>sharedStd({
 transparent:true,metalness:.35,roughness:.5,envMapIntensity:.5,polygonOffset:true,polygonOffsetFactor:-2,
 map:dialCanvas(2048,14.25,c=>{
  c.fillStyle=c.strokeStyle='#4b4b4a'
  const font='600 1.6px "Century Gothic", Futura, Montserrat, Arial'
  along(c,'INTERNATIONAL WATCH CO.',-58,64,12.85,font)
  along(c,'INGENIEUR',81,121,12.85,font)
  along(c,'2345678',165,203,12.85,font)
  along(c,'10 BAR',248,278,12.85,font)
  for(const a of [73,154,217,286]){c.beginPath();c.arc(12.85*sin(a*pi/180),-12.85*cos(a*pi/180),.24,0,tau);c.fill()}
  const at=(a:number,draw:()=>void)=>{c.save();c.rotate(a*pi/180);c.translate(0,-12.85);draw();c.restore()}
  c.lineWidth=.17;c.lineJoin='miter'
  // The flash of the Ingenieur and the fish that marks a watertight case.
  at(133,()=>{c.beginPath();c.moveTo(-1.5,-.5);c.lineTo(.3,-.75);c.lineTo(-.3,.35);c.lineTo(1.4,.1);c.stroke()})
  at(236,()=>{c.beginPath();c.moveTo(1.7,-.55);c.quadraticCurveTo(-.2,1.4,-1.7,0);c.quadraticCurveTo(-.2,-1.4,1.7,.55);c.closePath();c.stroke()})
 })
}))
function buildBack(root:T.Object3D){
 put(root,polar([[BACK_R,2.3],[BACK_R,1.75],[19.05,1.6],[14.4,.24]]),turned)
 put(root,polar([[14.4,.24],[14.32,.34],[14.24,.12]]),MAT.darkVoid)
 put(root,polar([[14.24,.12],[11.6,.05]]),polish)
 put(root,polar([[11.6,.05],[11.52,.14],[11.45,0]]),MAT.darkVoid)
 put(root,polar([[11.45,0],[.001,0]]),turned)
 put(root,new T.RingGeometry(11.6,14.25,128).rotateY(pi),backMark(),0,0,.03).castShadow=false
 // Six notches for the key, with a round inner end.
 const notch=new T.Shape()
 notch.moveTo(-1.1,1.35);notch.lineTo(1.1,1.35);notch.lineTo(1.1,-.3);notch.absarc(0,-.3,1.1,0,-pi,true);notch.closePath()
 for(let i=0;i<6;i++){
  const tilt=groupAt(root,0,0,0,i*pi/3-.08),part=groupAt(tilt,0,17,.99)
  part.rotation.x=Math.atan(1.36/4.65)
  put(part,new T.ShapeGeometry(notch,16).rotateY(pi),wall,0,0,-.02)
 }
}

const crownMark=once(()=>engraving(4.4,4.4,c=>{
 c.lineWidth=.07;c.fillStyle=c.strokeStyle='#4a4948'
 for(const s of [-1,1]){c.beginPath();c.moveTo(-1.75,0);c.quadraticCurveTo(0,s*1.75,1.75,0);c.stroke()}
 c.save();c.scale(.46,.46);c.translate(-.06,7.45);c.fill(new Path2D(IWC));c.restore()
 along(c,'PROBUS',-48,48,1.42,'600 .56px Arial')
 c.rotate(pi);along(c,'SCAFUSIA',-54,54,1.42,'600 .5px Arial')
}))
function buildCrown(root:T.Object3D){
 const crown=flutedCrown(root,{x:19.75,z:4.65,radius:2.82,length:3.3,flutes:26,cut:.26,dome:.12,body:polish})
 put(crown,polar([[2.42,3.18],[2.5,3.3],[2.5,3.72],[2.36,3.87],[1.9,3.94],[.001,3.96]]),polish)
 put(crown,new T.CircleGeometry(2.2,48),crownMark(),0,0,3.99).rotation.z=pi/2
}

/* ---------- Dial ---------- */

const DIAL=14.5,WOVEN=13.05
/** The weave: four rows of ribs, and blocks of one long rib and three short ones that swap places. */
const STEP=.608
function weave(rib:(x:number,y:number,w:number,h:number)=>void){
 const size=.32
 for(let row=-22;row<22;row++){
  const y=(row+.5)*STEP,shift=((Math.floor((row+2)/4)%2)+2)%2*4
  for(let k=-4;k<=4;k++){
   const x=(k*8+shift)*STEP
   rib(x-2*STEP-size/2,y-size/2,4*STEP+size,size)
   for(let i=3;i<=5;i++)rib(x+i*STEP-size/2,y-size/2,size,size)
  }
 }
}
/** Level plates under the lines of print. */
function plates(c:CanvasRenderingContext2D){
 const box=(x:number,y:number,w:number,h:number)=>c.fillRect(x,y,w,h)
 c.lineWidth=.42;c.lineJoin='round'
 const letters=new Path2D(IWC)
 c.stroke(letters);c.fill(letters)
 box(-4.08,-6.13,8.2,.87)
 c.beginPath();c.moveTo(-3.32,6.08);c.lineTo(1.1,6.08);c.lineTo(.95,6.32);c.lineTo(2.75,6.32);c.lineTo(3.5,7.85);c.lineTo(-.85,7.85);c.lineTo(-.6,7.62);c.lineTo(-3.32,7.62);c.closePath();c.fill()
}
const dial=once(()=>{
 const inside=(c:CanvasRenderingContext2D)=>{c.beginPath();c.arc(0,0,WOVEN,0,tau);c.clip()}
 return sharedStd({
  roughness:.42,metalness:.25,envMapIntensity:.7,bumpScale:1.1,
  map:dialCanvas(2048,DIAL,c=>{
   c.fillStyle='#0f0f10';c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
   c.lineWidth=.035;c.strokeStyle='#1a1a1b'
   for(let r=WOVEN+.08;r<DIAL;r+=.12){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
   c.save();inside(c)
   c.fillStyle='#090909';c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
   weave((x,y,w,h)=>{
    // Each rib is a small ridge: its upper edge catches light.
    c.fillStyle='#303031';c.fillRect(x,y,w,h)
    c.fillStyle='#6a6a6b';c.fillRect(x,y,w,.05)
   })
   c.fillStyle=c.strokeStyle='#191919';plates(c)
   c.restore()
  }),
  bumpMap:dialCanvas(2048,DIAL,c=>{
   c.fillStyle='#a0a0a0';c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
   c.save();inside(c)
   c.fillStyle='#303030';c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
   weave((x,y,w,h)=>{
    c.fillStyle='#909090';c.fillRect(x-.02,y-.02,w+.04,h+.04)
    c.fillStyle='#d8d8d8';c.fillRect(x+.04,y+.05,w-.08,h-.1)
   })
   c.fillStyle=c.strokeStyle='#e0e0e0';plates(c)
   c.restore()
  })
 })
})
const print=once(()=>{
 const alphaMap=dialCanvas(3072,DIAL,c=>{
  c.fillStyle='#000';c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
  c.fillStyle=c.strokeStyle='#fff'
  for(const path of [IWC,SCHAFF,INGEN])c.fill(new Path2D(path),'evenodd')
  // The upper bar of the flash runs into the second N.
  c.beginPath();c.moveTo(-3.15,6.17);c.lineTo(.82,6.17);c.lineTo(.56,6.56);c.lineTo(.42,6.48);c.lineTo(.6,6.28);c.lineTo(-3.15,6.28);c.closePath();c.fill()
  c.lineWidth=.09
  for(let i=1;i<60;i++){
   if(i%5===0)continue
   const a=i*pi/30,short=i===29||i===31,from=short?13.55:13.1
   c.beginPath();c.moveTo(from*sin(a),-from*cos(a));c.lineTo(13.92*sin(a),-13.92*cos(a));c.stroke()
  }
  for(const [text,side] of [['SWISS',1],['MADE',-1]] as const){
   c.save();c.rotate(side*6.55*pi/180)
   capitals(c,text,13.27,1.38,.36,.065,Array(text.length-1).fill(.13));c.restore()
  }
 })
 alphaMap.colorSpace=T.NoColorSpace
 return sharedStd({color:0xe9e9ea,transparent:true,roughness:.6,envMapIntensity:.8,polygonOffset:true,polygonOffsetFactor:-2,alphaMap})
})
const DATE_X=10.42
const dateDisc=once(()=>sharedStd({roughness:.65,envMapIntensity:.4,map:calendarTex(512,512,{date:25},(c,roll)=>{
 c.translate(256,256);c.scale(160,160)
 c.fillStyle='#111112';c.fillRect(-2,-2,4,4)
 c.translate(-DATE_X,0);c.fillStyle=c.strokeStyle='#ededee'
 roll('date',[DATE_X-1.6,-1.3,3.2,2.6],(value,posed)=>posed?c.fill(new Path2D(DATE),'evenodd'):figures(c,value,{x:10.36,y:.15,height:1.3,pen:.17,one:.9,two:2.04,gap:.34}))
})}))

/** Slot with round ends, along Y. */
const slot=(w:number,from:number,to:number):Pair[]=>{
 const r=w/2,out:Pair[]=[]
 for(let i=0;i<=12;i++)out.push([r*cos(pi*i/12),to-r+r*sin(pi*i/12)])
 for(let i=0;i<=12;i++)out.push([-r*cos(pi*i/12),from+r-r*sin(pi*i/12)])
 return out
}
/** Outline shifted inward by the bevel that the extrusion adds again. */
const rounded=(x:number,y:number,w:number,h:number,r:number):Pair[]=>[0,1,2,3].flatMap(k=>Array.from({length:7},(_,i):Pair=>{
 const a=(k+i/6)*pi/2,sx=k===0||k===3?1:-1,sy=k<2?1:-1
 return [x+sx*(w/2-r)+r*cos(a),y+sy*(h/2-r)+r*sin(a)]
}))

function buildDial(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z)
 put(p,new T.CircleGeometry(DIAL,128),dial()).castShadow=false
 put(p,new T.CircleGeometry(DIAL,128),print(),0,0,.012).castShadow=false
 const b=.09,h=.42
 const bar=shapeWithHoles([[-.53+b,13.98-b],[-.53+b,10.24+.04],[0,9.7+b*1.4],[.53-b,10.24+.04],[.53-b,13.98-b]].reverse() as Pair[],[slot(.42+2*b,10.6-b,13.72+b).reverse()],h-2*b,b)
 const plot=new T.ExtrudeGeometry(new T.Shape(slot(.46,10.58,13.74).map(([x,y])=>new T.Vector2(x,y))),{depth:h-.1,bevelEnabled:false})
 for(let i=0;i<12;i++){
  if(i===3)continue
  const turn=groupAt(p,0,0,0,-i*pi/6)
  for(const x of i?[0]:[-.685,.685]){put(turn,bar,hand,x,0,b);put(turn,plot,MAT.whiteLume,x,0,0)}
 }
 // A short block stands between the date and the minutes.
 put(p,shapeWithHoles(rounded(0,0,1.5-2*b,1.04-2*b,.05),[rounded(0,0,.86+2*b,.46+2*b,.3).reverse()],h-2*b,b),hand,13.33,-.03,b)
 put(p,new T.ExtrudeGeometry(new T.Shape(rounded(13.33,-.03,.9,.5,.24).map(([x,y])=>new T.Vector2(x,y))),{depth:h-.1,bevelEnabled:false}),MAT.whiteLume)
 put(p,shapeWithHoles(rounded(0,0,3.73-2*b,3.04-2*b,.27),[rounded(0,0,3.14+2*b,2.44+2*b,.12).reverse()],.3-2*b,b),hand,DATE_X,0,b)
 const {uv}=put(p,new T.PlaneGeometry(3.2,2.6),dateDisc(),DATE_X,0,.02).geometry.attributes
 for(let i=0;i<4;i++)uv.setY(i,uv.getY(i)>.5?.906:.094)

 blade(handAt(p,'hour',.75,55.8*pi/180),{half:.75,tip:9.47,lume:.31,neck:.33,boss:1.42})
 blade(handAt(p,'minute',1.15,-47.4*pi/180),{half:.69,tip:13.35,lume:.28,neck:.31,boss:1.3})
 const seconds=handAt(p,'seconds',1.6,-216*pi/180)
 slab(seconds,mirror([[.055,14.02],[.2,.6],[.17,-2.2],[.37,-2.5],[.37,-5.83]]),hand,.02,.08,.02)
 put(seconds,polar([[.82,0],[.82,.16],[.75,.22],[.001,.22]]),satin)
 put(seconds,polar([[.24,.2],[.24,.3],[.2,.33],[.13,.33],[.1,.25],[.001,.25]],0,0,48),polish)
 coin(p,polish,.6,0,1.6)
}
/** A wedge of two slopes and a cut tip around a level strip of lume. */
function blade(parent:T.Object3D,{half:w,tip,lume:l,neck,boss}:{half:number;tip:number;lume:number;neck:number;boss:number}){
 const start=2.16,shoulder=tip-.6,low=.07,high=.23
 const right:Pair[]=[[w,start],[w,shoulder],[0,tip]],inner:Pair[]=[[l,start+.42],[l,shoulder-.35],[0,tip-.75]]
 const at=([x,y]:Pair,z:number,s:number):Point=>[s*x,y,z],faces:Point[][]=[]
 for(const s of [-1,1]){
  const face=(points:Point[])=>faces.push(s>0?points:[...points].reverse())
  for(let i=0;i<2;i++){
   face([at(right[i],low,s),at(right[i+1],low,s),at(inner[i+1],high,s),at(inner[i],high,s)])
   face([at(right[i],0,s),at(right[i+1],0,s),at(right[i+1],low,s),at(right[i],low,s)])
  }
  face([at([0,start],low,s),at(right[0],low,s),at(inner[0],high,s),at([0,start+.42],high,s)])
  face([at([0,start],0,s),at(right[0],0,s),at(right[0],low,s),at([0,start],low,s)])
 }
 facets(parent,faces,hand)
 slab(parent,mirror(inner.map(([x,y]):Pair=>[x-.004,y])),MAT.whiteLume,high-.05,.045,.003)
 slab(parent,mirror([[neck,.6],[neck,start+.05]]),hand,.02,.1,.02)
 put(parent,polar([[boss,-.02],[boss,.17],[boss-.09,.25],[.001,.25]]),hand)
}

/* ---------- Bracelet ---------- */

const THICK=3.1,PITCH=7.5,WIDE=24.3,NARROW=17.7,GAP=.12,TILE=5.2,RIM=.42
/** Width by distance from the case, read at every joint. It is level from the fourth link on. */
const width=traced([[0,WIDE],[7.3,22.7],[14.8,20.95],[22.3,19.35],[29.8,NARROW],[31,NARROW],[80,NARROW],[200,NARROW]])
const tile=traced([[0,6.86],[7.3,6.42],[14.8,5.94],[22.3,5.4],[29.8,4.85],[31,4.85],[80,4.85],[200,4.85]])
const ARCH=.42,LIFT=.42
const shape={thick:THICK,arch:ARCH,roll:.75}
/** Part of the middle of a link between two tiles. Its top lies in the same arch as the sides. */
function bridge(length:number,from:number,to:number):Vertex[]{
 const h=length/2,top=(y:number)=>THICK/2-ARCH*(y/h)**2,out:Vertex[]=[]
 const t=(y:number)=>y/length+.5
 out.push({y:from,z:top(from)-.1,t:t(from),occlusion:.5})
 for(let i=0;i<=8;i++){const y=lerp(from+.08,to-.08,i/8);out.push({y,z:top(y),t:t(y)})}
 out.push({y:to,z:top(to)-.1,t:t(to),occlusion:.5},{y:to,z:-THICK/2,t:t(to),occlusion:.7},{y:from,z:-THICK/2,t:t(from),occlusion:.7})
 return out
}
/** H-shaped link. The polished rim of each flank is a narrow bar of its own beside the brushed face. */
function link(links:Links,frame:Frame,length:number,s:number,[from,to]:[number,number]|[null,null]){
 const ends=(f:(y:number)=>number):[number,number]=>[f(s),f(s+length)],[w0,w1]=ends(width).map(v=>v/2),[t0,t1]=ends(tile).map(v=>v+GAP)
 const profile=linkProfile(length-GAP,shape)
 // Where two bars overlap, one lies a hair lower, so they never fight for the same pixel.
 const under={...frame,origin:frame.origin.clone().addScaledVector(frame.up,-.006)}
 for(const side of [-1,1]){
  const span=(a:number,b:number,c:number,d:number)=>side>0?{left:[a,b] as [number,number],right:[c,d] as [number,number]}:{left:[-c,-d] as [number,number],right:[-a,-b] as [number,number]}
  links.bar(under,profile,{...span(w0-2.2,w1-2.2,w0,w1),face:satin,edge:polish,side:satin,bevel:RIM})
  links.bar(frame,profile,{...span(t0,t1,w0-RIM,w1-RIM),face:satin,side:satin,bevel:.012})
 }
 if(from!==null)links.bar(under,bridge(length-GAP,from,to),{left:[-t0-.6,-t1-.6],right:[t0+.6,t1+.6],face:satin,bevel:.01,open:[false,false]})
}
/** Raised brushed link over a joint, with polished flanks. */
function middle(links:Links,frame:Frame,half:number,length:number){
 const lifted={...frame,origin:frame.origin.clone().addScaledVector(frame.up,LIFT/2)}
 links.bar(lifted,linkProfile(length,{thick:THICK+LIFT,arch:.32,roll:.34}),{left:[-half,-half],right:[half,half],face:satin,edge:polish,side:satin,bevel:.44})
 // The knuckle inside the joint keeps skin from showing through it.
 const reach=length/2+.45,low=-THICK/2+.35
 links.bar(frame,[[-reach,low],[-reach,.2],[reach,.2],[reach,low]].map(([y,z])=>({y,z})),{left:[-half-.1,-half-.1],right:[half+.1,half+.1],face:MAT.darkVoid,bevel:.02})
}

const name=once(()=>engraving(8,3.4,c=>{
 for(const [d,color] of [[.05,'#f4f4f2'],[0,'#6d6d6c']] as const){
  c.save();c.scale(1.72,1.72);c.translate(-.06+d,7.45+d);c.fillStyle=color;c.fill(new Path2D(IWC));c.restore()
 }
}))
const HALF=5.8,TONGUE=1.95
/** A butterfly clasp under two short links. The 6 o'clock one reaches into the other with a tongue that carries the name. */
const butterfly:ClaspStyle={half:HALF,build(space:ClaspSpace){
 const spot=(s:number)=>{const {y,z}=space.surface(s,-THICK/2);return new T.Vector3(0,y,z)}
 const frame=(from:number,to:number):Frame=>{
  const a=spot(from),b=spot(to),along=b.clone().sub(a).normalize()
  return {origin:a.lerp(b,.5),along,up:new T.Vector3(0,-along.z,along.y)}
 }
 const far=100,open=HALF-TILE/2-GAP
 const half=(piece:Piece,from:number,to:number,[a,b]:[number,number])=>{
  const f=frame(from,to),mid=(from+to)/2
  link(piece.links,f,HALF,far,[a-mid,b-mid])
  middle(piece.links,frame(from<0?from-2:to-2,from<0?from+2:to+2),tile(far),TILE)
 }
 const last=space.piece('clasp-link',12)
 half(last,-HALF,0,[-open,-TONGUE-GAP])
 last.done()
 const lock=space.piece('clasp-lock',6)
 half(lock,0,HALF,[.3,open])
 const w=tile(far)
 lock.tile({x:[-w,w],s:[-TONGUE,.9],top:-.06,low:-1.4,face:satin,edge:satin,bevel:.05})
 // A dark floor under the seam between the halves.
 lock.tile({x:[.6-space.width/2,space.width/2-.6],s:[-.5,.5],top:-1.3,low:-2.4,face:MAT.darkVoid,bevel:.02})
 lock.decal(name(),7.9,7.9*3.4/8,-.05,-.05)
 lock.done()
 base(space,space.low+1.05,space.width/2+.1,[1.9,8.7,1.7],satin)
 fold(space,[-1,0],[-16,-.4],[16,-.4],[1,0])
}}

// A long flat link cuts the corner of a small wrist, so the curve keeps a little more room.
function bracelet(root:T.Object3D,a:number,b:number){
 const path=new BandPath(integratedCurve(a,b,END+.25,5.75,THICK+.18,.72))
 let s=0
 buildPlates(root,{
  path,thick:THICK,pitch:PITCH,width:WIDE,claspWidth:NARROW,clasp:butterfly,
  plate(links,frame,{length}){
   const reach=(length-GAP)/2-TILE/2-GAP/2
   link(links,frame,length,s,[-reach,reach])
   const at=max(s,.45),here=path.frame(max(0,at-2),at+2),top=path.above(at,-THICK/2)
   here.origin.set(0,top.y,top.z);here.station=s
   middle(links,here,tile(s),s?TILE:4.7)
   // Pins show in the flanks.
   for(const side of [-1,1])for(const end of [-1,1]){
    const x=side*(width(s+length*(.5+end*.3))/2),disc=(r:number,out:number)=>new T.CylinderGeometry(r,r,.02,24).rotateZ(pi/2).translate(x+side*out,end*length*.3,-.05)
    links.part(frame,disc(.66,0),MAT.darkVoid);links.part(frame,disc(.6,.012),satin)
   }
   s+=length
  }
 })
}

export function ingenieur(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildBezel(root)
 buildBack(root)
 buildCrown(root)
 buildDial(root)
 fitBand(root,a,b,bracelet)
 return root
}

export const models:Models={
 'iwc-ingenieur-40':ingenieur
}
