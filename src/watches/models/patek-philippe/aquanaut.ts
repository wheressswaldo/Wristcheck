import * as T from 'three'
import {calatravaCross,lobedCrown,movement} from '../../brands/patek.ts'
import {calendarTex,figures} from '../../calendar.ts'
import {traced} from '../../case.ts'
import {ClaspSpace,fold} from '../../clasp.ts'
import type {Piece} from '../../clasp.ts'
import {chamfered,coin,facing,grid,groupAt,handAt,polar,put,shapeWithHoles,tau} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {EIGHTEEN,FRAMES,LUME,MADE,NAME,SWISS} from '../../print/aquanaut-print.ts'
import {blackResin} from '../../strap.ts'
import {fitBand,integratedCurve} from '../../wrist.ts'

const {sin,cos,PI:pi,abs,min,max,sqrt,round}=Math
const {lerp,smoothstep}=T.MathUtils

// Patek Philippe Aquanaut 5167A-001. Plan sizes come from the maker's front, side and back pictures at 30.7 px/mm,
// scaled by the published 40.8 mm from 10 to 4 o'clock. The height is published as 8.1 mm.
const HEIGHT=8.1
const TOP=7.84
const DIAL_Z=5.45

const satin=metal('steel','satin'),polish=metal('steel','polish'),frosted=metal('steel','frosted'),gold=metal('whiteGold','hand')
/** Shaded steel for the walls of narrow gaps. */
const wall=sharedStd({color:0x77797c,metalness:.85,roughness:.35,envMapIntensity:.75})

/* ---------- Bezel ---------- */

// Four bowed sides and four round corners. Each ring is a true parallel of the outline.
interface Rim {side:number;bow:number;corner:number}
const BEZEL:Rim={side:19.1,bow:27.7,corner:20}
const OPENING:Rim={side:15.05,bow:22.4,corner:15.85}
const inset=({side,bow,corner}:Rim,d:number):Rim=>({side:side-d,bow:bow-d,corner:corner-d})
const sideRadius=({side,bow}:Rim,a:number)=>{
 const c=side-bow
 return c*cos(a)+sqrt(bow*bow-(c*sin(a))**2)
}
/** Angle from the middle of a side to its corner. */
function vertexAngle(o:Rim){
 let low=0,high=pi/4
 for(let i=0;i<40;i++){
  const mid=(low+high)/2
  if(sideRadius(o,mid)<o.corner)low=mid
  else high=mid
 }
 return low
}
const rimRadius=(o:Rim,t:number)=>min(o.corner,sideRadius(o,t-round(t/(pi/2))*pi/2))
/** Rings between two or more outlines, split at the corners so that the mitres stay sharp. */
function rings(parent:T.Object3D,profile:[Rim,number][],material:T.Material,tilt?:number){
 const angles=profile.map(([o])=>vertexAngle(o)),rows=profile.length-1
 for(let sector=0;sector<8;sector++){
  const middle=sector*pi/4,long=sector%2===0
  const g=grid(long?72:36,rows,(u,v)=>{
   const k=round(v*rows),[o,z]=profile[k]
   const half=long?angles[k]:pi/4-angles[k],a=lerp(-half,half,u)
   const r=long?sideRadius(o,a):o.corner
   return [r*cos(middle+a),r*sin(middle+a),z]
  })
  // The chamfer mirrors the room at the side, not the dark one behind the camera.
  if(tilt){
   const {position:p,normal:n}=g.attributes,out:number[]=[]
   for(let i=0;i<p.count;i++){const nx=n.getX(i),ny=n.getY(i),l=Math.hypot(nx,ny)||1;out.push(nx/l*sin(tilt),ny/l*sin(tilt),cos(tilt))}
   g.setAttribute('normal',new T.Float32BufferAttribute(out,3))
  }
  put(parent,g,material)
 }
}

const reflected=sharedStd({color:0xcfcac5,metalness:.2,roughness:.45})
const flange=sharedStd({color:0x141313,metalness:.5,roughness:.35,envMapIntensity:.6})
const shelf=sharedStd({color:0x6d6967,metalness:.7,roughness:.4,envMapIntensity:.8})

