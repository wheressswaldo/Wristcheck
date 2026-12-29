import * as T from 'three'
import {engraving} from '../../clasp.ts'
import {box,grid,groupAt,handAt,polar,put,slab} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {metal} from '../../metal.ts'
import {MAT,canvasTex,seeded,sharedStd} from '../../materials.ts'
import {BACK,OPENING,OUTER,PRINT} from '../../print/crash-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'

const {PI:pi,abs,sign,sin,cos,max}=Math

// Cartier Crash WGCH0006, the yellow gold one made for the Bond Street boutique. The plan is traced
// from a straight front photo (54.3 px/mm), the heights read from the crown side. All in mm.
/** The rim crest is highest in the middle and falls toward both tips, to follow the wrist. */
const TOP=7.6,FALL=4.4,REACH=20
/** Below the crest: the glass edge and the dial. */
const SEAT=1.55,DEPTH=2.4
const top=(y:number)=>TOP-FALL*(y/REACH)**2
const dialZ=(y:number)=>top(y)-DEPTH
const gold=metal('dayDateYellow','polish'),satin=metal('dayDateYellow','satin')
const N=OUTER.length

/* ---------- Dial ---------- */

const BOX={x0:-10,x1:10,y0:-18.5,y1:16.5}
let dialFace:T.MeshStandardMaterial|undefined
function getDial(){
 const W=1100,H=Math.round(W*(BOX.y1-BOX.y0)/(BOX.x1-BOX.x0)),scale=W/(BOX.x1-BOX.x0)
 return dialFace??=sharedStd({roughness:.55,metalness:.02,envMapIntensity:.34,side:T.DoubleSide,map:canvasTex(W,H,c=>{
  c.fillStyle='#e2e1dc';c.fillRect(0,0,W,H)
  // The silvered grain.
  const rand=seeded(4127)
  for(let i=0;i<9000;i++){
   c.fillStyle=rand()<.5?'rgba(255,255,255,.35)':'rgba(120,118,112,.10)'
   c.fillRect(rand()*W,rand()*H,2,2)
  }
  c.translate(-BOX.x0*scale,BOX.y1*scale);c.scale(scale,scale)
  c.fillStyle='#14161c';c.fill(new Path2D(PRINT),'evenodd')
 })})
}

/** A sheet across an outline: rings from the pinion out, `z` by place and share of the way out. */
function sheet(outline:Pair[],rings:number,z:(x:number,y:number,v:number)=>number,uv=false){
 const n=outline.length
 const g=grid(n,rings,(u,v)=>{
  const [x,y]=outline[Math.round(u*n)%n],k=max(v,.001)
  return [x*k,y*k,z(x*k,y*k,v)]
 })
 if(uv){
  const p=g.getAttribute('position'),t=g.getAttribute('uv')
  for(let i=0;i<p.count;i++)t.setXY(i,(p.getX(i)-BOX.x0)/(BOX.x1-BOX.x0),(p.getY(i)-BOX.y0)/(BOX.y1-BOX.y0))
 }
 return g
}

/* ---------- Case ---------- */

/** A place between the silhouette (s = 0) and the opening (s = 1). */
const between=(i:number,s:number):Pair=>{
 const [ox,oy]=OUTER[i%N],[ix,iy]=OPENING[i%N]
 return [ox+(ix-ox)*s,oy+(iy-oy)*s]
}
/** How deep the flank reaches: the tips are thinner than the middle. */
const base=(y:number)=>.25*max(0,(abs(y)-11)/9)**2
/** Cross section of the rim as [share of the way in, height], from the back to the dial. */
function section(y:number):Pair[]{
 const t=top(y),b=base(y),h=t-b
 // The middle case stands back from the upper one, with a seam between them.
 return [
  [.4,.5],[.35,.12],[.22,.14+b*.5],[.17,b+h*.22],[.17,b+h*.34],[.11,b+h*.35],[.035,b+h*.4],[0,b+h*.56],[.025,b+h*.71],[.09,b+h*.83],[.2,b+h*.93],
  // One broad soft roll, then a smooth slope to the glass.
  [.32,t-.04],[.43,t],[.56,t-.12],[.68,t-.4],[.8,t-.75],[.9,t-1.12],[.96,t-SEAT+.14],[1,t-SEAT],[1.02,t-SEAT-.12],[1,t-DEPTH-.15]
 ]
}
const ROWS=section(0).length

