import * as T from 'three'
import {oyster} from '../../bracelet-styles.ts'
import {figures,windowTex} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving,fold} from '../../clasp.ts'
import type {ClaspStyle} from '../../clasp.ts'
import {inscription} from '../../dial-print.ts'
import {box,coin,flutes,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {MAT,canvasTex,dialCanvas,once,sharedStd} from '../../materials.ts'
import {ceramic,metal} from '../../metal.ts'
import {fitBand} from '../../wrist.ts'

const {PI:pi,sin,cos,pow,min,max,abs}=Math
const polish=metal('steel','polish'),satin=metal('steel','satin'),handMetal=metal('steel','hand')
const turned=metal('steel','turned'),blued=metal('blued','polish'),gold=metal('yellowGold','polish')
const blackCeramic=ceramic(0x050608)
const redPaint=sharedStd({color:0xc81e28,roughness:.32,metalness:.06,envMapIntensity:.3})
const blackEnamel=sharedStd({color:0x0c0e11,roughness:.24,metalness:.05,envMapIntensity:.28})
const dateBevelMat=sharedStd({color:0xe5e7ea,roughness:.46,metalness:.08,envMapIntensity:.26})
const rubyMat=sharedStd({color:0xb81048,roughness:.18,metalness:.1,envMapIntensity:.6})

// Measured on Zenith's 2000x2000 front cutout (03.3100.3600/69.M3100, 21.268 px/mm).
const HALF_W=20.50,HALF_L=23.60,THICK=13.60,LUG_W=20,CLASP_W=16
const DIAL_Z=9.45,DIAL_R=15.55
const SUB_R=5.04,SUB_X=7.00,SUB_Y6=6.91
const DATE_R=12.38,DATE_ANG=-pi/4,DATE_W=2.12,DATE_H=2.12

const caseEdge=traced([
 [0,20.50],[2,20.43],[4,20.12],[6,19.61],[8,18.90],[10,17.91],
 [12,16.72],[14,15.87],[16,15.07],[18,14.29],[20,13.61],[21.5,13.07],[22.5,12.37],[HALF_L,10.58]
])
const lugFacet=traced([[7,19.1],[10,17.35],[13,15.2],[16,13.65],[19,12.35],[21.5,11.6],[HALF_L,10.35]])
const lugTop=(y:number)=>{
 const t=min(1,abs(y)/HALF_L)
 return 9.12-4.15*pow(t,2.15)-.55*pow(t,14)
}
const lugBot=(y:number)=>2.70-1.50*(y/HALF_L)**2

/** 5-point Zenith star vertices centered at (0,0), pointing toward +Y (or -Y if flip=-1). */
function starPoints(rOut:number,rIn:number,flip=1):Pair[]{
 const pts:Pair[]=[]
 for(let i=0;i<10;i++){
  const a=i*pi/5,r=i%2?rIn:rOut
  pts.push([sin(a)*r,flip*cos(a)*r])
 }
 return pts
}

/** 2D Zenith star path on canvas (canvas Y down, top point upward). */
function paintStar(c:CanvasRenderingContext2D,cx:number,cy:number,rOut:number,rIn:number,stroke=false){
 c.beginPath()
 for(let i=0;i<10;i++){
  const a=i*pi/5,r=i%2?rIn:rOut
  const x=cx+sin(a)*r,y=cy-cos(a)*r
  if(i)c.lineTo(x,y); else c.moveTo(x,y)
 }
 c.closePath()
 if(stroke)c.stroke(); else c.fill()
}

/** Faceted 3D 5-point metallic Zenith star (pyramidal crest catching overhead & directional light). */
function appliedStar(parent:T.Object3D,rOut:number,rIn:number,h:number,mat:T.Material,x=0,y=0,z=0){
 const pts=starPoints(rOut,rIn,1)
 const pos:number[]=[]
 for(let i=0;i<10;i++){
  const [x0,y0]=pts[i],[x1,y1]=pts[(i+1)%10]
  // Faceted top ridge triangles from center peak down to outer perimeter (CCW for +Z normal).
  pos.push(0,0,h, x1,y1,0, x0,y0,0)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.computeVertexNormals()
 const m=put(parent,g,mat,x,y,z)
 m.castShadow=false
 return m
}

/** Squared-off Eurostile/Microgramma bezel digits matching Chronomaster Sport's ceramic bezel. */
function drawBezelDigit(c:CanvasRenderingContext2D,ch:string,x:number,y:number,w:number,h:number,lw:number){
 const hw=w/2,hh=h/2,r=min(hw*.52,hh*.36)
 c.save(); c.translate(x,y)
 c.lineWidth=lw; c.lineCap='butt'; c.lineJoin='round'
 const rrect=(x0:number,y0:number,x1:number,y1:number,rad:number)=>{
  c.beginPath(); c.moveTo(x0+rad,y0); c.lineTo(x1-rad,y0)
  c.quadraticCurveTo(x1,y0,x1,y0+rad); c.lineTo(x1,y1-rad)
  c.quadraticCurveTo(x1,y1,x1-rad,y1); c.lineTo(x0+rad,y1)
  c.quadraticCurveTo(x0,y1,x0,y1-rad); c.lineTo(x0,y0+rad)
  c.quadraticCurveTo(x0,y0,x0+rad,y0); c.closePath(); c.stroke()
 }
 if(ch==='0'){
  rrect(-hw,-hh,hw,hh,r)
 }else if(ch==='1'){
  c.beginPath(); c.moveTo(-hw*.45,-hh+h*.18); c.lineTo(0,-hh); c.lineTo(0,hh); c.stroke()
 }else if(ch==='2'){
  c.beginPath()
  c.moveTo(-hw,-hh+r); c.quadraticCurveTo(-hw,-hh,-hw+r,-hh); c.lineTo(hw-r,-hh)
  c.quadraticCurveTo(hw,-hh,hw,-hh+r); c.lineTo(hw,-r*.2)
  c.quadraticCurveTo(hw,0,hw-r,0); c.lineTo(-hw+r,0)
  c.quadraticCurveTo(-hw,0,-hw,r*.8); c.lineTo(-hw,hh); c.lineTo(hw+lw*.12,hh); c.stroke()
 }else if(ch==='3'){
  c.beginPath()
  c.moveTo(-hw,-hh+r*.7); c.quadraticCurveTo(-hw,-hh,-hw+r,-hh); c.lineTo(hw-r,-hh)
  c.quadraticCurveTo(hw,-hh,hw,-hh+r); c.lineTo(hw,-r*.6); c.quadraticCurveTo(hw,0,hw-r,0)
  c.lineTo(-hw*.2,0); c.moveTo(hw-r,0); c.quadraticCurveTo(hw,0,hw,r*.6)
  c.lineTo(hw,hh-r); c.quadraticCurveTo(hw,hh,hw-r,hh); c.lineTo(-hw+r,hh)
  c.quadraticCurveTo(-hw,hh,-hw,hh-r*.7); c.stroke()
 }else if(ch==='4'){
  c.beginPath()
  c.moveTo(hw*.32,hh); c.lineTo(hw*.32,-hh); c.lineTo(-hw,hh*.30); c.lineTo(hw,hh*.30); c.stroke()
 }else if(ch==='5'){
  c.beginPath()
  c.moveTo(hw,-hh); c.lineTo(-hw,-hh); c.lineTo(-hw,-hh*.06); c.lineTo(hw-r,-hh*.06)
  c.quadraticCurveTo(hw,-hh*.06,hw,r*.55); c.lineTo(hw,hh-r)
  c.quadraticCurveTo(hw,hh,hw-r,hh); c.lineTo(-hw+r,hh)
  c.quadraticCurveTo(-hw,hh,-hw,hh-r*.7); c.stroke()
 }else if(ch==='6'){
  c.beginPath()
  c.moveTo(hw,-hh+r*.6); c.quadraticCurveTo(hw,-hh,hw-r,-hh); c.lineTo(-hw+r,-hh)
  c.quadraticCurveTo(-hw,-hh,-hw,-hh+r); c.lineTo(-hw,hh-r)
  c.quadraticCurveTo(-hw,hh,-hw+r,hh); c.lineTo(hw-r,hh)
  c.quadraticCurveTo(hw,hh,hw,hh-r); c.lineTo(hw,r*.55)
  c.quadraticCurveTo(hw,-hh*.06,hw-r,-hh*.06); c.lineTo(-hw,-hh*.06); c.stroke()
 }else if(ch==='7'){
  c.beginPath(); c.moveTo(-hw,-hh); c.lineTo(hw,-hh); c.lineTo(-hw*.15,hh); c.stroke()
 }else if(ch==='8'){
  rrect(-hw,-hh,hw,0,r*.85); rrect(-hw,0,hw,hh,r*.85)
 }else if(ch==='9'){
  c.beginPath()
  c.moveTo(-hw,hh-r*.6); c.quadraticCurveTo(-hw,hh,-hw+r,hh); c.lineTo(hw-r,hh)
  c.quadraticCurveTo(hw,hh,hw,hh-r); c.lineTo(hw,-hh+r)
  c.quadraticCurveTo(hw,-hh,hw-r,-hh); c.lineTo(-hw+r,-hh)
  c.quadraticCurveTo(-hw,-hh,-hw,-hh+r); c.lineTo(-hw,-r*.55)
  c.quadraticCurveTo(-hw,hh*.06,-hw+r,hh*.06); c.lineTo(hw,hh*.06); c.stroke()
 }
 c.restore()
}

function drawBezelPair(c:CanvasRenderingContext2D,pair:string,h:number,lw:number){
 const w0=pair[0]==='1'?h*.38:h*.92,w1=h*.92,gap=h*.22,tot=w0+gap+w1
 drawBezelDigit(c,pair[0],-tot/2+w0/2,0,w0,h,lw)
 drawBezelDigit(c,pair[1],tot/2-w1/2,0,w1,h,lw)
}

/** Crisp wide geometric ZENITH wordmark matching the dial in 03.3100.3600/69.M3100. */
function drawZenithWordmark(c:CanvasRenderingContext2D,y:number,totalW:number,h:number){
 const lw=h*.20,hh=h/2,charW=h*1.04
 // 6 letters: Z E N I T H with distinctive Zenith spacing (I narrower).
 const widths=[charW,charW*.96,charW*1.05,lw*1.2,charW*.98,charW*1.02]
 const sumW=widths.reduce((a,b)=>a+b,0),gap=(totalW-sumW)/5
 let x=-totalW/2
 c.save(); c.strokeStyle=c.fillStyle; c.lineWidth=lw; c.lineCap='butt'; c.lineJoin='miter'
 const letters=['Z','E','N','I','T','H']
 letters.forEach((ch,i)=>{
  const w=widths[i],cx=x+w/2,x0=x+lw/2,x1=x+w-lw/2,y0=y-hh+lw/2,y1=y+hh-lw/2
  c.beginPath()
  if(ch==='Z'){
   c.moveTo(x,y0); c.lineTo(x+w,y0); c.moveTo(x+w-lw*.4,y0); c.lineTo(x+lw*.4,y1); c.moveTo(x,y1); c.lineTo(x+w,y1)
  }else if(ch==='E'){
   c.moveTo(x+w,y0); c.lineTo(x0,y0); c.lineTo(x0,y1); c.lineTo(x+w,y1)
   c.moveTo(x0,y); c.lineTo(x+w*.86,y)
  }else if(ch==='N'){
   c.moveTo(x0,y+hh); c.lineTo(x0,y0); c.lineTo(x1,y1); c.lineTo(x1,y-hh)
  }else if(ch==='I'){
   c.moveTo(cx,y-hh); c.lineTo(cx,y+hh)
  }else if(ch==='T'){
   c.moveTo(x,y0); c.lineTo(x+w,y0); c.moveTo(cx,y0); c.lineTo(cx,y+hh)
  }else if(ch==='H'){
   c.moveTo(x0,y-hh); c.lineTo(x0,y+hh); c.moveTo(x1,y-hh); c.lineTo(x1,y+hh); c.moveTo(x0,y); c.lineTo(x1,y)
  }
  c.stroke()
  x+=w+gap
 })
 c.restore()
}

/** High-resolution black ceramic 1/10th-second bezel surface with metallic engraved markings. */
const bezelMaterial=once(()=>{
 const R=20.4
 const paint=(c:CanvasRenderingContext2D,ink:string,bg:string)=>{
  c.fillStyle=bg; c.fillRect(-R,-R,R*2,R*2)
  c.fillStyle=c.strokeStyle=ink
  // 100 subdivisions: round dots at every whole second (i%10===0), long ticks at 0.5s (i%10===5), short ticks elsewhere.
  for(let i=0;i<100;i++){
   c.save(); c.rotate(i*tau/100)
   if(i%10===0){
    c.beginPath(); c.arc(0,-17.46,.31,0,tau); c.fill()
   }else if(i%10===5){
    c.fillRect(-.105,-18.28,.21,1.12)
   }else{
    c.fillRect(-.075,-17.88,.15,.60)
   }
   c.restore()
  }
  // Engraved numerals at 0s (10) and 2s..9s (02..09); 04/05/06 read upright along the bottom arc.
  const nums:[number,string,boolean][]=[
   [0,'10',false],[2,'02',false],[3,'03',false],
   [4,'04',true],[5,'05',true],[6,'06',true],
   [7,'07',false],[8,'08',false],[9,'09',false]
  ]
  for(const [sec,txt,flip] of nums){
   c.save()
   c.rotate(sec*tau/10)
   c.translate(0,-19.16)
   if(flip)c.rotate(pi)
   drawBezelPair(c,txt,1.06,.19)
   c.restore()
  }
  // 1/10TH OF A SECOND arc from ~13 deg to ~60 deg CW.
  const arcText=(str:string,startDeg:number,stepDeg:number,h:number,r:number,weight:number)=>{
   for(let i=0;i<str.length;i++){
    const ch=str[i]
    if(ch===' ')continue
    const deg=startDeg+i*stepDeg
    c.save(); c.rotate(deg*pi/180); c.translate(0,-r)
    if(ch==='/'){
     c.lineWidth=h*.14; c.beginPath(); c.moveTo(-h*.24,h*.48); c.lineTo(h*.24,-h*.48); c.stroke()
    }else if(ch>='0'&&ch<='9'){
     drawBezelDigit(c,ch,0,0,ch==='1'?h*.38:h*.72,h,h*.16)
    }else{
     inscription(c,ch,0,h*.64,h,weight)
    }
    c.restore()
   }
  }
  arcText('1/10',14.8,2.75,.90,19.18,16)
  arcText('TH',25.4,1.85,.48,19.44,17)
  arcText('OF A SECOND',30.8,2.55,.84,19.18,16)
 }
 const map=dialCanvas(4096,R,c=>paint(c,'#eef0f2','#090a0c'))
 const rough=dialCanvas(2048,R,c=>paint(c,'#606060','#161616'))
 return sharedStd({map,roughnessMap:rough,roughness:1,metalness:.10,envMapIntensity:.95})
})

/** Matte white dial + 300-tick 1/5s outer track + overlapping tri-color snailed subdials + typography. */
const dialMaterial=once(()=>sharedStd({
 roughness:.56,metalness:.02,envMapIntensity:.20,
 map:dialCanvas(3072,DIAL_R,c=>{
  // Crisp matte white lacquered dial ground.
  const bg=c.createRadialGradient(-3,-4,0,0,0,DIAL_R*1.1)
  bg.addColorStop(0,'#fdfefe'); bg.addColorStop(.65,'#f7f8f9'); bg.addColorStop(1,'#eef0f2')
  c.fillStyle=bg; c.fillRect(-DIAL_R,-DIAL_R,DIAL_R*2,DIAL_R*2)

  // 300-division 1/5th-second perimeter track (matching 36,000 vph = 5 Hz beat rate).
  c.fillStyle='#141618'
  for(let i=0;i<300;i++){
   c.save(); c.rotate(i*tau/300)
   if(i%5===0)c.fillRect(-.075,-15.16,.150,1.06)
   else c.fillRect(-.040,-15.16,.080,.58)
   c.restore()
  }

  // Three overlapping El Primero tri-color snailed subdials in exact A386 overlap order:
  // 1) 9h Light Grey (running seconds), 2) 6h Anthracite Dark Grey (60m counter), 3) 3h Deep Blue (60s counter).
  const subdials:{
   x:number;y:number;base:string;grooveDark:string;grooveLight:string;rimShadow:string
   labels:[number,string][]
  }[]=[
   {
    x:-SUB_X,y:0,base:'#bdbcb9',grooveDark:'rgba(110,108,106,.30)',grooveLight:'rgba(242,241,239,.38)',
    rimShadow:'rgba(70,70,70,.32)',labels:[[0,'60'],[120,'20'],[240,'40']]
   },
   {
    x:0,y:SUB_Y6,base:'#5c5e61',grooveDark:'rgba(28,30,32,.36)',grooveLight:'rgba(148,151,155,.28)',
    rimShadow:'rgba(20,22,24,.45)',labels:[[90,'15'],[180,'30'],[270,'45']]
   },
   {
    x:SUB_X,y:0,base:'#1b4368',grooveDark:'rgba(8,24,42,.40)',grooveLight:'rgba(76,126,168,.30)',
    rimShadow:'rgba(8,20,34,.45)',labels:[[0,'60'],[120,'20'],[240,'40']]
   }
  ]

  for(const sd of subdials){
   c.save(); c.translate(sd.x,sd.y)
   c.beginPath(); c.arc(0,0,SUB_R,0,tau); c.clip()
   c.fillStyle=sd.base; c.fillRect(-SUB_R,-SUB_R,SUB_R*2,SUB_R*2)
   // Subtle metallic conic sheen matching real snailed guilloché subdials.
   const sheen=c.createConicGradient(-.6,0,0)
   sheen.addColorStop(0,'rgba(255,255,255,.11)'); sheen.addColorStop(.25,'rgba(0,0,0,.09)')
   sheen.addColorStop(.5,'rgba(255,255,255,.10)'); sheen.addColorStop(.75,'rgba(0,0,0,.09)')
   sheen.addColorStop(1,'rgba(255,255,255,.11)')
   c.fillStyle=sheen; c.fillRect(-SUB_R,-SUB_R,SUB_R*2,SUB_R*2)

   // Fine concentric snailing grooves.
   c.lineWidth=.032
   for(let r=.45;r<SUB_R-.08;r+=.125){
    c.strokeStyle=sd.grooveDark; c.beginPath(); c.arc(0,0,r,0,tau); c.stroke()
    c.strokeStyle=sd.grooveLight; c.beginPath(); c.arc(0,0,r+.045,0,tau); c.stroke()
   }

   // Recessed rim drop-shadow along top-left arc so each subdial reads stepped into the dial.
   c.strokeStyle=sd.rimShadow; c.lineWidth=.16
   c.beginPath(); c.arc(.04,.05,SUB_R-.04,0,tau); c.stroke()

   // Crisp white 60-division subdial track.
   c.fillStyle='#f6f7f8'
   for(let i=0;i<60;i++){
    // Leave clean gaps around the printed numeral zones if overlapping, except keep ticks tight along the rim.
    c.save(); c.rotate(i*tau/60)
    const major=i%5===0
    c.fillRect(major?-.055:-.032,-SUB_R+.14,major?.11:.064,major?.82:.48)
    c.restore()
   }

   // Upright printed white subdial numerals positioned cleanly inside the snailed track.
   c.fillStyle='#f8f9fa'; c.strokeStyle='#f8f9fa'
   for(const [deg,txt] of sd.labels){
    const a=deg*pi/180,nr=2.72
    const nx=sin(a)*nr,ny=-cos(a)*nr
    inscription(c,txt,ny,1.24,.76,17,nx)
   }
   c.restore()
  }

  // Dial signatures: ZENITH, EL PRIMERO, 36 000 VpH, SWISS MADE.
  c.fillStyle=c.strokeStyle='#15171a'
  drawZenithWordmark(c,-7.10,7.72,.94)
  inscription(c,'EL PRIMERO',-5.50,5.96,.62,24)
  // 36 000 VpH (with authentic mixed-case 'p').
  c.font='700 0.68px Arial, sans-serif'; c.textAlign='center'; c.textBaseline='middle'
  c.fillText('36 000 VpH',0,-4.34)
  for(const side of [-1,1]){
   c.save(); c.rotate(-side*.160)
   inscription(c,side<0?'SWISS':'MADE',13.76,1.88,.42,22)
   c.restore()
  }
 })
}))

/** 4:30 recessed white date wheel painted via windowTex so Local time turns it to today. */
const dateMaterial=once(()=>sharedStd({
 roughness:.50,metalness:.02,envMapIntensity:.22,
 map:windowTex(2.4,2.4,{date:8},(c,roll)=>{
  c.fillStyle='#fafbfc'; c.fillRect(-1.2,-1.2,2.4,2.4)
  c.strokeStyle='#111316'
  roll('date',[-1.1,-1.1,2.2,2.2],value=>figures(c,value,{x:0,y:.02,height:1.62,pen:.26,one:1.02,two:1.58}),'down')
 })
}))

/** Brushed stainless steel rehaut ring rising smoothly from the white dial to the sapphire crystal. */
const rehautMat=once(()=>sharedStd({
 side:T.DoubleSide,metalness:.26,roughness:.36,envMapIntensity:.72,
 map:canvasTex(512,64,c=>{
  const g=c.createLinearGradient(0,0,0,64)
  g.addColorStop(0,'#dcdfe3'); g.addColorStop(.4,'#b9bdc3'); g.addColorStop(1,'#878b92')
  c.fillStyle=g; c.fillRect(0,0,512,64)
 })
}))

/** Engraved caseback text (100M, CHRONOMASTER, 03.3100.3600) around the steel display ring. */
const backRingEngraving=once(()=>engraving(38,38,c=>{
 c.fillStyle='#3b3d42'
 const arc=(str:string,centerDeg:number,stepDeg:number,r:number,h:number,flip=false)=>{
  const n=str.length
  for(let i=0;i<n;i++){
   const ch=str[i]
   if(ch===' ')continue
   const off=(i-(n-1)/2)*stepDeg*(flip?-1:1)
   c.save(); c.rotate((centerDeg+off)*pi/180); c.translate(0,-r)
   if(flip)c.rotate(pi)
   if(ch==='.'){c.beginPath(); c.arc(0,h*.36,h*.11,0,tau); c.fill()}
   else inscription(c,ch,0,h*.64,h,16)
   c.restore()
  }
 }
 // Back is rotated Y=pi so +X on back is 9h, -X is 3h (crown). Match 11_exquisit.jpg:
 // 100M near 3h crown, CHRONOMASTER near 12h, 03.3100.3600 near 6h.
 arc('100M',-90,4.8,16.15,1.02,false)
 arc('CHRONOMASTER',0,4.1,16.15,1.02,false)
 arc('03.3100.3600',180,4.1,16.15,1.02,true)
}))

/** Detailed El Primero 3600 movement baseplate + bridges + gears under the 3D star rotor. */
const movementPlate=once(()=>sharedStd({
 roughness:.42,metalness:.55,envMapIntensity:.75,
 map:dialCanvas(1024,14.2,c=>{
  c.fillStyle='#787b82'; c.fillRect(-14.2,-14.2,28.4,28.4)
  // Circular graining / perlage recesses in the mainplate.
  for(let r=1.8;r<13.8;r+=1.4){
   const n=Math.max(6,Math.round(tau*r/1.35))
   for(let i=0;i<n;i++){
    const a=i*tau/n
    c.strokeStyle='rgba(255,255,255,.16)'; c.lineWidth=.08
    c.beginPath(); c.arc(cos(a)*r,sin(a)*r,.62,0,tau); c.stroke()
   }
  }
  // Openworked skeletonized grey bridges matching El Primero 3600 architecture.
  const bridge=(pts:Pair[],col='#b9bcc2')=>{
   c.fillStyle=col; c.strokeStyle='#4c4f55'; c.lineWidth=.14
   c.beginPath(); pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y)); c.closePath()
   c.fill(); c.stroke()
  }
  bridge([[-11,-5],[-6,-11],[4,-12],[9,-7],[5,-2],[-5,-1]],'#c4c7cc')
  bridge([[6,-4],[12,1],[11,8],[5,11],[2,5]],'#b7bac0')
  bridge([[-12,2],[-9,10],[-2,12],[0,6],[-6,2]],'#aeb1b8')
  // Exposed toothed gear wheels & rubies painted on lower deck.
  const gear=(gx:number,gy:number,gr:number,col:string)=>{
   c.fillStyle=col; c.strokeStyle='#555860'; c.lineWidth=.10
   c.beginPath(); c.arc(gx,gy,gr,0,tau); c.fill(); c.stroke()
   c.fillStyle='#5c5f66'; c.beginPath(); c.arc(gx,gy,gr*.68,0,tau); c.fill()
   c.strokeStyle=col; c.lineWidth=.36
   for(let i=0;i<5;i++){
    const a=i*tau/5
    c.beginPath(); c.moveTo(gx,gy); c.lineTo(gx+cos(a)*gr*.92,gy+sin(a)*gr*.92); c.stroke()
   }
   c.fillStyle='#a81848'; c.beginPath(); c.arc(gx,gy,.42,0,tau); c.fill()
  }
  gear(-4.8,-5.2,3.4,'#dadce0')
  gear(1.2,-4.0,2.8,'#cfd2d8')
  gear(5.2,3.6,2.6,'#d6c48a')
  gear(-5.0,4.8,2.4,'#c8cbd2')
  // Engraved bridge inscriptions: EL PRIMERO 3600 & 35 JEWELS.
  c.fillStyle='#35383e'; c.font='600 0.72px Arial, sans-serif'; c.textAlign='center'; c.textBaseline='middle'
  c.save(); c.translate(-6.2,-6.8); c.rotate(-.72); c.fillText('EL PRIMERO 3600',0,0); c.restore()
  c.save(); c.translate(7.4,-4.4); c.rotate(.88); c.fillText('35 JEWELS',0,0); c.restore()
  // Blued screws & ruby chatons.
  for(const [sx,sy] of [[-8.2,-2.2],[-2.8,-9.2],[4.6,-8.6],[8.8,.4],[7.2,6.4],[-2.2,9.2],[-8.6,5.8]]){
   c.fillStyle='#244b8a'; c.beginPath(); c.arc(sx,sy,.58,0,tau); c.fill()
   c.strokeStyle='#88aee8'; c.lineWidth=.10; c.beginPath(); c.moveTo(sx-.45,sy-.2); c.lineTo(sx+.45,sy+.2); c.stroke()
  }
 })
}))