function buildBezel(root:T.Object3D){
 const skirt=5.5,edge=6.45
 rings(root,[[inset(BEZEL,.6),skirt-.4],[inset(BEZEL,.5),skirt+.1]],MAT.darkVoid)
 rings(root,[[inset(BEZEL,1.4),skirt],[inset(BEZEL,.22),skirt],[inset(BEZEL,.05),skirt+.06],[BEZEL,skirt+.2]],polish)
 rings(root,[[BEZEL,skirt+.2],[BEZEL,edge]],polish)
 rings(root,[[BEZEL,edge],[inset(BEZEL,.05),edge+.09],[inset(BEZEL,1.06),TOP-.16],[inset(BEZEL,1.13),TOP-.1]],polish,.55)
 rings(root,[[inset(BEZEL,1.13),TOP-.1],[inset(OPENING,-.05),TOP]],satin)
 // Inside: a grey bevel, a polished ring that mirrors the minute track, a bright lip and a dark wall.
 rings(root,[[inset(OPENING,-.05),TOP],[OPENING,TOP-.05],[inset(OPENING,.06),TOP-.35],[inset(OPENING,.22),TOP-.75]],shelf)
 rings(root,[[inset(OPENING,.22),TOP-.75],[inset(OPENING,.46),TOP-1]],flange)
 rings(root,[[inset(OPENING,.46),TOP-1],[inset(OPENING,.52),TOP-.96],[inset(OPENING,.6),TOP-1.04]],polish)
 rings(root,[[inset(OPENING,.6),TOP-1.04],[inset(OPENING,.68),DIAL_Z-.05]],flange)
 for(let i=0;i<60;i++){
  if(i===14||i===15||i===16)continue
  const half=(i%5?.5:2.6)*pi/180
  put(root,grid(i%5?1:8,1,(u,v)=>{
   const a=pi/2-i*pi/30-lerp(-half,half,u),o=inset(OPENING,lerp(.24,.44,1-v)),r=rimRadius(o,a)
   return [r*cos(a),r*sin(a),lerp(TOP-.75,TOP-1,lerp(1,0,v))+.012]
  }),reflected)
 }
}

/* ---------- Case ---------- */

const SLOT=10.55,CROWN_Z=3.5,BODY=18.4
const even=(f:(y:number)=>number)=>(y:number)=>f(abs(y))
/** Half of the width seen from above, on the left. */
const plain=even(traced([[0,19.5],[2,19.44],[4,19.22],[6,18.85],[8,18.25],[10,17.62],[11,17.18],[12,16.52],[14,15.62],[16,14.7],[18,14.05],[20,13.65],[21.5,13.34],[24,12.9]]))
/** The same on the right, with the guards of the crown. */
const guarded=even(traced([[0,21.3],[2.7,21.2],[4,20.98],[5.2,20.75],[6.3,20.48],[7,20.08],[8,19.3],[9,18.52],[10,17.78],[11,17.2],[12,16.52],[14,15.62],[16,14.7],[18,14.05],[20,13.65],[21.5,13.34],[24,12.9]]))
const under=even(traced([[0,1.85],[8,1.8],[12,1.6],[14,1.25],[16,.8],[18.4,.1],[20,-.45],[21.5,-.7],[24,-.85]]))
/** Upper edge of the brushed flank. */
const shoulder=even(traced([[0,5.2],[10,5.22],[12,5.2],[14,4.98],[16.2,4.45],[18.4,3.62],[20.5,2.7],[22,2.05],[24,1.2]]))
/** The guards round off toward their edge. */
const rounded=(y:number)=>shoulder(y)-.95*(1-smoothstep(abs(y),5,9.5))
/** Height of the lug at its inner side. */
const ridge=even(traced([[0,5.42],[14,5.42],[16.6,5.36],[18.4,4.85],[20,4.05],[21.4,3.2],[24,1.7]]))
const inward=(y:number)=>max(SLOT,sqrt(max(0,BODY**2-y*y)))
/** The slanted end of a lug, as Y for a place on it. */
const tipY=(x:number,z:number)=>22.95-.5*(x-SLOT)-.25*(z+.6)

/** The polished top of a lug twists slowly. Turning its light toward one direction keeps it from breaking into blots. */
function calm(g:T.BufferGeometry,sy:number){
 const {position:p,normal:n}=g.attributes,v=new T.Vector3(),to=new T.Vector3(-.42,sy*.3,1).normalize()
 for(let i=0;i<n.count;i++){
  v.fromBufferAttribute(n,i).lerp(to,.8*smoothstep(abs(p.getY(i)),7,12)).normalize()
  n.setXYZ(i,v.x,v.y,v.z)
 }
}

