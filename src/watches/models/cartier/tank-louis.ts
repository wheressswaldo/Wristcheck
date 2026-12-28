import * as T from 'three'
import {cartierDial} from '../../brands/cartier.ts'
import type {CartierDial} from '../../brands/cartier.ts'
import {engraving} from '../../clasp.ts'
import {box,grid,groupAt,handAt,polar,put,slab} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {metal} from '../../metal.ts'
import {MAT,canvasTex,needsPaint,seeded,sharedStd} from '../../materials.ts'
import {layPattern,preparePattern} from '../../patterns.ts'
import {BACK,NAME,NUMERALS,SWISS} from '../../print/tank-louis-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models,Prepare} from '../../index.ts'

const {PI:pi,abs,sign,sin,cos,min,max}=Math

// Tank Louis Cartier large, WGTA0011. The plan is measured on the maker's straight photos of the front
// (53.8 px/mm) and the back (24.8 px/mm), the heights on the crown side (29.7 px/mm). All in mm.
const LENGTH=33.7,WIDTH=25.5,INNER=9.5,RAIL=WIDTH/2-INNER,CORNER=2.3,END=3
/** The rounded part of a rail, above a thin flat plate. */
const RAIL_LOW=1.6,RAIL_TOP=6.03,PLATE_LOW=1.1
/** Half sizes of the dial opening, the polished rim, the brushed bars and the case back. */
const OPENING:Pair=[8.98,10.66],RIM_Y=11.13,BAR_Y=12.48,BACK_SIZE:Pair=[12,12.9]
const RIM_Z=5.42,DIAL_Z=4.72,GLASS:Pair=[9.36,10.98]
const gold=metal('roseGold','polish'),satin=metal('roseGold','satin')

/* ---------- Dial ---------- */

const RAILWAY:CartierDial={
 lines:[[0,0],[0,0],[0,0],[0,0]],numerals:[[],[],[],[]],serif:0,hair:0,
 railway:{outer:[4.94,6.3],inner:[4.27,5.62],corner:.02,line:.068,five:.5}
}
/** The engraved middle: twelve arches to a ring, a ring every .27 mm. */
const ENGRAVED:Pair=[4.06,5.42],RINGS=.27,ARCH=.23

const ringAt=(x:number,y:number)=>{
 const turn=Math.atan2(x,y)/(pi/6),across=2*(turn-Math.floor(turn))-1
 return Math.hypot(x,y)-ARCH*(1-across*across)
}

let dialFace:T.MeshStandardMaterial|undefined
function getDial(){
 const w=OPENING[0]+.25,h=OPENING[1]+.25,W=1740,H=Math.round(W*h/w),scale=W/2/w
 const relief=canvasTex(W,H,c=>{
  const image=c.createImageData(W,H)
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const x=(i+.5)/scale-w,y=h-(j+.5)/scale
   const inside=abs(x)<ENGRAVED[0]&&abs(y)<ENGRAVED[1]
   const v=inside?150+75*cos(ringAt(x,y)/RINGS*2*pi):200
   image.data.set([v,v,v,255],(j*W+i)*4)
  }
  c.putImageData(image,0,0)
 })
 relief.colorSpace=T.NoColorSpace
 return dialFace??=sharedStd({roughness:.5,metalness:.04,envMapIntensity:.36,bumpMap:relief,bumpScale:.9,map:canvasTex(W,H,c=>{
  c.translate(W/2,H/2);c.scale(scale,scale)
  const ground=c.createRadialGradient(0,0,3,0,0,14)
  ground.addColorStop(0,'#f4f4f3');ground.addColorStop(.6,'#e9e9e8');ground.addColorStop(1,'#d6d6d5')
  c.fillStyle=ground;c.fillRect(-w,-h,2*w,2*h)
  // Fine sunray brushing around the engraved middle.
  const rand=seeded(1917)
  for(let i=0;i<1500;i++){
   const a=rand()*2*pi,from=4+rand()*5,to=from+2+rand()*7
   c.strokeStyle=rand()<.5?`rgba(255,255,255,${.1+.25*rand()})`:`rgba(110,110,112,${.04+.1*rand()})`
   c.lineWidth=.015+.03*rand()
   c.beginPath();c.moveTo(sin(a)*from,cos(a)*from);c.lineTo(sin(a)*to,cos(a)*to);c.stroke()
  }
  c.fillStyle='#f1f1f0';c.fillRect(-RAILWAY.railway.inner[0],-RAILWAY.railway.inner[1],2*RAILWAY.railway.inner[0],2*RAILWAY.railway.inner[1])
  c.save()
  c.beginPath();c.rect(-ENGRAVED[0],-ENGRAVED[1],2*ENGRAVED[0],2*ENGRAVED[1]);c.clip()
  c.strokeStyle='rgba(120,121,124,.42)';c.lineWidth=.095;c.lineJoin='round'
  for(let r=.3;r<7.2;r+=RINGS){
   c.beginPath()
   for(let i=0;i<=360;i++){
    const a=i*pi/180,across=2*(i%30)/30-1,reach=r+ARCH*(1-across*across)
    c.lineTo(sin(a)*reach,-cos(a)*reach)
   }
   c.stroke()
  }
  c.restore()
  cartierDial(c,RAILWAY)
  c.fillStyle='#121317'
  for(const path of [NUMERALS,NAME,SWISS])c.fill(new Path2D(path),'evenodd')
 })})
}

