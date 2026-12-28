import * as T from 'three'
import {coin,grid,groupAt,polar,put,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,once,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {blackResin} from '../strap.ts'
import {SAYS,buildScreen,isPm} from '../digital.ts'
import {mask} from '../dial-print.ts'
import {squareType} from '../square-type.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import {dimple,gShockStrap,line,outline,reach} from '../brands/gshock.ts'
import type {Corner,Ribs} from '../brands/gshock.ts'
import type {Models} from '../index.ts'

// G-Shock GW-M5610U-1 (module 3495, Tough Solar, Multi Band 6). Print, solar cell pattern and LCD are measured on
// Casio's straight-on 2000 px macro photo at 53.94 px/mm; case length, ribs and heights on its front, 3/4 and back photos.

const {PI:pi,abs,sin,cos,atan2,hypot,min,max,floor}=Math
const {lerp,clamp,smoothstep}=T.MathUtils

const GLASS=11.55
/** Top of the inner bezel edge, of its outer edge, and of the case beside it. */
const DECK:Pair=[12.15,11.85],STEP=10.65
/** How far the two lettered panels stand above the rest. */
const PANEL=.5

const octagon=(x:number,y:number,sideY:number,topX:number,r:number):Corner[]=>[[x,sideY,r],[topX,y,r]]

const DECK_EDGE=octagon(19.05,17.0,9.6,12.0,7.2),OPENING=octagon(15.15,12.68,8.6,11.1,2.4)
/** Seen from the front: 43.2 mm wide by 46.7 mm long (half: 21.6 x 23.35 mm). */
const PLAN:Corner[]=[
 [21.6,3.1,.5],[20.35,5.1,1.6],[19.55,7.2,3],[19.8,8.9,1],[20.0,10.5,.45],[19.0,11.35,.3],[18.1,10.9,.25],[17.35,11.95,.25],[18.05,12.7,.35],
 [16.45,14.7,.35],[15.35,14.1,.25],[14.55,15.1,.25],[15.05,15.7,.3],[13.8,20.1,7.5],[13.05,22.6,2],[12.75,23.35,.35]
]
/** Height of the shoulder over the strap, by distance from the middle. */
const SHOULDER:Pair[]=[[16.2,10.2],[18.3,9.95],[19.8,9.4],[21.1,8.45],[22.2,7.25],[22.9,6.2],[23.35,5.4]]
const shoulder=(y:number)=>{
 const i=clamp(SHOULDER.findIndex(([at])=>at>y),1,SHOULDER.length-1)||SHOULDER.length-1,[a,p]=SHOULDER[i-1],[b,q]=SHOULDER[i]
 return lerp(p,q,clamp((y-a)/(b-a),0,1))
}

function buildShell(root:T.Object3D){
 const corners=outline(PLAN),deck=reach(outline(DECK_EDGE)),open=reach(outline(OPENING))
 const plan:Pair[]=[]
 corners.forEach(([x,y],i)=>{
  const [u,v]=corners[(i+1)%corners.length],n=Math.ceil(hypot(u-x,v-y)/.24)
  for(let k=0;k<n;k++)plan.push([lerp(x,u,k/n),lerp(y,v,k/n)])
 })
 const OUT=atan2(10.3,17.0),IN=atan2(9.35,12.68)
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
   const k=t*.17
   return [lerp(ox,dx,k),lerp(oy,dy,k),lerp(GLASS-.35,DECK[0]+lift,1-(1-t)**1.8)]
  }
  if(kind===kinds.deck){
   const k=lerp(.17,1,min(t,1)),fall=smoothstep(t,.8,1.04)
   return [lerp(ox,dx,k),lerp(oy,dy,k),lerp(DECK[0],DECK[1],t)+lift*(1-fall)-(1-Math.sqrt(1-clamp((t-.84)/.2,0,1)**2*.999))*.75]
  }
  const lobe=smoothstep(abs(sy),15.2,16.0),away=hypot(sx-dx,sy-dy)
  const ax=abs(sx),ay=abs(sy),notch=max(1-smoothstep(hypot(ax-17.8,ay-11.5),.95,1.2),1-smoothstep(hypot(ax-15.2,ay-14.7),.85,1.1))
  const height=(q:number)=>{
   const y=lerp(abs(dy),ay,q),x=lerp(abs(dx),ax,q),guard=1-smoothstep(ay,3.2,5.6)
   const side=STEP-lerp(.85,.25,guard)*q-1.05*notch*smoothstep(q,.12,.3)
   return lerp(side,shoulder(y),lobe)+lobe*dimple(hypot(x-9.8,y-19.6),1.65,.42)
  }
  const roll=min(.5,away*.5)
  if(kind===kinds.skirt){
   const q=t*(1-roll/max(away,.01))
   return [lerp(dx,sx,q),lerp(dy,sy,q),height(q)-.02]
  }
  const top=height(1-roll/max(away,.01)),low=lerp(lerp(6.1,5.3,smoothstep(ay,5,14)),3.5,lobe)
  if(t<=.12){
   const c=t/.12*pi/2,q=1-roll/max(away,.01)*(1-sin(c))
   return [lerp(dx,sx,q),lerp(dy,sy,q),top-roll*(1-cos(c))]
  }
  if(t<=1){
   return [sx,sy,lerp(top-roll,min(low,top-roll-.6),(t-.12)/.88)]
  }
  const bottom=min(low,top-roll-.6),k=(t-1)/1.4
  const r=hypot(sx,sy),round=min(1,17.4/r),to=lerp(1,lobe>.5?.86:round,smoothstep(k,0,.72)*.9+.1*k),flat=k>.99?0:1
  return [sx*to*(flat||.4),sy*to*(flat||.4),lerp(bottom,1.2,min(1,k/.72)**.8)]
 }
 const g=grid(nx,ring.length-1,(u,v)=>point(1-u,v)),n=g.attributes.normal,{uv,position}=g.attributes
 for(let j=0;j<ring.length;j++){
  const a=j*(nx+1),b=a+nx,x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=hypot(x,y,z)||1
  n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l)
 }
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/8+position.getZ(i)*.09,position.getY(i)/8+position.getZ(i)*.09)
 put(root,g,blackResin())
}

