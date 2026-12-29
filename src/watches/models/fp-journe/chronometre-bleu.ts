import * as T from 'three'
import {buildLugs,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {coin,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {metal} from '../../metal.ts'
import {MAT,canvasTex,dialCanvas,needsPaint,sharedStd} from '../../materials.ts'
import {layPattern,preparePattern} from '../../patterns.ts'
import {LOGO,NUMERALS} from '../../print/chronometre-bleu-print.ts'
import {buildStrap,roundEnds} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models,Prepare} from '../../index.ts'

const {sin,cos,sqrt,PI:pi}=Math

// F.P. Journe Chronomètre Bleu, reference CB: 39 mm tantalum, 8.6 mm high, calibre 1304. The plan is measured
// on a dealer's straight front and back photos of one watch, the heights on a photo of the crown side.
// Millimetres.

const DIAL=15.75,DIAL_Z=6.1,SUB={x:-4.65,y:-5.35,r:5.14}
const tantalum=metal('tantalum','polish'),brushed=metal('tantalum','satin')
const BAR={y:20.3,z:1.9}
const CREAM='#eeebdf'

/* ---------- Case ---------- */

const edge=traced([[13,14.35],[14,14],[15,13.65],[17,13.2],[19,12.75],[20.5,12.4],[22.5,11.8]])
const lugTop=traced([[0,5.45],[13,5.45],[15.5,5.15],[17.5,4.5],[19.5,3.5],[21,2.5],[22.5,1.3]])
// Scooped from below, down to a thick hooked tip.
const lugFloor=traced([[0,1.75],[14,1.85],[16.5,2.4],[18.5,1.9],[20,.7],[21.3,-.3],[22.5,-.5]])

function buildCase(root:T.Object3D){
 // A plain flank between the bezel and the back.
 put(root,polar([[19.3,5.75],[19.42,5.45],[19.45,4.6],[19.45,3],[19.3,2.3],[19,1.75]]),tantalum)
 // One broad polished roll, a fine groove and a satin ring down to the crystal.
 put(root,polar([[16.3,7],[16.45,7.34],[16.8,7.38],[16.92,7.24]]),brushed)
 put(root,polar([[16.92,7.24],[17.1,7.48],[17.6,7.56],[18.3,7.42],[18.85,7.05],[19.22,6.5],[19.36,5.95],[19.3,5.75]]),tantalum)
 buildLugs(root,{
  inner:9.98,length:22.5,clip:18.6,tip:.6,bevel:.16,fall:.25,belly:0,
  edge:y=>y<13?sqrt(19.36**2-y*y):edge(y),top:lugTop,bottom:lugFloor,face:tantalum,flank:brushed,edgeFinish:tantalum
 })
 // The crown, knurled on the slant, with a flat cap and its two pin holes.
 const crown=groupAt(root,19.3,0,3.85)
 crown.rotation.y=pi/2
 put(crown,polar([[1.35,0],[1.35,.3]]),tantalum)
 const knurl=polar([[1.35,.2],[2.7,.3],[3.05,.6],[3.05,1.2],[2.7,1.5]],40,.18)
 const at=knurl.attributes.position
 for(let i=0;i<at.count;i++){
  const x=at.getX(i),y=at.getY(i),turn=at.getZ(i)*.34
  at.setXY(i,x*cos(turn)-y*sin(turn),x*sin(turn)+y*cos(turn))
 }
 knurl.computeVertexNormals()
 put(crown,knurl,tantalum)
 put(crown,polar([[2.7,1.5],[2.3,1.52],[2.25,1.9],[2.1,1.98],[.01,1.98]]),tantalum)
 for(const y of [-.7,.7])coin(crown,MAT.darkVoid,.26,1.99,.02,0,y)
}

/* ---------- Back ---------- */

/** The ring round the window, as read from the wrist: the metal, the maker and the motto. */
const backLetters=()=>engraving(38,38,c=>{
 c.fillStyle='rgba(66,68,74,.92)';c.textAlign='center';c.textBaseline='middle'
 c.font='700 2.1px "Times New Roman",Liberation Serif,serif'
 // Each word is centred on an angle clockwise from 12. Those below read the right way up from outside.
 for(const [text,middle,below] of [['Tantalum',-19,false],['Chrono. Bleu',53,false],['Invenit et Fecit',132,true],['F.P.JOURNE',200,true],['N°',247,true]] as const){
  const r=17.05,widths=[...text].map(ch=>c.measureText(ch).width+.22),total=widths.reduce((a,b)=>a+b,0)
  let run=0
  for(const [i,ch] of [...text].entries()){
   const step=(run+widths[i]/2-total/2)/r,a=middle*pi/180+(below?-step:step)
   c.save();c.translate(r*sin(a),-r*cos(a));c.rotate(below?a+pi:a)
   // A light edge under the dark cut makes it read as engraved.
   c.fillStyle='rgba(255,255,255,.85)';c.fillText(ch,.09,.11);c.fillStyle='rgba(58,60,68,.95)';c.fillText(ch,0,0);c.restore()
   run+=widths[i]
  }
 }
},0xffffff)

/** Calibre 1304 in rose gold, drawn in the pixels of the back photo, 20.2 to the millimetre. */
const calibre=()=>sharedStd({map:canvasTex(1024,1024,c=>{
 c.translate(512,512);c.scale(512/(14.9*20.2),512/(14.9*20.2));c.translate(-380,-537)
 const disc=(x:number,y:number,r:number,fill:string)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill()}
 disc(380,537,302,'#b98b5c')
 // Hobnail ground of the main plate.
 c.strokeStyle='rgba(92,58,32,.45)';c.lineWidth=2
 for(let k=-900;k<900;k+=11){
  for(const s of [1,-1]){c.beginPath();c.moveTo(380+k-400*s,137);c.lineTo(380+k+400*s,937);c.stroke()}
 }
 // The two barrel wheels under the bridge.
 for(const [x,y,r] of [[335,405,88],[335,672,84]]){
  disc(x,y,r,'#b9bbbd');disc(x,y,r-13,'#7e8083');disc(x,y,r-17,'#c9a071')
  c.strokeStyle='#55575a';c.lineWidth=3
  for(let i=0;i<90;i++){const a=i*tau/90;c.beginPath();c.moveTo(x+cos(a)*(r-12),y+sin(a)*(r-12));c.lineTo(x+cos(a)*r,y+sin(a)*r);c.stroke()}
 }
 const bridge=(path:string)=>{
  const p=new Path2D(path)
  c.save();c.clip(p);c.fillStyle='#eac29a';c.fillRect(0,0,800,1100)
  for(let y=150;y<930;y+=26){
   const g=c.createLinearGradient(0,y,0,y+26)
   g.addColorStop(0,'rgba(255,238,214,0)');g.addColorStop(.5,'rgba(255,240,218,.25)');g.addColorStop(1,'rgba(255,238,214,0)')
   c.fillStyle=g;c.fillRect(0,y,800,26)
  }
  c.restore();c.lineWidth=4;c.strokeStyle='#fbe8d2';c.stroke(p)
 }
 bridge('M150 335 Q220 345 262 362 Q300 372 345 368 Q392 372 400 420 Q396 470 360 484 Q335 500 352 530 Q372 556 420 566 Q470 590 462 628 Q430 640 385 628 Q372 672 322 694 Q262 706 232 752 Q160 726 112 660 L100 540 Q98 420 150 335Z')
 bridge('M382 244 Q505 258 590 340 Q610 372 604 420 L570 470 Q560 500 530 494 Q505 480 510 440 Q500 380 440 342 Q385 318 382 244Z')
 bridge('M376 832 L378 790 Q420 770 430 720 Q434 660 470 632 Q520 614 556 660 Q562 700 586 724 Q530 812 376 832Z')
 // Balance wheel and its cock at three o'clock.
 c.lineWidth=7;c.strokeStyle='#d8a84e';c.beginPath();c.arc(566,540,97,0,tau);c.stroke()
 c.lineWidth=5;for(const a of [.5,2.6,4.7]){c.beginPath();c.moveTo(566,540);c.lineTo(566+cos(a)*95,540+sin(a)*95);c.stroke()}
 disc(566,540,40,'#cfd1d3');disc(566,540,26,'#8f9194')
 bridge('M520 628 Q560 600 578 570 Q590 545 618 530 Q642 528 640 548 Q612 562 602 592 Q590 640 540 664 Q514 662 520 628Z')
 // The winding wheel on its cover.
 disc(238,536,66,'#e7bd94');disc(238,536,46,'#8d8f92');disc(238,536,37,'#c3c5c8');disc(238,536,14,'#6c6e72')
 c.strokeStyle='#d5d7da';c.lineWidth=4
 for(let i=0;i<44;i++){const a=i*tau/44;c.beginPath();c.moveTo(238+cos(a)*38,536+sin(a)*38);c.lineTo(238+cos(a)*48,536+sin(a)*48);c.stroke()}
 const screw=(x:number,y:number)=>{
  disc(x,y,21,'#8c6a4a');disc(x,y,17,'#55585d');disc(x,y,13,'#777b82')
  c.save();c.translate(x,y);c.rotate(x*.07);c.fillStyle='#2c2e32';c.fillRect(-15,-3,30,6);c.restore()
 }
 for(const [x,y] of [[187,362],[123,492],[121,576],[185,702],[356,256],[505,335],[478,762],[352,816],[160,565]])screw(x,y)
 for(const [x,y] of [[325,426],[376,538],[432,590],[322,646],[468,648],[526,662],[570,540]]){disc(x,y,19,'#e8c9a0');disc(x,y,13,'#8d2663');disc(x,y,4,'#c46a9c')}
 c.fillStyle='#3d2a1a';c.textAlign='center';c.textBaseline='middle'
 const text=(t:string,x:number,y:number,size:number,turn=0)=>{c.save();c.translate(x,y);c.rotate(turn);c.font=`700 ${size}px "Times New Roman",Liberation Serif,serif`;c.fillText(t,0,0);c.restore()}
 text('F.P.JOURNE',202,416,25);text('Invenit et Fecit',196,657,21)
 // Text round a jewel or a wheel, clockwise from `from` to `to` in degrees from 12.
 const arc=(t:string,x:number,y:number,r:number,from:number,to:number,size:number)=>{
  c.font=`700 ${size}px "Times New Roman",Liberation Serif,serif`
  for(const [i,ch] of [...t].entries()){
   const a=(from+(to-from)*(i+.5)/t.length)*pi/180
   text(ch,x+r*sin(a),y-r*cos(a),size,to>from?a:a+pi)
  }
 }
 arc('Jewels – Cal.1304 – 22',325,426,46,-55,215,17)
 arc('Adjusted in 6 positions',322,646,48,-45,200,15)
 arc('Movement',238,536,80,-5,75,17);arc('18K Gold',238,536,82,205,140,18)
 arc('Souverain',335,405,122,82,8,23);arc('Chrono Bleu',335,672,112,190,108,25)
 arc('Geneva Made',322,646,92,238,190,15)
}),roughness:.34,metalness:.5,envMapIntensity:1})

