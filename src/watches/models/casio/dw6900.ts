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
import {dimple,line,outline} from '../../brands/gshock.ts'
import type {Corner} from '../../brands/gshock.ts'
import * as PRINT from '../../print/dw6900-print.ts'
import type {Models} from '../../index.ts'

// G-Shock DW-6900U-1 (module 3529, LED light). Outline from Casio's straight front photo at 22.6 px/mm, face and
// print from its macro at 46.4 px/mm, heights from the photo of the right side. Lengths count from the middle of the
// round bezel, which lies 1.95 mm above the middle of the case.

const {PI:pi,abs,sin,cos,atan2,hypot,min,max,sqrt}=Math
const {lerp,clamp,smoothstep}=T.MathUtils
const UP=1.95

const GLASS=17,LIP=17.25,CREST=18.7
/** Radius of the round bezel and of its opening. */
const RING=21.8,OPEN=15.33

/** The larger value, with a rounded corner between both. */
const smax=(a:number,b:number,k:number)=>max(a,b)+max(k-abs(a-b),0)**2/(4*k)
/** Distance outside the opening, which is round with a flat foot. */
const beyond=(x:number,y:number,r=OPEN,foot=10.6)=>smax(hypot(x,y)-r,-y-foot-.0028*x*x,2.6)
/** Half the width of the hood round the light button. */
const leg=(d:number)=>13.9-.55*d-.05*d*d
/** Distance outside the raised part: the bezel and the hood. */
const past=(x:number,y:number)=>min(hypot(x,y)-RING,y>-5?9:smax((abs(x)-(y>-17.2?13.9:leg(-y-17.2)))*.85,-22.7-y,1.6))

/** Right half of the case seen from the front, clockwise from 12. */
const PLAN:Corner[]=[
 [12.35,24.75,1],[13.3,22.9,2],[14.7,19.1,.5],[14.3,18.4,.4],[14.4,17.3,.3],[16.8,16.85,.5],[18.45,14.7,.6],[18.25,12.9,.6],[20.2,10.1,3],[21.1,8.3,1.5],[21.3,7.1,.4],
 [23.8,6.45,.5],[24.55,4.2,3],[25,.2,2],[25,-.25,.12],[24,-.35,.12],[24,-1.5,.12],[25,-1.6,.12],[25,-3.2,2],[24.55,-6.2,3],[24,-7.9,.5],[21.5,-8.4,.4],[20.95,-9.9,1],[21.2,-10.8,1],
 [19.75,-13.3,.6],[18.45,-14.1,.4],[18.65,-16.3,.6],[16.7,-18.55,.5],[14.55,-19,.3],[14.45,-21.2,.4],[14.85,-22.2,.4],[13.7,-24.7,2],[13.1,-28.45,1]
]
/** Rounds the corners of a closed line. */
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
const plan=()=>{
 const line=rounded([...PLAN,...PLAN.map(([x,y,r]):Corner=>[-x,y,r]).reverse()]),out:Pair[]=[]
 line.forEach(([x,y],i)=>{
  const [u,v]=line[(i+1)%line.length],n=Math.ceil(hypot(u-x,v-y)/.36)
  for(let k=0;k<n;k++)out.push([lerp(x,u,k/n),lerp(y,v,k/n)])
 })
 // Start at 12 o'clock.
 const turn=([x,y]:Pair)=>(atan2(x,y)+tau)%tau
 return out.map(p=>({a:turn(p),p})).sort((p,q)=>p.a-q.a)
}
/** Where a value along a ray turns positive. */
function root(value:(r:number)=>number,from:number,to:number){
 for(let i=0;i<26;i++){const r=(from+to)/2;if(value(r)>0)to=r;else from=r}
 return (from+to)/2
}

/** Height of the shoulders over the strap. */
const shoulder=(y:number)=>y>0?14-5*clamp((y-20.8)/4,0,1)**2:13.4-5.4*clamp((-y-18)/10.5,0,1)**1.7
/** How much a place belongs to the shoulders over the strap instead of the guards at the side. */
const over=(y:number)=>y>0?smoothstep(y,17.3,18.4):smoothstep(-y,18.4,19.4)
/** Inside the hollow of the light button. */
const hollow=(x:number,y:number)=>smoothstep(-smax(abs(x)-7.45,y+13.75,2.4),-.5,.95)

