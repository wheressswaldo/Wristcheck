import * as T from 'three'
import {POSED_READING} from '../../clock.ts'
import type {Reading} from '../../clock.ts'
import {buildBracelet} from '../bracelet.ts'
import {engraving,fold} from '../clasp.ts'
import type {ClaspStyle} from '../clasp.ts'
import {SAYS,buildScreen,isPm,segments} from '../digital.ts'
import type {Field} from '../digital.ts'
import {grid,groupAt,polar,put,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {outline} from '../brands/gshock.ts'
import type {Corner} from '../brands/gshock.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {squareType} from '../square-type.ts'
import type {Letter} from '../square-type.ts'
import {blackResin} from '../strap.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

// The Casio AE-1200WHD, the "Casio Royale": a silver painted resin case with a black bezel, four windows on one screen and a steel bracelet.

const {sin,cos,PI:pi,abs,min,max,hypot}=Math

/** The resin case is painted silver. */
const silver=metal('steel','blasted')
const cut=sharedStd({color:0xa9afb8,roughness:.3,metalness:.35,transparent:true,opacity:.5,depthWrite:false})
const black=sharedStd({color:0x030304,roughness:.6,envMapIntensity:.12})

/* ---------- Heights and outlines ---------- */

// Above the wrist: the top of the crystal, the crease of the bezel, the print, the screen and the silver deck.
const TOP=12.5,CREASE=12,FACE=10.4,LCD=9.8,DECK=8.6
// Behind this the deck falls away to the lugs, and the bracelet starts in a notch.
const FALL=17.4,SLOPE=.83,END=22.5,NOTCH=21.35,NOTCH_X=8.95
const deck=(y:number)=>DECK-SLOPE*max(0,abs(y)-FALL)

/** An octagon: half its width and height, and where the cut corners end on each. */
type Octagon=[hx:number,hy:number,cx:number,cy:number]
const octagon=([hx,hy,cx,cy]:Octagon,r=1.3)=>outline([[hx,cy,r],[cx,hy,r]] as Corner[])
/** Its sides, moved inward by the same distance. */
const inset=([hx,hy,cx,cy]:Octagon,d:number):Octagon=>[hx-d,hy-d,cx-d*.45,cy-d*.5]
const BEZEL:Octagon=[18.1,17.15,13.05,11.3],GLASS:Octagon=[14.72,14.2,11.1,10.05]

/** A skin through outlines at different heights. The first is outermost, or lowest. */
function loft(parent:T.Object3D,material:T.Material,...rings:[Octagon,number][]){
 const loops=rings.map(([o,z])=>octagon(o).map(([x,y]):Point=>[x,y,z])),n=loops[0].length
 const g=grid(n,loops.length-1,(u,v)=>loops[Math.round(v*(loops.length-1))][Math.round(u*n)%n])
 // The ends of the loop share their normals.
 const {normal}=g.attributes,a=new T.Vector3(),b=new T.Vector3()
 for(let j=0;j<loops.length;j++){
  const i=j*(n+1)
  a.fromBufferAttribute(normal,i).add(b.fromBufferAttribute(normal,i+n)).normalize()
  for(const k of [i,i+n])normal.setXYZ(k,a.x,a.y,a.z)
 }
 return put(parent,mapped(g),material)
}
/** Give the grain of the resin one size everywhere. */
function mapped(g:T.BufferGeometry){
 const {position:p}=g.attributes,uv=new Float32Array(p.count*2)
 for(let i=0;i<p.count;i++)uv.set([(p.getX(i)+p.getZ(i)*.7)/8,(p.getY(i)+p.getZ(i)*.7)/8],i*2)
 return g.setAttribute('uv',new T.BufferAttribute(uv,2))
}
const shapeOf=(points:Pair[])=>new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
/** Flat faces, each turned toward a direction. */
function flat(parent:T.Object3D,faces:Point[][],out:(middle:T.Vector3)=>T.Vector3){
 const p:number[]=[],n:number[]=[],normal=new T.Vector3(),middle=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
 for(const f of faces){
  normal.set(0,0,0);middle.set(0,0,0)
  f.forEach((q,i)=>{
   middle.add(a.set(...q).divideScalar(f.length))
   normal.add(a.set(...q).cross(b.set(...f[(i+1)%f.length])))
  })
  normal.normalize()
  const turn=normal.dot(out(middle.clone()))<0
  if(turn)normal.negate()
  for(let i=2;i<f.length;i++)for(const q of turn?[f[0],f[i],f[i-1]]:[f[0],f[i-1],f[i]]){p.push(...q);n.push(...normal.toArray())}
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
 return put(parent,mapped(g),silver)
}

/* ---------- Case ---------- */

// Corners from the end of the lug at 12 to the middle of the flank at 3 o'clock, measured on both sides of the front photo.
const FOOT:Pair[]=[[10.2,17.25],[12.95,17.25],[13.7,16.75],[17.35,12.35],[18,11.1],[18.2,3],[18.2,0]]
const RIDGE:Pair[]=[[10.75,END],[13,17.5],[14.3,16.2],[17.7,12.35],[18.55,10.9],[18.9,3],[18.9,0]]
const FLANK:Pair[]=[[12.45,END],[15.25,17.4],[16.1,15.9],[18.55,12.85],[19.35,11],[20,3],[20,0]]

function buildCase(root:T.Object3D){
 const out=(m:T.Vector3)=>m.setZ(max(0,m.z-6))
 const quarters=[[1,1],[1,-1],[-1,1],[-1,-1]] as const
 const rings:Point[][]=[
  FOOT.map(([x,y])=>[x,y,DECK]),
  RIDGE.map(([x,y])=>[x,y,deck(y)]),
  FLANK.map(([x,y])=>[x,y,deck(y)-1.35]),
  FLANK.map(([x,y])=>[x,y,3.9-.28*max(0,abs(y)-FALL)]),
  FLANK.map(([x,y])=>[x-.75,min(y,END-.35),1.75])
 ]
 for(const [sx,sy] of quarters){
  const at=([x,y,z]:Point):Point=>[sx*x,sy*y,z],faces:Point[][]=[],decks:Point[][]=[]
  for(let j=1;j<rings.length;j++)for(let i=1;i<FOOT.length;i++){
   // The sloping front of the deck is one plate with holes, made below.
   if(j===1&&i===1)continue
   (j===1?decks:faces).push([rings[j-1][i-1],rings[j-1][i],rings[j][i],rings[j][i-1]].map(at))
  }
  flat(root,decks,()=>new T.Vector3(0,0,1))
  flat(root,faces,out)
  // The end of the lug, and its inner wall in the notch.
  const e=END,[[r]]=RIDGE,[[f]]=FLANK,z=rings.map(ring=>ring[0][2])
  flat(root,[([[NOTCH_X,e,z[1]],[r,e,z[1]],[f,e,z[2]],[f,e,z[3]],[f-.75,e-.35,z[4]],[NOTCH_X,e-.35,z[4]]] as Point[]).map(at)],()=>new T.Vector3(0,sy,0))
  flat(root,[([[NOTCH_X,NOTCH,deck(NOTCH)],[NOTCH_X,e,z[1]],[NOTCH_X,e-.35,z[4]],[NOTCH_X,NOTCH,z[4]]] as Point[]).map(at)],()=>new T.Vector3(-sx,0,0))
 }
 const hole=(x:number)=>new T.Path().absellipse(x,19.2,1.22,1.22*cos(Math.atan(SLOPE)),0,tau)
 for(const s of [1,-1]){
  const plate=shapeOf([[-13,17.5],[-12.95,17.25],[12.95,17.25],[13,17.5],[10.75,END],[NOTCH_X,END],[NOTCH_X,NOTCH],[-NOTCH_X,NOTCH],[-NOTCH_X,END],[-10.75,END]])
  plate.holes.push(hole(-9.55),hole(9.55))
  const g=new T.ShapeGeometry(plate,40),p=g.attributes.position,tilt=new T.Vector3(0,SLOPE,1).normalize()
  for(let i=0;i<p.count;i++){p.setZ(i,deck(p.getY(i)));g.attributes.normal.setXYZ(i,0,tilt.y,tilt.z)}
  const side=groupAt(root,0,0,0,s<0?pi:0)
  put(side,mapped(g),silver)
  flat(side,[[[-NOTCH_X,NOTCH,deck(NOTCH)],[NOTCH_X,NOTCH,deck(NOTCH)],[NOTCH_X,NOTCH,1.75],[-NOTCH_X,NOTCH,1.75]]],()=>new T.Vector3(0,s,0))
  // Polished rivets, sunk into the plate.
  for(const x of [-9.55,9.55]){
   const rivet=groupAt(side,x,19.2,deck(19.2))
   rivet.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),tilt)
   put(rivet,polar([[0,.12],[.35,.1],[.62,.03],[.78,-.08],[.86,-.24],[.9,-.36],[1,-.34],[1.12,-.18],[1.2,-.03],[1.24,.015]],0,0,64),MAT.steel)
  }
  // The names are printed on the slope.
  const print=new T.PlaneGeometry(15.4,2),q=print.attributes.position
  for(let i=0;i<q.count;i++){const y=q.getY(i)+s*18.9;q.setXYZ(i,q.getX(i),y,deck(y)+.02)}
  put(root,print,plateText(s>0),0,0,0)
 }
 // The underside, with the notches for the bracelet.
 const low:Pair[]=[[NOTCH_X,NOTCH],[NOTCH_X,END-.35],...rings[4].map(([x,y]):Pair=>[x,y])],right=[...low,...[...low].reverse().map(([x,y]):Pair=>[x,-y])]
 put(root,mapped(new T.ShapeGeometry(shapeOf([...right,...[...right].reverse().map(([x,y]):Pair=>[-x,y])])).rotateY(pi).translate(0,0,1.75)),silver)

 // The black bezel: a wall, a gentle slope up to a crease, and a steeper one down to the crystal.
 const crease=inset(BEZEL,2.45)
 loft(root,blackResin(),[BEZEL,DECK-.1],[BEZEL,10.55],[inset(BEZEL,.05),10.75],[inset(BEZEL,.18),10.92],[inset(BEZEL,.4),11.03],[inset(crease,-.15),CREASE-.05],[inset(crease,.05),CREASE],[inset(crease,.2),CREASE-.02],[inset(GLASS,-.3),11.72],[inset(GLASS,-.08),11.62],[GLASS,11.45],[GLASS,FACE-.1])

 // Shoulders that carry the buttons, two on each side.
 for(const s of [-1,1])for(const [from,to] of [[2.95,11.05],[-11.05,-2.95]]){
  const at=(z:number,near:number,far:number,cut:number):Point[]=>[[17,from],[near,from],[far,from+cut],[far,to-cut],[near,to],[17,to]].map(([x,y])=>[s*x,y,z])
  const layers=[at(1.75,19.3,20.1,1.1),at(3,20.05,21.05,1.2),at(5.9,20.05,21.05,1.2),at(DECK-.55,19.2,19.7,.6),at(DECK+.1,18.6,18.75,.15)]
  const middle=new T.Vector3(s*16,(from+to)/2,5)
  flat(root,layers.slice(1).flatMap((ring,j)=>ring.slice(1).map((_,i)=>[layers[j][i],layers[j][i+1],ring[i+1],ring[i]])),m=>m.sub(middle).setZ(0))
  flat(root,[layers.at(-1)!],()=>new T.Vector3(0,0,1))
  flat(root,[layers[0]],()=>new T.Vector3(0,0,-1))
 }
 // Adjust and mode on the left, light and search on the right.
 const buttons=groupAt(root);buttons.name='buttons'
 for(const s of [-1,1])for(const y of [-7.65,7.65]){
  const button=groupAt(buttons,s*20.95,y,4.75)
  button.rotation.y=s*pi/2
  put(button,polar([[0,1.42],[1.85,1.42],[2.02,1.36],[2.1,1.24],[2.12,1.1],[2.12,-.2]],0,0,96),MAT.steel)
  put(button,new T.RingGeometry(2.1,2.35,64),MAT.darkVoid,0,0,.115)
 }
}
const NAMES:[Letter[],Letter[]]=[
 [['W',-6.77,-5.01],['O',-4.73,-3.63],['R',-3.25,-2.15],['L',-1.8,-.94],['D',-.54,.57],['T',1.91,2.93],['I',3.29,3.55],['M',3.9,5.39],['E',5.81,6.77]],
 [['I',-6.9,-6.64],['L',-6.11,-5.4],['L',-5,-4.25],['U',-3.8,-2.81],['M',-2.38,-.92],['I',-.47,-.19],['N',.23,1.4],['A',1.83,2.84],['T',3.17,4.07],['O',4.42,5.43],['R',5.9,6.88]]
]
const names:(T.Material|undefined)[]=[]
const plateText=(world:boolean)=>names[Number(world)]??=engraving(15.4,2,c=>{
 c.strokeStyle='#0b0b0d'
 const top=world?.55:.54
 squareType(c,NAMES[world?0:1],[top,top-1.12],[.33,.26],.14)
},0xffffff)

