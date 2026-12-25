import * as T from 'three'
import {engraving} from '../clasp.ts'
import {SAYS,buildScreen,isPm} from '../digital.ts'
import {facing,grid,groupAt,polar,put,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {squareType} from '../square-type.ts'
import type {Letter} from '../square-type.ts'
import {blackResin,buildStrap,slotShape} from '../strap.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

// Casio CA-53W-1 (Module 3208 / 437): matte black resin calculator watch with twin glossy upper/lower bezels,
// 8-digit LCD, 4×4 raised pebble-textured rubber keypad, right-side MODE/C and recessed ADJ steel pushers,
// horizontally brushed steel screw-down back, and vented ribbed black resin strap with signed resin pin buckle.

const {sin,cos,PI:pi,abs,min,max,hypot,ceil}=Math
const {clamp,smoothstep}=T.MathUtils

const lcdWall=sharedStd({color:0x1b1e21,roughness:.62,envMapIntensity:.28})
const glossyBlack=sharedStd({color:0x08090b,roughness:.24,metalness:0,envMapIntensity:.42})
const lcdBack=sharedStd({color:0x979d90,roughness:.62,envMapIntensity:.44})

let keyRubberMat:T.MeshStandardMaterial|undefined
/** Tactile fine pebble-grained matte charcoal rubber for the 16 molded calculator keys. */
function keyRubber(){
 if(keyRubberMat)return keyRubberMat
 const size=256
 const grain=canvasTex(size,size,c=>{
  const img=c.createImageData(size,size)
  let seed=541
  for(let i=0;i<size*size;i++){
   const v=75+(seed=seed*16807%2147483647)/2147483647*165
   img.data.set([v,v,v,255],i*4)
  }
  c.putImageData(img,0,0)
 })
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.colorSpace=T.NoColorSpace
 // Seeded subtle tonal speckle matching the visible rubber grit on CA-53W-1_02.jpg
 const speckle=canvasTex(size,size,c=>{
  const img=c.createImageData(size,size)
  let seed=827
  for(let i=0;i<size*size;i++){
   const r=(seed=seed*16807%2147483647)/2147483647
   const v=Math.round(38+r*24)
   img.data.set([v,v,v+2,255],i*4)
  }
  c.putImageData(img,0,0)
 })
 speckle.wrapS=speckle.wrapT=T.RepeatWrapping
 return keyRubberMat=sharedStd({color:0xffffff,map:speckle,bumpMap:grain,bumpScale:.75,roughness:.80,metalness:0,envMapIntensity:.32})
}

/** Case resin mesh with uniform grain UVs (`tile` mm per repeat). */
function mold(parent:T.Object3D,g:T.BufferGeometry,mat:T.Material=blackResin(),tile=8){
 const {position:p}=g.attributes,uv=new Float32Array(p.count*2)
 for(let i=0;i<p.count;i++)uv.set([(p.getX(i)+p.getZ(i)*.7)/tile,(p.getY(i)+p.getZ(i)*.7)/tile],i*2)
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
 return put(parent,g,mat)
}

/* ---------- Outlines & welded lofts ---------- */

/** Rounded rectangle (optionally with different top/bottom corner radii) sampled uniformly CW from top-center. */
function roundRectLoop(x0:number,x1:number,y0:number,y1:number,rTop:number,rBot=rTop,arcSegs=10):Pair[]{
 const pts:Pair[]=[],cx=(x0+x1)/2
 const seg=(a:Pair,b:Pair,n:number)=>{for(let i=0;i<n;i++){const t=i/n;pts.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}
 const arc=(ox:number,oy:number,r:number,a0:number,a1:number)=>{for(let i=0;i<arcSegs;i++){const a=a0+(a1-a0)*i/arcSegs;pts.push([ox+r*cos(a),oy+r*sin(a)])}}
 seg([cx,y1],[x1-rTop,y1],6)
 arc(x1-rTop,y1-rTop,rTop,pi/2,0)
 seg([x1,y1-rTop],[x1,y0+rBot],8)
 arc(x1-rBot,y0+rBot,rBot,0,-pi/2)
 seg([x1-rBot,y0],[x0+rBot,y0],12)
 arc(x0+rBot,y0+rBot,rBot,-pi/2,-pi)
 seg([x0,y0+rBot],[x0,y1-rTop],8)
 arc(x0+rTop,y1-rTop,rTop,pi,pi/2)
 seg([x0+rTop,y1],[cx,y1],6)
 return pts
}
const shapeOf=(points:Pair[])=>new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))

/** Closed loft across matching-length rings, with welded seam normals at u=0 / u=1. */
function weldedLoft(rings:Point[][],flipU=true){
 const n=rings[0].length,m=rings.length-1
 const g=grid(n,m,(u,v)=>{
  const j=Math.round(v*m),i=flipU?Math.round((1-u)*n)%n:Math.round(u*n)%n
  return rings[j][i]
 })
 const {normal}=g.attributes,a=new T.Vector3(),b=new T.Vector3()
 for(let j=0;j<=m;j++){
  const i=j*(n+1)
  a.fromBufferAttribute(normal,i).add(b.fromBufferAttribute(normal,i+n)).normalize()
  normal.setXYZ(i,a.x,a.y,a.z);normal.setXYZ(i+n,a.x,a.y,a.z)
 }
 return g
}

