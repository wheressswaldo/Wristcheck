import * as T from 'three'
import {coin,facets,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {blackResin,buildStrap} from '../../strap.ts'
import {SAYS,buildScreen} from '../../digital.ts'
import type {Sign} from '../../digital.ts'
import {mask} from '../../dial-print.ts'
import {squareType} from '../../square-type.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import {line} from '../../brands/gshock.ts'
import * as PRINT from '../../print/ga110-print.ts'
import type {Models} from '../../index.ts'

// G-Shock GA-110-1B (module 5146), 51.2 × 55 × 16.9 mm. Case, dial and strap are measured on Casio's 2000 px photos
// of the GA-110MF-1A and GA-110RL-1A, which come from the same molds (front at 21.1 px/mm, dial macro at 42.5 px/mm).
// Their camera looks up at the watch by some 8 degrees, so the places of deep parts are corrected for it.
// Colors are those of the 1B. Heights are read from the oblique photos.

const {PI:pi,abs,sin,cos,hypot,min,max,sqrt,ceil,round}=Math
const {lerp,clamp,smoothstep}=T.MathUtils

const CREST=16.9,GLASS=14.55,DIAL=11.1,LCD=10.35,BRIDGE=11.75
/** Radius of the bezel over the glass, in its windows and at its outer edge. */
const BLOCK=16.6,FLANGE=17.2,WINDOW=19.4,SLOT=18.95,BODY=23.65

const STEEL=metal('steel','polish'),BRUSHED=metal('steel','satin')
const matt=(color:number,roughness=.6,envMapIntensity=.5,metalness=0)=>sharedStd({color,roughness,envMapIntensity,metalness})
const BLACK=matt(0x0c0d0f,.55,.4),RING=matt(0x212328,.62,.55),FRAME=matt(0x1f2125,.6,.5),SLATE=matt(0x34465e,.5,.6,.15)
const GEAR=matt(0x0d0e10,.42,.6,.2),HAND=matt(0xdfe1e4,.36,.95,.35),PLATE_EDGE=matt(0x5a5d62,.45,.7,.4),SCREEN=matt(0x171b25,.35,.45),SEGMENT=matt(0x80868e,.55,.5)
const PAD=matt(0x2a2c30,.62,.6)

const arc=(r:number,from:number,to:number,n=ceil(abs(to-from)/3)+1,x=0,y=0):Pair[]=>
 Array.from({length:n+1},(_,i)=>{const a=lerp(from,to,i/n)*pi/180;return [x+r*sin(a),y+r*cos(a)]})
const vectors=(p:Pair[])=>p.map(([x,y])=>new T.Vector2(x,y))

/* ---------- Case and bezel ---------- */

// The bezel is one sheet of lines that run from the glass to the outer edge. Its walls lie between two close lines,
// so they stay sharp. A line has an inner end, a middle and an outer end, and says how much it belongs to each part.
interface Ray {inner:Pair;mid:Pair;outer:Pair;block:number;slot:number;panel:number;lug:number}
const at=(r:number,x:number):Pair=>[x,sqrt(r*r-x*x)]
const turn=(r:number,deg:number):Pair=>[r*sin(deg*pi/180),r*cos(deg*pi/180)]
const middle=([a,b]:Pair,[c,d]:Pair):Pair=>[(a+c)/2,(b+d)/2]
const ray=(inner:Pair,outer:Pair,block:number,slot:number,panel:number,lug:number,mid=middle(inner,outer)):Ray=>({inner,mid,outer,block,slot,panel,lug})
/** From 12 to 3 o'clock, with the number of steps to the next one. */
const KEYS:[Ray,number][]=[
 [ray(at(WINDOW,0),[0,27.5],1,0,1,1),12],
 [ray(at(WINDOW,6.3),[6.4,27.5],1,0,1,1),1],
 [ray(at(WINDOW,6.62),[6.72,27.5],1,0,1,1),1],
 [ray(at(BLOCK,6.8),[6.95,27.5],1,0,0,1),1],
 [ray(at(BLOCK,7.15),[7.35,27.5],1,0,0,1),12],
 [ray(at(BLOCK,10.6),[14.5,27.5],1,0,0,1),3],
 [ray(at(BLOCK,11.1),[14.95,26.4],1,0,0,1),8],
 [ray(at(BLOCK,11.9),[15.35,19.6],1,0,0,1),1],
 [ray(at(BLOCK,12.2),[15.45,18.3],1,0,0,1,[14.9,15.3]),1],
 [ray(turn(FLANGE,48.6),[15.95,17.5],0,0,0,.25,[15.4,15]),1],
 [ray(turn(FLANGE,49.6),turn(BODY,44),0,0,0,0,turn(20.6,47.5)),14],
 [ray(turn(FLANGE,69.4),turn(BODY,72.6),0,0,0,0),1],
 [ray(turn(FLANGE,70.4),turn(BODY,73.6),0,0,0,0),1],
 [ray(turn(SLOT,71.9),turn(BODY,74.4),0,1,0,0),1],
 [ray(turn(SLOT,73),turn(BODY,75.4),0,1,0,0),10],
 [ray([SLOT,0],[BODY,0],0,1,0,0),0]
]
/** Lines where the bezel turns sharply. Each stands twice, so its two sides are lit on their own. */
const SHARP=[2,3,7,8,9]
function rays(){
 const quarter:Ray[]=[],keys=KEYS.flatMap((key,i):[Ray,number][]=>SHARP.includes(i)?[[key[0],1],key]:[key])
 const mix=([a,b]:Pair,[c,d]:Pair,t:number):Pair=>[lerp(a,c,t),lerp(b,d,t)]
 keys.forEach(([p,n],i)=>{
  if(!n){quarter.push(p);return}
  const q=keys[i+1][0],r=hypot(...p.inner),s=hypot(...q.inner)
  for(let k=0;k<n;k++){
   const t=k/n,m=mix(p.inner,q.inner,t),f=lerp(r,s,t)/hypot(...m),o=mix(p.outer,q.outer,t)
   // The round body keeps its radius between two lines.
   const g=!p.lug&&!q.lug?BODY/hypot(...o):1
   const outer:Pair=[o[0]*g,o[1]*g],inner:Pair=[m[0]*f,m[1]*f]
   quarter.push({inner,outer,mid:p.mid===q.mid?p.mid:mix(p.mid,q.mid,t),block:lerp(p.block,q.block,t),slot:lerp(p.slot,q.slot,t),panel:lerp(p.panel,q.panel,t),lug:lerp(p.lug,q.lug,t)})
  }
 })
 const flip=(l:Ray[],x:number,y:number)=>l.map((r):Ray=>({...r,inner:[r.inner[0]*x,r.inner[1]*y],mid:[r.mid[0]*x,r.mid[1]*y],outer:[r.outer[0]*x,r.outer[1]*y]}))
 const back=[...quarter].reverse()
 return [...quarter,...flip(back,1,-1).slice(1),...flip(quarter,-1,-1).slice(1),...flip(back,-1,1).slice(1)]
}
/** A hollow with a stud in it, or the stud alone. */
const stud=(d:number,r:number,high:number)=>high*sqrt(max(0,1-(d/r)**2))

function height(x:number,y:number,{block,slot,panel,lug}:Ray){
 const r=hypot(x,y),ay=abs(y)
 // The blocks at 12 and 6 o'clock rise from the glass to a crest and fall away under the name.
 const inner=1-clamp((r-lerp(BLOCK,WINDOW,panel))/1.1,0,1)
 const top=CREST-.55*inner**2-.95*smoothstep(r,19.6,21.2)*clamp((r-19.6)/3.6,0,1.1)-1.9*clamp((r-22.6)/1.2,0,1)**2
 const shoulder=13.65-4.2*clamp((ay-23.2)/4.3,0,1)**1.35
 const high=lug>.5?lerp(top,min(top,shoulder),smoothstep(r,23.1,23.9)):top
 // The rest of the ring lies lower and carries the names of the buttons.
 const edge=1-clamp((r-FLANGE)/.9,0,1)
 let low=15.95-.5*edge**2-1.55*clamp((r-18.6)/3.4,0,1)**1.4-2*clamp((r-21.9)/1.75,0,1)**2
 low-=slot*(.75*(1-smoothstep(r,20.95,21.25)))
 return lerp(low,high,block)
}

function buildShell(root:T.Object3D){
 const all=rays(),nx=all.length-1
 const DECK=[0,.03,.07,.12,.18,.25,.32,.39,.46,.52,.58,.64,.7,.76,.82,.88,.94,1]
 type Row=['wall'|'deck'|'roll'|'side'|'under',number]
 const rows:Row[]=[['wall',0],...DECK.map((t):Row=>['deck',t]),...[.25,.5,.75,1].map((t):Row=>['roll',t]),['side',.5],['side',1],['under',.35],['under',.7],['under',1]]
 const g=grid(nx,rows.length-1,(u,v):Point=>{
  const q=all[round(u*nx)],[kind,t]=rows[round(v*(rows.length-1))],{inner,mid,outer,lug}=q
  const [ox,oy]=outer,far=hypot(ox-mid[0],oy-mid[1])||1,rim=lug>.5?.45:.7
  const edge:Pair=[ox-(ox-mid[0])/far*rim,oy-(oy-mid[1])/far*rim]
  const place=(t:number):Pair=>t<.5?[lerp(inner[0],mid[0],t*2),lerp(inner[1],mid[1],t*2)]:[lerp(mid[0],edge[0],t*2-1),lerp(mid[1],edge[1],t*2-1)]
  if(kind==='wall')return [...inner,GLASS-.6]
  if(kind==='deck'){const p=place(t);return [...p,height(...p,q)-(t?0:.18)]}
  const top=height(...edge,q),foot=lerp(3,4.2,lug)
  if(kind==='roll'){const a=t*pi/2;return [lerp(edge[0],ox,sin(a)),lerp(edge[1],oy,sin(a)),top-rim*(1-cos(a))]}
  if(kind==='side')return [ox,oy,lerp(top-rim,foot,t)]
  const s=lerp(1,lug>.5?.9:.86,t)
  return [ox*s,oy*s,lerp(foot,lerp(1.5,3.6,lug),max(0,t-.3)/.7)]
 })
 const {normal,uv,position}=g.attributes
 for(let j=0;j<rows.length;j++){
  const a=j*(nx+1),b=a+nx,n=new T.Vector3(normal.getX(a)+normal.getX(b),normal.getY(a)+normal.getY(b),normal.getZ(a)+normal.getZ(b)).normalize()
  normal.setXYZ(a,n.x,n.y,n.z);normal.setXYZ(b,n.x,n.y,n.z)
 }
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/8+position.getZ(i)*.09,position.getY(i)/8+position.getZ(i)*.09)
 put(root,g,blackResin())
 const [grey,pressed]=letters()
 paint(root,grey,g,nx+1,[4,18],(x,y)=>abs(y)>abs(x)*1.05)
 paint(root,pressed,g,nx+1,[2,18],(x,y)=>abs(y)<abs(x)*1.25&&abs(y)>4.6)
 // Five studs stand in each side slot.
 const dome=new T.SphereGeometry(.42,20,8,0,tau,0,pi/2).rotateX(pi/2)
 for(const sx of [-1,1])for(let i=-2;i<=2;i++){
  const [y,x]=turn(20.05,i*6.6),z=height(x,y,KEYS.at(-1)![0])
  put(root,dome,blackResin(),sx*x,y,z-.08)
 }
 // The case shows round the glass, in the windows of the bezel.
 put(root,polar([[17.6,GLASS-1.2],[17.6,GLASS-.75],[18.12,GLASS-.3],[18.12,GLASS+.05],[18.3,GLASS+.1],[18.36,GLASS-.02],[18.42,GLASS+.12],[19,GLASS+.12],[19.2,GLASS-.02],[19.3,GLASS-.35],[19.9,GLASS-.45]],0,0,160),BLACK)
 // Resin closes the case and the shoulders toward the wrist.
 put(root,polar([[20.8,3.2],[20.8,1.6],[20.3,1.2],[0,1.2]],0,0,96),blackResin())
 put(root,new T.ShapeGeometry(new T.Shape(all.slice(1).map(({outer:[x,y]})=>new T.Vector2(x*.93,y*.93)))),blackResin(),0,0,3.9).rotation.y=pi
}
/** Print lies on the mesh of the bezel itself. */
const SPAN=48
function paint(parent:T.Object3D,material:T.Material,{attributes:{position,normal}}:T.BufferGeometry,wide:number,[first,last]:Pair,keep:(x:number,y:number)=>boolean){
 const p:number[]=[],q:number[]=[],uv:number[]=[],index:number[]=[]
 for(let j=first;j<=last;j++)for(let i=0;i<wide;i++){
  const k=j*wide+i,x=position.getX(k),y=position.getY(k),b=(j-first)*wide+i
  p.push(x+normal.getX(k)*.03,y+normal.getY(k)*.03,position.getZ(k)+normal.getZ(k)*.03);q.push(normal.getX(k),normal.getY(k),normal.getZ(k));uv.push(.5+x/SPAN,.5+y/SPAN)
  if(j>first&&i&&keep(x,y))index.push(b-wide-1,b-wide,b,b-wide-1,b,b-1)
 }
 const s=new T.BufferGeometry()
 s.setAttribute('position',new T.Float32BufferAttribute(p,3));s.setAttribute('normal',new T.Float32BufferAttribute(q,3));s.setAttribute('uv',new T.Float32BufferAttribute(uv,2));s.setIndex(index)
 put(parent,s,material).castShadow=false
}
const ink=(c:CanvasRenderingContext2D,color:string,...paths:string[])=>{c.fillStyle=color;for(const p of paths)c.fill(new Path2D(p),'evenodd')}
const letters=once(()=>([[0x666a71,[PRINT.GSHOCK,PRINT.PROTECTION]],[0x08090a,[PRINT.ADJUST,PRINT.REVERSE,PRINT.MODE,PRINT.FORWARD]]] as [number,string[]][]).map(([color,paths])=>{
 const map=mask(2048,SPAN,c=>{
  for(const path of paths){
   c.save()
   // REVERSE ends before the side slot.
   if(path===PRINT.REVERSE)c.rotate(-3.4*pi/180)
   ink(c,'#fff',path)
   if(path!==PRINT.GSHOCK&&path!==PRINT.PROTECTION){c.strokeStyle='#fff';c.lineWidth=.1;c.stroke(new Path2D(path))}
   c.restore()
  }
 })
 return sharedStd({color,alphaMap:map,bumpMap:map,bumpScale:-1.6,transparent:true,roughness:.6,envMapIntensity:.2})
}))