function height(x:number,y:number){
 const r=hypot(x,y),ax=abs(x),e=past(x,y),low=lerp(12.1-.18*(r-22),shoulder(y)-.012*x*x*.35,over(y))
 if(e>=.4)return low
 const d=beyond(x,y),bowl=LIP+(CREST-LIP)*(1-(1-clamp(d/2.5,0,1))**2)
 let top=bowl-2.3*clamp((r-17.8)/4,0,1.2)**1.35
 // The hood falls from the bezel toward the strap between two ridges.
 if(y<-9){
  const d=-y-12,ridge=12.7-.2*d,hood=-smax(-bowl,-18.6-4*(1-smoothstep(-y,8.6,11.6))+.24*(d+sqrt(d*d+1.2)),1.6),inside=1-smoothstep(ax,ridge-1,ridge+.9)
  top=lerp(top-(y<-17?.55*(-y-17):0),hood,inside)+.4*Math.exp(-(((ax-ridge)/.75)**2))*smoothstep(-y,9,12)
  const h=hollow(x,y)
  if(h)top=lerp(top,lerp(13.9,low,smoothstep(-y,14.5,22.4)),h)
 }
 top-=.6*(1-sqrt(1-clamp((e+.65)/.65,0,1)**2*.999))
 return max(low,lerp(top,low,smoothstep(e,-.02,.4)))
}

/** Rows between the opening and the edge of the bezel, as shares, and past it in mm. */
const DECK=[0,.02,.06,.11,.18,.26,.36,.48,.6,.72,.83,.91,.95,.975,1],STEP=[.09,.2,.31,.42]
const fine=(rows:number[],n:number)=>rows.flatMap((t,i)=>i?Array.from({length:n},(_,k)=>lerp(rows[i-1],t,(k+1)/n)):[t])

function buildShell(parent:T.Object3D){
 const all=plan(),HALF=1.03
 const rays=all.map(({a,p})=>{
  const s=sin(a),c=cos(a)
  return {s,c,p,inner:root(r=>beyond(s*r,c*r),8,16),deck:root(r=>past(s*r,c*r),17,26),rim:hypot(...p)}
 })
 const bottom=(a:number)=>abs(a-pi)<=HALF
 const lo=all.findIndex(({a})=>bottom(a)),hi=lo+all.filter(({a})=>bottom(a)).length-1
 const build=(index:number[],deck:number[])=>{
  type Row={kind:'wall'|'deck'|'step'|'skirt'|'roll'|'side'|'under';t:number}
  const rows:Row[]=[
   {kind:'wall',t:0},...deck.map(t=>({kind:'deck' as const,t})),...STEP.map(t=>({kind:'step' as const,t})),...[.2,.4,.6,.8,1].map(t=>({kind:'skirt' as const,t})),
   ...[1,2,3,4].map(k=>({kind:'roll' as const,t:k/4})),...[.5,1].map(t=>({kind:'side' as const,t})),...[.25,.6,.8,1].map(t=>({kind:'under' as const,t}))
  ],normals:(Point|undefined)[]=[]
  const point=(u:number,v:number):Point=>{
   const {s,c,inner,deck,rim}=rays[index[Math.round(u*(index.length-1))]],{kind,t}=rows[Math.round(v*(rows.length-1))]
   const roll=min(.55,(rim-deck)*.4),edge=rim-roll
   const at=(r:number):Point=>{
    const x=s*r,y=c*r,z=height(x,y),h=.04,n=new T.Vector3(height(x-h,y)-height(x+h,y),height(x,y-h)-height(x,y+h),2*h).normalize()
    normals.push([n.x,n.y,n.z])
    return [x,y,z]
   }
   if(kind==='deck')return at(lerp(inner,deck,t))
   if(kind==='step')return at(min(deck+t,lerp(deck,edge,t/.44)))
   if(kind==='skirt')return at(lerp(min(deck+.42,edge),edge,t))
   normals.push(undefined)
   if(kind==='wall')return [s*inner,c*inner,GLASS-.6]
   const top=height(s*edge,c*edge),foot=lerp(7,3.6,over(c*rim))
   if(kind==='roll'){const a=t*pi/2,r=edge+roll*sin(a);return [s*r,c*r,top-roll*(1-cos(a))]}
   if(kind==='side')return [s*rim,c*rim,lerp(top-roll,min(foot,top-1),t)]
   const under=min(rim,abs(c*rim)>18?rim*.9:19),r=lerp(rim,under,t)
   // The guards stand off the wrist. Only the middle of the case reaches down to the back.
   return [s*r,c*r,lerp(min(foot,top-1),lerp(1.1,3.5,over(c*rim)),max(0,t-.6)/.4)]
  }
  const g=grid(index.length-1,rows.length-1,point),{normal,uv,position}=g.attributes
  normals.forEach((n,i)=>n&&normal.setXYZ(i,...n))
  for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/8+position.getZ(i)*.09,position.getY(i)/8+position.getZ(i)*.09)
  put(parent,g,blackResin())
  return g
 }
 const n=all.length,side=[...Array(n-hi+lo+1)].map((_,i)=>(hi+i)%n),foot=[...Array(hi-lo+1)].map((_,i)=>lo+i)
 const [red,white]=letters(),top=(a:number)=>min(a,tau-a)<.72
 const upper=build(side,DECK),lower=build(foot,fine(DECK,3))
 paint(parent,red,upper,side.length,[4,13],top)
 paint(parent,white,upper,side.length,[4,13],a=>!top(a))
 paint(parent,white,lower,foot.length,[10,37],a=>abs(a-pi)>.6)
}
/** The paint of the raised letters lies on the mesh of the bezel itself. */
function paint(parent:T.Object3D,material:T.Material,{attributes:{position,normal}}:T.BufferGeometry,wide:number,[first,last]:Pair,keep:(a:number)=>boolean){
 const p:number[]=[],q:number[]=[],uv:number[]=[],index:number[]=[]
 for(let j=first;j<=last;j++)for(let i=0;i<wide;i++){
  const k=j*wide+i,x=position.getX(k),y=position.getY(k),b=(j-first)*wide+i
  p.push(x+normal.getX(k)*.03,y+normal.getY(k)*.03,position.getZ(k)+normal.getZ(k)*.03);q.push(normal.getX(k),normal.getY(k),normal.getZ(k));uv.push(.5+x/SPAN,.5+y/SPAN)
  if(j>first&&i&&keep((atan2(x,y)+tau)%tau))index.push(b-wide-1,b-wide,b,b-wide-1,b,b-1)
 }
 const s=new T.BufferGeometry()
 s.setAttribute('position',new T.Float32BufferAttribute(p,3));s.setAttribute('normal',new T.Float32BufferAttribute(q,3));s.setAttribute('uv',new T.Float32BufferAttribute(uv,2));s.setIndex(index)
 put(parent,s,material).castShadow=false
}

