import * as T from 'three'
import {coin,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {blackResin,buildStrap,slotShape} from '../../strap.ts'
import {SAYS,buildScreen} from '../../digital.ts'
import type {Field,Sign} from '../../digital.ts'
import {mask} from '../../dial-print.ts'
import {squareType} from '../../square-type.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import {dimple,line,outline} from '../../brands/gshock.ts'
import type {Corner} from '../../brands/gshock.ts'
import * as PRINT from '../../print/ga110-print.ts'
import type {Models} from '../../index.ts'

// Casio G-Shock GA-110-1B (Module 5146, 51.2 × 55.0 × 16.9 mm).
// Case silhouette measured on straight-on 2000 px GA-110 front photo (24.65 px/mm); dial opening, markers,
// Y-bridge, subdial, LCDs and hands matched directly to straight-on GA-110-1B photo (13.34 px/mm).

const {PI:pi,abs,sin,cos,atan2,hypot,min,max,sqrt}=Math
const {lerp,clamp,smoothstep}=T.MathUtils

/** Heights above the wrist (z = 0 at raised steel caseback bottom, z = 16.9 at bezel crest). */
const CREST=16.9,GLASS=14.3,REHAUT_LOW=11.0,BRIDGE_Z=10.6,DIAL_Z=10.1,LCD_Z=9.4
/** Inner bezel opening radius (crystal edge, measured 18.0 mm at true 13.34 px/mm). */
const OPEN=18.0
/** Scale factors converting PRINT paths traced at 39.0625 px/mm to true physical mm scale. */
const K=0.925,K_BEZEL=0.895

const STEEL=metal('steel','polish'),BRUSHED=metal('steel','satin'),CHROME=metal('steel','polish')
const GUNMETAL=sharedStd({color:0x2b2d32,roughness:.38,metalness:.65,envMapIntensity:.9})
const SLATE_BRIDGE=sharedStd({color:0x48505e,roughness:.46,metalness:.3,envMapIntensity:.82})
const BRIDGE_DARK=sharedStd({color:0x30353f,roughness:.52,metalness:.24,envMapIntensity:.68})
const GEAR_MAT=sharedStd({color:0x3c424c,roughness:.4,metalness:.5,envMapIntensity:.9})
const HAND_METAL=sharedStd({color:0xf4f7fc,roughness:.28,metalness:.18,envMapIntensity:1.05})
const DARK_MAT=sharedStd({color:0x0b0c0f,roughness:.62,envMapIntensity:.32})
const LCD_BG=sharedStd({color:0x1f232c,roughness:.46,envMapIntensity:.22})
const LCD_SEG=sharedStd({color:0x5f6674,roughness:.48,envMapIntensity:.42})
const SUBDIAL_GEAR=sharedStd({color:0xf2f5fa,roughness:.28,metalness:.18,envMapIntensity:1.05})

const KNURL_RESIN=once(()=>{
 const sz=256,bump=canvasTex(sz,sz,c=>{
  c.fillStyle='#404040';c.fillRect(0,0,sz,sz)
  const step=16
  for(let y=-sz;y<sz*2;y+=step)for(let x=-sz;x<sz*2;x+=step){
   c.fillStyle='#f0f0f0'
   c.beginPath()
   c.moveTo(x,y-step*.38);c.lineTo(x+step*.38,y);c.lineTo(x,y+step*.38);c.lineTo(x-step*.38,y);c.closePath()
   c.fill()
  }
 })
 bump.wrapS=bump.wrapT=T.RepeatWrapping;bump.repeat.set(1.3,1.3);bump.colorSpace=T.NoColorSpace
 return sharedStd({color:0x2f3237,bumpMap:bump,bumpScale:1.6,roughness:.54,metalness:.08,envMapIntensity:.65})
})

/* ---------- Sculpted Resin Case & Bezel ---------- */

const PLAN:Corner[]=[
 [25.6,0,.3],[25.6,2.8,.8],[24.7,3.7,.6],[23.4,4.7,.5],
 [24.6,6.1,.7],[24.8,8.3,1.8],[24.2,11.1,2.2],[23.1,13.6,1.6],[21.5,15.8,1.2],[20.1,17.0,.6],[16.8,17.5,.5],
 [16.9,19.4,.8],[16.9,22.0,1.2],[16.3,24.4,.8],[14.8,25.3,.5],[14.6,27.5,.5]
]

const planOutline=()=>{
 const raw=outline(PLAN),out:Pair[]=[]
 raw.forEach(([x,y],i)=>{
  const [u,v]=raw[(i+1)%raw.length],n=max(1,Math.ceil(hypot(u-x,v-y)/.36))
  for(let k=0;k<n;k++)out.push([lerp(x,u,k/n),lerp(y,v,k/n)])
 })
 const turn=([x,y]:Pair)=>(atan2(x,y)+tau)%tau
 return out.map(p=>({a:turn(p),p})).sort((p,q)=>p.a-q.a)
}

function caseHeight(x:number,y:number){
 const r=hypot(x,y),ax=abs(x),ay=abs(y)
 const ang=atan2(ax,ay)
 const innerRise=smoothstep(r,OPEN,OPEN+1.45)
 const crownBase=lerp(GLASS+.3,CREST,innerRise)

 const at126=1-smoothstep(ang,.36,.52)
 const arcGroove=at126*Math.exp(-(((r-19.05)/.48)**2))*.52

 const vDist=abs(ang-0.63)
 const vChannel=Math.exp(-((vDist/.055)**2))*smoothstep(r,18.4,19.6)*(1-smoothstep(r,23.5,24.9))*1.45

 const sideSlot=smoothstep(ang,1.24,1.38)*smoothstep(r,19.4,20.3)*(1-smoothstep(r,21.7,22.8))
 let dimples=0
 if(ay<4.6&&ax>19.0&&ax<22.2){
  for(const dy of [-3.2,-1.6,0,1.6,3.2]){
   const dd=hypot(ax-20.55,ay-abs(dy))
   dimples+=dimple(dd,.39,.45)
  }
 }

 const outerDrop=smoothstep(r,22.3,24.2)
 const lugMask=smoothstep(ay,21.2,23.4)*(1-smoothstep(ax,15.3,18.3))
 const lugSlope=lerp(15.6,10.9,clamp((ay-23.1)/4.4,0,1)**1.25)
 const guardH=13.5-0.16*max(0,r-22.8)

 let z=crownBase-arcGroove-vChannel-sideSlot*1.12+dimples
 z-=0.58*clamp((r-20.8)/2.6,0,1)**1.8
 z=lerp(z,guardH,outerDrop*(1-lugMask*.75))
 if(ay>22.3)z=lerp(z,min(z,lugSlope),smoothstep(ay,22.3,24.1))
 const boss=Math.exp(-((hypot(ax-16.2,ay-21.2)/1.8)**2))
 z=lerp(z,11.6,boss*.6)
 return max(9.6,z)
}

function buildShell(root:T.Object3D){
 const all=planOutline(),nx=all.length
 const rays=all.map(({a,p})=>({s:sin(a),c:cos(a),rim:hypot(...p)}))
 type Row={kind:'wall'|'top'|'roll'|'side'|'under';t:number}
 const topSteps=[0,.02,.05,.08,.11,.15,.19,.24,.3,.37,.45,.54,.63,.72,.81,.89,.95,1]
 const rows:Row[]=[
  {kind:'wall',t:0},{kind:'wall',t:1},
  ...topSteps.map(t=>({kind:'top' as const,t})),
  ...[.25,.5,.75,1].map(t=>({kind:'roll' as const,t})),
  ...[.35,.7,1].map(t=>({kind:'side' as const,t})),
  ...[.25,.6,.85,1].map(t=>({kind:'under' as const,t}))
 ]
 const point=(u:number,v:number):Point=>{
  const i=Math.round(u*nx)%nx,{s,c,rim}=rays[i],{kind,t}=rows[Math.round(v*(rows.length-1))]
  const roll=min(.6,(rim-OPEN)*.15),edge=rim-roll
  if(kind==='wall')return [s*OPEN,c*OPEN,lerp(REHAUT_LOW+1.5,GLASS+.3,t)]
  if(kind==='top'){
   const r=lerp(OPEN,edge,t),x=s*r,y=c*r
   return [x,y,caseHeight(x,y)]
  }
  const top=caseHeight(s*edge,c*edge),ay=abs(c*rim),inLug=smoothstep(ay,18.5,21.5)
  const foot=lerp(6.4,4.0,inLug)
  if(kind==='roll'){
   const a=t*pi/2,r=edge+roll*sin(a)
   return [s*r,c*r,top-roll*(1-cos(a))]
  }
  if(kind==='side')return [s*rim,c*rim,lerp(top-roll,min(foot,top-1.2),t)]
  const under=min(rim,inLug>.5?rim*.88:19.6),r=lerp(rim,under,t)
  return [s*r,c*r,lerp(min(foot,top-1.2),lerp(1.2,3.6,inLug),max(0,t-.55)/.45)]
 }
 const g=grid(nx,rows.length-1,(u,v)=>point(u,v))
 const {normal,uv,position}=g.attributes
 for(let j=0;j<rows.length;j++){
  const a=j*(nx+1),b=a+nx,x=normal.getX(a)+normal.getX(b),y=normal.getY(a)+normal.getY(b),z=normal.getZ(a)+normal.getZ(b),l=hypot(x,y,z)||1
  normal.setXYZ(a,x/l,y/l,z/l);normal.setXYZ(b,x/l,y/l,z/l)
 }
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/8+position.getZ(i)*.09,position.getY(i)/8+position.getZ(i)*.09)
 put(root,g,blackResin())

 const [greyInk,recessInk]=bezelLetters()
 paintOnMesh(root,greyInk,g,nx+1,[3,19],(x,y)=>abs(y)>17.2&&abs(x)<11.8)
 paintOnMesh(root,recessInk,g,nx+1,[3,19],(x,y)=>abs(x)>12.4&&abs(y)>4.2&&abs(y)<20.2)

 put(root,polar([[20.4,2.8],[20.4,1.3],[19.8,1.0],[0,1.0]],0,0,96),blackResin())
 const floor=new T.Shape(all.map(({p:[x,y]})=>new T.Vector2(x*.95,y*.95)))
 put(root,new T.ShapeGeometry(floor),blackResin(),0,0,4.1).rotation.y=pi
}

