import * as T from 'three'
import {calendarTex,figures} from '../../calendar.ts'
import {buildBracelet} from '../../bracelet.ts'
import type {Column} from '../../bracelet.ts'
import {buildLugs,squareGuard,traced} from '../../case.ts'
import {engraving,fold} from '../../clasp.ts'
import type {ClaspStyle} from '../../clasp.ts'
import {cyclops,dateLens} from '../../brands/rolex.ts'
import {movementPlate} from '../../brands/seiko-back.ts'
import {signature} from '../../dial-print.ts'
import {box,coin,flutes,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau,wire} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,adaptLight,canvasTex,dialCanvas,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {NAME,TEXT} from '../../print/pro-diver-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'

const {sin,cos,abs,max,min,round,sqrt,PI:pi}=Math
const {lerp,smoothstep}=T.MathUtils
const polish=metal('steel','polish'),satin=metal('steel','satin'),soft=metal('steel','soft'),handMetal=metal('steel','hand')

// Invicta Pro Diver 8926OB. Heights are above the caseback, radii from the pinion.
const DIAL=10,GLASS=15.1,CRYSTAL=13.95,CROWN=6

/* ---------- Winged emblem ---------- */

// The emblem sits 6.48 mm above the pinion on the dial. Smaller ones on the crown, clasp and seconds hand reuse it.
const EMBLEM=6.48
const wing:Pair[]=mirror([
 [0,5.31],[.37,5.54],[.78,5.58],[1.07,5.76],[1.62,5.77],[2.32,5.94],[2.57,6.12],[2.78,6.17],[3.1,6.37],[3.2,6.48],
 [3.49,6.62],[3.62,6.87],[3.53,7.04],[3.28,7.17],[.65,7.1],[.1,7.55]
]).filter(([x,y],i,all)=>!all.slice(0,i).some(([a,b])=>a===x&&b===y))
const panel:Pair[]=[[.62,5.98],[1.03,6.13],[1.78,6.25],[2.24,6.35],[2.78,6.54],[2.95,6.74],[.82,6.74],[.99,6.48]]
const turned=(pts:Pair[]):Pair[]=>[...pts].reverse().map(([x,y])=>[-x,y])
const diamond=(r:number):Pair[]=>[[0,EMBLEM-r],[r*.97,EMBLEM],[0,EMBLEM+r],[-r*.97,EMBLEM]]
const cross=(a:number,b:number):Pair[]=>[[-b,-a],[b,-a],[b,-b],[a,-b],[a,b],[b,b],[b,a],[-b,a],[-b,b],[-a,b],[-a,-b],[-b,-b]]
function trace(c:CanvasRenderingContext2D,pts:Pair[]){
 pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
 c.closePath()
}
/** The emblem and the name as cut lines, with the pinion of the dial as origin and Y up. */
function cutMark(c:CanvasRenderingContext2D){
 c.save();c.translate(0,.55);c.lineWidth=.09;c.lineJoin='round'
 for(const pts of [wing,panel,turned(panel),diamond(.72)]){c.beginPath();trace(c,pts);c.stroke()}
 c.translate(0,EMBLEM);c.beginPath();trace(c,cross(.36,.14));c.stroke();c.restore()
 for(const {outer,holes} of NAME){c.beginPath();for(const pts of [outer,...holes])trace(c,pts);c.fill('evenodd')}
}

/* ---------- Case and crown ---------- */

const side=traced([[0,19.45],[3,19.4],[6,18.95],[9,17.85],[12,16.45],[15,15.25],[17.5,14.25],[20,13.2],[22,12.4],[23.8,11.75]])
const deck=traced([[0,10.1],[8,10.1],[14,10.05],[17,9.85],[19.5,9.35],[21.3,8.45],[22.4,7.35],[23.2,6.2],[23.8,5.15]])
const foot=(y:number)=>4.75-1.15*(y/23.8)**2

