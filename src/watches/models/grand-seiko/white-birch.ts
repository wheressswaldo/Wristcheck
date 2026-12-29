import * as T from 'three'
import {evolutionNine} from '../../bracelet-styles.ts'
import {drawSignature,emblem} from '../../brands/grand-seiko.ts'
import {calendarTex,figures} from '../../calendar.ts'
import {traced} from '../../case.ts'
import {inscription} from '../../dial-print.ts'
import {coin,facets,facing,flutes,grid,groupAt,handAt,mirror,polar,put,slab,tau} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {MAT,canvasTex,dialCanvas,needsPaint,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {layPattern,preparePattern} from '../../patterns.ts'
import {LINES,NAME} from '../../print/white-birch-print.ts'
import {fitBand} from '../../wrist.ts'
import type {Models,Prepare} from '../../index.ts'

const {sin,cos,sqrt,PI:pi,max,min}=Math
const {lerp}=T.MathUtils

// Grand Seiko Evolution 9 "White Birch", SLGH031. The plan comes from the maker's straight photo at 18.5 px/mm and
// a dial macro at 55 px/mm. Width, length and height are published, heights of single parts are read from oblique photos.
const DIAL_Z=8.6,DISC=14.45,RING=15.36,BEZEL=19.4
const satin=metal('steel','satin'),polish=metal('steel','polish'),hand=metal('steel','hand'),soft=metal('steel','soft'),frosted=metal('steel','frosted')
const wall=sharedStd({color:0xc9cccf,metalness:.35,roughness:.4,envMapIntensity:.9})

/** Tell the metal that these faces look past the wrist and not at it. */
function lookOut(g:T.BufferGeometry){
 const n=g.attributes.normal,out=new Float32Array(n.count*3)
 for(let i=0;i<n.count;i++)out.set([n.getX(i)*.7,n.getY(i)*.7,.7],i*3)
 return g.setAttribute('outward',new T.BufferAttribute(out,3))
}

/** Turn the normals of cut faces no further than `tilt` degrees from the dial, where polished steel is bright from the front. */
function lit(mesh:T.Mesh,tilt:number){
 const n=mesh.geometry.attributes.normal
 for(let i=0;i<n.count;i++){
  const flat=Math.hypot(n.getX(i),n.getY(i)),a=min(tilt*pi/180,Math.atan2(flat,Math.abs(n.getZ(i))))
  if(flat>1e-6)n.setXYZ(i,n.getX(i)/flat*sin(a),n.getY(i)/flat*sin(a),cos(a))
 }
}

/** Lean the normals of level faces toward 12 o'clock or the tip of a hand, where the light comes from in photos. */
function lean(mesh:T.Mesh,tilt=26){
 const n=mesh.geometry.attributes.normal
 for(let i=0;i<n.count;i++)if(Math.abs(n.getZ(i))>.99)n.setXYZ(i,0,sin(tilt*pi/180),cos(tilt*pi/180))
}

/* ---------- Case ---------- */

// Lines along a lug as half widths by Y: the end of the inner facet, the start of the outer one, and the outline.
const LUG=11.02,CLIP=17.4
const facetIn=(y:number)=>LUG+.1+max(0,23.3-y)*.196
const facetOut=traced([[0,18.5],[5,17.75],[10.4,16.3],[15.9,14.78],[18.4,14],[22.7,12.55],[23.6,12.2]])
const outline=traced([[0,20],[2,19.85],[4.2,19.5],[6.4,18.98],[8.5,18.3],[10.8,17.52],[13,16.68],[15.2,15.88],[17.4,15.05],[19.5,14.27],[21.8,13.4],[23.6,12.75]])
const top=traced([[0,8.55],[6,8.3],[11,7.6],[16,6.2],[20,4.85],[23.5,3.6]])
const low=traced([[0,2.3],[8,1.95],[14,1.25],[19,.45],[23.5,-.35]])
/** How far the flat cut at the end reaches at each distance from the middle. */
const end=(x:number)=>23.5-.52*(x-LUG)

function buildLugs(root:T.Object3D){
 const start=(y:number)=>max(LUG,sqrt(max(0,CLIP*CLIP-y*y)))
 // Every line runs from the middle of the case to the cut, so neighbouring faces share their points.
 const line=(x:(y:number)=>number,z:(y:number)=>number,short=.55)=>{
  let stop=23
  for(let i=0;i<6;i++)stop=end(x(stop))
  stop-=short
  return (t:number):Point=>{const y=stop*t;return [x(y),y,z(y)]}
 }
 const inner=(y:number)=>max(start(y),facetIn(y)),outer=(y:number)=>max(facetOut(y),inner(y))
 const drop=(y:number)=>.8*max(0,outline(y)-outer(y))
 const lines=[
  line(start,y=>top(y)-.45*(inner(y)-start(y))),
  line(inner,top),line(outer,top),line(outline,y=>top(y)-drop(y)),
  line(y=>outline(y)-.1,low,0),line(start,low,0)
 ]
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const turn=([x,y,z]:Point):Point=>[sx*x,sy*y,z]
  const strip=(i:number,j:number,out:Point,material:T.Material,n=3)=>{
   const g=facing(grid(n,72,(u,t)=>{const p=lines[i](t),q=lines[j](t);return turn(p.map((v,k)=>lerp(v,q[k],u)) as Point)}),turn(out))
   put(root,material===polish?lookOut(g):g,material)
  }
  strip(0,1,[-.4,0,1],polish);strip(1,2,[0,0,1],satin);strip(2,3,[1,0,1],polish);strip(3,4,[1,0,0],satin,6)
  strip(4,5,[0,0,-1],satin,4);strip(5,0,[-1,0,0],satin)
  // The end: a polished chamfer over an upright face.
  const at=lines.map(l=>l(1)),cut=[0,1,2,3].map(i=>{const [x,,z]=at[i];return [x,end(x),z-.75] as Point})
  const flat=(points:Point[],out:Point,material:T.Material)=>{
   const g=new T.BufferGeometry(),p:number[]=[]
   for(let i=2;i<points.length;i++)p.push(...turn(points[0]),...turn(points[i-1]),...turn(points[i]))
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2))
   g.setIndex(p.map((_,i)=>i).slice(0,p.length/3));g.computeVertexNormals()
   put(root,material===polish?lookOut(facing(g,turn(out))):facing(g,turn(out)),material)
  }
  for(let i=0;i<3;i++)flat([at[i],at[i+1],cut[i+1],cut[i]],[0,1,1],polish)
  flat([cut[0],cut[1],cut[2],cut[3],at[4],at[5]],[0,1,0],polish)
  flat([at[3],cut[3],at[4]],[1,0,0],satin);flat([at[0],cut[0],at[5]],[-1,0,0],satin)
  // Hole of the spring bar.
  const y=21.35,hole=groupAt(root,sx*(outline(y)-.02),sy*y,1.75)
  hole.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(sx*.93,sy*.36,0).normalize())
  coin(hole,MAT.darkVoid,.4,.02,.01)
 }
}

