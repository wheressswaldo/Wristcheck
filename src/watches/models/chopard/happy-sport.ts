import * as T from 'three'
import {traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {along} from '../../dial-print.ts'
import {box,coin,facets,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,smooth,tau,wire} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import type {Models,Prepare} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,needsPaint,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {layPattern,preparePattern} from '../../patterns.ts'
import {AUTOMATIC,CHOPARD,HAPPY_SPORT} from '../../print/chopard-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

// Measured on Chopard's own pictures: front, back (46.5 px/mm) and crown side (38.6 px/mm). The front is
// taken from 12 degrees above, so everything along Y is divided by .977.
const {sin,cos,sqrt,max,min,hypot,round,PI:pi}=Math
const {lerp,smoothstep}=T.MathUtils
const {steel}=MAT
const satin=metal('steel','satin'),turned=metal('steel','turned'),soft=metal('steel','soft'),hand=metal('steel','hand')

/* ---------- Case ---------- */

/** The lugs end in half rounds about the axis of their screws. */
const BAR=16.75,BAR_Z=4.35,TIP=2.85,INNER=7.95,CLIP=15
const edge=traced([[0,16.5],[3,16.25],[5.5,15.6],[7.6,14.75],[10.3,13.05],[13,11.5],[15,10.85],[16.2,10.6],[17,10.5],[20,10.5]])
const top=(y:number)=>7.85-(7.85-BAR_Z-TIP)*smoothstep(y,12.6,BAR)
const bottom=traced([[0,2.55],[5,2.85],[9.5,3.2],[12,2.75],[14.4,1.85],[BAR,BAR_Z-TIP],[20,BAR_Z-TIP]])
/** Beside the crown the top of the flank dips in two arcs. */
const dip=(y:number)=>2.1*max(0,1-y/4.3)**1.5

function side(root:T.Object3D,sx:number,sy:number){
 const rows:{y:number;a:number}[]=[]
 for(let i=0;i<24;i++)rows.push({y:4.4*i/24,a:0})
 for(let i=0;i<=60;i++)rows.push({y:lerp(4.4,BAR,i/60),a:0})
 for(let i=1;i<=20;i++)rows.push({y:BAR,a:i/20*pi/2})
 // Around the section: top, rolled edge, flank, rolled edge, underside, inner wall.
 const roll=.42,cuts:[number,number,number][]=[]
 for(let i=0;i<=12;i++)cuts.push([i/12,0,0])
 for(let i=1;i<=6;i++)cuts.push([1,i/6,0])
 for(let i=1;i<=8;i++)cuts.push([1,1,i/8])
 for(let i=1;i<=6;i++)cuts.push([1,1-i/6,1])
 for(let i=1;i<=6;i++)cuts.push([1-i/6,0,1])
 for(let i=1;i<=5;i++)cuts.push([0,0,1-i/5])
 const at=(u:number,v:number):Point=>{
  const {y:y0,a}=rows[round(v*(rows.length-1))],[across,bend,down]=cuts[round((sx*sy>0?u:1-u)*(cuts.length-1))]
  const xo=edge(y0),xi=y0<CLIP?max(INNER,sqrt(CLIP**2-y0*y0)):INNER
  const w=bend*pi/2,x=across<1?lerp(xi,xo-roll,across):xo-roll*(1-sin(w))
  const inset=roll*(1-cos(w))
  const low=sx>0?dip(y0)*max(0,(x-15)/(xo-15)):0
  // Toward the tip the insets shrink with the half round.
  const high=a?TIP-inset:0,zTop=a?BAR_Z+high*cos(a):top(y0)-inset-low,zLow=a?BAR_Z-high*cos(a):bottom(y0)+inset
  return [sx*x,sy*(y0+high*sin(a)),lerp(zTop,zLow,down)]
 }
 const g=put(root,grid(cuts.length-1,rows.length-1,at),steel).geometry,{normal:n}=g.attributes
 // A flat polished top mirrors the dark room behind the camera, so its normals lean outward.
 for(let i=0;i<n.count;i++)if(n.getZ(i)>.8){
  const v=new T.Vector3(n.getX(i)+sx*.52*(n.getZ(i)-.8)/.2,n.getY(i),n.getZ(i)).normalize()
  n.setXYZ(i,v.x,v.y,v.z)
 }
}

/** A turned part with flat sides, as a chamfered nut has them. The profile runs from the axis outward and down. */
function nut(parent:T.Object3D,sides:number,flat:number,profile:Pair[],material:T.Material,turn=0){
 const n=sides*24
 return put(parent,grid(n,profile.length-1,(u,v)=>{
  const t=u*tau,[r,z]=profile[round(v*(profile.length-1))],off=(t*sides/tau%1-.5)*tau/sides,q=min(r,flat/cos(off))
  return [q*sin(t+turn),q*cos(t+turn),z]
 }),material)
}
const between=(points:Pair[],steps:number):Pair[]=>points.flatMap((p,i)=>i?Array.from({length:steps},(_,k):Pair=>[lerp(points[i-1][0],p[0],(k+1)/steps),lerp(points[i-1][1],p[1],(k+1)/steps)]):[p])

/** A brilliant seen from above: table, star, kites and girdle as mirrors that lean different ways. */
function gem(parent:T.Object3D,r:number,material:T.Material,turn:number){
 const rings=[[.3,.13,.02],[.58,.02,.15],[.8,.13,.01],[1,0,.05]],faces:Point[][]=[]
 const p=(ring:number,i:number):Point=>{
  const [q,odd,even]=rings[ring],t=turn+(i+(ring%2?.5:0))*tau/16
  // No two facets lean quite alike, or the stone looks painted.
  return [r*q*sin(t),r*q*cos(t),r*(.9*(i%2?odd:even)+(ring<3?.045*sin(i%16*7.3+ring*2.1+turn*5):0))]
 }
 for(let i=0;i<16;i++){
  faces.push([[0,0,r*.06],p(0,i+1),p(0,i)])
  for(let k=0;k<3;k++)faces.push(k%2?[p(k,i),p(k+1,i+1),p(k+1,i)]:[p(k,i),p(k,i+1),p(k+1,i)],k%2?[p(k,i),p(k,i+1),p(k+1,i+1)]:[p(k,i+1),p(k+1,i+1),p(k+1,i)])
 }
 return facets(parent,faces,material)
}
const stones=once(()=>({
 diamond:sharedStd({color:0xffffff,metalness:.8,roughness:.08,envMapIntensity:2.1,emissive:0x505154}),
 sapphire:sharedStd({color:0x1a3fc4,metalness:.7,roughness:.12,envMapIntensity:1.25,emissive:0x030a2c})
}))

function housing(root:T.Group){
 put(root,polar([[14,7.9],[15.1,7.88],[15.32,7.75],[15.4,7.5],[15.4,3.1],[15.25,2.8],[14.3,2.5]]),steel)
 for(const sx of [-1,1])for(const sy of [-1,1]){
  side(root,sx,sy)
  const screw=groupAt(root,sx*10.5,sy*BAR,BAR_Z)
  screw.rotation.y=sx*pi/2
  coin(screw,MAT.darkVoid,1.78,-.05,.07)
  put(screw,polar([[1.7,.03],[1.78,.07],[1.9,.02]]),steel)
  nut(screw,8,1.5,between([[0,1.24],[1.27,1.24],[1.44,1.08],[1.62,.8],[1.64,.4],[1.5,.02]],5),steel)
 }
 // The bezel: an upright foot and a wide dome, then a narrow lip that holds the glass.
 put(root,polar([[14.4,7.86],[14.95,7.9],[15.35,7.95],[15.47,8.1],[15.47,8.5]].reverse() as Pair[]),steel)
 const dome:Pair[]=[]
 dome.push(...smooth([[13.42,10.5],[13.62,10.46],[14.05,10.24],[14.62,9.82],[15.12,9.24],[15.4,8.72],[15.47,8.48]],10))
 put(root,polar([[13.12,10.36],[13.2,10.5],[13.38,10.55],...dome]),steel)
 put(root,polar([[12.5,6.95],[12.52,9.6],[12.75,9.95],[13.12,10.3],[13.12,10.36]]),wall())
 put(root,grid(192,24,(u,v)=>{const r=13.14*v;return [r*sin(u*tau),r*cos(u*tau),10.84-.42*v*v-.1*v**24]}),MAT.crystal).renderOrder=1

 const crown=groupAt(root,16.05,0,3.95)
 crown.rotation.y=pi/2
 put(crown,polar([[2,.02],[2.75,-.2]]),MAT.darkVoid)
 put(crown,polar([[1.95,.7],[1.95,-.6]]),steel)
 nut(crown,10,2.6,between([[1.72,2.78],[1.86,2.86],[2.08,2.82],[2.46,2.3],[2.75,1.7],[2.75,1],[2.42,.25],[2.1,-.1],[1.8,-.2]],6),steel,pi/10)
 put(crown,polar([[1.5,2.5],[1.72,2.78]]),steel)
 gem(crown,1.55,stones().sapphire,.1).position.z=2.5
}
const wall=once(()=>sharedStd({color:0xe4e5e7,roughness:.2,metalness:.5,envMapIntensity:1}))

/* ---------- Dial ---------- */

const RADIUS=12.52,DIAL=7,WAVES=120,ENGRAVED=7.12
/** How far a groove has turned clockwise at a radius. */
const swirl=(r:number)=>.0046*r*r
function guilloche(relief:boolean,size:number){
 const image=new ImageData(size,size),scale=size/2/RADIUS
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const x=(i+.5)/scale-RADIUS,y=RADIUS-(j+.5)/scale,r=hypot(x,y),k=(j*size+i)*4
  if(r>7.5)continue
  const turn=(Math.atan2(x,y)-swirl(r))/tau*WAVES,phase=turn-Math.floor(turn)
  // Each groove rises slowly and falls steeply. Near the middle they are finer than a pixel.
  const share=min(1,r/2.2),wave=(phase<.68?phase/.68:(1-phase)/.32)
  // The grooves end in teeth, where the tool left the dial.
  const end=ENGRAVED-.2*wave
  const v=relief?(r<end?150+(wave-.5)*150*share:r<7.4?82:215):(r<end?232+(wave-.5)*34*share:r<7.4?224:236)
  image.data.set([v,v,v,255],k)
 }
 return image
}
const lay=(c:CanvasRenderingContext2D,relief:boolean)=>{
 const size=2048,layer=document.createElement('canvas')
 layer.width=layer.height=size
 layer.getContext('2d')!.putImageData(guilloche(relief,size),0,0)
 c.save();c.scale(2*RADIUS/size,2*RADIUS/size);c.drawImage(layer,-size/2,-size/2);c.restore()
}
const faces=once(()=>{
 const bumpMap=dialCanvas(2048,RADIUS,c=>{
  c.fillStyle='#d7d7d7';c.fillRect(-13,-13,26,26)
  lay(c,true)
 })
 bumpMap.colorSpace=T.NoColorSpace
 const map=dialCanvas(2048,RADIUS,c=>{
  c.fillStyle='#ececec';c.fillRect(-13,-13,26,26)
  const random=seeded(278608)
  for(let i=0;i<9000;i++){
   c.fillStyle=random()<.5?'rgba(255,255,255,.3)':'rgba(120,120,124,.06)'
   c.fillRect(random()*26-13,random()*26-13,.05,.05)
  }
  lay(c,false)
  c.strokeStyle='#141414';c.lineWidth=.075;c.beginPath();c.arc(0,0,11.72,0,tau);c.stroke()
  c.fillStyle='#141414'
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*tau/60)
   if(i===0)for(const x of [-.56,.06])c.fillRect(x,-12.24,.5,.52)
   else if(i%5===0)c.fillRect(-.26,-12.24,.52,.52)
   else{c.beginPath();c.roundRect(-.052,-12.2,.104,.36,.05);c.fill()}
   c.restore()
  }
  const font='500 .44px Arial, Helvetica, sans-serif'
  along(c,'SWISS',205.5,195,12.3,font);along(c,'MADE',165,154.5,12.3,font)
  c.fillStyle='#181c4a'
  c.save();c.translate(.02,-4.3);c.scale(.985,.985);c.fill(new Path2D(CHOPARD),'evenodd');c.restore()
  c.fill(new Path2D(AUTOMATIC),'evenodd')
 })
 return {
  dial:sharedStd({map,bumpMap,bumpScale:1.75,roughness:.42,metalness:.12,envMapIntensity:.42}),
  // Silver-plated and matt, with a polished edge.
  figure:[sharedStd({color:0xd0d0d3,roughness:.46,metalness:.12,envMapIntensity:.5}),soft],
  blade:sharedStd({color:0xd9d9db,roughness:.32,metalness:.36,envMapIntensity:.7})
 }
})