/* ---------- Print ---------- */

const WHITE='#e4e6e8',GROUND='#0d0e10'
// Edges of every letter in mm from the middle of the face, measured on a front photo at 26.6 px per mm.
const ALARMS:Letter[]=[['5',-9.36,-8.44],['A',-8.18,-7.05],['L',-6.93,-6.14],['A',-5.98,-4.8],['R',-4.64,-3.73],['M',-3.59,-2.41],['S',-2.29,-1.32]]
const CASIO:Letter[]=[['C',2.71,4.19],['A',4.16,5.76],['S',5.78,7.12],['I',7.33,7.67],['O',7.89,9.38]]
const WATER:Letter[]=[['W',-10.59,-8.97],['R',-8.96,-8],['1',-7.88,-7.24],['0',-6.95,-6.02],['B',-5.8,-4.88],['A',-4.87,-3.83],['R',-3.76,-2.84]]
const BATTERY:Letter[]=[
 ['1',-6.79,-6.23],['0',-6.02,-5.18],['Y',-4.88,-3.94],['E',-3.81,-3.08],['A',-2.97,-2.01],['R',-1.86,-1],
 ['B',-.26,.58],['A',.67,1.65],['T',1.51,2.37],['T',2.47,3.34],['E',3.46,4.19],['R',4.37,5.23],['Y',5.36,6.29]
]
// These run along the sides, given by how far up they stand on the left and how far down on the right.
const ADJUST:Letter[]=[['A',.76,1.8],['D',1.93,2.94],['J',3.04,3.86],['U',3.98,4.92],['S',5.05,6.03],['T',6.13,7.07]]
const MODE:Letter[]=[['M',-8.9,-7.7],['O',-7.55,-6.43],['D',-6.26,-5.25],['E',-5.06,-4.16]]
const LIGHT:Letter[]=[['L',-8.88,-8.03],['I',-7.85,-7.55],['G',-7.39,-6.27],['H',-6.1,-5.12],['T',-4.93,-3.94]]
const SEARCH:Letter[]=[['S',2.15,3.13],['E',3.32,4.23],['A',4.4,5.5],['R',5.65,6.64],['C',6.78,7.88],['H',8.08,9.06]]