/** Flat faces with per-face normals turned toward `out`. */
function flat(parent:T.Object3D,faces:Point[][],out:Point,mat:T.Material=blackResin()){
 const p:number[]=[],n:number[]=[],a=new T.Vector3(),b=new T.Vector3(),o=new T.Vector3(...out),fn=new T.Vector3()
 for(const f of faces){
  a.set(...f[1]).sub(b.set(...f[0]));b.set(...f[2]).sub(new T.Vector3(...f[0]))
  fn.copy(a).cross(b).normalize()
  const flip=fn.dot(o)<0
  if(flip)fn.negate()
  for(let i=2;i<f.length;i++)for(const q of flip?[f[0],f[i],f[i-1]]:[f[0],f[i-1],f[i]]){p.push(...q);n.push(fn.x,fn.y,fn.z)}
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
 return mold(parent,g,mat)
}

/* ---------- Heights & window frames ---------- */

// Heights above the wrist (Z = 0 is the brushed stainless steel caseback plateau).
const TOP=8.2,RIM=7.85,UPPER_FACE=7.65,LCD_Z=7.05,KEY_FACE=7.55,KEY_TOP=8.12,DECK=6.95,BACK_FLANGE=0.92,UNDER=1.68

// Upper glossy display opening & lower glossy calculator keypad opening (exact corner radii measured on CA-53W-1_02 & front).
const UP={x0:-13.95,x1:13.95,y0:2.75,y1:16.45,rt:3.05,rb:1.35}
const LO={x0:-13.95,x1:13.95,y0:-16.65,y1:1.72,rt:1.35,rb:3.05}
// LCD rectangular opening inside upper bezel (measured directly on casio-ca-53w.png: x = -10.75..+10.58, y = +3.84..+12.22).
const LCD_BOX={x0:-10.75,x1:10.58,y0:3.84,y1:12.22,r:.62}

/* ---------- Upper faceplate & LCD ---------- */

const WHITE='#eceeef',BLUE='#1ea0e2',GOLD='#dba440',RED='#cc4535',TAN='#b5a78e',SLATE='#3d4b59'

// Measured letter edges on CA-53W-1_02.jpg & casio-ca-53w.png relative to face center (cx = 980, S = 26.63 px/mm).
const UX=.18
const ushift=(ls:Letter[]):Letter[]=>ls.map(([ch,a,b])=>[ch,a+UX,b+UX])
const CASIO_L:Letter[]=ushift([['C',-11.52,-10.22],['A',-10.16,-8.86],['S',-8.82,-7.63],['I',-7.42,-7.15],['O',-6.91,-5.65]])
const WATER_L:Letter[]=ushift([
 ['W',-4.21,-3.24],['A',-3.14,-2.50],['T',-2.44,-1.87],['E',-1.76,-1.29],['R',-1.08,-.51],
 ['R',.03,.60],['E',.81,1.30],['S',1.49,2.02],['I',2.23,2.37],['S',2.58,3.11],['T',3.28,3.85]
])
const ALARM_L:Letter[]=ushift([
 ['A',-4.21,-3.57],['L',-3.43,-2.96],['A',-2.89,-2.24],['R',-2.11,-1.54],['M',-1.39,-.61],
 ['C',-.16,.42],['H',.62,1.20],['R',1.38,1.94],['O',2.10,2.72],['N',2.89,3.54],['O',3.69,4.31]
])
const WR_L:Letter[]=ushift([['W',6.53,8.48],['R',8.56,10.21]])

const UP_SHEET:Pair=[29.6,14.8]
const UP_CY=(UP.y0+UP.y1)/2
let upperFaceMat:T.MeshStandardMaterial|undefined
function upperFace(){
 return upperFaceMat??=sharedStd({roughness:.92,envMapIntensity:0,map:canvasTex(2368,1184,c=>{
  c.fillStyle='#040506';c.fillRect(0,0,2368,1184)
  c.translate(1184,592);c.scale(80,80)
  const wy=(y:number)=>-(y-UP_CY)
  // Subtle molded glossy inner-perimeter groove line
  c.strokeStyle='#2a2f36';c.lineWidth=.14
  c.beginPath()
  for(const [x,y] of roundRectLoop(UP.x0+.14,UP.x1-.14,UP.y0+.14,UP.y1-.14,UP.rt-.12,UP.rb-.12))c.lineTo(x,wy(y))
  c.closePath();c.stroke()

  // Upper print row: CASIO, WATER RESIST / ALARM CHRONO, WR badge
  c.save();c.translate(0,UP_CY)
  c.strokeStyle=WHITE
  squareType(c,CASIO_L,[15.30,14.22],[.26,.20])
  c.strokeStyle=BLUE
  squareType(c,WATER_L,[15.60,14.86],[.17,.14])
  squareType(c,ALARM_L,[14.51,13.79],[.17,.14])

  // Gold WR badge (chamfered lower corners)
  const bx0=5.56+UX,bx1=11.16+UX,by0=-15.70,by1=-13.77,ch=.58,cr=.28
  c.strokeStyle=GOLD;c.lineWidth=.18;c.lineJoin='round'
  c.beginPath()
  c.moveTo(bx0+cr,by0);c.lineTo(bx1-cr,by0);c.quadraticCurveTo(bx1,by0,bx1,by0+cr)
  c.lineTo(bx1,by1-ch);c.lineTo(bx1-ch,by1);c.lineTo(bx0+ch,by1);c.lineTo(bx0,by1-ch)
  c.lineTo(bx0,by0+cr);c.quadraticCurveTo(bx0,by0,bx0+cr,by0);c.closePath();c.stroke()
  squareType(c,WR_L,[15.24,14.23],[.30,.22],.18)
  c.restore()

  // Right vertical label: ADJ □ ■ MODE/C (rotated 90° CCW, reading bottom-to-top along x = 12.14)
  const rx=12.14
  c.save()
  c.translate(rx,wy(8.15))
  c.rotate(-pi/2)
  const ry=(y:number)=>y-8.15
  c.strokeStyle=WHITE;c.fillStyle=WHITE
  const adj:Letter[]=[['A',ry(3.91),ry(4.51)],['D',ry(4.65),ry(5.19)],['J',ry(5.33),ry(5.77)]]
  const modec:Letter[]=[
   ['M',ry(8.44),ry(9.14)],['O',ry(9.30),ry(9.86)],['D',ry(10.02),ry(10.55)],
   ['E',ry(10.69),ry(11.15)],['/',ry(11.27),ry(11.73)],['C',ry(11.87),ry(12.41)]
  ]
  squareType(c,adj,[.37,-.37],[.13,.11])
  squareType(c,modec,[.37,-.37],[.13,.11])
  // Hollow square □ and solid square ■
  c.lineWidth=.14
  c.strokeRect(ry(6.14),-.31,.68,.62)
  c.fillRect(ry(7.30),-.34,.70,.68)
  c.restore()
 })})
}

/* ---------- Keypad faceplate print & vector glyphs ---------- */

// Keypad 4x4 layout: exact column/row centers measured on casio-ca-53w.png & CA-53W-1_02.jpg
const KEY_COLS=[-9.52,-3.21,3.07,9.38]
const KEY_ROWS=[-1.62,-5.36,-9.13,-12.94]
const KEY_W=3.44,KEY_H=1.74,KEY_R=.82
const LEG_COLS=[-12.42,-6.16,0.13,6.38]
const DIV_YS=[-3.58,-7.32,-11.10,-14.89]

/** Crisp custom vector keypad digits & operators (wide squarish 1980s Casio calculator face). */
function drawKeyGlyph(c:CanvasRenderingContext2D,ch:string,cx:number,cy:number){
 const w=1.24,h=.98,r=.23,hw=w/2,hh=h/2
 c.save();c.translate(cx,cy);c.lineJoin='round';c.lineWidth=.20
 if('0123456789'.includes(ch)){
  c.strokeStyle=WHITE;c.lineCap='butt';c.beginPath()
  switch(ch){
   case '0':
    c.roundRect(-hw,-hh,w,h,r);break
   case '1':
    c.lineCap='square'
    c.moveTo(-.26,-hh+.16);c.lineTo(.10,-hh);c.lineTo(.10,hh);break
   case '2':
    c.moveTo(-hw,-hh+.22);c.quadraticCurveTo(-hw,-hh,-hw+r,-hh);c.lineTo(hw-r,-hh);c.quadraticCurveTo(hw,-hh,hw,-hh+r)
    c.lineTo(hw,-.05);c.quadraticCurveTo(hw,.10,hw-.28,.12);c.lineTo(-hw+.28,.20);c.quadraticCurveTo(-hw,.24,-hw,hh)
    c.lineTo(hw+.06,hh);break
   case '3':
    c.moveTo(-hw,-hh+.20);c.quadraticCurveTo(-hw,-hh,-hw+r,-hh);c.lineTo(hw-r,-hh);c.quadraticCurveTo(hw,-hh,hw,-hh+r)
    c.lineTo(hw,-.14);c.quadraticCurveTo(hw,0,hw-r,0);c.lineTo(-.16,0)
    c.moveTo(hw-r,0);c.quadraticCurveTo(hw,0,hw,.15);c.lineTo(hw,hh-r);c.quadraticCurveTo(hw,hh,hw-r,hh)
    c.lineTo(-hw+r,hh);c.quadraticCurveTo(-hw,hh,-hw,hh-.20);break
   case '4':
    c.lineCap='square'
    c.moveTo(.32,hh);c.lineTo(.32,-hh);c.lineTo(-hw,.18);c.lineTo(hw,.18);break
   case '5':
    c.moveTo(hw+.04,-hh);c.lineTo(-hw,-hh);c.lineTo(-hw,-.08);c.lineTo(hw-r,-.08);c.quadraticCurveTo(hw,-.08,hw,.12)
    c.lineTo(hw,hh-r);c.quadraticCurveTo(hw,hh,hw-r,hh);c.lineTo(-hw+r,hh);c.quadraticCurveTo(-hw,hh,-hw,hh-.18);break
   case '6':
    c.moveTo(hw,-hh+.18);c.quadraticCurveTo(hw,-hh,hw-r,-hh);c.lineTo(-hw+r,-hh);c.quadraticCurveTo(-hw,-hh,-hw,-hh+r)
    c.lineTo(-hw,hh-r);c.quadraticCurveTo(-hw,hh,-hw+r,hh);c.lineTo(hw-r,hh);c.quadraticCurveTo(hw,hh,hw,hh-r)
    c.lineTo(hw,.08);c.quadraticCurveTo(hw,-.06,hw-r,-.06);c.lineTo(-hw,-.06);break
   case '7':
    c.lineCap='square'
    c.moveTo(-hw,-hh);c.lineTo(hw,-hh);c.lineTo(-.22,hh);break
   case '8':
    c.roundRect(-hw,-hh,w,hh+.01,r*.9)
    c.roundRect(-hw,-.01,w,hh+.01,r*.9);break
   case '9':
    c.moveTo(-hw,hh-.18);c.quadraticCurveTo(-hw,hh,-hw+r,hh);c.lineTo(hw-r,hh);c.quadraticCurveTo(hw,hh,hw,hh-r)
    c.lineTo(hw,-hh+r);c.quadraticCurveTo(hw,-hh,hw-r,-hh);c.lineTo(-hw+r,-hh);c.quadraticCurveTo(-hw,-hh,-hw,-hh+r)
    c.lineTo(-hw,-.08);c.quadraticCurveTo(-hw,.06,-hw+r,.06);c.lineTo(hw,.06);break
  }
  c.stroke()
 }else if(ch==='PM'){
  // Square decimal point above compact white PM
  c.fillStyle=WHITE
  c.fillRect(-.24,-.72,.48,.48)
  c.strokeStyle=WHITE
  c.save();c.translate(0,.42)
  squareType(c,[['P',-.66,-.04],['M',.08,.74]],[.32,-.32],[.14,.11])
  c.restore()
 }else{
  // Red-orange arithmetic operators: ÷ × - = +
  c.strokeStyle=RED;c.fillStyle=RED;c.lineWidth=.22;c.lineCap='butt';c.beginPath()
  if(ch==='/'){ // ÷
   c.moveTo(-.60,0);c.lineTo(.60,0);c.stroke()
   c.beginPath();c.arc(0,-.40,.155,0,tau);c.arc(0,.40,.155,0,tau);c.fill()
  }else if(ch==='*'){ // ×
   const d=.40;c.moveTo(-d,-d);c.lineTo(d,d);c.moveTo(-d,d);c.lineTo(d,-d);c.stroke()
  }else if(ch==='-'){
   c.moveTo(-.60,0);c.lineTo(.60,0);c.stroke()
  }else if(ch==='='){
   c.moveTo(-.60,-.23);c.lineTo(.60,-.23);c.moveTo(-.60,.23);c.lineTo(.60,.23);c.stroke()
  }else if(ch==='+'){
   c.moveTo(-.60,0);c.lineTo(.60,0);c.moveTo(0,-.56);c.lineTo(0,.56);c.stroke()
  }
 }
 c.restore()
}

/** Small filled triangle pointing down (`dir = 1`) or up (`dir = -1`) in canvas Y-down space. */
function tri(c:CanvasRenderingContext2D,cx:number,cy:number,dir:1|-1){
 const hw=.37,hh=.33
 c.fillStyle=TAN;c.beginPath()
 c.moveTo(cx-hw,cy-dir*hh);c.lineTo(cx+hw,cy-dir*hh);c.lineTo(cx,cy+dir*hh);c.closePath();c.fill()
}

const LO_SHEET:Pair=[29.6,19.6]
const LO_CY=(LO.y0+LO.y1)/2
let lowerFaceMat:T.MeshStandardMaterial|undefined
function lowerFace(){
 return lowerFaceMat??=sharedStd({roughness:.36,metalness:0,envMapIntensity:.24,map:canvasTex(2368,1568,c=>{
  c.fillStyle='#050607';c.fillRect(0,0,2368,1568)
  c.translate(1184,784);c.scale(80,80)
  const wy=(y:number)=>-(y-LO_CY)
  // Subtle molded glossy inner-perimeter groove line
  c.strokeStyle='#2a2f36';c.lineWidth=.14
  c.beginPath()
  for(const [x,y] of roundRectLoop(LO.x0+.14,LO.x1-.14,LO.y0+.14,LO.y1-.14,LO.rt-.12,LO.rb-.12))c.lineTo(x,wy(y))
  c.closePath();c.stroke()

  // Top slate-grey horizontal bar above Row 1
  c.fillStyle=SLATE
  c.beginPath();c.roundRect(-13.45,wy(.56),26.50,.56,.18);c.fill()

  // Dark recessed key wells around each of the 16 pill keys (subtle molded surround rim)
  for(let r=0;r<4;r++)for(let col=0;col<4;col++){
   const kx=KEY_COLS[col],ky=KEY_ROWS[r]
   c.fillStyle='#020203';c.strokeStyle='#24282e';c.lineWidth=.09
   c.beginPath();c.roundRect(kx-KEY_W/2-.18,wy(ky)-KEY_H/2-.18,KEY_W+.36,KEY_H+.36,KEY_R+.18)
   c.fill();c.stroke()
  }

  // All 16 primary legends immediately left of each rubber key
  const gridChars=[
   ['7','8','9','/'],
   ['4','5','6','*'],
   ['1','2','3','-'],
   ['0','PM','=','+']
  ]
  for(let r=0;r<4;r++)for(let col=0;col<4;col++)drawKeyGlyph(c,gridChars[r][col],LEG_COLS[col],wy(KEY_ROWS[r]))

  // Horizontal white divider rules broken around the 5 tan secondary mode labels
  c.strokeStyle=WHITE;c.lineWidth=.15;c.lineCap='butt'
  const rule=(y:number,segs:[number,number][])=>{
   c.beginPath()
   for(const [a,b] of segs){c.moveTo(a,wy(y));c.lineTo(b,wy(y))}
   c.stroke()
  }
  rule(DIV_YS[0],[[-13.55,-10.16],[-2.32,1.62],[10.15,12.78]])
  rule(DIV_YS[1],[[-13.55,2.65],[10.15,12.78]])
  rule(DIV_YS[2],[[-13.55,-10.16],[-3.14,2.32],[10.15,12.78]])
  rule(DIV_YS[3],[[-13.10,12.20]])

  // Secondary tan/khaki mode labels & triangles (exact text & directions from CA-53W-1_02.jpg)
  const label=(text:string,x0:number,x1:number,y:number)=>{
   c.fillStyle=TAN
   c.font='600 0.80px "Arial Narrow",Arial,sans-serif'
   c.textAlign='left';c.textBaseline='middle'
   const w=c.measureText(text).width,target=x1-x0
   c.save();c.translate(x0,wy(y));c.scale(target/w,1);c.fillText(text,0,.02);c.restore()
  }
  // Row 1/2: ▼ ALM ON·OFF   |   DATE/ST·Hour ▲
  tri(c,-9.32,wy(DIV_YS[0]),1)
  label('ALM ON·OFF',-8.68,-2.72,DIV_YS[0])
  label('DATE/ST·Hour',2.12,8.78,DIV_YS[0])
  tri(c,9.42,wy(DIV_YS[0]),-1)
  // Row 2/3: SIG ON·OFF ▲
  label('SIG ON·OFF',3.22,8.78,DIV_YS[1])
  tri(c,9.42,wy(DIV_YS[1]),-1)
  // Row 3/4: ▼ LAP·RESET   |   START·STOP ▼
  tri(c,-9.36,wy(DIV_YS[2]),1)
  label('LAP·RESET',-8.72,-3.56,DIV_YS[2])
  label('START·STOP',2.82,8.78,DIV_YS[2])
  tri(c,9.40,wy(DIV_YS[2]),1)
 })})
}

/* ---------- Build Face, LCD & 16 3D Rubber Keys ---------- */

function buildFace(root:T.Object3D){
 // 1. Upper faceplate seated cleanly inside the collar (tiny 0.04 mm tuck under steep wall, zero coplanar flicker)
 const upPlate=shapeOf(roundRectLoop(UP.x0-.04,UP.x1+.04,UP.y0-.04,UP.y1+.04,UP.rt+.03,UP.rb+.03))
 const lcdHolePts=roundRectLoop(LCD_BOX.x0,LCD_BOX.x1,LCD_BOX.y0,LCD_BOX.y1,LCD_BOX.r,LCD_BOX.r,8)
 upPlate.holes.push(new T.Path(lcdHolePts.map(([x,y])=>new T.Vector2(x,y))))
 const upGeo=new T.ShapeGeometry(upPlate,16),{uv:uUv,position:uPos}=upGeo.attributes
 for(let i=0;i<uUv.count;i++)uUv.setXY(i,uPos.getX(i)/UP_SHEET[0]+.5,(uPos.getY(i)-UP_CY)/UP_SHEET[1]+.5)
 put(root,upGeo,upperFace(),0,0,UPPER_FACE)

 // Inner LCD bevel wall dropping from UPPER_FACE to LCD_Z (soft dark-grey matte inner bezel like CA-53W-1_02.jpg)
 const lcdInnerPts=roundRectLoop(LCD_BOX.x0+.18,LCD_BOX.x1-.18,LCD_BOX.y0+.18,LCD_BOX.y1-.18,LCD_BOX.r-.10,LCD_BOX.r-.10,8)
 put(root,weldedLoft([
  lcdHolePts.map(([x,y]):Point=>[x,y,UPPER_FACE+.01]),
  lcdInnerPts.map(([x,y]):Point=>[x,y,LCD_Z-.04])
 ],false),lcdWall)

 // LCD grey-green reflector panel
 put(root,new T.PlaneGeometry(LCD_BOX.x1-LCD_BOX.x0+.6,LCD_BOX.y1-LCD_BOX.y0+.6),lcdBack,(LCD_BOX.x0+LCD_BOX.x1)/2,(LCD_BOX.y0+LCD_BOX.y1)/2,LCD_Z)

 // Live digital screen segments (exact measured mm coordinates on casio-ca-53w.png & CA-53W-1_02.jpg)
 const slant=.055,big={width:1.98,height:3.56,stroke:.50,gap:.08,slant},lx=.16
 // Signal bars icon: solid leftmost trapezoid wedge + 4 slightly curved acoustic wave bars
 const sigAreas:Pair[][]=[
  [[-6.26+lx,10.42],[-5.78+lx,10.42],[-5.72+lx,10.77],[-5.78+lx,11.12],[-6.26+lx,11.12]],
  [[-5.62+lx,10.42],[-5.42+lx,10.42],[-5.36+lx,10.77],[-5.42+lx,11.12],[-5.62+lx,11.12],[-5.56+lx,10.77]],
  [[-5.24+lx,10.42],[-5.04+lx,10.42],[-4.98+lx,10.77],[-5.04+lx,11.12],[-5.24+lx,11.12],[-5.18+lx,10.77]],
  [[-4.86+lx,10.40],[-4.66+lx,10.40],[-4.60+lx,10.77],[-4.66+lx,11.14],[-4.86+lx,11.14],[-4.80+lx,10.77]],
  [[-4.48+lx,10.38],[-4.28+lx,10.38],[-4.22+lx,10.77],[-4.28+lx,11.16],[-4.48+lx,11.16],[-4.42+lx,10.77]]
 ]
 const bx=-3.33+lx
 const bellAreas:Pair[][]=[
  [[bx-.09,11.14],[bx+.09,11.14],[bx+.09,11.33],[bx-.09,11.33]],
  [[bx-.28,10.99],[bx+.28,10.99],[bx+.22,11.14],[bx-.22,11.14]],
  [[bx-.44,10.36],[bx-.30,10.36],[bx-.19,11.01],[bx-.31,11.01]],
  [[bx+.30,10.36],[bx+.44,10.36],[bx+.31,11.01],[bx+.19,11.01]],
  [[bx-.52,10.28],[bx+.52,10.28],[bx+.52,10.41],[bx-.52,10.41]],
  [[bx-.12,10.08],[bx+.12,10.08],[bx+.12,10.23],[bx-.12,10.23]]
 ]

 buildScreen(root,LCD_Z+.05,[
  {name:'hours',at:[-10.35+lx,4.71],...big,places:[2.55],text:SAYS.hours},
  {name:'minutes',at:[-2.62+lx,4.71],...big,places:[2.48],text:SAYS.minutes},
  {name:'seconds',at:[5.06+lx,4.71],...big,places:[2.48],text:SAYS.seconds},
  {name:'weekday',at:[5.98+lx,9.00],width:1.30,height:2.26,stroke:.33,gap:.07,slant,places:[1.88],text:SAYS.weekday}
 ],[
  {name:'colon',dots:[[-4.25+lx,7.28,.31],[-4.25+lx,5.68,.31]],on:()=>true},
  {name:'pm',pen:.18,lines:[
   [[-8.16+lx,8.94],[-8.16+lx,9.80],[-7.68+lx,9.80],[-7.52+lx,9.68],[-7.52+lx,9.45],[-7.68+lx,9.34],[-8.16+lx,9.34]],
   [[-7.22+lx,8.94],[-7.22+lx,9.80],[-6.84+lx,9.14],[-6.46+lx,9.80],[-6.46+lx,8.94]]
  ],on:isPm},
  {name:'signal',areas:sigAreas,on:()=>true},
  {name:'alarm',areas:bellAreas,on:()=>true}
 ])

 // Upper clear bevelled acrylic crystal over the LCD faceplate (reaches Z = TOP = 8.20 mm)
 const crystalRing=(d:number,z:number)=>roundRectLoop(UP.x0+d,UP.x1-d,UP.y0+d,UP.y1-d,UP.rt-d*.7,UP.rb-d*.7).map(([x,y]):Point=>[x,y,z])
 put(root,weldedLoft([crystalRing(.04,UPPER_FACE+.08),crystalRing(.04,TOP-.24),crystalRing(.14,TOP-.08),crystalRing(.34,TOP)]),MAT.crystal).renderOrder=1
 const topCap=roundRectLoop(UP.x0+.34,UP.x1-.34,UP.y0+.34,UP.y1-.34,UP.rt-.24,UP.rb-.24),cn=topCap.length
 put(root,grid(cn,1,(u,v)=>{const [x,y]=topCap[Math.round((1-u)*cn)%cn];return v?[0,UP_CY,TOP]:[x,y,TOP]}),MAT.crystal).renderOrder=1

 // 2. Lower calculator keypad faceplate seated cleanly inside the collar (zero coplanar flicker)
 const loPlate=shapeOf(roundRectLoop(LO.x0-.04,LO.x1+.04,LO.y0-.04,LO.y1+.04,LO.rt+.03,LO.rb+.03))
 const loGeo=new T.ShapeGeometry(loPlate,16),{uv:lUv,position:lPos}=loGeo.attributes
 for(let i=0;i<lUv.count;i++)lUv.setXY(i,lPos.getX(i)/LO_SHEET[0]+.5,(lPos.getY(i)-LO_CY)/LO_SHEET[1]+.5)
 put(root,loGeo,lowerFace(),0,0,KEY_FACE)

 // 3. All 16 sculpted 3D molded pebble-rubber pill keys protruding through the keypad faceplate
 const rubber=keyRubber()
 const pillRing=(w:number,h:number,r:number,z:number):Point[]=>roundRectLoop(-w/2,w/2,-h/2,h/2,r,r,6).map(([x,y]):Point=>[x,y,z])
 const keyRings=[
  pillRing(KEY_W+.08,KEY_H+.08,KEY_R+.04,KEY_FACE-.04),
  pillRing(KEY_W,KEY_H,KEY_R,KEY_FACE+.14),
  pillRing(KEY_W-.16,KEY_H-.16,KEY_R-.08,KEY_TOP-.22),
  pillRing(KEY_W-.34,KEY_H-.34,KEY_R-.17,KEY_TOP-.06),
  pillRing(KEY_W-.56,KEY_H-.56,KEY_R-.28,KEY_TOP)
 ]
 const keyTopLoop=roundRectLoop(-(KEY_W-.56)/2,(KEY_W-.56)/2,-(KEY_H-.56)/2,(KEY_H-.56)/2,KEY_R-.28,KEY_R-.28,6)
 const kn=keyTopLoop.length
 for(let r=0;r<4;r++)for(let col=0;col<4;col++){
  const kx=KEY_COLS[col],ky=KEY_ROWS[r]
  const skirt=weldedLoft(keyRings.map(ring=>ring.map(([x,y,z]):Point=>[kx+x,ky+y,z])))
  mold(root,skirt,rubber,3.5)
  const cap=grid(kn,1,(u,v)=>{
   const [x,y]=keyTopLoop[Math.round((1-u)*kn)%kn]
   return v?[kx,ky,KEY_TOP+.03]:[kx+x,ky+y,KEY_TOP]
  })
  mold(root,cap,rubber,3.5)
 }
}

/* ---------- Case, Side Pockets, Right Button Guard & Pushers ---------- */

const END=21.6,HOOD=17.6,STEP=19.4,BLOCK=17.4,STRAP=20.0
/** Half-width of the symmetric case body along Y (excluding the right-side button guard). */
const wide=(y:number)=>{
 const t=abs(y)
 const pts:Pair[]=[[0,17.20],[12.5,17.20],[13.5,16.95],[14.6,16.40],[17.5,14.55],[19.4,13.45],[21.6,12.10]]
 const i=max(1,pts.findIndex(([v])=>v>=t-1e-6)),[[a,p],[b,q]]=[pts[i-1],pts[i]]
 return p+(q-p)*(t-a)/(b-a)
}
/** Top deck height: level around the bezel deck, then stepped bevel down the lug hoods. */
const upper=(y:number)=>{
 const t=abs(y)
 if(t<=HOOD)return DECK
 if(t<=STEP)return DECK-.65*(t-HOOD)/(STEP-HOOD)
 return DECK-.65-1.55*(t-STEP)/(END-STEP)
}
/** Underside height: flat around the caseback flange, then drooping slightly for the lug ears. */
const lower=(y:number)=>{
 const t=abs(y)
 if(t<BLOCK)return UNDER
 if(t<19.4)return UNDER-.78*(t-BLOCK)/(19.4-BLOCK)
 return t<20.8?.90-.08*sin((t-19.4)/1.4*pi):.90+1.45*((t-20.8)/(END-20.8))**2
}
const yRows=(from:number,to:number,step=.45)=>{
 const n=ceil((to-from)/step),marks=[12.5,13.6,14.6,BLOCK,HOOD,STEP,20.8].flatMap(v=>[v,-v]).filter(v=>v>from&&v<to)
 return [...new Set([...Array.from({length:n+1},(_,i)=>from+(to-from)*i/n),...marks])].sort((a,b)=>a-b)
}
const sheet=(parent:T.Object3D,lines:Point[][],out:Point,mat:T.Material=blackResin())=>
 mold(parent,facing(grid(lines[0].length-1,lines.length-1,(u,v)=>lines[Math.round(v*(lines.length-1))][Math.round(u*(lines[0].length-1))]),out),mat)

function buildCase(root:T.Object3D){
 const all=yRows(-END,END)
 const flank=(y:number):Pair[]=>{
  const w=wide(y),lo=lower(y),hi=upper(y)
  return [[w-.95,lo],[w-.40,lo],[w-.12,lo+.14],[w,lo+.42],[w,(lo+hi)/2],[w,hi-.40],[w-.10,hi-.12],[w-.38,hi],[w-1.6,hi]]
 }
 for(const s of [-1,1]){
  sheet(root,all.map(y=>flank(y).map(([x,z]):Point=>[s*x,y,z])),[s,0,0])
  for(const e of [-1,1]){
   if(s>0){
    // Top sloping lug hood & solid underside ceiling over the strap notch
    const hood=yRows(HOOD-.4,END)
    sheet(root,hood.map(y=>Array.from({length:13},(_,i):Point=>[(i/6-1)*(wide(y)-.36),e*y,upper(y)])),[0,0,1])
    const under=(y:number)=>upper(y)-1.15
    sheet(root,yRows(BLOCK,END).map(y=>[-1,1].map((k):Point=>[k*(STRAP/2+.05),e*y,under(y)])),[0,0,-1])
    sheet(root,[-1,1].map(k=>[[k*(STRAP/2+.05),e*END,upper(END)],[k*(STRAP/2+.05),e*END,under(END)]] as Point[]),[0,e,0])
    sheet(root,[-1,1].map(k=>[[k*(STRAP/2+.05),e*BLOCK,UNDER-.15],[k*(STRAP/2+.05),e*BLOCK,DECK+.05]] as Point[]),[0,e,0])
   }
   // Solid watertight lug ears flanking the 20 mm strap notch (extending all the way up to upper(y)!)
   const ear=yRows(BLOCK,END)
   sheet(root,ear.map(y=>[lower(y),upper(y)].map((z):Point=>[s*STRAP/2,e*y,z])),[-s,0,0])
   sheet(root,ear.map(y=>[STRAP/2,wide(y)-.38].map((x):Point=>[s*x,e*y,lower(y)])),[0,0,-1])
   // Clean convex end-cap closing the outer lug tip completely (zero skin corner slivers!)
   const we=wide(END),lo=lower(END),hi=upper(END)
   flat(root,[([
    [STRAP/2,lo],[we-.40,lo],[we-.12,lo+.14],[we,lo+.42],[we,hi-.40],[we-.10,hi-.12],[we-.38,hi],[STRAP/2,hi]
   ] as Pair[]).map(([x,z]):Point=>[s*x,e*END,z])],[0,e,0])
   // Recessed lug spring-bar pinhole on the outer chamfered lug cheek
   const py=19.8,hole=groupAt(root,s*(wide(py)+.018),e*py,2.45)
   hole.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(s*(END-STEP),e*(wide(STEP)-wide(END)),0).normalize())
   put(hole,new T.CircleGeometry(.48,20),MAT.darkVoid)
   put(hole,new T.CircleGeometry(.22,16),MAT.steelSatin,0,0,.02)
  }
 }

 // Underside floor of the resin case around the caseback
 const underPts=yRows(-BLOCK,BLOCK,1.2)
 const underOutline:Pair[]=[
  ...underPts.map((y):Pair=>[wide(y)-.45,y]),
  ...[...underPts].reverse().map((y):Pair=>[-(wide(y)-.45),y])
 ]
 mold(root,new T.ShapeGeometry(shapeOf(underOutline)).rotateX(pi).translate(0,0,UNDER))

 // Main raised matte resin bezel deck surrounding BOTH upper and lower glossy frames
 const bezelOuter=(d:number,z:number):Point[]=>roundRectLoop(-15.55+d,15.55-d,-17.65+d,17.55-d,3.6-d*.6,3.6-d*.6,10).map(([x,y]):Point=>[x,y,z])
 mold(root,weldedLoft([
  bezelOuter(-.28,DECK-.10),
  bezelOuter(-.18,DECK+.15),
  bezelOuter(0,RIM-.22),
  bezelOuter(.10,RIM-.06),
  bezelOuter(.26,RIM)
 ]))
 // Flat matte resin top deck with the two window apertures cut cleanly out (exact match to collar outer perimeter!)
 const deckShape=shapeOf(roundRectLoop(-15.29,15.29,-17.39,17.29,3.44,3.44,10))
 const upCollar=(d:number,z:number):Point[]=>roundRectLoop(UP.x0-d,UP.x1+d,UP.y0-d,UP.y1+d,UP.rt+d*.75,UP.rb+d*.75).map(([x,y]):Point=>[x,y,z])
 const loCollar=(d:number,z:number):Point[]=>roundRectLoop(LO.x0-d,LO.x1+d,LO.y0-d,LO.y1+d,LO.rt+d*.75,LO.rb+d*.75).map(([x,y]):Point=>[x,y,z])
 deckShape.holes.push(
  new T.Path(upCollar(.24,RIM).map(([x,y])=>new T.Vector2(x,y))),
  new T.Path(loCollar(.24,RIM).map(([x,y])=>new T.Vector2(x,y)))
 )
 mold(root,new T.ShapeGeometry(deckShape,16).translate(0,0,RIM))

 // Glossy recessed bezel collars inside upper & lower openings (meeting deckShape at d=0.24 & plates at d=0, zero flicker!)
 put(root,weldedLoft([upCollar(.24,RIM),upCollar(.16,RIM-.06),upCollar(.05,UPPER_FACE+.09),upCollar(0,UPPER_FACE)],true),glossyBlack)
 put(root,weldedLoft([loCollar(.24,RIM),loCollar(.16,RIM-.06),loCollar(.05,KEY_FACE+.08),loCollar(0,KEY_FACE)],true),glossyBlack)

 // Molded stepped grip ribs on the side shoulders (framing the 3 recessed side pockets on left and upper pocket on right)
 const shoulderDeck=(s:1|-1,y0:number,y1:number)=>{
  const xIn=s*15.50,xOut=s*16.92,z0=DECK-.05,z1=DECK+.44
  const top:Point[]=[[xIn,y0,z1],[xOut,y0+.20,z1],[xOut,y1-.20,z1],[xIn,y1,z1]]
  const bot:Point[]=[[xIn,y0-.16,z0],[xOut+.12*s,y0+.06,z0],[xOut+.12*s,y1-.06,z0],[xIn,y1+.16,z0]]
  flat(root,[top],[0,0,1])
  for(let i=0;i<4;i++){
   const j=(i+1)%4,f=[bot[i],bot[j],top[j],top[i]]
   const mx=(top[i][0]+top[j][0])/2-s*15.2,my=(top[i][1]+top[j][1])/2-(y0+y1)/2
   flat(root,[f],[mx,my,.2])
  }
 }
 for(const [y0,y1] of [[10.2,12.7],[1.7,4.0],[-6.1,-3.9],[-12.7,-10.8]])shoulderDeck(-1,y0,y1)
 for(const [y0,y1] of [[10.2,12.7],[1.7,4.0]])shoulderDeck(1,y0,y1)

 // Right-side molded button guard pad (houses upper protruding MODE/C and lower recessed ADJ pushers)
 const gTop=0.30,gBot=-12.85
 const guardLayer=(xFar:number,yPad:number,z:number):Point[]=>[
  [16.2,gBot-yPad],[17.15,gBot-yPad],[xFar,gBot+.55-yPad*.5],[xFar,gTop-.55+yPad*.5],[17.15,gTop+yPad],[16.2,gTop+yPad]
 ].map(([x,y])=>[x,y,z])
 const gLayers=[
  guardLayer(17.45,-.35,UNDER+.20),
  guardLayer(17.75,-.08,UNDER+.55),
  guardLayer(17.75,0,DECK-.55),
  guardLayer(17.55,-.10,DECK-.05),
  guardLayer(17.05,-.38,DECK+.35)
 ]
 for(let j=1;j<gLayers.length;j++)for(let i=0;i<gLayers[j].length-1;i++){
  const f=[gLayers[j-1][i],gLayers[j-1][i+1],gLayers[j][i+1],gLayers[j][i]]
  const mx=(f[0][0]+f[1][0])/2-15.5,my=(f[0][1]+f[1][1])/2-(gTop+gBot)/2
  flat(root,[f],[mx,my,0])
 }
 flat(root,[gLayers.at(-1)!],[0,0,1])
 flat(root,[gLayers[0]],[0,0,-1])

 // Stainless steel side buttons (named 'buttons' so validate-watch excludes them from case width)
 const buttons=groupAt(root);buttons.name='buttons'
 // 1) Upper protruding MODE/C pusher (y = -2.50 mm, protrudes ~0.95 mm past guard pad)
 const modeBtn=groupAt(buttons,17.65,-2.50,4.60)
 modeBtn.rotation.y=pi/2
 put(modeBtn,polar([[0,1.02],[.82,1.02],[.93,.96],[.98,.84],[.98,.16],[.88,.12],[.88,0],[.96,0]],0,0,48),MAT.steel)
 put(modeBtn,new T.RingGeometry(.97,1.22,36),MAT.darkVoid,0,0,.11)
 // 2) Lower recessed ADJ pin pusher (y = -9.90 mm, sits flush inside dark recessed bore in guard pad)
 const adjBtn=groupAt(buttons,17.65,-9.90,4.60)
 adjBtn.rotation.y=pi/2
 put(adjBtn,polar([[0,.15],[.66,.15],[.74,.11],[.78,.04],[.78,-.15]],0,0,40),MAT.steel)
 put(adjBtn,new T.RingGeometry(.76,1.14,36),MAT.darkVoid,0,0,.11)
}