/** An outline from its corners, clockwise. The third number is how deep the edge to the next corner curves in. */
const outline=(points:[number,number,number?][]):Pair[]=>points.flatMap(([x,y,bend=0],i)=>{
 const [u,v]=points[(i+1)%points.length]
 if(!bend)return [[x,y] as Pair]
 const l=hypot(u-x,v-y),nx=(v-y)/l,ny=(x-u)/l
 return Array.from({length:12},(_,k):Pair=>{const t=k/12,h=4*bend*t*(1-t);return [lerp(x,u,t)+nx*h,lerp(y,v,t)+ny*h]})
})
const FIGURES=[
 // XII
 [[-2.85,10.98],[-2,11.21,.04],[-1.46,10.03,.04],[-.97,11.34],[.1,11.4,.13],[-1.02,9.57,.1],[0,8.01],[-.97,7.96,.03],[-1.46,9.14,.05],[-2.02,7.73],[-3.12,7.35,.14],[-1.92,9.55,.08]],
 [[.35,11.36],[1.39,11.28,.24],[1.35,7.91],[.4,7.96,.23]],
 [[1.64,11.26],[2.62,11.02,.26],[2.66,7.54],[1.66,7.86,.24]],
 // III
 [[7.77,1.87,.24],[11.25,1.87],[11.36,.9,.26],[7.9,.92]],
 [[7.96,.53,.22],[11.42,.53],[11.42,-.56,.24],[7.96,-.57]],
 [[7.92,-.94,.25],[11.36,-.94],[11.27,-1.93,.25],[7.75,-1.93]],
 // VI
 [[-2.29,-7.66],[-1.22,-7.91,.04],[-.85,-9.9,.04],[-.31,-8.01],[.65,-8.01,.16],[-.45,-11.3],[-1.15,-11.3,.16]],
 [[.94,-7.97],[1.91,-7.79,.22],[1.85,-11.2],[.95,-11.35,.2]],
 // IX
 [[-11.1,2.19,.08],[-9.44,1.1,.08],[-7.56,2.32],[-7.81,1.1,.04],[-9.1,.69,.04],[-7.9,.08],[-7.9,-.7,.08],[-9.54,.25,.08],[-11.3,-.75],[-11.31,.14,.03],[-10,.75,.04],[-11.25,1.26]],
 [[-11.29,-1.1,.24],[-7.87,-1.15],[-7.71,-2.12,.24],[-11.18,-2.09]]
] as [number,number,number?][][]
const BATON:[number,number,number?][]=[[-.4,10.82],[.4,10.82,.13],[.36,8.46],[-.36,8.46,.13]]

