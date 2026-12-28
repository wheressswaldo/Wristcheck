import * as T from 'three'
import {calendarTex,figures} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {coin,facing,flutedCrown,grid,groupAt,handAt,polar,put,slab,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,seeded,sharedStd} from '../../materials.ts'
import {DATE,INDIGLO,NUMERALS,TIMEX,WR} from '../../print/easy-reader-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'

const {PI:pi,sqrt}=Math
const {steel,steelSatin}=MAT

// Timex Easy Reader T2H281. The plan is measured on a 2000 px front photo at 32.27 px/mm, the heights on
// Timex's photo of the crown side, which is taken from about 5.5 degrees below. Millimetres.

const DIAL=14.6,DIAL_Z=5.9
const WINDOW={x:9.02,y:-.07,w:2.48,h:1.78}
const INK='#161616'

/* ---------- Case ---------- */

const edge=traced([[11.6,13.05],[12,12.92],[14,12.45],[16,11.97],[18,11.43],[19,11.12],[19.6,10.8],[20,10.4],[20.3,9.8]])
const lugTop=traced([[0,4.6],[11.9,4.5],[14,4.02],[16.4,3.2],[18.5,2.2],[20.3,1.2]])
/** The lugs reach about 2 mm below the back. */
const lugFloor=traced([[0,1.25],[11.9,1.2],[13.5,.7],[16,-.45],[18.3,-1.85],[19.2,-2.1],[20.3,-2.1]])

function buildCase(root:T.Object3D){
 // A straight flank under a domed bezel, with a sharp edge between them.
 put(root,polar([[17.5,6.2],[17.5,1.15],[17.42,1.05]]),steel)
 const bezel=put(root,polar([[15.05,6.7],[15.06,7.32],[15.14,7.44],[15.35,7.5],[15.7,7.48],[16.1,7.37],[16.5,7.18],[16.9,6.9],[17.2,6.6],[17.4,6.33],[17.5,6.2]]),steel)
 bezel.geometry.setAttribute('outward',bezel.geometry.attributes.normal.clone())
 buildLugs(root,{
  inner:9.05,length:20.3,clip:16.9,tip:.5,rake:0,bevel:.22,fall:.25,belly:.05,
  edge:y=>y<11.6?sqrt(17.45**2-y*y):edge(y),top:lugTop,bottom:lugFloor,face:steel,flank:steel
 })
 for(const sy of [-1,1])put(root,new T.CylinderGeometry(.5,.5,18.3,20).rotateZ(pi/2),steel,0,sy*BAR.y,BAR.z)
 flutedCrown(root,{x:17.45,z:3.2,radius:1.88,length:1.08,neck:1.5,neckLen:.12,flutes:10,cut:.1,dome:.14,body:steel,cap:steel})
}

const backMark=()=>engraving(30,30,c=>{
 c.fillStyle='rgba(84,84,84,.75)';c.textAlign='center';c.textBaseline='middle'
 c.save();c.translate(0,-6.1);c.scale(2.05,2.05);c.translate(-.02,5.52);c.fill(new Path2D(TIMEX),'evenodd');c.restore()
 for(const [text,y,w,h] of [['CR 2016 CELL',.75,9,1.5],['WR 30 M',3.8,5.9,1.5],['STAINLESS STEEL BACK',5.45,16.2,1.5],['www.timex.com',7.1,9.5,1.5]] as const){
  c.font=`${h}px Arial,Helvetica,sans-serif`
  c.save();c.translate(0,y);c.scale(w/c.measureText(text).width,1);c.fillText(text,0,0);c.restore()
 }
},0xe2e0df)

let backMat:T.Material|undefined
function buildBack(root:T.Object3D){
 put(root,polar([[.01,0],[15.85,0]]),steelSatin)
 put(root,polar([[15.85,0],[16.75,.5],[16.95,.72],[16.95,.85],[17.2,.95],[17.42,1.05]]),steel)
 put(root,new T.CircleGeometry(14.9,96),backMat??=backMark(),0,0,-.012).rotation.y=pi
}

/* ---------- Dial ---------- */