/** Engraved outer weight band of the openworked Zenith star oscillating rotor. */
const rotorArcMat=once(()=>sharedStd({
 roughness:.30,metalness:.78,envMapIntensity:1.15,
 map:dialCanvas(1024,13.6,c=>{
  c.fillStyle='#cfd2d6'; c.fillRect(-13.6,-13.6,27.2,27.2)
  // Fine brushed radial grain along the rotor mass.
  c.strokeStyle='rgba(80,84,90,.16)'; c.lineWidth=.05
  for(let r=9.8;r<13.5;r+=.16){c.beginPath(); c.arc(0,0,r,0,tau); c.stroke()}
  // EL PRIMERO   ZENITH MANUFACTURE   SWISS MADE reading left-to-right along the bottom rotor arc.
  c.fillStyle='#2a2c30'
  const text='EL PRIMERO   ZENITH MANUFACTURE   SWISS MADE'
  const n=text.length,step=-3.25
  for(let i=0;i<n;i++){
   const ch=text[i]
   if(ch===' ')continue
   const deg=(i-(n-1)/2)*step
   c.save(); c.rotate(deg*pi/180); c.translate(0,11.65)
   inscription(c,ch,0,.58,.82,18)
   c.restore()
  }
 })
}))

/** Clasp safety-catch stamped Zenith star decal. */
const claspStarStamp=once(()=>engraving(4.8,4.8,c=>{
 c.fillStyle='#46484c'
 paintStar(c,0,0,1.72,.66,false)
}))