const STEEL=metal('steel','polish'),BRUSHED=metal('steel','satin')

function buildControls(root:T.Object3D){
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const button=groupAt(root,sx*18.1,sy*6.8,8.2)
  button.rotation.y=sx*pi/2
  put(button,polar([[1.42,0],[1.42,1.7],[1.35,1.87],[1.18,1.98],[.68,2.08],[0,2.11]],0,0,64),STEEL)
  const hole=groupAt(root,sx*14.2,sy*18.3,7.1)
  hole.rotation.order='ZYX'
  hole.rotation.set(0,sx*pi/2,sx*sy*.24)
  put(hole,polar([[1.15,.02],[1.08,.06],[1.02,.03],[0,.03]],0,0,48),MAT.darkVoid)
  put(hole,polar([[.84,.03],[.82,.1],[.68,.14],[0,.14]],0,0,48),STEEL)
  for(const turn of [.5,.5+pi/2]){
   const slot=put(hole,new T.PlaneGeometry(1.05,.2),MAT.darkVoid,0,0,.15)
   slot.rotation.z=turn*sx*sy
  }
 }
}

const SPAN:Pair=[31,26.6]
const INK={white:'#d8dadb',blue:'#1fb4e8',gold:'#c4953c',red:'#c8201e',line:'#4e5054',solarBg:'#141215',solarBar:'#2e2a2d'}

function tracePath(c:CanvasRenderingContext2D,corners:Corner[]){
 c.beginPath()
 for(const [x,y] of outline(corners))c.lineTo(x,-y)
 c.closePath()
}