const SPAN=50
function paintOnMesh(parent:T.Object3D,material:T.Material,{attributes:{position,normal}}:T.BufferGeometry,wide:number,[first,last]:Pair,keep:(x:number,y:number)=>boolean){
 const p:number[]=[],q:number[]=[],uv:number[]=[],index:number[]=[]
 for(let j=first;j<=last;j++)for(let i=0;i<wide;i++){
  const k=j*wide+i,x=position.getX(k),y=position.getY(k),b=(j-first)*wide+i
  p.push(x+normal.getX(k)*.035,y+normal.getY(k)*.035,position.getZ(k)+normal.getZ(k)*.035)
  q.push(normal.getX(k),normal.getY(k),normal.getZ(k))
  uv.push(.5+x/SPAN,.5+y/SPAN)
  if(j>first&&i&&keep(x,y))index.push(b-wide-1,b-wide,b,b-wide-1,b,b-1)
 }
 const s=new T.BufferGeometry()
 s.setAttribute('position',new T.Float32BufferAttribute(p,3))
 s.setAttribute('normal',new T.Float32BufferAttribute(q,3))
 s.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 s.setIndex(index)
 put(parent,s,material).castShadow=false
}

const inkPath=(c:CanvasRenderingContext2D,color:string,...paths:string[])=>{
 c.fillStyle=color
 for(const p of paths)c.fill(new Path2D(p),'evenodd')
}

const bezelLetters=once(()=>{
 const greyMap=mask(2048,SPAN,c=>{c.save();c.scale(K_BEZEL,K_BEZEL);inkPath(c,'#fff',PRINT.GSHOCK,PRINT.PROTECTION);c.restore()})
 const greyMat=sharedStd({color:0x868a91,alphaMap:greyMap,bumpMap:greyMap,bumpScale:-1.3,transparent:true,roughness:.58,envMapIntensity:.45})

 const sideMap=mask(2048,SPAN,c=>{
  const arcWord=(text:string,degStart:number,degEnd:number,r:number,h:number,flip=false)=>{
   const step=(degEnd-degStart)/text.length,w=abs(step)*pi/180*r*.72
   for(const [i,ch] of [...text].entries()){
    c.save()
    const deg=degStart+step*(i+.5)
    c.rotate(deg*pi/180+(flip?pi:0))
    const thin=ch==='I'?.21:w,mid=flip?-r:r
    squareType(c,[[ch,-thin/2,thin/2]],[mid+h/2,mid-h/2],[.24,.2])
    c.restore()
   }
  }
  arcWord('ADJUST',-65,-41,20.9,1.38)
  arcWord('REVERSE',39,67,20.9,1.38)
  arcWord('MODE',-114,-134,20.9,1.38,true)
  arcWord('FORWARD',137,108,20.9,1.38,true)
 })
 const recessMat=sharedStd({color:0x050607,alphaMap:sideMap,bumpMap:sideMap,bumpScale:-1.8,transparent:true,roughness:.72,envMapIntensity:.25})
 return [greyMat,recessMat]
})