/** Zenith Chronomaster Sport folding clasp with brushed flip-lock safety catch & stamped Zenith star. */
const zenithClasp:ClaspStyle={half:16.0,build(space){
 const w=space.width/2+.42,{top}=space,low=space.low+.45
 const joint=7.6,end=16.8
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 // Sleek flat brushed top cover with polished chamfered side flanks.
 cover.tile({x:[-w,w],s:[-end,joint-.08],top:top+.66,low,face:satin,edge:polish,bevel:.24})
 // Stepped-down under-nose hidden beneath the flip-lock catch (revealed as catch flips open).
 cover.tile({x:[-w+.6,w-.6],s:[joint-.4,end-1.4],top:top+.22,low,face:satin,edge:polish,bevel:.12})
 cover.done()
 // Flip-lock safety catch hinged at the 6 o'clock end (negative open angle flips outward away from wrist).
 const lock=space.piece('clasp-lock',6,end,top,-1.9)
 for(const side of [-1,1])lock.tile({x:side<0?[-w,-w+.58]:[w-.58,w],s:[joint+.06,end],top:top+.66,low,face:satin,edge:polish,bevel:.14})
 lock.tile({x:[-w+.52,w-.52],s:[joint+.06,end],top:top+.68,low:top+.28,face:satin,edge:polish,bevel:.22})
 lock.decal(claspStarStamp(),4.8,4.8,(joint+end)/2-.2,top+.68)
 lock.done()
 fold(space,[end*.4,1.3],[-end*.88,.9],[end*.88,.5])
}}

