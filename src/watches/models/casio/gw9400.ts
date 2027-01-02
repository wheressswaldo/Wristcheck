import * as T from 'three'
import {grid,groupAt,polar,put,tau} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {blackResin,buildStrap} from '../../strap.ts'
import {SAYS,buildScreen,isPm,segments} from '../../digital.ts'
import type {Field,Sign} from '../../digital.ts'
import {mask} from '../../dial-print.ts'
import {squareType} from '../../square-type.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Corner} from '../../brands/gshock.ts'
import * as PRINT from '../../print/gw9400-print.ts'
import type {Models} from '../../index.ts'

// G-Shock GW-9400-1 Rangeman (module 3410), 53.5 × 55.2 × 18.2 mm.
// Outline, bezel, screws, buttons and dial measured from Casio's straight macro photo (18.15 px/mm)
// and timekeeping front photo (14.64 px/mm); heights from the 3h profile photo (19.51 px/mm);
// caseback from the straight back photo; strap & buckle from the rear 3/4 photo.

const {PI:pi,abs,sin,cos,atan2,hypot,min,max,sqrt,round}=Math
const {lerp,clamp,smoothstep}=T.MathUtils

/** Centre of the circular crystal opening sits 1.45 mm above the case midpoint. */
const UP=1.45
const CREST=18.2,GLASS=15.2,DIAL=14.35,LCD=13.75
const OPEN=15.05
const EYE_X=-6.16,EYE_Y=5.90,EYE_RO=5.36,EYE_RI=3.36

const STEEL=metal('steel','polish'),BRUSHED=metal('steel','satin')
const ANODIZED_RED=once(()=>sharedStd({color:0xbe1622,metalness:.58,roughness:.30,envMapIntensity:1.1}))
const DARK_CASE=once(()=>sharedStd({color:0x101214,roughness:.58,envMapIntensity:.45}))
const PANEL=once(()=>sharedStd({color:0xd5d8ce,roughness:.52,envMapIntensity:.52}))
const INK=once(()=>sharedStd({color:0x050607,roughness:.42,envMapIntensity:.08}))
const WALL=once(()=>sharedStd({color:0x141618,roughness:.72,envMapIntensity:.25}))
const KNURL=once(()=>sharedStd({color:0xd0d4da,metalness:.85,roughness:.26,envMapIntensity:1.05}))

const vectors=(p:Pair[])=>p.map(([x,y])=>new T.Vector2(x,y))
const arc=(r:number,from:number,to:number,n=Math.ceil(abs(to-from)/4)+1,x=0,y=0):Pair[]=>
 Array.from({length:n+1},(_,i)=>{const a=lerp(from,to,i/n)*pi/180;return [x+r*sin(a),y+r*cos(a)]})

function rounded(all:Corner[]){
 const out:Pair[]=[]
 all.forEach(([x,y,r],i)=>{
  const [px,py]=all.at(i-1)!,[qx,qy]=all[(i+1)%all.length],p=hypot(px-x,py-y),q=hypot(qx-x,qy-y),back=min(r,p*.48,q*.48)
  for(let k=0;k<=4;k++){
   const t=k/4,u=1-t,a=back/p*u*u,b=back/q*t*t
   out.push([x+(px-x)*a+(qx-x)*b,y+(py-y)*a+(qy-y)*b])
  }
 })
 return out
}

/* ---------- Asymmetric Outer Silhouette & Resin Shell ---------- */

// Full asymmetric clockwise outline from 12 o'clock (in case-centered mm):
// Right side (3h): chunky upper & lower jaws flanking the Direct Sensor button recess.
// Left side (9h): protruding trapezoidal Triple Sensor housing.
const PLAN_CORNERS:Corner[]=[
 [0,27.6,2],
 [12.8,27.6,1.2],[13.5,24.4,1.0],[14.6,21.6,.8],[15.5,19.4,.8],
 [18.7,18.2,1.6],[19.0,15.4,1.0],[19.6,12.4,.8],[21.3,10.2,1.0],
 // 3h Direct Sensor upper jaw (strictly monotonic clockwise angles around (0, UP=1.45)!)
 [25.8,8.5,1.0],[26.4,7.1,.7],[26.4,4.8,.6],[22.6,3.6,.6],
 // 3h Direct Sensor center notch (button protrudes out past x=22.4 to 26.75)
 [22.4,0,.8],
 // 3h Direct Sensor lower jaw (angle increases monotonically: 96° -> 103° -> 105° -> 111°)
 [22.6,-3.6,.6],[26.4,-4.9,.6],[26.4,-7.3,.7],[25.8,-8.8,1.0],
 [21.32,-10.6,.9],[20.2,-13.4,.9],[19.45,-15.6,.9],[19.8,-18.2,1.6],
 [16.4,-19.6,1.0],[15.6,-23.0,1.0],[15.2,-25.4,.9],[14.4,-27.6,1.2],
 [0,-27.6,2],
 // Bottom-left shoulder
 [-14.4,-27.6,1.2],[-15.2,-25.4,.9],[-15.6,-23.0,1.0],[-16.4,-19.6,1.0],
 [-19.8,-18.2,1.6],[-19.45,-15.6,.9],[-20.2,-13.4,.9],[-21.32,-10.6,.9],
 // 9h Triple Sensor housing
 [-26.2,-7.6,1.0],[-26.75,-5.5,.8],[-26.75,5.5,.8],[-26.2,7.6,1.0],
 [-21.6,10.2,1.0],[-19.6,12.4,.8],[-19.0,15.4,1.0],[-18.7,18.2,1.6],
 [-15.5,19.4,.8],[-14.6,21.6,.8],[-13.5,24.4,1.0],[-12.8,27.6,1.2]
]

function buildPlan(){
 const poly=rounded(PLAN_CORNERS),out:Pair[]=[]
 poly.forEach(([x,y],i)=>{
  const [u,v]=poly[(i+1)%poly.length],n=max(1,Math.ceil(hypot(u-x,v-y)/.42))
  for(let k=0;k<n;k++)out.push([lerp(x,u,k/n),lerp(y,v,k/n)])
 })
 const turn=([x,y]:Pair)=>(atan2(x,y-UP)+tau)%tau
 return out.map(p=>({a:turn(p),p})).sort((p,q)=>p.a-q.a)
}

