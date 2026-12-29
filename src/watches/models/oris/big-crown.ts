import * as T from 'three'
import {orisBack} from '../../brands/oris.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {inscription} from '../../dial-print.ts'
import {box,coin,flutedCrown,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,smooth,tau,wire} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {canvasTex,dialCanvas,MAT,seeded,sharedStd} from '../../materials.ts'
import {logo} from '../../print/aquis-print.ts'
import {numerals} from '../../print/big-crown-print.ts'
import {buildStrap,slotShape} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {steel,steelSatin:satin,steelHand:hand,creamLume:lume}=MAT
const radius=16.93
const mark=(width:number)=>engraving(width,width*.33,c=>{
 c.scale(width/5.9,width/5.9)
 c.translate(-.18,6.32)
 c.fill(new Path2D(logo),'evenodd')
})
let crownMark:T.Material,buckleMark:T.Material,face:T.Material,leather:T.Material
const red=sharedStd({color:0xab001e,roughness:.31})
const lining=sharedStd({color:0x763f32,roughness:.72,side:T.DoubleSide})
const loop=sharedStd({color:0x79533e,roughness:.85})

function housing(root:T.Group){
 orisBack(root,'7741')
 put(root,polar([[16,7.83],[19.35,7.83],[19.74,7.5],[19.9,6.1],[19.85,4],[19.55,3.5],[17.2,2.35],[15,2.35]]),satin)
 buildLugs(root,{inner:10.04,length:24,clip:19.25,
  edge:traced([[0,19.9],[8,18.26],[12,16.42],[16,14.88],[20,13.48],[24,12.15]]),
  top:traced([[0,7.7],[14,7.57],[18,7.1],[21,6.17],[24,4.42]]),
  bottom:traced([[0,3],[14,2.75],[18,2.1],[24,.5]]),
  bevel:.32,tip:.75,fall:.33,face:satin,flank:steel,edgeFinish:steel})
 put(root,polar([[16.88,8],[17.41,10.14],[17.72,10.24],[18.23,10.04],[18.6,9.82],[18.6,8.02],[19.94,7.97],[19.94,7.68],[17,7.68]]),steel)
 put(root,polar([[18.2,9.81],[18.88,9.72],[19.68,9.41],[19.98,9.1],[20,8.54],[19.85,8.16],[19.5,8],[18.2,8]],180,.22,1800),steel)
 put(root,polar([[0,12],[7,11.88],[12,11.6],[15,11.27],[16.4,10.94],[17,10.61],[17.39,10.1]]),MAT.crystal).renderOrder=1
 const crown=flutedCrown(root,{x:19.58,z:4.95,radius:3.69,length:3.96,flutes:42,cut:.19,dome:.33,body:steel,cap:satin})
 put(crown,new T.PlaneGeometry(4.42,1.46),crownMark??=mark(4.42),0,0,3.97)
}

function print(c:CanvasRenderingContext2D){
 c.fillStyle='#47576a'
 c.fillRect(-17,-17,34,34)
 c.strokeStyle=c.fillStyle='#f7f6ef'
 c.lineWidth=.083
 for(const r of [12.95,13.97]){
  c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
 }
 for(let i=0;i<60;i++){
  c.fillRect(-.05,-13.97,.1,1.02)
  c.rotate(tau/60)
 }
 for(let i=1;i<=31;i++){
  const bottom=i>=10&&i<=24
  c.save()
  c.translate(0,-15.12)
  if(bottom)c.rotate(Math.PI)
  inscription(c,String(i),0,i<10?.72:1.57,1.15,9)
  c.restore()
  c.rotate(tau/31)
 }
 c.save();c.scale(1.03,1);c.translate(-.18,0);c.fill(new Path2D(logo),'evenodd');c.restore()
 inscription(c,'BIG CROWN',5.62,6.05,.63,14)
 inscription(c,'AUTOMATIC',6.65,5.16,.57,13)
 for(const sign of [-1,1]){
  c.save();c.rotate(-sign*.182);inscription(c,sign<0?'SWISS':'MADE',12.53,2.22,.43,12);c.restore()
 }
}

