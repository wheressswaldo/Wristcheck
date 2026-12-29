import * as T from 'three'
import {WEEKDAYS,calendarTex,fitted} from '../calendar.ts'
import {traced} from '../case.ts'
import {engraving} from '../clasp.ts'
import {spaced} from '../dial-print.ts'
import {coin,flutes,grid,groupAt,handAt,polar,put,slab,tau,wire} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'

// The 42.5 mm Seiko diver with its crown near 4 o'clock: SKX007 and its relatives, and the Seiko 5 Sports
// "5KX", which kept the case, the bezel, the layout of the dial and the hands. Measured on straightened photos.

const {sin,cos,hypot,atan2,sqrt,abs,min,max,PI:pi}=Math
const {lerp,smoothstep}=T.MathUtils

/** Heights above the wrist. The pinion ends 1.9 mm above the dial. */
export const HEIGHT={deck:7.5,insert:12.15,crystal:13.25,dial:9}
export const LENGTH=45.5
/** Where the strap turns on its bar. */
export const BAR={y:19.6,z:2.9}

/* ---------- Case ---------- */

const L=LENGTH/2,INNER=11.05,CLIP=17.6
/** The crown points this far below 3 o'clock. */
const CROWN=24.6*pi/180,CROWN_Z=4.75
const flank=traced([[0,20.35],[3,20.25],[6,19.85],[9.4,18.95],[12.5,17.65],[15.6,16.3],[18.7,14.95],[20.6,14.05],[22,13.4],[L,13]])
const deck=(y:number)=>HEIGHT.deck-4.3*max(0,(abs(y)-7)/(L-7))**1.75
const foot=(y:number)=>2.1-1.5*(abs(y)/L)**2

/** A point beside the crown: along its axis from the pinion, and across it toward 12. */
const beside=(t:number,n:number):Pair=>[t*cos(CROWN)+n*sin(CROWN),-t*sin(CROWN)+n*cos(CROWN)]
/** A smooth line through points. */
export const curve=(points:Pair[],n:number):Pair[]=>new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y)),false,'centripetal').getPoints(n).map(({x,y}):Pair=>[x,y])

/** One side of the case, from the lug at 12 to the lug at 6: its outer edge, seen from above. */
function outline(crown:boolean,slanted:boolean):Pair[]{
 const down=(from:number,to:number,n:number)=>Array.from({length:n+1},(_,i):Pair=>{const y=lerp(from,to,i/n);return [flank(abs(y)),y]})
 // The ends of the lugs are cut straight, with a rounded corner, or at a slant.
 const tip:Pair[]=slanted
  ? [[INNER,L],[INNER+.25,L-.06],[11.9,L-.46],[12.6,L-.91],[13.3,L-1.37],[13.75,L-1.72],[13.93,L-2.02]]
  : [[INNER,L],[INNER+.7,L],[12.4,L-.03],[12.85,L-.16],[13.15,L-.42]]
 const start=slanted?L-2.4:L-.75,end=tip.map(([x,y]):Pair=>[x,-y]).reverse()
 if(!crown)return [...tip,...down(start,-start,90),...end]
 return [
  ...tip,...down(start,5,36),
  // The upper guard swells out of the flank, and both guards are cut square beside the crown.
  ...curve([[flank(4.6),4.6],[20.45,2.4],[20.85,.4],[21.5,-2],[22.15,-4.3],[22.3,-5.1]],26),
  ...curve([[22.28,-5.4],beside(22.75,3.62),beside(22.3,3.5)],6),
  ...[21.4,20.4,19.4,18.6].map(t=>beside(t,3.5)),
  ...[2.4,1.2,0,-1.2,-2.4].map(n=>beside(18.4,n)),
  ...[18.6,19.4,20.4,21.4].map(t=>beside(t,-3.5)),
  ...curve([beside(22.4,-3.5),beside(22.85,-3.66),[19.35,-13.15]],6),
  ...curve([[19.15,-13.5],[18.2,-14.55],[17,-15.9],[15.95,-17.4],[flank(18.9),-18.9]],26),
  ...down(-19.2,-start,10),...end
 ]
}