function buildCase(root:T.Object3D){
 const START=2.72
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const edge=sx>0?guarded:plain,upper=sx>0?rounded:shoulder,from=sx>0?START:0
  const top=(u:number,y:number):Point=>[lerp(inward(y),edge(y),u),y,lerp(ridge(y),upper(y),u**lerp(2,1.25,smoothstep(y,5,10)))]
  const low=(u:number,y:number):Point=>[lerp(inward(y),edge(y),u),y,under(y)]
  const flank=(w:number,y:number):Point=>[edge(y)-.16*(2*w-1)**2,y,lerp(under(y),upper(y),w)]
  const inner=(w:number,y:number):Point=>[SLOT,y,lerp(under(y),ridge(y),w)]
  /** Follow a line of the surface from one Y to the end of the lug. */
  const end=(f:(p:number,y:number)=>Point,p:number)=>{
   let y=21
   for(let i=0;i<14;i++){const [x,,z]=f(p,y);y=tipY(x,z)}
   return y
  }
  const sheet=(f:(p:number,y:number)=>Point,a:number,b:number|null,nx:number,ny:number,out:Point,m:T.Material)=>{
   const g=facing(grid(nx,ny,(u,v)=>{
    const [x,y,z]=f(u,lerp(a,b??end(f,u),v))
    return [sx*x,sy*y,z]
   }),[sx*out[0],sy*out[1],out[2]])
   if(f===top)calm(g,sy)
   put(root,g,m)
  }
  const joint=6.7
  if(sx>0)sheet(flank,from,joint,14,24,[1,0,0],polish)
  sheet(flank,sx>0?joint:0,null,14,60,[1,0,0],satin)
  sheet(top,from,null,10,90,[0,0,1],polish)
  sheet(low,from,null,6,70,[0,0,-1],polish)
  sheet(inner,14,null,8,30,[-1,0,0],wall)
  // End of the lug.
  put(root,facing(grid(8,8,(u,v)=>{
   const a=top(u,end(top,u)),b=low(u,end(low,u))
   return [sx*lerp(a[0],b[0],v),sy*lerp(a[1],b[1],v),lerp(a[2],b[2],v)]
  }),[0,sy,0]),polish)
  if(sx>0)put(root,facing(grid(6,8,(u,v)=>[lerp(18.6,flank(v,START)[0],u),sy*START,lerp(under(START),top(u,START)[2],v)]),[0,-sy,0]),polish)
 }
 // Behind the crown.
 for(const [z,up,to] of [[1.85,-1,20.5],[1.95,1,20.5],[5.4,1,19.62]])put(root,facing(grid(2,4,(u,v)=>[lerp(17.5,to,u),lerp(-2.8,2.8,v),z]),[0,0,up]),polish)
 put(root,facing(grid(1,16,(u,v)=>[19.6,lerp(-2.75,2.75,v),lerp(1.8,5.45,u)]),[1,0,0]),wall)
 put(root,polar([[17.9,5.45],[18.45,5.45]]),wall)
 put(root,polar([[18.5,5.5],[18.6,5.3],[18.6,1.9]]),polish)
 // Caseback: a polished cone, a brushed ring with six recesses, and the rim of the sapphire.
 put(root,polar([[18.6,1.9],[18.45,1.35],[18.2,1.05],[16.4,.25]]),polish)
 put(root,polar([[16.4,.25],[13.25,.18]]),frosted)
 put(root,polar([[13.25,.18],[13.2,.04],[13.1,0],[12.95,0],[12.85,.1],[12.8,.4]]),polish)
 for(let i=0;i<6;i++){
  const cut=groupAt(root,0,0,.17,i*pi/3+17*pi/180),shape=new T.Shape()
  shape.moveTo(-1.25,13.55);shape.lineTo(1.25,13.55);shape.lineTo(1.3,14.75);shape.lineTo(-1.3,14.75);shape.closePath()
  put(cut,new T.ShapeGeometry(shape).rotateY(pi),wall)
 }
 put(root,new T.CircleGeometry(12.85,96).rotateX(pi),movement(),0,0,.34)
}

/* ---------- Dial ---------- */

const DIAL=15.3
/** Outer end of the minute strokes by the angle from the nearest quarter, which follows the opening. */
const trackEnd=traced([[0,14],[6,14],[12,14.05],[18,14.2],[24,14.42],[30,14.6],[36,14.78],[45,14.82]])

