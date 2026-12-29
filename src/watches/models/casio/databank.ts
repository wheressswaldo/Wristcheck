import * as T from 'three'
import {buildPlates} from '../../bracelet.ts'
import {engraving} from '../../clasp.ts'
import {buildScreen,isPm,SAYS} from '../../digital.ts'
import {box,facing,grid,groupAt,polar,put} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import * as PRINT from '../../print/databank-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'
import {claspWith} from '../a168w.ts'
import {squareType} from '../../square-type.ts'

// The Casio DBC-611-1 (module 3228): a silver painted resin case bent like a roof. The display lies on the slope toward
// 12 o'clock and a flat keypad on the slope toward 6. Both slopes were solved from three photos of the same print.

const {PI:pi,abs,min,tan,hypot,cos,atan2,atan}=Math
const silver=metal('steel','frosted'),satin=metal('steel','satin'),steel=metal('steel','polish')
const glossy=sharedStd({color:0x050608,roughness:.5,envMapIntensity:.2})

/* ---------- The roof ---------- */

const SLOPE=.1856
/** Height of the print of the display and of the keypad. They meet in the groove between them. */
const display=(y:number)=>8.05-SLOPE*(y-.41),keypad=(y:number)=>8.1+SLOPE*(y+5.85)
const roof=(y:number)=>min(display(y),keypad(y))
/** The rims stand this much over the print. */
const RIM=.3

/* ---------- Outlines, clockwise from above, and the skins between them ---------- */

type Corner=[x:number,y:number,r:number]
const both=(right:Corner[]):Corner[]=>[...right,...[...right].reverse().map(([x,y,r]):Corner=>[-x,y,r])]
const frame=(x:number,bottom:number,top:number,r:number,low=r)=>both([[x,top,r],[x,bottom,low]])
const ARC=8,EDGE=8
/** An outline moved inward by `d`. It has the same number of points for every `d`. */
function loop(corners:Corner[],d=0):Pair[]{
 const n=corners.length,out:Pair[]=[]
 const side=(i:number)=>{const [x,y]=corners[(i+n)%n],[u,v]=corners[(i+1)%n],l=hypot(u-x,v-y);return [(u-x)/l,(v-y)/l] as Pair}
 const arcs=corners.map(([x,y,r],i):Pair[]=>{
  const a=side(i-1),b=side(i),bend=atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1])
  // Inside lies to the right of a clockwise outline.
  const k=-tan(bend/2)*d,px=x+a[1]*d+a[0]*-k,py=y-a[0]*d+a[1]*-k
  const cut=abs(tan(bend/2))*Math.max(bend<0?r-d:r+d,.01)
  return Array.from({length:ARC+1},(_,j):Pair=>{
   const t=j/ARC,p=(1-t)**2,q=2*t*(1-t),s=t*t,w=cos(bend/2),f=1/(p+q*w+s)
   return [px+f*cut*(s*b[0]-p*a[0]),py+f*cut*(s*b[1]-p*a[1])]
  })
 })
 arcs.forEach((arc,i)=>{
  out.push(...arc)
  const [x,y]=arc[ARC],[u,v]=arcs[(i+1)%n][0]
  for(let j=1;j<EDGE;j++)out.push([x+(u-x)*j/EDGE,y+(v-y)*j/EDGE])
 })
 return out
}
type Height=(y:number,x:number)=>number
const over=(at:Height,h:number):Height=>(y,x)=>at(y,x)+h
const ring=(p:Pair[],z:Height):Point[]=>p.map(([x,y])=>[x,y,z(y,x)])
/** A closed skin through rings, from the lowest outside, over the top and down the inside. */
function skin(root:T.Object3D,m:T.Material,rows:Point[][]){
 const n=rows[0].length,g=grid(n,rows.length-1,(u,v)=>rows[Math.round(v*(rows.length-1))][Math.round((1-u)*n)%n]),{normal}=g.attributes
 for(let j=0;j<rows.length;j++){
  const a=j*(n+1),b=a+n,x=normal.getX(a)+normal.getX(b),y=normal.getY(a)+normal.getY(b),z=normal.getZ(a)+normal.getZ(b),l=hypot(x,y,z)||1
  for(const i of [a,b])normal.setXYZ(i,x/l,y/l,z/l)
 }
 return put(root,g,m)
}
const shapeOf=(p:Pair[])=>new T.Shape(p.map(([x,y])=>new T.Vector2(x,y)))
/** A flat plate laid on a slope, with its texture in mm. */
function plate(root:T.Object3D,m:T.Material,outline:Pair[],z:Height,sheet?:{middle:number;size:Pair},hole?:Pair[]){
 const shape=shapeOf(outline)
 if(hole)shape.holes.push(new T.Path(hole.map(([x,y])=>new T.Vector2(x,y))))
 const g=new T.ShapeGeometry(shape),{position:p,uv}=g.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i)
  p.setZ(i,z(y,x))
  if(sheet)uv.setXY(i,x/sheet.size[0]+.5,(y-sheet.middle)/sheet.size[1]+.5)
 }
 g.computeVertexNormals()
 return put(root,g,m)
}

