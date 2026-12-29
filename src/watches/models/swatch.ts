import * as T from 'three'
import {capitals} from '../dial-print.ts'
import {WEEKDAYS,calendarTex,figures} from '../calendar.ts'
import {traced} from '../case.ts'
import {engraving} from '../clasp.ts'
import {coin,facing,flutes,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {blackResin,buildStrap,slotShape} from '../strap.ts'
import {DATE,DAY,MAKER,NUMERALS,SWATCH,SWISS,TWO} from '../print/swatch-print.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI:pi,abs,min,max,hypot,sign,round}=Math
const {clamp,lerp,smoothstep}=T.MathUtils

// Swatch Gent "Once Again", GB743. The plan is measured on the maker's front photo, the heights on the crown side.

const HALF=19.6,SLOT=15.6,INNER=8.45,GLASS=15.45,DIAL=13.8,FACE=4.9,FINGERS=[-3.05,3.05]
const width=traced([[0,17],[1.5,16.94],[2.7,16.82],[4.26,16.53],[5.4,16.15],[6.6,15.7],[7.36,15.37],[8.14,14.96],[8.9,14.53],[9.7,14.05],[10.47,13.59],[11.24,13.15],[12,12.77],[12.8,12.4],[13.57,12.05],[15.1,11.43],[16.7,10.88],[18.2,10.42],[19,10.2],[HALF,10.05]])
const top=traced([[0,6.25],[13.5,6.25],[14.5,6.22],[15.5,6.1],[16.8,5.7],[18,4.95],[18.8,4.1],[19.3,3.3],[HALF,2.6]])
const low=traced([[0,.45],[16,.45],[17.4,.45],[18.6,.65],[19.2,1.1],[HALF,1.9]])
/** Underside of the hood that covers the end of the strap. */
const under=(y:number)=>lerp(4.6,2.25,smoothstep(y,17,HALF))

/** A part of the case, with the grain of the mold at one size everywhere. */
function mold(parent:T.Object3D,g:T.BufferGeometry){
 const {position:p}=g.attributes,uv=new Float32Array(p.count*2)
 for(let i=0;i<p.count;i++)uv.set([(p.getX(i)+p.getZ(i)*.7)/8,(p.getY(i)+p.getZ(i)*.7)/8],i*2)
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
 return put(parent,g,blackResin())
}
const sheet=(parent:T.Object3D,lines:Point[][],out:Point)=>
 mold(parent,facing(grid(lines[0].length-1,lines.length-1,(u,v)=>lines[round(v*(lines.length-1))][round(u*(lines[0].length-1))]),out))
const steps=(from:number,to:number,n:number)=>Array.from({length:n+1},(_,i)=>lerp(from,to,i/n))

/* ---------- Case ---------- */

/** Points clockwise from 12, with the way outward. Over the slot of the strap the case is only a hood. */
interface Edge {x:number;y:number;nx:number;ny:number;hood:boolean}
function outline():Edge[]{
 const right=steps(HALF,-HALF,196).map((y):Edge=>{
  const e=.05,t=abs(y),slope=(width(min(HALF,t+e))-width(max(0,t-e)))/(min(HALF,t+e)-max(0,t-e))*(sign(y)||1),l=hypot(1,slope)
  // The normal swings round to the end at each corner.
  const turn=smoothstep(t,HALF-1.9,HALF)*pi/4,a=Math.atan2(-slope/l,1/l)+sign(y)*turn
  return {x:width(t),y,nx:cos(a),ny:sin(a),hood:false}
 })
 const end=(s:number)=>{
  const xs=[...steps(-width(HALF),-INNER,4).slice(1),...steps(-INNER,INNER,24).slice(1,-1),...steps(INNER,width(HALF),4).slice(0,-1)]
  // The normal leans into the corner, or the roll of the edge folds over itself there.
  const {nx,ny}=right[0],corner=Math.atan2(ny,nx)
  return xs.map((x,i):Edge=>{
   const a=lerp(pi/2,corner,smoothstep(abs(x),INNER,width(HALF)))
   return {x:s*x,y:s*HALF,nx:s*(sign(x)||1)*cos(a),ny:s*sin(a),hood:i>3&&i<27}
  })
 }
 return [...end(1),...right,...end(-1),...right.map((p):Edge=>({...p,x:-p.x,y:-p.y,nx:-p.nx,ny:-p.ny}))]
}
function buildCase(root:T.Object3D){
 const edge=outline(),n=edge.length,ROLL=1
 const at=({x,y,nx,ny}:Edge,d:number):Pair=>[x-nx*d,y-ny*d]
 type Ring=(p:Edge)=>Point
 const rings:Ring[]=[]
 for(let k=0;k<=10;k++)rings.push(p=>{
  const [x,y]=at(p,ROLL),r=hypot(x,y),q=lerp(GLASS-.1,r,k/10)/r
  return [x*q,y*q,top(abs(y*q))]
 })
 const floor=(p:Edge,y:number)=>p.hood?under(abs(y)):low(abs(y))
 const side=(d:number,down:number,up:boolean):Ring=>p=>{
  const [x,y]=at(p,d),hi=top(abs(y)),lo=floor(p,y),room=min(1,(hi-lo)/2.6)
  return [x,y,up?hi-down*room:lo+down*room]
 }
 for(let k=1;k<=6;k++){const a=k/6*pi/2;rings.push(side(ROLL*(1-sin(a)),ROLL*(1-cos(a)),true))}
 rings.push(p=>[p.x,p.y,(top(abs(p.y))+floor(p,p.y))/2])
 for(let k=5;k>=0;k--){const a=k/5*pi/2;rings.push(side(.8*(1-sin(a)),.6*(1-cos(a)),false))}
 mold(root,grid(n,rings.length-1,(u,v)=>rings[round(v*(rings.length-1))](edge[round(u*n)%n])))

 // The flat back, and the slots behind it with the ears and fingers that hold the pin.
 const flat=edge.filter(p=>!p.hood&&abs(p.y)<=SLOT).map(p=>at(p,.75))
 const corner=(sx:number,sy:number):Pair=>[sx*(width(SLOT)-.75),sy*SLOT]
 const points=[...flat.filter(([x])=>x>0),corner(1,-1),corner(-1,-1),...flat.filter(([x])=>x<0),corner(-1,1),corner(1,1)]
 mold(root,new T.ShapeGeometry(new T.Shape(points.map(([x,y])=>new T.Vector2(-x,y)))).rotateY(pi).translate(0,0,.45))
 const deep=steps(SLOT,HALF,14)
 for(const e of [-1,1]){
  sheet(root,deep.map(y=>[-INNER,INNER].map((x):Point=>[x,e*y,under(y)])),[0,0,-1])
  sheet(root,[.45,4.7].map(z=>[-INNER,INNER].map((x):Point=>[x,e*SLOT,z])),[0,e,0])
  for(const s of [-1,1]){
   sheet(root,deep.map(y=>[low(y),under(y)].map((z):Point=>[s*INNER,e*y,z])),[-s,0,0])
   sheet(root,deep.map(y=>[INNER,width(y)-.7].map((x):Point=>[s*x,e*min(y,HALF-.05),low(y)])),[0,0,-1])
   // The end of the steel pin shows in the flank.
   const y=17.1,pin=groupAt(root,s*(width(y)+.012),e*y,2.35)
   pin.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(s,e*.31,0).normalize())
   put(pin,new T.CircleGeometry(.48,24),MAT.darkVoid)
   put(pin,new T.CircleGeometry(.36,24),MAT.steelSatin,0,0,.012)
  }
  for(const x of FINGERS){
   const side=new T.Shape(([[SLOT-.1,.45],[17.4,.45],[18.6,.65],[19.2,1.1],[19.45,1.9],[19.45,2.4],[18.7,3.6],[SLOT-.1,4.6]] as Pair[]).map(p=>new T.Vector2(...p)))
   const g=new T.ExtrudeGeometry(side,{depth:1.6,bevelEnabled:false}).applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0)))
   if(e<0)g.rotateZ(pi)
   mold(root,g.translate(x-e*.8,0,0))
  }
 }
}

