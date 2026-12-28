import * as T from 'three'
import {SAYS,buildScreen} from '../digital.ts'
import {mask} from '../dial-print.ts'
import {coin,facing,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {gShockStrap,outline,reach} from '../brands/gshock.ts'
import type {Corner,Ribs} from '../brands/gshock.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,once,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {squareType} from '../square-type.ts'
import type {Letter} from '../square-type.ts'
import {blackResin} from '../strap.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

// G-Shock GA-2100-1A1, the all black "CasiOak". Plan and print are measured on Casio's 2000 px front photo at
// 27.8 px/mm, heights on its profile. The camera stood a little to the right, so what lies deeper is measured further
// right: the dial by .33 mm and the bezel by .4 mm less than the case. Both are moved back here.

const {PI:pi,abs,sin,cos,atan2,hypot,min,max}=Math
const {lerp,clamp,smoothstep}=T.MathUtils

/** Heights above the wrist. */
const TOP=11.8,GLASS=11.35,FOOT=8.9,PLATE=8.3,RING=8,LCD=7.65
/** Opening of the bezel, and where its slope ends. */
const OPEN=16.45,RIM=16.8

const DECK:Corner[]=[[19.95,9,1.3],[10,19.9,1.3]]
/** Seen from the front: guard, pad with a button, two ribs and the hood over the strap. */
const PLAN:Corner[]=[
 [22.7,5.4,.8],[21.1,7.9,1.5],[20.3,11.2,3],[20.1,12.6,.5],[19.1,14,.35],[18.35,13.35,.25],[17.55,14.15,.25],[18.15,14.9,.3],[16.75,16.5,.3],
 [15.95,15.85,.25],[15.15,16.7,.25],[15.55,17.6,.45],[13.95,20.5,6],[13.15,23.1,1.5],[12.6,24.25,.4]
]
const HOOD:Pair[]=[[19,8.85],[20.4,8.8],[21.3,8.25],[22.2,7.5],[23,6.5],[23.8,5.1],[24.25,4.3]]
const hood=(y:number)=>{
 const i=HOOD.findIndex(([at])=>at>y),[a,p]=HOOD[(i<0?HOOD.length-1:max(i,1))-1],[b,q]=HOOD[i<0?HOOD.length-1:max(i,1)]
 return lerp(p,q,clamp((y-a)/(b-a),0,1))
}

function buildShell(root:T.Object3D){
 const corners=outline(PLAN),octagon=reach(outline(DECK)),plan:Pair[]=[]
 corners.forEach(([x,y],i)=>{
  const [u,v]=corners[(i+1)%corners.length],n=Math.ceil(hypot(u-x,v-y)/.24)
  for(let k=0;k<n;k++)plan.push([lerp(x,u,k/n),lerp(y,v,k/n)])
 })
 /** The long sides of the deck swell a little. */
 const deck=(a:number):Pair=>{
  const [x,y]=octagon(a)
  return [x+Math.sign(x)*.25*max(0,1-(y/9)**2),y+Math.sign(y)*.45*max(0,1-(x/10)**2)]
 }
 const angles=plan.map(([x,y])=>atan2(x,y)),nx=plan.length
 const rows:{kind:'open'|'deck'|'wall'|'skirt'|'side';t:number}[]=[
  ...[0,.5,.9,1].map(t=>({kind:'open' as const,t})),
  ...[.03,.1,.3,.6,.9,.97,1].map(t=>({kind:'deck' as const,t})),
  ...[.05,.15,.3,.5,.75,1,1.2,1.8,3,5,7,8.6,9,9.3].map(t=>({kind:'wall' as const,t})),
  ...Array.from({length:22},(_,i)=>({kind:'skirt' as const,t:(i+1)/22})),
  ...[.02,.06,.12,.3,.6,1,1.15,1.6,2,2.4].map(t=>({kind:'side' as const,t}))
 ]
 const point=(u:number,v:number):Point=>{
  const i=Math.round(u*nx)%nx,{kind,t}=rows[Math.round(v*(rows.length-1))],a=angles[i],[sx,sy]=plan[i],[dx,dy]=deck(a),far=hypot(dx,dy)
  const at=(r:number,z:number):Point=>[sin(a)*r,cos(a)*r,z]
  if(kind==='open')return at(lerp(OPEN,RIM-.1,t),lerp(GLASS-.3,TOP-.08,t))
  const EDGE=.35
  if(kind==='deck')return at(lerp(RIM-.1,far-EDGE,t),t<.03?TOP-.03:TOP)
  // The edge of the bezel is rolled, then its side falls almost straight.
  if(kind==='wall'){
   if(t<=1){const c=t*pi/2;return at(far-EDGE*(1-sin(c)),TOP-EDGE*(1-cos(c)))}
   const k=(t-1)/8.3
   return at(far+.3*k+(t>8.6?(t-8.6)*.2:0),lerp(TOP-EDGE,FOOT,min(1,k*1.03)))
  }
  const base=far+.44,fx=sin(a)*base,fy=cos(a)*base,ay=abs(sy),away=hypot(sx-fx,sy-fy)
  const lobe=smoothstep(ay,16.9,17.6),guard=1-smoothstep(ay,5.4,6.6)
  const height=(q:number)=>{
   const y=lerp(abs(fy),ay,q)
   return lerp(FOOT-lerp(.7,1.5,guard)*q,min(FOOT,hood(y)),lobe)
  }
  const roll=min(.45,away*.45),end=1-roll/max(away,.01)
  if(kind==='skirt')return [lerp(fx,sx,t*end),lerp(fy,sy,t*end),height(t*end)]
  const top=height(end),low=min(lerp(2,3.3,lobe),top-roll-.6)
  if(t<=.12){
   const c=t/.12*pi/2,q=1-(1-end)*(1-sin(c))
   return [lerp(fx,sx,q),lerp(fy,sy,q),top-roll*(1-cos(c))]
  }
  if(t<=1)return [sx,sy,lerp(top-roll,low,(t-.12)/.88)]
  // Below its widest line the resin tucks in toward the back.
  const k=(t-1)/1.4,r=hypot(sx,sy),to=lerp(1,lobe>.5?.87:min(1,18.6/r),smoothstep(k,0,.72)*.9+.1*k)*(k>.99?.4:1)
  return [sx*to,sy*to,lerp(low,lerp(1,2.5,lobe),min(1,k/.72)**.8)]
 }
 const g=grid(nx,rows.length-1,(u,v)=>point(1-u,v)),n=g.attributes.normal,{uv,position}=g.attributes
 for(let j=0;j<rows.length;j++){
  const a=j*(nx+1),b=a+nx,x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=hypot(x,y,z)||1
  n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l)
 }
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/8+position.getZ(i)*.09,position.getY(i)/8+position.getZ(i)*.09)
 put(root,g,blackResin())
}