/* ---------- Print ---------- */

const WHITE='#d3dbe4',GOLD='#c39a55',BLUE='#3d9fc6',TEAL='#2aa3bd'
const PX=100
/** Canvas in mm with Y down, like the traced paths. */
const sheet=(w:number,h:number,middle:number,paint:(c:CanvasRenderingContext2D)=>void)=>canvasTex(w*PX,h*PX,c=>{
 c.scale(PX,PX);c.translate(w/2,h/2+middle);paint(c)
})
const ink=(c:CanvasRenderingContext2D,color:string,...paths:string[])=>{c.fillStyle=color;for(const p of paths)c.fill(new Path2D(p),'evenodd')}
const trace=(c:CanvasRenderingContext2D,p:Pair[])=>{c.beginPath();for(const [x,y] of p)c.lineTo(x,-y);c.closePath()}

const TOP={middle:8.65,size:[28,18.2] as Pair},WINDOW=frame(13.87,-.27,17.56,1.9)
const topPrint=once(()=>sharedStd({roughness:.9,envMapIntensity:.06,map:sheet(28,18.2,TOP.middle,c=>{
 c.fillStyle='#050609';c.fillRect(-14,-20,28,22)
 trace(c,loop(frame(13.13,.41,16.8,1.25)));c.strokeStyle=WHITE;c.lineWidth=.12;c.stroke()
 ink(c,WHITE,PRINT.CASIO,PRINT.ADJUST,PRINT.MODE,PRINT.LIGHT,PRINT.AC)
 ink(c,GOLD,PRINT.ILLUMINATOR);ink(c,BLUE,PRINT.MULTI,PRINT.DATABANK)
})}))

const GLASS=frame(10.06,2.43,14.18,.35)
const LCD={middle:8.3,size:[20.6,12.2] as Pair}
/** The rules of the screen and the signs that a watch in this state shows all day. */
const panel=once(()=>sharedStd({roughness:.62,envMapIntensity:.42,map:sheet(20.6,12.2,LCD.middle,c=>{
 c.fillStyle='#a4a897';c.fillRect(-10.3,-15,20.6,14)
 c.strokeStyle='#11181c';c.lineWidth=.1
 c.stroke(new Path2D('M-10.3 -10.67H10.3M0 -10.67V-15M0 -12.69H10.3M0 -11.71H10.3'))
 ink(c,'#11181c',PRINT.LCD_TOP,PRINT.LCD_MID,PRINT.LCD_ALARMS,'M8.4 -13.24h.13v.17h-.13z')
})}))

