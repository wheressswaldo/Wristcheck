import * as T from 'three'
import {HORSE,HORSE_LINES} from '../../print/planet-ocean-print.ts'
import {planetOcean} from '../../bracelet-styles.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {inscription,spaced} from '../../dial-print.ts'
import {around,engravedInsert,plainRecess} from '../../engraving.ts'
import type {Recess} from '../../engraving.ts'
import {box,chamfered,coin,grid,groupAt,handAt,polar,put,tau,wire} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import {MAT,dialCanvas,sharedStd} from '../../materials.ts'
import {polishedCeramic} from '../../metal.ts'
import {omega,seamaster as script,wordmark} from '../../brands/omega.ts'
import {fitBand} from '../../wrist.ts'
import type {Models} from '../../index.ts'
import {beside,corner,mirrored,plate,skeleton} from '../seamaster.ts'

// Seamaster Planet Ocean 600M, fourth generation, 217.30.42.21.01.001. The
// plane of the dial is measured on Omega's front picture at 17.4 px/mm,
// heights on Omega's side drawing of the 13.79 mm case.
const {sin,cos,PI:pi,max,min}=Math
const {lerp}=T.MathUtils
const {steel,steelSatin:satin,steelHand,lumeBlue}=MAT
const DIAL_Z=10.45,FACE=14.55,TOP=13.79

const enamel=sharedStd({color:0xf2f4f5,roughness:.32,metalness:0,envMapIntensity:.4,emissive:0x3b3e40})
const rehaut=sharedStd({color:0x55585e,roughness:.3,metalness:.8,envMapIntensity:.9,side:T.DoubleSide})

/** Room print takes, so that nothing crosses it. */
const paint=(c:CanvasRenderingContext2D)=>{
 c.fillStyle='#16171a';c.fillRect(-FACE,-FACE,FACE*2,FACE*2)
 const white='#eef0f2'
 c.fillStyle=c.strokeStyle=white;c.lineCap='butt';c.lineJoin='round'
 // Minute track: a bracket over the four minutes between two hours.
 for(let i=0;i<60;i++){
  if(i%5===0||[28,29,31,32].includes(i))continue
  c.save();c.rotate(i*tau/60);c.fillRect(-.033,-13.45,.066,.82);c.restore()
 }
 c.lineWidth=.07
 for(let i=0;i<12;i++){c.beginPath();c.arc(0,0,13.42,(i===6?32.4:i*5+.85)*tau/60-pi/2,(i===5?27.6:i*5+4.15)*tau/60-pi/2);c.stroke()}
 for(const [text,side] of [['SWISS',-1],['MADE',1]] as const){
  c.save();c.rotate(-side*.13)
  inscription(c,text,13.45,text==='SWISS'?1.65:1.45,.34,19)
  c.restore()
 }
  // The emblem and the name are applied metal: each casts a small shadow.
 for(const [dx,dy,colour] of [[.07,.09,'#000'],[0,0,'#dfe2e5']] as const){
  c.save();c.translate(dx,dy);c.fillStyle=c.strokeStyle=colour
  omega(c,0,-7.15,1.78);wordmark(c,0,-5.5,6.1)
  c.restore()
 }
 c.save();c.translate(0,-4.0);c.scale(1.07,1.07);c.translate(0,4.25);script(c,.14);c.restore()
 spaced(c,[['P',-3.3,-2.82],['R',-2.7,-2.2],['O',-2.12,-1.55],['F',-1.42,-1.02],['E',-.9,-.48],['S',-.38,.08],['S',.2,.68],['I',.8,.9],['O',1.02,1.6],['N',1.74,2.24],['A',2.34,2.9],['L',2.98,3.32]],-2.7,.5,.12)
 inscription(c,'CO-AXIAL',3.93,3.9,.46,17,.05)
 inscription(c,'MASTER CHRONOMETER',4.9,8.5,.46,17,0)
 const line=(text:string,x:number,w:number,h:number,y:number)=>inscription(c,text,y,w-.11,h-.11,23,x)
 line('600',-2.65,2,.68,5.9);line('m',-1.07,.75,.68,5.9)
 line('2',.6,.6,.68,5.9);line('000',1.85,1.85,.68,5.9);line('ft',3.25,.72,.68,5.9)
 c.lineWidth=.1;c.beginPath();c.moveTo(-.35,6.22);c.lineTo(0,5.58);c.stroke()
}

