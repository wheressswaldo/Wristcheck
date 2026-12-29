import * as T from 'three'
import {appliedCoronet,coronet,cyclops,dateLens,rolexRehaut,wordmarkAt} from '../../brands/rolex.ts'
import {oyster} from '../../bracelet-styles.ts'
import type {Fit} from '../../bracelet-styles.ts'
import {buildLugs,squareGuard,traced} from '../../case.ts'
import {oysterlock} from '../../clasp.ts'
import {inscription} from '../../dial-print.ts'
import {around,engravedInsert,pathRecess,plainRecess} from '../../engraving.ts'
import {box,coin,flutes,grid,groupAt,handAt,polar,put,shapeWithHoles,slab,wire} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {MAT,adaptLight,dialCanvas,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {EXPLORER_II_CHRONO,EXPLORER_II_HOURS,EXPLORER_II_MODEL,EXPLORER_II_TITLE} from '../../print/explorer-ii-print.ts'
import {fitBand} from '../../wrist.ts'

const {sin,cos,PI:pi,max,hypot,sqrt}=Math
const {steel:polish,steelSatin:satin,crystal,lumeBlue:lume,darkVoid:dark}=MAT

// Rolex Explorer II 226570-0001, the white "Polar" dial. Measured in mm on Rolex's
// upright-c picture (47.1 px/mm) and its picture of the bare dial (29.7 px/mm).
const HEIGHT=12,HALF_L=25,BEZEL=21,DIAL_R=15.05,DIAL_Z=HEIGHT-3.2,CRYSTAL_R=16.45
const ORANGE='#f04a10'

/** Hands and marker frames: white gold under a matt black coating. */
const coat=sharedStd({color:0x1d1d1f,metalness:.35,roughness:.48,envMapIntensity:.6})
const lacquer=sharedStd({color:0x050506,roughness:1,envMapIntensity:.1})
const orange=sharedStd({color:0xf46600,roughness:.42,envMapIntensity:.4,emissive:0x1c0800})
/** The seat of the crystal looks almost white through its edge. */
const seat=sharedStd({color:0xdde1e3,metalness:.1,roughness:.42,envMapIntensity:.8})
const lens=once(()=>dateLens(0xd9dbdc))

const dialFace=once(()=>{
 const m=adaptLight(new T.MeshLambertMaterial({map:dialCanvas(3072,DIAL_R,c=>{
  c.fillStyle='#fbfbfb';c.fillRect(-DIAL_R,-DIAL_R,DIAL_R*2,DIAL_R*2)
  c.fillStyle='#0c0c0d'
  for(let i=0;i<60;i++){
   const w=i%5?.09:.17
   c.save();c.rotate(i*pi/30)
   // The marks beside 6 o'clock are cut short above the letters.
   if(i===29||i===31)c.fillRect(-.045,-14.22,.09,.24)
   else if(i!==30)c.fillRect(-w/2,i%5?-14.77:-14.85,w,i%5?.74:.73)
   c.restore()
  }
  coronet(c,0,-7.85,1.03)
  wordmarkAt(c,-5.95,6.93,1.03)
  c.fill(new Path2D(EXPLORER_II_TITLE),'evenodd')
  c.fill(new Path2D(EXPLORER_II_CHRONO),'evenodd')
  c.fillStyle=ORANGE
  c.fill(new Path2D(EXPLORER_II_MODEL),'evenodd')
  c.fillStyle='#0c0c0d'
  coronet(c,0,14.5,.32)
  for(const side of [-1,1]){
   c.save();c.rotate(-side*.114)
   inscription(c,side<0?'SWISS':'MADE',14.56,1.9,.36,17)
   c.restore()
  }
 })}))
 m.userData.shared=true
 return m
})

const back=(points:Pair[]):Pair[]=>[...points].reverse()
const inset=(points:Pair[],by:number):Pair[]=>points.map(([x,y],i)=>{
 // Mitred step into a counter-clockwise outline.
 const [px,py]=points.at(i-1)!,[qx,qy]=points[(i+1)%points.length]
 const a=hypot(x-px,y-py),b=hypot(qx-x,qy-y)
 const nx=-(y-py)/a-(qy-y)/b,ny=(x-px)/a+(qx-x)/b,k=2*by/(nx*nx+ny*ny)
 return [x+nx*k,y+ny*k]
})
/** A black frame with luminous material on its floor. */
function framed(parent:T.Object3D,outline:Pair[],rim:number){
 const bevel=.08,hole=inset(outline,rim)
 put(parent,shapeWithHoles(inset(outline,bevel),[back(inset(hole,-bevel))],.26,bevel),coat,0,0,.09)
 slab(parent,inset(hole,-.05),lume,.02,.32,.01)
}

function markers(p:T.Object3D){
 framed(p,[[0,9.2],[1.99,13.73],[-1.99,13.73]],.265)
 for(let i=1;i<12;i++){
  if(i===3)continue
  const m=groupAt(p,0,0,0,-i*pi/6)
  if(i%3)ringed(m,12.45)
  else framed(m,[[-.91,9.16],[.91,9.16],[.91,13.78],[-.91,13.78]],.235)
 }
}
function ringed(m:T.Object3D,y:number){
 const ring=polar([[1.05,.02],[1.05,.33],[1.09,.4],[1.17,.44],[1.25,.42],[1.32,.34],[1.35,.24],[1.35,0]])
 put(m,ring,coat,0,y)
 coin(m,lume,1.07,.02,.32,0,y).receiveShadow=true
}

function hands(p:T.Object3D){
 // Lume lies in windows of the black frames, level with their bevels.
 const window=(hand:T.Object3D,outline:Pair[],holes:Pair[][],depth=.13)=>{
  const bevel=.045
  put(hand,shapeWithHoles(inset(outline,bevel),holes.map(h=>back(inset(h,-bevel))),depth,bevel),hand.name==='gmt-hand'?orange:coat,0,0,bevel)
  for(const h of holes)slab(hand,inset(h,-.04),lume,.03,depth+.02,.005)
 }
 const rect=(w:number,from:number,to:number):Pair[]=>[[-w,from],[w,from],[w,to],[-w,to]]

 const eye=5.13,R=1.88,r=1.57
 const arc=(radius:number,from:number,to:number,n:number):Pair[]=>Array.from({length:n+1},(_,i)=>{
  const t=from+(to-from)*i/n
  return [radius*sin(t),eye+radius*cos(t)]
 })
 const hour=handAt(p,'hour',.84,55.6*pi/180)
 // The star has one spoke toward the pinion. Each window is a third of the ring, half a spoke away from its sides.
 const spoke=.175,third=2*pi/3
 const pane=(middle:number):Pair[]=>{
  const swing=pi/3-Math.asin(spoke/r),apex=spoke/sin(pi/3)
  return [[apex*sin(middle),eye+apex*cos(middle)] as Pair,...arc(r,middle+swing,middle-swing,28)]
 }
 const neck=Math.asin(.87/R),shoulder=Math.asin(.93/R)
 window(hour,[
  [-.87,0],[.87,0],
  ...arc(R,pi-neck,shoulder,40),
  [0,8.82],
  ...arc(R,-shoulder,-pi+neck,40)
 ],[rect(.47,1.3,3.02),pane(0),pane(third),pane(-third),[[-.4,7.08],[.4,7.08],[0,7.98]]])
 coin(hour,coat,1.35,0,.2)

 const gmt=handAt(p,'gmt',1.21,-152.8*pi/180)
 window(gmt,[
  [.45,0],[.27,7.82],[1.58,7.82],[.13,11.55],[.1,14.02],[-.1,14.02],[-.13,11.55],[-1.58,7.82],[-.27,7.82],[-.45,0]
 ],[[[-1.03,8.16],[1.03,8.16],[0,11.24]]],.1)
 coin(gmt,orange,1.16,0,.17)

 const minute=handAt(p,'minute',1.5,-63.4*pi/180)
 window(minute,[[.55,0],[.55,.98],[1,2],[1,10.95],[0,13.65],[-1,10.95],[-1,2],[-.55,.98],[-.55,0]],[rect(.535,2.13,10.7)])
 coin(minute,coat,1.08,0,.2)

 const seconds=handAt(p,'seconds',1.93,-186.3*pi/180)
 slab(seconds,[[.13,-4.6],[.13,6.95],[-.13,6.95],[-.13,-4.6]],coat,.02,.09,.02)
 slab(seconds,[[.12,9.05],[.05,14.25],[-.05,14.25],[-.12,9.05]],coat,.02,.09,.015)
 coin(seconds,coat,.65,0,.13,0,-5.07)
 put(seconds,polar([[.87,0],[.87,.13],[.91,.16],[1.09,.16],[1.13,.12],[1.13,0]]),coat,0,8)
 coin(seconds,lume,.89,.01,.12,0,8)
 put(p,polar([[0,2.14],[.62,2.14],[.72,2.09],[.75,2.02],[.75,1.7]]),coat)
 wire(p,polish,.12,.035,2.13);coin(p,dark,.1,2.12,.03)
}

function dial(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z)
 put(p,new T.CircleGeometry(DIAL_R,256),dialFace()).receiveShadow=true
 put(p,polar([[DIAL_R-.03,-.02],[15.6,2.15]]),rolexRehaut())
 put(p,polar([[15.6,2.15],[15.65,2.24],[15.95,2.26],[16.0,2.16],[CRYSTAL_R+.02,2.2]]),seat)
 markers(p)
 hands(p)
 put(p,polar([[CRYSTAL_R,2.2],[CRYSTAL_R,2.98],[CRYSTAL_R-.02,3.04],[CRYSTAL_R-.2,3.18],[CRYSTAL_R-.28,3.2],[0,3.2]]),crystal).renderOrder=1
 cyclops(p,10.12,3.22,lens())
}