/* ---------- Pushers & Lug Flank Screws ---------- */

function buildControls(root:T.Object3D){
 const buttons=groupAt(root);buttons.name='buttons'
 const pill=new T.Shape()
 pill.absellipse(0,0,2.35,4.15,0,tau,false,0)
 const pusherGeo=new T.ExtrudeGeometry(pill,{depth:3.1,bevelEnabled:true,bevelThickness:.45,bevelSize:.35,bevelOffset:-.35,bevelSegments:4})
 const {uv,position}=pusherGeo.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/4.5,position.getY(i)/4.5)
 const socketGeo=new T.ExtrudeGeometry(new T.Shape().absellipse(0,0,2.7,4.55,0,tau,false,0),{depth:1.6,bevelEnabled:false})

 for(const sx of [-1,1])for(const sy of [-1,1]){
  const btn=groupAt(buttons,sx*21.8,sy*9.6,8.2)
  btn.rotation.order='ZYX'
  btn.rotation.set(0,sx*pi/2,sx*sy*.44)
  put(btn,pusherGeo,KNURL_RESIN(),0,0,0)
  put(btn,socketGeo,MAT.darkVoid,0,0,.45)

  const hole=groupAt(root,sx*16.25,sy*21.4,7.4)
  hole.rotation.order='ZYX'
  hole.rotation.set(0,sx*pi/2,sx*sy*.22)
  put(hole,polar([[2.0,-.6],[1.95,.55],[1.7,.68],[1.45,.52],[1.4,.12],[0,.12]],0,0,48),blackResin())
  put(hole,polar([[1.25,.12],[1.22,.32],[1.0,.42],[0,.45]],0,0,48),STEEL)
  for(const turn of [.4,.4+pi/2])put(hole,new T.PlaneGeometry(1.35,.26),MAT.darkVoid,0,0,.46).rotation.z=turn*sx*sy
 }
}

/* ---------- Multi-Layer 3D Industrial Dial (Surgical 0.1 mm Match) ---------- */

const arcPts=(cx:number,cy:number,r:number,from:number,to:number,n:number):Pair[]=>
 Array.from({length:n+1},(_,i)=>{const a=lerp(from,to,i/n);return [cx+r*sin(a),cy+r*cos(a)]})

const rehautPrintMat=once(()=>{
 const map=mask(2048,38,c=>{
  c.save();c.scale(K,K)
  inkPath(c,'#fff',PRINT.TOP_SEC,PRINT.BOT_SHOCK,PRINT.LEFT_SPLIT,PRINT.RIGHT_START)
  c.restore()
 })
 return sharedStd({color:0x8e949f,alphaMap:map,transparent:true,depthWrite:false,roughness:.54,envMapIntensity:.45})
})

const casioPrintMat=once(()=>{
 const map=mask(1024,18,c=>{
  c.save();c.translate(-7.7,0);c.scale(.98,.98)
  inkPath(c,'#fff',PRINT.CASIO_BOX)
  c.restore()
 })
 return sharedStd({color:0xf4f7fc,alphaMap:map,transparent:true,depthWrite:false,roughness:.46,envMapIntensity:.45})
})

/** Outer dark dial plate + crisp bordered minute track + silver inner step arcs + curved "1000" sector. */
const dialBaseMat=once(()=>{
 const R=16.5
 const map=dialCanvas(2048,R,c=>{
  c.fillStyle='#08090c';c.fillRect(-R,-R,2*R,2*R)
  // Stepped charcoal-grey outer dial ring (R = 13.7 .. 15.65) matching real GA-110 relief!
  c.fillStyle='#14171d';c.beginPath();c.arc(0,0,16.35,0,tau);c.fill()
  c.fillStyle='#2a2f38';c.beginPath();c.arc(0,0,15.68,0,tau);c.fill()
  c.strokeStyle='#3c424e';c.lineWidth=.22;c.beginPath();c.arc(0,0,15.62,0,tau);c.stroke()
  // Recessed minute track channel (R = 12.05 .. 13.20) & bright silver-grey inner step arcs at 12h & 6h.
  c.fillStyle='#171a20';c.beginPath();c.arc(0,0,13.35,0,tau);c.fill()
  c.strokeStyle='#232730';c.lineWidth=1.18;c.beginPath();c.arc(0,0,12.62,0,tau);c.stroke()
  c.strokeStyle='#7a8290';c.lineWidth=.22;c.beginPath();c.arc(0,0,12.06,0,tau);c.stroke()
  c.fillStyle='#b8c0cc'
  c.beginPath();c.arc(0,0,12.24,-126*pi/180,-56*pi/180);c.arc(0,0,11.9,-56*pi/180,-126*pi/180,true);c.closePath();c.fill()
  c.beginPath();c.arc(0,0,12.24,55*pi/180,125*pi/180);c.arc(0,0,11.9,125*pi/180,55*pi/180,true);c.closePath();c.fill()
  for(let m=0;m<60;m++){
   if(m%5===0)continue
   const behindSub=m>=39&&m<=51
   c.save();c.rotate(m*tau/60)
   c.fillStyle=behindSub?'#4e5562':'#d4dae4'
   c.fillRect(-.105,-13.18,.21,1.12)
   c.restore()
  }

  // Curved metallic silver-grey "1000" sector spanning 1:05 .. 2:35 (R = 10.75 .. 12.14)!
  c.fillStyle='#8e96a5'
  c.beginPath()
  c.arc(0,0,12.14,-58*pi/180,-13*pi/180)
  c.arc(0,0,10.75,-13*pi/180,-58*pi/180,true)
  c.closePath();c.fill()
  c.strokeStyle='#15171b';c.lineWidth=.14;c.stroke()
  c.save();c.translate(7.15,-8.35);c.rotate(43*pi/180)
  c.fillStyle='#ffffff';c.font='700 1.46px sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText('1000',0,.04)
  c.restore()

  // Bright metallic silver-grey crescent arc around right-lower seconds area (3:22 .. 5:15).
  c.fillStyle='#a6aebc'
  c.beginPath();c.arc(0,0,12.14,11*pi/180,68*pi/180);c.arc(0,0,10.85,68*pi/180,11*pi/180,true);c.closePath();c.fill()

  c.fillStyle='#0a0b0f';c.beginPath();c.arc(0,0,6.2,0,tau);c.fill()
 })
 return sharedStd({map,roughness:.52,metalness:.26,envMapIntensity:.78})
})