/** Extra glyphs not in square-type.ts (`Z`, `[`, `]`, `+`) drawn in the same Y-up mm coordinates. */
function drawZ(c:CanvasRenderingContext2D,from:number,to:number,[top,bot]:Pair,pen:number){
 c.save();c.lineWidth=pen;c.lineCap='butt';c.lineJoin='miter'
 const t=-top+pen/2,b=-bot-pen/2
 c.beginPath();c.moveTo(from,t);c.lineTo(to,t);c.lineTo(from,b);c.lineTo(to,b);c.stroke()
 c.restore()
}
function drawBracket(c:CanvasRenderingContext2D,from:number,to:number,[top,bot]:Pair,pen:number,right:boolean){
 c.save();c.lineWidth=pen;c.lineCap='square';c.lineJoin='miter'
 const t=-top+pen/2,b=-bot-pen/2,x=right?to-pen/2:from+pen/2,inX=right?from:to
 c.beginPath();c.moveTo(inX,t);c.lineTo(x,t);c.lineTo(x,b);c.lineTo(inX,b);c.stroke()
 c.restore()
}
function drawPlus(c:CanvasRenderingContext2D,from:number,to:number,[top,bot]:Pair,pen:number){
 c.save();c.lineWidth=pen;c.lineCap='square'
 const mx=(from+to)/2,my=-(top+bot)/2,rx=(to-from)/2,ry=(top-bot)/2*.85
 c.beginPath();c.moveTo(mx-rx,my);c.lineTo(mx+rx,my);c.moveTo(mx,my-ry);c.lineTo(mx,my+ry);c.stroke()
 c.restore()
}
function tri(c:CanvasRenderingContext2D,x:number,y:number,dx:number,h:number){
 c.beginPath();c.moveTo(x,-y-h/2);c.lineTo(x,-y+h/2);c.lineTo(x+dx,-y);c.closePath();c.fill()
}