const KEYS={middle:-12.95,size:[27.8,17.4] as Pair}
const ROWS=[-5.86,-9.79,-13.27,-16.72,-20.2],COLUMNS=[-6.17,-.01,6.15]
/** Figures of the keys in a box 1.25 wide and 1.1 high, with Y down. */
const FIGURES:Record<string,string>={
 7:'M-.62 -.55H.55L-.3 .55',8:'M-.3 -.55H.3Q.58 -.55 .58 -.3Q.58 -.03 .3 -.03H-.3Q-.58 -.03 -.58 -.3Q-.58 -.55 -.3 -.55ZM-.3 -.03H.3Q.58 -.03 .58 .24Q.58 .55 .3 .55H-.3Q-.58 .55 -.58 .24Q-.58 -.03 -.3 -.03Z',
 9:'M-.55 .55H.28Q.58 .55 .58 .25V-.25Q.58 -.55 .28 -.55H-.28Q-.58 -.55 -.58 -.25Q-.58 .06 -.28 .06H.58',0:'M-.3 -.55H.3Q.58 -.55 .58 -.27V.27Q.58 .55 .3 .55H-.3Q-.58 .55 -.58 .27V-.27Q-.58 -.55 -.3 -.55Z',
 4:'M.35 .55V-.53H.22L-.6 .26H.62',5:'M.55 -.55H-.5V-.06H.3Q.58 -.06 .58 .22Q.58 .55 .28 .55H-.58',
 6:'M.55 -.55H-.28Q-.58 -.55 -.58 -.25V.25Q-.58 .55 -.28 .55H.28Q.58 .55 .58 .25Q.58 -.06 .28 -.06H-.58',
 1:'M-.24 -.3L.25 -.55V.55',2:'M-.56 -.3Q-.56 -.55 -.26 -.55H.28Q.58 -.55 .58 -.28Q.58 -.02 .28 -.01L-.3 .05Q-.56 .08 -.56 .3V.55H.62',
 3:'M-.56 -.32Q-.56 -.55 -.26 -.55H.28Q.56 -.55 .56 -.3Q.56 -.03 .28 -.03H-.1M.28 -.03Q.58 -.03 .58 .24Q.58 .55 .28 .55H-.28Q-.58 .55 -.58 .3',
 '×':'M-.42 -.4L.42 .4M.42 -.4L-.42 .4','−':'M-.45 0H.45','+':'M-.45 0H.45M0 -.43V.43','÷':'M-.5 0H.5','=':'M-.45 -.2H.45M-.45 .2H.45',
 P:'M-.36 .47V-.47H.12Q.38 -.47 .38 -.2Q.38 .08 .12 .08H-.36',M:'M-.48 .47V-.43L0 .3L.48 -.43V.47'
}
const FIGURE_AT:[string,number,number][]=[
 ['÷',-9.33,-8.58],['×',-3.1,-8.58],['−',3.05,-8.59],['+',9.24,-8.58],
 ['7',-9.37,-11.8],['8',-3.13,-11.8],['9',3.02,-11.8],['0',9.21,-11.8],['4',-9.37,-15.23],['5',-3.13,-15.23],['6',3.0,-15.23],
 ['1',-9.38,-18.68],['2',-3.13,-18.68],['3',3.0,-18.68],['=',7.77,-18.7],['P',9.62,-18.7],['M',10.71,-18.7]
]
const keyPrint=once(()=>{
 const grain=canvasTex(512,512,c=>{
  const random=seeded(611),image=c.createImageData(512,512)
  for(let i=0;i<512*512;i++){const v=120+random()*110;image.data.set([v,v,v,255],i*4)}
  c.putImageData(image,0,0)
 })
 grain.colorSpace=T.NoColorSpace;grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(2,1.25)
 return sharedStd({roughness:.72,envMapIntensity:.3,bumpMap:grain,bumpScale:.9,map:sheet(27.8,17.4,KEYS.middle,c=>{
  c.fillStyle='#a9abae';c.fillRect(-14,0,28,24)
  c.fillStyle='#08090b';trace(c,loop(frame(13.16,-20.87,-5.05,1.2,1.9)));c.fill()
  c.strokeStyle=WHITE;c.lineWidth=.13
  trace(c,loop(frame(12.33,ROWS[4],ROWS[0],.42,1.05)));c.stroke()
  for(const y of ROWS.slice(1,4))c.stroke(new Path2D(`M-12.33 ${-y}H12.33`))
  for(const x of COLUMNS)c.stroke(new Path2D(`M${x} ${-ROWS[0]}V${-ROWS[4]}`))
  ink(c,TEAL,PRINT.REV,PRINT.TEL);ink(c,WHITE,PRINT.SPACE)
  c.strokeStyle=c.fillStyle=GOLD;c.lineWidth=.15;c.lineJoin='round'
  for(const [name,x,y] of FIGURE_AT){c.save();c.translate(x,-y);c.stroke(new Path2D(FIGURES[name]));c.restore()}
  for(const [x,y,r] of [[-9.33,-8.24,.13],[-9.33,-8.92,.13],[9.24,-15.67,.17]]){c.beginPath();c.arc(x,-y,r,0,2*pi);c.fill()}
 })})
})

