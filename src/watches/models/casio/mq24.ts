import * as T from 'three'
import {engraving} from '../../clasp.ts'
import {spaced} from '../../dial-print.ts'
import {facing,flutedCrown,grid,groupAt,handAt,polar,put,slab,coin,tau} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,dialCanvas,once,sharedStd} from '../../materials.ts'
import {NUMERALS} from '../../print/mq24-print.ts'
import {squareType} from '../../square-type.ts'
import type {Letter} from '../../square-type.ts'
import {blackResin,buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'

// Casio MQ-24-7B. Plan measured on Casio's front photo at 27.4 px/mm, heights on a photo from the crown side.

const {sin,cos,sqrt,abs,max,floor,round,PI:pi}=Math
const {lerp,clamp,smoothstep}=T.MathUtils

/** Smooth dark resin of the bezel and the wall under the crystal, and the glossy resin of the buckle. */
const smooth=sharedStd({color:0x111214,roughness:.42,envMapIntensity:.55}),gloss=sharedStd({color:0x0d0d0f,roughness:.24,envMapIntensity:.8})

/* ---------- Case ---------- */

/** Half the length, the edge where the strap starts, half the width between the ears, and where the top starts to fall. */
const END=19.4,STEP=18.05,EAR=8.15,FALL=15.4
const OPEN=16.3,BACK=1.35
const curve=(points:Pair[])=>(y:number)=>{
 const t=abs(y),i=max(1,points.findIndex(([v])=>v>=t-1e-6)),[a,p]=points[i-1],[b,q]=points[i]
 return lerp(p,q,clamp((t-a)/(b-a),0,1))
}
/** Half the width at 9 o'clock: round, then drawn out to the strap. */
const FLARE:Pair[]=[[9,14.42],[10,13.85],[11,13.2],[12,12.55],[13,11.95],[14,11.4],[15,10.93],[16,10.55],[17,10.25],[18,10.02],[END,9.88]]
const flare=curve(FLARE)
const left=(y:number)=>abs(y)<9?sqrt(17**2-y*y):flare(y)
/** The other side swells to a flat face that holds the crown. */
const guard=curve([[0,17.92],[2.6,17.9],[2.8,17.78],[3.3,17.3],[4,16.85],[5,16.35],[6,15.95],[7,15.5],[8,15]])
const right=(y:number)=>abs(y)<8?max(left(y),guard(y)):left(y)
const top=(y:number)=>{
 const t=abs(y)
 return t<FALL?5.95:t<17.85?lerp(5.95,4.62,(t-FALL)/(17.85-FALL)):t<=STEP?lerp(4.62,4.42,(t-17.85)/(STEP-17.85)):lerp(4,3.45,(t-STEP)/(END-STEP))
}
const foot=(y:number)=>{const t=abs(y);return t<16.4?BACK:t<18.4?lerp(BACK,.95,(t-16.4)/2):lerp(.95,1.5,(t-18.4)/(END-18.4))}

/** A part of the case, with the grain of the mold at one size everywhere. */
function mold(parent:T.Object3D,g:T.BufferGeometry){
 const {position:p}=g.attributes,uv=new Float32Array(p.count*2)
 for(let i=0;i<p.count;i++)uv.set([(p.getX(i)+p.getZ(i)*.7)/8,(p.getY(i)+p.getZ(i)*.7)/8],i*2)
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
 return put(parent,g,blackResin())
}
/** A sheet through lines of points, turned to face a direction. */
const sheet=(parent:T.Object3D,lines:Point[][],out:Point)=>
 mold(parent,facing(grid(lines[0].length-1,lines.length-1,(u,v)=>lines[round(v*(lines.length-1))][round(u*(lines[0].length-1))]),out))

/** Rows along Y, closer together at every corner of the outline and where the opening closes. */
function rows(from:number,to:number){
 const at=[from,to]
 for(let y=-19.5;y<19.5;y+=.4)at.push(y)
 for(const y of [2.6,2.8,3.3,8,FALL-.04,FALL+.04,16.4,17.85,18.4])at.push(y,-y)
 for(let i=0;i<=30;i++){const y=OPEN*sin(i/30*pi/2);at.push(y,-y)}
 return at.filter(y=>y>=from&&y<=to).sort((a,b)=>a-b).filter((y,i,all)=>!i||y-all[i-1]>.015)
}
function buildCase(root:T.Object3D){
 for(const [side,wide] of [[-1,left],[1,right]] as const){
  // Flank and rounded edge. The ears beyond the step have an edge of their own.
  const flank=(y:number,hi=top(y)):Pair[]=>{
   const w=wide(y),lo=foot(y)
   return [[w-1,lo],[w-.4,lo],[w-.12,lo+.12],[w,lo+.4],[w,(lo+hi)/2],[w,hi-.62],[w-.05,hi-.4],[w-.18,hi-.16],[w-.4,hi-.03],[w-.55,hi]]
  }
  for(const [from,to] of [[-STEP,STEP],[STEP+1e-4,END],[-END,-STEP-1e-4]])
   sheet(root,rows(from,to).map(y=>flank(y).map(([x,z]):Point=>[side*x,y,z])),[side,0,0])
  // The top, open under the bezel.
  sheet(root,rows(-STEP,STEP).map(y=>{
   const inner=abs(y)<OPEN?sqrt(OPEN**2-y*y):0,outer=wide(y)-.55
   return Array.from({length:7},(_,i):Point=>[side*lerp(inner,outer,i/6),y,top(y)])
  }),[0,0,1])
  sheet(root,rows(-STEP,STEP).map(y=>[0,wide(y)-1].map((x):Point=>[side*x,y,foot(y)])),[0,0,-1])
  for(const e of [-1,1]){
   const ear=rows(STEP+1e-4,END),n=9
   sheet(root,ear.map(y=>[EAR,wide(y)-.55].map((x):Point=>[side*x,e*y,top(y)])),[0,0,1])
   sheet(root,ear.map(y=>[EAR,wide(y)-1].map((x):Point=>[side*x,e*y,foot(y)])),[0,0,-1])
   sheet(root,ear.map(y=>[foot(y),top(y)].map((z):Point=>[side*EAR,e*y,z])),[-side,0,0])
   // The step above the ear, the wall behind the strap and the end of the ear.
   const cross=flank(END),end=cross.map(([x,z]):Point[]=>[[side*EAR,e*END,z],[side*x,e*END,z]])
   sheet(root,end,[0,e,0])
   const step=flank(STEP).slice(n-6)
   sheet(root,step.map(([x,z])=>[[side*EAR,e*STEP,max(z,3.5)],[side*x,e*STEP,max(z,3.5)]] as Point[]),[0,e,0])
   sheet(root,[[side*0,e*STEP,foot(STEP)],[side*0,e*STEP,top(STEP)]].map(([,y,z])=>[[0,y,z],[side*EAR,y,z]] as Point[]),[0,e,0])
  }
 }
 // The bezel: a groove around its foot, a step and a gentle slope up to the crystal.
 put(root,polar([[14.72,4.9],[14.72,7.3],[14.8,7.42],[14.95,7.46],[15.5,7.3],[15.85,7.14],[16,7.02],[16.08,6.85],[16.12,6.55],[16.2,6.5],[16.45,6.46],[16.62,6.38],[16.7,6.22],[16.7,5.9]]),smooth)
 // Crown, in the hole of its flat face.
 const hole=groupAt(root,17.93,0,3.4);hole.rotation.y=pi/2
 put(hole,new T.CircleGeometry(1.98,48),MAT.darkVoid)
 flutedCrown(root,{x:17.3,z:3.4,radius:1.84,length:1.85,flutes:44,cut:.13,dome:.38,body:MAT.steel})
 // Pins of the strap, seen in the notches beside it.
 for(const s of [-1,1])put(root,new T.CylinderGeometry(.42,.42,2*EAR+.6,20).rotateZ(pi/2),MAT.steelSatin,0,s*BAR.y,BAR.z)
}

/* ---------- Back ---------- */

const CASIO=(from:number,to:number):Letter[]=>([['C',0,1.06],['A',1.17,2.26],['S',2.37,3.32],['I',3.58,3.76],['O',4.01,5.07]] as Letter[]).map(([l,a,b])=>[l,from+a*(to-from)/5.07,from+b*(to-from)/5.07])
const backText=once(()=>engraving(17,13,c=>{
 const line=(text:string,x:number,y:number,width:number,size:number)=>{
  c.font=`500 ${size}px "Arial Narrow",Arial,sans-serif`
  c.save();c.translate(x,-y);c.scale(width/c.measureText(text).width,1);c.fillText(text,0,0);c.restore()
 }
 c.textAlign='center';c.textBaseline='middle'
 squareType(c,CASIO(-3.75,3.75),[5.85,4.5],.17)
 line('1330',-2.75,3,3,1.15);c.lineWidth=.1;c.strokeRect(-4.65,-3.7,3.8,1.4)
 line('MQ-24',2.35,3,4.6,1.2)
 line('STAINLESS STEEL BACK',0,1.2,14.6,1.1)
 line('WATER RESISTANT',0,-.7,11.2,1.1)
 line("JAPAN MOV'T",-1.2,-2.6,8.4,1.1);line('EN',5.1,-2.6,1.5,1.1)
 line('CASED IN CHINA',0,-4.3,8,.9)
}))
function buildBack(root:T.Object3D){
 const satin=MAT.steelSatin
 put(root,polar([[15.45,BACK+.05],[15.45,.95],[15.3,.82],[14.75,.78],[14.55,.6],[14.35,.2],[14.1,.05],[13.75,0]]),MAT.steel)
 put(root,polar([[13.75,0],[0,0]]),satin)
 // The plate reaches out to both ends of the strap, with two notches in each edge.
 const y=17.2,notch=(x:number):Pair[]=>[[x+.45,y],[x+.45,y-.75],[x-.45,y-.75],[x-.45,y]]
 const tab:Pair[]=[[-7.6,12.5],[7.6,12.5],[7.6,y],...notch(3.6),...notch(-3.6),[-7.6,y]]
 for(const e of [1,-1])slab(root,tab.map(([x,v]):Pair=>[e*x,e*v]),satin,.9,.6,.04)
 const back=groupAt(root);back.rotation.y=pi
 put(back,new T.PlaneGeometry(17,13),backText(),0,0,.012)
}

/* ---------- Dial ---------- */

const DIAL=5.15,TOP=7.8,FACE=13.75
const SMALL:[string,number][]=[['7',-2.85],['0',-2.53],['1',-2.22],['A',-1.89],['2',-1.53],['-',-1.16],['7',-.82],['3',-.48],['5',-.14],['J',.89],['A',1.23],['P',1.55],['A',1.89],['N',2.28],['U',3.01]]
const paper=once(()=>sharedStd({map:dialCanvas(2048,FACE,c=>{
 c.fillStyle='#fbfcfc';c.fillRect(-FACE,-FACE,2*FACE,2*FACE)
 c.fillStyle=c.strokeStyle='#141416'
 for(let i=0;i<60;i++){const w=i%5?.055:.235;c.fillRect(-w,-12.7,2*w,.86);c.rotate(tau/60)}
 for(const numeral of NUMERALS)c.fill(new Path2D(numeral),'evenodd')
 squareType(c,CASIO(-2.59,2.48),[7.54,6.62],.17)
 // Q and Z, then the letters between them.
 const line=(path:string)=>{c.lineWidth=.105;c.lineCap='butt';c.lineJoin='miter';c.stroke(new Path2D(path))}
 line('M-1.87 -6.2C-2.06 -6.2 -2.18 -6.09 -2.18 -5.93S-2.06 -5.65 -1.87 -5.65S-1.56 -5.77 -1.56 -5.93S-1.68 -6.2 -1.87 -6.2ZM-1.83 -5.84L-1.5 -5.61')
 line('M1.55 -6.2H1.97L1.58 -5.65H2.04')
 spaced(c,[['U',-1.35,-.74],['A',-.66,-.02],['R',.14,.7],['T',.8,1.39]],-5.925,.66,.105)
 spaced(c,[['W',-3.14,-2.42],['A',-2.42,-1.86],['T',-1.86,-1.38],['E',-1.2,-.8],['R',-.66,-.11],['R',.22,.73],['E',.88,1.28],['S',1.42,1.9],['I',2.01,2.15],['S',2.23,2.74],['T',2.8,3.24]],6.735,.63,.12)
 // The line along the edge stands upright on its circle.
 c.font='600 .44px Arial,Helvetica,sans-serif';c.textAlign='center';c.textBaseline='middle'
 for(const [letter,x] of SMALL){const R=13.24;c.save();c.translate(x,sqrt(R*R-x*x));c.rotate(-Math.asin(x/R));c.fillText(letter,0,0);c.restore()}
}),roughness:.62,envMapIntensity:.45}))
/** The wall lies in shade. */
const wall=sharedStd({color:0x0e0f11,roughness:.6,envMapIntensity:.22})
const black=sharedStd({color:0x121315,roughness:.4,envMapIntensity:.6})
/** Clear plastic at the cut edge of the crystal, which gathers the light. */
const rim=sharedStd({color:0xd4d9dc,transparent:true,opacity:.5,roughness:.12,envMapIntensity:1.1,depthWrite:false})

/** A stick with a round end, from the middle outward. */
function stick(h:T.Object3D,half:number,length:number,tail:number,z:number,thick:number){
 const points:Pair[]=[[-half,-tail],[half,-tail]]
 for(let i=0;i<=12;i++){const a=i/12*pi;points.push([half*cos(a),length-half+half*sin(a)])}
 slab(h,points,black,z,thick,.03)
}
function buildDial(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL)
 put(p,new T.CircleGeometry(FACE,128),paper()).receiveShadow=true
 // Dark wall around the dial, up to the crystal.
 put(p,polar([[13.62,.02],[13.68,.35],[14.1,1.85],[14.2,2.05],[14.72,2.1]]),wall)
 const hour=handAt(p,'hour',.55,55.7*pi/180)
 stick(hour,.23,6.65,0,0,.12);coin(hour,black,1.1,0,.16)
 const minute=handAt(p,'minute',.95,-51.4*pi/180)
 stick(minute,.17,11.05,0,0,.12);coin(minute,black,.92,0,.16)
 const seconds=handAt(p,'seconds',1.36,145.4*pi/180)
 stick(seconds,.055,11.2,1,0,.05);slab(seconds,[[-.09,-2.8],[.09,-2.8],[.07,0],[-.07,0]],black,0,.05,.01)
 coin(seconds,black,.46,0,.16)
 coin(seconds,MAT.steelSatin,.24,.16,.05);coin(seconds,MAT.darkVoid,.1,.21,.01)
 const high=TOP-DIAL
 put(p,polar([[14.71,2.15],[14.7,high-.42],[14.62,high-.3],[14.3,high-.02]]),rim).renderOrder=1
 put(p,polar([[14.22,high-.36],[14.62,high-.34]]),rim)
 put(p,polar([[14.3,high-.02],[14.2,high],[0,high]]),MAT.crystal).renderOrder=1
}

