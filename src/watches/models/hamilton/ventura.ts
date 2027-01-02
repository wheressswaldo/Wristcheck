import * as T from 'three'
import {engraving} from '../../clasp.ts'
import type {Piece} from '../../clasp.ts'
import {box,coin,facets,flutes,grid,groupAt,handAt,mirror,polar,put,slab} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {NAME as HAMILTON_NAME} from '../../print/murph-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'

const {PI:pi,abs,cos,hypot,max,min,sin,sqrt}=Math

// Hamilton Ventura Quartz H24411732 (32.3 x 50.3 x 9.27 mm, 17 mm lugs tapering to 16 mm butterfly deployant).
// The watch case and strap are centred at world x = 0 (photo x = 996.0, y = 993.0 at 29.08 px/mm).
// Inside `head` (shifted +PINION_X = +1.186 mm), all shield, dial, marker and hand coordinates are pinion-centred.
// Caseback medallion sits at z = 0; domed mineral crystal peaks at z = 9.27 mm.

const steel=metal('steel','polish')

const PINION_X=1.186
const TOP=8.75
const DIAL_Z=6.05
const ARCH_DROP=1.20
const crestZ=(y:number)=>TOP-ARCH_DROP*(y/18)**2

/* ---------- Shield Plan Contours (CCW, symmetric across Y = 0, in pinion coords) ---------- */

function cubic(p0:Pair,p1:Pair,p2:Pair,p3:Pair,n:number):Pair[]{
 const out:Pair[]=[]
 for(let i=0;i<n;i++){
  const t=i/n,u=1-t
  out.push([
   u**3*p0[0]+3*u**2*t*p1[0]+3*u*t**2*p2[0]+t**3*p3[0],
   u**3*p0[1]+3*u**2*t*p1[1]+3*u*t**2*p2[1]+t**3*p3[1],
  ])
 }
 return out
}

function mirrorY(upper:Pair[]):Pair[]{
 const lower:Pair[]=[]
 for(let i=upper.length-2;i>=1;i--)lower.push([upper[i][0],-upper[i][1]])
 return [...upper,...lower]
}

// Inner dial opening: x in [-14.08..+10.06], y in [-15.38..+15.38] with crisp 1h/5h corners
const OPENING:Pair[]=mirrorY([
 ...cubic([10.06,0],[10.06,4.8],[9.58,10.2],[8.72,14.35],28),
 ...cubic([8.72,14.35],[8.60,15.26],[7.72,15.52],[5.70,15.22],16),
 ...cubic([5.70,15.22],[-0.90,14.30],[-8.55,10.05],[-13.55,2.00],36),
 ...cubic([-13.55,2.00],[-13.98,1.15],[-14.08,0.55],[-14.08,0.0],10),
 [-14.08,0.0],
])

// Outer raised shield bezel/case contour: x in [-17.336..+14.964] -> world x in [-16.15..+16.15] (width = 32.30 mm)
// Fitted to <=0.03 mm against measured 02_wn.jpg left/right flanks with strict C1 continuity at 9h.
const SHIELD:Pair[]=mirrorY([
 ...cubic([14.964,0],[15.05,1.80],[12.60,10.40],[10.75,17.05],28),
 ...cubic([10.75,17.05],[10.62,17.98],[10.05,18.28],[8.65,18.22],16),
 ...cubic([8.65,18.22],[-5.00,16.50],[-11.75,11.50],[-16.56,2.00],36),
 ...cubic([-16.56,2.00],[-17.02,1.10],[-17.336,0.55],[-17.336,0.0],10),
 [-17.336,0.0],
])

const N=SHIELD.length
const between=(i:number,s:number):Pair=>{
 const [ox,oy]=SHIELD[i%N],[ix,iy]=OPENING[i%N]
 return [ox+(ix-ox)*s,oy+(iy-oy)*s]
}

const BOX={x0:-15,x1:11,y0:-16.5,y1:16.5}

/** Radial sheet filling a closed 2D outline from the pinion outward. */
function sheet(outline:Pair[],rings:number,z:(x:number,y:number,v:number)=>number,uv=false){
 const n=outline.length
 const g=grid(n,rings,(u,v)=>{
  const [x,y]=outline[Math.round(u*n)%n],k=max(v,.001)
  return [x*k,y*k,z(x*k,y*k,v)]
 })
 if(uv){
  const p=g.getAttribute('position'),t=g.getAttribute('uv')
  for(let i=0;i<p.count;i++)t.setXY(i,(p.getX(i)-BOX.x0)/(BOX.x1-BOX.x0),(p.getY(i)-BOX.y0)/(BOX.y1-BOX.y0))
 }
 return g
}

