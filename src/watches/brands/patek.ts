import * as T from 'three'
import {grid,groupAt,polar,put,tau} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {canvasTex,sharedStd} from '../materials.ts'

// What the Nautilus and the Aquanaut share: the Calatrava cross, the lobed crown and calibre 26-330.

const {sin,cos,PI:pi,abs,round}=Math

/* ---------- Calatrava cross ---------- */

// One arm of the cross, traced from a macro photo of the clasp: a thin stem that
// opens into two hooked leaves and a bud. Four make the mark, in a circle of radius 1.
const crossParts=(()=>{
 const half=[
  [.045,.45],[.045,.53,.08,.58,.14,.58],[.2,.58,.245,.56,.225,.5],[.135,.29],[.13,.25,.165,.23,.19,.26],
  [.37,.47],[.45,.56,.44,.65,.39,.7],[.33,.765,.22,.77,.15,.72],[.12,.7,.085,.7,.085,.74],
  [.135,.78,.13,.88,.08,.93],[.05,.96,.02,.98,0,1.01]
 ]
 // Walk back down the other side: each curve runs from its end to its start.
 const ends:Pair[]=[[.045,0],...half.map(k=>k.slice(-2) as Pair)]
 const back=half.map((k,i)=>(k.length===2?ends[i]:[k[2],k[3],k[0],k[1],...ends[i]]).map((v,j)=>j%2?v:-v)).reverse()
 return [0,1,2,3].map(turn=>{
  const c=cos(turn*pi/2),s=sin(turn*pi/2),at=(x:number,y:number):Pair=>[x*c-y*s,x*s+y*c]
  const shape=new T.Shape().moveTo(...at(.045,0))
  for(const k of [...half,...back])
   if(k.length===2)shape.lineTo(...at(k[0],k[1]))
   else shape.bezierCurveTo(...at(k[0],k[1]),...at(k[2],k[3]),...at(k[4],k[5]))
  return shape
 })
})()
export type Pen=Pick<CanvasRenderingContext2D,'beginPath'|'moveTo'|'lineTo'|'closePath'|'fill'>
export function calatravaCross(c:Pen){
 for(const shape of crossParts){
  c.beginPath()
  for(const [i,{x,y}] of shape.getPoints(10).entries())i?c.lineTo(x,y):c.moveTo(x,y)
  c.closePath();c.fill()
 }
}
export const crossRelief=(radius:number,depth:number)=>
 new T.ExtrudeGeometry(crossParts,{depth,bevelThickness:.07,bevelSize:.034,bevelOffset:-.036,bevelSegments:4,curveSegments:8}).scale(radius,radius,1)

/* ---------- Crown and movement ---------- */

/** Crown with eighteen lobes and a raised cross on its cap, 3.4 mm long from X. */
export function lobedCrown(root:T.Object3D,x:number,height:number,polish:T.Material,CROWN_R=2.65){
 const crown=groupAt(root,x,0,height)
 crown.rotation.y=pi/2
 // The scallops run from a conical back to the front edge. The domed cap starts inside their roots.
 // Radius, height and depth of the scallops, which start behind a plain neck.
 const profile=[[1.3,0,0],[1.3,.65,0],[2.25,.7,0],[2.55,.86,.13],[CROWN_R,1.06,.23],[CROWN_R,2.92,.23],[2.57,3,.23],[2.2,3,0]]
 // Eighteen rounded lobes with narrow valleys.
 put(crown,grid(432,profile.length-1,(u,v)=>{
  const [radius,z,depth]=profile[round(v*(profile.length-1))],a=u*tau
  const r=radius-depth*(1-abs(sin(9*a))**.75)
  return [r*sin(a),r*cos(a),z]
 }),polish)
 put(crown,polar([[2.4,2.99],[2.32,3.05],[2,3.15],[1.1,3.34],[.001,3.4]]),polish)
 const mark=new T.Mesh(crossRelief(1.46,.04),polish)
 mark.position.z=3.29
 crown.add(mark)
 return crown
}

