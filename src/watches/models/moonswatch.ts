import * as T from 'three'
import {printWide} from '../bezel-type.ts'
import {buildLugs,traced} from '../case.ts'
import {inscription,spaced} from '../dial-print.ts'
import {box,coin,flutes,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {SCRIPT,tachymeter} from '../print/moonwatch-print.ts'
import {omega} from '../brands/omega.ts'
import {buildVelcro,canvasFabric,label,loopPile} from '../velcro.ts'
import {fitBand} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI:pi,max,min}=Math
const {lerp,smoothstep}=T.MathUtils

// Omega x Swatch Bioceramic MoonSwatch, Mission to the Moon. Measured on Swatch's front picture at 25.26 px/mm.
// It has the outline of a Moonwatch, but the registers stand at 10, 2 and 6 and the bezel is wider.

/* ---------- Print ---------- */

type Pen=(d:string)=>void
/** Strokes with an even pen in mm, Y down, in a field moved to X and Y. */
const pen=(c:CanvasRenderingContext2D,x:number,y:number,scale:number,width:number,cap:CanvasLineCap,draw:(line:Pen)=>void)=>{
 c.save();c.translate(x,y);c.scale(scale,scale)
 c.lineWidth=width;c.lineCap=cap;c.lineJoin='miter';c.miterLimit=2
 draw(d=>c.stroke(new Path2D(d)))
 c.restore()
}
/** Omega's wordmark, 5.65 wide and 1.1 high at scale 1. */
const omegaWord=(c:CanvasRenderingContext2D,x:number,y:number,scale=1)=>pen(c,x,y,scale,.17,'butt',line=>{
 line('M-1.79 0A.49 .49 0 1 0 -2.77 0A.49 .49 0 1 0 -1.79 0Z')
 line('M-1.62 .54L-1.35 -.42L-1.03 .46L-.72 -.42L-.42 .54')
 line('M.42 -.47H-.16V.47H.42M-.16 0H.4')
 line('M1.49 -.33A.49 .49 0 1 0 1.62 .04H1.1')
 line('M1.74 .54L2.23 -.46L2.75 .54M1.95 .24H2.53')
})
/** Swatch's wordmark, 4.45 wide with letters .7 high at scale 1. */
const swatchWord=(c:CanvasRenderingContext2D,x:number,y:number,scale=1,weight=.125)=>pen(c,x,y,scale,weight,'round',line=>{
 line('M-1.6 -.29H-2.02A.14 .14 0 0 0 -2.02 -.01H-1.7A.14 .14 0 0 1 -1.7 .28H-2.12')
 line('M-1.33 -.29V.1Q-1.33 .28 -1.16 .28Q-.98 .28 -.98 .1V-.29M-.98 .1Q-.98 .28 -.8 .28Q-.61 .28 -.61 .1V-.29')
 line('M.16 .28V-.29H-.1A.29 .29 0 0 0 -.1 .28H.16')
 line('M.42 -.46V.1Q.42 .28 .6 .28H.66M.42 -.29H.66')
 line('M1.36 -.17A.29 .29 0 1 0 1.36 .16')
 line('M1.62 -.46V.28M1.62 -.02Q1.62 -.29 1.87 -.29Q2.13 -.29 2.13 -.02V.28')
})
/** `MOONSWATCH` with the S of Swatch, 8 wide at scale 1. */
const moonswatch=(c:CanvasRenderingContext2D,x:number,y:number,scale=1)=>{
 c.save();c.translate(x,y);c.scale(scale,scale)
 pen(c,-3.57,0,1,.085,'butt',line=>line('M-.38 .23L-.2 -.17L0 .17L.2 -.17L.38 .23'))
 spaced(c,[['O',-3.07,-2.32],['O',-2.18,-1.41],['N',-1.25,-.68]],0,.47,.085)
 spaced(c,[['W',.36,1.28],['A',1.24,2],['T',1.96,2.49],['C',2.58,3.25],['H',3.44,3.99]],0,.47,.085)
 pen(c,-.14,0,1,.12,'butt',line=>line('M.3 -.26H-.13A.13 .13 0 0 0 -.13 0H.15A.13 .13 0 0 1 .15 .26H-.31'))
 c.restore()
}
const script=(c:CanvasRenderingContext2D,x:number,y:number,scale:number,weight:number)=>{
 c.save();c.translate(x,y);c.transform(scale,0,-.3*scale,scale*.95,0,0)
 c.lineWidth=weight/scale;c.lineJoin=c.lineCap='round'
 c.stroke(new Path2D(SCRIPT))
 c.restore()
}