const subdialMat=once(()=>{
 const R=4.95
 const map=dialCanvas(1024,R,c=>{
  c.fillStyle='#0d0f13';c.fillRect(-R,-R,2*R,2*R)
  const grad=c.createLinearGradient(-R,-R,R,R)
  grad.addColorStop(0,'#989faa');grad.addColorStop(.45,'#d4dae4');grad.addColorStop(.78,'#b2b8c4');grad.addColorStop(1,'#888e9a')
  c.fillStyle=grad;c.beginPath();c.arc(0,0,4.76,0,tau);c.fill()
  c.fillStyle='#1f232b';c.beginPath();c.arc(0,0,2.06,0,tau);c.fill()
  c.strokeStyle='#5a6472';c.lineWidth=.14;c.beginPath();c.arc(0,0,2.06,0,tau);c.stroke()
  // Phase-locked bright white radial speed ticks at exact 6.2° pitch (160° .. 358°) matching real GA-110-1B subdial!
  for(let i=0;i<=32;i++){
   const deg=160+i*6.2,rad=deg*pi/180,major=i%5===3
   c.save();c.rotate(rad)
   c.fillStyle='#ffffff'
   c.fillRect(major?-.1:-.055,-4.7,major?.2:.11,major?1.08:.7)
   c.restore()
  }
  c.fillStyle='#ffffff';c.font='700 .98px sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText('90',.2,-3.05)
  c.fillText('50',-3.05,.05)
  c.fillText('30',-1.85,2.35)
  c.fillText('10',.8,3.05)
  c.fillStyle='#1a1e26';c.fillRect(.9,-.92,3.9,1.84)
  c.fillStyle='#ffffff';c.font='700 .96px sans-serif';c.fillText('OVER',2.65,.04)
 })
 return sharedStd({map,roughness:.3,metalness:.45,envMapIntensity:1.05})
})

const collarTickMat=once(()=>{
 const R=6.5
 const map=dialCanvas(1024,R,c=>{
  c.clearRect(-R,-R,2*R,2*R)
  const a0=(-44-90)*pi/180,a1=(224-90)*pi/180
  c.strokeStyle='#545d6a';c.lineWidth=.18;c.beginPath();c.arc(0,0,6.08,a0,a1);c.stroke()
  // Exact 6.0° (60-division) collar ticks at 12h (-36°..+30°) and 6h (144°..210°) measured directly on photo!
  for(let i=0;i<60;i++){
   const deg=i*6
   const topArc=deg<=30||deg>=324,botArc=deg>=144&&deg<=210
   if(!topArc&&!botArc)continue
   c.save();c.rotate(deg*pi/180)
   c.fillStyle='#8c95a4'
   c.fillRect(-.1,-5.98,.2,.92)
   c.restore()
  }
 })
 return sharedStd({map,transparent:true,depthWrite:false,roughness:.48,metalness:.32,envMapIntensity:.75})
})

const DOT5X7:Record<string,string[]>={
 ' ':['00000','00000','00000','00000','00000','00000','00000'],
 '8':['11111','11111','11111','11111','11111','11111','11111'],
 S:['01110','10001','10000','01110','00001','10001','01110'],
 U:['10001','10001','10001','10001','10001','10001','01110'],
 N:['10001','11001','10101','10011','10001','10001','10001'],
 M:['10001','11011','10101','10001','10001','10001','10001'],
 O:['01110','10001','10001','10001','10001','10001','01110'],
 T:['11111','00100','00100','00100','00100','00100','00100'],
 E:['11111','10000','10000','11110','10000','10000','11111'],
 W:['10001','10001','10001','10001','10101','11011','10001'],
 D:['11110','10001','10001','10001','10001','10001','11110'],
 H:['10001','10001','10001','11111','10001','10001','10001'],
 F:['11111','10000','10000','11110','10000','10000','10000'],
 R:['11110','10001','10001','11110','10100','10010','10001'],
 I:['01110','00100','00100','00100','00100','00100','01110'],
 A:['01110','10001','10001','11111','10001','10001','10001']
}
function dotMatrixCell(w:number,h:number,gap=.1){
 const dx=(w+gap)/5,dy=(h+gap)/7,names='0123456789abcdefghijklmnopqrstuvwxy'
 const shapes:[string,Pair[]][]=[]
 for(let r=0;r<7;r++)for(let c=0;c<5;c++){
  const x=c*dx,y=h-(r+1)*dy+gap
  shapes.push([names[r*5+c],[[x,y],[x+dx-gap,y],[x+dx-gap,y+dy-gap],[x,y+dy-gap]]])
 }
 const lit:Record<string,string>={}
 for(const [ch,rows] of Object.entries(DOT5X7)){
  let s=''
  for(let r=0;r<7;r++)for(let c=0;c<5;c++)if(rows[r][c]==='1')s+=names[r*5+c]
  lit[ch]=s
 }
 return {shapes,lit}
}

const lcdStaticMat=once(()=>{
 const S=24
 const map=mask(2048,S,c=>{
  c.font='700 .76px sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.save();c.translate(-4.1,-8.55);c.rotate(-28*pi/180);c.fillText('100',0,0);c.restore()
  c.fillText('· 500 ·',.08,-9.85)
  for(const deg of [-17,-12,12,17]){
   const a=deg*pi/180
   c.beginPath();c.arc(9.85*sin(a),-9.85*cos(a),.12,0,tau);c.fill()
  }
 })
 return sharedStd({color:0xb8bec9,alphaMap:map,transparent:true,roughness:.48,envMapIntensity:.5})
})