const SPAN=44
const ink=(c:CanvasRenderingContext2D,color:string,...paths:string[])=>{c.fillStyle=color;for(const p of paths)c.fill(new Path2D(p),'evenodd')}
const letters=once(()=>([[0xb01722,[PRINT.NAME]],[0xc3c5c7,[PRINT.ADJUST,PRINT.MODE,PRINT.SPLIT,PRINT.START]]] as [number,string[]][]).map(([color,paths])=>{
 const map=mask(2048,SPAN,c=>ink(c,'#fff',...paths))
 return sharedStd({color,alphaMap:map,bumpMap:map,bumpScale:1.4,transparent:true,roughness:.55,envMapIntensity:.5})
}))

const STEEL=metal('steel','polish'),BRUSHED=metal('steel','satin')

function buildControls(root:T.Object3D){
 const buttons=groupAt(root)
 buttons.name='buttons'
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const button=groupAt(buttons,sx*17.9,-1.05+sy*9.1,8.4)
  button.rotation.order='ZYX'
  button.rotation.set(0,pi/2,sx>0?sy*.44:pi-sy*.44)
  put(button,polar([[1.9,0],[1.9,3.05],[1.84,3.25],[1.66,3.38],[1,3.44],[0,3.46]],0,0,64),STEEL)
  put(button,polar([[2.3,2.1],[2.15,2.14],[1.9,2.1]],0,0,48),MAT.darkVoid)
  // The screws of the strap sit in the flanks of the shoulders.
  const y=sy>0?21.1:-24.2,hole=groupAt(root,sx*(sy>0?13.9:13.75),y,sy>0?8.4:7)
  hole.rotation.order='ZYX'
  hole.rotation.set(0,pi/2,sx>0?sy*.33:pi-sy*.33)
  put(hole,polar([[1.75,-.5],[1.7,.42],[1.55,.52],[1.4,.4],[1.35,.1],[0,.1]],0,0,48),blackResin())
  put(hole,polar([[1.2,.1],[1.18,.24],[1.02,.33],[0,.36]],0,0,48),STEEL)
  for(const turn of [.5,.5+pi/2])put(hole,new T.PlaneGeometry(1.3,.26),MAT.darkVoid,0,0,.37).rotation.z=turn*sx*sy
 }
 // The light button follows the slope of the hood.
 const light=groupAt(root,0,-18.45,13.3)
 light.rotation.x=.2
 const w=6.1,h=3.02,shape=new T.Shape(rounded([[-w,-h,1.1],[-w-.15,0,3],[-w+.45,h,1.3],[0,h+.12,4],[w-.45,h,1.3],[w+.15,0,3],[w,-h,1.1],[0,-h-.1,4]]).map(p=>new T.Vector2(...p)))
 put(light,new T.ExtrudeGeometry(shape,{depth:1.5,bevelSize:.5,bevelThickness:.5,bevelOffset:-.5,bevelSegments:6}),greyResin(),0,0,-1)
 const mark=put(light,new T.PlaneGeometry(6,6),emblem(),0,.15,1.012)
 mark.castShadow=false
 const gap=new T.Shape(rounded([[-w-.35,-h-.3,1.2],[-w-.5,0,3],[-w+.1,h+.35,1.4],[w-.1,h+.35,1.4],[w+.5,0,3],[w+.35,-h-.3,1.2]]).map(p=>new T.Vector2(...p)))
 put(light,new T.ExtrudeGeometry(gap,{depth:1.2,bevelEnabled:false}),MAT.darkVoid,0,0,-.98)
}
const greyResin=once(()=>sharedStd({color:0x565b5f,roughness:.5,envMapIntensity:.6}))
/** The large G, pressed into the light button. */
const emblem=once(()=>{
 const path=(c:CanvasRenderingContext2D)=>{
  c.beginPath()
  // Upper arm with its flat cut on the right, then the lower one, which carries the bar.
  c.moveTo(-2.45,-.12);c.bezierCurveTo(-2.1,-1.2,-1.1,-1.75,.2,-1.75);c.bezierCurveTo(1,-1.75,1.7,-1.55,2.2,-1.15);c.lineTo(1.65,-.62);c.bezierCurveTo(1.2,-.9,.7,-1.02,.2,-1.02);c.bezierCurveTo(-.6,-1.02,-1.05,-.65,-1.3,-.12);c.closePath()
  c.moveTo(-2.45,.16);c.lineTo(-1.3,.16);c.bezierCurveTo(-1.05,.72,-.65,1,.1,1);c.lineTo(1.15,1);c.lineTo(1.15,.62);c.lineTo(-.15,.62);c.lineTo(-.15,-.05);c.lineTo(2.2,-.05);c.lineTo(2.2,1.75);c.lineTo(.2,1.75);c.bezierCurveTo(-1.1,1.75,-2.1,1.2,-2.45,.16);c.closePath()
 }
 const bump=mask(768,6,c=>{path(c);c.lineJoin='round';c.filter='blur(3px)';c.fill()})
 const edge=mask(768,6,c=>{path(c);c.lineJoin='round';c.lineWidth=.1;c.fill();c.stroke()})
 return sharedStd({color:0x4c5155,alphaMap:edge,bumpMap:bump,bumpScale:-3,transparent:true,roughness:.5,envMapIntensity:.6})
})