/* ---------- Strap ---------- */

const BAR={y:18.95,z:2.15},START=17.55
/** Distances from the case: three grooves, 5.4 mm apart, and where the end between the ears becomes the full strap. */
const GROOVES=[7.35,12.75,18.15],NOTCH=3.3
const WIDTHS=curve([[NOTCH,9.45],[7,9.2],[17,8.98],[60,8.95],[400,8.95]])
const slot=()=>{
 const s=new T.Shape(),w=1.4,h=.95,r=.25
 s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h)
 s.lineTo(-w+r,h);s.quadraticCurveTo(-w,h,-w,h-r);s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h)
 return new T.ShapeGeometry(s,4)
}
/** The buckle: slim arms with a knob at the hinge, and a broad bar with a square window before it. */
const frame=(inner:number)=>{
 const s=new T.Shape(),out=inner+1,far=9.4,near=4.4
 s.moveTo(inner,-6.4);s.lineTo(out+.2,-6.4);s.lineTo(out+.45,-6);s.lineTo(out+.45,-3.6);s.lineTo(out,-3.2);s.lineTo(out,far-.7);s.quadraticCurveTo(out,far,out-.7,far)
 s.lineTo(-out+.7,far);s.quadraticCurveTo(-out,far,-out,far-.7);s.lineTo(-out,-3.2);s.lineTo(-out-.45,-3.6);s.lineTo(-out-.45,-6);s.lineTo(-out-.2,-6.4);s.lineTo(-inner,-6.4)
 s.lineTo(-inner,near);s.lineTo(inner,near);s.closePath()
 return s
}
/** The name in raised outlines. */
const name=once(()=>engraving(13,2.2,c=>{
 squareType(c,CASIO(-5.6,5.6),[.72,-.72],.42)
 c.globalCompositeOperation='destination-out'
 squareType(c,CASIO(-5.6,5.6).map(([l,a,b]):Letter=>[l,a+.12,b-.12]),[.6,-.6],.18)
},0xe0e2e6))
function strap(band:T.Object3D,a:number,b:number){
 const path=new BandPath(new T.CatmullRomCurve3([new T.Vector3(0,START,2.6),...wristCurve(a,b,BAR.y+.2,BAR.z+.1,1.35).points])),{length}=path
 const pitch=6.87,thick=2.2,before=clamp(floor((length+6.5-24)/pitch),1,6)
 const groove=(s:number)=>GROOVES.reduce((d,at)=>max(d,1-smoothstep(abs(s-at),.12,.34)),0)
 buildStrap(band,{
  path,width:18.9,buckleWidth:17.9,thick,material:blackResin(),tail:39,
  resin:{
   half:s=>s<NOTCH?EAR-.08:WIDTHS(s)-.18*groove(s),
   // Thick at the case, and thin where it bends.
   relief:(_,s)=>.55*(1-smoothstep(s,1.5,7.5))-.42*groove(s),
   steps:[NOTCH,...GROOVES],edge:.4
  },
  holes:{pitch,before,after:3,shape:slot},
  keepers:[{at:14.6,length:10.2,thick:1.3}],
  buckle:{metal:gloss,bow:()=>0,bar:4,depth:2.2,prong:2.4,frame:{shape:frame,reach:5.8,rim:.25},mark:{material:name(),w:13,h:2.2,y:8}}
 })
}

function mq24(a:number,b:number){
 const root=new T.Group()
 buildCase(root);buildBack(root);buildDial(root)
 fitBand(root,a,b,strap)
 return root
}

export const models:Models={
 'casio-mq-24':mq24
}