function dial(root:T.Group){
 const p=groupAt(root,0,0,8.05)
 face??=sharedStd({map:dialCanvas(2048,radius,print),roughness:.64,envMapIntensity:.19})
 put(p,new T.CircleGeometry(radius,192),face)
 for(const {outer,holes} of numerals)put(p,shapeWithHoles(outer,holes,.043,.006),MAT.pointerNumerals,0,0,.012)
 // The hands obscure part of the four, seven and zero in the reference.
 slab(p,[[10.27,-4.03],[10.65,-4.03],[10.65,-6.73],[10.27,-6.73]],MAT.pointerNumerals,.01,.05)
 slab(p,[...smooth([[10.32,-4.03],[9.46,-4.03],[8.47,-4.74],[8.4,-6.15]]),
  [10.98,-6.15],[10.98,-5.8],...smooth([[8.82,-5.8],[8.97,-4.88],[9.65,-4.42],[10.32,-4.42]])],MAT.pointerNumerals,.01,.05)
 slab(p,[[-6.45,-8.08],[-4.19,-8.08],...smooth([[-4.19,-8.41],[-5.08,-9.38],[-5.31,-10.75]]),...smooth([[-5.74,-10.75],[-5.52,-9.41],[-4.67,-8.45]]),[-6.45,-8.45]],MAT.pointerNumerals,.01,.05)
 const zero=put(p,new T.RingGeometry(.84,1.22,48),MAT.pointerNumerals,-8.65,5.31,.05)
 zero.scale.y=1.09
 for(let i=0;i<12;i++){
  const g=groupAt(p,0,0,0,i*tau/12)
  if(i)slab(g,mirror([[.3,12.96],[.68,13.94]]),lume,.01,.06)
  else for(const x of [-.56,.56])box(g,lume,x,13.46,.04,.91,.98,.06,.01)
 }
 hands(p)
}

function hands(p:T.Group){
 const date=handAt(p,'date',.27,-11*tau/31)
 box(date,hand,0,6.43,.06,.29,12.91,.12)
 slab(date,mirror([[.15,12.56],[.53,13.12],[1.37,13.78],[.78,13.54],[.35,13.45]]),red,.01,.14)
 coin(date,steel,1.42,-.07,.26)
 for(const hour of [true,false]){
  const g=handAt(p,hour?'hour':'minute',hour?.7:1.12,(hour?56:-53.7)*tau/360)
  const outline=hour?mirror(smooth([[.45,.4],[.48,3.1],[.62,3.72],[1.04,4.41],[1.17,5.1],[1.04,5.75],[.53,6.65],[.19,7.59],[.015,8.77]]))
   :mirror([[.3,.4],[.47,5.5],[.74,10.27],[.24,11.37],[.02,13.58]])
  const holes:Pair[][]=hour?[mirror([[.28,1.45],[.32,3.07],[.19,3.85]]),mirror([[.1,5.47],[.56,5.74],[.34,6.42],[.06,7.13]])]
   :[mirror([[.15,1.52],[.31,5.32]]),mirror([[.34,5.55],[.56,10.23],[.12,11.11]])]
  if(hour)for(const s of [-1,1])holes.push([[s*.12,4.09],[s*.4,3.83],[s*.78,4.36],[s*.96,5.09],[s*.81,5.62],[s*.12,5.23]])
  put(g,shapeWithHoles(outline,holes,.16,.026),hand)
  for(const h of holes)slab(g,h,lume,.025,.135,.008)
  coin(g,hand,hour?1.2:1.04,-.13,.34)
 }
 const sec=handAt(p,'seconds',1.61,-204*tau/360)
 slab(sec,mirror([[.04,-4.49],[.25,-4.08],[.23,-3.6],[.105,-3.08],[.092,13.98]]),hand,0,.1,.009)
 coin(sec,hand,.81,-.2,.36)
 wire(sec,steel,.57,.095,.17)
 coin(sec,MAT.darkVoid,.37,.16,.1)
 coin(sec,hand,.23,.26,.23)
}

function suede(){
 const map=canvasTex(512,320,c=>{
  const rand=seeded(7741),image=c.createImageData(512,320)
  for(let i=0;i<image.data.length;i+=4){
   const v=(rand()+rand()-1)*62
   image.data.set([137+v,99+v,75+v,255],i)
  }
  c.putImageData(image,0,0)
  for(const x of [44,468])for(let y=0;y<320;y+=64){
   c.fillStyle='#533725';c.fillRect(x-5,y,10,58)
   c.fillStyle='#be9772';c.fillRect(x-3,y+4,6,50)
  }
 })
 map.wrapT=T.RepeatWrapping
 return sharedStd({map,bumpMap:map,bumpScale:.32,roughness:.91,envMapIntensity:.46})
}

function bigCrown(a:number,b:number){
 const root=new T.Group()
 housing(root)
 dial(root)
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,21.3,3.25,1.51)),width:19.9,buckleWidth:18,thick:2.84,padding:.27,rolled:true,
  material:leather??=suede(),lining,
  holes:{pitch:7,before:4,after:2,shape:()=>slotShape(3.8,2.65)},
  buckle:{metal:satin,bow:()=>0,bar:3.35,depth:1.7,square:true,prong:2.74,loop,mark:{material:buckleMark??=mark(6),w:6,h:1.98,y:7.14}}
 }))
 return root
}

export const models:Models={
 'oris-big-crown-40':bigCrown
}