/* ---------- Case ---------- */

const rounded=([x,y]:Pair,r:number)=>{
 const s=new T.Shape()
 s.absarc(x-r,y-r,r,0,pi/2);s.absarc(r-x,y-r,r,pi/2,pi);s.absarc(r-x,r-y,r,pi,1.5*pi);s.absarc(x-r,r-y,r,1.5*pi,2*pi);s.closePath()
 return s
}

/** A slotted screw that faces +Z, its head just below the surface. */
function screw(parent:T.Object3D,r:number,slot:number){
 put(parent,polar([[r+.07,.01],[r+.02,.03],[r,-.02]]),MAT.darkVoid)
 put(parent,polar([[r,-.02],[r-.05,.05],[r-.12,.075],[0,.08]]),gold)
 box(parent,MAT.darkVoid,0,0,.075,2*r-.12,.13,.03,.01).rotation.z=slot
}

function buildRail(root:T.Object3D,sx:number){
 const middle=(RAIL_LOW+RAIL_TOP)/2,height=(RAIL_TOP-RAIL_LOW)/2
 put(root,grid(112,132,(u,v)=>{
  // The ends take a third of the rows each.
  const t=2*v-1,end=max(0,(abs(t)-1/3)*1.5)*pi/2
  const y=sign(t)*((LENGTH/2-END)*min(1,abs(t)*3)+END*sin(end))
  // A curve that starts gently, so that no reflection breaks where the end begins.
  const left=Math.sqrt(max(0,1-sin(end)**2.6))
  const angle=-sx*u*2*pi,cx=cos(angle),cz=sin(angle)
  const across=RAIL-CORNER*(1-left)
  const x=.5+.5*sign(cx)*abs(cx)**.9
  return [sx*(INNER+x*across),y,middle+height*sign(cz)*abs(cz)**.9*left]
 }),gold)
 const s=new T.Shape(),x=WIDTH/2-.2,y=LENGTH/2-.12,r=CORNER-.1
 s.moveTo(INNER+.08,-y);s.lineTo(x-r,-y);s.absarc(x-r,r-y,r,1.5*pi,2*pi);s.absarc(x-r,y-r,r,0,pi/2);s.lineTo(INNER+.08,y);s.closePath()
 const plate=new T.ExtrudeGeometry(s,{depth:.72,bevelSize:.08,bevelThickness:.08,bevelSegments:3,curveSegments:24})
 // Turned about the pinion axis instead of mirrored, since a rail is the same both ways.
 put(root,plate,gold,0,0,PLATE_LOW+.08).rotation.z=sx>0?0:pi
 for(const sy of [-1,1]){
  const seat=groupAt(root,sx*(WIDTH/2-.19),sy*8.75,2.86)
  // The rail curves in a little below its middle.
  seat.rotation.y=sx*(pi/2+.22)
  screw(seat,.7,sx*sy*.75)
 }
}

