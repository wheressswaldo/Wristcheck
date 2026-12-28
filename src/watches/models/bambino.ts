import * as T from 'three'
import {calendarTex,figures} from '../calendar.ts'
import {buildLugs,traced} from '../case.ts'
import {engraving} from '../clasp.ts'
import {pathRecess} from '../engraving.ts'
import {coin,facets,facing,flutes,grid,groupAt,handAt,polar,put,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {metal} from '../metal.ts'
import {MAT,canvasTex,needsPaint,sharedStd} from '../materials.ts'
import {AUTOMATIC,CODE,CREST,NAME,NUMBERS,RED,RESIST,SHADE} from '../print/orient-print.ts'
import {layPattern,preparePattern} from '../patterns.ts'
import {buildStrap} from '../strap.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models,Prepare} from '../index.ts'

const {sin,cos,PI:pi,min,max,hypot,sqrt,atan}=Math
const {lerp}=T.MathUtils
const {steel,steelSatin}=MAT
const violet=metal('violet','hand')

// Orient Bambino Version 2, FAC00009N0. The plan is measured on the maker's front photo and the heights
// on its photo of the crown side, in millimetres.

const DIAL=17.05,CROWN_Z=6.2
/** The dial is nearly level in the middle and falls away toward its edge. */
const TOP=8.35,DROP=1.15,BEND=2.4
const dome=(r:number)=>TOP-DROP*(r/DIAL)**BEND
const slope=(r:number)=>DROP*BEND/DIAL*(r/DIAL)**(BEND-1)
/** A place on the dial, lying on its curve. Y points outward, or toward the pinion when `inward`. */
function seat(root:T.Object3D,r:number,hour:number,inward=false){
 const t=hour*pi/6,turn=groupAt(root,r*sin(t),r*cos(t),dome(r),-t+(inward?pi:0))
 const g=groupAt(turn)
 g.rotation.x=(inward?1:-1)*atan(slope(r))
 return g
}

/* ---------- Case ---------- */

const BAND=20.25
const edge=traced([[12.9,15.55],[13.6,14.97],[14.4,14.45],[15.5,13.96],[17.5,13.22],[19.5,12.57],[21.5,11.98],[23.4,11.45]])
const lugTop=traced([[0,6.98],[14,6.98],[16.5,6.93],[18,6.75],[19.5,6.3],[21.4,5.05],[22.6,3.85],[23.4,2.95]])
const lugFloor=traced([[0,3.6],[14,3.6],[17.4,3.5],[18.9,3],[20.5,1.85],[22.2,1.5],[23.4,1.6]])

function buildCase(root:T.Object3D){
 // Middle of the case. The flank is cut flat behind the crown.
 const side:Pair[]=[[18.9,7.05],[20.02,7.05],[20.17,7],[BAND,6.88],[BAND,3.55],[20.17,3.42],[20,3.36],[18.6,3.36]]
 for(const [from,to,material] of [[0,3,steel],[3,4,steelSatin],[4,7,steel]] as const)
  put(root,facing(grid(320,to-from,(u,v)=>{
   const [r,z]=side[Math.round(from+v*(to-from))],t=u*tau
   return [min(19.96,r*sin(t)),r*cos(t),z]
  }),[0,0,from===4?-1:1]),material)
 buildLugs(root,{
  inner:10.5,length:23.4,clip:19.4,tip:.3,rake:.45,bevel:.1,fall:.16,belly:0,
  edge:y=>y<12.9?sqrt(20.2**2-y*y)-.02:edge(y),top:lugTop,bottom:lugFloor,face:steel,flank:steelSatin,edgeFinish:steel
 })
 // The bezel stands on a groove, slopes gently and rolls over at its edge.
 put(root,polar([[18.02,8.2],[18.06,8.62],[18.14,8.72],[18.3,8.73],[18.6,8.66],[19,8.52],[19.3,8.36],[19.55,8.15],[19.72,7.9],[19.78,7.68],[19.72,7.5],[19.55,7.38],[19.3,7.34],[19.25,7.04]]),steel)
 buildCrown(root)
}

function buildCrown(root:T.Object3D){
 const crown=groupAt(root,19.6,0,CROWN_Z)
 crown.rotation.y=pi/2
 put(crown,polar([[1.9,-.3],[1.95,.42],[2.1,.6],[3.02,1.62]]),steelSatin)
 flutes(crown,40,[
  {valley:[3.02,1.6],ridge:[3.02,1.6]},{valley:[3.06,1.75],ridge:[3.3,1.8]},
  {valley:[3.06,2.75],ridge:[3.3,2.7]},{valley:[3.0,2.86],ridge:[3.0,2.86]}
 ],steel)
 put(crown,polar([[3,2.86],[2.85,2.98],[2.64,3.22],[2.6,3.3],[2.6,3.46],[2.52,3.57],[2.38,3.6],[2.32,3.55],[2.26,3.6],[1.6,3.7],[.01,3.74]]),steel)
}

/* ---------- Back ---------- */

const backMark=()=>engraving(29,29,c=>{
 const ink='rgba(70,68,66,.75)'
 // It reads with 6 o'clock up.
 c.rotate(pi)
 c.fillStyle=c.strokeStyle=ink
 const arc=(text:string,middle:number)=>{
  c.font='500 1.15px Arial,Helvetica,sans-serif';c.textAlign='center';c.textBaseline='middle'
  const step=.074
  for(const [i,ch] of [...text].entries()){
   c.save();c.rotate(middle+(i-(text.length-1)/2)*step);c.translate(0,-12);c.fillText(ch,0,0);c.restore()
  }
 }
 arc('MADE IN THAILAND',.0);arc('STAINLESS STEEL',-1.22);arc('AC00-C1-E',1.35)
 arc('WATER RESISTANT',-2.5);arc('EPSON',2.6)
 // Medallion: fine lines behind the crest and the name.
 c.lineWidth=.07
 for(const r of [6.9,7.2]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 c.save();c.beginPath();c.arc(0,0,6.85,0,tau);c.clip()
 c.globalAlpha=.4
 for(let y=-6.8;y<7;y+=.3)c.fillRect(-7,y,14,.12)
 c.restore()
 c.save();c.scale(1.95,1.95);c.translate(-.02,5.72)
 for(const [path,fill] of [[CREST,'#d8d6d4'],[SHADE,ink],[NAME,'#4b4947'],[AUTOMATIC,ink]] as const){c.fillStyle=fill;c.fill(new Path2D(path),'evenodd')}
 c.restore()
},0xe2e0df)

let backMat:T.Material|undefined
function buildBack(root:T.Object3D){
 put(root,polar([[.01,0],[14.35,0],[14.6,.05],[14.8,.18],[18.15,2.72],[18.28,2.9],[18.28,3.1],[18.6,3.1],[18.6,3.4]]),steel)
 const mark=put(root,new T.CircleGeometry(14.3,96),backMat??=backMark(),0,0,-.012)
 mark.rotation.y=pi
 // Six notches for the case opener, cut into the slope.
 const tilt=Math.atan2(2.54,3.35)
 for(let i=0;i<6;i++){
  const t=(i+.5)*tau/6,at=groupAt(root,17.25*sin(t),17.25*cos(t),2.04,-t),notch=groupAt(at)
  notch.rotation.x=pi+tilt
  put(notch,new T.PlaneGeometry(2.1,1.35),MAT.darkVoid,0,0,.012)
  put(notch,new T.PlaneGeometry(1.86,1.05),steelSatin,0,.03,.024)
 }
}

/* ---------- Dial ---------- */

const INK='#2b2618',CREAM='#e8ddc4'
const WINDOW={x:10.62,w:2.85,h:2}
let faces:{dial:T.Material;date:T.Material;wall:T.Material;rim:T.Material;shade:T.Material;red:T.Material}|undefined
function finishes(){
 const map=canvasTex(3072,3072,c=>{
  c.translate(1536,1536);c.scale(1536/DIAL,1536/DIAL)
  c.fillStyle=CREAM;c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
  c.fillStyle=c.strokeStyle=INK
  // Minutes with quarters inside, plain minutes outside.
  c.lineWidth=.12
  for(const r of [14.7,15.74]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
  for(let i=0;i<240;i++){
   c.save();c.rotate(i*tau/240)
   const w=i%20===0?.2:.11
   c.fillRect(-w/2,-14.7,w,i%20&&i%4===0?1.27:.42)
   if(i%4===0){const v=i%20===0?.23:.12;c.fillRect(-v/2,-15.74,v,.47)}
   c.restore()
  }
  for(const path of [NAME,AUTOMATIC,RESIST,NUMBERS])c.fill(new Path2D(path),'evenodd')
  c.globalAlpha=.8;c.fill(new Path2D(CODE),'evenodd');c.globalAlpha=1
  // The window is cut out.
  c.clearRect(WINDOW.x-WINDOW.w/2,-WINDOW.h/2,WINDOW.w,WINDOW.h)
 })
 const date=calendarTex(512,384,{date:8},(c,roll)=>{
  c.fillStyle='#d9d9da';c.fillRect(0,0,512,384)
  c.translate(256,192);c.scale(150,150)
  c.strokeStyle='#211e18';c.lineWidth=.18
  // A wide eight, larger below.
  roll('date',[-1.71,-1.28,3.42,2.56],(value,posed)=>{
   if(posed)for(const [y,rx,ry] of [[-.36,.79,.36],[.38,.9,.42]]){c.beginPath();c.ellipse(0,y,rx,ry,0,0,tau);c.stroke()}
   else figures(c,value,{x:0,y:.04,height:1.7,pen:.18,one:1.95,two:2.5})
  })
 })
 const rim=canvasTex(16,256,c=>{
  // The thick edge of the crystal: the dial shines through it, then a pale band and a dim seam.
  const g=c.createLinearGradient(0,256,0,0)
  for(const [at,color] of [[0,'#e6dcc6'],[.2,'#ece7da'],[.36,'#c9c6ba'],[.52,'#dcd8ca'],[.7,'#c5bfa8'],[.86,'#a39e88'],[1,'#77735f']] as const)g.addColorStop(at,color)
  c.fillStyle=g;c.fillRect(0,0,16,256)
 })
 return {
  dial:sharedStd({map,alphaTest:.5,roughness:.55,metalness:0,envMapIntensity:.35}),
  date:sharedStd({map:date,roughness:.6,envMapIntensity:.35}),
  wall:sharedStd({color:CREAM,roughness:.6,envMapIntensity:.35,side:T.DoubleSide}),
  rim:sharedStd({map:rim,roughness:.3,metalness:.05,envMapIntensity:.7,side:T.DoubleSide}),
  shade:sharedStd({color:0x47463f,roughness:.5,metalness:.4,envMapIntensity:.6}),
  red:sharedStd({color:0xc93a22,roughness:.35,envMapIntensity:.5})
 }
}

const STROKE=.35
/** Applied strokes in polished steel, each a flat bar with a fine bevel. Points are [x, y] on the dial's tangent. */
function strokes(parent:T.Object3D,shapes:Pair[][]){
 for(const points of shapes){
  const shape=new T.Shape(points.map(p=>new T.Vector2(...p)))
  put(parent,new T.ExtrudeGeometry(shape,{depth:.24,bevelThickness:.05,bevelSize:.035,bevelOffset:-.035,bevelSegments:2}),MAT.steelHand,0,0,-.03)
 }
}
const bar=(x:number,h:number,w=STROKE):Pair[]=>[[x-w/2,-h],[x+w/2,-h],[x+w/2,h],[x-w/2,h]]
/** A slanted stroke, cut level at both ends. */
const lean=(from:number,to:number,h:number,w:number):Pair[]=>[[from-w/2,-h],[from+w/2,-h],[to+w/2,h],[to-w/2,h]]

function buildMarkers(root:T.Object3D){
 const H=1.33,R=11.27
 for(const hour of [1,5,7,9,11])strokes(seat(root,hour===9?11.35:R,hour),[bar(0,H)])
 // Tops point outward from 9 to 3 and to the pinion below.
 strokes(seat(root,11.23,0),[lean(-.05,-1.37,H,.42),lean(-1.42,-.18,H,.34),bar(.77,H),bar(1.53,H)])
 strokes(seat(root,11.38,2),[bar(-.4,H),bar(.4,H)])
 strokes(seat(root,11.38,10),[lean(.58,-.62,H,.42),lean(-.62,.58,H,.34)])
 strokes(seat(root,11.38,4,true),[-1.07,-.36,.36,1.07].map(x=>bar(x,H,.32)))
 const vee=(x:number):Pair[]=>[[x-.17,-H],[x+.17,-H],[x+.92,H],[x+.6,H],[x+.02,-H+1],[x-.58,H],[x-.92,H]]
 strokes(seat(root,11.27,6,true),[vee(-.36),bar(1.15,H)])
 strokes(seat(root,11.42,8,true),[vee(-1.06),...[.3,1.04,1.78].map(x=>bar(x,H,.33))])
}

function buildDial(root:T.Object3D){
 const {dial,date,wall,rim,shade,red}=faces??=finishes(),n=48
 const plate=polar([...Array(n+1)].map((_,i):Pair=>{const r=max(.001,DIAL*i/n);return [r,dome(r)]})),{position:p,uv}=plate.attributes
 for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/(2*DIAL),.5+p.getY(i)/(2*DIAL))
 put(root,plate,dial).castShadow=false
 put(root,polar([[DIAL-.02,dome(DIAL)],[17.3,7.5],[17.7,8],[18.04,8.6]]),rim).castShadow=false

 // Date, below the thickness of the dial.
 const {x,w,h}=WINDOW,deep=.42,high=(px:number,py:number)=>dome(hypot(px,py))
 for(const [a,b] of [[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]]])
  put(root,facing(grid(6,1,(u,v)=>{
   const px=x+lerp(a[0],b[0],u)*(w/2+.02),py=lerp(a[1],b[1],u)*(h/2+.02)
   return [px,py,high(px,py)-v*deep]
  }),[-(a[0]+b[0]),-(a[1]+b[1]),0]),wall).castShadow=false
 const disc=put(root,new T.PlaneGeometry(w+.1,h+.1),date,x,0,dome(x)-deep+.03)
 disc.rotation.y=atan(slope(x))

 buildMarkers(root)
 // Applied crest: a steel plate with darker relief and red enamel.
 const crest=seat(root,7.2,0),plates=(path:string,z:number,depth:number,material:T.Material)=>{
  for(const {outline,islands} of pathRecess(path,1)){
   const at=(points:Pair[])=>points.map(([px,py])=>new T.Vector2(px,py-7.2)),shape=new T.Shape(at(outline))
   shape.holes=islands.map(points=>new T.Path(at(points)))
   put(crest,depth?new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}):new T.ShapeGeometry(shape),material,0,0,z)
  }
 }
 plates(CREST,-.03,.17,MAT.steelHand);plates(SHADE,.15,0,shade);plates(RED,.152,0,red)
}