/** Smooth height profile of the resin bezel, guards, brows and shoulders (calibrated to 05_exq.jpg). */
function shellHeight(x:number,y:number){
 const dy=y-UP,r=hypot(x,dy),ax=abs(x)
 // Crisp stepped rise from crystal opening (r=OPEN) up to the protective bezel ridge
 const lip=clamp((r-OPEN)/1.65,0,1)
 const rimRise=GLASS+.35+2.1*(1-(1-lip)**2.2)

 // Recess each labelled panel between the raised button guards.
 const angle=atan2(ax,abs(dy))*180/pi
 const panel=smoothstep(angle,26,28)*(1-smoothstep(angle,62,64))
 const step=smoothstep(r,15.6,16.1)*(1-smoothstep(r,19.1,19.65))
 let z=rimRise-panel*(.82*step+.65*smoothstep(r,19,21))

 // 12h G-SHOCK brow (sculpted crisp pad rising to 17.55 mm, stepping cleanly onto top lug)
 if(y>13){
  const pad=0.35*(1-smoothstep(ax,9.5,12.5))*smoothstep(y,17.2,18.4)*(1-smoothstep(y,21.5,22.8))
  const brow=17.55+pad-1.2*smoothstep(y,19.2,23.2)-5.8*clamp((y-22.2)/5.4,0,1)**1.45
  z=lerp(z,min(z+.35,brow),smoothstep(y,16.0,19.5))
 }

 // 6h PROTECTION crest (highest ridge: 18.2 mm at y=-15.5) + deep circular light-button well at (0, -20.4)
 if(y<-10){
  const crest=0.72*Math.exp(-(((y+15.6)/1.9)**2))*(1-smoothstep(ax,8.2,14.2))
  z+=crest
  const hood=17.25-1.85*smoothstep(-y,16.5,21.5)-5.4*clamp((-y-21.5)/6.1,0,1)**1.4
  z=lerp(z,min(z,hood),smoothstep(-y,16.2,19.5))
  // Sculpted circular well around the 6h front light button (0, -20.4)
  const dl=hypot(x,y+20.4)
  const well=1-smoothstep(dl,3.75,5.15)
  z=lerp(z,13.55,well)
  // Two crisp flanking bumper ribs on left and right of light button
  const rib=Math.exp(-(((ax-7.8)/1.45)**2))*smoothstep(-y,16.0,18.0)*(1-smoothstep(-y,22.4,24.6))
  z+=0.78*rib
 }

 // 3h Direct Sensor guard bridge (rises to 17.95 mm across y in [-7, +7], crisp outer bevel)
 if(x>14){
  const g3=(1-smoothstep(abs(y),5.4,8.2))*smoothstep(x,15.5,17.8)
  const jawTop=17.95-2.6*clamp((x-20.8)/5.8,0,1)**1.3
  z=lerp(z,max(z,jawTop),g3*.94)
  const notch=(1-smoothstep(abs(y),3.4,4.8))*smoothstep(x,20.8,22.6)
  z-=2.4*notch
 }

 // 9h Triple Sensor housing (protrudes to x=-26.75, crisp trapezoidal plateau ~17.75 mm)
 if(x<-14){
  const g9=(1-smoothstep(abs(y),5.8,8.4))*smoothstep(-x,15.5,18.2)
  const plat=17.75-2.8*clamp((-x-20.8)/6.2,0,1)**1.25
  z=lerp(z,max(z,plat),g9*.94)
 }

 // Corner drop outside r=20.5
 const cornerFall=clamp((r-20.6)/6.4,0,1)**1.5*2.0
 z-=cornerFall*(1-smoothstep(abs(y),18,22)*.5)

 const shoulderCap=17.8-7.4*clamp((abs(y)-18.5)/9.1,0,1)**1.55
 return min(CREST,max(9.2,min(z,shoulderCap+1.6*(1-smoothstep(abs(y),17.5,22.5)))))
}

function buildShell(root:T.Object3D){
 const all=buildPlan(),nx=all.length
 const rays=all.map(({a,p})=>{
  const s=sin(a),c=cos(a),rim=hypot(p[0],p[1]-UP)
  return {s,c,rim,p}
 })
 const DECK=[0,.03,.08,.15,.24,.35,.47,.59,.70,.80,.88,.94,.98,1]
 type Row={kind:'wall'|'deck'|'roll'|'side'|'under';t:number}
 const rows:Row[]=[
  {kind:'wall',t:0},
  ...DECK.map(t=>({kind:'deck' as const,t})),
  ...[1,2,3,4].map(k=>({kind:'roll' as const,t:k/4})),
  {kind:'side',t:.5},{kind:'side',t:1},
  {kind:'under',t:.35},{kind:'under',t:.75},{kind:'under',t:1}
 ]
 const normals:(Point|undefined)[]=[]
 const g=grid(nx,rows.length-1,(u,v):Point=>{
  const {s,c,rim}=rays[round(u*nx)%nx],{kind,t}=rows[round(v*(rows.length-1))]
  const roll=min(.72,(rim-OPEN)*.22),edge=rim-roll
  const at=(r:number):Point=>{
   const x=s*r,y=UP+c*r,z=shellHeight(x,y),h=.06
   const n=new T.Vector3(shellHeight(x-h,y)-shellHeight(x+h,y),shellHeight(x,y-h)-shellHeight(x,y+h),2*h).normalize()
   normals.push([n.x,n.y,n.z])
   return [x,y,z]
  }
  if(kind==='deck')return at(lerp(OPEN,edge,t))
  normals.push(undefined)
  if(kind==='wall')return [s*OPEN,UP+c*OPEN,GLASS-.8]
  const ex=s*edge,ey=UP+c*edge,top=shellHeight(ex,ey)
  const isShoulder=smoothstep(abs(UP+c*rim),18.5,22.5)
  const foot=lerp(4.4,3.4,isShoulder)
  if(kind==='roll'){
   const a=t*pi/2,r=edge+roll*sin(a)
   return [s*r,UP+c*r,top-roll*(1-cos(a))]
  }
  if(kind==='side')return [s*rim,UP+c*rim,lerp(top-roll,min(foot,top-1.2),t)]
  const under=lerp(rim,min(rim*.82,19.5),t)
  return [s*under,UP+c*under,lerp(min(foot,top-1.2),lerp(1.9,3.3,isShoulder),max(0,t-.25)/.75)]
 })
 const {normal,uv,position}=g.attributes
 normals.forEach((n,i)=>n&&normal.setXYZ(i,...n))
 for(let j=0;j<rows.length;j++){
  const a=j*(nx+1),b=a+nx
  const n=new T.Vector3(normal.getX(a)+normal.getX(b),normal.getY(a)+normal.getY(b),normal.getZ(a)+normal.getZ(b)).normalize()
  normal.setXYZ(a,n.x,n.y,n.z);normal.setXYZ(b,n.x,n.y,n.z)
 }
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/8+position.getZ(i)*.09,position.getY(i)/8+position.getZ(i)*.09)
 put(root,g,blackResin())

 // Molded bezel text & red chevron laid cleanly onto the full deck mesh (keep clear of the 4 screw bosses!)
 const [lightInk,dimInk,redInk]=bezelMaterials()
 const clearScrews=(x:number,y:number)=>hypot(abs(x)-15.9,y-16.8)>2.95&&hypot(abs(x)-17.1,y+16.8)>2.95
 paintOnMesh(root,lightInk,g,nx+1,[1,14],(x,y)=>clearScrews(x,y)&&(y>16.0||(y<-11.5&&abs(x)<11.5)||(x<-19.0&&abs(y)<8.5)))
 paintOnMesh(root,dimInk,g,nx+1,[1,14],(x,y)=>clearScrews(x,y)&&abs(x)>7.0&&abs(y)>4.5&&abs(y)<18.5)
 paintOnMesh(root,redInk,g,nx+1,[1,14],(x,y)=>x>16.5&&x<22.5&&abs(y)<4.5)

 // Lower midcase resin body & shoulder floor closing toward caseback (polar: dz<0 -> outward, dr<0 -> down)
 put(root,polar([[20.8,3.6],[20.8,2.1],[20.2,1.65],[0,1.65]],0,0,96),blackResin())
 const floor=new T.Shape(all.map(({p:[x,y]})=>new T.Vector2(x*.94,y*.94)))
 put(root,new T.ShapeGeometry(floor),blackResin(),0,0,3.6).rotation.y=pi

 // 9h Triple Sensor dark intake slits on outer left wall
 for(const dy of [-2.4,0,2.4]){
  put(root,new T.BoxGeometry(.45,1.5,3.2),MAT.darkVoid,-26.62,dy,9.5)
 }

}

const SPAN=56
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