export interface CaseSkin {
 /** Half of the space between the lugs, half of the length, and the radius hidden below the bezel. */
 inner:number;length:number;clip:number
 /** Half width without crown guards, height of the top and of the underside, along Y. */
 flank:(y:number)=>number;deck:(y:number)=>number;foot:(y:number)=>number
 /** Where the wall beside a crown stands upright. */
 steep:(x:number,y:number)=>boolean
 /** Width of a polished facet on the inner edge of each lug. */
 facet?:number
 /** Which side holds the crown (`1` = 3h/4h, `-1` = 8h/9h). */
 crownSide?:1|-1
 /** Finish of the upright flank, polished unless given. */
 flankFace?:T.Material
}
/** One skin around each side of the case. Brushed on top, polished on the flank, open under the bezel. */
export function caseSkin(root:T.Object3D,side:1|-1,edge:Pair[],{inner:INNER,length:L,clip:CLIP,flank,deck,foot,steep,facet=0,crownSide=1,flankFace=MAT.steel}:CaseSkin){
 const n=edge.length-1
 const rows=edge.map(([x,y])=>{
  // Each slice starts under the bezel, or at the inner wall of the lug.
  const r=hypot(x,y),inside:Pair=abs(y)>sqrt(CLIP**2-INNER**2)-.01?[INNER,y]:[x*CLIP/r,y*CLIP/r]
  if(inside[0]<INNER)inside.splice(0,2,INNER,Math.sign(y)*min(abs(y),sqrt(CLIP**2-INNER**2)))
  // The guards slope away from the case.
  const out=max(0,x-flank(abs(y)))
  return {x,y,inside,out}
 })
 type Row=typeof rows[number]
 // Which way is out, evened over a few neighbours, and how far the flank turns under there.
 const outward=edge.map((_,i)=>{
  let [x,y]=[0,0]
  for(let k=max(0,i-4);k<min(n,i+4);k++){const [a,b]=edge[k],[c,d]=edge[k+1],l=hypot(c-a,d-b)||1;x+=(b-d)/l;y+=(c-a)/l}
  const l=hypot(x,y)||1;return [x/l,y/l] as Pair
 })
 const near=edge.map(([x,y])=>side===crownSide&&steep(x,y)?.12:1.5*smoothstep(L-abs(y),.2,3.5)+.35)
 const tuck=near.map((_,i)=>{let sum=0,count=0;for(let k=max(0,i-4);k<=min(n,i+4);k++){sum+=near[k];count++}return sum/count})
 const turned=(row:Row,t:number):Pair=>{const i=rows.indexOf(row),[a,b]=outward[i],d=tuck[i]*t;return [max(INNER,row.x-a*d),row.y-b*d]}
 const between=({x,y,inside:[a,b]}:Row,t:number):Pair=>[lerp(a,x,t),lerp(b,y,t)]
 const reach=({x,y,inside:[a,b]}:Row)=>max(.01,hypot(x-a,y-b))
 const top=(row:Row,t:number)=>{
  const [,y]=between(row,t),far=max(0,1-(1-t)*reach(row)/max(.01,row.out))*row.out
  return deck(y)-.12*t*t-.42*far
 }
 const BEVEL=.16,ROWS=16
 const strip=(columns:number,point:(row:Row,u:number)=>Point,material:T.Material)=>
  put(root,grid(columns,n,(u,v)=>{
   const [x,y,z]=point(rows[Math.round((side>0?v:1-v)*n)],u)
   return [side*x,y,z]
  }),material)
 const rim=(row:Row)=>1-min(.5,BEVEL/reach(row))
 // A narrow polished facet falls to the space between the lugs.
 const inset=(row:Row)=>facet&&row.inside[0]===INNER?min(.4,facet/reach(row))*smoothstep(abs(row.y),sqrt(CLIP**2-INNER**2),sqrt(CLIP**2-INNER**2)+2.5):0
 if(facet)strip(2,(row,u)=>{const t=u*inset(row);return [...between(row,t),top(row,t)-.55*facet*(1-u)*min(1,inset(row)*reach(row)/facet)]},MAT.steel)
 strip(10,(row,u)=>{const t=lerp(inset(row),rim(row),u);return [...between(row,t),top(row,t)]},MAT.steelSatin)
 strip(3,(row,u)=>{const t=lerp(rim(row),1,u);return [...between(row,t),top(row,rim(row))-.13*u]},MAT.steel)
 // The flank stands upright, bulges a little and turns under toward the wrist.
 const low=(row:Row)=>foot(row.y)+.55*row.out
 strip(ROWS,(row,u)=>{
  const a=u*pi/2,high=top(row,rim(row))-.13
  return [...turned(row,(1-cos(a))**1.35),lerp(high,low(row),sin(a)**.9)]
 },flankFace)
 strip(4,(row,u)=>{const [a,b]=turned(row,1);return [lerp(a,row.inside[0],u),lerp(b,row.inside[1],u),low(row)]},MAT.steelSatin)
 strip(3,(row,u)=>[...row.inside,lerp(low(row),top(row,0)-.55*facet*min(1,inset(row)*reach(row)/(facet||1)),u)],MAT.steel)
}