let face:T.Material|undefined
/** The printed solar glass around the display. */
function printedFace(){
 return face??=sharedStd({roughness:.38,metalness:0,envMapIntensity:.18,map:canvasTex(1984,1702,c=>{
  c.translate(992,851);c.scale(64,64)
  // Solar cell perimeter with fine brick/herringbone weave.
  c.fillStyle=INK.solarBg;c.fillRect(-16,-14,32,28)
  c.save()
  c.strokeStyle=INK.solarBar;c.lineWidth=.12;c.lineCap='butt'
  const step=.62
  c.rotate(pi/4)
  for(let row=-36;row<=36;row++){
   const y=row*step
   for(let col=-36;col<=36;col++){
    const x=col*step*2+(row%2)*step
    c.beginPath();c.moveTo(x,y);c.lineTo(x+step*1.58,y);c.stroke()
    c.beginPath();c.moveTo(x+step*1.78,y-step*.38);c.lineTo(x+step*1.78,y+step*.48);c.stroke()
   }
  }
  c.restore()

  // Dark backing behind the solar-zone labels so they stay crisp.
  c.fillStyle='#0d0c0f'
  c.fillRect(-9.2,-12.35,18.6,1.4)
  c.fillRect(-7.2,10.95,14.4,1.25)
  c.fillRect(-14.85,-6.8,1.15,13.6)
  c.fillRect(13.7,-6.8,1.15,13.6)

  // Signature red octagonal border + dark charcoal interior mask.
  c.fillStyle='#191a1d'
  tracePath(c,octagon(13.52,10.72,6.48,9.75,1.65));c.fill()
  c.strokeStyle=INK.red;c.lineWidth=.48
  tracePath(c,octagon(13.52,10.72,6.48,9.75,1.65));c.stroke()
  c.strokeStyle='#2c2e32';c.lineWidth=.07
  tracePath(c,octagon(13.12,10.32,6.28,9.45,1.45));c.stroke()

  // Subtle vertical centre divider above and below the LCD.
  c.strokeStyle=INK.line;c.lineWidth=.09
  c.beginPath();c.moveTo(0,-10.25);c.lineTo(0,-7.45);c.moveTo(0,7.38);c.lineTo(0,10.25);c.stroke()

  // White rounded frame around the LCD (open at bottom for SNZ ALM SIG and L M H).
  c.strokeStyle=INK.white;c.lineWidth=.26
  c.beginPath()
  c.moveTo(-8.55,7.35);c.lineTo(-9.9,7.35);c.quadraticCurveTo(-11.35,7.35,-11.35,5.9)
  c.lineTo(-11.35,-5.95);c.quadraticCurveTo(-11.35,-7.41,-9.9,-7.41)
  c.lineTo(9.9,-7.41);c.quadraticCurveTo(11.35,-7.41,11.35,-5.95)
  c.lineTo(11.35,5.9);c.quadraticCurveTo(11.35,7.35,9.9,7.35);c.lineTo(8.05,7.35)
  c.stroke()

  // Top solar-zone print: CASIO (white) + MULTI BAND 6 (gold).
  c.fillStyle=c.strokeStyle=INK.white
  squareType(c,line('CASIO',[[-8.61,-7.55],[-7.50,-6.39],[-6.31,-5.35],[-5.16,-4.94],[-4.72,-3.66]]),[12.04,11.18],[.25,.20])
  c.fillStyle=c.strokeStyle=INK.gold
  squareType(c,line('MULTIBAND6',[[-1.98,-.92],[-.68,.12],[.38,1.02],[1.22,1.94],[2.12,2.30],[3.02,3.84],[4.06,4.96],[5.18,6.04],[6.26,7.06],[7.86,8.76]]),[11.96,11.22],[.17,.14])
  // Bottom solar-zone print: TOUGH SOLAR (gold).
  squareType(c,line('TOUGHSOLAR',[[-6.32,-5.40],[-5.20,-4.11],[-3.85,-2.86],[-2.60,-1.62],[-1.38,-.40],[.49,1.38],[1.62,2.68],[2.96,3.70],[3.90,5.05],[5.27,6.22]]),[-11.18,-11.94],[.20,.16])

  // Left & right vertical button labels + white dots.
  c.fillStyle=c.strokeStyle=INK.white
  for(const sx of [-1,1])for(const sy of [-1,1]){
   c.beginPath();c.arc(sx*14.23,sy*6.04,.31,0,tau);c.fill()
  }
  const aside=(turn:number,fn:()=>void)=>{c.save();c.rotate(turn);fn();c.restore()}
  aside(-pi/2,()=>{
   squareType(c,line('ADJUST',[[1.81,2.38],[2.51,3.03],[3.12,3.53],[3.70,4.20],[4.33,4.81],[4.90,5.39]]),[14.54,13.94],[.14,.12])
   squareType(c,line('MODE',[[-5.13,-4.38],[-4.22,-3.62],[-3.46,-2.88],[-2.73,-2.25]]),[14.54,13.94],[.14,.12])
  })
  aside(pi/2,()=>{
   squareType(c,line('SET',[[-5.24,-4.76],[-4.61,-4.16],[-4.09,-3.59]]),[14.52,13.92],[.14,.12])
   drawBracket(c,-3.16,-2.96,[14.52,13.92],.12,false)
   squareType(c,line('-', [[-2.80,-2.22]]),[14.52,13.92],[.14,.12])
   drawBracket(c,-2.05,-1.84,[14.52,13.92],.12,true)
   squareType(c,line('SET',[[1.77,2.25],[2.38,2.83],[2.90,3.42]]),[14.52,13.92],[.14,.12])
   drawBracket(c,3.85,4.05,[14.52,13.92],.12,false)
   drawPlus(c,4.18,4.83,[14.52,13.92],.12)
   drawBracket(c,4.96,5.16,[14.52,13.92],.12,true)
  })

  // Top-left gold SHOCK RESIST shield inside red border.
  c.save()
  c.translate(-6.15,-9.05)
  c.strokeStyle=INK.gold;c.fillStyle=INK.gold;c.lineWidth=.14;c.lineJoin='round'
  c.beginPath()
  for(const [x,y] of [[-1.48,-1.18],[1.48,-1.18],[1.85,-.84],[1.85,.36],[0,1.20],[-1.85,.36],[-1.85,-.84]])c.lineTo(x,y)
  c.closePath();c.stroke()
  // Bottom gold filled triangle inside shield.
  c.beginPath();c.moveTo(-1.22,.42);c.lineTo(1.22,.42);c.lineTo(0,.98);c.closePath();c.fill()
  squareType(c,line('SHOCK',[[-1.48,-.96],[-.86,-.34],[-.24,.32],[.44,.94],[1.04,1.54]]),[.94,.42],[.12,.1])
  squareType(c,line('RESIST',[[-1.44,-.92],[-.82,-.34],[-.26,.24],[.34,.48],[.58,1.06],[1.14,1.58]]),[.32,-.20],[.12,.1])
  c.restore()

  // Top-right white labels: ◀ SPLIT·RESET and LIGHT ▶
  c.fillStyle=c.strokeStyle=INK.white
  tri(c,2.23,9.28,-.70,.66)
  squareType(c,line('SPLIT',[[2.73,3.31],[3.44,4.01],[4.14,4.63],[4.74,4.87],[5.00,5.52]]),[9.70,8.86],[.16,.13])
  c.beginPath();c.arc(5.77,-9.28,.12,0,tau);c.fill()
  squareType(c,line('RESET',[[6.09,6.70],[6.81,7.30],[7.42,7.98],[8.13,8.61],[8.72,9.26]]),[9.70,8.86],[.16,.13])
  squareType(c,line('LIGHT',[[5.65,6.07],[6.18,6.31],[6.44,7.00],[7.13,7.68],[7.78,8.30]]),[8.56,7.84],[.16,.13])
  tri(c,8.72,8.20,.69,.62)

  // Bottom-left white SNZ ALM SIG + blue WATER RESIST / 20BAR.
  squareType(c,line('SN', [[-8.30,-7.76],[-7.59,-6.94]]),[-7.20,-7.88],[.15,.13])
  drawZ(c,-6.78,-6.24,[-7.20,-7.88],.14)
  squareType(c,line('ALM', [[-5.72,-5.09],[-4.94,-4.50],[-4.35,-3.53]]),[-7.20,-7.88],[.15,.13])
  squareType(c,line('SIG', [[-2.72,-2.18],[-1.99,-1.86],[-1.68,-1.08]]),[-7.20,-7.88],[.15,.13])
  c.fillStyle=c.strokeStyle=INK.blue
  squareType(c,line('WATERRESIST',[[-9.82,-8.72],[-8.54,-7.62],[-7.46,-6.74],[-6.58,-5.84],[-5.68,-4.92],[-4.18,-3.38],[-3.18,-2.38],[-2.33,-1.57],[-1.38,-1.21],[-1.03,-.27],[-.16,.62]]),[-8.38,-9.16],[.19,.16])
  squareType(c,line('20BAR',[[-7.31,-6.46],[-6.28,-5.35],[-5.07,-4.20],[-4.05,-2.96],[-2.77,-1.88]]),[-9.38,-10.10],[.19,.16])

  // Bottom-right white L ▪ M ▪ H, RECEIVING ▶, START·STOP ▶.
  c.fillStyle=c.strokeStyle=INK.white
  squareType(c,line('L',[[1.66,2.24]]),[-7.24,-7.94],[.15,.12])
  c.fillRect(3.04,7.46,.32,.32)
  squareType(c,line('M',[[4.14,5.04]]),[-7.24,-7.94],[.15,.12])
  c.fillRect(5.84,7.46,.32,.32)
  squareType(c,line('H',[[6.94,7.68]]),[-7.24,-7.94],[.15,.12])
  squareType(c,line('RECEIVING',[[2.88,3.48],[3.62,4.12],[4.24,4.85],[4.98,5.48],[5.63,5.77],[5.90,6.50],[6.63,6.78],[6.94,7.61],[7.76,8.37]]),[-8.40,-9.14],[.14,.12])
  tri(c,8.80,-8.77,.70,.64)
  squareType(c,line('START',[[2.05,2.64],[2.72,3.27],[3.35,4.00],[4.11,4.70],[4.79,5.35]]),[-9.39,-10.08],[.14,.12])
  c.beginPath();c.arc(5.54,9.74,.11,0,tau);c.fill()
  squareType(c,line('STOP',[[5.81,6.39],[6.48,7.04],[7.11,7.74],[7.87,8.44]]),[-9.39,-10.08],[.14,.12])
  tri(c,8.80,-9.74,.70,.64)
 })})
}

