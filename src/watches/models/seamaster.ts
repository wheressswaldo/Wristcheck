import * as T from 'three'
import {calendarTex,figures} from '../calendar.ts'
import {diver300} from '../bracelet-styles.ts'
import {buildLugs,traced} from '../case.ts'
import {engraving} from '../clasp.ts'
import {inscription,spaced} from '../dial-print.ts'
import {around,discRecess,engravedInsert,plainRecess} from '../engraving.ts'
import type {Recess} from '../engraving.ts'
import {box,chamfered,coin,facets,flutes,grid,groupAt,handAt,polar,put,smooth,tau,wire} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {polishedCeramic,metal} from '../metal.ts'
import {omega,seamaster as script,wordmark} from '../brands/omega.ts'
import {fitBand} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI:pi,max,min,hypot}=Math
const {lerp}=T.MathUtils
const {steel,steelSatin:satin,steelHand,lumeBlue,lumeGreen}=MAT
const soft=metal('steel','soft')

/** What sets one Diver 300M of 42 mm apart from another. They share case, bezel and hands. */
export interface Look {
 steel:T.Material
 satin:T.Material
 soft:T.Material
 /** Slopes of the lugs and the cuts in the bezel. */
 slope:T.Material
 cuts:T.Material
 hand:T.Material
 lume:T.Material
 /** Minute hand and pip of the bezel. */
 second:T.Material
 insert:T.Material
 scale:T.Material
 /** How far the lugs reach down at their tips, from the middle of the case. */
 drop:number
}
const blue=():Look=>({
 steel,satin,soft,slope:steel,cuts:satin,hand:steelHand,lume:lumeBlue,second:lumeGreen,insert:polishedCeramic(0x00284d),scale:enamel,drop:2.35
})

// Seamaster Diver 300M 42 mm. What lies in the plane of the dial is measured on
// Omega's front picture, heights are read from oblique photos.
export const DIAL_Z=9.3,FACE=15.4
/** Crest of each wave from 6 to 12 o'clock, and the shape they share. */
const WAVE={first:-13.45,pitch:1.309,depth:1.45,length:13.7,width:.21,reach:13.1}
const wave=(crest:number,x:number)=>crest-WAVE.depth*(1-cos(x/WAVE.length*tau))/2

/** Room left free in the waves for print and markers: X, Y and half sizes. */
const CLEAR:[number,number,number,number][]=[
 [0,7.5,1.05,.75],[0,5.8,3.2,.7],[0,4,3.65,1.1],[0,2.98,3.62,.4],[0,-1.9,1.58,.5],
 [0,-4,2.3,.4],[0,-4.9,4.4,.45],[0,-5.85,3.35,.55],[0,-10.4,1.42,1.6],[0,-12.8,1.05,.75],[0,11.2,2.1,2.25],[-11.2,0,2.3,1.05],[11.2,0,2.3,1.05]
]
const ROUND=[1,2,4,5,7,8,10,11].map((i):Pair=>[11.56*sin(i*pi/6),11.56*cos(i*pi/6)])
const free=(x:number,y:number)=>hypot(x,y)<WAVE.reach&&!ROUND.some(([a,b])=>hypot(x-a,y-b)<1.6)
 &&!CLEAR.some(([a,b,w,h])=>Math.abs(x-a)<w&&Math.abs(y-b)<h)
/** The laser cuts the waves into the polished ceramic, as strips that end square. */
function waves(c:CanvasRenderingContext2D){
 for(let crest=WAVE.first;crest<15;crest+=WAVE.pitch){
  let run:Pair[]=[]
  const flush=()=>{
   if(run.length>8){c.beginPath();for(const [x,y] of run)c.lineTo(x,-y);c.stroke()}
   run=[]
  }
  for(let x=-13.2;x<=13.2;x+=.05){
   const y=wave(crest,x)
   if(free(x,y))run.push([x,y])
   else flush()
  }
  flush()
 }
}