const caseSide=(root:T.Object3D,side:1|-1,slanted:boolean)=>caseSkin(root,side,outline(side>0,slanted),
 {inner:INNER,length:L,clip:CLIP,flank,deck,foot,steep:(x,y)=>abs(x*sin(CROWN)+y*cos(CROWN))<4.3})

const backCache=new Map<string,T.Material>()
/** The screw-in back, with a ring of text and a wave in the middle. `text` runs clockwise from 12. */
export function caseBack(root:T.Object3D,text:string,relief?:T.Material){
 put(root,polar(([[17.9,2.2],[17.6,1.95],[15.9,1.9],[15.8,1.45],[15.6,1.3],[14.9,1.25],[14.6,1.1],[14.1,.35],[13.8,.12],[13.3,.02],[12,0],[0,0]] as Pair[]).reverse()),relief??MAT.steelSatin)
 const back=groupAt(root);back.rotation.y=pi
 for(let i=0;i<6;i++){
  const notch=groupAt(back,0,0,0,i*pi/3)
  put(notch,new T.PlaneGeometry(2.1,1),MAT.darkVoid,0,15.25,-1.2)
 }
 // A back with its own wave in relief takes the lettering alone.
 const key=(relief?'relief ':'')+text
 let plate=backCache.get(key)
 if(!plate){
  plate=engraving(27,27,c=>{
   c.font='600 1.35px Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='middle'
   ;[...text].forEach((letter,i)=>{c.save();c.rotate((i+.5)*tau/text.length);c.fillText(letter,0,-11.3);c.restore()})
   c.lineWidth=.16;c.beginPath();c.arc(0,0,9.2,0,tau);c.stroke()
   if(relief)return
   // The breaking wave of Seiko's divers.
   c.save();c.beginPath();c.arc(0,0,9,0,tau);c.clip();c.lineWidth=.3;c.lineCap='round'
   for(let i=0;i<5;i++){
    const s=1-i*.13
    c.stroke(new Path2D(`M${-9*s} ${5.5-i*.4}C${-5*s} ${4-i} ${-6*s} ${-5.5*s} ${.5*s} ${-6*s}C${5*s} ${-6*s} ${6.5*s} ${-2*s} ${4.4*s} ${-.2*s}C${3*s} ${.8*s} ${1.4*s} ${-.4*s} ${2.2*s} ${-1.7*s}`))
   }
   for(let i=0;i<4;i++)c.stroke(new Path2D(`M${-7+i*1.2} ${6.4-i*.9}Q${-2+i} ${2.4-i*.4} 2 ${4.6-i*.8}T9 ${3.6-i*.8}`))
   c.restore()
  },0x55585c)
  backCache.set(key,plate)
 }
 put(back,new T.PlaneGeometry(27,27),plate,0,0,.012)
}

function crown(root:T.Object3D){
 const p=groupAt(root,0,0,CROWN_Z);p.rotation.order='ZYX';p.rotation.set(0,pi/2,-CROWN)
 const rib=(r:number,z:number,cut:number)=>({valley:[r-cut,z] as Pair,ridge:[r,z] as Pair})
 put(p,polar([[1.9,17.5],[1.9,18.75],[3,18.8]]),MAT.steel)
 flutes(p,44,[rib(3,18.8,.02),rib(3.28,19.05,.24),rib(3.28,22.75,.24),rib(3.06,23.05,.02)],metal('steel','soft'))
 put(p,polar([[3.07,23.02],[3.04,23.2],[2.75,23.55],[2.5,23.68],[2.2,23.74],[0,23.8]]),MAT.steel)
}

/** `back` is the text on a solid back, or a function that builds another one. `slanted` cuts the ends of the lugs at an angle. */
export function diverCase(root:T.Object3D,back:string|((root:T.Object3D)=>void),slanted=false){
 caseSide(root,1,slanted);caseSide(root,-1,slanted)
 // The barrel under the bezel, which also closes the case between the lugs.
 put(root,polar([[17.9,2.1],[18.35,2.4],[18.45,2.8],[18.45,7.2],[18.2,7.62],[14,7.7]]),MAT.steel)
 if(typeof back==='string')caseBack(root,back)
 else back(root)
 crown(root)
 for(const s of [-1,1])put(root,new T.CylinderGeometry(.75,.75,22.2,24).rotateZ(pi/2),MAT.steel,0,s*BAR.y,BAR.z)
}

/* ---------- Bezel ---------- */