/** The embossed lines: five parallels and four meridians, with a plaque for the name. Y points to 12 o'clock. */
function lines(c:CanvasRenderingContext2D){
 c.beginPath()
 for(const [y,x] of [[8.39,7.2],[5.62,9.5],[2.8,10.7],[0,10.7],[-2.8,10.7],[-5.62,9.5],[-8.42,7.2]]){
  if(y===5.62){for(const s of [-1,1]){c.moveTo(s*x,-y);c.lineTo(s*5.1,-y)}}
  else{c.moveTo(-x,-y);c.lineTo(y===0?9.35:x,-y)}
 }
 const inner=traced([[0,2.47],[2.8,2.36],[5.6,2.1],[8.4,1.78],[10.9,1.17]]),outer=traced([[0,6.83],[2.8,6.68],[5.6,6.13],[8.4,5.4],[9.95,4.88]])
 for(const s of [-1,1]){
  const run=(f:(y:number)=>number,a:number,b:number)=>{for(let i=0;i<=40;i++){const y=lerp(a,b,i/40);if(i)c.lineTo(s*f(abs(y)),-y);else c.moveTo(s*f(abs(y)),-y)}}
  run(inner,-10.9,3.9);run(inner,6.7,10.9);run(outer,-9.95,9.95)
 }
 c.stroke()
}
function plaque(c:CanvasRenderingContext2D){
 c.beginPath()
 for(const [i,[x,y]] of ([[-5.1,6.72],[5.1,6.72],[5.1,5.08],[2.27,5.08],[2.27,3.95],[-2.27,3.95],[-2.27,5.08],[-5.1,5.08]] as Pair[]).entries())i?c.lineTo(x,-y):c.moveTo(x,-y)
 c.closePath()
}
const dialMaterial=once(()=>{
 const map=dialCanvas(2048,DIAL,c=>{
  const base=c.createRadialGradient(0,0,0,0,0,14.6)
  base.addColorStop(0,'#5e5856');base.addColorStop(.35,'#4e4846');base.addColorStop(.62,'#332e2d');base.addColorStop(.82,'#171514');base.addColorStop(1,'#0c0b0b')
  c.fillStyle=base;c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
  // Light runs along the brushing in four soft fans.
  for(const [at,wide,a] of [[-.62,.3,.2],[.62,.3,.13],[pi-.55,.3,.13],[pi+.55,.26,.2]] as const)for(let i=-12;i<=12;i++){
   const g=c.createRadialGradient(0,0,0,0,0,11.5)
   g.addColorStop(0,`rgba(214,204,200,${a*.3*(1-abs(i)/13)})`);g.addColorStop(1,'rgba(214,204,200,0)')
   c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.arc(0,0,11.5,at-pi/2+(i-1.2)*wide/12,at-pi/2+(i+1.2)*wide/12);c.closePath();c.fill()
  }
  c.lineJoin='miter'
  const both=(draw:()=>void)=>{for(const [dy,w,color] of [[-.05,.13,'rgba(8,7,7,.85)'],[.045,.07,'rgba(205,197,192,.85)']] as const){c.save();c.translate(-dy*.3,dy);c.lineWidth=w;c.strokeStyle=color;draw();c.restore()}}
  both(()=>lines(c))
  // No line runs through the plaque.
  c.save();plaque(c);c.clip();c.fillStyle='#4a4442';c.fillRect(-6,-8,12,5);c.restore()
  both(()=>{plaque(c);c.stroke()})
 })
 const relief=dialCanvas(2048,DIAL,c=>{
  c.fillStyle='#808080';c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
  c.strokeStyle='#e8e8e8';c.lineWidth=.12;lines(c)
  c.save();plaque(c);c.fillStyle='#808080';c.fill();c.stroke();c.restore()
 })
 return sharedStd({map,bumpMap:relief,bumpScale:.8,metalness:.45,roughness:.42,envMapIntensity:.85})
})
const dialPrint=once(()=>{
 const tex=dialCanvas(4096,DIAL,c=>{
  c.fillStyle=c.strokeStyle='#f2f0ed'
  for(const path of [NAME,SWISS,MADE])c.fill(new Path2D(path),'evenodd')
  c.lineWidth=.138
  c.stroke(new Path2D('M-1.155 -4.81C-1.25 -4.93 -1.37 -4.935 -1.4 -4.935C-1.74 -4.935 -1.74 -4.265 -1.36 -4.265C-1.2 -4.265 -1.135 -4.36 -1.135 -4.56H-1.42M-.33 -4.23V-4.86L.02 -4.34V-4.97M.62 -4.97L.885 -4.27L1.15 -4.97'))
  for(const x of [-.965,.2,1.255]){c.fillRect(x,-4.97,.135,.74);for(const [y,w] of [[-4.97,.41],[-4.665,.36],[-4.355,.41]])c.fillRect(x,y,w,.125)}
 })
 return sharedStd({map:tex,transparent:true,roughness:.6,envMapIntensity:.8,polygonOffset:true,polygonOffsetFactor:-2})
})
const dateDisc=sharedStd({roughness:.7,envMapIntensity:.4,map:calendarTex(546,446,{date:18},(c,roll)=>{
 c.fillStyle='#f3f2f0';c.fillRect(0,0,546,446)
 // The window is 2.73 by 2.23 mm around X 11.36.
 c.translate(273,223);c.scale(200,200);c.fillStyle=c.strokeStyle='#131212'
 roll('date',[-1.365,-1.115,2.73,2.23],(value,posed)=>{
  if(posed){c.save();c.translate(-11.36,0);c.fill(new Path2D(EIGHTEEN),'evenodd');c.restore()}
  else figures(c,value,{x:0,y:0,height:1.84,pen:.19,one:1.02,two:2.2})
 })
})})
/** Metal in the shade of the applied numerals, and the bright hub of the hands. */
const applied=sharedStd({color:0x77736f,metalness:.45,roughness:.42}),bright=sharedStd({color:0xe4e1de,metalness:.15,roughness:.4,side:T.DoubleSide})
const frameTone=sharedStd({color:0x1b1817,metalness:.5,roughness:.35,envMapIntensity:.7})