function buildCrown(root:T.Object3D,collar:T.Material=MAT.darkVoid){
 const crown=groupAt(root,16.6,0,3.7);crown.rotation.y=pi/2
 put(crown,new T.CircleGeometry(2.3,48),collar,0,0,.42)
 flutes(crown,26,[
  {valley:[1.72,.3],ridge:[1.88,.3]},{valley:[1.74,1.45],ridge:[1.98,1.35]},{valley:[1.6,1.72],ridge:[1.72,1.68]}
 ],MAT.steel)
 put(crown,polar([[0,1.86],[1.25,1.84],[1.5,1.78],[1.7,1.66]],0,0,64),MAT.steelSatin)
}

/* ---------- Back ---------- */

let backText:T.Material|undefined
function buildBack(root:T.Object3D,clear:boolean){
 // A coin turns the cover of the battery. On the clear watch it lies over the cell that shows from the front.
 const [x,y,size]=clear?[-5.45,-7.95,1.07]:[-2.7,-7,1]
 mold(root,polar([[6.45,.1],[7,.1],[7.45,.2],[7.6,.46]].map(([r,z]):Pair=>[r,z]).reverse(),0,0,96).scale(size,size,1).translate(x,y,0))
 put(root,polar([[6.45,.5],[6.45,.1]],0,0,96).scale(size,size,1),MAT.darkVoid,x,y)
 const cover=groupAt(root,x,y,.02);cover.rotation.y=pi;cover.scale.set(size,size,1)
 put(cover,polar([[0,.02],[6.05,.02],[6.2,-.02],[6.25,-.3]],0,0,96),MAT.steelSatin)
 if(clear){
  // A pressed groove for the coin, bright along its walls.
  for(const [w,h,z,m] of [[2.35,9.7,.026,MAT.steel],[1.45,8.8,.03,MAT.steelSatin]] as const)
   put(cover,slotShape(w,h),m,0,0,z).rotation.z=48*pi/180
  return
 }
 put(cover,new T.PlaneGeometry(9.8,1.7),MAT.darkVoid,0,0,.024)
 put(cover,new T.PlaneGeometry(9.6,1.45),MAT.steelSatin,0,-.05,.028)
 const text=put(root,new T.PlaneGeometry(30,30),backText??=engraving(30,30,c=>{
  const line=(words:string,x:number,y:number,w:number,size:number)=>{
   c.font=`500 ${size}px Arial,sans-serif`
   c.save();c.translate(x,-y);c.scale(w/c.measureText(words).width,1);c.fillText(words,0,0);c.restore()
  }
  c.textAlign='left';c.textBaseline='middle';c.fillStyle='#646467'
  line('PATENTED WATER-RESISTANT',-12.6,4.8,24.6,1.45)
  line('SWISS MADE',-13,-1.3,8.2,1.15)
  line('BATTERY',-11,-8.4,5.4,1);line('11.6 x 3.1',-11,-10,5.4,1);line('1.55 V',-10.6,-11.6,4,1)
 },0xffffff),0,0,.43)
 text.rotation.y=pi
}

