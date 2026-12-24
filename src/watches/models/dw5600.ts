import * as T from 'three'
import {coin,grid,groupAt,polar,put,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {blackResin,buildStrap,slotShape} from '../strap.ts'
import {SAYS,buildScreen,isPm} from '../digital.ts'
import {mask} from '../dial-print.ts'
import {squareType} from '../square-type.ts'
import type {Letter} from '../square-type.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

// G-Shock DW-5600UE-1, sold in the US as DW5600E-1V. Plan and print are measured on Casio's straight front photos
// at 23.3 and 51.9 px/mm, heights on its oblique photos. The bezel is one skin of resin from the glass to the back.

const {PI:pi,abs,sin,cos,tan,atan2,hypot,min,max,floor}=Math
const {lerp,clamp,smoothstep}=T.MathUtils

const GLASS=12.25
/** Top of the inner bezel edge, of its outer edge, and of the case beside it. */
const DECK:Pair=[12.85,12.55],STEP=11.2
/** How far the two lettered panels stand above the rest. */
const PANEL=.5

/** A quarter of an outline as corners from 3 to 12 o'clock with a radius each, mirrored into a whole one. */
type Corner=[x:number,y:number,r:number]
function outline(quarter:Corner[]){
 const back=[...quarter].reverse(),flip=(c:Corner[],x:number,y:number)=>c.map(([a,b,r]):Corner=>[a*x,b*y,r])
 const all=[...quarter,...flip(back,-1,1),...flip(quarter,-1,-1),...flip(back,1,-1)],out:Pair[]=[]
 all.forEach(([x,y,r],i)=>{
  const [px,py]=all.at(i-1)!,[qx,qy]=all[(i+1)%all.length],p=hypot(px-x,py-y),q=hypot(qx-x,qy-y)
  const a=new T.Vector2((px-x)/p,(py-y)/p),b=new T.Vector2((qx-x)/q,(qy-y)/q)
  const half=Math.acos(clamp(a.dot(b),-1,1))/2,back=min(r/tan(half),p*.49,q*.49)
  const n=back<.02?0:Math.ceil((pi-2*half)*max(r,.2)/.16)+1
  for(let k=0;k<=n;k++){
   const t=n?k/n:0,u=1-t
   out.push([x+back*(a.x*u*u+b.x*t*t),y+back*(a.y*u*u+b.y*t*t)])
  }
 })
 return out
}
/** Radius of an outline in each direction, clockwise from 12. */
function reach(points:Pair[]){
 const at=points.map(([x,y])=>({a:(atan2(x,y)+tau)%tau,x,y})).sort((p,q)=>p.a-q.a)
 return (angle:number):Pair=>{
  const a=(angle+tau)%tau
  let i=at.findIndex(p=>p.a>a)
  if(i<0)i=0
  const p=at.at(i-1)!,q=at[i],dx=q.x-p.x,dy=q.y-p.y,s=sin(a),c=cos(a),r=(p.x*dy-p.y*dx)/(s*dy-c*dx)
  return [s*r,c*r]
 }
}
const octagon=(x:number,y:number,sideY:number,topX:number,r:number):Corner[]=>[[x,sideY,r],[topX,y,r]]

const DECK_EDGE=octagon(19,17.3,9.6,12.1,7.5),OPENING=octagon(14.97,12.6,8.3,10.5,3.2)
/** Seen from the front: guard beside the buttons, hollow of a button, two ribs and the shoulder over the strap. */
const PLAN:Corner[]=[
 [21.4,3.1,.5],[20.2,5.2,1.6],[19.45,7.4,3],[19.7,9.2,1],[19.95,10.9,.45],[18.95,11.75,.3],[18.05,11.3,.25],[17.3,12.35,.25],[18.05,13.1,.35],
 [16.45,15.2,.35],[15.35,14.55,.25],[14.55,15.6,.25],[15.05,16.2,.3],[13.8,21,8],[13.05,23.7,2],[12.75,24.45,.35]
]
/** Height of the shoulder over the strap, by distance from the middle. */
const SHOULDER:Pair[]=[[16.6,10.75],[19,10.5],[20.6,9.95],[22,8.95],[23.2,7.7],[24,6.6],[24.45,5.7]]
const shoulder=(y:number)=>{
 const i=clamp(SHOULDER.findIndex(([at])=>at>y),1,SHOULDER.length-1)||SHOULDER.length-1,[a,p]=SHOULDER[i-1],[b,q]=SHOULDER[i]
 return lerp(p,q,clamp((y-a)/(b-a),0,1))
}
/** The dimples of case and strap: a ring-shaped hollow around a flat stud. */
const dimple=(d:number,r:number,deep:number)=>-deep*smoothstep(r-d,0,.4)*smoothstep(d,r*.52,r*.74)

function buildShell(root:T.Object3D){
 const corners=outline(PLAN),deck=reach(outline(DECK_EDGE)),open=reach(outline(OPENING))
 // Even steps along the outline.
 const plan:Pair[]=[]
 corners.forEach(([x,y],i)=>{
  const [u,v]=corners[(i+1)%corners.length],n=Math.ceil(hypot(u-x,v-y)/.24)
  for(let k=0;k<n;k++)plan.push([lerp(x,u,k/n),lerp(y,v,k/n)])
 })
 // Straight up from the ends of a panel the inner points follow the slanted joint.
 const OUT=atan2(10.3,17.3),IN=atan2(9.35,12.6)
 const inner=(a:number)=>{
  const q=floor((a+pi*2)/(pi/2))%4,flip=q%2===1,b=((a+tau)%(pi/2)),t=flip?pi/2-b:b
  const u=t<OUT?t*IN/OUT:IN+(t-OUT)*(pi/2-IN)/(pi/2-OUT)
  return q*pi/2+(flip?pi/2-u:u)
 }
 const angles=plan.map(([x,y])=>(atan2(x,y)+tau)%tau)
 const nx=plan.length,SKIRT=30,ring:{t:number;kind:number}[]=[]
 const kinds={opening:0,deck:1,skirt:2,wall:3}
 for(const t of [0,.12,.3,.6,1])ring.push({t,kind:kinds.opening})
 for(const t of [.12,.3,.5,.7,.82,.9,.96,1,1.04])ring.push({t,kind:kinds.deck})
 for(let i=0;i<=SKIRT;i++)ring.push({t:i/SKIRT,kind:kinds.skirt})
 for(const t of [.02,.06,.12,.3,.6,1,1.15,1.6,2,2.4])ring.push({t,kind:kinds.wall})
 const point=(u:number,v:number):Point=>{
  const i=Math.round(u*nx)%nx,{t,kind}=ring[Math.round(v*(ring.length-1))],a=angles[i],[sx,sy]=plan[i]
  const [dx,dy]=deck(a),[ox,oy]=open(inner(a)),off=min(a%pi,pi-a%pi)
  const lift=PANEL*(1-smoothstep(off,OUT-.012,OUT+.012))
  if(kind===kinds.opening){
   // The inside of the bezel leans back from the glass.
   const k=t*.17
   return [lerp(ox,dx,k),lerp(oy,dy,k),lerp(GLASS-.35,DECK[0]+lift,1-(1-t)**1.8)]
  }
  if(kind===kinds.deck){
   const k=lerp(.17,1,min(t,1)),fall=smoothstep(t,.8,1.04)
   return [lerp(ox,dx,k),lerp(oy,dy,k),lerp(DECK[0],DECK[1],t)+lift*(1-fall)-(1-Math.sqrt(1-clamp((t-.84)/.2,0,1)**2*.999))*.75]
  }
  const lobe=smoothstep(abs(sy),15.6,16.4),away=hypot(sx-dx,sy-dy)
  // Two notches beside each shoulder run down from the bezel.
  const ax=abs(sx),ay=abs(sy),notch=max(1-smoothstep(hypot(ax-17.75,ay-11.9),.95,1.2),1-smoothstep(hypot(ax-15.2,ay-15.15),.85,1.1))
  const height=(q:number)=>{
   const y=lerp(abs(dy),ay,q),x=lerp(abs(dx),ax,q),guard=1-smoothstep(ay,3.2,5.6)
   const side=STEP-lerp(.9,.25,guard)*q-1.1*notch*smoothstep(q,.12,.3)
   return lerp(side,shoulder(y),lobe)+lobe*dimple(hypot(x-10,y-20.5),1.7,.45)
  }
  const roll=min(.5,away*.5)
  if(kind===kinds.skirt){
   const q=t*(1-roll/max(away,.01))
   return [lerp(dx,sx,q),lerp(dy,sy,q),height(q)-.02]
  }
  const top=height(1-roll/max(away,.01)),low=lerp(lerp(6.4,5.6,smoothstep(ay,5,14)),3.7,lobe)
  if(t<=.12){
   const c=t/.12*pi/2,q=1-roll/max(away,.01)*(1-sin(c))
   return [lerp(dx,sx,q),lerp(dy,sy,q),top-roll*(1-cos(c))]
  }
  if(t<=1){
   return [sx,sy,lerp(top-roll,min(low,top-roll-.6),(t-.12)/.88)]
  }
  // Below the widest line the case tucks in toward the back.
  const bottom=min(low,top-roll-.6),k=(t-1)/1.4
  const r=hypot(sx,sy),round=min(1,17.6/r),to=lerp(1,lobe>.5?.86:round,smoothstep(k,0,.72)*.9+.1*k),flat=k>.99?0:1
  return [sx*to*(flat||.4),sy*to*(flat||.4),lerp(bottom,1.2,min(1,k/.72)**.8)]
 }
 const g=grid(nx,ring.length-1,(u,v)=>point(1-u,v)),n=g.attributes.normal,{uv,position}=g.attributes
 // Join the seam at 12 o'clock.
 for(let j=0;j<ring.length;j++){
  const a=j*(nx+1),b=a+nx,x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=hypot(x,y,z)||1
  n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l)
 }
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/8+position.getZ(i)*.09,position.getY(i)/8+position.getZ(i)*.09)
 put(root,g,blackResin())
}

