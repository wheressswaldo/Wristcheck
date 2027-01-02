import * as T from 'three'
import {drawSignature,emblem} from '../../brands/grand-seiko.ts'
import {calendarTex,figures} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import type {Piece} from '../../clasp.ts'
import {inscription} from '../../dial-print.ts'
import {coin,facets,grid,groupAt,handAt,mirror,polar,put,slab,tau} from '../../geometry.ts'
import type {Point} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,needsPaint,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {layPattern,preparePattern} from '../../patterns.ts'
import {AUTO,GMT,N10,N12,N14,N16,N18,N2,N20,N22,N24,N4,N8,NAME} from '../../print/sbgm221-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models,Prepare} from '../../index.ts'

const {sin,cos,PI:pi,min}=Math
const {lerp,smoothstep}=T.MathUtils

// Grand Seiko Elegance GMT, SBGM221 (Calibre 9S66).
// Diameter 39.5 mm, lug-to-lug 46.9 mm, height 13.7 mm (with tall box-shaped sapphire), band 19 to 16 mm.
// Front measured on CH Premier's straight photo at 19.03 px/mm; side profile, back and clasp from Grand Seiko & AD photos.
const DIAL_Z=9.30,DISC=15.58,CRYSTAL_R=16.72,BEZEL_R=19.28,CASE_R=19.75
const LUG_IN=9.54,LUG_LEN=23.45
const BAR={y:20.65,z:2.45}

const polish=metal('steel','polish'),satin=metal('steel','satin'),satinAcross=metal('steel','satinAcross')
const handSteel=metal('steel','hand'),frosted=metal('steel','frosted')
const rehautWall=sharedStd({color:0xdadcd9,metalness:.55,roughness:.30,envMapIntensity:1.08})
const bluedSteel=sharedStd({color:0x156da8,metalness:.66,roughness:.22,envMapIntensity:1.45})
const channelSteel=sharedStd({color:0x7e8288,metalness:.72,roughness:.32,envMapIntensity:.92})
const screwDark=sharedStd({color:0x232528,metalness:.65,roughness:.45,envMapIntensity:.6})

/** Tell mirror-polished Zaratsu steel faces to look outward past the wrist so they stay bright silver. */
function lookOut(g:T.BufferGeometry,zSign=1){
 const n=g.attributes.normal,out=new Float32Array(n.count*3)
 for(let i=0;i<n.count;i++)out.set([n.getX(i)*.68,n.getY(i)*.68,.73*zSign],i*3)
 return g.setAttribute('outward',new T.BufferAttribute(out,3))
}

/** Keep cut facet normals within `tilt` degrees of +Z so diamond-cut markers and bevels gleam bright silver. */
function lit(mesh:T.Mesh,tilt:number){
 const n=mesh.geometry.attributes.normal
 for(let i=0;i<n.count;i++){
  const flat=Math.hypot(n.getX(i),n.getY(i)),a=min(tilt*pi/180,Math.atan2(flat,Math.abs(n.getZ(i))))
  if(flat>1e-6)n.setXYZ(i,n.getX(i)/flat*sin(a),n.getY(i)/flat*sin(a),cos(a))
 }
}

/** Gently bias flat faces toward 12 o'clock without blowing them out to white. */
function lean(mesh:T.Mesh,tilt=12){
 const n=mesh.geometry.attributes.normal
 for(let i=0;i<n.count;i++)if(Math.abs(n.getZ(i))>.99)n.setXYZ(i,0,sin(tilt*pi/180),cos(tilt*pi/180))
}

/* ---------- Case & Box Sapphire ---------- */

const lugEdge=traced([
 [-4,19.75],[0,19.75],[4,19.38],[8,18.23],[10,17.19],[12,15.84],
 [14,14.46],[15,14.15],[16,13.84],[17,13.53],[18,13.28],[19,12.98],
 [20,12.70],[21,12.46],[22,12.24],[22.6,11.98],[23.0,11.40],[23.45,10.22]
])
const lugTop=traced([[0,8.42],[8,8.20],[14,7.38],[17.5,6.22],[20.5,4.78],[22.5,3.58],[23.45,2.92]])
const lugBottom=traced([[0,2.45],[10,2.15],[16,1.72],[20,1.22],[22.4,.85],[23.45,.70]])