/* ---------- Shield Case & Beveled Bezel (softly barrel-curved outer flank) ---------- */

function caseSection(y:number):Pair[]{
 const t=crestZ(y)
 const b=.48+.20*(y/18)**2
 const h=t-b
 return [
  [.42,b+.04],[.28,b],[.15,b+.18],[.07,b+h*.14],[.025,b+h*.30],
  [0,b+h*.48],[0,b+h*.62],[.025,b+h*.76],[.08,t-.72],[.15,t-.46],
  [.30,t-.16],[.43,t-.02],[.49,t],[.57,t-.04],
  [.78,t-.34],[.95,t-.58],[.99,t-.62],
  [1.005,DIAL_Z+.06],[1.015,DIAL_Z-.18],
 ]
}
const ROWS=caseSection(0).length

function buildShieldCase(root:T.Object3D){
 put(root,grid(N,(ROWS-1)*2,(u,v)=>{
  const i=Math.round(u*N)%N,at=v*(ROWS-1),j=min(ROWS-2,Math.floor(at)),f=at-j
  const [,iy]=between(i,.35),rows=caseSection(iy)
  const [s0,z0]=rows[j],[s1,z1]=rows[j+1]
  const [x,y]=between(i,s0+(s1-s0)*f)
  return [x,y,z0+(z1-z0)*f]
 }),steel)
}

/* ---------- Asymmetrical 3-Step Planar Terraced Wing Lugs ---------- */

function quadCurve(p0:Pair,p1:Pair,p2:Pair){
 const c0=p0[0],c1=2*p1[0]-.5*(p0[0]+p2[0]),c2=p2[0]
 const d0=p0[1],d1=2*p1[1]-.5*(p0[1]+p2[1]),d2=p2[1]
 return (x:number)=>{
  let t=max(0,min(1,(x-c0)/(c2-c0)))
  for(let k=0;k<3;k++){
   const xt=(1-t)**2*c0+2*(1-t)*t*c1+t**2*c2
   const dxt=2*(1-t)*(c1-c0)+2*t*(c2-c1)
   if(abs(dxt)>1e-6)t=max(0,min(1,t-(xt-x)/dxt))
  }
  return (1-t)**2*d0+2*(1-t)*t*d1+t**2*d2
 }
}

// All three terraces share one continuous flush vertical mirror-polished left wall at LUG_X0 = -11.20.
const LUG_X0=-11.20
const LUG_X1=8.85
const lugY0=quadCurve([LUG_X0,9.75],[-2.5,14.2],[LUG_X1,15.5])
const lugY1=quadCurve([LUG_X0,15.05],[-1.75,19.35],[LUG_X1,20.00])
const lugY2=quadCurve([LUG_X0,17.65],[-1.75,21.95],[LUG_X1,22.35])
const lugY3=quadCurve([LUG_X0,20.15],[-6.55,22.80],[-1.75,25.15])

/**
 * Watertight planar sloped step-ledge terrace with crisp chamfered outer nose and sharp step risers
 * (matching the sleek flat-stepped Art Deco fenders in 02_wn.jpg, 07_exq.jpg, and 13_wn.jpg).
 */