// The round window in its ring of minutes.
const DIAL:Pair=[-6.52,4.8],WINDOW_R=4.48
/** The other windows: status, map, and the large one whose upper left corner is cut away. */
function windows(grow=0){
 const box=(x0:number,y0:number,x1:number,y1:number,r:number)=>{
  const p=new T.Path(),g=grow,q=r+g
  p.moveTo(x0-g+q,y0-g);p.lineTo(x1+g-q,y0-g);p.absarc(x1+g-q,y0-g+q,q,-pi/2,0);p.lineTo(x1+g,y1+g-q);p.absarc(x1+g-q,y1+g-q,q,0,pi/2)
  p.lineTo(x0-g+q,y1+g);p.absarc(x0-g+q,y1+g-q,q,pi/2,pi);p.lineTo(x0-g,y0-g+q);p.absarc(x0-g+q,y0-g+q,q,pi,1.5*pi)
  return p
 }
 const big=new T.Path(),g=grow,q=.85+g,x0=-11.72-g,x1=11.85+g,y0=-10.72-g,y1=-.63+g,y2=-3.67+g
 big.moveTo(x0+q,y0);big.lineTo(x1-q,y0);big.absarc(x1-q,y0+q,q,-pi/2,0);big.lineTo(x1,y1-q);big.absarc(x1-q,y1-q,q,0,pi/2)
 big.lineTo(.95-g*.4,y1);big.quadraticCurveTo(.3-g*.4,y1,-.12-g*.6,y1-.5)
 big.lineTo(-1.75-g*.6,y2+.52);big.quadraticCurveTo(-2.15-g*.6,y2,-2.85-g*.6,y2)
 big.lineTo(x0+q,y2);big.absarc(x0+q,y2-q,q,pi/2,pi);big.lineTo(x0,y0+q);big.absarc(x0+q,y0+q,q,pi,1.5*pi)
 return [new T.Path().absarc(...DIAL,WINDOW_R+g,0,tau),box(1.03,7.72,11.85,10.44,.85),box(.96,.43,11.85,6.7,.8),big]
}

