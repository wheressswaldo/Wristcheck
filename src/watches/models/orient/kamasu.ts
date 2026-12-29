import * as T from 'three'
import {WEEKDAYS,calendarTex} from '../../calendar.ts'
import {buildBracelet} from '../../bracelet.ts'
import type {Column} from '../../bracelet.ts'
import {traced} from '../../case.ts'
import {engraving,fold} from '../../clasp.ts'
import type {ClaspStyle} from '../../clasp.ts'
import {ridged} from '../../day-date.ts'
import {caseSkin,curve} from '../../brands/seiko-diver.ts'
import {box,coin,flutes,grid,groupAt,handAt,polar,put,slab,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {AUTOMATIC,CREST,NAME,RED,RESIST,SHADE} from '../../print/orient-print.ts'
import {sunray} from '../../sunray.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'

const {sin,cos,abs,max,PI:pi}=Math
const {lerp,smoothstep}=T.MathUtils
const polish=metal('steel','polish'),satin=metal('steel','satin'),soft=metal('steel','soft'),handMetal=metal('steel','hand')

// Orient Kamasu Red Dial (RA-AA0003R39B / RA-AA0003R19A).
// Measured in mm on Orient Watch USA official straight-on cutout (1600x1067, 16.58 px/mm) and profile/clasp/crown macros.
const HALF_L=23.4,INNER=11.02,CLIP=18.2
const DIAL_Z=9.80,DIAL_R=14.68,CRYSTAL_R=15.05
const CROWN_Z=5.70

const mirror=(pts:Pair[]):Pair[]=>[...pts,...[...pts].reverse().map(([x,y]):Pair=>[-x,y])]
function shapeWithHoles(outer:Pair[],holes:Pair[][],depth:number,bevel=.025){
 const s=new T.Shape(outer.map(([x,y])=>new T.Vector2(x,y)))
 for(const h of holes)s.holes.push(new T.Path(h.map(([x,y])=>new T.Vector2(x,y))))
 return new T.ExtrudeGeometry(s,{depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3})
}

/* ---------- Case, Crown Guards & 6.0 mm Screw-Down Crown ---------- */

const flank=traced([
 [0,20.50],[3,20.35],[6,19.85],[9,18.76],[12,17.28],
 [14,16.31],[16,15.48],[18,14.72],[20,14.08],[21.5,13.48],[22.6,12.95],[HALF_L,12.50]
])
const deck=(y:number)=>8.45-4.25*max(0,(abs(y)-7.5)/(HALF_L-7.5))**1.75
const foot=(y:number)=>2.35-1.35*(abs(y)/HALF_L)**2

function caseOutline(crownSide:boolean):Pair[]{
 const down=(from:number,to:number,n:number)=>Array.from({length:n+1},(_,i):Pair=>{
  const y=lerp(from,to,i/n);return [flank(abs(y)),y]
 })
 const tip:Pair[]=[[INNER,HALF_L],[11.95,HALF_L],[12.38,HALF_L-.15],[12.70,HALF_L-.52]]
 const start=HALF_L-.78,end=tip.map(([x,y]):Pair=>[x,-y]).reverse()
 if(!crownSide)return [...tip,...down(start,-start,90),...end]
 // Smooth curved 3 o'clock crown guards wrapping the 6.0 mm crown (matching orientusa_0.png & orientusa_4.png).
 return [
  ...tip,...down(start,9.2,28),
  ...curve([[flank(9.0),9.0],[19.4,7.8],[20.3,6.6],[21.5,5.6],[22.45,4.75],[22.92,4.0],[22.98,3.42]],20),
  ...curve([[22.98,3.42],[22.75,3.15],[22.10,3.10],[20.80,3.10],[19.85,2.85],[19.55,1.80]],12),
  [19.52,0],
  ...curve([[19.55,-1.80],[19.85,-2.85],[20.80,-3.10],[22.10,-3.10],[22.75,-3.15],[22.98,-3.42]],12),
  ...curve([[22.98,-3.42],[22.92,-4.0],[22.45,-4.75],[21.5,-5.6],[20.3,-6.6],[19.4,-7.8],[flank(9.0),-9.0]],20),
  ...down(-9.2,-start,28),...end
 ]
}

function paintCrest(c:CanvasRenderingContext2D){
 c.fill(new Path2D(CREST),'evenodd')
 c.globalCompositeOperation='destination-out'
 c.fill(new Path2D(SHADE),'evenodd')
 c.fill(new Path2D(RED),'evenodd')
 c.globalCompositeOperation='source-over'
}

const crownCrest=(scale:number)=>once(()=>engraving(4.0,4.0,c=>{
 c.scale(scale,scale);c.translate(0,7.55)
 c.fillStyle='#8c9096'
 paintCrest(c)
}))

const kamasuCrest=crownCrest(.76),makoCrest=crownCrest(1.03)
function buildCrown(root:T.Group,mako:boolean){
 const crown=groupAt(root,19.15,0,CROWN_Z);crown.rotation.y=pi/2
 put(crown,polar([[2.68,1.35],[1.85,1.25],[1.85,0]]),polish)
 const rib=(r:number,z:number,cut:number)=>({valley:[r-cut,z] as Pair,ridge:[r,z] as Pair})
 flutes(crown,24,[rib(2.74,1.32,.02),rib(2.98,1.56,.24),rib(2.98,3.95,.24),rib(2.80,4.18,.02)],soft)
 put(crown,polar([[0,4.80],[1.92,4.76],[2.38,4.64],[2.66,4.42],[2.80,4.16]]),polish)
 put(crown,new T.CircleGeometry(1.92,48),mako?makoCrest():kamasuCrest(),0,0,4.81)
}

/* ---------- Screw-Down Two-Dolphin Caseback (matching 14_wn.png) ---------- */

const backMark=once(()=>engraving(28.4,28.4,c=>{
 const ink='rgba(72,74,78,.86)'
 c.fillStyle=c.strokeStyle=ink
 const writeArc=(text:string,mid:number,step:number,r:number,font:string,bottom=false)=>{
  c.font=font;c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<text.length;i++){
   c.save()
   c.rotate(mid+(i-(text.length-1)/2)*(bottom?-step:step))
   c.fillText(text[i],0,bottom?r:-r)
   c.restore()
  }
 }
 // Four non-overlapping perimeter sectors matching 14_wn.png.
 writeArc('STAINLESS STEEL  SAPPHIRE CRYSTAL  MOVEMENT JAPAN',.02,.050,12.15,'600 1.00px Arial,Helvetica,sans-serif',false)
 writeArc('WATER RESISTANT 20bar',-2.06,.054,12.15,'600 1.00px Arial,Helvetica,sans-serif',false)
 writeArc('[KY]  F692-UAA0',1.96,.058,12.15,'600 1.00px Arial,Helvetica,sans-serif',false)
 writeArc('EPSON',0,.105,12.10,'700 1.48px Arial,Helvetica,sans-serif',true)
 // Central Orient diver two-dolphin emblem inside concentric rings.
 c.lineWidth=.22
 for(const r of [8.35,7.70]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 c.save();c.beginPath();c.arc(0,0,7.55,0,tau);c.clip()
 // Horizontal sea wave bands behind leaping dolphins.
 c.lineWidth=.30
 for(let y=-6.2;y<=6.2;y+=1.28){
  c.beginPath();c.moveTo(-7.6,y);c.quadraticCurveTo(-3.6,y-.52,0,y);c.quadraticCurveTo(3.6,y+.52,7.6,y);c.stroke()
 }
 // Two leaping dolphins mirrored around the center medallion.
 c.fillStyle='rgba(86,88,92,.88)'
 for(const s of [-1,1]){
  c.save();c.scale(s,s)
  c.beginPath()
  c.moveTo(-5.0,-1.6)
  c.bezierCurveTo(-3.4,-4.9,1.2,-5.8,4.8,-3.1)
  c.bezierCurveTo(2.5,-3.1,.2,-3.3,-1.8,-2.0)
  c.bezierCurveTo(-2.8,-1.3,-3.6,-.3,-4.3,.5)
  c.lineTo(-5.4,-.2);c.closePath();c.fill()
  c.beginPath();c.moveTo(-.3,-4.4);c.lineTo(1.1,-5.9);c.lineTo(1.4,-4.1);c.closePath();c.fill()
  c.restore()
 }
 c.restore()
},0xf0f1f3))

function buildBack(root:T.Group,mark:T.Material,notch=1){
 // Mirror-polished sloped outer caseback ring + circular satin-brushed flat center medallion (outward/-Z winding, matching 14_wn.png).
 put(root,polar([[18.8,2.45],[18.4,2.10],[17.3,2.0],[16.9,1.55],[16.4,1.35],[15.2,1.25],[14.5,.35],[13.8,0]]),polish)
 put(root,polar([[13.8,0],[0,0]]),satin)
 const back=groupAt(root);back.rotation.y=pi
 // Six wrench notches at 30°, 90°, 150°, 210°, 270°, 330° (3h & 9h axes, none at 12h/6h), seated flush in the bevel.
 const notchMat=sharedStd({color:0x666a70,metalness:.75,roughness:.44,envMapIntensity:.45})
 for(let i=0;i<6;i++){
  const n=groupAt(back,0,0,0,i*pi/3+pi/6)
  box(n,notchMat,0,15.85,-1.28,1.85*notch,1.25*notch,.16*notch,.04)
 }
 put(back,new T.CircleGeometry(13.75,128),mark,0,0,.012)
}

/* ---------- 120-Click Continuous Scalloped Bezel & Aluminum Insert ---------- */

// Crisp Eurostile / Microgramma rounded-square bezel numerals (r = 15.90..18.30 mm, h = 2.40 mm).
function drawBezelDigit(c:CanvasRenderingContext2D,d:string){
 const top=-18.07,mid=-17.10,bot=-16.13,r=.40
 c.lineWidth=.46;c.lineCap='butt';c.lineJoin='round'
 c.beginPath()
 if(d==='0'){
  c.roundRect(-.87,top,1.74,bot-top,r)
 }else if(d==='1'){
  // Bold stem + angled left flag matching kamasu-usa-bezel-nums.jpg.
  c.moveTo(-.48,-17.34);c.lineTo(.28,-18.07);c.lineTo(.28,-15.90)
 }else if(d==='2'){
  c.moveTo(-.85,-17.46);c.arcTo(-.85,top,0,top,r);c.arcTo(.85,top,.85,mid,r)
  c.arcTo(.85,mid,0,mid,r);c.arcTo(-.85,mid,-.85,bot,r);c.lineTo(-.85,bot);c.lineTo(1.06,bot)
 }else if(d==='3'){
  c.moveTo(-.96,top);c.arcTo(.85,top,.85,mid,r);c.arcTo(.85,mid,0,mid,r);c.lineTo(-.38,mid)
  c.moveTo(.10,mid);c.arcTo(.85,mid,.85,bot,r);c.arcTo(.85,bot,0,bot,r);c.lineTo(-.96,bot)
 }else if(d==='4'){
  c.moveTo(.48,-15.90);c.lineTo(.48,-18.12);c.lineTo(-.86,-16.64);c.lineTo(1.06,-16.64)
 }else if(d==='5'){
  c.moveTo(.98,top);c.lineTo(-.84,top);c.lineTo(-.84,-17.18);c.arcTo(.85,-17.18,.85,bot,r)
  c.arcTo(.85,bot,0,bot,r);c.arcTo(-.85,bot,-.85,-16.52,r);c.lineTo(-.85,-16.48)
 }
 c.stroke()
}

const insertMat=once(()=>sharedStd({roughness:.24,metalness:.10,envMapIntensity:.42,map:canvasTex(2048,2048,c=>{
 const R=18.86,S=1024/R
 c.translate(1024,1024);c.scale(S,S)
 // Deep black anodized aluminum diver bezel insert (r = 15.62..18.82 mm, 3.20 mm width).
 c.fillStyle='#0a0c10';c.beginPath();c.arc(0,0,R+.2,0,tau);c.fill()
 const g=c.createRadialGradient(0,0,15.6,0,0,R)
 g.addColorStop(0,'rgba(255,255,255,.03)');g.addColorStop(.5,'rgba(255,255,255,.015)');g.addColorStop(1,'rgba(0,0,0,.16)')
 c.fillStyle=g;c.beginPath();c.arc(0,0,R,0,tau);c.fill()

 c.fillStyle=c.strokeStyle='#eceef0'
 // 12 o'clock inverted white triangle (r = 15.90..18.30 mm, leaving exact seat for 3D lumed pip).
 c.beginPath();c.moveTo(-2.15,-18.30);c.lineTo(2.15,-18.30);c.lineTo(0,-15.90);c.closePath();c.fill()
 c.fillStyle='#0a0c10';c.beginPath();c.arc(0,-17.25,.70,0,tau);c.fill()

 c.fillStyle=c.strokeStyle='#eceef0'
 // 5, 15, 25, 35, 45, 55 bold white radial bars (r = 15.95..18.30 mm).
 for(const m of [5,15,25,35,45,55]){
  c.save();c.rotate(m*pi/30)
  c.fillRect(-.38,-18.30,.76,2.35)
  c.restore()
 }
 // All 38 uniform bezel dots (rad = 0.24 mm) along the inner third r = 16.45 mm, including m = 1 and m = 59.
 const skip=new Set([0,5,9,10,11,15,19,20,21,25,29,30,31,35,39,40,41,45,49,50,51,55])
 for(let m=1;m<60;m++){
  if(skip.has(m))continue
  c.save();c.rotate(m*pi/30)
  c.beginPath();c.arc(0,-16.45,.24,0,tau);c.fill()
  c.restore()
 }
 // Symmetric rounded-square numerals 10, 20, 30, 40, 50 centered radially on r = 15.90..18.30 mm.
 for(const [num,ang] of [['10',60],['20',120],['30',180],['40',240],['50',300]] as const){
  c.save();c.rotate(ang*pi/180)
  const gap=num[0]==='1'?1.10:1.30
  c.save();c.translate(-gap,0);drawBezelDigit(c,num[0]);c.restore()
  c.save();c.translate(num[0]==='1'?.92:1.30,0);drawBezelDigit(c,num[1]);c.restore()
  c.restore()
 }
})}))

// Conical 60-notch scalloped bezel profile (29°–36° bright upper scalloped bevel + vertical lower grip rim, matching 17_gnomon.jpg & orientusa_0.png).
const BEZEL_RIM:Pair[]=[
 [19.30,8.60],[20.55,8.72],[20.85,9.35],[20.90,10.45],[20.72,11.15],[20.10,11.68],[19.42,12.16],[18.82,12.50]
]
function rimAt(v:number):Pair{
 const s=v*(BEZEL_RIM.length-1),i=Math.min(BEZEL_RIM.length-2,Math.floor(s)),f=s-i
 return [lerp(BEZEL_RIM[i][0],BEZEL_RIM[i+1][0],f),lerp(BEZEL_RIM[i][1],BEZEL_RIM[i+1][1],f)]
}

function scallopedGrip(root:T.Group){
 // One continuous 60-notch scalloped steel diver bezel mesh sampled top-down (rimAt(1-v)) so normals point outward & upward!
 const cols=12,U=60*cols,V=24
 const skirtGeo=grid(U,V,(u,v)=>{
  const step=Math.round(u*U),notch=Math.floor(step/cols),k=step-notch*cols
  const [r,z]=rimAt(1-v)
  const t=(k+.5)/cols-.5
  const az=max(0,1-(t/.38)**2)**1.2
  const vz=smoothstep(z,9.45,10.20)*(1-smoothstep(z,11.90,12.38))
  const cut=.30*az*vz
  const ang=(notch+.5+t)*tau/60
  return [(r-cut)*sin(ang),(r-cut)*cos(ang),z]
 })
 // Weld the u = 0 / u = 1 seam normals at 12 o'clock so no vertical crease shows.
 const sn=skirtGeo.attributes.normal,stride=U+1
 for(let j=0;j<=V;j++){
  const a=j*stride,b=a+U
  const nx=sn.getX(a)+sn.getX(b),ny=sn.getY(a)+sn.getY(b),nz=sn.getZ(a)+sn.getZ(b)
  const l=Math.hypot(nx,ny,nz)||1
  sn.setXYZ(a,nx/l,ny/l,nz/l);sn.setXYZ(b,nx/l,ny/l,nz/l)
 }
 sn.needsUpdate=true
 put(root,skirtGeo,polish)
}

function buildBezel(root:T.Group,insert:T.Material,grip=scallopedGrip){
 grip(root)

 // Inner crystal-seat bezel lip (15.05..15.66 mm) and outer chamfer around insert (18.78..19.06 mm).
 put(root,polar([[CRYSTAL_R,12.05],[CRYSTAL_R,12.58],[15.56,12.60],[15.66,12.50],[15.62,12.28]]),polish)
 put(root,polar([[18.76,12.40],[18.84,12.53],[18.98,12.52],[19.10,12.40]]),polish)

 // Gently sloped black aluminum bezel insert ring (r = 15.62..18.82 mm, 3.20 mm radial width).
 const insertGeo=grid(256,6,(u,v)=>{
  const r=lerp(15.62,18.82,v),z=lerp(12.50,12.34,v),ang=u*tau
  return [r*sin(ang),r*cos(ang),z]
 })
 const pos=insertGeo.attributes.position,uv=insertGeo.attributes.uv
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i)
  uv.setXY(i,.5+x/(2*18.86),.5+y/(2*18.86))
 }
 uv.needsUpdate=true
 put(root,insertGeo,insert)

 // 3D lumed pip seated inside 12 o'clock triangle (rotateX(+pi/2) aligns hemisphere dome with +Z!).
 const pip=groupAt(root,0,17.25,12.43)
 put(pip,polar([[.49,0],[.49,.14],[.68,.14],[.68,0]]),polish)
 put(pip,new T.SphereGeometry(.50,28,14,0,tau,0,pi/2).rotateX(pi/2).scale(1,1,.45),MAT.creamLume,0,0,.06)
}

