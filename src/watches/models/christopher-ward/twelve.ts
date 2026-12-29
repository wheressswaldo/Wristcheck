import * as T from 'three'
import {calendarTex,figures} from '../../calendar.ts'
import {buildPlates} from '../../bracelet.ts'
import {traced} from '../../case.ts'
import {base,engraving,fold} from '../../clasp.ts'
import type {ClaspSpace,ClaspStyle} from '../../clasp.ts'
import {along,spaced} from '../../dial-print.ts'
import {coin,facets,facing,grid,groupAt,handAt,mirror,patch,polar,put,slab,tau} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import type {Frame,Links} from '../../links.ts'
import {MAT,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {fitBand,integratedCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'

const {sin,cos,PI:pi,abs,min,sign}=Math
const {lerp,clamp}=T.MathUtils

// Christopher Ward The Twelve 40, C12-40ADA1-S00B3-B0 (steel, Nordic Blue). Plan sizes come from the maker's
// front photo at 35.6 px/mm, which agrees with the published 40 and 44.5 mm. Heights are read from side
// photos and add up to the published 9.95 mm.
const HEIGHT=9.95,TOP=9.72,DIAL_Z=7.55
const satin=metal('steel','satin'),polish=metal('steel','polish'),hand=metal('steel','hand'),blasted=metal('steel','blasted')
const wall=sharedStd({color:0x77797c,metalness:.85,roughness:.35,envMapIntensity:.75})
const rehaut=sharedStd({color:0xb4b9be,metalness:.55,roughness:.42,envMapIntensity:1})

/** Tell the metal that a steep polished face looks past the wrist and not at it, or it turns black. */
function lookOut(g:T.BufferGeometry){
 const n=g.attributes.normal,out=new Float32Array(n.count*3)
 for(let i=0;i<n.count;i++)out.set([n.getX(i)*.7,n.getY(i)*.7,.7],i*3)
 return g.setAttribute('outward',new T.BufferAttribute(out,3))
}

/* ---------- Case ---------- */

const END=20.05,BREAK=19.4,REACH=22.25,DECK=6.05,LOW=2.2,LEAN=1.15,POCKET=8
const edge=traced([[0,20],[2.85,19.82],[5.66,19.2],[8.47,18.17],[11.3,16.95],[14.1,15.6],[16.9,14.22],[19.7,12.89],[END,12.72]])
const facet=traced([[0,.6],[10,.7],[14,.78],[BREAK,.62],[END,.0]])
const FALL=.35
/** Behind the crease the top falls away toward the bracelet. */
const top=(y:number)=>DECK-Math.max(0,y-BREAK)*.54

function buildCase(root:T.Object3D){
 const line=(y:number)=>edge(y)-facet(y)
 const rows=Array.from({length:33},(_,i)=>BREAK*i/32)
 const half:Pair[]=[...rows.map((y):Pair=>[line(y),y]),...[...rows].reverse().map((y):Pair=>[-line(y),y])]
 // The deck runs in one piece from 12 to 6, with the bezel over its hole.
 const deck=new T.Shape([...half,...[...half].map(([x,y])=>[-x,-y] as Pair)].map(([x,y])=>new T.Vector2(x,y)))
 deck.holes.push(new T.Path().absarc(0,0,19.2,0,tau,true))
 put(root,new T.ShapeGeometry(deck,96),satin,0,0,DECK)
 // Bottom of the case, up to the ring of the back.
 const foot=Array.from({length:25},(_,i)=>(END-LEAN)*i/24),low:Pair[]=[...foot.map((y):Pair=>[edge(y),y]),...[...foot].reverse().map((y):Pair=>[-edge(y),y])]
 put(root,new T.ShapeGeometry(new T.Shape([...low,...low.map(([x,y])=>[-x,-y] as Pair)].map(([x,y])=>new T.Vector2(-x,y)))).rotateY(pi),satin,0,0,LOW)
 for(const sy of [-1,1]){
  // The slope behind the crease, and the tongue that reaches into the first link.
  put(root,facing(grid(1,1,(u,v)=>{const y=lerp(BREAK,END,v);return [lerp(-1,1,u)*line(y),sy*y,top(y)]}),[0,0,1]),satin)
  put(root,facing(grid(1,1,(u,v)=>{const y=lerp(END,REACH,v);return [lerp(-POCKET,POCKET,u),sy*y,top(y)]}),[0,0,1]),satin)
  put(root,facing(grid(1,1,(u,v)=>[lerp(-POCKET,POCKET,u),sy*REACH,lerp(2.75,top(REACH),v)]),[0,sy,0]),wall)
  put(root,facing(grid(1,1,(u,v)=>[lerp(-POCKET,POCKET,u),sy*lerp(END-LEAN,REACH,v),lerp(LOW,2.75,v)]),[0,0,-1]),satin)
  // Quick-release pins stand under the tongue.
  for(const sx of [-1,1]){
   put(root,new T.BoxGeometry(1,1.1,.9),polish,sx*4.9,sy*20.6,2.15)
   put(root,facing(grid(1,1,(u,v)=>[sx*POCKET,sy*lerp(END-LEAN*(1-u),REACH,v),lerp(lerp(LOW,2.75,v),top(lerp(END,REACH,v)),u)]),[sx,0,0]),wall)
   const at=(y:number,z:number):Point=>[sx*edge(y),sy*y,z]
   const rim=(y:number)=>top(y)-FALL*facet(min(y,BREAK))/.62*(y>BREAK?(END-y)/(END-BREAK):1)
   put(root,lookOut(facing(grid(1,64,(u,v)=>{const y=END*v,x=lerp(line(y),edge(y),u);return [sx*x,sy*y,lerp(top(y),rim(y),u)]}),[sx*.7,0,.7])),polish)
   // The flank leans in toward the wrist at its ends.
   put(root,facing(patch((q,p)=>at(q*(END-LEAN*(1-p)),lerp(LOW,rim(q*END),p)),64,4,(u,v)=>[u,v]),[sx,0,0]),satin)
   put(root,facing(grid(1,2,(u,v)=>{const y=END-LEAN*(1-v);return [sx*lerp(POCKET,edge(y),u),sy*y,lerp(LOW,top(END),v)]}),[0,sy,0]),satin)
  }
 }
 // Crown guards: a brushed plate with a polished edge and a hexagon screw on each side of the crown.
 for(const sy of [-1,1]){
  const outer:Pair[]=[[16.4,11.35],[17.2,11.05],[18.6,10.35],[19.1,9.75],[19.75,8.4],[20.3,7],[20.7,5.6],[21.02,4.4],[21.27,3.1],[21.3,2.4],[17.8,2.4]]
  const low=2.7,high=5.15,cut=.42
  const wound=sy>0?[...outer].reverse():outer
  const pts=wound.map(([x,y]):Pair=>[x,sy*y])
  // Shrunk outline of the upper face, so that the polished edge slopes.
  const inner=(x:number,y:number):Pair=>{const a=abs(y);return a<3?[x-cut*(x>18?1:0),y]:[x-cut*(x>18.8?.95:x>18?.6:.1),y-sign(y)*cut*(a>10?.75:.32)]}
  const ring=pts.length
  for(const [z0,z1] of [[high-.4,high],[low+.4,low]] as const)put(root,lookOut(facing(grid(ring-1,1,(u,v)=>{
   const [x,y]=pts[Math.round(u*(ring-1))],[a,b]=inner(x,y)
   return v?[a,b,z1]:[x,y,z0]
  }),[.7,0,sign(z1-z0)*.7])),polish)
  put(root,facing(grid(ring-1,1,(u,v)=>{const [x,y]=pts[Math.round(u*(ring-1))];return [x,y,lerp(low+.4,high-.4,v)]}),[1,0,0]),satin)
  const face=new T.Shape(pts.map(([x,y])=>new T.Vector2(...inner(x,y))))
  put(root,facing(new T.ShapeGeometry(face),[0,0,1]),satin,0,0,high)
  put(root,facing(new T.ShapeGeometry(face),[0,0,-1]),satin,0,0,low)
  const screw=groupAt(root,20.36,sy*6.8,(low+high)/2,sy*.265)
  screw.rotation.order='ZYX';screw.rotation.y=pi/2
  put(screw,polar([[.78,.03],[.68,.015],[.001,.015]],0,0,32),MAT.darkVoid)
  put(screw,polar([[.66,0],[.66,.05],[.58,.09],[.36,.09]],0,0,32),polish)
  put(screw,new T.CircleGeometry(.36,6),wall,0,0,.03)
 }
}

/**
 * The twelve-sided step that stands on the front and on the back: a polished cone that flat cuts end in
 * arcs, blasted hollows under the arcs and a thin round lip around them. `s` is 1 for the front.
 */
function dodecagon(root:T.Object3D,s:1|-1,{flat,flatZ,side,foot,lip}:{flat:number;flatZ:number;side:number;foot:number;lip:number}){
 const corner=side/cos(pi/12),drop=(r:number)=>lerp(flatZ,foot,(r-flat)/(corner-flat))
 for(let i=0;i<12;i++){
  const mid=i*pi/6,at=(q:number)=>mid+(q-.5)*pi/6,R=(q:number)=>side/cos((q-.5)*pi/6)
  const spot=(r:number,a:number,z:number):Point=>[r*sin(a),r*cos(a),z],out:Point=[sin(mid),cos(mid),s*.8]
  put(root,lookOut(facing(patch((q,v)=>{const r=lerp(flat,R(q),v);return spot(r,at(q),drop(r))},14,3,(u,v)=>[u,v]),out)),polish)
  put(root,facing(grid(14,1,(u,v)=>spot(R(u),at(u),lerp(foot,drop(R(u)),v))),[sin(mid),cos(mid),0]),blasted)
  put(root,facing(grid(14,1,(u,v)=>spot(lerp(R(u),lip+.02,v),at(u),foot)),[0,0,s]),blasted)
 }
}

function buildBezel(root:T.Object3D){
 dodecagon(root,1,{flat:18.05,flatZ:TOP,side:18.66,foot:7.3,lip:19.3})
 put(root,polar([[19.3,7.28],[19.31,7.36],[19.45,7.3]]),polish)
 put(root,lookOut(polar([[19.45,7.3],[19.45,DECK-.05]])),satin)
 put(root,new T.RingGeometry(17.16,18.05,192),satin,0,0,TOP)
 put(root,polar([[17.08,TOP-.35],[17.16,TOP-.12],[17.16,TOP]]),MAT.darkVoid)
 // Edge of the sapphire, then the brushed wall down to the dial.
 put(root,polar([[16.84,HEIGHT-.02],[17,HEIGHT-.05],[17.1,HEIGHT-.17],[17.1,TOP-.3]]),sharedStd({color:0xd4d9dc,metalness:.2,roughness:.25,envMapIntensity:1}))
 put(root,polar([[16.3,DIAL_Z],[16.52,8.3],[16.84,HEIGHT-.02]]),rehaut).receiveShadow=false
 const glass=put(root,new T.CircleGeometry(16.86,128),MAT.crystal,0,0,HEIGHT-.03)
 glass.renderOrder=1
}

/* ---------- Back and crown ---------- */

const backMark=once(()=>sharedStd({
 transparent:true,metalness:.35,roughness:.5,envMapIntensity:.5,polygonOffset:true,polygonOffsetFactor:-2,
 map:dialCanvas(2048,17.3,c=>{
  c.fillStyle='#4b4b4a'
  const font='500 1.5px "Century Gothic", Futura, Montserrat, Arial',R=15.55
  along(c,'10 ATM',80,102,R,font)
  along(c,'S22-082',258,286,R,font)
  // The lower words stand upright, with their feet toward the edge.
  const under=(text:string,from:number,to:number)=>{
   c.font=font;c.textAlign='center';c.textBaseline='middle'
   ;[...text].forEach((l,i)=>{c.save();c.rotate((lerp(from,to,(i+.5)/text.length)-180)*pi/180);c.fillText(l,0,R);c.restore()})
  }
  under('STAINLESS STEEL',172,130);under('SWISS MADE',224,192)
 })
}))
/** Sellita SW200-2 under a skeleton rotor with the name around its rim. */
const movement=once(()=>sharedStd({metalness:.3,roughness:.4,envMapIntensity:.8,map:dialCanvas(2048,13.55,c=>{
 const ring=(r:number,w:number,color:string)=>{c.lineWidth=w;c.strokeStyle=color;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 const disc=(x:number,y:number,r:number,color:string)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
 const random=seeded(107)
 c.fillStyle='#8f8f8f';c.fillRect(-14,-14,28,28)
 for(let r=.2;r<13.5;r+=.09)ring(r,.05,`rgba(${random()>.5?'255,255,255':'40,40,40'},${.1+random()*.12})`)
 ring(13.2,.7,'#6b6b6b')
 // Balance with its bridge.
 disc(-1.2,-8,4.2,'#575757');c.lineWidth=.42;c.strokeStyle='#c39a5c';c.beginPath();c.arc(-1.2,-8,3.6,0,tau);c.stroke()
 c.lineWidth=.35;c.beginPath();c.moveTo(-4.8,-8);c.lineTo(2.4,-8);c.stroke()
 c.fillStyle='#b5b5b4';c.beginPath();c.moveTo(-6.6,-4);c.lineTo(-1.8,-7.2);c.lineTo(.3,-6.4);c.lineTo(-.3,-4.4);c.lineTo(-5.8,-2.4);c.closePath();c.fill()
 disc(-1,-6.1,1.35,'#d2d2d0');disc(-1,-6.1,.85,'#c59a55');disc(-1,-6.1,.55,'#a8336a')
 // Wheels and screws of the automatic work.
 for(const [x,y,r] of [[-7.6,1.6,2.4],[-8,5,1.7],[3.2,-5.2,1.7]] as const){
  disc(x,y,r,'#4a4a4b');for(let i=0;i<26;i++){const a=i*tau/26;disc(x+r*cos(a),y+r*sin(a),.17,'#8d8a84')}
  disc(x,y,r*.55,x>0?'#bb9360':'#9a9a99')
 }
 for(const [x,y] of [[-9.3,-1.4],[-5.6,-2.2],[-5,6.6],[-10.6,1.2],[-9.2,7.6]] as const){
  disc(x,y,.75,'#5a5b5e');disc(x,y,.6,'#c4c5c7');c.save();c.translate(x,y);c.rotate(x);c.fillStyle='#4a4a4b';c.fillRect(-.55,-.09,1.1,.18);c.restore()
 }
 // Rotor, from half past one to half past seven.
 const from=-50*pi/180,to=130*pi/180
 const sector=(r0:number,r1:number,a0:number,a1:number)=>{c.beginPath();c.arc(0,0,r1,a0,a1);c.arc(0,0,r0,a1,a0,true);c.closePath()}
 c.fillStyle='rgba(20,20,20,.5)';sector(0,13.2,from-.05,to+.05);c.fill()
 sector(0,13,from,to);c.fillStyle='#c3c3c2';c.fill()
 for(let y=-13;y<13;y+=.12){c.save();c.clip();c.fillStyle=`rgba(${random()>.5?'255,255,255':'60,60,60'},${random()*.16})`;c.fillRect(-13,y,26,.08);c.restore()}
 sector(7.9,10.5,from,to);c.fillStyle='#a3a3a2';c.fill()
 for(const [a0,a1] of [[-42,4],[76,122]] as const){sector(4.1,7.2,a0*pi/180,a1*pi/180);c.fillStyle='#6f6f6e';c.fill();c.lineWidth=.12;c.strokeStyle='#e4e4e2';c.stroke()}
 c.font='700 1.75px "Century Gothic", Futura, Montserrat, Arial';c.textAlign='center';c.textBaseline='middle'
 const name='CHRISTOPHER WARD'
 ;[...name].forEach((l,i)=>{const a=lerp(121,-41,(i+.5)/name.length)*pi/180;c.save();c.rotate(a-pi/2);c.fillStyle='#3e3e3d';c.fillText(l,.05,9.25);c.fillStyle='#f0f0ee';c.fillText(l,0,9.18);c.restore()})
 c.fillStyle='#5b5b5a';c.save();c.translate(5.7,3.1);c.rotate(-pi/2);flags((x,y,w,h)=>c.fillRect(x*.75,-(y+h)*.75,w*.75,h*.75));c.restore()
 disc(0,0,3.1,'#c9c9c8');disc(0,0,2.3,'#2f2e2e');disc(0,0,1.75,'#a86f52');disc(0,0,1.15,'#d5d5d3');c.fillStyle='#555';c.fillRect(-1,-.14,2,.28)
})}))
/** The twin flags of the logo, as rectangles around its middle: a Swiss cross beside four squares. */
export function flags(rect:(x:number,y:number,w:number,h:number)=>void){
 rect(-2.45,-.41,2.43,.82);rect(-1.64,.41,.82,.81);rect(-1.64,-1.21,.82,.8)
 for(const x of [-.02,1.58])for(const y of [-1.23,.38])rect(x,y,.84,.84)
}

function buildBack(root:T.Object3D){
 dodecagon(root,-1,{flat:17.3,flatZ:0,side:18,foot:1.25,lip:18.75})
 put(root,lookOut(polar([[18.75,LOW+.05],[18.75,1.25]])),satin)
 const plate=new T.Shape().absarc(0,0,17.3,0,tau,false)
 plate.holes.push(new T.Path().absarc(0,0,13.55,0,tau,true))
 for(let i=0;i<6;i++){
  const a=i*pi/3,x=15.55*sin(a),y=15.55*cos(a)
  plate.holes.push(new T.Path().absarc(x,y,.98,0,tau,true))
  const hole=groupAt(root,x,y,0)
  hole.rotation.y=pi
  put(hole,polar([[.98,-.5],[.98,0]],0,0,40),wall)
  put(hole,polar([[.97,-.5],[.9,-.14],[.82,-.08],[.52,-.08]],0,0,40),polish)
  put(hole,new T.CylinderGeometry(.52,.52,.3,6,1,true).rotateX(pi/2),wall,0,0,-.23).material=wall
  put(hole,new T.CircleGeometry(.53,6),MAT.darkVoid,0,0,-.3)
 }
 put(root,new T.ShapeGeometry(plate,96).rotateY(pi),satin)
 put(root,new T.RingGeometry(13.6,17.28,128).rotateY(pi),backMark(),0,0,-.012).castShadow=false
 put(root,facing(polar([[13.55,0],[13.3,1.3]]),[0,0,-1]),polish)
 put(root,new T.CircleGeometry(13.55,96).rotateY(pi),movement(),0,0,1.25)
 const glass=put(root,new T.CircleGeometry(13.5,96).rotateY(pi),MAT.crystal,0,0,.1)
 glass.renderOrder=1
}

function buildCrown(root:T.Object3D){
 const crown=groupAt(root,19.4,-.1,3.95)
 crown.rotation.y=pi/2
 // Twelve broad hollows around the grip.
 put(crown,polar([[2.2,0],[2.2,.45],[2.55,.5],[2.9,.8],[2.9,2.85],[2.72,3.12]],12,.3,360,.62),polish)
 put(crown,polar([[2.76,2.95],[2.74,3.1],[2.35,3.42],[2.2,3.44]]),polish)
 put(crown,polar([[2.2,3.44],[2.14,3.3]]),polish)
 put(crown,new T.CircleGeometry(2.16,64),blasted,0,0,3.3)
 const mark=groupAt(crown,0,0,3.29,pi/2)
 flags((x,y,w,h)=>slab(mark,[[x*.72+.03,y*.72+.03],[(x+w)*.72-.03,y*.72+.03],[(x+w)*.72-.03,(y+h)*.72-.03],[x*.72+.03,(y+h)*.72-.03]],polish,0,.1,.03))
}

/* ---------- Dial ---------- */

const RING=14.86,DIAL=16.32,RAISED=.17
const blue=(color:number)=>sharedStd({color,metalness:.35,roughness:.5,envMapIntensity:.5})
const ground=blue(0x00477f),crest=blue(0x085d99),lit=blue(0x5aa3d0),lean=blue(0x2380bb),shade=blue(0x012c56),dusk=blue(0x013763),track=blue(0x003f77)

const WINDOW:[number,number,number,number]=[-1.0,-11.65,1.0,-9.0],FRAME:[number,number,number,number]=[-1.3,-11.95,1.32,-8.72]
/** What is left of a convex face outside the frame of the date. */
function around(face:Point[]):Point[][]{
 const out:Point[][]=[]
 let rest=face
 for(const [axis,limit,way] of [[0,FRAME[0],-1],[0,FRAME[2],1],[1,FRAME[1],-1],[1,FRAME[3],1]] as const){
  const beyond=(p:Point)=>(p[axis]-limit)*way,cut=(keep:1|-1)=>{
   const poly:Point[]=[]
   rest.forEach((p,i)=>{
    const q=rest[(i+1)%rest.length],a=beyond(p)*keep,b=beyond(q)*keep
    if(a>=0)poly.push(p)
    if(a*b<0){const t=a/(a-b);poly.push(p.map((n,k)=>lerp(n,q[k],t)) as Point)}
   })
   return poly
  }
  const away=cut(1)
  if(away.length>2)out.push(away)
  rest=cut(-1)
  if(rest.length<3)break
 }
 return out
}
/** Low pyramids in the shape of a Swiss cross. Their pitch is 1.745 by 1.525 mm, and every other row is shifted by half. */
function pyramids(p:T.Object3D){
 const h=.27,arm=.835,wide=.25,high=.15,end=.02
 const skins=new Map<T.Material,Point[][]>([crest,lit,lean,shade,dusk].map(m=>[m,[]]))
 for(let row=-10;row<=10;row++)for(let col=-9;col<=9;col++){
  const x=1.745*(col+(row&1?.5:0)),y=.02+1.525*row
  if(Math.hypot(x,y)>RING+.84)continue
  const add=(m:T.Material,...face:Point[])=>{for(const part of around(face.map(([a,b,c]):Point=>[x+a,y+b,c])))skins.get(m)!.push(part)}
  add(crest,[-h,-h,high],[h,-h,high],[h,h,high],[-h,h,high])
  for(const [m,a] of [[lit,0],[lean,1],[shade,2],[dusk,3]] as const){
   const turn=([u,v,z]:Point):Point=>[u*cos(a*pi/2)-v*sin(a*pi/2),u*sin(a*pi/2)+v*cos(a*pi/2),z]
   // An arm slopes from the crest to the ground and widens on its way, with low walls beside it.
   const near=[turn([-wide,h,high]),turn([wide,h,high])],far=[turn([-h-.02,arm,end]),turn([h+.02,arm,end])]
   add(m,near[0],near[1],far[1],far[0])
   for(const i of [0,1]){
    const q=near[i],r=far[i],face:Point[]=[q,r,[r[0],r[1],0],[q[0],q[1],0]]
    add(a%2?(i^+(a===3)?lit:shade):(i^+(a===2)?dusk:lean),...(i?[...face].reverse():face))
   }
   add(m,far[0],far[1],[far[1][0],far[1][1],0],[far[0][0],far[0][1],0])
  }
 }
 for(const [m,faces] of skins)facets(p,faces.map(f=>{
  const [a,b,c]=f,z=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
  return z<-1e-6?[...f].reverse():f
 }),m).castShadow=false
}

const print=once(()=>{
 const alphaMap=dialCanvas(4096,DIAL,c=>{
  c.fillStyle='#000';c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
  c.fillStyle=c.strokeStyle='#fff'
  spaced(c,[['A',-2.91,-2.26],['U',-2.17,-1.6],['T',-1.49,-.97],['O',-.94,-.21],['M',-.11,.6],['A',.7,1.35],['T',1.36,1.87],['I',1.96,2.12],['C',2.24,2.89]],6.045,.71,.16)
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*pi/30)
   if(i%5)c.fillRect(-.105,-15.74,.21,.48);else c.fillRect(-.31,-15.8,.62,.62)
   c.restore()
  }
  for(const [letter,angle,w] of [['S',15.97,.42],['W',13,.63],['I',11,.13],['S',9.3,.42],['S',7.27,.42],['M',-8.1,.54],['A',-11.2,.48],['D',-13.55,.42],['E',-16,.35]] as const){
   c.save();c.rotate(angle*pi/180);spaced(c,[[letter,-w/2,w/2]],13.98,.49,.12);c.restore()
  }
 })
 alphaMap.colorSpace=T.NoColorSpace
 return sharedStd({color:0xf4f5f5,transparent:true,roughness:.6,envMapIntensity:.8,polygonOffset:true,polygonOffsetFactor:-2,alphaMap})
})
const DATE_Y=-10.31
const dateDisc=once(()=>sharedStd({roughness:.6,envMapIntensity:.3,map:calendarTex(400,530,{date:8},(c,roll)=>{
 c.scale(200,200);c.translate(1,1.325)
 c.fillStyle='#003c74';c.fillRect(-2,-2,4,4)
 c.strokeStyle='#f3f1ec'
 roll('date',[-1,-1.325,2,2.65],value=>figures(c,value,{x:-.02,y:-.015,height:2.08,pen:.19,one:1.09,two:1.78,gap:.18}),'left')
})}))

/** Turn every face of a convex body outward. */
function body(parent:T.Object3D,faces:Point[][],[x,y,z]:Point,material:T.Material){
 return facets(parent,faces.map(f=>{
  const [a,b,c]=f.map(p=>new T.Vector3(...p)),n=b.clone().sub(a).cross(c.sub(a))
  return n.dot(a.sub(new T.Vector3(x,y,z)))<0?[...f].reverse():f
 }),material)
}
/** A plateau with sloping flanks over an outline. Both are right halves, from the outer end to the inner one. */
function plateau(parent:T.Object3D,foot:Pair[],roof:Pair[],low:number,high:number,material:T.Material){
 const outer=mirror(foot),inner=mirror(roof),faces:Point[][]=[],n=outer.length
 for(let i=0;i<n;i++){
  const k=(i+1)%n,[a,b,c,d]=[outer[i],outer[k],inner[k],inner[i]]
  faces.push([[...a,0],[...b,0],[...b,low],[...a,low]],[[...a,low],[...b,low],[...c,high],[...d,high]])
 }
 const y=foot.reduce((sum,p)=>sum+p[1],0)/foot.length
 body(parent,faces,[0,y,low/2],material)
 body(parent,[inner.map(([x,y]):Point=>[x,y,high])],[0,y,low/2],satin)
}
const inlay=(parent:T.Object3D,points:Pair[],high:number)=>slab(parent,mirror(points),MAT.lumeBlue,high-.05,.06,.003)

function buildDial(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z)
 const plate=new T.Shape().absarc(0,0,RING+.1,0,tau,false),[l,b,r,t]=FRAME
 plate.holes.push(new T.Path([[l,b],[l,t],[r,t],[r,b]].map(([x,y])=>new T.Vector2(x,y))))
 put(p,new T.ShapeGeometry(plate,96),ground).castShadow=false
 pyramids(p)
 // Raised minute track.
 put(p,polar([[RING,-.01],[RING,RAISED-.05],[RING+.06,RAISED]].reverse() as Pair[]),shade).castShadow=false
 put(p,new T.RingGeometry(RING+.06,DIAL,192),track,0,0,RAISED).castShadow=false
 const words=put(p,new T.CircleGeometry(DIAL,128),print(),0,0,RAISED+.012)
 words.castShadow=false
 // The date lies in a frame with sloping sides.
 const [x0,y0,x1,y1]=WINDOW,sunk=-.32
 const rim=(a:Pair,b2:Pair,c:Pair,d:Pair,m:T.Material)=>{
  const face=facing(grid(1,1,(u,v)=>{const q=(i:0|1)=>lerp(lerp(a[i],b2[i],u),lerp(d[i],c[i],u),v);return [q(0),q(1),lerp(.06,-.1,v)]}),[0,0,1])
  put(p,face,m).castShadow=false
  put(p,facing(grid(1,1,(u,v)=>[lerp(d[0],c[0],u),lerp(d[1],c[1],u),lerp(-.1,sunk,v)]),[-(d[0]+c[0])/2,DATE_Y-(d[1]+c[1])/2,0]),shade).castShadow=false
 }
 rim([l,t],[r,t],[x1,y1],[x0,y1],dusk);rim([l,b],[r,b],[x1,y0],[x0,y0],crest);rim([l,b],[l,t],[x0,y1],[x0,y0],dusk);rim([r,b],[r,t],[x1,y1],[x1,y0],crest)
 put(p,new T.PlaneGeometry(x1-x0,y1-y0),dateDisc(),(x0+x1)/2,(y0+y1)/2,sunk+.01)

 const low=.16,high=.62
 const marker=(g:T.Object3D)=>{
  plateau(g,[[.8,14.36],[1.07,13.95],[.52,9.85],[.3,9.53]],[[.76,14.33],[.8,14.2],[.3,9.7],[.26,9.62]],low,high,hand)
  inlay(g,[[.64,14.32],[.235,11]],high)
 }
 for(let i=1;i<12;i++)if(i!==6)marker(groupAt(p,0,0,0,-i*pi/6))
 for(const s of [-1,1])marker(groupAt(p,s*.176,0,0,-s*.0673))
 const six=groupAt(p,0,0,0,pi)
 plateau(six,[[.8,14.36],[1.09,13.95],[.88,12.24]],[[.76,14.33],[.8,14.2],[.56,12.28]],low,high,hand)
 inlay(six,[[.62,14.32],[.42,12.29]],high)

 // Applied logo, brushed from 12 to 6.
 const logo=groupAt(p,0,6.1,.1)
 const cross:Pair[]=[[-1.64,1.22],[-1.64,.41],[-2.45,.41],[-2.45,-.41],[-1.64,-.41],[-1.64,-1.21],[-.82,-1.21],[-.82,-.41],[-.03,-.41],[-.03,.41],[-.82,.41],[-.82,1.22]]
 const k=.03,mid:Pair=[-1.235,0]
 slab(logo,cross.map(([x,y]):Pair=>[x-k*sign(x-mid[0]),y-k*sign(y-mid[1])]),satin,0,.22,k)
 for(const x of [-.02,1.58])for(const y of [-1.23,.38])slab(logo,[[x+k,y+k],[x+.84-k,y+k],[x+.84-k,y+.84-k],[x+k,y+.84-k]],satin,0,.22,k)

 blade(handAt(p,'hour',.85,55.6*pi/180),{base:2.2,half:1.06,neck:.42,from:1.55,tip:8.97,tipHalf:.44,lume:[[.24,7.72],[.49,2.76]],boss:1.3})
 blade(handAt(p,'minute',1.22,-52.8*pi/180),{base:2.42,half:.78,neck:.4,from:1.9,tip:15.15,tipHalf:.44,lume:[[.18,13.92],[.37,2.84]],boss:1.02})
 const seconds=handAt(p,'seconds',1.62,-198*pi/180)
 slab(seconds,mirror([[.05,15.62],[.23,.4],[.17,-.4],[.28,-5.6]]),polish,.02,.08,.02)
 put(seconds,polar([[.57,0],[.57,.18],[.5,.24],[.001,.24]],0,0,64),polish)
 put(seconds,polar([[.29,.22],[.29,.3],[.25,.33],[.12,.33],[.09,.25],[.001,.25]],0,0,48),polish)
 coin(p,polish,.6,0,1.6)
}
interface Blade {base:number;half:number;neck:number;from:number;tip:number;tipHalf:number;lume:Pair[];boss:number}
/** A wide blade with a level top around its lume and polished slopes on both sides. */
function blade(parent:T.Object3D,{base:b,half,neck,from,tip,tipHalf,lume,boss}:Blade){
 const slope=.27*half/.8,high=.24
 plateau(parent,[[tipHalf*.5,tip],[tipHalf,tip-.26],[half,b],[neck,from]],[[tipHalf*.45,tip-.06],[tipHalf-.12,tip-.3],[half-slope,b+.02],[neck-.03,from+.02]],.05,high,hand)
 inlay(parent,lume,high)
 slab(parent,mirror([[neck,.5],[neck,from+.1]]),hand,.02,.18,.02)
 put(parent,polar([[boss,-.02],[boss,.17],[boss-.09,.25],[.001,.25]]),satin)
}

