import * as T from 'three'
import {groupAt,polar,put} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {buildLit,glassDome,lit} from '../../lit.ts'
import {MAT,canvasTex,seeded,sharedStd} from '../../materials.ts'
import {screenArc} from '../../screen-type.ts'
import {buildStrap,slotShape} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'
import {FACE} from '../../print/fenix-face.ts'

// Garmin fēnix 8, 47 mm AMOLED Sapphire, carbon gray DLC titanium on the black and pebble gray silicone band.
// The front is measured on Garmin's straight picture at 18.75 px/mm.

const {sin,cos,PI:pi}=Math
const tau=2*pi

const dlc=sharedStd({color:0x6d655d,metalness:.82,roughness:.38,envMapIntensity:1.1})
const matt=sharedStd({color:0x68615a,metalness:.75,roughness:.55,envMapIntensity:.9})
const bright=sharedStd({color:0x948b81,metalness:.85,roughness:.3,envMapIntensity:1.2})
const polymer=sharedStd({color:0x252527,roughness:.52,envMapIntensity:.7})
const inlay=sharedStd({color:0x3a3a3d,roughness:.46,envMapIntensity:.75})

const lens=sharedStd({color:0xb9b7ad,roughness:.18,envMapIntensity:.9})

// Heights above the wrist: sensor glass, back plate, polymer body, titanium deck, bezel.
const BACK=2,BODY=3,DECK=11,TOP=12.6,RIM=14.5,GLASS=14.3,SCREEN=14.14
const CRYSTAL=20.7,SCREEN_R=17.75

/* ---------- Case ---------- */