// The skirt as turned, before 60 round notches are milled into it from the side.
const RIM:Pair[]=[[19.3,7.72],[20.2,7.74],[20.46,7.9],[20.46,8.2],[20.24,8.55],[20.12,9.3],[20.14,9.75],[20.3,9.95],[20.44,10.05],[20.46,10.2],[20.38,10.32],[20.14,10.42],[20.02,10.6],[19.92,11],[19.72,11.6],[19.56,11.98]]
const COLUMNS=18
function skirt(root:T.Object3D){
 for(let j=1;j<RIM.length;j++){
  const [r0,z0]=RIM[j-1],[r1,z1]=RIM[j]
  // Two columns share the edge of each notch, so that it stays sharp.
  put(root,grid(60*COLUMNS,abs(z1-z0)>.3?4:2,(u,v)=>{
   const step=Math.round(u*60*COLUMNS),notch=Math.floor(step/COLUMNS),k=step-notch*COLUMNS
   const z=lerp(z0,z1,v),r=lerp(r0,r1,v),axis=20.62,bit=.62+.22*smoothstep(z,10.1,8)
   const edge=Math.acos(min(1,(r*r+axis*axis-bit*bit)/(2*r*axis))),half=tau/120
   const phi=k<=4?lerp(-half,-edge,k/4):k<=13?lerp(-edge,edge,(k-5)/8):lerp(edge,half,(k-14)/4)
   const t=(notch+.5)*tau/60+phi,cut=k>4&&k<14?min(r,axis*cos(phi)-sqrt(max(0,bit**2-(axis*sin(phi))**2))):r
   return [cut*sin(t),cut*cos(t),z]
  }),MAT.steel)
 }
 put(root,polar([[19.57,11.96],[19.5,12.1],[19.36,12.2],[19.16,12.22],[19.04,12.16],[19,12.02]]),MAT.steel)
}

// Skeletons of the numerals, 1 high. Wide, with round corners.
const DIGITS:Record<string,[number,string]>={
 0:[.76,'M.3 0H.46Q.76 0 .76 .3V.7Q.76 1 .46 1H.3Q0 1 0 .7V.3Q0 0 .3 0Z'],1:[.2,'M0 .16L.2 0V1'],
 2:[.76,'M.02 .3C.02 .06 .12 0 .38 0C.66 0 .75 .08 .75 .28C.75 .45 .66 .5 .4 .58C.1 .66 .02 .74 .01 1H.78'],
 3:[.76,'M.03 .24C.06 .05 .16 0 .38 0C.64 0 .73 .07 .73 .25C.73 .41 .64 .48 .3 .48M.38 .48C.66 .48 .76 .56 .76 .74C.76 .94 .64 1 .38 1C.14 1 .03 .94 0 .74'],
 4:[.84,'M.62 1V0H.56L0 .7V.76H.84'],5:[.76,'M.72 0H.1L.04 .5C.14 .4 .24 .38 .4 .38C.68 .38 .76 .48 .76 .68C.76 .92 .66 1 .38 1C.14 1 .04 .94 .01 .76']
}
/** A 60-minute insert with a triangle, bars, dots up to minute `dots`, and numerals. Radii in mm. */
export function minuteInsert(ground:string,ink:string,{triangle=ink,dots=60}={}){
 const outer=19.05
 return sharedStd({map:canvasTex(2048,2048,c=>{
  c.translate(1024,1024);c.scale(1024/outer,1024/outer)
  c.fillStyle=ground;c.fillRect(-outer,-outer,outer*2,outer*2)
  c.fillStyle=triangle;c.beginPath();c.moveTo(-2.68,-18.68);c.lineTo(2.68,-18.68);c.lineTo(0,-15.82);c.fill()
  c.fillStyle=c.strokeStyle=ink
  for(let i=1;i<60;i++){
   c.save();c.rotate(i*tau/60)
   // A numeral takes the place of the dots beside it, and the triangle does not.
   if(i%5){if(i<dots&&(i<5||i>55||(i+1)%10>2)){c.beginPath();c.arc(0,-16.47,.31,0,tau);c.fill()}}
   else if(i%10)c.fillRect(-.41,-18.42,.82,2.28)
   else{
    const pen=.43,h=2.24-pen,gap=.26,digits=[...String(i)].map(d=>DIGITS[d]),wide=digits.reduce((n,[w])=>n+w*h+pen,gap)
    c.lineWidth=pen;c.lineJoin='miter';c.miterLimit=2;let x=-wide/2+pen/2
    for(const [w,path] of digits){
     const line=new Path2D();line.addPath(new Path2D(path),new DOMMatrix([h,0,0,h,x,-17.28-h/2]))
     c.stroke(line);x+=w*h+pen+gap
    }
   }
   c.restore()
  }
 }),roughness:.46,metalness:.2,envMapIntensity:.42})
}