const STEEL=metal('steel','polish'),BRUSHED=metal('steel','satin')

function buildControls(root:T.Object3D){
 const buttons=groupAt(root);buttons.name='buttons'
 for(const sx of [-1,1])for(const sy of [-1,1]){
  // The buttons look away from the corners of the octagon.
  const button=groupAt(buttons,sx*18.9,sy*9.55,4.3)
  button.rotation.order='ZYX'
  button.rotation.set(0,sx*pi/2,sx*sy*.38)
  put(button,polar([[2.02,0],[2.02,2.1],[1.95,2.28],[1.75,2.38],[1,2.45],[0,2.47]],0,0,72),STEEL)
  put(button,new T.RingGeometry(2,2.4,64),MAT.darkVoid,0,0,1.62)
  // Screws of the strap, deep in the side of the hood.
  const hole=groupAt(root,sx*13.98,sy*20.4,4.4)
  hole.rotation.order='ZYX'
  hole.rotation.set(0,sx*pi/2,sx*sy*.44)
  put(hole,polar([[1.35,.05],[1.3,.09],[1.2,.06],[0,.06]],0,0,48),MAT.darkVoid)
  put(hole,polar([[1.08,.06],[1.05,.16],[.9,.22],[0,.22]],0,0,48),STEEL)
  for(const turn of [.5,.5+pi/2])put(hole,new T.PlaneGeometry(1.3,.25),MAT.darkVoid,0,0,.235).rotation.z=turn*sx*sy
 }
}

/* ---------- Lettering in the bezel ---------- */