/** Letters of `Mission to the Moon`: how far each one reaches, and its strokes with the baseline at 0. Capitals are 1 high. */
const ROUND:Record<string,[number,string]>={
 M:[.82,'M.05 0L.18 -.93L.42 -.12L.66 -.93L.79 0'],i:[.12,'M.06 0V-.62M.06 -.86V-.85'],s:[.34,'M.31 -.53C.2 -.68 .02 -.6 .05 -.46C.09 -.32 .34 -.33 .32 -.15C.3 .03 .08 .03 .02 -.11'],
 o:[.62,'M.31 -.62A.31 .31 0 1 0 .31 0A.31 .31 0 1 0 .31 -.62Z'],n:[.46,'M.05 0V-.62M.05 -.36C.08 -.7 .43 -.72 .43 -.36V0'],t:[.3,'M.16 0V-.86M0 -.6H.32'],
 h:[.46,'M.05 0V-.98M.05 -.36C.08 -.7 .43 -.72 .43 -.36V0'],e:[.6,'M.02 -.32H.6C.6 -.72 .02 -.74 .02 -.31C.02 .08 .47 .1 .57 -.17'],' ':[.3,'']
}
const missionLine=(c:CanvasRenderingContext2D,x:number,y:number,cap:number)=>{
 let at=0
 pen(c,x,y,cap,.115,'round',()=>{for(const letter of 'Mission to the Moon'){
  const [wide,path]=ROUND[letter]
  c.save();c.translate(at,0);c.stroke(new Path2D(path));c.restore()
  at+=wide+.155
 }})
}

/* ---------- Dial ---------- */