/** Exhibition sapphire caseback with 4 slotted screws, engraved steel ring, and 3D El Primero 3600 star rotor. */
function exhibitionBack(root:T.Group){
 const back=groupAt(root,0,0,0)
 back.rotation.y=pi
 // Outer brushed & polished steel exhibition ring (local Z negative points into the watch case).
 put(back,polar([[14.15,-.32],[14.35,-.02],[14.65,0],[17.95,0],[18.35,-.14],[19.55,-1.85],[20.30,-2.65],[14.15,-2.65]]),satin)
 put(back,polar([[14.15,-.32],[14.35,-.02],[14.65,0],[15.10,0]]),polish)
 put(back,polar([[17.80,0],[18.35,-.14],[19.25,-1.35]]),polish)
 // Engraved caseback ring text.
 put(back,new T.RingGeometry(14.7,17.8,128),backRingEngraving(),0,0,.02).castShadow=false
 // 4 slotted caseback screws at +-45, +-135 deg.
 for(let i=0;i<4;i++){
  const a=(i+.5)*pi/2,sx=cos(a)*16.50,sy=sin(a)*16.50
  coin(back,MAT.darkVoid,1.02,-.06,.08,sx,sy)
  coin(back,polish,.88,-.02,.10,sx,sy)
  box(groupAt(back,sx,sy,.09,a+.4),MAT.darkVoid,0,0,0,1.45,.18,.04,.01)
 }
 // Movement interior deck & 3D El Primero 3600 features.
 put(back,new T.CircleGeometry(14.15,128),movementPlate(),0,0,-1.72).castShadow=false
 // 3D blued steel 9-pillar column wheel (signature El Primero 3600 feature).
 const cw=groupAt(back,-3.8,-2.4,-1.52)
 put(cw,new T.CylinderGeometry(1.65,1.65,.38,18).rotateX(pi/2),blued,0,0,.19)
 for(let i=0;i<9;i++){
  const a=i*tau/9+.12
  put(groupAt(cw,cos(a)*1.38,sin(a)*1.38,.36,a),new T.BoxGeometry(.24,.16,.28),blued)
 }
 put(cw,new T.CylinderGeometry(.58,.58,.16,12).rotateX(pi/2),polish,0,0,.44)
 // 3D golden 3-spoke balance wheel with red ruby shock jewel (low-poly hub avoids false small-hand detection).
 const bw=groupAt(back,4.4,-3.8,-1.44)
 const wheelShape=new T.Shape()
 wheelShape.absarc(0,0,3.25,0,tau,false)
 for(let i=0;i<3;i++){
  const a0=i*tau/3+.14,a1=(i+1)*tau/3-.14,hole=new T.Path()
  hole.absarc(0,0,2.85,a0,a1,false)
  hole.absarc(0,0,.85,a1,a0,true)
  hole.closePath()
  wheelShape.holes.push(hole)
 }
 put(bw,new T.ExtrudeGeometry(wheelShape,{depth:.16,bevelEnabled:false,curveSegments:48}),gold,0,0,.06)
 put(bw,new T.CylinderGeometry(.76,.76,.30,12).rotateX(pi/2),polish,0,0,.21)
 put(bw,new T.CylinderGeometry(.36,.36,.08,10).rotateX(pi/2),rubyMat,0,0,.38)
 // 3D Openworked Zenith Star oscillating rotor (lower half + open 5-point star + 4 downward spokes + bearing hub).
 const rotor=groupAt(back,0,0,-1.02)
 // Heavy semi-circular outer mass arc with engraved lettering.
 const rimShape=new T.Shape()
 rimShape.absarc(0,0,13.45,pi-.05,tau+.05,false)
 rimShape.absarc(0,0,10.05,tau+.05,pi-.05,true)
 rimShape.closePath()
 const rimGeo=new T.ExtrudeGeometry(rimShape,{depth:.36,bevelEnabled:true,bevelThickness:.06,bevelSize:.06,bevelSegments:2,curveSegments:96})
 const {position:rp,uv:ru}=rimGeo.attributes
 for(let i=0;i<rp.count;i++)ru.setXY(i,.5+rp.getX(i)/(2*13.6),.5+rp.getY(i)/(2*13.6))
 put(rotor,rimGeo,rotorArcMat(),0,0,0)
 // Openworked 5-point Zenith star centered at (0, -6.2) with hollow star cutout.
 const starOuter=starPoints(3.95,1.52,-1).map(([x,y]):Pair=>[x,y-6.25])
 const starHole=starPoints(2.45,.95,-1).map(([x,y]):Pair=>[x,y-6.25])
 put(rotor,shapeWithHoles(starOuter,[starHole],.28,.05),satin,0,0,.04)
 // Rotor hub + radial skeleton spokes joining hub cleanly into the bottom mass arc.
 coin(rotor,turned,2.75,-.06,.48)
 coin(rotor,polish,1.95,.36,.16)
 coin(rotor,satin,1.15,.50,.06)
 for(const ang of [105*pi/180,-105*pi/180,145*pi/180,-145*pi/180]){
  box(groupAt(rotor,0,0,.04,ang),satin,0,6.35,.12,.82,7.6,.22,.04)
 }
 // Exhibition sapphire glass sealing the caseback.
 put(back,new T.CircleGeometry(14.20,128),MAT.crystal,0,0,-.24).renderOrder=1
}

