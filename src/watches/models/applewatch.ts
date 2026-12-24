import * as T from 'three'
import {POSED_READING} from '../../clock.ts'
import {grid,groupAt,handAt,polar,put,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {buildLit,glassDome,lit,litHand} from '../lit.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {ceramic} from '../metal.ts'
import {screenArc,screenText} from '../screen-type.ts'
import {buildTuck} from '../tuck.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI:pi,abs,sign,max,min,hypot}=Math
const {smoothstep}=T.MathUtils

/* ---------- Case ---------- */

// Half the size of the 42 mm case, and the exponents of its outline across and along, from Apple's own drawing of its front at 12.82 px per mm.
const HALF:Pair=[17.95,21],ROUND:Pair=[5.5,8],POINTS=288
/** Moved further inward than this, the corners would turn over. From there on the outline shrinks instead. */
const SHRINK=2.4
// Heights above the wrist: the steel back, the slot of the band, the rim around the glass and the top of the glass.
const BACK=1.5,SLOT:Pair=[2.62,5.55],RIM=8.75,TOP=10.5
/** Bottom of the slot that holds the band. */
const FLOOR=18.5

/** The outline of the case moved inward, clockwise from 12 o'clock seen from the front. */
const outlines=new Map<string,Pair[]>()
function outline(inset:number):Pair[]{
 const key=inset.toFixed(4),known=outlines.get(key)
 if(known)return known
 const [a,b]=HALF,[m,q]=ROUND
 if(inset>SHRINK){
  const kx=(a-inset)/(a-SHRINK),ky=(b-inset)/(b-SHRINK),less=outline(SHRINK).map(([x,y]):Pair=>[x*kx,y*ky])
  outlines.set(key,less)
  return less
 }
 const made=Array.from({length:POINTS},(_,i):Pair=>{
  // Even steps around a rounded rectangle, brought onto the curve.
  const t=i/POINTS*tau,p=.55,c=sin(t),s=cos(t),u=sign(c)*abs(c)**p,v=sign(s)*abs(s)**p
  // Out along the ray until it meets the curve.
  let k=(abs(u)**m+abs(v)**q)**(-1/6.5)
  for(let round=0;round<8;round++){
   const e=abs(u*k)**m+abs(v*k)**q-1
   k-=e*k/(m*abs(u*k)**m+q*abs(v*k)**q)
  }
  const x=u*k,y=v*k,nx=sign(x)*m*abs(x)**(m-1)/a,ny=sign(y)*q*abs(y)**(q-1)/b,n=hypot(nx,ny)
  return [a*x-inset*nx/n,b*y-inset*ny/n]
 })
 outlines.set(key,made)
 return made
}
/** Half the width of the case at a height of the dial. */
const halfAt=(y:number)=>HALF[0]*(1-min(1,abs(y)/HALF[1])**ROUND[1])**(1/ROUND[0])
/** How far the flank lies inside the outline at a height. It is round, a little more so below. */
const flank=(z:number)=>z>5.1?1.5*((z-5.1)/3.65)**2.5:1.9*((5.1-z)/3.6)**2.7

/** A ring of the case through rows of points, with a smooth seam. */
function ring(parent:T.Object3D,rows:Point[][],material:T.Material){
 const g=grid(POINTS,rows.length-1,(u,v)=>rows[Math.round(v*(rows.length-1))][Math.round(u*POINTS)%POINTS]),n=g.attributes.normal
 for(let j=0;j<rows.length;j++){
  const a=j*(POINTS+1),b=a+POINTS,m=new T.Vector3(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize()
  n.setXYZ(a,m.x,m.y,m.z);n.setXYZ(b,m.x,m.y,m.z)
 }
 return put(parent,g,material)
}

/** A shape with round ends, `w` by `h`. */
function pill(w:number,h:number){
 const s=new T.Shape(),r=min(w,h)/2,x=w/2-r,y=h/2-r
 s.absarc(x,y,r,0,pi/2);s.absarc(-x,y,r,pi/2,pi);s.absarc(-x,-y,r,pi,1.5*pi);s.absarc(x,-y,r,1.5*pi,tau);s.closePath()
 return s
}

function buildCase(root:T.Object3D){
 const at=(z:number,inset=flank(z)):Point[]=>outline(inset).map(([x,y])=>[x,y,z])
 const between=(from:number,to:number,n:number)=>Array.from({length:n+1},(_,i)=>at(from+(to-from)*i/n))
 // Listed from below, so that each ring faces outward. The slot for the band goes through both ends.
 const level=(z:number,inset:number)=>at(z,inset),floor=(rows:Point[])=>rows.map(([x,y,z]):Point=>[x,sign(y)*min(FLOOR,abs(y)),z])
 ring(root,[level(BACK,2.9),level(BACK+.03,2.5),level(BACK+.14,2.2),level(BACK+.35,flank(BACK+.35)),...between(BACK+.5,SLOT[0],4)],MAT.steel)
 ring(root,between(SLOT[0],SLOT[1],10).map(floor),MAT.steel)
 ring(root,[...between(SLOT[1],RIM-.12,14),level(RIM-.03,1.5),level(RIM,1.62),level(RIM-.02,1.8)],MAT.steel)
 ring(root,[at(SLOT[0]),floor(at(SLOT[0]))],MAT.steel)
 ring(root,[floor(at(SLOT[1])),at(SLOT[1])],MAT.steel)
 // The seal between glass and steel.
 ring(root,[level(RIM-.02,1.5),level(RIM+.03,1.62),level(RIM+.03,1.85)],MAT.darkVoid)

 const plate=new T.Shape(outline(2.9).map(([x,y])=>new T.Vector2(x,y)))
 plate.holes.push(new T.Path().absarc(0,0,DISC,0,tau))
 put(root,new T.ShapeGeometry(plate,96).rotateY(pi),MAT.steel,0,0,BACK)

 // Digital Crown, side button, and the openings of speaker and microphone opposite.
 const buttons=groupAt(root);buttons.name='buttons'
 const crown=groupAt(buttons,0,7.68,5.05);crown.rotation.set(0,pi/2,0)
 put(crown,polar([[3.3,16],[3.3,17.3],[3.46,17.5],[3.5,17.75],[3.5,18.55],[3.42,18.62]],0,0,120),MAT.steel)
 put(crown,polar([[3.42,18.6],[3.5,18.68],[3.5,19.3],[3.38,19.5],[3.1,19.62],[2.75,19.66]],72,.17,72*8,.9),MAT.steel)
 put(crown,polar([[2.95,19.62],[2.7,19.67],[2.55,19.66],[2.46,19.56]],0,0,96),MAT.steel)
 put(crown,polar([[0,19.6],[2.3,19.6],[2.5,19.54]],0,0,96),black)
 put(crown,polar([[3.3,16.6],[3.62,16.6]],0,0,96),MAT.darkVoid)
 const side=groupAt(buttons,0,-6.5,5.25);side.rotation.set(0,pi/2,0)
 const cap=new T.ExtrudeGeometry(pill(3.1,10.7),{depth:1.5,bevelThickness:.32,bevelSize:.32,bevelOffset:-.32,bevelSegments:6,curveSegments:24})
 put(side,cap,MAT.steel,0,0,18.39-1.82)
 put(side,new T.ExtrudeGeometry(pill(3.26,10.86),{depth:1.2,bevelEnabled:false,curveSegments:24}),MAT.darkVoid,0,0,16.58)
 for(const [y,z,h,w] of [[8.7,4.15,4.4,.95],[8.7,6.1,4.4,.95],[-15,4.6,1,1]]){
  const hole=groupAt(root,-halfAt(y)+flank(z)-.012,y,z),slope=(flank(z+.1)-flank(z-.1))/.2
  hole.rotation.set(0,-pi/2+Math.atan(slope),0)
  put(hole,new T.ShapeGeometry(pill(w,h),16),MAT.darkVoid)
 }
}

/* ---------- Glass and screen ---------- */

const black=ceramic(0x020203)
const GLASS:Pair[]=[[1.66,RIM-.15],[1.68,8.95],[1.76,9.25],[1.92,9.55],[2.16,9.83],[2.5,10.07],[2.95,10.26],[3.5,10.39],[4.15,10.46],[5,10.49],[6,TOP]]

/** Pixels per mm of the first Apple Watch: 326 to the inch. */
const PITCH=25.4/326
const WHITE='#fff',GREY='#9c9c9c',ACCENT=0xffe620,YELLOW='#ffe620'
// Everything below is measured on a screenshot of the Utility face at its full size of 312 by 390 pixels.
function utility(c:CanvasRenderingContext2D){
 const centre:Pair=[156,195]
 c.save();c.translate(...centre)
 for(let i=0;i<60;i++){
  c.save();c.rotate(i*pi/30)
  const hour=i%5===0
  c.fillStyle=hour?WHITE:'#858585'
  c.fillRect(hour?-2.8:-.7,-155,hour?5.6:1.4,10.9)
  c.restore()
 }
 c.restore()
 c.strokeStyle=WHITE
 // Left edge and top of each numeral.
 for(const [text,x,y] of [['12',138.8,64.3],['1',210,79.4],['2',251.5,123.3],['3',266.8,181.3],['4',247,238.3],['5',208.6,278.3],['6',145.5,296.3],['7',87,279.5],['8',42,238],['9',22.6,181.3],['10',42,123.3],['11',86.3,79.4]] as const)
  screenText(c,text,{x,y,height:31,pen:4.7,space:.1})
 c.strokeStyle=GREY
 screenText(c,'52°',{x:4.8,y:8,height:18.4,pen:1.9,space:.08})
 screenText(c,'11:00~AM PHOTO SHOOT',{x:156,y:363.2,height:17.6,pen:1.8,space:.13,align:'center'})
 // Move, exercise and stand.
 for(const [r,share] of [[20.3,.72],[14.4,.5],[8.6,.75]]){
  c.lineWidth=3.3;c.lineCap='round'
  c.strokeStyle='#1f1f1f';c.beginPath();c.arc(286.8,25,r,0,tau);c.stroke()
  c.strokeStyle='#b4b4b4';c.beginPath();c.arc(286.8,25,r,-pi/2,-pi/2+share*tau);c.stroke()
 }
}
const DAYS=['SUN','MON','TUE','WED','THU','FRI','SAT']
const HANDS:{hour:Pair[];minute:Pair[]}={
 hour:[[0,1.9],[16,1.9],[20,3.4],[24,5.75],[75.4,5.75]],
 minute:[[0,1.9],[16,1.9],[20,3.4],[24,5.75],[136.2,5.75]]
}

function buildScreen(root:T.Object3D){
 glassDome(root,outline,GLASS,.3,lit(0x000000))
 const z=TOP-.29
 buildLit(root,{pixels:[312,390],pitch:PITCH,z,dial:utility,fields:[{
  name:'date',box:[180,187.5,77,16.75],
  text:({day})=>DAYS[day.getDay()]+' '+day.getDate(),
  paint:(c,text)=>{
   const [day,date=' ']=text.split(' '),line={y:188.4,height:14.9,pen:1.75,space:.15,align:'right'} as const
   if(!/^[A-Z]+$/.test(day))return void c.fillRect(180,187.5,77,16.75)
   c.strokeStyle=YELLOW
   const wide=screenText(c,date,{...line,x:256})
   c.strokeStyle='#e4e4e4'
   screenText(c,day,{...line,x:256-wide-9.8})
  }
 }]})
 const hour=handAt(root,'hour',z+.07,55*pi/180),minute=handAt(root,'minute',z+.1,-60*pi/180),seconds=handAt(root,'seconds',z+.13,-(POSED_READING.seconds/60)*tau)
 litHand(hour,HANDS.hour,PITCH,0xffffff)
 litHand(minute,HANDS.minute,PITCH,0xffffff)
 put(minute,new T.CircleGeometry(8*PITCH,48),lit(0xffffff))
 put(seconds,new T.PlaneGeometry(2.4*PITCH,180*PITCH),lit(ACCENT),0,65*PITCH)
 put(seconds,new T.CircleGeometry(5.3*PITCH,48),lit(ACCENT),0,0,.012)
 put(seconds,new T.CircleGeometry(2*PITCH,32),lit(0x000000),0,0,.024)
}

/* ---------- Back ---------- */

const DISC=13.75
let printed:T.MeshStandardMaterial|undefined
const backText=()=>printed??=sharedStd({color:0xa3a19b,roughness:.6,metalness:0,envMapIntensity:.6,transparent:true,alphaMap:canvasTex(1536,1536,c=>{
 c.fillStyle='#000';c.fillRect(0,0,1536,1536)
 c.translate(768,768);c.scale(48,48)
 c.strokeStyle=c.fillStyle='#fff'
 const small={height:.95,pen:.15,space:.1},at=(degrees:number)=>degrees*pi/180
 // Seen from the back, with 12 o'clock at the top.
 screenArc(c,'WATCH',14.75,at(-44),{height:1.05,pen:.24,space:.06})
 c.save();c.rotate(at(-58));c.translate(0,-14.8);c.scale(.62,.62)
 c.fill(new Path2D('M0 -.5C.3 -.75 .95 -.7 1.15 -.25C.65 .05 .7 .75 1.25 .95C1 1.55 .65 1.85 .35 1.75C.1 1.65 -.1 1.65 -.35 1.75C-1 1.9 -1.4 .5 -1.2 -.05C-1 -.7 -.4 -.75 0 -.5ZM0 -.7C0 -1.15 .3 -1.5 .7 -1.6C.75 -1.1 .4 -.75 0 -.7Z'));c.restore()
 screenArc(c,'• 42MM CASE •',14.75,at(-10),small)
 screenArc(c,'316L STAINLESS STEEL',14.75,at(46),small)
 screenArc(c,'• SAPPHIRE CRYSTAL •',14.75,at(122),small)
 screenArc(c,'CERAMIC BACK',14.75,at(185),small)
})})
function buildBack(root:T.Object3D){
 const back=groupAt(root);back.rotation.y=pi
 // The cover rises evenly to the sensors in the middle.
 put(back,polar([[DISC,-BACK-.05],[DISC-.05,-1.3],[DISC-.2,-1.18],...Array.from({length:14},(_,i):Pair=>{const r=(DISC-.35)*(1-i/13);return [r,-1.12*(r/(DISC-.35))**2]})]),black)
 for(const [x,y] of [[0,3.85],[0,-3.85],[5.4,0],[-5.4,0]]){
  const r=hypot(x,y),z=-1.12*(r/(DISC-.35))**2,sensor=groupAt(back,x,y,z)
  sensor.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(x*.012,y*.012,1).normalize())
  put(sensor,new T.RingGeometry(2.15,3.05,64),sensorRing,0,0,.05)
  put(sensor,new T.CircleGeometry(2.15,48),sensorGlass,0,0,.05)
 }
 put(back,new T.RingGeometry(DISC+.15,16,128),backText(),0,0,-BACK+.015)
 const {uv,position}=(back.children.at(-1) as T.Mesh).geometry.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/32+.5,position.getY(i)/32+.5)
 // Buttons that release the band.
 for(const e of [-1,1]){
  const line=pill(7.4,2),inner=pill(7.24,1.84)
  line.holes.push(inner)
  put(back,new T.ShapeGeometry(line,20),MAT.darkVoid,0,e*17,-BACK+.012)
 }
}
const sensorRing=sharedStd({color:0xb9a58a,roughness:.45,envMapIntensity:.5}),sensorGlass=sharedStd({color:0x55524d,roughness:.2,envMapIntensity:.8})