function buildTerrace(
 root:T.Object3D,
 x0:number,x1:number,
 yIn:(x:number)=>number,
 yOut:(x:number)=>number,
 zBot:(x:number,y:number)=>number,
 zTop:(x:number,y:number)=>number,
 sy:1|-1,
 roundRight=0,
){
 const nx=48
 // Crisp planar gently-sloped ledge: flat bottom, clean vertical back, sleek gently sloping top plane
 // from s=0 (1.00) to s=0.90 (0.93), tight 0.14 mm chamfered front nose, sharp vertical step riser.
 const prof:Pair[]=[
  [1,.04],[.97,0],[.03,0],[0,.04],
  [0,.99],[.04,1.00],[.45,.97],[.88,.93],[.95,.88],[.99,.80],[1,.72],[1,.04],
 ]
 const np=prof.length
 const evalYOut=(x:number)=>{
  let y=yOut(x)
  if(roundRight>0&&x>x1-roundRight){
   const f=(x-(x1-roundRight))/roundRight
   y-=roundRight*.45*(1-sqrt(max(0,1-f*f)))
  }
  return y
 }
 const ptAt=(u:number,v:number):Point=>{
  const x=x0+(x1-x0)*u
  const at=v*(np-1),j=min(np-2,Math.floor(at)),f=at-j
  const [s0,t0]=prof[j],[s1,t1]=prof[j+1]
  const s=s0+(s1-s0)*f,t=t0+(t1-t0)*f
  const yi=yIn(x),yo=evalYOut(x),y=yi+(yo-yi)*s
  const zb=zBot(x,y),zt=zTop(x,y)
  return [x,sy*y,zb+(zt-zb)*t]
 }
 put(root,grid(nx,(np-1)*2,(u,v)=>sy===1?ptAt(u,v):ptAt(1-u,v)),steel)
 for(const end of [0,1] as const){
  const x=end===0?x0:x1
  const yi=yIn(x),yo=evalYOut(x),ym=.5*(yi+yo)
  const zm=.5*(zBot(x,ym)+zTop(x,ym))
  const capPt=(a:number,r:number):Point=>{
   const p=ptAt(end,a)
   return [x,sy*ym+(p[1]-sy*ym)*r,zm+(p[2]-zm)*r]
  }
  const flip=(end===0)!==(sy===-1)
  put(root,grid((np-1)*2,4,(u,v)=>capPt(flip?1-u:u,max(v,.002))),steel)
 }
}

function buildTerracedLugs(root:T.Object3D){
 // Strap sits centred at world x = 0 -> in head coords x in [-9.69..+7.31] (17 mm wide).
 // Clean integrated rear lug underside:
 // - Terrace 1 forms the solid flush caseback apron (z = 0.50) seamlessly up to lugY1(x).
 // - Left lug ear [LUG_X0..-9.72] and right lug ear [+7.34..LUG_X1] extend flush at z = 0.50 along
 //   the exact lugY0..lugY2 contours, framing a neat integrated rectangular strap pocket (z = 2.50 ceiling)
 //   with zero protruding boxes or jagged rear fins.
 for(const sy of [1,-1] as const){
  // Terrace 1 (innermost planar ledge, solid flush underside down to z = 0.50)
  buildTerrace(
   root,LUG_X0,LUG_X1,
   x=>lugY0(x),
   x=>lugY1(x),
   (_,y)=>.50+.10*max(0,(y-10)/12),
   (_,y)=>6.05-.95*max(0,(y-14.0)/10),
   sy,.12,
  )
  // Terrace 2 (middle planar ledge, flush ceiling z = 2.50 over the strap pocket; sharp right corner)
  buildTerrace(
   root,LUG_X0,LUG_X1,
   x=>lugY1(x)-.25,
   x=>lugY2(x),
   ()=>2.50,
   (_,y)=>5.00-.90*max(0,(y-17.2)/8),
   sy,.14,
  )
  // Terrace 3 (outermost planar ledge, LEFT HALF ONLY [LUG_X0..-1.75], sweeps smoothly to L2L = 50.3 mm)
  buildTerrace(
   root,LUG_X0,-1.75,
   x=>lugY2(x)-.25,
   x=>lugY3(x),
   ()=>2.35,
   (_,y)=>3.95-.80*max(0,(y-20.1)/6),
   sy,0,
  )
  // Integrated contour-matched left & right lug ear cheeks (flush z = 0.50..2.65 along exact terrace contours)
  buildTerrace(
   root,LUG_X0,-9.72,
   x=>lugY1(x)-.5,
   x=>lugY3(x)-.08,
   ()=>.52,
   ()=>2.70,
   sy,0,
  )
  buildTerrace(
   root,7.34,LUG_X1,
   x=>lugY1(x)-.5,
   x=>lugY2(x)-.08,
   ()=>.52,
   ()=>2.70,
   sy,.14,
  )

  // Recessed spring-bar lug-pin holes on BOTH the left flank (LUG_X0) and crown-side right ear (LUG_X1)
  const holeL=groupAt(root,LUG_X0-.01,sy*20.6,1.65)
  holeL.rotation.y=-pi/2
  put(holeL,polar([[.52,0],[.46,.04],[0,.04]]),MAT.darkVoid)

  const holeR=groupAt(root,LUG_X1+.01,sy*20.6,1.65)
  holeR.rotation.y=pi/2
  put(holeR,polar([[.52,0],[.46,.04],[0,.04]]),MAT.darkVoid)

  // Spring bar anchored cleanly inside the left and right lug ears (world x = 0 -> head x = -PINION_X)
  const bar=put(root,new T.CylinderGeometry(.55,.55,17.8,16),steel,-PINION_X,sy*20.6,1.65)
  bar.rotation.z=pi/2
 }
}