function bezel(root:T.Object3D){
 const inner:Pair=[17.12,11.36],outer:Pair=[20.52,10.12]
 put(root,polar([[16.52,10.8],[16.52,11.42],[16.6,11.5],[16.75,11.52]]),polish)
 put(root,polar([[16.75,11.52],[17.0,11.44],inner]),polish)
 const cuts=[]
 for(let h=0;h<24;h++)cuts.push(...(h%2
  ? [plainRecess([[-.68,.34],[.68,.34],[0,-.36]])].map(m=>around(m,17.76,h*pi/12))
  : pathRecess(EXPLORER_II_HOURS[h],1).map(m=>around(m,18.72,h*pi/12))))
 engravedInsert(root,[inner,outer],cuts,metal('steel','radial'),lacquer,{depth:.12})
 put(root,polar([outer,[20.86,9.78]]),polish)
 put(root,polar([[20.86,9.78],[BEZEL,9.58],[BEZEL,8.42],[20.9,8.34],[20.2,8.3]]),polish)
}

const lugTop=(y:number)=>8.1-.0079*max(0,y-4)**2
const lugBottom=(y:number)=>2.95-.0076*max(0,y-3)**2
const side=traced([[0,20.68],[2,20.62],[4,20.45],[6,20.05],[8,19.5],[10,18.75],[12,17.97],[14,17.18],[16,16.4],[18,15.65],[20,14.9],[22,14.16],[25,13.08]])
const guard=squareGuard(side,22.86,3.72,6.1,9,1.5)
function housing(root:T.Object3D){
 // Screw-down back: a brushed disc, the teeth for the maker's tool and a brushed slope. Built face up
 // and turned over, so that the metal knows which way is out.
 const under=groupAt(root);under.rotation.y=pi
 put(under,new T.CircleGeometry(13.9,192),satin)
 put(under,polar([[13.9,0],[14.2,-.2],[14.45,-.42]]),polish)
 flutes(under,150,[
  {valley:[14.45,-.42],ridge:[14.45,-.42]},{valley:[14.6,-.62],ridge:[15.1,-.62]},{valley:[14.6,-1.1],ridge:[15.1,-1.1]}
 ],polish)
 put(under,polar([[14.6,-1],[18.35,-1.9]]),metal('steel','turned'))
 put(under,polar([[18.35,-1.9],[18.35,-2.2],[20.2,-2.65]]),metal('steel','turned'))
 put(under,polar([[20.2,-2.65],[20.45,-3.1]]),polish)
 // Brushed undersides of the lugs and crown guards.
 for(const sx of [-1,1])for(const sy of [-1,1])put(under,grid(6,48,(u,v)=>{
  const y=3.8+(HALF_L-4.3)*v,from=max(11.08,y<20.2?sqrt(20.2**2-y*y):0),to=side(y)+(sx<0?guard.width(y):0)-.15
  return [sx*(from+(to-from)*(sx*sy>0?u:1-u)),sy*y,.02-lugBottom(y)]
 }),satin)
 put(root,polar([[15.2,8.28],[20.4,8.28],[20.5,8.1],[20.55,5.2],[20.45,3.1]]),polish)
 buildLugs(root,{
  inner:11.04,length:HALF_L,clip:20.2,edge:side,top:lugTop,bottom:lugBottom,
  guard,
  fall:.25,belly:.12,rake:.35,face:satin,flank:polish
 })
 // Twinlock crown: the coronet over one bar.
 const crown=groupAt(root,19.9,0,5.6);crown.rotation.y=pi/2
 put(crown,polar([[3.1,0],[3.1,1.35]]),polish)
 const rib=(r:number,z:number,rise=0)=>({valley:[r-.34,z+rise] as Pair,ridge:[r,z] as Pair})
 flutes(crown,24,[rib(3.24,1.25,-.14),rib(3.45,1.5,-.24),rib(3.45,3.05,.24),rib(3.24,3.25,.14)],polish)
 put(crown,polar([[0,4.12],[2.35,4.12],[2.68,4.05],[2.9,3.86],[3.06,3.45],[3.08,3.1]]),polish)
 const stamp=groupAt(crown,0,.32,4.08)
 stamp.scale.z=.7
 appliedCoronet(stamp,1.4,polish)
 box(crown,polish,0,-1.66,4.12,1.55,.22,.16,.07)
}

const fit:Fit={top:lugTop,startY:24.4,startZ:2.1,width:21.9,claspWidth:16,from:15}
export function explorerII(a:number,b:number){
 const root=new T.Group()
 housing(root)
 bezel(root)
 dial(root)
 // Its links are far longer than they look in the maker's picture, where the bracelet falls away.
 fitBand(root,a,b,(band,a,b)=>oyster(band,a,b,fit,oysterlock(false),false,{pitch:9.8,phase:.29}))
 return root
}

export const models:Models={
 'rolex-explorer-ii-42':(a,b)=>explorerII(a,b)
}