const WORDS:[string,Pair[],Pair,Pair][]=[
 ['PROTECTION',[[-8.63,-7.09],[-6.83,-5.27],[-5.05,-3.22],[-2.98,-1.42],[-1.10,.29],[.49,2.14],[2.36,3.90],[4.16,4.57],[4.87,6.68],[6.94,8.74]],[16.12,14.82],[.32,.26]],
 ['G-SHOCK',[[-9.15,-6.72],[-6.18,-5.01],[-4.50,-2.22],[-1.81,.60],[1.05,3.61],[4.03,6.41],[6.83,9.32]],[-13.52,-15.72],[.46,.38]]
]
const letterMats=once(()=>WORDS.map(([text,edges,[top,bottom],pen])=>{
 const y=(top+bottom)/2,map=mask(1536,20,c=>squareType(c,line(text,edges),[top-y,bottom-y],pen))
 return sharedStd({color:0xc8cbce,alphaMap:map,bumpMap:map,bumpScale:1.2,transparent:true,roughness:.58,envMapIntensity:.5})
}))
/** Paint in the moulded letters of the two panels. */
function buildLettering(root:T.Object3D){
 const mats=letterMats()
 WORDS.forEach(([, ,[top,bottom]],idx)=>{
  const y=(top+bottom)/2
  const at=(abs(y)-12.68)/(17.0-12.68),t=(at-.17)/.83,fall=(DECK[0]-DECK[1])/(.83*(17.0-12.68))
  const paint=put(root,new T.PlaneGeometry(20,20),mats[idx],0,y,lerp(DECK[0],DECK[1],t)+PANEL+.012)
  const flat=paint.geometry.attributes.position
  for(let i=0;i<flat.count;i++)flat.setY(i,flat.getY(i)>0?1.3:-1.3)
  const uv=paint.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setY(i,.5+flat.getY(i)/20)
  paint.rotation.x=(y>0?-1:1)*Math.atan(fall)
  paint.castShadow=false
 })
}