function buildCase(root:T.Object3D){
 for(const sx of [-1,1])buildRail(root,sx)
 // The polished rim stands between two brushed bars that roll down to the strap.
 const rim=rounded([INNER+.35,RIM_Y-.06],.1)
 rim.holes.push(rounded([OPENING[0]+.06,OPENING[1]+.06],.24))
 put(root,new T.ExtrudeGeometry(rim,{depth:2.4,bevelSize:.06,bevelThickness:.06,bevelSegments:3}),gold,0,0,RIM_Z-2.46)
 const lip=rounded([GLASS[0]+.1,GLASS[1]+.1],.3)
 lip.holes.push(rounded([GLASS[0]-.02,GLASS[1]-.02],.26))
 put(root,new T.ExtrudeGeometry(lip,{depth:.05,bevelSize:.03,bevelThickness:.03,bevelSegments:2}),gold,0,0,RIM_Z)
 for(const sy of [-1,1]){
  put(root,grid(2,40,(u,v)=>{
   const a=(v*1.12-.12)*pi/2,x=(2*u-1)*(INNER+.3)*sy
   return [x,sy*(RIM_Y+.12+(BAR_Y-RIM_Y-.12)*(v<.107?-.1+.1*v/.107:sin(a)**.85)),1.9+3.3*max(0,cos(a))**.8]
  }),satin)
 }
 box(root,satin,0,0,1.6,2*INNER+.5,2*BAR_Y-.06,1.1,.1)

 // The back: a plate whose edges slope to a raised middle, with eight screws through the slope.
 const [bx,by]=BACK_SIZE,slope=3,low=.52
 put(root,new T.ExtrudeGeometry(rounded([bx-.06,by-.06],.55),{depth:.5,bevelSize:.06,bevelThickness:.06,bevelSegments:3}),gold,0,0,low+.02)
 const back=groupAt(root,0,0,low);back.rotation.y=pi
 // Seen from the wrist, Z grows toward it.
 const rise=(x:number,y:number)=>low*T.MathUtils.smoothstep(min(bx-abs(x),by-abs(y)),-.9,slope)-.03
 put(back,grid(96,104,(u,v)=>{
  // The corners are round.
  const y=(2*v-1)*(by-.1),d=max(0,abs(y)-by+.6),x=(2*u-1)*(bx-.6+Math.sqrt(max(0,.25-d*d)))
  return [x,y,rise(x,y)+.03]
 }),satin)
 for(const x of [-10.95,10.95])for(const [i,y] of [11.78,4.64,-4.64,-11.78].entries()){
  const seat=groupAt(back,x,y,rise(x,y)+.045)
  screw(seat,.7,[-1.35,.6,.25,.75][i]*sign(x))
 }
 put(back,new T.PlaneGeometry(12.6,17.8),engraved(),0,0,low+.012)
}
let engravedMat:T.Material|undefined
const engraved=()=>engravedMat??=engraving(12.6,17.8,c=>{c.fillStyle='rgba(120,72,48,.85)';c.fill(new Path2D(BACK),'evenodd')
 // The maker's photo has a placeholder for the serial number.
 c.strokeStyle=c.fillStyle;c.lineWidth=.07
 for(let i=0;i<8;i++){
  const x=-4.25+i*1.19,y=4.78
  c.beginPath()
  if(i<6)c.ellipse(x,y,.46,.44,0,0,2*pi)
  else{c.moveTo(x-.45,y-.45);c.lineTo(x+.45,y+.45);c.moveTo(x+.45,y-.45);c.lineTo(x-.45,y+.45)}
  c.stroke()
 }
})

function buildCrown(root:T.Object3D){
 const crown=groupAt(root,WIDTH/2,0,2.66)
 crown.rotation.y=pi/2
 // Sixteen small beads against the case, sixteen long ones, then a cone that holds the sapphire.
 put(crown,polar([[1.6,-.62],[2,-.6],[2.16,-.48],[2.18,-.35],[2.12,-.2],[1.95,-.1],[1.6,-.08]],16,.22,undefined,.55),gold)
 put(crown,polar([[1.7,-.3],[1.72,.12]]),gold)
 put(crown,polar([[1.65,.08],[2,.1],[2.14,.18],[2.21,.34],[2.21,.84],[2.14,1],[2,1.08],[1.6,1.1]],16,.24,undefined,.5),gold)
 put(crown,polar([[1.74,1.05],[1.7,1.12],[1.36,2.38],[1.31,2.42],[1.26,2.4],[1.26,2.2]]),gold)
 put(crown,polar([[0,4.3],[.14,4.28],[.34,4.17],[.6,3.92],[.84,3.55],[1.04,3.12],[1.19,2.68],[1.27,2.3]]),MAT.blueCabochon)
}

/* ---------- Strap ---------- */