function buildDial(root:T.Object3D){
 put(root,new T.CircleGeometry(12.6,96),LCD_BG,0,0,LCD_Z)

 const always=()=>true
 const WEEKDAYS=['SUN','MON','TUE','WED','THU','FRI','SAT']
 const dotField:Field={
  name:'weekday',at:[-2.68,6.82],width:1.7,height:2.45,stroke:.05,places:[2.22,4.44],
  cell:dotMatrixCell(1.7,2.45,.035),
  text:({day})=>WEEKDAYS[day.getDay()]
 }
 const barAreas:Pair[][]=[]
 for(let i=0;i<10;i++){
  const a0=(-31+i*6.2+.45)*pi/180,a1=(-31+(i+1)*6.2-.45)*pi/180
  barAreas.push([...arcPts(0,0,11.25,a0,a1,4),...arcPts(0,0,10.35,a1,a0,4)])
 }
 const signs:Sign[]=[
  {name:'dot',areas:[[[.88,-10.35],[1.32,-10.35],[1.36,-9.85],[.92,-9.85]]],on:always},
  {name:'bar',areas:barAreas,on:always}
 ]
 buildScreen(root,LCD_Z+.04,[
  dotField,
  {name:'date',at:[-3.16,-10.35],width:1.72,height:2.95,stroke:.44,gap:.055,lens:true,slant:.06,places:[2.1,4.72,6.86],
   text:({day})=>String(day.getMonth()+1).padStart(2)+String(day.getDate()).padStart(2)},
  {name:'seconds',at:[7.55,-6.62],width:1.3,height:2.45,stroke:.32,gap:.045,lens:true,slant:.06,places:[1.62],
   text:SAYS.seconds}
 ],signs,LCD_SEG)
 put(root,new T.PlaneGeometry(24,24),lcdStaticMat(),0,0,LCD_Z+.05).castShadow=false

 // 3. Main dial plate with cut-outs for the 3 negative LCD windows and 9h subdial.
 const outerDisc=new T.Shape(arcPts(0,0,16.4,0,tau,120).slice(1).map(([x,y])=>new T.Vector2(x,y)))
 const topWin=new T.Path([
  [-6.2,7.1],...arcPts(0,0,11.5,-0.55,0.55,28),[6.2,5.3],[4.2,3.9],...arcPts(0,0,4.9,0.55,-0.55,18)
 ].map(([x,y])=>new T.Vector2(x,y)))
 const botWin=new T.Path([
  [-4.9,-7.2],...arcPts(0,0,5.0,pi+0.68,pi-1.1,20),[10.7,-2.65],[10.7,-6.8],...arcPts(0,0,11.65,pi-0.48,pi+0.48,22)
 ].map(([x,y])=>new T.Vector2(x,y)))
 const subHole=new T.Path(arcPts(-7.22,-.1,4.76,0,tau,64).slice(1).map(([x,y])=>new T.Vector2(x,y)))
 outerDisc.holes.push(topWin,botWin,subHole)
 const dialGeo=new T.ShapeGeometry(outerDisc)
 const {uv:duv,position:dpos}=dialGeo.attributes
 for(let i=0;i<duv.count;i++)duv.setXY(i,.5+dpos.getX(i)/33.0,.5+dpos.getY(i)/33.0)
 put(root,dialGeo,dialBaseMat(),0,0,DIAL_Z)

 for(const pts of [
  [[-6.2,7.1],...arcPts(0,0,11.5,-0.55,0.55,28),[6.2,5.3],[4.2,3.9],...arcPts(0,0,4.9,0.55,-0.55,18)],
  [[-4.9,-7.2],...arcPts(0,0,5.0,pi+0.68,pi-1.1,20),[10.7,-2.65],[10.7,-6.8],...arcPts(0,0,11.65,pi-0.48,pi+0.48,22)]
 ]){
  const turn=pts.reduce((s,[x,y],i)=>{const [u,v]=pts[(i+1)%pts.length];return s+x*v-u*y},0)>0?1:-1
  const wall=grid(pts.length,1,(u,v)=>{const [x,y]=pts.at(turn*Math.round(u*pts.length)%pts.length)!;return [x,y,lerp(DIAL_Z,LCD_Z,v)]})
  put(root,wall,DARK_MAT)
 }

 // 4. Sloped outer rehaut / chapter ring (R = 15.85 .. 18.0) + crisp traced 1/1000 SEC / SPLIT·RESET / START·STOP / SHOCK RESIST.
 const rehautZ=(r:number)=>{
  if(r<=16.15)return lerp(DIAL_Z,11.75,clamp((r-15.85)/.3,0,1))
  if(r<=17.75)return lerp(11.75,13.65,clamp((r-16.15)/1.6,0,1))
  return lerp(13.65,GLASS-.12,clamp((r-17.75)/.25,0,1))
 }
 put(root,polar([[15.85,DIAL_Z],[16.15,11.75],[17.75,13.65],[18.0,GLASS-.12]],0,0,128),DARK_MAT)
 put(root,polar([[16.02,11.78],[16.22,11.98]],0,0,128),GUNMETAL)
 const rehautOverlay=new T.RingGeometry(15.0,17.88,128,12)
 const {uv:ruv,position:rpos}=rehautOverlay.attributes
 for(let i=0;i<rpos.count;i++){
  const x=rpos.getX(i),y=rpos.getY(i),r=hypot(x,y)
  rpos.setZ(i,min(GLASS-.12,rehautZ(r)+.12))
  ruv.setXY(i,.5+x/38,.5+y/38)
 }
 put(root,rehautOverlay,rehautPrintMat(),0,0,0).castShadow=false

 // 5. Twelve applied 3D sculpted metallic silver hour markers matched to edges17.
 for(let h=0;h<12;h++){
  const g=groupAt(root,0,0,0,-h*pi/6)
  const cardinal=h%3===0
  if(cardinal){
   const outer:Pair[]=[[-1.02,12.82],[1.02,12.82],[1.52,15.92],[-1.52,15.92]]
   const inner:Pair[]=[[-.56,13.48],[.56,13.48],[.94,15.38],[-.94,15.38]]
   put(g,shapeWithHoles(outer,[inner],.6,.055),CHROME,0,0,DIAL_Z+.62)
   slab(g,[[-.57,13.47],[.57,13.47],[.95,15.39],[-.95,15.39]],DARK_MAT,DIAL_Z+.26,.24,.02)
  }else{
   const chromePts:Pair[]=[[-.46,12.55],[.46,12.55],[.78,15.62],[-.78,15.62]]
   slab(g,chromePts,CHROME,DIAL_Z+.58,.48,.055)
  }
 }

 buildSubdial(root)
 buildBridgeAndGear(root)
}