let faces:{dial:T.Material;date:T.Material;wall:T.Material;rim:T.Material;ink:T.Material}|undefined
function finishes(){
 const map=dialCanvas(2048,DIAL,c=>{
  c.fillStyle='#fbfbfa';c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
  c.fillStyle=c.strokeStyle=INK
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*tau/60)
   if(i%5)c.fillRect(-.05,-13.8,.1,.34)
   else c.fillRect(-.1,-13.88,.2,.48)
   c.restore()
  }
  for(const path of [NUMERALS,TIMEX,INDIGLO,WR])c.fill(new Path2D(path),'evenodd')
  c.lineWidth=.165;c.strokeRect(7.46,-1.095,3.04,2.33)
  c.clearRect(WINDOW.x-WINDOW.w/2,-WINDOW.y-WINDOW.h/2,WINDOW.w,WINDOW.h)
 })
 const date=calendarTex(512,384,{date:14},(c,roll)=>{
  c.fillStyle='#f4f4f2';c.fillRect(0,0,512,384)
  c.translate(256,192);c.scale(512/2.7,512/2.7);c.translate(-WINDOW.x,WINDOW.y)
  c.fillStyle=c.strokeStyle=INK
  roll('date',[WINDOW.x-1.35,-WINDOW.y-1.0125,2.7,2.025],(value,posed)=>posed?c.fill(new Path2D(DATE),'evenodd'):figures(c,value,{x:9.04,y:.095,height:1.34,pen:.17,one:1.15,two:2.1}))
 })
 return {
  dial:sharedStd({map,alphaTest:.5,roughness:.75,metalness:0,envMapIntensity:.3}),
  date:sharedStd({map:date,roughness:.75,envMapIntensity:.3}),
  wall:sharedStd({color:0xf2f2f0,roughness:.75,envMapIntensity:.3,side:T.DoubleSide}),
  rim:sharedStd({color:0xc4c4c0,roughness:.38,metalness:.25,envMapIntensity:.6,side:T.DoubleSide}),
  ink:sharedStd({color:0x141415,roughness:.5,metalness:0,envMapIntensity:.25})
 }
}

function buildDial(root:T.Object3D){
 const {dial,date,wall,rim}=faces??=finishes(),g=groupAt(root,0,0,DIAL_Z)
 put(g,new T.CircleGeometry(DIAL,128),dial).castShadow=false
 // A pale ring with two fine steps holds the crystal.
 put(g,polar([[14.3,.02],[14.34,.3],[14.6,.36],[14.64,.8],[14.88,.86],[15.06,1.4]]),rim).castShadow=false
 const {x,y,w,h}=WINDOW,deep=.38
 for(const [a,b] of [[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]]])
  put(g,facing(grid(1,1,(u,v)=>[x+(a[0]+(b[0]-a[0])*u)*w/2,y+(a[1]+(b[1]-a[1])*u)*h/2,-v*deep]),[-(a[0]+b[0]),-(a[1]+b[1]),0]),wall).castShadow=false
 put(g,new T.PlaneGeometry(2.7,2.025),date,x,y,-deep+.02)
}

const baton=(w:number,from:number,to:number):Pair[]=>[[-w/2,from],[w/2,from],[w/2,to],[-w/2,to]]

/** Flat black batons with long square tails, and a thin steel seconds hand. */
function buildHands(root:T.Object3D){
 const {ink}=faces!
 for(const [name,angle,length,z] of [['hour',53.2,7.95,.42],['minute',-53.1,11.92,.72]] as const){
  const hand=handAt(root,name,DIAL_Z+z,angle*pi/180)
  slab(hand,baton(.75,-3.92,length),ink,0,.12,.02)
  coin(hand,ink,.97,0,.14)
 }
 const seconds=handAt(root,'seconds',DIAL_Z+1,-215.5*pi/180)
 slab(seconds,[[-.08,0],[.08,0],[.05,11.85],[-.05,11.85]],MAT.steelHand,0,.06,.01)
 slab(seconds,baton(.58,-3.88,0),MAT.steelHand,0,.06,.01)
 coin(seconds,MAT.steelHand,.62,-.02,.12)
 coin(root,MAT.darkVoid,.2,DIAL_Z+1.1,.012)
 coin(root,steel,.1,DIAL_Z+1.1,.03)
}

/* ---------- Strap ---------- */