/* ---------- Brushed Steel Caseback ---------- */

let backTextMat:T.Material|undefined
/** Direct engraving over horizontally brushed steel — reads RIGHT-SIDE UP in `head back` (plate.rotation.z = pi). */
const backText=()=>backTextMat??=engraving(20,24,c=>{
 const line=(text:string,x:number,y:number,width:number,size:number,weight=500)=>{
  c.font=`${weight} ${size}px "Arial Narrow",Arial,sans-serif`
  c.save();c.translate(x,-y);c.scale(width/c.measureText(text).width,1);c.fillText(text,0,0);c.restore()
 }
 c.textAlign='center';c.textBaseline='middle'
 // Double-line outline CASIO logo (matching CA-53W-1_04.jpg)
 c.save();c.strokeStyle='#000'
 squareType(c,[['C',-3.4,-2.05],['A',-2.0,-.6],['S',-.5,.8],['I',1.02,1.22],['O',1.45,2.85]],[5.35,4.15],[.30,.24])
 c.globalCompositeOperation='destination-out'
 squareType(c,[['C',-3.32,-2.13],['A',-1.92,-.68],['S',-.42,.72],['I',1.08,1.16],['O',1.53,2.77]],[5.27,4.23],[.12,.10])
 c.restore()
 // [3208] boxed module number + CA-53W
 line('3208',-3.15,2.65,3.2,1.45)
 c.lineWidth=.11;c.strokeRect(-5.05,-3.48,3.8,1.66)
 line('CA-53W',2.15,2.65,5.6,1.45)
 line('STAINLESS STEEL BACK',0,.75,13.4,1.18)
 line('WATER RESISTANT',0,-.85,10.6,1.18)
 line('MADE IN CHINA',0,-2.35,7.2,.94)
 line('DH',0,-3.75,1.6,1.08)

 // Vertical edge button legend on the pusher side (+X in right-side-up head back, aligned beside MODE/C & ADJ)
 c.save()
 c.translate(8.45,-5.2)
 c.rotate(-pi/2)
 c.font='500 1.02px "Arial Narrow",Arial,sans-serif'
 c.textAlign='center';c.textBaseline='middle'
 c.fillText('MODE/C',-3.4,0)
 c.fillRect(-.85,-.36,.72,.72)
 c.lineWidth=.12;c.strokeRect(.40,-.36,.72,.72)
 c.fillText('ADJ',2.55,0)
 c.restore()
})