const DIAL=15.9,STEP=12.7
/** Radius of a register at the dial and of its flat floor, and its depth. */
const REG=4.4,FLOOR=3.55,DEEP=.45
/** Registers: middle, divisions, and the length of a short division under a number. */
const AT:Pair[]=[[-6.68,3.86],[6.68,3.86],[0,-7.71]]
const dialPrint=canvasTex(2048,2048,c=>{
 c.translate(1024,1024);c.scale(1024/DIAL,1024/DIAL)
 c.fillStyle='#050506';c.fillRect(-DIAL,-DIAL,DIAL*2,DIAL*2)
 c.fillStyle='#0e0f11';c.beginPath();c.arc(0,0,STEP,0,tau);c.fill()
 // The plate is coated with a fine grain.
 let seed=361
 const random=()=>(seed=seed*16807%2147483647)/2147483647
 for(let i=0;i<26000;i++){
  const r=STEP*Math.sqrt(random()),t=random()*tau
  c.fillStyle=random()<.5?'rgba(255,255,255,.035)':'rgba(0,0,0,.14)'
  c.fillRect(sin(t)*r,cos(t)*r,.07,.07)
 }
 const print='#e6e8ea'
 c.fillStyle=c.strokeStyle=print
 // Three divisions to a second.
 for(let i=0;i<180;i++){
  const low=Math.abs(i-90)
  if(i%15===0)c.fillRect(-.1,-15.1,.2,.36)
  else if(i%3===0){const from=low===3?14.62:low===6?13.75:13.02;c.fillRect(-.045,-15.1,.09,15.1-from)}
  else c.fillRect(-.055,-15.1,.11,.33)
  c.rotate(tau/180)
 }
 const subs:{ticks:number;short:Record<number,number>;labels:[string,number,number][]}[]=[
  {ticks:12,short:{0:4.3,3:3.88,6:3.95,9:3.88},labels:[['60',0,-2.77],['15',2.62,0],['30',0,2.87],['45',-2.42,0]]},
  {ticks:10,short:{0:4.3},labels:[['10',0,-2.45],['2',2.3,-.83],['4',1.45,1.8],['6',-1.4,1.85],['8',-2.3,-.83]]},
  {ticks:12,short:{0:4.3,4:3.88,8:3.88},labels:[['60',0,-2.87],['20',2.05,1.32],['40',-2.03,1.32]]}
 ]
 subs.forEach(({ticks,short,labels},k)=>{
  c.save();c.translate(AT[k][0],-AT[k][1])
  for(let i=0;i<ticks;i++){
   const from=short[i]??3.32
   c.save();c.rotate(i*tau/ticks)
   if(from<4.3)c.fillRect(-.055,-4.3,.11,4.3-from)
   c.restore()
  }
  for(const [text,x,y] of labels){
   c.save();c.translate(x,y)
   printWide(c,text,40,text.length===1?.98:text[0]==='1'?1.38:2.02,.95)
   c.restore()
  }
  c.restore()
 })
 omega(c,0,-10.14,1.52)
 omegaWord(c,0,-8.58)
 pen(c,0,-7.34,1,.075,'butt',line=>line('M-.22 -.22L.22 .22M.22 -.22L-.22 .22'))
 swatchWord(c,0,-6.31)
 script(c,-11.02,1.22,.0308,.1)
 moonswatch(c,6.68,2.13)
 for(const side of [-1,1]){c.save();c.rotate(-side*.111);inscription(c,side<0?'SWISS':'MADE',13.98,side<0?2.12:1.83,.42,14);c.restore()}
 // The maker's name in black on black.
 c.fillStyle='#1a1a1c'
 ;[...'SWATCH AG 2021'].forEach((letter,i)=>{
  const t=(6.5-i)*.066
  if(letter===' '||Math.abs(t)<.04)return
  c.save();c.rotate(t);inscription(c,letter,13.05,letter==='1'?.4:.5,.42,13);c.restore()
 })
})
const dialFace=sharedStd({side:T.DoubleSide,map:dialPrint,roughness:.8,metalness:0,envMapIntensity:.25})
const white=sharedStd({color:0xeceeef,roughness:.42,metalness:0,envMapIntensity:.45})

/* ---------- Case ---------- */

/** A turned part whose profile runs from the back over the outside to the front. */
const turned=(profile:Pair[])=>polar([...profile].reverse())

/** Ceramic powder in a plastic: matt, with a faint tooth. */
const bioceramic=(()=>{
 const grain=canvasTex(256,256,c=>{
  const image=c.createImageData(256,256)
  let seed=477
  for(let i=0;i<65536;i++){
   const v=110+(seed=seed*16807%2147483647)/2147483647*60
   image.data.set([v,v,v,255],i*4)
  }
  c.putImageData(image,0,0)
 })
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.repeat.set(3,3)
 grain.colorSpace=T.NoColorSpace
 // The mirrored lugs of `buildLugs` have two that face inward.
 return sharedStd({side:T.DoubleSide,color:0xbec1c4,bumpMap:grain,bumpScale:.12,roughness:.62,metalness:0,envMapIntensity:.7})
})()
const RIM=20.1
const insert=sharedStd({map:tachymeter(RIM,.14,1.1,'#f2f5f8'),roughness:.5,metalness:0,envMapIntensity:.25})
const bioEdge=sharedStd({roughness:.28,metalness:.1,envMapIntensity:.7,map:canvasTex(512,64,c=>{
 const g=c.createLinearGradient(0,64,0,0)
 for(const [at,col] of [[0,'#26292e'],[.22,'#7c828b'],[.48,'#c6ccd4'],[.68,'#dee3e9'],[.84,'#9da4ae'],[1,'#202328']] as const)g.addColorStop(at,col)
 c.fillStyle=g;c.fillRect(0,0,512,64)
})})