/** Letter, its middle, width and turn clockwise in degrees. */
type Cut=[letter:string,x:number,y:number,width:number,turn:number]
const WORDS:{turn:number;high:number;pen:Pair;letters:Cut[]}[]=[
 {turn:0,high:1.78,pen:[.56,.46],letters:[['G',-7.63,17.49,2.2,-6],['-',-5.51,17.7,1.35,-5],['S',-3.43,17.95,2.14,-2.5],['H',-1,18.06,2.26,0],['O',1.6,18.02,2.38,1],['C',4.16,17.9,2.2,3],['K',6.6,17.62,2.15,7]]},
 {turn:0,high:1.33,pen:[.42,.33],letters:[['P',-8.3,-17.5,1.55,8],['R',-6.5,-17.93,1.6,6],['O',-4.48,-18.13,1.78,3],['T',-2.6,-18.27,1.55,1.5],['E',-.84,-18.3,1.5,0],['C',1.04,-18.3,1.72,-1],['T',2.86,-18.2,1.55,-3],['I',4.13,-18.1,.42,-4],['O',5.49,-17.94,1.7,-6],['N',7.59,-17.64,1.8,-8]]},
 {turn:61,high:1.12,pen:[.24,.22],letters:[['A',-3.31,18.29,1.2,-10],['D',-1.87,18.46,1.1,-5],['J',-.62,18.5,.92,-1],['U',.7,18.48,1.18,1],['S',2.05,18.37,1.1,6],['T',3.42,18.2,1,10]]},
 {turn:-61,high:1.12,pen:[.26,.22],letters:[['M',-1.94,-18.58,1.55,4],['O',-.16,-18.62,1.42,1],['D',1.45,-18.6,1.3,-3],['E',2.89,-18.38,1.05,-9]]},
 {turn:-61,high:1.12,pen:[.24,.22],letters:[['L',-3.1,17.61,.98,-9],['I',-2.13,17.83,.24,-6],['G',-1.01,17.93,1.3,-3],['H',.62,17.96,1.3,1],['T',2.18,17.89,1.16,6]]},
 {turn:61,high:1.12,pen:[.24,.22],letters:[['S',-3.49,-17.8,1.2,8],['T',-2,-17.98,1.16,5],['A',-.75,-18.07,1.36,1],['R',.81,-18.07,1.18,0],['T',2.21,-17.9,1.12,-6]]}
]
/** The letters are cut into the resin: dark at their edges and as black as the bezel on the floor. */
let bezelLetterMat:T.Material|undefined
function buildLettering(root:T.Object3D){
 const paint=(floor:boolean)=>(c:CanvasRenderingContext2D)=>{
  c.save();c.translate(.4,0)
  for(const {turn,high,pen,letters} of WORDS){
   c.save();c.rotate(-turn*pi/180)
   for(const [letter,x,y,w,lean] of letters){
    c.save();c.translate(x,-y);c.rotate(lean*pi/180)
    c.strokeStyle='#fff'
    squareType(c,[[letter,-w/2,w/2]],[high/2,-high/2],pen)
    // The floors of the small names are too narrow to catch light.
    if(floor&&high>1.2){
     const e=.095;c.strokeStyle='#4a4a4a'
     squareType(c,[[letter,-w/2+e,w/2-e]],[high/2-e,-high/2+e],[pen[0]-2*e,pen[1]-2*e])
    }
    c.restore()
   }
   c.restore()
  }
  c.restore()
 }
 const material=bezelLetterMat??=sharedStd({color:0x020203,alphaMap:mask(2048,40,paint(true)),bumpMap:mask(2048,40,paint(false)),bumpScale:-1.5,transparent:true,roughness:.7,envMapIntensity:.4})
 const ring=put(root,new T.RingGeometry(RIM+.05,20.35,128),material,0,0,TOP+.008)
 const {position,uv}=ring.geometry.attributes,edge=reach(outline(DECK))
 for(let i=0;i<position.count;i++){
  let x=position.getX(i),y=position.getY(i)
  if(hypot(x,y)>18){const [u,v]=edge(atan2(x,y)),k=(hypot(u,v)-.35)/hypot(u,v);x=u*k;y=v*k;position.setXY(i,x,y)}
  uv.setXY(i,.5+x/40,.5+y/40)
 }
 ring.castShadow=false
}

/* ---------- Dial ---------- */

/** Joints and grooves. They stay darker than the dial at night too. */
const groove=sharedStd({color:0x020203,roughness:1,envMapIntensity:.1})
const plate=sharedStd({color:0x1b1b1f,roughness:.72,envMapIntensity:.6})
const rough=sharedStd({color:0x303035,roughness:.85,envMapIntensity:.6})
const dark=sharedStd({color:0x0b0c10,roughness:.6,envMapIntensity:.45})
const index=sharedStd({color:0x13141b,roughness:.6,envMapIntensity:.45})
const block=sharedStd({color:0x3a3c42,roughness:.7,envMapIntensity:.6})
const print=(map:T.Texture)=>sharedStd({color:0x4d5158,alphaMap:map,transparent:true,roughness:.75,envMapIntensity:.5})
const SHIFT=.33

/** Inner end of every hour marker, from 12 o'clock, and its outer end and half its width there. */
const MARKERS:Pair[]=[[10.95,1.28],[11.05,.78],[11.3,.78],[11.1,.88],[12.4,.78],[12.6,.78],[11.3,.8],[11.45,.78],[11.85,.78],[12.55,.88],[11.9,.78],[11.1,.78]]
/** Pivot of the weekday hand, radius of its floor, and of the recess with the letters at its foot and top. */
const DAY:Pair=[-8.92,-.13],FLOOR=3.45,LETTERS=5.45,RECESS=6.2
const WINDOW:Pair[]=[[3.6,-1.85],[10.12,-1.85],[10.12,-4.2],[5.65,-8.93],[-2.72,-8.93],[-3.05,-7.55]]
const LABELS:Pair[]=[[10.12,-1.8],[12.82,-1.8],[12.82,-4.6],[10.9,-4.6],[5.27,-10.42],[-3.13,-10.42],[-3.13,-7.6]]

