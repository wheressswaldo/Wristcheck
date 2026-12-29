import * as T from 'three'
import {calendarTex,figures} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {pathRecess} from '../../engraving.ts'
import {coin,facets,facing,flutes,grid,groupAt,handAt,polar,put,shapeWithHoles,tau} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,needsPaint,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {layPattern,preparePattern} from '../../patterns.ts'
import {WATER_RESISTANT} from '../../print/bambino-38-print.ts'
import {AUTOMATIC,CREST,NAME,RED,SHADE} from '../../print/orient-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models,Prepare} from '../../index.ts'

const {sin,cos,PI:pi,min,max,hypot,sqrt,atan}=Math
const {lerp}=T.MathUtils
const {steel,steelSatin}=MAT
const handMetal=metal('steel','hand')
const soft=metal('steel','soft')

// Orient Bambino 38 (Version 7), RA-AC0M03S30B (38.4 × 44.0 × 12.5 mm, 20 mm lugs, Cal. F6724).
// Plan measured on Orient Watch USA's straight-on cutout (1600×1067, 16.514 px/mm) and dealer macros;
// profile heights, flared signed crown, snap-on exhibition caseback, and buckle from Orient Watch USA & Gnomon macros.

const BAND=19.20,DIAL=16.30,CROWN_Z=5.30
/** Gently domed dial: nearly level across the center and curving down cleanly toward the crystal rim. */
const TOP=8.65,DROP=1.05,BEND=2.5
const dome=(r:number)=>TOP-DROP*(min(r,DIAL)/DIAL)**BEND
const slope=(r:number)=>DROP*BEND/DIAL*(min(r,DIAL)/DIAL)**(BEND-1)

/** Seat a part tangent to the domed dial at radius `r` and clock hour `hour` (+Y points outward). */
function seat(root:T.Object3D,r:number,hour:number){
 const t=hour*pi/6,turn=groupAt(root,r*sin(t),r*cos(t),dome(r),-t)
 const g=groupAt(turn)
 g.rotation.x=-atan(slope(r))
 return g
}

function paintCrest(c:CanvasRenderingContext2D){
 c.fill(new Path2D(CREST),'evenodd')
 c.globalCompositeOperation='destination-out'
 c.fill(new Path2D(SHADE),'evenodd')
 c.fill(new Path2D(RED),'evenodd')
 c.globalCompositeOperation='source-over'
}

/* ---------- Case, Lugs, Stepped Bezel & Signed Flared Crown ---------- */

const lugEdge=traced([[10.5,16.04],[11.5,15.37],[12.5,14.71],[13.8,13.96],[15.2,13.43],[17.0,12.95],[19.0,12.44],[20.5,12.04],[22.0,11.45]])
const lugTop=traced([[0,7.15],[13.5,7.15],[15.8,7.06],[17.5,6.82],[19.2,6.20],[20.8,4.85],[21.6,3.75],[22.0,2.85]])
const lugFloor=traced([[0,3.25],[13.5,3.25],[16.5,3.05],[18.2,2.50],[19.8,1.55],[21.2,1.15],[22.0,1.22]])

const crownCrest=once(()=>engraving(4.3,4.3,c=>{
 c.scale(.86,.86);c.translate(0,7.55)
 c.fillStyle='rgba(62,64,68,.92)'
 paintCrest(c)
}))

function buildCrown(root:T.Object3D){
 // Flared cupcake crown (6.40 mm diam, extending 2.44 mm past the 19.20 mm midcase) with recessed Orient crest.
 const crown=groupAt(root,18.75,0,CROWN_Z)
 crown.rotation.y=pi/2
 put(crown,polar([[1.85,-.2],[1.90,.42],[2.15,.60],[2.92,1.08]]),steelSatin)
 flutes(crown,36,[
  {valley:[2.92,1.06],ridge:[2.92,1.06]},
  {valley:[2.96,1.22],ridge:[3.18,1.26]},
  {valley:[3.00,2.22],ridge:[3.20,2.18]},
  {valley:[2.94,2.34],ridge:[2.94,2.34]}
 ],steel)
 // Raised polished bezel lip framing the slightly domed engraved crest medallion (tip at z = 2.89 -> x = 21.64 mm).
 put(crown,polar([[2.94,2.34],[2.80,2.52],[2.56,2.74],[2.42,2.80],[2.30,2.75],[2.18,2.80],[1.50,2.86],[.01,2.89]]),steel)
 put(crown,new T.CircleGeometry(2.12,48),crownCrest(),0,0,2.895)
}