export function diverBezel(root:T.Object3D,insert:T.Material,pip=true){
 skirt(root)
 const ring=polar([[15.75,HEIGHT.insert+.1],[19.02,HEIGHT.insert]]),{position:p,uv}=ring.attributes
 for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/38.1+.5,p.getY(i)/38.1+.5)
 put(root,ring,insert)
 put(root,polar([[15.76,HEIGHT.insert+.1],[15.7,HEIGHT.insert-.2],[15.62,HEIGHT.insert-.5]]),rubber)
 if(!pip)return
 // The pip: a cup with a bead of lume.
 wire(root,MAT.steel,.72,.11,HEIGHT.insert+.06,0,17.25)
 coin(root,MAT.lumeGreen,.63,HEIGHT.insert-.1,.17,0,17.25)
}

/* ---------- Dial ---------- */

const rubber=sharedStd({color:0x0a0b0c,roughness:.55,envMapIntensity:.3})
const DIAL=13.4
type Outline=Pair[]
/** A hand by the right half of its outline and of its lume, from tail to tip. */
interface Hand {angle:number;outline:Outline;lume:Outline}
export interface DiverHands {
 hour:Hand
 minute:Hand
 /** Length of the pointer, half its width at the middle, and distance and radius of the round counterweight. */
 seconds:{angle:number;length:number;half:number;counter:number;radius:number;lume:number}
}
export interface DiverDial {
 /** Color of the dial, the walls of its window and the ring around it. */
 ground:string
 /** Dial, markers and window with their print, when they are not painted like those of the SKX007. */
 face?:{material:()=>T.Material;markers:(p:T.Object3D)=>void;radius:number;track:Track;window:Window}
 hands?:DiverHands
 /** Wordmark and text, in mm from the pinion with Y down. Markers and their stems are painted already. */
 print:(c:CanvasRenderingContext2D)=>void
 day:string
 dayColor:string
 date:string
 seconds:T.Material
}

/** Plots at each hour: outline of the white paint, and of the lume on it. */
const PILL:Pair=[8.49,12.84],WIDE=1.18,DOT=11.1
const pill=(inset:number)=>{
 const r=WIDE-inset,s=new T.Shape()
 // The ends are flatter than half circles.
 const [a,b]=[PILL[0]+inset,PILL[1]-inset],k=.86*r
 s.moveTo(-r,a+k);s.bezierCurveTo(-r,a+k*.3,-r*.62,a,0,a);s.bezierCurveTo(r*.62,a,r,a+k*.3,r,a+k)
 s.lineTo(r,b-k);s.bezierCurveTo(r,b-k*.3,r*.62,b,0,b);s.bezierCurveTo(-r*.62,b,-r,b-k*.3,-r,b-k);s.closePath()
 return s
}
const SHIELD:Pair[]=[[-2.02,12.56],[2.02,12.56],[2.4,12.2],[.17,8.3],[-.17,8.3],[-2.4,12.2]]
const SHIELD_LUME:Pair[]=[[-1.88,12.3],[1.88,12.3],[2.08,12.1],[0,8.62],[-2.08,12.1]]

const dialCache=new WeakMap<DiverDial,T.Material>()
function dialFace(spec:DiverDial){
 let face=dialCache.get(spec)
 if(!face){
  const {ground,print}=spec
  face=sharedStd({map:canvasTex(2048,2048,c=>{
   c.translate(1024,1024);c.scale(1024/DIAL,1024/DIAL)
   c.fillStyle=ground;c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
   c.fillStyle=c.strokeStyle='#eef3f4'
   c.lineWidth=.31;c.lineCap='round'
   const path=(points:Pair[])=>{c.beginPath();for(const [x,y] of points)c.lineTo(x,-y);c.closePath();c.fill()}
   path(SHIELD);c.beginPath();c.moveTo(0,-8.6);c.lineTo(0,-6.88);c.stroke()
   for(let i=1;i<12;i++){
    if(i===3)continue
    c.save();c.rotate(i*pi/6)
    if(i%3){c.beginPath();c.arc(0,-DOT,1.27,0,tau);c.fill()}
    else{path(pill(0).getPoints(20).map(({x,y}):Pair=>[x,y]));c.beginPath();c.moveTo(0,-8.6);c.lineTo(0,-7.18);c.stroke()}
    c.restore()
   }
   print(c)
  }),roughness:.7,metalness:0,envMapIntensity:.24})
  dialCache.set(spec,face)
 }
 return face
}