const ink=(c:CanvasRenderingContext2D,color:string,...paths:string[])=>{c.fillStyle=color;for(const p of paths)c.fill(new Path2D(p),'evenodd')}

/** Draw crisp bold sans-serif characters along an arc centered at (cx, cy) in canvas coords (Y down). */
function curvedText(c:CanvasRenderingContext2D,text:string,cx:number,cy:number,r:number,fromDeg:number,toDeg:number,size:number,bottom=false,weight='800',stretchX=1){
 c.save()
 c.font=`${weight} ${size}px "Arial Black","Helvetica Neue",Arial,sans-serif`
 c.textAlign='center';c.textBaseline='middle'
 const n=text.length
 for(let i=0;i<n;i++){
  const ch=text[i]
  if(ch===' ')continue
  const t=n>1?i/(n-1):.5,deg=lerp(fromDeg,toDeg,t),a=deg*pi/180
  c.save()
  c.translate(cx+r*sin(a),cy-r*cos(a))
  c.rotate(bottom?a+pi:a)
  if(stretchX!==1)c.scale(stretchX,1)
  c.fillText(ch,0,0)
  c.restore()
 }
 c.restore()
}

const bezelMaterials=once(()=>{
 const light=mask(2048,SPAN,c=>{
  // Traced G-SHOCK at 12h
  ink(c,'#fff',PRINT.GSHOCK)
  // The silver reflection fills both gaps in the photographed S.
  c.save();c.translate(-3.84,-21.34);c.rotate(-.16)
  squareType(c,[['S',-1.25,1.25]],[.58,-.58],[.52,.28]);c.restore()
  // Crisp curved PROTECTION along the 6h ridge (bold & matching 02_liw.jpg)
  curvedText(c,'PROTECTION',0,40.32,26,-12.8,12.8,1.36,false,'900',1.08)
  // TRIPLE / SENSOR vertical on 9h housing (reading bottom-to-top)
  c.save();c.translate(-22.8,0);c.rotate(-pi/2)
  c.font='900 1.28px "Arial Black",Arial,sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText('TRIPLE',0,-.88)
  c.fillText('SENSOR',0,.78)
  c.restore()
 })
 const dim=mask(2048,SPAN,c=>{
  // Four diagonal corner bezel button labels (tucked cleanly clear of the 4 bezel screw bosses!)
  curvedText(c,'ADJUST',0,-UP,17.45,-59,-33,1.26,false,'800',1.06)
  curvedText(c,'REVERSE',0,-UP,17.45,32,61,1.26,false,'800',1.06)
  curvedText(c,'MODE',0,-UP,17.85,233,214,1.32,true,'800',1.06)
  curvedText(c,'FORWARD',0,-UP,17.85,151,119,1.26,true,'800',1.06)
 })
 const red=mask(1024,SPAN,c=>{
  // Red triangular chevron pointing right on the 3h Direct Sensor guard
  c.beginPath()
  c.moveTo(18.8,-2.55);c.lineTo(19.43,-2.55);c.lineTo(20.6,0);c.lineTo(19.43,2.55);c.lineTo(18.8,2.55);c.closePath()
  c.fill()
 })
 return [
  sharedStd({color:0xcfd4d9,alphaMap:light,bumpMap:light,bumpScale:-1.2,transparent:true,roughness:.50,envMapIntensity:.45}),
  sharedStd({color:0x666c74,alphaMap:dim,bumpMap:dim,bumpScale:-1.1,transparent:true,roughness:.60,envMapIntensity:.38}),
  sharedStd({color:0xd81822,alphaMap:red,bumpMap:red,bumpScale:-1.0,transparent:true,roughness:.42,envMapIntensity:.55})
 ]
})

/* ---------- 3D Buttons, Diamond Knurling & Screws ---------- */

/** Real 3D diamond-knurled circular metal button face (CCW outward winding). */
function knurledDisc(r:number,pitch:number,peak:number){
 const p:number[]=[]
 const half=pitch/2
 for(let x=-r;x<=r;x+=pitch)for(let y=-r;y<=r;y+=pitch){
  if(hypot(x,y)>r-pitch*.32)continue
  const dome=(u:number,v:number)=>.32*(1-(u*u+v*v)/(r*r*1.15))
  const base=dome(x,y)
  const c:Point[]=[[x-half,y,base],[x,y-half,base],[x+half,y,base],[x,y+half,base]]
  c.forEach((a,k)=>p.push(...a,...c[(k+1)%4],x,y,base+peak))
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.computeVertexNormals()
 return g
}

const KNURL_BIG=once(()=>knurledDisc(3.85,.92,.38))
const KNURL_MED=once(()=>knurledDisc(2.55,.78,.32))
const KNURL_LIGHT=once(()=>knurledDisc(3.25,.82,.34))

// NOTE on polar() winding: dr > 0 faces +Z (UP), dz < 0 faces +r (OUTWARD)!
// So every outward-facing cap/cylinder starts at top-center [0, zTop] -> outward -> down!

function slottedScrew(parent:T.Object3D,r:number,x:number,y:number,z:number,angle:number){
 const g=groupAt(parent,x,y,z,angle)
 // Recessed dark pocket ring (inner wall up -> top lip -> outer wall down)
 put(g,polar([[r,.02],[r+.15,.14],[r+.35,.06],[r+.35,-.4]],0,0,40),DARK_CASE())
 // Domed steel screw head (top center -> outer rim -> side down)
 put(g,polar([[0,.48],[r*.72,.44],[r*.96,.24],[r,.02]],0,0,48),STEEL)
 put(g,new T.PlaneGeometry(r*1.75,r*.28),MAT.darkVoid,0,0,.495)
}

function crossScrew(parent:T.Object3D,r:number,x:number,y:number,z:number,angle=.4){
 const g=groupAt(parent,x,y,z,angle)
 put(g,polar([[0,.38],[r*.76,.36],[r*.96,.22],[r,.02]],0,0,40),STEEL)
 for(const a of [0,pi/2])put(g,new T.PlaneGeometry(r*1.2,r*.28),MAT.darkVoid,0,0,.395).rotation.z=a
}

function buildControls(root:T.Object3D){
 const buttons=groupAt(root)
 buttons.name='buttons'

 // 1. Giant 3h Direct Sensor Button (separated z bands so zero z-fighting flicker!)
 const sensor=groupAt(buttons,21.5,0,7.4)
 sensor.rotation.y=pi/2
 // Cylindrical metal guard tube: z in [-2.5 .. 1.38]
 put(sensor,polar([[4.05,1.38],[4.35,1.38],[4.45,1.22],[4.45,-2.5]],0,0,64),BRUSHED)
 // Signature anodized crimson red ring: z in [1.40 .. 2.55]
 put(sensor,polar([[3.9,2.55],[4.18,2.55],[4.38,2.38],[4.38,1.40]],0,0,64),ANODIZED_RED())
 // Steel plunger body + 3D diamond-knurled cap: z in [2.57 .. 4.95] -> reaches x = 26.75 mm
 put(sensor,polar([[0,4.95],[3.6,4.95],[3.92,4.85],[4.08,4.62],[4.08,2.57]],0,0,64),STEEL)
 put(sensor,KNURL_BIG(),KNURL(),0,0,4.88)

 // 2. Four diagonal cylindrical side buttons (Adjust 10h, Reverse 2h, Mode 8h, Forward 4h)
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const btn=groupAt(buttons,sx*(sy>0?18.88:19.18),sy*11.82,7.4)
  btn.rotation.order='ZYX'
  btn.rotation.set(0,pi/2,sx>0?sy*.48:pi-sy*.48)
  // Dark mud-resistant outer collar:
  put(btn,polar([[2.61,2.94],[3.16,2.94],[3.35,2.72],[3.35,-2.4]],0,0,48),DARK_CASE())
  // Brushed steel guard cylinder:
  put(btn,polar([[2.42,3.02],[2.66,3.02],[2.78,2.91],[2.78,1.52]],0,0,48),BRUSHED)
  // Knurled metal pusher:
  put(btn,polar([[0,3.14],[2.45,3.14],[2.59,3.01],[2.59,2.57]],0,0,48),STEEL)
  put(btn,KNURL_MED(),KNURL(),0,0,3.10)
 }

 // 3. Front 6h Light Button in its deep sculpted well
 const light=groupAt(buttons,0,-20.4,13.75)
 light.rotation.x=.14
 put(light,polar([[3.7,.15],[3.85,.62],[4.15,.52],[4.15,-1.0]],0,0,64),DARK_CASE())
 put(light,polar([[0,1.42],[3.48,1.38],[3.68,1.15],[3.68,.0]],0,0,64),STEEL)
 put(light,KNURL_LIGHT(),KNURL(),0,0,1.36)

 // 4. Four decorative slotted steel bezel screws in the 4 diagonal bosses
 const bezelScrews:[number,number,number][]=[
  [-15.9,16.8,-0.75],[15.9,16.8,0.82],[-17.1,-16.8,0.68],[17.1,-16.8,-0.78]
 ]
 for(const [x,y,ang] of bezelScrews){
  const z=shellHeight(x,y)
  // Raised resin boss ring around each screw (inner wall up -> top -> outer wall down)
  put(root,polar([[1.95,.05],[2.0,.62],[2.45,.62],[2.85,.35],[2.85,-1.4]],0,0,48),blackResin(),x,y,z-.2)
  slottedScrew(root,1.72,x,y,z+.05,ang)
 }

 // 5. Four side lug mounting screws on the upper & lower shoulder flanks
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const lug=groupAt(root,sx*(sy>0?13.6:15.1),sy*24.3,5.4)
  lug.rotation.order='ZYX'
  lug.rotation.set(0,pi/2,sx>0?0:pi)
  put(lug,polar([[1.6,.05],[1.65,.55],[2.05,.55],[2.25,.4],[2.25,-1.0]],0,0,40),blackResin())
  crossScrew(lug,1.45,0,0,.08,.35)
 }
}