let back:{letters:T.Material;calibre:T.Material}|undefined
function buildBack(root:T.Object3D){
 const {letters,calibre:movement}=back??={letters:backLetters(),calibre:calibre()}
 // Built face up and turned half round, so that it is lit like the front.
 const g=groupAt(root,0,0,0)
 g.rotation.y=pi
 const ring:Pair[]=[[18.75,-.75],[18.4,-.52],[17,-.22],[15.6,-.08]]
 put(g,polar([[19,-1.75],...ring,[15.25,-.2],[14.9,-.1]]),tantalum)
 // The lettering lies on the gently sloped ring.
 const print=polar(ring.map(([x,z]):Pair=>[x,z+.015]).reverse()),{position,uv}=print.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/38,.5+position.getY(i)/38)
 put(g,new T.CircleGeometry(14.9,128),movement,0,0,-.11)
 put(g,print,letters)
 // Five screws with three slots each.
 for(const deg of [17,89,162,234,306]){
  const a=deg*pi/180,x=17.3*sin(a),y=17.3*cos(a)
  coin(g,brushed,.85,-.22,.14,x,y)
  for(let i=0;i<3;i++)slab(groupAt(g,x,y,0,i*tau/3),[[-.11,0],[.11,0],[.11,.6],[-.11,.6]],MAT.darkVoid,-.07,.02,.005)
 }
}