const side=traced([[-2,20.95],[0,21],[2,20.95],[3,20.85],[4,20.67],[5,20.45],[6,20.15],[7,19.82],[8,19.46],[10,18.69],[12,17.91],[13,17.52],[14,17.15],[15,16.8],[16,16.4],[17,15.97],[18,15.5],[19,15.05],[20,14.58],[21,14.15],[22,13.72],[23.65,12.98]])
/** The crisp edge between the outer face of a lug and the one that faces the strap. */
const facet=traced([[9,17.6],[12.5,16.2],[14,15.6],[16,14.6],[18,13.4],[20,12.3],[22,11.1],[24,10]])
const outline=(points:Pair[]):Pair[]=>[...points,...[...points].reverse().filter(([x])=>x).map(([x,y]):Pair=>[-x,y])]
const HALF=23.65,HEIGHT=13.25
const lugTop=(y:number)=>{
 const t=min(1,y/HALF)
 return 8.95-4.3*t*t-.45*t**12
}

/** Back of the case, seen from the wrist with 12 o'clock up: X to the right is toward 9. */
const BACK=17.2
const backPaint=(relief:boolean)=>canvasTex(1536,1536,c=>{
 c.translate(768,768);c.scale(768/BACK,768/BACK)
 c.fillStyle=relief?'#808080':'#bec1c4';c.fillRect(-BACK,-BACK,BACK*2,BACK*2)
 // Molded letters stand proud of the back.
 const raised=relief?'#ffffff':'#c8cbce'
 const ring=(text:string,r:number,from:number,step:number,inward:boolean,h:number)=>[...text].forEach((letter,i)=>{
  if(letter===' ')return
  c.save();c.rotate(from+i*step)
  if(letter==='·'){c.beginPath();c.arc(0,inward?-r:r,.16,0,tau);c.fill()}
  // An I is all stem, and has no width to stretch.
  else inscription(c,letter,inward?-r:r,letter==='I'?.05:h*.72,h,13)
  c.restore()
 })
 c.fillStyle=c.strokeStyle=raised
 const motto='DREAM BIG · FLY HIGHER · EXPLORE THE UNIVERSE · REACH FOR THE PLANETS · ENJOY THE MISSION '
 ring(motto,15.6,.52,(tau-1.05)/motto.length,true,1.05)
 swatchWord(c,.2,1.9,1.75,.14)
 c.lineWidth=.12;c.beginPath();c.arc(5,1.7,.62,0,tau);c.stroke();inscription(c,'R',1.7,.5,.62,15,5)
 ;['SWISS MADE','WATER-RESISTANT','DESIGN PATENTED','FOUR 4 JEWELS'].forEach((text,i)=>inscription(c,text,4.2+i*1.65,text.length*.62,.95,13))
 // The cover of the battery shows the Moon.
 c.save();c.translate(0,-8.75)
 if(relief){c.strokeStyle='#202020';c.lineWidth=.3;c.beginPath();c.arc(0,0,6,0,tau);c.stroke()}
 else{
  c.beginPath();c.arc(0,0,5.9,0,tau);c.clip()
  c.fillStyle='#b9b6ba';c.fillRect(-6,-6,12,12)
  let seed=1969
  const random=()=>(seed=seed*16807%2147483647)/2147483647
  const blot=(x:number,y:number,r:number,color:string,edge:string)=>{
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,color);g.addColorStop(.6,color);g.addColorStop(1,edge)
   c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
  }
  // Seas on the near side, then highlands and rays.
  for(const [x,y,r] of [[-2.4,-2.2,1.9],[-3.7,-.2,1.7],[-3.3,1.3,1.3],[-1.4,1.7,1.1],[.9,-2,1.15],[1.7,-.6,1.3],[2.9,.4,1],[2.3,1.2,.8],[4.1,-1.7,.75],[-1.2,-3.6,.9],[.1,-.6,.7]])
   for(let i=0;i<7;i++)blot(x+(random()-.5)*r*.9,y+(random()-.5)*r*.9,r*(.45+random()*.4),'rgba(96,94,102,.33)','rgba(96,94,102,0)')
  for(let i=0;i<900;i++){const t=random()*tau,r=6*Math.sqrt(random()),light=random()<.55;blot(cos(t)*r,sin(t)*r,.06+random()**4*.42,light?'rgba(238,236,240,.3)':'rgba(70,68,76,.22)','rgba(150,150,150,0)')}
  blot(-.6,4,.5,'rgba(255,255,255,.75)','rgba(255,255,255,0)')
  for(let i=0;i<16;i++){const t=i/16*tau+random()*.3,l=1+random()*2.4;c.strokeStyle='rgba(245,244,248,.2)';c.lineWidth=.09;c.beginPath();c.moveTo(-.6,4);c.lineTo(-.6+cos(t)*l,4+sin(t)*l);c.stroke()}
 }
 c.restore()
 if(!relief){
  c.fillStyle='#2a2b2e'
  c.save();c.translate(0,-8.75)
  ring('MISSION TO THE MOON',7.35,1.02,-.1135,false,.95)
  c.restore()
 }
})
const backFace=(()=>{
 const map=backPaint(false),bumpMap=backPaint(true)
 bumpMap.colorSpace=T.NoColorSpace
 return sharedStd({map,bumpMap,bumpScale:1.4,roughness:.62,metalness:0,envMapIntensity:.7})
})()
/** Molded on the end of the crown: Omega's letter, a cross and the S of Swatch between two lines. */
const crownFace=(()=>{
 const bumpMap=canvasTex(512,512,c=>{
  c.translate(256,256);c.scale(256/2.8,256/2.8)
  c.fillStyle='#606060';c.fillRect(-3,-3,6,6)
  c.fillStyle=c.strokeStyle='#ffffff'
  omega(c,0,-1.4,1.5)
  pen(c,0,0,1,.13,'butt',line=>line('M-.27 -.27L.27 .27M.27 -.27L-.27 .27M-2 0H-1.05M1.05 0H2'))
  pen(c,0,1.45,1,.16,'butt',line=>line('M.62 -.55H-.25A.27 .27 0 0 0 -.25 0H.28A.27 .27 0 0 1 .28 .55H-.62'))
 })
 bumpMap.colorSpace=T.NoColorSpace
 return sharedStd({color:0xbec1c4,bumpMap,bumpScale:2.4,roughness:.62,metalness:0,envMapIntensity:.7})
})()

