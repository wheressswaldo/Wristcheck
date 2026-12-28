import * as T from 'three'
import {calendarTex,figures} from '../calendar.ts'
import {traced} from '../case.ts'
import {engraving} from '../clasp.ts'
import {malteseFrame} from '../deployant.ts'
import {spaced} from '../dial-print.ts'
import {pathRecess} from '../engraving.ts'
import {coin,facing,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {metal} from '../metal.ts'
import {MAT,canvasTex,needsPaint,sharedStd} from '../materials.ts'
import {layPattern,preparePattern} from '../patterns.ts'
import {buildStrap} from '../strap.ts'
import {sunray} from '../sunray.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models,Prepare} from '../index.ts'

const {sin,cos,PI:pi,min,max,hypot,sqrt}=Math
const {lerp,smoothstep}=T.MathUtils
const {steel}=MAT

// Vacheron Constantin Fiftysix Self-Winding 4600E/000A-B487. The plan of the case and the dial are measured
// on straight photos, in millimetres. Heights are read from photos of both sides.

const DIAL_Z=6.35,DIAL=15.62
const RAIL_END=23.8,CROWN_Z=3.5

/* ---------- Case ---------- */

/** The seam between the middle of the case and the two rails that carry the lugs. */
const SEAM=18.95,KINK:Pair=[13.1,13.65],CORNER:Pair=[10.05,18.1]
const seam=(y:number)=>y<KINK[1]?sqrt(SEAM*SEAM-y*y):y<CORNER[1]?lerp(KINK[0],CORNER[0],(y-KINK[1])/(CORNER[1]-KINK[1])):CORNER[0]
const outer=traced([[0,20],[4.77,19.42],[8.8,18.02],[12.84,16.12],[16.9,14.16],[20.9,12.22],[RAIL_END,11.35]])
/** The edge between the top of a rail and its flank. */
const crease=traced([[0,19.6],[4.77,18.97],[10,16.78],[14,14.62],[18,12.98],[20.9,12.02],[RAIL_END,11.2]])
/** The top of a rail rises from that edge to the seam: steep beside the bezel, flatter towards the end of a lug. */
const rise=traced([[0,1.95],[6,2.15],[10,1.95],[13.65,1.1],[18,.6],[22,.5],[RAIL_END,.1]])
const creaseZ=traced([[0,4.55],[8,4.42],[13,4.15],[17,3.7],[20.3,2.8],[22.2,1.5],[RAIL_END,0]])
const topZ=(y:number)=>creaseZ(y)+rise(y)*max(0,crease(y)-seam(y))
/** From the side a lug thins to a neck and ends in a round foot. */
const underZ=traced([[0,1.2],[10,1.1],[15,.75],[19,.05],[20.3,-.55],[21.8,-1.15],[23.1,-.7],[RAIL_END,-.05]])
/** On the crown side the rail runs on in a straight line to the crown. */
const GUARD=20.65
const swell=(y:number)=>y<13?max(0,lerp(GUARD,18,max(0,y-3)/5.8)-outer(y))*(1-smoothstep(y,6,13)):0
/** The crown sits in a conical seat. */
const seat=(x:number,y:number,z:number)=>min(x,19.3+max(0,hypot(y,z-CROWN_Z)-2.1)*1.45)

function buildRail(root:T.Object3D,sx:number,sy:number){
 const guard=(y:number)=>sx>0?swell(y):0
 const rows=[...Array.from({length:35},(_,i)=>i*.1),...Array.from({length:68},(_,i)=>3.5+i*.15),KINK[1],...Array.from({length:29},(_,i)=>13.8+i*.15),
  CORNER[1],...Array.from({length:39},(_,i)=>18.2+(RAIL_END-18.2)*(i+1)/39)]
 // The end of a lug is cut at a slant, longer on the inside.
 const sheet=(columns:number,at:(u:number,y:number)=>Point,out:Point,material=steel as T.Material,ys=rows)=>put(root,facing(grid(columns,ys.length-1,(u,v)=>{
  const y=ys[Math.round(v*(ys.length-1))],[x,,z]=at(u,y)
  const share=max(0,x-CORNER[0])/1.5,back=.7*min(1,share)*smoothstep(y,18.4,20.6)
  return [sx*(sx>0?seat(x,y,z):x),sy*(y-back),z]
 }),[sx*out[0],sy*out[1],out[2]]),material)
 const edge=(y:number)=>max(seam(y)+.05,crease(y)+guard(y)),side=(y:number)=>outer(y)+guard(y)
 // Lowest line of the flank, just inside its widest point.
 const foot=(y:number)=>lerp(edge(y),side(y),sin(min(1,(creaseZ(y)-underZ(y))/2.5)*pi/2))-.16
 sheet(10,(u,y)=>[lerp(seam(y),edge(y),u),y,lerp(topZ(y),creaseZ(y),u)],[1,0,1])
 sheet(16,(u,y)=>{
  // The curve depends on the depth below the edge alone, so the swelling at the foot leaves no fold.
  const full=creaseZ(y)-underZ(y),deep=u*full,roll=max(0,1-(1-u)*full/.4)
  return [lerp(edge(y),side(y),sin(min(1,deep/2.5)*pi/2))-.16*(1-cos(roll*pi/2)),y,creaseZ(y)-deep]
 },[1,0,0])
 const inside=(y:number)=>y<CORNER[1]?sqrt(max(0,17.4**2-y*y)):CORNER[0]
 sheet(6,(u,y)=>[lerp(foot(y),min(foot(y),max(inside(y),y<CORNER[1]?0:CORNER[0])),u),y,underZ(y)],[0,0,-1])
 // Beside the middle of the case the inner wall is a dark seam. Past it, the wall faces the strap.
 sheet(1,(u,y)=>[seam(y),y,topZ(y)-u],[-1,0,0],MAT.darkVoid,rows.filter(y=>y<=CORNER[1]))
 sheet(4,(u,y)=>[seam(y),y,lerp(topZ(y),underZ(y),u)],[-1,0,0],steel,rows.filter(y=>y>=CORNER[1]))
}

/** The middle of the case shows as four corners under the round bezel and as its straight ends between the lugs. */
function buildMiddle(root:T.Object3D){
 const R=SEAM-.12,END=17.85
 const quarter:Pair[]=[]
 for(let x=0;x<CORNER[0]-.1;x+=.5)quarter.push([x,END])
 quarter.push([CORNER[0]-.06,END])
 const [kx,ky]=[KINK[0]-.08,KINK[1]-.08]
 for(let i=1;i<=10;i++)quarter.push([lerp(CORNER[0]-.06,kx,i/10),lerp(END,ky,i/10)])
 const from=Math.atan2(kx,ky)
 for(let i=1;i<=40;i++){const t=lerp(from,pi/2,i/40);quarter.push([R*sin(t),R*cos(t)])}
 const INNER=18.5,high=(x:number,y:number)=>6.84-.75*max(0,hypot(x,y)-INNER)
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const n=quarter.length-1,at=(u:number)=>quarter[Math.round(u*n)]
  put(root,facing(grid(n,6,(u,v)=>{
   const [x,y]=at(u),r=hypot(x,y),k=lerp(min(r-.5,INNER)/r,1,v)
   return [sx*x*k,sy*y*k,high(x*k,y*k)]
  }),[0,0,1]),steel)
  put(root,facing(grid(n,2,(u,v)=>{const [x,y]=at(u);return [sx*x,sy*y,lerp(high(x,y),1.15,v)]}),[sx,sy,0]),steel)
 }
}