/** The opening, its sloped lip, the line between the wheels, and where day and date start and end. */
interface Window {x:Pair;y:Pair;lip:number;split:number;day:Pair;date:Pair}
const WINDOW:Window={x:[4.77,11.5],y:[-1.1,1.14],lip:.27,split:8.42,day:[4.98,8.02],date:[8.72,11.14]}
const calendarCache=new WeakMap<DiverDial,{wall:T.Material;paper:T.Material}>()
function calendar(p:T.Object3D,spec:DiverDial){
 const {day,dayColor,date,ground,face}=spec
 const {x:[x0,x1],y:[y0,y1],lip,split,day:[d0,d1],date:[n0,n1]}=face?.window??WINDOW,deep=.32,w=x1-x0+.4,h=y1-y0+.4
 let mats=calendarCache.get(spec)
 if(!mats){
  mats={
   wall:sharedStd({color:ground,roughness:.6,envMapIntensity:.3}),
   paper:sharedStd({map:calendarTex(1024,Math.round(1024*h/w),day.trim()?{weekday:WEEKDAYS.indexOf(day),date:+date}:{},(c,roll)=>{
    const k=1024/w
    c.scale(k,k);c.translate(.2-x0,y1+.2)
    c.fillStyle='#f3f4f4';c.fillRect(0,-9,20,20)
    c.fillStyle='#1b1c1e';c.fillRect(split-.035,-9,.07,20)
    const text=(s:string,edges:Pair,color:string,like:string)=>{
     c.fillStyle=c.strokeStyle=color
     fitted(c,s,edges,.8,1.42,'400 200px Arial, Helvetica, sans-serif',like,face?.1:7)
    }
    // Sunday is red and Saturday blue. A lone numeral is wider than each of two.
    roll('weekday',[x0-.2,-y1-.2,split-x0+.165,h],value=>text(WEEKDAYS[value],[d0,d1],WEEKDAYS[value]===day?dayColor:value===0?'#d0202c':value===6?'#0b93d1':'#141517',day))
    const lone=date.length<2,middle=(n0+n1)/2,one=lone?(n1-n0)/2:.84,two=lone?(x1-split)/2-.26:(n1-n0)/2
    roll('date',[split+.035,-y1-.2,x1-split+.165,h],value=>{
     const half=value>9?two:one
     text(String(value),[middle-half,middle+half],'#141517',value>9?lone?'20':date:lone?date:'8')
    })
   }),roughness:.75})
  }
  calendarCache.set(spec,mats)
 }
 const rect=(k:number):Pair[]=>[[x0-k,y0-k],[x1+k,y0-k],[x1+k,y1+k],[x0-k,y1+k]],a=rect(lip),b=rect(0)
 // Four sloped lips lead down to the wheels.
 for(let i=0;i<4;i++){
  const j=(i+1)%4
  put(p,grid(1,1,(u,v):Point=>{const from=(v?b:a)[i],to=(v?b:a)[j];return [lerp(from[0],to[0],u),lerp(from[1],to[1],u),-deep*v]}),mats.wall)
 }
 put(p,new T.PlaneGeometry(w,h),mats.paper,(x0+x1)/2,(y0+y1)/2,-deep)
}

const mirror=(points:Pair[]):Pair[]=>[...points,...[...points].reverse().filter(([x])=>x).map(([x,y]):Pair=>[-x,y])]
/** The sloped ring with the minute track: its edges, start and length of the marks, half widths and ink. */
interface Track {ring:Pair;from:number;length:number;half:Pair;ink:string;wall?:T.Material}
const TRACK:Track={ring:[13.18,14.75],from:13.44,length:.86,half:[.075,.21],ink:'#e6ebed'}
const chapterCache=new Map<string,T.Material>()
function chapter(p:T.Object3D,ground:string,{ring:[R0,R1],from,length,half,ink,wall=rubber}:Track){
 const ring=polar([[R0,.02],[R1,1.5]]),{position:q,uv}=ring.attributes,span=15
 for(let i=0;i<q.count;i++)uv.setXY(i,q.getX(i)/(2*span)+.5,q.getY(i)/(2*span)+.5)
 const key=[ground,from,length,...half,ink].join('|')
 let mat=chapterCache.get(key)
 if(!mat){
  mat=sharedStd({map:canvasTex(2048,2048,c=>{
   c.translate(1024,1024);c.scale(1024/span,1024/span)
   c.fillStyle=ground;c.fillRect(-span,-span,2*span,2*span);c.fillStyle=ink
   for(let i=0;i<60;i++){const w=half[i%5?0:1];c.fillRect(-w,-from-length,2*w,length);c.rotate(tau/60)}
  }),roughness:.6,envMapIntensity:.25})
  chapterCache.set(key,mat)
 }
 put(p,ring,mat).receiveShadow=true
 put(p,polar([[R1,1.5],[14.95,1.62],[15.1,2.5],[15.55,3.3]]),wall)
}