/* ---------- Dial, Solar Panel, Two-Tone Red Subdial Eye & Digital LCD ---------- */

// Upper-right LCD window outline (curves cleanly around the raised subdial eye & circular right dial rim)
const UPPER_WIN:Pair[]=[
 ...arc(EYE_RO+.22,43,139,24,EYE_X,EYE_Y),
 [-1.2,.87],[10.6,.87],[11.78,1.58],[11.78,3.6],[9.6,8.1],[7.45,10.55],[-.52,10.55]
]
// Main lower LCD window outline (includes the upper-left RC/PS pocket tucked right beneath the subdial eye!)
const LOWER_WIN:Pair[]=rounded([
 [-11.72,-0.65,.7],[-10.65,1.25,.6],[-7.9,1.25,.6],[-6.8,-0.48,.6],
 [11.72,-0.65,.75],[11.72,-3.78,.5],[7.75,-9.38,.35],[-7.75,-9.38,.35],[-11.72,-3.45,1.2]
])

const dialFaceMat=once(()=>sharedStd({roughness:.62,metalness:.05,envMapIntensity:.16,map:canvasTex(2048,2048,c=>{
 const S=2048/34
 c.translate(1024,1024);c.scale(S,S)
 // Deep matte black solar-cell plate background (high contrast like real GW-9400-1!)
 c.fillStyle='#08090b';c.fillRect(-17,-17,34,34)
 // Subtle photovoltaic solar cell micro-grid lines
 c.strokeStyle='rgba(255,255,255,.035)';c.lineWidth=.045
 for(let y=-15;y<=15;y+=1.05){c.beginPath();c.moveTo(-16,y);c.lineTo(16,y);c.stroke()}
 for(let x=-15;x<=15;x+=3.2){c.beginPath();c.moveTo(x,-16);c.lineTo(x,16);c.stroke()}

 // Crisp dark metallic inner dial perimeter ring
 c.strokeStyle='#24272d';c.lineWidth=.16
 c.beginPath();c.arc(0,-UP,14.65,0,tau);c.stroke()

 // Fine metallic silver outline framing upper and lower LCD windows (matching crisp photo bezels)
 const strokePoly=(pts:Pair[])=>{
  c.beginPath()
  pts.forEach(([x,y],i)=>i?c.lineTo(x,-y):c.moveTo(x,-y))
  c.closePath();c.stroke()
 }
 c.strokeStyle='#b4bac2';c.lineWidth=.22
 strokePoly(UPPER_WIN.map(([x,y])=>[x*1.018,y>5?y+.18:y-.12]))
 strokePoly(LOWER_WIN.map(([x,y])=>[x*1.015,y<-4?y-.16:y+.12]))
 // Subtle metallic silver accent shoulder at bottom-left between subdial eye and lower LCD
 c.strokeStyle='#8e949c';c.lineWidth=.26
 c.beginPath();c.moveTo(-11.4,0.8);c.lineTo(-11.4,-0.8);c.lineTo(-10.2,-1.2);c.stroke()

 // Top dial print: WATER 20BAR RESIST, CASIO, MULTI BAND 6 (raised to match 02_liw.jpg!)
 c.fillStyle='#f4f6f8'
 curvedText(c,'WATER 20BAR RESIST',0,-UP,14.22,-31,31,.86,false,'800',1.04)
 c.font='900 1.56px "Arial Black",Arial,sans-serif';c.textAlign='center';c.textBaseline='middle'
 c.save();c.translate(0,-14.08);c.scale(1.05,1);c.fillText('CASIO',0,0);c.restore()
 c.font='800 1.08px Arial,sans-serif'
 c.save();c.translate(0,-12.58);c.scale(1.22,1);c.fillText('MULTI BAND 6',0,0);c.restore()

 // Left perimeter labels (aligned vertically to 02_liw.jpg!)
 c.fillStyle='#f0f2f5'
 curvedText(c,'SET',0,-UP,13.62,-64,-56,.88,false,'800')
 c.save();c.translate(-13.48,-0.45);c.rotate(-pi/2)
 c.font='800 .80px Arial,sans-serif';c.fillText('RC INDICATOR',0,0)
 c.restore()
 // White pointer triangle next to RC INDICATOR
 c.beginPath();c.moveTo(-12.95,-3.1);c.lineTo(-12.15,-2.7);c.lineTo(-12.95,-2.3);c.closePath();c.fill()
 curvedText(c,'SELECT',0,-UP,14.18,238,223,.96,true,'800',1.02)

 // Right perimeter labels: SPLIT/RESET, vertical RED SENSOR, START/STOP
 curvedText(c,'SPLIT/RESET',0,-UP,13.9,40,64,.86,false,'800')
 c.fillStyle='#e81c26'
 c.save();c.translate(13.55,-0.45);c.rotate(pi/2)
 c.font='900 1.06px "Arial Black",Arial,sans-serif';c.scale(1.12,1);c.fillText('SENSOR',0,0)
 c.restore()
 c.fillStyle='#f0f2f5'
 curvedText(c,'START/STOP',0,-UP,14.23,143,120,.92,true,'800',1.0)

 // Horizontal mid-divider strip: L - M - H   BATTERY (starts right of the RC/PS pocket!)
 c.fillStyle='#1b1d22';c.fillRect(-5.8,-.92,17.4,1.48)
 c.fillStyle='#eef0f3';c.font='800 .94px Arial,sans-serif';c.textAlign='left'
 c.fillText('L - M - H',-1.1,-0.12)
 c.fillText('BATTERY',5.1,-0.12)
 // Small printed indicator triangle right between H and BATTERY
 c.fillStyle='#eef0f3'
 c.beginPath();c.moveTo(3.6,.18);c.lineTo(4.62,.18);c.lineTo(4.62,-.42);c.closePath();c.fill()

 // Signature bold RED RANGEMAN wordmark below lower LCD (centered exactly at x=0!)
 c.fillStyle=c.strokeStyle='#eb1a24'
 c.save();c.translate(-.32,10.76)
 const letters:[string,number,number][]=[...'RANGEMAN'].map((ch,i)=>[ch,i*1.39-5.48,i*1.39-4.30])
 squareType(c,letters,[.55,-.55],[.25,.21]);c.restore()
})}))