/* ---------- Caseback (mirror-polished shield plate + 3 screws + 22 mm circular H medallion) ---------- */

let backTexMat:T.Material|undefined
function getBackEngraving(){
 // engraving(22.4, 22.4) centres (0, 0) in mm! Matches 14_wn.jpg (~22 mm medallion, ~70% of back height):
 // - Upper semicircular frosted field (r = 6.9 mm) with tall bright mirror-polished negative-space 'H' (~5.4 mm tall)
 // - 'HAMILTON' directly below diameter
 // - Continuous clockwise perimeter text: H244110 at 12h, WATER RESISTANT right, STAINLESS STEEL at 6h,
 //   955.412 at 7:30, circular H hallmark at 8:30, SWISS MADE at 10:30!
 return backTexMat??=engraving(22.4,22.4,c=>{
  c.strokeStyle='rgba(58,62,68,.52)';c.lineWidth=.16
  c.beginPath();c.arc(0,0,10.25,0,2*pi);c.stroke()
  c.beginPath();c.arc(0,0,7.15,0,2*pi);c.stroke()

  // Upper semicircular frosted fill (leaving the rest of the polished steel medallion bright mirror silver)
  c.fillStyle='rgba(120,126,134,.62)'
  c.beginPath()
  c.arc(0,0,6.95,pi,2*pi)
  c.closePath()
  c.fill()

  // Tall bright mirror-polished negative-space 'H' cut out of the upper frosted semicircle
  c.globalCompositeOperation='destination-out'
  c.fillStyle='#000'
  c.fillRect(-1.95,-5.50,.84,4.70)
  c.fillRect(1.11,-5.50,.84,4.70)
  c.fillRect(-1.95,-3.55,3.90,.82)
  c.globalCompositeOperation='source-over'

  // HAMILTON directly below the flat diameter of the frosted semicircle
  c.save()
  c.translate(0,1.65)
  c.scale(.78,.78)
  c.translate(0,5.923)
  c.fillStyle='rgba(42,46,52,.92)'
  c.fill(new Path2D(HAMILTON_NAME),'evenodd')
  c.restore()

  // Continuous clockwise perimeter engraving starting at a0 = -74 deg (~9:30) so:
  //   SWISS MADE -> ~10:00..11:15
  //   H244110    -> 12:00 (0 deg!)
  //   WATER RESISTANT 5 BAR/72.5 PSI -> 1:00..5:00
  //   STAINLESS STEEL -> 6:00 (180 deg!)
  //   955.412    -> 7:30
  //   [circle-H] -> 8:30 (-100 deg!)
  const text='SWISS MADE - H244110 - WATER RESISTANT 5 BAR/72.5 PSI - STAINLESS STEEL - 955.412 - '
  c.font='600 0.96px "Helvetica Neue", Arial, sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='rgba(44,48,54,.88)'
  const r=8.70
  const widths=[...text].map(ch=>c.measureText(ch).width+.11)
  const total=widths.reduce((a,b)=>a+b,0)
  const avail=2*pi*r*(338/360)
  const stretch=avail/total
  const a0=-74*pi/180
  let acc=0
  for(let i=0;i<text.length;i++){
   const w=widths[i]*stretch
   const a=a0+(acc+w/2)/r
   c.save()
   c.rotate(a)
   c.translate(0,-r)
   c.fillText(text[i],0,0)
   c.restore()
   acc+=w
  }
  // Small circular H hallmark emblem centered cleanly in the 22 deg gap at ~8:45 (-96 deg)
  const ea=a0-11*pi/180
  c.save()
  c.rotate(ea)
  c.translate(0,-r)
  c.strokeStyle='rgba(44,48,54,.88)';c.lineWidth=.14
  c.beginPath();c.arc(0,0,.64,0,2*pi);c.stroke()
  c.fillStyle='rgba(44,48,54,.88)'
  c.fillRect(-.28,-.32,.13,.64)
  c.fillRect(.15,-.32,.13,.64)
  c.fillRect(-.28,-.06,.56,.12)
  c.restore()
 },0xffffff)
}

