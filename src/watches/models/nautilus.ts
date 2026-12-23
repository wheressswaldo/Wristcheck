import * as T from 'three'
import {buildPlates} from '../bracelet.ts'
import {fold} from '../clasp.ts'
import type {ClaspStyle} from '../clasp.ts'
import {bore,box,coin,facing,grid,groupAt,patch,pierced,polar,put,tau} from '../geometry.ts'
import type {Pair,Point,Surface} from '../geometry.ts'
import {BandPath} from '../links.ts'
import type {Frame,Links} from '../links.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {fitBand,integratedCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI:pi,abs,min,max,hypot,sqrt,atan2,round,sign}=Math
const {lerp,smoothstep}=T.MathUtils

// Patek Philippe Nautilus 5711/1A-010. Plan dimensions come from a straight-on
// photo scaled by the published 40 mm, which Patek measures from 10 to 4 o'clock.
// Height is published as 8.3 mm. Heights of single parts are read from profiles.
const HEIGHT=8.3
const DIAL_Z=5.55
const LUG_END=21.9
/** Top of the case where the bracelet leaves it. */
const LUG_Z=2.75

const satin=metal('steel','satin'),polish=metal('steel','polish'),soft=metal('steel','soft'),frosted=metal('steel','frosted')

/* ---------- Bezel ---------- */

// Four long bowed sides and four short corners. Every ring of the bezel is a
// true parallel of the outline, so the facets keep their mitred corners.
interface Outline {side:number;bow:number;corner:number}
const BEZEL:Outline={side:18.8,bow:29.6,corner:19.95}
const OPENING:Outline={side:14.05,bow:23.5,corner:15}
const inset=({side,bow,corner}:Outline,d:number):Outline=>({side:side-d,bow:bow-d,corner:corner-d})
/** Radius of a long side at an angle from its middle. */
const sideRadius=({side,bow}:Outline,a:number)=>{
 const c=side-bow
 return c*cos(a)+sqrt(bow*bow-(c*sin(a))**2)
}
/** Angle from the middle of a side to its corner. */
function vertexAngle(o:Outline){
 let low=0,high=pi/4
 for(let i=0;i<40;i++){
  const mid=(low+high)/2
  if(sideRadius(o,mid)<o.corner)low=mid
  else high=mid
 }
 return low
}
const outlineRadius=(o:Outline,t:number)=>{
 const quarter=pi/2,a=t-round(t/quarter)*quarter
 return min(o.corner,sideRadius(o,a))
}
/** Rings between two or more outlines, split at the corners so the edges stay crisp. */
function rings(parent:T.Object3D,profile:[Outline,number][],material:T.Material){
 const angles=profile.map(([o])=>vertexAngle(o)),rows=profile.length-1
 for(let sector=0;sector<8;sector++){
  const middle=sector*pi/4,long=sector%2===0
  put(parent,grid(long?72:36,rows,(u,v)=>{
   const k=round(v*rows),[o,z]=profile[k]
   const half=long?angles[k]:pi/4-angles[k],a=lerp(-half,half,u)
   const r=long?sideRadius(o,a):o.corner,t=middle+a
   return [r*cos(t),r*sin(t),z]
  }),material)
 }
}

function buildBezel(root:T.Object3D){
 const top=HEIGHT-.12,skirt=6.12
 // The dark joint between bezel and case is the water-resistant gasket.
 rings(root,[[inset(BEZEL,.55),skirt-.5],[inset(BEZEL,.5),skirt+.1]],MAT.darkVoid)
 rings(root,[[inset(BEZEL,1.4),skirt],[inset(BEZEL,.22),skirt],[inset(BEZEL,.05),skirt+.07],[BEZEL,skirt+.22],[BEZEL,skirt+.5]],polish)
 rings(root,[[BEZEL,skirt+.5],[inset(BEZEL,.05),skirt+.6],[inset(BEZEL,1.5),top-.04],[inset(BEZEL,1.58),top]],polish)
 rings(root,[[inset(BEZEL,1.58),top],[inset(OPENING,-.05),top]],satin)
 rings(root,[[inset(OPENING,-.05),top],[OPENING,top-.05],[OPENING,top-.4]],polish)
 // A stepped ring under the crystal: a dull shelf, a dark joint and a bright lip.
 rings(root,[[OPENING,top-.4],[OPENING,RING],[inset(OPENING,.36),RING]],shelf)
 rings(root,[[inset(OPENING,.36),RING],[inset(OPENING,.44),RING-.12]],MAT.darkVoid)
 // The polished edge mirrors the marker of every hour.
 // They are longest at 12, where the marker is a pair, and at 3, where the date breaks them up.
 const mirrored=(hour:number)=>hour===0?[[-.095,-.005],[.005,.095]]:hour===3?[[-.08,-.035],[-.02,.03],[.045,.08]]:[[-.04,.04]]
 for(let hour=0;hour<12;hour++)for(const [from,to] of mirrored(hour))put(root,grid(6,1,(u,v)=>{
  const a=pi/2-hour*pi/6+lerp(from,to,u),r=outlineRadius(inset(OPENING,lerp(.3,.47,v)),a)
  return [r*cos(a),r*sin(a),RING+.01]
 }),glint)
 rings(root,[[inset(OPENING,.44),RING-.12],[inset(OPENING,.5),RING-.06],[inset(OPENING,.62),RING-.1]],soft)
 rings(root,[[inset(OPENING,.62),RING-.1],[inset(OPENING,.64),DIAL_Z-.1]],innerWall)
}
/** Height of the ring between the bezel and the dial. */
const RING=7.1
const glint=sharedStd({color:0xd8d2c8,metalness:.3,roughness:.5})
const shelf=sharedStd({color:0x57504c,metalness:.35,roughness:.5,envMapIntensity:.8})
const innerWall=sharedStd({color:0x3a434e,metalness:.7,roughness:.4,envMapIntensity:.7})

/* ---------- Case ---------- */

/** Monotone curve through measured points. */
const samples=(points:Pair[])=>{
 return (at:number)=>{
  let i=0
  while(i<points.length-2&&at>points[i+1][0])i++
  const [x0,y0]=points[i],[x1,y1]=points[i+1]
  const slope=(k:number)=>{
   if(k<=0||k>=points.length-1){
    const j=k<=0?0:points.length-2
    return (points[j+1][1]-points[j][1])/(points[j+1][0]-points[j][0])
   }
   const a=(points[k][1]-points[k-1][1])/(points[k][0]-points[k-1][0])
   const b=(points[k+1][1]-points[k][1])/(points[k+1][0]-points[k][0])
   return a*b<=0?0:2*a*b/(a+b)
  }
  const h=x1-x0,t=T.MathUtils.clamp((at-x0)/h,0,1),t2=t*t,t3=t2*t
  return (2*t3-3*t2+1)*y0+(t3-2*t2+t)*h*slope(i)+(3*t2-2*t3)*y1+(t3-t2)*h*slope(i+1)
 }
}
/** Half width of the case between the ears and the bracelet. */
const flankX=samples([[8,17.3],[11,15.95],[14,14.65],[16.4,13.75],[18.7,13.15],[LUG_END,12.72]])
/** The brushed deck runs level, then breaks down toward the bracelet. */
const deckZ=samples([[0,5.8],[14,5.72],[18.6,5.28],[19.7,4.92],[LUG_END,LUG_Z]])
const underZ=samples([[0,.95],[9,.95],[13,1.45],[16,1.5],[18.6,.5],[19.6,-.1],[20.4,-.3],[21.1,-.1],[21.5,.35],[LUG_END-.15,1.1]])