/* ---------- Dial ---------- */

/** The window, with the day on white and the date on black. */
const WINDOW={x0:3.98,x1:11.56,y0:-1.6,y1:1.63}
const INK='#17151a'
/** The other days, in letters like those of FRI. */
const day=(c:CanvasRenderingContext2D,name:string)=>{c.translate(6.68,0);capitals(c,name,-.43,2.95,2.27,.16,[.24,.24])}
let faces:{dial:T.Material;days:T.Material;ring:T.Material;wall:T.Material;hand:T.Material}|undefined
const finishes=()=>({
 dial:sharedStd({roughness:.6,envMapIntensity:.35,alphaTest:.5,map:canvasTex(2048,2048,c=>{
  c.translate(1024,1024);c.scale(1024/DIAL,1024/DIAL)
  c.fillStyle='#f7f7f6';c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
  c.fillStyle=INK
  for(let i=0;i<60;i++)if(i%5){
   // The maker's name runs below the shorter ones.
   const short=[27,28,29,31,32].includes(i)
   c.save();c.rotate(i*tau/60);c.fillRect(-.06,short?-12.92:-13.36,.12,short?.48:.88);c.restore()
  }
  c.fill(new Path2D(NUMERALS),'evenodd')
  c.fillRect(4.93,-10.27,.48,2.47)
  c.save();c.translate(8.85,5.59);c.fill(new Path2D(TWO),'evenodd');c.restore()
  c.fill(new Path2D(MAKER),'evenodd')
  c.fillStyle='#7d8085';c.fill(new Path2D(SWATCH),'evenodd');c.fill(new Path2D(SWISS),'evenodd')
  const {x0,x1,y0,y1}=WINDOW
  c.strokeStyle='#85898c';c.lineWidth=.22;c.strokeRect(x0-.1,-y1-.1,x1-x0+.2,y1-y0+.2)
  c.clearRect(x0,-y1,x1-x0,y1-y0)
 })}),
 days:sharedStd({roughness:.7,envMapIntensity:.3,map:calendarTex(1024,512,{weekday:5,date:16},(c,roll)=>{
  const {x0,x1,y0,y1}=WINDOW
  c.scale(1024/(x1-x0),512/(y1-y0));c.translate(-x0,y1)
  c.fillStyle='#f4f4f3';c.fillRect(x0,-y1,x1-x0,y1-y0)
  const g=c.createLinearGradient(x0,0,4.9,0)
  g.addColorStop(0,'#a9acad');g.addColorStop(.6,'#b9bcbc');g.addColorStop(.72,'#e6e7e6');g.addColorStop(1,'#f4f4f3')
  c.fillStyle=g;c.fillRect(x0,-y1,.95,y1-y0)
  c.fillStyle=INK
  roll('weekday',[x0,-y1,8.62-x0,y1-y0],(value,posed)=>posed?c.fill(new Path2D(DAY),'evenodd'):day(c,WEEKDAYS[value]))
  c.fillStyle='#08080a';c.fillRect(8.62,-y1,3,y1-y0)
  c.fillStyle=c.strokeStyle='#f2f2f1'
  roll('date',[8.62,-y1,x1-8.62,y1-y0],(value,posed)=>posed?c.fill(new Path2D(DATE),'evenodd'):figures(c,value,{x:10.1,y:-.25,height:2.38,pen:.2,one:1.1,two:2.25,gap:.36}))
 })}),
 ring:sharedStd({color:0x9a9da0,roughness:.3,envMapIntensity:.6}),
 wall:sharedStd({color:0x060607,roughness:.22,envMapIntensity:.45,side:T.DoubleSide}),
 hand:sharedStd({color:0x121113,roughness:.5,envMapIntensity:.4})
})

