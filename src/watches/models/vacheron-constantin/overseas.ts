import * as T from 'three'
import {buildPlates} from '../../bracelet.ts'
import {calendarTex,figures} from '../../calendar.ts'
import {traced} from '../../case.ts'
import {base,engraving,fold} from '../../clasp.ts'
import type {ClaspSpace,ClaspStyle} from '../../clasp.ts'
import {coin,facets,facing,flutedCrown,grid,groupAt,handAt,mirror,patch,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import type {Frame,Links} from '../../links.ts'
import {MAT,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {CROSS,GENEVE,NAME,SECONDS} from '../../print/overseas-print.ts'
import {sunray} from '../../sunray.ts'
import {fitBand,integratedCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'

const {sin,cos,PI:pi,abs,min,max,sqrt,hypot}=Math
const {lerp,clamp}=T.MathUtils

// Vacheron Constantin Overseas Self-Winding 41, 4520V/210A-B128. The plan comes from a straight front photo at
// 44.2 px/mm, averaged over opposite sides. The height is published, single heights are read from oblique photos.
const HEIGHT=10.69,DIAL_Z=7.9,RING_Z=8.9,GLASS_Z=10.88,END=23.9
const satin=metal('steel','satin'),polish=metal('steel','polish'),turned=metal('steel','turned'),hand=metal('steel','hand')
const wall=sharedStd({color:0x7c7e81,metalness:.85,roughness:.35,envMapIntensity:.75})
/** The brushed ring lies in the shadow of the tabs. */
const shaded=sharedStd({color:0xa2a4a7,metalness:.9,roughness:.36,envMapIntensity:.8})
/** Middle of the cross in its path. */
const CROSS_X=-.05,CROSS_Y=-7.43

/** Tell the metal that these faces look past the wrist and not at it. */
function lookOut(g:T.BufferGeometry){
 const n=g.attributes.normal,out=new Float32Array(n.count*3)
 for(let i=0;i<n.count;i++)out.set([n.getX(i)*.7,n.getY(i)*.7,.7],i*3)
 return g.setAttribute('outward',new T.BufferAttribute(out,3))
}

/* ---------- Case ---------- */

/** Where the top of the case bends down into the lugs, and the slot between them. */
const BEND=20.3,NOTCH=21.25,POCKET=3.52
const edge=traced([[0,20.3],[4.5,20.02],[6.2,19.6],[8.8,18.7],[10.55,18.06],[12.35,17.4],[14.1,16.74],[15.85,16.05],[17.65,15.3],[19.4,14.6],[21.15,13.55],[END,11.6]])
/** Width and height of the polished facet, widest at the bend. */
const facet=traced([[0,.03],[8,.06],[12,.24],[16,.62],[BEND,.98],[22,.62],[END,.16]])
const drop=traced([[0,.1],[8,.2],[12,.6],[16,1.15],[BEND,1.6],[22,1.35],[END,1.1]])
const deckZ=(y:number)=>y<BEND?8-.5*(y/BEND)**4:lerp(7.5,5.15,(y-BEND)/(END-BEND))
const underZ=traced([[0,1.5],[17,1.45],[20.3,1.45],[END,2.1]])

function buildCase(root:T.Object3D){
 const inside=(y:number)=>edge(y)-facet(y)
 for(const sy of [-1,1]){
  const deck=(x:number,y:number):Point=>[x,sy*y,deckZ(y)]
  const top=(nx:number,ny:number,at:(u:number,v:number)=>Pair)=>put(root,facing(patch(deck,nx,ny,at),[0,0,1]),satin)
  // The deck starts under the bezel.
  top(48,32,(u,v)=>{
   const x=lerp(-1,1,u),y=lerp(sqrt(max(0,17.6**2-(x*inside(10))**2)),BEND-.006,v)
   return [x*inside(y),y]
  })
  top(24,4,(u,v)=>{const y=lerp(BEND+.006,NOTCH,v);return [lerp(-1,1,u)*inside(y),y]})
  // A short insert fills the slot between the lugs up to the bezel.
  for(const x of [-POCKET,POCKET])put(root,facing(grid(1,3,(u,v)=>{const y=lerp(19.9,NOTCH,v);return [x+(u-.5)*.07,sy*y,deckZ(y)+.006]}),[0,0,1]),MAT.darkVoid)
  for(const sx of [-1,1]){
   top(8,14,(u,v)=>{const y=lerp(NOTCH,END,v);return [sx*lerp(POCKET,inside(y),u),y]})
   for(const [from,to] of [[0,BEND],[BEND,END]]){
    const row=(v:number)=>lerp(from+(from?.006:0),to-.006,v)
    put(root,lookOut(facing(patch((q,y)=>[sx*(inside(y)+facet(y)*q),sy*y,deckZ(y)-drop(y)*q],2,from?16:64,(u,v)=>[u,row(v)]),[sx,0,1])),polish)
    put(root,facing(patch((y,q)=>[sx*(edge(y)-.12*q**3),sy*y,lerp(deckZ(y)-drop(y),underZ(y),q)],from?16:64,8,(u,v)=>[row(u),v]),[sx,0,0]),satin)
   }
   put(root,facing(grid(1,8,(u,v)=>{const y=lerp(NOTCH,END,v);return [sx*POCKET,sy*y,lerp(deckZ(y),underZ(y),u)]}),[-sx,0,0]),wall)
   put(root,facing(grid(1,4,(u,v)=>[sx*lerp(POCKET,edge(END),u),sy*END,lerp(underZ(END),deckZ(END)-(u>.5?drop(END):0),v)]),[0,sy,0]),satin)
   put(root,facing(patch((x,y)=>[x,sy*y,underZ(y)],4,8,(u,v)=>{const y=lerp(NOTCH,END,v);return [sx*lerp(POCKET,edge(y)-.12,u),y]}),[0,0,-1]),satin)
   // The screw that holds the bracelet.
   const y=22.5,x=edge(y),out=groupAt(root,sx*x,sy*y,3.15)
   out.rotation.y=sx*pi/2
   out.rotateX(-sy*Math.atan((edge(y-.5)-edge(y+.5))))
   put(out,new T.CircleGeometry(.62,32),MAT.darkVoid,0,0,.012);put(out,new T.CircleGeometry(.54,32),polish,0,0,.03)
   put(out,new T.PlaneGeometry(.16,1),MAT.darkVoid,0,0,.04)
  }
  // The catch that releases the bracelet lies under its first tongue.
  slab(root,([[-3.4,21.2],[3.4,21.2],[3.4,23.6],[-3.4,23.6]] as Pair[]).map(([x,y]):Pair=>[x,sy*y]),satin,1.75,1.05,.08)
  put(root,facing(grid(1,1,(u,v)=>[lerp(-POCKET,POCKET,u),sy*NOTCH,lerp(underZ(NOTCH),deckZ(NOTCH),v)]),[0,sy,0]),wall)
  put(root,facing(patch((x,y)=>[x,sy*y,underZ(y)],24,48,(u,v)=>{const y=NOTCH*v;return [lerp(-1,1,u)*(edge(y)-.12),y]}),[0,0,-1]),satin)
 }
}

/** The polished bezel: six tabs over a brushed ring. Each tab widens outward like the arm of a cross. */
const INNER=17.05,STEP=18.5,TAB=20.12
const bezelZ=(r:number)=>10.66-.15*(r-INNER)-.05*(r-INNER)**2
function buildBezel(root:T.Object3D){
 put(root,lookOut(polar([[STEP-.2,RING_Z],[20.36,RING_Z]])),shaded)
 put(root,lookOut(polar([[20.36,RING_Z],[20.47,RING_Z-.1],[20.5,RING_Z-.25],[20.5,7.75],[19.6,7.4]])),turned)
 put(root,polar([[INNER-.35,10.3],[INNER-.12,10.66],[INNER,bezelZ(INNER)],[17.5,bezelZ(17.5)],[18,bezelZ(18)],[STEP,bezelZ(STEP)]]),polish)
 const at=(r:number,a:number,z:number):Point=>[r*sin(a),r*cos(a),z]
 const HALF=[13.75*pi/180,14.65*pi/180],rim=.1
 for(let i=0;i<6;i++){
  const mid=(30+60*i)*pi/180,half=(r:number)=>lerp(HALF[0],HALF[1],(r-STEP)/(TAB-STEP))
  const up:Point=[0,0,1],out:Point=[sin(mid),cos(mid),0]
  const face=(r0:number,r1:number,z:(r:number)=>number,nr=4)=>put(root,facing(patch((r,q)=>at(r,mid+q*half(r)-Math.sign(q)*rim/r*min(1,abs(q)*50),z(r)),nr,24,(u,v)=>[lerp(r0,r1,u),lerp(-1,1,v)]),up),polish)
  face(STEP-.01,TAB-rim,bezelZ)
  // A narrow bevel follows the edge.
  put(root,lookOut(facing(grid(1,24,(u,v)=>{const r=TAB-rim*(1-u);return at(r,mid+lerp(-1,1,v)*(half(r)-rim/r*(1-u)),bezelZ(TAB-rim)-u*rim)}),[out[0],out[1],1])),polish)
  put(root,lookOut(facing(grid(24,1,(u,v)=>at(TAB,mid+lerp(-1,1,u)*half(TAB),lerp(RING_Z,bezelZ(TAB-rim)-rim,v))),out)),polish)
  for(const s of [-1,1]){
   const side:Point=[s*cos(mid),-s*sin(mid),0]
   put(root,facing(grid(4,1,(u,v)=>{const r=lerp(STEP,TAB,u);return at(r,mid+s*(half(r)-rim/r*(1-v)),bezelZ(r)-rim*v)}),[side[0],side[1],1]),polish)
   put(root,facing(grid(4,1,(u,v)=>{const r=lerp(STEP-.05,TAB,u);return at(r,mid+s*half(r),lerp(RING_Z,bezelZ(r)-rim,v))}),side),polish)
  }
  const cut=mid+pi/6,wide=pi/6-HALF[0]
  put(root,facing(grid(24,1,(u,v)=>at(STEP,cut+lerp(-1,1,u)*wide,lerp(RING_Z,bezelZ(STEP),v))),[sin(cut),cos(cut),0]),polish)
 }
 // The inside of the bezel and the sapphire.
 put(root,polar([[16.15,8.35],[16.32,8.9],[16.4,9.6]]),wall).receiveShadow=false
 put(root,polar([[16.4,9.6],[16.62,10.2],[16.72,10.5]]),polish).receiveShadow=false
 put(root,new T.CircleGeometry(16.72,128),MAT.crystal,0,0,GLASS_Z).renderOrder=1
 put(root,polar([[16.72,10.2],[16.72,GLASS_Z]]),MAT.crystal).renderOrder=1
}

const cross=(c:CanvasRenderingContext2D,x:number,y:number,size:number,line=0)=>{
 c.save();c.translate(x,y);c.scale(size,size);c.translate(-CROSS_X,-CROSS_Y)
 const path=new Path2D(CROSS)
 if(line){c.lineWidth=line/size;c.stroke(path)}else c.fill(path)
 c.restore()
}

/* ---------- Back ---------- */

/** Letters on a circle. Angles run clockwise from 12 o'clock as seen from the back. */
function arc(c:CanvasRenderingContext2D,text:string,middle:number,r:number,step:number,font:string,inward=false){
 c.save();c.font=font;c.textAlign='center';c.textBaseline='middle'
 for(const [i,l] of [...text].entries()){
  c.save();c.rotate((middle+(inward?-1:1)*(i-(text.length-1)/2)*step)*pi/180);c.translate(0,-r)
  if(inward)c.rotate(pi)
  c.fillText(l,0,0);c.restore()
 }
 c.restore()
}
const WINDOW=15.3,BACK=19.45,CASE_FONT='500 1.25px "Arial Narrow", Arial, sans-serif'
const backMark=once(()=>sharedStd({
 transparent:true,metalness:.4,roughness:.5,envMapIntensity:.55,polygonOffset:true,polygonOffsetFactor:-2,
 map:dialCanvas(2048,BACK,c=>{
  const words=()=>{
   arc(c,'VACHERON',190.5,17.6,3.2,CASE_FONT);arc(c,'CONSTANTIN',241.5,17.6,3.2,CASE_FONT)
   arc(c,'STAINLESS STEEL',287,17.6,2.1,'500 1.05px "Arial Narrow", Arial, sans-serif')
   arc(c,'SWISS MADE',36.5,17.6,2.9,CASE_FONT,true);arc(c,'4520V',91,17.6,3.2,CASE_FONT,true)
   arc(c,'ANTIMAGNETIC',139,16.75,2.6,'500 1px "Arial Narrow", Arial',true);arc(c,'150M',138.5,18.2,3,'500 1px "Arial Narrow", Arial',true)
   c.save();c.rotate(-49*pi/180);cross(c,0,-17.6,.75);c.restore()
  }
  c.save();c.translate(.06,.06);c.fillStyle='#f3f3f1';words();c.restore()
  c.fillStyle='#6f7072';words()
  // Seven round-ended seats for the key.
  for(let i=0;i<7;i++){
   c.save();c.rotate((10.3+360/7*i)*pi/180)
   const g=c.createLinearGradient(-.95,0,.95,0);g.addColorStop(0,'#4f5052');g.addColorStop(.5,'#a3a4a5');g.addColorStop(1,'#dcdcdb')
   c.fillStyle=g;c.beginPath();c.moveTo(-1.05,-19.1);c.lineTo(1.05,-19.1);c.lineTo(.95,-17.3);c.quadraticCurveTo(.8,-16.75,0,-16.75);c.quadraticCurveTo(-.8,-16.75,-.95,-17.3);c.closePath();c.fill();c.restore()
  }
 })
}))
/** Calibre 5100/1 under its rotor, painted on one disc. The points of the compass rose stand on top of it. */
const calibre=once(()=>sharedStd({metalness:.6,roughness:.36,envMapIntensity:.95,map:dialCanvas(2048,WINDOW,c=>{
 const random=seeded(4520),ball=(x:number,y:number,r:number,fill:string,rim='#55575a')=>{c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();c.lineWidth=.1;c.strokeStyle=rim;c.stroke()}
 c.fillStyle='#6e7073';c.fillRect(-16,-16,32,32)
 c.fillStyle='#d8d9da';c.beginPath();c.arc(0,0,13.9,0,tau);c.fill()
 // Stripes across the bridges.
 c.save();c.clip()
 for(let x=-14;x<14;x+=1.5){const g=c.createLinearGradient(x,0,x+1.5,0);g.addColorStop(0,'#e6e7e8');g.addColorStop(1,'#bfc1c3');c.fillStyle=g;c.fillRect(x,-14,1.52,14.5)}
 c.restore()
 c.strokeStyle='#46484b';c.lineWidth=.55
 for(const d of ['M8.3 -12.4Q7.6 -10.2 5 -8.6','M13.9 -6Q10.6 -4.4 10.2 -.6','M-13 -8Q-11.8 -6.2 -10.2 -5.4Q-10 -1.4 -7 .2','M-10.2 -5.4Q-7.2 -5 -5.6 -2.8'])c.stroke(new Path2D(d))
 // Going train under the edge of a bridge.
 c.save();c.beginPath();c.arc(3.3,-6.2,2.65,0,tau);c.fillStyle='#4b4031';c.fill();c.clip()
 c.strokeStyle='#d9a94f';c.lineWidth=.4;c.beginPath();c.arc(3.3,-6,2.1,0,tau);c.stroke()
 for(let i=0;i<5;i++){c.beginPath();c.moveTo(3.3,-6);c.lineTo(3.3+2.1*sin(i*tau/5),-6-2.1*cos(i*tau/5));c.stroke()}
 c.restore()
 for(const [x,y,r] of [[-5,-13.6,1.05],[5.6,-11.2,.85],[-10.4,-7.6,.8],[-12.2,-4.3,.75],[8.1,-4.1,.8],[12.1,-8.3,.9],[14.2,-1.4,1.05],[12,-1.1,.75],[-8.6,-9.5,.33],[7.2,-7,.3],[11.8,-5.8,.32],[-11,-2.5,.33],[12.8,-3.3,.32]]){
  ball(x,y,r,'#c9cbcd','#3c3e40');c.save();c.translate(x,y);c.rotate(random()*pi);c.fillStyle='#3a3c3e';c.fillRect(-r*.9,-r*.14,r*1.8,r*.28);c.restore()
 }
 for(const [x,y,r] of [[-5.4,-4.7,.62],[-.5,-6.5,.45],[3.3,-6,.4]])ball(x,y,r,'#a8265c','#e9e9ea')
 c.fillStyle='#a87a35'
 const type=(size:number)=>`600 ${size}px "Arial Narrow", Arial, sans-serif`
 arc(c,'VACHERON',-39.5,10.8,3.7,type(1.05));arc(c,'CONSTANTIN',6.8,10.8,3.55,type(1.05));cross(c,-3.75,-11,.8,.2)
 c.save();c.textAlign='center';c.font=type(.9);c.lineWidth=.1;c.strokeStyle='#a87a35'
 c.translate(-2.85,-8.6);c.rotate(-.23);c.fillText('GENEVE',0,0);c.rotate(-.03);c.fillText('5100/1',.1,2.3);c.strokeRect(-1.6,1.35,3.4,1.25);c.restore()
 // Rotor of 22 carat gold: a half disc and the full ring around its bearing.
 c.save();c.beginPath();c.rect(-16,0,32,16);c.arc(0,0,6,0,tau);c.clip()
 const half=(r:number,fill:string|CanvasGradient)=>{c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=fill;c.fill()}
 half(15.25,'#c98f4e');half(14.6,'#dda364');half(13.35,'#a86f35');half(13.2,'#f2cd98')
 half(9.5,'#d9b077')
 for(let i=0;i<9000;i++){const r=lerp(6,9.45,random()),a=random()*pi,s=.05+random()*.07;c.fillStyle=random()>.5?'rgba(255,232,190,.55)':'rgba(120,76,34,.5)';c.fillRect(r*cos(a),r*sin(a),s,s)}
 c.strokeStyle='#8a5a2a';c.lineWidth=.1
 for(let a=11.25;a<180;a+=22.5){const t=a*pi/180;c.beginPath();c.moveTo(6*cos(t),6*sin(t));c.lineTo(9.4*cos(t),9.4*sin(t));c.stroke()}
 c.restore()
 half(6,'#a9763d');half(5.85,'#efc88f')
 c.lineWidth=.07;c.strokeStyle='#9a6a35'
 for(let i=0;i<32;i++){const t=(i+.5)*tau/32;c.beginPath();c.moveTo(4*cos(t),4*sin(t));c.lineTo(5.3*cos(t),5.3*sin(t));c.stroke()}
 c.fillStyle='#7d4f22'
 const gold='400 1.75px "Arial Narrow", Arial, sans-serif'
 arc(c,'VACHERON',213,11.55,5.7,gold,true);arc(c,'CONSTANTIN',143.5,11.55,5.7,gold,true);cross(c,0,11.5,.85)
})}))
function buildBack(root:T.Object3D){
 const slope=(r:number)=>r<15.9?.05:lerp(.1,.72,(r-15.9)/3.2)
 put(root,polar([[BACK,1.6],[BACK,.95],[19.1,.72],[15.9,.1],[15.6,.02],[15.4,.02],[WINDOW,.12],[WINDOW,.5]]),turned)
 const text=new T.RingGeometry(15.6,BACK,160,8).rotateY(pi),{position}=text.attributes
 for(let i=0;i<position.count;i++)position.setZ(i,slope(min(19.1,hypot(position.getX(i),position.getY(i))))-.025)
 text.computeVertexNormals()
 put(root,text,backMark()).castShadow=false
 put(root,new T.CircleGeometry(WINDOW,96).rotateY(pi),calibre(),0,0,.4)
 // Compass rose on the rotor.
 const rose=groupAt(root,0,0,.38),gold=metal('dayDateYellow','polish')
 rose.rotation.y=pi
 put(rose,polar([[4.05,0],[4,.14],[3.75,.2],[3.1,.2],[2.95,.05]]),gold)
 put(rose,new T.CircleGeometry(2.95,48),turned,0,0,.05)
 for(let i=0;i<3;i++){const a=i*tau/3;coin(rose,polish,.55,.1,.05,1.35*sin(a),1.35*cos(a))}
 for(let i=0;i<8;i++){
  const long=i===4?10:i===2||i===6?9.1:5.75,wide=i===4||i===2||i===6?.95:.68,turn=groupAt(rose,0,0,0,-i*pi/4)
  facets(turn,[-1,1].flatMap(s=>{
   const face:Point[]=[[s*wide,3.8,.01],[0,3.8,.2],[0,long,.02]]
   return [s>0?face.reverse():face]
  }),gold)
 }
}

const crownMark=once(()=>engraving(5,5,c=>{c.lineJoin='round';c.strokeStyle='#4c4d4f';cross(c,0,0,1.95,.1);c.strokeStyle='#f6f6f5';cross(c,.07,.07,1.95,.04)}))
function buildCrown(root:T.Object3D){
 const crown=flutedCrown(root,{x:19.7,z:4.9,radius:2.95,length:2.85,flutes:20,cut:.34,dome:.12,body:polish})
 put(crown,polar([[2.5,2.72],[2.56,2.85],[2.52,3.08],[2.36,3.2],[1.9,3.25],[.001,3.27]]),polish)
 put(crown,new T.CircleGeometry(2.3,48),crownMark(),0,0,3.285).rotation.z=pi/2
}

/* ---------- Dial ---------- */

const DIAL=14.25,RING=16.2
const blue={shade:new T.Color(0x060a30),highlight:new T.Color(0x192f97),lettering:new T.Color(0xf2f4f8)}
const face=once(()=>sunray(dialCanvas(2048,DIAL,c=>{
 c.fillStyle=c.strokeStyle='#fff'
 for(const path of [NAME,GENEVE])c.fill(new Path2D(path),'evenodd')
 c.lineCap='round';c.lineWidth=.16
 for(let i=0;i<60;i++)if(i%5){const a=i*pi/30;c.beginPath();c.moveTo(12.58*sin(a),-12.58*cos(a));c.lineTo(13.52*sin(a),-13.52*cos(a));c.stroke()}
 // The minutes lie in a band with a finer grain.
 c.lineWidth=.05;c.strokeStyle='rgba(120,160,255,.13)'
 for(const r of [12.22,13.82]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
}),blue))
const scale=once(()=>sunray(dialCanvas(3072,RING,c=>{
 c.fillStyle=c.strokeStyle='#fff'
 const path=new Path2D(SECONDS);c.fill(path,'evenodd');c.lineWidth=.025;c.stroke(path)
 // Fifths of a second.
 for(let i=0;i<300;i++){
  const a=i*tau/300,five=i%25===0,whole=i%5===0&&!five&&i!==145&&i!==155
  c.lineWidth=five?.27:whole?.12:.075
  const from=whole?14.64:15.45
  c.beginPath();c.moveTo(from*sin(a),-from*cos(a));c.lineTo(15.94*sin(a),-15.94*cos(a));c.stroke()
 }
 arc(c,'SWISS',187.3,14.85,1.15,'400 .46px Arial, sans-serif',true)
 arc(c,'MADE',172.9,14.85,1.35,'400 .46px Arial, sans-serif',true)
}),{...blue,shade:new T.Color(0x070b2c),highlight:new T.Color(0x1a2f8c)}))

const DATE_X=11.92
const dateDisc=once(()=>sharedStd({roughness:.65,envMapIntensity:.45,map:calendarTex(512,384,{date:9},(c,roll)=>{
 c.translate(256,192);c.scale(150,150)
 c.fillStyle='#eceef1';c.fillRect(-2,-2,4,4)
 c.fillStyle=c.strokeStyle='#17181a'
 roll('date',[-1.7,-1.28,3.4,2.56],value=>figures(c,value,{x:0,y:0,height:1.46,pen:.2,one:.95,two:2.05}))
})}))

/** Rectangle whose width changes along Y, shifted inward by the bevel that the extrusion adds again. */
const wedge=(w0:number,y0:number,w1:number,y1:number,b=0):Pair[]=>[[w0-b,y0+b],[w1-b,y1-b],[-w1+b,y1-b],[-w0+b,y0+b]]
const flat=(points:Pair[],depth:number)=>new T.ExtrudeGeometry(new T.Shape(points.map(([x,y])=>new T.Vector2(x,y))),{depth,bevelEnabled:false})

function buildDial(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z)
 put(p,new T.CircleGeometry(DIAL,128),face()).castShadow=false
 // The seconds stand on a raised ring that climbs to the bezel.
 const ring=polar([[14.2,0],[14.24,.3],[RING,.62]]),{position,uv}=ring.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/(2*RING),.5+position.getY(i)/(2*RING))
 put(p,ring,scale()).castShadow=false
 slab(p,crossPoints().map(([x,y]):Pair=>[x+CROSS_X,y-CROSS_Y]),hand,.03,.1,.02)

 const h=.44
 for(let i=0;i<12;i++){
  if(i===3)continue
  const turn=groupAt(p,0,0,0,-i*pi/6),long=i%3===0,b=long?.13:.07
  // Three broad wedges, eight slim batons.
  const outer=long?wedge(.62,9.42,1,13.97,b):wedge(.425,9.42,.48,13.95,b)
  const inner=long?wedge(.3,9.95,.62,13.62):wedge(.2,9.62,.25,13.72)
  const hole=long?wedge(.3+b,9.95-b,.62+b,13.62+b):wedge(.2+b,9.62-b,.25+b,13.72+b)
  put(turn,shapeWithHoles(outer,[hole.reverse()],h-2*b,b),hand,0,0,b)
  put(turn,flat(inner.map(([x,y]):Pair=>[x*1.03,y]),h-.07),MAT.lumeBlue)
 }
 // The date lies deep in a stepped frame.
 const frame=(w:number,h:number):Pair[]=>[[w/2,-h/2],[w/2,h/2],[-w/2,h/2],[-w/2,-h/2]].map(([x,y]):Pair=>[x+DATE_X,y])
 put(p,shapeWithHoles(frame(4.12-.12,3.02-.12),[frame(3.6+.12,2.5+.12).reverse()],.34-.12,.06),hand,0,0,.06)
 for(const [sx,sy] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const at=(q:number,v:number):Point=>{const w=lerp(1.8,1.6,v),t=lerp(1.25,1.12,v),z=lerp(.3,.02,v);return sx?[DATE_X+sx*w,q*t,z]:[DATE_X+q*w,sy*t,z]}
  put(p,facing(grid(1,1,(u,v)=>at(lerp(-1,1,u),v)),[-sx,-sy,1]),wall)
 }
 put(p,new T.PlaneGeometry(3.4,2.56),dateDisc(),DATE_X,0,.018)

 blade(handAt(p,'hour',.7,56.9*pi/180),[[.3,1.1],[.55,2.3],[.6,7.75],[.13,10]],[[0,1.2],[.24,2.45],[.24,7.75],[0,9.6]],1.36)
 blade(handAt(p,'minute',1.08,-46.2*pi/180),[[.3,.9],[.5,2.15],[.55,11.2],[.12,13.43]],[[0,1],[.21,2.25],[.21,11.2],[0,13.1]],1.08)
 const seconds=handAt(p,'seconds',1.45,-153.1*pi/180)
 slab(seconds,mirror([[.03,15.3],[.17,13.75],[.08,13.65],[.17,.5],[.24,-.6],[.47,-5.4],[.1,-7.42]]),hand,.02,.07,.02)
 put(seconds,polar([[.72,0],[.72,.17],[.64,.23],[.001,.23]]),hand)
 put(seconds,polar([[.17,.22],[.17,.3],[.12,.33],[.07,.33],[.05,.26],[.001,.26]],0,0,32),polish)
 coin(p,polish,.5,0,1.45)
}
const crossPoints=once(()=>[...CROSS.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([,x,y]):Pair=>[+x-CROSS_X,-(+y-CROSS_Y)]).map(([x,y]):Pair=>[x,y]).reverse())

/** Two slopes that meet in a level strip of lume. Both outlines run from the hub to the tip, for the right half. */
function blade(parent:T.Object3D,outer:Pair[],inner:Pair[],boss:number){
 const low=.06,high=.21,faces:Point[][]=[]
 for(const s of [-1,1]){
  const at=([x,y]:Pair,z:number):Point=>[s*x,y,z],add=(points:Point[])=>faces.push(s>0?points:[...points].reverse())
  for(let i=0;i<outer.length-1;i++){
   add([at(outer[i],low),at(outer[i+1],low),at(inner[i+1],high),at(inner[i],high)])
   add([at(outer[i],0),at(outer[i+1],0),at(outer[i+1],low),at(outer[i],low)])
  }
  const end=outer.length-1,tip:Pair=[0,outer[end][1]]
  add([at(outer[end],low),at(tip,low),at(inner[end],high)])
  add([at(outer[end],0),at(tip,0),at(tip,low),at(outer[end],low)])
  // Level metal at both ends of the lume.
  add([at(inner[0],high),at(inner[1],high),at([0,inner[1][1]],high)])
  add([at([0,inner[2][1]],high),at(inner[2],high),at(inner[3],high)])
 }
 facets(parent,faces,hand)
 slab(parent,mirror([inner[1],inner[2]].map(([x,y]):Pair=>[x-.004,y])),MAT.lumeBlue,high-.05,.045,.003)
 put(parent,polar([[boss,-.02],[boss,.15],[boss-.08,.22],[.001,.22]]),hand)
}

/* ---------- Bracelet ---------- */

const THICK=3,PITCH=8,GAP=.12,RIM=.32,NARROW=18.2
/** Width by distance from the case, read at every joint. It is level from the fourth link on. */
const width=traced([[0,23.1],[8,21.3],[16,19.6],[24,NARROW],[25,NARROW],[80,NARROW],[200,NARROW]])
/** Each link reaches into the one nearer to the case with a tongue, cut like half a Maltese cross. */
const TONGUE=2.65,HOLD=3.42,APEX=2.05,ROOT=1.35,DEEP=.95,SLOT=TONGUE+GAP

interface LinkSpec {length:number;half:(y:number)=>number;flip?:1|-1;notch?:boolean;cut?:boolean}
function link(links:Links,frame:Frame,{length,half,flip=1,notch=true,cut=true}:LinkSpec){
 const h=length/2,t=THICK/2,end=notch?h-SLOT:h,tip=-h-TONGUE,hold=HOLD-GAP
 const top=(y:number)=>t-.2*(y/h)**2-.26*clamp((abs(y)-h+.6)/.6,0,y>0?1:0)**2
 const sheet=(material:T.Material,[x,y,z]:Point,nx:number,ny:number,at:(u:number,v:number)=>Point)=>links.part(frame,facing(grid(nx,ny,(u,v)=>{
  const [a,b,c]=at(u,v);return [a,flip*b,c]
 }),[x,flip*y,z]),material)
 const up:Point=[0,0,1],down:Point=[0,0,-1],out:Point=[0,1,0],back:Point=[0,-1,0]
 sheet(satin,up,1,18,(u,v)=>{const y=lerp(tip,end,v);return [lerp(-APEX,APEX,u),y,top(y)]})
 sheet(wall,back,1,1,(u,v)=>[lerp(-hold,hold,u),tip,lerp(-t,top(tip)-(cut?.22:0),v)])
 sheet(wall,out,1,1,(u,v)=>[lerp(-1,1,u)*(notch?HOLD:half(h)),end,lerp(-t,top(end),v)])
 sheet(satin,down,1,1,(u,v)=>{const y=lerp(-h,end,v);return [lerp(-1,1,u)*half(y),y,-t]})
 sheet(satin,down,1,1,(u,v)=>[lerp(-hold,hold,u),lerp(tip,-h,v),-t])
 for(const s of [-1,1]){
  const side:Point=[s,0,0],near=half(-h)-RIM
  const front=(x:number)=>cut?lerp(-h+ROOT,-h,clamp((x-APEX)/(near-APEX),0,1)):-h
  sheet(satin,up,3,14,(u,v)=>{const x=lerp(APEX,HOLD,u),y=lerp(front(x),end,v);return [s*x,y,top(y)]})
  sheet(satin,up,3,18,(u,v)=>{const y=lerp(front(lerp(HOLD,near,u)),h,v);return [s*lerp(HOLD,half(y)-RIM,u),y,top(y)]})
  sheet(polish,[s,0,1],2,18,(u,v)=>{const y=lerp(-h,h,v),a=u*pi/2;return [s*(half(y)-RIM*(1-sin(a))),y,top(y)-RIM*(1-cos(a))]})
  sheet(polish,side,18,1,(u,v)=>{const y=lerp(-h,h,u);return [s*half(y),y,lerp(top(y)-RIM,-t,v)]})
  if(notch){
   // Ledges inside the next link close the slits, or skin shows through on a wide wrist and while the clasp opens.
   sheet(wall,up,1,1,(u,v)=>[s*lerp(0,HOLD,u),lerp(end,end+1.6,v),.4-t])
   sheet(wall,up,1,1,(u,v)=>[s*lerp(HOLD,half(h)-.3,u),lerp(h,h+1.6,v),.4-t])
   sheet(satin,out,1,1,(u,v)=>[s*lerp(HOLD,half(h),u),h,lerp(-t,top(h)-(u?RIM:0),v)])
   sheet(wall,[-s,0,0],6,1,(u,v)=>{const y=lerp(end,h,u);return [s*HOLD,y,lerp(-t,top(y),v)]})
   sheet(satin,down,1,1,(u,v)=>{const y=lerp(end,h,v);return [s*lerp(HOLD,half(y),u),y,-t]})
  }
  // Below the shoulder.
  const lip=top(-h),valley=lip-(cut?DEEP:0),toe=top(tip)-(cut?.22:0)
  sheet(satin,back,1,1,(u,v)=>[s*lerp(hold,near,u),-h,lerp(-t,lerp(valley,lip,u),v)])
  sheet(satin,back,1,1,(u,v)=>[s*lerp(near,near+RIM,u),-h,lerp(-t,lip-u*RIM,v)])
  sheet(wall,side,6,1,(u,v)=>[s*hold,lerp(-h,tip,u),lerp(-t,lerp(valley,toe,u),v)])
  if(cut){
   // Two polished facets meet in a valley between the shoulder and the tongue.
   const root:Point=[APEX,-h+ROOT,top(-h+ROOT)],low:Point=[hold,-h,valley],corner:Point=[near,-h,lip]
   const mix=(a:Point,b:Point,q:number)=>a.map((n,i)=>lerp(n,b[i],q)) as Point
   const flank=(u:number,v:number):Point=>{const [x,y,z]=mix(mix(root,low,u),corner,v);return [s*x,y,z]}
   sheet(polish,[0,-.6,.8],2,6,flank)
   const crest=(v:number):Point=>{const y=lerp(-h+ROOT,tip,v);return [lerp(APEX,hold-.3,v),y,top(y)]},foot=(v:number)=>mix(low,[hold,tip,toe],v)
   sheet(polish,[s,0,.8],1,8,(u,v)=>{const [x,y,z]=mix(crest(v),foot(v),u);return [s*x,y,z]})
   sheet(satin,up,1,8,(u,v)=>{const [x,y,z]=crest(v);return [s*lerp(APEX,x,u),y,z]})
  }else sheet(satin,up,1,6,(u,v)=>{const y=lerp(tip,-h,v);return [s*lerp(APEX,hold,u),y,top(y)]})
  // Screw in the flank, beside the tongue of the next link.
  if(notch)for(const [r,o,m] of [[.56,.008,MAT.darkVoid],[.48,.02,polish]] as const){
   const y=h-1.45
   links.part(frame,new T.CylinderGeometry(r,r,.02,24).rotateZ(pi/2).translate(s*(half(y)+o),flip*y,-.25),m)
  }
 }
}

const HALF=7.7,MARK=4.4
/** Each half of the clasp carries half of the cross. */
const mark=(side:1|-1)=>once(()=>engraving(9,4.5,c=>{c.fillStyle='rgba(118,119,121,.8)';cross(c,0,side*2.25,MARK/1.03)}))
const marks={12:mark(-1),6:mark(1)}
/** A butterfly clasp: two links meet in a plain line over the buttons. */
const butterfly:ClaspStyle={half:HALF,build(space:ClaspSpace){
 const spot=(s:number)=>{const {y,z}=space.surface(s,-THICK/2);return new T.Vector3(0,y,z)}
 for(const side of [12,6] as const){
  const k=side===6?1:-1,piece=space.piece(side===6?'clasp-lock':'clasp-link',side)
  const a=spot(k>0?0:-HALF),b=spot(k>0?HALF:0),along=b.clone().sub(a).normalize()
  const frame:Frame={origin:a.lerp(b,.5),along,up:new T.Vector3(0,-along.z,along.y)}
  link(piece.links,frame,{length:HALF-GAP/2,half:()=>NARROW/2,flip:k>0?-1:1,notch:false,cut:false})
  piece.decal(marks[side](),9,4.5,k*2.25,-.02)
  piece.done()
 }
 base(space,space.low+.95,space.width/2+.15,[1.7,8,1.7],polish)
 fold(space,[-1,0],[-16,-.4],[16,-.4],[1,0])
}}

function bracelet(root:T.Object3D,a:number,b:number){
 const path=new BandPath(integratedCurve(a,b,END+.12,5.2,THICK+.18,.72))
 let s=0
 buildPlates(root,{
  path,thick:THICK,pitch:PITCH,least:3,width:23.1,claspWidth:NARROW,clasp:butterfly,
  plate(links,frame,{length}){
   const start=s
   link(links,frame,{length:length-GAP,half:y=>width(start+length/2+y)/2})
   s+=length
  }
 })
}

export function overseas(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 // The bezel, dial and hands are drawn for a sapphire at GLASS_Z and sit lower by the same amount.
 const upper=groupAt(root,0,0,HEIGHT-.12-GLASS_Z)
 buildBezel(upper)
 buildBack(root)
 buildCrown(root)
 buildDial(upper)
 fitBand(root,a,b,bracelet)
 return root
}

export const models:Models={
 'vc-overseas-4520v':overseas
}