const HANDS:DiverHands={
 hour:{angle:54.8,
  outline:[[0,-1.6],[.62,-1.32],[1,-.6],[1,.7],[.45,1.5],[.42,1.74],[.72,1.95],[1.17,6.55],[.2,7.5],[.1,7.7],[.09,8.25]],
  lume:[[.5,2.12],[.93,6.45],[.02,7.36]]},
 minute:{angle:-62.6,
  outline:[[0,-1.75],[.62,-1.47],[1,-.7],[.95,3.05],[.57,3.75],[.57,7.98],[1.66,8.24],[.2,10.95],[.1,11.2],[.09,11.85]],
  lume:[[.74,1.25],[.74,2.95],[.37,3.68],[.37,8.2],[1.3,8.42],[.02,10.85]]},
 seconds:{angle:131.8,length:11.85,half:.075,counter:6.6,radius:.92,lume:.74}
}

/** The painted plots of the SKX007. */
function plots(p:T.Object3D){
 const lume=MAT.lumeGreen
 for(let i=0;i<12;i++){
  if(i===3)continue
  const at=groupAt(p,0,0,0,-i*pi/6)
  if(!i)slab(at,SHIELD_LUME,lume,.01,.05,.03)
  else if(i%3)put(at,new T.SphereGeometry(.99,48,12,0,tau,0,pi/2).rotateX(pi/2).scale(1,1,.13),lume,0,DOT,.005)
  else put(at,new T.ExtrudeGeometry(pill(.27),{depth:.05,bevelThickness:.03,bevelSize:.03,bevelSegments:3}),lume,0,0,.01)
 }
}

export function diverDial(root:T.Object3D,spec:DiverDial){
 const {face,hands=HANDS}=spec,radius=face?.radius??DIAL
 const p=groupAt(root,0,0,HEIGHT.dial),{x:[x0,x1],y:[y0,y1],lip}=face?.window??WINDOW,lume=MAT.lumeGreen,frame=MAT.steelHand
 const plate=new T.Shape();plate.absarc(0,0,radius,0,tau)
 const cut=new T.Path();cut.moveTo(x0-lip,y0-lip);cut.lineTo(x0-lip,y1+lip);cut.lineTo(x1+lip,y1+lip);cut.lineTo(x1+lip,y0-lip);cut.closePath();plate.holes.push(cut)
 const g=new T.ShapeGeometry(plate,128),{position:q,uv}=g.attributes
 for(let i=0;i<q.count;i++)uv.setXY(i,.5+q.getX(i)/(2*radius),.5+q.getY(i)/(2*radius))
 put(p,g,face?face.material():dialFace(spec)).receiveShadow=true
 calendar(p,spec);chapter(p,spec.ground,face?.track??TRACK)
 ;(face?.markers??plots)(p)

 // Both hands have a pointed foot behind the pinion and a raised rim around the lume.
 for(const [name,z] of [['hour',.5],['minute',.95]] as const){
  const {angle,outline,lume:fill}=hands[name]
  const h=handAt(p,name,z,angle*pi/180),s=new T.Shape(mirror(outline).map(([x,y])=>new T.Vector2(x,y)))
  s.holes.push(new T.Path(mirror(fill).map(([x,y])=>new T.Vector2(x,y))))
  put(h,new T.ExtrudeGeometry(s,{depth:.12,bevelThickness:.05,bevelSize:.05,bevelOffset:-.05,bevelSegments:3}),frame,0,0,.05)
  slab(h,mirror(fill.map(([x,y]):Pair=>[max(0,x),y])),lume,.04,.07,.02)
 }
 const {angle,length,half,counter,radius:weight,lume:bead}=hands.seconds
 const seconds=handAt(p,'seconds',1.45,angle*pi/180),black=rubber
 slab(seconds,mirror([[half*1.35,.4],[half*.6,length]]),spec.seconds,0,.07,.02)
 slab(seconds,mirror([[.07,.8-counter],[.09,-.4]]),black,0,.07,.02)
 coin(seconds,black,weight,0,.12,0,-counter)
 coin(seconds,lume,bead,.12,.05,0,-counter)
 coin(seconds,black,.82,-.02,.22)
 coin(p,MAT.steelHand,.24,1.62,.14)
 coin(p,frame,.6,.05,1.35)

 // A flat mineral crystal with a polished chamfer.
 const top=HEIGHT.crystal-HEIGHT.dial
 put(p,polar([[15.56,2.9],[15.56,top-.38],[15.22,top-.02],[15.1,top],[0,top]]),MAT.crystal).renderOrder=1
}

/* ---------- Lettering ---------- */