/* ---------- Sunburst Crimson Dial, Day-Date Window & Barracuda Markers ---------- */

const dialMat=once(()=>{
 const print=dialCanvas(3072,DIAL_R,c=>{
  c.fillStyle=c.strokeStyle='#ffffff'
  // 60-minute white track: 1-min ticks at non-5-min marks, large square at 3h, small squares at all other 10 hours (none at 12h).
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*pi/30)
   if(i===15){
    c.fillRect(-.43,-14.14,.86,.82)
   }else if(i>0&&i%5===0){
    c.fillRect(-.27,-14.14,.54,.56)
   }else if(i%5!==0){
    c.fillRect(-.082,-14.12,.164,.84)
   }
   c.restore()
  }
  // Orient two-lion crest (with both SHADE & RED punched out so dial shows inside the shield around O),
  // ORIENT wordmark, and cursive Automatic positioned directly below the 12h triangle.
  c.save();c.translate(0,.12);c.scale(.97,.97)
  paintCrest(c)
  c.fill(new Path2D(NAME),'evenodd')
  c.fill(new Path2D(AUTOMATIC),'evenodd')
  c.restore()
  // Spotless Orient cursive Water Resist reused from orient-print.ts + crisp sans-serif 20 bar.
  c.save();c.translate(-.10,5.38);c.scale(.94,1.06);c.translate(0,-6.54)
  c.fill(new Path2D(RESIST),'evenodd')
  c.restore()
  c.save();c.translate(0,6.53);c.scale(1.10,.92)
  c.font='700 .66px Arial,Helvetica,sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText('20 bar',0,0)
  c.restore()
  // Curved dial code F692-UAC4 TH 2 along the lower-left rim between 6h and 7h (reading left-to-right).
  const code='F692-UAC4 TH 2'
  c.font='600 .28px Arial,Helvetica,sans-serif';c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<code.length;i++){
   const ang=(25-i*(19/(code.length-1)))*pi/180
   c.save();c.rotate(ang);c.fillText(code[i],0,14.40);c.restore()
  }
 })
 return sunray(print,{shade:new T.Color(0x3c0809),highlight:new T.Color(0x741315),lettering:new T.Color(0xf4f2ee)},.05)
})