function buildBack(root:T.Object3D){
 // Mirror-polished stainless steel shield backplate (matching 14_wn.jpg)
 const floorPts:Pair[]=SHIELD.map((_,i):Pair=>{
  const [x,y]=between(i,.34)
  return [-x,y]
 }).reverse()
 const floor=sheet(floorPts,16,(_,y)=>-(.48+.20*(y/18)**2))
 put(root,floor,steel).rotation.y=pi

 // Backplate group at z = 0.45 rotated pi about Y: local +Z points world -Z.
 // Enlarged 22.0 mm mirror-polished circular medallion (local z = 0.440 -> world z = 0.010; engraving at world z = 0.004 > 0).
 const back=groupAt(root,0,0,.45);back.rotation.y=pi
 const med=groupAt(back,PINION_X,0,0)
 put(med,polar([[11.1,0],[10.95,.31],[10.55,.44],[0,.44]]),steel)
 put(med,new T.PlaneGeometry(22.4,22.4),getBackEngraving(),0,0,.446)

 // Three countersunk screws (9h tip and top/bottom lug corners; no 4th screw at 3h next to crown!)
 const screws:Pair[]=[
  [13.4,0],
  [-8.0,15.0],
  [-8.0,-15.0],
 ]
 for(const [sx,sy] of screws){
  const seat=groupAt(back,sx,sy,.05)
  put(seat,polar([[.85,0],[.78,.04],[.72,0]]),MAT.darkVoid)
  put(seat,polar([[.70,0],[.66,.12],[.56,.16],[0,.17]]),steel)
  box(seat,MAT.darkVoid,0,0,.17,1.05,.16,.04,.01).rotation.z=(sx+sy)*.17
 }
}

/* ---------- Dial, Electric Pulse Wave, Wordmark & 13 Applied Silver Beads ---------- */

const BEADS:{hour:number;deg:number;r:number;ray:boolean}[]=[
 {hour:12,deg:0,r:11.13,ray:true},
 {hour:12,deg:0,r:12.45,ray:false},
 {hour:1,deg:29.8,r:15.18,ray:true},
 {hour:2,deg:60,r:10.13,ray:true},
 {hour:3,deg:90,r:8.97,ray:false},
 {hour:4,deg:120,r:10.13,ray:true},
 {hour:5,deg:150.2,r:15.18,ray:true},
 {hour:6,deg:180,r:12.45,ray:true},
 {hour:7,deg:210,r:10.85,ray:true},
 {hour:8,deg:240,r:11.02,ray:true},
 {hour:9,deg:270,r:12.78,ray:false},
 {hour:10,deg:300,r:11.02,ray:true},
 {hour:11,deg:330,r:10.85,ray:true},
]

let dialMat:T.MeshStandardMaterial|undefined
function getDialMaterial(){
 return dialMat??=sharedStd({
  roughness:.24,metalness:.06,envMapIntensity:.45,side:T.DoubleSide,
  map:canvasTex(2048,2048,c=>{
   const W=2048,H=2048
   c.fillStyle='#0b0c0d'
   c.fillRect(0,0,W,H)
   const grad=c.createRadialGradient(W*.52,H*.48,10,W*.52,H*.48,W*.55)
   grad.addColorStop(0,'rgba(255,255,255,.025)')
   grad.addColorStop(1,'rgba(0,0,0,.04)')
   c.fillStyle=grad;c.fillRect(0,0,W,H)

   const sx=W/(BOX.x1-BOX.x0),sy=H/(BOX.y1-BOX.y0)
   c.save()
   c.translate(-BOX.x0*sx,BOX.y1*sy)
   c.scale(sx,-sy)

   // 1. Ten crisp bright white-silver radial hour rays (all starting at r = 7.00 mm out to each bead)
   c.strokeStyle='#f2f5f8'
   c.lineWidth=.14
   c.lineCap='butt'
   for(const b of BEADS){
    if(!b.ray)continue
    const rad=b.deg*pi/180
    const dx=sin(rad),dy=cos(rad)
    const r0=7.00,r1=b.r-.60
    c.beginPath()
    c.moveTo(dx*r0,dy*r0)
    c.lineTo(dx*r1,dy*r1)
    c.stroke()
   }

   // 2. Iconic 9h-to-3h electric pulse zig-zag wave (11 cycles starting downward at x = -4.90..+4.89 mm)
   c.strokeStyle='#f4f7fa'
   c.lineWidth=.145
   c.lineJoin='miter'
   c.miterLimit=6
   c.beginPath()
   c.moveTo(-12.14,0)
   const period=.89,half=period/2,amp=1.08
   const xStart=-4.90
   c.lineTo(xStart,0)
   for(let i=0;i<22;i++){
    const x=xStart+half/2+i*half
    const y=i%2===0?-amp:amp
    c.lineTo(x,y)
   }
   c.lineTo(xStart+22*half,0)
   c.lineTo(8.32,0)
   c.stroke()

   // 3. Bold bright white-silver HAMILTON wordmark centered at y = 3.60 mm (~0.6 mm clear of seconds tail)
   c.save()
   c.translate(.04,3.60)
   c.scale(.55,-.55)
   c.translate(0,5.923)
   const namePath=new Path2D(HAMILTON_NAME)
   c.fillStyle='#ffffff'
   c.fill(namePath,'evenodd')
   c.strokeStyle='#ffffff'
   c.lineWidth=.08
   c.lineJoin='round'
   c.stroke(namePath)
   c.restore()

   c.restore()
  }),
 })
}