function buildBack(root:T.Object3D){
 const satin=metal('steel','satinAcross')
 const back=groupAt(root);back.rotation.y=pi
 const flange=(d:number):Pair[]=>[
  [10.2-d,16.5-d],[13.8-d,12.8-d],[13.8-d,-12.8+d],[10.2-d,-16.5+d],
  [-10.2+d,-16.5+d],[-13.8+d,-12.8+d],[-13.8+d,12.8-d],[-10.2+d,16.5-d]
 ]
 // Outer skirt tucked up into resin case underside
 const fl0=flange(0),fl1=flange(.18)
 put(back,weldedLoft([
  fl0.map(([x,y]):Point=>[x,y,-UNDER-.06]),
  fl0.map(([x,y]):Point=>[x,y,-BACK_FLANGE-.10]),
  fl1.map(([x,y]):Point=>[x,y,-BACK_FLANGE])
 ],false),satin)

 // Raised pressed central plateau (touches Z = 0 on the wrist!)
 const plat=(d:number,z:number):Point[]=>roundRectLoop(-11.4+d,11.4-d,-14.3+d,14.3-d,2.4-d*.3,2.4-d*.3,8).map(([x,y]):Point=>[x,y,z])
 const outerPlat=roundRectLoop(-11.4,11.4,-14.3,14.3,2.4,2.4,8)
 const flangeShape=shapeOf(fl1)
 flangeShape.holes.push(new T.Path(outerPlat.map(([x,y])=>new T.Vector2(x,y))))
 put(back,new T.ShapeGeometry(flangeShape,16),satin,0,0,-BACK_FLANGE)

 // Smooth rolled press transition from flange (-0.92) out to central plateau (0.0)
 put(back,weldedLoft([
  plat(0,-BACK_FLANGE),
  plat(.15,-BACK_FLANGE+.08),
  plat(.48,-.56),
  plat(.78,-.18),
  plat(1.02,-.03),
  plat(1.22,0)
 ],false),satin)
 put(back,new T.ShapeGeometry(shapeOf(roundRectLoop(-10.18,10.18,-13.08,13.08,2.03,2.03,8)),16),satin,0,0,0)

 // Direct engraving overlay on brushed steel plateau (rotated π so head back reads RIGHT-SIDE UP!)
 const plate=put(back,new T.PlaneGeometry(20,24),backText(),0,0,.012)
 plate.rotation.z=pi
 plate.castShadow=false

 // Four corner Phillips screws on the flat outer flange
 for(const x of [-10.7,10.7])for(const y of [-14.2,14.2]){
  const screw=groupAt(back,x,y,-BACK_FLANGE)
  put(screw,polar([[0,.24],[.82,.22],[.92,.14],[.92,0]],0,0,36),MAT.steel)
  for(const turn of [.35,.35+pi/2])put(screw,new T.PlaneGeometry(1.12,.22).rotateZ(turn+x*.2),MAT.darkVoid,0,0,.25)
 }
}