const paper=(size:number,paint:(c:CanvasRenderingContext2D)=>void)=>canvasTex(size,size,c=>{
 c.translate(size/2,size/2);c.scale(size/2/FACE,size/2/FACE)
 paint(c)
})
/** Minute track and the words at its foot, in the current colour. `longer` stretches the marks of the hours inward. */
export function track300(c:CanvasRenderingContext2D,size=1,longer=0){
 c.save();c.scale(size,size)
 // Minute track: a bracket over the four minutes between two hours.
 for(let i=0;i<60;i++){
  c.save();c.rotate(i*tau/60)
  if(i%5===0){if(i===30)c.fillRect(-.09,-14.87,.18,1.05+longer);else c.fillRect(-.1,-14.8,.2,1.22+longer)}
  else if(i===29||i===31)c.fillRect(-.035,-14.18,.07,.3)
  else c.fillRect(-.036,-14.76,.072,.82)
  c.restore()
 }
 c.lineWidth=.072
 for(let i=0;i<12;i++){
  const from=i*5+(i===6?2:1),to=i*5+(i===5?3:4)
  c.beginPath();c.arc(0,0,14.73,from*tau/60-pi/2,to*tau/60-pi/2);c.stroke()
 }
 for(const [text,side] of [['SWISS',-1],['MADE',1]] as const){
  c.save();c.rotate(-side*.108)
  inscription(c,text,14.53,text==='SWISS'?1.85:1.8,.36,19)
  c.restore()
 }
 c.restore()
}
/** What is printed above and below the hands. The lower lines can stand higher by `up`. */
export function lines300(c:CanvasRenderingContext2D,up=0){
 omega(c,0,-7.38,1.66)
 wordmark(c,.07,-5.83,5.95)
 // Extended capitals from their measured edges.
 spaced(c,[['P',-3.42,-2.92],['R',-2.8,-2.28],['O',-2.2,-1.6],['F',-1.46,-1.05],['E',-.93,-.5],['S',-.4,.08],['S',.2,.7],['I',.83,.92],['O',1.06,1.66],['N',1.8,2.32],['A',2.4,2.98],['L',3.06,3.42]],-2.97,.47,.1)
 c.save();c.translate(0,-up)
 spaced(c,[['C',-2.1,-1.58],['O',-1.47,-.92]],4.02,.54,.085)
 c.fillRect(-.78,3.98,.24,.085)
 spaced(c,[['A',-.42,.05],['X',.22,.62],['I',.72,.81],['A',.95,1.47],['L',1.62,1.92]],4.02,.54,.085)
 spaced(c,[['M',-4.22,-3.66],['A',-3.6,-3.1],['S',-3.05,-2.72],['T',-2.66,-2.28],['E',-2.2,-1.86],['R',-1.83,-1.5],['C',-1.22,-.74],['H',-.66,-.27],['R',-.16,.19],['O',.22,.75],['N',.84,1.22],['O',1.3,1.83],['M',1.88,2.45],['E',2.53,2.84],['T',2.88,3.25],['E',3.33,3.64],['R',3.72,4.08]],4.92,.55,.085)
 const line=(text:string,x:number,w:number,h:number,y:number)=>inscription(c,text,y,w-.09,h-.09,16,x)
 line('300',-2.44,1.58,.63,5.88);line('m',-1.24,.62,.63,5.88)
 line('1',.38,.3,.63,5.88);line('000',1.55,1.68,.63,5.88);line('ft',2.73,.6,.63,5.88)
 c.fillRect(.2,6.11,.4,.085)
 c.lineWidth=.09;c.beginPath();c.moveTo(-.52,6.17);c.lineTo(-.22,5.56);c.stroke()
 c.restore()
}
const dialMap=()=>paper(3072,c=>{
 const ground=c.createRadialGradient(0,0,2,0,0,FACE)
 ground.addColorStop(0,'#0b3a63');ground.addColorStop(.7,'#093052');ground.addColorStop(1,'#06233f')
 c.fillStyle=ground;c.fillRect(-FACE,-FACE,FACE*2,FACE*2)
 c.lineCap='butt';c.lineJoin='round'
 // A groove: its dark upper wall and the dull floor.
 c.strokeStyle='#061d36';c.lineWidth=WAVE.width;c.save();c.translate(0,-.03);waves(c);c.restore()
 c.strokeStyle='#37597c';c.lineWidth=WAVE.width-.02;c.save();c.translate(0,.02);waves(c);c.restore()

 const white='#f1f4f6'
 c.fillStyle=c.strokeStyle=white
 track300(c);lines300(c)
 // The formula of the ceramic is only a shade darker than the dial.
 c.strokeStyle='#0a1f3c';c.lineWidth=.07;c.lineCap='round'
 c.stroke(new Path2D('M-1.2 1.42H-1.38V2.35H-1.2M-1.08 1.52H-.66L-1.08 2.2H-.66M-.45 2.2V1.75M-.45 1.95Q-.42 1.75 -.24 1.76M-.08 1.85A.36 .36 0 1 0 .64 1.85A.36 .36 0 1 0 -.08 1.85M.76 2.02Q.78 1.88 .9 1.89Q1.03 1.92 .98 2.05L.76 2.31H1.02M1.13 1.42H1.3V2.35H1.13'))
 c.fillStyle='#c8202c';script(c,.125)
})
const dateMap=()=>calendarTex(256,384,{date:8},(c,roll)=>{
 c.fillStyle='#0a2a4d';c.fillRect(0,0,256,384)
 c.translate(128,192);c.scale(128,128)
 c.strokeStyle='#f1f4f6';c.lineWidth=.17
 roll('date',[-1,-1.5,2,3],(value,posed)=>posed?c.stroke(new Path2D('M0 -.12A.35 .37 0 1 1 .001 -.12ZM0 -.12A.45 .47 0 1 0 .001 -.12Z')):figures(c,value,{x:0,y:-.02,height:1.85,pen:.17,one:1.06,two:1.7}),'left')
})
let made:{dial:T.Material;date:T.Material}|undefined
const cut=sharedStd({color:0x0d3258,roughness:.45,metalness:.1,envMapIntensity:.6,side:T.DoubleSide})
const redLacquer=sharedStd({color:0xd01e28,roughness:.35,metalness:.05,envMapIntensity:.45})
const enamel=sharedStd({color:0xf2f4f5,roughness:.32,metalness:0,envMapIntensity:.4,emissive:0x3b3e40})