// Crisp white day-date wheel showing red SUN and bold black 8 (matching orientusa_0.png).
const dayDateTex=(mako:boolean)=>once(()=>sharedStd({roughness:.62,metalness:0,envMapIntensity:.25,map:calendarTex(1024,384,{weekday:0,date:8},(c,roll)=>{
 c.fillStyle='#f1f1ef';c.fillRect(0,0,1024,384)
 const sg=c.createLinearGradient(0,0,0,64)
 sg.addColorStop(0,'rgba(0,0,0,.22)');sg.addColorStop(1,'rgba(0,0,0,0)')
 c.fillStyle=sg;c.fillRect(0,0,1024,64)
 c.textAlign='center';c.textBaseline='middle'
 // Sunday is red and Saturday blue on Japanese wheels.
 c.font=mako?'700 274px Arial,Helvetica,sans-serif':'700 228px Arial,Helvetica,sans-serif'
 roll('weekday',[7,0,540,384],value=>{
  c.fillStyle=[mako?'#dd1119':'#c92630','#151618','#151618','#151618','#151618','#151618','#2a62ae'][value]
  c.translate(275,204);c.scale(.94,1);c.fillText(WEEKDAYS[value],0,0,505)
 })
 c.fillStyle='#151618';c.font=mako?'400 300px Arial,Helvetica,sans-serif':'700 258px Arial,Helvetica,sans-serif'
 roll('date',[570,0,454,384],value=>{c.translate(795,204);c.scale(mako?(value<10?1.65:1.18):1.12,.96);c.fillText(String(value),0,0)})
})}))