const HUB=once(()=>sharedStd({color:0x2e2f32,roughness:.62,envMapIntensity:.12}))
const PLATE=33,DIAL=GLASS-.75,LCD=DIAL-.55
const EYES:[number,number,number][]=[[-7.59,5.69,2.43],[-.9,5.69,2.43],[7.1,5.69,2.99]]
const COLOR={gold:'#b0803f',blue:'#1bb0d2',white:'#c4c7ca',black:'#020203',plate:'#1f2023',eye:'#28292c',mint:'#8fbab0',rose:'#a9868c'}
/** An outline at an even distance from the opening of the bezel. */
const inset=(r:number,foot:number)=>Array.from({length:180},(_,i):Pair=>{
 const s=sin(i/180*tau),c=cos(i/180*tau),q=root(q=>beyond(s*q,c*q,r,foot),6,17)
 return [s*q,c*q]
})
const trace=(c:CanvasRenderingContext2D,points:Pair[])=>{c.beginPath();for(const [x,y] of points)c.lineTo(x,-y);c.closePath()}

const printed=once(()=>sharedStd({roughness:.62,envMapIntensity:.12,map:canvasTex(2112,2112,c=>{
 c.translate(1056,1056);c.scale(64,64)
 c.fillStyle=COLOR.black;c.fillRect(-17,-17,34,34)
 c.fillStyle=COLOR.plate;trace(c,inset(13.7,9));c.fill()
 // A fine step runs along the edge of the grey plate.
 c.strokeStyle='#37383a';c.lineWidth=.07;trace(c,inset(13.3,8.75));c.stroke()
 const disc=(x:number,y:number,r:number)=>{c.beginPath();c.arc(x,-y,r,0,tau)}
 // The black oval holds the two smaller eyes.
 const oval=(r:number)=>{c.beginPath();c.arc(-7.6,-5.93,r,pi/2,-pi/2);c.arc(-.83,-5.93,r,-pi/2,pi/2);c.closePath()}
 c.fillStyle='#040507';oval(3.43);c.fill();c.strokeStyle='#6d7073';c.lineWidth=.045;oval(3.36);c.stroke()
 c.fillStyle=COLOR.eye;disc(-7.59,5.69,3.12);c.fill();disc(-.9,5.69,3.12);c.fill()
 disc(7.1,5.69,4.03);c.fill();c.strokeStyle='#0b0c0d';c.lineWidth=.05;c.stroke()
 for(const [x,y] of EYES.slice(0,2))for(let i=0;i<5;i++){
  c.save();c.translate(x,-y);c.rotate(i*tau/5);c.fillStyle=COLOR.white
  if(i){c.fillRect(-.12,-3.0,.24,.42)}else{c.fillRect(-.28,-3.12,.22,.5);c.fillRect(.05,-3.12,.22,.5)}
  c.restore()
 }
 ink(c,COLOR.white,PRINT.CASIO,PRINT.TENS,PRINT.ILLUMINATOR)
 ink(c,COLOR.blue,PRINT.BLUE,PRINT.ARCS)
 ink(c,COLOR.gold,PRINT.GOLD)
})}))
/** The five spokes of the eyes, as the module draws them. */
const spokes=once(()=>[COLOR.mint,COLOR.rose].map((color,rose)=>sharedStd({roughness:.8,envMapIntensity:.05,map:canvasTex(512,512,c=>{
 c.translate(256,256);c.scale(80,80);c.fillStyle='#030304';c.fillRect(-4,-4,8,8)
 if(rose){c.strokeStyle=color;c.lineWidth=.34;c.beginPath();c.arc(0,0,1.2,0,tau);c.stroke();c.lineWidth=.16;c.beginPath();c.arc(0,0,2.9,0,tau);c.stroke()}
 for(let i=0;i<5;i++){
  c.save();c.rotate(i*tau/5);c.fillStyle=color;c.fillRect(rose?-.17:-.23,-2.9,rose?.34:.44,1.9);c.fillStyle='#030304';c.fillRect(rose?-.05:.02,-3,rose?.1:.09,2);c.restore()
 }
})})))
const panel=once(()=>sharedStd({color:0xb4b6a7,roughness:.6,envMapIntensity:.5}))
const dark=once(()=>sharedStd({color:0x020203,roughness:.45,envMapIntensity:.08}))