function buildDial(root:T.Object3D){
 const {dial,days,ring,wall,hand}=faces??=finishes(),{x0,x1,y0,y1}=WINDOW
 const plate=polar([[0,0],[DIAL,0]]),{position,uv}=plate.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/(2*DIAL),.5+position.getY(i)/(2*DIAL))
 put(root,plate,dial,0,0,FACE)
 const deep=.3,corners:Pair[]=[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]]
 for(let i=0;i<4;i++){
  const [a,b]=[corners[i],corners[i+1]],out:Point=[(x0+x1)/2-(a[0]+b[0])/2,(y0+y1)/2-(a[1]+b[1])/2,0]
  put(root,facing(grid(1,1,(u,v)=>[lerp(a[0],b[0],u),lerp(a[1],b[1],u),FACE-v*deep]),out),ring).castShadow=false
 }
 put(root,new T.PlaneGeometry(x1-x0,y1-y0),days,(x0+x1)/2,(y0+y1)/2,FACE-deep)
 // A dark wall leads up to the foot of the crystal, which shows as a grey ring with a gap at 6.
 put(root,polar([[13.72,FACE-.02],[13.78,FACE+.12],[14.2,5.7],[14.85,6.5]]),wall)
 put(root,polar([[14.85,6.5],[15.42,6.42],[15.42,5.9]]),ring)
 put(root,new T.PlaneGeometry(1,.62),wall,0,-15.13,6.53)
 for(let i=0;i<12;i++){
  const spot=groupAt(root,0,0,FACE,-i*pi/6)
  put(spot,polar([[0,.1],[.6,.09],[.9,.04],[1,0]],0,0,32).scale(.24,.36,1),MAT.creamLume,0,12.95,0)
 }

 for(const [name,z,angle,long,wide,from,to,tail] of [['hour',FACE+.45,51.1,8.03,.5,1.5,7.35,2.5],['minute',FACE+.8,-56.8,12.08,.4,1.65,11.4,2.45]] as const){
  const g=handAt(root,name,z,angle*pi/180),b=.03
  const box=(w:number,from:number,to:number):Pair[]=>[[-w,from],[w,from],[w,to],[-w,to]]
  slab(g,box(wide-b,-tail+b,long-b),hand,0,.12,b)
  slab(g,box(wide-.2,from,to),MAT.creamLume,.13,.04,.01)
  put(g,polar([[0,.17],[1.02,.17],[1.1,.12],[1.1,-.03]],0,0,64),hand)
 }
 const seconds=handAt(root,'seconds',FACE+1.15,-31.4*pi/180)
 slab(seconds,[[-.09,0],[.09,0],[.05,12.5],[-.05,12.5]],hand,0,.05,.012)
 slab(seconds,[[-.09,.3],[-.17,-4.7],[-.1,-4.87],[.1,-4.87],[.17,-4.7],[.09,.3]],hand,0,.05,.012)
 put(seconds,polar([[0,.14],[.5,.14],[.55,.1],[.55,-.05]],0,0,48),hand)
 coin(root,hand,.45,FACE-.02,1.2)
 put(root,polar([[0,.06],[.18,.05],[.33,0]],0,0,32),MAT.steel,0,0,FACE+1.3)
 coin(root,MAT.darkVoid,.09,FACE+1.35,.02)
}

