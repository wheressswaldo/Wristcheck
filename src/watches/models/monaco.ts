import * as T from 'three'
import {calendarTex} from '../calendar.ts'
import {engraving} from '../clasp.ts'
import type {Piece} from '../clasp.ts'
import {along,capitals} from '../dial-print.ts'
import {chamfered,coin,facing,facets,flutes,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {buildStrap} from '../strap.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,abs,min,PI:pi}=Math
const {lerp,clamp,smoothstep}=T.MathUtils

// TAG Heuer Monaco Calibre 11 (CAW211P.FC6356).
// Case plan and dial measured on European Watch Company straight-on photo 51784-1.jpg (14.386 px/mm)
// and Watches of Switzerland official front photo 17381089_1.jpg (16.308 px/mm).
// Profile, crown, pushers, caseback, and single-fold Heuer-shield deployant measured on 51784-3..7 and 70614-3..7.

const HALF_W=19.50,HALF_Y=19.50,LUG_IN=11.00
const H_TOTAL=15.00,BEZEL_Z=12.10,SEAM_Z=10.60,DIAL_Z=10.65,BACK_BEVEL_Z=2.60
const DIAL_HALF=15.18,OPEN_HALF=15.68,SUB_X=7.95,SUB_SIZE=8.75,SUB_R=1.35
const BAR={y:20.62,z:4.50}

const steel=MAT.steel
const steelSatin=MAT.steelSatin
const steelAcross=metal('steel','satinAcross')
const steelFrosted=metal('steel','frosted')

/** Give an angled or downward-facing metal mesh explicit outward normals so reflections stay bright. */
function setOutward(g:T.BufferGeometry,dir?:Point){
 const n=g.attributes.normal,out=new Float32Array(n.count*3)
 for(let i=0;i<n.count;i++){
  if(dir){out[i*3]=dir[0];out[i*3+1]=dir[1];out[i*3+2]=dir[2]}
  else{out[i*3]=n.getX(i);out[i*3+1]=n.getY(i);out[i*3+2]=n.getZ(i)}
 }
 g.setAttribute('outward',new T.BufferAttribute(out,3))
 return g
}

/** Seeded PRNG (Park-Miller LCG). Never use Math.random. */
function prng(seed:number){
 let s=seed%2147483647
 if(s<=0)s+=2147483646
 return ()=>(s=s*16807%2147483647)/2147483647
}

/* ---------- Shared Vintage HEUER Shield Emblem ---------- */

/** Draw the 1969 vintage HEUER shield logo centered at (cx, cy) with outer size (w, h), flat top at -h/2, apex at +h/2. */
function drawHeuerShield(c:CanvasRenderingContext2D,cx:number,cy:number,w:number,h:number,color:string,strokeRatio=.040){
 const hw=w/2,hh=h/2
 const px=(u:number)=>cx+u*hw
 const py=(v:number)=>cy-hh+v*h
 const vBot=(u:number)=>0.875-0.375*abs(u)
 const lw=w*strokeRatio
 c.save()
 c.strokeStyle=color;c.fillStyle=color
 c.lineWidth=lw;c.lineJoin='miter';c.miterLimit=4;c.lineCap='butt'
 // Outer 5-sided shield pentagon.
 c.beginPath()
 c.moveTo(px(-1),py(0))
 c.lineTo(px(1),py(0))
 c.lineTo(px(1),py(.53))
 c.lineTo(px(0),py(1))
 c.lineTo(px(-1),py(.53))
 c.closePath()
 c.stroke()

 // Inner condensed HEUER lettering following the shield V-chevron.
 const vTop=.15,vMid=.44,bar=w*(strokeRatio*.92)
 c.lineWidth=bar;c.lineJoin='miter';c.lineCap='butt'
 const line=(u0:number,v0:number,u1:number,v1:number)=>{
  c.beginPath();c.moveTo(px(u0),py(v0));c.lineTo(px(u1),py(v1));c.stroke()
 }
 // H
 line(-.835,vTop,-.835,vBot(-.835))
 line(-.555,vTop,-.555,vBot(-.555))
 line(-.835,vMid,-.555,vMid)
 // Left E
 line(-.435,vTop,-.435,vBot(-.435))
 line(-.435,vTop+bar/(2*h),-.195,vTop+bar/(2*h))
 line(-.435,vMid,-.225,vMid)
 line(-.435,vBot(-.435)-bar/(2*h),-.195,vBot(-.195)-bar/(2*h))
 // Center U (V-shaped chevron bottom)
 c.beginPath()
 c.moveTo(px(-.105),py(vTop))
 c.lineTo(px(-.105),py(vBot(-.105)-.03))
 c.lineTo(px(0),py(.88))
 c.lineTo(px(.105),py(vBot(.105)-.03))
 c.lineTo(px(.105),py(vTop))
 c.stroke()
 // Right E
 line(.195,vTop,.195,vBot(.195))
 line(.195,vTop+bar/(2*h),.435,vTop+bar/(2*h))
 line(.195,vMid,.405,vMid)
 line(.195,vBot(.195)-bar/(2*h),.435,vBot(.435)-bar/(2*h))
 // R
 line(.555,vTop,.555,vBot(.555))
 c.beginPath()
 c.moveTo(px(.555),py(vTop+bar/(2*h)))
 c.lineTo(px(.76),py(vTop+bar/(2*h)))
 c.quadraticCurveTo(px(.855),py(vTop+bar/(2*h)),px(.855),py((vTop+vMid)/2))
 c.quadraticCurveTo(px(.855),py(vMid),px(.755),py(vMid))
 c.lineTo(px(.555),py(vMid))
 c.stroke()
 line(.725,vMid,.845,vBot(.845))
 c.restore()
}

/* ---------- Case Geometry Helpers ---------- */

/** Bowed square contour: side 0=top(+Y), 1=right(+X), 2=bottom(-Y), 3=left(-X). t in [0, 1] runs CW from corner to corner. */
function caseSidePoint(side:0|1|2|3,t:number,insetX:number,insetY:number,bowX=2.05,bowY=.18):Pair{
 const s=2*t-1
 const cx=HALF_W-bowX-insetX
 const cy=HALF_Y-bowY-insetY
 const bx=bowX*(1-s*s),by=bowY*(1-s*s)
 if(side===0)return [s*cx,cy+by]
 if(side===1)return [cx+bx,-s*cy]
 if(side===2)return [-s*cx,-(cy+by)]
 return [-(cx+bx),s*cy]
}

/** Rounded-square opening point on one of the 4 sides (0=top, 1=right, 2=bottom, 3=left) meeting at 45° corner mitres. */
function openSidePoint(side:0|1|2|3,t:number,half:number,r:number):Pair{
 const k=half-r,cFrac=.14
 let u:number,v:number
 if(t<cFrac){
  const ca=lerp(3*pi/4,pi/2,t/cFrac)
  u=-k+r*cos(ca);v=k+r*sin(ca)
 }else if(t>1-cFrac){
  const ca=lerp(pi/2,pi/4,(t-(1-cFrac))/cFrac)
  u=k+r*cos(ca);v=k+r*sin(ca)
 }else{
  u=lerp(-k,k,(t-cFrac)/(1-2*cFrac));v=half
 }
 if(side===0)return [u,v]
 if(side===1)return [v,-u]
 if(side===2)return [-u,-v]
 return [-v,u]
}

/** Smooth rounded square 2D Shape (CCW). */
function roundedSquareShape(hw:number,hh:number,r:number,cx=0,cy=0){
 const s=new T.Shape()
 s.moveTo(cx-hw+r,cy-hh)
 s.lineTo(cx+hw-r,cy-hh);s.quadraticCurveTo(cx+hw,cy-hh,cx+hw,cy-hh+r)
 s.lineTo(cx+hw,cy+hh-r);s.quadraticCurveTo(cx+hw,cy+hh,cx+hw-r,cy+hh)
 s.lineTo(cx-hw+r,cy+hh);s.quadraticCurveTo(cx-hw,cy+hh,cx-hw,cy+hh-r)
 s.lineTo(cx-hw,cy-hh+r);s.quadraticCurveTo(cx-hw,cy-hh,cx-hw+r,cy-hh)
 return s
}

/** Smooth rounded square 2D Path (CW hole). */
function roundedSquareHole(hw:number,hh:number,r:number,cx=0,cy=0){
 const p=new T.Path()
 p.moveTo(cx-hw+r,cy-hh)
 p.quadraticCurveTo(cx-hw,cy-hh,cx-hw,cy-hh+r)
 p.lineTo(cx-hw,cy+hh-r);p.quadraticCurveTo(cx-hw,cy+hh,cx-hw+r,cy+hh)
 p.lineTo(cx+hw-r,cy+hh);p.quadraticCurveTo(cx+hw,cy+hh,cx+hw,cy+hh-r)
 p.lineTo(cx+hw,cy-hh+r);p.quadraticCurveTo(cx+hw,cy-hh,cx+hw-r,cy-hh)
 p.lineTo(cx-hw+r,cy-hh)
 return p
}

const flankX=(y:number)=>HALF_W-2.05*min(1,abs(y)/HALF_Y)**2

/* ---------- Case, Lugs, Crown, Pushers, Crystal ---------- */

function buildCase(root:T.Object3D){
 const sides:[0|1|2|3,T.Material][]=[
  [0,steelAcross],[1,steelSatin],[2,steelAcross],[3,steelSatin]
 ]
 const N=48

 // 1) Wide 45° mirror-polished caseback bevel (Z = 0.0 -> 2.60)
 const backBevel:[number,number,number,number,number][]=[
  [3.05,4.85,0.00,.08,.05],
  [2.95,4.75,0.08,.12,.06],
  [0.32,0.32,BACK_BEVEL_Z-.12,1.98,.18],
  [0.20,0.20,BACK_BEVEL_Z,2.02,.18]
 ]
 // 2) Smoothly lofted brushed midcase flank (12 Z rows -> zero diagonal facet creases!)
 const midFlank:[number,number,number,number,number][]=Array.from({length:13},(_,i)=>{
  const t=i/12,z=lerp(BACK_BEVEL_Z,SEAM_Z-.05,t)
  const bell=(2*t-1)**2
  return [.02+.18*bell,.04+.16*bell,z,2.05-.03*bell,.18]
 })
 // 3) Hair-thin horizontal two-piece bezel seam groove (Z = 10.55 -> 10.67)
 const seamGroove:[number,number,number,number,number][]=[
  [0.20,0.20,SEAM_Z-.05,2.02,.18],
  [0.36,0.36,SEAM_Z+.01,2.00,.18],
  [0.18,0.18,SEAM_Z+.08,2.02,.18]
 ]
 // 4) Narrow crisp upper bezel outer polished chamfer (Z = 10.68 -> 12.10), matching the exact silver border in ewc_51784_1.jpg
 const bezelChamfer:[number,number,number,number,number][]=[
  [0.18,0.18,SEAM_Z+.08,2.02,.18],
  [0.22,0.22,11.15,1.98,.18],
  [0.44,0.36,11.62,1.86,.15],
  [0.68,0.52,BEZEL_Z-.08,1.74,.12],
  [0.78,0.60,BEZEL_Z,1.68,.10]
 ]

 const loftRing=(rows:[number,number,number,number,number][],side:0|1|2|3,mat:T.Material,outDir?:Point)=>{
  const ny=rows.length-1
  const g=grid(N,ny,(u,v)=>{
   const [ix,iy,z,bx,by]=rows[Math.round(v*ny)]
   const [x,y]=caseSidePoint(side,u,ix,iy,bx,by)
   return [x,y,z]
  })
  const outRef:Point=side===0?[0,1,0]:side===1?[1,0,0]:side===2?[0,-1,0]:[-1,0,0]
  facing(g,outDir??outRef)
  setOutward(g,outDir)
  put(root,g,mat)
 }

 for(const [side,brushed] of sides){
  const backDir:Point=side===0?[0,.7,-.7]:side===1?[.7,0,-.7]:side===2?[0,-.7,-.7]:[-.7,0,-.7]
  const topDir:Point=side===0?[0,.45,.89]:side===1?[.45,0,.89]:side===2?[0,-.45,.89]:[-.45,0,.89]
  loftRing(backBevel,side,steel,backDir)
  loftRing(midFlank,side,brushed)
  loftRing(seamGroove,side,MAT.pvd)
  loftRing(bezelChamfer,side,steel,topDir)

  // 5) Flat brushed square bezel top deck (mitred at 45° corners; top/bottom brushed horizontally, left/right vertically!)
  const deck=grid(N,6,(u,v)=>{
   const [ox,oy]=caseSidePoint(side,u,.78,.60,1.68,.10)
   const [ix,iy]=openSidePoint(side,u,OPEN_HALF+.12,.86)
   return [lerp(ox,ix,v),lerp(oy,iy,v),BEZEL_Z]
  })
  facing(deck,[0,0,1])
  put(root,deck,brushed)

  // 6) Tiny polished inner bezel lip + crystal seat & dark rehaut wall down to dialZ
  const innerLip:[number,number,number][]=[
   [OPEN_HALF+.12,.86,BEZEL_Z],
   [OPEN_HALF+.03,.82,BEZEL_Z-.08],
   [OPEN_HALF,.80,BEZEL_Z-.35]
  ]
  const lip=grid(N,2,(u,v)=>{
   const [h,r,z]=innerLip[Math.round(v*2)]
   const [x,y]=openSidePoint(side,u,h,r)
   return [x,y,z]
  })
  const inDir:Point=side===0?[0,-1,.4]:side===1?[-1,0,.4]:side===2?[0,1,.4]:[1,0,.4]
  facing(lip,inDir)
  setOutward(lip,[0,0,1])
  put(root,lip,steel)

  // Inner rehaut wall from crystal seat (15.68) down to visible dial edge (15.18)
  const rehaut=grid(N,3,(u,v)=>{
   const h=lerp(OPEN_HALF,DIAL_HALF-.04,v)
   const r=lerp(.80,.42,v)
   const z=lerp(BEZEL_Z-.32,DIAL_Z-.05,v)
   const [x,y]=openSidePoint(side,u,h,r)
   return [x,y,z]
  })
  facing(rehaut,inDir)
  put(root,rehaut,MAT.pvd)
 }

 // Solid internal case core kept strictly below the recessed date disc (Z = 1.2 -> 9.85, well below dateZ = 10.29!).
 const coreShape=roundedSquareShape(16.6,16.6,1.2)
 coreShape.holes.push(new T.Path().absarc(0,0,11.35,0,tau,true))
 put(root,new T.ExtrudeGeometry(coreShape,{depth:DIAL_Z-2.0,bevelEnabled:false}),steelFrosted,0,0,1.2)

 buildLugs(root)

 for(const sy of [-1,1]){
  put(root,new T.CylinderGeometry(.82,.82,LUG_IN*2+.4,24).rotateZ(pi/2),steel,0,sy*BAR.y,BAR.z)
 }

 buildCrown(root)
 buildPushers(root)
}

function buildLugs(root:T.Object3D){
 const stations:[number,number,number,number,number][]=[
  [18.70,15.45,9.35,2.30,.48],
  [19.35,15.22,9.05,2.10,.52],
  [20.60,15.05,8.05,1.82,.54],
  [22.10,14.85,6.85,1.58,.52],
  [23.15,14.70,6.00,1.52,.44],
  [23.50,14.65,5.68,2.15,.30]
 ]
 for(const sx of [1,-1])for(const sy of [1,-1]){
  const pts=(fn:(s:[number,number,number,number,number],u:number)=>Point,nu:number,mat:T.Material,out:Point,outwardVec?:Point)=>{
   const ny=stations.length-1
   const g=grid(nu,ny,(u,v)=>{
    const [x,y,z]=fn(stations[Math.round(v*ny)],u)
    return [sx*x,sy*y,z]
   })
   facing(g,[sx*out[0],sy*out[1],out[2]])
   setOutward(g,outwardVec)
   put(root,g,mat)
  }
  // Mirror-polished sloped lug top with upward outward normal so both 12h & 6h lugs gleam bright steel!
  pts(([y,xo,zt,,c],u)=>[lerp(LUG_IN,xo-c,u),y,zt],4,steel,[0,.4,.9],[0,0,1])
  // Polished outer-top 45° bevel chamfer
  pts(([y,xo,zt,,c],u)=>[lerp(xo-c,xo,u),y,lerp(zt,zt-c*.95,u)],3,steel,[.7,.2,.7],[sx*.6,0,.8])
  // Brushed outer lug flank
  pts(([y,xo,zt,zb,c],u)=>[xo,y,lerp(zt-c*.95,zb+.35,u)],4,steelSatin,[1,0,0])
  // Polished underside outer chamfer
  pts(([y,xo,,zb],u)=>[lerp(xo,xo-.38,u),y,lerp(zb+.35,zb,u)],2,steel,[.6,0,-.8])
  // Brushed underside face
  pts(([y,xo,,zb],u)=>[lerp(xo-.38,LUG_IN,u),y,zb],3,steelSatin,[0,0,-1])
  // Inner lug wall
  pts(([y,,zt,zb],u)=>[LUG_IN,y,lerp(zb,zt,u)],3,steelSatin,[-1,0,0])

  const [y1,xo1,zt1,zb1,c1]=stations.at(-1)!
  const nose:Point[]=[
   [sx*LUG_IN,sy*y1,zt1],[sx*(xo1-c1),sy*y1,zt1],
   [sx*xo1,sy*y1,zt1-c1*.95],[sx*xo1,sy*y1,zb1+.35],
   [sx*(xo1-.38),sy*y1,zb1],[sx*LUG_IN,sy*y1,zb1]
  ]
  const nMesh=facets(root,[sx*sy>0?nose:[...nose].reverse()],steel)
  setOutward(nMesh.geometry,[0,sy*.6,.8])
 }
}

let crownMarkMat:T.Material|undefined
function buildCrown(root:T.Object3D){
 // Left-hand crown at 9 o'clock (-X). Named 'buttons' so case width excludes it.
 const g=groupAt(root,-HALF_W,0,6.75)
 g.name='buttons'
 g.rotation.y=-pi/2
 put(g,polar([[.01,-.8],[2.15,-.8],[2.15,.35],[2.95,.42]],0,0,48),steel)
 const rib=(r:number,z:number,rise:number)=>({valley:[r-.36,z+rise] as Pair,ridge:[r,z] as Pair})
 flutes(g,24,[rib(3.05,.38,-.08),rib(3.40,.72,-.18),rib(3.40,2.52,.18),rib(3.05,2.82,.08)],steel)
 const cap=polar([[2.98,2.62],[2.95,2.85],[2.72,3.02],[2.42,3.06],[.01,3.08]],0,0,64)
 setOutward(cap,[0,0,1])
 put(g,cap,steel)
 crownMarkMat??=engraving(4.4,4.4,c=>{
  c.rotate(pi/2)
  drawHeuerShield(c,0,0,3.5,1.95,'#4c4f54',.052)
 },0xe6e8ea)
 put(g,new T.PlaneGeometry(4.4,4.4),crownMarkMat,0,0,3.10).castShadow=false
}

function buildPushers(root:T.Object3D){
 const oct=(w:number,h:number,c:number):Pair[]=>{
  const hw=w/2,hh=h/2
  return [
   [-hw+c,hh],[hw-c,hh],[hw,hh-c],[hw,-hh+c],
   [hw-c,-hh],[-hw+c,-hh],[-hw,-hh+c],[-hw,hh-c]
  ]
 }
 const makePoly=(parent:T.Object3D,rings:[Pair[],number][],mat:T.Material,outDir?:Point)=>{
  const faces:Point[][]=[]
  for(let j=0;j<rings.length-1;j++){
   const [p0,z0]=rings[j],[p1,z1]=rings[j+1],n=p0.length
   for(let i=0;i<n;i++){
    const k=(i+1)%n
    faces.push([[p0[k][0],p0[k][1],z0],[p0[i][0],p0[i][1],z0],[p1[i][0],p1[i][1],z1],[p1[k][0],p1[k][1],z1]])
   }
  }
  const [topPts,topZ]=rings.at(-1)!
  faces.push(topPts.map(([x,y]):Point=>[x,y,topZ]))
  const m=facets(parent,faces,mat)
  setOutward(m.geometry,outDir)
  return m
 }

 for(const sy of [1,-1]){
  const yAt=sy*12.05
  const xBase=flankX(yAt)
  const p=groupAt(root,xBase-.42,yAt,6.75)
  p.rotation.order='ZYX'
  p.rotation.z=sy*18.5*pi/180
  p.rotation.y=pi/2
  makePoly(p,[
   [oct(4.5,7.0,1.15),-1.4],
   [oct(4.45,6.95,1.15),.35],
   [oct(3.85,6.35,1.0),.88]
  ],steelSatin)
  makePoly(p,[
   [oct(3.45,5.85,.85),.80],
   [oct(3.45,5.85,.85),1.05]
  ],MAT.pvd)
  // Bright mirror-polished Monaco faceted rectangular pusher cap
  makePoly(p,[
   [oct(3.32,5.72,.82),.90],
   [oct(3.42,5.82,.82),2.22],
   [oct(2.95,5.28,.68),2.85],
   [oct(2.08,4.20,.42),3.14]
  ],steel,[0,0,1])
 }
}

/* ---------- Proud Beveled Box Sapphire Crystal ---------- */

let crystalRimMat:T.Material|undefined
function buildCrystal(root:T.Object3D){
 // Optical-clear sapphire edge tint (low opacity so side profile looks like real clear sapphire, not frosty glass).
 crystalRimMat??=sharedStd({
  color:0xf4f8fc,roughness:.03,metalness:.25,envMapIntensity:2.2,
  transparent:true,opacity:.11,depthWrite:false,side:T.DoubleSide
 })
 crystalRimMat.userData.noShadow=true

 const N=32
 const wallRows:[number,number,number][]=[
  [OPEN_HALF-.04,.78,BEZEL_Z-.25],
  [OPEN_HALF-.06,.78,13.25],
  [OPEN_HALF-.14,.76,14.34]
 ]
 const bevelRows:[number,number,number][]=[
  [OPEN_HALF-.14,.76,14.34],
  [OPEN_HALF-.44,.68,14.68],
  [OPEN_HALF-.76,.58,14.95]
 ]
 for(const side of [0,1,2,3] as const){
  const outRef:Point=side===0?[0,1,0]:side===1?[1,0,0]:side===2?[0,-1,0]:[-1,0,0]
  const makeStrip=(rows:[number,number,number][],mat:T.Material,ref:Point)=>{
   const ny=rows.length-1
   const g=grid(N,ny,(u,v)=>{
    const [h,r,z]=rows[Math.round(v*ny)]
    const [x,y]=openSidePoint(side,u,h,r)
    return [x,y,z]
   })
   facing(g,ref)
   put(root,g,mat).renderOrder=1
  }
  makeStrip(wallRows,crystalRimMat,outRef)
  makeStrip(wallRows,MAT.crystal,outRef)
  makeStrip(bevelRows,crystalRimMat,[outRef[0]*.7,outRef[1]*.7,.7])
  makeStrip(bevelRows,MAT.crystal,[outRef[0]*.7,outRef[1]*.7,.7])
 }

 const topHalf=OPEN_HALF-.76
 const top=grid(28,28,(u,v)=>{
  const x=(2*u-1)*topHalf,y=(2*v-1)*topHalf
  const r2=(x*x+y*y)/(topHalf*topHalf*2)
  return [x,y,H_TOTAL-.05*r2]
 })
 facing(top,[0,0,1])
 put(root,top,MAT.crystal).renderOrder=1
}

/* ---------- Dial Print, Applied Markers, Subdials, Date, Hands ---------- */

/** Draw MONACO in authentic geometric Futura-style capitals (circular O/C, sharp M/N/A). */
function drawMonacoWord(c:CanvasRenderingContext2D,y:number,totalW:number,h:number,pen:number){
 const glyphs:Record<string,[number,string]>={
  M:[1.02,'M0 1V0L.51 .92L1.02 0V1'],
  O:[.96,'M.48 0A.48 .5 0 1 0 .48 1A.48 .5 0 1 0 .48 0Z'],
  N:[.80,'M0 1V0L.80 1V0'],
  A:[.84,'M0 1L.42 0L.84 1M.15 .67H.69'],
  C:[.88,'M.84 .22A.46 .5 0 1 0 .84 .78']
 }
 const text='MONACO',gaps=[.26,.22,.22,.22,.22]
 const sum=(a:number[])=>a.reduce((x,y)=>x+y,0)
 const rawW=sum([...text].map(ch=>glyphs[ch][0]))+sum(gaps)
 const sc=(totalW-pen)/rawW,hh=h-pen
 let x=-totalW/2+pen/2
 c.save()
 c.lineWidth=pen;c.lineJoin='miter';c.miterLimit=3;c.lineCap='butt'
 for(let i=0;i<text.length;i++){
  const [gw,path]=glyphs[text[i]]
  const p=new Path2D()
  p.addPath(new Path2D(path),new DOMMatrix([sc,0,0,hh,x,y-hh/2]))
  c.stroke(p)
  x+=(gw+(gaps[i]??0))*sc
 }
 c.restore()
}

let dialFaceMat:T.Material|undefined
function getDialFace(){
 if(dialFaceMat)return dialFaceMat
 const S=2048,span=DIAL_HALF+.45
 const map=canvasTex(S,S,c=>{
  c.translate(S/2,S/2);c.scale(S/(2*span),S/(2*span))
  // Rich deep matte petrol blue matching real CAW211P photos.
  const bg=c.createRadialGradient(0,-1,0,0,0,span*1.45)
  bg.addColorStop(0,'#134877')
  bg.addColorStop(.60,'#0e3e6a')
  bg.addColorStop(1,'#0a3156')
  c.fillStyle=bg;c.fillRect(-span,-span,2*span,2*span)

  // Subtle seeded matte micro-grain (tinted cool blue-grey so it doesn't wash out saturation).
  const rand=prng(1969)
  const grain=document.createElement('canvas');grain.width=grain.height=256
  const gc=grain.getContext('2d')!,img=gc.createImageData(256,256)
  for(let i=0;i<256*256;i++){
   const v=96+Math.floor(rand()*20)
   img.data.set([v-14,v,v+18,16],i*4)
  }
  gc.putImageData(img,0,0)
  const pat=c.createPattern(grain,'repeat')!
  c.save();c.scale(span/128,span/128);c.fillStyle=pat;c.fillRect(-128,-128,256,256);c.restore()

  // Circular minute / 1/5-second track (300 divisions, outer R = 14.80 mm).
  c.fillStyle='#f0f4f8'
  for(let i=0;i<300;i++){
   const rem=i%25
   if(rem===0||rem===1||rem===24)continue
   c.save();c.rotate(i*tau/300)
   if(i%5===0)c.fillRect(-.075,-14.80,.15,1.28)
   else c.fillRect(-.052,-14.80,.104,.74)
   c.restore()
  }

  // Ten bright red radial hour bars + crisp white lume-dot halos at all 12 hours.
  for(let h=0;h<12;h++){
   c.save();c.rotate(h*tau/12)
   if(h!==0&&h!==6){
    c.fillStyle='#ee2918'
    const rIn=(h===3||h===9)?12.82:12.64
    c.fillRect(-.245,-13.98,.49,13.98-rIn)
   }
   c.fillStyle='#dfe7ef'
   c.beginPath();c.arc(0,-14.32,.46,0,tau);c.fill()
   c.restore()
  }

  // Dial Typography (Y-down in canvas coordinates).
  c.fillStyle='#f4f7fa';c.strokeStyle='#f4f7fa'
  drawMonacoWord(c,-7.96,6.82,1.12,.138)
  drawHeuerShield(c,0,-5.78,4.92,2.25,'#f4f7fa',.039)

  capitals(c,'AUTOMATIC',5.62,5.24,.74,.110,[.13,.13,.13,.13,.12,.13,.13,.14])
  capitals(c,'CHRONOGRAPH',6.70,7.42,.74,.110,[.14,.14,.14,.14,.14,.14,.14,.14,.14,.14])

  c.save();c.translate(-.88,0);capitals(c,'SWISS',9.24,1.50,.39,.065,[.065,.065,.065,.065]);c.restore()
  c.save();c.translate(.90,0);capitals(c,'MADE',9.24,1.42,.39,.065,[.065,.065,.065]);c.restore()

  // Printed white outer rectangular frame around 6 o'clock date window.
  c.strokeStyle='#f0f4f8';c.lineWidth=.22
  c.strokeRect(-1.68,9.76,3.36,3.84)
 })
 dialFaceMat=sharedStd({map,roughness:.72,metalness:.06,envMapIntensity:.28})
 return dialFaceMat
}

const subMats:Record<'min'|'sec',T.Material|undefined>={min:undefined,sec:undefined}
function getSubdialMat(kind:'min'|'sec'){
 if(subMats[kind])return subMats[kind]!
 const S=1024,half=SUB_SIZE/2+.25
 const map=canvasTex(S,S,c=>{
  c.translate(S/2,S/2);c.scale(S/(2*half),S/(2*half))
  const bg=c.createRadialGradient(-.4,-.4,0,0,0,half*1.4)
  bg.addColorStop(0,'#eff1f3')
  bg.addColorStop(.72,'#e4e7ea')
  bg.addColorStop(1,'#d6dade')
  c.fillStyle=bg;c.fillRect(-half,-half,2*half,2*half)

  c.strokeStyle='rgba(70,76,84,.05)';c.lineWidth=.03
  for(let r=.65;r<half*1.35;r+=.16){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}

  const rr=(h:number,r:number)=>{
   const p=new Path2D()
   p.moveTo(-h+r,-h);p.lineTo(h-r,-h);p.quadraticCurveTo(h,-h,h,-h+r)
   p.lineTo(h,h-r);p.quadraticCurveTo(h,h,h-r,h)
   p.lineTo(-h+r,h);p.quadraticCurveTo(-h,h,-h,h-r)
   p.lineTo(-h,-h+r);p.quadraticCurveTo(-h,-h,-h+r,-h)
   return p
  }
  const nTicks=kind==='min'?30:60
  const outerH=4.16,outerR=1.10
  const innerH=kind==='min'?2.88:3.02,innerR=.74
  c.save()
  c.clip(rr(outerH,outerR))
  c.strokeStyle='#101215';c.lineCap='butt'
  for(let i=0;i<nTicks;i++){
   const bold=i%5===0,a=i*tau/nTicks
   c.lineWidth=kind==='min'?(bold?.24:.115):(bold?.21:.098)
   c.beginPath();c.moveTo(0,0);c.lineTo(sin(a)*6.5,-cos(a)*6.5);c.stroke()
  }
  c.restore()

  c.save()
  c.clip(rr(innerH,innerR))
  c.fillStyle=bg;c.fillRect(-half,-half,2*half,2*half)
  c.strokeStyle='rgba(70,76,84,.05)';c.lineWidth=.03
  for(let r=.65;r<innerH*1.3;r+=.16){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
  c.restore()

  c.fillStyle='#0d0f12'
  c.font='500 1.25px "Helvetica Neue", Arial, Helvetica, sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  const labels:[string,number,number][]=kind==='min'
   ?[['25',-2.24,-1.96],['30',0,-1.96],['5',2.30,-1.96],['20',-2.24,2.00],['15',0,2.00],['10',2.20,2.00]]
   :[['50',-2.22,-1.96],['60',0,-1.96],['10',2.24,-1.96],['40',-2.22,2.00],['30',0,2.00],['20',2.22,2.00]]
  for(const [txt,lx,ly] of labels)c.fillText(txt,lx,ly)
 })
 return subMats[kind]=sharedStd({map,roughness:.54,metalness:.05,envMapIntensity:.36})
}

let dateDiscMat:T.Material|undefined
function getDateDisc(){
 if(dateDiscMat)return dateDiscMat
 const map=calendarTex(256,256,{date:31},(c,roll)=>{
  c.fillStyle='#edf0f2';c.fillRect(0,0,256,256)
  const sh=c.createLinearGradient(0,0,0,105)
  sh.addColorStop(0,'rgba(16,20,28,.24)');sh.addColorStop(1,'rgba(16,20,28,0)')
  c.fillStyle=sh;c.fillRect(0,0,256,105)
  c.fillStyle='#101216'
  c.font='600 154px "Helvetica Neue", Arial, Helvetica, sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  roll('date',[0,0,256,256],value=>{c.translate(128,134);c.scale(.92,1.06);c.fillText(String(value),0,0)},'left')
 })
 return dateDiscMat=sharedStd({map,roughness:.54,metalness:.02,envMapIntensity:.3})
}

const redLacquer=sharedStd({color:0xe32414,roughness:.28,metalness:.05,envMapIntensity:.48})
const subHandMat=sharedStd({color:0x111215,roughness:.32,metalness:.14,envMapIntensity:.45})
const subWallMat=sharedStd({color:0xb8bec4,roughness:.45,metalness:.15,envMapIntensity:.45})

/** Applied horizontal faceted Monaco marker bar (1, 5, 7, 11 o'clock) with distinctive angled outer end facet. */
function buildHorizMarker(parent:T.Object3D,cx:number,cy:number,outerSign:1|-1){
 const g=groupAt(parent,cx,cy,0)
 const mainW=3.28,endW=.92,h=.92,zTop=.38,cut=.14
 const mainX=-outerSign*(endW/2)
 const ring=(x0:number,x1:number,y0:number,y1:number,z:number):Point[]=>[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]]
 const mkBar=(x0:number,x1:number,z0:number,z1:number,c:number,mat:T.Material)=>{
  const r0=ring(x0,x1,-h/2,h/2,z0)
  const r1=ring(x0,x1,-h/2,h/2,z1-c)
  const r2=ring(x0+c,x1-c,-h/2+c,h/2-c,z1)
  facets(g,[r2,...[r0,r1].flatMap((_,j)=>[0,1,2,3].map(i=>{
   const k=(i+1)%4,a=j?r1:r0,b=j?r2:r1
   return [a[i],a[k],b[k],b[i]]
  }))],mat)
 }
 mkBar(mainX-mainW/2,mainX+mainW/2,-.02,zTop,cut,steel)
 const ex0=outerSign>0?mainX+mainW/2-.02:mainX-mainW/2-endW
 const ex1=ex0+endW+.02
 const base=ring(ex0,ex1,-h/2,h/2,-.02)
 const mid=ring(ex0,ex1,-h/2,h/2,zTop-.12)
 const top:Point[]=[
  [outerSign>0?ex0+.04:ex0+.14,-h/2+.08,outerSign>0?zTop+.03:zTop-.11],
  [outerSign>0?ex1-.14:ex1-.04,-h/2+.08,outerSign>0?zTop-.11:zTop+.03],
  [outerSign>0?ex1-.14:ex1-.04,h/2-.08,outerSign>0?zTop-.11:zTop+.03],
  [outerSign>0?ex0+.04:ex0+.14,h/2-.08,outerSign>0?zTop+.03:zTop-.11]
 ]
 facets(g,[top,...[0,1,2,3].flatMap(i=>{
  const k=(i+1)%4
  return [[base[i],base[k],mid[k],mid[i]],[mid[i],mid[k],top[k],top[i]]]
 })],MAT.steelHand)
}

/** Build the iconic Monaco hour or minute hand: faceted polished steel rails, inner red bar, 3D lume strip, bright red triangle tip. */
function buildMainHand(hand:T.Object3D,tip:number,lumeStart:number,lumeEnd:number,halfW:number){
 const tail=-3.25
 const outline:Pair[]=[
  [-halfW,tail],[halfW,tail],[halfW,lumeEnd],[0,tip],[-halfW,lumeEnd]
 ]
 slab(hand,outline,steel,0,.16,.035)
 const innerW=halfW*.44
 slab(hand,[[-innerW,tail+.22],[innerW,tail+.22],[innerW,lumeStart],[-innerW,lumeStart]],redLacquer,.13,.08,.012)
 slab(hand,[[-innerW,lumeStart-.02],[innerW,lumeStart-.02],[innerW,lumeEnd+.02],[-innerW,lumeEnd+.02]],MAT.lumeGreen,.13,.085,.01)
 slab(hand,[[-halfW*.96,lumeEnd-.04],[halfW*.96,lumeEnd-.04],[0,tip+.10]],redLacquer,.13,.085,.012)
}

function buildDial(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z)

 const span=DIAL_HALF+.45
 const plate=new T.Shape()
 plate.moveTo(-span,-span);plate.lineTo(span,-span);plate.lineTo(span,span);plate.lineTo(-span,span);plate.closePath()
 const sh=SUB_SIZE/2
 plate.holes.push(roundedSquareHole(sh,sh,SUB_R,-SUB_X,0))
 plate.holes.push(roundedSquareHole(sh,sh,SUB_R,SUB_X,0))
 const dw=1.10,dh=1.30,dy=-11.68
 const dateHole=new T.Path()
 dateHole.moveTo(-dw,dy-dh);dateHole.lineTo(-dw,dy+dh);dateHole.lineTo(dw,dy+dh);dateHole.lineTo(dw,dy-dh);dateHole.closePath()
 plate.holes.push(dateHole)

 const dialGeo=new T.ShapeGeometry(plate,24)
 const {position:dp,uv:duv}=dialGeo.attributes
 for(let i=0;i<dp.count;i++)duv.setXY(i,.5+dp.getX(i)/(2*span),.5+dp.getY(i)/(2*span))
 put(p,dialGeo,getDialFace()).receiveShadow=true

 // Date aperture walls & recessed lighting-reactive date disc (0.36 mm below dialZ, completely clear of internal core!).
 const dateZ=-.36
 const dWall=(p0:Pair,p1:Pair)=>facets(p,[[[p0[0],p0[1],-.005],[p1[0],p1[1],-.005],[p1[0],p1[1],dateZ],[p0[0],p0[1],dateZ]]],MAT.pvd)
 dWall([-dw,dy-dh],[dw,dy-dh]);dWall([dw,dy-dh],[dw,dy+dh])
 dWall([dw,dy+dh],[-dw,dy+dh]);dWall([-dw,dy+dh],[-dw,dy-dh])
 put(p,new T.PlaneGeometry(dw*2+.25,dh*2+.25),getDateDisc(),0,dy,dateZ).receiveShadow=true

 // Two recessed rounded-square subdials (clean zero-overlap wall prevents any coplanar flicker!).
 const subDepth=-.14,subSpan=sh+.25
 for(const [sx,kind] of [[-SUB_X,'min'],[SUB_X,'sec']] as const){
  const sg=new T.ShapeGeometry(roundedSquareShape(sh-.006,sh-.006,SUB_R),24)
  const {position:sp,uv:suv}=sg.attributes
  for(let i=0;i<sp.count;i++)suv.setXY(i,.5+sp.getX(i)/(2*subSpan),.5+sp.getY(i)/(2*subSpan))
  put(p,sg,getSubdialMat(kind),sx,0,subDepth).receiveShadow=true
  const rimPts=roundedSquareShape(sh,sh,SUB_R).getPoints(16)
  const rn=rimPts.length-1
  const wall=grid(rn,1,(u,v)=>{
   const q=rimPts[Math.round(u*rn)]
   const sc=v?.992:1.000
   return [sx+q.x*sc,q.y*sc,v?subDepth+.005:-.005]
  })
  put(p,wall,subWallMat)

  const hand=kind==='sec'?handAt(p,'seconds',.18,0,sx,0):groupAt(p,sx,0,.18,0)
  coin(hand,subHandMat,.70,subDepth-.18,.38)
  slab(hand,[[-.17,0],[.17,0],[.13,3.58],[0,3.70],[-.13,3.58]],subHandMat,.02,.08,.012)
  coin(hand,steel,.23,.20,.05)
 }

 // 12 three-dimensional Super-LumiNova dots on the circular hour track (r = 14.32 mm).
 // Listed inside-out so normals face +Z on one-sided MAT.lumeGreen and glow green at Night!
 for(let h=0;h<12;h++){
  const a=h*tau/12
  put(p,polar([[.001,.115],[.16,.11],[.33,.09],[.41,.04],[.41,-.02]],0,0,24),MAT.lumeGreen,sin(a)*14.32,cos(a)*14.32,0)
 }

 // Applied 12 o'clock double rhodium marker with central bright red vertical stripe.
 for(const sx of [-.58,.58])chamfered(groupAt(p,sx,0,0),steel,12.02,.58,3.44,.40,.14,-.02)
 chamfered(groupAt(p,0,0,0),redLacquer,12.02,.46,3.38,.36,.07,-.02)

 // Applied horizontal faceted markers at 1, 5, 7, 11 o'clock.
 buildHorizMarker(p,-9.68,13.26,-1)
 buildHorizMarker(p,9.68,13.26,1)
 buildHorizMarker(p,-9.68,-13.26,-1)
 buildHorizMarker(p,9.68,-13.26,1)

 // Applied small faceted square markers at 2, 4, 8, 10 o'clock.
 for(const sx of [-1,1])for(const sy of [-1,1]){
  chamfered(groupAt(p,sx*13.52,0,0),steel,sy*7.78,1.16,1.02,.36,.14,-.02)
 }

 // Central pinion post connecting dial to hands cleanly.
 coin(p,steel,.50,-.05,1.50)

 const hour=handAt(p,'hour',.64,55.1*pi/180)
 buildMainHand(hour,9.90,3.45,8.62,.64)
 coin(hour,steel,1.02,-.02,.18)

 const minute=handAt(p,'minute',1.04,-55.2*pi/180)
 buildMainHand(minute,13.75,3.45,12.38,.62)
 coin(minute,steel,.90,-.02,.18)

 // Bright red central chronograph seconds hand parked cleanly at 12 o'clock (0°).
 const chrono=groupAt(p,0,0,1.44,0)
 slab(chrono,[[-.19,0],[.19,0],[.10,14.15],[-.10,14.15]],redLacquer,0,.09,.012)
 slab(chrono,[[-.24,0],[.24,0],[.42,-4.85],[-.42,-4.85]],redLacquer,0,.09,.012)
 coin(chrono,redLacquer,.74,-.10,.24)
 coin(chrono,steel,.26,.14,.04)
 coin(chrono,MAT.darkVoid,.11,.18,.02)
}