function buildCase(root:T.Object3D){
 put(root,grid(N,(ROWS-1)*2,(u,v)=>{
  const i=Math.round(u*N)%N,at=v*(ROWS-1),j=Math.min(ROWS-2,Math.floor(at)),f=at-j
  const [,iy]=between(i,.3),rows=section(iy)
  const [s0,z0]=rows[j],[s1,z1]=rows[j+1],[x,y]=between(i,s0+(s1-s0)*f)
  // The rim is pinched between 10 and 11 o'clock.
  const near=Math.exp(-(((x+6.3)**2+(y-6.2)**2)/5)),share=s0+(s1-s0)*f
  return [x,y,z0+(z1-z0)*f-near*.75*Math.exp(-(((share-.45)/.2)**2))]
 }),gold)
 // The small bar across the rim at the top tip.
 const tip=between(0,.6)
 box(root,gold,tip[0],tip[1]-.15,top(tip[1])-.3,.3,1.3,.4,.1)
 // Screws of the strap bars in the flanks.
 for(const [want,side] of [[9,1],[-9.5,1],[9.5,-1],[-9,-1]]){
  let best=0,gap=99
  for(let i=0;i<N;i++)if(sign(OUTER[i][0])===side&&abs(OUTER[i][1]-want)<gap){best=i;gap=abs(OUTER[i][1]-want)}
  const [x,y]=OUTER[best],[ax,ay]=OUTER[(best+1)%N],[bx,by]=OUTER[(best+N-1)%N]
  const out=new T.Vector3(-(ay-by),ax-bx,0).normalize()
  const z=base(y)+(top(y)-base(y))*.36
  const seat=groupAt(root,x-out.x*.03,y-out.y*.03,z)
  seat.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),out)
  put(seat,polar([[.55,-.1],[.5,.06],[.4,.1],[0,.11]]),gold)
  box(seat,MAT.darkVoid,0,0,.11,.82,.13,.03,.01).rotation.z=side*want*.13
 }
}

/** The plate of the back as seen from behind: square corners, straight ends and bowed sides. */
function plateShape(){
 const s=new T.Shape()
 s.moveTo(-5.3,10.9);s.lineTo(5.7,10.9)
 s.bezierCurveTo(6.6,7.6,8.9,4.6,9.1,.6)
 s.bezierCurveTo(9.1,-3.6,7.4,-6.6,6.3,-9.6)
 s.lineTo(-5.6,-9.6)
 s.bezierCurveTo(-6.4,-6.4,-7.6,-4.6,-7.6,-.4)
 s.bezierCurveTo(-7.5,4.4,-6.2,7.4,-5.3,10.9)
 return s
}
/** The back: a satin plate between polished flanks, with open recesses for the strap bars beyond it. */
function buildBack(root:T.Object3D){
 // The polished floor of the case, sunk inside the rim.
 const floor=sheet(OUTER.map((_,i):Pair=>{const [x,y]=between(i,.38);return [-x,y]}).reverse(),18,(_,y,v)=>-(.52+.3*(y/REACH)**2+.12*(1-v*v)))
 // Turned about Y, so that it faces the wrist.
 put(root,floor,gold).rotation.y=pi
 const face=groupAt(root,0,0,.5);face.rotation.y=pi
 put(face,new T.ExtrudeGeometry(plateShape(),{depth:.28,bevelSize:.14,bevelThickness:.08,bevelOffset:-.14,bevelSegments:3,curveSegments:24}),satin,0,0,0)
 for(const [x,y] of [[-4.55,9.75],[4.75,9.75],[-4.75,-8.55],[4.6,-8.55]] as Pair[]){
  const seat=groupAt(face,x,y,.37)
  put(seat,polar([[.62,0],[.56,.02],[.5,0]]),MAT.darkVoid)
  put(seat,polar([[.5,0],[.46,.06],[.38,.08],[0,.09]]),gold)
  box(seat,MAT.darkVoid,0,0,.08,.8,.12,.03,.01).rotation.z=x*y*.05
 }
 put(face,new T.PlaneGeometry(12,20),engraved(),0,0,.39)
}
let engravedMat:T.Material|undefined
const engraved=()=>engravedMat??=engraving(12,20,c=>{c.fillStyle='rgba(122,84,30,.92)';c.fill(new Path2D(BACK),'evenodd')})