function buildCase(root:T.Object3D){
 // Midcase: polished upper chamfer, horizontally satin-brushed flank, polished lower tuck; flat behind crown.
 const side:Pair[]=[
  [17.95,7.25],[18.98,7.25],[19.14,7.12],[BAND,6.85],
  [BAND,3.45],
  [19.12,3.22],[18.92,3.05],[17.70,2.95]
 ]
 for(const [from,to,material] of [[0,3,steel],[3,4,steelSatin],[4,7,steel]] as const)
  put(root,facing(grid(320,to-from,(u,v)=>{
   const [r,z]=side[Math.round(from+v*(to-from))],t=u*tau
   return [min(18.92,r*sin(t)),r*cos(t),z]
  }),[0,0,from===4?-1:1]),material)

 buildLugs(root,{
  inner:10.04,length:22.0,clip:18.45,tip:.30,rake:.42,bevel:.12,fall:.15,belly:0,
  edge:y=>y<10.5?sqrt(19.20**2-y*y)-.01:lugEdge(y),
  top:lugTop,bottom:lugFloor,face:steel,flank:steelSatin,edgeFinish:steel
 })

 // Mirror-polished stepped bezel: gentle upper slope (~27 deg) catching bright light, rolling down onto midcase groove.
 put(root,polar([
  [17.16,8.45],[17.20,9.02],[17.26,9.15],[17.44,9.18],[17.78,9.10],
  [18.18,8.92],[18.54,8.68],[18.78,8.38],[18.88,8.05],[18.82,7.72],
  [18.60,7.54],[18.40,7.50],[18.36,7.22]
 ]),steel)

 buildCrown(root)
}

/* ---------- Snap-On Exhibition Caseback & Cal. F6724 Movement ---------- */

const backRingMark=once(()=>engraving(30.4,30.4,c=>{
 const ink='rgba(54,56,60,.90)'
 c.fillStyle=ink
 const writeArc=(text:string,mid:number,step:number,r:number,font:string,bottom=false)=>{
  c.font=font;c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<text.length;i++){
   c.save()
   c.rotate(mid+(i-(text.length-1)/2)*(bottom?-step:step))
   c.fillText(text[i],0,bottom?r:-r)
   c.restore()
  }
 }
 // Verified angular placement from Orient Watch USA & Gnomon exhibition caseback photos (back.rotation.y = pi: crown at -X).
 writeArc('STAINLESS STEEL',-.72,.056,13.55,'600 .96px Arial,Helvetica,sans-serif',false)
 writeArc('EPSON',.56,.082,13.55,'700 1.20px Arial,Helvetica,sans-serif',false)
 writeArc('MADE IN THAILAND',1.65,.056,13.55,'600 .96px Arial,Helvetica,sans-serif',false)
 writeArc('F672-UAT0',.0,.062,13.55,'600 .96px Arial,Helvetica,sans-serif',true)
 writeArc('WATER RESISTANT',-2.06,.056,13.55,'600 .96px Arial,Helvetica,sans-serif',false)
}))