const shape=(points:Pair[])=>new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
const arc=([x,y]:Pair,r:number,from:number,to:number,n:number):Pair[]=>Array.from({length:n+1},(_,i)=>{const a=lerp(from,to,i/n);return [x+r*sin(a),y+r*cos(a)]})

function buildDial(root:T.Object3D){
 // The middle of the dial is a plate with a slot around each marker.
 const rim=(grow:number)=>{
  const R=12.45+grow,side=.33-grow,edge:Pair[]=[]
  MARKERS.forEach(([inner,w],h)=>{
   const a=h*pi/6,t=Math.asin((w+side)/R),next=(h+1)%12,after=Math.asin((MARKERS[next][1]+side)/R)
   const cut=inner-.55+grow,slot=cut<R-.3&&h!==9,end=(h+1)*pi/6-(MARKERS[next][0]-.55+grow<R-.3&&next!==9?after:0)
   if(slot)for(const [x,y] of [[-w-side,cut],[w+side,cut]])edge.push([x*cos(a)+y*sin(a),y*cos(a)-x*sin(a)])
   edge.push(...arc([0,0],R,slot?a+t:a,end,12))
  })
  return edge
 }
 // Seen from the front, a dark joint runs around the plate.
 const sheet=(edge:Pair[])=>{
  const s=shape(edge)
  s.holes.push(shape(WINDOW),shape([...arc(DAY,RECESS,0,pi,40),...arc(DAY,FLOOR,pi,tau,40)]))
  return s
 }
 put(root,new T.ShapeGeometry(sheet(rim(.13))),groove,0,0,RING+.01)
 const face=sheet(rim(0))
 put(root,new T.ExtrudeGeometry(face,{depth:PLATE-RING,bevelEnabled:false}),[plate,dark],0,0,RING)
 put(root,new T.ShapeGeometry(sheet(arc([0,0],14.6,0,tau,96).slice(1))),rough,0,0,RING)
 // Below everything, so that no slot looks into the case.
 coin(root,dark,14.6,RING-1.1,.2)

 // The wall around the dial leans outward and carries a groove for every minute.
 put(root,polar([[13.9,RING],[14.3,9.2],[15.05,10.35],[16,10.9],[16.05,GLASS-.1],[OPEN+.1,GLASS-.05]]),dark)
 put(root,polar([[14.93,10.21],[15.06,10.39]]),groove)
 for(let m=0;m<60;m++)if(m%5){
  const mark=groupAt(root,0,0,0,-m*tau/60)
  put(mark,facing(grid(1,2,(u,v)=>{const [r,z]=[[14.35,9.32],[15.05,10.39],[15.97,10.92]][Math.round(v*2)];return [(u-.5)*.12,r,z]}),[0,-1,1]),groove)
 }
 MARKERS.forEach(([inner,half],h)=>{
  const hour=groupAt(root,0,0,0,-h*pi/6),w=half*(h?.9:1)
  // Level on the inside, then a slope that climbs to the wall.
  const line:[number,number,number][]=[[inner,RING-.02,half*.9],[inner+.03,8.86,half*.9],[inner+.16,8.95,half*.9],[max(13.35,inner+.5),9.2,half*.96],[14.45,9.95,half],[15.1,10.2,half],[15.15,9.4,half]]
  const E=.09,side=(s:number,k:number):Point=>{const [r,z,x]=line[k];return [s*x,r,z-E]}
  const n=line.length-1,top=facing(grid(3,n,(u,v)=>{
   const [r,z,x]=line[Math.round(v*n)],i=Math.round(u*3),s=i<2?-1:1
   return [s*(x-(i%3?E:0)),r,z-(i%3?0:E)]
  }),[0,-.2,1])
  put(hour,top.toNonIndexed(),index).geometry.computeVertexNormals()
  for(const s of [-1,1])put(hour,facing(grid(n,1,(u,v)=>{const k=Math.round(u*n),[x,r,z]=side(s,k);return [x,r,v?z:RING-.02]}),[s,0,0]),index)
  // A grey block on the wall behind it.
  put(hour,facing(grid(1,1,(u,v)=>[(u*2-1)*w*.98,lerp(15.15,15.9,v),lerp(10.44,10.88,v)+.03]),[0,-.4,1]),block)
 })

 const text=(c:CanvasRenderingContext2D)=>{
  c.translate(-SHIFT,0)
  squareType(c,pairs('G-SHOCK',[-4.15,-2.9,-2.76,-2,-1.87,-.67,-.62,.63,.75,2.04,2.13,3.37,3.45,4.7]),[7.49,6.47],[.36,.28])
  squareType(c,pairs('CASIO',[-1.97,-.95,-.89,.2,.22,1.16,1.31,1.52,1.67,2.7]),[5.94,5.08],[.21,.16])
  squareType(c,pairs('WR20BAR',[4.59,5.62,5.75,6.33,6.68,7.22,7.4,7.97,8.15,8.71,8.81,9.42,9.58,10.18]),[.37,-.35],[.16,.13])
 }
 const flat=(points:Pair[]|number,z:number,material:T.Material)=>{
  const g=typeof points==='number'?new T.PlaneGeometry(2*points,2*points):new T.ShapeGeometry(shape(points)),{uv,position}=g.attributes
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/26,.5+position.getY(i)/26)
  put(root,g,material,0,0,z).castShadow=false
 }
 const textMat=dialTextMat??=print(mask(2048,26,text))
 flat([[-4.7,4.8],[4.6,4.8],[4.6,7.7],[-4.7,7.7]],PLATE+.008,textMat)
 flat([[4.2,-.6],[10,-.6],[10,.6],[4.2,.6]],PLATE+.008,textMat)
 // The window for the screen has a slanted wall on the left and a rougher frame with labels.
 const z=PLATE+.07
 // A fine line runs beside the frame, between the markers at 4 and 5.
 slab(root,[[10.96,-4.98],[11,-5.02],[5.85,-10.4],[5.81,-10.36]],groove,PLATE-.05,.06,0)
 slab(root,LABELS.concat([[-3.05,-7.55],[-2.72,-8.93],[5.65,-8.93],[10.12,-4.2]]).map(([x,y]):Pair=>[x+(x>9.9?.08:x<-3?-.08:0),y-(y<-10||y===-4.6?.1:0)]),dark,PLATE-.2,.21,0)
 slab(root,LABELS.concat([[-2.72,-8.93],[5.65,-8.93],[10.12,-4.2]]),rough,PLATE-.2,.25,.02)
 const names=(c:CanvasRenderingContext2D)=>{
  c.translate(-SHIFT,0)
  squareType(c,pairs('MUTE',[-2.06,-1.35,-1.25,-.73,-.67,-.1,-.03,.38]),[-9.2,-9.88],[.16,.13])
  squareType(c,pairs('ALM',[1,1.6,1.69,2.16,2.26,2.98]),[-9.2,-9.88],[.16,.13])
  squareType(c,pairs('SIG',[3.79,4.29,4.43,4.57,4.7,5.29]),[-9.2,-9.88],[.16,.13])
  squareType(c,pairs('DST',[10.79,11.27,11.37,11.9,11.93,12.43]),[-2.27,-2.9],[.14,.12])
  squareType(c,pairs('HND',[10.81,11.37,11.47,12.04,12.2,12.74]),[-3.4,-4.05],[.14,.12])
 }
 const namesMat=dialNamesMat??=print(mask(2048,26,names))
 flat([[-2.7,-10.2],[5.2,-10.2],[5.2,-9],[-2.7,-9]],z+.01,namesMat)
 flat([[10.3,-4.3],[12.6,-4.3],[12.6,-2],[10.3,-2]],z+.01,namesMat)
 const [a,,,,b,c]=WINDOW,foot:Pair[]=[[3.95,-2.05],[-2.66,-8.9]]
 const walls=(from:Pair,to:Pair,low:Pair,high:Pair,out:Point)=>put(root,facing(grid(1,1,(u,v)=>{const [x,y]=v?[lerp(from[0],to[0],u),lerp(from[1],to[1],u)]:[lerp(low[0],high[0],u),lerp(low[1],high[1],u)];return [x,y,v?PLATE:LCD]}),out),dark)
 walls(a,c,foot[0],foot[1],[1,-1,.5])
 walls(c,b,foot[1],b,[1,.2,.5])
 WINDOW.slice(0,5).forEach((p,i)=>{if(i<4){const q=WINDOW[i+1],m:Pair=[(p[0]+q[0])/2,(p[1]+q[1])/2];walls(p,q,p,q,[3.5-m[0],-5.5-m[1],0])}})
 // The round floor on the left ends in a joint too.
 put(root,new T.RingGeometry(FLOOR-.02,FLOOR+.08,64,1,pi/2,pi),groove,...DAY,PLATE+.004)
 buildLcd(root)
 buildDay(root)
}
const pairs=(text:string,edges:number[])=>[...text].map((letter,i):Letter=>[letter,edges[2*i],edges[2*i+1]])