const bezelRing=():Pair[]=>[[18.86,6.4],[18.86,6.98],[18.9,7.06],[18.86,7.2],[18.7,7.36],[18.4,7.58],[18,7.84],[17.7,8.02],[17.5,8.12],[17.38,8.15],[17.3,8.1],[17.27,7.98],[17.27,7.6]]

/** The Maltese cross of the maker, in a circle of radius 1. */
const maltese=():Pair[]=>[0,1,2,3].flatMap(k=>([[-.13,.17],[-.44,1],[0,.86],[.44,1],[.13,.17]] as Pair[]).map(([x,y]):Pair=>{
 const c=cos(k*pi/2),s=sin(k*pi/2)
 return [x*c+y*s,y*c-x*s]
}))
const cross=(parent:T.Object3D,radius:number,height:number,bevel=.05)=>
 slab(parent,maltese().map(([x,y]):Pair=>[x*(radius-bevel),y*(radius-bevel)]),steel,0,height,bevel)

function buildCrown(root:T.Object3D){
 const crown=groupAt(root,19.35,0,CROWN_Z)
 crown.rotation.y=pi/2
 put(crown,polar([[.01,-.2],[2,-.2],[2,.12]]),steel)
 // Round ribs with narrow dark slots between them. They run out before the smooth ring.
 const ribs=46,per=[0,.06,.12,.3,.5,.7,.88,.94],cut=[1,.9,.12,.03,0,.03,.12,.9]
 const rows:Point[]=[[1.98,-.02,.02],[2.17,.05,.06],[2.42,.42,.14],[2.68,.82,.17],[2.88,1.16,.18],[2.95,1.4,.18],[2.95,1.72,.18],[2.86,1.92,.13],[2.7,2.06,.03],[2.5,2.1,0]]
 put(crown,facing(grid(ribs*per.length,rows.length-1,(u,v)=>{
  const i=Math.round(u*ribs*per.length),k=i%per.length,t=(Math.floor(i/per.length)+per[k])/ribs*tau,[r,z,depth]=rows[Math.round(v*(rows.length-1))]
  return [sin(t)*(r-depth*cut[k]),cos(t)*(r-depth*cut[k]),z]
 }),[0,0,1]),steel)
 put(crown,polar([[2.5,2.08],[2.5,2.5],[2.44,2.6],[2.32,2.64],[2.28,2.6],[2.24,2.68],[2.14,2.74],[.01,2.78]]),steel)
 const mark=groupAt(crown,0,0,2.73,pi/2)
 cross(mark,1.85,.16,.06)
}