/** Case body, faceted A386 lugs, fluted Zenith star crown, pump pushers, and ceramic bezel. */
function housing(root:T.Group){
 exhibitionBack(root)
 // Brushed vertical steel midcase flank (inside-out winding: top deck -> flank -> underside).
 put(root,polar([[16.2,9.10],[20.38,9.10],[HALF_W,8.92],[HALF_W,2.85],[20.25,2.60]]),satin)
 // Faceted lugs: brushed top, wide mirror-polished outer bevel (lyre), brushed flank.
 buildLugs(root,{
  inner:LUG_W/2,length:HALF_L,clip:19.8,
  edge:caseEdge,top:lugTop,bottom:lugBot,
  lyre:{from:lugFacet,slope:.42,finish:polish},
  bevel:.22,fall:.18,tip:.55,rake:.65,
  face:satin,flank:satin,edgeFinish:polish
 })
 // Satin-brushed lug undersides facing the wrist (matching 11_exquisit.jpg).
 const y0=Math.sqrt(max(0,19.4*19.4-(LUG_W/2)**2))-.3
 for(const sx of [-1,1])for(const sy of [-1,1]){
  put(root,grid(6,12,(u,v)=>{
   const uu=sx*sy>0?1-u:u,y=T.MathUtils.lerp(y0,HALF_L-.25,v)
   const inner=max(LUG_W/2+.04,y<19.4?Math.sqrt(max(0,19.4*19.4-y*y)):LUG_W/2+.04)
   const outer=max(inner+.02,caseEdge(y)-.22)
   return [sx*T.MathUtils.lerp(inner,outer,uu),sy*y,lugBot(y)-.015]
  }),satin)
 }

 // Signed fluted crown at 3h (7.1 mm diameter, embossed 3D Zenith 5-point star on cap).
 const cr=3.55,crown=groupAt(root,19.90,0,5.95); crown.rotation.y=pi/2
 put(crown,polar([[.01,-1.0],[2.45,-1.0],[2.52,.98],[3.15,1.02]]),polish)
 const rib=(r:number,z:number,rise=0)=>({valley:[r-.36,z+rise] as Pair,ridge:[r,z] as Pair})
 flutes(crown,24,[rib(cr*.95,.96,-.12),rib(cr,1.22,-.18),rib(cr,3.58,.18),rib(cr*.95,3.82,.12)],polish)
 put(crown,polar([[cr*.90,3.70],[cr*.92,4.02],[cr*.82,4.24],[2.62,4.28],[2.52,4.16],[0,4.16]]),polish)
 coin(crown,satin,2.50,4.15,.03)
 appliedStar(crown,2.08,.76,.26,polish,0,0,4.17)

 // Classic smooth polished pump pushers at 2h (+25 deg) and 4h (-25 deg), no crown guards.
 for(const sign of [1,-1]){
  const ang=sign*25*pi/180
  const pusher=groupAt(root,cos(ang)*19.40,sin(ang)*19.40,5.95)
  pusher.rotation.order='ZYX'; pusher.rotation.z=ang; pusher.rotation.y=pi/2
  put(pusher,polar([
   [.01,-1.6],[1.92,-1.6],[1.92,2.05],[1.80,2.20],[1.36,2.22],[1.36,2.95],
   [2.44,2.95],[2.48,3.04],[2.48,4.48],[2.32,4.72],[1.92,4.84],[0,4.88]
  ]),polish)
 }

 // Black ceramic 1/10th-of-a-second bezel: thin steel base seat + glossy outer wall + engraved top face.
 put(root,polar([[16.2,9.02],[20.38,9.02],[20.46,9.28],[20.42,9.44],[16.2,9.44]]),polish)
 put(root,polar([[20.20,10.78],[20.34,10.62],[20.42,10.42],[20.42,9.38],[20.20,9.36]]),blackCeramic)
 // Sloped top face of the black ceramic bezel with seamless top-down planar UV mapping.
 const topRing=polar([[16.45,11.88],[20.20,10.78]])
 const {position:bp,uv:bu}=topRing.attributes
 for(let i=0;i<bp.count;i++)bu.setXY(i,.5+bp.getX(i)/(2*20.4),.5+bp.getY(i)/(2*20.4))
 put(root,topRing,bezelMaterial())
 // Inner polished steel bezel lip meeting the sapphire crystal wall.
 put(root,polar([[16.36,11.55],[16.36,11.82],[16.45,11.88]]),polish)

 // Box-domed sapphire crystal rising proudly above the ceramic bezel to z = 13.60 mm.
 put(root,grid(256,28,(u,v)=>{
  const r=16.36*v,edgeDrop=.98*pow(v,26),dome=.92*v*v
  return [r*sin(u*tau),r*cos(u*tau),THICK-dome-edgeDrop]
 }),MAT.crystal).renderOrder=1
}