let dialTextMat:T.Material|undefined,dialNamesMat:T.Material|undefined
const lcdBack=sharedStd({color:0x100a10,roughness:.6,envMapIntensity:.2})
const lcdSegment=sharedStd({color:0x9a9ba4,roughness:.6,envMapIntensity:.45})
/** The screen shows the date above the seconds, as it does while the hands tell the time. */
function buildLcd(root:T.Object3D){
 put(root,new T.ShapeGeometry(shape(WINDOW)),lcdBack,0,0,LCD)
 const x=-SHIFT,always=()=>true,ink=lcdSegment
 const flag=(from:number):Pair[]=>[[from,-8.9],[from+2.42,-8.9],[from+2.94,-8.36],[from+.54,-8.36]].map(([u,v]):Pair=>[u+x,v])
 buildScreen(root,LCD+.03,[
  {name:'date',at:[4.24+x,-4.79],width:.87,height:2.18,stroke:.2,gap:.045,blocks:true,slant:.045,places:[1.18,2.89,4.06],
   text:({day})=>String(day.getMonth()+1).padStart(2)+String(day.getDate()).padStart(2)},
  {name:'seconds',at:[3.08+x,-7.9],width:1.42,height:2.23,stroke:.45,gap:.075,lens:true,slant:.05,places:[1.65],text:SAYS.seconds}
 ],[
  {name:'point',areas:[[[6.57,-4.79],[6.83,-4.79],[6.87,-3.95],[6.61,-3.95]].map(([u,v]):Pair=>[u+x,v])],on:always},
  {name:'line',areas:[[[1.33,-5.23],[9.42,-5.23],[9.52,-5.11],[1.46,-5.11]].map(([u,v]):Pair=>[u+x,v])],on:always},
  // Mute, alarm and hourly signal are on in Casio's photos.
  {name:'mute',areas:[flag(-2.3)],on:always},
  {name:'alarm',areas:[flag(.5)],on:always},
  {name:'signal',areas:[[[3.4,-8.9],[5.72,-8.9],[6.22,-8.36],[3.94,-8.36]].map(([u,v]):Pair=>[u+x,v])],on:always}
 ],ink)
}