function buildDial(root:T.Group){
 const p=groupAt(root,0,0,DIAL),{dial,figure,blade}=faces(),{diamond}=stones()
 put(p,new T.CircleGeometry(RADIUS,192),dial)
 for(const f of FIGURES)put(p,shapeWithHoles(outline(f).reverse(),[],.13,.035),figure)
 for(let i=1;i<12;i++)if(i%3)put(groupAt(p,0,0,0,-i*tau/12),shapeWithHoles(outline(BATON).reverse(),[],.13,.035),figure)

 // A chrome pipe carries the hands.
 put(p,polar([[.98,.36],[1.02,.3],[1.02,0]]),steel)
 for(const [name,z,angle,points] of [
  ['hour',.42,55.9,[[.44,.6],[.5,1.4],[.6,3.6],[.68,5.5],[.66,6.2],[.45,7.1],[.2,7.75],[.015,8.12]]],
  ['minute',.78,-49.9,[[.42,.6],[.5,1.8],[.56,4.6],[.63,7.9],[.62,8.9],[.44,9.95],[.2,10.7],[.015,11.12]]]
 ] as [ 'hour'|'minute',number,number,Pair[]][]){
  const g=handAt(p,name,z,angle*pi/180)
  // Pressed with a soft crown across the blade.
  const half=smooth(points,8),n=half.length-1
  put(g,grid(16,n,(u,v)=>{const [w,y]=half[round(v*n)],x=2*u-1;return [x*w,y,.09+.045*sqrt(max(0,1-x*x*.8))]}),blade)
  slab(g,mirror(half),hand,.02,.05,.012)
  put(g,polar([[0,.24],[.7,.24],[.84,.2],[.88,.12],[.88,-.04]]),blade)
 }
 const s=handAt(p,'seconds',1.18,-223.1*pi/180)
 slab(s,mirror([...smooth([[.02,-5.3],[.2,-5.02],[.42,-4.6],[.36,-4.1],[.09,-3.7]],6),[.085,-.3],[.075,12.15],[.03,12.28]]),hand,0,.07,.018)
 put(s,polar([[0,.2],[.55,.2],[.66,.15],[.68,.06],[.68,-.05]]),blade)
 wire(s,steel,.24,.045,.2);coin(s,MAT.darkVoid,.17,.2,.01);coin(s,steel,.1,.2,.05)

 // Five diamonds roll between two sapphire crystals. At rest they lie side by side at the bottom.
 for(const [i,at] of [-26.2,-12,2.3,16.6,31].entries()){
  const g=groupAt(p,11.18*sin(at*pi/180),-11.18*cos(at*pi/180),1.62)
  put(g,polar([[1.06,.92],[1.1,.96],[1.17,.95],[1.27,.89],[1.325,.79],[1.325,.12],[1.2,0]]),soft)
  put(g,polar([[1,.7],[1.06,.92]]),steel)
  coin(g,steel,1.1,.05,.45)
  gem(g,1.05,diamond,i*.37).position.z=.76
 }
}