const RISE=8.15
function buildCrystal(root:T.Object3D,plain:boolean){
 const glass=put(root,polar([[GLASS,6.05],[GLASS,6.9],[15.36,7.35],[15.1,7.72],[14.7,7.94],[14.1,8.05],[12,8.1],[8,8.13],[0,RISE]]),MAT.crystal)
 glass.renderOrder=1
 if(plain){glass.position.z=.6;return}
 // The lens over the window is molded into the crystal.
 const x=7.95,w=5.65,h=2.3,n=128,edge=(d:number,z:number)=>Array.from({length:n},(_,i):Point=>{
  const t=i/n*tau,k=1/3.4,c=cos(t),s=sin(t)
  return [x+sign(c)*abs(c)**k*(w-d),sign(s)*abs(s)**k*(h-d),z]
 })
 const rings=[edge(0,RISE-.12),edge(.02,8.45),edge(.12,8.62),edge(.35,8.72),edge(.9,8.75),edge(h-.02,8.75)]
 put(root,facing(grid(n,rings.length-1,(u,v)=>rings[round(v*(rings.length-1))][round(u*n)%n]),[0,0,1]),MAT.crystal).renderOrder=2
}

/* ---------- Strap ---------- */

// Distances run from the start of the strap inside the hood. It comes out at SEAM.
const SEAM=4.1,NOTCH=SEAM+.25,PITCH=6.86,HOLE=SEAM+33.8,LONG=SEAM+103
const WIDTHS:Pair[]=[[0,10],[1.4,9.35],[3.8,8.84],[6.2,8.46],[8.7,8.16],[11.1,7.94],[13.5,7.8],[16,7.69],[40,7.63],[84,7.6],[89,7.1],[94,6.4],[97,5.6],[103,5.4]]
const half=(s:number)=>{
 if(s<NOTCH)return 8.35
 const t=min(103,s-SEAM),i=max(1,WIDTHS.findIndex(([v])=>v>=t)),[[p,u],[q,v]]=[WIDTHS[i-1],WIDTHS[i]]
 return lerp(u,v,clamp((t-p)/(q-p),0,1))
}
const swatchName=(w:number,h:number)=>engraving(w,h,c=>{
 const k=w*.72/4.55
 c.save();c.translate(-w*.1,h*.02);c.scale(k,k);c.translate(.08,7.32);c.fillStyle='#060606';c.fill(new Path2D(SWATCH),'evenodd');c.restore()
 c.lineWidth=.12;c.beginPath();c.arc(w*.38,0,w*.055,0,tau);c.stroke()
 c.font=`600 ${w*.075}px Arial`;c.textAlign='center';c.textBaseline='middle';c.fillText('R',w*.38,.03)
},0xa0a0a0)
/** The inside: two rows of pointed grooves beside a smooth middle, and the name near the case. */
const inside=()=>{
 const map=canvasTex(384,2688,c=>{
 // One tile is 15 by 108 mm, from the case at the bottom to the tip.
 c.fillStyle='#1a1a1b';c.fillRect(0,0,384,2688)
 c.translate(192,2688);c.scale(384/15,2688/108)
 for(let y=21;y<100;y+=2)for(const s of [-1,1]){
  const g=c.createLinearGradient(0,-y,0,-y-.75)
  g.addColorStop(0,'#030303');g.addColorStop(.75,'#09090a');g.addColorStop(1,'#4a4a4e')
  c.fillStyle=g;c.beginPath();c.moveTo(s*.75,-y);c.lineTo(s*.75,-y-.75);c.lineTo(s*6,-y-.38);c.closePath();c.fill()
 }
 c.save();c.translate(0,-15.4);c.scale(1.9,1.9);c.translate(.08,7.32);c.fillStyle='#050505';c.fill(new Path2D(SWATCH),'evenodd');c.restore()
 })
 // `buildStrap` counts tiles of 12 mm.
 map.repeat.set(1,12/108)
 return sharedStd({map,roughness:.62,envMapIntensity:.5})
}