/** Right half of the outline from the upper lug tip to 3 o'clock. */
const HALF:Pair[]=[[11.15,26.2],[13.6,25.9],[14.4,25.1],[15.65,21.4],[17.25,18.2],[18.4,16.3],[20.6,12.8],[22.7,9],[22.75,6],[23.5,2]]
const notch=22.3
const OUTLINE:Pair[]=(()=>{
 const flip=(x:number,y:number)=>(p:Pair):Pair=>[p[0]*x,p[1]*y]
 return [
  [11.15,notch] as Pair,...HALF,...[...HALF].reverse().map(flip(1,-1)),[11.15,-notch] as Pair,[-11.15,-notch] as Pair,
  ...HALF.map(flip(-1,-1)),...[...HALF].reverse().map(flip(-1,1)),[-11.15,notch] as Pair
 ]
})()
/** The outline extruded between two heights, with a chamfer of `b` on both edges. */
function plate(root:T.Object3D,material:T.Material,from:number,to:number,shrink:number,b:number){
 const shape=new T.Shape(OUTLINE.map(([x,y])=>new T.Vector2(x*(1-(shrink+b)/23.5),y*(1-(shrink+b)/26.2))))
 put(root,new T.ExtrudeGeometry(shape,{depth:to-from-2*b,bevelThickness:b,bevelSize:b,bevelSegments:1,curveSegments:8}),material,0,0,from+b)
}
/** A small screw head with a six-lobed socket. */
function screw(root:T.Object3D,x:number,y:number,z:number,r:number){
 put(root,polar([[r+.08,z-.2],[r+.12,z+.06],[r+.36,z+.04],[r+.45,z-.3]],0,0,48),bright,x,y,0)
 put(root,polar([[r*.55,z+.4],[r-.18,z+.38],[r,z+.2],[r,z-.2]],0,0,48),dlc,x,y,0)
 put(root,new T.ShapeGeometry(new T.Shape(Array.from({length:49},(_,i)=>{const t=i/48*tau,q=r*(.47+.11*cos(6*t));return new T.Vector2(q*sin(t),q*cos(t))}))),MAT.darkVoid,x,y,z+.41)
 put(root,new T.CircleGeometry(r*.56,24),dlc,x,y,z+.39)
}
let brushed:T.MeshStandardMaterial|undefined
function bezel(root:T.Object3D){
 put(root,polar([[CRYSTAL,TOP],[CRYSTAL+.02,GLASS-.05],[20.95,RIM-.04],[21.3,RIM],[21.5,RIM-.12],[22.6,RIM-.22]],0,0,192),dlc)
 put(root,polar([[22.6,RIM-.22],[23.15,TOP+.85]],0,0,192),bright)
 put(root,polar([[23.15,TOP+.85],[23.15,TOP-.2]],0,0,192),dlc)
 // Circular brushing on the flat of the bezel.
 brushed??=sharedStd({color:0x776e65,metalness:.82,roughness:.4,envMapIntensity:1.1,map:canvasTex(1024,1024,c=>{
  const random=seeded(8)
  c.fillStyle='#d8d8d8';c.fillRect(0,0,1024,1024)
  for(let i=0;i<260;i++){
   const v=Math.floor(150+random()*105),r=512*(21.4+random()*1.3)/22.7,from=random()*tau
   c.strokeStyle=`rgb(${v},${v},${v})`;c.lineWidth=.6+random()*1.4;c.beginPath();c.arc(512,512,r,from,from+1+random()*4);c.stroke()
  }
 })})
 const land=put(root,new T.RingGeometry(21.45,22.62,192,1),brushed,0,0,0),{position}=land.geometry.attributes
 for(let i=0;i<position.count;i++){const r=Math.hypot(position.getX(i),position.getY(i));position.setZ(i,RIM-.12-(r-21.5)/1.1*.1+.015)}
 land.geometry.computeVertexNormals()
 // Joints of the raised segments at 12, 2, 4, 6, 8 and 10 o'clock.
 for(let k=0;k<6;k++)for(const e of [-1,1]){
  const g=groupAt(root,0,0,0,-(k*60+e*2.4)*pi/180)
  const slope=Math.atan2(.1,1.1)
  const cut=put(g,new T.BoxGeometry(.2,1.15,.06),MAT.darkVoid,0,22.02,RIM-.13)
  cut.rotation.x=-slope
  put(g,new T.BoxGeometry(.2,.06,.7),MAT.darkVoid,0,23.16,TOP+.35)
 }
}
/** A round button along X. */
function button(root:T.Object3D,side:number,y:number,tip:number,start=false){
 const g=groupAt(root,side*tip,y,7.6)
 g.rotation.y=side*pi/2
 put(g,polar([[2.6,-.95],[2.95,-1],[3.1,-1.3],[3.1,-3.2]],0,0,64),polymer)
 put(g,polar([[2.2,0],[2.45,-.25],[2.45,-2]],start?14:0,start?.16:0,start?14*16:64),dlc)
 put(g,polar([[0,.03],[1.95,.03],[2.21,0]],0,0,64),bright)
 if(start){
  const mark=new T.Shape([new T.Vector2(-.85,.5),new T.Vector2(.85,.5),new T.Vector2(0,-.9)])
  mark.holes.push(new T.Path([new T.Vector2(-.48,.29),new T.Vector2(0,-.5),new T.Vector2(.48,.29)]))
  // Turned so that the triangle points along the case toward 12 o'clock.
  put(g,new T.ShapeGeometry(mark).rotateZ(side*pi/2+pi),MAT.darkVoid,0,0,.05)
 }
}
function buildCase(root:T.Object3D){
 plate(root,polymer,BODY,DECK,.55,.9)
 plate(root,matt,DECK-.2,TOP,0,.35)
 plate(root,dlc,BODY-.3,BODY+.9,1.2,.35)
 bezel(root)
 for(const x of [-14.05,14.05])for(const y of [-20.2,20.2])screw(root,x,y,TOP,1.25)

 const buttons=groupAt(root);buttons.name='buttons'
 button(buttons,-1,11.4,22.8);button(buttons,-1,0,24.9);button(buttons,-1,-11.8,22.8)
 button(buttons,1,11.8,23.9,true);button(buttons,1,-11.8,23.9)
// Guards of the polymer beside the buttons on the left.
 for(const y of [6,-6]){
  const pad=put(root,slotShape(2,3.2),inlay,-22.2,y,7.2)
  pad.rotation.set(0,-pi/2,0)
 }
 // Long triangles sunk in the flanks toward the lugs, along the sloping edge.
 for(const side of [-1,1])for(const end of [-1,1]){
  const g=groupAt(root,side*16.75,end*19,7.2,side*end*.485)
  for(const [grow,material,out] of [[1.25,inlay,.04],[1,MAT.darkVoid,.06],[.72,polymer,.08]] as const){
   const shape=new T.Shape([[-2.1,-3],[2.1,-3],[.35,3],[-.35,3]].map(([w,l])=>new T.Vector2(w*grow,l*grow*end)))
   put(g,new T.ShapeGeometry(shape),material,side*out,0,0).rotation.y=side*pi/2
  }
 }
 // The bar with the microphone and the speaker between the two buttons on the right.
 put(root,slotShape(4.2,14),MAT.darkVoid,23.02,0,7.6).rotation.y=pi/2
 const bar=groupAt(root,22.9,0,7.6);bar.rotation.y=pi/2
 const body=new T.Shape()
 body.moveTo(-1.6,-6.6);body.lineTo(1.6,-6.6);body.quadraticCurveTo(2,-6.6,2,-6.2);body.lineTo(2,6.2);body.quadraticCurveTo(2,6.6,1.6,6.6);body.lineTo(-1.6,6.6);body.quadraticCurveTo(-2,6.6,-2,6.2);body.lineTo(-2,-6.2);body.quadraticCurveTo(-2,-6.6,-1.6,-6.6)
 put(bar,new T.ExtrudeGeometry(body,{depth:.6,bevelThickness:.2,bevelSize:.2,bevelSegments:2}),dlc)
 for(const y of [-4.8,4.8])screw(bar,0,y,.55,.85)
 put(bar,slotShape(.8,2.6),MAT.darkVoid,0,.8,.81)
 put(bar,new T.CircleGeometry(.42,24),MAT.darkVoid,0,-1.7,.81)
 // The LED flashlight in the end at 12 o'clock.
 put(root,slotShape(1.7,9).rotateZ(pi/2).rotateX(-pi/2),lens,0,21.98,10)
}