/* ---------- Case back ---------- */

const grey='#5d5d60'
const marks=once(()=>({
 back:engraving(31,31,c=>{
  c.fillStyle=grey;c.fill(new Path2D(HAPPY_SPORT),'evenodd')
  c.strokeStyle=grey;c.lineWidth=.13
  for(const s of [-1,1]){c.save();c.rotate(s*.665);c.translate(0,-13.25);for(const x of [0,s*.32]){c.beginPath();c.moveTo(x,-.36);c.lineTo(x-s*.24,0);c.lineTo(x,.36);c.stroke()}c.restore()}
  c.save();c.translate(13.45,-.35);c.rotate(pi/2);c.scale(.72,.72);c.fill(new Path2D(CHOPARD),'evenodd');c.restore()
 }),
 buckle:engraving(12.4,4.4,c=>{
  // The outline of the letters is cut, not their inside.
  c.scale(1.45,1.16);c.strokeStyle='#4c4c4f';c.lineWidth=.05;c.stroke(new Path2D(CHOPARD))
  c.fillStyle='rgba(120,120,124,.35)';c.fill(new Path2D(CHOPARD),'evenodd')
 }),
 // Seen through the glass: bridges, balance, and the rotor over the lower half.
 movement:sharedStd({roughness:.36,metalness:.45,envMapIntensity:.62,map:canvasTex(1024,1024,c=>{
  const R=9.95,random=seeded(901)
  c.translate(512,512);c.scale(512/R,512/R)
  const disc=(x:number,y:number,r:number,color:string)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
  const ring=(x:number,y:number,r:number,w:number,color:string)=>{c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,tau);c.stroke()}
  const screw=(x:number,y:number,r:number,turn:number)=>{
   disc(x,y,r+.1,'#3c3c3f');disc(x,y,r,'#e6e6e8')
   c.save();c.translate(x,y);c.rotate(turn);c.fillStyle='#39393c';c.fillRect(-r,-r*.13,2*r,r*.26);c.restore()
  }
  const stripes=(paths:Path2D)=>{
   c.save();c.clip(paths);c.rotate(-.72)
   for(let y=-12;y<12;y+=1.55){
    const g=c.createLinearGradient(0,y,0,y+1.55)
    for(const [at,color] of [[0,'#808084'],[.3,'#b5b5b8'],[.62,'#ececee'],[.9,'#d2d2d5'],[1,'#808084']] as const)g.addColorStop(at,color)
    c.fillStyle=g;c.fillRect(-12,y,24,1.56)
   }
   for(let i=0;i<900;i++){
    c.fillStyle=random()<.5?'rgba(255,255,255,.12)':'rgba(40,40,44,.08)';c.fillRect(random()*24-12,random()*24-12,2+random()*3,.03)
   }
   c.restore()
  }
  disc(0,0,R,'#77777b')
  const bridge=new Path2D('M-8.6 .8L-6.9 -5.2Q-4 -8.1 -1.8 -8.2L-1.2 -5.4Q3 -3.4 7.4 -4.6L8 .8Z')
  stripes(bridge);c.strokeStyle='#4a4a4d';c.lineWidth=.12;c.stroke(bridge)
  for(const [x,y] of [[-5.4,-7.3],[-2.9,-8.6],[.35,-9],[8.6,-3.4]])screw(x,y,.46,x+y)
  screw(8.9,-1.7,.75,1.1)
  // Balance with its cock.
  disc(3.4,-5.2,3.35,'#4b4b4f');ring(3.4,-5.2,3.05,.5,'#d9a93d')
  c.strokeStyle='#d9a93d';c.lineWidth=.5
  for(let i=0;i<3;i++){c.beginPath();c.moveTo(3.4,-5.2);c.lineTo(3.4+3*sin(i*tau/3+.3),-5.2-3*cos(i*tau/3+.3));c.stroke()}
  const cock=new Path2D('M-1.3 -7.7Q-1.2 -5.6 .6 -5.5L2.2 -4.6L3.6 -6.4L1.6 -7.2L.4 -8.2Z')
  c.fillStyle='#c2c2c5';c.fill(cock);c.lineWidth=.08;c.strokeStyle='#4a4a4d';c.stroke(cock);screw(.1,-7,.62,.8)
  disc(3.4,-5.2,1.5,'#cfcfd2');disc(3.4,-5.2,1.15,'#d9a93d');disc(3.4,-5.2,.45,'#a31f56')
  disc(-3.6,-4.1,.42,'#521336')
  c.fillStyle='#1b1f4e'
  along(c,'CHOPARD',-71,-24,6.45,'600 1.02px Arial, Helvetica, sans-serif')
  const rotor=new Path2D('M-9.75 .75L-9.4 .75A9.4 9.4 0 0 0 9.4 -.2L9.75 -.2A9.75 9.75 0 0 1 -9.75 .75Z')
  const field=new Path2D('M-9.5 .75L-3.5 .75A3.55 3.55 0 0 1 3.55 -.2L9.5 -.2A9.5 9.5 0 0 1 -9.5 .75Z')
  c.fillStyle='rgba(20,20,22,.4)';c.fillRect(-9.8,.45,6.4,.35);c.fillRect(3.4,-.5,6.4,.35)
  stripes(field);c.fillStyle='#a9a9ac';c.fill(rotor);c.strokeStyle='#5a5a5d';c.lineWidth=.07;c.stroke(field)
  disc(0,0,3.75,'#3c3c3f');disc(0,0,3.6,'#b9b9bc');ring(0,0,3.35,.16,'#66666a')
  const shine=c.createConicGradient(0,0,0)
  for(let i=0;i<=8;i++)shine.addColorStop(i/8,i%2?'#e9e9eb':'#9a9a9e')
  c.fillStyle=shine;c.beginPath();c.arc(0,0,3,0,tau);c.fill();ring(0,0,3,.12,'#47474a')
  for(let i=0;i<3;i++)screw(1.1*sin((i*2+1)*pi/3),-1.1*cos((i*2+1)*pi/3),.44,i*1.3)
  disc(0,0,.42,'#5a1a4c')
  c.fillStyle='#1b1f4e'
  c.save();c.translate(.05,5.55);c.scale(1.7,1.7);c.fill(new Path2D(CHOPARD),'evenodd');c.restore()
 })})
}))