/** Two-tone metallic subdial bezel ring: bright silver outer left crescent + inner red metallic bevel all around + deep metallic ruby red right half with 10 / 0 / -10. */
const eyeRingMat=once(()=>sharedStd({metalness:.38,roughness:.28,envMapIntensity:1.15,map:canvasTex(1024,1024,c=>{
 c.translate(512,512);c.scale(1024/(EYE_RO*2.1),1024/(EYE_RO*2.1))
 // Bright brushed metallic silver outer base
 const silver=c.createLinearGradient(-5,2,0,0)
 silver.addColorStop(0,'#97969a');silver.addColorStop(.6,'#fff');silver.addColorStop(1,'#ceced1')
 c.fillStyle=silver;c.fillRect(-6,-6,12,12)
 // Right metallic deep ruby-red anodized arc (from 12 deg CW to 176 deg CW)
 const ruby=c.createLinearGradient(0,-5,0,5)
 ruby.addColorStop(0,'#d6212e');ruby.addColorStop(.45,'#76000b');ruby.addColorStop(.8,'#c81626');ruby.addColorStop(1,'#65030c')
 c.fillStyle=ruby
 c.beginPath();c.moveTo(0,0);c.arc(0,0,5.0,-78*pi/180,88*pi/180);c.closePath();c.fill()
 // Metallic crimson inner dish bevel (360° around the inner wall, clearly visible on the left half like photo!)
 c.strokeStyle=ruby;c.lineWidth=.73;c.beginPath();c.arc(.14,.08,EYE_RI+.36,0,tau);c.stroke()
 // Small white downward-pointing triangle at 12h on inner bevel (matches photo!)
 c.fillStyle='#f4f6f8'
 c.beginPath();c.moveTo(0,-3.35);c.lineTo(-.38,-3.78);c.lineTo(.38,-3.78);c.closePath();c.fill()
 // Bright silver outer bezel chamfer collar around the entire ring
 c.strokeStyle='#d6dce4';c.lineWidth=.36;c.beginPath();c.arc(0,0,EYE_RO-.15,0,tau);c.stroke()
 // Dark recessed inner & outer bevel hairlines
 c.strokeStyle='#0d0f12';c.lineWidth=.20;c.beginPath();c.arc(.11,.05,EYE_RI+.08,0,tau);c.stroke()
 c.strokeStyle='#1c2026';c.lineWidth=.14;c.beginPath();c.arc(0,0,EYE_RO-.34,0,tau);c.stroke()
 // Exact radial index ticks on clean bright silver left arc (matching 02_liw.jpg: 12h bar, 11h/10h/9h ticks, 7:30 triangle, 6h bar!)
 c.strokeStyle='#14181e';c.lineWidth=.14
 for(const deg of [240,270,300,330]){
  const a=(deg-90)*pi/180
  c.beginPath();c.moveTo(cos(a)*4.12,sin(a)*4.12);c.lineTo(cos(a)*4.78,sin(a)*4.78);c.stroke()
 }
 // Prominent black vertical index bars at 12h & 6h on silver ring (matching 02_liw.jpg!)
 c.fillStyle='#060708'
 c.fillRect(-.13,-4.96,.26,.85)
 c.fillRect(-.13,4.05,.26,.85)
 // Prominent black triangle marker at 7:30 on silver ring
 c.save();c.rotate(218*pi/180)
 c.beginPath();c.moveTo(0,-3.92);c.lineTo(-.52,-4.72);c.lineTo(.52,-4.72);c.closePath();c.fill()
 c.restore()
 // Two bright white inward-pointing triangles on the red right arc at ~58° and ~122° (matching photo!)
 c.fillStyle='#ffffff'
 for(const deg of [58,122]){
  c.save();c.rotate(deg*pi/180)
  c.beginPath();c.moveTo(0,-3.86);c.lineTo(-.38,-4.62);c.lineTo(.38,-4.62);c.closePath();c.fill()
  c.restore()
 }
 // Crisp white 10, 0, -10 on red right half
 c.fillStyle='#ffffff';c.font='900 1.16px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle'
 const place=(txt:string,deg:number)=>{
  const a=deg*pi/180
  c.save();c.translate(4.24*sin(a),-4.24*cos(a));c.rotate(deg===90?0:deg>100?a-pi:a);c.fillText(txt,0,0);c.restore()
 }
 place('10',26);place('0',90);place('-10',154)
})}))

/** High-contrast radial LCD wheel inside the circular subdial eye (bright halo around black center disc + crisp dark radial spokes + open 12h wedge). */
const eyeLcdMat=once(()=>sharedStd({roughness:.48,envMapIntensity:.50,map:canvasTex(512,512,c=>{
 c.translate(298,282);c.scale(512/(EYE_RI*2.1),512/(EYE_RI*2.1))
 // Bright light-grey LCD background
 const glow=c.createRadialGradient(0,0,1,0,0,3.35)
 glow.addColorStop(0,'#fffdf2');glow.addColorStop(.64,'#dfdbd3');glow.addColorStop(1,'#514f4b')
 c.fillStyle=glow;c.fillRect(-5,-5,10,10)
 // Crisp dark radial spokes starting outside the bright inner halo (r=1.42..3.18)
 c.strokeStyle='#0a0b0d'
 for(let i=0;i<60;i++){
  const deg=i*6
  // Open bright wedge at 11h..1h (top)
  if((deg<20||deg>294)&&i%5)continue
  const a=(deg-90)*pi/180
  const heavy=deg>=135&&deg<=270
  c.lineWidth=heavy?.16:.095
  c.beginPath()
  c.moveTo(cos(a)*1.04,sin(a)*1.04)
  c.lineTo(cos(a)*3.18,sin(a)*3.18)
  c.stroke()
 }
 // Bold dark outer rim ticks on lower half
 c.strokeStyle='#0e1012';c.lineWidth=.30
 c.beginPath();c.arc(0,0,3.04,20*pi/180,180*pi/180);c.stroke()
 // Solid black central disc surrounded by bright light-grey halo
 c.fillStyle='#050607';c.beginPath();c.arc(0,0,1.02,0,tau);c.fill()
})}))