const makoDate=dayDateTex(true),kamasuDate=dayDateTex(false)
export function buildDayDate(p:T.Group,mako=false){
 // 3 o'clock Day-Date aperture (x = 4.52..12.40 mm, y = ±1.48 mm) + beveled silver frame & divider.
 put(p,new T.PlaneGeometry(7.30,2.38),mako?makoDate():kamasuDate(),8.46,0,.05)
 const ddOut:Pair[]=[[4.52,-1.48],[12.40,-1.48],[12.40,1.48],[4.52,1.48]]
 const ddL:Pair[]=[[4.86,-1.15],[8.62,-1.15],[8.62,1.15],[4.86,1.15]]
 const ddR:Pair[]=[[8.96,-1.15],[12.06,-1.15],[12.06,1.15],[8.96,1.15]]
 if(!mako){put(p,shapeWithHoles(ddOut,[ddL,ddR],.26,.04),handMetal,0,0,.04);return}
 // A thin steel line, then deep white walls that slope to the wheels, and a bright divider.
 const inner:Pair[]=[[4.68,-1.32],[12.24,-1.32],[12.24,1.32],[4.68,1.32]]
 put(p,shapeWithHoles(ddOut,[inner],.22,.04),handMetal,0,0,.04)
 put(p,shapeWithHoles(inner,[ddL,ddR],.06,.11),sharedStd({color:0xe4e5e2,roughness:.45}),0,0,.08)
 put(p,new T.BoxGeometry(.12,2.64,.1),handMetal,8.79,0,.22)
}