function buildCase(root:T.Object3D){
 buildLugs(root)
 // Body between the lugs, then the two steps under the bezel.
 put(root,polar([[17.1,.5],[17.35,1.3],[18.2,2.1],[18.35,3],[18.35,7.9],[17,8.3]]),satin)
 put(root,polar([[16.86,10.96],[18.14,10.78]]),satin)
 put(root,lookOut(polar([[18.14,10.78],[BEZEL-.08,9.72],[BEZEL,9.6]])),polish)
 put(root,lookOut(polar([[BEZEL,9.6],[BEZEL,9.2],[BEZEL-.12,9.08]])),polish)
 put(root,polar([[BEZEL-.12,9.08],[18.85,9.02],[18.85,8.35],[18.2,8.2]]),polish)
 put(root,polar([[16.6,10.3],[16.7,10.9],[16.86,10.96]]),polish)
 // Wall around the dial, up to the box sapphire.
 put(root,polar([[RING,DIAL_Z+.32],[15.75,9.5],[16.1,9.95],[16.3,9.9],[16.6,10.3]]),wall).receiveShadow=false
 put(root,grid(224,24,(u,v)=>[16.62*v*sin(u*tau),16.62*v*cos(u*tau),11.7-.16*v*v-.3*v**22]),MAT.crystal).renderOrder=1
 put(root,polar([[16.62,11.24],[16.62,10.4]]),MAT.crystal).renderOrder=1

 const crown=groupAt(root,19.45,0,5.55)
 crown.rotation.y=pi/2
 put(crown,polar([[2.2,-1],[2.2,.35]]),polish)
 flutes(crown,27,[
  {valley:[2.6,.12],ridge:[2.7,.12]},{valley:[2.88,.42],ridge:[3.34,.5]},
  {valley:[2.88,2.75],ridge:[3.34,2.6]},{valley:[2.75,3],ridge:[2.8,3]}
 ],polish)
 put(crown,polar([[2.75,3],[2.72,3.24],[2.6,3.32],[2.42,3.32],[2.36,3.14],[0,3.14]]),polish)
 const mark=emblem(crown,3.1,2.6,.18,polish)
 mark.position.z=3.12;mark.rotation.z=pi/2
}