function buildCase(root:T.Object3D){
 buildLugs(root,{
  inner:LUG_IN,length:LUG_LEN,clip:17.2,
  edge:lugEdge,top:lugTop,bottom:lugBottom,
  bevel:.36,fall:.24,belly:.14,tip:.48,rake:.68,
  face:polish,flank:polish,edgeFinish:polish
 })
 // Crisp centered drilled spring-bar holes flush on all four outer lug flanks at BAR.y (20.65) and mid-flank height (2.68 mm).
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const y=BAR.y,x=lugEdge(y)+.14
  const hole=groupAt(root,sx*x,sy*y,2.68)
  hole.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(sx*.96,sy*.28,0).normalize())
  coin(hole,screwDark,.40,-.03,.042)
  coin(hole,MAT.darkVoid,.33,.005,.022)
 }

 // Rounded Zaratsu-polished midcase flank and underside tuck.
 put(root,lookOut(polar([
  [18.85,8.68],[19.38,8.64],[19.65,8.32],[CASE_R,7.55],[CASE_R,5.50],
  [19.62,3.75],[19.12,2.55],[18.25,1.85],[17.55,1.05],[17.18,.45]
 ])),polish)

 // Stepped, convex mirror-polished Elegance bezel (gentle ~29 deg top slope so outer bezel gleams bright silver).
 put(root,lookOut(polar([
  [CRYSTAL_R-.04,10.52],[CRYSTAL_R+.04,10.84],[17.12,10.80],[17.90,10.48],
  [18.66,9.96],[BEZEL_R,9.38],[BEZEL_R,8.88],[19.12,8.70]
 ])),polish)

 // Inner rehaut wall (faces UP and INWARD) framing the ivory dial up to the box crystal seat.
 put(root,polar([
  [DISC-.06,DIAL_Z],[15.72,9.62],[16.12,10.12],[16.46,10.42],[CRYSTAL_R-.04,10.65]
 ]),rehautWall).receiveShadow=false

 // Solid architectural box-shaped sapphire crystal: single continuous outer dome + stepped box wall seated into bezel groove.
 const crystalOuter=put(root,polar([
  [0,13.70],[4.5,13.67],[9.0,13.57],[12.8,13.42],[15.2,13.26],
  [16.25,13.10],[16.58,12.92],[CRYSTAL_R,12.64],[CRYSTAL_R,10.66]
 ],0,0,224),MAT.crystal)
 crystalOuter.renderOrder=1;crystalOuter.castShadow=false
 // Subtle internal glass thickness wall (gives solid glass depth in side profiles instead of a papery hollow rim).
 const crystalInner=put(root,polar([
  [CRYSTAL_R-.48,10.66],[CRYSTAL_R-.48,12.56],[CRYSTAL_R-.72,12.82]
 ],0,0,160),rehautWall)
 crystalInner.castShadow=false;crystalInner.receiveShadow=false

 // Signed crown at 3 o'clock (5.84 mm diameter, 24 crisp flared gear flutes, tapered neck, convex mirror dome, bold raised GS).
 const crown=groupAt(root,CASE_R-.05,0,5.65)
 crown.rotation.y=pi/2
 put(crown,polar([[1.92,-.9],[1.92,.28],[2.20,.38]]),polish)
 put(crown,lookOut(polar([
  [2.26,.22],[2.66,.38],[2.90,.64],[2.93,2.74],[2.74,3.04],[2.48,3.18]
 ],24,.32,240,.62)),polish)
 put(crown,lookOut(polar([
  [2.48,3.18],[2.26,3.36],[1.78,3.52],[1.10,3.62],[.42,3.66],[0,3.67]
 ])),polish)
 // Bold sculpted GS emblem with crisp metallic contrast on the domed crown face.
 const mark=emblem(crown,3.05,2.45,.24,satin)
 mark.position.z=3.52;mark.rotation.z=pi/2
}

/* ---------- Exhibition Caseback (Calibre 9S66) ---------- */

const WINDOW=11.05,INSCRIPTION_R=12.62,BACK=17.50

/** Circular text helper; angles clockwise from 12 o'clock as seen on the back. */
function arc(c:CanvasRenderingContext2D,text:string,middle:number,r:number,step:number,inward=false){
 c.save();c.textAlign='center';c.textBaseline='middle'
 for(const [i,l] of [...text].entries()){
  c.save();c.rotate((middle+(inward?-1:1)*(i-(text.length-1)/2)*step)*pi/180);c.translate(0,-r)
  if(inward)c.rotate(pi)
  c.fillText(l,0,0);c.restore()
 }
 c.restore()
}

/** Crisp single-stroke engraved inscriptions on the Zaratsu-polished 6-screw exhibition back ring. */
const backMark=once(()=>sharedStd({
 transparent:true,metalness:.55,roughness:.38,envMapIntensity:.75,polygonOffset:true,polygonOffsetFactor:-2,
 map:dialCanvas(2048,INSCRIPTION_R,c=>{
  c.fillStyle='#2e3136'
  c.font='600 .82px Arial, sans-serif'
  arc(c,'WATER RESISTANT',338,11.86,3.20)
  arc(c,'STAINLESS STEEL',52,11.86,3.20)
  arc(c,'MADE IN JAPAN A',150,11.86,3.18,true)
  arc(c,'9S66-00A0',256,11.86,3.38,true)
  c.font='.88px Arial, sans-serif'
  arc(c,'890011',198,11.86,3.95,true)
  // Signature [B5] box & antimagnetic arch mark between 9S66-00A0 and serial (visible on 19_exq.jpg).
  c.save();c.rotate(228*pi/180);c.translate(0,-11.86);c.rotate(pi)
  c.strokeStyle='#2e3136';c.lineWidth=.08
  c.strokeRect(-.78,-.46,1.56,.92)
  c.font='700 .66px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText('B5',0,.03)
  c.restore()
  c.save();c.rotate(218*pi/180);c.translate(0,-11.86);c.rotate(pi)
  c.strokeStyle='#2e3136';c.lineWidth=.10
  c.beginPath();c.arc(0,.15,.36,pi,0);c.stroke()
  c.beginPath();c.moveTo(-.36,.15);c.lineTo(-.36,.44);c.moveTo(.36,.15);c.lineTo(.36,.44);c.stroke()
  c.restore()
 })
}))