const movementPlateMat=once(()=>sharedStd({roughness:.32,metalness:.80,envMapIntensity:.82,map:canvasTex(1024,1024,c=>{
 const R=12.15,S=512/R
 c.translate(512,512);c.scale(S,S)
 // Dark recessed cavity & brushed rhodium-silver Cal. F6724 mainplate/bridges.
 c.fillStyle='#24262a';c.beginPath();c.arc(0,0,R+.2,0,tau);c.fill()
 // Exposed ratchet/winding gear teeth peeking at 10-12h.
 c.fillStyle='#90949a'
 for(let i=0;i<44;i++){
  const a=i*tau/44
  c.save();c.translate(2.5,-4.0);c.rotate(a);c.fillRect(-.22,-5.6,.44,.8);c.restore()
 }
 // Main gear train bridge (upper/center brushed silver plate).
 const bg=c.createRadialGradient(-2,-3,1,0,0,11.5)
 bg.addColorStop(0,'#d4d6d9');bg.addColorStop(.65,'#b8bcc2');bg.addColorStop(1,'#8f9399')
 c.fillStyle=bg
 c.beginPath();c.arc(0,0,11.1,0,tau);c.fill()
 // Cutout recess around balance wheel at lower-right (7-8h on back -> x=+5.5, y=+4.5).
 c.fillStyle='#202226';c.beginPath();c.arc(5.3,4.2,3.8,0,tau);c.fill()
 // Brass balance wheel rim, spokes, hairspring & central ruby shock setting.
 c.strokeStyle='#c9a85c';c.lineWidth=.55
 c.beginPath();c.arc(5.3,4.2,2.75,0,tau);c.stroke()
 c.lineWidth=.22
 for(const a of [0,2.09,4.19]){
  c.beginPath();c.moveTo(5.3,4.2);c.lineTo(5.3+2.6*cos(a),4.2+2.6*sin(a));c.stroke()
 }
 c.strokeStyle='#7a8899';c.lineWidth=.09
 for(const r of [.75,1.05,1.35]){c.beginPath();c.arc(5.3,4.2,r,0,tau);c.stroke()}
 c.fillStyle='#b82a46';c.beginPath();c.arc(5.3,4.2,.48,0,tau);c.fill()
 // Upper automatic bridge crescent with circular brush lines, lightening holes & slotted screws.
 c.strokeStyle='rgba(70,74,80,.55)';c.lineWidth=.14
 c.beginPath();c.arc(0,-1.0,8.2,-pi*.92,-pi*.08);c.stroke()
 c.beginPath();c.arc(0,0,5.2,0,tau);c.stroke()
 // Lightening cutouts on automatic bridge matching 00_orientusa_4.jpg & 24_gn_08.jpg.
 c.fillStyle='#34373d'
 for(const [x,y,r] of [[-4.8,-4.2,1.05],[-1.8,-6.0,1.05],[1.6,-5.8,1.10],[4.8,-4.2,.95]] as const){
  c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 // Steel slotted screws & ruby jewels.
 for(const [x,y,r,ang] of [[6.8,-1.5,1.15,.5],[-7.0,-1.8,1.05,-.6],[4.0,-7.4,.95,.2],[-3.4,-7.6,.90,.9]] as const){
  c.fillStyle='#d9dcdf';c.beginPath();c.arc(x,y,r,0,tau);c.fill()
  c.strokeStyle='#5a5d62';c.lineWidth=.14;c.stroke()
  c.save();c.translate(x,y);c.rotate(ang);c.fillStyle='#2a2c30';c.fillRect(-r*.82,-.14,r*1.64,.28);c.restore()
 }
 c.fillStyle='#b42848'
 for(const [x,y] of [[-2.0,-3.2],[2.6,-2.4]] as const){
  c.beginPath();c.arc(x,y,.52,0,tau);c.fill()
 }
 // Fine radial satin grain over bridges.
 const rand=seeded(6724)
 c.strokeStyle='rgba(255,255,255,.06)';c.lineWidth=.08
 for(let i=0;i<180;i++){
  const a=rand()*tau
  c.beginPath();c.moveTo(0,0);c.lineTo(11.2*cos(a),11.2*sin(a));c.stroke()
 }
})}))

const rotorMat=once(()=>sharedStd({roughness:.28,metalness:.86,envMapIntensity:.92,map:canvasTex(1024,1024,c=>{
 const R=11.1,S=512/R
 c.translate(512,512);c.scale(S,S)
 // Brushed rhodium-silver Cal. F6724 rotor face with fine sunburst wave lines & Orient markings.
 const g=c.createLinearGradient(-R,0,R,R)
 g.addColorStop(0,'#d8dadc');g.addColorStop(.5,'#c4c7cb');g.addColorStop(1,'#e2e4e6')
 c.fillStyle=g;c.fillRect(-R,-R,2*R,2*R)
 // Concentric radial striping pattern in the central fan of the rotor.
 c.strokeStyle='rgba(85,88,94,.36)';c.lineWidth=.11
 for(let i=0;i<90;i++){
  const a=i*tau/90
  c.beginPath();c.moveTo(2.4*cos(a),2.4*sin(a));c.lineTo(9.0*cos(a),9.0*sin(a));c.stroke()
 }
 // Outer smooth rim arc & center hub ring.
 c.strokeStyle='rgba(64,67,72,.58)';c.lineWidth=.16
 c.beginPath();c.arc(0,0,8.75,0,pi);c.stroke()
 c.beginPath();c.arc(0,0,2.55,0,tau);c.stroke()
 // Framed Orient two-lion crest + ORIENT block on lower half of rotor (y = +3.3..+6.8).
 c.fillStyle='#cfd2d6';c.fillRect(-3.45,3.25,6.90,3.55)
 c.strokeStyle='rgba(70,73,78,.72)';c.lineWidth=.15;c.strokeRect(-3.45,3.25,6.90,3.55)
 c.fillStyle='rgba(62,65,70,.86)'
 c.save();c.translate(0,4.55);c.scale(.92,.92);c.translate(0,7.50);paintCrest(c);c.restore()
 c.save();c.translate(0,5.95);c.scale(.94,.94);c.translate(0,5.90);c.fill(new Path2D(NAME),'evenodd');c.restore()
 // F6724 rectangular stamp seated cleanly on solid upper-left shoulder of rotor (clear of kidney cutout).
 c.save();c.translate(-6.75,1.25);c.rotate(.24)
 c.fillStyle='#cfd2d6';c.fillRect(-1.55,-.62,3.10,1.24)
 c.strokeStyle='rgba(64,66,70,.78)';c.lineWidth=.12;c.strokeRect(-1.55,-.62,3.10,1.24)
 c.fillStyle='rgba(52,54,58,.90)';c.font='700 .80px Arial,Helvetica,sans-serif';c.textAlign='center';c.textBaseline='middle'
 c.fillText('F6724',0,.04)
 c.restore()
 // Curved perimeter legend along bottom outer weight arc with wide clean separation (no overlap).
 const arc=(text:string,mid:number,step:number,r:number)=>{
  c.font='700 .70px Arial,Helvetica,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='rgba(54,56,60,.88)'
  for(let i=0;i<text.length;i++){
   c.save();c.rotate(mid-(i-(text.length-1)/2)*step);c.fillText(text[i],0,r);c.restore()
  }
 }
 arc('S.EPSON CORP. THAILAND',.92,.064,9.78)
 arc('TWENTY-TWO JEWELS',-.72,.066,9.78)
 // Separator dots flanking the legends.
 c.fillStyle='rgba(54,56,60,.88)'
 for(const a of [1.70,.12,-1.36]){
  c.beginPath();c.arc(9.78*sin(a),9.78*cos(a),.18,0,tau);c.fill()
 }
})}))

function buildRotor(parent:T.Object3D){
 // Semicircular Cal. F6724 rotor with two curved kidney cutouts (matching 00_orientusa_4.jpg & 24_gn_08.jpg).
 const R=10.85,outer:Pair[]=[]
 for(let i=0;i<=48;i++){
  const a=-.06-i*(pi-.12)/48 // bottom semicircle (Y < 0 in 3D back coords where -Y is down on canvas)
  outer.push([R*cos(a),R*sin(a)])
 }
 outer.push([-2.7,0],[-2.55,1.25],[-1.8,2.25],[0,2.65],[1.8,2.25],[2.55,1.25],[2.7,0])
 // Two symmetrical trapezoid/kidney skeleton cutouts kept clear of the F6724 shoulder stamp.
 const holeL:Pair[]=[[-6.8,-2.5],[-3.9,-2.2],[-3.4,-4.5],[-6.0,-5.5]]
 const holeR:Pair[]=[[3.9,-2.2],[6.8,-2.5],[6.0,-5.5],[3.4,-4.5]]
 const geo=shapeWithHoles(outer,[holeL,holeR],.44,.04)
 // Map UVs planarly to [-11.1..+11.1] so canvas rotor texture aligns 1:1 with geometry.
 const pos=geo.attributes.position,uv=geo.attributes.uv
 for(let i=0;i<pos.count;i++){
  uv.setXY(i,.5+pos.getX(i)/(2*11.1),.5+pos.getY(i)/(2*11.1))
 }
 uv.needsUpdate=true
 const rotor=groupAt(parent,0,0,.78,.28)
 put(rotor,geo,rotorMat())
 // Central bearing hub & slotted rotor screw.
 coin(rotor,steel,1.55,-.04,.54)
 put(rotor,new T.BoxGeometry(2.3,.28,.08),MAT.darkVoid,0,0,.51)
}

function buildBack(root:T.Object3D){
 // Smooth mirror-polished snap-on exhibition caseback with wide flat engraved ring (r = 12.35..14.85, z = 0..0.05).
 put(root,polar([
  [17.72,2.96],[17.68,2.55],[17.30,2.05],[16.65,1.35],[15.75,.55],
  [15.05,.12],[14.65,.02],[13.50,0],[12.35,0],[12.22,.14],[12.22,1.65]
 ]),steel)
 const back=groupAt(root)
 back.rotation.y=pi
 // Perimeter caseback engravings seated cleanly on the flat outer polished ring (z = +0.02 -> visible straight-on).
 put(back,new T.RingGeometry(12.40,14.80,128),backRingMark(),0,0,.022)
 // Inner Cal. F6724 movement plate + 3D skeletonized rotor (back is rotated y=pi so -Z goes into case).
 const mov=groupAt(back,0,0,-1.75)
 put(mov,new T.CircleGeometry(12.16,96),movementPlateMat())
 buildRotor(mov)
 // Flat exhibition mineral crystal seated inside the polished snap-on caseback bezel.
 const glass=put(back,new T.CircleGeometry(12.26,96),MAT.crystal,0,0,-.18)
 glass.renderOrder=1
}

/* ---------- Domed Silvery-White Sunburst Dial, Frameless Date & Faceted Batons ---------- */

const INK='#1d1e20'
const WINDOW={x:10.58,w:2.82,h:2.06}

const dialFinishes=once(()=>{
 const map=canvasTex(3072,3072,c=>{
  c.translate(1536,1536);c.scale(1536/DIAL,1536/DIAL)
  // Silvery-white radial sunburst base matching 00_orientusa_0.png, 11_gnomon.jpg & 15_gnomon.jpg.
  const rg=c.createRadialGradient(0,0,.5,0,0,DIAL)
  rg.addColorStop(0,'#f5f6f5')
  rg.addColorStop(.55,'#eceeed')
  rg.addColorStop(.86,'#dfe1e1')
  rg.addColorStop(1,'#cfd1d2')
  c.fillStyle=rg;c.beginPath();c.arc(0,0,DIAL+.2,0,tau);c.fill()
  // Soft diagonal radial sunburst lobes (smooth conic bands + ultra-fine radial grain starting past pinion to avoid moire).
  for(let i=0;i<180;i++){
   const a0=i*tau/180,a1=(i+1)*tau/180,lobe=cos(2*((a0+a1)/2+0.48))
   if(lobe>0){
    c.fillStyle=`rgba(255,255,255,${(lobe*.042).toFixed(3)})`
   }else{
    c.fillStyle=`rgba(128,132,138,${(-lobe*.038).toFixed(3)})`
   }
   c.beginPath();c.moveTo(0,0);c.arc(0,0,DIAL+.1,a0,a1);c.closePath();c.fill()
  }
  const rand=seeded(3803)
  for(let i=0;i<540;i++){
   const a=i*tau/540,v=(rand()-.5)*.024
   c.strokeStyle=v>0?`rgba(255,255,255,${v.toFixed(3)})`:`rgba(130,134,140,${(-v).toFixed(3)})`
   c.lineWidth=.07
   c.beginPath();c.moveTo(2.4*cos(a),2.4*sin(a));c.lineTo(DIAL*cos(a),DIAL*sin(a));c.stroke()
  }
  // 48 crisp black minute ticks (4 per hour sector; none at the 12 hour marker positions).
  c.fillStyle=INK
  for(let i=0;i<60;i++){
   if(i%5===0)continue
   c.save();c.rotate(i*pi/30)
   c.fillRect(-.072,-14.88,.144,.80)
   c.restore()
  }
  // ORIENT wordmark & cursive Automatic from orient-print.ts (aligned to measured y=[-6.58,-5.45] & [-5.17,-4.44]).
  c.save();c.translate(0,-.04)
  c.fill(new Path2D(NAME),'evenodd')
  c.fill(new Path2D(AUTOMATIC),'evenodd')
  c.restore()
  // Traced cursive Water Resistant script (bambino-38-print.ts).
  c.save();c.translate(0,.04)
  c.fill(new Path2D(WATER_RESISTANT),'evenodd')
  c.restore()
  // Curved micro-print F672-UAT4 TH 4 symmetrically along the bottom rim below 6 o'clock.
  const code='F672-UAT4 TH 4'
  c.font='700 .34px Arial,Helvetica,sans-serif';c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<code.length;i++){
   const ang=((code.length-1)/2-i)*(.0205)
   c.save();c.rotate(ang);c.fillText(code[i],0,15.12);c.restore()
  }
  // Crisp frameless date aperture cut through the dial.
  c.clearRect(WINDOW.x-WINDOW.w/2,-WINDOW.h/2,WINDOW.w,WINDOW.h)
 })

 const date=calendarTex(512,384,{date:8},(c,roll)=>{
  c.fillStyle='#f0f1ef';c.fillRect(0,0,512,384)
  // Soft natural shadow from top & left bezel wall onto the recessed date wheel.
  const sg=c.createLinearGradient(0,0,0,78)
  sg.addColorStop(0,'rgba(0,0,0,.20)');sg.addColorStop(1,'rgba(0,0,0,0)')
  c.fillStyle=sg;c.fillRect(0,0,512,78)
  c.translate(256,198);c.scale(158,158)
  c.strokeStyle='#0d0e10';c.lineWidth=.31
  roll('date',[-1.62,-1.24,3.24,2.48],(value,posed)=>{
   if(posed)for(const [y,rx,ry] of [[-.35,.72,.33],[.36,.80,.38]]){c.beginPath();c.ellipse(0,y,rx,ry,0,0,tau);c.stroke()}
   else figures(c,value,{x:0,y:.02,height:1.66,pen:.27,one:1.95,two:2.45})
  })
 })

 // Thick edge of the domed box crystal: silvery dial glow refracted along the outer rim.
 const rim=canvasTex(16,256,c=>{
  const g=c.createLinearGradient(0,256,0,0)
  for(const [at,color] of [
   [0,'#d4d6d7'],[.22,'#e5e7e8'],[.42,'#b8bcbf'],[.58,'#d6d8da'],[.76,'#a8adb2'],[.90,'#82878d'],[1,'#62666b']
  ] as const)g.addColorStop(at,color)
  c.fillStyle=g;c.fillRect(0,0,16,256)
 })

 return {
  dial:sharedStd({map,alphaTest:.5,roughness:.42,metalness:.10,envMapIntensity:.52}),
  date:sharedStd({map:date,roughness:.58,metalness:0,envMapIntensity:.32}),
  wallBright:sharedStd({color:0xdfe1e1,roughness:.52,metalness:.06,envMapIntensity:.45,side:T.DoubleSide}),
  wallShade:sharedStd({color:0xb8bcbd,roughness:.58,metalness:.06,envMapIntensity:.40,side:T.DoubleSide}),
  rim:sharedStd({map:rim,roughness:.28,metalness:.12,envMapIntensity:.72,side:T.DoubleSide}),
  shade:sharedStd({color:0x444548,roughness:.48,metalness:.42,envMapIntensity:.58}),
  red:sharedStd({color:0xb92c22,roughness:.34,envMapIntensity:.48})
 }
})