/** A closed outline drawn out from the case. `bend` moves its points. */
function block(parent:T.Object3D,points:Pair[],holes:Pair[][],depth:number,bevel:number,material:T.Material,bend:(p:T.Vector3)=>void){
 const s=new T.Shape(vectors(points))
 for(const h of holes)s.holes.push(new T.Path(vectors(h)))
 const g=new T.ExtrudeGeometry(s,{depth:depth-2*bevel,bevelSize:bevel,bevelThickness:bevel,bevelOffset:-bevel,bevelSegments:4,steps:1}).translate(0,0,bevel)
 const {position,uv}=g.attributes,p=new T.Vector3()
 for(let i=0;i<position.count;i++){p.fromBufferAttribute(position,i);bend(p);position.setXYZ(i,p.x,p.y,p.z)}
 for(let i=0;i<uv.count;i++)uv.setXY(i,(position.getX(i)+position.getZ(i)*.4)/8,(position.getY(i)+position.getZ(i)*.4)/8)
 g.computeVertexNormals()
 return put(parent,g,material)
}
/** Rows of small pyramids on the face of a button. */
const pyramids=once(()=>{
 const p:number[]=[],w=1.12
 for(let i=-4;i<4;i++)for(let j=0;j<6;j++){
  const x=(i+.5)*w,y=4.05+(j+.5)*w,h=w/2,c:Point[]=[[x-h,y-h,0],[x+h,y-h,0],[x+h,y+h,0],[x-h,y+h,0]],cut=abs(i+.5)>3&&j>4
  if(!cut)c.forEach((a,k)=>p.push(...a,...c[(k+1)%4],x,y,.5))
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals()
 return g
})

function buildControls(root:T.Object3D){
 const buttons=groupAt(root)
 buttons.name='buttons'
 const out=(sx:number,deg:number)=>{
  const g=groupAt(root)
  // X runs along the edge of the case, Y up from the wrist and Z away from the middle.
  g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(-cos(deg*pi/180),sx*sin(deg*pi/180),0),new T.Vector3(0,0,1),new T.Vector3(sx*sin(deg*pi/180),cos(deg*pi/180),0)))
  return g
 }
 for(const sx of [-1,1]){
  for(const deg of [62.5,117.5]){
   // A resin hood stands over each button and holds its ends.
   const g=out(sx,deg)
   block(g,[[-6,3.6],[-6,9.6],[-4.5,13.6],[4.5,13.6],[6,9.6],[6,3.6],[4.75,3.6],[4.75,9.5],[3.95,10.95],[-3.95,10.95],[-4.75,9.5],[-4.75,3.6]],[],6.1,.32,blackResin(),p=>{
    p.z=19.35+p.z-.014*p.x*p.x
    p.y-=max(0,p.y-7)/6.6*.42*max(0,p.z-20.8)
   })
   const button=groupAt(buttons)
   button.quaternion.copy(g.quaternion)
   put(button,pyramids(),PAD,0,0,24.05)
   block(button,[[-4.65,3.9],[-4.65,9.4],[-3.9,10.8],[3.9,10.8],[4.65,9.4],[4.65,3.9]],[],4.2,.15,PAD,p=>{p.z+=19.92})
  }
  // The guards at 3 and 9 o'clock carry a screw.
  const g=out(sx,90)
  const hole=arc(1.35,360,0,24,0,7.6).slice(1)
  block(g,[[-3.75,3.4],[-3.75,11.6],[-3.1,12.9],[3.1,12.9],[3.75,11.6],[3.75,3.4]],[hole],4.9,.35,blackResin(),p=>{
   p.z+=20.7
   p.y-=max(0,p.y-8)/4.9*.42*max(0,p.z-21.8)
   p.x*=1+.05*(25.6-p.z)
  })
  put(g,new T.CircleGeometry(1.5,32),BLACK,0,7.6,23.6)
  screw(g,1.05,0,7.6,23.6)
  // The screws of the strap sit in round bosses on the shoulders.
  for(const sy of [-1,1]){
   const boss=out(sx,90-sy*12)
   boss.position.set(sx*14.2,sy*21.6,7.4)
   put(boss,polar([[2.72,-1.5],[2.72,1.75],[2.62,2.05],[2.4,2.2],[1.75,2.2],[1.68,2.1],[1.62,1.4],[0,1.4]],0,0,64),blackResin())
   for(let i=0;i<4;i++){const a=(i+.5)*pi/2;put(boss,new T.PlaneGeometry(.5,.55),BLACK,2.0*sin(a),2.0*cos(a),2.215).rotation.z=-a}
   screw(boss,1.38,0,0,1.42)
  }
 }
}
function screw(parent:T.Object3D,r:number,x:number,y:number,z:number){
 const g=groupAt(parent,x,y,z,.4)
 put(g,polar([[r,0],[r*.98,.22],[r*.8,.34],[0,.36]],0,0,40),STEEL)
 for(const a of [0,pi/2])put(g,new T.PlaneGeometry(r*1.15,r*.3),MAT.darkVoid,0,0,.37).rotation.z=a
}