function buildDial(root:T.Object3D){
 put(root,sheet(OPENING,24,()=>DIAL_Z,true),getDialMaterial()).receiveShadow=true

 // 13 applied polished 3D silver spherical beads (~1.34 mm diameter, hairline gap between 12h stacked pair)
 const beadGeo=new T.SphereGeometry(.67,18,14)
 beadGeo.scale(1,1,.68)
 for(const b of BEADS){
  const rad=b.deg*pi/180
  put(root,beadGeo,steel,sin(rad)*b.r,cos(rad)*b.r,DIAL_Z+.06)
 }
}

/* ---------- High-Contrast Faceted Dauphine Hands & Trumpet-Tail Seconds Hand ---------- */

function dauphine(parent:T.Object3D,tip:number,tail:number,halfW:number,ridgeH:number,edgeH:number){
 // Steeper diamond-cut longitudinal facets catch bright gleaming silver reflections instead of flat dark grey.
 const apex:Point=[0,tip,edgeH]
 const butt:Point=[0,-tail,edgeH]
 const midR:Point=[halfW,-.25,edgeH]
 const midL:Point=[-halfW,-.25,edgeH]
 const ridge:Point=[0,-.25,ridgeH]
 facets(parent,[
  [ridge,midR,apex],
  [ridge,apex,midL],
  [ridge,butt,midR],
  [ridge,midL,butt],
  [midR,midL,apex],
  [midL,midR,butt],
 ],steel)
 coin(parent,steel,.68,0,ridgeH+.04)
}

function buildHands(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z)

 // Default 10:09:34 pose matching reference photo 02_wn.jpg
 const hour=handAt(p,'hour',.28,-305.4*pi/180)
 dauphine(hour,5.95,2.02,1.04,.40,.04)

 const minute=handAt(p,'minute',.74,-55.5*pi/180)
 dauphine(minute,9.12,1.95,.74,.36,.04)

 // Slender needle seconds hand with spear arrowhead tip, slim concave trumpet counterbalance (-2.80 mm),
 // and wide flat polished hub ring (~1.30 mm dia) with central pin (matching 08_wn.jpg).
 const sec=handAt(p,'seconds',1.16,-202.3*pi/180)
 const secOutline=mirror([
  [.03,8.75],
  [.20,7.55],
  [.06,7.15],
  [.075,0],
  [.08,-.70],
  [.095,-1.55],
  [.16,-2.25],
  [.32,-2.66],
  [.40,-2.80],
  [.22,-2.72],
  [.001,-2.68],
 ])
 slab(sec,secOutline,steel,0,.06,.015)
 // Wide flat hub ring (r = 0.65 mm -> Ø 1.30 mm) + subtle inner groove + central pin (top = DIAL_Z + 1.16 + 0.22 = 7.43)
 put(sec,polar([[.65,-.04],[.65,.11],[.58,.15],[.30,.15],[.26,.11],[0,.11]]),steel)
 put(sec,polar([[.24,.10],[.24,.19],[.16,.22],[0,.22]]),steel)
}

/* ---------- Domed Shield Mineral Crystal ---------- */

function buildCrystal(root:T.Object3D){
 // Gentle ~1.12 mm mineral crystal camber above the bezel seat (8.75 - 0.60 + 1.12 = 9.27 mm exact height)
 const glassZ=(x:number,y:number)=>{
  let near=99,soft=0
  for(const [ex,ey] of OPENING){
   const d=hypot(x-ex,y-ey)
   if(d<near)near=d
   soft+=Math.exp(-d*1.4)
  }
  const d=max(0,min(near,-Math.log(soft)/1.4+.7))
  const k=1-min(1,d/7.8)
  const seat=crestZ(y)-.60
  return seat+1.12*(1-k*k)
 }
 put(root,sheet(OPENING,30,glassZ),MAT.crystal).renderOrder=1
}