const TENS={width:2.36,height:3.8,stroke:.64,gap:.06,slant:.05,lens:true}
function buildFace(parent:T.Object3D){
 const window:Pair[]=rounded([[-10.92,.05,.7],[-9.35,1.66,.7],[4.7,1.6,.7],[6.1,.98,.7],[9.5,.98,.7],[11.02,-.8,.7],[11,-5.45,.6],[9.55,-7.8,.7],[8.9,-8.12,.5],[-8.7,-8.04,.5],[-9.6,-7.65,.7],[-10.92,-5.4,.6]])
 const vec=(p:Pair[])=>p.map(([x,y])=>new T.Vector2(x,y))
 const plate=new T.Shape(vec(inset(OPEN+.6,11.2)))
 const holes=[window,...EYES.map(([x,y,r])=>Array.from({length:64},(_,i):Pair=>[x+r*cos(i*tau/64),y+r*sin(i*tau/64)]))]
 for(const hole of holes)plate.holes.push(new T.Path(vec(hole)))
 const g=new T.ShapeGeometry(plate),{uv,position}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/PLATE,.5+position.getY(i)/PLATE)
 put(parent,g,printed(),0,0,DIAL)
 for(const hole of holes){
  const turn=hole.reduce((s,[x,y],i)=>{const [u,v]=hole[(i+1)%hole.length];return s+x*v-u*y},0)>0?1:-1
  const wall=grid(hole.length,1,(u,v)=>{const [x,y]=hole.at(turn*Math.round(u*hole.length)%hole.length)!;return [x,y,lerp(DIAL,LCD,v)]})
  put(parent,wall,wallMat())
 }
 put(parent,new T.PlaneGeometry(22.4,10.2),panel(),.05,-3.25,LCD-.02)
 for(const [i,[x,y]] of EYES.entries()){
  put(parent,new T.PlaneGeometry(6.4,6.4),spokes()[i>1?1:0],x,y,LCD-.01)
  put(parent,new T.CylinderGeometry(i>1?1.05:.92,i>1?1.05:.92,DIAL-LCD,48).rotateX(pi/2),HUB(),x,y,(DIAL+LCD)/2)
 }
 buildScreen(parent,LCD,[
  // The first place shows no more than a 2 and lacks the upper left segment, where the P stands.
  {name:'tens',...TENS,at:[-9.29,-7.17],cell:{shapes:Object.entries(segments(TENS as Field)).filter(([name])=>'abcdeg'.includes(name)),lit:{' ':'',1:'bc',2:'abged',8:'abcdeg'}},text:now=>SAYS.hours(now)[0]},
  {name:'hours',...TENS,at:[-6.01,-7.17],text:now=>SAYS.hours(now)[1]},
  {name:'minutes',at:[-1.56,-7.2],width:2.36,height:3.8,stroke:.64,gap:.06,places:[3.3],slant:.05,lens:true,text:SAYS.minutes},
  {name:'seconds',at:[5.06,-7.16],width:1.76,height:2.6,stroke:.47,gap:.05,places:[2.37],slant:.04,lens:true,text:SAYS.seconds},
  {name:'weekday',at:[-6.26,-2.21],width:1.72,height:2.32,stroke:.42,gap:.05,places:[2.6],slant:.04,lens:true,text:SAYS.weekday},
  {name:'month',at:[-.71,-2.24],width:1.68,height:2.17,stroke:.41,gap:.05,places:[2.3],slant:.04,lens:true,text:SAYS.month},
  {name:'date',at:[4.94,-2.25],width:1.68,height:2.17,stroke:.41,gap:.05,places:[2.3],slant:.04,lens:true,text:SAYS.date}
 ],SIGNS,dark())
 const pane=new T.Shape(vec(inset(OPEN+.1,10.75)))
 put(parent,new T.ShapeGeometry(pane),MAT.crystal,0,0,GLASS).renderOrder=1
}
const wallMat=once(()=>sharedStd({color:0x1a1b1c,roughness:.7,envMapIntensity:.3}))