let stone:T.Material|undefined
const sapphire=()=>stone??=sharedStd({color:0x070d2c,roughness:.12,metalness:.2,envMapIntensity:1})

function buildCrown(root:T.Object3D){
 let edge=0
 for(const [x,y] of OUTER)if(abs(y)<.6&&x>edge)edge=x
 const crown=groupAt(root,edge-.3,.15,3.1)
 crown.rotation.y=pi/2
 // A ring of small beads against the case, a short drum and the sapphire.
 put(crown,polar([[.9,-.5],[1.05,-.1],[1.05,.2]]),gold)
 for(let i=0;i<22;i++){
  const a=i/22*2*pi
  put(crown,new T.SphereGeometry(.24,10,8),gold,cos(a)*1.9,sin(a)*1.9,.55)
 }
 put(crown,polar([[1.2,.12],[1.82,.3],[1.86,.75],[1.66,.9],[1.62,1.55],[1.5,1.72],[1.26,1.74],[1.26,1.5]]),gold)
 put(crown,polar([[0,2.7],[.38,2.66],[.74,2.5],[1,2.24],[1.17,1.9],[1.22,1.55]]),sapphire())
}

/* ---------- Strap ---------- */

let strapMat:T.MeshStandardMaterial|undefined,liningMat:T.Material|undefined
/** Smooth tan calf with a fine grain, sewn tone on tone. */
function strapFinish(){
 const paint=(relief:boolean)=>canvasTex(512,1024,c=>{
  c.fillStyle=relief?'#808080':'#96450f';c.fillRect(0,0,512,1024)
  const rand=seeded(1967)
  for(let i=0;i<7000;i++){
   c.fillStyle=rand()<.5?(relief?'rgba(255,255,255,.14)':'rgba(205,122,62,.20)'):(relief?'rgba(0,0,0,.14)':'rgba(96,42,12,.16)')
   c.beginPath();c.arc(rand()*512,rand()*1024,1+rand()*3,0,2*pi);c.fill()
  }
  for(const x of [46,466])for(let y=0;y<1024;y+=64){
   c.fillStyle=relief?'#404040':'rgba(84,36,10,.75)';c.fillRect(x-4,y,8,64)
   c.strokeStyle=relief?'#d8d8d8':'#c98a55';c.lineWidth=8;c.lineCap='round'
   c.beginPath();c.moveTo(x-3,y+14);c.lineTo(x+3,y+52);c.stroke()
  }
 })
 const map=paint(false),bumpMap=paint(true)
 bumpMap.colorSpace=T.NoColorSpace
 for(const t of [map,bumpMap]){t.wrapT=T.RepeatWrapping;t.repeat.set(1,2)}
 return sharedStd({map,bumpMap,bumpScale:1,roughness:.55,envMapIntensity:.45,side:T.DoubleSide})
}
const liningFinish=()=>sharedStd({color:0x9a8a73,roughness:.72,envMapIntensity:.4,side:T.DoubleSide})