const pen=(points:Pair[])=>new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
/** Flat tops of polished metal mirror the dark room behind the camera. Real ones are ridged, so their light is turned to the side. */
function ridged(g:T.BufferGeometry,lean:(x:number)=>Pair=x=>[x<0?-.5:.5,0]){
 const {position:p,normal:n}=g.attributes,v=new T.Vector3()
 for(let i=0;i<n.count;i+=3){
  if(n.getZ(i)<.9)continue
  // Every face belongs to one side.
  const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3
  for(let k=0;k<3;k++){v.set(...lean(x),1).normalize();n.setXYZ(i+k,v.x,v.y,v.z)}
 }
 return g
}
/** A hand cut to a point, with lume between chamfered sides. Its outline runs from the hub to the tip. */
function pointed(hand:T.Object3D,{half,shoulder,tip,lume,to,peak,hub}:{half:number;shoulder:number;tip:number;lume:number;to:number;peak:number;hub:number}){
 const outer:Pair[]=[[half,.3],[half,shoulder],[0,tip],[-half,shoulder],[-half,.3]]
 const hole:Pair[]=[[-.45,lume],[.45,lume],[.45,to],[0,peak],[-.45,to]]
 const g=shapeWithHoles(outer.map(([x,y]):Pair=>[x*.93,y-(y>9||y===tip?.05:0)]),[hole.map(([x,y]):Pair=>[x*1.12,y+(y===lume?-.05:.05)])],.1,.05)
 put(hand,ridged(g),gold,0,0,.05)
 put(hand,new T.ExtrudeGeometry(pen(hole),{depth:.12,bevelEnabled:false}),MAT.whiteLume,0,0,.02)
 put(hand,polar([[hub,0],[hub,.16],[hub-.07,.22],[.001,.22]],0,0,96),bright)
}

