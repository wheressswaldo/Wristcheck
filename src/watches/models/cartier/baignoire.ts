import * as T from 'three'
import {engraving} from '../../clasp.ts'
import {grid,groupAt,handAt,polar,put,slab,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {metal} from '../../metal.ts'
import {MAT,canvasTex,needsPaint,seeded,sharedStd} from '../../materials.ts'
import {layPattern,preparePattern} from '../../patterns.ts'
import {PRINT} from '../../print/baignoire-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models,Prepare} from '../../index.ts'

const {PI:pi,abs,sign,sin,cos,max}=Math
const {lerp}=T.MathUtils

// Baignoire small model, WGBA0007. The plan is measured on the maker's photos of the front
// (38.45 px/mm) and of the dial (112 px/mm), the heights on its side view. All in mm.
/** Half sizes of the case and of the dial opening, and how far their ovals are from ellipses. */
const CASE:Pair=[11.55,15.7],OPENING:Pair=[7.55,12.2],FULL=2.12
const DIAL_Z=4,PINION=.25,STRAP_Y=10.4,STRAP=1.8
const gold=metal('yellowGold','polish'),satin=metal('yellowGold','satin')

/** The case curves: its underside is hollow along the wrist and its front falls toward 12 and 6. */
const along=(y:number)=>(y/CASE[1])**2
const under=(y:number)=>1.1*max(0,1-along(y))
const crest=(y:number)=>6.6-2.6*along(y)
/** A point of an oval at angle `a`. */
const oval=(a:number,[w,h]:Pair):Pair=>{
 const c=cos(a),s=sin(a)
 return [w*sign(c)*abs(c)**(2/FULL),h*sign(s)*abs(s)**(2/FULL)]
}

/* ---------- Dial ---------- */

let dialFace:T.MeshStandardMaterial|undefined
function getDial(){
 const w=OPENING[0]+.2,h=OPENING[1]+.2,W=1024,H=Math.round(W*h/w),scale=W/2/w
 return dialFace??=sharedStd({roughness:.62,metalness:.12,envMapIntensity:.45,map:canvasTex(W,H,c=>{
  c.translate(W/2,H/2);c.scale(scale,scale)
  c.fillStyle='#e6e4dd';c.fillRect(-w,-h,2*w,2*h)
  // Silver with a fine grain.
  const rand=seeded(1958)
  for(let i=0;i<9000;i++){
   c.fillStyle=rand()<.5?'rgba(255,255,255,.55)':'rgba(120,116,104,.18)'
   c.fillRect(-w+2*w*rand(),-h+2*h*rand(),.07,.07)
  }
  // The dial photo is a little narrower than the front photos.
  c.scale(1.03,1);c.fillStyle='#141211';c.fill(new Path2D(PRINT),'evenodd')
 })})
}

/* ---------- Case ---------- */

/** Across the ring from the dial to the underside: share of the way out, share of the height. */
const SECTION:Pair[]=[[0,.56],[0,.855],[.025,.885],[.06,.862],[.1,.875],[.19,.945],[.33,.992],[.48,1],[.65,.96],[.8,.87],[.92,.73],[.985,.56],[1,.42],[.975,.26],[.9,.12],[.76,.025],[.55,0],[.25,0],[0,0]]

function buildCase(root:T.Object3D){
 const section=new T.SplineCurve(SECTION.map(([t,z])=>new T.Vector2(t,z))),rows=section.getSpacedPoints(96)
 put(root,grid(180,96,(u,v)=>{
  const a=u*tau,from=oval(a,OPENING),to=oval(a,CASE),p=rows[Math.round(v*96)]
  const x=lerp(from[0],to[0],p.x),y=lerp(from[1],to[1],p.x)
  return [x,y,lerp(under(y),crest(y),p.y)]
 }),gold)
 // The floor under the movement.
 put(root,grid(96,12,(u,v)=>{
  const [x,y]=oval(u*tau,OPENING),k=1-v
  return [x*k,y*k,under(y*k)]
 }),satin)

 // A curved plate with four screws closes the back between the two strap ends.
 const [px,py]=[7.7,9.2],face=(y:number)=>under(y)-.35
 const half=(y:number)=>px-.2+Math.sqrt(max(0,.04-max(0,abs(y)-py+.2)**2))
 put(root,grid(2,48,(u,v)=>{const y=(2*v-1)*py;return [(1-2*u)*half(y),y,face(y)]}),gold)
 const rim=Array.from({length:49},(_,i)=>(i/24-1)*py)
 const edge:Pair[]=[...rim.map((y):Pair=>[half(y),y]),...[...rim].reverse().map((y):Pair=>[-half(y),y])]
 edge.push(edge[0])
 put(root,grid(edge.length-1,1,(u,v)=>{const [x,y]=edge[Math.round(u*(edge.length-1))];return [x,y,face(y)+v*.4]}),gold)

 const back=groupAt(root,0,0,0);back.rotation.y=pi
 const plate=new T.PlaneGeometry(2*px,2*py,2,48),{position}=plate.attributes
 for(let i=0;i<position.count;i++)position.setZ(i,.015-face(position.getY(i)))
 put(back,plate,engraved())
 for(const x of [-1,1])for(const y of [-1,1]){
  const seat=groupAt(back,x*6.4,y*7.6,-face(7.6)+.01)
  put(seat,polar([[.5,0],[.45,.08],[.3,.14],[0,.15]]),gold)
  const slot=put(seat,new T.BoxGeometry(.75,.13,.04),MAT.darkVoid,0,0,.15)
  slot.rotation.z=.6*x+.4*y
 }
}
let engravedMat:T.Material|undefined
const engraved=()=>engravedMat??=engraving(15.4,18.4,c=>{
 c.fillStyle='rgba(92,62,20,.95)';c.textAlign='center';c.textBaseline='middle'
 // The lines run across the case, "Cartier" at the 12 end.
 c.scale(.01,.01)
 c.font='italic 330px "Snell Roundhand","Segoe Script",cursive';c.fillText('Cartier',0,-480)
 c.font='105px Arial,sans-serif'
 for(const [text,y] of [['WATER RESISTANT',-90],['000000XX  4194',90],['SWISS MADE',270],['⚜ Au750 ⚜',450]] as const)c.fillText(text,0,y,1050)
},0xffffff)

function buildCrown(root:T.Object3D){
 const crown=groupAt(root,CASE[0]-.25,0,3.3)
 crown.rotation.y=pi/2
 // Beads against the case, a plain collar, then the sapphire cabochon.
 put(crown,polar([[1.5,0],[1.5,.3]]),gold)
 put(crown,polar([[1.6,.2],[2.05,.25],[2.22,.45],[2.22,.75],[2.05,.95],[1.6,1]],16,.26,undefined,.5),gold)
 put(crown,polar([[1.8,.95],[1.84,1.05],[1.72,1.7],[1.55,1.82],[1.36,1.8],[1.36,1.65]]),gold)
 put(crown,polar([[0,2.75],[.35,2.72],[.75,2.6],[1.12,2.35],[1.32,2],[1.36,1.7]]),MAT.blueCabochon)
}

/* ---------- Strap ---------- */

/** Cartier's ardillon buckle: leaf-shaped arms, a round arch inside and a point outside. */
function buckleFrame(inner:number){
 const s=new T.Shape()
 s.moveTo(-inner,-5)
 s.bezierCurveTo(-inner-.9,-5.3,-inner-1.1,-4.4,-inner-.9,-3.6)
 s.bezierCurveTo(-inner-1.7,0,-inner-1.6,4,-inner-.7,6.2)
 s.bezierCurveTo(-inner,7.8,-1.4,7.6,0,9)
 s.bezierCurveTo(1.4,7.6,inner,7.8,inner+.7,6.2)
 s.bezierCurveTo(inner+1.6,4,inner+1.7,0,inner+.9,-3.6)
 s.bezierCurveTo(inner+1.1,-4.4,inner+.9,-5.3,inner,-5)
 s.lineTo(inner,3.4)
 s.bezierCurveTo(inner,7,-inner,7,-inner,3.4)
 s.closePath()
 return s
}

const LEATHER=['alligator',768,1536] as const
let strapMat:T.MeshStandardMaterial|undefined,liningMat:T.Material|undefined
/** Half-matt taupe alligator without stitching. */
function strapFinish(){
 const paint=(relief:boolean)=>canvasTex(768,1536,c=>{
  layPattern(c,LEATHER,true)
  if(!relief){c.globalCompositeOperation='multiply';c.fillStyle='#cfaa86';c.fillRect(0,0,768,1536);c.globalCompositeOperation='source-over';c.fillStyle='rgba(150,118,90,.5)';c.fillRect(0,0,768,1536)}
 })
 const map=paint(false),bumpMap=paint(true)
 bumpMap.colorSpace=T.NoColorSpace
 for(const t of [map,bumpMap]){t.wrapT=T.RepeatWrapping;t.repeat.set(.45,1.4)}
 return sharedStd({map,bumpMap,bumpScale:.7,roughness:.52,envMapIntensity:.5,side:T.DoubleSide})
}

export function baignoire(a:number,b:number){
 const root=new T.Group()
 buildCase(root)

 const face=new T.ShapeGeometry(new T.Shape(Array.from({length:96},(_,i)=>new T.Vector2(...oval(i/96*tau,[OPENING[0]+.05,OPENING[1]+.05])))))
 const {position,uv}=face.attributes,w=OPENING[0]+.2,h=OPENING[1]+.2
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/(2*w),.5+position.getY(i)/(2*h))
 put(root,face,getDial(),0,0,DIAL_Z).receiveShadow=true

 // Blued sword hands, set at 10:08 as in the photo.
 const p=groupAt(root,0,PINION,DIAL_Z)
 for(const [name,z,angle,reach,wide,half] of [['hour',.3,48.5,4.5,3.7,.27],['minute',.5,-48,6.35,5.2,.2]] as const){
  const hand=handAt(p,name,z,angle*pi/180)
  slab(hand,[[-.16,0],[-half,wide],[0,reach],[half,wide],[.16,0]],MAT.bluedHand,0,.08,.02)
  put(hand,polar([[.92,0],[.92,.1],[.86,.14],[0,.14]]),MAT.bluedHand)
 }
 put(p,polar([[.22,.62],[.22,.7],[.16,.74],[0,.75]]),MAT.steel)

 // A domed sapphire that meets the inner lip of the ring.
 put(root,grid(96,12,(u,v)=>{
  const [x,y]=oval(u*tau,[OPENING[0]+.02,OPENING[1]+.02]),k=1-v,lip=lerp(under(y),crest(y),.855)
  return [x*k,y*k,lerp(6.85,lip,k*k)]
 }),MAT.crystal).renderOrder=1

 buildCrown(root)
 const material=strapMat??=strapFinish(),lining=liningMat??=sharedStd({color:0xa79d90,roughness:.75,envMapIntensity:.4,side:T.DoubleSide})
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,STRAP_Y,.9,1.5)),width:10.5,buckleWidth:9,thick:STRAP,padding:.2,rolled:true,material,lining,
  // Cartier's ardillon buckle: the far bar swells into a point.
  buckle:{metal:gold,bow:()=>0,bar:1.6,depth:1.7,frame:{shape:buckleFrame,rim:.45,reach:7}}
 }))
 return root
}

export const models:Models={
 'cartier-baignoire-small':baignoire
}
export const prepare:Prepare=()=>needsPaint(strapMat?.map)?preparePattern(LEATHER):undefined