/* ---------- Dial ---------- */

/** A flat piece with a texture that covers `span` mm round the pinion. */
function sheet(parent:T.Object3D,outer:Pair[],holes:Pair[][],material:T.Material,z:number,span:number){
 const s=new T.Shape(vectors(outer))
 for(const h of holes)s.holes.push(new T.Path(vectors(h)))
 const g=new T.ShapeGeometry(s),{uv,position}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/span,.5+position.getY(i)/span)
 return put(parent,g,material,0,0,z)
}
/** The cut edge of a window, seen from inside. */
function wall(parent:T.Object3D,points:Pair[],from:number,to:number,material:T.Material){
 const ccw=points.reduce((s,[x,y],i)=>{const [u,v]=points[(i+1)%points.length];return s+x*v-u*y},0)>0,p=ccw?points:[...points].reverse()
 put(parent,grid(p.length,1,(u,v)=>[...p[round(u*p.length)%p.length],lerp(from,to,v)]),material)
}
const plate=once(()=>sharedStd({roughness:.42,metalness:.45,envMapIntensity:.85,map:dialCanvas(2048,17,c=>{
 const random=seeded(110)
 c.fillStyle='#595c62';c.fillRect(-17,-17,34,34)
 // Fine grain runs round the dial.
 for(let i=0;i<260;i++){c.strokeStyle=random()>.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.07)';c.lineWidth=.03;c.beginPath();c.arc(0,0,9+random()*6,0,tau);c.stroke()}
 // The ring under the minute strokes is light silver.
 c.strokeStyle='#8d9197';c.lineWidth=1.3;c.beginPath();c.arc(0,0,12.95,0,tau);c.stroke()
 c.fillStyle='#e6e8ea'
 for(let m=0;m<60;m++)if(m%5){c.save();c.rotate(m*tau/60);c.fillRect(-.1,-13.45,.2,.86);c.restore()}
 c.fillRect(-.36,12.75,.72,.45)
 ink(c,'#f0f1f2',PRINT.THOUSAND)
})}))
const TOP:Pair[]=[...arc(12.1,-38,33.5),[6.35,9.35],[5.9,8.75],[5.85,8.35],[6.15,7.75],[8.75,5.4],[9.05,5.35],[9.65,5.5],[9.95,5.4],[10.35,4.8],...arc(11.35,66,76),[11.05,1.5],[3,1.5],[-3,1.5],[-6.6,6.6]]
const FOOT:Pair[]=[[-2.5,-2.5],[3,-1.5],[11.05,-1.5],[11.05,-5.35],...arc(12.3,116,218)]