/** Radius between the dial opening and the edge of the bezel. */
const HIDDEN=16.6
/** Pocket for the first polished link: half its width, where it starts and how its corners round. */
const POCKET=6.55,NOTCH=20.72,CORNER=.55
const END=LUG_END-.15
/** The polished facet along the lug widens toward the bracelet. */
const facet=(y:number)=>lerp(.08,.55,smoothstep(y,9.5,19.5))

function buildCase(root:T.Object3D){
 const edge=(y:number)=>flankX(y)-facet(y)
 const pocket=(y:number)=>{
  const d=CORNER-min(CORNER,y-NOTCH)
  return POCKET-CORNER+sqrt(CORNER*CORNER-d*d)
 }
 for(const sy of [-1,1]){
  // The deck starts hidden under the bezel, clear of the dial opening.
  const deck=(x:number,y:number):Point=>[x,sy*y,deckZ(y)]
  put(root,facing(patch(deck,64,56,(u,v)=>{
   const start=(x:number)=>sqrt(max(81,HIDDEN*HIDDEN-x*x))
   const y=lerp(start(lerp(-edge(9),edge(9),u)),NOTCH,v)
   return [lerp(-edge(y),edge(y),u),y]
  }),[0,0,1]),satin)
  for(const sx of [-1,1]){
   put(root,facing(patch(deck,10,24,(u,v)=>{
    const y=lerp(NOTCH,END,v*v)
    return [sx*lerp(pocket(y),edge(y),u),y]
   }),[0,0,1]),satin)
   put(root,facing(grid(2,64,(u,v)=>{
    const y=lerp(8,END,v),w=facet(y)
    return [sx*lerp(edge(y),flankX(y),u),sy*y,deckZ(y)-w*(.75*u+.25*u*u)]
   }),[sx,0,1]),polish)
   // Brushed flank, which arches off the wrist and rounds under the end pin.
   const flank:Surface=(y,z)=>[sx*(flankX(y)-.35*((deckZ(y)-z)/4)**2),sy*y,z]
   const hole={p:20.45,q:.95,r:.52}
   for(const g of pierced(flank,[8,END],[underZ,y=>deckZ(y)-facet(y)],hole))put(root,facing(g,[sx,0,0]),satin)
   screwIn(bore(root,flank,hole,.35,[sx,0,0],wall),.44,.12,polish)
   // Pocket walls.
   put(root,facing(grid(1,24,(u,v)=>{
    const y=lerp(NOTCH,END,v*v)
    return [sx*pocket(y),sy*y,deckZ(y)-2.2*u]
   }),[-sx,0,0]),wall)
  }
  put(root,facing(grid(1,1,(u,v)=>[lerp(-1,1,u)*(POCKET-CORNER),sy*NOTCH,deckZ(NOTCH)-2.4*v]),[0,sy,0]),wall)
  put(root,facing(grid(1,8,(u,v)=>{
   const y=lerp(NOTCH,END,v)
   return [lerp(-POCKET,POCKET,u),sy*y,deckZ(y)-2.2]
  }),[0,0,1]),MAT.darkVoid)
  // End face and underside.
  const last=edge(END)
  for(const [from,to,top] of [[-last,-POCKET,0],[-POCKET,POCKET,2.2],[POCKET,last,0]] as const)
   put(root,facing(grid(8,8,(u,v)=>[lerp(from,to,u),sy*(END+.1*sin(pi*v)),lerp(deckZ(END)-top,underZ(END),v)]),[0,sy,0]),satin)
  put(root,facing(patch((x,y)=>[x,sy*y,underZ(y)],2,72,(u,v)=>{
   const y=lerp(0,END,v),x=flankX(max(8,y))-.35*((deckZ(max(8,y))-underZ(y))/4)**2
   return [lerp(-x,x,u),y]
  }),[0,0,-1]),frosted)
 }
 buildEars(root)
 buildCaseback(root)
}
/** Shaded steel for the walls of narrow gaps and holes. */
const wall=sharedStd({color:0x77797c,metalness:.85,roughness:.35,envMapIntensity:.75})
/** Domed head of a pin or screw on the floor of a hole. */
function screwIn(floor:T.Object3D,r:number,height:number,material:T.Material){
 put(floor,new T.CircleGeometry(r*1.15,40),MAT.darkVoid,0,0,.004)
 put(floor,polar([[r,0],[r,height-.06],[r-.06,height],[.001,height+.02]],0,0,48),material)
}

