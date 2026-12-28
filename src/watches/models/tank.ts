import * as T from 'three'
import {cartierDial,seat} from '../brands/cartier.ts'
import type {CartierDial} from '../brands/cartier.ts'
import {inscription,signature} from '../dial-print.ts'
import {box,grid,groupAt,handAt,polar,put,slab} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {blackCalf,buildStrap} from '../strap.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {PI:pi,abs,sign,sin,cos,max,min}=Math

interface TankSpec {
 length:number
 width:number
 /** Distance between the two rails. */
 between:number
 strap:number
 buckle:number
 /** The dial and frame are drawn for the large watch and scaled in X and Y. */
 scale:Pair
}
// Large WSTA0041: measured on a straight-on photo at 23.6 px/mm on the dial and
// 24 px/mm on the rails. Small WSTA0042: published sizes, dial scaled from the large.
const SPECS:Record<'small'|'large',TankSpec>={
 large:{length:33.7,width:25.5,between:19.5,strap:19,buckle:16,scale:[1,1]},
 small:{length:29.5,width:22,between:16.5,strap:16,buckle:14,scale:[.846,.875]}
}
const THICKNESS=6.6
/** Opening of the frame, dial edge below it and outer end of the frame, on the large watch. */
const WINDOW:Pair=[9.85,11.8],DIAL:Pair=[9.45,11.38],FRAME=13.2

const PRINT:CartierDial={
 lines:[[7.53,10.13],[6.17,8.73],[7.55,10.07],[6.19,8.73]],
 serif:.085,hair:.065,
 railway:{outer:[5.45,6.87],inner:[4.73,6.15],corner:.02,line:.068,five:.46},
 numerals:[
  [
   {bars:[[-5,-4.1,-7.6,-6.72],[-3.62,-2.9,-5,-4.28]],hairs:[[-6.19,-5.48]],outer:[[-7.9,-6.48],[-5.7,-4.13]],inner:[[-6.4,-6.02],[-5.2,-2.62]]},
   {bars:[[-.62,.07,-1.87,-1.2],[.48,1.11,.48,1.11],[1.5,2.13,1.5,2.13]],hairs:[[-1.87,.07]],outer:[[-2.15,-.97],[-.17,2.36]],inner:[[-2.13,-1.63],[-.84,2.36]]},
   {bars:[[4.22,4.87,5.65,6.35]],outer:[[5.42,6.55]],inner:[[3.93,5.08]]}
  ],
  [
   {bars:[[4.85,4.12,6.25,5.53],[3.62,2.93,5,4.34]],inner:[[5.12,2.7]],outer:[[6.47,4.15]]},
   {bars:[[1.25,.62,1.25,.62],[.27,-.36,.27,-.36],[-.73,-1.36,-.73,-1.36]],inner:[[1.45,-1.55]],outer:[[1.45,-1.55]]},
   {bars:[[-2.27,-3,-3.7,-4.42],[-3.4,-4.12,-4.83,-5.53],[-4.54,-5.26,-5.93,-6.65],[-5.67,-6.38,-7.07,-7.8]],inner:[[-2,-6.57]],outer:[[-3.5,-8.02]]}
  ],
  [
   {wedge:[4.1,4.42,5.75,6.62],inner:[],outer:[[4.24,4.6],[5.55,6.9]]},
   {bars:[[-1.15,-.51,-1.15,-.51]],wedge:[.83,-.12,1.13,1.75],inner:[[-1.3,-.36]],outer:[[-1.3,.05],[.95,1.95]]},
   {bars:[[-5.65,-5,-7,-6.35],[-4.48,-3.83,-5.85,-5.18]],wedge:[-2.62,-4.55,-3.27,-2.62,.42],inner:[[-5.85,-3.57]],outer:[[-7.3,-4.2],[-3.45,-2.48]]}
  ],
  [
   {bars:[[-2.37,-3.05,-3.7,-4.4],[-3.52,-4.2,-4.85,-5.55],[-4.65,-5.35,-5.93,-6.65]],wedge:[-6.48,-6.97,-8.1,-8.95],inner:[[-2.1,-5.5]],outer:[[-3.55,-7.15],[-7.87,-9.2]]},
   {bars:[[1.72,1,.6,-.06],[-.5,-1.11,-.5,-1.11]],hairs:[[-.22,1.7]],inner:[[1.92,.9],[.05,-1.28]],outer:[[1.92,1.48],[.72,-1.28]]},
   {bars:[[5.28,4.67,5.13,4.5]],hairs:[[3.05,6.65]],inner:[[5.47,4.53],[3.4,2.63]],outer:[[7.1,6.32],[5.3,4.32]]}
  ]
 ]
}