function buildDial(root:T.Object3D){
 // The print ring lies right under the glass, the ring of the markers slopes down from it.
 put(root,polar([[16.05,12.95],[17.62,13.45],[17.62,GLASS-.5]],0,0,160),BLACK)
 const print=polar([[16.05,12.965],[17.6,13.46]],0,0,160),{uv,position}=print.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/36,.5+position.getY(i)/36)
 put(root,print,ringPrint()).castShadow=false
 const steps:Pair[]=[[13.55,DIAL],[13.55,11.62]]
 for(let i=0;i<5;i++){const r=13.62+i*.49,z=11.72+i*.235;steps.push([r,z],[r+.36,z+.04],[r+.44,z+.17])}
 steps.push([16.08,12.95])
 put(root,polar(steps,0,0,200),RING)
 const pip=new T.SphereGeometry(.23,16,8,0,tau,0,pi/2).rotateX(pi/2)
 for(let h=0;h<12;h++)for(const [i,d] of [10.5,16.5,22.5].entries()){
  const r=[14.35,15,15.6][i]
  put(root,pip,RING,...turn(r,h*30+d),11.83+(r-13.62)*.48)
 }
 for(let h=0;h<12;h++)marker(groupAt(root,0,0,0,-h*pi/6),h%3===0)
 sheet(root,arc(13.7,0,360,120).slice(1),[TOP,FOOT],plate(),DIAL,34)
 for(const w of [TOP,FOOT])wall(root,w,DIAL,LCD,PLATE_EDGE)
 buildLcd(root)
 buildEye(root)
 buildBridge(root)
}
const ringPrint=once(()=>sharedStd({color:0x9a9da2,alphaMap:mask(2048,36,c=>ink(c,'#fff',PRINT.TOP_SEC,PRINT.BOT_SHOCK,PRINT.LEFT_SPLIT,PRINT.RIGHT_START)),transparent:true,roughness:.6,envMapIntensity:.5}))