/* ---------- Display ---------- */

// Weekdays of five by five dots.
const DOTS:Record<string,string>={
 S:'.XXXXX.....XXX.....XXXXX.',U:'X...XX...XX...XX...X.XXX.',N:'X...XXX..XX.X.XX..XXX...X',M:'X...XXX.XXX.X.XX...XX...X',
 O:'.XXX.X...XX...XX...X.XXX.',T:'XXXXX..X....X....X....X..',E:'XXXXXX....XXXX.X....XXXXX',W:'X...XX...XX.X.XXX.XXX...X',
 D:'XXXX.X...XX...XX...XXXXX.',H:'X...XX...XXXXXXX...XX...X',F:'XXXXXX....XXXX.X....X....',R:'XXXX.X...XXXXX.X..X.X...X',
 I:'.XXX...X....X....X...XXX.',A:'.XXX.X...XXXXXXX...XX...X',
 // Only the checks write a figure here.
 8:'XXXXXXXXXXXXXXXXXXXXXXXXX',' ':'.........................'
}
const names='abcdefghijklmnopqrstuvwxy',DOT=.27,STEP=.385
const weekday={
 shapes:[...names].map((name,i):[string,Pair[]]=>{
  const x=i%5*STEP,y=(4-Math.floor(i/5))*STEP
  return [name,[[x,y],[x+DOT,y],[x+DOT,y+DOT],[x,y+DOT]]]
 }),
 lit:Object.fromEntries(Object.entries(DOTS).map(([letter,dots])=>[letter,[...dots].map((d,i)=>d==='X'?names[i]:'').join('')]))
}

function buildDisplay(root:T.Object3D){
 plate(root,topPrint(),loop(WINDOW),display,TOP,loop(GLASS))
 const DEEP=.55
 const glass=loop(GLASS)
 put(root,grid(glass.length,1,(u,v)=>{
  const [x,y]=glass[Math.round(u*glass.length)%glass.length]
  return [x,y,display(y)-(v?DEEP+.05:0)]
 }),glossy)
 plate(root,panel(),loop(frame(10.2,2.3,14.3,.2)),over(display,-DEEP),LCD)
 // The rows lie in the plane of the slope, where a length is a little longer than from above.
 const tilt=atan(SLOPE),k=1/cos(tilt),mid=8.3
 const slope=groupAt(root,0,mid,display(mid));slope.rotation.x=-tilt
 const at=(x:number,y:number):Pair=>[x,(y-mid)*k]
 const big={width:1.72,height:3.47*k,stroke:.46,slant:.05,lens:true,gap:.09},small={width:1.2,height:1.98*k,stroke:.29,slant:.05,lens:true,gap:.07}
 const year=(from:number)=>({day}:{day:Date})=>String(day.getFullYear()).slice(from,from+2)
 buildScreen(slope,-DEEP+.04,[
  {name:'hours',at:at(-8.93,6.12),...big,places:[2.36],text:SAYS.hours},
  {name:'minutes',at:at(-1.79,6.12),...big,places:[2.33],text:SAYS.minutes},
  {name:'seconds',at:at(5.31,6.12),...big,places:[2.33],text:SAYS.seconds},
  {name:'weekday',at:at(-7,11.17),width:1.81,height:1.81,stroke:.1,cell:weekday,places:[2.3,4.6],text:({day})=>['SUN','MON','TUE','WED','THU','FRI','SAT'][day.getDay()]},
  {name:'century',at:at(-8.35,2.97),...small,places:[1.78],text:year(0)},
  {name:'year',at:at(-3.86,2.97),...small,places:[1.79],text:year(2)},
  {name:'month',at:at(1.93,2.97),...small,places:[1.78],text:SAYS.month},
  {name:'date',at:at(6.24,2.97),...small,places:[1.65],text:SAYS.date}
 ],[
  {name:'colon',dots:[[...at(-3.25,8.68),.28],[...at(-3.33,7.13),.28]],on:()=>true},
  {name:'dash',pen:.24,lines:[[at(5.35,3.98),at(5.85,3.98)]],on:()=>true},
  {name:'pm',pen:.1,lines:[[at(-8.13,10.12),at(-8.13,10.44),at(-7.65,10.44),at(-7.58,10.38),at(-7.58,10.31),at(-7.65,10.25),at(-8.13,10.25)]],on:isPm}
 ])
 // Clear cover, almost level with the rim.
 const lens=(d:number,h:number)=>ring(loop(WINDOW,d),over(display,h))
 skin(root,MAT.crystal,[lens(.06,.02),lens(.06,.2),lens(.18,.27)]).renderOrder=1
 plate(root,MAT.crystal,loop(WINDOW,.18),over(display,.27)).renderOrder=1
}