/* ---------- Back ---------- */

const backText=()=>engraving(39,39,c=>{
 c.fillStyle='rgba(38,38,40,.8)';c.font='600 1.62px "Arial Narrow",Arial,sans-serif';c.textAlign='center';c.textBaseline='middle'
 // Words follow the ring with their tops outward. Angles run clockwise from 12 o'clock, seen from behind.
 const arc=(text:string,middle:number,size:number,step:number)=>{
  c.save();c.font=`600 ${size}px "Arial Narrow",Arial,sans-serif`
  for(const [i,ch] of [...text].entries()){c.save();c.rotate(middle+(i-(text.length-1)/2)*step);c.fillText(ch,0,-17.05);c.restore()}
  c.restore()
 }
 arc('VACHERON',2.9,1.5,.072);arc('CONSTANTIN',3.86,1.5,.068);arc('SWISS MADE',0,1.25,.055);arc('4600E',-1.02,1.1,.05)
 c.save();c.rotate(3.36);c.translate(0,-17.05);c.scale(.62,-.62);c.beginPath()
 for(const [i,[x,y]] of maltese().entries())i?c.lineTo(x,y):c.moveTo(x,y)
 c.closePath();c.fill();c.restore()
 // The edge around the sapphire has twelve sides.
 c.strokeStyle='rgba(90,90,94,.55)';c.lineWidth=.12;c.beginPath()
 for(let i=0;i<=12;i++)c.lineTo(15.3*sin(i*pi/6),15.3*cos(i*pi/6))
 c.stroke()
},0xdddddd)