/**
 * Applied 3D faceted tapered baton: crisp bright polished top table with angled mirror bevels along both sides
 * and beveled inner/outer end caps so it gleams bright silver against the white dial (matching 11_gnomon.jpg & 35_wn_10.jpg).
 */
function buildFacetedBaton(parent:T.Object3D,xOff:number,yIn:number,yOut:number,wIn:number,wOut:number,h=.30){
 const hi=wIn/2,ho=wOut/2,ycIn=yIn+.08,ycOut=yOut-.24
 const hiS=lerp(hi,ho,(ycIn-yIn)/(yOut-yIn)),hoS=lerp(hi,ho,(ycOut-yIn)/(yOut-yIn))
 const ti=hiS*.46,to=hoS*.46
 const f:Point[][]=[]
 const p=(x:number,y:number,z:number):Point=>[xOff+x,y,z]
 const bInL=p(-hi,yIn,-.03),bInR=p(hi,yIn,-.03)
 const bShInL=p(-hiS,ycIn,-.03),bShInR=p(hiS,ycIn,-.03)
 const bShOutL=p(-hoS,ycOut,-.03),bShOutR=p(hoS,ycOut,-.03)
 const bOutL=p(-ho*.55,yOut,-.03),bOutR=p(ho*.55,yOut,-.03)
 const tInL=p(-ti,ycIn,h*.78),tInR=p(ti,ycIn,h*.78)
 const tOutL=p(-to,ycOut,h),tOutR=p(to,ycOut,h)
 // Bright mirror-polished flat top table + angled left & right bevel flanks.
 f.push([tInL,tOutL,tOutR,tInR])
 f.push([bShInL,bShOutL,tOutL,tInL],[tInR,tOutR,bShOutR,bShInR])
 // Tapered inner & outer beveled end caps.
 f.push([bInL,bShInL,tInL],[bShInR,bInR,tInR],[bInL,tInL,tInR,bInR])
 f.push([bShOutL,bOutL,tOutL],[bOutR,bShOutR,tOutR],[bOutL,bOutR,tOutR,tOutL])
 // Underside closed cap.
 f.push([bInR,bShInR,bShOutR,bOutR,bOutL,bShOutL,bShInL,bInL])
 facets(parent,f,handMetal)
}