/* ---------- Screen and ring ---------- */

const ringFace=()=>canvasTex(2048,2048,c=>{
 const S=2048/(2*CRYSTAL)
 c.fillStyle='#050505';c.fillRect(0,0,2048,2048)
 c.translate(1024,1024);c.scale(S,S)
 c.strokeStyle=c.fillStyle='#57575a'
 for(let i=0;i<300;i++){
  const d=i*1.2
  if(Math.abs(((d+15)%30)-15)<4.2||Math.abs(d-180)<14)continue
  const t=d*pi/180,r=20,R=i%5?19.5:19.05
  c.lineWidth=.11;c.beginPath();c.moveTo(r*sin(t),-r*cos(t));c.lineTo(R*sin(t),-R*cos(t));c.stroke()
 }
 // Long bars at the odd hours and over the numbers, two at 2 o'clock.
 for(let h=0;h<12;h++){
  if(h===6)continue
  c.save();c.rotate(h*pi/6)
  if(h%2)c.fillRect(-.9,-19.98,1.8,.36)
  else c.fillRect(-1.05,-20.02,2.1,.42)
  if(h===2)c.fillRect(-1.05,-19.3,2.1,.42)
  c.restore()
 }
 c.font='700 1.35px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle'
 for(const [k,text] of [[0,'60'],[5,'50'],[4,'40'],[2,'20']] as const){
  const t=k*pi/3,turn=k===4||k===2?t+pi:t
  c.save();c.translate(18.72*sin(t),-18.72*cos(t));c.rotate(turn);c.fillText(text,0,0);c.restore()
 }
 c.fillStyle='#86868a';c.font='700 1.5px Arial, sans-serif';c.letterSpacing='.08px';c.fillText('GARMIN',0,19.15)
})
let ring:T.MeshStandardMaterial|undefined