/* ---------- Back ---------- */

const WINDOW=13.75,BACK=17.1
/** Letters on a circle. Angles run clockwise from 12 o'clock as seen from the back. */
function arc(c:CanvasRenderingContext2D,text:string,middle:number,r:number,step:number,inward=false){
 c.save();c.textAlign='center';c.textBaseline='middle'
 for(const [i,l] of [...text].entries()){
  c.save();c.rotate((middle+(inward?-1:1)*(i-(text.length-1)/2)*step)*pi/180);c.translate(0,-r)
  if(inward)c.rotate(pi)
  c.fillText(l,0,0);c.restore()
 }
 c.restore()
}
const backMark=once(()=>sharedStd({
 transparent:true,metalness:.4,roughness:.5,envMapIntensity:.55,polygonOffset:true,polygonOffsetFactor:-2,
 map:dialCanvas(2048,BACK,c=>{
  const words=()=>{
   c.font='600 1.05px Arial, sans-serif'
   arc(c,'WATER RESIST 10BAR',305,15.6,2.72);arc(c,'ST.STEEL',65,15.6,3.4)
   arc(c,'MADE IN JAPAN A',125,15.6,2.95,true);arc(c,'9SA5-00N0',245,15.6,3.4,true)
   c.font='1.4px Arial, sans-serif';arc(c,'000001',185,15.6,5.4,true)
  }
  c.save();c.translate(.05,.05);c.fillStyle='#f3f3f1';words();c.restore()
  c.fillStyle='#707173';words()
  // Six slots for the key.
  for(let i=0;i<6;i++){
   c.save();c.rotate((335+60*i)*pi/180)
   const g=c.createLinearGradient(-1,0,1,0);g.addColorStop(0,'#3f4042');g.addColorStop(.3,'#8d8e90');g.addColorStop(1,'#d9d9d8')
   c.fillStyle=g;c.fillRect(-1,-17.1,2,1.9);c.restore()
  }
 })
}))
/** Calibre 9SA5 under its rotor. The strokes are placed as in the maker's photo, which is turned by 45 degrees. */
const calibre=once(()=>sharedStd({metalness:.6,roughness:.34,envMapIntensity:.95,map:dialCanvas(2048,WINDOW,c=>{
 const random=seeded(95),k=13.75/300
 const ball=(x:number,y:number,r:number,fill:string,rim='#55575a')=>{c.beginPath();c.arc(x*k,y*k,r,0,tau);c.fillStyle=fill;c.fill();c.lineWidth=.09;c.strokeStyle=rim;c.stroke()}
 const ring=(x:number,y:number,r:number,w:number,tone:string)=>{c.beginPath();c.arc(x*k,y*k,r,0,tau);c.lineWidth=w;c.strokeStyle=tone;c.stroke()}
 c.fillStyle='#77797c';c.fillRect(-14,-14,28,28)
 c.save();c.rotate(-pi/4)
 // Bridges with broad stripes.
 c.save();c.beginPath();c.arc(0,0,12.6,0,tau);c.clip()
 for(let x=-14;x<14;x+=1.75){
  const g=c.createLinearGradient(x,0,x+1.75,0);g.addColorStop(0,'#f1f1f0');g.addColorStop(.75,'#c3c5c8');g.addColorStop(1,'#9b9da1')
  c.fillStyle=g;c.save();c.transform(1,0,-.12,1,0,0);c.fillRect(x,-15,1.77,30);c.restore()
 }
 c.restore()
 // Outer plate with the screws that carry it.
 c.strokeStyle='#c9cbcd';c.lineWidth=1.5;c.beginPath();c.arc(0,0,12.9,0,tau);c.stroke()
 for(const a of [-32,-19,-7,6,17,75,88,102,116])ball(sin(a*pi/180)*272,-cos(a*pi/180)*272,.62,'#b9bbbd','#3c3e40')
 // The well of the balance and the wheels at the left.
 c.save();c.beginPath();c.arc(122*k,-108*k,4.9,0,tau);c.clip();c.fillStyle='#45413b';c.fillRect(-14,-14,28,28)
 for(let i=0;i<40;i++)ring(122,-108,.4+i*.1,.03,'#8c7a55')
 ring(122,-108,3.9,.55,'#d8a640');ring(122,-108,4.25,.14,'#f5dc9a')
 c.strokeStyle='#d8a640';c.lineWidth=.42
 for(const a of [.5,2.07]){c.beginPath();c.moveTo(122*k-3.9*cos(a),-108*k-3.9*sin(a));c.lineTo(122*k+3.9*cos(a),-108*k+3.9*sin(a));c.stroke()}
 c.restore()
 c.strokeStyle='#dcdddf';c.lineWidth=2.1;c.lineCap='round';c.beginPath();c.moveTo(4*k,-150*k);c.quadraticCurveTo(60*k,-150*k,125*k,-112*k);c.stroke();c.lineCap='butt'
 ball(125,-110,.95,'#c9a24a');ball(125,-110,.5,'#c02a72')
 for(const [x,y,r] of [[-125,-32,1.55],[-90,-150,1.2]]){ring(x,y,r,.5,'#c99a3c');ring(x,y,r*.5,.16,'#8d6b28')}
 c.strokeStyle='#4b4d50';c.lineWidth=.32
 for(const d of ['M-190 -170L-150 -60L-60 30','M120 40Q150 60 170 95L255 130','M190 -30L262 -22','M20 -215L30 -130'])c.stroke(new Path2D(d.replace(/-?\d+/g,n=>String(+n*k))))
 for(const [x,y,r] of [[-75,-162,.42],[-75,-117,.42],[-25,-127,.42],[-15,-79,.4],[-110,-44,.42],[-162,-77,.42],[133,58,.42],[-180,50,.85],[-5,170,.85],[133,123,.75]]){ball(x,y,r,'#a3135f','#e6e6e6');ball(x-3,y-3,r*.35,'#d987b1','#a3135f')}
 // Name on the bridge below the rotor's window.
 c.save();c.rotate(-140*pi/180);c.translate(0,-7);c.rotate(pi);c.fillStyle='#b98a2c'
 drawSignature(c,'GS',-1.1,2.1,1.7);drawSignature(c,'Grand Seiko',.9,6.6,1.25);c.restore()
 c.restore()

 // Rotor: a heavy frosted rim, two arms and the bearing. Its middle hangs just past six.
 const from=103*pi/180-pi/2,to=268*pi/180-pi/2,sector=(r0:number,r1:number,fill:string)=>{c.beginPath();c.arc(0,0,r1,from,to);c.arc(0,0,r0,to,from,true);c.closePath();c.fillStyle=fill;c.fill()}
 c.save();c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=30;sector(9.5,13.5,'#d5d6d7');c.restore()
 sector(9.75,13.25,'#e9e9e8');sector(10,12.75,'#a9abad')
 for(let i=0;i<9000;i++){const r=lerp(10,12.7,random()),a=lerp(from,to,random());c.fillStyle=random()>.5?'rgba(255,255,255,.35)':'rgba(70,72,76,.3)';c.fillRect(r*cos(a),r*sin(a),.07,.07)}
 c.fillStyle='#f6f6f4';c.font='600 1.5px Georgia, serif';arc(c,'HI-BEAT 36000 POWER RESERVE 80 HOURS',185.5,11.35,4.35,true)
 for(const a of [from,to]){
  c.save();c.rotate(a);const g=c.createLinearGradient(0,-1,0,1);g.addColorStop(0,'#f2f2f1');g.addColorStop(1,'#a7a9ab');c.fillStyle=g
  c.beginPath();c.moveTo(2,-1.5);c.quadraticCurveTo(5,-.5,9.9,-.75);c.lineTo(13.4,-.75);c.lineTo(13.4,.75);c.lineTo(9.9,.75);c.quadraticCurveTo(5,.5,2,1.5);c.closePath();c.fill();c.strokeStyle='#6d6f72';c.lineWidth=.06;c.stroke();c.restore()
 }
 ball(0,0,3.3,'#d9dadb');ball(0,0,2.5,'#a5a7aa');ball(0,0,1.75,'#e4e4e4');ball(0,0,.8,'#bfc1c3');ball(0,0,.35,'#77797b')
 // The lion's ring printed inside the sapphire.
 c.globalAlpha=.3;c.strokeStyle='#fff';c.lineWidth=1.1;c.beginPath();c.arc(0,0,5.6,0,tau);c.stroke();c.globalAlpha=1
})}))
function buildBack(root:T.Object3D){
 put(root,polar([[WINDOW,.45],[WINDOW,.12],[WINDOW+.25,0],[16.6,0],[BACK,.2],[BACK,.6]]),satin)
 put(root,new T.CircleGeometry(WINDOW,128).rotateY(pi),calibre(),0,0,.4)
 put(root,new T.RingGeometry(WINDOW+.25,16.6,128).rotateY(pi),backMark(),0,0,-.012).castShadow=false
}