const SHEET:Pair=[29.6,28.6]
let faceMaterial:T.MeshStandardMaterial|undefined
const face=()=>faceMaterial??=sharedStd({roughness:.95,envMapIntensity:0,map:canvasTex(2072,2002,c=>{
 c.fillStyle=GROUND;c.fillRect(0,0,2072,2002)
 c.translate(1036,1001);c.scale(70,70)
 const trace=(points:T.Vector2[],shift=0)=>{
  c.beginPath()
  for(const p of points)c.lineTo(p.x+shift,-p.y+shift)
  c.closePath()
 }
 // The windows fall away at their rims.
 for(const path of windows(.34)){trace(path.getPoints(24));c.fillStyle='#050506';c.fill()}
 // The plate around the round window, with a hollow and a stud in each corner.
 c.save();c.translate(DIAL[0],-DIAL[1])
 const groove=(draw:()=>void,width=.07)=>{
  for(const [shift,color] of [[.06,'#4a4e57'],[0,'#010102']] as const){
   c.save();c.translate(shift,shift);draw();c.lineWidth=width;c.strokeStyle=color;c.stroke();c.restore()
  }
 }
 groove(()=>{c.beginPath();c.roundRect(-6.25,-6.5,12.4,12.95,1.3)},.1)
 for(const sx of [-1,1])for(const sy of [-1,1]){
  c.save();c.scale(sx,sy)
  groove(()=>{c.beginPath();c.moveTo(3.1,5.95);c.lineTo(4.75,5.95);c.quadraticCurveTo(5.85,5.95,5.85,4.8);c.lineTo(5.85,3.2);c.lineTo(5.15,4.05);c.arc(5.05,4.92,.72,-1,2.7);c.closePath();c.fillStyle='#08090a';c.fill()},.06)
  groove(()=>{c.beginPath();c.arc(5.05,4.92,.45,0,tau)},.06)
  c.restore()
 }
 c.beginPath();c.arc(0,0,6.25,0,tau);c.fillStyle='#070809';c.fill()
 groove(()=>{c.beginPath();c.arc(0,0,6.25,0,tau)},.07)
 c.fillStyle=c.strokeStyle=WHITE
 for(let i=0;i<60;i++){
  c.save();c.rotate(i*tau/60)
  c.beginPath()
  if(i%15===0)c.rect(-.27,-5.32,.54,.57)
  else if(i%5===0)c.rect(-.15,-5.32,.3,.57)
  else c.roundRect(-.075,-5.17,.15,.36,.03)
  c.fill();c.restore()
 }
 for(let i=0;i<12;i++){
  // The lower numerals stand on their heads, so that all can be read from the front.
  const text=String(i?i*5:60).padStart(2,'0'),turned=i>3&&i<9
  c.save();c.rotate(i*tau/12);c.translate(0,-5.78);if(turned)c.rotate(pi)
  const wide=.68,start=-.76,letters=[...text].map((l,k):Letter=>l==='1'?[l,start+k*.84+.2,start+k*.84+.58]:[l,start+k*.84,start+k*.84+wide])
  squareType(c,letters,[.32,-.32],[.16,.13]);c.restore()
 }
 c.restore()
 c.strokeStyle=WHITE
 squareType(c,ALARMS,[12.79,11.97],[.26,.18])
 squareType(c,CASIO,[12.71,11.47],[.32,.25])
 squareType(c,WATER,[-2.1,-2.95],[.27,.2])
 squareType(c,BATTERY,[-11.9,-12.97],[.22,.19])
 const side=(letters:Letter[],edges:Pair,turn:number)=>{c.save();c.rotate(turn);squareType(c,letters,edges,[.27,.14]);c.restore()}
 side(ADJUST,[14.03,13.4],-pi/2);side(MODE,[13.66,13.03],-pi/2)
 side(LIGHT,[13.6,12.95],pi/2);side(SEARCH,[13.45,12.78],pi/2)
})})

/* ---------- World map ---------- */