/** Calibre 9S66 movement matching 16_teddy.jpg, 19_exq.jpg & gsb_watch_11.jpg (open rotor windows revealing gears, silver screws, gold JAPAN & 9S66A). */
const calibre9S66=once(()=>sharedStd({
 metalness:.64,roughness:.28,envMapIntensity:1.1,
 map:dialCanvas(2048,12.95,c=>{
  const random=seeded(966),k=12.95/300
  const screw=(x:number,y:number,r:number,ang=0)=>{
   c.save();c.translate(x*k,y*k);c.rotate(ang)
   c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle='#d4d7db';c.fill()
   c.lineWidth=.07;c.strokeStyle='#484b4f';c.stroke()
   c.fillStyle='#3d4044';c.fillRect(-r*.82,-r*.16,r*1.64,r*.32)
   c.restore()
  }
  const jewel=(x:number,y:number,r:number)=>{
   c.beginPath();c.arc(x*k,y*k,r,0,tau);c.fillStyle='#9e1658';c.fill()
   c.lineWidth=.08;c.strokeStyle='#e2e4e6';c.stroke()
   c.beginPath();c.arc((x-2)*k,(y-2)*k,r*.34,0,tau);c.fillStyle='#e28cb5';c.fill()
  }
  const ring=(x:number,y:number,r:number,w:number,tone:string)=>{
   c.beginPath();c.arc(x*k,y*k,r,0,tau);c.lineWidth=w;c.strokeStyle=tone;c.stroke()
  }
  const gear=(cx:number,cy:number,r:number,teeth:number,fill:string)=>{
   c.save();c.translate(cx*k,cy*k);c.fillStyle=fill;c.strokeStyle='#5a5346';c.lineWidth=.06
   c.beginPath()
   for(let i=0;i<teeth*2;i++){
    const a=i*pi/teeth,rr=i%2?r:r*.88
    if(i===0)c.moveTo(rr*cos(a),rr*sin(a));else c.lineTo(rr*cos(a),rr*sin(a))
   }
   c.closePath();c.fill();c.stroke()
   c.beginPath();c.arc(0,0,r*.32,0,tau);c.fillStyle='#9fa2a7';c.fill();c.restore()
  }

  c.fillStyle='#6c6e72';c.fillRect(-14,-14,28,28)

  // Tokyo-striped silver rhodium bridges (under both upper half AND visible through open lower rotor windows!).
  c.save();c.rotate(-.38)
  c.save();c.beginPath();c.arc(0,0,12.2,0,tau);c.clip()
  for(let x=-14;x<14;x+=1.48){
   const g=c.createLinearGradient(x,0,x+1.48,0)
   g.addColorStop(0,'#f2f3f4');g.addColorStop(.68,'#c8cacd');g.addColorStop(1,'#96999e')
   c.fillStyle=g;c.fillRect(x,-14,1.50,28)
  }
  c.restore()

  // Outer movement holder ring & silver perimeter mounting screws.
  c.strokeStyle='#cbcdcf';c.lineWidth=1.15;c.beginPath();c.arc(0,0,12.35,0,tau);c.stroke()
  for(const a of [-45,-12,20,56,100,145,190,235,278])screw(sin(a*pi/180)*276,-cos(a*pi/180)*276,.48,a)

  // Ratchet & crown gears plus train bridge jewels visible beneath the open skeletonized rotor windows!
  gear(-115,135,2.4,24,'#c7c9cd')
  gear(105,130,2.1,20,'#cbb279')
  jewel(-65,120,.46);jewel(62,132,.46);jewel(-130,85,.42)

  // Recessed balance wheel well (top-right) with slim champagne-gold balance rim, hairspring, shock jewel & curved + | - regulator arc.
  c.save();c.beginPath();c.arc(92*k,-112*k,3.85,0,tau);c.clip()
  c.fillStyle='#4b4843';c.fillRect(-14,-14,28,28)
  for(let i=0;i<18;i++)ring(92,-112,.45+i*.17,.04,'#7a7468')
  ring(92,-112,2.95,.24,'#c2a464');ring(92,-112,3.12,.08,'#e5d19b')
  c.strokeStyle='#c2a464';c.lineWidth=.20
  for(const a of [.35,1.92]){
   c.beginPath();c.moveTo(92*k-2.95*cos(a),-112*k-2.95*sin(a));c.lineTo(92*k+2.95*cos(a),-112*k+2.95*sin(a));c.stroke()
  }
  c.restore()
  // Sculpted curved balance cock with radial + | - regulator scale arc.
  c.save()
  c.fillStyle='#dde0e3';c.strokeStyle='#5a5d62';c.lineWidth=.10
  c.beginPath()
  c.moveTo(-22*k,-155*k);c.quadraticCurveTo(38*k,-165*k,98*k,-126*k)
  c.arc(92*k,-112*k,1.15,-.5,2.2);c.quadraticCurveTo(32*k,-134*k,-22*k,-138*k);c.closePath()
  c.fill();c.stroke()
  c.strokeStyle='#3c3e42';c.lineWidth=.08
  for(let i=-2;i<=2;i++){
   const a=-2.35+i*.16
   c.beginPath()
   c.moveTo(92*k+2.5*cos(a),-112*k+2.5*sin(a))
   c.lineTo(92*k+3.1*cos(a),-112*k+3.1*sin(a));c.stroke()
  }
  c.fillStyle='#3c3e42';c.font='700 .44px Arial, sans-serif';c.textAlign='center'
  c.fillText('+',22*k,-144*k);c.fillText('-',44*k,-148*k)
  c.restore()
  ring(92,-112,.68,.18,'#caa350');jewel(92,-112,.40)

  // Clean bridge seams well clear of the unobstructed gold caliber text block.
  c.strokeStyle='#484a4e';c.lineWidth=.26
  for(const d of ['M-215 -148L-115 -122L-45 -128','M-195 36L-82 28L8 65','M115 -12Q158 32 178 96L235 128']){
   c.stroke(new Path2D(d.replace(/-?\d+/g,n=>String(+n*k))))
  }
  // All silver steel bridge screws & ruby jewels.
  for(const [x,y,r,a] of [[-178,-122,.40,.5],[-202,-14,.38,1.1],[-58,-154,.38,.2],[14,-174,.36,.8],[155,36,.40,1.4],[-72,72,.38,.6]] as const){
   screw(x,y,r,a)
  }
  for(const [x,y,r] of [[-82,-125,.42],[-22,-78,.40],[-138,24,.44],[130,82,.42]])jewel(x,y,r)

  // Larger unobstructed gold caliber engraving on a mid-tone bridge area.
  c.save();c.translate(-122*k,-56*k);c.fillStyle='#d2a23e';c.textAlign='center'
  c.font='600 .66px Arial, sans-serif'
  c.fillText('THIRTY-FIVE JEWELS',0,-.95)
  c.font='600 .52px Arial, sans-serif'
  c.fillText('ADJUSTED TO SIX POSITIONS',0,-.18)
  c.fillText('AND TEMPERATURE',0,.48)
  c.font='700 .84px Arial, sans-serif'
  c.fillText('9S66A',0,1.42)
  c.restore()
  // Gold JAPAN engraving on the right bridge (matching 16_teddy.jpg & gsb_watch_11.jpg).
  c.save();c.translate(185*k,-10*k);c.rotate(pi/2);c.fillStyle='#d2a23e';c.textAlign='center'
  c.font='700 .66px Arial, sans-serif';c.fillText('JAPAN',0,0)
  c.restore()
  c.restore()

  // True open-window two-spoke crescent oscillating rotor (even-odd cutouts expose real bridges, gears & jewels beneath!).
  const from=12*pi/180,to=168*pi/180
  const rotorPath=()=>{
   c.beginPath()
   c.arc(0,0,12.18,from,to);c.arc(0,0,3.25,to,from,true);c.closePath()
   for(const [a0,a1] of [[.36,1.20],[1.94,2.78]]){
    c.moveTo(8.55*cos(a0),8.55*sin(a0))
    c.arc(0,0,8.55,a0,a1);c.arc(0,0,4.65,a1,a0,true);c.closePath()
   }
  }
  c.save()
  c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=28;c.shadowOffsetY=5
  rotorPath()
  const rg=c.createLinearGradient(-12,0,12,0)
  rg.addColorStop(0,'#b0b4b9');rg.addColorStop(.32,'#e6e8ea');rg.addColorStop(.68,'#cacdd1');rg.addColorStop(1,'#94989d')
  c.fillStyle=rg;c.fill('evenodd')
  c.restore()

  // Fine parallel diagonal-curved Tokyo ribbing across the solid rotor metal (clipped even-odd so cutouts stay open!).
  c.save()
  rotorPath();c.clip('evenodd')
  c.save();c.rotate(.24)
  for(let x=-14;x<14;x+=.62){
   const g=c.createLinearGradient(x,0,x+.62,0)
   g.addColorStop(0,'rgba(255,255,255,.28)');g.addColorStop(.65,'rgba(155,158,164,.16)');g.addColorStop(1,'rgba(62,65,70,.28)')
   c.fillStyle=g;c.fillRect(x,-14,.64,28)
  }
  c.restore()
  for(let i=0;i<2200;i++){
   const r=lerp(9.6,12.0,random()),a=lerp(from,to,random())
   c.fillStyle=random()>.5?'rgba(255,255,255,.22)':'rgba(48,50,55,.22)'
   c.fillRect(r*cos(a),r*sin(a),.07,.07)
  }
  c.strokeStyle='#4e5156';c.lineWidth=.24
  c.beginPath();c.arc(0,0,9.45,from+.08,to-.08);c.stroke()
  c.strokeStyle='#f0f2f4';c.lineWidth=.16
  c.beginPath();c.arc(0,0,11.95,from+.04,to-.04);c.stroke()
  c.restore()
  // Bright beveled rim outlines around the two open rotor windows.
  for(const [a0,a1] of [[.36,1.20],[1.94,2.78]]){
   c.beginPath();c.arc(0,0,8.55,a0,a1);c.arc(0,0,4.65,a1,a0,true);c.closePath()
   c.strokeStyle='#cfd2d6';c.lineWidth=.16;c.stroke()
  }

  // Sculpted 3-rivet center rotor hub bearing matching 16_teddy.jpg.
  c.beginPath();c.arc(0,0,3.15,0,tau);c.fillStyle='#d9dcdf';c.fill();c.lineWidth=.14;c.strokeStyle='#505358';c.stroke()
  c.beginPath();c.arc(0,0,2.30,0,tau);c.fillStyle='#9ea1a6';c.fill();c.lineWidth=.10;c.strokeStyle='#484b50';c.stroke()
  c.beginPath();c.arc(0,0,1.48,0,tau);c.fillStyle='#e5e7e9';c.fill();c.lineWidth=.10;c.strokeStyle='#5a5d62';c.stroke()
  for(let i=0;i<3;i++){
   const a=i*tau/3-.4
   c.beginPath();c.arc(1.90*cos(a),1.90*sin(a),.34,0,tau);c.fillStyle='#eef0f2';c.fill()
   c.lineWidth=.07;c.strokeStyle='#42454a';c.stroke()
  }
  c.beginPath();c.arc(0,0,.62,0,tau);c.fillStyle='#b8bbc0';c.fill()
  c.beginPath();c.arc(0,0,.28,0,tau);c.fillStyle='#55585d';c.fill()

  // Bright gold GS + Grand Seiko emblem printed inside the exhibition sapphire (zero fake circles!).
  c.save()
  c.shadowColor='rgba(40,26,4,.45)';c.shadowBlur=6
  c.fillStyle='#e5b84b'
  drawSignature(c,'GS',4.35,2.95,2.30)
  drawSignature(c,'Grand Seiko',6.70,8.10,1.50)
  c.restore()
 })
}))