/* ---------- Bracelet ---------- */

const THICK=2.8,FIRST=6.2,PITCH=5.4,WIDE=25.1,NARROW=17,GAP=.1,CHAMFER=.75,DROP=.62,TONGUE=1.7
/** Width of the links and of their tongues by distance from the case, read at every joint. */
const width=traced([[0,WIDE],[6.2,21.35],[11.6,19.35],[17,17.95],[22.4,17.2],[27.8,NARROW],[80,NARROW],[200,NARROW]])
const tongue=traced([[0,2*POCKET],[6.2,13.8],[11.6,12.85],[17,11.75],[22.4,10.9],[27.8,10.5],[80,10.5],[200,10.5]])
const bevel=traced([[0,.98],[6.2,.92],[11.6,.8],[17,.65],[22.4,.52],[27.8,.48],[80,.48],[200,.48]])

interface LinkSpec {length:number;start:number;inside:number;outside:number;flip?:1|-1}
/**
 * One solid link. It takes the tongue of the link before it into a notch and reaches into the next one with its own.
 * Every edge that looks back to the case is a wide polished chamfer, and so are both flanks.
 */
function link(links:Links,frame:Frame,{length,start,inside,outside,flip=1}:LinkSpec){
 const h=length/2,t=THICK/2,at=(y:number)=>start+y+h
 const out=(y:number)=>width(at(y))/2,rim=(y:number)=>bevel(at(y)),pin=tongue(at(h))/2,notch=tongue(at(-h))/2+GAP
 const lip=-h+inside+GAP,back=lip+CHAMFER,front=-h+CHAMFER,tip=h+outside
 const roof=(y:number)=>t-.07*clamp(y/h,-1,1)**2
 const seam=(y:number)=>y<back?notch:lerp(notch,outside?pin:notch,clamp((y-back)/(h-back),0,1))
 const sheet=(material:T.Material,[x,y,z]:Point,nx:number,ny:number,spot:(u:number,v:number)=>Point)=>links.part(frame,facing(grid(nx,ny,(u,v)=>{
  const [a,b,c]=spot(u,v);return [a,flip*b,c]
 }),[x,flip*y,z]),material)
 const up:Point=[0,0,1],down:Point=[0,0,-1],ahead:Point=[0,1,0],behind:Point=[0,-1,0]
 // Middle, from the notch to the end of the tongue.
 sheet(satin,up,1,10,(u,v)=>{const y=lerp(back,h,v);return [lerp(-1,1,u)*seam(y),y,roof(y)]})
 if(outside){
  sheet(satin,up,1,2,(u,v)=>{const y=lerp(h,tip,v);return [lerp(-pin,pin,u),y,roof(h)-.03*v]})
  sheet(wall,ahead,1,1,(u,v)=>[lerp(-pin,pin,u),tip,lerp(.35-t,roof(h)-.03,v)])
  sheet(satin,down,1,1,(u,v)=>[lerp(-pin,pin,u),lerp(h,tip,v),lerp(-t,.35-t,v)])
 }
 else{
  // The halves of the clasp part here, so the end shows once it opens.
  const flat=out(h)-rim(h)
  sheet(satin,ahead,1,1,(u,v)=>[lerp(-flat,flat,u),h,lerp(-t,roof(h),v)])
  for(const s of [-1,1])sheet(satin,ahead,1,1,(u,v)=>[s*(out(h)-rim(h)*(1-u)),h,lerp(-t,roof(h)-DROP*u,v)])
 }
 sheet(polish,[0,-.7,.7],1,2,(u,v)=>[lerp(-notch,notch,u),lerp(lip,back,v),lerp(roof(lip)-DROP,roof(back),v)])
 sheet(wall,behind,1,1,(u,v)=>[lerp(-notch,notch,u),lip,lerp(-t,roof(lip)-DROP,v)])
 sheet(satin,down,1,1,(u,v)=>{const y=lerp(lip,h,v);return [lerp(-1,1,u)*out(y),y,-t]})
 // A floor under the tongue in the notch, or skin shows through the slits beside it.
 sheet(wall,up,1,1,(u,v)=>[lerp(-notch,notch,u),lerp(-h+.1,lip,v),-.7])
 for(const s of [-1,1]){
  const side:Point=[s,0,0]
  sheet(satin,up,2,12,(u,v)=>{
   // The chamfer cuts the first part of the side, and the strip follows the notch past it.
   const y=lerp(front,h,v);return [s*lerp(seam(y),out(y)-rim(y),u),y,roof(y)]
  })
  sheet(polish,[0,-.7,.7],1,2,(u,v)=>{const y=lerp(-h,front,v);return [s*lerp(notch,out(y)-rim(y)*v,u),y,lerp(roof(-h)-DROP,roof(front),v)]})
  sheet(polish,[s*.6,0,.8],1,12,(u,v)=>{const y=lerp(lerp(front,-h,u),h,v);return [s*(out(y)-rim(y)*(1-u)),y,roof(y)-DROP*u]})
  sheet(satin,side,12,1,(u,v)=>{const y=lerp(-h,h,u);return [s*out(y),y,lerp(-t,roof(y)-DROP,v)]})
  sheet(satin,behind,1,1,(u,v)=>[s*lerp(notch,out(-h),u),-h,lerp(-t,roof(-h)-DROP,v)])
  sheet(wall,[-s,0,0],4,1,(u,v)=>{const y=lerp(-h,lip,u);return [s*notch,y,lerp(-t,roof(y)-DROP*clamp((front-y)/CHAMFER,0,1),v)]})
  sheet(wall,[-s,0,0],3,1,(u,v)=>{const y=lerp(lip,back,u);return [s*notch,y,lerp(roof(y)-DROP*(1-u),roof(y),v)]})
  sheet(satin,down,1,1,(u,v)=>{const y=lerp(-h,lip,v);return [s*lerp(notch,out(y),u),y,-t]})
  if(outside){
   sheet(satin,ahead,1,1,(u,v)=>[s*lerp(pin,out(h)-rim(h),u),h,lerp(-t,roof(h),v)])
   sheet(satin,ahead,1,1,(u,v)=>[s*(out(h)-rim(h)*(1-u)),h,lerp(-t,roof(h)-DROP*u,v)])
   sheet(wall,side,1,1,(u,v)=>[s*pin,lerp(h,tip,u),lerp(lerp(-t,.35-t,u),roof(h)-.03*u,v)])
   // A ledge inside the next link closes the slit, or skin shows through on a small wrist.
   sheet(wall,up,1,1,(u,v)=>[s*lerp(pin,out(h)-.45,u),lerp(h-.2,h+1,v),-.35])
  }
 }
 if(outside)sheet(wall,up,1,1,(u,v)=>[lerp(-pin+.05,pin-.05,u),lerp(tip-.2,tip+.8,v),-.5])
}