const always=()=>true
/** An outline of a sign, drawn with a pen. */
const closed=(points:Pair[]):Pair[]=>[...points,points[0]]
const star=()=>closed(Array.from({length:16},(_,i):Pair=>{
 const a=i*tau/16,tip=i%2===0,level=i%8===0,upright=i%8===4,r=!tip?.46:level?.93:upright?.62:.66
 return [7.34+r*sin(a+pi/2),-3.42+r*cos(a+pi/2)]
}))
const SIGNS:Sign[]=[
 {name:'colon',dots:[[-2.49,-4.52,.33],[-2.58,-6.05,.33]],on:always},
 {name:'dash',areas:[[[3.78,-1.27],[4.45,-1.27],[4.48,-.97],[3.81,-.97]]],on:always},
 {name:'pm',pen:.15,lines:[[[-9.54,-4.57],[-9.54,-3.8],[-9.18,-3.8],[-9.02,-3.9],[-9.02,-4.12],[-9.18,-4.22],[-9.54,-4.22]]],on:isPm},
 {name:'beam',areas:[[[-9.19,-.6],[-9.19,.02],[-9.02,.02],[-8.86,-.12],[-8.8,-.29],[-8.86,-.46],[-9.02,-.6]]],pen:.14,
  lines:[0,1,2,3].map(i=>[-1,-.5,0,.5,1].map((t):Pair=>[-8.62+i*.36+.1*(1-t*t),-.29+t*.31])),on:always},
 {name:'bell',pen:.12,lines:[closed([[-8.75,-1.72],[-8.6,-1.55],[-8.56,-1.2],[-8.42,-1.02],[-8.18,-1.02],[-8.04,-1.2],[-8,-1.55],[-7.85,-1.72]]),[[-8.3,-1.02],[-8.3,-.86]]],dots:[[-8.3,-1.86,.13]],on:always},
 {name:'light',pen:.09,lines:[star()],areas:[[[7.08,-3.66],[7.6,-3.66],[7.6,-3.18],[7.08,-3.18]]],on:always}
]

