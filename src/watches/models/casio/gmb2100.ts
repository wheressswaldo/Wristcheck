import * as T from 'three'
import {box,facing,grid,groupAt,handAt,polar,put,slab,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import {MAT,canvasTex,dialCanvas,once,sharedStd} from '../../materials.ts'
import {SAYS,buildScreen} from '../../digital.ts'
import {mask} from '../../dial-print.ts'
import {squareType} from '../../square-type.ts'
import type {Letter} from '../../square-type.ts'
import {fitBand} from '../../wrist.ts'
import {line,outline} from '../../brands/gshock.ts'
import type {Corner} from '../../brands/gshock.ts'
import {buildBack,buildBand,buildControls,buildShell} from './fullmetal.ts'
import type {Shell} from './fullmetal.ts'
import type {Models} from '../../index.ts'

// G-Shock GM-B2100D-1A, the full metal "CasiOak" (module 5691). Dial, bezel and print are measured on Casio's 2000 px
// macro at 46.4 px/mm, the outline on its front photo at 18.6 px/mm. Heights are read from its oblique photos.
// The case, buttons, back and bracelet are built as on the GMW-B5000 (fullmetal.ts).

const {PI:pi,sin,cos}=Math
const {lerp}=T.MathUtils

const TOP=12.8,GLASS=12.05,TRACK=11.1,PLATE=9.9,SUB=9.5,LCD=9.2,OPEN=17

/** A quarter of a circle. */
function round(r:number):Corner[]{return Array.from({length:44},(_,i):Corner=>{const a=(88-i*2)*pi/180;return [r*sin(a),r*cos(a),.02]})}
/** The bezel from outside: its top and bottom edges bow out by .75 mm. */
function bowed(x:number,y:number,sideY:number,topX:number):Corner[]{return [[x,sideY,1.6],[topX,y,1.2],[5.5,y+.55,4],[.4,y+.75,4]]}
const SHELL:Shell={
 rings:[round(16.9),round(17.25),bowed(20.1,19.6,9.5,10),bowed(20.6,20.1,9.9,10.3),bowed(20.75,20.25,10,10.4)],
 plan:[
  [21.7,5.6,.8],[20.95,7.5,1.5],[20.9,10.6,2.5],[20.6,12.6,.4],[19.6,13.8,.35],[18.7,13.2,.25],[17.9,14,.25],[18.4,14.8,.3],[17,16.5,.3],
  [16.2,15.9,.25],[15.4,16.7,.25],[15.8,17.6,.45],[14.7,20.5,6],[13,23,1.2],[12.6,24.9,.4]
 ],
 glass:GLASS,top:TOP,step:10.7,cuts:[[18.5,13.4],[16.2,16]],from:20.9,fall:1.5,end:24.9,wide:25.1
}

/* ---------- Lettering in the bezel ---------- */

/** Text, its middle, turn clockwise in degrees, height, width and pen. */
type Word=[text:string,x:number,y:number,turn:number,high:number,wide:number,pen:Pair]
const WORDS:Word[]=[
 ['G-SHOCK',.1,18.85,0,1.75,16.4,[.46,.38]],
 ['PROTECTION',.3,-18.45,0,1.6,18,[.4,.33]],
 ['ADJUST',-15.95,10.2,-56,1.05,7,[.2,.17]],
 ['LIGHT',16.1,10,58,1.05,6,[.2,.17]],
 ['MODE',-16.2,-9.4,58,1.05,5.6,[.2,.17]],
 ['START',16.3,-9.3,-58,1.05,6,[.2,.17]]
]
/** Each letter takes the room of its own width. */
const spaced=(text:string,wide:number,gap=.28):Letter[]=>{
 const units=[...text].map(l=>l==='I'?.35:l==='-'||l===' '?.6:l==='M'||l==='W'?1.2:1)
 const k=wide/(units.reduce<number>((a,b)=>a+b,0)+gap*(text.length-1))
 let at=-wide/2
 return [...text].map((l,i):Letter=>{const from=at;at+=k*(units[i]+gap);return [l,from,from+k*units[i]]}).filter(([l])=>l!==' ')
}
/** The words are pressed into the brushed steel and filled with a pale paint. */
const lettering=once(()=>{
 const S=44,map=canvasTex(2048,2048,c=>{
  c.scale(2048/S,2048/S);c.translate(S/2,S/2)
  for(const [text,x,y,turn,high,wide,pen] of WORDS){
   c.save();c.translate(x,-y);c.rotate(turn*pi/180)
   // The words at 12 and 6 follow the curve of the edge.
   const bend=turn?0:Math.sign(y)/75,e=pen[1]*.22
   for(const [l,a,b] of spaced(text,wide)){
    const mid=(a+b)/2,half=(b-a)/2
    c.save();c.translate(mid,bend*mid*mid/2);c.rotate(bend*mid)
    c.strokeStyle=c.fillStyle='#55585c';squareType(c,[[l,-half,half]],[high/2,-high/2],pen)
    c.strokeStyle=c.fillStyle='#f2f3f4';squareType(c,[[l,-half+e,half-e]],[high/2-e,-high/2+e],[pen[0]-2*e,pen[1]-2*e])
    c.restore()
   }
   c.restore()
  }
 })
 return sharedStd({map,transparent:true,roughness:.45,metalness:.25,envMapIntensity:.9,polygonOffset:true,polygonOffsetFactor:-2})
})

/* ---------- Dial ---------- */

const R=16.9,CENTRE=13.05
/** Inner end of the marker at `h` o'clock. Those beside the screen and the small dial are short. */
const innerEnd=(h:number)=>h===0?10.5:h===4?13.1:h===5?13.4:h===9?13.2:11.55
/** Pivot and radius of the small dial at 9 o'clock. */
const DIAL:Pair=[-9.4,-.4],SMALL=3.6
const WINDOW:Pair[]=[[3.9,-2.55],[10.6,-2.55],[10.6,-4.9],[11.4,-5.1],[6.7,-9.5],[-2.5,-9.5],[-3.1,-8.6]]
const shape=(points:Pair[])=>new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
const circle=([x,y]:Pair,r:number,n=96):Pair[]=>Array.from({length:n},(_,i)=>[x+r*sin(i*tau/n),y+r*cos(i*tau/n)])
/** Maps `geometry` onto a square dial texture of half width R. */
const mapped=(geometry:T.BufferGeometry)=>{
 const {uv,position}=geometry.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/(2*R),.5+position.getY(i)/(2*R))
 return geometry
}