/** A block that slopes toward the middle, with bevelled flanks. Those at 12, 3, 6 and 9 o'clock have a dark window. */
function marker(g:T.Object3D,wide:boolean){
 const [a,b,ri]=wide?[1.66,2.1,13.4]:[.66,1.06,12.45],ro=16.15,front=ri+(wide?.45:.85)
 const top=(r:number)=>13.3-(16.15-r)*.33,low=DIAL
 const half=(r:number)=>lerp(a,b,(r-ri)/(ro-ri)),edge=.16
 const P=(sx:number,r:number,cut:number,z:number):Point=>[sx*(half(r)-cut),r,z]
 const quad=(p:Point,q:Point,r:Point,s:Point)=>[p,q,r,s]
 const deck=(r0:number,r1:number,w0:number,w1:number)=>quad([-w0,r0,top(r0)],[w0,r0,top(r0)],[w1,r1,top(r1)],[-w1,r1,top(r1)])
 const faces:Point[][]=[],tops:Point[][]=[]
 const wi=half(front)-edge,wo=half(ro)-edge
 if(wide){
  const h0=14.6,h1=15.75,x0=.72,x1=1.08,m0=half(h0)-edge,m1=half(h1)-edge
  tops.push(deck(front,h0,wi,m0),deck(h1,ro,m1,wo))
  for(const s of [-1,1]){
   const q=quad([s*x0,h0,top(h0)],[s*m0,h0,top(h0)],[s*m1,h1,top(h1)],[s*x1,h1,top(h1)])
   tops.push(s>0?q:q.reverse())
   // Walls of the window.
   const w=quad([s*x0,h0,top(h0)],[s*x1,h1,top(h1)],[s*(x1-.12),h1-.1,top(h1)-.3],[s*(x0-.1),h0+.12,top(h0)-.3])
   faces.push(s>0?w:w.reverse())
  }
  faces.push(quad([-x0,h0,top(h0)],[x0,h0,top(h0)],[x0-.1,h0+.12,top(h0)-.3],[-x0+.1,h0+.12,top(h0)-.3]))
  faces.push(quad([x1,h1,top(h1)],[-x1,h1,top(h1)],[-x1+.12,h1-.1,top(h1)-.3],[x1-.12,h1-.1,top(h1)-.3]))
  facets(g,[quad([-x0+.1,h0+.12,top(h0)-.3],[x0-.1,h0+.12,top(h0)-.3],[x1-.12,h1-.1,top(h1)-.3],[-x1+.12,h1-.1,top(h1)-.3])],BLACK)
 }else tops.push(deck(front,ro,wi,wo))
 faces.push(quad([-a+.1,ri,low+.45],[a-.1,ri,low+.45],[wi,front,top(front)],[-wi,front,top(front)]),quad([-a,ri-.08,low],[a,ri-.08,low],[a-.1,ri,low+.45],[-a+.1,ri,low+.45]))
 for(const s of [-1,1]){
  const list=[quad(P(s,front,edge,top(front)),P(s,front,0,top(front)-.2),P(s,ro,0,top(ro)-.2),P(s,ro,edge,top(ro))),quad(P(s,front,0,top(front)-.2),[s*a,ri,low],P(s,ro,0,low),P(s,ro,0,top(ro)-.2)),quad([s*(a-.1),ri,low+.45],[s*a,ri,low],P(s,front,0,top(front)-.2),P(s,front,edge,top(front)))]
  faces.push(...list.map(f=>s>0?f:f.reverse()))
 }
 facets(g,faces,STEEL)
 // The flat tops are satin silver and catch the light like the hands.
 facets(g,tops,HAND)
}

/* Letters of five by five blocks. */
const DOTS:Record<string,string>={
 A:'0111010001111111000110001',D:'1111010001100011000111110',E:'1111110000111101000011111',F:'1111110000111101000010000',H:'1000110001111111000110001',I:'0111000100001000010001110',
 M:'1000111011101011000110001',N:'1000111001101011001110001',O:'0111010001100011000101110',R:'1111010001111101001010001',S:'0111110000011100000111110',T:'1111100100001000010000100',U:'1000110001100011000101110',W:'1000110001101011101110001'
}
const DOT={w:1.92,h:2.25,gap:.07}
const cell=()=>{
 const names=[...'abcdefghijklmnopqrstuvwxy'],x=(DOT.w+DOT.gap)/5,y=(DOT.h+DOT.gap)/5
 const shapes=names.map((n,i):[string,Pair[]]=>{const u=i%5*x,v=DOT.h-Math.floor(i/5)*y;return [n,[[u,v],[u,v-y+DOT.gap],[u+x-DOT.gap,v-y+DOT.gap],[u+x-DOT.gap,v]]]})
 return {shapes,lit:Object.fromEntries([[' ',''],['8',names.join('')],...Object.entries(DOTS).map(([k,v])=>[k,[...v].flatMap((b,i)=>b==='1'?names[i]:[]).join('')])])}
}
const DAYS=['SUN','MON','TUE','WED','THU','FRI','SAT']
const always=()=>true
const bar=(r0:number,r1:number,a:number,b:number):Pair[]=>[...arc(r1,a,b),...arc(r0,b,a)]
const SIGNS:Sign[]=[
 {name:'bar',areas:[[0,.9],...Array.from({length:8},(_,i)=>[i+1,.44]),].map(([i]:number[])=>{const m=i?-23.6+(i-1)*6.45:-30;return bar(10.72,11.72,m-(i?2.2:5.8),m+(i?2.2:2.6))}).concat([[...arc(11.72,24.9,26),...arc(10.95,32.3,32.4,1),...arc(10.72,29,24.9)]]),on:always},
 {name:'arc',areas:[bar(5.96,6.4,-22,-12.5),bar(5.96,6.4,-10,14),bar(5.96,6.4,16.5,31)],on:always},
 {name:'point',dots:[[.55,-10.57,.3]],on:always}
]
function buildLcd(root:T.Object3D){
 put(root,new T.CircleGeometry(12.9,96),SCREEN,0,0,LCD)
 buildScreen(root,LCD+.02,[
  {name:'weekday',at:[-3.42,6.72],width:DOT.w,height:DOT.h,stroke:.03,slant:.05,places:[2.22,4.42],cell:cell(),text:({day})=>DAYS[day.getDay()]},
  {name:'date',at:[-4.6,-10.92],width:2.02,height:3.3,stroke:.52,gap:.07,lens:true,slant:.06,places:[2.45,5.85,8.22],text:({day})=>String(day.getMonth()+1).padStart(2)+String(day.getDate()).padStart(2,' ')},
  {name:'seconds',at:[7.05,-6.87],width:1.32,height:2.4,stroke:.36,gap:.05,lens:true,slant:.06,places:[1.55],text:SAYS.seconds}
 ],SIGNS,SEGMENT)
 put(root,new T.PlaneGeometry(26,26),lcdPrint(),0,0,LCD+.03).castShadow=false
}
const lcdPrint=once(()=>sharedStd({color:0xa9adb2,alphaMap:mask(2048,26,c=>{
 // The screen lies deep under the glass.
 c.translate(0,.5)
 ink(c,'#fff',PRINT.ALIGHT,PRINT.SNZ)
 for(const [text,x,y,a,w] of [['100',-4.72,9.05,-26,.66],['500',-.45,10.15,0,.68]] as [string,number,number,number,number][]){
  c.save();c.translate(x,-y);c.rotate(a*pi/180)
  squareType(c,line(text,[[text[0]==='1'?-w/3-.34:-w,-w/3-.04],[-w/3+.04,w/3-.04],[w/3+.04,w]]),[.3,-.3],[.15,.13])
  c.restore()
 }
 for(const x of [.52,1.56,2.58,3.54]){const y=9.67+.55-[0,.11,.32,.66][[.52,1.56,2.58,3.54].indexOf(x)];for(const s of [-1,1]){c.beginPath();c.arc(s*x-.02,-y,.085,0,tau);c.fill()}}
 // The other two signals stand below the first.
 for(const [text,x,y,w] of [['ALM',5.95,5.85,1.0],['SIG',6.85,4.95,.85]] as [string,number,number,number][]){
  c.save();c.translate(x,-y);c.rotate(-48*pi/180)
  squareType(c,text==='ALM'?line(text,[[-w,-.38],[-.24,.2],[.34,w]]):line(text,[[-w,-.22],[-.06,.14],[.3,w]]),[.4,-.4],[.24,.2])
  c.restore()
 }
}),transparent:true,roughness:.6,envMapIntensity:.5}))