/** The bent frame of the Crash's buckle: a waved far bar, and two arms that curl in past the pivot. */
const crashFrame={reach:3.4,under:4.6,rim:.42,sink:()=>-1.5,shape(inner:number){
 const w=inner+1.4,shape=new T.Shape(),hole=new T.Path()
 shape.moveTo(-inner+1.7,-9.4)
 shape.quadraticCurveTo(-w,-10,-w,-7.6)
 shape.quadraticCurveTo(-w+.45,-2,-w-.1,1.5)
 shape.quadraticCurveTo(-w-.2,4.6,-w*.66,5)
 shape.bezierCurveTo(-w*.35,5.4,-w*.2,4,w*.15,4.4)
 shape.bezierCurveTo(w*.45,4.7,w*.55,5.7,w*.82,5.2)
 shape.quadraticCurveTo(w+.25,4.7,w,2.4)
 shape.quadraticCurveTo(w-.4,-2,w,-7.6)
 shape.quadraticCurveTo(w,-10,inner-1.7,-9.4)
 // The open ends curl in, and a thin bar crosses above them.
 shape.quadraticCurveTo(inner-2,-8.4,inner-1.4,-8.3)
 shape.quadraticCurveTo(inner,-8.4,inner,-7)
 shape.lineTo(inner,-2.9);shape.lineTo(-inner,-2.9);shape.lineTo(-inner,-7)
 shape.quadraticCurveTo(-inner,-8.4,-inner+1.4,-8.3)
 shape.quadraticCurveTo(-inner+2,-8.4,-inner+1.7,-9.4)
 shape.closePath()
 hole.moveTo(-inner,-1.8);hole.lineTo(-inner,2.5);hole.quadraticCurveTo(0,3.5,inner,2.5);hole.lineTo(inner,-1.8);hole.closePath()
 shape.holes.push(hole)
 return shape
}}

export function crash(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildBack(root)

 put(root,sheet(OPENING,28,(_,y)=>dialZ(y),true),getDial()).receiveShadow=true

 // Blued sword hands, set as in the photo.
 const p=groupAt(root,0,0,dialZ(0))
 for(const [name,z,angle,reach,wide,half,neck,hub] of [['hour',.28,47.8,4.45,3.5,.26,.14,.87],['minute',.46,-67.5,6.05,4.9,.23,.12,.72]] as const){
  const hand=handAt(p,name,z,angle*pi/180)
  slab(hand,([[-neck,0],[-half,wide],[0,reach],[half,wide],[neck,0]] as Pair[]),MAT.bluedHand,0,.07,.02)
  put(hand,polar([[hub,0],[hub,.09],[hub-.05,.12],[0,.12]]),MAT.bluedHand)
 }
 put(p,polar([[.2,.55],[.2,.66],[.16,.69],[0,.7]]),MAT.steel)

 // The crystal is bent with the case and domed over the dial.
 const glass=(x:number,y:number):number=>{
  // The dome rises by the distance from the edge, so it has no fold where the outline bends in.
  let near=99,soft=0
  for(const [ex,ey] of OPENING){const d=Math.hypot(x-ex,y-ey);near=Math.min(near,d);soft+=Math.exp(-d*2.5)}
  const d=max(0,Math.min(near,-Math.log(soft)/2.5+1.2)),k=1-Math.min(1,d/4.5)
  return top(y)-SEAT+.75*(1-k*k)
 }
 put(root,sheet(OPENING,30,glass),MAT.crystal).renderOrder=1

 buildCrown(root)

 // The bar at each end, in the hollow of the back.
 for(const sy of [-1,1]){
  const knuckle=put(root,new T.CylinderGeometry(.55,.55,4.8,20),gold,.3,sy*11.3,.3)
  knuckle.rotation.z=pi/2
 }
 const thick=2.1,material=strapMat??=strapFinish(),lining=liningMat??=liningFinish()
 fitBand(root,a,b,(band,a,b)=>{
  // The strap sits a little toward the crown, under the widest part of the case.
  band.position.x=.4
  buildStrap(band,{
  path:new BandPath(wristCurve(a,b,11.6,-1.15,1.5)),width:12.8,buckleWidth:11.6,thick,padding:.1,rolled:true,material,lining,
  loops:[],holes:{pitch:1,before:0,after:0,from:999,shape:()=>new T.PlaneGeometry(0,0)},
   deployant:{metal:gold,matt:satin,folds:1,length:30,buttons:false},
  buckle:{metal:gold,bow:()=>2.2,bar:1.5,depth:1.6,frame:crashFrame}
  })
 })
 return root
}

export const models:Models={
 'cartier-crash':crash
}