/* ---------- Dial ---------- */

const S=2048,pattern=['birch',S,S/2/RING] as const
let painted:T.Texture|undefined
const dial=once(()=>{
 const layer=(relief:boolean)=>canvasTex(S,S,c=>{
  c.setTransform(S/2/RING,0,0,S/2/RING,S/2,S/2)
  layPattern(c,pattern,relief)
  // A smooth flange carries the minutes.
  c.fillStyle=relief?'#a8a8a8':'#f3f4f4'
  c.beginPath();c.arc(0,0,RING+.2,0,tau);c.arc(0,0,DISC,0,tau,true);c.fill()
  if(relief)return
  c.strokeStyle='rgba(96,102,108,.6)';c.lineWidth=.06;c.beginPath();c.arc(0,0,DISC,0,tau);c.stroke()
  c.fillStyle='#16171a'
  for(let i=0;i<60;i++){
   const hour=i%5===0
   c.save();c.rotate(i*pi/30);c.fillRect(hour?-.18:-.045,hour?-15.2:-15.08,hour?.36:.09,hour?.33:.32);c.restore()
  }
  c.fillRect(13.5,-.25,.72,.5)
  c.fill(new Path2D(NAME),'evenodd');c.fill(new Path2D(LINES),'evenodd')
  const small=(text:string,at:number,step:number,size:number,r:number)=>{
   for(let i=0;i<text.length;i++)if(text[i]!==' '){c.save();c.rotate(-(at+i*step)/r);inscription(c,text[i],r,size*.95,size,26);c.restore()}
  }
  small('JAPAN',-4.78,.41,.38,14.2);small('9SA5',-2.44,.31,.26,14.27)
  small('-0OCO',1.42,.36,.26,14.27);small('R',3.6,.3,.27,14.25);small('2',4.24,.3,.27,14.25)
 })
 const map=painted=layer(false),bumpMap=layer(true)
 bumpMap.colorSpace=T.NoColorSpace
 return sharedStd({map,bumpMap,bumpScale:.4,roughness:.5,metalness:.06,envMapIntensity:.95})
})
const dateDisc=once(()=>sharedStd({map:calendarTex(256,200,{date:6},(c,roll)=>{
 c.fillStyle='#f4f5f6';c.fillRect(0,0,256,200)
 const g=c.createLinearGradient(0,0,0,46);g.addColorStop(0,'rgba(0,0,0,.26)');g.addColorStop(1,'rgba(0,0,0,0)')
 c.fillStyle=g;c.fillRect(0,0,256,46)
 c.fillStyle=c.strokeStyle='#121316'
 roll('date',[0,0,256,200],value=>figures(c,value,{x:128,y:104,height:150,pen:20,one:158,two:226,gap:20}))
}),roughness:.7,metalness:0,envMapIntensity:.25}))