const LEATHER=['alligator',768,1536] as const
let strapMat:T.MeshStandardMaterial|undefined,liningMat:T.Material|undefined
/** Half-matt dark brown alligator, sewn in the same colour. */
function strapFinish(){
 const paint=(relief:boolean)=>canvasTex(768,1536,c=>{
  layPattern(c,LEATHER,true)
  if(!relief){c.globalCompositeOperation='multiply';c.fillStyle='#5d493f';c.fillRect(0,0,768,1536);c.globalCompositeOperation='source-over';c.fillStyle='rgba(62,47,40,.55)';c.fillRect(0,0,768,1536)}
  for(const x of [62,706])for(let y=0;y<1536;y+=96){
   c.fillStyle=relief?'rgba(0,0,0,.45)':'rgba(16,10,7,.6)';c.fillRect(x-7,y,14,96)
   c.fillStyle=relief?'#d0d0d0':'#4a3a32';c.beginPath();c.roundRect(x-5,y+12,10,72,5);c.fill()
  }
 })
 const map=paint(false),bumpMap=paint(true)
 bumpMap.colorSpace=T.NoColorSpace
 for(const t of [map,bumpMap]){t.wrapT=T.RepeatWrapping;t.repeat.set(1,1.65)}
 return sharedStd({map,bumpMap,bumpScale:1.5,roughness:.5,envMapIntensity:.5,side:T.DoubleSide})
}
/** Grey calf on the inside. */
function liningFinish(){
 const map=canvasTex(512,320,c=>{
  c.fillStyle='#9b9188';c.fillRect(0,0,512,320)
  for(const x of [30,482]){
   c.fillStyle='#6f665e';c.fillRect(x-5,0,10,320);c.fillStyle='#bdb5ac'
   for(let y=0;y<320;y+=64){c.beginPath();c.roundRect(x-5,y+8,10,46,5);c.fill()}
  }
 })
 map.wrapT=T.RepeatWrapping
 return sharedStd({map,roughness:.75,envMapIntensity:.4,side:T.DoubleSide})
}

export function tankLouis(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 const p=groupAt(root,0,0,DIAL_Z)
 put(p,new T.PlaneGeometry(2*OPENING[0]+.5,2*OPENING[1]+.5),getDial()).receiveShadow=true

 // Blued sword hands, set at 10:08 as in the photo.
 for(const [name,z,angle,reach,wide,half,neck,hub] of [['hour',.3,56.2,5.11,4.5,.36,.24,.89],['minute',.52,-47.2,7.39,6.72,.3,.19,.76]] as const){
  const hand=handAt(p,name,z,angle*pi/180)
  slab(hand,([[-neck,0],[-half,wide],[0,reach],[half,wide],[neck,0]] as Pair[]).map(([x,y]):Pair=>[x-sign(x)*.02,y]),MAT.bluedHand,0,.08,.02)
  put(hand,polar([[hub,0],[hub,.1],[hub-.05,.13],[0,.13]]),MAT.bluedHand)
 }
 put(p,polar([[.25,.6],[.25,.72],[.2,.76],[0,.78]]),MAT.steel)

 // The crystal stands above the rim and is slightly domed.
 const [gx,gy]=GLASS,edge=1.52,dome=.26
 const top=(x:number,y:number)=>edge+dome*(1-(x/gx)**2)*(1-(y/gy)**2)
 put(p,grid(24,24,(u,v)=>{const x=(2*u-1)*(gx-.06),y=(2*v-1)*(gy-.06);return [x,y,top(x,y)]}),MAT.crystal).renderOrder=1
 const outline=rounded([gx,gy],.28).getPoints(10)
 put(p,grid(outline.length-1,2,(u,v)=>{
  const q=outline[Math.round(u*(outline.length-1))],k=v===1?.994:1
  return [q.x*k,q.y*k,[RIM_Z-DIAL_Z,edge-.06,edge][Math.round(v*2)]]
 }),MAT.crystal).renderOrder=1

 buildCrown(root)
 const thick=2.8,material=strapMat??=strapFinish(),lining=liningMat??=liningFinish()
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,BAR_Y+.35+thick/2,3.55,1.5)),width:18.9,buckleWidth:16,thick,padding:.55,rolled:true,material,lining,
  // The far bar of Cartier's ardillon buckle swells into an arrowhead.
  buckle:{metal:gold,bow:x=>1.5*max(0,1-x*2.8)**1.3+2.5*max(0,1-x**4)**.5,bar:1.6,depth:1.7}
 }))
 return root
}

export const models:Models={
 'cartier-tank-louis-large':tankLouis
}
export const prepare:Prepare=()=>needsPaint(strapMat?.map)?preparePattern(LEATHER):undefined