/** A flat hand with openings and thin polished edges. */
export function skeleton(parent:T.Object3D,outline:Pair[],holes:Pair[][],metal:T.Material,h=.16){
 const shape=new T.Shape(outline.map(p=>new T.Vector2(...p)))
 shape.holes=holes.map(hole=>new T.Path(hole.map(p=>new T.Vector2(...p))))
 return put(parent,new T.ExtrudeGeometry(shape,{depth:h,bevelThickness:.05,bevelSize:.05,bevelOffset:-.05,bevelSegments:2}),metal)
}
export const mirrored=(points:Pair[]):Pair[]=>[...points,...[...points].reverse().filter(([x])=>x).map(([x,y]):Pair=>[-x,y])]
export function plate(parent:T.Object3D,outline:Pair[],material:T.Material,z:number,h=.05){
 return put(parent,new T.ExtrudeGeometry(new T.Shape(outline.map(p=>new T.Vector2(...p))),{depth:h,bevelEnabled:false}),material,0,0,z)
}
/** Lume that swells a little out of its frame. */
function dome(parent:T.Object3D,lume:T.Material,w:number,l:number,z:number,x=0,y=0){
 const rise=.14
 put(parent,grid(14,14,(u,v)=>{
  const p=2*u-1,q=2*v-1
  return [p*w/2,q*l/2,rise*(1-p**4)*(1-q**6)]
 }),lume,x,y,z)
}