function buildBack(root:T.Object3D){
 // The underside faces -Z. Leave 0.17 mm for the screws and knurled ring.
 const backSteel=handSteel
 put(root,lookOut(polar([
  [BACK,.65],[BACK,.38],[16.98,.17],[WINDOW,.17],[WINDOW,.45]
 ]),-1),backSteel)

 // Radial teeth around the exhibition window.
 const coinRing=grid(288,5,(u,v)=>{
  const a=u*tau,r=lerp(13.65,INSCRIPTION_R,v),tooth=.5+.5*cos(a*144),edge=sin(v*pi)
  return [r*sin(a),r*cos(a),.17-.16*tooth*edge]
 })
 put(root,lookOut(coinRing,-1),polish)

 // Six slotted screws outside the lettering.
 for(let i=0;i<6;i++){
  const a=(22+60*i)*pi/180,sx=sin(a)*16.12,sy=cos(a)*16.12
  const well=groupAt(root,sx,sy,.17)
  well.rotation.y=pi;well.rotation.z=a+.45
  coin(well,screwDark,.86,0,.145)
  coin(well,backSteel,.72,.14,.02)
  put(well,new T.BoxGeometry(1.32,.20,.014),screwDark,0,0,.163)
 }

 put(root,new T.CircleGeometry(WINDOW,128).rotateY(pi),calibre9S66(),0,0,.44)
 const glass=put(root,new T.CircleGeometry(WINDOW,128).rotateY(pi),MAT.crystal,0,0,.18)
 glass.renderOrder=1;glass.castShadow=false
 put(root,new T.RingGeometry(WINDOW,INSCRIPTION_R,128).rotateY(pi),backMark(),0,0,.158).castShadow=false
}