// The hinges that clamped the first Nautilus shut. Their brushed faces roll
// over in one curve. A concave scoop cuts off each end and holds a sunk screw.
const EAR_LOW=.95,EAR_HIGH=6.25,EAR_END=6.85
const CROWN_Z=3.35,CROWN_R=2.65,CROWN_HOLE={p:0,q:CROWN_Z,r:2.82}
const earSection=samples([[EAR_LOW,.55],[1.5,.16],[2.6,0],[3.8,.16],[4.4,.35],[4.9,.6],[5.45,1.08],[EAR_HIGH,2.1]])
const earReach=(y:number)=>21.12-.88*(y/7.15)**2
/** Height at which the rolled face reaches a depth, above or below its widest point. */
function sectionZ(depth:number,upper:boolean){
 let wide=2.6,far=upper?EAR_HIGH:EAR_LOW
 if(depth>=earSection(far))return far
 for(let i=0;i<30;i++){
  const z=(wide+far)/2
  if(earSection(z)<depth)wide=z
  else far=z
 }
 return wide
}
// Every height of the scoop follows this one line in plan. P is the distance along it.
const scoopY=samples([[15.1,12.05],[15.6,11.3],[16.2,10.6],[17.2,9.5],[18.06,8.52],[19.1,7.65],[19.6,7.34],[20.05,7.06],[20.31,EAR_END]])
const scoopLine=(()=>{
 const line:Point[]=[]
 for(let i=0;i<=400;i++){
  const x=lerp(20.31,15.1,i/400),y=scoopY(x),before=line.at(-1)
  line.push([x,y,before?before[2]+hypot(x-before[0],y-before[1]):0])
 }
 return line
})()
const SCOOP=scoopLine.at(-1)![2]
function scoop(p:number):Pair{
 let i=1
 while(i<scoopLine.length-1&&scoopLine[i][2]<p)i++
 const [a,b]=[scoopLine[i-1],scoopLine[i]],t=(p-a[2])/(b[2]-a[2])
 return [lerp(a[0],b[0],t),lerp(a[1],b[1],t)]
}
function buildEars(root:T.Object3D){
 for(const sx of [-1,1]){
  const crown=sx>0
  const face:Surface=(y,z)=>[sx*(earReach(y)-earSection(z)),y,z]
  if(crown){
   // A round recess lets fingers reach the crown.
   for(const g of pierced(face,[-EAR_END,EAR_END],[EAR_LOW,EAR_HIGH],CROWN_HOLE,.16))put(root,facing(g,[sx,0,0]),satin)
   put(root,facing(grid(96,1,(u,v)=>{
    const a=u*tau,y=CROWN_HOLE.r*sin(a),z=T.MathUtils.clamp(CROWN_Z+CROWN_HOLE.r*cos(a),EAR_LOW,EAR_HIGH)
    return [lerp(face(y,z)[0],19.05,v),y,z]
   }),[-1,0,0]),wall)
   coin(root,wall,CROWN_HOLE.r,0,.01).geometry.rotateY(pi/2).translate(19.05,0,CROWN_Z)
  }else put(root,facing(patch(face,72,40,(u,v)=>[lerp(-EAR_END,EAR_END,u),lerp(EAR_HIGH,EAR_LOW,v)]),[sx,0,0]),satin)
  // Polished insert along the lower half, split by the crown on the right.
  const tops=4.42
  for(const [from,to] of crown?[[-4.92,-1],[1,4.92]]:[[-4.92,4.92]]){
   // It stops at the crown recess, which is round.
   const stop=(y:number,z:number)=>crown&&abs(y)===1?sign(y)*sqrt(max(0,(CROWN_HOLE.r+.03)**2-(z-CROWN_Z)**2)):y
   const at=(u:number,z:number,lift:number,rim:number):Point=>{
    const y=lerp(stop(from,z)-(from===-1?0:rim),stop(to,z)+(to===1?0:rim),u),[x,,h]=face(y,z)
    return [x+sx*lift,y,h]
   }
   put(root,facing(grid(32,24,(u,v)=>at(u,lerp(tops+.045,EAR_LOW,v),.012,.045)),[sx,0,0]),MAT.darkVoid)
   // Rows and columns crowd at the rolled edges.
   const crowd=[0,.012,.025,.04,.06,.1],long=to-from,tall=tops-EAR_LOW
   const us=[...crowd.map(d=>d/long),...Array.from({length:23},(_,i)=>(i+1)/24),...crowd.map(d=>1-d/long).reverse()]
   const vs=[...crowd.map(d=>d/tall),...Array.from({length:19},(_,i)=>(i+1)/20)].concat(1)
   const rolled=(d:number)=>.06*(1-sqrt(1-(1-min(1,d/.06))**2))
   put(root,facing(grid(us.length-1,vs.length-1,(i,j)=>{
    const u=us[round(i*(us.length-1))],v=vs[round(j*(vs.length-1))]
    return at(u,lerp(tops,EAR_LOW,v),.07-max(rolled(min(u,1-u)*long),rolled(v*tall)),0)
   }),[sx,0,0]),polish)
  }
  for(const sy of [-1,1]){
   const inside=(p:number)=>earReach(scoop(p)[1])-scoop(p)[0]
   const upper=(p:number)=>sectionZ(inside(p),true),lower=(p:number)=>max(sectionZ(inside(p),false),underZ(scoop(p)[1]))
   // The rolled face runs on to the scoop, above and below its polished wall.
   for(const [start,end] of [[upper,EAR_HIGH],[(p:number)=>sectionZ(inside(p),false),EAR_LOW]] as const)
    put(root,facing(patch(face,36,16,(u,v)=>{
     const p=SCOOP*u*u
     return [sy*scoop(p)[1],lerp(start(p),end,v)]
    }),[sx,0,0]),satin)
   const cut:Surface=(p,z)=>{
    const [x,y]=scoop(T.MathUtils.clamp(p,0,SCOOP))
    return [sx*x,sy*y,z]
   }
   const hole={p:2.25,q:3.15,r:.95}
   for(const g of pierced(cut,[0,SCOOP],[lower,upper],hole)){
    // The metal darkens reflections that dive toward the wrist. This cut looks out along the arm, past it.
    g.setAttribute('outward',new T.Float32BufferAttribute(Array.from({length:g.attributes.position.count},()=>[sx*.4,sy*.9,0]).flat(),3))
    put(root,facing(g,[sx,sy,0]),polish)
   }
   const floor=bore(root,cut,hole,1.3,[sx,sy,0],wall)
   screwIn(floor,.88,.2,satin)
   box(floor,MAT.darkVoid,0,0,.215,1.6,.2,.02,.005).rotation.z=.6*sx*sy
  }
  // Level parts under the bezel and beside the caseback.
  for(const [z,mat,up] of [[EAR_HIGH,satin,1],[EAR_LOW,frosted,-1]] as const){
   const level:Point=[0,0,up]
   put(root,facing(grid(48,1,(u,v)=>{
    const y=lerp(-EAR_END,EAR_END,u)
    return [lerp(face(y,z)[0],sx*14.6,v),y,z]
   }),level),mat)
   for(const sy of [-1,1])put(root,facing(grid(28,1,(u,v)=>{
    const [x,y]=scoop(SCOOP*u)
    return [sx*lerp(min(x,earReach(y)-earSection(z)),14.6,v),sy*y,z===EAR_LOW?max(z,underZ(y)):z]
   }),level),mat)
  }
 }
}