function dialAssembly(root:T.Object3D,look:Look){
 const p=groupAt(root,0,0,DIAL_Z)
 made??={
  dial:sharedStd({map:dialMap(),roughness:.3,metalness:.05,envMapIntensity:.42}),
  date:sharedStd({map:dateMap(),roughness:.6,envMapIntensity:.3})
 }
 const shape=new T.Shape()
 shape.absarc(0,0,FACE,0,tau,false)
 const [x0,y0,y1]=[1.2,-12.02,-8.86]
 shape.holes.push(new T.Path([[-x0,y0],[-x0,y1],[x0,y1],[x0,y0]].map(q=>new T.Vector2(...q as Pair))))
 const face=new T.ShapeGeometry(shape,160),{position,uv}=face.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/(FACE*2),.5+position.getY(i)/(FACE*2))
 put(p,face,made.dial)
 // The window has a sloping frame cut into the dial.
 const rim=(x:number,a:number,b:number,z:number):Point[]=>[[-x,a,z],[x,a,z],[x,b,z],[-x,b,z]]
 const rings=[rim(x0,y0,y1,0),rim(1,-11.84,-9.02,-.2),rim(1,-11.84,-9.02,-.42)]
 facets(p,[0,1].flatMap(j=>[0,1,2,3].map(i=>[rings[j][i],rings[j][(i+1)%4],rings[j+1][(i+1)%4],rings[j+1][i]])),cut)
 put(p,new T.PlaneGeometry(2.05,2.86),made.date,0,-10.43,-.4)
 // Steel wall up to the crystal.
 put(p,polar([[FACE-.05,-.02],[15.55,2.5]]),soft)
 put(p,polar([[15.55,2.5],[15.6,2.58],[15.72,2.6],[15.78,2.5]]),steel)

 const bar=(q:T.Object3D,w:number,l:number)=>{
  bar300(q,w,l,.4,look)
 }
 for(const x of [-.99,.99])bar(groupAt(p,x,11.18),1.64,4.06)
 for(const side of [-1,1])bar(groupAt(p,side*11.22,0,0,pi/2),1.62,4.06)
 bar(groupAt(p,0,-12.8),1.7,1.2)
 for(const [x,y] of ROUND){
  const q=groupAt(p,x,y)
  coin(q,steelHand,1.34,0,.4)
  wire(q,steelHand,1.2,.14,.42)
  coin(q,lumeBlue,1.1,.38,.1)
  put(q,new T.SphereGeometry(1.08,48,12,0,tau,0,pi/2).rotateX(pi/2),lumeBlue,0,0,.47).scale.z=.16
 }

 hands300(p,look)
}
/** A long marker with its frame. */
export function bar300(q:T.Object3D,w:number,l:number,rim:number,{hand,lume}:Look){
 chamfered(q,hand,0,w,l,.52,.1)
 box(q,lume,0,0,.44,w-rim,l-rim,.22,.03)
 dome(q,lume,w-rim-.06,l-rim-.06,.55)
}
/** The three hands, over a dial at the middle of `p`. */
export function hands300(p:T.Object3D,{hand,lume,second}:Look){
 const hour=handAt(p,'hour',.78,56*pi/180)
 skeleton(hour,mirrored([[.3,0],[.3,1.55],[.66,1.6],[.66,2.05],[.8,2.05],[1.42,7.62],[0,8.63]]),[
  [[.1,2.5],[.52,5.75],[-.52,5.75],[-.1,2.5]]
 ],hand)
 for(const side of [-1,1])plate(hour,([[.32,2.4],[.6,2.4],[1,5.75],[.72,5.75]] as Pair[]).map(([x,y]):Pair=>[side*x,y]),lume,.19)
 coin(hour,lume,.92,.19,.06,0,7.08)
 coin(hour,hand,1.02,0,.2)
 wire(hour,hand,.95,.08,.2)

 const minute=handAt(p,'minute',1.16,-47.4*pi/180)
 skeleton(minute,mirrored([[.3,0],[.3,1.75],[.64,1.8],[.64,2.35],[.78,2.35],[1.72,10.4],[0,12.9]]),[
  [[.1,3],[.78,9.75],[-.78,9.75],[-.1,3]]
 ],hand)
 for(const side of [-1,1])plate(minute,([[.3,2.75],[.6,2.75],[1.42,9.85],[1.05,9.85]] as Pair[]).map(([x,y]):Pair=>[side*x,y]),second,.19)
 plate(minute,[[-1.02,10.6],[1.02,10.6],[0,12.3]],second,.19)
 coin(minute,hand,.84,0,.26)

 const seconds=handAt(p,'seconds',1.62,-223*pi/180)
 plate(seconds,mirrored([[.16,0],[.075,8.1]]),hand,0,.1)
 plate(seconds,mirrored([[.1,9.6],[.075,14.2]]),redLacquer,0,.1)
 plate(seconds,mirrored([[.09,-2.4],[.09,0]]),hand,0,.1)
 box(seconds,hand,0,-3.88,.08,.48,3.1,.18,.04)
 coin(seconds,hand,.82,-.02,.14,0,8.9)
 wire(seconds,hand,.72,.09,.13,0,8.9)
 coin(seconds,lume,.63,.1,.07,0,8.9)
 put(seconds,polar([[.66,-.05],[.66,.12],[.46,.3],[0,.3]]),hand)
 coin(p,hand,.24,1.86,.16)
 coin(p,MAT.darkVoid,.11,2.02,.02)
}