/** Dauphine hands: a ridge along the middle, a narrow tip and a pointed tail. */
function buildHands(root:T.Object3D){
 for(const [name,angle,length,w,tail,z,hub] of [['hour',60.3,8.87,.66,2.5,8.98,1.15],['minute',-49,13.05,.6,2.42,9.36,.98]] as const){
  const hand=handAt(root,name,z,angle*pi/180),blue=violet,faces:Point[][]=[]
  for(const s of [-1,1]){
   const at=(x:number,y:number,h=.07):Point=>[s*x,y,h]
   const shoulder=at(w,.35),tip=at(.07,length),end=at(0,-tail),ridge=at(0,.35,.17),nose=at(0,length,.1)
   faces.push([shoulder,tip,nose,ridge],[end,shoulder,ridge])
   for(const [a,b] of [[end,shoulder],[shoulder,tip],[tip,nose]])faces.push([a,b,[b[0],b[1],-.02],[a[0],a[1],-.02]])
   faces.push([at(0,-tail,-.02),at(w,.35,-.02),at(.07,length,-.02),at(0,length,-.02)])
  }
  facets(hand,faces,blue)
  put(hand,polar([[hub,-.03],[hub,.14],[hub-.06,.2],[.01,.2]],0,0,96),blue)
 }
 const seconds=handAt(root,'seconds',9.7,-217.2*pi/180)
 const shape=new T.Shape(([[-.05,14.2],[-.075,.4],[-.1,-.6],[-.19,-1.7],[-.15,-2.4],[0,-3.3],[.15,-2.4],[.19,-1.7],[.1,-.6],[.075,.4],[.05,14.2]] as Pair[]).map(p=>new T.Vector2(...p)))
 put(seconds,new T.ExtrudeGeometry(shape,{depth:.05,bevelThickness:.015,bevelSize:.015,bevelOffset:-.015,bevelSegments:1}),violet)
 put(seconds,polar([[.68,-.04],[.68,.1],[.62,.16],[.34,.16],[.3,.22],[.22,.25],[.12,.24],[.01,.18]],0,0,64),violet)
 coin(root,steel,.75,dome(0)-.05,.55)
 coin(root,steel,.4,dome(0),1.36)
}