// Traced from a macro photo that was straightened by the dotted lines of the map.
const EAST:Pair[]=[[3.72,5.3],[4.2,5.3],[4.4,5.2],[4.4,4.65],[4.12,4.65],[4.05,4.4],[3.65,4.05],[3.62,3.78],[3.5,3.75],[3.3,3.88],[3.28,4.45],[3.62,4.45],[3.62,4.8],[3.5,4.82],[3.5,5],[3.72,5.05]]
const BAFFIN:Pair[]=[[3.65,6.05],[3.9,6.05],[4.1,5.85],[4.15,5.65],[4.35,5.6],[4.4,5.45],[4.15,5.42],[3.88,5.45],[3.87,5.75],[3.67,5.9]]
const HUDSON:Pair[]=[[3.5,5.65],[3.75,5.75],[3.72,5.42],[3.47,5.42]],CUBA:Pair[]=[[3.3,3.65],[3.6,3.62],[3.62,3.52],[3.3,3.55]]
const LAND:Pair[][]=[EAST,BAFFIN,HUDSON,CUBA,
 [[1.62,5.65],[3.35,5.65],[3.45,5.55],[3.45,5.2],[3.35,5.15],[3.35,4.85],[3.2,4.6],[3.2,4.45],[3.3,4.45],[3.3,3.85],[2.9,3.72],[2.88,3.45],[3.1,3.2],[3.05,3.12],[2.75,3.4],[2.5,3.5],[2.4,3.85],[2.28,3.55],[2.22,3.6],[2.1,3.95],[2.1,5.02],[1.9,5.08],[1.55,5.02],[1.62,5.2]],
 [[3.65,6.32],[3.97,6.35],[4,6.22],[3.7,6.18]],[[2.6,5.82],[2.9,5.95],[3.2,5.82]],[[3.02,6.15],[3.42,6.17],[3.4,5.98],[3.05,5.98]],
 [[4.15,6.2],[4.35,6.35],[5.1,6.35],[5.3,6.25],[5.25,6.05],[5.1,5.95],[5.05,5.7],[4.75,5.45],[4.5,5.35],[4.45,5.6],[4.5,5.9],[4.25,6]],
 [[5.08,5.62],[5.3,5.65],[5.35,5.5],[5.1,5.48]],[[5.5,5.35],[5.62,5.1],[5.65,4.88],[5.45,4.87],[5.5,5.1]],[[5.2,5.07],[5.3,5.07],[5.3,4.87],[5.2,4.87]],
 [[3.63,3.55],[3.85,3.52],[3.83,3.43],[3.62,3.45]],[[1.5,3.42],[1.6,3.42],[1.62,3.3],[1.52,3.3]],[[4.7,3.2],[4.85,3.22],[4.87,3.08],[4.72,3.08]],
 [[3.3,3.28],[3.75,3.27],[4,3.05],[4.3,2.85],[4.52,2.62],[4.5,2.4],[3.95,2.05],[3.8,1.9],[3.68,1.8],[3.6,.97],[3.3,.97],[3.3,2],[3.15,2.13],[2.95,2.3],[2.97,2.75],[3.1,2.95],[3.05,3.15],[3.25,3.25]],
 [[5.85,5.55],[6.05,5.7],[6.15,5.85],[6.45,5.95],[6.65,5.9],[6.8,5.7],[7.3,5.68],[7.6,5.8],[8,6.08],[8.55,6.08],[8.68,5.85],[9.1,5.8],[9.15,5.68],[9.35,5.76],[9.55,5.75],[10.15,5.35],[10.15,5.1],[10.05,5.05],[10.15,4.72],[10,5.03],[9.73,5.03],[9.75,4.7],[9.55,4.2],[9.42,4.25],[9.27,4.25],[9.42,4],[9.48,3.65],[9.32,3.45],[9.15,3.5],[9.22,3.15],[9.05,3.1],[8.75,3.45],[8.62,3.5],[8.5,3.4],[8.33,3.03],[8,3.6],[7.85,3.7],[7.4,3.73],[7.65,3.48],[7.3,3.22],[7.05,3.7],[7.05,4.05],[6.3,4],[6.2,3.95],[6.1,4.15],[6,4.12],[5.85,4.15],[5.7,3.98],[5.4,4],[5.4,4.45],[5.6,4.55],[5.9,4.95],[6,5.03],[6.5,5.03],[6.45,5.35],[6.15,5.3],[6,5.15],[5.9,5.35]],
 [[5.2,3.55],[5.5,3.7],[6.05,3.88],[6.15,3.73],[6.85,3.72],[7.15,3.02],[7.5,2.98],[7.52,2.87],[7.4,2.7],[7.3,2.4],[7.28,1.6],[6.95,1.08],[6.5,1.08],[6.3,1.3],[6.22,2.4],[6,2.7],[5.6,2.7],[5.2,2.88]],
 [[7.5,1.75],[7.5,2],[7.65,2.22],[7.7,2.2],[7.65,1.8]],[[8.4,3],[8.5,3],[8.48,2.9],[8.4,2.9]],[[8.83,3],[9.02,2.7],[9.03,2.6],[8.95,2.65]],[[9.15,2.7],[9.4,2.68],[9.4,2.62],[9.15,2.64]],
 [[9.4,3.05],[9.55,3.05],[9.55,2.85],[9.4,2.9]],[[9.7,3.45],[9.85,3.3],[9.9,3.2],[9.8,3.2]],[[9.9,4.45],[10.05,4.4],[10,4.1],[9.75,3.88],[9.74,4],[9.88,4.15]],
 [[10.1,3],[10.35,3.02],[10.6,2.85],[10.55,2.75],[10.1,2.85]],[[11,2.55],[11.2,2.4],[11.2,2.35],[11,2.47]],
 [[9.4,2.3],[9.75,2.55],[9.95,2.72],[10.1,2.55],[10.3,2.7],[10.42,2.72],[10.65,2.5],[10.8,2.2],[10.72,1.75],[10.5,1.65],[10.2,1.58],[9.75,1.65],[9.45,1.75]],
 [[10.5,1.48],[10.72,1.5],[10.78,1.35],[10.6,1.35]],[[11.1,1.85],[11.35,1.7],[11.3,1.55],[11.15,1.65]],[[11.15,1.45],[11,1.3],[10.85,1.35],[11.05,1.5]]
]
/** The Black Sea and the Caspian. */
const SEAS:Pair[][]=[[[6.55,4.33],[7.15,4.33],[7.15,4.1],[6.55,4.1]],[[7.28,4.5],[7.5,4.5],[7.5,4.05],[7.28,4.05]]]

const PANEL='#a3a893'
let panelMaterial:T.MeshStandardMaterial|undefined
/** The reflector behind the segments, with the map, the lines and the center of the round window, which never change. */
const panel=()=>panelMaterial??=sharedStd({roughness:.62,envMapIntensity:.4,map:canvasTex(2016,1848,c=>{
 c.fillStyle=PANEL;c.fillRect(0,0,2016,1848)
 c.translate(1008,924);c.scale(84,-84)
 const fill=(shapes:Pair[][],color:string)=>{
  c.fillStyle=color
  for(const shape of shapes){c.beginPath();for(const [x,y] of shape)c.lineTo(x,y);c.closePath();c.fill()}
 }
 fill(LAND,'#737871');fill(SEAS,PANEL)
 c.strokeStyle=c.fillStyle='#23272a'
 const line=(width:number,...points:Pair[])=>{c.lineWidth=width;c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.stroke()}
 const dot=(x:number,y:number)=>{c.beginPath();c.arc(x,y,.032,0,tau);c.fill()}
 for(const y of [5.2,4.05,1.83])for(let x=1.05;x<11.8;x+=.226)dot(x,y)
 for(const x of [2.45,5.42,8.05,10.65])for(let y=.6;y<6.6;y+=.224)dot(x,y)
 line(.075,[.9,2.88],[11.9,2.88])
 line(.055,[1,9.2],[11.9,9.2])
 line(.055,[-.42,-3.86],[11.9,-3.86]);line(.05,[5.75,-3.86],[5.75,-.6])
 // The status signs are lit in Casio's photos.
 squareType2(c,[['M',3.39,4.77],['U',5.05,6.22],['T',6.51,7.68],['E',7.99,9.03]],[10.1,9.45])
 squareType2(c,[['A',1.66,2.92],['L',3.19,4.03],['M',4.28,5.66],['S',7.16,8.41],['I',8.8,9.03],['G',9.43,10.8]],[8.81,8.07])
 const [x,y]=DIAL
 line(.05,[x,y-4.6],[x,y+4.6]);line(.05,[x-4.6,y],[x+4.6,y])
 c.lineWidth=.05;c.beginPath();c.arc(x,y,3.67,0,tau);c.stroke()
 c.beginPath();c.arc(x,y,1.47,0,tau);c.fill()
})})
/** The same letters on a canvas whose Y points up. */
function squareType2(c:CanvasRenderingContext2D,letters:Letter[],edges:Pair){
 c.save();c.scale(1,-1);c.strokeStyle='#1c2023';squareType(c,letters,edges,[.19,.1]);c.restore()
}