/* ---------- Double-Beaded 16-Flute Knurled Crown with Stamped 'H' ---------- */

let crownCapMat:T.Material|undefined
const getCrownMark=()=>crownCapMat??=engraving(2.6,2.6,c=>{
 c.fillStyle='rgba(40,44,50,.90)'
 c.fillRect(-.56,-.72,.26,1.44)
 c.fillRect(.30,-.72,.26,1.44)
 c.fillRect(-.56,-.13,1.12,.26)
},0xffffff)

function buildCrown(root:T.Object3D){
 const crown=groupAt(root,15.04,0,4.55)
 crown.rotation.y=pi/2
 put(crown,polar([[1.0,-.8],[1.0,.18]]),steel)
 flutes(crown,16,[
  {valley:[1.58,.15],ridge:[1.74,.15]},
  {valley:[1.90,.42],ridge:[2.16,.42]},
  {valley:[1.96,.92],ridge:[2.20,.92]},
  {valley:[1.66,1.16],ridge:[1.80,1.16]},
  {valley:[1.66,1.32],ridge:[1.80,1.32]},
  {valley:[1.96,1.56],ridge:[2.20,1.56]},
  {valley:[1.88,2.06],ridge:[2.14,2.06]},
  {valley:[1.54,2.30],ridge:[1.70,2.30]},
 ],steel)
 put(crown,polar([[1.64,2.28],[1.44,2.50],[.98,2.62],[0,2.65]]),steel)
 put(crown,new T.PlaneGeometry(2.6,2.6),getCrownMark(),0,0,2.66)
}

/* ---------- Glossy Organic Teju-Lizard Leather Strap & Butterfly Deployant Clasp ---------- */

let lizardMat:T.MeshStandardMaterial|undefined
let keeperMat:T.MeshStandardMaterial|undefined
let liningMat:T.Material|undefined
let claspMarkMat:T.Material|undefined

function makeLizardTextures(seedVal:number,repY:number){
 const paint=(relief:boolean)=>canvasTex(512,1024,c=>{
  c.fillStyle=relief?'#7a7a7a':'#0d0e11'
  c.fillRect(0,0,512,1024)
  const rand=seeded(seedVal)
  // Organically varied glossy teju-lizard scales: wider rectangular central plates, smaller oval edge scales
  const rows=68,rowH=1024/rows
  for(let r=0;r<rows;r++){
   const y=r*rowH
   // Build variable-width columns spanning x in [36..476]
   let x=36+(rand()-.5)*8
   while(x<470){
    const centerBias=1-abs((x+30-256)/220) // larger scales in center of strap, tighter near edges
    const colW=36+centerBias*38+(rand()-.5)*14
    const w=min(colW*.88,476-x)
    const h=rowH*(.74+rand()*.12)
    if(w>10){
     c.fillStyle=relief?'#141414':'#040507'
     c.beginPath();c.roundRect(x-1.6,y-.8,w+3.2,h+1.6,4.5);c.fill()
     const v=relief?Math.round(192+rand()*54):Math.round(24+rand()*18)
     c.fillStyle=relief?`rgb(${v},${v},${v})`:`rgb(${v},${v+1},${v+4})`
     c.beginPath();c.roundRect(x,y,w,h,4.2);c.fill()
     if(!relief){
      c.fillStyle='rgba(255,255,255,.12)'
      c.beginPath();c.roundRect(x+3,y+1.2,max(2,w-6),2.0,1);c.fill()
     }
    }
    x+=colW
   }
  }
  // Crisp tone-on-tone edge stitching along both strap flanks
  for(const sx of [26,486]){
   for(let y=0;y<1024;y+=42){
    c.fillStyle=relief?'#282828':'#040507'
    c.fillRect(sx-3.5,y,7,42)
    c.strokeStyle=relief?'#e0e0e0':'#282b32'
    c.lineWidth=5.5;c.lineCap='round'
    c.beginPath();c.moveTo(sx-1.5,y+7);c.lineTo(sx+1.5,y+33);c.stroke()
   }
  }
 })
 const map=paint(false),bumpMap=paint(true)
 bumpMap.colorSpace=T.NoColorSpace
 for(const t of [map,bumpMap]){t.wrapS=T.RepeatWrapping;t.wrapT=T.RepeatWrapping;t.repeat.set(1,repY)}
 return sharedStd({map,bumpMap,bumpScale:.90,roughness:.20,metalness:.06,envMapIntensity:.78,side:T.DoubleSide})
}