const TABLE=.68
/** A tapered marker: a brushed table with ground grooves, and polished cuts all round. */
function marker(holder:T.Object3D,foot:Pair,table:number,grooves:number[]){
 const [r0,r1]=[10.14,14.16],in0=.48,g=.2,z=TABLE,deep=z-.13
 const a:Point[]=[[-foot[0],r0,.01],[foot[0],r0,.01],[foot[1],r1-.1,.01],[-foot[1],r1-.1,.01]]
 const b:Point[]=[[-table,r0+in0,z],[table,r0+in0,z],[table,r1,z],[-table,r1,z]]
 lit(facets(holder,[0,1,2,3].map(i=>[a[i],a[(i+1)%4],b[(i+1)%4],b[i]]),polish),33)
 const y0=r0+in0,edges=[-table,...grooves.flatMap(x=>[x-g,x+g]),table]
 for(let i=0;i<edges.length;i+=2)facets(holder,[[[edges[i],y0,z],[edges[i+1],y0,z],[edges[i+1],r1,z],[edges[i],r1,z]]],hand)
 for(const x of grooves){
  const from=r0+.16,cut=(p:number,q:number,zp:number,zq:number):Point[]=>[[p,from,zp],[q,from,zq],[q,r1,zq],[p,r1,zp]]
  facets(holder,[cut(x-g,x-.05,z+.004,deep),cut(x+.05,x+g,deep,z+.004)],polish)
  facets(holder,[cut(x-.05,x+.05,deep,deep)],frosted)
 }
}
/** A blunt dauphine with a flat top and polished chamfers. `half` runs from the tail to the tip as [half width, Y]. */
function blade(parent:T.Object3D,half:Pair[],cuts:number[],z:number,groove=0){
 const n=half.length,side=(s:number,inset:boolean):Point[]=>half.map(([w,y],i)=>[s*(w-(inset?cuts[i]:0)),y+(inset&&i===n-1?-.12:inset&&!i?.12:0),inset?z:0])
 const faces:Point[][]=[],[l,r,li,ri]=[side(-1,false),side(1,false),side(-1,true),side(1,true)]
 for(let i=1;i<n;i++)faces.push([r[i-1],r[i],ri[i],ri[i-1]],[l[i],l[i-1],li[i-1],li[i]])
 faces.push([l[0],r[0],ri[0],li[0]],[r[n-1],l[n-1],li[n-1],ri[n-1]])
 lit(facets(parent,faces,polish),32)
 lean(facets(parent,Array.from({length:n-1},(_,i)=>[li[i],ri[i],ri[i+1],li[i+1]]),soft))
 if(groove)facets(parent,[[[-groove,half[0][1]+.12,z+.006],[groove,half[0][1]+.12,z+.006],[groove*.8,half[n-1][1]-.12,z+.006],[-groove*.8,half[n-1][1]-.12,z+.006]]],frosted)
}