function buildCaseback(root:T.Object3D){
 put(root,polar([[16.4,.96],[16.2,.7],[15.6,.24],[15,.06],[12.3,0],[12.1,.12],[12.05,.4]]),frosted)
 for(let i=0;i<6;i++){
  const a=i*pi/3+pi/6
  const notch=box(root,wall,13.6*sin(a),13.6*cos(a),.07,2.1,1.2,.1,.01)
  notch.rotation.z=-a
 }
 put(root,new T.CircleGeometry(12.1,96).rotateX(pi),movement(),0,0,.35)
}
let movementMat:T.Material|undefined
/** Calibre 26-330 behind its sapphire back: a gold rotor over striped bridges. */
const movement=()=>movementMat??=sharedStd({metalness:.55,roughness:.36,envMapIntensity:.9,map:canvasTex(1536,1536,c=>{
 const disc=(x:number,y:number,r:number,fill:string|CanvasGradient,line='')=>{
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill()
  if(line){c.strokeStyle=line;c.stroke()}
 }
 c.translate(768,768);c.scale(768/12.1,768/12.1)
 // Pearled main plate, seen only near the rim.
 c.fillStyle='#8b8c8d';c.fillRect(-13,-13,26,26)
 c.lineWidth=.05
 for(let r=8;r<13;r+=.55)for(let i=0;i<r*11;i++)disc(r*cos(i/r/1.75),r*sin(i/r/1.75),.4,'rgba(205,207,208,.35)','rgba(80,82,84,.35)')
 // Striped bridges with bright bevels.
 const bridge=(points:Pair[],turn:number)=>{
  c.save();c.beginPath()
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
  c.closePath();c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=14;c.fillStyle='#a5a4a2';c.fill();c.shadowBlur=0
  c.save();c.clip();c.rotate(turn)
  for(let x=-14;x<14;x+=1.15){
   const g=c.createLinearGradient(x,0,x+1.15,0)
   g.addColorStop(0,'#8e8d8c');g.addColorStop(.55,'#c4c3c0');g.addColorStop(1,'#a19f9d')
   c.fillStyle=g;c.fillRect(x,-14,1.15,28)
  }
  c.restore();c.lineWidth=.13;c.strokeStyle='#ecebe8';c.stroke();c.restore()
 }
 bridge([[-10.6,-1],[-9.6,-5],[-5.2,-6.2],[-3.8,-2.4],[-1.4,-1.2],[-2,.6],[-10.6,.6]],.5)
 bridge([[-4.7,-6.6],[-6.2,-9.4],[-1.2,-11.2],[1.4,-9.2],[.8,-4.2],[-1.8,-2.2]],.5)
 bridge([[2,-9.6],[6.2,-9.4],[9.4,-5.6],[10.6,-.6],[10,.6],[3.2,.6],[2.4,-3.6]],.5)
 // Gold train wheel, balance and jewels.
 disc(-3.6,-6.4,1.75,'#c79a55','#6b4a1c');disc(-3.6,-6.4,1.2,'#a9a7a4','#6b4a1c')
 disc(5.4,-6,2.7,'rgba(60,58,55,.55)','#c9a262');c.lineWidth=.22
 disc(5.4,-6,2.4,'rgba(0,0,0,0)','#d3ac68')
 for(const [x,y] of [[-3.6,-6.4],[5.4,-6],[-8,-2.6],[-1,-8.6],[7.9,-2.8],[-6.4,-4.6],[3.6,-1.7]] as const){
  disc(x,y,.52,'#c9a262');disc(x,y,.36,'#8c1f48');disc(x-.1,y-.1,.12,'#dd86a6')
 }
 for(const [x,y] of [[-9.2,-3.4],[-5.6,-1.2],[-4.6,-8.8],[0,-6],[8.7,-5],[4.4,-8.6],[9.4,-1.4]] as const){
  disc(x,y,.42,'#d9d8d5','#5b5a58');c.fillStyle='#4a4947';c.fillRect(x-.36,y-.05,.72,.1)
 }
 // Rotor in one piece of gold, turned in ripples that share its centre line.
 c.beginPath();c.arc(0,0,11.7,-.16,pi+.16);c.arc(0,0,3.1,pi+.5,-.5,true);c.closePath()
 const gold=c.createLinearGradient(-11,2,11,8)
 gold.addColorStop(0,'#c08f45');gold.addColorStop(.35,'#ecca86');gold.addColorStop(.6,'#d2a359');gold.addColorStop(1,'#b6843a')
 c.save();c.shadowColor='rgba(0,0,0,.65)';c.shadowBlur=18;c.fillStyle=gold;c.fill();c.restore()
 c.save();c.clip()
 for(let r=4.4;r<12;r+=1.35){
  const ripple=c.createRadialGradient(0,r*.32,r*.93,0,r*.32,r*1.06)
  ripple.addColorStop(0,'rgba(120,76,20,0)');ripple.addColorStop(.5,'rgba(120,76,20,.42)');ripple.addColorStop(.56,'rgba(255,236,190,.5)');ripple.addColorStop(1,'rgba(255,236,190,0)')
  c.fillStyle=ripple;c.fillRect(-13,-13,26,26)
 }
 c.restore();c.lineWidth=.1;c.strokeStyle='#8a5f22';c.stroke()
 c.save();c.translate(0,7.6);c.scale(2.1,2.1)
 for(const [d,color] of [[.03,'#f7deab'],[0,'#9a6b28']] as const){c.save();c.translate(d,d);c.fillStyle=color;calatravaCross(c);c.restore()}
 c.restore()
 disc(0,0,2.9,'#d8ae66','#77521d')
 for(let i=0;i<30;i++)disc(2.45*cos(i*tau/30),2.45*sin(i*tau/30),.13,'#8a622a')
 disc(0,0,1.95,'#c9c8c5','#5b5a58');disc(0,0,1.1,'#8d8c8a','#4c4b49');disc(0,0,.62,'#dcdbd8','#4c4b49')
 c.fillStyle='#454442';c.fillRect(-.55,-.07,1.1,.14)
})})

function buildCrown(root:T.Object3D){
 const crown=groupAt(root,19.1,0,CROWN_Z)
 crown.rotation.y=pi/2
 // The scallops run from a conical back to the front edge. The domed cap starts inside their roots.
 // Radius, height and depth of the scallops, which start behind a plain neck.
 const profile=[[1.3,0,0],[1.3,.65,0],[2.25,.7,0],[2.55,.86,.13],[CROWN_R,1.06,.23],[CROWN_R,2.92,.23],[2.57,3,.23],[2.2,3,0]]
 // Eighteen rounded lobes with narrow valleys.
 put(crown,grid(432,profile.length-1,(u,v)=>{
  const [radius,z,depth]=profile[round(v*(profile.length-1))],a=u*tau
  const r=radius-depth*(1-abs(sin(9*a))**.75)
  return [r*sin(a),r*cos(a),z]
 }),polish)
 put(crown,polar([[2.4,2.99],[2.32,3.05],[2,3.15],[1.1,3.34],[.001,3.4]]),polish)
 const mark=new T.Mesh(crossRelief(1.46,.04),polish)
 mark.position.z=3.29
 crown.add(mark)
}

/* ---------- Calatrava cross ---------- */

// One arm of the cross, traced from a macro photo of the clasp: a thin stem that
// opens into two hooked leaves and a bud. Four make the mark, in a circle of radius 1.
const crossParts=(()=>{
 const half=[
  [.045,.45],[.045,.53,.08,.58,.14,.58],[.2,.58,.245,.56,.225,.5],[.135,.29],[.13,.25,.165,.23,.19,.26],
  [.37,.47],[.45,.56,.44,.65,.39,.7],[.33,.765,.22,.77,.15,.72],[.12,.7,.085,.7,.085,.74],
  [.135,.78,.13,.88,.08,.93],[.05,.96,.02,.98,0,1.01]
 ]
 // Walk back down the other side: each curve runs from its end to its start.
 const ends:Pair[]=[[.045,0],...half.map(k=>k.slice(-2) as Pair)]
 const back=half.map((k,i)=>(k.length===2?ends[i]:[k[2],k[3],k[0],k[1],...ends[i]]).map((v,j)=>j%2?v:-v)).reverse()
 return [0,1,2,3].map(turn=>{
  const c=cos(turn*pi/2),s=sin(turn*pi/2),at=(x:number,y:number):Pair=>[x*c-y*s,x*s+y*c]
  const shape=new T.Shape().moveTo(...at(.045,0))
  for(const k of [...half,...back])
   if(k.length===2)shape.lineTo(...at(k[0],k[1]))
   else shape.bezierCurveTo(...at(k[0],k[1]),...at(k[2],k[3]),...at(k[4],k[5]))
  return shape
 })
})()
type Pen=Pick<CanvasRenderingContext2D,'beginPath'|'moveTo'|'lineTo'|'closePath'|'fill'>
function calatravaCross(c:Pen){
 for(const shape of crossParts){
  c.beginPath()
  for(const [i,{x,y}] of shape.getPoints(10).entries())i?c.lineTo(x,y):c.moveTo(x,y)
  c.closePath();c.fill()
 }
}
const crossRelief=(radius:number,depth:number)=>
 new T.ExtrudeGeometry(crossParts,{depth,bevelThickness:.07,bevelSize:.034,bevelOffset:-.036,bevelSegments:4,curveSegments:8}).scale(radius,radius,1)