/* The last link before the clasp has a long tongue that slides in and out by 1.5 mm. It is shown pushed in. */
const HALF=8.05,LONG=3.75
type Stroke=(line:Path2D)=>void
/** The name on the clasp, drawn with an even pen in mm. Y points up from the seam. */
const letters=(...strokes:Stroke[])=>(c:CanvasRenderingContext2D)=>{
 const line=new Path2D();for(const s of strokes)s(line)
 for(const [d,color] of [[.045,'#f1f1ef'],[0,'#63615f']] as const){
  c.save();c.translate(d,d);c.scale(1,-1);c.lineWidth=.27;c.lineCap='butt';c.lineJoin='round';c.strokeStyle=color;c.stroke(line);c.restore()
 }
}
const stem=(x:number,a:number,b:number):Stroke=>l=>{l.moveTo(x,a);l.lineTo(x,b)}
const bowl=(x:number,y:number,r:number,a=0,b=360):Stroke=>l=>{const f=a*pi/180;l.moveTo(x+r*cos(f),y+r*sin(f));l.arc(x,y,r,f,b*pi/180)}
const arch=(x:number,w:number,y:number):Stroke=>l=>{l.moveTo(x,y-.45);l.bezierCurveTo(x+.05,y+.02,x+w,y+.12,x+w,y-.5);l.lineTo(x+w,y-1.06)}
const hook=(x:number,w:number,y:number):Stroke=>l=>{l.moveTo(x,y-.5);l.quadraticCurveTo(x+.04,y-.08,x+w,y-.13)}
const christopher=once(()=>engraving(12.4,2.6,letters(
 bowl(-5.32,.25,.63,42,318),stem(-4.42,-.5,1),arch(-4.42,.88,.55),stem(-3.18,-.5,.55),hook(-3.18,.55,.55),stem(-2.35,-.5,.55),stem(-2.35,.76,1),
 l=>{l.moveTo(-1.32,.33);l.bezierCurveTo(-1.55,.52,-1.92,.42,-1.88,.2);l.bezierCurveTo(-1.84,-.02,-1.32,.05,-1.34,-.18);l.bezierCurveTo(-1.36,-.45,-1.8,-.45,-1.98,-.22)},
 l=>{l.moveTo(-.78,.82);l.lineTo(-.78,-.2);l.quadraticCurveTo(-.78,-.42,-.42,-.35)},stem(-.78,.4,.41),l=>{l.moveTo(-1.08,.42);l.lineTo(-.42,.42)},
 bowl(.32,.03,.42),stem(1.18,-.98,.55),bowl(1.62,.03,.42),stem(2.44,-.5,1),arch(2.44,.78,.55),
 bowl(3.98,.03,.42,0,318),l=>{l.moveTo(3.56,.02);l.lineTo(4.5,.02)},stem(4.77,-.5,.55),hook(4.77,.5,.55)
)))
const ward=once(()=>engraving(6,2.4,letters(
 l=>{l.moveTo(-2.33,.75);l.lineTo(-1.82,-.62);l.lineTo(-1.35,.62);l.lineTo(-.88,-.62);l.lineTo(-.42,.75)},
 bowl(.05,-.22,.42),stem(.47,-.75,.3),stem(.95,-.75,.3),hook(.95,.5,.3),bowl(2.02,-.22,.42),stem(2.44,-.75,.75)
)))
const butterfly:ClaspStyle={half:HALF,build(space:ClaspSpace){
 const spot=(s:number)=>{const {y,z}=space.surface(s,-THICK/2);return new T.Vector3(0,y,z)}
 for(const side of [12,6] as const){
  const k=side===6?1:-1,piece=space.piece(side===6?'clasp-lock':'clasp-link',side)
  const a=spot(k>0?0:-HALF),b=spot(k>0?HALF:0),line=b.clone().sub(a).normalize()
  const frame:Frame={origin:a.lerp(b,.5),along:line,up:new T.Vector3(0,-line.z,line.y)}
  link(piece.links,frame,{length:HALF-.04,start:100,inside:LONG,outside:0,flip:k>0?-1:1})
  if(k>0)piece.decal(christopher(),12.4,2.6,1.52,-.02,-.4);else piece.decal(ward(),6,2.4,-1.27,-.02,-.45)
  piece.done()
 }
 base(space,space.low+.95,space.width/2+.1,[1.2,7.3,1.75],polish)
 fold(space,[-1,0],[-16,-.4],[16,-.4],[1,0])
}}

function bracelet(root:T.Object3D,a:number,b:number){
 const path=new BandPath(integratedCurve(a,b,END+.08,top(END)-.06,THICK+.18,.5))
 let s=0
 buildPlates(root,{
  path,thick:THICK,first:FIRST,pitch:PITCH,width:WIDE,claspWidth:NARROW,clasp:butterfly,
  plate(links,frame,{length,index,last}){
   link(links,frame,{length:length-GAP,start:s,inside:index?TONGUE:REACH-END,outside:last?LONG:TONGUE})
   s+=length
  }
 })
}

export function twelve(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildBezel(root)
 buildBack(root)
 buildCrown(root)
 buildDial(root)
 fitBand(root,a,b,bracelet)
 return root
}

export const models:Models={
 'christopher-ward-twelve-40':twelve
}