/* ---------- Dial, Markers, Date & Hands ---------- */

const dialMat=once(()=>sharedStd({
 roughness:.26,metalness:.03,envMapIntensity:.85,
 map:dialCanvas(2048,DISC,c=>{
  // Warm porcelain ivory dial matching 02_chp.jpg RGB (222, 213, 195) with minimal edge darkening.
  const bg=c.createRadialGradient(0,-.6,1,0,0,DISC)
  bg.addColorStop(0,'#f6f0e1');bg.addColorStop(.75,'#f1ead6');bg.addColorStop(1,'#ebe2cb')
  c.fillStyle=bg;c.fillRect(-DISC,-DISC,2*DISC,2*DISC)

  // 48 crisp black minute ticks (4 between every pair of hours, none behind the 12 applied hour markers).
  c.fillStyle='#151619'
  for(let i=0;i<60;i++){
   if(i%5===0)continue
   c.save();c.rotate(i*pi/30)
   c.fillRect(-.058,-15.08,.116,.88)
   c.restore()
  }

  // 12 crisp odd-hour triangular GMT wedges (at 15, 45, 75, ..., 345 deg) pointing inward toward center.
  for(let k=0;k<12;k++){
   c.save();c.rotate((15+30*k)*pi/180)
   c.beginPath()
   c.moveTo(-.225,-11.10);c.lineTo(.225,-11.10);c.lineTo(0,-10.01);c.closePath()
   c.fill()
   c.restore()
  }

  // Traced vector paths from 02_chp.jpg: Grand Seiko, AUTOMATIC, GMT, and all 11 24-hour numerals.
  for(const path of [NAME,AUTO,GMT,N24,N2,N4,N8,N10,N12,N14,N16,N18,N20,N22]){
   c.fill(new Path2D(path),'evenodd')
  }

  // Micro-print along the bottom edge flanking the 6 o'clock marker: JAPAN 9S66  -00D0 R 1.
  const small=(text:string,at:number,step:number,size:number,r:number)=>{
   for(let i=0;i<text.length;i++)if(text[i]!==' '){
    c.save();c.rotate(-(at+i*step)/r);inscription(c,text[i],r,size*.84,size,26);c.restore()
   }
  }
  small('JAPAN',-4.49,.27,.28,15.22)
  small('9S66',-2.65,.26,.22,15.24)
  small('-00D0',1.82,.30,.22,15.24)
  small('R',3.68,.24,.24,15.22)
  small('1',4.14,.24,.24,15.22)
 })
}))