function buildKeypad(root:T.Object3D){
 const recess=frame(13.87,-21.55,-4.35,1.7,2.4)
 plate(root,MAT.darkVoid,loop(recess,-.05),over(keypad,-.3))
 const edge=(d:number,h:number)=>ring(loop(recess,d),over(keypad,h))
 skin(root,silver,[edge(.13,-.3),edge(.13,.02),edge(.19,.1),edge(.3,.14)])
 plate(root,keyPrint(),loop(recess,.3),over(keypad,.14),KEYS)
}

/* ---------- Case ---------- */

const UNDER=1.3,END=23.25,NOTCH=10.9
const UPPER=both([[14.2,19.65,1],[15.25,17.2,3],[15.25,-2.2,.6]])
const LOWER=both([[15.4,-2.85,.7],[15.2,-20.2,4],[14.1,-23.2,1.8]])
const corner=(x:number,y:number):Corner[]=>[[x,y,0]]
const BODY:Corner[]=(()=>{
 const right:Corner[]=[...corner(NOTCH,END),...corner(NOTCH+.02,END),[13.2,END,.4],[14.45,19.5,.6],[15.25,17.2,3],[15.3,-2.3,2],[15.4,-3.2,2],[15.2,-20.2,4],[14.1,-23.15,1.8],...corner(NOTCH+.02,-23.15),...corner(NOTCH,-23.15)]
 return both(right)
})()
const read=(points:Pair[])=>(y:number)=>{
 const i=Math.max(1,points.findIndex(([v])=>v>=y)),j=i<1||y>points.at(-1)![0]?points.length-1:i,[a,p]=points[j-1],[b,q]=points[j]
 return p+(q-p)*T.MathUtils.clamp((y-a)/(b-a),0,1)
}
/** The step above the display and the hood over the first link. */
const hood=read([[19.3,4.05],[20.1,3.95],[20.24,3.82],[20.6,4.2],[20.8,4.25],[23,3.78],[23.12,3.72],[END,3.5]])
const deck=(y:number)=>y>19.3?hood(y):roof(y)-.62

function rimOf(root:T.Object3D,outline:Corner[],opening:Corner[],slope:Height){
 const outer=(d:number,h:number)=>ring(loop(outline,d),over(slope,h)),inner=(d:number,h:number)=>ring(loop(opening,d),over(slope,h))
 skin(root,silver,[outer(.12,-.72),outer(.02,-.6),outer(0,-.5),outer(0,-.28),outer(.07,-.04),outer(.24,.13),outer(.5,.24),outer(.8,RIM-.01),outer(.95,RIM)])
 plate(root,silver,loop(outline,.94),over(slope,RIM),undefined,loop(opening,-.12))
 skin(root,silver,[inner(-.13,RIM),inner(-.04,RIM-.03),inner(0,RIM-.12),inner(0,-.35)])
}