const dialMat=once(()=>sharedStd({roughness:.48,metalness:.35,envMapIntensity:.55,map:dialCanvas(2048,R,c=>{
 c.fillStyle='#3d3d3e';c.fillRect(-R,-R,2*R,2*R)
 // Fine rings near the rim of the plate.
 c.lineWidth=.05
 for(let r=10.6;r<12.1;r+=.21){c.strokeStyle=r*4.3%1>.5?'#454546':'#3a3a3b';c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 const at=(x:number,y:number,letter:string,turn:number,high:number,wide:number,pen:number,color='#e9ebee')=>{
  c.save();c.translate(x,-y);c.rotate(turn*pi/180);c.strokeStyle=c.fillStyle=color
  squareType(c,[[letter,-wide/2,wide/2]],[high/2,-high/2],[pen,pen*.85]);c.restore()
 }
 const word=(text:string,x:number,y:number,high:number,wide:number,pen:number,color='#e9ebee',gap=.28)=>{
  c.save();c.translate(x,-y);c.strokeStyle=c.fillStyle=color
  squareType(c,spaced(text,wide,gap),[high/2,-high/2],[pen,pen*.85]);c.restore()
 }
 word('G-SHOCK',-.05,7.2,.95,9.2,.3,'#16171b')
 word('G-SHOCK',-.02,7.23,.9,9.14,.14,'#9a9ea5')
 word('CASIO',.05,5.55,.85,4.9,.22,'#e9ebee',.14)
 word('TOUGH SOLAR',7,.4,.68,7.4,.17,'#e9ebee',.14)
 c.fillStyle='#e9ebee';c.font='700 1.45px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('Bluetooth',8.5,.98,4.5)
 // The window's surround: a smooth bevel on the left, ribs on the slope at the lower right, and a plain bar above.
 const run=(points:Pair[],color:string,width:number)=>{c.beginPath();for(const [u,v] of points)c.lineTo(u,-v);c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 run([[-3.45,-8.75],[3.9,-2.3]],'#5a5b5e',.85);run([[-3.2,-8.55],[4,-2.3]],'#77787b',.12)
 for(const [off,color] of [[.25,'#626365'],[.5,'#3c3d3f'],[.75,'#626365']] as [number,string][])run([[11.3+off,-5.1],[6.7+off*.6,-9.5-off*.4]],color,.22)
 c.fillStyle='#8d9096';c.fillRect(3.9,2.15,9.4,.34)
 // A step in the plate runs round the dial, with a slot around the foot of each marker.
 for(let h=0;h<12;h++){
  c.save();c.rotate(h*pi/6)
  const inner=h===4||h===5?CENTRE:innerEnd(h),half=(h?1.75:2.4)/2+.3
  if(h!==4&&h!==5&&h!==9){c.fillStyle='#242424';c.fillRect(-half,-CENTRE,2*half,CENTRE-inner+.35);c.strokeStyle='#6c6d6f';c.lineWidth=.11;c.strokeRect(-half,-CENTRE,2*half,CENTRE-inner+.35)}
  if(h>=3&&h<=6){c.restore();continue}
  const turn=Math.asin(half/12.2)
  c.strokeStyle='#68696b';c.lineWidth=.16;c.beginPath();c.arc(0,0,12.2,-pi/2+turn,-pi/3-turn);c.stroke()
  c.strokeStyle='#1e1e1f';c.beginPath();c.arc(0,0,12.4,-pi/2+turn,-pi/3-turn);c.stroke()
  c.restore()
 }
 // The scale round the small dial.
 const [x,y]=DIAL
 c.fillStyle='#27282b';c.beginPath()
 c.arc(x,-y,6.15,-pi/2,pi/2);c.arc(x,-y,4.05,pi/2,-pi/2,true);c.closePath();c.fill()
 c.strokeStyle='#6c6f76';c.lineWidth=.08;c.stroke()
 c.strokeStyle='#38393d';c.lineWidth=.06
 for(let v=4.25;v<6.1;v+=.22){c.beginPath();c.arc(x,-y,v,-pi/2,pi/2);c.stroke()}
 const round=(deg:number,r=5.1):Pair=>[x+r*sin(deg*pi/180),y+r*cos(deg*pi/180)]
 for(const [l,deg] of [['W',8],['T',19],['S',32],['T',40],['T',51],['R',59],['A',71],['L',82],['H',122],['M',142],['L',163]] as [string,number][])at(...round(deg),l,deg>90?deg-180:deg,.95,l==='W'?.95:.68,.19)
 const [bx,by]=round(101)
 c.save();c.translate(bx,-by);c.rotate(11*pi/180);c.fillStyle='#d9dbde';c.fillRect(-.7,-.8,1.4,1.6)
 c.strokeStyle='#101115';c.lineWidth=.17;c.lineJoin='miter';c.stroke(new Path2D('M-.33 -.3L.33 .3L0 .6V-.6L.33 -.3L-.33 .3'));c.restore()
 // Boxes with the names of what the screen does.
 const plate=(points:Pair[])=>{c.beginPath();for(const [u,v] of points)c.lineTo(u,-v);c.closePath();c.fillStyle='#3a3b3e';c.fill();c.strokeStyle='#55565a';c.lineWidth=.07;c.stroke()
  c.strokeStyle='#47484b';c.lineWidth=.05;for(let v=-10.85;v<-9.65;v+=.17){c.beginPath();c.moveTo(-2.95,-v);c.lineTo(5.85,-v);c.stroke()}}
 plate([[-3.05,-9.6],[5.95,-9.6],[5.95,-10.95],[-3.05,-10.95]])
 word('RCVD',-1.45,-10.28,.72,2.6,.17)
 word('REM',1.6,-10.28,.72,1.9,.17)
 word('HND',4.35,-10.28,.72,2.05,.17)
})}))

const gloss=sharedStd({color:0x040405,roughness:.32,envMapIntensity:.8})
const steelGrey=sharedStd({color:0x8d9098,metalness:.75,roughness:.42,envMapIntensity:1.1})
const groove=sharedStd({color:0x202127,roughness:.8,envMapIntensity:.3})
const wall=sharedStd({color:0x4a4a4c,roughness:.55,metalness:.3,envMapIntensity:.7})
const tick=sharedStd({color:0x8c9097,roughness:.6})

/** A ribbed bar of steel along the radius at `h` o'clock, from `inner` to `outer`. */
function marker(root:T.Object3D,h:number,inner:number,outer:number,wide:number){
 const turn=groupAt(root,0,0,0,-h*pi/6),top=TRACK+.12
 slab(turn,[[-wide/2,inner],[wide/2,inner],[wide/2,outer],[-wide/2,outer]],steelGrey,PLATE-.05,top-PLATE+.05,.1)
 for(const x of [-.36,-.24,-.12,0,.12,.24,.36])box(turn,groove,x*wide,(inner+outer)/2,top+.1,.055,outer-inner-.3,.01,.002)
}
function buildDial(root:T.Object3D){
 const face=shape(circle([0,0],CENTRE))
 face.holes.push(shape(WINDOW),shape(circle(DIAL,SMALL,64)))
 put(root,mapped(new T.ShapeGeometry(face)),dialMat(),0,0,PLATE)
 // The slope outside the middle of the dial and the wall up to the glass.
 put(root,polar([[CENTRE-.02,PLATE],[CENTRE+.35,PLATE+.35],[14.2,10.35],[16.3,TRACK],[16.55,TRACK+.2],[OPEN+.15,GLASS-.05]]),wall)
 for(let m=0;m<60;m++){
  const mark=groupAt(root,0,0,0,-m*tau/60)
  if(m===1||m===59)continue
  if(m%5)put(mark,facing(grid(1,1,(u,v)=>[(u-.5)*.11,lerp(14.45,16.1,v),lerp(10.4,11.05,v)+.02]),[0,-.3,1]),tick)
  else{
   const half=m?.68:1.33
   put(mark,facing(grid(1,1,(u,v)=>[(u*2-1)*half,lerp(15.45,16.25,v),lerp(10.8,11.1,v)+.05]),[0,-.3,1]),MAT.greyLume)
  }
 }
 marker(root,0,innerEnd(0),15.1,2.3)
 for(let h=1;h<12;h++)marker(root,h,innerEnd(h),15.4,h%3?1.42:1.65)
 buildSmall(root)
 buildLcd(root)
 buildBox(root)
}

/** The ALM and SIG box stands over the slope at the rim. */
function buildBox(root:T.Object3D){
 const map=canvasTex(256,224,c=>{
  c.scale(256/2.65,224/2.3);c.translate(-10.75,-2.57)
  c.fillStyle='#3a3b3e';c.fillRect(10.75,2.57,2.65,2.3);c.strokeStyle='#55565a';c.lineWidth=.12;c.strokeRect(10.75,2.57,2.65,2.3)
  c.strokeStyle='#47484b';c.lineWidth=.05;for(let v=2.75;v<4.8;v+=.17){c.beginPath();c.moveTo(10.85,v);c.lineTo(13.3,v);c.stroke()}
  c.strokeStyle='#e9ebee'
  for(const [text,y,wide] of [['ALM',-3.2,1.95],['SIG',-4.25,1.75]] as [string,number,number][]){c.save();c.translate(12.07,-y);squareType(c,spaced(text,wide),[.36,-.36],[.17,.15]);c.restore()}
 })
 slab(root,[[10.8,-2.62],[13.35,-2.62],[13.35,-4.82],[10.8,-4.82]],gloss,PLATE,TRACK-.32-PLATE,0)
 put(root,new T.PlaneGeometry(2.65,2.3),sharedStd({map,roughness:.5,envMapIntensity:.5}),12.07,-3.72,TRACK-.3)
}

/** The small dial is sunk, with a wedge of a hand that shows the mode. */
function buildSmall(root:T.Object3D){
 const [x,y]=DIAL,at=groupAt(root,x,y)
 const floor=canvasTex(512,512,c=>{
  c.translate(256,256);c.scale(512/(2*SMALL),512/(2*SMALL))
  c.fillStyle='#3b3b3d';c.fillRect(-SMALL,-SMALL,2*SMALL,2*SMALL)
  c.strokeStyle='#4d4d50';c.lineWidth=.06
  for(let r=.4;r<SMALL;r+=.19){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
  c.strokeStyle='#e4e6e9';c.lineWidth=.17
  for(const deg of [22,44,64,83,105,124,144,164]){
   c.save();c.rotate(deg*pi/180);c.beginPath();c.moveTo(0,-SMALL+.3);c.lineTo(0,-SMALL+1.05);c.stroke();c.restore()
  }
 })
 put(at,new T.CircleGeometry(SMALL,64),sharedStd({map:floor,roughness:.5,metalness:.3,envMapIntensity:.6}),0,0,SUB)
 put(at,polar([[SMALL,SUB],[SMALL+.02,PLATE+.02],[SMALL+.15,PLATE+.02]]),steelGrey)
 // Its hand points to the running time: the broad end to ten, the white line past four.
 const hand=groupAt(at,0,0,SUB+.3,-119*pi/180)
 slab(hand,[[-1.35,-2.9],[1.35,-2.9],[.6,.6],[.22,3.45],[-.22,3.45],[-.6,.6]],sharedStd({color:0x45474f,roughness:.32,metalness:.6,envMapIntensity:1.2}),0,.3,.08)
 box(hand,MAT.greyLume,0,2.45,.4,.22,1.6,.03,.01)
 for(const s of [-1,1])slab(hand,[[s*1.35,-2.9],[s*1.14,-2.9],[s*.45,.55],[s*.6,.6]],steelGrey,.3,.04,.008)
 box(hand,steelGrey,0,-2.1,.36,.09,2.1,.03,.01)
 put(hand,polar([[.3,.45],[.34,.62],[.6,.62],[.72,.55],[.72,.3]],0,0,32),sharedStd({color:0x8a6a45,metalness:.8,roughness:.45}))
 put(hand,new T.CircleGeometry(.3,24),steelGrey,0,0,.47)
}

const lcdBack=sharedStd({color:0x07080a,roughness:.5,envMapIntensity:.25})
const segment=sharedStd({color:0xc9ccc4,roughness:.6,envMapIntensity:.45})
const always=()=>true
function buildLcd(root:T.Object3D){
 put(root,new T.ShapeGeometry(shape(WINDOW)),lcdBack,0,0,LCD)
 // The slanted walls of the window.
 WINDOW.forEach(([x,y],i)=>{
  const [u,v]=WINDOW[(i+1)%WINDOW.length]
  put(root,facing(grid(1,1,(s,t)=>[lerp(x,u,s),lerp(y,v,s),lerp(LCD,PLATE,t)]),[v-y,x-u,0]),steelGrey)
 })
 const digits={blocks:true,stroke:.2,gap:.05,slant:0}
 buildScreen(root,LCD+.03,[
  {name:'seconds',at:[6.15,-5.35],width:1.38,height:2.15,places:[1.65],text:SAYS.seconds,...digits,blocks:false,stroke:.34,lens:true},
  {name:'date',at:[2.35,-8.3],width:.86,height:1.9,places:[1.05,2.45,3.5],text:({day}:{day:Date})=>String(day.getMonth()+1).padStart(2)+String(day.getDate()).padStart(2),...digits}
 ],[
  {name:'colon',areas:[[[4.45,-8.3],[4.7,-8.3],[4.7,-8.05],[4.45,-8.05]]],on:always},
  {name:'line',areas:[[[1.2,-5.85],[9.8,-5.85],[9.8,-5.72],[1.33,-5.72]]],on:always},
  {name:'flag',areas:[[[-2.5,-9.4],[-.4,-9.4],[.2,-8.8],[-1.9,-8.8]]],on:always},
  {name:'alarm',areas:[[[9.65,-3.05],[10.35,-3.05],[10.35,-3.75],[9.65,-3.75]]],on:always},
  {name:'signal',areas:[[[9.65,-3.95],[10.4,-3.95],[10.4,-4.65],[9.65,-4.65]]],on:always}
 ],segment)
}

/* ---------- Hands ---------- */

const ridge=sharedStd({color:0x55575b,roughness:.35,metalness:.7})
const mirror=(half:Pair[]):Pair[]=>[...half,...[...half].reverse().map(([x,y]):Pair=>[-x,y])]
function buildHands(root:T.Object3D){
 // Black frames round a strip of lume, on black tails.
 const hour=handAt(root,'hour',10.98,59.6*pi/180),minute=handAt(root,'minute',11.45,-51.4*pi/180)
 const hand=(at:T.Object3D,tip:number,wide:number,tail:number)=>{
  slab(at,mirror([[.02,tip],[wide,tip-1.4],[wide*.85,.8],[wide*1.3,-1.5],[wide*1.3,.7-tail],[wide*.75,-tail]]),gloss,0,.18,.05)
  // Two grey faces run along the tail, either side of a black channel.
  for(const s of [-1,1])slab(at,[[s*wide*.42,-1.6],[s*wide*1.12,-1.8],[s*wide*1.12,.85-tail],[s*wide*.42,.3-tail]],ridge,.2,.05,.02)
  slab(at,mirror([[.02,tip-.55],[wide*.66,tip-1.5],[wide*.66,2.1]]),MAT.greyLume,.17,.06,.012)
 }
 hand(hour,8.25,1.18,4.7)
 hand(minute,12.35,.9,4.6)
 put(hour,polar([[1.12,-.2],[1.12,.2]],0,0,48),gloss)
 put(minute,polar([[0,.4],[.26,.4],[.3,.47],[.4,.47],[.46,.43],[.98,.47],[1.1,.4],[1.1,.1]],0,0,64),steelGrey)
 put(root,new T.CylinderGeometry(.5,.5,1.5,32).rotateX(pi/2),gloss,0,0,10.5)
}

/* ---------- Back ---------- */

const etched=once(()=>{
 const map=mask(1536,30,c=>{
  c.textAlign='center';c.textBaseline='middle'
  /** Text round the middle, clockwise with the heads outward. `middle` is its direction from 12. */
  const ring=(text:string,middle:number,r:number,h:number,flip=false,weight=400)=>{
   c.font=`${weight} ${h/.72}px Arial`
   const wide=[...text].map(l=>c.measureText(l).width+.1),all=wide.reduce((a,b)=>a+b)
   let at=-all/2
   for(const [i,l] of [...text].entries()){
    const turn=middle*pi/180+(at+wide[i]/2)/r*(flip?-1:1)
    c.save();c.rotate(turn);c.translate(0,-r);if(flip)c.rotate(pi);c.fillText(l,0,0);c.restore();at+=wide[i]
   }
  }
  const flat=(text:string,y:number,width:number,h:number,font:string)=>{
   c.save();c.font=font.replace('$',String(h/.7));c.textAlign='center';c.textBaseline='alphabetic'
   c.translate(0,-y);c.scale(width/c.measureText(text).width,1);c.fillText(text,0,0);c.restore()
  }
  ring('TOUGH SOLAR',28,13.4,.95,false,700)
  ring('GM-B2100',17,10.8,1.3)
  ring('UK',66,13.6,.95,false,700);ring('CA',66,12.4,.95,false,700)
  ring('CE',81,13.1,1.3)
  ring('IC : 2388B-S11W',120,13,.95)
  ring('STAINLESS STEEL',100,11,1)
  ring('KC',158,13,1.1,false,700)
  ring('FCC ID : BBQS11W',198,13,1)
  ring('WATER RESISTANT 20BAR',227,10.9,1.05)
  // The box with the module number.
  c.save();c.rotate(-50*pi/180);c.translate(0,-12);c.lineWidth=.12;c.beginPath();c.roundRect(-2,-1.1,4,2.2,.6);c.stroke();c.font=`400 1.5px Arial`;c.fillText('5691',0,.05);c.restore()
  c.save();c.translate(-12.17,-3.26);c.lineWidth=.26
  c.beginPath();c.moveTo(-.65,-.5);c.lineTo(.65,.6);c.lineTo(0,1.2);c.lineTo(0,-1.2);c.lineTo(.65,-.6);c.lineTo(-.65,.5);c.stroke();c.restore()
  squareType(c,line('CASIO',[[-3.5,-2.25],[-2.05,-.75],[-.6,.6],[.85,1.15],[1.45,3.1]]),[6.6,5.4],[.28,.24])
  flat('Shock',1.2,9,2.5,'italic 700 $px "Times New Roman", Times, serif')
  flat('Resistant',-2,15,2.5,'italic 700 $px "Times New Roman", Times, serif')
  flat('MADE IN JAPAN',-4.6,8.4,.9,'400 $px Arial')
  flat('H',-6.5,.65,.95,'400 $px Arial')
 })
 return sharedStd({color:0xb9b2a4,alphaMap:map,transparent:true,roughness:.6,metalness:.3,envMapIntensity:.6})
})

function gmb2100(a:number,b:number){
 const root=new T.Group()
 buildShell(root,SHELL)
 buildControls(root,[19.35,9.55,7.7,.4,1.85],[14.5,20.6,5.9])
 buildBack(root,etched())
 buildDial(root)
 buildHands(root)
 put(root,new T.ShapeGeometry(new T.Shape(outline(SHELL.rings[0]).map(([x,y]):T.Vector2=>new T.Vector2(x,y))),4),MAT.crystal,0,0,GLASS).renderOrder=1
 put(root,polar([[16.55,GLASS+.02],[16.95,GLASS+.3]],0,0,180),groove)
 put(root,new T.PlaneGeometry(44,44),lettering(),0,0,TOP+.008).castShadow=false
 fitBand(root,a,b,(band,a,b)=>buildBand(band,a,b,{half:5.5,inset:3.9,from:24.95,narrow:true}))
 return root
}

export const models:Models={
 'casio-gm-b2100d':gmb2100
}