/** The buckle: a long molded frame. The bar near the case lies over both layers and carries the name. */
function frame(inner:number){
 const out=inner+1.3,shape=new T.Shape(),hole=new T.Path(),r=.7
 const line=(path:T.Path,x:number,from:number,to:number)=>{for(const y of steps(from,to,14))path.lineTo(x,y)}
 const bow=(path:T.Path,from:number,to:number,y:number,by:number)=>{for(const x of steps(from,to,16))path.lineTo(x,y+by*(1-(x/out)**2))}
 shape.moveTo(-out,-15.8)
 line(shape,-out,-15.6,5.4);shape.quadraticCurveTo(-out,6.3,-out+.9,6.3)
 bow(shape,-out+1,out-1,6.3,.7);shape.quadraticCurveTo(out,6.3,out,5.4)
 line(shape,out,5.3,-15.6);shape.quadraticCurveTo(out,-16.6,out-.9,-16.6)
 bow(shape,out-1,-out+1,-16.6,-.8);shape.quadraticCurveTo(-out,-16.6,-out,-15.8)
 hole.moveTo(-inner,-13.5+r);hole.quadraticCurveTo(-inner,-13.5,-inner+r,-13.5);hole.lineTo(inner-r,-13.5);hole.quadraticCurveTo(inner,-13.5,inner,-13.5+r)
 line(hole,inner,-12.6,2.2);hole.quadraticCurveTo(inner,3,inner-r,3);hole.lineTo(-inner+r,3);hole.quadraticCurveTo(-inner,3,-inner,2.2)
 line(hole,-inner,2.2,-12.6);hole.closePath()
 shape.holes.push(hole)
 return shape
}