function buildCase(root:T.Object3D){
 rimOf(root,UPPER,WINDOW,display)
 rimOf(root,LOWER,frame(13.87,-21.55,-4.35,1.7,2.4),keypad)
 // One shell below both. At each end it leaves room for the tube of the band between two ears.
 const within=(x:number,y:number)=>abs(x)<NOTCH+.01&&abs(y)>22
 const level=(d:number,z:Height,notch:(y:number)=>[y:number,z:number])=>loop(BODY,d).map(([x,y]):Point=>{
  if(!within(x,y))return [x,y,z(y,x)]
  const [v,h]=notch(y)
  return [x,v,h]
 })
 const lid=(y:number)=>y>0?2.85:3.55,wall=(y:number)=>Math.sign(y)*20.7
 const base=level(.9,()=>UNDER,y=>[wall(y),UNDER])
 skin(root,silver,[
  base,level(.55,()=>UNDER+.12,y=>[wall(y),lid(y)]),level(.08,()=>2.3,y=>[y,lid(y)]),level(0,()=>2.7,y=>[y,lid(y)+.05]),
  level(0,y=>deck(y)-.3,y=>[y,deck(y)-.16]),level(.08,y=>deck(y)-.08,y=>[y,deck(y)-.04]),level(.25,y=>deck(y),y=>[y,deck(y)])
 ])
 // Turned over, so that it faces the wrist. The outline is flipped first, so that it lands where it was.
 const g=new T.ShapeGeometry(shapeOf(base.map(([x,y]):Pair=>[x,-y]).reverse())).rotateX(pi)
 put(root,g,silver,0,0,UNDER)
 const top=(rows:number[],half:(y:number)=>number)=>put(root,facing(grid(1,rows.length-1,(u,v)=>{
  const y=rows[Math.round(v*(rows.length-1))]
  return [(2*u-1)*half(y),y,deck(y)+.05]
 }),[0,0,1]),silver)
 top([19.2,19.3,20.1,20.24,20.42,20.6,20.8,21.6,22.4,23],read([[19.2,14.15],[19.75,14.05],[23,12.9]]))
 top([-3.4,-2.9,-2.4,-1.9,-1.3],()=>15.06)
 for(const x of [-1,1])for(const y of [-1,1])box(root,silver,x*11.6,y*21.3,1.5,1.4,3.3,2.1,.2)
 // Guards along both flanks of the display, with a gap between the buttons.
 const guard=read([[-1.9,15.3],[.3,16.55],[6.9,16.75],[7.35,16.6],[7.9,16.45],[9.5,16.45],[10.1,16.7],[16.6,16.6],[19.3,15]])
 const ys=[-1.9,-1.4,-.8,-.2,.3,.6,2,4,6.5,6.9,7.35,7.9,8.7,9.5,10.1,10.4,12,14,16.2,16.6,17.2,18,18.7,19.3]
 for(const s of [-1,1]){
  const section=(y:number):Point[]=>{
   const x=guard(y),t=display(y)-1.15
   return ([[14.4,1.45],[Math.max(14.4,x-.9),1.5],[x-.3,1.9],[x,2.5],[x,t-.45],[x-.1,t-.2],[x-.35,t-.04],[Math.min(x-.4,15.2),t]] as Pair[]).map(([u,z])=>[s*u,y,z])
  }
  put(root,facing(grid(7,ys.length-1,(u,v)=>section(ys[Math.round(v*(ys.length-1))])[Math.round(u*7)]),[s,0,0]),silver)
 }
 const buttons=groupAt(root);buttons.name='buttons'
 box(buttons,silver,16.55,12.95,3.25,2.5,3.5,1.95,.4)
 box(buttons,silver,16.55,3.95,4,2.3,4.05,2.3,.4)
 box(buttons,silver,-16.45,3.95,4,2.1,3.95,2.3,.4)
 const adjust=groupAt(buttons,-15.6,12.9,3.2);adjust.rotation.y=-pi/2
 put(adjust,polar([[0,1.35],[.85,1.35],[1.02,1.28],[1.1,1.1],[1.1,.4]],0,0,48),silver)
 put(adjust,new T.RingGeometry(1.05,1.3,48),MAT.darkVoid,0,0,.58)
}