/* ---------- Dial ---------- */

let faces:{dial:T.Material;sub:T.Material;figures:T.Material;rim:T.Material}|undefined
function finishes(){
 const map=dialCanvas(2048,DIAL,c=>{
  c.fillStyle='#021b60';c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
  c.strokeStyle=c.fillStyle=CREAM
  for(const [r,w] of [[15.18,.075],[14.62,.075],[10.4,.075]]){c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*tau/60);const w=i%5?.07:.28;c.fillRect(-w/2,-15.2,w,.6);c.restore()
  }
  for(const path of [NUMERALS,LOGO])c.fill(new Path2D(path),'evenodd')
 })
 // The small seconds is turned with fine rings, which shine in two opposite sectors.
 const sub=dialCanvas(1024,SUB.r,c=>{
  c.fillStyle='#041c58';c.fillRect(-6,-6,12,12)
  for(let r=.2;r<5.1;r+=.2){c.lineWidth=.09;c.strokeStyle='#17488a';c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
  const shine=c.createConicGradient(-pi/3,0,0)
  for(const [at,v] of [[0,.2],[.25,0],[.5,.2],[.75,0],[1,.2]])shine.addColorStop(at,`rgba(110,190,255,${v*1.4})`)
  c.fillStyle=shine;c.beginPath();c.arc(0,0,SUB.r,0,tau);c.fill()
  c.strokeStyle=c.fillStyle=CREAM
  for(const r of [4.55,4.95]){c.lineWidth=.07;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
  for(let i=0;i<60;i++){c.save();c.rotate(i*tau/60);const w=i%5?.065:.16;c.fillRect(-w/2,-4.95,w,.4);c.restore()}
  for(let i=0;i<6;i++){c.save();c.rotate((i+.5)*tau/6);c.fillRect(-.04,-4.55,.08,1.15);c.restore()}
  c.font='700 .92px "Times New Roman",Liberation Serif,serif';c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<6;i++){
   c.save();c.rotate(i*tau/6);c.fillText(String(i*10||60),0,-3.9);c.restore()
  }
 })
 const lacquer={roughness:.24,metalness:.12,envMapIntensity:.26}
 return {
  dial:sharedStd({map,...lacquer}),sub:sharedStd({map:sub,...lacquer}),
  figures:sharedStd({color:0x2455a0,roughness:.2,metalness:.55,envMapIntensity:.9}),
  rim:sharedStd({color:0xc9cbd0,roughness:.3,metalness:.8,envMapIntensity:.8,side:T.DoubleSide})
 }
}