function buildMarkers(root:T.Object3D){
 // 12 o'clock double applied faceted baton (two slim tapered bars side by side, matching 35_wn_10.jpg).
 const g12=seat(root,12.45,0)
 buildFacetedBaton(g12,-.40,-2.21,2.21,.26,.58,.30)
 buildFacetedBaton(g12,.40,-2.21,2.21,.26,.58,.30)

 // 1, 2, 4, 5, 6, 7, 8, 9, 10, 11 o'clock single long tapered faceted batons (r = 10.24..14.66 mm).
 for(const hr of [1,2,4,5,6,7,8,9,10,11]){
  buildFacetedBaton(seat(root,12.45,hr),0,-2.21,2.21,.28,.72,.30)
 }

 // 3 o'clock short faceted baton beside the date window (r = 12.92..14.66 mm).
 buildFacetedBaton(seat(root,13.79,3),0,-.87,.87,.46,.70,.29)
}

function buildDial(root:T.Object3D){
 const {dial,date,wallBright,wallShade,rim,shade,red}=dialFinishes(),n=48
 const plate=polar([...Array(n+1)].map((_,i):Pair=>{const r=max(.001,DIAL*i/n);return [r,dome(r)]}))
 const {position:p,uv}=plate.attributes
 for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/(2*DIAL),.5+p.getY(i)/(2*DIAL))
 put(root,plate,dial).castShadow=false

 // Inner crystal refraction rim joining the domed dial edge up to the bezel lip.
 put(root,polar([[DIAL-.02,dome(DIAL)],[16.60,7.90],[16.92,8.45],[17.20,9.02]]),rim).castShadow=false

 // Frameless chamfered date aperture recessed below the curved dial.
 const {x,w,h}=WINDOW,deep=.40,bevel=.16,high=(px:number,py:number)=>dome(hypot(px,py))
 const walls:readonly [Pair,Pair,boolean][]=[
  [[-1,-1],[1,-1],false], // bottom wall catches light
  [[1,-1],[1,1],false],   // right wall catches light
  [[1,1],[-1,1],true],    // top wall in gentle shadow
  [[-1,1],[-1,-1],true],  // left wall in gentle shadow
 ]
 for(const [a,b,shaded] of walls)
  put(root,facing(grid(6,1,(u,v)=>{
   const sx=lerp(w/2+.02,w/2-bevel,v),sy=lerp(h/2+.02,h/2-bevel,v)
   const px=x+lerp(a[0],b[0],u)*sx,py=lerp(a[1],b[1],u)*sy
   return [px,py,high(px,py)-v*deep]
  }),[-(a[0]+b[0]),-(a[1]+b[1]),0]),shaded?wallShade:wallBright).castShadow=false
 const disc=put(root,new T.PlaneGeometry(w+.12,h+.12),date,x,0,dome(x)-deep+.03)
 disc.rotation.y=atan(slope(x))

 buildMarkers(root)

 // Applied 3D Orient two-lion crest (silver metal relief + dark shading + deep red enamel shield).
 const crest=seat(root,7.55,0)
 const plates=(path:string,z:number,depth:number,material:T.Material)=>{
  for(const {outline,islands} of pathRecess(path,1)){
   const at=(points:Pair[])=>points.map(([px,py])=>new T.Vector2(px,py-7.55))
   const shape=new T.Shape(at(outline))
   shape.holes=islands.map(points=>new T.Path(at(points)))
   put(crest,depth?new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}):new T.ShapeGeometry(shape),material,0,0,z)
  }
 }
 plates(CREST,-.03,.16,handMetal)
 plates(SHADE,.14,0,shade)
 plates(RED,.144,0,red)
}