/* ---------- Vented Ribbed Resin Strap & Signed Resin Buckle ---------- */

/** Matte black resin pin buckle matching CA-53W-1_05.jpg & _06.jpg: broad flat outer bar + slim tapered arms. */
const buckleFrame=(inner:number)=>{
 const s=new T.Shape(),out=inner+1.25,far=10.2,near=5.2
 s.moveTo(inner,-5.6);s.lineTo(out-.25,-5.6);s.lineTo(out,-4.0);s.lineTo(out,far-.85);s.quadraticCurveTo(out,far,out-.85,far)
 s.lineTo(-out+.85,far);s.quadraticCurveTo(-out,far,-out,far-.85);s.lineTo(-out,-4.0);s.lineTo(-out+.25,-5.6);s.lineTo(-inner,-5.6)
 s.lineTo(-inner,near);s.lineTo(inner,near);s.closePath()
 return s
}
let buckleMarkMat:T.Material|undefined
/** Raised outlined CASIO logo molded on the outer bar of the resin pin buckle. */
const buckleMark=()=>buckleMarkMat??=engraving(13.2,2.5,c=>{
 c.strokeStyle='#000'
 squareType(c,[['C',-5.9,-3.4],['A',-3.2,-.7],['S',-.5,1.8],['I',2.15,2.65],['O',3.0,5.6]],[.95,-.95],.52)
 c.globalCompositeOperation='destination-out'
 squareType(c,[['C',-5.75,-3.55],['A',-3.02,-.88],['S',-.35,1.65],['I',2.3,2.5],['O',3.15,5.45]],[.80,-.80],.20)
},0x2d2d30)