/* ---------- Strap ---------- */

const strapPrint={
 twelve:{material:label(14,3.6,c=>{c.fillStyle=c.strokeStyle='#8f8f8f';swatchWord(c,0,.3,3,.135)}),size:[14,3.6] as Pair,at:[0,10.6] as Pair},
 six:{material:label(14,8,c=>{omega(c,0,-1.95,3.55);omegaWord(c,0,1.6,2.28)}),size:[14,8] as Pair,at:[0,11.1] as Pair},
 end:{material:label(52,12,c=>{
  script(c,-24.2,-4.6,.17,.62)
  c.fillStyle=c.strokeStyle='#a9a9a9'
  missionLine(c,-24.6,5.1,1.95)
  c.fillStyle=c.strokeStyle='#ffffff'
  moonswatch(c,13,4.35,2.82)
 }),size:[52,12] as Pair,at:[-.3,6.4] as Pair}
}
const cloth={fabric:canvasFabric(),loops:loopPile(),thread:sharedStd({color:0x0c0c0d,roughness:.55,metalness:0,envMapIntensity:.7})}

export function moonSwatch(a:number,b:number){
 const root=new T.Group()
 // Middle part, with a raised back that touches the wrist.
 const back=new T.CircleGeometry(16.7,160),{position,uv}=back.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/(BACK*2),.5+position.getY(i)/(BACK*2))
 back.rotateY(pi)
 put(root,back,backFace)
 put(root,turned([[16.7,0],[17.05,.12],[17.6,.95],[18.2,1.05],[18.7,1.35],[19.75,2.4],[20,4.2],[20,8.2],[19.8,8.45],[.01,8.45]]),bioceramic)

 buildLugs(root,{
  inner:10.15,length:HALF,clip:19.9,edge:side,
  top:lugTop,bottom:y=>2.5-1.2*(y/HALF)**1.9,
  // Two flat blocks guard the crown and end at the pushers.
  guard:{shoulder:3.3,width:y=>lerp(-.95,lerp(1.05,1.25,smoothstep(y,3.5,8.5)),smoothstep(y,3.25,3.45))*(1-smoothstep(y,8.55,8.95))},
  fall:.1,face:bioceramic,flank:bioceramic,edgeFinish:bioceramic,bevel:.1,belly:.06,
  rake:.85,lyre:{from:facet,slope:.5,finish:bioceramic}
 })

 const crown=groupAt(root,19.6,0,5.45);crown.rotation.y=pi/2
 put(crown,turned([[.01,0],[2.7,0],[2.7,.8]]),bioceramic)
 const rib=(edge:number,z:number,rise:number)=>({valley:[edge-.24,z+rise] as Pair,ridge:[edge,z] as Pair})
 flutes(crown,24,[rib(3.05,.75,-.05),rib(3.28,1,-.12),rib(3.28,3.05,.12),rib(3.08,3.35,.05)],bioceramic)
 put(crown,turned([[2.84,3.36],[2.7,3.5],[2.4,3.62]]),bioceramic)
 const cap=turned([[2.4,3.62],[1.4,3.72],[0,3.75]]),face=cap.attributes
 // The crown turns, so that its marks may stand at any angle. Omega's letter points to the dial here.
 for(let i=0;i<face.position.count;i++)face.uv.setXY(i,.5+face.position.getY(i)/5.6,.5-face.position.getX(i)/5.6)
 put(crown,cap,crownFace)

 // Plain round pushers, square to the case at 30 degrees like the registers.
 for(const sign of [1,-1]){
  const t=sign*pi/6,pusher=groupAt(root,cos(t)*18.6,sin(t)*18.6,5.45)
  pusher.rotation.order='ZYX'
  pusher.rotation.z=t;pusher.rotation.y=pi/2
  put(pusher,turned([[.01,0],[1.75,0],[1.75,2.5],[2.36,2.5],[2.42,2.6],[2.42,5.35],[2.3,5.55],[2.1,5.6],[.01,5.62]]),bioceramic)
 }

 // A grey rim carries the black insert.
 put(root,turned([[19.6,8.45],[20.3,8.8],[20.6,9.25],[20.6,10.15],[20.45,10.5],[RIM+.02,10.62]]),bioceramic)
 const bezelRing=turned([[RIM+.02,10.6],[17.5,11.02]]),ring=bezelRing.attributes
 for(let i=0;i<ring.position.count;i++)ring.uv.setXY(i,ring.position.getX(i)/(RIM*2)+.5,ring.position.getY(i)/(RIM*2)+.5)
 put(root,bezelRing,insert)
 put(root,turned([[17.5,11.02],[17.4,10.4]]),MAT.pvd)

 const dialZ=9.1
 const p=groupAt(root,0,0,dialZ),lume=MAT.mintLume
 const printed=(g:T.BufferGeometry,x=0,y=0)=>{
  const {position,uv}=g.attributes
  for(let i=0;i<position.count;i++)
   uv.setXY(i,.5+(position.getX(i)+x)/(DIAL*2),.5+(position.getY(i)+y)/(DIAL*2))
  put(p,g,dialFace,x,y).receiveShadow=true
 }
 const dial=new T.Shape()
 dial.absarc(0,0,STEP,0,tau,false)
 for(const [x,y] of AT){
  const hole=new T.Path()
  hole.absarc(x,y,REG,0,tau,true)
  dial.holes.push(hole)
 }
 printed(new T.ShapeGeometry(dial,128))
 printed(polar([[STEP,0],[STEP+.1,-.13],[DIAL,-.13]]))
 // The wall between dial and crystal, plus the bright refractive rim of the domed bio-sourced glass.
 put(p,turned([[15.4,-.13],[15.75,.5],[16.18,1.1]]),MAT.pvd)
 put(root,turned([[16.18,10.2],[16.5,10.82],[17.05,11.02],[17.44,11.04],[17.48,10.94]]),bioEdge)
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6),low=i===2||i===10||i===6?12.95:i?11.73:11.7,high=i?14.55:14.45
  box(holder,lume,0,(low+high)/2,.0,.72,high-low,.2,.07)
  if(!i)for(const x of [-.82,.82])coin(holder,lume,.34,.0,.1,x,12)
 }
 AT.forEach(([x,y],k)=>{
  printed(polar([[0,-DEEP],[FLOOR,-DEEP],[FLOOR+.1,-DEEP+.02],[REG,0]]),x,y)
  const hand=k===2?handAt(p,'seconds',.22,0,x,y):groupAt(p,x,y,.22)
  slab(hand,outline([[.17,0],[.17,3.6],[.07,3.75],[.07,4.12],[0,4.15]]),white,.02,.1,.015)
  coin(p,white,.64,-DEEP,.68,x,y)
  coin(p,MAT.steel,.27,.38,.04,x,y)
  coin(p,MAT.darkVoid,.11,.42,.02,x,y)
 })

 for(const [name,z,angle,tip,half,from,to] of [['hour',.66,57.6,9.05,.5,1.95,7.85],['minute',1.1,-47.9,13.3,.44,1.95,12.25]] as const){
  const hand=handAt(p,name,z,angle*pi/180)
  slab(hand,outline([[half*.92,0],[half,to+.1],[0,tip]]),white,.02,.15,.02)
  box(hand,lume,0,(from+to)/2,.21,half*1.02,to-from,.05,.01)
  coin(hand,white,name==='hour'?1.45:1.2,0,.17)
 }
 const chrono=groupAt(p,0,0,1.56)
 slab(chrono,outline([[.28,0],[.62,-5.15],[0,-5.75]]),white,.02,.09,.015)
 slab(chrono,outline([[.17,0],[.1,5.15],[.55,5.95],[.1,8.1],[.05,13.8]]),white,.02,.09,.015)
 slab(chrono,[[-.34,6],[0,5.6],[.34,6],[0,7.5]],lume,.1,.035,.01)
 coin(p,white,.68,.42,1.29)
 coin(p,MAT.steel,.3,1.71,.05)
 coin(p,MAT.darkVoid,.1,1.76,.02)

 // A box-shaped crystal with a steep edge.
 const top=HEIGHT-dialZ
 put(p,grid(320,40,(u,v)=>{
  const t=u*tau,r=17.38*v
  return [sin(t)*r,cos(t)*r,top-.85*v*v-1.7*max(0,(v-.87)/.13)**2.4]
 }),MAT.crystal).renderOrder=1

 fitBand(root,a,b,(band,a,b)=>buildVelcro(band,{
  a,b,bar:[21.1,3.5],width:20,pad:3,thick:1.9,short:25,patch:20.5,length:196,
  seam:{half:8.6,from:2.9,to:17.4},ring:{width:25.3,length:6,wire:[2.6,2.1],at:20.9},
  ...cloth,ringMaterial:bioceramic,print:strapPrint
 }))
 return root
}

export const models:Models={
 'swatch-moonswatch-moon':moonSwatch
}
