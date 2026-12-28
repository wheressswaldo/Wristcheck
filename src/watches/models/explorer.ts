import * as T from 'three'
import {oyster} from '../bracelet-styles.ts'
import type {Fit} from '../bracelet-styles.ts'
import {oysterlock} from '../clasp.ts'
import {buildLugs,traced} from '../case.ts'
import {inscription} from '../dial-print.ts'
import {box,chamfered,coin,flutes,groupAt,handAt,polar,put,slab,tau,wire} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {MAT,adaptLight,canvasTex,sharedStd} from '../materials.ts'
import {appliedCoronet,coronet,gasket,rolexRehaut,wordmarkAt} from '../brands/rolex.ts'
import {fitBand} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI:pi,pow,min}=Math
const {steel:polish,steelSatin:satin,steelHand:handMetal,crystal,chromalight:snow,darkVoid:dark}=MAT
const print=sharedStd({color:0xc3c6c8,metalness:.27,roughness:.49,envMapIntensity:.93,emissive:0x474b50})

// Rolex Explorer 36 (124270-0001). Measured in mm on Rolex's upright-c and raw-dial pictures.
const THICKNESS=11.5,HALF_W=18,HALF_L=21.65,BEZEL=17.7,DIAL_R=13.92,RING_R=14.65,CRYSTAL_R=15.46
const SIDES:Pair[]=[
 [0,18],[2,17.88],[4,17.57],[6,17.11],[8,16.52],[10,15.84],
 [12,15.10],[14,14.31],[16,13.53],[18,12.74],[20,11.96]
]

let dialMat:T.MeshLambertMaterial|undefined
function makeDial(){
 if(dialMat)return dialMat
 dialMat=adaptLight(new T.MeshLambertMaterial({color:0xf2fbff,map:canvasTex(3072,3072,c=>{
  c.translate(1536,1536);c.scale(1536/DIAL_R,1536/DIAL_R)
  const g=c.createRadialGradient(-5,-7,0,0,0,DIAL_R)
  g.addColorStop(0,'#141518');g.addColorStop(1,'#020304')
  c.fillStyle=g;c.fillRect(-DIAL_R,-DIAL_R,DIAL_R*2,DIAL_R*2)
  c.fillStyle='#f6f6f6'
  for(let i=0;i<60;i++){
   if(i!==30){
    const hour=i%5===0,short=i===29||i===31
    const w=hour?.185:.095,far=hour?13.8:13.75,near=12.75,len=short?.38:far-near
    c.save();c.rotate(i*pi/30)
    c.fillRect(-w/2,short?-near-len:-far,w,len)
    c.restore()
   }
  }
  const line=(text:string,y:number,w:number,h:number,weight:number)=>{
   const stroke=h*weight/(100+weight)
   inscription(c,text,y,w-stroke,h-stroke,weight)
  }
  coronet(c,0,-7.28,.90)
  wordmarkAt(c,-5.52,6.18,1.02)
  line('OYSTER PERPETUAL',-4.54,9.56,.58,16)
  line('EXPLORER',-3.66,6.00,.66,18)
  line('SUPERLATIVE CHRONOMETER',4.92,9.38,.55,17)
  line('OFFICIALLY CERTIFIED',5.84,7.22,.55,17)
  coronet(c,0,13.42,.30)
  for(const side of [-1,1]){
   c.save();c.rotate(-side*.120)
   line(side<0?'SWISS':'MADE',13.48,1.94,.36,17)
   c.restore()
  }
 })}))
 dialMat.userData.shared=true
 return dialMat
}

/** Rounded-corner closed polyline with per-vertex corner radii for applied Arabic numerals. */
function roundedPoly(pts:[number,number,number][],scale=1){
 const s=new T.Shape(),n=pts.length
 for(let i=0;i<n;i++){
  const [px,py]=pts[(i-1+n)%n],[cx,cy,rad]=pts[i],[nx,ny]=pts[(i+1)%n]
  const dx1=px-cx,dy1=py-cy,l1=Math.hypot(dx1,dy1)
  const dx2=nx-cx,dy2=ny-cy,l2=Math.hypot(dx2,dy2)
  const cr=Math.min(Math.max(.04,rad*scale),l1*.46,l2*.46)
  const x1=cx+dx1/l1*cr,y1=cy+dy1/l1*cr
  const x2=cx+dx2/l2*cr,y2=cy+dy2/l2*cr
  if(!i)s.moveTo(x1,y1);else s.lineTo(x1,y1)
  s.quadraticCurveTo(cx,cy,x2,y2)
 }
 s.closePath()
 return s
}