/** Steel of the buttons, the screws and the back. */
const STEEL=metal('steel','polish'),BRUSHED=metal('steel','satin')

function buildControls(root:T.Object3D){
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const button=groupAt(root,sx*17.95,sy*6.85,8.7)
  button.rotation.y=sx*pi/2
  put(button,polar([[1.45,0],[1.45,1.75],[1.38,1.92],[1.2,2.04],[.7,2.14],[0,2.17]],0,0,64),STEEL)
  // The screw that holds the strap sits deep in the side of the shoulder.
  const hole=groupAt(root,sx*14.24,sy*19,7.5)
  hole.rotation.order='ZYX'
  hole.rotation.set(0,sx*pi/2,sx*sy*.24)
  put(hole,polar([[1.2,.02],[1.12,.06],[1.05,.03],[0,.03]],0,0,48),MAT.darkVoid)
  put(hole,polar([[.86,.03],[.84,.1],[.7,.14],[0,.14]],0,0,48),STEEL)
  for(const turn of [.5,.5+pi/2]){
   const slot=put(hole,new T.PlaneGeometry(1.1,.2),MAT.darkVoid,0,0,.15)
   slot.rotation.z=turn*sx*sy
  }
 }
}

const SPAN:Pair=[31,26.4],INK={white:'#c9cccd',blue:'#1c9fc0',gold:'#b18f3c',grey:'#2b2f32',red:'#b51d17'}
function roundRect(c:CanvasRenderingContext2D,x:number,y:number,r:number){c.beginPath();c.roundRect(-x,-y,2*x,2*y,r)}
function tracePath(c:CanvasRenderingContext2D,corners:Corner[]){
 c.beginPath()
 for(const [x,y] of outline(corners))c.lineTo(x,-y)
 c.closePath()
}
let face:T.Material|undefined
/** The printed glass around the display. */
function printedFace(){
 return face??=sharedStd({roughness:.42,metalness:0,envMapIntensity:.16,map:canvasTex(1984,1690,c=>{
  c.translate(992,845);c.scale(64,64)
  c.fillStyle='#060607';c.fillRect(-16,-14,32,28)
  c.strokeStyle=INK.white;c.lineWidth=.36
  tracePath(c,octagon(14.15,11.85,7.75,10.05,3.6));c.stroke()
  c.fillStyle=INK.grey
  tracePath(c,octagon(12,8.25,6.85,10.6,.7));c.fill()
  c.fillStyle='#060607';roundRect(c,11,7.05,1.5);c.fill()
  c.strokeStyle='#d6d8d8';c.lineWidth=.13;roundRect(c,10.53,6.65,1.15);c.stroke()
  c.fillStyle=c.strokeStyle=INK.white
  squareType(c,line('CASIO',[[-3.24,-1.74],[-1.82,-.21],[-.21,1.12],[1.33,1.64],[1.89,3.33]]),[11.29,10.04],[.31,.25])
  squareType(c,line('LEDBACKLIGHT',[[-5.53,-4.82],[-4.72,-3.97],[-3.83,-2.95],[-2.33,-1.5],[-1.43,-.37],[-.31,.56],[.67,1.58],[1.7,2.41],[2.5,2.74],[2.85,3.74],[3.87,4.74],[4.84,5.66]]),[-7.27,-8.03],[.22,.17])
  squareType(c,line('ILLUMINATOR',[[-4.19,-3.93],[-3.71,-3.12],[-3.01,-2.44],[-2.28,-1.6],[-1.42,-.43],[-.24,.02],[.19,1],[1.13,1.89],[1.9,2.62],[2.72,3.45],[3.63,4.3]]),[8.1,7.28],[.23,.18],.2)
  for(const [x,tip] of [[-4.46,-5.49],[4.54,5.63]]){c.beginPath();c.moveTo(x,-8.02);c.lineTo(tip,-7.76);c.lineTo(tip,-7.64);c.lineTo(x,-7.34);c.fill()}
  c.strokeStyle=INK.blue
  squareType(c,line('WATER20BARRESIST',[[-8.55,-7.3],[-7.38,-6.24],[-6.2,-5.28],[-5.18,-4.37],[-4.2,-3.29],[-2.58,-1.7],[-1.56,-.62],[-.46,.44],[.54,1.7],[1.79,2.72],[3.43,4.35],[4.49,5.32],[5.43,6.34],[6.45,6.71],[6.82,7.73],[7.78,8.71]]),[9.58,8.73],[.23,.17])
  // The names of the buttons run up on the left and down on the right.
  c.strokeStyle=INK.white
  const aside=(turn:number,text:string,edges:Pair[],height:Pair)=>{c.save();c.rotate(turn);squareType(c,line(text,edges),height,[.16,.13]);c.restore()}
  aside(-pi/2,'ADJUST',[[1.48,2.1],[2.2,2.74],[2.79,3.24],[3.37,3.91],[3.99,4.51],[4.55,5.09]],[13.34,12.67])
  aside(-pi/2,'MODE',[[-5.09,-4.37],[-4.26,-3.7],[-3.58,-3.03],[-2.93,-2.45]],[13.34,12.67])
  aside(pi/2,'START/STOP',[[-5.11,-4.61],[-4.55,-4.03],[-3.99,-3.39],[-3.29,-2.76],[-2.72,-2.2],[-2.15,-1.71],[-1.58,-1.08],[-1.02,-.5],[-.44,.13],[.23,.75]],[13.47,12.79])
  aside(pi/2,'LIGHT',[[2.49,2.91],[2.99,3.16],[3.26,3.82],[3.91,4.47],[4.55,5.07]],[13.47,12.79])
  // Buttons are named beside a gold dot.
  c.fillStyle=c.strokeStyle=INK.gold
  for(const x of [-1,1])for(const y of [-1,1]){c.beginPath();c.arc(x*13.02,y*6.05,.4,0,tau);c.fill()}
  squareType(c,line('ALARM',[[-8.81,-7.92],[-7.76,-7.15],[-7.05,-6.17],[-5.99,-5.24],[-5.07,-4.03]]),[-9.57,-10.52],[.19,.15])
  squareType(c,line('CHRONO',[[3.99,4.74],[4.91,5.72],[5.92,6.69],[6.86,7.67],[7.86,8.71],[8.9,9.71]]),[-9.57,-10.52],[.19,.15])
  badge(c,1,.2)
  c.fillStyle=INK.red;c.beginPath();for(const [x,y] of [[-2.02,10.5],[2.12,10.5],[.03,11.3]])c.lineTo(x,y);c.fill()
 })})
}
const line=(text:string,edges:Pair[])=>edges.map(([a,b],i):Letter=>[text[i],a,b])
/** The SHOCK RESIST shield, as on the face and the back. */
function badge(c:CanvasRenderingContext2D,scale:number,pen:number){
 c.save();c.scale(scale,scale)
 c.lineWidth=pen;c.lineJoin='round'
 c.beginPath();for(const [x,y] of [[-2.35,8.6],[2.35,8.6],[3.02,9.1],[3.02,10.65],[0,11.75],[-3.02,10.65],[-3.02,9.1]])c.lineTo(x,y);c.closePath();c.stroke()
 squareType(c,line('SHOCK',[[-2.45,-1.58],[-1.45,-.58],[-.4,.56],[.73,1.58],[1.73,2.62]]),[-8.9,-9.52],[.18,.14])
 squareType(c,line('RESIST',[[-2.4,-1.52],[-1.35,-.6],[-.44,.39],[.54,.73],[.89,1.71],[1.81,2.66]]),[-9.63,-10.25],[.18,.14])
 c.restore()
}