// Bezel numerals: centre lines on the unrolled ring, in mm. X runs clockwise
// from the mark of the minute, Y away from the dial.
const PEN=.37
export const corner=(points:Pair[],r:number):Pair[]=>points.flatMap((p,i)=>{
 const a=points[i-1],b=points[i+1]
 if(!a||!b)return [p]
 const step=(q:Pair):Pair=>{const k=min(.5,r/hypot(q[0]-p[0],q[1]-p[1]));return [lerp(p[0],q[0],k),lerp(p[1],q[1],k)]}
 return smooth([step(a),p,step(b)],7)
})
/** One side of a stroke. */
export const beside=(line:Pair[],by:number):Pair[]=>line.map(([x,y],i)=>{
 const a=line[i-1]??line[i],b=line[i+1]??line[i]
 const unit=([p,q]:Pair,[r,s]:Pair):Pair=>{const l=hypot(r-p,s-q);return l?[(r-p)/l,(s-q)/l]:[0,0]}
 const u=unit(a,line[i]),v=unit(line[i],b),nx=-(u[1]+v[1]),ny=u[0]+v[0]
 const n=hypot(u[0],u[1])&&hypot(v[0],v[1])?1:2,k=n===2?by:by*2/max(.6,nx*nx+ny*ny)
 return [x+nx*k,y+ny*k]
})
export const stroke=(line:Pair[]):Recess=>plainRecess([...beside(line,PEN/2),...beside(line,-PEN/2).reverse()])
export const zero=(from:number,to:number):Recess=>{
 const m=(from+to)/2,ring=(inset:number,r:number)=>{
  const w=(to-from)/2-inset,h=1.075-inset
  // The sides lean out toward the middle.
  const p:Pair[]=[[-w+.13,0],[-w+.02,h],[w-.02,h],[w,0],[w-.02,-h],[-w+.02,-h],[-w+.13,0]]
  return corner(p.map(([x,y]):Pair=>[m+x*(y?.97:1),y]),r).slice(0,-1)
 }
 return {outline:ring(0,1.05),islands:[ring(PEN,.72)]}
}
export const tens:Record<number,()=>Recess>={
 10:()=>stroke([[-2.86,.16],[-1.98,.88],[-1.46,.88],[-1.46,-1.07]]),
 20:()=>stroke(corner([[-3.5,.36],[-3.5,.89],[-.48,.89],[-.48,-.03],[-1.3,-.12],[-3.45,-.27],[-3.5,-.72]],.62).concat([[-3.5,-.89],[-.17,-.89]])),
 30:()=>{
  // Two bowls that meet at the short bar in the middle.
  const top=corner([[-3.42,.42],[-3.42,.89],[-.52,.89],[-.52,.02]],.6),low=corner([[-.38,.06],[-.38,-.89],[-3.42,-.89],[-3.42,-.42]],.6)
  const h=PEN/2
  return plainRecess([
   ...beside(top,h).slice(0,-1),[-.36,.05],...beside(low,h).slice(1),
   ...beside(low,-h).reverse().slice(0,-2),[-.66,-h],[-2.3,-h],[-2.3,h],[-.78,h],...beside(top,-h).reverse().slice(2)
  ])
 },
 40:()=>({outline:[[-3.76,-.13],[-1.62,1.07],[-.84,1.07],[-.8,-.2],[-.12,-.2],[-.12,-.57],[-.79,-.57],[-.77,-1.07],[-1.14,-1.07],[-1.15,-.57],[-3.76,-.57]],islands:[[[-1.2,.7],[-1.17,-.2],[-3.04,-.2],[-1.49,.7]]]}),
 50:()=>stroke([[-.55,.89],[-3.36,.89],[-3.42,.21],...corner([[-3.42,.21],[-.45,.21],[-.45,-.89],[-3.5,-.89],[-3.5,-.42]],.6).slice(1)])
}
export const ZEROES:Record<number,Pair>={10:[-.72,2.76],20:[.2,3.7],30:[.28,3.76],40:[.16,3.66],50:[.12,3.6]}