/** Half of the LCD aperture, and its depth below the printed glass. */
const LCD:Pair=[10.55,6.62],LCD_Y=.06,SUNK=.35
const lcdBack=sharedStd({color:0xb5b8ad,roughness:.6,envMapIntensity:.5})
const lcdSegment=sharedStd({color:0x030405,roughness:.45,envMapIntensity:.08})
function buildFace(root:T.Object3D){
 const [w,h]=SPAN,z=GLASS-.5,r=.55,frame=new T.Shape([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([x,y])=>new T.Vector2(x,y)))
 const edge=outline([[LCD[0],LCD[1],r]]).map(([x,y])=>new T.Vector2(x,y+LCD_Y))
 frame.holes.push(new T.Path(edge))
 const g=new T.ShapeGeometry(frame),{uv,position}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/w,.5+position.getY(i)/h)
 put(root,g,printedFace(),0,0,z)
 const wall=grid(edge.length,1,(u,v)=>{const p=edge[Math.round(u*edge.length)%edge.length];return [p.x,p.y,z-SUNK*(1-v)]})
 put(root,facing(wall),MAT.darkVoid)
 put(root,new T.PlaneGeometry(2*LCD[0]+.4,2*LCD[1]+.4),lcdBack,0,LCD_Y,z-SUNK-.02)
 buildScreen(root,z-SUNK,[
  {name:'hours',at:[-10.10,-4.79],width:2.55,height:5.21,stroke:.84,gap:.06,places:[3.38],slant:.11,lens:true,text:SAYS.hours},
  {name:'minutes',at:[-2.30,-4.81],width:2.86,height:5.23,stroke:.88,gap:.06,places:[3.44],slant:.11,lens:true,text:SAYS.minutes},
  {name:'seconds',at:[4.78,-4.85],width:2.10,height:4.06,stroke:.66,gap:.05,places:[2.56],slant:.11,lens:true,text:SAYS.seconds},
  {name:'weekday',at:[-5.32,2.59],width:1.82,height:2.96,stroke:.54,gap:.05,places:[2.54],slant:.11,lens:true,text:SAYS.weekday},
  {name:'month',at:[1.10,2.70],width:1.40,height:2.67,stroke:.1,gap:.045,places:[1.88],blocks:true,text:SAYS.month},
  {name:'date',at:[5.81,2.70],width:1.40,height:2.67,stroke:.1,gap:.045,places:[1.86],blocks:true,text:SAYS.date}
 ],signs,lcdSegment)
 const pane=new T.Shape(outline(octagon(15.3,12.85,8.6,11.1,2.4)).map(([x,y])=>new T.Vector2(x,y)))
 put(root,new T.ShapeGeometry(pane,4),MAT.crystal,0,0,GLASS).renderOrder=1
}

function facing(g:T.BufferGeometry){
 const index=g.index!
 for(let i=0;i<index.count;i+=3){const a=index.getX(i);index.setX(i,index.getX(i+1));index.setX(i+1,a)}
 g.computeVertexNormals()
 return g
}