/** Paint in the moulded letters of the two panels. */
function buildLettering(root:T.Object3D){
 const words:[string,Pair[],Pair,Pair][]=[
  ['PROTECTION',[[-8.24,-6.65],[-6.51,-4.93],[-4.84,-3.03],[-2.87,-1.35],[-1.12,.31],[.44,2.04],[2.16,3.74],[3.87,4.32],[4.53,6.32],[6.49,8.29]],[15.79,14.43],[.4,.33]],
  ['G-SHOCK',[[-8.5,-6.13],[-5.7,-4.53],[-4.14,-1.89],[-1.64,.71],[1.04,3.51],[3.83,6.15],[6.45,8.83]],[-13.47,-15.3],[.56,.45]]
 ]
 for(const [text,edges,[top,bottom],pen] of words){
  const y=(top+bottom)/2,map=mask(1536,18,c=>squareType(c,line(text,edges),[top-y,bottom-y],pen))
  // The panel falls toward the outside.
  const at=(abs(y)-12.6)/(17.3-12.6),t=(at-.17)/.83,fall=(DECK[0]-DECK[1])/(.83*(17.3-12.6))
  const paint=put(root,new T.PlaneGeometry(18,18).translate(0,0,0),sharedStd({color:0xb9bbbe,alphaMap:map,bumpMap:map,bumpScale:1.2,transparent:true,roughness:.6,envMapIntensity:.5}),0,y,lerp(DECK[0],DECK[1],t)+PANEL+.012)
  const flat=paint.geometry.attributes.position
  // Only the strip with the letters, so that nothing sinks into the bezel.
  for(let i=0;i<flat.count;i++)flat.setY(i,flat.getY(i)>0?1:-1)
  const uv=paint.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setY(i,.5+flat.getY(i)/18)
  paint.rotation.x=(y>0?-1:1)*Math.atan(fall)
  paint.castShadow=false
 }
}