/** Dial assembly: white plate with 4:30 date cutout, applied star & markers, 3 subdial hands, main hands & red 1/10s chrono sweep. */
function dialAssembly(root:T.Group){
 const p=groupAt(root,0,0,DIAL_Z)

 // Main dial plate with crisp rotated square date aperture at 4:30.
 const plate=new T.Shape()
 plate.absarc(0,0,DIAL_R,0,tau,false)
 const dx=cos(DATE_ANG)*DATE_R,dy=sin(DATE_ANG)*DATE_R
 const ca=cos(DATE_ANG),sa=sin(DATE_ANG)
 const rotPt=(lx:number,ly:number):Pair=>[dx+lx*ca-ly*sa,dy+lx*sa+ly*ca]
 const hole=new T.Path()
 const hw=DATE_W/2,hh=DATE_H/2
 const corners=[[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]].map(([x,y])=>rotPt(x,y))
 corners.forEach(([x,y],i)=>i?hole.lineTo(x,y):hole.moveTo(x,y))
 hole.closePath()
 plate.holes.push(hole)
 const dialGeo=new T.ShapeGeometry(plate,160)
 const {position:dp,uv:du}=dialGeo.attributes
 for(let i=0;i<dp.count;i++)du.setXY(i,.5+dp.getX(i)/(2*DIAL_R),.5+dp.getY(i)/(2*DIAL_R))
 put(p,dialGeo,dialMaterial()).receiveShadow=true

 // Recessed 4:30 date wheel + clean white-stepped beveled aperture (rotated -45 deg matching El Primero 3600 tangential date disc).
 const dateFrame=groupAt(p,dx,dy,0,DATE_ANG)
 const fOut:Pair[]=[[-hw-.34,-hh-.34],[hw+.34,-hh-.34],[hw+.34,hh+.34],[-hw-.34,hh+.34]]
 const fIn:Pair[]=[[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]]
 put(dateFrame,shapeWithHoles(fOut,[fIn],.10,.03),dateBevelMat,0,0,-.04)
 put(dateFrame,new T.PlaneGeometry(2.4,2.4),dateMaterial(),0,0,-.22).receiveShadow=true

 // Brushed steel rehaut sloping outward to the inner bezel lip.
 put(p,polar([[DIAL_R-.18,-.02],[16.36,2.30]]),rehautMat())

 // Applied 3D faceted 12 o'clock Zenith 5-point star.
 appliedStar(p,1.26,.46,.44,polish,0,8.72,.02)

 // Applied faceted rhodium hour markers sitting cleanly inside the 1/5s outer track,
 // with proud glossy black enamel center stripes & uncovered Super-LumiNova C1 lume pips.
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i===3||i===6||i===9){
   // Short square beveled markers outside the 3, 6, 9 subdials (r = 12.70..14.14; slab top = 0.02+0.28+0.06 = 0.36).
   const rIn=12.70,rOut=14.14,wIn=.74,wOut=.78
   slab(holder,mirror([[wIn,rIn],[wOut,rOut]]),handMetal,.02,.28,.06)
   // Crisp black center square & slim rectangular lume pip sitting cleanly above z = 0.36.
   box(holder,blackEnamel,0,13.34,.395,.70,.66,.07,.015)
   box(holder,MAT.lumeGreen,0,13.86,.405,.62,.28,.07,.012)
  }else{
   // Long faceted baton markers (r = 10.72..14.36; 12h reaches 10.48; slab top = 0.02+0.28+0.06 = 0.36).
   const rIn=i===0?10.48:10.72,rOut=14.36,wIn=.68,wOut=.74
   slab(holder,mirror([[wIn,rIn],[wOut,rOut]]),handMetal,.02,.28,.06)
   // Rectangular white SLN C1 pip at inner end & glossy black enamel center bar sitting cleanly above z = 0.36.
   box(holder,MAT.lumeGreen,0,rIn+.40,.405,.60,.44,.07,.012)
   box(holder,blackEnamel,0,(rIn+.72+rOut-.20)/2,.395,.64,rOut-rIn-.92,.07,.015)
  }
 }

 // Three subdial hands (full-length metal body through pivot hub + raised color stripes strictly above z = 0.14):
 // 9h running seconds (36,000 vph, posed at 219.4 deg CW = +140.6 deg CCW, glossy black outer stripe).
 const sec9=handAt(p,'seconds',.30,140.6*pi/180,-SUB_X,0)
 slab(sec9,mirror([[.24,-.78],[.26,0],[.21,3.72],[.02,3.92]]),handMetal,0,.12,.02)
 box(sec9,blackEnamel,0,2.28,.170,.22,2.45,.045,.01)
 coin(p,handMetal,.62,0,.48,-SUB_X,0); coin(p,polish,.20,.46,.08,-SUB_X,0)

 // 3h 60-second chronograph counter (pointing to 60 at 12h, full metal body + bright red painted outer half on top).
 const sub3=groupAt(p,SUB_X,0,.30,0)
 slab(sub3,mirror([[.24,-.78],[.26,0],[.21,3.82],[.02,4.02]]),handMetal,0,.12,.02)
 box(sub3,redPaint,0,2.62,.170,.24,2.52,.045,.01)
 coin(p,handMetal,.62,0,.48,SUB_X,0); coin(p,polish,.20,.46,.08,SUB_X,0)

 // 6h 60-minute chronograph counter (pointing to 60 at 12h, polished rhodium).
 const sub6=groupAt(p,0,-SUB_Y6,.30,0)
 slab(sub6,mirror([[.24,-.78],[.26,0],[.21,3.82],[.02,4.02]]),handMetal,0,.12,.02)
 coin(p,handMetal,.62,0,.48,0,-SUB_Y6); coin(p,polish,.20,.46,.08,0,-SUB_Y6)

 // Faceted rhodium hour & minute hands with glossy black base/tip & green-glowing SLN C1 lume.
 const mainHand=(name:'hour'|'minute',z:number,ccwDeg:number,tip:number,wBase:number,wTip:number,splitR:number)=>{
  const g=handAt(p,name,z,ccwDeg*pi/180)
  const outer=mirror([[wBase,-2.52],[wBase*.94,0],[wTip,tip-.25],[wTip*.65,tip]])
  const blackHole=mirror([[wBase*.54,-2.22],[wTip*.56,splitR-.06]])
  const lumeHole=mirror([[wTip*.48,splitR+.06],[wTip*.42,tip-.58]])
  put(g,shapeWithHoles(outer,[blackHole,lumeHole],.22,.045),handMetal)
  slab(g,blackHole,blackEnamel,.04,.22,.015)
  slab(g,lumeHole,MAT.lumeGreen,.04,.24,.015)
  box(g,blackEnamel,0,tip-.24,.26,wTip*.78,.34,.045,.01)
  coin(g,handMetal,name==='hour'?1.12:1.02,-.06,.28)
 }
 mainHand('hour',.76,53.5,9.75,.74,.56,3.75)
 mainHand('minute',1.18,-51.8,13.70,.68,.48,4.35)

 // Central 1/10th-second chronograph hand (0 deg = 12h): slim silver needle, bright red tip, open Zenith star counterweight with red accent.
 const chrono=groupAt(p,0,0,1.60,0)
 slab(chrono,mirror([[.15,-3.35],[.14,0],[.10,10.35]]),handMetal,0,.12,.02)
 slab(chrono,mirror([[.13,10.25],[.07,15.12]]),redPaint,0,.13,.02)
 // Open 5-point star counterweight centered at y = -4.28 with crisp red triangular accent (low vertex count avoids false hub detection).
 const cwOut=starPoints(1.18,.46,1).map(([x,y]):Pair=>[x,y-4.28])
 const cwIn=starPoints(.58,.24,1).map(([x,y]):Pair=>[x,y-4.28])
 put(chrono,shapeWithHoles(cwOut,[cwIn],.12,.025),handMetal)
 const redAccent=new T.Shape()
 redAccent.moveTo(0,-3.90); redAccent.lineTo(.22,-4.48); redAccent.lineTo(-.22,-4.48); redAccent.closePath()
 put(chrono,new T.ExtrudeGeometry(redAccent,{depth:.11,bevelEnabled:false}),redPaint,0,0,.02)
 // Central pinion stack & cap (top at z = 1.88 -> pinionHeight = 9.45 + 1.88 = 11.33 mm).
 coin(p,handMetal,.94,.40,1.38)
 coin(p,polish,.38,1.76,.12)
}

function chronomasterSport(a:number,b:number){
 const root=new T.Group()
 housing(root)
 dialAssembly(root)
 // 3-link steel bracelet (20 mm tapering to 16 mm) with brushed outer links, polished center links, and Zenith safety clasp.
 const fit={top:lugTop,startY:HALF_L-1.0,startZ:2.75,width:LUG_W,claspWidth:CLASP_W,from:16.8}
 fitBand(root,a,b,(band,a,b)=>oyster(band,a,b,fit,zenithClasp,true))
 return root
}

export const models:Models={
 'zenith-chronomaster-sport':chronomasterSport
}