/* ---------- Back ---------- */

const backText=once(()=>engraving(22,22,c=>{
 c.textBaseline='middle'
 const line=(text:string,x:number,y:number,width:number,size:number)=>{
  c.font=`500 ${size}px "Arial Narrow",Arial,sans-serif`;c.textAlign='left'
  c.save();c.translate(x-width/2,y);c.scale(width/c.measureText(text).width,1);c.fillText(text,0,0);c.restore()
 }
 const wide=(y:number)=>{c.lineWidth=.1;c.beginPath();c.moveTo(-9.6,y);c.lineTo(9.6,y);c.stroke()}
 const rows:[string,number][]=[['TELEMEMO 25',6.9],['5 MULTI-FUNCTION ALARMS',12.9],['CALCULATOR',6.4],['DUAL TIME',5.5]]
 rows.forEach(([text,w],i)=>{
  const y=-9+i*1.45
  line(text,-7.3+w/2,y,w,1.15)
  c.lineWidth=.12;c.beginPath();c.moveTo(-8.7,y-.42);c.lineTo(-7.9,y);c.lineTo(-8.7,y+.42);c.closePath();c.stroke()
 })
 wide(-3.3)
 line('CASIO',0,-1.75,5.9,1.6)
 line('3228',-4.6,.25,3,1.2);c.lineWidth=.12;c.strokeRect(-6.5,-.6,3.8,1.6)
 line('DBC-611',1.9,.25,7,1.45)
 line('STAINLESS STEEL BACK',0,2,12.4,1.15)
 line('MADE IN CHINA',0,3.55,7,.95);line('Y',0,4.85,.7,.95)
 wide(5.9)
 line('<13 LANGUAGES>',0,7,9.4,1.3)
 line('ENG/POR/ESP/FRA/NED/DAN/DEU',0,8.6,14.8,1.1);line('ITA/SVE/POL/ROM/TÜR/РУС',0,10,13,1.1)
},0xffffff))
function buildBack(root:T.Object3D){
 // Drawn from behind: X is turned around, and heights count toward the wrist.
 const back=groupAt(root);back.rotation.y=pi
 const low:Height=y=>-.75+(y<-7?.3*T.MathUtils.smoothstep(-y,7,19):0)
 const outline=both([[13.3,19.2,1.4],[13.6,-19.2,1.4]])
 const edge=(d:number,z:Height)=>ring(loop(outline,d),z)
 skin(back,satin,[edge(0,()=>-UNDER-.02),edge(0,over(low,-.12)),edge(.12,low)])
 const ys=[-19.08,-17,-15,-13,-11,-9.5,-8,-7,0,10,19.08]
 // A sheet that follows the bend near the keypad. Its corners stay inside the rounded edge.
 const half=(y:number)=>{
  const top=19.08-abs(y),r=1.28,x=13.18+(19.2-y)/38.4*.3
  return top>=r?x:x-r+Math.sqrt(Math.max(0,r*r-(r-top)**2))
 }
 const rows=[-19.08,-19,-18.8,-18.4,-17.8,...ys.slice(1,-1),17.8,18.4,18.8,19,19.08]
 put(back,facing(grid(1,rows.length-1,(u,v)=>{const y=rows[Math.round(v*(rows.length-1))];return [(2*u-1)*half(y),y,low(y,0)]}),[0,0,1]),satin)
 // The raised cover of the battery and the module.
 const octagon=both([[8.6,18.6,.6],[12.2,14.9,.6],[12.2,-1.6,.6],[8.6,-5.6,.6]]),step=(d:number,z:number)=>ring(loop(octagon,d),()=>z)
 skin(back,satin,[step(-.5,-.76),step(-.2,-.7),step(.12,-.2),step(.42,-.03),step(.7,0)])
 plate(back,satin,loop(octagon,.7),()=>0)
 put(back,new T.PlaneGeometry(22,22),backText(),0,6.6,.012)
 for(const x of [-11.6,11.6])for(const y of [17.6,-4.7]){
  const screw=groupAt(back,x,y,-.76)
  put(screw,polar([[0,.42],[.8,.42],[1.02,.3],[1.05,.05],[1.05,0]],0,0,40),steel)
  for(const turn of [.4+x,.4+x+pi/2])put(screw,new T.PlaneGeometry(1.2,.24).rotateZ(turn),MAT.darkVoid,0,0,.43)
 }
}