function buildDial(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z)
 put(p,new T.CircleGeometry(DIAL,160),dialMaterial()).castShadow=false
 put(p,new T.CircleGeometry(DIAL,160),dialPrint(),0,0,.006).castShadow=false
 // Lume blocks at the hours, lume strokes at the minutes. The date cuts three of them short.
 const track=groupAt(p)
 for(let i=0;i<60;i++){
  const hour=i%5===0,q=abs(((i+7.5)%15)-7.5)*6,short=i>13&&i<17
  const to=hour?(i%15?14.52:13.9):short?14.08:i===29||i===31?13.45:trackEnd(q),from=short?13.3:hour?(i%15?12.72:12.05):trackEnd(q)-1.83,w=hour?1.3:.17
  const h=groupAt(track,0,0,0,-i*pi/30)
  if(hour){
   const flat=.2
   put(h,new T.ExtrudeGeometry(pen([[-w/2+flat,from+flat],[w/2-flat,from+flat],[w/2-flat,to-flat],[-w/2+flat,to-flat]]),{depth:.1,bevelThickness:.12,bevelSize:flat,bevelSegments:4}),MAT.whiteLume,0,0,.06)
  }else chamfered(h,MAT.whiteLume,(from+to)/2,w,to-from,.07,.03,.005)
 }
 for(const {outer,holes} of FRAMES){
  // The frame leaves out the lume that stands in it.
  const inside=LUME.filter(l=>contains(outer,l.outer[0])&&!holes.some(h=>contains(h,l.outer[0])))
  const s=pen(outer)
  for(const l of inside)s.holes.push(new T.Path(l.outer.map(([x,y])=>new T.Vector2(x,y))))
  for(const h of holes)if(!inside.some(l=>l.holes.some(o=>contains(o,h[0]))))s.holes.push(new T.Path(h.map(([x,y])=>new T.Vector2(x,y))))
  put(p,ridged(new T.ExtrudeGeometry(s,{depth:.24,bevelEnabled:false}),()=>[-.3,.45]),applied,0,0,.01)
  for(const l of inside)for(const h of l.holes){
   const rim=holes.find(o=>contains(h,o[0])),island=pen(h)
   if(rim)island.holes.push(new T.Path(rim.map(([x,y])=>new T.Vector2(x,y))))
   put(p,ridged(new T.ExtrudeGeometry(island,{depth:.24,bevelEnabled:false}),()=>[-.3,.45]),applied,0,0,.01)
  }
 }
 for(const {outer,holes} of LUME)put(p,shapeWithHoles(outer,holes,.2,0),MAT.whiteLume,0,0,.005)
 // Date, sunk behind a bevelled frame in the colour of the dial.
 const w=3.43,h=2.9,iw=2.73,ih=2.23,x=11.36
 const corner=(sx:number,sy:number,inner:boolean):Point=>[x+sx*(inner?iw:w)/2,sy*(inner?ih:h)/2,inner?.02:.1]
 for(const [[ax,ay],[bx,by]] of [[[-1,1],[1,1]],[[1,1],[1,-1]],[[1,-1],[-1,-1]],[[-1,-1],[-1,1]]] as [Pair,Pair][])
  put(p,grid(1,1,(u,v)=>{
   const a=corner(ax,ay,v>0),b=corner(bx,by,v>0)
   return [lerp(b[0],a[0],u),lerp(b[1],a[1],u),a[2]]
  }),frameTone)
 put(p,new T.PlaneGeometry(iw,ih),dateDisc,x,0,.012)

 coin(p,gold,1.25,0,.3)
 pointed(handAt(p,'hour',.42,55.1*pi/180),{half:.73,shoulder:8.14,tip:9.09,lume:2.4,to:7.72,peak:8.3,hub:1.13})
 pointed(handAt(p,'minute',.78,-51.7*pi/180),{half:.74,shoulder:12.59,tip:13.55,lume:2.56,to:12.12,peak:12.8,hub:1.1})
 const seconds=handAt(p,'seconds',1.14,pi)
 const needle:Pair[]=[[.1,.5],[.055,13.35],[0,13.55],[-.055,13.35],[-.1,.5],[-.17,-.5],[-.39,-4.2],[-.24,-4.6],[0,-4.85],[.24,-4.6],[.39,-4.2],[.17,-.5]]
 for(const side of [-1,1])put(seconds,ridged(new T.ExtrudeGeometry(pen(needle.map(([x,y]):Pair=>[x*side<0?0:x,y])),{depth:.12,bevelEnabled:false})),gold)
 put(seconds,polar([[.7,-.04],[.7,.12],[.62,.18],[.001,.2]],0,0,96),bright)
 put(seconds,polar([[.15,.18],[.15,.25],[.1,.28],[.001,.29]],0,0,32),polish)
}
function contains(poly:Pair[],[x,y]:Pair){
 let inside=false
 for(const [i,[x1,y1]] of poly.entries()){
  const [x2,y2]=poly[(i+1)%poly.length]
  if(y1>y!==y2>y&&x<(x2-x1)*(y-y1)/(y2-y1)+x1)inside=!inside
 }
 return inside
}

/* ---------- Strap ---------- */