function buildBack(root:T.Group){
 const b=groupAt(root)
 b.rotation.y=pi
 const cone=(r:number)=>r<11.9?-.02:-.02-(r-11.9)*.46
 put(b,new T.CircleGeometry(9.98,96),marks().movement,0,0,-1.15)
 put(b,polar([[9.95,-1.15],[9.95,-1],[11.2,-.32]]),satin)
 put(b,polar([[0,-.06],[11.25,-.09]]),MAT.crystal).renderOrder=1
 put(b,polar([[11.2,-.3],[11.24,-.06],[11.4,0],[11.72,0],[11.9,-.06]]),steel)
 put(b,polar([[11.9,-.06],...[12.2,13,14,14.95].map((r):Pair=>[r,cone(r)])]),turned)
 put(b,polar([[14.95,cone(14.95)],[15.08,-1.55],[15.1,-2],[14.5,-2.1],[14.4,-2.7]]),steel)
 const plate=grid(128,12,(u,v)=>{const r=lerp(11.95,14.9,v);return [r*sin(u*tau),r*cos(u*tau),cone(r)+.012]}),{uv,position}=plate.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/31,.5+position.getY(i)/31)
 put(b,plate,marks().back)
 for(let i=0;i<6;i++){
  // Each head lies in a notch that is open to the edge.
  const g=groupAt(groupAt(b,0,0,0,i*tau/6),0,14.05,cone(14.05))
  g.rotation.x=-.43
  const notch=new T.Shape()
  notch.absarc(0,0,.76,pi,tau);notch.lineTo(.76,.88);notch.lineTo(-.76,.88);notch.closePath()
  put(g,new T.ShapeGeometry(notch,20),slotted(),0,0,.016)
  coin(g,MAT.darkVoid,.66,.02,.008)
  put(g,polar([[0,.12],[.48,.12],[.57,.08],[.6,.02]]),soft)
  box(g,MAT.darkVoid,0,0,.118,1.08,.13,.02,.005).rotation.z=.6+i*1.1
 }
}
const slotted=once(()=>sharedStd({color:0x9b9ca0,roughness:.4,metalness:.6,envMapIntensity:.6}))