/* ---------- Bracelet of folded steel links across the full width ---------- */

// The name is stamped as an outline across the cover, at the end away from the hinge.
const stamp=once(()=>engraving(14,4,c=>{
 const OUTER=.56,letters:[string,number,number][]=[['C',-6,-3.6],['A',-3.5,-.9],['S',-.7,1.65],['I',2.05,2.65],['O',3.1,6]]
 // A thinner pen is moved inward by half the difference, so that both strokes share their middle line.
 const name=(pen:number)=>{const d=(OUTER-pen)/2;squareType(c,letters.map(([l,a,b]):[string,number,number]=>[l,a+d,b-d]),[1.25-d,d-1.25],[pen,pen])}
 name(OUTER)
 c.globalCompositeOperation='destination-out';name(.24)
}))
const clasp=claspWith((cover,h)=>{
 cover.decal(stamp(),14,4,4.9,h)
 // The cover runs on between the two hinge knuckles.
 cover.tile({x:[-6.4,6.4],s:[-8.4,-6.5],top:h-.03,low:h-.9,face:satin,edge:steel,bevel:.12})
},7.25)
const TUBE={y:22.35,z:1.6,r:1.25}
function bracelet(band:T.Object3D,a:number,b:number){
 const thick=1.75,path=new BandPath(wristCurve(a,b,23.05,2.9,thick+.2))
 buildPlates(band,{
  path,thick,pitch:4.8,width:24.6,claspWidth:16.2,taperLength:46,clasp,
  plate(links,frame,{length,start,end}){
   const l=length/2-.03,t=thick,at=(y:number)=>(y+l)/(2*l)
   // A broad brushed face, and a narrow lip a step lower that runs under the next link.
   const profile:Pair[]=[[-l,.35],[-l,t-.3],[-l+.1,t-.09],[-l+.3,t],[0,t+.03],[l-.75,t],[l-.62,t-.07],[l-.56,t-.24],[l-.18,t-.27],[l,t-.42],[l,.35],[l-.3,0],[-l+.3,0]]
   links.bar(frame,profile.map(([y,z])=>({y,z,t:at(y),occlusion:abs(y)>l-.01?.6:y>l-.6&&z>1?.3:0})),{
    left:[-start/2,-end/2],right:[start/2,end/2],face:satin,edge:steel,side:satin,bevel:.12
   })
   // Hinge plates close the joints.
   links.bar(frame,[{y:l-.5,z:.3},{y:l-.5,z:1},{y:l+.55,z:1},{y:l+.55,z:.3}].map(p=>({...p,occlusion:.8})),{
    left:[-end/2+.6,-end/2+.6],right:[end/2-.6,end/2-.6],face:satin,bevel:.02
   })
  }
 })
 for(const turn of [0,pi]){
  const end=groupAt(band,0,0,0,turn);end.name='band-end'
  put(end,new T.CylinderGeometry(TUBE.r,TUBE.r,21.6,40).rotateZ(pi/2),satin,0,TUBE.y,TUBE.z)
 }
}

function databank(a:number,b:number){
 const root=new T.Group()
 buildCase(root);buildDisplay(root);buildKeypad(root);buildBack(root)
 fitBand(root,a,b,bracelet)
 return root
}

export const models:Models={
 'casio-dbc-611':databank
}