/** Outline of the bezel at a height. It bulges like a barrel. */
const barrel=(z:number)=>21.18-(z>9.5?1.13*((z-9.5)/1.55)**2.9:.4*(9.5-z)**2)
const TOP=11.05,FOOT=8.55,CUTS=12
export function bezel300(root:T.Object3D,{steel,cuts,second,insert,scale}:Look){
 // Twelve lens-shaped cuts, brushed, in a polished ring.
 const half=14.4*pi/180
 const open=(t:number)=>max(0,1-(t/half)**2)
 const upper=(t:number)=>10.2+.78*open(t),lower=(t:number)=>10.2-.35*open(t)
 const around360=(u:number)=>{const t=u*tau,step=tau/CUTS;return t-(Math.floor(t/step)+.5)*step}
 const ring=(z0:(t:number)=>number,z1:(t:number)=>number,n:number)=>put(root,grid(720,n,(u,v)=>{
  const t=around360(u),z=lerp(z0(t),z1(t),v),r=barrel(z)
  return [r*sin(u*tau),r*cos(u*tau),z]
 }),steel)
 ring(lower,()=>FOOT,4)
 ring(()=>TOP,upper,9)
 for(let i=0;i<CUTS;i++)put(root,grid(48,6,(u,v)=>{
  const t=(2*u-1)*half*.998,a=upper(t),b=lower(t),z=lerp(a,b,v)
  const r=lerp(barrel(a),barrel(b),v)-.06*open(t)*sin(pi*v),at=(i+.5)*tau/CUTS+t
  return [r*sin(at),r*cos(at),z]
 }),cuts)
 put(root,polar([[barrel(FOOT),FOOT],[20.3,FOOT-.02],[20.3,8.4]]),MAT.darkVoid)
 put(root,polar([[19.98,10.92],[20.0,11.06],[barrel(TOP),TOP]]),steel)

 // Blue zirconia with a scale of white enamel, which fills its recesses to the brim.
 const recesses:Recess[]=[]
 const mark=(minute:number,radius:number,...marks:Recess[])=>recesses.push(...marks.map(m=>around(m,radius,minute*tau/60)))
 const strip=(half:number,from:number,to:number)=>plainRecess([[-half,from],[half,from],[half,to],[-half,to]])
 for(let i=1;i<60;i++){
  if(i%10===0)mark(i,18.45,strip(.2,-2.05,-1.38),tens[i](),zero(...ZEROES[i]))
  else if(i%5===0)mark(i,18.45,strip(.18,-2.03,1.1))
  else mark(i,16.68,discRecess(.265))
 }
 const triangle=(top:number,x:number,foot:number):Pair[]=>[[-x,top],[x,top],[0,foot]]
 recesses.push(around({outline:triangle(1.1,2.7,-1.95),islands:[triangle(.91,2.27,-1.66)]},18.45,0,true))
 engravedInsert(root,[[16,11.72],[19.98,11.02]],recesses,insert,scale,{depth:.015,draft:.006})
 put(root,polar([[16,11.72],[15.93,11.62],[15.93,11.2]]),steel)
 const pip=groupAt(root,0,18.33,11.3)
 pip.rotation.x=-.17
 coin(pip,steel,.93,-.12,.36)
 wire(pip,steel,.8,.13,.24)
 coin(pip,second,.68,.2,.08)
}

/** Half width of the case at each Y, measured from the middle between the lugs. */
const side=traced([[-3,20.75],[0,20.9],[3,20.75],[6,20.15],[8,19.4],[9.6,18.65],[11.5,17.65],[13.5,16.68],[15.4,15.85],[17.3,15.07],[19.2,14.42],[21.15,13.9],[23.1,13.48],[24.95,13.12]])
const facet=traced([[8,19.6],[11,17.6],[13.5,16.05],[15.4,14.75],[18.4,12.95],[20.7,11.75],[24.4,10.2]])
const guardLine=traced([[2.9,22.95],[5.3,22.5],[6,22.15],[7,21.3],[8,20.42],[9.3,19.3],[11,18.05],[13,16.95],[15,16.02]])
const HALF=24.95
export const lugTop=(y:number)=>{const t=min(1,max(0,y)/HALF);return 8.45-3.75*t*t-.35*t**10}

export function housing300(root:T.Object3D,{steel,satin,slope,drop}:Look){
 put(root,polar([[17.6,2.9],[19.9,2.7],[20.75,2.95],[20.85,3.2],[20.85,8.3],[20.7,8.42],[15.5,8.42]]),satin)
 buildLugs(root,{
  inner:10.05,length:HALF,clip:20.2,edge:side,
  top:lugTop,bottom:y=>2.95-drop*(y/HALF)**1.9,
  guard:{shoulder:2.95,width:y=>y<2.95||y>14.5?0:max(0,guardLine(y)-side(y))},
  fall:.12,face:satin,flank:satin,edgeFinish:steel,rake:1.75,tip:.5,
  lyre:{from:facet,slope:.38,finish:slope}
 })
 for(const [angle,out,grip,face,count,base] of [[0,21.1,3.06,2.35,20,2.5],[-150,20.3,2.95,2.42,18,2.6]] as const){
  // The crown at 3 and the helium valve at 10 stand on radial axes.
  const stem=groupAt(root,0,0,5.55,-angle*pi/180),crown=groupAt(stem,out-.6)
  // Like a pusher, the valve does not count toward the width.
  if(angle)stem.name='buttons'
  crown.rotation.y=pi/2
  const rib=(r:number,z:number,rise:number)=>({valley:[r-.3,z+rise] as Pair,ridge:[r,z] as Pair})
  if(!angle){
   put(crown,polar([[.01,-1],[2,-1],[2.1,.6],[base,.68],[grip-.3,1]]),steel)
   flutes(crown,count,[rib(base,.72,-.05),rib(grip,1.35,-.2),rib(grip,3.55,.2),rib(2.7,3.82,.06)],steel)
   put(crown,polar([[2.72,3.7],[2.45,4.1],[face,4.45],[2.2,4.62],[1.9,4.66],[1.75,4.8],[0,4.86]]),steel)
  }else{
   put(crown,polar([[.01,-1.5],[2.7,-1.5],[2.7,1]]),steel)
   flutes(crown,count,[rib(grip,.35,-.1),rib(grip,1.4,-.1),rib(face+.12,4.6,.1),rib(face-.08,4.8,.05)],steel)
   put(crown,polar([[face-.25,4.6],[face-.3,4.95],[2,5.12],[0,5.2]]),steel)
  }
  marks??=crownMarks()
  const emblem=put(crown,new T.PlaneGeometry(2.6,2.6),marks[angle?1:0],0,0,angle?5.23:4.89)
  emblem.castShadow=false
 }
}
let marks:T.Material[]|undefined
const crownMarks=()=>[
 engraving(2.6,2.6,c=>{c.fillStyle='#54565a';omega(c,0,-.05,1.9)}),
 engraving(2.6,2.6,c=>{c.strokeStyle='#54565a';c.lineWidth=.17;c.stroke(new Path2D('M-.85 -.6V.6M-.05 -.6V.6M-.85 0H-.05M.25 .25H.85Q.8 -.12 .55 -.12Q.25 -.1 .25 .25Q.27 .6 .82 .5'))})
]