const GLASS=13.75
const calibre=()=>sharedStd({metalness:.5,roughness:.36,envMapIntensity:.9,map:canvasTex(1536,1536,c=>{
 const disc=(x:number,y:number,r:number,fill:string,line='')=>{
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill()
  if(line){c.strokeStyle=line;c.stroke()}
 }
 // Drawn with the crown at the bottom, as the engraving reads.
 c.translate(768,768);c.scale(768/GLASS,768/GLASS);c.rotate(pi/2)
 c.fillStyle='#8f9092';c.fillRect(-14,-14,28,28)
 c.save();c.beginPath();c.arc(0,0,12.9,0,tau);c.clip()
 for(let y=-14;y<14;y+=1.9){
  const g=c.createLinearGradient(0,y,0,y+1.9)
  g.addColorStop(0,'#b3b3b4');g.addColorStop(.6,'#dcdcdb');g.addColorStop(1,'#bcbcbd')
  c.fillStyle=g;c.fillRect(-14,y,28,1.92)
 }
 c.lineWidth=.16;c.strokeStyle='#5d5e61'
 for(const path of ['M-13 -4C-8 -4 -5 -8 -4 -13','M-1 -13C0 -10 3 -8 8 -10','M-3 -9C-3 -4 -6 -3 -7 1','M5 -1C6 3 9 5 13 4','M1 -8C3 -4 5 -3 6 1'])c.stroke(new Path2D(path))
 c.restore()
 // Barrel edge, train and balance.
 c.lineWidth=.14
 disc(-10.6,-6,3.2,'#8a8b8e','#55565a');disc(-10.6,-6,2.6,'#a9aaac','#6b6c70')
 disc(1.4,-4.6,2,'#caa050','#7c5a22');disc(1.4,-4.6,1.5,'#b8b9ba','#7c5a22')
 disc(5.7,-5.6,4,'rgba(66,66,70,.55)');c.lineWidth=.4
 disc(5.7,-5.6,3.9,'rgba(0,0,0,0)','#cf9f4b');c.lineWidth=.14
 c.save();c.translate(5.7,-5.6);c.rotate(.6);c.fillStyle='#cf9f4b';c.fillRect(-3.8,-.22,7.6,.44);c.restore()
 for(const [x,y,r] of [[-6.8,-3.9,.62],[-3.4,-3.9,.62],[5.3,-5.2,.7],[-6,2.4,.55]] as const){disc(x,y,r,'#d9b566');disc(x,y,r*.74,'#9c1f5c');disc(x-.15,y-.15,r*.25,'#e08cb4')}
 for(const [x,y] of [[-9.4,-9],[-5.7,-9.7],[-1.6,-10.3],[3.6,-10.8],[8.9,-9.3],[11,-2.4],[11.4,-6.8],[7,-.4],[-3,-8.2]] as const){
  disc(x,y,.72,'#e6e6e5','#5b5c60');c.save();c.translate(x,y);c.rotate(x*2);c.fillStyle='#4a4b4e';c.fillRect(-.6,-.09,1.2,.18);c.restore()
 }
 c.fillStyle='#b58a3c';c.textAlign='center';c.font='600 .8px sans-serif'
 c.save();c.translate(-6.4,-6.4);c.rotate(-.9);c.fillText('SWISS',0,0);c.restore()
 // Pink gold rotor: a hub, two arms, a heavy rim and an open Maltese cross.
 const gold=c.createLinearGradient(-12,2,12,9)
 gold.addColorStop(0,'#c98f4c');gold.addColorStop(.35,'#f0c68c');gold.addColorStop(.65,'#dca766');gold.addColorStop(1,'#c08442')
 c.save();c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=16;c.fillStyle=gold;c.strokeStyle='#fbe0b4';c.lineWidth=.12
 const rim=new Path2D();rim.arc(0,0,12.7,.14,pi+.14);rim.arc(0,0,9.3,pi+.1,.18,true);rim.closePath()
 const arms=new Path2D()
 for(const side of [-1,1]){arms.moveTo(side*3,1.1);arms.lineTo(side*9.6,2.4);arms.lineTo(side*9.6,3.7);arms.lineTo(side*3.3,1.9);arms.closePath()}
 const hub=new Path2D();hub.arc(0,0,4,0,tau);hub.arc(0,0,2.9,0,tau,true)
 for(const part of [arms,rim,hub]){c.fill(part);c.stroke(part)}
 c.save();c.translate(-.2,6.9);c.strokeStyle='#e3ae6b';c.lineWidth=.42;c.lineJoin='miter';c.beginPath()
 for(const [i,[x,y]] of maltese().entries())i?c.lineTo(x*3.5,y*3.5):c.moveTo(x*3.5,y*3.5)
 c.closePath();c.stroke();c.restore();c.restore()
 c.fillStyle='#a8712f';c.font='600 1.05px serif'
 const arc=(text:string,middle:number)=>{for(const [i,ch] of [...text].entries()){c.save();c.rotate(middle-(i-(text.length-1)/2)*.082);c.fillText(ch,0,11.4);c.restore()}}
 arc('VACHERON',.62);arc('CONSTANTIN',-.5)
 disc(0,0,2.75,'#c9cacb','#55565a')
 for(let i=0;i<3;i++)disc(1.15*sin(i*tau/3+.5),1.15*cos(i*tau/3+.5),.55,'#eeeeed','#4a4b4e')
 disc(0,0,.4,'#6b6c70')
})})
let backCache:{text:T.Material;calibre:T.Material}|undefined
function buildBack(root:T.Object3D){
 backCache??={text:backText(),calibre:calibre()}
 put(root,polar([[17.8,1.18],[17.7,.55],[17.45,.3],[15.6,.06],[15.35,0],[14.3,0],[GLASS+.05,.08],[GLASS,.4]]),steel)
 put(root,new T.CircleGeometry(GLASS,96).rotateY(pi),backCache.calibre,0,0,.3)
 // The words lie on the sloping ring.
 const text=new T.RingGeometry(15,17.4,128,6).rotateY(pi),{position,uv}=text.attributes
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),r=hypot(x,y)
  position.setZ(i,(r<15.6?.05:lerp(.06,.3,(r-15.6)/1.85))-.03)
  uv.setXY(i,.5-x/39,.5+y/39)
 }
 text.computeVertexNormals()
 put(root,text,backCache.text)
}

/* ---------- Dial ---------- */