/* ---------- Dial ---------- */

const DIAL=15.1
/** Ribs repeat every 1.48 mm: a wide raised band and a narrow sunken one. */
const RIB=1.48,SUNK=.57
const gold=metal('whiteGold','hand')

// Dots follow the shape of the opening. Radius by angle from the nearest quarter.
const dotRadius=samples([[0,12.63],[12,12.63],[18,12.76],[24,13],[30,13.3],[36,13.5],[45,13.52]])

let dialMat:T.Material|undefined
function dialMaterial(){
 if(dialMat)return dialMat
 const S=2048,scale=S/2/DIAL
 const paint=(draw:(c:CanvasRenderingContext2D)=>void)=>canvasTex(S,S,c=>{c.translate(S/2,S/2);c.scale(scale,scale);draw(c)})
 const map=paint(c=>{
  const base=c.createRadialGradient(0,0,0,0,0,14.6)
  base.addColorStop(0,'#587084');base.addColorStop(.42,'#4a6075');base.addColorStop(.74,'#2f3b4e');base.addColorStop(1,'#151b28')
  c.fillStyle=base;c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
  for(let i=-11;i<=11;i++){
   const y=i*RIB+.05
   // The upper edge of the sunken band is in shade and the lower one catches light.
   c.fillStyle='rgba(4,8,14,.12)';c.fillRect(-DIAL,y-SUNK/2,2*DIAL,SUNK)
   const shade=c.createLinearGradient(0,y-SUNK/2-.05,0,y-SUNK/2+.14)
   shade.addColorStop(0,'rgba(3,6,11,0)');shade.addColorStop(.35,'rgba(3,6,11,.75)');shade.addColorStop(1,'rgba(3,6,11,0)')
   c.fillStyle=shade;c.fillRect(-DIAL,y-SUNK/2-.05,2*DIAL,.19)
   c.fillStyle='rgba(190,212,232,.3)';c.fillRect(-DIAL,y+SUNK/2-.02,2*DIAL,.05)
  }
 })
 const relief=paint(c=>{
  c.fillStyle='#c8c8c8';c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
  for(let i=-11;i<=11;i++){
   const y=i*RIB+.05,g=c.createLinearGradient(0,y-SUNK/2-.08,0,y+SUNK/2+.08)
   g.addColorStop(0,'#c8c8c8');g.addColorStop(.16,'#4a4a4a');g.addColorStop(.84,'#4a4a4a');g.addColorStop(1,'#c8c8c8')
   c.fillStyle=g;c.fillRect(-DIAL,y-SUNK/2-.08,2*DIAL,SUNK+.16)
  }
 })
 dialMat=sharedStd({map,bumpMap:relief,bumpScale:.5,metalness:.42,roughness:.42,envMapIntensity:.85})
 return dialMat
}
/** Print as an alpha mask over one solid colour. A colour map with clear areas turns grey as it shrinks. */
function mask(size:number,span:number,paint:(c:CanvasRenderingContext2D)=>void){
 const map=canvasTex(size,size,c=>{
  c.fillStyle='#000';c.fillRect(0,0,size,size)
  c.translate(size/2,size/2);c.scale(size/span,size/span)
  c.fillStyle=c.strokeStyle='#fff'
  paint(c)
 })
 map.colorSpace=T.NoColorSpace
 return map
}
// Skeletons of the grotesque capitals on this dial, as width and path. The cap height is 1.
const CAPITALS:Record<string,[number,string]>={
 A:[.66,'M0 1L.28 0H.38L.66 1M.12 .66H.54'],E:[.4,'M.4 0H0V1H.4M0 .49H.37'],G:[.68,'M.64 .2C.5 -.08 0 -.1 0 .5S.52 1.1 .66 .84V.54H.36'],
 H:[.6,'M0 0V1M.6 0V1M0 .49H.6'],I:[0,'M0 0V1'],K:[.56,'M0 0V1M.54 0L.06 .55M.2 .4L.57 1'],L:[.44,'M0 0V1H.44'],N:[.6,'M0 1V0L.6 1V0'],
 P:[.5,'M0 1V0H.26C.58 0 .58 .55 .26 .55H0'],S:[.5,'M.48 .17C.38 -.06 .02 -.06 .02 .25C.02 .58 .5 .4 .5 .74C.5 1.07 .06 1.07 0 .8'],
 T:[.6,'M0 0H.6M.3 0V1'],V:[.62,'M0 0L.26 1H.36L.62 0'],W:[.92,'M0 0L.23 1L.46 0L.69 1L.92 0']
}
/** One centred line with an even pen, in millimetres. `gaps` is the clear space after each letter, measured in the photo. */
function capitals(c:CanvasRenderingContext2D,text:string,y:number,width:number,height:number,pen:number,gaps:number[]){
 const letters=[...text].map(l=>CAPITALS[l]),sum=(values:number[])=>values.reduce((a,b)=>a+b,0)
 const h=height-pen,scale=(width-sum(gaps)-pen*letters.length)/sum(letters.map(([w])=>w)),line=new Path2D()
 let x=(pen-width)/2
 for(const [i,[w,path]] of letters.entries()){
  line.addPath(new Path2D(path),new DOMMatrix([scale,0,0,h,x,y-h/2]))
  x+=w*scale+pen+(gaps[i]??0)
 }
 c.save()
 c.beginPath();c.rect(-width,y-height/2,2*width,height);c.clip()
 c.lineWidth=pen;c.lineJoin='miter';c.miterLimit=3;c.lineCap='square'
 c.stroke(line)
 c.restore()
}
let printMat:T.Material|undefined
/** White print sits on the lacquer, so it must not pick up its metallic sheen. */
const dialPrint=()=>printMat??=sharedStd({
 color:0xf4f6f7,transparent:true,roughness:.6,envMapIntensity:.8,polygonOffset:true,polygonOffsetFactor:-2,
 alphaMap:mask(3072,2*DIAL,c=>{
  for(let i=0;i<60;i++){
   // Markers, the pair at 12 and the date leave no room for these.
   if(i%5===0||i===1||i===59||i===14||i===16)continue
   const a=i*pi/30,q=abs(((i+7.5)%15)-7.5)*6,r=dotRadius(q)
   c.beginPath();c.arc(sin(a)*r,-cos(a)*r,.13,0,tau);c.fill()
  }
  capitals(c,'PATEKPHILIPPE',-6.56,7.93,.79,.118,[-.07,-.15,.09,.11,.34,.09,.17,.16,.09,.15,.09,.1])
  capitals(c,'GENEVE',-5.09,2.96,.62,.098,[.1,.09,.12,-.05,.06])
  capitals(c,'SWISS',13.02,2.3,.36,.075,[.08,.08,.08,.08])
 })
})
const dateDisc=sharedStd({roughness:.7,envMapIntensity:.4,map:canvasTex(548,436,c=>{
 c.fillStyle='#f3f3f1';c.fillRect(0,0,548,436)
 // The window is 2.74 by 2.18 mm. The 8 stands a little left of its middle.
 c.translate(274,218);c.scale(200,200)
 c.strokeStyle='#17171a';c.lineWidth=.23
 for(const [y,rx,ry] of [[-.475,.36,.4],[.4,.425,.475]]){c.beginPath();c.ellipse(-.13,y,rx,ry,0,0,tau);c.stroke()}
})})
const windowFrame=sharedStd({color:0x16202e,metalness:.5,roughness:.35,envMapIntensity:.7})