// Strap widths measured on CA-53W-1_08.jpg (s in mm from spring bar at y = 19.8; case ends at s = 1.8 mm).
const STRAP_WIDTHS:Pair[]=[[2.1,12.3],[6,11.8],[10,11.4],[14,10.95],[18,10.6],[22,10.3],[26,10.0],[32,9.6],[38,9.3],[46,9.1],[90,9.1]]
// Three wide horizontal vent slots & transverse grooves near the case (s from spring bar)
const VENTS:[s:number,w:number,h:number][]=[[4.9,13.5,1.45],[13.2,11.7,1.40],[21.5,10.2,1.35]]
const HOLE_PITCH=7.15

function resinStrap(band:T.Object3D,a:number,b:number){
 const path=new BandPath(wristCurve(a,b,19.8,2.45,1.5)),{length}=path,thick=2.55
 const before=min(7,Math.floor((length+6.5-34)/HOLE_PITCH))
 const panelStart=max(27.5,length+6.5-before*HOLE_PITCH-4.2)

 const half=(s:number)=>{
  if(s<1.85)return 9.95
  const i=STRAP_WIDTHS.findIndex(([v])=>v>s)
  const [[p,u],[q,v]]=i<0?[STRAP_WIDTHS.at(-1)!,STRAP_WIDTHS.at(-1)!]:[STRAP_WIDTHS[max(0,i-1)],STRAP_WIDTHS[i]]
  let w=q===p?v:u+(v-u)*clamp((s-p)/(q-p),0,1)
  if(s>28&&s<length+36){
   const d=abs(((s-panelStart-3.5)%HOLE_PITCH+HOLE_PITCH)%HOLE_PITCH-HOLE_PITCH/2)
   if(d<1.0)w-=.24*(1-smoothstep(d,.35,1.0))
  }
  return w
 }

 const relief=(x:number,s:number,twelve:boolean)=>{
  let h=0
  for(const [at,w] of VENTS){
   const valley=1-smoothstep(abs(s-at),1.45,2.25)
   if(valley>0){
    const slotZone=1-smoothstep(abs(x),w/2+.4,w/2+1.2)
    h=min(h,-.42*valley-.38*valley*slotZone)
   }
  }
  const sep=1-smoothstep(abs(s-26.2),.35,.85)
  if(sep>0)h=min(h,-.36*sep)
  const chStart=twelve?max(29,length-34):panelStart
  if(s>chStart-1){
   const corner=1.1,side=abs(x)-4.5,end=chStart-s
   const inside=side>-corner&&end>-corner?hypot(side+corner,end+corner)-corner:max(side,end)
   if(inside<.4)h-=.30*(1-smoothstep(inside,-.25,.35))
  }
  return h
 }

 const hollow=(_x:number,s:number)=>{
  let u=0
  for(const [at] of VENTS)u=max(u,.25*(1-smoothstep(abs(s-at),1.2,2.1)))
  return u
 }

 buildStrap(band,{
  path,width:24.6,buckleWidth:18.2,thick,material:blackResin(),tail:36,
  resin:{
   relief,hollow,half,
   steps:[1.85,...VENTS.flatMap(([at])=>[at-2.2,at-1.4,at,at+1.4,at+2.2]),26.2,panelStart]
  },
  holes:{pitch:HOLE_PITCH,before,after:4,shape:()=>slotShape(3.2,2.1),both:true},
  keepers:[{at:12.5,length:10.0,thick:1.05,slot:[11.4,2.1]}],
  buckle:{
   metal:blackResin(),bow:()=>0,bar:4.6,depth:2.4,square:true,
   frame:{shape:buckleFrame,reach:6.6},
   mark:{material:buckleMark(),w:13.2,h:2.5}
  }
 })

 // Add the 3 dark oblong horizontal vent-slot cutouts on BOTH halves, with exact vertex `station` for swap animation
 for(const name of ['band-12','band-6'] as const){
  const side=band.getObjectByName(name)
  if(!side)continue
  const twelve=name==='band-12'
  for(const [at,w,h] of VENTS){
   if(at>path.length-8)continue
   const top=thick*.5+relief(0,at,twelve)+.035
   const p=path.above(at,top),q=path.above(at+.5,top)
   const g=slotShape(w,h)
   g.rotateX(Math.atan2(q.z-p.z,q.y-p.y))
   g.setAttribute('station',new T.Float32BufferAttribute(new Array(g.attributes.position.count).fill(at),1))
   put(side,g,MAT.darkVoid,0,p.y,p.z)
  }
 }
}

function ca53w(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildFace(root)
 buildBack(root)
 fitBand(root,a,b,resinStrap)
 return root
}

export const models:Models={
 'casio-ca-53w':ca53w
}