/* ---------- Segments of its own ---------- */

const char=(base:number,i:number)=>String.fromCharCode(base+i)
const range=(n:number)=>Array.from({length:n},(_,i)=>i)

/**
 * The round window has two rings of sixty segments. The hour hand is one of the inner ones, the seconds one of the
 * outer ones, and the minute hand is both in one line.
 */
const HAND={inner:0x100,outer:0x200,hour:0xe000,minute:0xe100,second:0xe200}
const handCell:NonNullable<Field['cell']>=(()=>{
 const bar=(i:number,r0:number,w0:number,r1:number,w1:number):Pair[]=>{
  const a=i*tau/60,s=sin(a),c=cos(a)
  return ([[-w0,r0],[-w1,r1],[w1,r1],[w0,r0]] as Pair[]).map(([x,y])=>[x*c+y*s,y*c-x*s])
 }
 const inner=range(60).map(i=>char(HAND.inner,i)),outer=range(60).map(i=>char(HAND.outer,i))
 const lit:Record<string,string>={' ':'',8:[...inner,...outer].join('')}
 for(const i of range(60)){lit[char(HAND.hour,i)]=inner[i];lit[char(HAND.minute,i)]=inner[i]+outer[i];lit[char(HAND.second,i)]=outer[i]}
 return {shapes:[...inner.map((name,i):[string,Pair[]]=>[name,bar(i,1.64,.055,3.48,.14)]),...outer.map((name,i):[string,Pair[]]=>[name,bar(i,3.78,.14,4.4,.14)])],lit}
})()
const handText=({hours,minutes,seconds}:Reading)=>char(HAND.hour,hours%12*5+Math.floor(minutes/12))+char(HAND.minute,minutes)+char(HAND.second,seconds)

/** Weekday letters: seven segments, with the bars split in two, slanted strokes beside the uprights and a post in the middle. */
const dayCell:NonNullable<Field['cell']>={
 shapes:[
  ['a',[[.14,2.18],[1.28,2.18],[1.12,1.99],[.3,1.99]]],
  ['f',[[.01,2.06],[.16,1.88],[.17,1.36],[0,1.24]]],['b',[[1.46,2.08],[1.45,1.26],[1.25,1.38],[1.3,1.85]]],
  ['e',[[.04,.99],[.24,.82],[.18,.4],[.01,.15]]],['c',[[1.4,1],[1.37,.15],[1.26,.4],[1.19,.82]]],
  ['g',[[.05,1.1],[.2,1.2],[.42,1.1],[.2,1.01]]],['j',[[.86,1.1],[1.05,1.2],[1.2,1.1],[1.05,1.01]]],
  ['d',[[.1,.02],[.33,.2],[.62,.1],[.62,.02]]],['d',[[.62,.02],[.62,.1],[.88,.2],[1.1,.02]]],
  ['h',[[.3,1.94],[.46,1.9],[.51,1.42],[.4,1.47]]],['k',[[.86,.94],[1.02,.9],[1.13,.32],[1.01,.37]]],
  ['t',[[.64,1.91],[.8,1.91],[.79,1.25],[.63,1.25]]],['u',[[.62,.95],[.78,.95],[.77,.28],[.61,.28]]]
 ],
 lit:{' ':'',8:'abcdefghjktu',A:'abcefgj',D:'abcdtu',E:'adefgj',F:'aefgj',H:'bcefgj',I:'tu',M:'bceft',N:'bcefhk',O:'abcdef',R:'abefgjk',S:'acdfgj',T:'atu',U:'bcdef',W:'bcefu'}
}
const DAYS=['SUN','MON','TUE','WED','THU','FRI','SAT']

/** Points of a convex shape between two values of x. */
function between(shape:Pair[],from:number,to:number){
 for(const [edge,s] of [[from,1],[to,-1]] as const)shape=shape.flatMap((p,i)=>{
  const q=shape[(i+1)%shape.length],a=s*(p[0]-edge),b=s*(q[0]-edge),cut:Pair=[edge,p[1]+(q[1]-p[1])*a/(a-b)]
  return a>=0?b>=0?[p]:[p,cut]:b>=0?[cut]:[]
 })
 return shape
}
const triangles=(shape:Pair[],holes:Pair[][]=[])=>{
 const all=[shape,...holes].flat()
 return T.ShapeUtils.triangulateShape(shape.map(p=>new T.Vector2(...p)),holes.map(h=>h.map(p=>new T.Vector2(...p)))).map(t=>t.map(i=>all[i]))
}
/** The part of the map that is dark: the land in the time zone of the watch. Those of Tokyo and New York are traced from photos, the others are strips. */
const zoneCell:NonNullable<Field['cell']>=(()=>{
 const own:Record<number,Pair[][]>={
  9:[
   [[8.72,5.72],[8.88,5.72],[9,5.1],[9.2,4.88],[9.2,4.75],[9,4.78],[9,4.6],[8.83,4.6],[8.85,5.1],[8.72,5.2]],[[9.8,4.43],[9.98,4.4],[9.93,4.25],[9.93,4],[9.7,3.82],[9.65,3.92],[9.8,4.1]],
   [[10,2.95],[10.17,2.95],[10.17,2.75],[10.03,2.78]],[[9.77,2.65],[9.93,2.72],[9.97,2.55],[10.07,2.5],[10.07,2.18],[10.18,2.15],[10.18,1.55],[9.77,1.65]]
  ],
  [-5]:[EAST.map(([x,y])=>[min(x,4.12),y]),BAFFIN.map(([x,y])=>[min(x,4.14),y]),HUDSON,CUBA,[[3.32,3.28],[3.32,2.25],[3.15,2.13],[2.95,2.3],[2.97,2.75],[3.1,2.95],[3.05,3.15],[3.25,3.25]]]
 }
 // Longitude to mm. The map is a little wider in the east.
 const at=(degrees:number)=>5.45+degrees*(degrees<0?.0275:.0325)
 const shapes:[string,Pair[]][]=[],lit:Record<string,string>={' ':''}
 for(let zone=-11;zone<=12;zone++){
  const name=char(0x300,zone+11)
  const parts=own[zone]?.flatMap(shape=>triangles(shape))??LAND.flatMap((shape)=>triangles(shape,shape.length>50?SEAS:[])).map(t=>between(t,at(zone*15-7.5),at(zone*15+7.5)))
  for(const part of parts)if(part.length>2)shapes.push([name,part])
  lit[name]=name
 }
 lit[8]=range(24).map(i=>char(0x300,i)).join('')
 return {shapes,lit}
})()
/** Casio's photos show the watch at home in Tokyo. With the viewer's time it shows their zone, without summer time. */
function zone({day}:Reading){
 if(day.getTime()===POSED_READING.day.getTime())return char(0x300,20)
 const offset=max(...[0,6].map(month=>new Date(day.getFullYear(),month,1).getTimezoneOffset()))
 return char(0x300,min(12,max(-11,Math.round(-offset/60)))+11)
}