function buildDial(root:T.Object3D){
 const {dial,sub,figures,rim}=faces??=finishes(),g=groupAt(root,0,0,DIAL_Z)
 put(g,new T.CircleGeometry(DIAL,160),dial).castShadow=false
 put(g,polar([[DIAL-.02,0],[16,.25],[16.3,.9]]),rim).castShadow=false
 const small=groupAt(g,SUB.x,SUB.y)
 put(small,new T.CircleGeometry(SUB.r,128),sub,0,0,.012).castShadow=false
 put(small,polar([[SUB.r+.14,0],[SUB.r+.07,.09],[SUB.r,.09],[SUB.r-.04,0]]),figures)
}

/* ---------- Hands ---------- */

const handMat=sharedStd({color:0xf1ede0,roughness:.34,metalness:.15,envMapIntensity:.7})

/** Journe's hands flare from a round boss and run out to a fine point with a blunt end. */
function flared(length:number):Pair[]{
 // A round boss, then the flare.
 const boss=Array.from({length:10},(_,i):Pair=>{const a=(i+1)/12*pi;return [1.3*sin(a),-1.3*cos(a)]})
 const right:Pair[]=[...boss.slice(0,7),[1,.98],[.72,1.9],[.48,3],[.3,4.6],[.19,6.6],[.13,length-.3],[.09,length]]
 return mirror([[0,-1.3],...right,[0,length+.06]])
}

function buildHands(root:T.Object3D){
 for(const [name,angle,length,z] of [['hour',56.5,9.4,.34],['minute',-52,15,.62]] as const){
  const hand=handAt(root,name,DIAL_Z+z,angle*pi/180)
  slab(hand,flared(length),handMat,0,.14,.05)
 }
 coin(root,brushed,.38,DIAL_Z+.83,.08)
 coin(root,MAT.darkVoid,.24,DIAL_Z+.89,.03)
 const seconds=handAt(root,'seconds',DIAL_Z+.16,110*pi/180,SUB.x,SUB.y)
 // A needle with a ring for a counterweight.
 slab(seconds,[[-.11,0],[.11,0],[.05,4.55],[-.05,4.55]],handMat,0,.09,.025)
 slab(seconds,[[-.11,-2],[.11,-2],[.11,0],[-.11,0]],handMat,0,.09,.025)
 const circle=(r:number)=>Array.from({length:32},(_,i):Pair=>[r*cos(i*tau/32),-2.75+r*sin(i*tau/32)])
 put(seconds,shapeWithHoles(circle(.8),[circle(.53).reverse()],.09),handMat)
 coin(seconds,handMat,.34,0,.11)
 coin(seconds,MAT.darkVoid,.09,.12,.02)
}

/* ---------- Strap ---------- */