let dialFace:T.Material|undefined
function getDial(){
 const [w,h]=[DIAL[0]+.3,DIAL[1]+.3]
 return dialFace??=sharedStd({roughness:.55,metalness:.05,envMapIntensity:.36,map:canvasTex(1690,2028,c=>{
  c.translate(845,1014);c.scale(845/w,1014/h)
  // Silvered opaline.
  const ground=c.createRadialGradient(-2,-3,0,0,0,15)
  ground.addColorStop(0,'#f6f6f4');ground.addColorStop(.7,'#eeeeec');ground.addColorStop(1,'#e2e2df')
  c.fillStyle=ground;c.fillRect(-w,-h,2*w,2*h)
  cartierDial(c,PRINT)
  c.fillStyle='#121317'
  signature(c,'CARTIER',0,-4.14,5.96,.67,9)
  inscription(c,'SWISS MADE',10.55,3.9,.29,17)
  // The tiny signature stands in for the thin stroke of VII.
  c.save();c.translate(-3.95,9.28);c.rotate(-.9)
  inscription(c,'CARTIER',0,1.72,.2,22)
  c.restore()
 })})
}

const rectangle=([x,y]:Pair,corner=.05)=>{
 const s=new T.Shape()
 s.moveTo(-x+corner,-y);s.lineTo(x-corner,-y);s.quadraticCurveTo(x,-y,x,-y+corner)
 s.lineTo(x,y-corner);s.quadraticCurveTo(x,y,x-corner,y)
 s.lineTo(-x+corner,y);s.quadraticCurveTo(-x,y,-x,y-corner)
 s.lineTo(-x,-y+corner);s.quadraticCurveTo(-x,-y,-x+corner,-y)
 return s
}