/** The small dial of the speed indicator. */
const EYE:Pair=[-7.5,0]
const eyeFace=once(()=>sharedStd({roughness:.34,metalness:.55,envMapIntensity:1,map:dialCanvas(1024,5,c=>{
 c.fillStyle='#aeb2b8';c.fillRect(-5,-5,10,10)
 for(let r=2.2;r<4.95;r+=.12){c.strokeStyle='#777b81';c.lineWidth=.045;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 c.fillStyle='#34404f';c.beginPath();c.arc(0,0,2.12,0,tau);c.fill()
 c.fillStyle='#fff'
 for(let i=0;i<=30;i++){const bold=i%5===0;c.save();c.rotate((180+i*6)*pi/180);c.fillRect(bold?-.12:-.055,-4.72,bold?.24:.11,.66);c.restore()}
 for(const d of [0,60,180,240]){c.save();c.rotate(d*pi/180);c.fillRect(-.1,-3.6,.2,1.05);c.restore()}
 c.fillStyle='#34404f';c.fillRect(1.3,-.56,3.6,1.12)
 c.fillStyle='#fff';c.strokeStyle='#fff'
 const say=(text:string,x:number,y:number,edges:Pair[])=>{c.save();c.translate(x,y);squareType(c,line(text,edges),[.42,-.42],[.17,.15]);c.restore()}
 const two:Pair[]=[[-.68,-.08],[.08,.68]]
 say('70',-1.75,-2.75,two);say('90',1.75,-2.75,two);say('50',-3.1,0,two);say('30',-1.75,2.75,two);say('10',1.75,2.75,[[-.34,-.14],[.08,.68]])
 say('OVER',2.92,0,[[-1.3,-.7],[-.6,.04],[.14,.66],[.78,1.4]])
})}))
function buildEye(root:T.Object3D){
 const g=groupAt(root,...EYE)
 put(g,new T.CircleGeometry(5,96),eyeFace(),0,0,DIAL+.08)
 // A slate rim with rivets follows its left side.
 slab(g,[...arc(6.25,-186,6),...arc(4.95,6,-186)],SLATE,DIAL+.03,.22,.03)
 for(const d of [-25,-47.5,-69.5,-110.5,-132.5,-155]){
  const [x,y]=turn(5.6,d)
  coin(g,FRAME,.36,DIAL+.3,.03,x,y);coin(g,STEEL,.15,DIAL+.31,.05,x,y)
 }
 const hand=groupAt(g,0,0,DIAL+.5,-122*pi/180)
 // Opposite the arrow, two spokes hold a piece of a gear.
 const teeth:Pair[]=[]
 for(let i=0;i<8;i++){const a=180-40+i*80/7-3;if(i<8)teeth.push(...arc(3.32,a,a+5.2,2),...(i<7?arc(3,a+6.4,a+10.4,2):[]))}
 slab(hand,[...teeth,...arc(2.5,221,139)],HAND,0,.12,.02)
 for(const s of [-1,1])slab(hand,([[-.2,-.8],[.2,-.8],[.2,-3.05],[-.2,-3.05]] as Pair[]).map(([x,y]):Pair=>{const a=s*39*pi/180;return [x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)]}),HAND,0,.12,.02)
 slab(hand,mirror([[.16,-.2],[.24,2.6],[.72,2.6],[0,4.25]]).filter((_,i)=>i!==4),HAND,0,.14,.02)
 coin(hand,GEAR,1.02,-.02,.24)
 for(const a of [0,120,240])coin(hand,STEEL,.12,.2,.05,...turn(.6,a))
 coin(hand,STEEL,.2,.2,.12)
}

function buildBridge(root:T.Object3D){
 // A black collar with three arms lies over the dial.
 const thick=BRIDGE-DIAL-.12,low=DIAL+.1
 slab(root,[...arc(5.5,-58,238,100),...arc(4,238,-58,90)],FRAME,low,thick-.15,.05)
 put(root,polar([[3.95,BRIDGE-.35],[4.05,BRIDGE+.02],[4.2,BRIDGE+.02],[4.28,BRIDGE-.05]].reverse() as Pair[],0,0,96),SLATE)
 put(root,new T.CircleGeometry(4.1,96),SLATE,0,0,BRIDGE-.32)
 put(root,new T.RingGeometry(4.6,5.9,128),ticks(),0,0,BRIDGE+.012).castShadow=false
 for(const deg of [45,135]){
  const arm=groupAt(root,0,0,0,deg*pi/180)
  slab(arm,mirror([[1.35,5.2],[1.55,7.3],[1.55,9.2],[1.55,12.6],[1.95,13.6]]),FRAME,low,thick-.1,.12)
  // The strip lies in a shallow frame and has a step in its middle.
  slab(arm,mirror([[.78,8.9],[.78,12.7],[.55,13]]),FRAME,BRIDGE-.05,.06,.06)
  slab(arm,mirror([[.66,5],[.66,8.75],[.38,9.05],[.38,12.45]]),SLATE,BRIDGE+.0,.1,.02)
 }
 slab(root,[[4.9,-2.9],[13.7,-2.9],[13.7,2.9],[4.9,2.9]],FRAME,low,thick-.25,.1)
 slab(root,[[4.1,-2.7],[13.5,-2.7],[13.5,2.7],[4.1,2.7]],SLATE,BRIDGE-.3,.22,.05)
 const r=.45,panel:Pair[]=[]
 for(const [x,y,d] of [[12.6,1.72,0],[12.6,-1.72,90],[5.2,-1.72,180],[5.2,1.72,270]])panel.push(...arc(r,d,d+90,6,x-(x>9?r:-r),y-(y>0?r:-r)))
 slab(root,panel,FRAME,BRIDGE-.08,.2,.08)
 put(root,new T.PlaneGeometry(26,26),name(),0,0,BRIDGE+.215).castShadow=false
}
const name=once(()=>sharedStd({color:0xf1f2f4,alphaMap:mask(2048,26,c=>ink(c,'#fff',PRINT.CASIO)),transparent:true,roughness:.5,envMapIntensity:.7}))
const ticks=once(()=>sharedStd({color:0x7f90a6,transparent:true,roughness:.5,envMapIntensity:.7,alphaMap:mask(1024,11.8,c=>{
 c.fillStyle='#fff'
 for(let i=0;i<72;i++){
  const d=i*5,a=d>180?d-360:d
  if(abs(a)<=30||abs(a)>=150||a>=125){const long=i%6===0;c.save();c.rotate(d*pi/180);c.fillRect(long?-.075:-.05,-5.72,long?.15:.1,long?.86:.62);c.restore()}
 }
})}))