/** Turn from one day to the next on the weekday scale. */
const STEP=24*pi/180,SUNDAY=18*pi/180
const dayHandWedge=sharedStd({color:0x070705,roughness:.35,metalness:.2,envMapIntensity:.7})
const dayHandBody=sharedStd({color:0x3b3f4a,roughness:.5,envMapIntensity:.7})
const dayHandLine=sharedStd({color:0xe9ebee,roughness:.6})
const dayHandCap=sharedStd({color:0x9a9d9e,roughness:.4})
const dayFloorMat=once(()=>{
 const S=13,map=canvasTex(1024,1024,c=>{
  c.scale(1024/S,1024/S);c.translate(S/2,S/2)
  c.fillStyle='#17171b';c.fillRect(-S/2,-S/2,S,S)
  // Fine lines run around the band with the letters.
  c.fillStyle='#090a0e';c.fillRect(0,-S/2,S/2,S)
  c.strokeStyle='#303138';c.lineWidth=.075
  for(let r=3.65;r<5.4;r+=.165){c.beginPath();c.arc(0,0,r,-pi/2,pi/2);c.stroke()}
  c.fillStyle='#1b1b1f';c.beginPath();c.arc(0,0,FLOOR,0,tau);c.fill()
  c.strokeStyle='#08090c';c.lineWidth=.2;c.beginPath();c.arc(0,0,FLOOR,0,tau);c.stroke()
  c.fillStyle='#050508';c.fillRect(-.1,-6.2,.24,2.8);c.fillRect(-.1,3.4,.24,2.8)
  for(const [i,name] of ['SU','M','T','W','T','F','S'].entries()){
   const a=SUNDAY+i*STEP
   c.save();c.rotate(a-pi/2)
   c.fillStyle='#101116';const w=name==='SU'?.92:name==='W'?.56:.42
   c.fillRect(4.5-w,-.46,2*w,.92)
   c.strokeStyle='#5a5f68'
   const letters:Letter[]=name==='SU'?[['S',3.72,4.47],['U',4.62,5.32]]:[[name,4.5-w,4.5+w]]
   squareType(c,letters,[.41,-.41],[.19,.15])
   if(i){c.strokeStyle='#0a0a0d';c.lineWidth=.05;c.strokeRect(2.6,-.12,.72,.24)}
   c.restore()
  }
 })
 return sharedStd({map,roughness:.72,envMapIntensity:.6})
})
function buildDay(root:T.Object3D){
 const [x,y]=DAY,day=groupAt(root,x,y),S=13
 const floor=put(day,new T.ShapeGeometry(shape([...arc([0,0],RECESS-.1,0,pi,48),...arc([0,0],FLOOR+.05,pi,tau,48)])),dayFloorMat(),0,0,RING-.12)
 const {uv,position}=floor.geometry.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/S,.5+position.getY(i)/S)
 put(day,facing(grid(64,1,(u,v)=>{const a=u*pi,r=v?RECESS:LETTERS;return [r*sin(a),r*cos(a),v?PLATE:RING-.11]}).toNonIndexed(),[0,0,1]),dark).geometry.computeVertexNormals()

 // The hand is a wedge with a raised spine. Its narrow end carries the line that points to the day.
 const hand=handAt(root,'day',RING,-SUNDAY,x,y),z=.22
 hand.userData.step=STEP
 put(hand,ridge([[.42,2.75,.2,3.02],[1.42,-2.55,.72,-2.85]],z,.5),dayHandWedge)
 put(hand,new T.ShapeGeometry(shape([[-.22,3.05],[.22,3.05],[.74,-2.86],[-.74,-2.86]])),dayHandBody,0,0,z+.505)
 put(hand,new T.PlaneGeometry(.18,1.55),dayHandLine,0,2.22,z+.515)
 put(hand,polar([[0,z+.63],[.28,z+.62],[.34,z+.56],[.34,z+.4]],0,0,32),dayHandCap)
 put(hand,polar([[.6,z+.1],[.6,-.05]],0,0,32),dark)
}
/** Two slopes from the outer edge of a wedge up to its spine: `[outer x, outer y, inner x, inner y]` at both ends. */
function ridge([[a,b,c,d],[e,f,g,h]]:[number,number,number,number][],low:number,high:number){
 const p:number[]=[],quad=(...q:Point[])=>{
  // Every face looks up.
  const up=q.reduce((sum,[x,y],i)=>{const [u,v]=q[(i+1)%4];return sum+x*v-u*y},0)>0
  for(const [i,j,k] of up?[[0,1,2],[0,2,3]]:[[0,2,1],[0,3,2]])p.push(...q[i],...q[j],...q[k])
 }
 for(const s of [-1,1])quad([s*a,b,low],[s*c,d,low+high],[s*g,h,low+high],[s*e,f,low])
 // The ends fall straight.
 const g2=new T.BufferGeometry()
 for(const [x,y,u,v] of [[a,b,c,d],[e,f,g,h]])quad([-u,v,low+high],[u,v,low+high],[x,y,low],[-x,y,low])
 g2.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g2.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2))
 g2.setIndex(Array.from({length:p.length/3},(_,i)=>i))
 g2.computeVertexNormals()
 return g2
}