/* ---------- Mirror-Polished Dauphine Hands & Curved-Tip Needle Seconds ---------- */

/** Bend the outer tip of the long hands downward to hug the domed dial edge (signature Bambino detail). */
const handDrop=(y:number,maxDrop:number)=>y<=9.0?0:-maxDrop*((y-9.0)/5.8)**2

function buildHands(root:T.Object3D){
 // Dauphine hour & minute hands in mirror-polished steel, sharply ridged along center with pointed rear tails.
 for(const [name,angle,length,w,tail,z,hub,drop] of [
  ['hour',56.75,9.65,.70,2.15,9.25,1.06,0],
  ['minute',-51.15,13.60,.60,1.95,9.65,.92,.18]
 ] as const){
  const hand=handAt(root,name,z,angle*pi/180),f:Point[][]=[]
  const segs=drop>0?[.35,9.0,11.2,length]:[.35,length]
  for(const s of [-1,1]){
   const at=(x:number,y:number,h=.06):Point=>[s*x,y,h+handDrop(y,drop)]
   const end=at(0,-tail),sh=at(w,.35),shR=at(0,.35,.22)
   f.push([end,sh,shR],[end,sh,[sh[0],sh[1],-.02],[end[0],end[1],-.02]])
   for(let i=0;i<segs.length-1;i++){
    const y0=segs[i],y1=segs[i+1]
    const w0=lerp(w,.06,(y0-.35)/(length-.35)),w1=lerp(w,.06,(y1-.35)/(length-.35))
    const r0=lerp(.22,.10,(y0-.35)/(length-.35)),r1=lerp(.22,.10,(y1-.35)/(length-.35))
    const a=at(w0,y0),b=at(w1,y1),ar=at(0,y0,r0),br=at(0,y1,r1)
    f.push([a,b,br,ar],[a,b,[b[0],b[1],-.02],[a[0],a[1],-.02]])
    f.push([at(0,y0,-.02),[a[0],a[1],-.02],[b[0],b[1],-.02],at(0,y1,-.02)])
   }
   const tip=at(.06,length),nose=at(0,length,.09)
   f.push([tip,nose,[nose[0],nose[1],-.02],[tip[0],tip[1],-.02]])
   f.push([at(0,-tail,-.02),at(w,.35,-.02),at(0,.35,-.02)])
  }
  facets(hand,f,handMetal)
  put(hand,polar([[hub,-.03],[hub,.14],[hub-.06,.20],[.01,.20]],0,0,96),handMetal)
 }

 // Slender needle seconds hand with tapered rear counterbalance tail & curved outer tip hugging the domed dial.
 const seconds=handAt(root,'seconds',10.10,-217.5*pi/180)
 const secPts:[number,number][]=[[-3.80,.02],[-2.90,.16],[-1.60,.17],[-.60,.11],[.60,.08],[9.0,.06],[12.0,.052],[14.68,.038]]
 const sf:Point[][]=[]
 for(let i=0;i<secPts.length-1;i++){
  const [y0,w0]=secPts[i],[y1,w1]=secPts[i+1]
  const z0=handDrop(y0,.22),z1=handDrop(y1,.22),h=.055
  sf.push(
   [[-w0,y0,z0+h],[w0,y0,z0+h],[w1,y1,z1+h],[-w1,y1,z1+h]],
   [[w0,y0,z0+h],[w0,y0,z0],[w1,y1,z1],[w1,y1,z1+h]],
   [[-w0,y0,z0],[-w0,y0,z0+h],[-w1,y1,z1+h],[-w1,y1,z1]],
   [[-w0,y0,z0],[-w1,y1,z1],[w1,y1,z1],[w0,y0,z0]]
  )
 }
 facets(seconds,sf,handMetal)
 put(seconds,polar([[.65,-.04],[.65,.10],[.59,.16],[.32,.16],[.26,.21],[.16,.22],[.01,.18]],0,0,64),handMetal)
 // Pinion post & tiny dark center hole matching 35_wn_10.jpg.
 coin(root,steel,.70,dome(0)-.04,.60)
 coin(root,steel,.38,dome(0),1.46)
 coin(seconds,soft,.14,.19,.03)
}

