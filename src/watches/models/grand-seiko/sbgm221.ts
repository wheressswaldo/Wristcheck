import * as T from 'three'
import {drawSignature} from '../../brands/grand-seiko.ts'
import {calendarTex,figures} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import type {Piece} from '../../clasp.ts'
import {inscription} from '../../dial-print.ts'
import {pathRecess} from '../../engraving.ts'
import {box,coin,facets,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Point} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,needsPaint,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {layPattern,preparePattern} from '../../patterns.ts'
import {AUTO,GMT,GS,N10,N12,N14,N16,N18,N2,N20,N22,N24,N4,N8,NAME} from '../../print/sbgm221-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models,Prepare} from '../../index.ts'

const {sin,cos,PI:pi,min}=Math
const {lerp,smoothstep}=T.MathUtils

// Grand Seiko Elegance GMT, SBGM221 (Calibre 9S66).
// Diameter 39.5 mm, lug-to-lug 46.9 mm, height 13.7 mm (with tall box-shaped sapphire), band 19 to 16 mm.
// Front measured on CH Premier's straight photo at 19.03 px/mm; side profile, back and clasp from Grand Seiko & AD photos.
const DIAL_Z=9.65,DISC=15.58,CRYSTAL_R=16.72,BEZEL_R=19.36,CASE_R=19.75
const LUG_IN=9.54,LUG_LEN=23.45
const BAR={y:20.65,z:2.45}

const polish=metal('steel','polish'),satin=metal('steel','satin'),satinAcross=metal('steel','satinAcross')
const handSteel=metal('steel','hand'),frosted=metal('steel','frosted')
const rehautWall=sharedStd({color:0xdadcd9,metalness:.55,roughness:.30,envMapIntensity:1.08})
const bluedSteel=metal('blued','hand')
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
const lugTop=traced([[0,8.88],[8,8.82],[14,8.4],[17.5,7.38],[20.5,5.38],[22.5,3.54],[23.45,2.72]])
const lugBottom=traced([[0,3.15],[10,3.25],[16,3.54],[20,2.12],[22.21,1.04]])

// This G has a diagonal stroke and two counters.
function monogram(parent:T.Object3D,depth:number,material:T.Material){
 const mark=groupAt(parent)
 for(const {outline,islands} of pathRecess(GS,1)){
  put(mark,shapeWithHoles(outline,islands,depth-.04,.016),material)
 }
 return mark
}