/** A tapered baton, its lume in a polished frame. `w0` is the inner width. */
function baton(q:T.Object3D,w0:number,w1:number,l:number){
 const outline=(d:number):Pair[]=>[[-w0/2+d,-l/2+d],[w0/2-d,-l/2+d],[w1/2-d,l/2-d],[-w1/2+d,l/2-d]]
 skeletonShape(q,outline(0),[outline(.27)],steelHand,.42)
 plate(q,outline(.24),lumeBlue,.02,.34)
}
function skeletonShape(q:T.Object3D,outline:Pair[],holes:Pair[][],m:T.Material,h:number){
 return skeleton(q,outline,holes,m,h)
}
/** Centre lines of the applied numerals, 2.5 high: broad solid polished figures with round corners. */
const DIGITS:Record<string,{w:number;lines:Pair[][]}>={
 '1':{w:.6,lines:[[[-.22,.99],[.1,.99],[.1,-.99]]]},
 '2':{w:1.95,lines:[corner([[-.74,.99],[.74,.99],[.74,0],[-.74,0],[-.74,-.99],[.76,-.99]],.42)]},
 '3':{w:1.95,lines:[corner([[-.74,.99],[.74,.99],[.74,-.99],[-.74,-.99]],.55),[[-.45,0],[.74,0]]]},
 '6':{w:1.95,lines:[corner([[.68,.99],[-.74,.99],[-.74,-.99],[.74,-.99],[.74,.03],[-.74,.03]],.45)]},
 '9':{w:1.95,lines:[corner([[-.68,-.99],[.74,-.99],[.74,.99],[-.74,.99],[-.74,-.03],[.74,-.03]],.45)]}
}
function numeral(q:T.Object3D,text:string){
 const gap=.45,total=[...text].reduce((n,d)=>n+DIGITS[d].w,0)+gap*(text.length-1)
 let x=-total/2
 for(const d of text){
  const {w,lines}=DIGITS[d],at=x+w/2
  for(const [k,line] of lines.entries()){
   const band:Pair[]=[...beside(line,.25),...beside(line,-.25).reverse()].map(([a,b]):Pair=>[a+at,b])
   plate(q,band,steelHand,0,.36+k*.004)
  }
  x+=w+gap
 }
}

let made:{dial:T.Material}|undefined
function dialAssembly(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z)
 made??={dial:sharedStd({map:dialCanvas(2048,FACE,paint),roughness:.55,metalness:.05,envMapIntensity:.35})}
 put(p,new T.CircleGeometry(FACE,160),made.dial)
 // Dark wall up to the crystal, and the polished ring above it.
 put(p,polar([[FACE-.03,0],[15.3,1.6]]),rehaut)
 put(p,polar([[15.3,1.6],[15.45,2.0],[16.15,2.55],[16.42,2.45]]),steel)
 for(const h of [1,2,4,5,7,8,10,11]){
  const q=groupAt(p,0,0,0,-h*pi/6)
  baton(groupAt(q,0,11.15),1.2,1.55,4.45)
 }
 for(const h of [0,3,6,9]){
  const q=groupAt(p,12.7*sin(h*pi/6),12.7*cos(h*pi/6))
  chamfered(q,steelHand,0,1.75,1.72,.42,.16)
  box(q,lumeBlue,0,0,.43,1.12,1.09,.1,.02)
 }
 numeral(groupAt(p,0,9.75),'12')
 numeral(groupAt(p,10,0),'3')
 numeral(groupAt(p,0,-9.95),'6')
 numeral(groupAt(p,-10,0),'9')
}