// The name is cut into the 9 o'clock flank, each letter on its own.
const flankMark=once(()=>engraving(15,2.6,c=>{
 c.fillStyle='#e6e7e8'
 signature(c,'INVICTA',0,0,14.2,2.05,26)
}))

function buildCase(root:T.Group){
 buildLugs(root,{
  inner:10.06,length:23.8,clip:18.6,edge:side,top:deck,bottom:foot,
  guard:squareGuard(side,21.7,3.3,4.5,12.2,2.4),
  fall:.12,belly:.12,bevel:.16,tip:.35,face:satin,flank:polish
 })
 put(root,polar([[14.5,10.45],[18.9,10.4],[18.9,4.8],[18.7,4.4]]),polish)
 put(root,grid(64,10,(u,v)=>{
  const y=lerp(7.5,-7.5,u),top=deck(abs(y))-.26,z=6.15+2.6*v
  return [-side(abs(y))-.12*sin(pi*(top-z)/(top-foot(y)))-.012,y,z]
 }),flankMark()).castShadow=false

 const crown=groupAt(root,19.3,0,CROWN);crown.rotation.y=pi/2
 put(crown,polar([[3.02,1.1],[2.2,.95],[2.2,0]]),polish)
 const rib=(r:number,z:number,cut:number)=>({valley:[r-cut,z] as Pair,ridge:[r,z] as Pair})
 flutes(crown,30,[rib(2.85,1.05,.02),rib(3.12,1.3,.27),rib(3.12,3.75,.27),rib(2.9,4,.05)],soft)
 put(crown,polar([[0,4.5],[1.9,4.48],[2.45,4.4],[2.62,4.22],[2.64,3.98],[2.9,3.98]]),polish)
 const badge=groupAt(crown,0,0,4.44)
 put(badge,shapeWithHoles([[0,-1.78],[1.78,0],[0,1.78],[-1.78,0]],[[[0,-1.5],[-1.5,0],[0,1.5],[1.5,0]]],.06,.03),polish)
 put(badge,shapeWithHoles(cross(.82,.32),[],.07,.03),polish)
}

/* ---------- Caseback with a window ---------- */