/** Edges of the letters, measured in the photo. */
const NAME=[['V',-5.51,-4.97],['A',-4.99,-4.37],['C',-4.37,-3.79],['H',-3.71,-3.15],['E',-3.08,-2.55],['R',-2.52,-1.95],['O',-1.91,-1.27],['N',-1.22,-.63],
 ['C',-.31,.28],['O',.33,.99],['N',1.05,1.61],['S',1.69,2.24],['T',2.26,2.82],['A',2.75,3.35],['N',3.45,4],['T',4.06,4.6],['I',4.66,4.86],['N',4.96,5.53]] as [string,number,number][]
const CITY=[['G',-1.51,-1.05],['E',-.95,-.55],['N',-.47,.02],['E',.11,.5],['V',.56,1.02],['E',1.1,1.51]] as [string,number,number][]
const TRACK=14.73

function printDial(c:CanvasRenderingContext2D){
 const ring=(r0:number,r1:number,a:number,b:number)=>{c.beginPath();c.arc(0,0,r1,a-pi/2,b-pi/2);c.arc(0,0,r0,b-pi/2,a-pi/2,true);c.closePath();c.fill()}
 // Hour ring of white blocks, five to the hour, with a grey bar between the hours.
 const step=pi/30
 for(let i=0;i<60;i++){
  const a=i*step,left=i%5===0?.021:.0032,right=(i+1)%5===0?.021:.0032
  let from=a+left,to=a+step-right
  // The date window cuts it.
  const cut=Math.asin(1.27/10.15)
  if(to>pi/2-cut&&from<pi/2+cut){if(from<pi/2-cut)to=pi/2-cut;else if(to>pi/2+cut)from=pi/2+cut;else continue}
  ring(9.92,10.42,from,to)
  if(i%5===0&&i!==15){c.globalAlpha=.24;ring(9.92,10.42,a-.017,a+.017);c.globalAlpha=1}
 }
 // Minute track over fine turned lines.
 c.strokeStyle='#fff';c.globalAlpha=.1;c.lineWidth=.025
 for(let r=TRACK+.13;r<15.55;r+=.085){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 c.globalAlpha=1;c.lineWidth=.1
 c.beginPath();c.arc(0,0,TRACK,0,tau);c.stroke()
 for(let i=0;i<60;i++){
  if(i===29||i===31)continue
  c.save();c.rotate(i*step)
  if(i%5)c.fillRect(-.06,-15.62,.12,.9)
  else c.fillRect(-.21,-15.36,.42,.64)
  c.restore()
 }
 spaced(c,NAME,-5.8,.84,.165)
 spaced(c,CITY,-4.6,.69,.13)
 const small=(letters:[string,number,number][],angle:number)=>{c.save();c.rotate(angle);spaced(c,letters,15.14,.49,.075);c.restore()}
 small([['S',-.66,-.42],['W',-.4,.02],['I',.05,.13],['S',.16,.4],['S',.43,.67]],1.36/15.14)
 small([['M',-.64,-.26],['A',-.24,.1],['D',.13,.4],['E',.44,.66]],-1.34/15.14)
}

let dialMat:T.Material|undefined
const dialFace=()=>dialMat??=sunray(canvasTex(3072,3072,c=>{
 c.translate(1536,1536);c.scale(1536/DIAL,1536/DIAL)
 c.fillStyle=c.strokeStyle='#fff'
 printDial(c)
}),{shade:new T.Color(0x0b2c55),highlight:new T.Color(0x2c639e),lettering:new T.Color(0xf4f7fb)},10.45/DIAL)

/** Outlines traced from the photo with the pinion at 0,0. The six and the eight keep an even pen. */
const TWO='M-.63 -13.18C-.4 -13.6 0 -13.85 .45 -13.85C1.1 -13.85 1.58 -13.45 1.58 -12.9C1.58 -12.3 1.1 -12.1 .75 -11.93C.3 -11.74 0 -11.65 -.02 -11.5C-.02 -11.4 .1 -11.4 .2 -11.4L1.6 -11.4L1.6 -11L-.7 -11C-.7 -11.5 -.45 -11.8 0 -12.03C.5 -12.28 1.2 -12.42 1.22 -12.9C1.22 -13.22 .95 -13.45 .5 -13.45C.1 -13.45 -.15 -13.25 -.34 -12.92Z'
const ONE='M-1.42 -13.8L-1 -13.8L-1 -11L-1.42 -11Z'
const FOUR='M10.1 4.57L11.45 4.57L11.45 6.45L12.03 6.45L12.03 6.93L11.45 6.93L11.45 7.52L11 7.52L11 6.93L8.96 6.93ZM10.32 5.05L9.68 6.45L11 6.45L11 5.05Z'
const SIX='M.93 11.08C.7 11.02 .5 11 .35 11C-.7 11 -1.32 11.7 -1.32 12.5C-1.32 13.4 -.65 13.9 .1 13.9C.85 13.9 1.35 13.4 1.35 12.85C1.35 12.3 .9 11.98 .4 11.98C.05 11.98 -.25 12.1 -.44 12.35L-.23 12.63C0 12.42 .2 12.35 .42 12.35C.75 12.35 .98 12.6 .98 12.9C.98 13.25 .6 13.47 .1 13.47C-.5 13.47 -.95 13.1 -.95 12.5C-.95 11.85 -.4 11.4 .4 11.4C.55 11.4 .7 11.43 .83 11.47Z'
const EIGHT='M-10.65 4.65C-10 4.65 -9.43 4.85 -9.43 5.45C-9.43 5.7 -9.5 5.9 -9.58 6.03C-9.3 6.2 -9.15 6.45 -9.15 6.75C-9.15 7.4 -9.8 7.67 -10.6 7.67C-11.5 7.67 -12.1 7.35 -12.1 6.75C-12.1 6.45 -11.95 6.2 -11.65 6.03C-11.78 5.9 -11.85 5.7 -11.85 5.45C-11.85 4.85 -11.3 4.65 -10.65 4.65Z'+
 'M-10.65 5.1C-11.2 5.1 -11.5 5.2 -11.5 5.5C-11.5 5.65 -11.42 5.8 -11.3 5.9C-11.1 5.83 -10.9 5.79 -10.65 5.79C-10.4 5.79 -10.2 5.83 -9.93 5.92C-9.83 5.8 -9.77 5.65 -9.77 5.5C-9.77 5.2 -10.1 5.1 -10.65 5.1Z'+
 'M-10.65 6.25C-11.35 6.25 -11.76 6.4 -11.76 6.72C-11.76 7.1 -11.35 7.27 -10.65 7.27C-9.95 7.27 -9.52 7.1 -9.52 6.72C-9.52 6.4 -9.95 6.25 -10.65 6.25Z'
const ZERO='M-10.24 -4.69C-9.56 -4.69 -9.07 -5.3 -9.07 -6.08C-9.07 -6.86 -9.56 -7.46 -10.24 -7.46C-10.92 -7.46 -11.41 -6.86 -11.41 -6.08C-11.41 -5.3 -10.92 -4.69 -10.24 -4.69Z'+
 'M-10.24 -5.06C-10.71 -5.06 -11.07 -5.5 -11.07 -6.08C-11.07 -6.66 -10.71 -7.1 -10.24 -7.1C-9.77 -7.1 -9.41 -6.66 -9.41 -6.08C-9.41 -5.5 -9.77 -5.06 -10.24 -5.06Z'

/** A polished numeral with a flat top and a fine bright bevel. */
function numeral(parent:T.Object3D,path:string,x=0,y=0){
 for(const {outline,islands} of pathRecess(path,1)){
  const at=(points:Pair[])=>points.map(p=>new T.Vector2(...p)),shape=new T.Shape(at(outline))
  shape.holes=islands.map(points=>new T.Path(at(points)))
  put(parent,new T.ExtrudeGeometry(shape,{depth:.26,bevelThickness:.07,bevelSize:.05,bevelOffset:-.05,bevelSegments:3}),steel,x,y,.01)
 }
}
const box=(w:number,a:number,b:number,r=.02)=>{
 const s=new T.Shape(),h=w/2
 s.moveTo(-h+r,a);s.lineTo(h-r,a);s.quadraticCurveTo(h,a,h,a+r);s.lineTo(h,b-r);s.quadraticCurveTo(h,b,h-r,b)
 s.lineTo(-h+r,b);s.quadraticCurveTo(-h,b,-h,b-r);s.lineTo(-h,a+r);s.quadraticCurveTo(-h,a,-h+r,a)
 return s
}
const BEVEL=.055
/** A shape in polished steel with a slot of lume. `inset` says that the outline is that of the flat top. */
function lumed(parent:T.Object3D,shape:T.Shape,height:number,[w,a,b]:Point,round:number,inset=false){
 const bevel=BEVEL,grow=inset?bevel:0
 shape.holes.push(new T.Path(box(w+2*grow,a-grow,b+grow,round+grow).getPoints(6)))
 put(parent,new T.ExtrudeGeometry(shape,{depth:height-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelOffset:inset?0:-bevel,bevelSegments:2}),steel,0,0,bevel)
 put(parent,new T.ExtrudeGeometry(box(w+.02,a-.01,b+.01,round),{depth:height*.8,bevelEnabled:false}),MAT.lumeBlue)
}
const outline=(points:Pair[])=>new T.Shape([...points,...points.filter(([x])=>x>0).reverse().map(([x,y]):Pair=>[-x,y])].map(p=>new T.Vector2(...p)))

const dateDisc=sharedStd({roughness:.6,envMapIntensity:.4,map:calendarTex(560,410,{date:9},(c,roll)=>{
 c.fillStyle='#164277';c.fillRect(0,0,560,410)
 c.translate(280,205);c.scale(200,200)
 c.strokeStyle='#f2f5f9';c.lineWidth=.19;c.lineCap='butt';c.lineJoin='round'
 roll('date',[-1.4,-1.025,2.8,2.05],(value,posed)=>posed?c.stroke(new Path2D('M-.52 .62C-.4 .66 -.3 .66 -.1 .65C.3 .62 .52 .32 .52 .02C.52 -.32 .25 -.48 -.05 -.48C-.35 -.48 -.52 -.32 -.52 -.12C-.52 .1 -.35 .23 -.12 .23C.02 .23 .1 .18 .18 .06')):figures(c,value,{x:0,y:.085,height:1.33,pen:.19,one:1.2,two:2.05}))
})})
const windowFrame=sharedStd({color:0x24508a,metalness:.45,roughness:.3,envMapIntensity:.9,flatShading:true})

/** Round boss of a hand with a bevelled rim. */
const hub=(hand:T.Object3D,r:number,z:number,h:number,bevel=.08)=>put(hand,polar([[r,z],[r,z+h-bevel],[r-bevel,z+h],[.001,z+h]],0,0,96),steel)

function buildDial(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z)
 put(p,new T.CircleGeometry(DIAL,192),dialFace()).castShadow=false
 for(const [path,x,y] of [[ONE,0,0],[TWO,0,0],[TWO,10.27,-6.18],[FOUR,0,0],[SIX,0,0],[EIGHT,0,0],[ZERO,0,0],[ONE,-10.68,-6.33]] as const)numeral(p,path,x,y)
 for(const i of [1,3,5,7,9,11]){
  const from=i===3?12.2:10.95,to=14.22
  lumed(groupAt(p,0,0,.01,-i*pi/6),box(1.03-2*BEVEL,from+BEVEL,to-BEVEL),.34,[.54,from+.24,to-.23],.09,true)
 }
 cross(groupAt(p,0,7.48,.02),1.08,.16,.05)

 // Date, sunk behind a bevelled frame in the colour of the dial.
 const x=10.2,rim=(w:number,h:number,z:number):Point[]=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*w/2,b*h/2,z])
 const rings=[rim(3.06,2.32,.01),rim(2.96,2.22,.05),rim(2.76,2.02,-.0)]
 for(const [a,b] of [[0,1],[1,2]])for(let i=0;i<4;i++){
  const j=(i+1)%4
  put(p,facing(grid(1,1,(u,v)=>{const q=v?b:a;return rings[q][i].map((s,k)=>lerp(s,rings[q][j][k],u)) as Point}),[0,0,1]),windowFrame)
 }
 put(p,new T.PlaneGeometry(2.76,2.02),dateDisc,x,0,.012)

 const hour=handAt(p,'hour',.6,55.3*pi/180)
 lumed(hour,outline([[.42,.5],[.4,2.3],[.66,3.02],[.66,8.98],[.05,10.3]]),.2,[.86,3.02,8.88],.02)
 const minute=handAt(p,'minute',.92,-57.6*pi/180)
 lumed(minute,outline([[.3,.5],[.42,1.2],[.55,2.42],[.55,12],[.05,14.08]]),.18,[.6,2.42,11.88],.02)
 hub(hour,1.42,0,.13);hub(hour,1.24,.12,.1);hub(minute,1.05,0,.2)
 const seconds=handAt(p,'seconds',1.26,2.24)
 put(seconds,new T.ExtrudeGeometry(outline([[.05,-5.85],[.37,-3.65],[.2,-3.05],[.2,-.5],[.13,.6],[.05,14.93]]),{depth:.05,bevelThickness:.02,bevelSize:.02,bevelOffset:-.02,bevelSegments:1}),steel)
 hub(seconds,.71,-.04,.17,.05)
 put(seconds,polar([[.27,.12],[.27,.2],[.2,.25],[.12,.25],[.08,.2],[.001,.2]],0,0,48),steel)
 coin(p,steel,.5,0,1.25)
}