/** Black composite is a little lighter than the shared resin, so the edges of its tiles show. */
const composite=once(()=>sharedStd({color:0x212121,bumpMap:(blackResin() as T.MeshStandardMaterial).bumpMap,bumpScale:.35,roughness:.68,metalness:0,envMapIntensity:.62}))
const WIDE=20.9,NARROW=18,HALF=7.25,PITCH=2.15
const halfWidth=(s:number)=>lerp(WIDE,NARROW,smoothstep(s,3,48))/2
/** The composite is thick at the case and thin at the clasp. */
const face=(s:number)=>lerp(1.75,1.12,smoothstep(s,2,42))
const rear=(s:number)=>-lerp(1.65,1,smoothstep(s,2,42))
const RISE=.5

/** One half: smooth borders, and between them three columns of raised tiles. */
function strapHalf(path:BandPath,end:number){
 const slope=.13,joint=.36
 // Rows of points, with the share of a tile's height at each.
 const rows:[number,number][]=[[0,0]]
 for(let s=.5;s<end-.4;s+=PITCH){
  const to=min(end-.2,s+PITCH-joint)
  rows.push([s-.04,0],[s,0],[s+slope,1],[s+slope+.04,1],[lerp(s,to,.35),1],[lerp(s,to,.7),1],[to-slope-.04,1],[to-slope,1],[to,0],[to+.04,0])
 }
 rows.push([end,0])
 const across=(s:number,k:number):Pair[]=>{
  const w=halfWidth(s),t=smoothstep(s,0,46),a=lerp(1.95,.95,t),b=a+lerp(.75,.52,t),c=lerp(6.9,5.3,t),h=face(s),tile=h+RISE*k,low=rear(s)
  const right:Pair[]=[[.001,tile],[a-slope-.04,tile],[a-slope,tile],[a,h],[a+.04,h],[b-.04,h],[b,h],[b+slope,tile],[b+slope+.04,tile],[(b+c)/2,tile],[c-slope-.04,tile],[c-slope,tile],[c,h],[c+.04,h],[lerp(c,w,.45),h-.01],[w-.6,h-.05],[w-.25,h-.14],[w-.06,h-.34],[w,h-.62],[w,(h+low)/2],[w-.02,low+.4],[w-.15,low+.12],[w-.45,low],[w*.5,low]]
  return [...[...right].reverse().map(([x,z]):Pair=>[-x,z]),...right]
 }
 const count=across(0,0).length,station:number[]=[]
 const g=grid(count,rows.length-1,(u,v)=>{
  const j=round(v*(rows.length-1)),[s,k]=rows[j],line=across(s,k),[x,h]=line[round(u*count)%count]
  // The end toward the case follows its round body.
  const bend=(1-smoothstep(s,0,8))*(BODY-sqrt(BODY**2-min(x*x,BODY**2))),at=path.above(s,j===rows.length-1?lerp(h,0,.5):h)
  station.push(s)
  return [x,at.y-at.slope.y*bend,at.z-at.slope.z*bend]
 })
 g.setAttribute('station',new T.Float32BufferAttribute(station,1))
 const {uv,position}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,(position.getX(i)+position.getZ(i)*.3)/8,station[i]/8)
 return facingOut(g,path)
}
/** The grid may run either way round. Its top has to look away from the wrist. */
function facingOut(g:T.BufferGeometry,path:BandPath){
 const up=path.above(0,1),down=path.above(0,0),{normal,position,station}=g.attributes
 let sum=0
 for(let i=0;i<normal.count;i++)if(station.getX(i)<6&&abs(position.getX(i))<1&&position.getZ(i)>down.z)sum+=normal.getY(i)*(up.y-down.y)+normal.getZ(i)*(up.z-down.z)
 if(sum<0){
  const index=g.index!
  for(let i=0;i<index.count;i+=3){const a=index.getX(i);index.setX(i,index.getX(i+1));index.setX(i+1,a)}
  g.computeVertexNormals()
 }
 return g
}

/* ---------- Clasp ---------- */