/** Half of the window, and the depth of the display below the print. */
const LCD:Pair=[10.1,6.27],SUNK=.35
function buildFace(root:T.Object3D){
 const [w,h]=SPAN,z=GLASS-.5,r=.45,frame=new T.Shape([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([x,y])=>new T.Vector2(x,y)))
 const edge=outline([[LCD[0],LCD[1],r]]).map(([x,y])=>new T.Vector2(x,y))
 frame.holes.push(new T.Path(edge))
 const g=new T.ShapeGeometry(frame),{uv,position}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/w,.5+position.getY(i)/h)
 put(root,g,printedFace(),0,0,z)
 const wall=grid(edge.length,1,(u,v)=>{const p=edge[Math.round(u*edge.length)%edge.length];return [p.x,p.y,z-SUNK*(1-v)]})
 put(root,facing(wall),MAT.darkVoid)
 put(root,new T.PlaneGeometry(2*LCD[0]+.4,2*LCD[1]+.4),sharedStd({color:0xb3b5ac,roughness:.6,envMapIntensity:.5}),0,0,z-SUNK-.02)
 buildScreen(root,z-SUNK,[
  {name:'hours',at:[-9.48,-5.24],width:2.55,height:4.64,stroke:.8,gap:.07,places:[3.37],slant:.037,lens:true,text:SAYS.hours},
  {name:'minutes',at:[-1.73,-5.24],width:2.55,height:4.64,stroke:.8,gap:.07,places:[3.41],slant:.037,lens:true,text:SAYS.minutes},
  {name:'seconds',at:[5.01,-5.24],width:1.75,height:3.35,stroke:.58,gap:.06,places:[2.45],slant:.037,lens:true,text:SAYS.seconds},
  {name:'weekday',at:[-6.78,1.79],width:1.85,height:2.8,stroke:.52,gap:.06,places:[2.54],slant:.037,lens:true,text:SAYS.weekday},
  {name:'date',at:[-.6,1.71],width:1.62,height:2.95,stroke:.52,gap:.06,places:[2.1,3.86,5.57,7.67],slant:.037,lens:true,text:SAYS.monthDay}
 ],signs,sharedStd({color:0x050607,roughness:.5,envMapIntensity:.12}))
 // One pane covers everything.
 const pane=new T.Shape(outline(octagon(15.1,12.75,8.3,10.5,3.2)).map(([x,y])=>new T.Vector2(x,y)))
 put(root,new T.ShapeGeometry(pane,4),MAT.crystal,0,0,GLASS).renderOrder=1
}
/** The wall of the window looks at the middle. */
function facing(g:T.BufferGeometry){
 const index=g.index!
 for(let i=0;i<index.count;i+=3){const a=index.getX(i);index.setX(i,index.getX(i+1));index.setX(i+1,a)}
 g.computeVertexNormals()
 return g
}
const always=()=>true,arc=(x:number,y:number,r:number,from:number,to:number)=>Array.from({length:9},(_,i):Pair=>{const a=lerp(from,to,i/8);return [x+r*cos(a),y+r*sin(a)]})
const star=Array.from({length:17},(_,i):Pair=>{const a=i*pi/8,r=i%2?.72:i%4?1.05:1.3;return [7.32+r*cos(a),-.53+r*.76*sin(a)]})
const signs=[
 {name:'colon',dots:[[-2.58,-1.83,.36],[-2.66,-3.97,.36]] as [number,number,number][],on:always},
 {name:'box',pen:.085,lines:[outline([[5.475,2.245,.4]]).map(([x,y]):Pair=>[x+4.065,y+3.115])].map(l=>[...l,l[0]]),on:always},
 {name:'pm',pen:.2,lines:[
  [[-8.93,.06],[-8.93,.96],[-8.42,.96],[-8.24,.86],[-8.18,.7],[-8.24,.53],[-8.42,.43],[-8.93,.43]],
  [[-7.86,.06],[-7.86,.96],[-7.48,.2],[-7.1,.96],[-7.1,.06]]
 ] as Pair[][],on:isPm},
 {name:'signal',pen:.16,lines:[...[0,1,2,3].map(i=>arc(-9.5+i*.32,4.08,.95,-.36,.36)),[[-9.16,3.73],[-9.16,4.43]],[[-9.05,3.78],[-9.05,4.38]],[[-8.96,3.88],[-8.96,4.28]]] as Pair[][],on:always},
 {name:'alarm',pen:.17,lines:[[[-8.82,2.25],[-7.7,2.25],[-7.9,2.45],[-7.94,2.95],[-8.08,3.14],[-8.44,3.14],[-8.58,2.95],[-8.62,2.45],[-8.82,2.25]]] as Pair[][],dots:[[-8.26,2.06,.15],[-8.26,3.21,.08]] as [number,number,number][],on:always},
 {name:'light',pen:.16,lines:[star,...[-.27,-.18,-.09,0,.09,.18,.27].map((y):Pair[]=>[[6.98,-.53+y],[7.66,-.53+y]])],on:always}
]