function buildSubdial(root:T.Object3D){
 const sx=-7.22,sy=-.1
 const sub=groupAt(root,sx,sy,0)
 put(sub,new T.CircleGeometry(4.76,96),subdialMat(),0,0,DIAL_Z+.14)
 const hsOuter=arcPts(0,0,5.64,-pi*.16,-pi*1.84,48)
 const hsInner=arcPts(0,0,4.74,-pi*1.84,-pi*.16,48)
 slab(sub,[...hsOuter,...hsInner],SLATE_BRIDGE,DIAL_Z+.18,.26,.035)
 // Three subtle satin metallic rivets at -64°, -90°, -116° matched to GA-110-1B photo.
 for(const deg of [-64,-90,-116]){
  const a=deg*pi/180
  coin(sub,DARK_MAT,.34,DIAL_Z+.45,.04,5.2*sin(a),5.2*cos(a))
  coin(sub,GEAR_MAT,.24,DIAL_Z+.48,.04,5.2*sin(a),5.2*cos(a))
 }
 // 3D symmetric 7-tooth spoked gear-sector counterweight opposite the 124° CW arrow tip!
 const ptr=groupAt(sub,0,0,DIAL_Z+.52,-124*pi/180)
 const gearPts:Pair[]=[]
 const teeth=7,spanA=.72
 for(let i=0;i<=teeth*4;i++){
  const a=lerp(pi-spanA,pi+spanA,i/(teeth*4)),tooth=i%4===1||i%4===2
  const r=tooth?3.12:2.72
  gearPts.push([r*sin(a),r*cos(a)])
 }
 for(const p of arcPts(0,0,2.14,pi+spanA,pi-spanA,16))gearPts.push(p)
 slab(ptr,gearPts,SUBDIAL_GEAR,.08,.26,.025)
 for(const spAng of [pi-.68,pi+.68]){
  const ca=cos(spAng),sa=sin(spAng),nx=-ca*.22,ny=sa*.22
  slab(ptr,[[.68*sa+nx,.68*ca+ny],[.68*sa-nx,.68*ca-ny],[2.32*sa-nx,2.32*ca-ny],[2.32*sa+nx,2.32*ca+ny]],SUBDIAL_GEAR,.08,.26,.02)
 }
 slab(ptr,[[-.16,-.28],[.16,-.28],[.54,1.25],[0,3.38],[-.54,1.25]],SUBDIAL_GEAR,.1,.28,.02)
 coin(ptr,BRIDGE_DARK,.92,.04,.34)
 coin(ptr,CHROME,.28,.36,.1)
}

function buildBridgeAndGear(root:T.Object3D){
 const cOuter=arcPts(0,0,6.35,-44*pi/180,224*pi/180,60)
 const cInner=arcPts(0,0,4.82,224*pi/180,-44*pi/180,54)
 slab(root,[...cOuter,...cInner],BRIDGE_DARK,BRIDGE_Z,.58,.04)

 // True GA-110 Y-bridge diagonal arms at 44° (10:30) and 136° (7:30) matched to macro_center.
 for(const angDeg of [44,136]){
  const arm=groupAt(root,0,0,0,angDeg*pi/180)
  slab(arm,[[-1.68,5.1],[1.68,5.1],[1.55,12.2],[.92,13.05],[-.92,13.05],[-1.55,12.2]],BRIDGE_DARK,BRIDGE_Z,.56,.045)
  slab(arm,[[-.44,5.6],[.44,5.6],[.38,11.6],[-.38,11.6]],DARK_MAT,BRIDGE_Z+.54,.04,.01)
 }

 // 3 o'clock horizontal CASIO / WR20BAR plaque tightened to exact edges21 box.
 slab(root,[[4.6,-2.04],[11.9,-2.04],[11.9,2.14],[4.6,2.14]],SLATE_BRIDGE,BRIDGE_Z,.56,.045)
 const pillPts:Pair[]=[[5.0,-1.34],[11.05,-1.34],[11.35,-1.04],[11.35,1.22],[11.05,1.52],[5.0,1.52],[4.7,1.22],[4.7,-1.04]]
 slab(root,pillPts,BRIDGE_DARK,BRIDGE_Z+.54,.24,.03)
 put(root,new T.PlaneGeometry(18,18),casioPrintMat(),7.45,.32,BRIDGE_Z+.85).castShadow=false

 put(root,new T.RingGeometry(4.78,6.35,96),collarTickMat(),0,0,BRIDGE_Z+.65).castShadow=false

 // Authentic 20-tooth central gear wheel matched to macro_center (R = 3.70 .. 4.30).
 const teeth=20,gearOuter:Pair[]=[]
 for(let i=0;i<teeth*4;i++){
  const a=i*tau/(teeth*4),tip=i%4===1||i%4===2
  const r=tip?4.3:3.7
  gearOuter.push([r*sin(a),r*cos(a)])
 }
 const spokeHoles:Pair[][]=[]
 for(let k=0;k<4;k++){
  const a0=k*pi/2+.36,a1=(k+1)*pi/2-.36
  spokeHoles.push([...arcPts(0,0,3.15,a0,a1,10),...arcPts(0,0,2.55,a1,a0,8)])
 }
 put(root,shapeWithHoles(gearOuter,spokeHoles,.46,.03),GEAR_MAT,0,0,11.22)
 coin(root,GUNMETAL,2.3,11.28,.42)
 put(root,polar([[2.3,11.68],[1.72,11.74],[1.55,11.74],[1.5,11.62]],0,0,48),BRIDGE_DARK)
}

/* ---------- Skeletonized Analog Hands (Laser-Locked to diag_crops) ---------- */