function buildFace(root:T.Object3D){
 const plate=shapeOf(octagon(GLASS)),holes=windows()
 plate.holes.push(...holes)
 const g=new T.ShapeGeometry(plate,32),{uv,position}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/SHEET[0]+.5,position.getY(i)/SHEET[1]+.5)
 put(root,g,face(),0,0,FACE)
 for(const hole of holes){
  const edge=hole.getPoints(32),n=edge.length
  put(root,grid(n,1,(u,v)=>{const p=edge[Math.round(u*n)%n];return [p.x,p.y,v?LCD-.05:FACE]}),black)
 }
 put(root,new T.PlaneGeometry(24,22),panel(),0,0,LCD)

 const slant=.139,big={width:2.53,height:5.46,stroke:.78,gap:.1,slant,lens:true},small={width:.92,height:2.17,stroke:.27,gap:.06,slant,lens:true}
 buildScreen(root,LCD+.05,[
  // The first digit of the hour is a 1 or nothing, and leaves room for PM.
  {name:'tens',at:[-10.06,-10.17],...big,cell:{shapes:Object.entries(segments({...big,name:'',at:[0,0],text:()=>''})).filter(([name])=>'bc'.includes(name)),lit:{' ':'',1:'bc',8:'bc'}},text:now=>SAYS.hours(now)[0]},
  {name:'hours',at:[-6.454,-10.17],...big,text:now=>SAYS.hours(now)[1]},
  {name:'minutes',at:[-1.515,-10.17],...big,places:[3.606],text:SAYS.minutes},
  {name:'seconds',at:[6.14,-10.09],width:1.82,height:3.94,stroke:.5,gap:.08,slant,lens:true,places:[2.62],text:SAYS.seconds},
  {name:'weekday',at:[.32,-3.35],width:1.47,height:2.18,stroke:.12,places:[1.62,3.3],cell:dayCell,text:({day})=>DAYS[day.getDay()]},
  {name:'month',at:[5.37,-3.24],...small,places:[1.41],text:SAYS.month},
  {name:'day',at:[8.64,-3.24],...small,places:[1.41],text:SAYS.date},
  {name:'dial',at:DIAL,width:0,height:0,stroke:.1,places:[0,0],cell:handCell,text:handText},
  {name:'zone',at:[0,0],width:0,height:0,stroke:.001,cell:zoneCell,text:zone}
 ],[
  {name:'dash',areas:[[[8.05,-2.26],[8.45,-2.26],[8.48,-1.97],[8.08,-1.97]]],on:()=>true},
  {name:'colon',areas:[[-2.26,-6.36],[-2.58,-8.55]].map(([x,y])=>range(24).map((i):Pair=>{
   const a=i*tau/24,k=.35/hypot(abs(cos(a))**2,abs(sin(a))**2)**.5
   return [x+k*cos(a),y+k*sin(a)]
  })),on:()=>true},
  {name:'pm',pen:.14,lines:[
   [[-11.17,-6.54],[-11.17,-5.82],[-10.45,-5.82],[-10.3,-5.93],[-10.3,-6.13],[-10.45,-6.25],[-11.17,-6.25]],
   [[-9.93,-6.54],[-9.93,-5.82],[-9.31,-6.5],[-8.7,-5.82],[-8.7,-6.54]]
  ],on:isPm}
 ])

 // The crystal stands above the bezel with a cut edge.
 loft(root,MAT.crystal,[inset(GLASS,.05),FACE+.1],[inset(GLASS,.05),TOP-.4],[inset(GLASS,.12),TOP-.32],[inset(GLASS,.42),TOP-.02],[inset(GLASS,.5),TOP]).renderOrder=1
 const top=octagon(inset(GLASS,.5)),n=top.length
 put(root,grid(n,1,(u,v)=>v?[...top[Math.round(u*n)%n],TOP]:[0,0,TOP]),MAT.crystal).renderOrder=1
 // The cut is frosted by the light in it and frames the face with a pale line.
 loft(root,cut,[inset(GLASS,.13),TOP-.31],[inset(GLASS,.41),TOP-.03]).renderOrder=2
}

/* ---------- Back ---------- */