const circle=(r:number)=>(inset:number):Pair[]=>Array.from({length:192},(_,i)=>{const t=i/192*tau;return [(r-inset)*sin(t),(r-inset)*cos(t)]})

function buildScreen(root:T.Object3D){
 ring??=sharedStd({map:ringFace(),color:0xbbbbbb,roughness:.55,envMapIntensity:.08})
 put(root,new T.RingGeometry(SCREEN_R-.02,CRYSTAL,192),ring,0,0,SCREEN-.02)
 const panel=groupAt(root)
 buildLit(panel,{...FACE,z:SCREEN})
 // The square picture is cut to the round screen.
 const face=panel.children[0] as T.Mesh,side=FACE.pixels[0]*FACE.pitch
 const g=new T.CircleGeometry(SCREEN_R,192),{position,uv}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/side+.5,position.getY(i)/side+.5)
 face.geometry.dispose()
 face.geometry=g
 glassDome(root,circle(CRYSTAL),[[0,GLASS-.08],[.3,GLASS]],.2,lit(0))
}

/* ---------- Back ---------- */

const SENSOR=8.7
/** The dark glass with its diamond window and the lit diodes. */
const sensorFace=()=>canvasTex(1024,1024,c=>{
 const S=1024/(2*SENSOR)
 c.fillStyle='#000';c.fillRect(0,0,1024,1024)
 c.translate(512,512);c.scale(S*SENSOR/10.6,S*SENSOR/10.6)
 c.fillStyle='#3a3a3b';c.beginPath();c.arc(0,0,10.6,0,tau);c.fill()
 c.fillStyle='#0a140c';c.beginPath();c.moveTo(0,-8.3);c.lineTo(8.3,0);c.lineTo(0,8.3);c.lineTo(-8.3,0);c.fill()
 c.strokeStyle='#000';c.lineWidth=.4
 for(let k=0;k<4;k++){const t=k*pi/2;c.beginPath();c.moveTo(6*sin(t),6*cos(t));c.lineTo(9*sin(t),9*cos(t));c.stroke()}
 const led=(x:number,y:number,color:string,glow:string)=>{
  const g=c.createRadialGradient(x,y,0,x,y,1.7);g.addColorStop(0,glow);g.addColorStop(1,'rgba(0,0,0,0)')
  c.fillStyle=g;c.fillRect(x-1.7,y-1.7,3.4,3.4)
  c.fillStyle=color;c.beginPath();c.moveTo(x,y-.62);c.lineTo(x+.62,y);c.lineTo(x,y+.62);c.lineTo(x-.62,y);c.fill()
 }
 for(const [x,y] of [[0,-5.6],[5.6,0],[0,5.6],[-5.6,0]])led(x,y,'#8dff9c','rgba(60,230,90,.55)')
 led(.3,-1.7,'#e8d060','rgba(230,150,40,.55)');led(-.2,1.7,'#e8a050','rgba(230,120,40,.55)')
})
const engraving=()=>canvasTex(2048,2048,c=>{
 c.fillStyle='#000';c.fillRect(0,0,2048,2048)
 c.translate(1024,1024);c.scale(1024/20,1024/20)
 c.strokeStyle=c.fillStyle='#fff'
 const rad=(d:number)=>d*pi/180,small={height:1.25,pen:.2,space:.16}
 screenArc(c,'FENIX 8',15.2,0,{height:2.3,pen:.34,space:.22})
 c.fillRect(-4.65,-16.72,1.15,.26)
 for(const [text,angle] of [['47 MM',48],['TITANIUM',270],['SAPPHIRE',309]] as const)screenArc(c,text,15.4,rad(angle),small)
 for(const angle of [250,290]){const t=rad(angle);c.lineWidth=.18;c.beginPath();c.moveTo(14.8*sin(t),-14.8*cos(t));c.lineTo(16*sin(t),-16*cos(t));c.stroke()}
 // The lower words and the serial number read upright, with their heads toward the sensor.
 c.textAlign='center';c.textBaseline='middle'
 for(const [text,angle,size] of [['WR 100 M',228,1.7],['123456789',180,2.1],['DIVE - 40 M',129,1.7]] as const){
  c.font=`${size}px Arial, sans-serif`
  const widths=[...text].map(ch=>c.measureText(ch).width+.18),all=widths.reduce((a,b)=>a+b)
  let x=-all/2
  ;[...text].forEach((ch,i)=>{
   const at=rad(angle-180)-(x+widths[i]/2)/15.4;x+=widths[i]
   c.save();c.rotate(at);c.fillText(ch,0,15.4);c.restore()
  })
 }
 // The serial number lies in a curved frame.
 c.lineWidth=.18;c.lineJoin='round';c.beginPath();c.arc(0,0,16.7,pi/2-.34,pi/2+.34);c.arc(0,0,14.1,pi/2+.34,pi/2-.34,true);c.closePath();c.stroke()
})
let sensor:T.MeshStandardMaterial|undefined,marks:T.MeshStandardMaterial|undefined
function buildBack(root:T.Object3D){
 sensor??=sharedStd({map:sensorFace(),roughness:.08,envMapIntensity:.8})
 marks??=sharedStd({color:0xb9b4ac,metalness:.5,roughness:.5,transparent:true,alphaMap:engraving(),depthWrite:false})
 const back=groupAt(root);back.rotation.y=pi
 // Heights below are negative: the group is turned over.
 put(back,polar([[19.6,-BACK],[20,-BACK-.2],[20.2,-BODY+.2]],0,0,192),dlc)
 put(back,new T.CircleGeometry(19.7,128),dlc,0,0,-BACK+.005)
 put(back,new T.RingGeometry(13,19.9,160),marks,0,0,-BACK+.03)
 const around=(back.children[back.children.length-1] as T.Mesh).geometry.attributes
 for(let i=0;i<around.uv.count;i++)around.uv.setXY(i,around.position.getX(i)/40+.5,around.position.getY(i)/40+.5)
 // The raised ring and glass of the heart rate sensor.
 put(back,polar([[SENSOR,-.3],[SENSOR+.4,-.45],[SENSOR+1,-1.1],[SENSOR+1.5,-BACK]],0,0,128),dlc)
 const dome=polar([[0,-.01],[4,-.04],[8,-.12],[SENSOR,-.3]],0,0,128),{position,uv}=dome.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/(2*SENSOR)+.5,position.getY(i)/(2*SENSOR)+.5)
 put(back,dome,sensor)
 // Charging contacts, on the side of 9 o'clock.
 const x=14.6
 put(back,slotShape(3,8.6),MAT.darkVoid,x,0,-BACK+.04)
 for(const y of [-2.7,-.9,.9,2.7])put(back,new T.CircleGeometry(.55,24),MAT.steelSatin,x,y,-BACK+.07)
 for(const sx of [-12.6,12.6])for(const sy of [-17,17])screw(back,sx,sy,-BACK-.15,.95)
}