function buildCase(root:T.Object3D){
 buildLugs(root,{
  inner:LUG_IN,length:LUG_LEN,clip:17.2,
  edge:lugEdge,top:lugTop,bottom:lugBottom,
  bevel:.36,fall:.24,belly:.14,tip:1.24,rake:.34,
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

 // The curved flank ends at a narrow step below the cylindrical bezel band.
 put(root,lookOut(polar([
  [19.12,9.02],[19.39,8.92],[19.56,8.54],[19.69,7.91],[CASE_R,7.22],[19.72,6.36],
  [19.60,5.36],[19.4,4.38],[19.13,3.70],[18.82,3.16],[18.46,2.85],[17.67,2.66],
  [17.66,2.54],[17.89,2.42],[17.89,2.06],[17.81,1.89],[17.30,.50]
 ])),polish)
 put(root,lookOut(polar([
  [16.64,11.19],[16.74,11.43],[17.12,11.40],[17.81,11.16],
  [19.12,10.46],[19.31,10.31],[BEZEL_R,10.19],[BEZEL_R,9.26],[19.19,9.13],[19.12,9.11],[19.12,8.94]
 ])),polish)
 put(root,polar([
  [DISC-.06,DIAL_Z],[15.73,9.95],[16.18,10.69],[16.51,11.24],[16.69,11.39]
 ]),rehautWall).receiveShadow=false

 // Box sapphire. A rounded shoulder catches a narrow highlight above the bezel.
 const glass=put(root,polar([
  [0,13.70],[5,13.63],[10,13.44],[14,13.17],[15.8,13.01],
  [16.11,12.98],[16.32,12.89],[16.46,12.72],[16.54,12.45],[16.59,11.83],[16.70,11.72],[CRYSTAL_R,11.32],
  [16.3,11.38],[16.26,12.30],[16.11,12.46]
 ],0,0,224),MAT.crystal)
 glass.renderOrder=1;glass.castShadow=false
 // Internal reflection at the ground edge of the sapphire.
 const edge=put(root,polar([[16.16,12.80],[16.32,12.61],[16.39,12.27],[16.42,11.49],
  [16.35,11.44],[16.23,11.48],[16.22,12.37],[16.16,12.80]]),
  sharedStd({color:0x596169,metalness:.7,roughness:.12,transparent:true,opacity:.47,depthWrite:false}))
 edge.castShadow=false;edge.receiveShadow=false

 // Signed crown at 3 o'clock (5.84 mm diameter, 24 crisp flared gear flutes, tapered neck, convex mirror dome, bold raised GS).
 const crown=groupAt(root,CASE_R-.05,0,6.15)
 crown.rotation.y=pi/2
 put(crown,polar([[1.92,-.9],[1.92,.28],[2.20,.38]]),polish)
 put(crown,lookOut(polar([
  [2.26,.22],[2.66,.38],[2.90,.64],[2.93,2.74],[2.74,3.04],[2.48,3.18]
 ],24,.32,240,.62)),polish)
 put(crown,lookOut(polar([
  [2.48,3.18],[2.26,3.36],[1.78,3.52],[1.10,3.62],[.42,3.66],[0,3.67]
 ])),polish)
 // Bold sculpted GS emblem with crisp metallic contrast on the domed crown face.
 const mark=monogram(crown,.24,satin)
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

  // Train jewels below the rotor.
  jewel(-65,120,.46);jewel(62,132,.46);jewel(-130,85,.42)

  // Recessed balance wheel well (top-right) with slim champagne-gold balance rim, hairspring, shock jewel & curved + | - regulator arc.
  c.save();c.beginPath();c.arc(92*k,-112*k,3.85,0,tau);c.clip()
  c.fillStyle='#76736d';c.fillRect(-14,-14,28,28)
  gear(148,-95,1.45,18,'#dfd9c9');gear(57,-155,1.72,24,'#cacbca')
  for(let i=0;i<12;i++)ring(92,-112,.45+i*.17,.064,'#bcb7ae')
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

  // The two rounded openings expose the wheel train below the rotor.
  const from=12*pi/180,to=168*pi/180
  const openings=new Path2D()
  for(const side of [-1,1]){
   const cut=new Path2D('M4.7 1.95 L8.5 2.65 Q9.35 2.82 8.97 3.81 A9.75 9.75 0 0 1 4.01 8.89 Q3.18 9.23 2.96 8.28 L2.05 5.02 Q1.93 4.43 2.55 4.06 Q3.32 3.56 3.92 2.35 Q4.13 1.86 4.7 1.95Z')
   openings.addPath(cut,new DOMMatrix([side,0,0,1,0,0]))
  }
  c.save();c.clip(openings)
  // The bridges cover most of the train. Only the edges of the wheels show.
  c.fillStyle='#484847';c.fillRect(-10,0,20,10)
  gear(-132,90,3.55,56,'#c2c5c7');gear(106,126,2.85,52,'#dddfe1')
  ring(-132,90,3.02,.11,'#777a7d')
  const bridge=new Path2D('M-10 4 Q-6 3 -3 6 L-2 10 H-10Z M2 1 H10 V10 H6 L4 7 Q5 5 3 4Z')
  const satin=c.createLinearGradient(-8,3,7,8)
  satin.addColorStop(0,'#ebebeb');satin.addColorStop(.4,'#96989c');satin.addColorStop(.8,'#d6d7d9');satin.addColorStop(1,'#babbbf')
  c.fillStyle=satin;c.fill(bridge);c.strokeStyle='#696b6c';c.lineWidth=.11;c.stroke(bridge)
  screw(-142,139,.60,.62);screw(153,105,.58,-.56);jewel(134,144,.37)
  c.restore()
  const rotor=new Path2D()
  rotor.arc(0,0,12.18,from,to);rotor.arc(0,0,3.25,to,from,true);rotor.closePath()
  rotor.addPath(openings)
  c.save()
  c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=28;c.shadowOffsetY=5
  const rg=c.createLinearGradient(-12,0,12,0)
  rg.addColorStop(0,'#b0b4b9');rg.addColorStop(.32,'#e6e8ea');rg.addColorStop(.68,'#cacdd1');rg.addColorStop(1,'#94989d')
  c.fillStyle=rg;c.fill(rotor,'evenodd')
  c.restore()

  // Fine parallel diagonal-curved Tokyo ribbing across the solid rotor metal (clipped even-odd so cutouts stay open!).
  c.save()
  c.clip(rotor,'evenodd')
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
  c.strokeStyle='#737678';c.lineWidth=.23;c.stroke(openings)
  c.strokeStyle='#f4f4f4';c.lineWidth=.10;c.stroke(openings)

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
  c.save();c.translate(0,4.35);c.fill(new Path2D(GS),'evenodd');c.restore()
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
 map:dialCanvas(3072,DISC,c=>{
  // Warm porcelain ivory dial matching 02_chp.jpg RGB (222, 213, 195) with minimal edge darkening.
  const bg=c.createRadialGradient(0,-.6,1,0,0,DISC)
  bg.addColorStop(0,'#f6f0e1');bg.addColorStop(.75,'#f1ead6');bg.addColorStop(1,'#ebe2cb')
  c.fillStyle=bg;c.fillRect(-DISC,-DISC,2*DISC,2*DISC)

  // Fine contact shadows at the feet of the applied markers.
  c.save()
  c.shadowColor='rgba(46,31,18,.47)';c.shadowBlur=17;c.shadowOffsetY=8
  c.fillStyle='#77736c'
  for(let i=0;i<12;i++){
   const w=i===0||i===6||i===9?1.7:1.21
   c.fillRect(-w/2,-14.88,w,i===3?1.05:3.4)
   c.rotate(pi/6)
  }
  c.restore()

  // 48 crisp black minute ticks (4 between every pair of hours, none behind the 12 applied hour markers).
  c.fillStyle='#080b12'
  for(let i=0;i<60;i++){
   if(i%5===0)continue
   c.save();c.rotate(i*pi/30)
   c.fillRect(-.063,-15.08,.126,.88)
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

  // The 3 o’clock date replaces the numeral 6.
  for(const path of [NAME,AUTO,GMT,N24,N2,N4,N8,N10,N12,N14,N16,N18,N20,N22]){
   const ink=new Path2D(path)
   c.fill(ink,'evenodd')
   if(path===NAME||path===AUTO||path===GMT){
    c.lineJoin='round';c.lineWidth=.014;c.strokeStyle=c.fillStyle;c.stroke(ink)
   }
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

// The flat tables reflect the dark dial-side field within the bezel.
// Leave the sloping cuts exposed to the studio lights.
function shadeTable(mesh:T.Mesh,amount:number){
 const g=mesh.geometry
 g.setAttribute('occlusion',new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(amount),1))
}

// A vertical skirt carries the long mirror cuts. At 12, 6 and 9 the two
// lands share a body and meet at a narrow V cut, continuous to the outer end.
function baton(holder:T.Object3D,inner:number,half:number,twin=false){
 const outer=14.94,h=.57,cut=twin?.28:.36,y=inner+.28
 const profile=twin
  ?[[-half,.32],[-half+cut,h],[-.16,h],[0,.49],[.16,h],[half-cut,h],[half,.32]]
  :[[-half,.32],[-half+cut,h],[half-cut,h],[half,.32]]
 const row=(v:number):Point[]=>profile.map(([x,z])=>[x,v===inner&&z>.32?y:v,z])
 const a=row(inner),b=row(outer),walls:Point[][]=[],tops:Point[][]=[]
 const foot=(p:Point):Point=>[p[0],inner,.32]
 for(let i=1;i<a.length;i++){
  const faces=a[i][2]===h&&a[i-1][2]===h?tops:walls
  faces.push([a[i-1],a[i],b[i],b[i-1]])
  if(i>1&&i<a.length-1)walls.push([foot(a[i-1]),foot(a[i]),a[i],a[i-1]])
  else if(i===1)walls.push([a[0],foot(a[1]),a[1]])
  else walls.push([foot(a[i-1]),a[i],a[i-1]])
 }
 box(holder,polish,0,(inner+outer)/2,.165,2*half,outer-inner,.31,.015)
 facets(holder,[...walls,b],polish)
 const table=facets(holder,tops,handSteel)
 const middle=(inner+outer)/2
 table.geometry.translate(0,-middle,0);table.position.y=middle
 shadeTable(table,.58)
}

// Both hands have a single flat table. The long chamfers meet at a
// clipped tip, with a second pair of cuts running back to the counterweight.
function dauphine(parent:T.Object3D,tail:number,tip:number,w:number,cut:number){
 const outline=(inset:number,z:number):Point[]=>{
  const end=tail+inset*2.55,point=tip-inset*(tip/w)*.9
  const side=w-inset
  return [[-.045,end,z],[.045,end,z],[side,.08,z],[.055,point,z],[-.055,point,z],[-side,.08,z]]
 }
 const base=outline(0,0),rim=outline(0,.075),top=outline(cut,.255)
 const between=(a:Point[],b:Point[])=>a.map((p,i)=>[p,a[(i+1)%a.length],b[(i+1)%a.length],b[i]])
 facets(parent,[...between(base,rim),base.slice().reverse()],polish)
 facets(parent,between(rim,top),polish)
 shadeTable(facets(parent,[top],handSteel),.49)
}

function buildDial(root:T.Object3D){
 const p=groupAt(root,0,0,DIAL_Z)
 const face=put(p,new T.CircleGeometry(DISC,160),dialMat())
 face.receiveShadow=true

 // Applied diamond-cut Zaratsu hour markers: twin-rail double batons at 12/6/9, solid faceted block at 3, single batons elsewhere.
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  const twin=i===0||i===6||i===9
  baton(holder,i===3?13.78:11.4,twin?.91:.67,twin)
 }

 // Applied diamond-cut GS emblem at 12 o'clock (~3.05 x 2.40 mm, sculpted polish contrast straight-on & in daylight).
 const mark=monogram(p,.36,polish)
 mark.position.set(0,7.74,.02)
 for(const letter of mark.children)lean(letter as T.Mesh,6)

 // Framed 3 o'clock date window (aperture 2.80 x 2.36 mm, bright polished silver beveled frame 4.32 x 3.68 mm).
 const w=1.44,h=1.20,date=groupAt(p,11.15,0)
 const datePlane=put(date,new T.PlaneGeometry(2*w+.12,2*h+.12),dateDisc(),0,0,.025)
 datePlane.receiveShadow=false
 const rect=(x:number,y:number,z:number,r:number):Point[]=>Array.from({length:20},(_,i)=>{
  const corner=Math.floor(i/5),a=(corner+i%5/4)*pi/2
  return [(corner===0||corner===3?1:-1)*(x-r)+r*cos(a),(corner<2?1:-1)*(y-r)+r*sin(a),z]
 })
 const rings=[rect(w,h,.03,.04),rect(w+.18,h+.17,.37,.07),rect(1.86,1.56,.37,.11),rect(2.16,1.84,.08,.19),rect(2.16,1.84,.01,.19)]
 for(let k=1;k<rings.length;k++){
  const side=facets(date,rings[k].map((p,i)=>{
   const j=(i+1)%rings[k].length
   return [rings[k-1][i],p,rings[k][j],rings[k-1][j]]
  }),k===2?handSteel:polish)
  if(k===1||k===3)lit(side,k===1?51:38)
 }

 // Pinion base post.
 coin(p,polish,.48,.15,1.72)

 // 1. Heat-blued steel 24-hour GMT hand (lowest hand, vivid cobalt-blue sheen, 0.88 mm shaft, pointing at 10h = 151.7 deg CW).
 const gmt=handAt(p,'gmt',.62,-151.7*pi/180)
 slab(gmt,mirror([[.53,-.4],[.29,6.94],[.86,6.91],[.035,9.68]]),bluedSteel,0,.13,.055)
 coin(gmt,bluedSteel,.66,0,.13)

 // 2. Zaratsu dauphine hour hand (10:08:42 -> 55.7 deg CCW).
 const hour=handAt(p,'hour',1.02,55.7*pi/180)
 dauphine(hour,-3.58,9.20,1.47,.28)
 coin(hour,polish,.68,-.04,.22)

 // 3. Zaratsu dauphine minute hand (10:08:42 -> -51.93 deg CCW).
 const minute=handAt(p,'minute',1.44,-51.93*pi/180)
 dauphine(minute,-3.30,14.05,1.13,.245)
 coin(minute,polish,.60,-.04,.20)

 // 4. Slender mirror-polished seconds hand (42 s -> 107.85 deg CCW) with crisp 1.3 mm bright hub & tiny pinhole.
 const seconds=handAt(p,'seconds',1.84,107.85*pi/180)
 // The sweep hand curves down over the minute track. Its rounded upper
 // edge reflects a thin stripe all the way through the counterweight.
 const stations=[[-4.46,.02,0],[-4.39,.19,0],[-4.23,.27,0],[-.5,.205,0],[.5,.126,0],
  [12,.08,0],[13.5,.068,-.02],[14.2,.061,-.055],[14.65,.055,-.15],[15.04,.047,-.26]]
 put(seconds,grid(20,stations.length-1,(u,v)=>{
  const [y,w,z]=stations[Math.round(v*(stations.length-1))]
  return [w*sin(tau*u),y,z+.086*cos(tau*u)]
 }),polish)
 put(seconds,polar([[.15,.15],[.26,.215],[.39,.215],[.48,.195],[.55,.16],[.58,.12],[.58,-.04]],0,0,80),polish)
 coin(seconds,screwDark,.185,.115,.04)
 coin(seconds,polish,.073,.15,.04)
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
  c.rotate(pi);c.scale(1.49,1.35);c.fillStyle='#eef0f2';c.fill(new Path2D(GS),'evenodd')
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