const always=()=>true
const boxRect=(x0:number,x1:number,y0:number,y1:number):Pair[]=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]
const signs=[
 // Colon between hours and minutes (two slanted square dots).
 {name:'colon',areas:[boxRect(-3.12,-2.54,-1.68,-1.08),boxRect(-3.36,-2.78,-3.84,-3.24)],on:always},
 // Dot between month and day in the dot-matrix date box.
 {name:'dot',areas:[boxRect(4.85,5.24,2.70,3.16)],on:always},
 // Rounded rectangle around the date field.
 {name:'box',pen:.09,lines:[outline([[5.16,2.20,.42]]).map(([x,y]):Pair=>[x+5.15,y+4.00])].map(l=>[...l,l[0]]),on:always},
 // P indicator (PM).
 {name:'pm',pen:.24,lines:[[[-10.30,.08],[-10.30,.92],[-9.84,.92],[-9.74,.80],[-9.74,.58],[-9.84,.46],[-10.30,.46]]] as Pair[][],on:isPm},
 // RCVD indicator.
 {name:'rcvd',pen:.21,lines:[
  // R
  [[-10.08,4.90],[-10.08,5.88],[-9.52,5.88],[-9.42,5.76],[-9.42,5.48],[-9.52,5.38],[-10.08,5.38]],[[-9.68,5.38],[-9.38,4.90]],
  // C
  [[-8.54,5.76],[-8.66,5.88],[-8.96,5.88],[-9.08,5.76],[-9.08,5.02],[-8.96,4.90],[-8.66,4.90],[-8.54,5.02]],
  // V
  [[-8.26,5.88],[-7.92,4.90],[-7.58,5.88]],
  // D
  [[-7.32,4.90],[-7.32,5.88],[-6.92,5.88],[-6.76,5.72],[-6.76,5.06],[-6.92,4.90],[-7.32,4.90]]
 ] as Pair[][],on:always},
 // PS (Power Saving) indicator.
 {name:'ps',pen:.21,lines:[
  // P
  [[-9.94,3.62],[-9.94,4.34],[-9.42,4.34],[-9.30,4.24],[-9.30,4.04],[-9.42,3.94],[-9.94,3.94]],
  // S
  [[-8.26,4.24],[-8.38,4.34],[-8.76,4.34],[-8.88,4.24],[-8.88,4.08],[-8.76,3.98],[-8.38,3.98],[-8.26,3.88],[-8.26,3.72],[-8.38,3.62],[-8.76,3.62],[-8.88,3.72]]
 ] as Pair[][],on:always},
 // Music note / chime icon above seconds.
 {name:'chime',pen:.16,lines:[[[6.36,.42],[6.36,1.48],[6.88,1.16],[6.74,.74]],[[5.82,.56],[6.76,1.22]]] as Pair[][],dots:[[6.12,.36,.24]] as [number,number,number][],on:always},
 // LT (Auto Light) indicator above seconds.
 {name:'lt',pen:.20,lines:[[[7.96,.22],[7.96,-.52],[8.52,-.52]],[[8.70,.22],[9.38,.22]],[[9.04,.22],[9.04,-.52]]] as Pair[][],on:always},
 // Bottom status divider + 4 active dashes (SNZ, ALM, SIG, H).
 {name:'bars',pen:.08,lines:[[[-10.4,-5.45],[10.4,-5.45]],[[.0,-5.45],[.0,-6.50]]] as Pair[][],areas:[
  boxRect(-8.36,-6.22,-6.18,-5.78),
  boxRect(-5.68,-3.54,-6.18,-5.78),
  boxRect(-2.76,-.88,-6.18,-5.78),
  boxRect(6.48,8.42,-6.18,-5.78)
 ],on:always}
]

function buildBack(root:T.Object3D){
 const ears:Corner[]=[[18.1,5.8,3],[12.3,11.8,4],[11.5,15.8,1.9],[7.4,16.4,1.6],[5,16.6,3]]
 const plate=new T.Shape(outline(ears).map(([x,y])=>new T.Vector2(x,y)))
 put(root,new T.ExtrudeGeometry(plate,{depth:.5,bevelSize:.15,bevelThickness:.15,bevelOffset:-.15,bevelSegments:3}),BRUSHED,0,0,.95)
 const back=groupAt(root,0,0,1)
 back.rotation.y=pi
 put(back,polar([[16.6,0],[16.5,.12],[16.1,.2],[15.8,.55],[15.4,.85],[14.8,1],[0,1]]),BRUSHED)
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const screw=groupAt(back,sx*9.6,sy*14.7,.03)
  put(screw,polar([[1.32,.03],[1.29,.3],[1.08,.42],[0,.44]],0,0,48),STEEL)
  for(const turn of [.4,.4+pi/2])put(screw,new T.PlaneGeometry(1.25,.28),MAT.darkVoid,0,0,.45).rotation.z=turn
 }
 buildEngraving(back)
}