/* ---------- Band ---------- */

const silicone=sharedStd({color:0x202123,roughness:.62,envMapIntensity:.55})
const pebble=sharedStd({color:0x4d4a46,roughness:.66,envMapIntensity:.5,side:T.DoubleSide})

const THICK=3.6,PITCH=6.2,TAIL=46
/** A rounded frame with arms that widen toward the thick far bar. */
function buckleFrame(inner:number){
 const s=new T.Shape(),far=4.4,out=inner+3
 s.moveTo(-inner-1.8,-6.2);s.bezierCurveTo(-inner-2.6,-3,-out,1,-out,far);s.quadraticCurveTo(-out,far+4,-out+4,far+4)
 s.quadraticCurveTo(0,far+5.2,out-4,far+4);s.quadraticCurveTo(out,far+4,out,far);s.bezierCurveTo(out,1,inner+2.6,-3,inner+1.8,-6.2)
 s.quadraticCurveTo(inner,-6.9,inner,-5.4);s.lineTo(inner,far-1.4);s.quadraticCurveTo(inner,far,inner-1.4,far);s.lineTo(-inner+1.4,far);s.quadraticCurveTo(-inner,far,-inner,far-1.4)
 s.lineTo(-inner,-5.4);s.quadraticCurveTo(-inner,-6.9,-inner-1.8,-6.2);s.closePath()
 return s
}