/* ---------- Strap ---------- */

const LEATHER=['alligator',768,1536] as const
/** Glossy navy alligator, sewn in a lighter blue. One tile is 16 by 45 mm. */
const strap=once(()=>{
 const w=768,h=1536
 const paint=(relief:boolean)=>canvasTex(w,h,c=>{
  layPattern(c,LEATHER,true)
  // The shared pattern is grey relief. Its creases keep more of the blue than the plates.
  if(!relief){
   c.globalCompositeOperation='multiply';c.fillStyle='#161f45';c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over'
  }
  for(const x of [104,664])for(let y=0;y<h;y+=80){
   c.fillStyle=relief?'rgba(0,0,0,.5)':'rgba(6,8,26,.8)';c.fillRect(x-10,y,20,80)
   c.fillStyle=relief?'#d8d8d8':'#33458c';c.beginPath();c.roundRect(x-7,y+7,14,66,7);c.fill()
  }
 })
 const map=paint(false),bumpMap=paint(true)
 bumpMap.colorSpace=T.NoColorSpace
 for(const t of [map,bumpMap]){t.wrapT=T.RepeatWrapping;t.repeat.set(1,1.65)}
 return sharedStd({map,bumpMap,bumpScale:1.5,roughness:.36,envMapIntensity:.62,side:T.DoubleSide})
})
const lining=once(()=>{
 const map=canvasTex(512,320,c=>{
  c.fillStyle='#cdbcb6';c.fillRect(0,0,512,320)
  const random=seeded(1614)
  for(let i=0;i<1500;i++){c.fillStyle='rgba(120,92,84,.16)';c.fillRect(random()*512,random()*320,2,2)}
  for(const x of [44,468])for(let y=0;y<320;y+=80){c.fillStyle='#a08d88';c.beginPath();c.roundRect(x-4,y+12,8,56,4);c.fill()}
 })
 map.wrapT=T.RepeatWrapping
 return sharedStd({map,roughness:.75,envMapIntensity:.4,side:T.DoubleSide})
})
/** A broad bar with the signature on two slim arms that spread in a gentle curve. */
const frame={reach:4.4,shape(inner:number){
 const out=inner+1.5,right:Pair[]=[[out-.3,-6.1],...smooth([[out-.12,-4],[out,-1.5],[out-.1,3],[out-.4,6.6],[out-.75,7.65]],6),...smooth([[out-1.3,7.86],[4,8.05],[0,8.12]],5)]
 const hole:Pair[]=[[0,4.25],[inner-1,3.95],[inner-.25,3.7],[inner,3.2],[inner,-6.1]]
 const ring=[...right,...right.slice(0,-1).reverse().map(([x,y]):Pair=>[-x,y]),...[...hole].reverse().map(([x,y]):Pair=>[-x,y]),...hole.slice(1)]
 const s=new T.Shape(ring.map(p=>new T.Vector2(...p)))
 s.closePath()
 return s
}}

function happySport(a:number,b:number){
 const root=new T.Group()
 housing(root);buildBack(root);buildDial(root)
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,BAR,3.5,1.25)),width:15.75,buckleWidth:14,thick:2.35,padding:.35,rolled:true,material:strap(),lining:lining(),
  loops:[13.6,18.8],holes:{pitch:6.1,before:3,after:2,shape:()=>new T.CircleGeometry(.85,24)},
  buckle:{metal:steel,bow:()=>0,bar:3.9,depth:1.9,prong:1.75,frame,mark:{material:marks().buckle,w:12.4,h:4.4,y:6.42}}
 }))
 return root
}

export const models:Models={
 'chopard-happy-sport-33':happySport
}
export const prepare:Prepare=()=>needsPaint(strap().map)?preparePattern(LEATHER):undefined