/** High-domed box mineral crystal rising 3.35 mm proud of the bezel to z = 12.50 mm. */
const CRYSTAL:Pair[]=[
 [17.20,8.95],[17.16,9.38],[17.00,9.85],[16.65,10.38],[16.05,10.90],[15.15,11.38],
 [13.85,11.78],[12.0,12.08],[9.5,12.28],[6.5,12.41],[3.2,12.48],[.001,12.50]
]

/* ---------- Black Alligator-Embossed Leather Strap, Tan Lining & Signed Buckle ---------- */

const LEATHER=['alligator',768,1536] as const

function strapFinish(){
 const w=768,h=1536
 const paint=(relief:boolean)=>canvasTex(w,h,c=>{
  layPattern(c,LEATHER,relief)
  if(!relief){
   c.globalCompositeOperation='multiply'
   c.fillStyle='#242528'
   c.fillRect(0,0,w,h)
   c.globalCompositeOperation='source-over'
  }
  // Tone-on-tone black stitching along both edges (matching 00_orientusa_0.png & 25_gn_09.jpg).
  for(const x of [76,692])for(let y=0;y<h;y+=96){
   c.fillStyle=relief?'rgba(0,0,0,.55)':'rgba(6,6,8,.85)';c.fillRect(x-7,y,14,96)
   c.fillStyle=relief?'#d6d6d6':'#2c2d31';c.beginPath();c.roundRect(x-5,y+14,10,68,5);c.fill()
  }
 })
 const map=paint(false),bump=paint(true)
 bump.colorSpace=T.NoColorSpace
 for(const t of [map,bump]){t.wrapT=T.RepeatWrapping;t.repeat.set(1,1.65)}
 return sharedStd({map,bumpMap:bump,bumpScale:1.55,roughness:.38,metalness:0,envMapIntensity:.55,side:T.DoubleSide})
}