const BAR={y:17.6,z:.2}
/** Smooth black leather with a fine grain and black thread 1.4 mm from the edge. The tile is 17.7 by 24 mm. */
function leatherFinish(stitched:boolean){
 const size=512,bump=canvasTex(size,size,c=>{
  const rand=seeded(281)
  c.fillStyle='#a0a0a0';c.fillRect(0,0,size,size)
  // Fine pores and short creases, wrapped at the edges so the tile has no seam.
  for(let i=0;i<5200;i++){
   const x=rand()*size,y=rand()*size,v=Math.round(118+rand()*84),r=1.2+rand()*2.6,turn=rand()*pi
   c.fillStyle=`rgba(${v},${v},${v},.55)`
   for(const oy of [0,y<8?size:y>size-8?-size:0]){c.beginPath();c.ellipse(x,y+oy,r,r*.55,turn,0,tau);c.fill()}
  }
  if(stitched)for(const x of [41,471]){
   c.fillStyle='rgba(40,40,40,.8)';c.fillRect(x-6,0,12,size)
   for(let y=0;y<size;y+=64){c.fillStyle='#ececec';c.beginPath();c.roundRect(x-5,y+8,10,46,5);c.fill()}
  }
 })
 bump.wrapS=bump.wrapT=T.RepeatWrapping
 bump.repeat.set(1,3.5)
 bump.colorSpace=T.NoColorSpace
 return sharedStd({color:0x131313,bumpMap:bump,bumpScale:.8,roughness:.46,metalness:0,envMapIntensity:.6})
}
/** Pale tan lining. Black leather folds under it for the first 15 mm. The tile is 96 mm long. */
function liningFinish(){
 const map=canvasTex(256,1536,c=>{
  c.fillStyle='#a8946f';c.fillRect(0,0,256,1536)
  c.fillStyle='#191919';c.fillRect(0,1536-15*16,256,15*16)
  c.fillStyle='#8d7a56'
  for(const x of [16,240])for(let y=0;y<1536;y+=40)c.fillRect(x-1.5,y+6,3,28)
 })
 map.wrapT=T.ClampToEdgeWrapping
 map.repeat.set(1,12/96)
 return sharedStd({map,roughness:.75,envMapIntensity:.35,side:T.DoubleSide})
}
/** An open frame of rounded wire: a straight far bar, wide corners and arms without a bar behind the hinge. */
const frame={reach:9.4,shape(inner:number){
 const out=inner+1.3,near=-6.4,far=10,r=5,bar=1.4,s=new T.Shape()
 s.moveTo(-out,near);s.lineTo(-out,far-r);s.absarc(-out+r,far-r,r,pi,pi/2,true)
 s.lineTo(out-r,far);s.absarc(out-r,far-r,r,pi/2,0,true);s.lineTo(out,near)
 s.lineTo(inner,near);s.lineTo(inner,far-r);s.absarc(inner-r+bar,far-r,r-bar,0,pi/2,false)
 s.lineTo(-inner+r-bar,far-bar);s.absarc(-inner+r-bar,far-r,r-bar,pi/2,pi,false);s.lineTo(-inner,near)
 s.closePath()
 return s
}}

let leathers:{strap:T.Material;loop:T.Material;lining:T.Material}|undefined
export function easyReader(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildBack(root)
 buildDial(root)
 buildHands(root)
 // Flat mineral crystal, a little proud of the bezel.
 put(root,polar([[15.06,7.3],[15.02,7.7],[14.85,7.88],[14.5,7.95],[9,7.99],[.001,8]]),MAT.crystal).renderOrder=1
 const {strap,loop,lining}=leathers??={strap:leatherFinish(true),loop:sharedStd({color:0x131313,roughness:.52,metalness:0,envMapIntensity:.6}),lining:liningFinish()}
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,BAR.y,BAR.z,1.4)),width:17.7,buckleWidth:16,thick:2.5,padding:.9,rolled:true,
  material:strap,lining,
  holes:{pitch:7,before:4,after:1,from:-1,shape:()=>new T.CircleGeometry(.95,24)},
  keepers:[{at:16,length:6.6},{at:25,length:6.6}],
  buckle:{metal:steel,bow:()=>0,bar:1.6,depth:1.7,frame,loop}
 }))
 return root
}

export const models:Models={
 'timex-easy-reader':easyReader
}