const getLizardLeather=()=>lizardMat??=makeLizardTextures(1957,1.8)
// Dedicated finer-tiled lizard leather for keepers so their 4.4 mm UV span shows crisp glossy scales!
const getKeeperLeather=()=>keeperMat??=makeLizardTextures(1958,6.5)
const getLining=()=>liningMat??=sharedStd({color:0xc9b99e,roughness:.76,envMapIntensity:.32,side:T.DoubleSide})

const getClaspMark=()=>claspMarkMat??=engraving(13.6,3.8,c=>{
 c.save()
 c.scale(.96,.96)
 c.translate(0,5.923)
 c.fillStyle='rgba(36,40,46,.92)'
 c.fill(new Path2D(HAMILTON_NAME),'evenodd')
 c.restore()
},0xffffff)

/**
 * Strongly barrel-cambered mirror-polished Hamilton butterfly deployant collar centred directly
 * over the deployant push-buttons (s = -5.0) with a stepped rear hinge transition collar and
 * bold 13.4 mm engraved HAMILTON (matching 14_wn.jpg).
 */
function hamiltonClaspBridge(cover:Piece,inner:number,base:number){
 const outer=inner+1.45
 const sMid=-5.0,halfL=4.5
 const seat=cover.mount(sMid,base-.30)
 // Strong cylindrical barrel camber across s so polished steel reflects bright silver highlights from every angle!
 const arch=new T.Shape()
 arch.moveTo(-halfL,2.48)
 arch.lineTo(-halfL,3.00)
 arch.bezierCurveTo(-halfL,3.78,-halfL*.42,4.18,0,4.18)
 arch.bezierCurveTo(halfL*.42,4.18,halfL,3.78,halfL,3.00)
 arch.lineTo(halfL,2.48)
 arch.closePath()
 const topCap=new T.ExtrudeGeometry(arch,{
  depth:2*outer-.76,bevelThickness:.38,bevelSize:.38,bevelOffset:-.38,bevelSegments:6,curveSegments:28,
 })
 topCap.translate(0,0,-(outer-.38))
 topCap.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0)))
 put(seat,topCap,steel)

 // Stepped narrower polished hinge transition collar on the 6h side (matching 14_wn.jpg)
 box(seat,steel,0,halfL+.85,2.90,2*inner-.4,1.7,.95,.22)

 // Left & right contoured side skirts connecting the barrel collar smoothly down to the push-buttons
 for(const sx of [-1,1] as const){
  box(seat,steel,sx*(inner+.72),0,1.50,1.45,2*halfL-.6,3.25,.26)
 }
 // Wide 13.4 mm engraved HAMILTON centered on the gleaming barrel crest
 cover.decal(getClaspMark(),13.4,3.6,sMid,base+3.92)
}

export function venturaQuartz(a:number,b:number){
 const root=new T.Group()
 // Watch head shifted +PINION_X so case body [-16.15..+16.15] and strap [-8.5..+8.5] sit dead-centre at x = 0.
 const head=groupAt(root,PINION_X,0,0)
 buildShieldCase(head)
 buildTerracedLugs(head)
 buildBack(head)
 buildDial(head)
 buildHands(head)
 buildCrystal(head)
 buildCrown(head)

 const material=getLizardLeather()
 const keeperMaterial=getKeeperLeather()
 const lining=getLining()
 fitBand(root,a,b,(band,a,b)=>{
  buildStrap(band,{
   path:new BandPath(wristCurve(a,b,20.6,1.65,1.4)),
   width:17,buckleWidth:16,thick:2.5,padding:.45,rolled:true,
   material,lining,
   holes:{pitch:6.5,from:-5.0,before:3,after:2,shape:()=>new T.CircleGeometry(.72,20)},
   keepers:[{at:15.5,length:4.4,thick:.65},{at:22.0,length:4.4,thick:.65}],
   buckle:{metal:steel,bow:()=>0,bar:4.2,depth:1.6,loop:keeperMaterial,bent:{at:-5.0,build:hamiltonClaspBridge}},
   deployant:{metal:steel,matt:metal('steel','satin'),folds:2,length:34,buttons:true},
  })
 })
 return root
}

export const models:Models={
 'hamilton-ventura-quartz':venturaQuartz,
}