function buildBack(root:T.Object3D){
 const quarter:Corner[]=[[18.6,6.5,3],[13.4,13.6,4],[12.4,18.1,1.9],[8,19,1.6],[5,18.4,3]]
 const plate=new T.Shape(outline(quarter).map(([x,y])=>new T.Vector2(x,y)))
 put(root,new T.ExtrudeGeometry(plate,{depth:.5,bevelSize:.15,bevelThickness:.15,bevelOffset:-.15,bevelSegments:3}),BRUSHED,0,0,.95)
 const back=groupAt(root,0,0,1)
 back.rotation.y=pi
 // The raised cover is round and flat toward the strap.
 const flat=(r:number,a:number)=>{const c=abs(cos(a));return -Math.log(Math.exp(-r*3)+Math.exp(-(r-.75)/max(c,.01)*3))/3}
 const rows:Pair[]=[[17.8,.1],[17.6,.2],[17.35,.5],[17,.82],[16.5,.98],[16,1],[0,1]]
 const cover=grid(120,rows.length-1,(u,v)=>{
  const [r,z]=rows[Math.round(v*(rows.length-1))],a=u*tau,q=r?flat(r,a):0
  return [q*sin(a),q*cos(a),z]
 })
 facingUp(cover)
 const n=cover.attributes.normal
 for(let j=0;j<rows.length;j++){const i=j*121,k=i+120,m=new T.Vector3(n.getX(i)+n.getX(k),n.getY(i)+n.getY(k),n.getZ(i)+n.getZ(k)).normalize();n.setXYZ(i,...m.toArray());n.setXYZ(k,...m.toArray())}
 put(back,cover,BRUSHED)
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const screw=groupAt(back,sx*10,sy*17,.03)
  put(screw,polar([[1.38,.03],[1.35,.3],[1.12,.42],[0,.44]],0,0,48),STEEL)
  for(const turn of [.4,.4+pi/2])put(screw,new T.PlaneGeometry(1.25,.28),MAT.darkVoid,0,0,.45).rotation.z=turn
 }
 put(back,new T.CircleGeometry(12.8,64),engraving(),0,0,1.006).castShadow=false
}
/** Turn a sheet over if it looks toward the wrong side. */
function facingUp(g:T.BufferGeometry){
 if(g.attributes.normal.getZ(g.attributes.normal.count-1-120)<0){
  const index=g.index!
  for(let i=0;i<index.count;i+=3){const a=index.getX(i);index.setX(i,index.getX(i+1));index.setX(i+1,a)}
  g.computeVertexNormals()
 }
 return g
}
/** Engraving after Casio's photo of the back. */
const engraving=once(()=>{
 const map=mask(1536,26,c=>{
  const ring=(text:string,from:number,to:number,r:number,h:number,foot=false)=>{
   const step=(to-from)/text.length,w=abs(step)*pi/180*r*.74
   for(const [i,letter] of [...text].entries()){
    if(letter===' ')continue
    c.save();c.rotate((from+step*(i+.5))*pi/180+(foot?pi:0))
    const thin=letter==='I'||letter==='.'?.18:w,middle=foot?-r:r
    squareType(c,[[letter,-thin/2,thin/2]],[middle+h/2,middle-h/2],.16)
    c.restore()
   }
  }
  c.lineWidth=.08;c.beginPath();c.arc(0,0,9.5,0,tau);c.stroke()
  ring('CASIO',-19,13,11.1,1.12)
  ring('3529',21,45,11.1,1.12)
  ring('DW-6900U',56,97,11.1,1.12)
  ring('ST.STEEL BACK',103,154,11.1,1.12)
  ring('MADE IN THAILAND',161,226,11.1,1.12)
  ring('ED',230,239,11.1,1.12)
  ring('WATER RESIST 20BAR',246,334,11.1,1.12)
  ring('SHOCK ABSORBING STRUCTURE',245,96,8.3,.95,true)
  // The module number in its curved box.
  c.beginPath();c.arc(0,0,12.05,-71*pi/180,-43*pi/180);c.arc(0,0,10.15,-43*pi/180,-71*pi/180,true);c.closePath();c.stroke()
  c.save();c.translate(0,.6)
  c.lineWidth=.2;c.lineJoin='round';c.beginPath()
  for(const [x,y] of [[-5.2,-3],[5.2,-3],[6.3,-1.8],[6.3,1.7],[0,4.7],[-6.3,1.7],[-6.3,-1.8]])c.lineTo(x,y)
  c.closePath();c.stroke()
  c.beginPath();c.moveTo(-4,2.05);c.lineTo(4,2.05);c.lineTo(0,3.95);c.closePath();c.fill()
  squareType(c,line('SHOCK',[[-5.3,-3.4],[-3.1,-1.2],[-.9,1],[1.3,3.1],[3.4,5.4]]),[2.35,.55],[.38,.3])
  squareType(c,line('RESIST',[[-5,-3.2],[-2.9,-1.3],[-1,.8],[1.1,1.5],[1.8,3.5],[3.8,5.4]]),[.1,-1.7],[.38,.3])
  c.restore()
  // The slanted G with its arrow.
  c.lineWidth=.42;c.lineJoin='round';c.beginPath()
  c.moveTo(.75,-7.7);c.bezierCurveTo(.5,-9,-.9,-8,-1.5,-5.9);c.bezierCurveTo(-2,-3.9,-1.2,-2.9,-.3,-4.4);c.lineTo(.2,-5.4)
  c.moveTo(-.9,-5.3);c.lineTo(1.7,-5.9);c.stroke()
 })
 return sharedStd({color:0x6c6e70,alphaMap:map,transparent:true,roughness:.7,metalness:.3,envMapIntensity:.5})
})