const GLASS=13
// Calibre 8800, seen from behind with the crown on the left.
export const calibre8800=()=>sharedStd({metalness:.55,roughness:.34,envMapIntensity:.9,map:canvasTex(1280,1280,c=>{
 const disc=(x:number,y:number,r:number,fill:string,line='')=>{
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill()
  if(line){c.strokeStyle=line;c.stroke()}
 }
 c.translate(640,640);c.scale(640/GLASS,640/GLASS);c.lineWidth=.12
 c.fillStyle='#a9aaac';c.fillRect(-13,-13,26,26)
 // Stripes that fan out from the middle in arcs, over bridges and rotor alike.
 const fan=(from:number,to:number,n:number,lean:number)=>{
  for(let i=0;i<n;i++){
   const a=lerp(from,to,i/n),b=lerp(from,to,(i+1.03)/n),g=c.createLinearGradient(9*cos(a),9*sin(a),9*cos(b),9*sin(b))
   g.addColorStop(0,'#aeb0b2');g.addColorStop(.55,'#f0f0ef');g.addColorStop(1,'#c3c4c6')
   c.fillStyle=g;c.beginPath();c.moveTo(0,0)
   c.quadraticCurveTo(7*cos(a+lean),7*sin(a+lean),13.2*cos(a),13.2*sin(a))
   c.lineTo(13.2*cos(b),13.2*sin(b));c.quadraticCurveTo(7*cos(b+lean),7*sin(b+lean),0,0);c.fill()
  }
 }
 fan(-pi,0,22,.12)
 c.strokeStyle='#5c5d61'
 for(const path of ['M-13 -3C-8 -5 -7 -9 -8 -13','M-11 -2C-6 -3 -5 -5 -4.5 -9','M2 -11C5 -9 8 -8 12 -9','M4 -10C4 -5 6 -4 9 0'])c.stroke(new Path2D(path))
 // Black balance under its bridge.
 disc(-1.2,-6.6,3.5,'#77797c','#4d4e52');c.lineWidth=.55;disc(-1.2,-6.6,3.1,'rgba(0,0,0,0)','#1d1e21');c.lineWidth=.12
 c.fillStyle='#d9dadb';c.fillRect(-1.75,-9.6,1.1,4.4);disc(-1.2,-6.1,1.35,'#e4e4e4','#6b6c70');disc(-1.2,-6.1,.55,'#a3265e');disc(1.7,-5.2,.7,'#caa24e')
 for(const [x,y] of [[6.5,-3],[5.6,-1.4]] as const){disc(x,y,.6,'#e4e4e4','#7d5170');disc(x,y,.38,'#a02c66')}
 for(const [x,y,r] of [[-7.9,-7.2,.8],[-7.7,-3,.9],[4.8,-9.8,.8],[6,-5.7,.9],[9.1,-5.7,.8]] as const){disc(x,y,r,'#3a3b3e','#808184');c.save();c.translate(x,y);c.rotate(x);c.fillStyle='#17181a';c.fillRect(-r,-.1,2*r,.2);c.restore()}
 // Rotor: a half disc with the name in red.
 c.save();c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=14;c.fillStyle='#d5d6d7'
 c.beginPath();c.arc(0,0,12.6,.03,pi-.03);c.closePath();c.fill();c.restore()
 c.save();c.beginPath();c.arc(0,0,12.6,.03,pi-.03);c.closePath();c.clip();fan(0,pi,26,-.12);c.restore()
 c.beginPath();c.arc(0,0,12.6,.03,pi-.03);c.closePath();c.strokeStyle='#77787c';c.stroke()
 c.lineWidth=1.9;c.strokeStyle='#e3e3e3';c.beginPath();c.arc(0,0,10.05,.09,pi-.09);c.stroke()
 c.lineWidth=.55;c.strokeStyle='#8b8c90';c.beginPath();c.arc(0,0,4.6,.5,pi-.5);c.stroke();c.lineWidth=.12
 disc(0,0,3.5,'#dcdcdd','#6b6c70');disc(0,0,2.4,'#c4c5c7','#55565a');disc(0,0,1.7,'#e8e8e8','#55565a');disc(0,0,.55,'#a3265e','#55565a')
 c.fillStyle='#a8202c';c.textAlign='center';c.textBaseline='middle'
 const text='OMEGA MASTER CO-AXIAL 8800'
 c.font='500 1.15px Futura,"Century Gothic",Arial,sans-serif'
 for(const [i,ch] of [...text].entries()){
  c.save();c.rotate((text.length/2-i-1)*.107);c.fillText(ch,0,10.05);c.restore()
 }
 c.save();c.rotate(text.length/2*.107+.02);omega(c,0,10.05,1.1);c.restore()
})})
const backPrint=()=>engraving(36,36,c=>{
 c.fillStyle='#6a6a6b';c.textAlign='center';c.textBaseline='middle'
 const arc=(text:string,below:boolean,step:number)=>{
  c.font='500 1.55px "Eurostile Extended","Microgramma",Verdana,sans-serif'
  for(const [i,ch] of [...text].entries()){
   c.save();c.rotate((i-(text.length-1)/2)*step*(below?-1:1));c.fillText(ch,0,below?15.7:-15.7);c.restore()
  }
 }
 arc('DIVER 300M',false,.083);arc('300m / 1000ft',true,.078)
})
let backCache:{calibre:T.Material;print:T.Material}|undefined
function back(root:T.Object3D){
 backCache??={calibre:calibre8800(),print:backPrint()}
 put(root,polar([[17.4,.42],[17.3,.32],[13.95,.02],[13.7,0]]),satin)
 put(root,polar([[13.7,0],[13.4,.1],[GLASS,.35],[GLASS,.6]]),steel)
 put(root,new T.CircleGeometry(GLASS,96).rotateY(pi),backCache.calibre,0,0,.5)
 const print=new T.RingGeometry(14.5,17,128,4).rotateY(pi),{position,uv}=print.attributes
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i)
  position.setZ(i,lerp(.02,.32,(hypot(x,y)-13.95)/3.35)-.02)
  uv.setXY(i,.5-x/36,.5+y/36)
 }
 put(root,print,backCache.print).castShadow=false
 // Sixteen bows part the polished slope from the brushed one.
 const count=16,edge=(u:number)=>{const q=2*(u*count-Math.floor(u*count))-1;return 18.78-.95*(1-q*q)}
 const zone=(from:(u:number)=>number,to:(u:number)=>number,height:(r:number,u:number)=>number,m:T.Material,n:number)=>put(root,grid(count*20,n,(u,v)=>{
  const r=lerp(from(u),to(u),v)
  return [r*sin(-u*tau),r*cos(u*tau),height(r,u)]
 }),m)
 const cone=(r:number)=>.42+(r-17.4)*.5
 zone(()=>17.4,edge,cone,steel,3)
 zone(edge,()=>20.05,(r,u)=>lerp(cone(edge(u)),2.75,(r-edge(u))/(20.05-edge(u))),satin,3)
}

/** Domed sapphire that stands above the bezel. */
export function sapphire300(root:T.Object3D){
 put(root,grid(256,24,(u,v)=>{
  const r=15.9*v,t=u*tau
  return [r*sin(t),r*cos(t),13.6-.95*v*v-.75*v**16]
 }),MAT.crystal).renderOrder=1
}
let looks:Look|undefined
export function seamaster(a:number,b:number){
 const root=new T.Group(),look=looks??=blue()
 housing300(root,look)
 back(root)
 bezel300(root,look)
 dialAssembly(root,look)
 sapphire300(root)
 fitBand(root,a,b,(band,a,b)=>diver300(band,a,b,{top:y=>lugTop(y)-.15,startY:24.6,startZ:2.8,width:20,claspWidth:18,from:15}))
 return root
}

export const models:Models={
 'omega-seamaster-300m':seamaster
}