/** An arrow-headed hand: a slim tapered shaft with a triangle, lume down the middle and in the head. */
function arrow(hand:T.Object3D,{tail,hub,neck,half,head,tip}:{tail:number;hub:number;neck:number;half:number;head:number;tip:number},lume:T.Material){
 skeleton(hand,mirrored([[.5,-tail],[hub,0],[neck,head],[half,head-.05],[0,tip]]),[],steelHand)
 plate(hand,[[-neck*.45,head-.3],[-hub*.42,1.7],[hub*.42,1.7],[neck*.45,head-.3]],lume,.19)
 const t=(p:Pair):Pair=>[p[0]*.7,head+.3+(p[1]-head)*.72]
 plate(hand,([[-half,head],[half,head],[0,tip]] as Pair[]).map(t),lume,.19)
}
function hands(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z)
 arrow(handAt(p,'hour',.75,55.5*pi/180),{tail:2.2,hub:1.05,neck:.48,half:1.75,head:5.65,tip:8.9},lumeBlue)
 arrow(handAt(p,'minute',1.1,-45.7*pi/180),{tail:2.6,hub:.9,neck:.42,half:1.6,head:10.3,tip:13.15},MAT.lumeGreen)
 const seconds=handAt(p,'seconds',1.55,-222.7*pi/180)
 plate(seconds,mirrored([[.2,-3.7],[.13,0],[.07,13.35]]),steelHand,0,.1)
 plate(seconds,mirrored([[.14,7.4],[.6,8.7],[.55,9.2],[.09,11]]),steelHand,.02,.11)
 plate(seconds,mirrored([[.07,8],[.38,8.8],[.34,9.15],[.04,10.3]]),lumeBlue,.13,.02)
 coin(seconds,steelHand,.72,-.02,.16)
 coin(p,steelHand,.26,1.7,.2)
 coin(p,MAT.darkVoid,.1,1.9,.02)
}

// Figures of the bezel, 2.3 high and 3.1 wide. X runs clockwise, Y outward.
const PEN=.46
const stroke=(line:Pair[],at:number):Recess=>{
 const l=line.map(([x,y]):Pair=>[x+at,y])
 return plainRecess([...beside(l,PEN/2),...beside(l,-PEN/2).reverse()])
}
const box4=(w:number,h:number,r:number):Pair[]=>corner([[-w,0],[-w,h],[w,h],[w,-h],[-w,-h],[-w,0]],r).slice(0,-1)
const FIGURES:Record<string,(at:number)=>Recess>={
 '0':at=>{
  const ring=(w:number,h:number,r:number)=>box4(w,h,r).map(([x,y]):Pair=>[x+at,y])
  return {outline:ring(1.5,1.15,.6),islands:[ring(1.5-PEN,1.15-PEN,.3)]}
 },
 '2':at=>stroke(corner([[-1.25,.35],[-1.25,.92],[1.27,.92],[1.27,.03],[-1.25,-.08],[-1.25,-.92],[1.5,-.92]],.45),at),
 '3':at=>stroke(corner([[-1.5,.92],[1.27,.92],[1.27,.18],[.7,0],[1.27,-.18],[1.27,-.92],[-1.5,-.92]],.4),at),
 '4':at=>({outline:([[-1.5,-.27],[.35,1.15],[1.05,1.15],[1.05,-.27],[1.5,-.27],[1.5,-.7],[1.05,-.7],[1.05,-1.15],[.55,-1.15],[.55,-.7],[-1.5,-.7]] as Pair[]).map(([x,y]):Pair=>[x+at,y]),islands:[([[-.7,-.27],[.55,.66],[.55,-.27]] as Pair[]).map(([x,y]):Pair=>[x+at,y])]}),
 '5':at=>stroke(corner([[1.35,.92],[-1.25,.92],[-1.25,.06],[1.27,.06],[1.27,-.92],[-1.5,-.92]],.4),at)
}