/* ---------- Crystal ---------- */

/** Through the thick edge of the sapphire the minute track shows a second time, pale and grey. */
const edgeGlass=sharedStd({roughness:.32,metalness:.1,envMapIntensity:.7,map:canvasTex(4096,64,c=>{
 const g=c.createLinearGradient(0,64,0,0)
 for(const [at,color] of [[0,'#d6dbe2'],[.13,'#aab2bf'],[.18,'#6d7690'],[.5,'#7b829a'],[.56,'#dfe3e8'],[.66,'#c3cad2'],[.7,'#96a3b1'],[.95,'#8d9baa'],[1,'#4d5660']] as const)g.addColorStop(at,color)
 c.fillStyle=g;c.fillRect(0,0,4096,64)
 c.fillStyle='rgba(236,240,246,.75)'
 for(let i=0;i<60;i++)if(i%5){const at=i*4096/60;c.fillRect(at-1.8,28,3.6,24)}
})})
function buildCrystal(root:T.Object3D){
 // Texture runs once around and from the dial to the rim.
 put(root,polar([[DIAL-.06,DIAL_Z],[15.9,DIAL_Z+.35],[16.5,DIAL_Z+.95],[17.2,DIAL_Z+1.5],[17.28,DIAL_Z+1.55]]),edgeGlass)
 const top=9.6,side=8.75
 put(root,polar([[17.24,7.9],[17.22,side-.12],[17.12,side],[16.98,side+.05],[14,9.16],[10,9.4],[5,9.55],[.001,top]]),MAT.crystal).renderOrder=1
}