let parts:{name:T.Material;lining:T.Material}|undefined
function swatchStrap(band:T.Object3D,a:number,b:number,clear?:ClearGent){
 const bent=wristCurve(a,b,20.1,.75,1.45).points
 const path=new BandPath(new T.CatmullRomCurve3([new T.Vector3(0,15.8,2.45),new T.Vector3(0,17.1,2.3),new T.Vector3(0,18.7,1.65),...bent])),{length}=path,thick=2.3
 // The pin takes the hole that leaves the tail its real length, or a later one on a small wrist.
 const total=(k:number)=>LONG-(HOLE+k*PITCH-6.5)
 let before=clamp(round((length+6.5-HOLE)/PITCH),0,7)
 while(before<7&&total(before)>length-14)before++
 const {name,lining}=clear?{name:undefined,lining:clear.strap}:(parts??={name:swatchName(13,3),lining:inside()})
 const material=clear?.strap??blackResin()
 // The bend of the wrist under the clasp, with the hinge as its origin.
 const p=path.above(length-5,0),bend=(y:number)=>{
  const s=length+y,q=path.above(s>length?2*length-s:s,0),f=s>length?-1:1
  const dy=f*q.y-p.y,dz=q.z-p.z
  return -(dy*p.slope.z*-1+dz*p.slope.y)
 }
 buildStrap(band,{
  path,width:16.7,buckleWidth:15.7,thick,material,lining,tail:total(before),
  resin:{half,steps:[NOTCH],edge:.4,relief:(x,s)=>s<NOTCH&&FINGERS.some(v=>abs(abs(x)-abs(v))<.95)?-9:0},
  holes:{pitch:PITCH,before,after:7-before,shape:()=>{
   if(!clear)return slotShape(1.4,2.45)
   // Through clear resin only the cut rim casts a dark line.
   const rim=slotShape(1.3,2.3).parameters.shapes as T.Shape
   rim.holes.push(slotShape(1.12,2.12).parameters.shapes as T.Shape)
   return new T.ShapeGeometry(rim,10)
  }},
  keepers:[{at:23.2,length:8.8,thick:.7}],
  buckle:{metal:clear?.shell??blackResin(),bow:()=>0,bar:3.9,depth:1.9,prong:1.5,mark:name?{material:name,w:13,h:3,y:-15.2}:undefined,
   frame:{shape:frame,reach:5.1,sink:y=>bend(y)-2.9*smoothstep(-y,-1,14)}}
 })
 if(clear){
  const seat=band.getObjectByName('clasp-cover')
  if(seat){
   const axle=groupAt(seat,-8.9,0,0)
   axle.rotation.y=pi/2
   coin(axle,MAT.steel,1.1,0,17.8)
    // The foot of the tongue is a collar round the bar.
    coin(axle,clear.shell,1.5,8.05,1.7)
   for(const x of [.55,9.8])coin(axle,MAT.steelSatin,1.24,x,7.45)
  }
 }
}

interface ClearGent {shell:T.Material;strap:T.Material;movement:(root:T.Group)=>void}

export function gent(a:number,b:number,clear?:ClearGent){
 const root=new T.Group()
 buildCase(root)
 buildCrown(root,clear?.shell)
 buildBack(root,!!clear)
 if(clear){
  root.traverse(o=>{
   if(o instanceof T.Mesh&&o.material===blackResin())o.material=clear.shell
  })
  clear.movement(root)
 }else buildDial(root)
 buildCrystal(root,!!clear)
 fitBand(root,a,b,(band,x,y)=>swatchStrap(band,x,y,clear))
 return root
}

export const models:Models={
 'swatch-once-again':(a,b)=>gent(a,b)
}