/* 5x5 dot-matrix weekday letters for the Rangeman upper-right display */
const DOTS:Record<string,string>={
 A:'0111010001111111000110001',D:'1111010001100011000111110',E:'1111110000111101000011111',F:'1111110000111101000010000',
 H:'1000110001111111000110001',I:'0111000100001000010001110',M:'1000111011101011000110001',N:'1000111001101011001110001',
 O:'0111010001100011000101110',R:'1111010001111101001010001',S:'0111110000011100000111110',T:'1111100100001000010000100',
 U:'1000110001100011000101110',W:'1000110001101011101110001'
}
const DOT={w:1.86,h:2.13,gap:.11}
const dotCell=()=>{
 const names=[...'abcdefghijklmnopqrstuvwxy'],x=(DOT.w+DOT.gap)/5,y=(DOT.h+DOT.gap)/5
 const shapes=names.map((n,i):[string,Pair[]]=>{const u=i%5*x,v=DOT.h-Math.floor(i/5)*y;return [n,[[u,v],[u,v-y+DOT.gap],[u+x-DOT.gap,v-y+DOT.gap],[u+x-DOT.gap,v]]]})
 return {shapes,lit:Object.fromEntries([[' ',''],['8',names.join('')],...Object.entries(DOTS).map(([k,v])=>[k,[...v].flatMap((b,i)=>b==='1'?names[i]:[]).join('')])])}
}
const DAYS=['SUN','MON','TUE','WED','THU','FRI','SAT']
const always=()=>true

const MAIN_DIG={width:2.72,height:4.93,stroke:.84,gap:.07,slant:.10,lens:true}
const DATE_DIG={width:1.60,height:2.45,stroke:.52,gap:.05,slant:.08,lens:true}

const SIGNS:Sign[]=[
 // Time colon between hours and minutes
 {name:'colon',areas:[[[-2.20,-3.56],[-1.52,-3.56],[-1.46,-2.87],[-2.14,-2.87]],[[-2.40,-5.58],[-1.72,-5.58],[-1.66,-4.89],[-2.34,-4.89]]],on:always},
 // Date hyphen between month and day (6-30)
 {name:'dash',areas:[[[4.65,3.72],[5.45,3.72],[5.50,4.02],[4.70,4.02]]],on:always},
 // Horizontal rule dividing upper weekday/baro from date row (stays strictly inside UPPER_WIN!)
 {name:'baroRule',areas:[[[0.15,5.54],[10.80,5.54],[10.80,5.72],[0.15,5.72]]],on:always},
 // Horizontal rule inside lower LCD above SNZ ALM SIG MUTE LT
 {name:'snzRule',areas:[[[-8.25,-7.85],[8.25,-7.85],[8.25,-7.62],[-8.25,-7.62]]],on:always},
 // PM indicator ("P" below PS on left of lower LCD)
 {name:'pm',pen:.20,lines:[[[-9.52,-3.35],[-9.52,-2.48],[-8.88,-2.48],[-8.68,-2.62],[-8.68,-2.88],[-8.88,-3.02],[-9.52,-3.02]]],on:isPm},
 // PS (Power Save) indicator inside the left pocket
 {name:'ps',pen:.18,lines:[
  [[-10.22,-2.05],[-10.22,-1.15],[-9.64,-1.15],[-9.48,-1.29],[-9.48,-1.55],[-9.64,-1.69],[-10.22,-1.69]],
  [[-8.32,-1.15],[-8.96,-1.15],[-9.06,-1.29],[-9.06,-1.53],[-8.90,-1.61],[-8.45,-1.63],[-8.32,-1.77],[-8.32,-1.99],[-8.46,-2.05],[-9.06,-2.05]]
 ],on:always},
 // Battery gauge above the level letters.
 {name:'battery',areas:[[[.12,1.08],[1.92,1.08],[1.50,1.71],[-.3,1.71]],[[2.08,1.08],[3.97,1.08],[3.53,1.71],[1.66,1.71]],[[4.15,1.08],[5.1,1.08],[4.63,1.71],[3.71,1.71]]],on:always},
 // RC signal bars
 {name:'rc',areas:[
  [[-10.15,0.42],[-9.45,0.42],[-9.45,0.62],[-10.15,0.62]],
  [[-10.15,0.06],[-9.00,0.06],[-9.00,0.26],[-10.15,0.26]],
  [[-10.15,-0.30],[-8.55,-0.30],[-8.55,-0.10],[-10.15,-0.10]]
 ],on:always}
]

const lcdMicroPrint=once(()=>sharedStd({color:0x08090b,alphaMap:mask(2048,26,c=>{
 // Crisp dark "BARO" above the right side of the date row
 c.font='900 .86px Arial,sans-serif';c.textAlign='right';c.textBaseline='middle'
 c.fillText('BARO',10.03,-6.25)
 // Crisp dark "SNZ ALM SIG MUTE LT" on the light reflective LCD strip at the bottom of the lower window!
 c.font='900 1.00px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle'
 c.save();c.translate(-.12,8.52);c.scale(1.01,1)
 c.fillText('SNZ  ALM  SIG  MUTE  LT',0,0)
 c.restore()
}),transparent:true,roughness:.45,envMapIntensity:.15}))

function buildFace(root:T.Object3D){
 const eyeHole=arc(EYE_RI,0,360,48,EYE_X,EYE_Y).slice(1)
 const plate=new T.Shape(vectors(arc(OPEN+.45,0,360,96,0,UP).slice(1)))
 const holes=[UPPER_WIN,LOWER_WIN,eyeHole]
 for(const h of holes)plate.holes.push(new T.Path(vectors(h)))
 const g=new T.ShapeGeometry(plate),{uv,position}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/34,.5+position.getY(i)/34)
 put(root,g,dialFaceMat(),0,0,DIAL)

 // Recessed dark window walls dropping from DIAL to LCD
 for(const hole of holes){
  const ccw=hole.reduce((s,[x,y],i)=>{const [u,v]=hole[(i+1)%hole.length];return s+x*v-u*y},0)>0
  const p=ccw?hole:[...hole].reverse()
  put(root,grid(p.length,1,(u,v)=>[...p[round(u*p.length)%p.length],lerp(DIAL,LCD,v)]),WALL())
 }

 // Positive LCD reflective backing sheet
 put(root,new T.CircleGeometry(13.8,64),PANEL(),0,UP,LCD-.02)
 // Circular radial LCD inside upper-left subdial eye
 put(root,new T.CircleGeometry(EYE_RI+.15,48),eyeLcdMat(),EYE_X,EYE_Y,LCD+.01)

 // 3D metallic two-tone red/silver subdial ring sitting proud on the dial plate (dz>0 inner, dr>0 top, dz<0 outer)
 const ringGeom=polar([
  [EYE_RI,DIAL-.25],[EYE_RI,DIAL+.44],[EYE_RI+.24,DIAL+.58],[EYE_RO-.28,DIAL+.58],[EYE_RO,DIAL+.36],[EYE_RO,DIAL-.05]
 ],0,0,72)
 const rp=ringGeom.attributes.position,ruv=ringGeom.attributes.uv
 for(let i=0;i<ruv.count;i++)ruv.setXY(i,.5+rp.getX(i)/(EYE_RO*2.1),.5+rp.getY(i)/(EYE_RO*2.1))
 put(root,ringGeom,eyeRingMat(),EYE_X,EYE_Y,0)

 // Live interactive digital LCD segments (calibrated to exact 02_liw.jpg mm boxes!)
 buildScreen(root,LCD+.02,[
  {name:'weekday',at:[.78,7.38],width:DOT.w,height:DOT.h,stroke:.03,slant:.04,places:[2.32,4.64],cell:dotCell(),text:({day})=>DAYS[day.getDay()]},
  {name:'month',...DATE_DIG,at:[.59,2.48],places:[2.06],text:SAYS.month},
  {name:'date',...DATE_DIG,at:[5.68,2.48],places:[2.06],text:SAYS.date},
  // Main hours tens digit (1 or 2)
  {name:'tens',...MAIN_DIG,at:[-8.76,-6.62],cell:{shapes:Object.entries(segments(MAIN_DIG as Field)).filter(([n])=>'abcdeg'.includes(n)),lit:{' ':'',1:'bc',2:'abged',8:'abcdeg'}},text:now=>SAYS.hours(now)[0]},
  {name:'hours',...MAIN_DIG,at:[-5.55,-6.62],text:now=>SAYS.hours(now)[1]},
  {name:'minutes',...MAIN_DIG,at:[-1.31,-6.62],places:[3.19],text:SAYS.minutes},
  {name:'seconds',at:[5.62,-6.18],width:1.91,height:3.02,stroke:.58,gap:.05,places:[2.20],slant:.11,lens:true,text:SAYS.seconds}
 ],SIGNS,INK())

 // Micro-print on LCD glass (BARO & SNZ ALM SIG MUTE LT)
 put(root,new T.PlaneGeometry(26,26),lcdMicroPrint(),0,0,LCD+.04).castShadow=false

 // Recessed mineral glass crystal (stays strictly inside bezel opening r=OPEN so zero wall intersection)
 put(root,new T.CircleGeometry(OPEN-.05,96),MAT.crystal,0,UP,GLASS).renderOrder=1
}