let movementMat:T.Material|undefined
/** Calibre 26-330 behind its sapphire back: a gold rotor over a striped bridge. */
export const movement=()=>movementMat??=sharedStd({metalness:.55,roughness:.36,envMapIntensity:.9,map:canvasTex(1536,1536,c=>{
 const disc=(x:number,y:number,r:number,fill:string|CanvasGradient,line='')=>{
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill()
  if(line){c.strokeStyle=line;c.stroke()}
 }
 c.translate(768,768);c.scale(768/12.1,768/12.1)
 // Drawn as seen from behind with 12 o'clock on top. The pearled main plate shows only near the rim.
 c.rotate(pi)
 c.fillStyle='#9c9d9e';c.fillRect(-13,-13,26,26)
 c.lineWidth=.05
 for(let r=9.4;r<13;r+=.55)for(let i=0;i<r*11;i++)disc(r*cos(i/r/1.75),r*sin(i/r/1.75),.4,'rgba(215,217,218,.35)','rgba(90,92,94,.35)')
 const teeth=(x:number,y:number,r:number,n:number)=>{
  disc(x,y,r,'#d2a455','#7a561f')
  c.save();c.translate(x,y);c.fillStyle='#7a561f'
  for(let i=0;i<n;i++){c.rotate(tau/n);c.fillRect(-.035,-r,.07,.32)}
  c.restore()
 }
 teeth(-1.9,-6.6,5,110)
 // One large bridge with vertical stripes and a bright bevel, slotted for the winding train.
 c.save();c.beginPath();c.arc(0,.1,10,0,tau);c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=14;c.fillStyle='#b5b4b2';c.fill();c.shadowBlur=0;c.clip()
 for(let x=-10.5;x<11;x+=1.5){
  const g=c.createLinearGradient(x,0,x+1.5,0)
  g.addColorStop(0,'#a09f9d');g.addColorStop(.12,'#c3c2c0');g.addColorStop(1,'#e2e1de')
  c.fillStyle=g;c.fillRect(x,-11,1.5,22)
 }
 c.restore()
 c.lineWidth=.13;c.strokeStyle='#f0efec';c.beginPath();c.arc(0,.1,9.95,0,tau);c.stroke()
 for(const [w,color] of [[.4,'#f0efec'],[.24,'#33312f']] as const){
  c.lineWidth=w;c.strokeStyle=color;c.lineJoin='round'
  c.beginPath();c.moveTo(5.9,-8.2);c.lineTo(5.1,-6.9);c.bezierCurveTo(4.6,-5.6,5.9,-4.9,5.7,-3.6);c.bezierCurveTo(5.4,-2.4,4,-2.2,2.6,-.8);c.stroke()
 }
 c.lineWidth=.06
 disc(-6.2,-5.3,1.6,'#d6d5d2','#5b5a58');disc(-6.2,-5.3,1.25,'#c2c1be','#8d8c8a')
 teeth(3.6,1.1,1.35,34);disc(3.6,1.1,.7,'#b5b4b2','#5b5a58')
 for(const [x,y] of [[-2.4,-2.2],[6.5,-.5]] as const){disc(x,y,.7,'#403a35','#f0efec');disc(x,y+.1,.45,'#d2a455')}
 for(const [x,y] of [[-1.4,-6.2],[-3.7,-.9],[4.7,-1.3],[6.5,-3.5],[7.4,1]] as const){
  disc(x,y,.56,'#efeeeb','#6a6967');disc(x,y,.42,'#9c2465');disc(x-.1,y-.1,.13,'#e79bc4')
 }
 for(const [x,y] of [[4.4,-8.3],[6.4,-7],[-9.1,-6.7],[-7.9,-2.7],[-10.3,-3.5],[10.5,-3.5],[2.4,-10.9],[-5.6,-2.4]] as const){
  disc(x,y,.58,'#e4e3e0','#5b5a58');c.save();c.translate(x,y);c.rotate(x);c.fillStyle='#4a4947';c.fillRect(-.5,-.06,1,.12);c.restore()
 }
 // Gold lettering that reads from the 6 o'clock side.
 c.fillStyle='#b07a26';c.textAlign='center';c.textBaseline='middle'
 const around=(text:string,r:number,size:number,from:number,to:number)=>{
  c.font=`700 ${size}px Arial, sans-serif`
  for(const [i,letter] of [...text].entries()){
   const a=(from+(to-from)*i/(text.length-1))*pi/180
   c.save();c.translate(r*sin(a),-r*cos(a));c.rotate(a+pi);c.fillText(letter,0,0);c.restore()
  }
 }
 around('PATEK PHILIPPE',7.95,1.05,31,-35);around('GENEVE SWISS',9.15,.68,16,-19)
 around('THIRTY 30 JEWELS',4.55,.42,34,-14);around('ADJUSTED TO HEAT COLD',5.1,.42,33,-22);around('ISOCHRONISM AND SIX POSITIONS',5.65,.42,31,-38)
 around('26-330',9.1,.9,80,60)
 // Rotor in one piece of gold, turned in ripples that share its centre line.
 c.beginPath();c.arc(0,0,11.75,.13,pi+.12);c.lineTo(-9.2,-1.35);c.bezierCurveTo(-8,-1.2,-7.8,1,-5.4,1.6);c.bezierCurveTo(-4.4,1.8,-3.4,1.2,-2.4,.6)
 c.lineTo(2.4,.6);c.bezierCurveTo(3.4,1.9,4.8,2.6,6.4,2.5);c.bezierCurveTo(7.9,2.4,7.9,1.6,9.2,1.55);c.closePath()
 const gold=c.createLinearGradient(-11,2,11,8)
 gold.addColorStop(0,'#c99a4e');gold.addColorStop(.35,'#ecca86');gold.addColorStop(.6,'#dcb067');gold.addColorStop(1,'#c08f45')
 c.save();c.shadowColor='rgba(0,0,0,.65)';c.shadowBlur=18;c.fillStyle=gold;c.fill();c.restore()
 c.save();c.clip()
 for(let r=4;r<11;r+=1.5){
  const ripple=c.createRadialGradient(-.4,r*.32,r*.9,-.4,r*.32,r*1.06)
  ripple.addColorStop(0,'rgba(120,76,20,0)');ripple.addColorStop(.55,'rgba(120,76,20,.3)');ripple.addColorStop(.6,'rgba(255,236,190,.4)');ripple.addColorStop(1,'rgba(255,236,190,0)')
  c.fillStyle=ripple;c.fillRect(-13,-13,26,26)
 }
 c.restore();c.lineWidth=.1;c.strokeStyle='#8a5f22';c.stroke()
 c.lineWidth=.08;c.beginPath();c.arc(0,0,10.7,.17,pi-.02);c.stroke()
 c.save();c.translate(-.6,6.7);c.scale(2.75,2.75)
 for(const [d,color] of [[.025,'#fbe6b8'],[0,'#a9792f']] as const){c.save();c.translate(d,d);c.fillStyle=color;calatravaCross(c);c.restore()}
 c.restore()
 disc(0,0,2.65,'#dcb067','#77521d')
 for(let i=0;i<34;i++){c.save();c.rotate(i*tau/34);c.fillStyle='#8a622a';c.fillRect(-.05,-2.55,.1,.55);c.restore()}
 disc(0,0,1.85,'#ddb36c','#77521d');disc(0,0,1.5,'#c9c8c5','#5b5a58');disc(0,0,.95,'#a5a4a2','#4c4b49');disc(0,0,.36,'#9c2465','#efeeeb')
})})