function buildDial(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z)
 // The flange outside the dial rises toward the crystal.
 const face=grid(256,48,(u,v)=>{const r=v*RING;return [r*sin(u*tau),r*cos(u*tau),.34*max(0,r-DISC)/(RING-DISC)]})
 const {position,uv}=face.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/2/RING,.5+position.getY(i)/2/RING)
 put(p,facing(face,[0,0,1]),dial())
 for(let i=0;i<12;i++)if(i!==3){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i)marker(holder,[.64,.9],.5,[0])
  else marker(holder,[1.42,2.2],1.3,[-.44,.44])
 }
 const mark=emblem(p,2.85,2.25,.28,soft)
 mark.position.set(.09,7.76,.02)
 for(const letter of mark.children)lean(letter as T.Mesh)

 const w=1.37,h=1.07,date=groupAt(p,11.58,-.05)
 put(date,new T.PlaneGeometry(2*w+.1,2*h+.1),dateDisc(),0,0,.03)
 const ring=(x:number,y:number,z:number):Point[]=>[[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]]
 const rings=[ring(w,h,.04),ring(w+.05,h+.05,.42),ring(1.8,1.52,.42),ring(1.98,1.7,.01)]
 for(let k=1;k<4;k++){
  const side=facets(date,[0,1,2,3].map(i=>[rings[k-1][i],rings[k-1][(i+1)%4],rings[k][(i+1)%4],rings[k][i]]),k===2?soft:polish)
  if(k===2)lean(side,14)
  else if(k===3)lit(side,33)
 }

 const hour=handAt(p,'hour',.78,57*pi/180)
 blade(hour,[[.34,-2.6],[1.26,.75],[.39,9.1]],[.12,.3,.16],.2,.17)
 const minute=handAt(p,'minute',1.14,-52.3*pi/180)
 blade(minute,[[.34,-2.45],[1,1.25],[.16,14.55]],[.12,.27,.1],.18)
 const seconds=handAt(p,'seconds',1.5,107.7*pi/180),blue=MAT.bluedHand
 slab(seconds,mirror([[.36,-5.2],[.2,-.3],[.12,.3],[.035,15.15]]),blue,.02,.07,.012)
 coin(p,polish,.5,.4,1.1)
 coin(seconds,blue,.58,0,.16)
 coin(seconds,polish,.27,.16,.09)
}

function whiteBirch(a:number,b:number){
 const root=new T.Group()
 buildCase(root);buildBack(root);buildDial(root)
 fitBand(root,a,b,(band,a,b)=>evolutionNine(band,a,b,{top:y=>min(top(y)-.1,7.75),startY:23.4,startZ:1.75,width:21.6,claspWidth:18,from:15.6},LUG-.06,c=>drawSignature(c,'GS',0,4.6,3.6)))
 return root
}

export const models:Models={
 'gs-white-birch':whiteBirch
}
/** The bark takes half a second, so it is made in the background before the dial is built. */
export const prepare:Prepare=()=>needsPaint(painted)?preparePattern(pattern):undefined