const BACK=17.6
const backText=once(()=>engraving(BACK*2,BACK*2,c=>{
 c.fillStyle='#d9dadb'
 // Clockwise from 12 as seen from behind, with the tops of the letters outward.
 const arc=(text:string,from:number,to:number,r:number,font:string)=>{
  c.font=font;c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<text.length;i++){
   c.save();c.rotate((from+(to-from)*i/(text.length-1))*pi/180);c.fillText(text[i],0,-r);c.restore()
  }
 }
 const plain='600 1.75px Arial,Helvetica,sans-serif'
 arc('8926OB',-24,8,14.4,plain)
 arc('ALL STAINLESS STEEL',35,112,14.4,plain)
 arc('Japanese Movement assembled in Malaysia',78,133,16.1,'600 .72px Arial,Helvetica,sans-serif')
 arc('INVICTA',138,193,14.4,'700 2.3px Georgia,"Times New Roman",serif')
 arc('WATER RESISTANT 200M',212,313,14.4,plain)
}))
const calibre=once(()=>sharedStd({roughness:.42,metalness:.35,envMapIntensity:.7,map:canvasTex(1536,1536,c=>{
 const R=11.75
 c.translate(768,768);c.scale(768/R,768/R)
 c.save();c.scale(R/13.4,R/13.4);movementPlate(c);c.restore()
 const half=(r:number,from=0)=>{c.beginPath();c.arc(0,0,r,from,pi-from);c.closePath()}
 c.fillStyle='#b6b4b0';half(11.35);c.fill()
 // The rotor carries a yellow plate.
 c.fillStyle='#ecd92e';c.beginPath();c.arc(0,0,9.8,0,pi);c.arc(0,0,3.95,pi,tau);c.closePath();c.fill()
 c.lineWidth=.12;c.strokeStyle='#a89a2c';c.stroke()
 for(const s of [-1,1]){
  c.save();c.rotate(s*.62);c.beginPath();c.roundRect(-1.7,4.35,3.4,1.15,.55);c.fillStyle='#8d8e90';c.fill();c.strokeStyle='#77787a';c.stroke();c.restore()
 }
 const ring=(r:number,color:string)=>{c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,tau);c.fill()}
 ring(2.75,'#8b8c8e');ring(2.5,'#d0d1d2');ring(1.95,'#3f4042');ring(1.8,'#c5c6c8');ring(.5,'#8a8b8d');ring(.22,'#b89a5a')
 c.fillStyle='#17160f'
 // Read from left to right along the lower side.
 const under=(text:string,from:number,to:number,r:number,font:string)=>{
  c.font=font;c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<text.length;i++){
   c.save();c.rotate((from+(to-from)*i/(text.length-1))*pi/180);c.fillText(text[i],0,r);c.restore()
  }
 }
 under('TWENTY-FOUR JEWELS',78,-78,3.35,'600 .82px Arial,Helvetica,sans-serif')
 under('U.S.A. PRODUCT DESIGN',42,-42,6.3,'600 .72px Arial,Helvetica,sans-serif')
 under('Invicta Watch Group',43,-43,7.55,'italic 700 1.35px "Brush Script MT","Snell Roundhand","Segoe Script",Georgia,serif')
 under('SINCE',26,12,9.1,'600 .85px Arial,Helvetica,sans-serif')
 under('1837',-12,-23,9.1,'600 .85px Arial,Helvetica,sans-serif')
 under('NH35A.',73,49,6.9,'700 1px Arial,Helvetica,sans-serif')
 under('SII',-64,-72,7.2,'700 1px Arial,Helvetica,sans-serif')
 c.beginPath();c.arc(8.6,1.6,.42,0,tau);c.fill()
 c.strokeStyle='#17160f';c.lineWidth=.13;c.beginPath();c.arc(0,0,8.45,.55,pi-.55);c.stroke()
 for(const s of [-1,1]){c.save();c.rotate(s*1.05);c.beginPath();c.moveTo(s*.9,8.45);c.lineTo(s*-.35,7.95);c.lineTo(s*-.05,8.45);c.lineTo(s*-.35,8.95);c.closePath();c.fill();c.restore()}
})}))

function buildBack(root:T.Group){
 put(root,polar([[18.72,4.45],[18.4,4.2],[17.8,4.1],[17.75,3.3],[17.6,2.85],[17.2,2.6]]),polish)
 const slope:Pair[]=[[17.2,2.6],[12.75,.45]]
 put(root,polar(slope),polish)
 put(root,polar([[12.75,.45],[12.55,.15],[12.2,0],[11.9,0],[11.75,.12],[11.72,.95]]),polish)
 const words=polar(slope.map(([r,z]):Pair=>[r,z-.012])),{position,uv}=words.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,.5-position.getX(i)/(2*BACK),.5+position.getY(i)/(2*BACK))
 put(root,words,backText()).castShadow=false
 const back=groupAt(root);back.rotation.y=pi
 put(back,new T.CircleGeometry(11.74,128),calibre(),0,0,-.9)
 put(back,new T.CircleGeometry(11.78,96),MAT.crystal,0,0,-.1).renderOrder=1
 // Six square slots for the case key.
 const slot=sharedStd({color:0xc9cbce,metalness:.6,roughness:.4,envMapIntensity:.8})
 for(let i=0;i<6;i++){
  const n=groupAt(back,0,0,0,-(18+i*60)*pi/180),floor=groupAt(n,0,16.35,-2.2)
  floor.rotation.x=-.45
  box(floor,slot,0,0,0,2,1.9,.12,.03)
 }
}

/* ---------- Bezel ---------- */