const dateDisc=once(()=>sharedStd({
 roughness:.62,metalness:0,envMapIntensity:.28,
 map:calendarTex(256,200,{date:6},(c,roll)=>{
  c.fillStyle='#f3f0e8';c.fillRect(0,0,256,200)
  const g=c.createLinearGradient(0,0,0,46);g.addColorStop(0,'rgba(0,0,0,.22)');g.addColorStop(1,'rgba(0,0,0,0)')
  c.fillStyle=g;c.fillRect(0,0,256,46)
  c.fillStyle=c.strokeStyle='#141518'
  roll('date',[0,0,256,200],v=>figures(c,v,{x:128,y:104,height:130,pen:22,one:140,two:216,gap:20}))
 })
}))

/** One faceted Zaratsu silver bar (used for regular batons, 3h marker, and each twin rail of 12/6/9). */
function bar(holder:T.Object3D,xMid:number,r0:number,r1:number,footIn:number,footOut:number,topIn:number,topOut:number,h:number){
 const inStep=.28,outStep=.20
 const a:Point[]=[[xMid-footIn,r0,.01],[xMid+footIn,r0,.01],[xMid+footOut,r1,.01],[xMid-footOut,r1,.01]]
 const b:Point[]=[[xMid-topIn,r0+inStep,h],[xMid+topIn,r0+inStep,h],[xMid+topOut,r1-outStep,h],[xMid-topOut,r1-outStep,h]]
 lit(facets(holder,[0,1,2,3].map(i=>[a[i],a[(i+1)%4],b[(i+1)%4],b[i]]),polish),38)
 facets(holder,[[b[0],b[1],b[2],b[3]]],handSteel)
}

/** Twin-rail double baton (12, 6, 9): two distinct diamond-cut silver rails separated by a sleek full-length metallic channel. */
function doubleBaton(holder:T.Object3D,r0:number,r1:number,halfSpan:number,gapHalf:number,h:number){
 facets(holder,[[[-gapHalf-.08,r0,.14],[gapHalf+.08,r0,.14],[gapHalf+.08,r1,.14],[-gapHalf-.08,r1,.14]]],channelSteel)
 const railFoot=(halfSpan-gapHalf)/2,railTop=railFoot*.68,cx=gapHalf+railFoot
 for(const s of [-1,1])bar(holder,s*cx,r0,r1,railFoot,railFoot+.02,railTop,railTop+.02,h)
}

/** Razor-faceted two-slope roof Zaratsu dauphine hand (steep left/right slopes for iconic bright/dark split). */
function dauphine(parent:T.Object3D,tail:number,pivotY:number,tip:number,halfW:number,ridgeZ:number){
 const tL:Point=[-halfW*.16,tail,.02],tR:Point=[halfW*.16,tail,.02],tC:Point=[0,tail,ridgeZ*.42]
 const pL:Point=[-halfW,pivotY,.02],pR:Point=[halfW,pivotY,.02],pC:Point=[0,pivotY,ridgeZ]
 const tipP:Point=[0,tip,.03]
 // Left slope bright polish, right slope steeper polish for crisp Zaratsu contrast across all viewing angles.
 facets(parent,[[tL,tC,pC,pL],[pL,pC,tipP]],polish)
 facets(parent,[[tC,tR,pR,pC],[pC,pR,tipP],[tR,tL,tC]],polish)
}