/* ---------- Hands ---------- */

/** The teeth of a gear between two directions. */
function gear(root:number,tip:number,from:number,to:number,count:number):Pair[]{
 const out:Pair[]=[],step=(to-from)/count
 for(let i=0;i<count;i++)for(const [r,t] of [[root,0],[root,.42],[tip,.52],[tip,.9]])out.push(...arc(r,from+(i+t)*step,from+(i+t)*step,1).slice(1))
 return out
}
const circle=(y:number,r:number,x=0)=>arc(r,360,0,28,x,y).slice(1)
function buildHands(root:T.Object3D){
 // The hour hand is a wheel with six openings, and the minute hand a disc that carries a quarter of a wheel.
 const hour=handAt(root,'hour',12.0,55.7*pi/180)
 const spokes=Array.from({length:6},(_,i)=>[...arc(2.78,i*60+38,i*60+80),...arc(1.75,i*60+80,i*60+38)])
 put(hour,shapeWithHoles(gear(3.12,3.5,0,360,24),spokes,.14,.02),GEAR)
 put(hour,shapeWithHoles(mirror([[1.32,3.1],[.62,7.35],[.2,7.95],[.16,8.55]]),[circle(4,.66),circle(5.62,.5),circle(6.9,.34)],.16,.02),HAND,0,0,.03)
 const minute=handAt(root,'minute',12.5,-51.4*pi/180)
 const peg=mirror([[1.28,1.65],[.8,6.4],[.62,10.55],[.17,11.2],[.15,11.8]])
 put(minute,shapeWithHoles(peg,[circle(3.12,.54),circle(4.62,.46),circle(5.98,.39),[[-.42,6.85],[-.22,10.5],[.22,10.5],[.42,6.85]]],.16,.02),HAND)
 const dots=Array.from({length:6},(_,i)=>{const [x,y]=turn(1.48,i*60+20);return circle(y,.2,x)})
 put(minute,shapeWithHoles(arc(2.05,0,360,72).slice(1),dots,.2,.02),GEAR,0,0,.02)
 put(minute,shapeWithHoles([...gear(3.12,3.5,121,239,8),...arc(1.95,239,121)],[[...arc(2.72,132,228),...arc(2.2,228,132)]],.14,.02),GEAR,0,0,.03)
 put(minute,polar([[1.2,.2],[1.18,.4],[1.08,.48],[.86,.48],[.82,.34]],0,0,64),STEEL)
 put(minute,polar([[.82,.34],[.4,.4],[.37,.36],[.35,.46],[0,.47]],0,0,56),BRUSHED)
 for(let i=0;i<6;i++)put(minute,new T.RingGeometry(.18,.3,24),HAND,...turn(1.48,i*60+20),.23)
 put(root,new T.CylinderGeometry(.6,.6,1.4,32).rotateX(pi/2),GEAR,0,0,11.95)
}

/* ---------- Back ---------- */