/* ---------- Hands ---------- */

const gloss=sharedStd({color:0x040405,roughness:.38,envMapIntensity:.7})
const handPaint=sharedStd({color:0x8d9198,roughness:.7,envMapIntensity:.55})
const mirror=(half:Pair[]):Pair[]=>[...half,...[...half].reverse().map(([x,y]):Pair=>[-x,y])]
function buildHands(root:T.Object3D){
 // Grey paint on black hands with a broad black tail.
 const paint=handPaint,H=.16
 const hour=handAt(root,'hour',9.25,51*pi/180),minute=handAt(root,'minute',9.72,-50.2*pi/180)
 slab(hour,mirror([[0.02,7.86],[1.14,6.1],[1.18,1.1],[1.18,-.6],[1.55,-1.2],[1.55,-3.95],[.85,-4.5]]),gloss,0,H)
 slab(hour,mirror([[.02,7.25],[.78,6],[.82,2]]),paint,H-.02,.07,.015)
 slab(minute,mirror([[.02,12.05],[.75,10.6],[.86,1.4],[.86,-.5],[1.35,-1.1],[1.35,-4.4],[.72,-4.87]]),gloss,0,H)
 slab(minute,mirror([[.02,11.4],[.42,10.5],[.52,2.12]]),paint,H-.02,.07,.015)
 put(hour,polar([[1.12,-.2],[1.12,.02]],0,0,48),STEEL)
 put(minute,polar([[1,.1],[1,.34],[.92,.42],[.42,.42],[.36,.36],[.3,.3],[.24,.34],[0,.34]],0,0,64),BRUSHED)
 put(root,new T.CylinderGeometry(.5,.5,1.4,32).rotateX(pi/2),dark,0,0,8.9)
}

/* ---------- Back ---------- */

