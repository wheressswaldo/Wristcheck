import * as T from 'three'
import {buildLugs,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {coin,flutedCrown,groupAt,handAt,polar,put,slab,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {metal} from '../../metal.ts'
import {MAT,canvasTex,dialCanvas,seeded,sharedStd} from '../../materials.ts'
import {DW,NAME} from '../../print/dw-classic-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'

const {PI:pi,sqrt}=Math

// Daniel Wellington Classic Sheffield 40 mm, DW00100007. The plan is measured on the maker's 2000 px front
// photo and the heights on a dealer's photo of the crown side. Millimetres.

const DIAL=18.5,DIAL_Z=4.2
const gold=metal('roseGold','polish')
/** Dial furniture is flat on top. A mirror there reads brown or white, so it keeps some colour of its own. */
const dialGold=sharedStd({color:0xdfae8a,roughness:.34,metalness:.55,envMapIntensity:.9})
const BAR={y:20,z:1.6}

/* ---------- Case ---------- */

const lugTop=traced([[0,4.1],[15.5,4.05],[17.5,3.85],[19.5,3.1],[21,2.3],[22.2,1.6],[22.74,1.15]])
const lugFloor=traced([[0,1.3],[15.5,1.3],[18,1.05],[20,.3],[21.5,-.35],[22.74,-.55]])
const edge=traced([[14,14.26],[15,13.2],[16,11.92],[17,11.35],[18,11.11],[20,11.08],[22,11],[22.74,10.67]])

function buildCase(root:T.Object3D){
 // A plain round flank and a thin rounded bezel.
 put(root,polar([[19.98,4.12],[20,3.82],[20,2.1],[19.82,1.5],[19.4,1.12],[18.8,.92],[18.2,.85]]),gold)
 // A lip round the crystal, one broad flat chamfer and a short upright edge.
 put(root,polar([[18.62,4.7],[18.66,5.34],[18.78,5.46],[19.02,5.46]]),gold)
 put(root,polar([[19.02,5.46],[19.98,4.58]]),gold)
 put(root,polar([[19.98,4.58],[20,4.45],[19.98,4.12]]),gold)
 buildLugs(root,{
  inner:9.98,length:22.74,clip:19.2,tip:.55,rake:0,bevel:.2,fall:.2,belly:0,
  edge:y=>y<14?sqrt(19.98**2-y*y):edge(y),top:lugTop,bottom:lugFloor,face:gold,flank:gold
 })
 // The holes of the spring bars show on the outside of the lugs.
 for(const sx of [-1,1])for(const sy of [-1,1]){
  put(root,new T.CylinderGeometry(.5,.5,.06,20).rotateZ(pi/2),MAT.darkVoid,sx*11.05,sy*BAR.y,BAR.z)
  put(root,new T.CylinderGeometry(.45,.45,20,16).rotateZ(pi/2),MAT.steel,0,sy*BAR.y,BAR.z)
  put(root,new T.CylinderGeometry(.24,.24,.1,16).rotateZ(pi/2),MAT.steel,sx*11.07,sy*BAR.y,BAR.z)
 }
 // A small onion crown with fine flutes.
 flutedCrown(root,{x:19.95,z:2.65,radius:1.42,length:1,neck:1.2,neckLen:0,flutes:30,cut:.06,dome:0,body:gold,cap:gold})
 const cap=put(root,new T.SphereGeometry(1.32,48,16,0,tau,0,pi/2).rotateZ(-pi/2),gold,20.93,0,2.65)
 cap.scale.x=.8
}

/* ---------- Back ---------- */

const backMark=()=>engraving(29.6,29.6,c=>{
 const ink='rgba(62,60,58,.95)'
 c.fillStyle=c.strokeStyle=ink;c.textAlign='center';c.textBaseline='middle'
 c.lineWidth=.08;c.beginPath();c.arc(0,0,10.6,0,tau);c.stroke()
 // One line of text runs all round.
 const text='Classic B40R5  •  Timepiece by DW  •  All stainless steel  •  Japan movement  •  Water resistant 3ATM  •  '
 c.font='600 1.45px "Times New Roman",Liberation Serif,serif'
 const widths=[...text].map(ch=>c.measureText(ch).width),total=widths.reduce((a,b)=>a+b,0)
 let run=0
 for(const [i,ch] of [...text].entries()){
  c.save();c.rotate((run+widths[i]/2)/total*tau-2.2);c.translate(0,-12.4);c.fillText(ch,0,0);c.restore()
  run+=widths[i]
 }
 for(const [path,y,size,from] of [[DW,-3.6,2.2,-8.04],[NAME,1.2,2,-5.81]] as const){
  c.save();c.translate(0,y);c.scale(size,size);c.translate(-.08,-from);c.fill(new Path2D(path),'evenodd');c.restore()
 }
 c.font='1.05px Arial,Helvetica,sans-serif';c.fillText('— SERIAL NUMBER —',0,4.6)
 c.font='1.3px Arial,Helvetica,sans-serif';c.fillText('0103026 2011'.replace(' ',''),0,6.4)
},0xeeedeb)

let backMat:T.Material|undefined,backSteel:T.Material|undefined
function buildBack(root:T.Object3D){
 // A steel back in a mirror edge, inside a broad gold rim.
 put(root,polar([[14.6,0],[.01,0]]),backSteel??=sharedStd({color:0xd9d8d5,roughness:.55,metalness:.45,envMapIntensity:1.3}))
 put(root,polar([[14.6,0],[15.5,.05],[16.1,.2]]),MAT.steel)
 put(root,polar([[16.1,.2],[16.4,.25],[17.9,.62],[18.2,.85]]),gold)
 put(root,new T.CircleGeometry(14.6,96),backMat??=backMark(),0,0,-.012).rotation.y=pi
}

/* ---------- Dial ---------- */

let faces:{dial:T.Material;rim:T.Material}|undefined
function finishes(){
 const map=dialCanvas(2048,DIAL,c=>{
  c.fillStyle='#f7f5f3';c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
  c.fillStyle='#141212'
  for(let i=0;i<60;i++)if(i%5){
   c.save();c.rotate(i*tau/60);c.fillRect(-.055,-18.2,.11,1.35);c.restore()
  }
  for(const path of [DW,NAME])c.fill(new Path2D(path),'evenodd')
 })
 return {
  dial:sharedStd({map,roughness:.75,metalness:0,envMapIntensity:.32}),
  rim:sharedStd({color:0xeeece8,roughness:.45,metalness:.2,envMapIntensity:.6,side:T.DoubleSide})
 }
}

function buildDial(root:T.Object3D){
 const {dial,rim}=faces??=finishes(),g=groupAt(root,0,0,DIAL_Z)
 put(g,new T.CircleGeometry(DIAL,160),dial).castShadow=false
 put(g,polar([[DIAL-.02,0],[18.62,.5],[18.66,1.1]]),rim).castShadow=false
 // Twelve thin applied batons, all alike.
 for(let i=0;i<12;i++){
  const at=groupAt(g,0,0,0,-i*tau/12)
  slab(at,[[-.16,12.65],[.16,12.65],[.16,18],[-.16,18]],dialGold,.03,.2,.09)
 }
}

/** Two slim rose gold hands: a thin neck, then a flat blade with a pointed tip. */
function buildHands(root:T.Object3D){
 for(const [name,angle,length,w,neck,z] of [['hour',55.9,11.05,.66,2.5,.45],['minute',-54.4,16.2,.5,2.3,.72]] as const){
  const hand=handAt(root,name,DIAL_Z+z,angle*pi/180),h=w/2
  const blade:Pair[]=[[-.08,0],[.08,0],[.08,neck],[h,neck],[h*.78,length-.8],[0,length],[-h*.78,length-.8],[-h,neck],[-.08,neck]]
  slab(hand,blade,dialGold,0,.14,.03)
  coin(hand,dialGold,name==='hour'?1.05:.78,-.01,.17)
 }
 coin(root,dialGold,.55,DIAL_Z+1,.1)
 coin(root,MAT.steelSatin,.33,DIAL_Z+1.08,.06)
}

/* ---------- Strap ---------- */

/** A broad domed far bar, deepest in the middle, on two slim arms. */
const frame={reach:6.4,rim:.65,shape(inner:number){
 const out=inner+1.2,near=-6.4,end=9.6,s=new T.Shape(),hole=new T.Path()
 s.moveTo(-out,near+.7);s.lineTo(-out,end-1.3);s.quadraticCurveTo(-out,end,-out+1.6,end+.35)
 s.quadraticCurveTo(0,end+2.9,out-1.6,end+.35);s.quadraticCurveTo(out,end,out,end-1.3);s.lineTo(out,near+.7)
 s.quadraticCurveTo(out,near,out-.7,near);s.lineTo(-out+.7,near);s.quadraticCurveTo(-out,near,-out,near+.7)
 hole.moveTo(-inner,near+1.1);hole.lineTo(-inner,4.9);hole.lineTo(inner,4.9);hole.lineTo(inner,near+1.1);hole.closePath()
 s.holes.push(hole)
 return s
}}
/** The initials, cut into the bar in the colour of the metal. */
const buckleMark=()=>engraving(5,2.6,c=>{
 c.fillStyle='rgba(122,78,54,.6)';c.scale(.85,.85);c.translate(-.08,8.04);c.fill(new Path2D(DW),'evenodd')
})
/** Smooth black calf with a fine grain and black thread sunk in a groove. */
function leatherFinish(){
 const size=512,paint=(relief:boolean)=>canvasTex(size,size,c=>{
  const rand=seeded(130)
  c.fillStyle=relief?'#a0a0a0':'#121212';c.fillRect(0,0,size,size)
  if(relief)for(let i=0;i<3600;i++){
   const x=rand()*size,y=rand()*size,v=Math.round(128+rand()*64),r=1.2+rand()*2.4,turn=rand()*pi
   c.fillStyle=`rgba(${v},${v},${v},.5)`
   for(const oy of [0,y<8?size:y>size-8?-size:0]){c.beginPath();c.ellipse(x,y+oy,r,r*.55,turn,0,tau);c.fill()}
  }
  for(const x of [40,472]){
   c.fillStyle=relief?'#606060':'#080808';c.fillRect(x-7,0,14,size)
   c.fillStyle=relief?'#b4b4b4':'#1d1c1b'
   for(let y=0;y<size;y+=32){c.beginPath();c.roundRect(x-4,y+5,8,23,4);c.fill()}
  }
 })
 const map=paint(false),bump=paint(true)
 bump.colorSpace=T.NoColorSpace
 for(const t of [map,bump]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1,3.5)}
 return sharedStd({map,bumpMap:bump,bumpScale:.9,roughness:.42,metalness:0,envMapIntensity:.65})
}

let leathers:{strap:T.Material;loop:T.Material;lining:T.Material;mark:T.Material}|undefined
export function dwClassic(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildBack(root)
 buildDial(root)
 buildHands(root)
 // Flat mineral crystal, a little proud of the thin bezel.
 put(root,polar([[18.66,5.3],[18.6,5.72],[18.4,5.9],[18,5.98],[10,6],[.001,6]]),MAT.crystal).renderOrder=1
 const {strap,loop,lining,mark}=leathers??={
  strap:leatherFinish(),loop:sharedStd({color:0x131313,roughness:.46,metalness:0,envMapIntensity:.6}),
  lining:sharedStd({color:0x1a1918,roughness:.75,envMapIntensity:.35,side:T.DoubleSide}),mark:buckleMark()
 }
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,BAR.y,BAR.z,1.4)),width:19.8,buckleWidth:18,thick:2.3,padding:1.5,rolled:true,
  material:strap,lining,
  holes:{pitch:7.5,before:4,after:2,from:-1,shape:()=>new T.CircleGeometry(.9,24)},
  keepers:[{at:15,length:7},{at:24,length:7}],
  buckle:{metal:gold,bow:()=>0,bar:1.5,depth:1.7,prong:2.4,frame,loop,mark:{material:mark,w:5,h:2.6,y:8.4}}
 }))
 return root
}

export const models:Models={
 'dw-classic-40':dwClassic
}