/* ---------- Strap ---------- */

const LEATHER=['alligator',768,1536] as const
/** Half-matte alligator in dark blue, with stitching in the same colour. One tile is 20 by 45 mm. */
function strapFinish(){
 const w=768,h=1536
 const paint=(relief:boolean)=>canvasTex(w,h,c=>{
  layPattern(c,LEATHER,true)
  // The shared pattern is brown, so the blue is laid over its relief.
  if(!relief){c.globalCompositeOperation='multiply';c.fillStyle='#213a60';c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over'}
  for(const x of [70,698])for(let y=0;y<h;y+=64){
   c.fillStyle=relief?'rgba(0,0,0,.5)':'rgba(5,8,18,.75)';c.fillRect(x-7,y,14,64)
   c.fillStyle=relief?'#d8d8d8':'#22386b';c.beginPath();c.roundRect(x-4,y+9,8,46,4);c.fill()
  }
 })
 const map=paint(false),bump=paint(true)
 bump.colorSpace=T.NoColorSpace
 for(const t of [map,bump]){t.wrapT=T.RepeatWrapping;t.repeat.set(1,1.65)}
 return sharedStd({map,bumpMap:bump,bumpScale:1.5,roughness:.36,envMapIntensity:.6,side:T.DoubleSide})
}

/** The inside is beige calf, sewn along the edge. */
const liningFinish=()=>{
 const map=canvasTex(512,320,c=>{
  c.fillStyle='#b98f68';c.fillRect(0,0,512,320)
  for(const x of [26,486]){
   c.fillStyle='#8a6748';c.fillRect(x-5,0,10,320)
   c.fillStyle='#22304f'
   for(let y=0;y<320;y+=80){c.beginPath();c.roundRect(x-5,y+12,10,56,5);c.fill()}
  }
 })
 map.wrapT=T.RepeatWrapping
 return sharedStd({map,roughness:.72,envMapIntensity:.4,side:T.DoubleSide})
}

let liningMat:T.Material|undefined
let strapMat:T.MeshStandardMaterial|undefined
export function fiftysix(a:number,b:number){
 const root=new T.Group()
 for(const sx of [-1,1])for(const sy of [-1,1])buildRail(root,sx,sy)
 buildMiddle(root)
 put(root,polar(bezelRing()),steel)
 buildCrown(root)
 buildBack(root)
 buildDial(root)
 buildCrystal(root)
 const material=strapMat??=strapFinish(),lining=liningMat??=liningFinish()
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,21.1,1.25,1.4)),width:19.8,buckleWidth:18.2,thick:2.7,padding:.7,rolled:true,material,lining,
  buckle:{metal:steel,bow:()=>0,bar:2,depth:1.5,frame:malteseFrame},
  deployant:{metal:steel,matt:metal('steel','frosted'),folds:2,length:39,buttons:true,cross:true}
 }))
 return root
}

export const models:Models={
 'vc-fiftysix-4600e':fiftysix
}
export const prepare:Prepare=()=>needsPaint(strapMat?.map)?preparePattern(LEATHER):undefined