function buildDial(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z)
 const face=put(p,new T.CircleGeometry(DISC,160),dialMat())
 face.receiveShadow=false

 // Applied diamond-cut Zaratsu hour markers: twin-rail double batons at 12/6/9, solid faceted block at 3, single batons elsewhere.
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i===0)doubleBaton(holder,11.40,14.88,.88,.11,.60)
  else if(i===6||i===9)doubleBaton(holder,11.40,14.88,.78,.10,.58)
  else if(i===3)bar(holder,0,13.78,14.88,.58,.58,.38,.38,.52)
  else bar(holder,0,11.42,14.88,.50,.58,.32,.38,.56)
 }

 // Applied diamond-cut GS emblem at 12 o'clock (~3.05 x 2.40 mm, sculpted polish contrast straight-on & in daylight).
 const mark=emblem(p,3.05,2.40,.36,polish)
 mark.position.set(0,7.74,.02)
 for(const letter of mark.children)lean(letter as T.Mesh,18)

 // Framed 3 o'clock date window (aperture 2.80 x 2.36 mm, bright polished silver beveled frame 4.32 x 3.68 mm).
 const w=1.40,h=1.18,date=groupAt(p,11.15,0)
 const datePlane=put(date,new T.PlaneGeometry(2*w+.12,2*h+.12),dateDisc(),0,0,.025)
 datePlane.receiveShadow=false
 const rect=(x:number,y:number,z:number):Point[]=>[[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]]
 const rings=[rect(w,h,.03),rect(w+.14,h+.14,.42),rect(1.86,1.56,.42),rect(2.16,1.84,.01)]
 for(let k=1;k<4;k++){
  const side=facets(date,[0,1,2,3].map(i=>[rings[k-1][i],rings[k-1][(i+1)%4],rings[k][(i+1)%4],rings[k][i]]),k===2?handSteel:polish)
  if(k!==2)lit(side,32)
 }

 // Pinion base post.
 coin(p,polish,.60,.15,1.65)

 // 1. Heat-blued steel 24-hour GMT hand (lowest hand, vivid cobalt-blue sheen, 0.88 mm shaft, pointing at 10h = 151.7 deg CW).
 const gmt=handAt(p,'gmt',.62,-151.7*pi/180)
 slab(gmt,mirror([[.48,-.4],[.38,6.82],[.88,6.74],[.04,9.56]]),bluedSteel,0,.11,.025)
 coin(gmt,bluedSteel,.66,0,.13)

 // 2. Zaratsu dauphine hour hand (10:08:42 -> 55.7 deg CCW).
 const hour=handAt(p,'hour',1.02,55.7*pi/180)
 dauphine(hour,-2.85,.08,10.22,1.30,.40)
 coin(hour,polish,.68,-.04,.22)

 // 3. Zaratsu dauphine minute hand (10:08:42 -> -51.93 deg CCW).
 const minute=handAt(p,'minute',1.44,-51.93*pi/180)
 dauphine(minute,-2.95,.08,14.95,1.06,.34)
 coin(minute,polish,.60,-.04,.20)

 // 4. Slender mirror-polished seconds hand (42 s -> 107.85 deg CCW) with crisp 1.3 mm bright hub & tiny pinhole.
 const seconds=handAt(p,'seconds',1.84,107.85*pi/180)
 slab(seconds,mirror([[.03,-4.45],[.16,-4.41],[.25,-4.32],[.29,-4.18],[.22,-.4],[.14,.4],[.045,15.10]]),polish,0,.08,.015)
 coin(seconds,polish,.64,-.02,.18)
 coin(seconds,screwDark,.16,.16,.03)
 coin(seconds,polish,.09,.19,.04)
}

/* ---------- Crocodile Leather Strap & Grand Seiko 16 mm Deployant Clasp ---------- */

const LEATHER=['alligator',768,1536] as const
let strapMat:T.MeshStandardMaterial|undefined,plain:Record<'loop'|'lining',T.Material>|undefined