/* ---------- Exhibition Caseback & Calibre 11 Movement ---------- */

const GLASS_R=11.40
let backTex:Record<'ring'|'plate'|'rotor',T.Material>|undefined

function makeBackTextures(){
 // Engraved markings on the flat brushed caseback, mounted with back.rotation.y = pi:
 // Local +Y = 12 o'clock (top), local +X = 9 o'clock crown (right), local -Y = 6 o'clock (bottom), local -X = 3 o'clock pushers (left).
 // Going clockwise from 12h (0°) matching ewc_51784_7.jpg & wos_6.jpg verbatim:
 //   12h (-26°..+26°): MONACO (outlined bold capitals) + CAW211P above it
 //    9h (+40°..+136°): SWISS MADE SINCE 1860
 //    6h (+148°..+224°): - SAPPHIRE CRYSTAL -  + serial WWL3528 below it
 //    3h (+234°..+326°): WATER RESISTANT 100 METERS
 const ring=engraving(32,32,c=>{
  const font='600 1.04px Arial, Helvetica, sans-serif'
  c.fillStyle='#52565b';c.strokeStyle='#52565b'
  // Large outlined MONACO centered at 12 o'clock (0°), reading cleanly left-to-right M-O-N-A-C-O!
  c.save()
  c.font='700 1.72px Arial, Helvetica, sans-serif'
  c.lineWidth=.085
  const mTxt='MONACO'
  ;[...mTxt].forEach((ch,i)=>{
   c.save()
   c.rotate((-25+i*10)*pi/180)
   c.textAlign='center';c.textBaseline='middle'
   c.strokeText(ch,0,-12.55)
   c.restore()
  })
  c.restore()
  along(c,'SWISS MADE SINCE 1860',42,136,12.60,font)
  along(c,'- SAPPHIRE CRYSTAL -',146,222,12.60,font)
  along(c,'WATER RESISTANT 100 METERS',232,326,12.60,font)

  // Crisp dark laser-etched CAW211P (12h edge) & serial WWL3528 (6h edge), cleanly inside the flat brushed square!
  c.fillStyle='#24272b'
  c.font='700 .88px Arial, Helvetica, sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  c.save();c.translate(0,-13.95);c.fillText('CAW211P',0,0);c.restore()
  c.save();c.translate(0,13.95);c.rotate(pi);c.fillText('WWL3528',0,0);c.restore()
 },0xd8dbde)

 // Rich multi-layered Calibre 11 movement baseplate (perlage, sculpted rhodium bridges, gold balance wheel, brass train, rubies & screws).
 const plate=sharedStd({
  roughness:.34,metalness:.66,envMapIntensity:.88,
  map:canvasTex(1024,1024,c=>{
   const R=12.4
   c.translate(512,512);c.scale(512/R,512/R)
   c.fillStyle='#35383c';c.fillRect(-R,-R,2*R,2*R)
   c.fillStyle='#c4c8cc';c.beginPath();c.arc(0,0,11.15,0,tau);c.fill()

   // Crisp overlapping circular perlage across mainplate
   for(let r=1.4;r<=10.5;r+=1.05){
    const n=Math.max(8,Math.round(tau*r/1.25))
    for(let i=0;i<n;i++){
     const a=i*tau/n+(r*.35),px=cos(a)*r,py=sin(a)*r
     const g=c.createRadialGradient(px-.18,py-.18,.08,px,py,.72)
     g.addColorStop(0,'rgba(245,248,252,.45)')
     g.addColorStop(.65,'rgba(175,180,186,.18)')
     g.addColorStop(1,'rgba(95,100,108,.28)')
     c.fillStyle=g;c.beginPath();c.arc(px,py,.72,0,tau);c.fill()
    }
   }

   // Deep shadow recesses revealing the gold balance wheel & brass gear train
   const bx=4.5,by=4.8
   c.fillStyle='#1f2125';c.beginPath();c.arc(bx,by,3.6,0,tau);c.fill()
   c.fillStyle='#2a2c31';c.beginPath();c.arc(-3.8,5.8,3.2,0,tau);c.fill()
   c.fillStyle='#2c2f34';c.beginPath();c.arc(-6.4,-1.8,2.6,0,tau);c.fill()

   // Brass train gear wheels with toothed rims
   for(const [gx,gy,gr] of [[-3.6,5.8,2.4],[-6.4,-1.8,2.0],[6.4,-2.4,2.1]] as const){
    c.fillStyle='#d2b15c'
    for(let i=0;i<30;i++){
     c.save();c.translate(gx,gy);c.rotate(i*tau/30);c.fillRect(-.10,-gr-.24,.20,.32);c.restore()
    }
    c.beginPath();c.arc(gx,gy,gr,0,tau);c.fill()
    c.fillStyle='#4a4d52';c.beginPath();c.arc(gx,gy,gr*.54,0,tau);c.fill()
    // Spokes
    c.strokeStyle='#d2b15c';c.lineWidth=.24
    for(let i=0;i<4;i++){const a=i*pi/2+.3;c.beginPath();c.moveTo(gx-cos(a)*gr*.54,gy-sin(a)*gr*.54);c.lineTo(gx+cos(a)*gr*.54,gy+sin(a)*gr*.54);c.stroke()}
    c.fillStyle='#d4d7db';c.beginPath();c.arc(gx,gy,.52,0,tau);c.fill()
    c.fillStyle='#c41848';c.beginPath();c.arc(gx,gy,.24,0,tau);c.fill()
   }

   // Gold balance wheel, 3 spokes, blued hairspring coils, and Incabloc shock jewel
   c.strokeStyle='#dab75e';c.lineWidth=.58
   c.beginPath();c.arc(bx,by,2.95,0,tau);c.stroke()
   c.lineWidth=.26
   for(let i=0;i<3;i++){const a=i*tau/3+.4;c.beginPath();c.moveTo(bx,by);c.lineTo(bx+cos(a)*2.9,by+sin(a)*2.9);c.stroke()}
   c.strokeStyle='#8896ab';c.lineWidth=.075
   for(let r=.75;r<=2.0;r+=.22){c.beginPath();c.arc(bx,by,r,0,tau);c.stroke()}
   // Chamfered balance cock
   c.fillStyle='#d5d8dc';c.strokeStyle='#5a5e64';c.lineWidth=.15
   const cock=new Path2D(`M${bx+3.4} ${by-1.5}Q${bx+1.0} ${by+.8} ${bx-.9} ${by+.6}Q${bx-1.4} ${by-.2} ${bx-.5} ${by-.8}L${bx+2.6} ${by-2.5}Z`)
   c.fill(cock);c.stroke(cock)
   c.fillStyle='#e4c26b';c.beginPath();c.arc(bx,by,.76,0,tau);c.fill()
   c.fillStyle='#c41848';c.beginPath();c.arc(bx,by,.38,0,tau);c.fill()

   // Sculpted brushed/chamfered silver train & barrel bridges with fine linear Côtes de Genève sheen
   const drawBridge=(path:string)=>{
    c.save()
    const p=new Path2D(path)
    c.clip(p)
    const g=c.createLinearGradient(-10,-10,10,10)
    g.addColorStop(0,'#dde0e4');g.addColorStop(.45,'#c2c6cb');g.addColorStop(.75,'#d7dade');g.addColorStop(1,'#b6bac0')
    c.fillStyle=g;c.fillRect(-12,-12,24,24)
    c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=.12
    for(let y=-11;y<=11;y+=.55){c.beginPath();c.moveTo(-11,y);c.lineTo(11,y);c.stroke()}
    c.restore()
    c.strokeStyle='#4e5258';c.lineWidth=.22;c.stroke(p)
    c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=.08;c.stroke(p)
   }
   drawBridge('M-9.6 1.5Q-5.5 8.8 1.2 9.4L2.0 3.2L-4.2 1.2Z')
   drawBridge('M-9.2 -3.4Q-4.5 -9.6 3.5 -9.4Q8.6 -8.4 9.6 -3.2L4.0 -1.2L-4.8 -1.4Z')

   // Polished steel slotted screws & set ruby jewels on bridges
   for(const [sx,sy] of [[-7.0,4.2],[-1.2,7.8],[.6,5.2],[-6.8,-4.8],[-1.6,-8.0],[4.8,-7.0],[7.4,-3.8]] as const){
    c.fillStyle='#45484d';c.beginPath();c.arc(sx,sy,.76,0,tau);c.fill()
    c.fillStyle='#e4e7ea';c.beginPath();c.arc(sx,sy,.66,0,tau);c.fill()
    c.save();c.translate(sx,sy);c.rotate(sx*.7+sy);c.fillStyle='#34373b';c.fillRect(-.54,-.10,1.08,.20);c.restore()
   }
   for(const [jx,jy] of [[-2.4,4.2],[.4,3.4],[.8,-6.6],[4.4,-4.4],[-2.6,-4.2]] as const){
    c.fillStyle='#9fa4ac';c.beginPath();c.arc(jx,jy,.54,0,tau);c.fill()
    c.fillStyle='#c41848';c.beginPath();c.arc(jx,jy,.34,0,tau);c.fill()
   }
  })
 })

 // Signed Calibre 11 oscillating weight (vertical Côtes de Genève + SWISS / red HEUER shield / Calibre 11).
 // Drawn upright when rotor weight sits at the bottom (-Y in back frame -> displays upright in head back!).
 const rotor=sharedStd({
  roughness:.28,metalness:.74,envMapIntensity:.92,
  map:canvasTex(1024,1024,c=>{
   const R=10.6
   c.translate(512,512);c.scale(512/R,512/R)
   c.fillStyle='#d2d5d8';c.fillRect(-R,-R,2*R,2*R)
   for(let x=-R;x<=R;x+=1.35){
    const g=c.createLinearGradient(x,0,x+1.35,0)
    g.addColorStop(0,'#bec2c6');g.addColorStop(.5,'#e6e9ec');g.addColorStop(1,'#bcc0c4')
    c.fillStyle=g;c.fillRect(x,-R,1.35,2*R)
   }
   // Circular brushed satin rim along the heavy outer weight arc (canvas +Y = lower half)
   c.strokeStyle='#b4b8bd';c.lineWidth=1.55
   c.beginPath();c.arc(0,0,9.65,0,pi);c.stroke()
   // Draw upright relative to head back (which flips Y -> rotate 180° inside the weight tongue!)
   c.save()
   c.translate(0,6.55)
   c.rotate(pi)
   c.fillStyle='#1c1e22'
   c.font='600 1.00px Arial, Helvetica, sans-serif'
   c.textAlign='center';c.textBaseline='middle'
   c.fillText('SWISS',0,-1.82)
   drawHeuerShield(c,0,-.15,4.28,1.98,'#cc1f18',.052)
   c.fillStyle='#1f2226'
   c.font='italic 600 1.06px Georgia, "Times New Roman", serif'
   c.fillText('Calibre 11',0,1.65)
   c.restore()
  })
 })
 return {ring,plate,rotor}
}