/** Seiko's wordmark, 5.8 mm wide, centred 5.83 mm above the pinion. Drawn in the pixels of the photo it was measured on. */
export function seikoMark(c:CanvasRenderingContext2D,x=0,y=-5.83,width=5.8){
 const k=width/1320
 c.save();c.translate(x,y);c.scale(k,k);c.translate(-750,-184)
 const bar=(x0:number,y0:number,x1:number,y1:number)=>c.fillRect(x0,y0,x1-x0,y1-y0)
 const line=(path:string,w:number)=>{c.lineWidth=w;c.lineCap='butt';c.stroke(new Path2D(path))}
 line('M326 132C296 50 112 48 113 128C114 198 332 170 332 242C332 312 140 312 112 232',42)
 bar(316,58,348,152);bar(92,212,124,308)
 bar(376,58,654,94);bar(376,272,654,308);bar(406,58,456,308);bar(456,172,560,200);bar(548,138,574,232);bar(616,58,654,152);bar(618,214,654,308)
 bar(688,58,808,94);bar(688,272,808,308);bar(722,58,776,308)
 bar(834,58,960,94);bar(834,272,960,308);bar(866,58,918,308)
 bar(1012,58,1136,94);bar(1008,272,1136,308)
 line('M1080 80L910 208',40);line('M975 160L1082 290',52)
 c.lineWidth=46;c.beginPath();c.ellipse(1266,184,120,112,0,0,tau);c.stroke()
 c.restore()
}
/** The S-shaped 5 of the Seiko 5 Sports, in mm from the pinion with Y up. */
export const FIVE:Pair[]=[[-1.54,4],[-.15,4],[-1,3.6],[-1.08,3.45],[-.98,3.32],[.74,4],[1.48,4.02],[1.8,3.17],[0,2.47],[-.46,2.7],[1.05,3.28],[1.17,3.42],[1.06,3.56],[-.94,2.81],[-1.8,3.15]]
/** AUTOMATIC, as printed under the wordmark. */
export function automatic(c:CanvasRenderingContext2D,y=-4.56){
 const at=(px:number)=>px/228-3.29
 spaced(c,([['A',50,206],['U',215,356],['T',365,516],['O',524,696],['M',712,882],['A',900,1056],['T',1046,1202],['I',1228,1265],['C',1290,1458]] as const).map(([l,a,b])=>[l,at(a),at(b)]),y,.68,.135)
}
/** DIVER'S 200m in wide square letters. */
export function divers200(c:CanvasRenderingContext2D,y=5.95){
 c.save();c.translate(-5.27,y);c.scale(1/143,1/143);c.translate(0,-100)
 c.lineWidth=25;c.lineJoin='round';c.lineCap='butt'
 const S=(x:number,w:number)=>`M${x+w-13} 78Q${x+w-14} 60 ${x+w-34} 60H${x+32}Q${x+13} 60 ${x+13} 78T${x+32} 97H${x+w-32}Q${x+w-13} 99 ${x+w-13} 119T${x+w-32} 140H${x+32}Q${x+13} 140 ${x+13} 120`
 const zero=(x:number,w:number)=>`M${x+45} 60H${x+w-45}Q${x+w-14} 60 ${x+w-14} 88V112Q${x+w-14} 140 ${x+w-45} 140H${x+45}Q${x+14} 140 ${x+14} 112V88Q${x+14} 60 ${x+45} 60Z`
 for(const d of ['M52 60H115Q151 60 151 88V112Q151 140 115 140H52Z','M211 48V152','M262 48L312 140H322L374 48','M520 60H426V140H520M426 100H514',
  'M566 152V60H632Q658 60 658 80T632 101H566M622 101Q656 101 656 122V152',S(755,120),
  'M941 78Q941 60 965 60H1000Q1022 60 1022 78Q1022 92 996 98L962 106Q941 112 941 140H1036',zero(1065,125),zero(1208,127),
  'M1373 152V88M1373 104Q1373 94 1388 94H1402Q1417 94 1417 108V152M1417 108Q1417 94 1432 94H1446Q1462 94 1462 108V152'])c.stroke(new Path2D(d))
 c.beginPath();c.moveTo(697,48);c.lineTo(722,48);c.lineTo(720,78);c.lineTo(700,95);c.lineTo(706,72);c.lineTo(697,72);c.fill()
 c.restore()
}
/** The dial code beside 6 o'clock, as letters with their distance from the middle. */
export function dialCode(c:CanvasRenderingContext2D,letters:[string,number][],r=12.93){
 c.font='500 .5px Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='middle'
 for(const [letter,x] of letters){
  const a=atan2(x,sqrt(r*r-x*x))
  c.save();c.rotate(-a);c.fillText(letter,0,r);c.restore()
 }
}