const RIBS:Ribs=[2.35,9.6,10.3,16.4,17]
const carbonCore=sharedStd({color:0x0c0c0d,roughness:.7,envMapIntensity:.5})
const glassSeat=sharedStd({color:0x55585c,roughness:.4,envMapIntensity:.8})
const backEngravingMat=once(()=>{
 const map=mask(1536,27,c=>{
  const row=(text:string,x:number,y:number,w:number,h:number,pen:number)=>{
   const units=[...text].map(l=>l===' '?.7:l==='I'||l==='.'||l==="'"?.35:1),k=w/units.reduce<number>((p,q)=>p+q,0)
   let at=x-w/2
   const all:Letter[]=[]
   for(const [i,l] of [...text].entries()){if(l==="'")c.fillRect(at+k*units[i]*.4,-y-h/2,.17,.4);else if(l!==' ')all.push([l,at+k*units[i]*.1,at+k*units[i]*.9]);at+=k*units[i]}
   squareType(c,all,[y+h/2,y-h/2],pen)
  }
  row('CASIO',.3,9.75,6,1.4,.22)
  row('5611',-3.8,7.85,3,1.15,.15);c.lineWidth=.12;c.strokeRect(-5.6,-8.65,3.6,1.6)
  row('GA-2100',3.2,7.85,6.2,1.15,.15)
  row('WATER RESIST 20BAR',.25,6.15,13.2,1.1,.15)
  row('CARBON',5.7,2.6,11.2,2.1,.5);row('CORE',3.6,-.15,7.2,2.1,.5);row('GUARD',4.65,-2.9,9.2,2.1,.5)
  row("JAPAN MOV'T ED",.05,-6.3,11.2,1.1,.15);row('CASED IN THAILAND',0,-8,12.2,1.1,.15);row('ST.STEEL BACK',0,-9.7,10,1.1,.15)
  // The badge of the Carbon Core Guard: a C on a G, folded around a hexagon.
  c.lineWidth=1;c.lineJoin='miter'
  c.stroke(new Path2D('M-3.2 -3L-4.3 -4H-7.3L-8.7 -2.45L-7.3 -.95H-5'))
  c.stroke(new Path2D('M-3.2 1.9L-4.4 .75H-7.3L-8.7 2.3L-7.3 3.85H-4.6L-3.5 2.75H-6.3'))
  c.lineWidth=.22
  for(let i=0;i<4;i++){c.beginPath();c.moveTo(-10.9+i*.42,-2.6+i*.28);c.lineTo(-10.9+i*.42,.1+i*.28);c.moveTo(-2.6+i*.42,-1.6+i*.28);c.lineTo(-2.6+i*.42,1.1+i*.28);c.stroke()}
 })
 return sharedStd({color:0x6c6e70,alphaMap:map,transparent:true,roughness:.7,metalness:.3,envMapIntensity:.5})
})
function buildBack(root:T.Object3D){
 // The carbon case inside the resin, and the steel plate with its four ears.
 coin(root,carbonCore,18.4,.75,.5)
 const ears:Corner[]=[[17.9,5,4],[13.2,13.2,2.5],[12.5,17,2.2],[9.5,18.5,2.2],[6.5,17.6,3]]
 put(root,new T.ExtrudeGeometry(shape(outline(ears)),{depth:.4,bevelSize:.15,bevelThickness:.15,bevelOffset:-.15,bevelSegments:3}),BRUSHED,0,0,.6)
 const back=groupAt(root,0,0,.5)
 back.rotation.y=pi
 put(back,polar([[16.1,-.05],[15.9,.03],[15.5,.12],[15.2,.35],[14.9,.46],[14.5,.5],[0,.5]]),BRUSHED)
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const screw=groupAt(back,sx*10.3,sy*16.15,-.02)
  put(screw,polar([[1.5,.02],[1.46,.3],[1.2,.42],[0,.44]],0,0,48),STEEL)
  for(const turn of [.4,.4+pi/2])put(screw,new T.PlaneGeometry(1.4,.32),MAT.darkVoid,0,0,.45).rotation.z=turn+sx*sy*.3
 }
 put(back,new T.CircleGeometry(13.5,64),backEngravingMat(),0,0,.506).castShadow=false
 // The strap reaches under the case, where its quick-release bar shows in a square hole.
 for(const s of [-1,1]){
  const tab=groupAt(root,0,s*19.6,.15)
  const pad=shape([[-7.7,-2.9],[7.7,-2.9],[7.7,2.6],[-7.7,2.6]]);pad.holes.push(new T.Path([[1.4,-1.5],[5,-1.5],[5,1],[1.4,1]].map(([x,y])=>new T.Vector2(x*s,y))))
  put(tab,new T.ExtrudeGeometry(pad,{depth:1.6,bevelSize:.2,bevelThickness:.2,bevelOffset:-.2,bevelSegments:3}),blackResin())
  put(tab,new T.CylinderGeometry(.45,.45,3.6,20).rotateZ(pi/2),STEEL,s*3.2,-.3,.95)
  put(tab,new T.SphereGeometry(.5,20,12),STEEL,s*2.2,.2,.75)
 }
}

function ga2100(a:number,b:number){
 const root=new T.Group()
 buildShell(root)
 buildControls(root)
 buildLettering(root)
 buildDial(root)
 buildHands(root)
 buildBack(root)
 put(root,new T.CircleGeometry(OPEN+.05,96),MAT.crystal,0,0,GLASS).renderOrder=1
 put(root,polar([[16.12,GLASS+.01],[OPEN+.02,GLASS+.01]]),glassSeat)
 fitBand(root,a,b,(band,a,b)=>gShockStrap(band,new BandPath(wristCurve(a,b,21.6,4,1.75)),RIBS))
 return root
}

export const models:Models={
 'casio-ga-2100':ga2100
}