function buildBack(root:T.Object3D){
 backTex??=makeBackTextures()
 const backShape=roundedSquareShape(14.55,14.55,.45)
 backShape.holes.push(new T.Path().absarc(0,0,GLASS_R,0,tau,true))
 const backGeo=new T.ShapeGeometry(backShape,64)
 facing(backGeo,[0,0,-1])
 setOutward(backGeo,[0,0,-1])
 put(root,backGeo,steelAcross,0,0,0)

 put(root,polar([[GLASS_R,0],[GLASS_R-.08,.12],[GLASS_R-.08,1.35]],0,0,96),steel)

 const back=groupAt(root,0,0,0)
 back.rotation.y=pi

 const screwAngles=[.45,1.25,2.15,.85]
 ;[[-12.45,12.45],[12.45,12.45],[-12.45,-12.45],[12.45,-12.45]].forEach(([sx,sy],idx)=>{
  const sg=groupAt(back,sx,sy,.01)
  put(sg,polar([[1.08,0],[1.02,-.06],[.94,-.06]],0,0,32),MAT.darkVoid)
  put(sg,polar([[.96,-.05],[.94,.04],[.84,.08],[.001,.09]],0,0,32),steel)
  const slot=put(sg,new T.PlaneGeometry(1.70,.22),MAT.darkVoid,0,0,.095)
  slot.rotation.z=screwAngles[idx]
 })

 put(back,new T.PlaneGeometry(32,32),backTex.ring,0,0,.02).castShadow=false
 put(back,new T.CircleGeometry(GLASS_R+.05,96),backTex.plate,0,0,-1.35)

 // Sculpted 3D Calibre 11 oscillating weight (rotor) with two skeletonized fan windows.
 const rotorShape=new T.Shape()
 rotorShape.absarc(0,0,10.25,pi*1.04,-pi*.04,false)
 rotorShape.lineTo(3.85,.65)
 rotorShape.absarc(0,0,3.85,.16,pi-.16,false)
 rotorShape.closePath()
 for(const sign of [-1,1]){
  const hole=new T.Path()
  const a0=sign<0?pi*1.12:pi*1.70,a1=sign<0?pi*1.30:pi*1.88
  hole.absarc(0,0,8.25,a0,a1,false)
  hole.absarc(0,0,4.65,a1,a0,true)
  hole.closePath()
  rotorShape.holes.push(hole)
 }
 const rGeo=new T.ExtrudeGeometry(rotorShape,{depth:.28,bevelThickness:.05,bevelSize:.05,bevelSegments:2,curveSegments:64})
 const {position:rp,uv:ruv}=rGeo.attributes
 for(let i=0;i<rp.count;i++)ruv.setXY(i,.5+rp.getX(i)/21.2,.5+rp.getY(i)/21.2)
 put(back,rGeo,backTex.rotor,0,0,-1.00)

 // Realistic circular brushed steel rotor ball-bearing hub with subtle hairline race & 3 tiny steel rivets.
 coin(back,steelSatin,3.55,-1.35,.82)
 coin(back,steelFrosted,2.52,-.53,.02)
 coin(back,steelSatin,2.36,-.52,.06)
 coin(back,steelFrosted,.78,-.46,.02)
 coin(back,steel,.50,-.45,.05)
 coin(back,MAT.darkVoid,.22,-.40,.02)
 for(let i=0;i<3;i++){
  const a=i*tau/3+.4
  coin(back,steelFrosted,.22,-.47,.04,cos(a)*1.65,sin(a)*1.65)
 }

 put(back,new T.CircleGeometry(GLASS_R-.04,96),MAT.crystal,0,0,-.20).renderOrder=1
}