// Heavy square numerals, 1.75 mm wide and 2.65 mm high, with their middle at the origin and Y down.
const DIGITS:Record<string,string>={
 0:'M-.42 -1.325H.42Q.875 -1.325 .875 -.87V.87Q.875 1.325 .42 1.325H-.42Q-.875 1.325 -.875 .87V-.87Q-.875 -1.325 -.42 -1.325ZM-.375 -.9V.9H.375V-.9Z',
 1:'M-.25 -1.325H.25V1.325H-.25Z',
 2:'M-.86 -.45V-.87Q-.86 -1.325 -.42 -1.325H.42Q.86 -1.325 .86 -.87V-.42Q.86 -.2 .7 -.02L-.2 .92H.86V1.325H-.86V.85L.32 -.38Q.36 -.43 .36 -.5V-.9H-.36V-.45Z',
 3:'M-.86 -.5V-.87Q-.86 -1.325 -.42 -1.325H.42Q.86 -1.325 .86 -.87V-.3Q.86 -.08 .7 0Q.86 .08 .86 .3V.87Q.86 1.325 .42 1.325H-.42Q-.86 1.325 -.86 .87V.5H-.36V.9H.36V.24H-.12V-.24H.36V-.9H-.36V-.5Z',
 4:'M.62 1.325H.13V.78H-.92V.38L-.22 -1.325H.62V.33H.9V.78H.62ZM.13 .33V-.52L-.24 .33Z',
 5:'M.8 -1.325V-.9H-.36V-.34H.42Q.86 -.34 .86 .1V.87Q.86 1.325 .42 1.325H-.42Q-.86 1.325 -.86 .87V.5H-.36V.9H.36V.1H-.86V-1.325Z'
}
const INSERT=18.95
const insertMat=once(()=>sharedStd({roughness:.2,metalness:.1,envMapIntensity:.45,map:canvasTex(2048,2048,c=>{
 const s=1024/INSERT
 c.translate(1024,1024);c.scale(s,s)
 c.fillStyle='#0a0a0c';c.fillRect(-20,-20,40,40)
 c.fillStyle='#d3d4d6'
 c.beginPath();c.moveTo(-2.4,-18.42);c.lineTo(2.4,-18.42);c.lineTo(0,-15.75);c.closePath();c.fill()
 for(let i=1;i<60;i++){
  c.save();c.rotate(i*pi/30)
  if(i%10===5)c.fillRect(-.47,-18.42,.94,2.75)
  else if(i<15&&i!==10)c.fillRect(-.21,-17.12,.42,1.45)
  else if(i%10===0){
   c.translate(0,-17.05)
   const [first,zero]=i===10?[-1.03,.18]:[-.92,.92]
   for(const [digit,x] of [[String(i/10),first],['0',zero]] as [string,number][]){c.save();c.translate(x,0);c.fill(new Path2D(DIGITS[digit]),'evenodd');c.restore()}
  }
  c.restore()
 }
})}))

function buildBezel(root:T.Group){
 // Each of the sixty scallops is cut by an inclined round cutter and runs out above the plain lower band.
 const profile:Pair[]=[[19,10.35],[19.62,10.42],[19.95,10.68],[20,10.9],[20,12.05],[19.88,12.24],[19.35,12.5],[19.02,12.62],[18.9,12.6]]
 for(let j=1;j<profile.length;j++){
  const [r0,z0]=profile[j-1],[r1,z1]=profile[j]
  put(root,grid(60*24,abs(z0-z1)>.8?14:abs(r0-r1)>.2?8:1,(u,v)=>{
   const phi=(u*60-round(u*60))*tau/60,z=z1+(z0-z1)*v,outer=r1+(r0-r1)*v
   const axis=20.2+.6*max(0,12.2-z),bit=.8
   const r=min(outer,axis*cos(phi)-sqrt(max(0,bit**2-(axis*sin(phi))**2)))
   return [-r*sin(u*tau),r*cos(u*tau),z]
  }),polish)
 }
 put(root,polar([[GLASS,12.9],[15.42,13.06],[15.5,13.02]]),MAT.darkVoid)
 const ring=grid(256,4,(u,v)=>{
  const r=lerp(15.45,INSERT,v),a=u*tau
  return [r*sin(a),r*cos(a),lerp(13.12,12.52,v)]
 }),{position,uv}=ring.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/(2*INSERT),.5+position.getY(i)/(2*INSERT))
 put(root,ring,insertMat())
 const pip=groupAt(root,0,17.42,12.78);pip.rotation.x=-.17
 put(pip,polar([[.7,.02],[.72,.1],[.8,.1],[.84,.02]]),polish)
 put(pip,new T.SphereGeometry(.72,32,16,0,tau,0,pi/2).rotateX(pi/2).scale(1,1,.4),lume)
}