let backMaterial:T.Material|undefined
const backText=()=>backMaterial??=engraving(18,12,c=>{
 const line=(text:string,x:number,y:number,width:number,size:number)=>{
  c.font=`500 ${size}px "Arial Narrow",Arial,sans-serif`
  c.save();c.translate(x,-y);c.scale(width/c.measureText(text).width,1);c.fillText(text,0,0);c.restore()
 }
 c.textAlign='center';c.textBaseline='middle'
 squareType(c,[['C',-3.1,-1.85],['A',-1.85,-.5],['S',-.42,.8],['I',1,1.2],['O',1.45,2.75]],[4.9,3.8],.17)
 line('3299',-3.6,2.35,2.4,1.2);c.lineWidth=.1;c.strokeRect(-5.05,-3.05,2.9,1.4)
 line('AE-1200WH',1.7,2.35,6.2,1.2)
 line('STAINLESS STEEL BACK',0,.7,12,1.05)
 line('WATER RESISTANT 10BAR',0,-.75,13.2,1.05)
 line('MADE IN CHINA',0,-2.15,6.4,.8)
 line('EA',0,-3.4,1.3,.9)
})
function buildBack(root:T.Object3D){
 const satin=MAT.steelSatin,back=groupAt(root);back.rotation.y=pi
 // A plate with ears for its screws, pressed outward in the middle.
 const round=(corners:Corner[],z:number)=>outline(corners).map(([x,y]):Point=>[x,y,z])
 const body=(d:number,z:number)=>round([[15.4-d,15.6-d,5.6]],z)
 const edge=outline([[16.2,9,4],[14.4,14.2,1.2],[13.6,18.3,1.5],[10.6,18.3,1.3],[9.6,16.1,1.4]])
 const plate=shapeOf(edge),rings=[body(1.1,-.95),body(1.3,-.86),body(1.75,-.4),body(2.05,-.12),body(2.5,0)],n=rings[0].length
 plate.holes.push(new T.Path(rings[0].map(([x,y])=>new T.Vector2(x,y))))
 put(back,new T.ShapeGeometry(plate),satin,0,0,-.95)
 put(back,grid(edge.length,1,(u,v)=>{const [x,y]=edge[Math.round(u*edge.length)%edge.length];return [x,y,v?-.95:-1.8]}),satin)
 put(back,grid(n,rings.length-1,(u,v)=>rings[Math.round(v*(rings.length-1))][Math.round(u*n)%n]),satin)
 put(back,new T.ShapeGeometry(shapeOf(rings.at(-1)!.map(([x,y]):Pair=>[x,y]))),satin)
 put(back,new T.PlaneGeometry(18,12),backText(),0,0,.012)
 for(const x of [-12.1,12.1])for(const y of [-16.7,16.7]){
  const screw=groupAt(back,x,y,-.95)
  put(screw,polar([[0,.3],[.95,.26],[1.05,.16],[1.05,0]],0,0,48),MAT.steel)
  for(const turn of [.4,.4+pi/2])put(screw,new T.PlaneGeometry(1.3,.26).rotateZ(turn+x),MAT.darkVoid,0,0,.31)
 }
}

/* ---------- Bracelet ---------- */

let stamp:T.Material|undefined
/** A folded steel cover that snaps shut without buttons. The slots for the pin of the bracelet run along its flanks. */
const clasp:ClaspStyle={half:16.4,build(space){
 const w=space.width/2+.45,{top}=space,low=space.low+.4,end=16.8,satin=metal('steel','satin')
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-w,w],s:[-end,end],top:top+.6,low,face:satin,edge:satin,bevel:.3})
 stamp??=engraving(11,3,c=>squareType(c,[['C',-4.6,-2.75],['A',-2.6,-.7],['S',-.5,1.2],['I',1.55,1.95],['O',2.35,4.4]],[.85,-.85],[.3,.25]))
 cover.decal(stamp,11,3,11.4,top+.6)
 const slot=new T.CircleGeometry(.42,20)
 for(const side of [-1,1])for(let i=0;i<6;i++){
  const hole=new T.Mesh(slot,MAT.darkVoid)
  hole.rotation.y=side*pi/2
  cover.mount(-end+2.2+i*2.4,(top+low)/2+.3,side*(w+.012)).add(hole)
 }
 cover.done()
 fold(space,[end*.4,1.3],[-end*.88,.9],[end*.88,.5])
}}
// The broad end piece laps over the start of the first links.
const WIDTH=23.6,START=END+.2,REACH=23.2
function bracelet(band:T.Object3D,a:number,b:number){
 const satin=metal('steel','satin'),polish=metal('steel','polish'),thick=2.7,side=.198
 const path=new BandPath(wristCurve(a,b,START,deck(START)-.25-thick/2,thick/2+.3))
 const outer={width:WIDTH*side,face:satin,edge:polish,side:satin,bevel:.14,loose:true}
 buildBracelet(band,{
  path,pitch:9.1,thick,arch:.34,roll:.95,taper:17.4/WIDTH,taperLength:46,
  columns:[
   {...outer,x:-WIDTH*(1-side)/2},
   {x:0,width:WIDTH*(1-2*side),face:satin,edge:polish,phase:.3,lift:.05,bevel:.14},
   {...outer,x:WIDTH*(1-side)/2}
  ],
  endLink:{from:REACH-.5,top:y=>deck(y)-.12-1.2*max(0,REACH-.08-y),bend:REACH,thick:2.4},
  clasp
 })
}
/** The broad end of the bracelet that fills the notch of the case. */
function buildEnds(root:T.Object3D){
 for(const s of [0,pi]){
  const g=new T.BoxGeometry(17.7,1,1,1,1,1).toNonIndexed(),p=g.attributes.position
  for(let i=0;i<p.count;i++){
   // Its foot reaches under the plate, so that no light comes through the joint.
   const above=p.getZ(i)>0,y=p.getY(i)>0?above?REACH:END:above?NOTCH+.06:NOTCH-.2
   p.setXYZ(i,p.getX(i),y,above?deck(y)-.08:1.8)
  }
  g.computeVertexNormals()
  const end=groupAt(root,0,0,0,s);end.name='band-end'
  put(end,g,MAT.steelSatin)
 }
}

function royale(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildFace(root)
 buildBack(root)
 fitBand(root,a,b,(band,a,b)=>{bracelet(band,a,b);buildEnds(band)})
 return root
}

export const models:Models={
 'casio-ae-1200whd':royale
}