const backEngraving=once(()=>{
 const map=mask(1536,30,c=>{
  const ring=(text:string,from:number,to:number,r:number,h:number,foot=false)=>{
   const step=(to-from)/text.length,w=abs(step)*pi/180*r*.74
   for(const [i,letter] of [...text].entries()){
    if(letter===' ')continue
    c.save();c.rotate((from+step*(i+.5))*pi/180+(foot?pi:0))
    const middle=foot?-r:r
    if(letter==="'"){c.fillRect(-.09,-(middle+h*.48),.18,h*.36);c.restore();continue}
    const thin=letter==='I'||letter==='.'?.2:letter==='1'?w*.5:w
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
 // Resin seats carry the four lobes.
 for(const x of [-11.4,11.4])for(const y of [-18.2,18.2])put(root,new T.CylinderGeometry(2.3,2.3,2.7,32).rotateX(pi/2),blackResin(),x,y,2.65)
 // A round plate with four lobes for its screws, cut flat toward the strap.
 const at:Pair=[11.4,18.2],points:Pair[]=Array.from({length:240},(_,i)=>{
  const a=i*tau/240,s=sin(a),c=cos(a),along=at[0]*abs(s)+at[1]*abs(c),off=hypot(...at)**2-along**2,lobe=off<7.3?along+sqrt(7.3-off):0
  const r=min(Math.log(Math.exp(19.9*4)+Math.exp(max(lobe,1)*4))/4,20.3/max(abs(c),.01))
  return [s*r,c*r]
 })
 put(root,new T.ExtrudeGeometry(new T.Shape(vectors(points)),{depth:.45,bevelSize:.15,bevelThickness:.15,bevelOffset:-.15,bevelSegments:3}),BRUSHED,0,0,.85)
 const back=groupAt(root,0,0,1)
 back.rotation.y=pi
 put(back,polar([[18.7,.28],[18.4,.34],[18,.6],[17.5,.86],[16.8,.98],[16,1],[0,1]],0,0,128),BRUSHED)
 for(const sx of [-1,1])for(const sy of [-1,1])screw(back,1.4,sx*at[0],sy*at[1],.28)
 put(back,new T.CircleGeometry(14.5,64),backEngraving(),0,0,1.006).castShadow=false
}

/* ---------- Strap ---------- */

/** Two waves with a row of studs before each, then the flat part. S counts from the bar in the case. */
const WAVES:[number,number][]=[[4.3,11],[12.6,19.6]],FLAT=20.6
function relief(x:number,s:number){
 const pip=(at:number)=>[2.3,6.9,11.5].reduce((sum,dx)=>sum+stud(hypot(abs(x)-dx,s-at),.42,.32),0)
 let h=-.9+pip(3.45)+pip(11.85)
 for(const [from,to] of WAVES){
  const rise=smoothstep(s,from-.5,from+1.3),fall=1-sqrt(1-clamp((s-to+1.3)/1.5,0,1)**2*.999)
  if(s<to+.2)h=max(h,-.9+(s>from-.5?2.6*rise-.05*(s-from)-2.6*fall:0))
 }
 return s<FLAT-.6?h:lerp(-.9,0,smoothstep(s,FLAT-.6,FLAT+1.2))
}
function halfWidth(s:number){
 const notch=(at:number)=>.45*(1-smoothstep(abs(s-at),.35,1.1))
 if(s<1.6)return 10.5
 if(s<FLAT)return lerp(14.55,13.2,(s-1.6)/(FLAT-1.6))-notch(11.85)-notch(FLAT-.3)
 return lerp(13.1,10.5,smoothstep(s,FLAT+.6,FLAT+4.4))
}
/** Two oblong holes side by side. */
function pair(){
 const [w,h,r]=[2.05,1.2,.5],shapes=[-5.75,5.75].map(x=>{
  const s=new T.Shape()
  s.moveTo(x-w+r,-h);s.lineTo(x+w-r,-h);s.quadraticCurveTo(x+w,-h,x+w,-h+r);s.lineTo(x+w,h-r);s.quadraticCurveTo(x+w,h,x+w-r,h)
  s.lineTo(x-w+r,h);s.quadraticCurveTo(x-w,h,x-w,h-r);s.lineTo(x-w,-h+r);s.quadraticCurveTo(x-w,-h,x-w+r,-h)
  return s
 })
 return new T.ShapeGeometry(shapes,6)
}
const buckleName=once(()=>{
 const map=mask(1024,18,c=>{squareType(c,line('G-SHOCK',[[-6.6,-4.8],[-4.5,-3.5],[-3.2,-1.4],[-1.1,.7],[1,2.8],[3.1,4.7],[4.9,6.7]]),[.72,-.72],[.32,.26])})
 return sharedStd({color:0x54575b,alphaMap:map,bumpMap:map,bumpScale:-1.4,transparent:true,roughness:.6,metalness:.4,envMapIntensity:.5})
})
/** A dished ring pressed into the keeper. */
const dish=once(()=>sharedStd({color:0x151516,roughness:.6,envMapIntensity:.55}))

function buildBand(band:T.Object3D,a:number,b:number){
 buildStrap(band,{
  path:new BandPath(wristCurve(a,b,25.2,5.6,1.85)),width:29.1,buckleWidth:21,thick:3,material:blackResin(),
  resin:{relief,half:halfWidth,steps:[1.6,3.45,4.3,5,10.2,11,11.85,12.6,13.4,18.8,19.6,20.6,21.6]},
  tail:35,holes:{pitch:6.3,before:8,after:3,shape:pair,both:true},
  keepers:[{at:13.8,length:12.6,thick:1.15,dots:{r:2,at:[[-5.5,0],[5.5,0]],material:dish()}}],
  buckle:{metal:BRUSHED,bow:()=>0,bar:6,depth:2.2,square:true,bent:{at:0,
   build(cover,inner,base){
    // A wide bar whose thin arms reach back to the pin.
    const far=4.4,to=far+6.3,out=inner+1.75,r=1.3,s=new T.Shape()
    s.moveTo(-out+.35,-5.6);s.lineTo(-out+.2,far-1);s.quadraticCurveTo(-out,far-.4,-out,far+.4);s.lineTo(-out,to-r);s.quadraticCurveTo(-out,to,-out+r,to);s.lineTo(out-r,to);s.quadraticCurveTo(out,to,out,to-r)
    s.lineTo(out,far+.4);s.quadraticCurveTo(out,far-.4,out-.2,far-1);s.lineTo(out-.35,-5.6);s.quadraticCurveTo(out-.8,-6.2,inner+.3,-5.8);s.lineTo(inner+.3,far-1);s.quadraticCurveTo(inner+.3,far,inner-.7,far)
    s.lineTo(-inner+.7,far);s.quadraticCurveTo(-inner-.3,far,-inner-.3,far-1);s.lineTo(-inner-.3,-5.8);s.quadraticCurveTo(-out+.8,-6.2,-out+.35,-5.6);s.closePath()
    const seat=cover.mount(0,base-.5),depth=2.1,rim=.5
    put(seat,new T.ExtrudeGeometry(s,{depth:depth-2*rim,bevelThickness:rim,bevelSize:rim,bevelOffset:-rim,bevelSegments:6}),BRUSHED,0,0,rim)
    put(seat,new T.PlaneGeometry(18,18),buckleName(),0,(far+to)/2,depth+.02).castShadow=false
   },
   tongue(pin){
    // Two flat prongs, joined by a bar under the strap.
    const seat=pin.mount(0,1.55),reach=5.4,depth=2.1,wide=2.5
    const curve=new T.CatmullRomCurve3([[0,-1.2,.65],[0,.2,1.85],[0,2.4,2.15],[0,reach-.9,depth-.12],[0,reach,depth-.75]].map(([x,y,z])=>new T.Vector3(x,y,z)))
    const points=curve.getPoints(20),side=points.map((p,i)=>{const t=curve.getTangent(i/20);return {p,n:new T.Vector2(-t.z,t.y).multiplyScalar(.48)}})
    const strip=new T.Shape([...side.map(({p,n})=>new T.Vector2(p.y+n.x,p.z+n.y)),...side.reverse().map(({p,n})=>new T.Vector2(p.y-n.x,p.z-n.y))])
    const prong=new T.ExtrudeGeometry(strip,{depth:wide-.24,bevelThickness:.12,bevelSize:.12,bevelOffset:-.12,bevelSegments:3}).translate(0,0,-wide/2+.12)
     .applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0)))
    for(const x of [-5.75,5.75])put(seat,prong,BRUSHED,x,0,0)
   }
  }}
 })
}

function ga110(a:number,b:number){
 const root=new T.Group()
 buildShell(root)
 buildControls(root)
 buildDial(root)
 buildHands(root)
 buildBack(root)
 put(root,new T.CircleGeometry(18.12,128),MAT.crystal,0,0,GLASS).renderOrder=1
 fitBand(root,a,b,buildBand)
 return root
}

export const models:Models={
 'casio-ga-110':(a,b)=>ga110(a,b)
}