function buildDialAndMarkers(root:T.Group){
 const p=groupAt(root,0,0,DIAL_Z)
 // Sunburst warm oxblood crimson dial disc.
 put(p,new T.CircleGeometry(DIAL_R+.04,256),dialMat()).receiveShadow=true
 // Inner brushed dark-steel rehaut sloping up to crystal seat.
 put(p,polar([[DIAL_R-.04,-.04],[CRYSTAL_R,2.30]]),soft)

 // Warm cream-ivory Super-LumiNova (matching orientusa_0.png & glowing green in Night lume).
 const lume=MAT.creamLume

 // Applied 12 o'clock equilateral inverted triangle (w = 4.48 mm, h = 4.47 mm, apex at 9.25 mm).
 const triOuter:Pair[]=[[-2.24,13.72],[2.24,13.72],[0,9.25]]
 const triHole:Pair[]=[[-1.82,13.44],[1.82,13.44],[0,9.78]]
 put(p,shapeWithHoles(triOuter,[triHole],.34,.04),handMetal,0,0,.02)
 slab(p,triHole,lume,.06,.30,.02)

 // Applied 6h and 9h rectangular batons (beveled steel frame + inset cream Super-LumiNova).
 for(const hr of [6,9]){
  const g=groupAt(p,0,0,0,-hr*pi/6)
  const out:Pair[]=[[-.88,9.15],[.88,9.15],[.88,13.42],[-.88,13.42]]
  const hol:Pair[]=[[-.63,9.40],[.63,9.40],[.63,13.16],[-.63,13.16]]
  put(g,shapeWithHoles(out,[hol],.34,.04),handMetal,0,0,.02)
  slab(g,hol,lume,.06,.30,.02)
 }

 // Applied 1, 2, 4, 5, 7, 8, 10, 11h tapered trapezoidal "barracuda teeth" markers clearing the 5-min squares.
 for(const hr of [1,2,4,5,7,8,10,11]){
  const g=groupAt(p,0,0,0,-hr*pi/6)
  const out:Pair[]=[[-.55,9.45],[.55,9.45],[.84,13.42],[-.84,13.42]]
  const hol:Pair[]=[[-.36,9.70],[.36,9.70],[.60,13.16],[-.60,13.16]]
  put(g,shapeWithHoles(out,[hol],.34,.04),handMetal,0,0,.02)
  slab(g,hol,lume,.06,.30,.02)
 }

 buildDayDate(p)

 // Signature Orient Kamasu hands (zero rear tails on hour & minute hands; 100% silver seconds on Red Dial).
 const hr=handAt(p,'hour',.48,53.5*pi/180)
 ridged(hr,handMetal,[[-.66,0],[.66,0],[.82,4.75],[-.82,4.75]],.04,.18)
 const hrHeadOut=mirror([[.72,4.65],[1.98,4.30],[.08,9.05]])
 const hrHeadLume=mirror([[.02,5.20],[1.50,4.68],[.06,8.48]])
 put(hr,shapeWithHoles(hrHeadOut,[hrHeadLume],.17,.025),handMetal)
 slab(hr,hrHeadLume,lume,.03,.14,.012)
 coin(hr,handMetal,.92,0,.20)

 const mn=handAt(p,'minute',.86,-49.2*pi/180)
 const mnOut=mirror([[.48,0],[.56,2.0],[.84,7.60],[.58,11.40],[.06,13.75]])
 const mnLume=mirror([[.36,2.25],[.55,7.50],[.30,11.45],[.04,13.05]])
 put(mn,shapeWithHoles(mnOut,[mnLume],.16,.025),handMetal)
 slab(mn,mnLume,lume,.03,.13,.012)
 coin(mn,handMetal,.82,0,.20)

 // 100% polished silver seconds hand with bold tapered counterweight paddle & inward arrowhead (r = 8.65..11.10 mm).
 const sc=handAt(p,'seconds',1.24,143.7*pi/180)
 slab(sc,mirror([[.48,-4.95],[.32,-1.50],[.24,-.90],[.13,1.0],[.11,8.60],[.58,8.65],[.10,11.10],[.05,13.70]]),handMetal,0,.08,.012)
 slab(sc,[[-.36,8.85],[.36,8.85],[0,10.65]],lume,.04,.07,.008)
 coin(sc,handMetal,.68,0,.22)
 coin(sc,soft,.14,.22,.02)

 // Flat sapphire crystal (top at z = 12.80 mm).
 put(p,polar([[CRYSTAL_R,2.30],[CRYSTAL_R,2.82],[CRYSTAL_R-.08,2.94],[CRYSTAL_R-.20,3.00],[0,3.00]]),MAT.crystal).renderOrder=1
}