/** A frame pin buckle with waisted arms and a flat far bar that carries the name. */
const frame={reach:4.4,rim:.6,shape(inner:number){
 const out=inner+1.6,near=-4.6,end=8.1,s=new T.Shape(),hole=new T.Path()
 s.moveTo(-out,near+.5);s.quadraticCurveTo(-out+1.2,.4,-out,end-.5);s.quadraticCurveTo(-out,end,-out+.6,end)
 s.lineTo(out-.6,end);s.quadraticCurveTo(out,end,out,end-.5);s.quadraticCurveTo(out-1.2,.4,out,near+.5)
 s.quadraticCurveTo(out,near,out-.6,near);s.lineTo(-out+.6,near);s.quadraticCurveTo(-out,near,-out,near+.5)
 hole.moveTo(-inner,near+1.3);hole.lineTo(-inner,3.9);hole.lineTo(inner,3.9);hole.lineTo(inner,near+1.3);hole.closePath()
 s.holes.push(hole)
 return s
}}
const LOGO_WIDTH=9.548,LOGO_X=0.091,LOGO_Y=-7.171
/** The first line of the dial's signature, in large capitals. */
const buckleMark=()=>engraving(15.8,3,c=>{
 c.fillStyle='rgba(48,50,56,.9)';c.beginPath();c.rect(-7.9,-1.5,15.8,3);c.clip()
 const scale=15.4/LOGO_WIDTH
 c.scale(scale,scale);c.translate(-LOGO_X,-LOGO_Y);c.fill(new Path2D(LOGO),'evenodd')
})

const LEATHER=['alligator',768,1536] as const
let strapMat:T.MeshStandardMaterial|undefined
/** Navy alligator, sewn with a heavier thread of a lighter blue. */
function alligatorFinish(){
 const paint=(relief:boolean)=>canvasTex(768,1536,c=>{
  layPattern(c,LEATHER,true)
  if(!relief){
   c.globalCompositeOperation='multiply';c.fillStyle='#222b40';c.fillRect(0,0,768,1536)
   // Lifts the creases to a soft blue.
   c.globalCompositeOperation='lighter';c.fillStyle='#05080f';c.fillRect(0,0,768,1536);c.globalCompositeOperation='source-over'
  }
  for(const x of [62,706])for(let y=0;y<1536;y+=128){
   c.fillStyle=relief?'rgba(0,0,0,.5)':'rgba(6,10,20,.7)';c.fillRect(x-9,y,18,128)
   c.fillStyle=relief?'#e0e0e0':'#1d3567';c.save();c.translate(x,y+64);c.rotate(.2);c.beginPath();c.roundRect(-10,-42,20,84,10);c.fill();c.restore()
  }
 })
 const map=paint(false),bumpMap=paint(true)
 bumpMap.colorSpace=T.NoColorSpace
 for(const t of [map,bumpMap]){t.wrapT=T.RepeatWrapping;t.repeat.set(1,1.65)}
 return sharedStd({map,bumpMap,bumpScale:1,roughness:.4,envMapIntensity:.6,side:T.DoubleSide})
}
let leathers:{lining:T.Material;mark:T.Material}|undefined
/** Tan leather on the inside, sewn in navy. */
function liningFinish(){
 const map=canvasTex(512,320,c=>{
  c.fillStyle='#c99a62';c.fillRect(0,0,512,320)
  c.fillStyle='#1a2745'
  for(const x of [34,478])for(let y=0;y<320;y+=80){c.beginPath();c.roundRect(x-6,y+10,12,56,6);c.fill()}
 })
 map.wrapT=T.RepeatWrapping
 return sharedStd({map,roughness:.75,envMapIntensity:.4,side:T.DoubleSide})
}

export function chronometreBleu(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildBack(root)
 buildDial(root)
 buildHands(root)
 put(root,polar([[16.3,7],[16.28,7.55],[16.1,7.75],[14,8.15],[9,8.45],[.001,8.6]]),MAT.crystal).renderOrder=1
 strapMat??=alligatorFinish()
 const {lining,mark}=leathers??={lining:liningFinish(),mark:buckleMark()}
 fitBand(root,a,b,(band,a,b)=>{
  buildStrap(band,{
  path:new BandPath(wristCurve(a,b,BAR.y,BAR.z,1.4)),width:19.8,buckleWidth:18,thick:2.6,padding:1,rolled:true,material:strapMat!,lining,
  buckle:{metal:tantalum,bow:()=>0,bar:2.4,depth:1.6,frame,mark:{material:mark,w:15.8,h:3,y:6}}
 })
  // The ends follow the round case.
  roundEnds(band,19.6)
 })
 return root
}

export const models:Models={
 'fp-journe-chronometre-bleu':chronometreBleu
}
export const prepare:Prepare=()=>needsPaint(strapMat?.map)?preparePattern(LEATHER):undefined