const liningFinish=once(()=>{
 // Warm tan suede-finish calfskin lining with pale stitching (matching 00_orientusa_5.jpg & 27_liw_06.jpg).
 const map=canvasTex(512,320,c=>{
  c.fillStyle='#ba946b';c.fillRect(0,0,512,320)
  for(const x of [26,486]){
   c.fillStyle='#9f7b55';c.fillRect(x-4,0,8,320);c.fillStyle='#d8c0a2'
   for(let y=0;y<320;y+=64){c.beginPath();c.roundRect(x-3,y+10,6,44,3);c.fill()}
  }
 })
 map.wrapT=T.RepeatWrapping
 return sharedStd({map,roughness:.78,envMapIntensity:.38,side:T.DoubleSide})
})

/** Orient wide-bar polished pin buckle with rounded corners (matching 25_gn_09.jpg). */
const buckleFrame={reach:4.7,shape(inner:number){
 const out=inner+1.35,near=-6.4,shape=new T.Shape(),hole=new T.Path(),r=1.5
 shape.moveTo(-out,near+.9);shape.lineTo(-out,8.6-r);shape.quadraticCurveTo(-out,8.6,-out+r,8.6)
 shape.lineTo(out-r,8.6);shape.quadraticCurveTo(out,8.6,out,8.6-r);shape.lineTo(out,near+.9)
 shape.quadraticCurveTo(out,near,out-.9,near);shape.lineTo(-out+.9,near);shape.quadraticCurveTo(-out,near,-out,near+.9)
 hole.moveTo(-inner,near+1);hole.lineTo(-inner,3.4);hole.lineTo(inner,3.4);hole.lineTo(inner,near+1);hole.closePath()
 shape.holes.push(hole)
 return shape
}}

const buckleMark=once(()=>engraving(12,3,c=>{
 c.scale(1.85,1.85);c.translate(-.02,5.64);c.fillStyle='rgba(92,90,88,.9)';c.fill(new Path2D(NAME),'evenodd')
}))

let strap:{material:T.MeshStandardMaterial;lining:T.Material;mark:T.Material}|undefined

export function bambino38(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildBack(root)
 buildDial(root)
 buildHands(root)
 put(root,polar(CRYSTAL),MAT.crystal).renderOrder=1
 const {material,lining,mark}=strap??={material:strapFinish(),lining:liningFinish(),mark:buckleMark()}
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,19.22,3.15,1.40)),
  width:20.0,buckleWidth:18.0,thick:2.5,padding:.65,rolled:true,material,lining,
  buckle:{metal:steel,bow:()=>0,bar:1.6,depth:1.7,frame:buckleFrame,mark:{material:mark,w:12,h:3}}
 }))
 return root
}

export const models:Models={
 'orient-bambino-38':bambino38
}
export const prepare:Prepare=()=>needsPaint(strap?.material.map)?preparePattern(LEATHER):undefined