/** Extruded 18k white gold numeral with inset Chromalight lume fill on top. */
function numeralShape3(inset:number){
 const W=1.68-inset,H=1.45-inset,t=.60-2*inset,midL=-.44+inset,midY=.05,hook=.60-inset,waist=.15
 const rOut=Math.max(.18,.74-inset*1.1),rIn=Math.max(.08,.34-inset*.5),rTip=Math.max(.06,.14-inset*.3)
 const pts:[number,number,number][]=[
  [-W,H-hook,rTip],[-W,H,rOut*.92],[W,H,rOut],[W,midY+t*.5+waist,rOut*.65],[W-waist,midY,rIn*.7],
  [W,midY-t*.5-waist,rOut*.65],[W,-H,rOut],[-W,-H,rOut*.92],[-W,-H+hook,rTip],[-W+t,-H+hook,rTip],
  [-W+t,-H+t,rIn*.7],[W-t,-H+t,rIn],[W-t,midY-t*.48,rIn],[midL,midY-t*.48,rTip],
  [midL,midY+t*.48,rTip],[W-t,midY+t*.48,rIn],[W-t,H-t,rIn],[-W+t,H-t,rIn*.7],[-W+t,H-hook,rTip]
 ]
 return roundedPoly(pts)
}

function numeralShape6(inset:number){
 const W=1.66-inset,H=1.46-inset,t=.60-2*inset,bowlTop=.20-inset,hook=.38-inset
 const rOut=Math.max(.18,.76-inset*1.1),rIn=Math.max(.08,.34-inset*.5),rTip=Math.max(.06,.14-inset*.3)
 const outer=roundedPoly([
  [W,H-hook,rTip],[W,H,rOut*.85],[-W,H,rOut],[-W,-H,rOut],[W,-H,rOut],[W,bowlTop,rOut*.85],
  [-W+t,bowlTop,rIn*.8],[-W+t,H-t,rIn*.8],[W-t,H-t,rIn*.7],[W-t,H-hook,rTip]
 ])
 const hole=roundedPoly([
  [-W+t,bowlTop-t,rIn],[W-t,bowlTop-t,rIn],[W-t,-H+t,rIn],[-W+t,-H+t,rIn]
 ])
 outer.holes.push(hole)
 return outer
}

function addNumeral(parent:T.Object3D,shapeFn:(inset:number)=>T.Shape,x:number,y:number,rot=0){
 const g=groupAt(parent,x,y,0,rot)
 const goldGeo=new T.ExtrudeGeometry(shapeFn(.07),{
  depth:.38,bevelEnabled:true,bevelSize:.07,bevelThickness:.08,bevelSegments:3,curveSegments:18
 })
 goldGeo.translate(0,0,.04)
 put(g,goldGeo,handMetal)
 const lumeGeo=new T.ExtrudeGeometry(shapeFn(.17),{
  depth:.055,bevelEnabled:false,curveSegments:18
 })
 lumeGeo.translate(0,0,.49)
 put(g,lumeGeo,snow)
}