/** Rounded or square baton with a lume channel, lying along +Y. */
function baton(parent:T.Object3D,{x=0,from,to,width,z,height,lume,channel,round:rounded}:{x?:number;from:number;to:number;width:number;z:number;height:number;lume:[number,number];channel:number;round?:boolean}){
 const outline=(w:number,a:number,b:number,r:number)=>{
  const s=new T.Shape(),h=w/2
  s.moveTo(-h+r,a);s.lineTo(h-r,a);s.absarc(h-r,a+r,r,-pi/2,0,false);s.lineTo(h,b-r)
  s.absarc(h-r,b-r,r,0,pi/2,false);s.lineTo(-h+r,b);s.absarc(-h+r,b-r,r,pi/2,pi,false);s.lineTo(-h,a+r);s.absarc(-h+r,a+r,r,pi,pi*1.5,false)
  return s
 }
 const bevel=.07,r=rounded?width/2-bevel-.001:.05
 const body=outline(width-2*bevel,from+bevel,to-bevel,r)
 const hole=outline(channel+2*bevel,lume[0]-bevel,lume[1]+bevel,rounded?channel/2+bevel-.002:.03)
 body.holes.push(new T.Path(hole.getPoints(10)))
 put(parent,new T.ExtrudeGeometry(body,{depth:height-bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:14}),gold,x,0,z)
 const fill=outline(channel+.02,lume[0]-.01,lume[1]+.01,rounded?channel/2:.02)
 put(parent,new T.ExtrudeGeometry(fill,{depth:height*.78,bevelEnabled:false,curveSegments:14}),MAT.lumeGreen,x,0,z)
}

function buildDial(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z)
 put(p,new T.CircleGeometry(DIAL,160),dialMaterial()).castShadow=false
 put(p,new T.CircleGeometry(DIAL,160),dialPrint(),0,0,.006).castShadow=false
 // Twelve o'clock is a pair. Three o'clock gives way to the date.
 for(let i=0;i<12;i++){
  if(i===3)continue
  const h=groupAt(p,0,0,0,-i*pi/6)
  const straight=i%3===0,from=straight?8.6:9.5,to=straight?12.55:13.35
  const make=(x:number)=>baton(h,{x,from,to,width:1.18,z:0,height:.42,lume:[from+.37,to-.37],channel:.38})
  if(i===0)for(const s of [-1,1])make(s*.64)
  else make(0)
 }
 // Date, sunk behind a bevelled frame in the colour of the dial.
 const w=3.4,h=2.88,iw=2.74,ih=2.18,x=11.29
 const frame=(sx:number,sy:number,inner:boolean):Point=>[x+sx*(inner?iw:w)/2,sy*(inner?ih:h)/2,inner?.02:.13]
 for(const [[ax,ay],[bx,by]] of [[[-1,1],[1,1]],[[1,1],[1,-1]],[[1,-1],[-1,-1]],[[-1,-1],[-1,1]]] as [Pair,Pair][])
  put(p,grid(1,1,(u,v)=>{
   const a=frame(ax,ay,v>0),b=frame(bx,by,v>0)
   return [lerp(b[0],a[0],u),lerp(b[1],a[1],u),a[2]]
  }),windowFrame)
 put(p,new T.PlaneGeometry(iw,ih),dateDisc,x,0,.01)

 const hour=groupAt(p,0,0,.62,52*pi/180)
 baton(hour,{from:1.65,to:8.4,width:1.4,z:0,height:.2,lume:[2.05,7.98],channel:.58,round:true})
 neck(hour,1.95,.66)
 const minute=groupAt(p,0,0,.98,-48*pi/180)
 baton(minute,{from:1.65,to:12.4,width:1.2,z:0,height:.18,lume:[2.05,12.02],channel:.46,round:true})
 neck(minute,1.95,.6)
 hub(hour,gold,1.2,0,.24); hub(minute,gold,1.06,0,.22)
 const seconds=groupAt(p,0,0,1.36,2.6)
 seconds.name='seconds-hand'
 seconds.userData.baseAngle=seconds.rotation.z
 const needle=new T.Shape()
 for(const [i,[px,py]] of ([[-.13,0],[-.045,12.5],[.045,12.5],[.13,0],[.17,-.6],[.37,-4.15],[0,-4.75],[-.37,-4.15],[-.17,-.6]] as Pair[]).entries())
  i?needle.lineTo(px,py):needle.moveTo(px,py)
 needle.closePath()
 put(seconds,new T.ExtrudeGeometry(needle,{depth:.07,bevelThickness:.02,bevelSize:.015,bevelSegments:2}),gold)
 hub(seconds,polish,.68,-.05,.2)
 put(seconds,polar([[.2,.14],[.2,.2],[.13,.25],[.001,.26]],0,0,48),polish)
 coin(p,gold,.5,0,1.36)
}
/** Round boss of a hand. Its bevelled rim keeps stacked hands apart when seen from above. */
const hub=(hand:T.Object3D,mat:T.Material,r:number,z:number,h:number,bevel=.09)=>
 put(hand,polar([[r,z],[r,z+h-bevel],[r-bevel,z+h],[.001,z+h]],0,0,96),mat)
function neck(hand:T.Object3D,to:number,width:number){
 const s=new T.Shape()
 s.moveTo(-width/2-.12,.6);s.lineTo(width/2+.12,.6);s.quadraticCurveTo(width/2-.08,1.6,width/2,to);s.lineTo(-width/2,to)
 s.quadraticCurveTo(-width/2+.08,1.6,-width/2-.12,.6)
 put(hand,new T.ExtrudeGeometry(s,{depth:.13,bevelThickness:.03,bevelSize:.03,bevelSegments:2}),gold,0,0,.02)
}

/* ---------- Bracelet ---------- */

const THICK=2.75,PITCH=6.1,WIDE=25.5,NARROW=16.5
/** The bracelet narrows fast beside the case and hardly at all under the wrist. */
const bandWidth=(s:number)=>NARROW+(WIDE-NARROW)*Math.exp(-s/17)
const tileWidth=(s:number)=>bandWidth(s)*lerp(.506,.468,smoothstep(s,0,34))
const TILE=4.35,GAP=.08
/** The polished links stand a little proud on the wrist side as well. */
const BELLY=-THICK/2-.1
/** Shade deep in the joints. The wrist side is open. */
const recess=(z:number)=>z<.01-THICK/2?.3:smoothstep(THICK/2-z,.25,THICK*.7)*.85