function buildHands(root:T.Object3D){
 const circleHole=(y:number,r:number)=>arcPts(0,y,r,0,tau,24).slice(1)

 // Hour hand (+59.0° CCW): dark collar neck, sleek white skeletonized blade with 3 circular cutouts & lume tip!
 const hour=handAt(root,'hour',12.15,59.0*pi/180)
 slab(hour,mirror([[.88,2.1],[1.16,0],[.88,-1.3],[.04,-1.5]]),DARK_MAT,0,.18,.02)
 const hOuter=mirror([[.04,9.45],[.74,7.45],[.98,4.55],[1.1,2.3],[.88,1.85],[.04,1.85]])
 const hHoles=[circleHole(2.78,.54),circleHole(4.58,.46),circleHole(6.15,.34)]
 put(hour,shapeWithHoles(hOuter,hHoles,.2,.025),HAND_METAL,0,0,0)
 slab(hour,mirror([[.03,9.32],[.56,7.48],[.34,7.15],[.03,7.15]]),MAT.whiteLume,.21,.04,.008)

 // Minute hand (-48.2° CCW): dark collar neck, slim skeletonized blade with 3 round holes + long slotted tip cutout!
 const minute=handAt(root,'minute',12.82,-48.2*pi/180)
 slab(minute,mirror([[.88,2.1],[1.16,0],[.88,-1.3],[.04,-1.5]]),DARK_MAT,0,.18,.02)
 const mOuter=mirror([[.03,13.15],[.58,11.55],[.74,6.4],[.94,2.8],[.88,1.85],[.03,1.85]])
 const mSlot:Pair[]=[[-.3,6.45],[.3,6.45],[.22,11.2],[-.22,11.2]]
 const mHoles=[circleHole(2.85,.46),circleHole(4.22,.39),circleHole(5.45,.31),mSlot]
 put(minute,shapeWithHoles(mOuter,mHoles,.2,.025),HAND_METAL,0,0,0)
 slab(minute,mirror([[.02,13.02],[.44,11.55],[.22,11.2],[.02,11.2]]),MAT.whiteLume,.21,.04,.008)

 // Crisp bright metallic circular center hub ring (R = 0.94 .. 1.44 mm) around satin-grey center pinion cap.
 put(minute,polar([[1.44,.18],[1.44,.38],[1.3,.46],[.98,.46],[.94,.36],[.94,.1]],0,0,48),CHROME)
 coin(minute,SLATE_BRIDGE,.92,.18,.22)
 coin(minute,GUNMETAL,.48,.34,.1)
 put(root,new T.CylinderGeometry(.48,.48,1.8,32).rotateX(pi/2),DARK_MAT,0,0,11.6)
}

/* ---------- 4-Screw Stainless Steel Caseback (Module 5146) ---------- */

const backEngraving=once(()=>{
 const map=mask(1536,30,c=>{
  const ring=(text:string,from:number,to:number,r:number,h:number,foot=false)=>{
   const step=(to-from)/text.length,w=abs(step)*pi/180*r*.74
   for(const [i,letter] of [...text].entries()){
    if(letter===' ')continue
    c.save();c.rotate((from+step*(i+.5))*pi/180+(foot?pi:0))
    const middle=foot?-r:r
    if(letter==="'"){c.fillRect(-.09,-(middle+h*.48),.18,h*.36);c.restore();continue}
    const thin=letter==='I'||letter==='.'?.2:w
    squareType(c,[[letter,-thin/2,thin/2]],[middle+h/2,middle-h/2],.18)
    c.restore()
   }
  }
  c.lineWidth=.09;c.beginPath();c.arc(0,0,10.4,0,tau);c.stroke()
  ring('CASIO',-26,6,12.3,1.22)
  ring('5146',14,38,12.3,1.22)
  ring('GA-110',46,82,12.3,1.22)
  ring('ST.STEEL BACK',95,148,12.3,1.22)
  ring("JAPAN MOV'T ET CASED IN THAILAND",154,268,12.3,1.12)
  ring('WATER RESIST 20BAR',274,330,12.3,1.18)
  c.beginPath()
  c.arc(0,0,13.3,(11-90)*pi/180,(41-90)*pi/180)
  c.arc(0,0,11.3,(41-90)*pi/180,(11-90)*pi/180,true)
  c.closePath();c.stroke()
  ring('MAGNETIC RESISTANT',-62,62,9.2,.98)
  ring('SHOCK ABSORBING STRUCTURE',252,108,9.2,.96,true)
  c.save();c.translate(0,.85)
  c.lineWidth=.22;c.lineJoin='round';c.beginPath()
  for(const [x,y] of [[-5.6,-3.2],[5.6,-3.2],[6.8,-1.9],[6.8,1.8],[0,5.0],[-6.8,1.8],[-6.8,-1.9]])c.lineTo(x,y)
  c.closePath();c.stroke()
  c.beginPath();c.moveTo(-4.2,2.2);c.lineTo(4.2,2.2);c.lineTo(0,4.2);c.closePath();c.fill()
  squareType(c,line('SHOCK',[[-5.6,-3.6],[-3.3,-1.3],[-1.0,1.0],[1.3,3.3],[3.6,5.6]]),[2.5,.55],[.4,.32])
  squareType(c,line('RESIST',[[-5.3,-3.4],[-3.1,-1.4],[-1.0,.9],[1.2,1.6],[1.9,3.7],[4.0,5.6]]),[.1,-1.8],[.4,.32])
  c.restore()
  c.lineWidth=.44;c.lineJoin='round';c.beginPath()
  c.moveTo(.75,-7.6);c.bezierCurveTo(.5,-9.0,-.95,-7.9,-1.55,-5.8);c.bezierCurveTo(-2.05,-3.8,-1.2,-2.8,-.3,-4.3);c.lineTo(.2,-5.3)
  c.moveTo(-.95,-5.2);c.lineTo(1.75,-5.8);c.stroke()
 })
 return sharedStd({color:0x6a6d70,alphaMap:map,transparent:true,roughness:.7,metalness:.3,envMapIntensity:.5})
})

function buildBack(root:T.Object3D){
 const quarter:Corner[]=[[19.8,6.8,3.2],[14.2,14.4,4],[13.2,19.4,2.1],[8.8,20.4,1.8],[5.5,19.6,3]]
 const plate=new T.Shape(outline(quarter).map(([x,y])=>new T.Vector2(x,y)))
 put(root,new T.ExtrudeGeometry(plate,{depth:.55,bevelSize:.15,bevelThickness:.15,bevelOffset:-.15,bevelSegments:3}),BRUSHED,0,0,.95)
 const back=groupAt(root,0,0,1.0)
 back.rotation.y=pi
 put(back,polar([[18.2,.08],[17.9,.22],[17.5,.58],[17.0,.88],[16.4,1.0],[0,1.0]],0,0,96),BRUSHED)
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const screw=groupAt(back,sx*10.6,sy*18.1,.02)
  put(screw,polar([[1.48,.02],[1.44,.32],[1.18,.44],[0,.46]],0,0,48),STEEL)
  for(const turn of [.4,.4+pi/2])put(screw,new T.PlaneGeometry(1.38,.3),MAT.darkVoid,0,0,.47).rotation.z=turn
 }
 put(back,new T.CircleGeometry(14.5,64),backEngraving(),0,0,1.006).castShadow=false
}

/* ---------- Integrated Dual-Row Resin Strap & Dual-Prong Buckle ---------- */