/* ---------- Orient Twin-Pusher Diver Clasp & 9.3 mm 3-Link Bracelet ---------- */

const orientClaspMark=(recessed:boolean)=>once(()=>engraving(14.5,7.8,c=>{
 if(recessed){
  c.save();c.translate(0,13.71);c.scale(1.92,1.92)
  c.fillStyle='#4a4d52';paintCrest(c);c.fill(new Path2D(NAME),'evenodd')
  c.restore()
 }
 c.fillStyle=recessed?'#94979d':'#5a5d62'
 c.save();c.translate(0,13.8);c.scale(1.92,1.92)
 paintCrest(c)
 c.fill(new Path2D(NAME),'evenodd')
 c.restore()
}))

const kamasuMark=orientClaspMark(false),makoMark=orientClaspMark(true)
const orientDiverClasp=(mako:boolean):ClaspStyle=>({half:16.8,build(space){
 const w=space.width/2+.95,{top}=space,low=space.low+.4,end=17.4
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 // Seamless unbroken brushed cover curving directly into the rounded U-shaped fingernail recess beneath the bail.
 const well=(x:number)=>4.6+1.6*(x/w)**2-2.8*(1-smoothstep(abs(x),mako?3.2:2.4,mako?6.1:4.4))
 cover.tile({x:[-w,w],s:[-end,well],top:top+.55,low,face:satin,edge:polish,bevel:mako?.34:.22})
 cover.tile({x:[-w+.3,w-.3],s:[1.5,5.4],top:top+.22,low,face:soft,edge:polish,bevel:.10})
 cover.tile({x:[-w,w],s:[5.2,mako?10.8:end-.5],top:top+.55,low,face:satin,edge:polish,bevel:.22})
 if(mako)cover.decal(makoMark(),12.4,6.7,-11.4,top+.55)
 else cover.decal(kamasuMark(),14.5,7.8,-6.2,top+.55)
 cover.pushers(8.4,(top+low)/2+.05,w+.12,[.8,4.6,1.5],polish)
 cover.done()
 // The Mako safety pivots on the last bracelet link, which stays on the 6 o'clock half.
 if(mako){
  const plate=space.piece('clasp-link',6,11.6,top)
  plate.tile({x:[-w,w],s:[10.8,end-.5],top:top+.55,low,face:satin,edge:polish,bevel:.18})
  put(plate.mount(11.6,top+.6),new T.CylinderGeometry(.39,.39,2*w,16).rotateZ(pi/2),polish)
  plate.done()
 }
 // Narrow curved flip-lock safety bail (4.0..6.0 mm long) leaving upper cover nose visible above it (matching orientusa_3.png).
 const lock=space.piece('clasp-lock',6,11.6,top+.6,-1.9)
 const bailCurve=(x:number)=>4.2+1.9*(x/w)**2
 lock.tile({x:[-w-.06,w+.06],s:[bailCurve,11.6],top:top+1.30,low:top+.56,face:satin,edge:polish,bevel:.24})
 lock.done()
 fold(space,[end*.4,1.3],[-end*.88,.9],[end*.88,.5])
}})