// The bezel: a knurl of 60 broad teeth above a smooth band round a ceramic insert.
const TEETH=60,R=21,ROOT=20.4
const tooth=(u:number)=>{
 const q=(u*TEETH)%1,edge=(a:number)=>min(1,max(0,a/.12))
 return lerp(ROOT,R,min(edge(q-.08),edge(.8-q)))
}
function ring(root:T.Object3D,from:(u:number)=>[number,number],to:(u:number)=>[number,number],m:T.Material){
 put(root,grid(TEETH*16,2,(u,v)=>{
  const [r0,z0]=from(u),[r1,z1]=to(u),r=lerp(r0,r1,v),t=u*tau
  return [r*sin(t),r*cos(t),lerp(z0,z1,v)]
 }),m)
}
function bezel(root:T.Object3D){
 ring(root,u=>[tooth(u),11.9],u=>[tooth(u),10.75],steel)
 ring(root,()=>[19.95,12.55],u=>[tooth(u),11.9],satin)
 ring(root,u=>[tooth(u),10.75],()=>[R,10.7],steel)
 put(root,polar([[R,10.7],[R,10],[19.9,9.65]]),steel)
 put(root,polar([[ROOT-.3,9.65],[ROOT-.3,9.4],[19.5,9.35],[19.5,9.1]]),MAT.darkVoid)
 put(root,polar([[19.9,12.58],[19.98,12.62],[20.05,12.5]]),steel)

 // Black ceramic with a scale of white enamel.
 const recesses:Recess[]=[]
 const mark=(minute:number,radius:number,...marks:Recess[])=>recesses.push(...marks.map(m=>around(m,radius,minute*tau/60)))
 const strip=(half:number,from:number,to:number)=>plainRecess([[-half,from],[half,from],[half,to],[-half,to]])
 for(let i=1;i<60;i++){
  // Ten is a long bar; the other tens are figures, with no dot beside them.
  if(i%10===0&&i>10)mark(i,18.75,FIGURES[String(i/10)](-1.72),FIGURES['0'](1.72))
  if(i%10===0&&i>10)mark(i,17.15,strip(.18,-.22,.22))
  if(i%10===0&&i>10)continue
  if(i%5===0)mark(i,18.25,strip(.2,-1.45,1.3))
  else if(i<15)mark(i,18.25,strip(.18,-1.2,-.3))
  else mark(i,17.2,strip(.18,-.18,.18))
 }
 const triangle=(top:number,x:number,foot:number):Pair[]=>[[-x,top],[x,top],[0,foot]]
 recesses.push(around({outline:triangle(1.4,2.15,-1.6),islands:[triangle(1.12,1.7,-1.14)]},18.25,0,true))
 engravedInsert(root,[[16.45,12.9],[19.95,12.56]],recesses,polishedCeramic(0x040405),enamel,{depth:.015,draft:.006})
 const pip=groupAt(root,0,18.75,12.66)
 coin(pip,steel,.78,-.1,.3)
 wire(pip,steel,.68,.11,.2)
 coin(pip,MAT.lumeGreen,.58,.18,.07)
}

/** A flat sapphire with a bevelled edge, standing above the bezel. */
function sapphire(root:T.Object3D){
 put(root,grid(256,12,(u,v)=>{
  const r=15.4*v,t=u*tau
  return [r*sin(t),r*cos(t),TOP-.5*v**16]
 }),MAT.crystal).renderOrder=1
 put(root,polar([[15.4,13.29],[15.45,12.9]]),MAT.crystal).renderOrder=1
}

/** Half width of the case at each Y, on the side away from the crown. */
const side=traced([[-3,20.95],[0,20.95],[4.7,20.6],[8,19.95],[13.3,17.35],[18,15.15],[23.6,12.9]])
const guard=traced([[0,22.3],[3.5,22.3],[4.5,22.05],[7,20.75],[9.5,19.3],[12,18.05],[14,17]])
const LENGTH=23.6
export const lugTop=(y:number)=>traced([[-3,9.1],[0,9.1],[10,9.05],[16,8.4],[19,7.55],[23.6,5.35]])(y)