interface Rim {x:number;y:number;nx:number;ny:number;roll:number}
/** Outline with rounded corners, anticlockwise. Each point is [x, y, corner radius, roll of the edge that follows]. */
function outline(points:[number,number,number,number][],steps=6){
 const rim:Rim[]=[],n=points.length
 const normal=(i:number):Pair=>{
  const [x0,y0]=points[(i+n)%n],[x1,y1]=points[(i+1)%n],l=hypot(x1-x0,y1-y0)
  return [(y1-y0)/l,(x0-x1)/l]
 }
 for(const [i,[x,y,r,roll]] of points.entries()){
  const [ax,ay]=normal(i-1),[bx,by]=normal(i),before=points[(i+n-1)%n][3]
  const turn=sign(ax*by-ay*bx),k=turn*r/(1+ax*bx+ay*by),cx=x-k*(ax+bx),cy=y-k*(ay+by)
  const swing=atan2(ax*by-ay*bx,ax*bx+ay*by),start=atan2(ay,ax)
  for(let j=0;j<=steps;j++){
   const a=start+swing*j/steps,nx=cos(a),ny=sin(a)
   rim.push({x:cx+turn*r*nx,y:cy+turn*r*ny,nx,ny,roll:lerp(before,roll,smoothstep(j/steps,0,1))})
  }
 }
 return rim
}
/** Solid between two heights. Its top edge rolls over by the amount each point of the rim asks for. */
function solid(rim:Rim[],top:number,low:number,{face,edge,under}:{face:T.Material;edge:T.Material;under:T.Material}){
 const n=rim.length,steps=5,belly=.14,position:number[]=[],normal:number[]=[],index:[number[],number[]]=[[],[]]
 const add=(x:number,y:number,z:number,nx:number,ny:number,nz:number)=>{
  position.push(x,y,z);normal.push(nx,ny,nz)
  return position.length/3-1
 }
 const cap=(points:Pair[],z:number,up:number)=>{
  const ids=points.map(([x,y])=>add(x,y,z,0,0,up))
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(points.map(([x,y])=>new T.Vector2(x,y)),[]))
   index[up>0?0:1].push(...up>0?[ids[a],ids[b],ids[c]]:[ids[a],ids[c],ids[b]])
 }
 cap(rim.map(r=>[r.x-r.nx*r.roll,r.y-r.ny*r.roll]),top,1)
 // Angles over the top edge, then under the bottom one.
 const quarter=Array.from({length:steps+1},(_,j)=>j/steps*pi/2),rows=[...quarter,...quarter.map(a=>a+pi/2)]
 const start=position.length/3
 for(const [j,a] of rows.entries())for(const r of rim){
  const under=j>steps,out=sin(a),d=(under?belly:r.roll)*(1-out)
  add(r.x-r.nx*d,r.y-r.ny*d,under?low+belly*(1+cos(a)):top-r.roll*.8*(1-cos(a)),r.nx*out,r.ny*out,cos(a))
 }
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){
  const a=start+j*n+i,b=start+j*n+(i+1)%n
  // Wide shoulders keep the brushing of the face.
  index[rim[i].roll>.25?0:1].push(a,a+n,b+n,a,b+n,b)
 }
 const shell=index[1].length
 cap(rim.map(r=>[r.x-r.nx*belly,r.y-r.ny*belly]),low,-1)
 const down=index[1].splice(shell)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(position,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
 g.setIndex([...index[0],...index[1],...down])
 g.addGroup(0,index[0].length,0);g.addGroup(index[0].length,index[1].length,1);g.addGroup(index[0].length+index[1].length,down.length,2)
 return {g,materials:[face,edge,under]}
}
/** Brushed H-shaped plate, notched at both ends for the polished links. */
function plate(links:Links,frame:Frame,length:number,s:number){
 const y=length/2-GAP/2,far=bandWidth(s+length)/2
 const a=tileWidth(s)/2+GAP,b=tileWidth(s+length)/2+GAP
 // The first polished link sits further out than the others.
 const deep=(s?TILE/2:FIRST.at+FIRST.long/2)+GAP,back=TILE/2+GAP
 const flank=.14,edge=.12,ledge=.8
 const add=(rim:Rim[],top:number)=>{
  const {g,materials}=solid(rim,top,-THICK/2,{face:satin,edge:polish,under:satin})
  links.part(frame,g,materials,0,recess)
 }
 const near=bandWidth(s+ledge)/2
 add(outline([
  [near,ledge-y,.3,flank],[far,y,.3,edge],[b,y,.2,edge],[b,y-back,.55,edge],[-b,y-back,.55,edge],[-b,y,.2,edge],
  [-far,y,.3,flank],[-near,ledge-y,.3,edge],[-a,ledge-y,.2,edge],[-a,-y+deep,.55,edge],[a,-y+deep,.55,edge],[a,ledge-y,.2,edge]
 ]),THICK/2)
 // The end toward the case steps down to a rounded knuckle that tucks under the plate before it.
 // Between the lugs it has to clear the pin of the case.
 const wide=s?bandWidth(s)/2:12.05,low=THICK/2-.42
 for(const [x0,x1] of [[a,wide],[-wide,-a]])
  add(outline([[x0,-y,.2,.45],[x1,-y,.2,x1>0?flank:edge],[x1,ledge-y+.3,.02,.01],[x0,ledge-y+.3,.02,x1>0?edge:flank]]),low)
}
/** Polished centre link: a cushion that swells in both directions. */
function cushion(links:Links,frame:Frame,width:number,length:number){
 const hx=width/2,hy=length/2,rows=12,rolls=7
 const corners=outline([[hx,-hy,.6,.16],[hx,hy,.6,.3],[-hx,hy,.6,.16],[-hx,-hy,.6,.3]],10),rim:Rim[]=[]
 // The faces swell, so the straight sides need points as well.
 for(const [i,r] of corners.entries()){
  const next=corners[(i+1)%corners.length],n=max(1,round(hypot(next.x-r.x,next.y-r.y)/.35))
  for(let j=0;j<n;j++)rim.push({...r,x:lerp(r.x,next.x,j/n),y:lerp(r.y,next.y,j/n)})
 }
 rim.push(rim[0])
 const height=(x:number,y:number)=>THICK/2+.17-.24*(y/hy)**2-.12*(x/hx)**2
 const g=grid(rim.length-1,rows+rolls,(u,v)=>{
  const j=round(v*(rows+rolls)),r=rim[round(u*(rim.length-1))],x=r.x-r.nx*r.roll,y=r.y-r.ny*r.roll
  if(j<=rows)return [x*j/rows,y*j/rows,height(x*j/rows,y*j/rows)]
  const a=min(1,(j-rows)/(rolls-1))*pi/2,d=r.roll*sin(a)
  return [x+r.nx*d,y+r.ny*d,j===rows+rolls?BELLY:height(x,y)-r.roll*(1-cos(a))]
 })
 // A dome this shiny shows any averaged normal, so take them from the shape itself.
 const n=g.attributes.normal,p=new T.Vector3()
 for(let i=0;i<n.count;i++){
  const j=Math.floor(i/rim.length),r=rim[i%rim.length],k=min(1,j/rows)
  const x=(r.x-r.nx*r.roll)*k,y=(r.y-r.ny*r.roll)*k,a=j<=rows?0:min(1,(j-rows)/(rolls-1))*pi/2
  p.set(.24*x/hx**2,.48*y/hy**2,1).normalize().multiplyScalar(cos(a))
  n.setXYZ(i,p.x+r.nx*sin(a),p.y+r.ny*sin(a),p.z)
 }
 links.part(frame,g,polish,0,recess)
 // A dark floor under the gap keeps skin from showing at the corners.
 links.part(frame,new T.ShapeGeometry(new T.Shape(rim.map(r=>new T.Vector2(r.x+.18*r.nx,r.y+.18*r.ny)))).translate(0,0,.15-THICK/2),MAT.darkVoid)
 links.part(frame,new T.ShapeGeometry(new T.Shape(rim.map(r=>new T.Vector2(r.x,r.y)))).rotateX(pi).translate(0,0,BELLY),satin,0,recess)
}
/** Where the polished link beside the case sits, from the end of the lugs, and its length. */
const FIRST={at:.95,long:4}