/* ---------- Dial and hands ---------- */

// Tritnite looks yellow-green by day.
const lume=MAT.yellowLume,paleLume=MAT.creamLume

// Black lacquer: the crystal above it carries the reflections, so the dial itself stays black at every angle.
const dialMat=once(()=>{const m=adaptLight(new T.MeshLambertMaterial({map:dialCanvas(3072,13.6,c=>{
 c.fillStyle='#08080a';c.fillRect(-14,-14,28,28)
 c.fillStyle='#d6d7da'
 for(let i=0;i<60;i++){
  c.save();c.rotate(i*pi/30)
  const w=i%5?.13:.25
  c.fillRect(-w/2,-12.9,w,.73)
  c.restore()
 }
 c.fill(new Path2D(TEXT),'evenodd')
})}));m.userData.shared=true;return m})

const date=once(()=>dateLens(0x060606,calendarTex(768,480,{date:18},(c,roll)=>{
 c.strokeStyle='#000';c.translate(384,240);c.scale(384/2,240/1.25)
 roll('date',[-2,-1.25,4,2.5],value=>figures(c,value,{x:0,y:0,height:1.75,pen:.25,one:1.6,two:3.15,gap:.25}))
}),[2.06,1.31],[2,1.25]))

// The sunk parts of the emblem look darker than its raised lines.
const ground=sharedStd({color:0x6d6f73,metalness:.85,roughness:.38})
function buildDial(root:T.Group){
 const p=groupAt(root,0,0,DIAL)
 put(p,new T.CircleGeometry(13.6,256),dialMat()).receiveShadow=true
 put(p,polar([[13.45,-.02],[13.5,.15],[GLASS-.02,3.02]]),soft)

 // Raised marks: a sloped polished frame around the lume.
 const frame=(q:T.Object3D,outer:Pair[],inner:Pair[])=>{
  const n=outer.length
  const g=new T.BufferGeometry(),v:number[]=[]
  for(let i=0;i<n;i++){
   const k=(i+1)%n,[a,b,c,d]=[outer[i],outer[k],inner[k],inner[i]]
   for(const [[x0,y0],[x1,y1],[x2,y2],[x3,y3],lo,hi] of [[a,b,b,a,0,.16],[a,b,c,d,.16,.42]] as [Pair,Pair,Pair,Pair,number,number][])
    v.push(x0,y0,lo,x1,y1,lo,x2,y2,hi,x0,y0,lo,x2,y2,hi,x3,y3,hi)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals()
  put(q,g,handMetal)
  slab(q,inner,lume,.1,.3,.01)
 }
 frame(p,[[0,8.45],[1.22,11.95],[-1.22,11.95]],[[0,9.6],[.77,11.68],[-.77,11.68]])
 for(const hour of [6,9])frame(groupAt(p,0,0,0,-hour*pi/6),
  [[-.62,8.98],[.62,8.98],[.62,11.93],[-.62,11.93]],[[-.29,9.27],[.29,9.27],[.29,11.62],[-.29,11.62]])
 for(const hour of [1,2,4,5,7,8,10,11]){
  const q=groupAt(p,10.99*sin(hour*pi/6),10.99*cos(hour*pi/6))
  put(q,polar([[.66,.36],[.7,.42],[.75,.42],[.99,.2],[1.02,.15],[1.02,0]],0,0,72),handMetal)
  coin(q,lume,.67,.1,.29)
 }

 // Applied emblem in two levels, and the applied name below it.
 put(p,shapeWithHoles(wing,[],.08,.02),ground,0,0,.02)
 put(p,shapeWithHoles(wing.map(([x,y]):Pair=>[x*.97,EMBLEM+(y-EMBLEM)*.93]),[[...panel].reverse(),[...turned(panel)].reverse(),diamond(.72).reverse()],.07,.02),handMetal,0,0,.12)
 put(p,shapeWithHoles(cross(.36,.14),[],.07,.02),handMetal,0,EMBLEM,.12)
 for(const {outer,holes} of NAME)put(p,shapeWithHoles(outer,holes,.13,.012),handMetal,0,0,.02)

 // Hands. The frames are cut out for the lume.
 const box4=(x:number,y0:number,y1:number):Pair[]=>[[-x,y0],[x,y0],[x,y1],[-x,y1]]
 const hole=(pts:Pair[])=>[...pts].reverse()
 const hour=handAt(p,'hour',.72,51.5*pi/180)
 const eye=4.5,rim=1.45,arc=(r:number,from:number,to:number,n=24,x=0,y=eye):Pair[]=>Array.from({length:n+1},(_,i)=>{const a=lerp(from,to,i/n);return [x+r*sin(a),y+r*cos(a)]})
 const neck=.47,join=Math.asin(neck/rim),beak=.5,bend=Math.asin(beak/rim)
 // Counterclockwise from the hub: right side up, over the disc, the tip, and down again.
 const right=[[neck,0],...arc(rim,pi-join,bend,28)] as Pair[]
 const hourOut:Pair[]=[...right,[.05,7.52],[-.05,7.52],...[...right].reverse().map(([x,y]):Pair=>[-x,y])]
 const hourStem=box4(.25,1.45,2.92),hourTip:Pair[]=[[-.24,6.05],[.24,6.05],[0,6.85]]
 // Three spokes part the disc.
 const thirds=[0,1,2].map(i=>{
  const a=i*tau/3,b=a+tau/3,gap=.075,inner=1.23,off=Math.asin(gap/inner)
  const m=(a+b)/2,hub=gap/sin(pi/3)
  return [[hub*sin(m),eye+hub*cos(m)] as Pair,...arc(inner,b-off,a+off,18)]
 })
 put(hour,shapeWithHoles(hourOut,[hourStem,hourTip,...thirds].map(hole),.13,.02),handMetal)
 for(const part of [hourStem,hourTip,...thirds])slab(hour,part,paleLume,.02,.1,.004).receiveShadow=false
 coin(hour,handMetal,1.18,-.02,.24)

 const minute=handAt(p,'minute',1.22,-52.5*pi/180)
 const minuteOut=mirror([[.34,0],[.36,1.35],[.62,2.05],[.62,10.55],[.04,12.05]]),minuteLume=box4(.41,2.05,10.35)
 put(minute,shapeWithHoles(minuteOut,[hole(minuteLume)],.13,.02),handMetal)
 slab(minute,minuteLume,paleLume,.02,.1,.004).receiveShadow=false
 coin(minute,handMetal,1.02,-.02,.24)
 coin(p,handMetal,.7,.2,1.6)

 const seconds=handAt(p,'seconds',1.72,-71*pi/180)
 slab(seconds,[[-.13,-2.62],[.13,-2.62],[.1,9.98],[-.1,9.98]],handMetal,0,.08,.015)
 slab(seconds,[[-.09,11.2],[.09,11.2],[.07,12.45],[-.07,12.45]],handMetal,0,.08,.015)
 wire(seconds,handMetal,.6,.075,.06,0,10.6)
 coin(seconds,paleLume,.58,.01,.09,0,10.6)
 // The counterweight is the emblem in openwork, with its straight edge outward.
 const small=(pts:Pair[]):Pair[]=>pts.map(([x,y])=>[-x*.59,-(3.05+(y-EMBLEM)*.59)])
 const open:Pair[]=[[.72,5.85],[1.1,5.98],[1.7,6],[2.3,6.18],[2.8,6.4],[3.2,6.72],[3.24,6.92],[.78,6.88],[1.06,6.48]]
 put(seconds,shapeWithHoles(small(wing),[hole(small(open)),hole(small(turned(open))),hole(small(cross(.42,.2).map(([x,y]):Pair=>[x,y+EMBLEM])))],.08,.012),handMetal)
 coin(seconds,handMetal,.72,0,.24)
 coin(seconds,MAT.darkVoid,.2,.235,.012)

 put(p,polar([[GLASS,2.6],[GLASS,3.72],[GLASS-.12,3.88],[GLASS-.28,CRYSTAL-DIAL],[0,CRYSTAL-DIAL]]),MAT.crystal).renderOrder=1
 cyclops(p,10.6,CRYSTAL-DIAL+.015,date(),.96)
}

/* ---------- Bracelet and clasp ---------- */

const claspMark=once(()=>engraving(15,10,c=>{
 c.fillStyle=c.strokeStyle='#54565a'
 c.scale(1.85,-1.85);c.translate(0,-5.85)
 cutMark(c)
}))

/** A pressed cover with the emblem, held by a flap that folds over its pointed edge. No buttons. */
const invictaClasp:ClaspStyle={half:15,build(space){
 const w=space.width/2+.6,{top}=space,low=space.low+.4,end=15.6
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 // The last links show in a notch at the end of the cover.
 cover.tile({x:[-w,w],s:[x=>-end+2.1*(1-smoothstep(abs(x),4.6,5.4)),8.6],top:top+.55,low,face:satin,edge:polish,bevel:.26})
 cover.tile({x:[-w+.4,w-.4],s:[8.5,end-1.2],top:top+.25,low,face:satin,edge:polish,bevel:.14})
 cover.tile({x:[-4.4,4.4],s:[-end+.1,-end+3],top:top-.15,low,face:polish,edge:polish,bevel:.12})
 cover.tile({x:[-6.2,6.2],s:[-end-.2,-end+3],top:top-1,low,face:soft,edge:soft,bevel:.08})
 cover.decal(claspMark(),15,10,-6.2,top+.55)
 // Holes for the spring bar that sets the length.
 for(const x of [-w,w])for(let i=0;i<4;i++){
  const hole=cover.mount(-11.6+i*2.1,(top+low)/2+.1,x)
  put(hole,new T.CylinderGeometry(.42,.42,.03,24).rotateZ(pi/2),i===1?soft:MAT.darkVoid)
 }
 cover.done()
 const lock=space.piece('clasp-lock',6,end,top,-1.9)
 lock.tile({x:[-w-.02,w+.02],s:[9.3,end],top:top+.62,low,face:satin,edge:polish,bevel:.22})
 lock.tile({x:[-w-.1,w+.1],s:[x=>3.6+1.7*(sqrt(x*x+.5)-.7)/w,9.9],top:top+1.3,low:top+.58,face:satin,edge:polish,bevel:.24})
 lock.done()
 fold(space,[end*.4,1.3],[-end*.88,.9],[end*.88,.5])
}}

function bracelet(root:T.Object3D,a:number,b:number){
 const width=20,shares=[.288,.424,.288]
 let x=-width/2
 const columns:Column[]=shares.map((share,i)=>{
  const w=width*share;x+=w
  return i===1
   ?{x:x-w/2,width:w,face:polish,edge:polish,phase:.4,bevel:.12}
   :{x:x-w/2,width:w,face:satin,edge:polish,side:polish,bevel:.14}
 })
 buildBracelet(root,{
  path:new BandPath(wristCurve(a,b,23,3.6,1.95)),
  pitch:9.8,thick:3.3,arch:.42,roll:.95,taper:18/20,columns,
  endLink:{from:16.5,top:y=>deck(y)-.2,bend:18.2,joint:21.6},
  clasp:invictaClasp
 })
}

function proDiver(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildBack(root)
 buildBezel(root)
 buildDial(root)
 fitBand(root,a,b,bracelet)
 return root
}

export const models:Models={
 'invicta-pro-diver-8926ob':proDiver
}