/* ---------- Perforated Black Racing Calfskin Strap & Heuer Shield Deployant Clasp ---------- */

let strapMats:Record<'outer'|'lining',T.Material>|undefined
/** Seeded perforated black asphalt-grain racing calfskin strap. Repeat=0.64 covers lugs -> clasp -> full tail tip with ZERO clamping streaks! */
function getStrapMaterials(){
 if(strapMats)return strapMats
 const W=512,H=1536
 const cols=20,rows=60
 const rand=prng(6356)
 const pts:[number,number][]=[]
 for(let i=0;i<cols*rows;i++)pts.push([rand(),rand()])

 const paintStrap=(isBump:boolean,isLining:boolean)=>{
  return canvasTex(W,H,c=>{
   const img=c.createImageData(W,H)
   for(let y=0;y<H;y++){
    for(let x=0;x<W;x++){
     const gx=x/W*cols,gy=y/H*rows,cx=Math.floor(gx),cy=Math.floor(gy)
     let f1=9,f2=9,n1=0,n2=0
     for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const cell=((cy+j+rows)%rows)*cols+((cx+i+cols)%cols)
      const [px,py]=pts[cell]
      const d=Math.hypot(cx+i+px-gx,(cy+j+py-gy)*.9)
      if(d<f1){f2=f1;n2=n1;f1=d;n1=cell}else if(d<f2){f2=d;n2=cell}
     }
     const crease=1-smoothstep(f2-f1,0,.35)
     if(isBump){
      const depth=(isLining?16:38)+((n1*n2*7+n1+n2)%11)*(isLining?2.2:5.2)
      const v=clamp(212-depth*crease-24*f1,40,240)
      img.data.set([v,v,v,255],(y*W+x)*4)
     }else{
      const base=isLining?24:21
      const v=clamp(base+(1-crease)*(isLining?4:8)-f1*4,11,36)
      img.data.set([v,v,v+1,255],(y*W+x)*4)
     }
    }
   }
   c.putImageData(img,0,0)

   // Black tonal edge stitching running cleanly all the way down to the tail tip.
   for(const sx of [36,W-36]){
    c.fillStyle=isBump?'rgba(45,45,45,.85)':'rgba(8,8,10,.9)'
    c.fillRect(sx-5,0,10,H)
    for(let y=12;y<H;y+=28){
     c.fillStyle=isBump?'#dcdcdc':'#2a2c30'
     c.beginPath();c.roundRect(sx-4,y,8,18,4);c.fill()
    }
   }

   // 3 graduated columns of circular racing perforations near the lugs (CanvasTexture flipY=true puts v=0 at canvas bottom!).
   // With repeat.y = 0.62, s from ~4.5 to ~50 mm from lugs maps to v in [0.035..0.335], i.e. canvas y = (1 - v) * H!
   const rowVs=[.035,.072,.109,.146,.183,.220,.257,.294,.331]
   rowVs.forEach((rv,idx)=>{
    const py=(1-rv)*H
    const scale=lerp(1.06,.80,idx/(rowVs.length-1))
    const rCenter=24.0*scale,rSide=19.0*scale
    for(const [hx,hr] of [[W/2,rCenter],[W*.275,rSide],[W*.725,rSide]] as const){
     c.save()
     c.translate(hx,py);c.scale(1,.44)
     if(isBump){
      const g=c.createRadialGradient(0,0,hr*.62,0,0,hr*1.36)
      g.addColorStop(0,'#000000')
      g.addColorStop(.68,'#101010')
      g.addColorStop(.86,'#f0f0f0')
      g.addColorStop(1,'rgba(180,180,180,0)')
      c.fillStyle=g;c.beginPath();c.arc(0,0,hr*1.36,0,tau);c.fill()
     }else{
      const g=c.createRadialGradient(0,0,hr*.45,0,0,hr*1.12)
      g.addColorStop(0,'#040405')
      g.addColorStop(.78,'#09090b')
      g.addColorStop(.92,'#26282c')
      g.addColorStop(1,'rgba(24,25,28,0)')
      c.fillStyle=g;c.beginPath();c.arc(0,0,hr*1.12,0,tau);c.fill()
     }
     c.restore()
    }
   })
  })
 }

 const outerMap=paintStrap(false,false),outerBump=paintStrap(true,false)
 outerBump.colorSpace=T.NoColorSpace
 const liningMap=paintStrap(false,true),liningBump=paintStrap(true,true)
 liningBump.colorSpace=T.NoColorSpace
 // Scale V by 0.62 so uv.y in [0..1.55] covers [0..0.96] of the texture with RepeatWrapping (zero edge stretching on tail!).
 for(const t of [outerMap,outerBump,liningMap,liningBump]){
  t.wrapT=T.RepeatWrapping
  t.repeat.set(1,.62)
 }

 return strapMats={
  outer:sharedStd({map:outerMap,bumpMap:outerBump,bumpScale:1.45,roughness:.44,metalness:0,envMapIntensity:.58}),
  lining:sharedStd({map:liningMap,bumpMap:liningBump,bumpScale:.75,roughness:.64,metalness:0,envMapIntensity:.38,side:T.DoubleSide})
 }
}