/** From the side the crystal stands on the bezel like a shallow dish: a steep round edge and a gentle dome. */
const CRYSTAL:Pair[]=[[18.02,8.5],[17.95,8.8],[17.75,9.12],[17.35,9.5],[16.7,9.95],[15.9,10.4],[14.9,10.8],[13.6,11.13],[12,11.36],[10,11.54],[7.5,11.67],[5,11.75],[2.5,11.79],[.001,11.8]]

/* ---------- Strap ---------- */

const LEATHER=['alligator',768,1536] as const
/** Dark brown calf with an alligator print and rust-colored thread. One tile is 21 by 45 mm. */
function strapFinish(){
 const w=768,h=1536
 const paint=(relief:boolean)=>canvasTex(w,h,c=>{
  layPattern(c,LEATHER,relief)
  if(!relief){c.globalCompositeOperation='multiply';c.fillStyle='#86726f';c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over'}
  for(const x of [78,690])for(let y=0;y<h;y+=96){
   c.fillStyle=relief?'rgba(0,0,0,.5)':'rgba(18,8,5,.75)';c.fillRect(x-7,y,14,96)
   c.fillStyle=relief?'#d8d8d8':'#7c3a1a';c.beginPath();c.roundRect(x-5,y+14,10,68,5);c.fill()
  }
 })
 const map=paint(false),bump=paint(true)
 bump.colorSpace=T.NoColorSpace
 for(const t of [map,bump]){t.wrapT=T.RepeatWrapping;t.repeat.set(1,1.65)}
 return sharedStd({map,bumpMap:bump,bumpScale:1.6,roughness:.3,envMapIntensity:.62,side:T.DoubleSide})
}
const liningFinish=()=>{
 const map=canvasTex(512,320,c=>{
  c.fillStyle='#b98d63';c.fillRect(0,0,512,320)
  for(const x of [26,486]){
   c.fillStyle='#a17850';c.fillRect(x-4,0,8,320);c.fillStyle='#d9c3a6'
   for(let y=0;y<320;y+=64){c.beginPath();c.roundRect(x-3,y+10,6,44,3);c.fill()}
  }
 })
 map.wrapT=T.RepeatWrapping
 return sharedStd({map,roughness:.75,envMapIntensity:.4,side:T.DoubleSide})
}
/** A broad bar with round corners. Its arms end round behind the pin. */
const frame={reach:4.7,shape(inner:number){
 const out=inner+1.35,near=-6.4,shape=new T.Shape(),hole=new T.Path(),r=1.5
 shape.moveTo(-out,near+.9);shape.lineTo(-out,8.6-r);shape.quadraticCurveTo(-out,8.6,-out+r,8.6)
 shape.lineTo(out-r,8.6);shape.quadraticCurveTo(out,8.6,out,8.6-r);shape.lineTo(out,near+.9)
 shape.quadraticCurveTo(out,near,out-.9,near);shape.lineTo(-out+.9,near);shape.quadraticCurveTo(-out,near,-out,near+.9)
 hole.moveTo(-inner,near+1);hole.lineTo(-inner,3.4);hole.lineTo(inner,3.4);hole.lineTo(inner,near+1);hole.closePath()
 shape.holes.push(hole)
 return shape
}}
const nameMark=()=>engraving(12,3,c=>{
 c.scale(1.85,1.85);c.translate(-.02,5.64);c.fillStyle='rgba(96,92,88,.9)';c.fill(new Path2D(NAME),'evenodd')
})

let strap:{material:T.MeshStandardMaterial;lining:T.Material;mark:T.Material}|undefined
export function bambino(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildBack(root)
 buildDial(root)
 buildHands(root)
 put(root,polar(CRYSTAL),MAT.crystal).renderOrder=1
 const {material,lining,mark}=strap??={material:strapFinish(),lining:liningFinish(),mark:nameMark()}
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,21.3,3.1,1.4)),width:20.8,buckleWidth:18,thick:2.5,padding:.75,rolled:true,material,lining,
  buckle:{metal:steel,bow:()=>0,bar:1.6,depth:1.7,frame,mark:{material:mark,w:12,h:3}}
 }))
 return root
}

export const models:Models={
 'orient-bambino-v2':bambino
}
export const prepare:Prepare=()=>needsPaint(strap?.material.map)?preparePattern(LEATHER):undefined