function buildBack(root:T.Object3D){
 // A plate with four ears, and a raised disc for the engraving.
 const ears:Corner[]=[[18.1,6,3],[12.3,12.2,4],[11.6,16.4,1.9],[7.4,17,1.6],[5,17.2,3]]
 const plate=new T.Shape(outline(ears).map(([x,y])=>new T.Vector2(x,y)))
 put(root,new T.ExtrudeGeometry(plate,{depth:.5,bevelSize:.15,bevelThickness:.15,bevelOffset:-.15,bevelSegments:3}),BRUSHED,0,0,.95)
 const back=groupAt(root,0,0,1)
 back.rotation.y=pi
 put(back,polar([[17,0],[16.9,.12],[16.5,.2],[16.2,.55],[15.8,.85],[15.2,1],[0,1]]),BRUSHED)
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const screw=groupAt(back,sx*9.7,sy*15.3,.03)
  put(screw,polar([[1.35,.03],[1.32,.3],[1.1,.42],[0,.44]],0,0,48),STEEL)
  for(const turn of [.4,.4+pi/2])put(screw,new T.PlaneGeometry(1.3,.3),MAT.darkVoid,0,0,.45).rotation.z=turn
 }
 buildEngraving(back)
}

/** What is engraved in the back. The badge and the ring of words are turned against each other, as on the real plate. */
function buildEngraving(back:T.Object3D){
 const map=mask(1536,26,c=>{
  // Letters on a circle, between two angles clockwise from the top. Heads point out, or in when `inside`.
  const ring=(text:string,from:number,to:number,r:number,h:number,inside=false)=>{
   const step=(to-from)/text.length,w=abs(step)*pi/180*r*.76
   for(const [i,letter] of [...text].entries()){
    if(letter===' ')continue
    c.save();c.rotate((from+step*(i+.5))*pi/180+(inside?pi:0))
    const thin=letter==='I'||letter==='.'?.18:w,middle=inside?-r:r
    squareType(c,[[letter,-thin/2,thin/2]],[middle+h/2,middle-h/2],.17)
    c.restore()
   }
  }
  c.lineWidth=.08
  c.beginPath();c.arc(0,0,9.1,0,tau);c.stroke()
  ring('WATER RESIST 20BAR',-105,-28,11.1,1.15)
  ring('CASIO',-20,8,11.1,1.15)
  ring('3525',17,40,11.1,1.15)
  ring('DW-5600UE',47,96,11.1,1.15)
  ring('ST.STEEL BACK',101,153,11.1,1.15)
  ring('MADE IN THAILAND',158,234,11.1,1.15)
  ring('GA',237,247,11.1,1.15)
  ring('SHOCK ABSORBING STRUCTURE',258,98,8,1,true)
  // The frame around the module number.
  c.lineWidth=.12;c.beginPath();c.arc(0,0,12.05,-75.5*pi/180,-47.5*pi/180);c.arc(0,0,10.15,-47.5*pi/180,-75.5*pi/180,true);c.closePath();c.stroke()
  c.save();c.translate(0,-19.6);badge(c,1.95,.16)
  c.beginPath();for(const [x,y] of [[-3.7,20.4],[4,20.4],[.1,22]])c.lineTo(x,y);c.fill()
  c.restore()
  // The G with its arrow.
  c.lineWidth=.42;c.lineJoin='round';c.beginPath()
  c.moveTo(1.15,-7.2);c.bezierCurveTo(.9,-9.3,-.6,-8.2,-1.3,-5.9);c.bezierCurveTo(-1.8,-4,-1,-3.2,.1,-4.6);c.lineTo(.75,-5.7);c.moveTo(-.5,-5.5);c.lineTo(1.6,-6.1);c.moveTo(.4,-3.4);c.lineTo(.9,-5.7);c.stroke()
 })
 const plate=put(back,new T.CircleGeometry(13,64),sharedStd({color:0x6c6e70,alphaMap:map,transparent:true,roughness:.7,metalness:.3,envMapIntensity:.5}),0,0,1.004)
 plate.castShadow=false
}