function nautilusBracelet(root:T.Object3D,a:number,b:number){
 const path=new BandPath(integratedCurve(a,b,LUG_END,LUG_Z,THICK,1.02))
 const tile=(links:Links,s:number)=>{
  const at=s||FIRST.at,frame=path.frame(max(0,at-2),min(path.length,at+2)),top=path.above(at,-THICK/2)
  frame.origin.set(0,top.y,top.z)
  frame.station=s
  cushion(links,frame,tileWidth(s),s?TILE:FIRST.long)
 }
 let s=0
 buildPlates(root,{
  path,thick:THICK,pitch:PITCH,width:WIDE,claspWidth:NARROW,clasp:nautilusClasp,
  plate(links,frame,{length}){
   plate(links,frame,length,s)
   // The plates near the clasp can be taken out, so their pins show.
   if(path.length-s<4.6*PITCH)for(const side of [-1,1]){
    const x=side*bandWidth(s+length*.78)/2,disc=(r:number,out:number)=>new T.CylinderGeometry(r,r,.02,28).rotateZ(pi/2).translate(x+side*out,length*.28,-.1)
    links.part(frame,disc(.42,0),MAT.darkVoid)
    links.part(frame,disc(.33,.012),polish)
   }
   tile(links,s)
   s+=length
  }
 })
}

let crossMat:T.Material|undefined
/** A brushed cover over the middle joint. It turns on two ears toward 6 o'clock. */
const nautilusClasp:ClaspStyle={half:0,build(space){
 const w=space.width/2+.62,reach=3,top=.72,low=space.low+.35,hinge=reach+1,slope=.36
 const cover=space.piece('clasp-cover',6,hinge,-THICK*.4,1.9)
 cover.tile({x:[slope-w,w-slope],s:[-reach,reach],top,low,face:satin,edge:polish,bevel:.05})
 // Broad polished slopes along the sides.
 for(const side of [-1,1]){
  const at=(s:number,h:number)=>{
   const {y,z,upY,upZ}=space.surface(s,h)
   return [side*(w-slope*max(0,(h-top+slope)/slope)),y,z,upY,upZ]
  }
  const drop=(v:number)=>v<.5?lerp(top-.02,top-slope,2*v):lerp(top-slope,low,2*v-1)
  cover.links.sheet(polish,6,1,(u,v)=>at(lerp(-reach,reach,u),lerp(top-.02,top-slope,v)))
  cover.links.sheet(polish,6,1,(u,v)=>at(lerp(-reach,reach,u),lerp(top-slope,low,v)))
  for(const s of [-reach,reach])cover.links.sheet(polish,1,2,(u,v)=>{
   const p=at(s,drop(v))
   return [lerp(side*(w-slope-.05),p[0],u),...p.slice(1)]
  })
  // A rounded ear carries the pin on each side.
  const ear=cover.mount(hinge,-THICK*.4,side*(w-.26)),shape=new T.Shape()
  shape.moveTo(-1.6,.8);shape.lineTo(0,.8);shape.absarc(0,0,.8,pi/2,-pi/2,true);shape.lineTo(-1.6,-.8);shape.closePath()
  ear.add(new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.36,bevelThickness:.07,bevelSize:.07,bevelOffset:-.07,bevelSegments:2,curveSegments:48})
   .translate(0,0,-.18).applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0))),polish))
  const head=new T.Mesh(new T.SphereGeometry(.42,24,14).scale(.45,1,1),polish)
  head.position.x=side*.25
  ear.add(head)
 }
 if(!crossMat){
  // Light catches the lower lip of the engraving, the upper lip is in shade.
  const layers=[[.02,.028],[-.008,-.012],[0,0]]
  const cross=(c:CanvasRenderingContext2D,[x,y]:number[],fill:CanvasRenderingContext2D['fillStyle'])=>{
   c.save();c.translate(x,y);c.fillStyle=fill;calatravaCross(c);c.restore()
  }
  crossMat=sharedStd({
   transparent:true,metalness:.6,roughness:.45,envMapIntensity:.9,polygonOffset:true,polygonOffsetFactor:-2,
   alphaMap:mask(1024,2.13,c=>layers.forEach(at=>cross(c,at,'#fff'))),
   map:canvasTex(1024,1024,c=>{
    c.fillStyle='#8f9091';c.fillRect(0,0,1024,1024)
    c.translate(512,512);c.scale(480,480)
    const floor=c.createLinearGradient(0,-1,0,1)
    for(let i=0;i<=4;i++){floor.addColorStop(i/4,'#77787a');if(i<4)floor.addColorStop(i/4+.2,'#a5a6a7')}
    cross(c,layers[0],'#fbfbf9');cross(c,layers[1],'#434445');cross(c,layers[2],floor)
   })
  })
 }
 cover.decal(crossMat,5.45,5.45,0,top)
 cover.done()
 // A short blade under the cover, then a long one that reaches to the other half.
 fold(space,[-2,0],[-18,-.4],[17,-.8])
}}

/* ---------- Watch ---------- */

export function nautilus(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildBezel(root)
 buildDial(root)
 buildCrown(root)
 const glass=new T.Shape()
 for(let i=0;i<=256;i++){
  const t=i/256*tau,r=outlineRadius(OPENING,t)+.05
  if(i)glass.lineTo(r*cos(t),r*sin(t))
  else glass.moveTo(r*cos(t),r*sin(t))
 }
 put(root,new T.ShapeGeometry(glass),MAT.crystal,0,0,HEIGHT-.06).renderOrder=1
 fitBand(root,a,b,nautilusBracelet)
 return root
}

export const models:Models={
 'patek-nautilus-5711':nautilus
}