const CLASP_PEG_AT=4.0
let claspStampMat:T.Material|undefined

/** TAG Heuer's iconic shield-shaped polished folding deployant buckle cover with twin side pushers and vintage HEUER engraving. */
function heuerBuckle(cover:Piece,inner:number,base:number){
 // Flat top of the HEUER shield meets the solid stitched strap end (+s, top in clasp view) at s = +11.6,
 // straight flanks run to s = +3.6, and the pointed V-tip points down (-s) toward the strap tail at s = -3.4,
 // clearing the overlapping strap ramp cleanly while sleek side rails enclose the buckle hinge bar at s = -5.0!
 const out=inner+1.15
 const sTip=(x:number)=>lerp(-3.4,3.6,clamp(abs(x)/out,0,1))
 // Smooth linear rise toward -s so the mirror-polished shield has zero bend crease and clears the rising tail cleanly.
 const climb=(s:number)=>1.35*(11.6-s)/15.0
 // Side arms wrapping down around the strap & housing (plus sleek lower hinge rail enclosing the s = -5.0 buckle axle).
 for(const side of [-1,1]){
  const xs:[number,number]=side<0?[-out,-inner+.1]:[inner-.1,out]
  cover.tile({x:xs,s:[3.4,11.8],top:base+1.55,low:base-1.95,face:steel,edge:steel,bevel:.22,rise:climb})
  cover.tile({x:xs,s:[-5.8,3.6],top:base+.25,low:base-2.05,face:steel,edge:steel,bevel:.20})
 }
 // Raised gleaming 5-sided polished HEUER shield cover plate.
 cover.tile({
  x:[-out,out],
  s:[sTip,11.6],
  top:base+1.65,low:base+.18,
  face:steel,edge:steel,bevel:.30,
  rise:climb
 })
 // Twin rectangular push-buttons on the left & right flanks near the flat top of the shield housing (matching wos_5.jpg & ewc_51784_5.jpg).
 cover.pushers(8.4,base-.10,out+.25,[1.35,4.1,1.65],steel)

 // Crisp frosted-silver engraved vintage HEUER shield right-side up inside the gleaming polished shield border.
 // Negative rotation.x lifts the -Y (V-tip) end along +Z to match the linear climb(s) slope cleanly!
 claspStampMat??=engraving(17.6,12.8,c=>{
  drawHeuerShield(c,0,0,15.8,11.4,'#7b8087',.044)
 },0xdfe2e5)
 const decY=4.25,decH=base+1.69+climb(decY)
 const decMesh=new T.Mesh(new T.PlaneGeometry(17.6,12.8),claspStampMat)
 decMesh.receiveShadow=true
 decMesh.rotation.x=-Math.atan(1.35/15.0)
 cover.mount(decY,decH).add(decMesh)
}

function buildBand(root:T.Group,a:number,b:number){
 const {outer,lining}=getStrapMaterials()
 buildStrap(root,{
  path:new BandPath(wristCurve(a,b,BAR.y,BAR.z,1.5)),
  width:21.8,buckleWidth:18.0,thick:3.30,padding:.40,round:.36,rolled:true,taper:46,
  material:outer,lining,
  loops:[],
  holes:{pitch:6.5,from:-CLASP_PEG_AT,before:4,after:2,shape:()=>new T.CircleGeometry(.85,24)},
  buckle:{metal:steel,bow:()=>0,bar:4.2,depth:1.6,bent:{at:CLASP_PEG_AT,build:heuerBuckle}},
  deployant:{metal:steel,matt:steelFrosted,folds:1,length:35,buttons:false}
 })
}

/* ---------- Main Entry ---------- */

export function monaco(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildBack(root)
 buildDial(root)
 buildCrystal(root)
 fitBand(root,a,b,(band,a,b)=>buildBand(band,a,b))
 return root
}

export const models:Models={
 'tag-heuer-monaco-calibre-11':monaco
}