/** Ends of the two thick ribs of the strap and the start of its flat part, from the case. */
const RIBS=[2.6,8,8.5,13.6,14.2]
function relief(x:number,s:number){
 const [a,b,c,d,e]=RIBS,rib=(from:number,to:number)=>s<from-.3||s>to+.3?-1.1:-1.1+(.35+.75*smoothstep(s,from+.9,from+1.6))*smoothstep(s,from-.2,from+.1)-1.05*(1-Math.sqrt(1-clamp((s-to+.9)/.95,0,1)**2*.999))
 if(s<(b+c)/2)return max(-1.1,rib(a,b)+.75)+dimple(hypot(abs(x)-8.8,s-a-3.2),1.45,.4)
 if(s<(d+e)/2)return max(-1.1,rib(c,d)+.7)+dimple(hypot(abs(x)-7.8,s-c-3.1),1.4,.4)
 // The flat part has a raised border.
 const start=-1.1+(.35+.75*smoothstep(s,e+.8,e+1.5))*smoothstep(s,e-.2,e+.1),panel=smoothstep(6.1-abs(x),0,.25)*smoothstep(s,e+4.3,e+4.6)
 return max(-1.1,start+.35)-.22*panel
}
const corner=(s:number,end:number)=>.75*(1-Math.sqrt(1-clamp((s-end+1.1)/1.1,0,1)**2*.999))
function halfWidth(s:number){
 const [a,b,c,d,e]=RIBS
 if(s<a)return 8+4*smoothstep(s,a-.25,a)
 if(s<(b+c)/2)return lerp(12.65,12.2,(s-a)/(b-a))-corner(s,b)
 if(s<(d+e)/2)return lerp(11.65,11.15,(s-c)/(d-c))-corner(s,d)
 return lerp(10.5,9,smoothstep(s,e-6,e+26))
}