function housing(root:T.Object3D){
 // Top deck, flank and floor of the round part.
 put(root,polar([[19.5,9.1],[20.7,9.1],[20.9,8.9],[20.9,2.4],[20.5,1.9],[17.6,1.9]]),satin)
 buildLugs(root,{
  inner:10.55,length:LENGTH,clip:20.3,edge:side,top:lugTop,bottom:y=>1.9+.4*(y/LENGTH)**2,
  guard:{shoulder:3.6,width:y=>y>14?0:max(0,guard(y)-side(y))},
  fall:.1,belly:.05,bevel:.3,face:satin,flank:satin,edgeFinish:steel,tip:.35,rake:1.1,
  lyre:{from:y=>side(y)-2.25,slope:.45,finish:steel}
 })
 // Screwed crown between short shoulders.
 const stem=groupAt(root,0,0,5.7),crown=groupAt(stem,21.9)
 crown.rotation.y=pi/2
 put(crown,polar([[.01,-.8],[2.5,-.8],[2.5,.5],[2.95,.75]]),steel)
 put(crown,polar([[2.9,.75],[3.3,1],[3.3,2.6],[2.95,2.9]]),steel)
 for(let i=0;i<10;i++){
  const ridge=groupAt(crown,0,0,0,i*tau/10)
  box(ridge,steel,0,3.37,1.8,1.45,.5,1.75,.14)
 }
 put(crown,polar([[2.75,2.85],[2.6,3.05],[2.15,3.1],[2,2.98]]),steel)
 put(crown,polar([[2,2.98],[0,3.0]]),satin)
 marks??=engraving(3,3,c=>{c.fillStyle='#55575b';omega(c,.07,.09,2.3);c.fillStyle='#f2f3f4';omega(c,0,0,2.3)})
 put(crown,new T.PlaneGeometry(3,3),marks,0,0,3.04).castShadow=false
}
let marks:T.Material|undefined

const backPrint=()=>engraving(36,36,c=>{
 c.fillStyle=c.strokeStyle='#38393b'
 const arc=(text:string,below:boolean,step:number,size:number)=>{
  c.font=`600 ${size}px "Eurostile Extended","Microgramma",Verdana,sans-serif`
  c.textAlign='center';c.textBaseline='middle'
  for(const [i,ch] of [...text].entries()){
   c.save();c.rotate((i-(text.length-1)/2)*step*(below?-1:1));c.fillText(ch,0,below?14.4:-14.4);c.restore()
  }
 }
 arc('PLANET OCEAN',false,.118,1.85);arc('600m / 2000ft',true,.085,1.4)
 c.lineWidth=.09
 // The thin circle stops short of both texts. Angles start at 3 o'clock.
 for(const [a,b] of [[-pi/2+.95,pi/2-.85],[pi/2+.85,3*pi/2-.95]] as const){c.beginPath();c.arc(0,0,14.4,a,b);c.stroke()}
 c.save();c.translate(0,-9.3);c.scale(1.35,1.35);c.translate(0,4.25);script(c,.12);c.restore()
 c.save();c.fill(new Path2D(HORSE),'evenodd')
 c.lineWidth=.17;c.lineJoin=c.lineCap='round';c.stroke(new Path2D(HORSE_LINES))
 c.restore()
 omega(c,0,10.3,2.2)
})
let print:T.Material|undefined
function back(root:T.Object3D){
 print??=backPrint()
 // Screwed titanium back with sixteen lobes to grip.
 const lobe=(u:number)=>17.75-.8*Math.abs(sin(u*pi*16))
 put(root,grid(640,2,(u,v)=>{const r=lobe(u),t=u*tau;return [r*sin(t),r*cos(t),lerp(1.9,.55,v)]}),steel)
 put(root,grid(640,3,(u,v)=>{const r=lerp(lobe(u),16.75,v),t=u*tau;return [r*sin(t),r*cos(t),lerp(.55,.05,v)]}),steel)
 put(root,polar([[18,1.9],[16.6,1.85]]),satin)
 put(root,polar([[17,1.85],[16.8,.55]]),satin)
 put(root,polar([[16.75,.05],[16.6,0],[0,0]]),MAT.steelSatin)
 const face=new T.CircleGeometry(16.6,128).rotateY(pi),{position,uv}=face.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,.5-position.getX(i)/36,.5+position.getY(i)/36)
 put(root,face,print,0,0,-.012).castShadow=false
}

export function planetOceanModel(a:number,b:number){
 const root=new T.Group()
 housing(root)
 back(root)
 bezel(root)
 dialAssembly(root)
 hands(root)
 sapphire(root)
 fitBand(root,a,b,(band,a,b)=>planetOcean(band,a,b,{top:y=>lugTop(y)-.15,startY:23.3,startZ:3.55,width:21,claspWidth:18,from:14}))
 return root
}

export const models:Models={
 'omega-planet-ocean':planetOceanModel
}
