import * as T from 'three'
import {figures} from '../../calendar.ts'
import {calatravaCross} from '../../brands/patek.ts'
import {capitals,mask} from '../../dial-print.ts'
import {coin,groupAt,handAt,polar,put,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import {MAT,canvasTex,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {DATE,P12,P36,P48,S15,S30,S45,S60} from '../../print/nautilus-moon-print.ts'
import {DIAL,DIAL_Z,baton,dotRadius,gold,hub,nautilusWatch,neck,printInk,ribbedDial} from '../nautilus.ts'
import type {Models} from '../../index.ts'

const {sin,cos,PI:pi}=Math

// Patek Philippe Nautilus 5712/1A-001: moon phase, pointer date, small seconds and power reserve.
// Case and bracelet are the 5711's. The dial is measured on a straight front photo at 38.2 px/mm.
const HEIGHT=8.52
/** Middles of the three small dials, in millimetres with Y up. */
const DATE_AT:Pair=[-3.52,-6.14],SECONDS_AT:Pair=[7.24,-6.2],RESERVE_AT:Pair=[-6.11,6.14]
const DATE_R=5.85,SECONDS_R=4.57
/** The sky behind the moon: a half disc above two humps. */
const SKY=3.9,HUMP=1.86,HUMP_X=1.97
/** One day on the date scale, whose 31 stands at 12. */
const DAY=tau/31

const polish=metal('steel','polish')

/** A circle in canvas coordinates, Y down. */
const ring=(c:CanvasRenderingContext2D,[x,y]:Pair,r:number)=>{c.beginPath();c.arc(x,-y,r,0,tau)}

let dialMat:T.Material|undefined
const dialMaterial=()=>dialMat??=ribbedDial((c,base,relief)=>{
 // The reserve scale lies on a plain fan, without ribs.
 c.save();c.beginPath()
 const [x,y]=RESERVE_AT,from=62*pi/180-pi/2,to=218*pi/180-pi/2
 c.arc(x,-y,5.1,from,to);c.arc(x,-y,2.9,to,from,true);c.closePath()
 c.fillStyle=base;c.fill();c.restore()
 for(const [at,r,inner] of [[DATE_AT,DATE_R,3.95],[SECONDS_AT,SECONDS_R,0]] as const){
  ring(c,at,r);c.fillStyle=base;c.fill()
  if(!relief){
   c.fillStyle='rgba(4,8,16,.34)';c.fill()
   // Fine circles turned into the middle of the dial.
   c.lineWidth=.07
   for(let i=.3;i<r-.2;i+=.19){ring(c,at,i);c.strokeStyle='rgba(150,176,205,.13)';c.stroke()}
   if(inner){ring(c,at,inner);c.lineWidth=.06;c.strokeStyle='rgba(0,0,0,.45)';c.stroke()}
  }
  ring(c,at,r);c.lineWidth=.16;c.strokeStyle=relief?'#808080':'rgba(2,4,9,.6)';c.stroke()
  if(!relief){ring(c,at,r+.11);c.lineWidth=.05;c.strokeStyle='rgba(170,196,222,.35)';c.stroke()}
 }
 if(relief)return
 const [dx,dy]=DATE_AT
 c.save()
 c.beginPath();c.arc(dx,-dy,SKY,pi,tau);c.closePath();c.clip()
 c.beginPath();c.rect(dx-SKY,-dy-SKY,2*SKY,SKY+.1)
 for(const side of [-1,1]){c.moveTo(dx+side*HUMP_X+HUMP,-dy);c.arc(dx+side*HUMP_X,-dy,HUMP,0,tau)}
 c.clip('evenodd')
 c.fillStyle='#0b1330';c.fillRect(dx-SKY,-dy-SKY,2*SKY,2*SKY)
 c.restore()
})

const star=(c:CanvasRenderingContext2D,x:number,y:number,r:number)=>{
 c.beginPath()
 for(let i=0;i<10;i++){
  const a=i*pi/5,q=i%2?r*.42:r
  c.lineTo(x+q*sin(a),-y-q*cos(a))
 }
 c.closePath();c.fill()
}
/** Print that stands where the photo has it, turned by `angle` clockwise about its middle. */
const turned=(c:CanvasRenderingContext2D,[x,y]:Pair,angle:number,draw:()=>void)=>{
 c.save();c.translate(x,-y);c.rotate(angle*pi/180);draw();c.restore()
}

let whiteMat:T.Material|undefined,redMat:T.Material|undefined
const white=()=>whiteMat??=printInk(mask(3072,2*DIAL,c=>{
 // Minute dots. Markers and the small dials take the place of some, and 5 and 7 o'clock get large ones.
 for(let i=0;i<60;i++){
  if([59,0,1,5,10,15,20,21,22,23,30,40,45,50,55].includes(i))continue
  const a=i*pi/30,q=Math.abs(((i+7.5)%15)-7.5)*6,r=dotRadius(q)*1.012
  c.beginPath();c.arc(sin(a)*r,-cos(a)*r,i===25||i===35?.22:.12,0,tau);c.fill()
 }
 c.save();c.translate(3.5,0)
 capitals(c,'PATEKPHILIPPE',-3.63,8.2,.79,.118,[-.07,-.15,.09,.11,.34,.09,.17,.16,.09,.15,.09,.1])
 capitals(c,'GENEVE',-2.08,3.1,.62,.098,[.1,.09,.12,-.05,.06])
 c.restore()
 capitals(c,'SWISS',13.12,1.9,.34,.072,[.07,.07,.07,.07])
 // Numerals traced from the photo. The date's are kept to their ring, away from the hand and the moon.
 c.save();ring(c,DATE_AT,DATE_R);c.arc(DATE_AT[0],-DATE_AT[1],4.12,0,tau,true);c.clip()
 c.fill(new Path2D(DATE),'evenodd')
 c.restore()
 for(const path of [S60,S15,S30,S45,P12,P36,P48])c.fill(new Path2D(path),'evenodd')
 // The hour hand covers the 24 in the photo.
 turned(c,[-3.12,3.42],-42,()=>{c.lineWidth=.001;figures(c,24,{x:0,y:0,height:.98,pen:.13,one:.6,two:1.3})})
 c.beginPath();c.arc(-3.99,-3.99+.9,.11,0,tau);c.fill()
 // Small seconds: a track of sixty with every fifth longer.
 const [sx,sy]=SECONDS_AT
 c.lineCap='butt'
 for(let i=0;i<60;i++){
  const a=i*pi/30,long=i%5===0,from=long?3.66:3.92,to=4.44
  c.lineWidth=long?.16:.085
  c.beginPath();c.moveTo(sx+from*sin(a),-sy-from*cos(a));c.lineTo(sx+to*sin(a),-sy-to*cos(a));c.stroke()
 }
 // Dots of the reserve scale at 36 and 48 hours.
 for(const [x,y] of [[-5.63,2.45],[-7.61,2.77]]){c.beginPath();c.arc(x,-y,.11,0,tau);c.fill()}
 c.beginPath();c.arc(-2.5,-5.33,.12,0,tau);c.fill()
}))
/** The 1 of the date and the low end of the reserve are red. */
const red=()=>redMat??=sharedStd({color:0xb22432,transparent:true,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,alphaMap:mask(2048,2*DIAL,c=>{
 turned(c,[-2.48,-1.33],11.6,()=>figures(c,1,{x:0,y:0,height:1.34,pen:.2,one:.7,two:1.4}))
 for(const [x,y] of [[-2.69,7.45],[-2.52,6.96],[-2.48,6.4],[-2.42,5.86]]){c.beginPath();c.arc(x,-y,.13,0,tau);c.fill()}
})})

const moon=sharedStd({color:0xc3c7cc,metalness:.45,roughness:.55,envMapIntensity:.8})

/** A short bar marker whose inner end is cut along a small dial. `end` runs along that end, from -X to +X. */
function cutMarker(parent:T.Object3D,hour:number,to:number,end:Pair[]){
 const h=groupAt(parent,0,0,0,-hour*pi/6),bevel=.07
 /** The outline, drawn in from every side by `by`. */
 const shape=(by:number)=>{
  const w=.59-by
  return new T.Shape([...end.map(([x,y]):Pair=>[x*w/.59,y+by]),[w,to-by],[-w,to-by]].map(([x,y])=>new T.Vector2(x,y)))
 }
 const body=shape(bevel)
 body.holes.push(new T.Path(shape(.22).getPoints().reverse()))
 put(h,new T.ExtrudeGeometry(body,{depth:.35,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3}),gold)
 put(h,new T.ExtrudeGeometry(shape(.28),{depth:.33,bevelEnabled:false}),MAT.lumeGreen)
}

/** White hand of a small dial, with its ring round the pivot, pointing to 12. */
function pointer(parent:T.Object3D,length:number,tail:number,boss:number){
 const s=new T.Shape()
 s.moveTo(-.13,0);s.lineTo(-.095,length);s.lineTo(.095,length);s.lineTo(.13,0);s.lineTo(.13,-tail);s.lineTo(-.13,-tail);s.closePath()
 put(parent,new T.ExtrudeGeometry(s,{depth:.05,bevelThickness:.012,bevelSize:.012,bevelSegments:1}),handWhite)
 coin(parent,handWhite,boss,.04,.08)
 coin(parent,polish,.2,.07,.1)
}
const handWhite=sharedStd({color:0xf6f8f9,metalness:.05,roughness:.45,envMapIntensity:1})

function buildDial(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z)
 put(p,new T.CircleGeometry(DIAL,160),dialMaterial()).castShadow=false
 put(p,new T.CircleGeometry(DIAL,160),white(),0,0,.006).castShadow=false
 put(p,new T.CircleGeometry(DIAL,128),red(),0,0,.008).castShadow=false
 // Hour markers. The small dials leave no room at 4, 5 and 7, and cut those at 6 and 8 short.
 for(const [hour,from,to] of [[0,8.9,12.65],[1,9.5,13.35],[2,9.5,13.35],[3,9,12.85],[9,9,12.85],[10,9.5,13.35],[11,9.5,13.35]]){
  const h=groupAt(p,0,0,0,-hour*pi/6)
  const make=(x:number)=>baton(h,{x,from,to,width:1.18,z:0,height:.42,lume:[from+.3,to-.3],channel:.4})
  if(hour===0)for(const s of [-1,1])make(s*.63)
  else make(0)
 }
 // The date dial cuts the inner end of the marker at 6 by one corner, and the one at 8 on a slant.
 cutMarker(p,6,12.75,[[-.59,11.36],[0,11.36],[.59,11.8]])
 cutMarker(p,8,13.45,[[-.59,11.45],[.59,10.85]])
 // The moon and its stars stand a little proud of the sky.
 const [dx,dy]=DATE_AT
 put(p,new T.CircleGeometry(1.38,64),moon,dx-.27,dy+2.2,.02)
 const stars=sharedStd({color:0xdfe2e6,transparent:true,roughness:.5,alphaMap:mask(1024,2*DIAL,c=>{
  star(c,dx+2.02,dy+2.15,.42);star(c,dx-2.38,dy+1.55,.36);star(c,dx+3.05,dy+1.3,.26)
 })})
 put(p,new T.CircleGeometry(DIAL,96),stars,0,0,.012).castShadow=false

 pointer(handAt(p,'seconds',.1,37.3*pi/180,...SECONDS_AT),4.15,1.45,.62)
 // The date hand counts from 31 at 12, a day ahead of the app's scale, which starts with 1 there.
 const scale=groupAt(p,...DATE_AT,.1,-DAY)
 pointer(handAt(scale,'date',0,-17*DAY),4.17,1.4,.6)
 // Power reserve, at about 40 of its 48 hours.
 pointer(groupAt(p,...RESERVE_AT,.1,-214*pi/180),3.77,1.38,.66)

 const hour=handAt(p,'hour',.62,54.1*pi/180)
 baton(hour,{from:1.65,to:8.3,width:1.4,z:0,height:.2,lume:[2.05,7.88],channel:.58,round:true})
 neck(hour,1.95,.66)
 const minute=handAt(p,'minute',.98,-57.8*pi/180)
 baton(minute,{from:1.65,to:12.35,width:1.2,z:0,height:.18,lume:[2.05,11.97],channel:.46,round:true})
 neck(minute,1.95,.6)
 hub(hour,gold,1.2,0,.24);hub(minute,gold,1.06,0,.22)
 put(minute,polar([[.3,.22],[.3,.3],[.2,.34],[.001,.35]],0,0,48),polish)
}

/* ---------- Calibre 240 PS IRM C LU ---------- */

let movementMat:T.Material|undefined
/** Seen through the sapphire back: a small gold rotor sunk level with the striped bridges. */
const microRotor=()=>movementMat??=sharedStd({metalness:.55,roughness:.36,envMapIntensity:.9,map:canvasTex(1536,1536,c=>{
 const disc=(x:number,y:number,r:number,fill:string,line='')=>{
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill()
  if(line){c.strokeStyle=line;c.stroke()}
 }
 const striped=(shape:Path2D)=>{
  c.save();c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=14;c.fillStyle='#b9b8b6';c.fill(shape);c.shadowBlur=0;c.clip(shape);c.rotate(.55)
  for(let x=-18;x<18;x+=1.5){
   const g=c.createLinearGradient(x,0,x+1.5,0)
   g.addColorStop(0,'#a3a2a0');g.addColorStop(.12,'#c6c5c3');g.addColorStop(1,'#e4e3e0')
   c.fillStyle=g;c.fillRect(x,-18,1.5,36)
  }
  c.restore();c.lineWidth=.14;c.strokeStyle='#f2f1ee';c.stroke(shape)
 }
 c.translate(768,768);c.scale(768/12.1,768/12.1)
 // Drawn as seen from behind with 12 o'clock on top, as the photo shows it.
 c.rotate(pi)
 c.fillStyle='#77797b';c.fillRect(-13,-13,26,26)
 c.lineWidth=.05
 for(let r=.6;r<13;r+=.55)for(let i=0;i<r*11;i++)disc(r*cos(i/r/1.75),r*sin(i/r/1.75),.4,'rgba(205,208,210,.35)','rgba(70,72,74,.4)')
 const wheel=(x:number,y:number,r:number,n:number)=>{
  disc(x,y,r,'#c99c4e','#6f4d1c')
  c.save();c.translate(x,y);c.fillStyle='#6f4d1c'
  for(let i=0;i<n;i++){c.rotate(tau/n);c.fillRect(-.035,-r,.07,.3)}
  for(let i=0;i<5;i++){c.rotate(tau/5);c.beginPath();c.arc(0,-r*.5,r*.22,0,tau);c.fillStyle='#55524e';c.fill()}
  c.restore();disc(x,y,.4,'#d9d8d5','#4c4b49')
 }
 wheel(-.4,-1.6,3,60);wheel(-2.9,4.6,2.6,72)
 // The upper bridge carries the name. It and the lower ones cover most of the plate.
 striped(new Path2D('M-11.3 -1.6 A11.4 11.4 0 0 1 5.4 -10 C6 -7.6 5 -6 2.6 -5.6 C.2 -5.2 -2.4 -4.6 -3.2 -2.6 C-4 -.6 -2.8 1.4 -4.2 3.2 C-5.8 4.8 -9 3.8 -11 3.6 Z'))
 striped(new Path2D('M-10.2 5.1 C-7.4 4.8 -5.4 6.6 -3.6 6.4 C-2 6 -2.6 3.4 -.6 2 C1 1.2 2 4.4 4 5.6 C6 6.6 7.8 5.6 10 5.4 A11.4 11.4 0 0 1 -10.2 5.1 Z'))
 // The balance with its cock, and the seal.
 c.lineWidth=.45;c.strokeStyle='#c99c4e';c.beginPath();c.arc(-.3,6.9,2.5,0,tau);c.stroke()
 for(let i=0;i<3;i++){c.lineWidth=.22;c.beginPath();c.moveTo(-.3,6.9);c.lineTo(-.3+2.5*sin(i*tau/3+.4),6.9+2.5*cos(i*tau/3+.4));c.stroke()}
 striped(new Path2D('M-4.4 8.6 C-3 6.4 -.8 6.2 .6 6.4 C2 6.8 3.4 7.4 4.4 8.6 C3.6 9.8 2 9.6 .8 8.4 L-.6 8 C-2 8.8 -3.2 10 -4.4 8.6 Z'))
 // The micro rotor: a gold half disc in its own well, off the middle.
 disc(3.4,0,6,'#a9aaab','#e8e7e4')
 const half=new Path2D();half.arc(3.4,0,5.6,-pi/2,pi/2);half.closePath()
 const g=c.createLinearGradient(3,-5,9,5)
 g.addColorStop(0,'#c99a4e');g.addColorStop(.45,'#edcb88');g.addColorStop(1,'#bd8c42')
 c.save();c.shadowColor='rgba(0,0,0,.65)';c.shadowBlur=16;c.fillStyle=g;c.fill(half);c.restore()
 c.save();c.clip(half)
 for(let y=-6;y<6;y+=1.2){c.fillStyle='rgba(120,76,20,.16)';c.fillRect(3,y,7,.45)}
 c.restore();c.lineWidth=.1;c.strokeStyle='#8a5f22';c.stroke(half)
 c.save();c.translate(6.1,0);c.scale(1.5,1.5);c.fillStyle='#9a6c28';calatravaCross(c);c.restore()
 disc(3.4,0,1.5,'#c9c8c5','#4c4b49');disc(3.4,0,.55,'#8d8c8a','#383735')
 c.lineWidth=.06
 for(const [x,y] of [[-4.6,-2.6],[-3,-4.6],[1.4,-6.6],[-5.6,1.4],[1.2,8],[-2.4,8.6],[6.4,7.2]] as const){
  disc(x,y,.5,'#efeeeb','#6a6967');disc(x,y,.36,'#9c2465');disc(x-.09,y-.09,.11,'#e79bc4')
 }
 for(const [x,y] of [[-9.6,1.6],[-4.8,-.4],[3.4,-8.6],[-3.8,7.6],[4.2,8.6],[-8,6.4],[-7,2.8]] as const){
  disc(x,y,.5,'#e4e3e0','#5b5a58');c.save();c.translate(x,y);c.rotate(x);c.fillStyle='#4a4947';c.fillRect(-.44,-.06,.88,.12);c.restore()
 }
 // The seal stands on the upper bridge, at the end of the name.
 c.save();c.translate(1.3,-9);c.lineWidth=.16;c.strokeStyle='#a8741f'
 c.beginPath();c.moveTo(-.55,-.55);c.lineTo(.55,-.55);c.lineTo(.55,.2);c.lineTo(0,.75);c.lineTo(-.55,.2);c.closePath();c.stroke()
 c.fillStyle='#a8741f';c.font='700 .8px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('PP',0,-.1);c.restore()
 // Gold lettering round the upper bridge.
 c.fillStyle='#a8741f';c.textAlign='center';c.textBaseline='middle'
 const around=(text:string,r:number,size:number,from:number,to:number)=>{
  c.font=`700 ${size}px Arial, sans-serif`
  for(const [i,letter] of [...text].entries()){
   const a=(from+(to-from)*i/(text.length-1))*pi/180
   c.save();c.translate(r*sin(a),-r*cos(a));c.rotate(a);c.fillText(letter,0,0);c.restore()
  }
 }
 around('PATEK PHILIPPE',9.5,1.05,-82,-8);around('GENEVE SWISS',8.3,.72,-72,-22)
 around('TWENTY-NINE 29 JEWELS',6.9,.45,-76,-20)
})})

export function nautilusMoon(a:number,b:number){
 return nautilusWatch(a,b,{height:HEIGHT,date:false,dial:buildDial,back:microRotor(),window:12.9,correctors:[[1,-12.3],[-1,-12.3]]})
}

export const models:Models={
 'patek-nautilus-5712':nautilusMoon
}