/** The buckle is a wide bar whose arms sweep in to the pin. */
function buckleFrame(inner:number){
 const s=new T.Shape(),far=5.4,bar=3.9,out=inner+2.6
 s.moveTo(-inner-.9,-5.6)
 s.bezierCurveTo(-inner-1,-2.6,-out,-1,-out,2)
 s.lineTo(-out,far+bar-3.4);s.quadraticCurveTo(-out,far+bar,-out+3.6,far+bar)
 s.lineTo(out-3.6,far+bar);s.quadraticCurveTo(out,far+bar,out,far+bar-3.4)
 s.lineTo(out,2);s.bezierCurveTo(out,-1,inner+1,-2.6,inner+.9,-5.6)
 s.lineTo(inner,-5.6);s.bezierCurveTo(inner,-2.4,inner+.2,-1.4,inner+.2,1)
 s.lineTo(inner+.2,far-2.6);s.quadraticCurveTo(inner+.2,far,inner-2.4,far)
 s.lineTo(-inner+2.4,far);s.quadraticCurveTo(-inner-.2,far,-inner-.2,far-2.6)
 s.lineTo(-inner-.2,1);s.bezierCurveTo(-inner-.2,-1.4,-inner,-2.4,-inner,-5.6);s.closePath()
 return s
}

function dw5600(a:number,b:number){
 const root=new T.Group()
 buildShell(root)
 buildControls(root)
 buildFace(root)
 buildBack(root)
 coin(root,blackResin(),17.3,1.1,.4)
 buildLettering(root)
 const thick=2.9
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,21.8,4.6,1.75)),width:25.2,buckleWidth:18,thick,material:blackResin(),
  resin:{relief,half:halfWidth,steps:[RIBS[0],...[4.7,5.8,6.9,10.5,11.6,12.7],RIBS[0]+1.2,RIBS[1]-.3,8.25,RIBS[2]+1.2,RIBS[3]-.3,13.9,RIBS[4]+1.1,RIBS[4]+4.4]},
  tail:33,holes:{pitch:6.6,before:8,after:3,shape:()=>slotShape(3.6,2),both:true},
  keepers:[{at:12.4,length:12.4,thick:1,slot:[11,1.9]}],
  buckle:{metal:BRUSHED,bow:()=>0,bar:3.9,depth:1.9,square:true,prong:2.6,frame:{shape:buckleFrame,reach:7.4}}
 }))
 return root
}

export const models:Models={
 'casio-dw-5600ue':(a,b)=>dw5600(a,b)
}