function diverBracelet(root:T.Object3D,a:number,b:number,mako:boolean){
 const width=22,claspWidth=18.5,thick=3.2,startY=HALF_L-1.15,startZ=2.95
 const centre=mako?8.5/width:.46,shares=[(1-centre)/2,centre,(1-centre)/2]
 let x=-width/2
 const cols:Column[]=shares.map((sh,i)=>{
  const w=width*sh;x+=w
  return i===1
   ? {x:x-w/2,width:w,face:satin,edge:polish,phase:.5,lift:.05,bevel:.14}
   : {x:x-w/2,width:w,face:satin,edge:polish,side:polish,bevel:.14}
 })
 buildBracelet(root,{
  path:new BandPath(wristCurve(a,b,startY,startZ,thick/2+.3)),
  pitch:9.3,thick,arch:.34,roll:.75,taper:claspWidth/width,core:mako?4.25:0,
  columns:cols,
  // Smooth single-piece brushed end-link spanning full 22 mm between lugs (matching 17_gnomon.jpg & orientusa_0.png).
  endLink:{from:16.2,top:y=>deck(y)-.14,bend:startY-6,joint:startY+.35},
  clasp:orientDiverClasp(mako)
 })
}

/* ---------- Full Orient Kamasu Assembly ---------- */