const plateText=()=>canvasTex(512,128,c=>{
 c.fillStyle='#000';c.fillRect(0,0,512,128)
 c.fillStyle='#fff';c.font='700 72px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('GARMIN',256,66)
})
let brand:T.MeshStandardMaterial|undefined
/** Grey rims round the holes, cross ridges between them and the name plate near the tail. */
function mouldings(band:T.Object3D,path:BandPath){
 const side=band.getObjectByName('band-6')!,{length}=path
 brand??=sharedStd({color:0x8d8981,roughness:.6,transparent:true,alphaMap:plateText(),depthWrite:false})
 const lay=(geometry:T.BufferGeometry,material:T.Material,s:number,lift:number)=>{
  const at=(u:number)=>{
   const over=THICK/2*T.MathUtils.lerp(1,.82,T.MathUtils.smoothstep(u,length*.6,length))+lift+THICK*.98*T.MathUtils.smoothstep(u,length-4,length+5)
   if(u<=length)return path.above(u,over)
   const p=path.above(Math.max(0,2*length-u),over)
   return {y:-p.y,z:p.z}
  }
  const p=at(s),q=at(s+.5)
  geometry.rotateX(Math.atan2(q.z-p.z,q.y-p.y))
  geometry.setAttribute('station',new T.Float32BufferAttribute(new Array(geometry.attributes.position.count).fill(s),1))
  put(side,geometry,material,0,p.y,p.z)
 }
 for(let i=-6;i<=4;i++){
  const s=length+i*PITCH
  if(s<16||s>length+TAIL-3)continue
  lay(slotShape(8.6,3.4),pebble,s,.03)
  if(i<4)lay(new T.BoxGeometry(17,1.3,.5),silicone,s+PITCH/2,.1)
 }
 lay(slotShape(5.6,12.5).rotateZ(0),pebble,length+TAIL-9,.05)
 lay(new T.PlaneGeometry(11,2.75).rotateZ(pi/2),brand,length+TAIL-9,.09)
}

function silicon(band:T.Object3D,a:number,b:number){
 const path=new BandPath(wristCurve(a,b,23.4,6.9,2.2))
 buildStrap(band,{
  path,width:22,buckleWidth:22,thick:THICK,tail:TAIL,material:silicone,lining:pebble,round:.3,
  holes:{pitch:PITCH,before:6,after:4,shape:()=>slotShape(7,2)},
  keepers:[{at:13,length:6,thick:1.3},{at:27,length:6,thick:1.3}],
  buckle:{metal:dlc,bow:x=>1.5*Math.sin(x*pi),bar:3.4,depth:2.8,prong:4,frame:{shape:buckleFrame,reach:5.4,rim:.9}} })
 mouldings(band,path)
}

function fenix8(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildScreen(root)
 buildBack(root)
 // The quick release ends of the band fill the space between the lugs.
 for(const e of [-1,1]){
  const end=new T.Shape([[-10.95,18.5],[10.95,18.5],[10.95,23.5],[-10.95,23.5]].map(([x,y])=>new T.Vector2(x,y*e)))
  put(root,new T.ExtrudeGeometry(end,{depth:2.6,bevelThickness:.5,bevelSize:.05,bevelSegments:2}),silicone,0,0,5.6)
 }
 fitBand(root,a,b,silicon)
 return root
}

export const models:Models={
 'garmin-fenix-8':fenix8
}