/** The strap from the shoulders of the case: two waves with studs, then a smooth part. */
const WAVES:[number,number,number,number][]=[[2.6,11.2,8.6,7.6],[11.2,18.2,16.1,6.7]],FLAT=18.2
function relief(x:number,s:number){
 for(const [from,to,stud,out] of WAVES)if(s<to){
  const rise=smoothstep(s,from+.6,from+4),fall=1-sqrt(1-clamp((s-to+1.5)/1.5,0,1)**2*.999)
  return -1.7+2.1*rise-1.9*fall+dimple(hypot(abs(x)-out,s-stud),1.15,.4)
 }
 return -1.5+1.5*smoothstep(s,FLAT+.5,FLAT+3)
}
function halfWidth(s:number){
 if(s<2.2)return 8+4*smoothstep(s,1.9,2.2)
 const round=(to:number)=>1.3*(1-sqrt(1-clamp((s-to+1.6)/1.6,0,1)**2*.999))
 if(s<11.2)return 12.5-.25*(s-2.6)/8.6-round(11.2)
 if(s<18.2)return 11.6-.2*(s-11.2)/7-round(18.2)
 return lerp(10.4,9.3,smoothstep(s,18,42))
}
/** The holes are oblong, with soft corners. */
const square=()=>new T.ShapeGeometry(new T.Shape(rounded([[-2.1,-1.25,.5],[2.1,-1.25,.5],[2.1,1.25,.5],[-2.1,1.25,.5]]).map(p=>new T.Vector2(...p))))
/** A plain frame with rounded corners. The tongue lies in a notch of its far bar. */
function buckleFrame(inner:number){
 const s=new T.Shape(),far=5.2,bar=3.3,out=inner+2.5,r=2.6
 s.moveTo(-out,-5.4);s.lineTo(-out,far+bar-r);s.quadraticCurveTo(-out,far+bar,-out+r,far+bar)
 s.lineTo(out-r,far+bar);s.quadraticCurveTo(out,far+bar,out,far+bar-r);s.lineTo(out,-5.4)
 s.quadraticCurveTo(out,-6.2,out-.8,-6.2);s.lineTo(inner+.6,-6.2);s.quadraticCurveTo(inner,-6.2,inner,-5.4)
 s.lineTo(inner,far-1.4);s.quadraticCurveTo(inner,far,inner-1.4,far);s.lineTo(-inner+1.4,far);s.quadraticCurveTo(-inner,far,-inner,far-1.4)
 s.lineTo(-inner,-5.4);s.quadraticCurveTo(-inner,-6.2,-inner-.6,-6.2);s.lineTo(-out+.8,-6.2);s.quadraticCurveTo(-out,-6.2,-out,-5.4);s.closePath()
 return s
}
const buckleResin=once(()=>sharedStd({color:0x18191a,roughness:.42,envMapIntensity:.7}))

function dw6900(a:number,b:number){
 const root=new T.Group(),head=groupAt(root,0,UP,0)
 buildShell(head)
 buildControls(head)
 buildFace(head)
 put(root,polar([[19.3,2.4],[19.3,1.3],[18.9,1.02],[0,1.02]],0,0,96),blackResin())
 // Resin closes the shoulders toward the wrist.
 const floor=new T.Shape(plan().map(({p:[x,y]})=>new T.Vector2(x*.97,y*.97)))
 put(head,new T.ShapeGeometry(floor),blackResin(),0,0,3.8).rotation.y=pi
 buildBack(root)
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,23.4,4.6,1.75)),width:25,buckleWidth:18.6,thick:2.9,material:blackResin(),
  resin:{relief,half:halfWidth,steps:[2.05,3.2,5,8.6,7.5,9.7,11.2,12,15,16.1,17.2,18.2,19]},
  tail:33,holes:{pitch:6.6,before:8,after:3,shape:square},
  keepers:[{at:12.6,length:10.5,thick:1,slot:[11,1.9]}],
  buckle:{metal:buckleResin(),bow:()=>0,bar:3.3,depth:2.3,square:true,prong:3.2,frame:{shape:buckleFrame,reach:7}}
 }))
 return root
}

export const models:Models={
 'casio-dw-6900':(a,b)=>dw6900(a,b)
}