/* ---------- Engraved Stainless Steel Caseback with Wildcat ---------- */

const backEngraving=once(()=>{
 const map=mask(1536,31,c=>{
  const ring=(text:string,from:number,to:number,r:number,h:number,foot=false)=>{
   const step=(to-from)/text.length,w=abs(step)*pi/180*r*.74
   for(const [i,letter] of [...text].entries()){
    if(letter===' ')continue
    c.save();c.rotate((from+step*(i+.5))*pi/180+(foot?pi:0))
    const middle=foot?-r:r
    const thin=letter==='I'||letter==='.'?.2:letter==='1'?w*.52:w
    squareType(c,[[letter,-thin/2,thin/2]],[middle+h/2,middle-h/2],.18)
    c.restore()
   }
  }
  c.lineWidth=.12;c.beginPath();c.arc(0,0,10.6,0,tau);c.stroke()
  ring('CASIO',-12,18,12.5,1.25)
  ring('3410',24,48,12.5,1.2)
  ring('GW-9400',56,102,12.5,1.2)
  ring('ST.STEEL BACK',112,172,12.5,1.15)
  ring('MADE IN THAILAND',178,242,12.5,1.15)
  ring('H',248,256,12.5,1.15)
  ring('WATER RESIST 20BAR',264,340,12.5,1.15)
  c.beginPath()
  c.arc(0,0,13.5,(21-90)*pi/180,(51-90)*pi/180)
  c.arc(0,0,11.5,(51-90)*pi/180,(21-90)*pi/180,true)
  c.closePath();c.stroke()

  ring('RANGEMAN',-52,52,8.4,1.35)
  ring('SHOCK RESIST',240,120,8.4,1.2,true)

  // Trace in the upright back photo, 610 px across. Cut the eyes and compass into the stamp.
  c.save();c.scale(1/13,1/13);c.translate(-300,-300)
  const cat=new Path2D('M241 230L263 237Q272 229 283 226L287 199L303 224Q310 222 315 233L329 229L318 237L334 236L319 244L332 241L319 250Q327 260 344 241Q348 247 345 258Q352 258 358 244Q361 254 357 265L373 252L366 278L380 268L373 293L385 284L375 309L385 301L379 324L389 324L384 265L404 256L414 263L421 320L401 314L396 338L381 338L368 362L366 382Q356 397 330 392Q328 381 343 375L350 351Q343 376 311 369Q308 354 326 353Q326 339 318 333Q311 332 307 363Q304 384 273 378Q269 365 290 358L272 354L244 362Q231 359 220 372L226 350L210 357Q213 344 229 342L214 343Q217 325 257 331L277 312L297 299L284 287L266 286L259 292L260 282L249 287L256 275L247 277L259 267L251 260L255 256Z')
  c.fill(cat);c.lineWidth=2;c.stroke(cat)
  c.globalCompositeOperation='destination-out'
  c.fill(new Path2D('M276 254Q278 246 291 238Q286 258 276 254M273 278L292 267Q287 282 273 278M253 260Q263 251 272 262ZM299 333L309 325L299 338Z'))
  c.beginPath();c.arc(277,333,19,0,tau);c.stroke()
  c.stroke(new Path2D('M265 321L285 330L284 346L269 333M277 314V320M277 347V352M258 333H264M290 333H296M279 367L275 376M284 370L280 378M336 383L333 391M342 382L339 391'))
  c.restore()
 })
 return sharedStd({color:0x96999c,alphaMap:map,bumpMap:map,bumpScale:-.7,transparent:true,roughness:.45,metalness:.72,envMapIntensity:.8})
})

function buildBack(root:T.Object3D){
 const sxPos=12.6,syPos=17.4
 for(const x of [-sxPos,sxPos])for(const y of [-syPos,syPos]){
  put(root,new T.CylinderGeometry(2.35,2.35,2.4,32).rotateX(pi/2),blackResin(),x,y,2.8)
 }
 const pts:Pair[]=Array.from({length:240},(_,i)=>{
  const a=i*tau/240,s=sin(a),c=cos(a),along=sxPos*abs(s)+syPos*abs(c),off=hypot(sxPos,syPos)**2-along**2
  const lobe=off<8.0?along+sqrt(8.0-off):0
  const r=min(Math.log(Math.exp(19.6*4)+Math.exp(max(lobe,1)*4))/4,20.2/max(abs(c),.01))
  return [s*r,c*r]
 })
 put(root,new T.ExtrudeGeometry(new T.Shape(vectors(pts)),{depth:.55,bevelSize:.16,bevelThickness:.16,bevelOffset:-.16,bevelSegments:3}),BRUSHED,0,0,1.35)

 // Raised circular flat-bottomed brushed medallion reaching z = 0 (top-center -> outward -> down for +Z/outward normals!)
 const back=groupAt(root,0,0,1.4)
 back.rotation.y=pi
 put(back,polar([[0,1.4],[14.3,1.4],[14.5,1.31],[14.8,1.31],[15.0,1.4],[15.6,1.4],[15.8,1.29],[16.6,1.25],[17.5,.85],[18.1,.28],[18.4,0]],0,0,128),BRUSHED)
 for(const sx of [-1,1])for(const sy of [-1,1])crossScrew(back,1.48,sx*sxPos,sy*syPos,.04,.45)
 put(back,new T.CircleGeometry(15.2,64),backEngraving(),0,0,1.406).castShadow=false
}

/* ---------- Heavy-Duty Resin Strap, Steel Keeper & Two-Prong Steel Buckle ---------- */