function strapRelief(x:number,s:number){
 if(s<10.6){
  const rise=smoothstep(s,2.1,3.2),fall=1-sqrt(1-clamp((s-9.4)/1.2,0,1)**2*.999)
  let d=0
  for(const dx of [-8.8,-4.4,0,4.4,8.8])d+=dimple(hypot(x-dx,s-3.9),.58,.38)
  return -1.3+1.85*rise-1.55*fall+d
 }
 if(s<18.2){
  const rise=smoothstep(s,11.0,12.2),fall=1-sqrt(1-clamp((s-17.0)/1.2,0,1)**2*.999)
  return -1.3+1.7*rise-1.45*fall
 }
 const start=-1.1+1.1*smoothstep(s,18.4,19.8)
 const rail=smoothstep(abs(x),8.4,9.2)*.18
 return start+rail
}

function strapHalfWidth(s:number){
 if(s<2.0)return 10.2+4.4*smoothstep(s,1.5,2.0)
 if(s<10.6)return lerp(14.6,14.2,(s-2.0)/8.6)
 if(s<18.2)return lerp(13.8,13.1,(s-10.6)/7.6)
 return lerp(12.6,11.0,smoothstep(s,18.0,44.0))
}

function dualSlotHoles(){
 const single=slotShape(2.4,3.7)
 const pos=single.attributes.position,nrm=single.attributes.normal,idx=single.index!
 const n=pos.count,p=new Float32Array(n*6),nm=new Float32Array(n*6),ix:number[]=[]
 for(let side=0;side<2;side++){
  const dx=side?-4.8:4.8
  for(let i=0;i<n;i++){
   const k=(side*n+i)*3
   p[k]=pos.getX(i)+dx;p[k+1]=pos.getY(i);p[k+2]=pos.getZ(i)
   nm[k]=nrm.getX(i);nm[k+1]=nrm.getY(i);nm[k+2]=nrm.getZ(i)
  }
  for(let i=0;i<idx.count;i++)ix.push(idx.getX(i)+side*n)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(nm,3))
 g.setIndex(ix)
 return g
}

const buckleMarkMat=once(()=>{
 const map=mask(1024,18,c=>{
  squareType(c,line('G-SHOCK',[[-7.2,-5.3],[-5.0,-3.8],[-3.5,-1.6],[-1.3,.6],[.9,2.8],[3.1,5.0],[5.3,7.2]]),[1.1,-1.1],[.36,.3])
 })
 return sharedStd({color:0x4a4d52,alphaMap:map,bumpMap:map,bumpScale:-1.4,transparent:true,roughness:.62,metalness:.4,envMapIntensity:.45})
})

function buildDualBuckle(band:T.Object3D,a:number,b:number){
 const path=new BandPath(wristCurve(a,b,25.2,5.0,1.75))
 buildStrap(band,{
  path,width:29.2,buckleWidth:22.0,thick:3.0,material:blackResin(),
  resin:{relief:strapRelief,half:strapHalfWidth,steps:[2.0,3.2,3.9,9.6,10.6,11.6,17.2,18.2,19.4]},
  tail:35,
  holes:{pitch:6.8,before:8,after:3,shape:dualSlotHoles,both:true},
  keepers:[{at:13.6,length:12.6,thick:1.15,dots:{r:1.7,at:[[-4.8,0],[4.8,0]]}}],
  buckle:{
   metal:BRUSHED,bow:()=>0,bar:5.4,depth:2.2,square:true,
   bent:{
    at:0,
    build(cover,inner,base){
     const far=4.6,bar=5.6,out=inner+2.2,r=2.0,depth=2.1,rim=.28
     const s=new T.Shape()
     s.moveTo(-out,-5.2);s.lineTo(-out,far+bar-r);s.quadraticCurveTo(-out,far+bar,-out+r,far+bar)
     s.lineTo(out-r,far+bar);s.quadraticCurveTo(out,far+bar,out,far+bar-r);s.lineTo(out,-5.2)
     s.quadraticCurveTo(out,-6.0,out-.8,-6.0);s.lineTo(inner+.5,-6.0);s.quadraticCurveTo(inner,-6.0,inner,-5.2)
     s.lineTo(inner,far-1.2);s.quadraticCurveTo(inner,far,inner-1.2,far)
     s.lineTo(-inner+1.2,far);s.quadraticCurveTo(-inner,far,-inner,far-1.2)
     s.lineTo(-inner,-5.2);s.quadraticCurveTo(-inner,-6.0,-inner-.5,-6.0);s.lineTo(-out+.8,-6.0);s.quadraticCurveTo(-out,-6.0,-out,-5.2);s.closePath()
     const seat=cover.mount(0,base-.5)
     const body=new T.ExtrudeGeometry(s,{depth:depth-2*rim,bevelThickness:rim,bevelSize:rim,bevelOffset:-rim,bevelSegments:5})
     put(seat,body,BRUSHED,0,0,rim)
     put(seat,new T.PlaneGeometry(18,3.6),buckleMarkMat(),0,far+bar*.52,depth+.02).castShadow=false
    },
    tongue(pin){
     const seat=pin.mount(0,1.55)
     const reach=5.4,depth=2.1,prongW=2.1
     const curve=new T.CatmullRomCurve3([[0,-1.2,.65],[0,.2,1.85],[0,2.4,2.15],[0,reach-.9,depth-.12],[0,reach,depth-.75]].map(([x,y,z])=>new T.Vector3(x,y,z)))
     const pts=curve.getPoints(20),side=pts.map((p,i)=>{const t=curve.getTangent(i/20);return {p,n:new T.Vector2(-t.z,t.y).multiplyScalar(.48)}})
     const strip=new T.Shape([...side.map(({p,n})=>new T.Vector2(p.y+n.x,p.z+n.y)),...side.reverse().map(({p,n})=>new T.Vector2(p.y-n.x,p.z-n.y))])
     const prongGeo=new T.ExtrudeGeometry(strip,{depth:prongW-.24,bevelThickness:.12,bevelSize:.12,bevelOffset:-.12,bevelSegments:3})
      .translate(0,0,-prongW/2+.12)
      .applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0)))
     for(const sx of [-4.8,4.8])put(seat,prongGeo,BRUSHED,sx,0,0)
    }
   }
  }
 })
}

/* ---------- Assembly ---------- */

function ga110(a:number,b:number){
 const root=new T.Group()
 buildShell(root)
 buildControls(root)
 buildDial(root)
 buildHands(root)
 buildBack(root)
 put(root,new T.CircleGeometry(OPEN-.06,96),MAT.crystal,0,0,GLASS).renderOrder=1
 fitBand(root,a,b,(band,a,b)=>buildDualBuckle(band,a,b))
 return root
}

export const models:Models={
 'casio-ga-110':(a,b)=>ga110(a,b)
}