const COVER=9.35,CROSS=5.1
/** Curved ends of the cover. */
const bowed=(x:number)=>HALF-.75*(x/COVER)**2
/** What is cut into the cover: a line inside its border and the cross over the seam. X runs across, Y along the strap. */
const engraved=once(()=>sharedStd({
 transparent:true,metalness:.7,roughness:.42,envMapIntensity:.95,polygonOffset:true,polygonOffsetFactor:-2,
 map:canvasTex(1024,1024*2*HALF/(2*COVER),c=>{
  c.scale(1024/(2*COVER),1024/(2*COVER));c.translate(COVER,HALF)
  for(const [d,color] of [[.045,'rgba(250,249,246,.95)'],[-.045,'rgba(52,53,54,.9)'],[0,'rgba(138,139,141,1)']] as const){
   c.save();c.translate(d,d);c.fillStyle=c.strokeStyle=color
   c.save();c.scale(CROSS,CROSS);calatravaCross(c);c.restore()
   c.lineWidth=.2;c.beginPath()
   const x=COVER-.95
   for(let i=0;i<=30;i++){const k=lerp(-x,x,i/30);if(i)c.lineTo(k,bowed(k)-.95);else c.moveTo(k,bowed(k)-.95)}
   for(let i=30;i>=0;i--){const k=lerp(-x,x,i/30);c.lineTo(k,.95-bowed(k))}
   c.closePath();c.stroke();c.restore()
  }
 })
}))
function engrave(piece:Piece,space:ClaspSpace,side:1|-1,h:number){
 const from=side>0?.04:-HALF,to=side>0?HALF:-.04,middle=(from+to)/2
 const seat=piece.mount(middle,h),o=space.surface(middle,h),turn=new T.Vector3(),axis=new T.Vector3(1,0,0),uv:number[]=[]
 const g=facing(grid(1,16,(u,v)=>{
  const s=lerp(from,to,v),p=space.surface(s,h+.014)
  turn.set(0,p.y-o.y,p.z-o.z).applyAxisAngle(axis,-seat.rotation.x)
  uv.push(u,1-(s+HALF)/(2*HALF))
  return [lerp(-COVER,COVER,u),turn.y,turn.z]
 }),[0,0,1])
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const mesh=new T.Mesh(g,engraved())
 mesh.receiveShadow=true
 seat.add(mesh)
}

function buildClasp(root:T.Object3D,path:BandPath){
 const space=new ClaspSpace(path,NARROW,face(path.length),rear(path.length)),top=2.05,low=-.6
 root.add(space.group)
 // The cover is cut in two across the middle. Each half is pinned to its own end of the strap.
 for(const side of [-1,1] as const){
  const piece=space.piece(side>0?'clasp-lock':'clasp-link',side>0?6:12,side*HALF*.93,0)
  piece.tile({x:[-COVER,COVER],s:side>0?[.03,bowed]:[x=>-bowed(x),-.03],top,low,face:polish,bevel:.14})
  engrave(piece,space,side,top)
  for(const x of [-1,1])for(const s of [.95,5.7]){
   const pin=new T.Mesh(new T.SphereGeometry(.3,16,8).scale(.3,1,1),satin)
   piece.mount(side*s,.55,x*COVER).add(pin)
  }
  piece.done()
 }
 // Paddles on the centre plate stand out on both sides.
 const base=space.piece('clasp-base',6)
 base.pushers(0,.15,COVER+1.45,[1.2,9.7,1.35],polish)
 for(const x of [-1,1])base.tile({x:x<0?[-COVER-.6,-COVER+.3]:[COVER-.3,COVER+.6],s:[-1.2,1.2],top:.3,low:-.35,face:polish,bevel:.08})
 base.done()
 fold(space,[-.8,.05],[-17,-.3],[17,-.3],[.8,.05])
}

function strap(root:T.Object3D,a:number,b:number){
 const path=new BandPath(integratedCurve(a,b,17.6,3.85,1.6,.72)),end=path.length-HALF+1.4
 for(const twelve of [true,false]){
  const side=groupAt(root,0,0,0,twelve?0:pi)
  side.name=twelve?'band-12':'band-6'
  side.userData.path=path
  put(side,strapHalf(path,end),composite())
 }
 buildClasp(root,path)
}

/* ---------- Watch ---------- */

export function aquanaut(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildBezel(root)
 buildDial(root)
 lobedCrown(root,18.75,CROWN_Z,polish,2.64).scale.z=1.2
 // The sapphire stands a little proud of the bezel and is bevelled all round.
 const dome=(o:Rim,z:number)=>put(root,new T.ShapeGeometry(new T.Shape(Array.from({length:256},(_,i)=>{
  const t=i/256*tau,r=rimRadius(o,t)
  return new T.Vector2(r*cos(t),r*sin(t))
 }))),MAT.crystal,0,0,z)
 dome(inset(OPENING,-.02),HEIGHT-.02).renderOrder=1
 fitBand(root,a,b,strap)
 return root
}

export const models:Models={
 'patek-aquanaut-5167':aquanaut
}