export function explorer36(a:number,b:number){
 const root=new T.Group()
 const capZ=THICKNESS-2.9

 // Oystersteel case body.
 put(root,polar([
  [.01,0],[HALF_W*.68,0],[HALF_W*.84,1.2],[HALF_W*.96,2.4],[HALF_W,4.8],[HALF_W*.985,capZ],[.01,capZ]
 ]),polish)

 const lugTop=(y:number)=>{
  const t=min(1,y/HALF_L)
  return capZ-3.3*pow(t,2.38)-.62*pow(t,16)
 }
 buildLugs(root,{
  inner:9.5,length:HALF_L,clip:BEZEL-.3,
  edge:traced(SIDES),top:lugTop,bottom:y=>2.4-1.2*(y/HALF_L)**2,
  bevel:.16,fall:.24,face:satin,flank:polish
 })

 // Twinlock crown (6.0 mm diameter, 2.6 mm protrusion, Oystersteel dash under coronet).
 const crown=groupAt(root,HALF_W-.25,0,THICKNESS*.48)
 crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.55,0],[2.55,.36]]),polish)
 const rib=(r:number,z:number,rise=0)=>({valley:[r-.32,z+rise] as Pair,ridge:[r,z] as Pair})
 flutes(crown,24,[rib(2.84,.32,-.12),rib(3.0,.52,-.2),rib(3.0,2.0,.2),rib(2.84,2.18,.12)],polish)
 put(crown,polar([[2.68,2.06],[2.74,2.44],[2.64,2.68],[2.44,2.83],[0,2.85]]),polish)
 const stamp=groupAt(crown,0,.32,2.81)
 stamp.scale.z=.6
 appliedCoronet(stamp,1.34,polish)
 box(crown,polish,0,-1.55,2.88,1.5,.2,.14,.06)

 // Smooth polished sloped bezel (listed inside-out so normals face outward/upward).
 const bz=THICKNESS-2.95,lip=15.58
 put(root,polar([
  [lip-.06,bz+.28],[lip-.06,bz+2.28],[lip,bz+2.34],[lip+.08,bz+2.40],[lip+.22,bz+2.42],
  [lip+.36,bz+2.36],[BEZEL-.20,bz+1.06],[BEZEL-.08,bz+.92],[BEZEL,bz+.72],[BEZEL,bz+.12],[BEZEL-.18,bz]
 ]),polish)

 // Glossy black lacquer dial, rehaut, markers, Mercedes hands, flat sapphire crystal.
 const dialZ=THICKNESS-2.55
 const p=groupAt(root,0,0,dialZ)
 put(p,new T.CircleGeometry(DIAL_R+.04,256),makeDial()).receiveShadow=true
 put(p,polar([[DIAL_R-.02,-.02],[RING_R,1.94]]),rolexRehaut())
 put(p,polar([[RING_R,1.94],[RING_R+.05,2.0],[RING_R+.32,2.02],[RING_R+.36,1.90],[CRYSTAL_R,1.94]]),gasket)

 // Applied 12 o'clock inverted triangle.
 slab(p,[[-1.52,12.28],[1.52,12.28],[0,8.33]],handMetal,.04,.40,.08)
 slab(p,[[-1.24,12.04],[1.24,12.04],[0,8.78]],snow,.46,.05)

 // Applied 3, 6, 9 numerals in 18k white gold with Chromalight lume.
 addNumeral(p,numeralShape3,10.70,0,0)
 addNumeral(p,numeralShape6,0,-10.73,0)
 addNumeral(p,numeralShape6,-10.73,0,pi)

 // Applied baton markers at 1, 2, 4, 5, 7, 8, 10, 11.
 for(let i=1;i<12;i++){
  if(i%3===0)continue
  const marker=groupAt(p,0,0,0,-i*pi/6)
  chamfered(marker,handMetal,10.71,1.36,3.28,.48,.12)
  box(marker,snow,0,10.71,.48,.98,2.90,.07)
 }

 // Mercedes hour hand.
 const hour=handAt(p,'hour',.82,54.8*pi/180)
 const eye=4.75
 slab(hour,[[-.42,-.4],[-.46,5.85],[-.60,6.22],[0,7.92],[.60,6.22],[.46,5.85],[.42,-.4]],handMetal,0,.12,.05)
 box(hour,snow,0,2.30,.19,.64,2.85,.045,.012)
 slab(hour,[[-.30,6.22],[0,7.25],[.30,6.22]],snow,.14,.02)
 coin(hour,handMetal,1.38,.03,.15,0,eye)
 wire(hour,handMetal,1.29,.09,.17,0,eye)
 coin(hour,snow,1.16,.18,.035,0,eye)
 for(let i=0;i<3;i++){
  const ang=i*tau/3
  box(hour,handMetal,.60*sin(ang),eye+.60*cos(ang),.24,.15,1.26,.07).rotation.z=-ang
 }

 // Minute hand.
 const minute=handAt(p,'minute',1.26,-62.7*pi/180)
 slab(minute,[[-.24,-.52],[-.24,1.45],[-.52,1.90],[-.52,10.25],[0,12.25],[.52,10.25],[.52,1.90],[.24,1.45],[.24,-.52]],handMetal,0,.12,.05)
 box(minute,snow,0,5.85,.16,.72,7.80,.055)

 // Lollipop seconds hand.
 const seconds=handAt(p,'seconds',1.72,174*pi/180)
 box(seconds,handMetal,0,4.35,0,.13,16.70,.12)
 box(seconds,print,0,4.35,.065,.07,16.70,.018)
 coin(seconds,handMetal,.42,0,.15,0,-3.50)
 coin(seconds,snow,.62,.02,.11,0,7.22)
 wire(seconds,handMetal,.68,.09,.125,0,7.22)

 // Center pinion stack.
 coin(p,handMetal,.94,.60,.88)
 coin(p,handMetal,.76,1.48,.42)
 wire(p,handMetal,.70,.07,1.90,0,0)
 coin(p,dark,.22,1.91,.07)
 wire(p,polish,.20,.045,1.99,0,0)

 // Flat sapphire crystal (top at z = 2.55 -> total case height = 11.50 mm).
 put(p,polar([[CRYSTAL_R,1.94],[CRYSTAL_R,2.34],[CRYSTAL_R-.05,2.46],[CRYSTAL_R-.16,2.55],[0,2.55]]),crystal).renderOrder=1

 // All-brushed Oyster bracelet (19 mm tapering to 14 mm) with Oysterlock clasp.
 const fit:Fit={top:lugTop,startY:HALF_L-1.1,startZ:2.65,width:19,claspWidth:14,from:CRYSTAL_R-1.4}
 fitBand(root,a,b,(band,a,b)=>oyster(band,a,b,fit,oysterlock(false),false))
 return root
}

export const models:Models={
 'rolex-explorer-36':(a,b)=>explorer36(a,b)
}