export function tank(a:number,b:number,variant:'small'|'large'){
 const {length,width,between,strap,buckle,scale}=SPECS[variant],[kx,ky]=scale
 const root=new T.Group()
 const inner=between/2,rail=width/2-inner,halfL=length/2
 const fit=([x,y]:Pair):Pair=>[x*kx,y*ky]

 // The strap wall stays straight. Only the outside rolls around the lug tip.
 for(const sx of [-1,1]){
  put(root,grid(96,96,(u,v)=>{
   const t=2*v-1
   const end=max(0,(abs(t)-.68)/.32)*pi/2
   const y=sign(t)*((halfL-rail)*min(1,abs(t)/.68)+rail*sin(end))
   // A broad polished shoulder meets a nearly vertical inner face.
   const angle=u*2*pi
   const x=.5+.5*sign(cos(angle))*abs(cos(angle))**.53
   const lift=sin(angle)>0?3.13-.49*x*x:2.96
   const z=3.53-.39*t*t+lift*sign(sin(angle))*abs(sin(angle))**.4*cos(end)**.38
   return [sx*(inner+x*rail*cos(end)),y,z]
  }),MAT.steel)
  // Two slotted screws hold each rail to the case.
  for(const sy of [-1,1]){
   const screw=groupAt(root,sx*(width/2-.05),sy*length*.267,3.4)
   screw.rotation.y=sx*pi/2
   put(screw,polar([[.55,.06],[.5,.085],[.5,.03]]),MAT.darkVoid)
   put(screw,polar([[.48,.02],[.46,.09],[0,.1]]),MAT.steel)
   box(screw,MAT.darkVoid,0,0,.095,.9,.13,.03,.01).rotation.z=sx*sy*.5+1.2
  }
 }

 // A brushed frame fills the space between the rails. A fine polished rim holds the crystal.
 const window=fit(WINDOW),dialEdge=fit(DIAL),frameEnd=FRAME*ky,top=5.55
 const frame=rectangle([inner+.4,frameEnd-.18])
 frame.holes.push(rectangle([window[0]-.05,window[1]-.05],.3))
 put(root,new T.ExtrudeGeometry(frame,{depth:4.3,bevelSize:.18,bevelThickness:.18,bevelSegments:4}),[MAT.steelSatin,MAT.steel],0,0,top-4.48)
 box(root,MAT.steelSatin,0,0,1.2,between+.6,2*frameEnd-.5,2.2,.35)
 const rim=rectangle([window[0]-.03,window[1]-.03],.32)
 rim.holes.push(rectangle([window[0]-.12,window[1]-.12],.25))
 put(root,new T.ExtrudeGeometry(rim,{depth:.5,bevelSize:.06,bevelThickness:.08,bevelSegments:4}),MAT.steel,0,0,top-.42)

 const dialZ=THICKNESS-1.73
 const p=groupAt(root,0,0,dialZ)
 // The seat slopes from the rim to the edge of the dial.
 for(const side of [0,1,2,3]){
  const along=side%2,cross=1-along,s=side<2?1:-1
  put(p,grid(1,1,(u,v)=>{
   const q=v?dialEdge:window,at=[0,0]
   at[along]=(2*u-1)*q[along]*(along?-s:s);at[cross]=s*(q[cross]-(v?0:.15))
   return [at[0],at[1],v?.02:.62]
  }),seat)
 }
 put(p,new T.PlaneGeometry(2*(DIAL[0]+.3)*kx,2*(DIAL[1]+.3)*ky),getDial()).receiveShadow=true

 // Blued sword hands: narrow at the hub, widest near the point.
 const k=(kx+ky)/2
 for(const [name,z,angle,reach,wide,half] of [['hour',.36,55.6,5.46,4.72,.35],['minute',.62,-51.6,8.3,7.52,.26]] as const){
  const hand=handAt(p,name,z,angle*pi/180)
  slab(hand,([[-.18,0],[-half,wide],[0,reach],[half,wide],[.18,0]] as Pair[]).map(([x,y]):Pair=>[(x-sign(x)*.02)*k,y*k]),MAT.bluedHand,0,.09,.02)
  put(hand,polar([[.93-z*.24,0],[.93-z*.24,.12],[.87-z*.24,.15],[0,.15]].map(([r,z]):Pair=>[r*k+.02,z])),MAT.bluedHand)
 }
 put(p,polar([[.32*k,.74],[.32*k,.88],[.2*k,.94],[0,.95]]),MAT.steel)
 put(p,new T.PlaneGeometry(2*window[0]-.2,2*window[1]-.2),MAT.crystal,0,0,1.06).renderOrder=1

 // Beaded crown: a thin first row, a groove, the broad beads and a stepped collar around the spinel.
 const crown=groupAt(root,width/2-.12,0,THICKNESS*.5);crown.scale.set(k,k,k)
 crown.rotation.y=pi/2
 put(crown,polar([[1.7,0],[1.95,.05],[1.98,.2],[1.85,.3],[1.7,.32],[1.7,.46]],22,.16,undefined,.55),MAT.steel)
 put(crown,polar([[1.72,.42],[1.95,.5],[2.06,.62],[2.08,.85],[2.08,1.1],[2.04,1.28],[1.9,1.4],[1.6,1.45]],22,.24,undefined,.5),MAT.steel)
 put(crown,polar([[1.62,1.42],[1.58,1.95],[1.5,2.02],[1.36,2.04],[1.34,2.14],[1.2,2.18],[1.12,2.08]]),MAT.steel)
 put(crown,polar([[0,3.3],[.28,3.26],[.55,3.12],[.82,2.85],[1.02,2.5],[1.12,2.2],[1.14,2]]),MAT.blueCabochon)

 // Black grained calfskin, folded around a bar just outside the frame.
 const thick=2.75
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,frameEnd+.3+thick/2,3.9,1.5)),width:strap,buckleWidth:buckle,thick,padding:.5,rolled:true,material:blackCalf(),
  // The far bar of Cartier's ardillon buckle swells into an arrowhead.
  buckle:{metal:MAT.steel,bow:x=>3.1*max(0,1-x*2.2)**1.4+.9*(1-x**3),bar:1.6,depth:1.7}
 }))
 return root
}

export const models:Models={
 'cartier-tank-small':(a,b)=>tank(a,b,'small'),
 'cartier-tank-large':(a,b)=>tank(a,b,'large')
}