/** Warm chestnut/mahogany crocodile leather with distinct copper-russet stitching and cream calfskin lining. */
function strapFinish(){
 const w=768,h=1536
 const paint=(relief:boolean)=>canvasTex(w,h,c=>{
  layPattern(c,LEATHER,relief)
  if(!relief){
   c.globalCompositeOperation='multiply';c.fillStyle='#c87c58';c.fillRect(0,0,w,h)
   c.globalCompositeOperation='source-over'
  }
  for(const x of [76,692])for(let y=0;y<h;y+=96){
   c.fillStyle=relief?'rgba(0,0,0,.35)':'rgba(28,11,4,.55)';c.fillRect(x-10,y,20,96)
   c.fillStyle=relief?'#dcdcdc':'#b86336';c.beginPath();c.roundRect(x-9,y+8,18,78,9);c.fill()
   c.strokeStyle=relief?'#949494':'#843d26';c.lineWidth=3
   for(let j=20;j<82;j+=10){
    c.beginPath();c.moveTo(x-8,y+j);c.lineTo(x+8,y+j-8);c.stroke()
   }
  }
 })
 const map=paint(false),bump=paint(true)
 bump.colorSpace=T.NoColorSpace
 for(const t of [map,bump]){t.wrapT=T.RepeatWrapping;t.repeat.set(1,1.65);t.offset.set(0,.18)}
 return sharedStd({map,bumpMap:bump,bumpScale:.55,roughness:.32,metalness:.03,envMapIntensity:.68,side:T.DoubleSide})
}

const plainLeather=()=>{
 const map=canvasTex(512,320,c=>{
  // Warm cream/beige calfskin lining matching 16_teddy.jpg and 19_exq.jpg.
  c.fillStyle='#d8cab4';c.fillRect(0,0,512,320)
  for(const x of [42,470])for(let y=0;y<320;y+=64){
   c.fillStyle='#b8a48b';c.beginPath();c.roundRect(x-4,y+6,8,50,4);c.fill()
  }
 })
 map.wrapT=T.RepeatWrapping
 return {
  loop:sharedStd({color:0x4c2414,roughness:.34,metalness:.03,envMapIntensity:.68}),
  lining:sharedStd({map,roughness:.74,envMapIntensity:.32,side:T.DoubleSide})
 }
}

const BAR_AT=11.15
let gsClaspStamp:T.Material|undefined
/** Grand Seiko 16 mm single-fold push-button deployant cover (XGN00116): clear-fitting U-arms, far hinge bar, rounded satin crossbar & bold GS mark. */
function gsDeployantBow(cover:Piece,inner:number,base:number){
 // Clear of the 16.0 mm leather edge (zero clipping!) with sturdy ~1.25 mm beveled U-arms leaving both side push-buttons exposed.
 const tight=inner+.06,out=inner+1.30,climb=(s:number)=>-1.85*(1-smoothstep(s,-5,7.2))
 for(const side of [-1,1])cover.tile({x:side<0?[-out,-tight]:[tight,out],s:[-5,8.25],top:base+1.34,low:base-.35,face:polish,bevel:.30,rise:climb})
 for(const side of [-1,1])put(cover.mount(-5,base-1.35,side*(tight+out)/2),new T.CylinderGeometry(1.18,1.18,out-tight,40).rotateZ(pi/2),polish)
 // Full-width slim polished far hinge cross-bar joining the two U-arms at s = -5 (matching Grand-Seiko-Clasp-16mm-XGN00116.png).
 cover.tile({x:[-out,out],s:[-5.45,-4.35],top:base-.45,low:base-1.45,face:polish,bevel:.24})
 // Broad softly rounded horizontally brushed satin silver crossbar (~6.4 mm) carrying a crisp bold GS emblem.
 cover.tile({x:[-out,out],s:[x=>8.35-.85*(x/out)**2,x=>14.65-.85*(x/out)**2],top:base+1.36,low:base+.04,face:satinAcross,edge:polish,bevel:.46})
 for(const side of [-1,1])cover.tile({x:side<0?[-out,-tight]:[tight,out],s:[7.95,14.35],top:base+1.12,low:base-.35,face:polish,bevel:.28})
 gsClaspStamp??=engraving(7.6,3.8,c=>{
  c.rotate(pi);c.fillStyle='#eef0f2';drawSignature(c,'GS',0,4.8,3.35)
 },0xffffff)
 cover.decal(gsClaspStamp,7.6,3.8,BAR_AT,base+1.37)
}

function sbgm221(a:number,b:number){
 const root=new T.Group()
 buildCase(root);buildBack(root);buildDial(root)
 const material=strapMat??=strapFinish(),{loop,lining}=plain??=plainLeather()
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,BAR.y,BAR.z,1.45)),
  width:18.8,buckleWidth:16.0,thick:2.90,padding:.80,rolled:true,
  material,lining,
  loops:[15.5,22.5],
  holes:{pitch:6.5,from:-BAR_AT,before:4,after:2,shape:()=>new T.CircleGeometry(.72,24)},
  buckle:{metal:polish,bow:()=>0,bar:6.4,depth:1.45,loop,bent:{at:BAR_AT,build:gsDeployantBow}},
  deployant:{metal:polish,matt:frosted,folds:1,length:37,buttons:true,housing:9.8}
 }))
 return root
}

export const models:Models={
 'gs-sbgm221':sbgm221
}
export const prepare:Prepare=()=>needsPaint(strapMat?.map)?preparePattern(LEATHER):undefined
