import * as T from 'three'
import {buildPlates} from '../../bracelet.ts'
import {traced} from '../../case.ts'
import {engraving,fold} from '../../clasp.ts'
import type {ClaspSpace,ClaspStyle} from '../../clasp.ts'
import {along} from '../../dial-print.ts'
import {facets,groupAt,handAt,polar,put,shapeWithHoles,tau} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {BandPath,caseFrame,linkProfile} from '../../links.ts'
import type {Frame,Links,Vertex} from '../../links.ts'
import {MAT,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {BVLGARI,MADE,SWISS} from '../../print/octo-print.ts'
import {fitBand,integratedCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'

const {sin,cos,PI:pi,hypot}=Math
const {lerp}=T.MathUtils

// Bulgari Octo Finissimo Automatic 102713. Plan sizes come from two straight front photos, scaled by the
// published 40 mm across the flanks. Heights come from Bulgari's side photo and add up to 5.15 mm.
/** The crown and the lugs reach below the glass back, so the watch stands this far off the skin. */
const LIFT=.7
const DECK=3.22,DIAL_Z=3.25,FLANGE=3.95,TOP=5.15
const matt=metal('titanium','blasted'),polish=metal('titanium','polish'),steel=metal('steel','polish')
const black=metal('pvd','soft')

/** One face for each of the four corners of the case, turned to look along `out`. */
type Face=[points:Point[],out:Point]
function corners(root:T.Object3D,faces:Face[],material:T.Material){
 const all:Point[][]=[]
 for(const sx of [-1,1])for(const sy of [-1,1])for(const [points,[ox,oy,oz]] of faces){
  const at=points.map(([x,y,z]):Point=>[sx*x,sy*y,z])
  let nx=0,ny=0,nz=0
  at.forEach(([x,y,z],i)=>{const [a,b,c]=at[(i+1)%at.length];nx+=(y-b)*(z+c);ny+=(z-c)*(x+a);nz+=(x-a)*(y+b)})
  all.push(nx*sx*ox+ny*sy*oy+nz*oz<0?at.reverse():at)
 }
 facets(root,all,material)
}
/** A closed outline from its quarter between the X and the Y axis. */
const quarters=(q:Pair[]):Pair[]=>{
 const back=[...q].reverse()
 return [...q,...back.map(([x,y]):Pair=>[-x,y]),...q.map(([x,y]):Pair=>[-x,-y]),...back.map(([x,y]):Pair=>[x,-y])]
}
const shapeOf=(points:Pair[])=>new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
const circle=(r:number,x=0,y=0)=>new T.Path().absarc(x,y,r,0,tau,true)

/* ---------- Case ---------- */

const POCKET=17,EAR=10.95,LUG=15.05,SIDE=19.1,LUG_TOP=2.2,TIP=-.78,LOW=-1.45,BRIDGE=20.1
/** Underside of the lugs: a scallop, then level. */
const SCALLOP:Pair[]=[[12.75,0],[13.8,0],[14.7,-.03],[15.25,-.18],[15.65,-.45],[15.95,-.85],[16.2,-1.25],[16.5,LOW]]
const SCREWS:Pair[]=[[9,17.75],[17.35,9.85]]

function buildCase(root:T.Object3D){
 const deck=shapeOf(quarters([[20,10.95],[13.95,POCKET],[EAR,POCKET],[EAR,19.5]]))
 deck.holes.push(circle(16.9))
 put(root,new T.ShapeGeometry(deck,96),matt,0,0,DECK)
 const faces:Face[]=[
  // Flank, the slope along the deck and the cut below it.
  [[[20,0,0],[20,11.85,0],[20,11.85,2.5],[20,10.95,DECK],[20,0,DECK]],[1,0,0]],
  [[[20,10.95,DECK],[20,11.85,2.5],[14.85,POCKET,2.5],[13.95,POCKET,DECK]],[1,1,1]],
  [[[20,11.85,0],[20,11.85,2.5],[SIDE,12.75,2.5],[SIDE,12.75,0]],[1,1,0]],
  [[[SIDE,12.75,LUG_TOP],[SIDE,12.75,2.5],[14.85,POCKET,2.5],[14.85,POCKET,LUG_TOP]],[1,1,0]],
  // Lug: level top, long slope and blunt tip.
  [[[SIDE,12.75,LUG_TOP],[SIDE,15.8,LUG_TOP],[LUG,19.85,LUG_TOP],[LUG,16.8,LUG_TOP]],[0,0,1]],
  [[[SIDE,15.8,LUG_TOP],[SIDE,19,TIP],[LUG,22.55,TIP],[LUG,19.85,LUG_TOP]],[1,1,1]],
  [[[SIDE,19,TIP],[SIDE,19,LOW],[LUG,22.55,LOW],[LUG,22.55,TIP]],[1,1,0]],
  [[[SIDE,16.5,LOW],[SIDE,19,LOW],[LUG,22.55,LOW],[LUG,16.5,LOW]],[0,0,-1]],
  // The bridge between the ears of the end link.
  [[[0,19.5,DECK],[EAR,19.5,DECK],[EAR,BRIDGE,2.65],[0,BRIDGE,2.65]],[0,1,1]],
  [[[0,BRIDGE,2.65],[EAR,BRIDGE,2.65],[EAR,BRIDGE,0],[0,BRIDGE,0]],[0,1,0]],
  [[[EAR,POCKET,DECK],[EAR,19.5,DECK],[EAR,BRIDGE,2.65],[EAR,BRIDGE,0],[EAR,POCKET,0]],[1,0,0]],
  [[[EAR,POCKET,DECK],[13.95,POCKET,DECK],[14.85,POCKET,2.5],[LUG,POCKET,LUG_TOP],[LUG,POCKET,0],[EAR,POCKET,0]],[0,1,0]]
 ]
 for(let i=1;i<SCALLOP.length;i++){
  const [y0,z0]=SCALLOP[i-1],[y1,z1]=SCALLOP[i]
  const roof=(y:number)=>y<=15.8?LUG_TOP:lerp(LUG_TOP,TIP,(y-15.8)/3.2)
  faces.push([[[SIDE,y0,z0],[SIDE,y1,z1],[SIDE,y1,roof(y1)],[SIDE,y0,roof(y0)]],[1,0,0]])
  if(i>1)faces.push([[[SIDE,y0,z0],[SIDE,y1,z1],[LUG,y1,z1],[LUG,y0,z0]],[0,-1,-1]])
 }
 // The slope starts inside the scallop, so its first corner is a fold of the flank.
 faces.push([[[SIDE,16.5,LOW],[SIDE,19,LOW],[SIDE,19,TIP],[SIDE,16.5,lerp(LUG_TOP,TIP,.7/3.2)]],[1,0,0]])
 faces.push([[[LUG,POCKET,LOW],[LUG,22.55,LOW],[LUG,22.55,TIP],[LUG,19.85,LUG_TOP],[LUG,POCKET,LUG_TOP]],[-1,0,0]])
 faces.push([[[LUG,POCKET,0],[LUG,POCKET,LOW],[LUG,16.5,LOW],[LUG,15.95,-.85],[LUG,15.25,-.18],[LUG,13.8,0]],[-1,0,0]])
 corners(root,faces,matt)

 // The irregular octagon under the bezel.
 const plinth=shapeOf(quarters([[19.85,6],[18.35,9.5],[9.5,18.35],[6,19.85]]))
 plinth.holes.push(circle(17.4))
 put(root,new T.ExtrudeGeometry(plinth,{depth:3.7-DECK+.1,bevelEnabled:false,curveSegments:96}),matt,0,0,DECK-.1)
 put(root,polar([[19.35,3.66],[19.35,3.78]]),MAT.darkVoid)
}
function buildBezel(root:T.Object3D){
 put(root,polar([[17.35,5.02],[17.7,4.95],[18.4,4.73],[19,4.47],[19.45,4.2],[19.66,4.02],[19.72,3.95]]),matt)
 put(root,polar([[19.72,3.95],[19.72,3.76],[19.3,3.74]]),matt)
 put(root,polar([[16.9,4.86],[17.35,5.02]]),matt)
 // The sapphire shows its polished chamfer.
 put(root,polar([[16.42,TOP],[16.62,TOP-.05],[16.9,4.88]]),polish)
 put(root,polar([[16.9,FLANGE],[16.9,4.86]]),matt)
 put(root,new T.CircleGeometry(16.44,128),MAT.crystal,0,0,TOP-.005).renderOrder=1
 // The ring around the dial is round outside and an octagon inside.
 const opening=quarters([[15.2,5],[14.1,7.1],[7.1,14.1],[5,15.2]])
 const flange=new T.Shape().absarc(0,0,16.92,0,tau,false)
 flange.holes.push(new T.Path([...opening].reverse().map(([x,y])=>new T.Vector2(x,y))))
 put(root,new T.ShapeGeometry(flange,128),matt,0,0,FLANGE)
 facets(root,opening.map(([x,y],i)=>{
  const [a,b]=opening[(i+1)%opening.length]
  return [[a,b,DIAL_Z],[x,y,DIAL_Z],[x,y,FLANGE],[a,b,FLANGE]] as Point[]
 }),matt)
}

/* ---------- Back ---------- */

const GLASS=17.6
/** The BVL 138 through the back, seen from behind. Places are read from a photo that has 3 o'clock at the top. */
const movement=once(()=>sharedStd({
 metalness:.35,roughness:.42,envMapIntensity:.7,
 map:dialCanvas(2048,GLASS,c=>{
  const random=seeded(138)
  c.rotate(-pi/2)
  const at=(x:number,y:number):Pair=>[(x-672)/30.8,(y-660)/27.8]
  const disc=(p:Pair,r:number,fill:string)=>{c.beginPath();c.arc(...p,r,0,tau);c.fillStyle=fill;c.fill()}
  const ring=(p:Pair,r:number,w:number,stroke:string)=>{c.beginPath();c.arc(...p,r,0,tau);c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
  const line=(points:Pair[],w:number,stroke:string)=>{
   c.beginPath();points.forEach((p,i)=>i?c.lineTo(...at(...p)):c.moveTo(...at(...p)))
   c.lineWidth=w;c.lineJoin=c.lineCap='round';c.strokeStyle=stroke;c.stroke()
  }
  // Broad stripes with slanted grain.
  for(let y=-20;y<20;y+=2.5){
   const g=c.createLinearGradient(0,y,0,y+2.5)
   g.addColorStop(0,'#8f9092');g.addColorStop(.06,'#cfd0d1');g.addColorStop(.5,'#dfe0e0');g.addColorStop(.95,'#b9babc');g.addColorStop(1,'#8f9092')
   c.fillStyle=g;c.fillRect(-20,y,40,2.51)
  }
  c.lineWidth=.03
  for(let i=0;i<2600;i++){
   const x=36*random()-18,y=36*random()-18
   c.strokeStyle=random()>.5?'rgba(255,255,255,.35)':'rgba(90,92,96,.22)'
   c.beginPath();c.moveTo(x,y);c.lineTo(x+1.1,y+.6);c.stroke()
  }
  // Gaps between the bridges, with gold wheels at their bends.
  const toothed=(x:number,y:number,r:number,color:string)=>{
   disc(at(x,y),r+.25,'#2c2b2a');disc(at(x,y),r,color)
   c.setLineDash([.16,.16]);ring(at(x,y),r,.3,'#4a4238');c.setLineDash([])
  }
  const gaps:Pair[][]=[
   [[648,170],[658,300],[620,350],[665,395],[688,450],[686,610],[715,655],[683,700],[682,765]],
   [[1210,648],[1140,648],[1060,600],[980,640],[970,705],[935,755],[930,795],[905,815]],
   [[425,570],[372,600],[322,722],[262,750],[255,800],[290,845],[266,970]],
   [[520,910],[455,903],[448,960],[475,1060],[520,1120]]
  ]
  for(const g of gaps){line(g,.62,'#f1f1f0');line(g,.42,'#33312f')}
  toothed(655,348,1.15,'#8c8d8e');toothed(1062,665,2.1,'#c9cacb');toothed(300,785,1.35,'#c9cacb')
  line([[686,545],[684,615]],.3,'#c79a45');line([[684,735],[682,765]],.4,'#c79a45')
  // Balance under its bridge.
  const balance=at(410,398)
  disc(balance,4.6,'#4d4c4b');disc(balance,3.75,'#77777a');ring(balance,3.75,.32,'#c8a04c')
  for(let i=0;i<4;i++){c.save();c.translate(...balance);c.rotate(i*pi/2+.5);c.fillStyle='#b48f48';c.fillRect(-.16,0,.32,3.7);c.restore()}
  line([[530,228],[455,330],[410,398],[330,440],[218,488]],1.3,'#77787a');line([[530,228],[455,330],[410,398],[330,440],[218,488]],1.1,'#d9dadb')
  disc(at(530,228),1.35,'#d9dadb');disc(at(218,488),1.35,'#d9dadb');disc(balance,1.5,'#d3d4d5');disc(balance,.75,'#c8a04c');disc(balance,.22,'#8a2c86')
  // Micro-rotor: a chequered floor and a platinum half.
  const rotor=at(735,960),R=7.05
  disc(rotor,R+.15,'#3b3b3c');disc(rotor,R,'#a9abad')
  c.save();c.beginPath();c.arc(...rotor,R,0,tau);c.clip();c.lineWidth=.05
  for(let x=-8;x<8;x+=.62)for(let y=-8;y<8;y+=.62)ring([rotor[0]+x,rotor[1]+y],.42,.07,(x+y)%2>0?'#c6c8ca':'#8f9194')
  toothed(555,880,2.1,'#a88545');toothed(880,868,2.2,'#a2a4a6')
  c.save();c.translate(...rotor);c.rotate(pi/2);c.beginPath();c.arc(0,0,R,0,pi);c.closePath()
  const shine=c.createLinearGradient(-R,0,R,0)
  shine.addColorStop(0,'#aeb0b2');shine.addColorStop(.35,'#efefef');shine.addColorStop(.6,'#c3c4c6');shine.addColorStop(1,'#e3e3e3')
  c.fillStyle=shine;c.fill();c.lineWidth=.12;c.strokeStyle='#6c6d6f';c.stroke()
  // The name lies the other way up than the photo's top.
  c.save();c.translate(.3,4.35);c.scale(.78,.78);c.translate(0,5.2);c.fillStyle='#b48c34';c.fill(new Path2D(BVLGARI),'evenodd');c.restore()
  c.fillStyle='#6d6e70';c.font='600 .6px Arial';c.textAlign='center';c.fillText('Pt 950',.2,5.95)
  c.restore();c.restore()
  disc(rotor,2.9,'#7d7e80');disc(rotor,2.55,'#d4d5d6');c.setLineDash([.14,.14]);ring(rotor,2.85,.28,'#57585a');c.setLineDash([])
  ring(rotor,1.75,.3,'#6a6b6d')
  // Screws, jewels and pins.
  const screw=(x:number,y:number,r=.92)=>{
   const p=at(x,y);disc(p,r+.12,'#55565a');disc(p,r,'#b9bcc0')
   c.save();c.translate(...p);c.rotate(random()*pi);c.fillStyle='#3a3b3e';c.fillRect(-r,-.1,2*r,.2);c.restore()
  }
  for(const [x,y] of [[604,278],[574,507],[250,570],[172,775],[225,870],[312,995],[428,1070],[780,205],[870,215],[1185,612],[1185,682],[898,768],[978,757],[1042,985],[990,1045],[530,228],[218,488]])screw(x,y)
  screw(735,960,1.15);screw(480,960,.42);screw(545,1113,.45)
  for(const [x,y,r] of [[912,360,.62],[910,440,.55],[729,505,.6],[907,522,.5],[827,563,.55],[986,565,.55],[1087,541,.6],[904,688,.62],[676,653,.42],[536,659,.42],[399,649,.55],[314,783,.55],[473,830,.55],[368,545,.36],[1103,755,.36],[995,835,.36],[1089,836,.36],[998,895,.32],[1065,920,.36],[817,803,.5],[537,993,.45]]){
   const p=at(x,y);disc(p,r+.1,'#8c8d90');disc(p,r,'#7d2b86');disc([p[0]-r*.2,p[1]-r*.25],r*.35,'#c06ac6')
  }
  for(const [x,y,r] of [[502,750,.8],[381,852,.5],[980,415,.55],[828,377,.42],[739,415,.36],[972,356,.42],[1056,675,.2],[979,870,.38],[992,943,.2],[990,967,.2],[988,990,.2],[979,910,.2],[1145,790,.2],[1183,786,.2],[1162,770,.2]])disc(at(x,y),r,'#45423d')
  // Gold print, written across the stripes.
  const word=(text:string,x:number,y:number,size:number,turn:number)=>{
   c.save();c.translate(...at(x,y));c.rotate(turn);c.fillStyle='#b98534';c.font='500 '+size+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(text,0,0);c.restore()
  }
  word('THIRTY-SIX (36) JEWELS',450,780,1.02,pi/2+.27);word('BVL 138',372,755,1.02,pi/2+.27);word('SWISS MADE',170,630,.98,pi/2)
 })
}))
const backMark=once(()=>sharedStd({
 transparent:true,metalness:.3,roughness:.6,envMapIntensity:.5,polygonOffset:true,polygonOffsetFactor:-2,
 map:dialCanvas(2048,20.5,c=>{
  c.fillStyle='#4d4b49'
  for(const [turn,text] of [[-pi/2,'BVLGARI'],[pi/2,'OCTO']] as const){
   c.save();c.rotate(turn);c.translate(0,-18.72)
   if(text==='BVLGARI'){c.scale(1.03,1.2);c.translate(0,5.2);c.fill(new Path2D(BVLGARI),'evenodd')}
   else{c.font='1.9px Arial';c.textAlign='center';c.textBaseline='middle';c.letterSpacing='.5px';c.fillText(text,0,.05)}
   c.restore()
  }
  const font='1.35px Arial'
  along(c,'BGO40TXT',-54,-33,19.05,font)
  // Below the middle, the words stand on the outer edge.
  c.save();c.rotate(-pi*.755);c.scale(-1,-1);c.font=font;c.textAlign='center';c.textBaseline='middle';c.fillText('Titane',0,19.05);c.restore()
  c.save();c.rotate(pi*.755);c.scale(-1,-1);c.font=font;c.textAlign='center';c.textBaseline='middle'
  c.fillText('SWISS',0,18.45);c.fillText('3 ATM',0,20);c.restore()
 })
}))
function buildBack(root:T.Object3D){
 const plate=shapeOf(quarters([[20,11.85],[SIDE,12.75],[SIDE,13.8],[LUG,13.8],[LUG,POCKET],[EAR,POCKET],[EAR,BRIDGE]]))
 plate.holes.push(circle(GLASS+.2))
 const wells=SCREWS.flatMap(([x,y])=>[[x,y],[-x,y],[x,-y],[-x,-y]] as Pair[])
 for(const [x,y] of wells)plate.holes.push(circle(1.1,x,y))
 put(root,new T.ShapeGeometry(plate,64).rotateY(pi),matt)
 put(root,polar([[GLASS+.2,0],[GLASS+.05,.18],[GLASS,.4]]),polish)
 put(root,new T.CircleGeometry(GLASS,128).rotateY(pi),movement(),0,0,.4).castShadow=false
 put(root,new T.CircleGeometry(GLASS+.05,128).rotateY(pi),MAT.crystal,0,0,.12).renderOrder=1
 const print=new T.ShapeGeometry(plate,64),{position,uv}=print.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/41+.5,position.getY(i)/41+.5)
 put(root,print.rotateY(pi),backMark(),0,0,-.012).castShadow=false
 for(const [x,y] of wells){
  const hole=groupAt(root,x,y,0)
  put(hole,polar([[1.1,0],[1.1,.4]],0,0,40),MAT.darkVoid)
  put(hole,polar([[.62,.1],[.92,.12],[1,.2],[1,.4]],0,0,40),steel)
  // The key fits a pentagon.
  put(hole,new T.CylinderGeometry(.66,.5,.22,5).rotateX(pi/2),steel,0,0,.22)
 }
}

function buildCrown(root:T.Object3D){
 const crown=groupAt(root,20,0,1.72)
 crown.name='crown'
 crown.rotation.y=pi/2
 put(crown,polar([[1.5,.36],[1.5,-.05]],0,0,64),matt)
 put(crown,polar([[1.86,2.42],[2,2.36],[2.18,2.1],[2.22,1.9]],0,0,96),matt)
 put(crown,polar([[2.22,1.9],[2.22,.66],[2.15,.42],[2,.32],[1.4,.32]],0,0,96),matt)
 // Ten pairs of raised blocks, with a groove between the rows.
 const step=tau/10,span=step*.36
 const block=new T.Shape().absarc(0,0,2.5,-span,span,false)
 block.absarc(0,0,2.2,span,-span,true)
 for(let i=0;i<10;i++)for(const z of [.6,1.38])put(crown,new T.ExtrudeGeometry(block,{depth:.56,bevelEnabled:true,bevelThickness:.05,bevelSize:.02,bevelSegments:2,curveSegments:8}),matt,0,0,z).rotation.z=(i+.5)*step
 put(crown,polar([[.001,2.68],[1.62,2.68],[1.78,2.56],[1.8,2.36]],0,0,96),ceramicBlack())
}
const ceramicBlack=once(()=>sharedStd({color:0x0b0b0c,roughness:.16,metalness:0,envMapIntensity:.9}))

/* ---------- Dial ---------- */

const DIAL=16
const dial=once(()=>sharedStd({
 roughness:.62,metalness:.15,envMapIntensity:.6,
 map:dialCanvas(2048,DIAL,c=>{
  const random=seeded(102713)
  c.fillStyle='#96938f';c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
  // The dial is blasted titanium too.
  for(let i=0;i<60000;i++){
   c.fillStyle=random()>.5?'rgba(255,255,255,.045)':'rgba(0,0,0,.045)'
   c.fillRect(2*DIAL*random()-DIAL,2*DIAL*random()-DIAL,.09,.09)
  }
  c.fillStyle=c.strokeStyle='#060607';c.lineWidth=.035
  for(const path of [BVLGARI,SWISS,MADE]){c.fill(new Path2D(path),'evenodd');c.stroke(new Path2D(path))}
  c.translate(...SMALL);c.scale(1,-1)
  for(let i=0;i<12;i++){
   const a=i*pi/6,from=i%3?3.88:3.08
   c.beginPath();c.moveTo(from*sin(a),from*cos(a));c.lineTo(4.88*sin(a),4.88*cos(a));c.lineWidth=.21;c.stroke()
  }
 })
}))
const SMALL:Pair=[-6.33,6.3]

/** Points on an arc, in degrees from the X axis. */
const arc=(x:number,y:number,r:number,from:number,to:number,n=14):Pair[]=>Array.from({length:n+1},(_,i):Pair=>{
 const a=lerp(from,to,i/n)*pi/180
 return [x+r*cos(a),y+r*sin(a)]
})
const BEVEL=.05
/** Applied furniture. Its bevel lies inside the measured outline. */
function applied(p:T.Object3D,outer:Pair[],holes:Pair[][]=[]){
 const g=shapeWithHoles(inset(outer,BEVEL),holes.map(h=>inset(h,BEVEL)),.1,BEVEL)
 return put(p,g,black,0,0,BEVEL)
}
/** Move a counterclockwise outline inward, or a clockwise hole outward, by the bevel that the extrusion adds. */
function inset(points:Pair[],by:number):Pair[]{
 return points.map(([x,y],i)=>{
  const [px,py]=points.at(i-1)!,[qx,qy]=points[(i+1)%points.length]
  const a=hypot(x-px,y-py)||1,b=hypot(qx-x,qy-y)||1
  const nx=-(y-py)/a-(qy-y)/b,ny=(x-px)/a+(qx-x)/b,k=2*by/Math.max(.5,nx*nx+ny*ny)
  return [x+nx*k,y+ny*k]
 })
}
function numerals(p:T.Object3D){
 applied(p,[[-1.55,8.35],[-1.01,8.35],[-1.01,14.27],[-1.55,14.27]])
 // The 2 has a straight back and a flat foot.
 const x=.44,y=13.27,R=1.02,r=.5
 applied(p,[
  [-.5,8.35],[1.48,8.35],[1.48,8.87],[.08,8.87],[x+R,12],...arc(x,y,R,0,180),[x-R,12.18],[x-r,12.18],...arc(x,y,r,180,0),[x+r,12.12],[-.5,8.85]
 ])
 const cx=.1,big=1.09,small=.55,top=-9.44,mid=-12.13,low=-13.46
 applied(p,[
  [cx+small,-10.32],[cx+big,-10.32],...arc(cx,top,big,0,180),...arc(cx,low,big,180,360),...arc(cx,mid,big,0,119),...arc(cx,top,small,180,0)
 ],[[...arc(cx,mid,small,180,0),...arc(cx,low,small,0,-180)]])
}
function buildDial(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z)
 put(p,new T.CircleGeometry(DIAL,128),dial()).castShadow=false
 numerals(p)
 for(const hour of [1,2,3,4,5,9,10,11]){
  const turn=groupAt(p,0,0,0,-hour*pi/6),side=hour%3===0
  const from=side?9.7:10.05,to=side?14.62:15.15
  applied(turn,[[-.24,from],[.24,from],[.24,to],[-.24,to]])
 }
 blade(handAt(p,'hour',.3,56.2*pi/180),{tip:8.42,tail:-2.5,window:[2.2,7.05],wide:.27,narrow:.12})
 blade(handAt(p,'minute',.56,-59.2*pi/180),{tip:12.95,tail:-2.45,window:[3.6,10.95],wide:.27,narrow:.13})
 put(p,polar([[.001,.95],[.2,.93],[.33,.86],[.35,.78],[.35,.5]],0,0,48),steel)
 const seconds=handAt(p,'seconds',.16,-299*pi/180,SMALL[0],-SMALL[1])
 ridge(seconds,[[0,-1.36],[.58,-.62],[.1,4.05],[0,4.22]],[],.14,.04)
 put(seconds,polar([[.001,.26],[.12,.25],[.17,.19],[.17,.1]],0,0,48),steel)
}
/** A hand with a pointed tail, two slopes and an open window. */
function blade(parent:T.Object3D,{tip,tail,window,wide,narrow}:{tip:number;tail:number;window:Pair;wide:number;narrow:number}){
 ridge(parent,[[0,tail],[1.04,-1],[.24,tip-.32],[0,tip]],[[window[0],wide],[window[1],narrow]],.2,.09)
}
/** Two slopes that meet in a line along the middle. `half` is the right side from the tail to the tip. */
function ridge(parent:T.Object3D,half:Pair[],window:Pair[],high:number,rim:number){
 const faces:Point[][]=[]
 const edge=(y:number)=>{
  const i=Math.max(1,half.findIndex(([,b])=>b>=y)),[x0,y0]=half[i-1],[x1,y1]=half[i]
  return lerp(x0,x1,(y-y0)/(y1-y0))
 }
 const inner=(y:number)=>window.length&&y>=window[0][0]-1e-6&&y<=window[1][0]+1e-6?lerp(window[0][1],window[1][1],(y-window[0][0])/(window[1][0]-window[0][0])):0
 const height=(x:number,y:number)=>edge(y)<1e-6?rim:lerp(high,rim,Math.min(1,x/edge(y)))
 for(const s of [-1,1]){
  const add=(points:Point[])=>{const turned=points.map(([x,y,z]):Point=>[s*x,y,z]);faces.push(s>0?turned:turned.reverse())}
  const cuts=[...half.map(([,y])=>y),...window.map(([y])=>y)].sort((a,b)=>a-b)
  for(let i=1;i<cuts.length;i++){
   const [a,b]=[cuts[i-1],cuts[i]],open=window.length>0&&a>=window[0][0]-1e-6&&b<=window[1][0]+1e-6
   const [ia,ib]=open?[inner(a),inner(b)]:[0,0],[ea,eb]=[edge(a),edge(b)]
   const row:Point[]=[[ia,a,ea?height(ia,a):rim],[ea,a,rim],[eb,b,rim],[ib,b,eb?height(ib,b):rim]]
   add(row.filter((p,k)=>k===0||hypot(p[0]-row[k-1][0],p[1]-row[k-1][1])>1e-5))
   add([[ea,a,0],[eb,b,0],[eb,b,rim],[ea,a,rim]])
   if(open)add([[ib,b,0],[ia,a,0],[ia,a,height(ia,a)],[ib,b,height(ib,b)]])
  }
  for(const [k,[y,x]] of window.entries()){
   const wall:Point[]=[[0,y,0],[x,y,0],[x,y,height(x,y)],[0,y,high]]
   add(k?[...wall].reverse():wall)
  }
 }
 facets(parent,faces,black)
}

/* ---------- Bracelet ---------- */

const THICK=2,PITCH=5.4,GAP=.13,SLOT=1.95,SUNK=.3,END=22.62,END_Z=-.82
/** Width by distance from the end link, read at every joint. */
const width=traced([[0,29.8],[5.4,28.2],[10.8,26.7],[16.2,25.2],[21.6,23.8],[27,22.4],[32.4,21.2],[38,20.2],[44,19.4],[50,19],[60,19],[80,19],[200,19]])
const TONGUE=.685
const shape={thick:THICK,arch:.03,roll:.3}
const box=(y0:number,y1:number,top:number,occlusion=0):Vertex[]=>[{y:y0,z:-THICK/2+.05,t:0,occlusion},{y:y0,z:top,t:0,occlusion},{y:y1,z:top,t:1,occlusion},{y:y1,z:-THICK/2+.05,t:1,occlusion}]
/** A plate whose notch receives the tongue of the link before it. The tongue lies in its own notch, so both stay together on any wrist. */
function link(links:Links,frame:Frame,length:number,s:number){
 const h=(length-GAP)/2,from=-h+SLOT,w=[width(s)/2,width(s+length)/2],t=w.map(v=>v*TONGUE)
 const whole=linkProfile(length-GAP,shape),share=(y:number)=>y/(length-GAP)+.5
 const bar=(f:Frame,profile:Vertex[],left:number[],right:number[],bevel:number)=>links.bar(f,profile,{left:left as Pair,right:right as Pair,face:matt,bevel})
 // Two arms and a body meet on one plane, so no seam shows along the link.
 const flat=(z:number,occlusion=0):Vertex=>({y:from,z,t:share(from),occlusion})
 const arms=whole.filter(p=>p.y<from-.05),upper=arms.filter(p=>p.z>0),under=arms.filter(p=>p.z<=0)
 const arm=[...upper,flat(THICK/2-shape.arch*(from/h)**2),flat(-THICK/2),...under]
 for(const side of [-1,1])bar(frame,arm,side<0?[-w[0],-w[1]]:t,side<0?t.map(v=>-v):w,.08)
 bar(frame,[flat(-THICK/2),flat(THICK/2-shape.arch*(from/h)**2),...whole.filter(p=>p.y>from+.05)],w.map(v=>-v),w,.08)
 tongue(links,frame,h,t[0])
 // A dark knuckle keeps skin from showing through the joint.
 links.bar(frame,box(-h-.55,-h+.5,.1),{left:[.5-w[0],.5-w[0]],right:[w[0]-.5,w[0]-.5],face:MAT.darkVoid,bevel:.02})
}
function tongue(links:Links,frame:Frame,h:number,half:number,flip=1){
 const y=[-h-GAP+.02,-h+SLOT-.2].map(v=>v*flip).sort((a,b)=>a-b)
 // A step closes the slit between the tongue and the end of its notch.
 const step=[-h+SLOT-.5,-h+SLOT+.05].map(v=>v*flip).sort((a,b)=>a-b)
 links.bar(frame,box(step[0],step[1],-.1,.4),{left:[.1-half,.1-half],right:[half-.1,half-.1],face:matt,bevel:.02})
 links.bar(frame,box(y[0],y[1],THICK/2-SUNK,.1),{left:[.1-half,.1-half],right:[half-.1,half-.1],face:matt,bevel:.03})
}
/** The end link: two ears beside the bridge of the case, then a slope that runs on from the lugs. */
function endLink(links:Links){
 const at=(y:number,z:number):Frame=>({...caseFrame,origin:new T.Vector3(0,y,LIFT+z)})
 const end:Vertex[]=[{y:22.42,z:-.6},{y:22.56,z:-.82},{y:22.56,z:-1.02},{y:21.5,z:-2.08},{y:21.2,z:-2.12}]
 const fold:Vertex[]=[{y:20.87,z:.98}]
 const ear:Vertex[]=[{y:17.07,z:.15},{y:17.07,z:LUG_TOP-.03},{y:19.75,z:LUG_TOP-.03},...fold,{y:20.87,z:-1.85},{y:19.1,z:.05}]
 const lead:Vertex[]=[{y:19.5,z:-.95},{y:19.5,z:-.06},{y:BRIDGE+.05,z:-.05},{y:BRIDGE+.05,z:1.5},{y:20.85,z:.66},{y:20.87,z:-1.85}]
 for(const side of [-1,1])links.bar(at(0,0),ear,{left:side<0?[-14.95,-14.95]:[EAR+.06,EAR+.06],right:side<0?[-EAR-.06,-EAR-.06]:[14.95,14.95],face:matt,bevel:.05})
 links.bar(at(0,0),lead,{left:[-EAR-.1,-EAR-.1],right:[EAR+.1,EAR+.1],face:matt,bevel:.02})
 links.bar(at(0,0),[{y:20.87,z:-1.85},...fold,...end],{left:[-14.95,-14.95],right:[14.95,14.95],face:matt,bevel:.05})
}

const HALF=9.2,CAP=3.85
const name=once(()=>engraving(12,2,c=>{
 for(const [d,color] of [[.05,'#efece8'],[0,'#56534f']] as const){c.save();c.translate(d,5.2+d);c.fillStyle=color;c.fill(new Path2D(BVLGARI),'evenodd');c.restore()}
}))
/** A butterfly clasp without buttons. The last links meet in a line, and the 6 o'clock one carries the name. */
const butterfly:ClaspStyle={half:HALF,build(space:ClaspSpace){
 const spot=(s:number)=>{const {y,z}=space.surface(s,-THICK/2);return new T.Vector3(0,y,z)}
 const w=width(200)/2,t=w*TONGUE,h=HALF/2-.05,from=-h+SLOT,seam=h-CAP
 for(const side of [-1,1]){
  const piece=side<0?space.piece('clasp-link',12):space.piece('clasp-lock',6)
  const a=spot(side<0?-HALF:0),b=spot(side<0?0:HALF),along=b.clone().sub(a).normalize()
  const frame:Frame={origin:a.lerp(b,.5),along,up:new T.Vector3(0,-along.z,along.y)}
  // On the 6 o'clock side the seam is at the start of the frame.
  const turn=(p:Vertex[]):Vertex[]=>side<0?p:[...p].reverse().map(v=>({...v,y:-v.y}))
  const z=THICK/2
  const body:Vertex[]=[{y:from,z:-z},{y:from,z},{y:seam-.36,z},{y:seam-.34,z:z-.32},{y:seam-.02,z:z-.32},{y:seam,z},{y:h-.12,z},{y:h,z:z-.12},{y:h,z:-z+.15},{y:h-.15,z:-z}]
  const flank:Vertex[]=[{y:-h,z:-z+.2},{y:-h,z:z-.25},{y:-h+.08,z:z-.08},{y:-h+.25,z},{y:from,z},{y:from,z:-z},{y:-h+.2,z:-z}]
  piece.links.bar(frame,turn(body),{left:[-w,-w],right:[w,w],face:matt,bevel:.1})
  for(const x of [-1,1])piece.links.bar(frame,turn(flank),{left:x<0?[-w,-w]:[t,t],right:x<0?[-t,-t]:[w,w],face:matt,bevel:.1})
  tongue(piece.links,frame,h,t,side<0?1:-1)
  if(side>0){
   // The link is straight and the path is curved, so the name is seated on the middle of the link.
   const middle=spot(HALF/2),sag=middle.distanceTo(frame.origin)
   const seat=piece.mount(HALF/2,.015-sag)
   const word=new T.Mesh(new T.PlaneGeometry(13,13/6),name())
   word.position.y=CAP/2-HALF/2+.05
   word.receiveShadow=true
   seat.add(word)
   piece.links.bar(frame,box(-h-.3,-h+.4,-.35),{left:[.6-w,.6-w],right:[w-.6,w-.6],face:MAT.darkVoid,bevel:.02})
  }
  piece.done()
 }
 fold(space,[-1,0],[-14.5,-.4],[14.5,-.4],[1,0])
}}

function bracelet(root:T.Object3D,a:number,b:number){
 const path=new BandPath(integratedCurve(a,b,END,END_Z+LIFT,THICK+.18,.98))
 let s=0
 buildPlates(root,{
  path,thick:THICK,pitch:PITCH,width:29.8,claspWidth:19,clasp:butterfly,
  plate(links,frame,{index,length}){
   if(!index)endLink(links)
   link(links,frame,length,s)
   // The pins show in the flanks, beside the end nearer to the case.
   for(const side of [-1,1]){
    const y=-length/2+1.05,x=side*lerp(width(s),width(s+length),.2)/2
    const disc=(r:number,out:number)=>new T.CylinderGeometry(r,r,.02,24).rotateZ(pi/2).translate(x+side*out,y,0)
    links.part(frame,disc(.52,0),MAT.darkVoid);links.part(frame,disc(.45,.012),matt)
   }
   s+=length
  }
 })
}

export function octoFinissimo(a:number,b:number){
 const root=new T.Group()
 const body=groupAt(root,0,0,LIFT)
 for(const build of [buildCase,buildBezel,buildBack,buildCrown,buildDial])build(body)
 fitBand(root,a,b,bracelet)
 return root
}

export const models:Models={
 'bulgari-octo-finissimo':octoFinissimo
}