// The AA02 has the same safety clasp, case construction and calendar as the Kamasu.
export function orientDiver(a:number,b:number,mako?:{insert:T.Material;back:T.Material;grip:(root:T.Group)=>void}){
 const root=new T.Group()
 // Brushed lug tops + polished flanks + sculpted 3 o'clock crown guards.
 const skin={inner:INNER,length:HALF_L,clip:CLIP,flank,deck,foot,steep:(_x:number,y:number)=>abs(y)<4.4}
 const body=groupAt(root)
 if(mako)body.scale.set(41.5/41.8,23.5/HALF_L,1)
 caseSkin(body,1,caseOutline(true),skin)
 caseSkin(body,-1,caseOutline(false),skin)
 // The Mako's flanks stand out beside its narrower bezel. The lugs stay where they are.
 if(mako)body.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  const p=o.geometry.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),out=(x<0?.34:.06)*smoothstep(abs(x),15,19.5)*(1-smoothstep(abs(p.getY(i)),6,13))
   p.setX(i,x+Math.sign(x)*out)
  }
 })
 // Closed midcase drum under the bezel (outward winding).
 put(root,polar([[14.6,8.6],[18.3,8.55],[18.7,8.1],[18.7,2.8],[18.4,2.3]]),polish)
 buildBack(root,mako?.back??backMark(),mako?1.25:1)
 const crown=groupAt(root)
 if(mako)crown.scale.x=.981
 buildCrown(crown,!!mako)
 const bezel=groupAt(root)
 if(mako)bezel.scale.set(41.5/41.8,41.5/41.8,12.8/12.6)
 buildBezel(bezel,mako?.insert??insertMat(),mako?.grip)
 // All-brushed 9.3 mm 3-link diver bracelet (22 mm tapering to 18.5 mm) with Orient safety diver clasp.
 fitBand(root,a,b,(band,x,y)=>diverBracelet(band,x,y,!!mako))
 return root
}

function kamasu(a:number,b:number){
 const root=orientDiver(a,b)
 buildDialAndMarkers(root)
 return root
}

export const models:Models={
 'orient-kamasu':kamasu
}