/** Caseback engraving matched to Casio's GW-M5610U-1 caseback macro (module 3495). */
const backEngravingMat=once(()=>{
 const map=mask(1536,26,c=>{
  const ring=(text:string,from:number,to:number,r:number,h:number,inside=false)=>{
   const step=(to-from)/text.length,w=abs(step)*pi/180*r*.76
   for(const [i,letter] of [...text].entries()){
    if(letter===' ')continue
    c.save();c.rotate((from+step*(i+.5))*pi/180+(inside?pi:0))
    const thin=letter==='I'||letter==='.'?.18:w,middle=inside?-r:r
    squareType(c,[[letter,-thin/2,thin/2]],[middle+h/2,middle-h/2],.16)
    c.restore()
   }
  }
  c.lineWidth=.08
  c.beginPath();c.arc(0,0,9.2,0,tau);c.stroke()
  // Outer ring.
  ring('WATER RESIST 20BAR',-110,-32,11.0,1.12)
  ring('CASIO',-24,4,11.0,1.12)
  ring('3495',13,36,11.0,1.12)
  ring('GW-M5610U',44,96,11.0,1.12)
  ring('ST.STEEL BACK',102,155,11.0,1.12)
  ring('MADE IN THAILAND',161,233,11.0,1.12)
  ring('GE',237,247,11.0,1.12)
  // Inner ring.
  ring('MULTI BAND 6',-108,-38,7.9,0.92)
  ring('TOUGH SOLAR',-12,56,7.9,0.92)
  ring('SHOCK ABSORBING STRUCTURE',248,96,7.9,0.92,true)
  // Curved box around module 3495.
  c.lineWidth=.12;c.beginPath();c.arc(0,0,11.95,-79*pi/180,-51*pi/180);c.arc(0,0,10.05,-51*pi/180,-79*pi/180,true);c.closePath();c.stroke()
  // Center SHOCK RESIST shield.
  c.save();c.translate(0,-1.0)
  c.lineWidth=.28;c.lineJoin='round'
  c.beginPath()
  for(const [x,y] of [[-4.2,-2.2],[4.2,-2.2],[5.2,-1.2],[5.2,1.6],[0,3.6],[-5.2,1.6],[-5.2,-1.2]])c.lineTo(x,y)
  c.closePath();c.stroke()
  squareType(c,line('SHOCK',[[-4.2,-2.7],[-2.4,-.9],[-.6,1.0],[1.3,2.7],[3.0,4.4]]),[1.5,.2],[.30,.24])
  squareType(c,line('RESIST',[[-4.0,-2.5],[-2.2,-.9],[-.6,.8],[1.1,1.5],[1.8,3.2],[3.4,4.6]]),[-.1,-1.4],[.30,.24])
  c.restore()
  // G with arrow above shield.
  c.lineWidth=.38;c.lineJoin='round';c.beginPath()
  c.moveTo(.4,-6.3);c.bezierCurveTo(.1,-8.1,-1.2,-7.2,-1.8,-5.2);c.bezierCurveTo(-2.2,-3.6,-1.5,-2.9,-.5,-4.1);c.lineTo(.1,-5.0)
  c.moveTo(-1.1,-4.8);c.lineTo(.8,-5.4);c.moveTo(-.2,-3.1);c.lineTo(.2,-5.0);c.stroke()
  // CE mark below shield.
  squareType(c,line('CE',[[1.6,2.6],[3.0,4.0]]),[-3.4,-4.7],[.2,.16])
 })
 return sharedStd({color:0x6c6e70,alphaMap:map,transparent:true,roughness:.7,metalness:.3,envMapIntensity:.5})
})
function buildEngraving(back:T.Object3D){
 const plate=put(back,new T.CircleGeometry(12.8,64),backEngravingMat(),0,0,1.004)
 plate.rotation.z=pi
 plate.castShadow=false
}

/** The ribs of the strap, slightly more compact than DW-5600UE. */
const RIBS:Ribs=[2.4,7.6,8.1,13.0,13.6]

function gwm5610(a:number,b:number){
 const root=new T.Group()
 buildShell(root)
 buildControls(root)
 buildFace(root)
 buildBack(root)
 coin(root,blackResin(),17.0,1.1,.4)
 buildLettering(root)
 fitBand(root,a,b,(band,a,b)=>gShockStrap(band,new BandPath(wristCurve(a,b,20.7,4.4,1.75)),RIBS))
 return root
}

export const models:Models={
 'casio-gw-m5610u':(a,b)=>gwm5610(a,b)
}