/* ---------- Band ---------- */

const white=sharedStd({color:0xf1f1ef,roughness:.66,envMapIntensity:.5})
/** Half the width of the sport band: flush with the flanks of the case, then in to its even width. */
const bandHalf=(s:number)=>{
 const y=FLOOR+s,free=11.15+2.7*max(0,1-(s-1.9)/9)**3
 return s<2.1?min(halfAt(y)-.16*(1-smoothstep(s,1.4,2.1)),free+max(0,1.9-s)*2):free
}
function sportBand(band:T.Object3D,a:number,b:number){
 const start:Point=[0,FLOOR,4.08],lead=[start,[0,FLOOR+.9,4.07],[0,FLOOR+1.8,4]].map(p=>new T.Vector3(...p))
 const curve=wristCurve(a,b,FLOOR+3.1,3.55,1.35)
 const path=new BandPath(new T.CatmullRomCurve3([...lead,...curve.points.filter((_,i)=>i%2===0)]))
 buildTuck(band,{
  path,half:bandHalf,thick:s=>2.25+.6*(1-smoothstep(s,1.5,7)),material:white,metal:MAT.steelSatin,
  slot:{at:18.7,half:[1.7,11.75]},wide:13.5,end:10.2,tail:44,
  holes:{pitch:6.8,radius:1.45,from:37,after:2},plate:4.6
 })
}

function appleWatch(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildScreen(root)
 buildBack(root)
 fitBand(root,a,b,sportBand)
 return root
}

export const models:Models={
 'apple-watch-1':appleWatch
}