const WAVES:[number,number][]=[[3.4,11.6],[12.8,20.8]],FLAT=22.0
function strapRelief(x:number,s:number){
 let h=-1.05
 for(const [from,to] of WAVES){
  const rise=smoothstep(s,from-.5,from+1.4),fall=1-sqrt(1-clamp((s-to+1.4)/1.5,0,1)**2*.999)
  if(s<to+.3)h=max(h,-1.05+(s>from-.5?2.45*rise-.04*(s-from)-2.45*fall:0))
 }
 const channel=-.22*smoothstep(6.8-abs(x),0,.5)*smoothstep(s,FLAT+1.5,FLAT+3.5)
 return (s<FLAT-.6?h:lerp(-1.05,0,smoothstep(s,FLAT-.6,FLAT+1.6)))+channel
}
function strapHalf(s:number){
 const notch=(at:number)=>.5*(1-smoothstep(abs(s-at),.4,1.2))
 if(s<1.8)return 11.2
 if(s<FLAT)return lerp(14.5,13.4,(s-1.8)/(FLAT-1.8))-notch(12.2)-notch(FLAT-.3)
 return lerp(13.2,11.0,smoothstep(s,FLAT+.5,FLAT+6.0))
}
function dualHoles(){
 const [w,h,r]=[2.15,1.25,.5],shapes=[-5.6,5.6].map(x=>{
  const s=new T.Shape()
  s.moveTo(x-w+r,-h);s.lineTo(x+w-r,-h);s.quadraticCurveTo(x+w,-h,x+w,-h+r);s.lineTo(x+w,h-r);s.quadraticCurveTo(x+w,h,x+w-r,h)
  s.lineTo(x-w+r,h);s.quadraticCurveTo(x-w,h,x-w,h-r);s.lineTo(x-w,-h+r);s.quadraticCurveTo(x-w,-h,x-w+r,-h)
  return s
 })
 return new T.ShapeGeometry(shapes,6)
}

const strapMark=(word:string,steel=false)=>once(()=>{
 const map=mask(1024,22,c=>{
  c.font='bold 1.75px Arial';c.textAlign='center';c.textBaseline='middle'
  c.scale((steel?14:18)/c.measureText(word).width,1)
  c.fillText(word,0,0)
 })
 return sharedStd({color:steel?0x25272a:0xbfc0be,alphaMap:map,bumpMap:map,bumpScale:-.5,transparent:true,roughness:.52})
})
const solar=strapMark('TOUGH SOLAR'),sensorMark=strapMark('TRIPLE SENSOR'),keeperMark=strapMark('G-SHOCK',true)
const keeperMetal=once(()=>sharedStd({color:0x68696c,metalness:.8,roughness:.39}))

function buildBand(band:T.Object3D,a:number,b:number){
 const path=new BandPath(wristCurve(a,b,25.4,5.4,1.85))
 buildStrap(band,{
  path,width:29.0,buckleWidth:22.0,thick:3.1,material:blackResin(),
  resin:{relief:strapRelief,half:strapHalf,steps:[1.8,3.4,4.4,10.5,11.6,12.2,12.8,13.8,19.8,20.8,22.0,23.2]},
  tail:35,holes:{pitch:6.3,before:8,after:3,shape:dualHoles,both:true},
  // Stock GW-9400-1 has a chunky brushed stainless steel strap keeper!
  keepers:[{at:13.8,length:12.8,thick:1.25}],
  buckle:{metal:BRUSHED,loop:keeperMetal(),bow:()=>0,bar:6.2,depth:2.3,square:true,bent:{at:0,
   build(cover,inner,base){
    const far=4.5,to=far+6.4,out=inner+1.85,r=1.35,s=new T.Shape()
    s.moveTo(-out+.35,-5.6);s.lineTo(-out+.2,far-1);s.quadraticCurveTo(-out,far-.4,-out,far+.4);s.lineTo(-out,to-r);s.quadraticCurveTo(-out,to,-out+r,to);s.lineTo(out-r,to);s.quadraticCurveTo(out,to,out,to-r)
    s.lineTo(out,far+.4);s.quadraticCurveTo(out,far-.4,out-.2,far-1);s.lineTo(out-.35,-5.6);s.quadraticCurveTo(out-.8,-6.2,inner+.3,-5.8);s.lineTo(inner+.3,far-1);s.quadraticCurveTo(inner+.3,far,inner-.7,far)
    s.lineTo(-inner+.7,far);s.quadraticCurveTo(-inner-.3,far,-inner-.3,far-1);s.lineTo(-inner-.3,-5.8);s.quadraticCurveTo(-out+.8,-6.2,-out+.35,-5.6);s.closePath()
    const seat=cover.mount(0,base-.5),depth=2.2,rim=.5
    put(seat,new T.ExtrudeGeometry(s,{depth:depth-2*rim,bevelThickness:rim,bevelSize:rim,bevelOffset:-rim,bevelSegments:6}),BRUSHED,0,0,rim)
   },
   tongue(pin){
    const seat=pin.mount(0,1.6),reach=5.5,depth=2.2,wide=2.6
    const curve=new T.CatmullRomCurve3([[0,-1.2,.65],[0,.2,1.9],[0,2.4,2.2],[0,reach-.9,depth-.12],[0,reach,depth-.75]].map(([x,y,z])=>new T.Vector3(x,y,z)))
    const points=curve.getPoints(20),side=points.map((p,i)=>{const t=curve.getTangent(i/20);return {p,n:new T.Vector2(-t.z,t.y).multiplyScalar(.5)}})
    const strip=new T.Shape([...side.map(({p,n})=>new T.Vector2(p.y+n.x,p.z+n.y)),...side.reverse().map(({p,n})=>new T.Vector2(p.y-n.x,p.z-n.y))])
    const prong=new T.ExtrudeGeometry(strip,{depth:wide-.24,bevelThickness:.12,bevelSize:.12,bevelOffset:-.12,bevelSegments:3}).translate(0,0,-wide/2+.12)
     .applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0)))
    for(const x of [-5.6,5.6])put(seat,prong,BRUSHED,x,0,0)
   }
  }}
 })

 // Keep ridge print on the moving strap and slide the stamped name with the keeper.
 const top=band.getObjectByName('band-12')!,bottom=band.getObjectByName('band-6')!
 const middle=path.length-13.8
 function label(side:T.Object3D,mat:T.Material,at:number,keeper=false){
  const sign=side===bottom?-1:1,stations:number[]=[]
  const g=grid(16,8,(u,v)=>{
   const x=sign*(u-.5)*22,s=at+sign*(v-.5)*3
   const p=path.above(s,keeper?5.81:1.61+strapRelief(x,s))
   stations.push(keeper?middle:s)
   return [x,p.y,p.z]
  })
  const uv=g.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setY(i,.5+(uv.getY(i)-.5)*3/22)
  g.setAttribute('station',new T.Float32BufferAttribute(stations,1))
  const mesh=put(side,g,mat)
  mesh.castShadow=false
  if(keeper)mesh.userData.keeper={at:middle,length:12.8}
 }
 label(top,solar(),8)
 label(bottom,sensorMark(),8)
 label(top,keeperMark(),middle,true)
 for(const edge of [-1,1]){
  const rail=grid(24,6,(u,v)=>{
   const x=(u-.5)*22.4
   const h=5.77+.23*sin(pi*v)-.45*(abs(x)/11.3)**8
   const p=path.above(middle+edge*5.41+(v-.5)*.85,h)
   return [x,p.y,p.z]
  })
  rail.setAttribute('station',new T.Float32BufferAttribute(new Array(rail.attributes.position.count).fill(middle),1))
  put(top,rail,keeperMetal()).userData.keeper={at:middle,length:12.8}
 }
}

/* ---------- Entry Point ---------- */

function gw9400(a:number,b:number){
 const root=new T.Group()
 buildShell(root)
 buildControls(root)
 buildFace(root)
 buildBack(root)
 fitBand(root,a,b,buildBand)
 return root
}

export const models:Models={
 'casio-gw-9400':(a,b)=>gw9400(a,b)
}
