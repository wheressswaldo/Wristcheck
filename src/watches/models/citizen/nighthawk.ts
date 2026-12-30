import * as T from 'three'
import {buildBracelet} from '../../bracelet.ts'
import {figures,windowTex} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving,fold} from '../../clasp.ts'
import type {ClaspStyle} from '../../clasp.ts'
import {along,signature} from '../../dial-print.ts'
import {box,coin,crownRib,flutes,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {NIGHTHAWK,SIX,TWELVE} from '../../print/nighthawk-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

// BJ7000-52E, Citizen Promaster Air Nighthawk Eco-Drive (42 mm, Caliber B877, dual-time GMT, internal slide rule).
// Sizes in mm, measured on official product photo (1946x1946) and Worn & Wound macro/profile/clasp/lume review photos.

const {PI:pi,sin,cos,abs,min,max,log10}=Math
const {smoothstep}=T.MathUtils
const {steel:polish,steelSatin:satin,steelHand:hand,lumeCyan:lume}=MAT
const frosted=metal('steel','frosted')

const DIAL_Z=9.20
const FACE=15.62
const CROWN8_ANG=pi/6 // 30 deg below 9 o'clock = 8 o'clock

const darkMat=sharedStd({color:0x101114,roughness:.58,envMapIntensity:.22})
const whitePaint=sharedStd({color:0xffffff,roughness:.30,metalness:0,envMapIntensity:1.25})
const redPaint=sharedStd({color:0xe22b27,roughness:.38,envMapIntensity:.55})

/* ---------- Case & Dual Crowns ---------- */

const deck=traced([[0,8.55],[12,8.45],[16,8.0],[19,7.1],[21.5,5.6],[23.25,4.15]])
const edge=traced([[0,20.85],[6,20.1],[10,18.7],[12,17.7],[14,16.0],[16,14.5],[18,13.85],[20,13.3],[21.8,12.8],[23.25,12.05]])
const guard={shoulder:3.25,width:(y:number)=>{
 if(y<=3.25||y>=7.8)return 0
 const outer=y<5.4?22.50:22.50-(y-5.4)*1.15
 return max(0,outer-edge(y))*min(1,(y-3.25)*3.0)*(1-smoothstep(y,6.5,7.8))
}}

const promasterPath='M-3.1 1.6L-1.4 -1.6L-.25 .6L-.9 1.6H-1.9L-1.4 .65L-2.1 1.6ZM3.1 1.6L1.4 -1.6L.25 .6L.9 1.6H1.9L1.4 .65L2.1 1.6ZM0 -2.1L1.35 .45H.45L0 -.4L-.45 .45H-1.35Z'

const crownMark=once(()=>engraving(4.2,4.2,c=>{
 c.lineWidth=.20
 c.beginPath();c.arc(0,0,1.72,0,tau);c.stroke()
 c.save();c.scale(.36,.36);c.fill(new Path2D(promasterPath));c.restore()
}))

const backPrint=once(()=>engraving(30,30,c=>{
 c.lineWidth=.14
 for(const r of [6.4,10.2]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 // Center Promaster globe & Eco-Drive mark.
 c.save();c.scale(1.15,1.15);c.fill(new Path2D(promasterPath));c.restore()
 c.font='700 1.45px Georgia, serif';c.textAlign='center';c.textBaseline='middle'
 c.fillText('CITIZEN',0,-4.35)
 c.font='italic 600 1.15px Georgia, serif'
 c.fillText('Eco-Drive',0,4.25)
 along(c,'PROMASTER',-52,52,8.3,'700 1.65px Arial, Helvetica, sans-serif')
 along(c,'WATER RESIST 20 BAR',128,232,8.3,'600 1.12px Arial, Helvetica, sans-serif')
 along(c,'CITIZEN WATCH CO.',-42,42,12.5,'600 1.05px Arial, Helvetica, sans-serif')
 along(c,'ST. STEEL',64,106,12.5,'600 1.02px Arial, Helvetica, sans-serif')
 along(c,'B877-S015777 HSB',122,216,12.5,'600 0.98px Arial, Helvetica, sans-serif')
 along(c,'JAPAN MOV\'T   GN-4W-S',230,304,12.5,'600 0.98px Arial, Helvetica, sans-serif')
}))

export function knurledCrown(parent:T.Group,radius:number,length:number,ribs:number){
 // Cross-hatched/knurled crown cylinder approximated by fine sharp flutes + beveled rings.
 put(parent,polar([[radius*.72,.45],[radius*.62,.35],[radius*.62,-.65]]),satin)
 flutes(parent,ribs,[
  crownRib(radius-.36,.42,.04),
  crownRib(radius,.72,.26),
  crownRib(radius,length-.35,.26),
  crownRib(radius-.32,length-.05,.04)
 ],satin)
 put(parent,polar([[0,length+.25],[radius*.65,length+.23],[radius*.86,length+.12],[radius-.28,length-.04]]),polish)
}

function housing(root:T.Group){
 // Midcase barrel + lower brushed bezel base (42.0 mm width = R 21.0 mm, height 12.6 mm).
 put(root,polar([
  [14.2,1.8],[17.8,1.95],[19.6,2.15],[20.6,2.6],[20.85,3.2],
  [20.85,8.3],[20.95,8.55],[20.95,10.90],[20.88,11.15]
 ]),satin)
 // Gently sloped mirror-polished top bezel gleaming bright silver around the mineral crystal.
 put(root,polar([
  [18.86,12.48],[19.35,12.36],[20.15,11.96],[20.72,11.46],[20.92,11.08]
 ]),polish)
 // Short faceted downturned lugs (46.5 mm lug-to-lug, 22 mm lug width).
 buildLugs(root,{
  inner:11.04,length:23.25,clip:20.1,edge,top:deck,guard,
  bottom:traced([[0,2.15],[12,2.0],[17.5,1.45],[21,1.05],[23.25,.85]]),
  tip:.85,rake:.95,bevel:.28,fall:.32,belly:.04,face:satin,flank:satin,edgeFinish:polish
 })
 // Solid screw-down steel caseback with 6 rectangular wrench notches.
 put(root,polar([[0,0],[14.2,0],[14.8,.14],[15.3,.35]]),satin)
 put(root,polar([[15.3,.35],[17.6,1.25],[18.3,1.72],[18.4,1.85]]),polish)
 const back=groupAt(root)
 back.rotation.y=pi
 put(back,new T.PlaneGeometry(30,30),backPrint(),0,0,.018)
 for(let i=0;i<6;i++){
  const at=groupAt(back,0,0,0,(i+.5)*pi/3)
  const notch=groupAt(at,0,16.4,-.74)
  notch.rotation.x=-.36
  box(notch,polish,0,0,-.01,2.0,1.15,.07,.02)
  box(notch,darkMat,0,0,.02,1.7,.86,.05,.01)
 }

 // 3 o'clock screw-down Promaster crown.
 const crown3=groupAt(root,20.6,0,5.45)
 crown3.rotation.y=pi/2
 knurledCrown(crown3,3.05,4.45,32)
 const cap3=groupAt(crown3,0,0,4.72,pi/2)
 put(cap3,new T.CircleGeometry(1.95,48),frosted,0,0,.01)
 put(cap3,new T.PlaneGeometry(4.2,4.2),crownMark(),0,0,.025)

 // 8 o'clock slide-rule bezel crown (inside 'buttons' so mesh.ts keeps width = 42 mm).
 const buttons=groupAt(root);buttons.name='buttons'
 const arm8=groupAt(buttons,0,0,5.45,pi+CROWN8_ANG)
 const cr8=groupAt(arm8,19.75,0,0)
 cr8.rotation.y=pi/2
 knurledCrown(cr8,2.65,3.55,28)
 // Subtle sculpted shoulder flank around 8h crown.
 box(arm8,satin,19.4,0,0,1.8,6.6,4.2,.35)
}

/* ---------- Internal Rotating Slide Rule & Crystal ---------- */

function drawLogScale(c:CanvasRenderingContext2D,rBase:number,outside:boolean){
 // Logarithmic aviation slide rule aligned at 60 = 12 o'clock (angle = tau * log10(n / 60)).
 const ink='#ffffff',red='#e22f2a'
 for(let k=100;k<1000;k++){
  const n=k/10,step=n<30?2:n<60?5:10
  if(k%step)continue
  const label=n<=25?k%10===0:(n<=60?k%50===0:k%100===0)
  const major=label||(k%10===0&&n<60)
  const h=outside?(label?.96:major?.76:k%5===0?.60:.42):(label?.84:major?.66:k%5===0?.50:.35)
  c.save();c.rotate(tau*log10(n/60))
  c.fillStyle=k===600?red:ink
  const w=outside?(label?.15:major?.10:.07):(label?.135:major?.09:.065)
  c.fillRect(-w/2,-rBase,w,outside?-h:h)
  if(label&&(outside||n!==60)){
   const txt=String(n)
   c.save()
   c.translate(0,outside?-(rBase+1.45):-(rBase-1.18))
   c.fillStyle=k===600&&outside?red:ink
   c.font=outside?'700 1.04px Arial, Helvetica, sans-serif':'700 0.96px Arial, Helvetica, sans-serif'
   c.textAlign='center';c.textBaseline='middle'
   if(k===100&&outside){
    c.strokeStyle=ink;c.lineWidth=.11
    c.strokeRect(-.74,-.58,1.48,1.16)
   }
   c.scale(.92,1)
   c.fillText(txt,0,0)
   c.restore()
  }
  c.restore()
 }
}

const outerRuleMat=once(()=>sharedStd({roughness:.44,metalness:.04,envMapIntensity:.08,map:canvasTex(3072,3072,c=>{
 const R=19.0
 c.translate(1536,1536);c.scale(1536/R,1536/R)
 c.fillStyle='#050608';c.fillRect(-R,-R,R*2,R*2)
 drawLogScale(c,15.58,true)
 // Outer conversion labels & red triangles placed inline with outer numerals (clear of neighboring digits).
 const labels:[string,number,boolean][]=[
  ['FUEL LBS.',74.8,true],['OIL LBS.',95.2,true],['IMP. GAL.',11.55,true],
  ['U.S. GAL.',13.52,true],['KG',16.48,true],['LBS.',37.5,true],['LITERS',47.5,true]
 ]
 c.font='700 0.50px Arial, Helvetica, sans-serif'
 c.textAlign='center';c.textBaseline='middle'
 for(const [txt,val,tri] of labels){
  const ang=tau*log10(val/60)
  c.save();c.rotate(ang)
  c.fillStyle='#f4f6f8'
  c.fillText(txt,0,-17.32)
  if(tri){
   c.fillStyle='#e22f2a'
   c.beginPath();c.moveTo(-.22,-16.72);c.lineTo(.22,-16.72);c.lineTo(0,-16.22);c.closePath();c.fill()
  }
  c.restore()
 }
})}))

function bezelAndCrystal(root:T.Group){
 // Sloped internal rotating slide-rule chapter ring (r = 15.55..18.88 mm, z = DIAL_Z..11.88).
 const ring=polar([[15.55,DIAL_Z],[18.88,11.88]]),{position,uv}=ring.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/38,.5+position.getY(i)/38)
 put(root,ring,outerRuleMat())
 // Thin dark vertical crystal gasket wall.
 put(root,polar([[18.86,11.88],[18.88,12.48]]),darkMat)
 // Flat mineral crystal with subtle chamfer peaking at 12.60 mm.
 put(root,polar([[18.90,12.20],[18.90,12.48],[18.68,12.60],[0,12.60]]),MAT.crystal).renderOrder=1
}

/* ---------- Dial ---------- */

const dialFace=once(()=>sharedStd({roughness:.66,metalness:.14,envMapIntensity:.22,map:dialCanvas(3072,FACE,c=>{
 // Deep charcoal-black subtle radial sunray base.
 const g=c.createRadialGradient(0,0,0,0,0,FACE)
 g.addColorStop(0,'#17191d')
 g.addColorStop(.55,'#0e1013')
 g.addColorStop(1,'#08090b')
 c.fillStyle=g;c.fillRect(-FACE,-FACE,FACE*2,FACE*2)
 // Subtle sunray micro-streaks.
 const rnd=seeded(7000)
 for(let i=0;i<360;i++){
  const a=i*tau/360
  c.strokeStyle=rnd()>.5?'rgba(255,255,255,.018)':'rgba(0,0,0,.025)'
  c.lineWidth=.09
  c.beginPath();c.moveTo(0,0);c.lineTo(FACE*cos(a),FACE*sin(a));c.stroke()
 }

 // Inner fixed logarithmic slide rule (r = 13.78..15.60 mm) + concentric white divider rings.
 c.strokeStyle='#eef2f5';c.lineWidth=.11
 c.beginPath();c.arc(0,0,15.58,0,tau);c.stroke()
 c.beginPath();c.arc(0,0,13.78,0,tau);c.stroke()
 drawLogScale(c,15.54,false)
 // NAUT. & STAT. inline on the inner fixed scale (between 30 and 40) with red reference pointers.
 c.font='700 0.64px Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='middle'
 for(const [txt,val] of [['NAUT.',32.8],['STAT.',37.2]] as const){
  c.save();c.rotate(tau*log10(val/60))
  c.fillStyle='#e22f2a'
  c.beginPath();c.moveTo(-.25,-14.88);c.lineTo(.25,-14.88);c.lineTo(0,-15.46);c.closePath();c.fill()
  c.fillStyle='#f4f6f8'
  c.fillText(txt,0,-14.34)
  c.restore()
 }
 // KM + red triangle near 12h.
 c.save();c.rotate(tau*log10(61.6/60))
 c.fillStyle='#e22f2a'
 c.beginPath();c.moveTo(-.26,-14.84);c.lineTo(.26,-14.84);c.lineTo(0,-15.48);c.closePath();c.fill()
 c.fillStyle='#f4f6f8';c.font='700 0.68px Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='middle'
 c.fillText('KM',.58,-14.38)
 c.restore()

 // Inner aviation time scale (1:10 .. 9:00 along r = 13.20 mm).
 const times:[string,number][]=[
  ['1:10',70],['1:20',80],['1:30',90],['1:40',100],['1:50',110],
  ['2:00',120],['2:30',150],['3:00',180],['3:30',210],['4:00',240],
  ['4:30',270],['5:00',300],['6:00',360],['7:00',420],['8:00',480],['9:00',540]
 ]
 c.fillStyle='#eceff2'
 c.font='700 0.72px Arial, Helvetica, sans-serif'
 c.textAlign='center';c.textBaseline='middle'
 for(const [lbl,mins] of times){
  const n=mins>=100?mins/10:mins
  const ang=tau*log10(n/60)
  c.save();c.rotate(ang);c.translate(0,-13.20)
  c.fillText(lbl,0,0)
  c.restore()
 }

 // 60-minute perimeter track (r = 11.75..12.50 mm).
 c.fillStyle='#ecf0f3'
 for(let i=0;i<60;i++){
  if(i%5===0)continue
  c.save();c.rotate(i*tau/60)
  c.fillRect(-.075,-12.52,.15,.72)
  c.restore()
 }

 // 12h white triangle pointer above 12 numeral (canvas -Y is UP).
 c.fillStyle='#f4f6f8'
 c.beginPath();c.moveTo(0,-15.38);c.lineTo(-.92,-12.58);c.lineTo(.92,-12.58);c.closePath();c.fill()

 // Left-side 24-hour GMT semi-circular sub-scale (spanning -180 deg straight down at 6h to +15 deg CW past 12h).
 const aStart=(-90-180)*pi/180,aEnd=(-90+15)*pi/180
 c.strokeStyle='#e4e8ec';c.lineWidth=.13
 for(const r of [3.10,6.84,8.84]){
  c.beginPath();c.arc(0,0,r,aStart,aEnd,false);c.stroke()
 }
 for(const deg of [-180,15]){
  const rad=(-90+deg)*pi/180
  c.beginPath()
  c.moveTo(3.10*cos(rad),3.10*sin(rad))
  c.lineTo(8.84*cos(rad),8.84*sin(rad))
  c.stroke()
 }
 for(let hr=1;hr<=12;hr++){
  const deg=(hr-12)*15+2
  const rad=deg*pi/180
  c.save();c.rotate(rad)
  if(hr%2===0){
   c.fillStyle='#f2f4f6'
   c.font='600 1.24px Arial, Helvetica, sans-serif'
   c.textAlign='center';c.textBaseline='middle'
   c.fillText(String(hr),0,-5.58)
   c.fillStyle='#df2f2a'
   c.font='700 1.28px Arial, Helvetica, sans-serif'
   c.fillText(String(hr+12),0,-7.88)
  }else{
   c.fillStyle='#e6eaee';c.fillRect(-.08,-6.62,.16,.98)
   c.fillStyle='#df2f2a';c.fillRect(-.09,-8.52,.18,1.12)
  }
  c.restore()
 }

 // Two crisp crosshair lines inside the inner GMT circle (12 o'clock upward and 9 o'clock leftward).
 c.strokeStyle='#e4e8ec';c.lineWidth=.10
 c.beginPath()
 c.moveTo(0,-1.0);c.lineTo(0,-4.75)
 c.moveTo(-1.0,0);c.lineTo(-4.75,0)
 c.stroke()

 // Right-side brand signature: CITIZEN + Eco-Drive + Promaster emblem + traced NIGHTHAWK + crisp WR 200.
 c.fillStyle='#f0f2f4'
 signature(c,'CITIZEN',4.75,-3.18,5.0,1.12,8)
 c.font='italic 600 0.84px Georgia, serif'
 c.textAlign='center';c.textBaseline='middle'
 c.fillText('Eco-Drive',4.75,-1.88)
 // White Promaster double-chevron emblem.
 c.save();c.translate(4.58,.18);c.scale(.29,.37)
 c.fill(new Path2D(promasterPath))
 c.restore()
 // Traced NIGHTHAWK + crisp vector WR 200.
 c.fillStyle='#f2f4f6'
 c.fill(new Path2D(NIGHTHAWK),'evenodd')
 c.font='700 1.02px Arial, Helvetica, sans-serif'
 c.textAlign='center';c.textBaseline='middle'
 c.fillText('WR 200',5.25,3.68)
})}))

const dateMat=once(()=>sharedStd({map:windowTex(2.8,2.3,{date:7},(c,roll)=>{
 c.fillStyle='#ffffff';c.fillRect(-2,-2,4,4)
 c.strokeStyle=c.fillStyle='#101215'
 roll('date',[-1.4,-1.15,2.8,2.3],value=>figures(c,value,{x:0,y:.02,height:1.48,pen:.20,one:.95,two:1.95}))
}),roughness:.52,envMapIntensity:.65}))

function dial(root:T.Group){
 const p=groupAt(root,0,0,DIAL_Z)
 // Dial plate with 3 o'clock rectangular date aperture (x = 6.72..9.88, y = -1.24..1.24).
 const plate=new T.Shape();plate.absarc(0,0,FACE,0,tau,false)
 const cut=new T.Path()
 cut.moveTo(6.72,-1.24);cut.lineTo(9.88,-1.24);cut.lineTo(9.88,1.24);cut.lineTo(6.72,1.24);cut.closePath()
 plate.holes.push(cut)
 const geo=new T.ShapeGeometry(plate,160),{position,uv}=geo.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/(2*FACE),.5+position.getY(i)/(2*FACE))
 put(p,geo,dialFace()).receiveShadow=true

 // Slim bright polished silver date window surround + crisp white date disc.
 const dfOut:Pair[]=[[6.50,-1.46],[10.10,-1.46],[10.10,1.46],[6.50,1.46]]
 const dfIn:Pair[]=[[6.74,-1.22],[9.86,-1.22],[9.86,1.22],[6.74,1.22]]
 put(p,shapeWithHoles(dfOut,[dfIn],.22,.03),polish,0,0,.02)
 put(p,new T.PlaneGeometry(3.2,2.6),dateMat(),8.30,0,-.34)

 // Short luminous 3h baton right outside date window.
 const b3Out:Pair[]=[[10.68,-.50],[12.18,-.50],[12.18,.50],[10.68,.50]]
 const b3In:Pair[]=[[10.80,-.36],[12.06,-.36],[12.06,.36],[10.80,.36]]
 put(p,shapeWithHoles(b3Out,[b3In],.24,.03),hand,0,0,.02)
 slab(p,b3In,lume,.04,.22,.01)

 // 3D traced applied 12 & 6 Arabic numerals (metallic base strictly below lume layer to prevent z-fighting).
 for(const list of [TWELVE,SIX]){
  for(const {outer,holes} of list){
   put(p,shapeWithHoles(outer,holes,.22,.03),hand,0,0,.02)
   put(p,shapeWithHoles(outer,holes,.05,.006),lume,0,0,.285)
  }
 }

 // Applied baton hour markers at 1, 2, 4, 5, 7, 8, 9, 10, 11 o'clock.
 for(let i=1;i<12;i++){
  if(i===3||i===6)continue
  const at=groupAt(p,0,0,0,-i*pi/6)
  const out:Pair[]=[[-.56,9.45],[.56,9.45],[.56,12.35],[-.56,12.35]]
  const inn:Pair[]=[[-.42,9.58],[.42,9.58],[.42,12.20],[-.42,12.20]]
  put(at,shapeWithHoles(out,[inn],.26,.035),hand,0,0,.02)
  slab(at,inn,lume,.04,.24,.012)
 }

 hands(p)
}

/* ---------- Hands (Dual-Time GMT Jets + Broad Syringe Hands) ---------- */

function jetPoints(yCenter:number,dir:1|-1,scale=.82):Pair[]{
 // Sleek miniature fighter jet silhouette pointing radially outward along +Y (dir=1) or -Y (dir=-1).
 const pts:Pair[]=[
  [0,1.25],[.14,.72],[.18,.25],[.95,-.35],[.88,-.52],[.20,-.28],
  [.16,-.72],[.48,-1.02],[.44,-1.16],[0,-.94]
 ]
 return mirror(pts).map(([x,y]):Pair=>[x*scale,yCenter+dir*y*scale])
}

function hands(p:T.Group){
 // Dual-time 24h GMT hand: white fighter jet at inner radius (+4.05 mm) & red fighter jet 180 deg opposite (-5.65 mm).
 const gmt=handAt(p,'gmt',.38,17*pi/180)
 slab(gmt,mirror([[.07,-5.0],[.07,3.5]]),darkMat,.01,.06,.008)
 slab(gmt,jetPoints(4.05,1,.72),whitePaint,.02,.08,.01)
 slab(gmt,jetPoints(-5.65,-1,.76),redPaint,.02,.08,.01)
 coin(gmt,darkMat,.70,0,.13)

 // Hour hand (CW ~307.5 deg -> +52.5 deg CCW): black base stalk + bold broad luminous lance head.
 const hour=handAt(p,'hour',.70,52.5*pi/180)
 slab(hour,mirror([[.42,-2.25],[.48,2.25]]),darkMat,.01,.11,.015)
 const hHeadOut=mirror([[0,1.95],[.98,2.45],[1.22,6.40],[.22,8.72],[0,8.90]])
 const hHeadLume=mirror([[0,2.16],[.82,2.60],[1.04,6.32],[.12,8.44],[0,8.60]])
 put(hour,shapeWithHoles(hHeadOut,[hHeadLume],.15,.025),hand,0,0,.02)
 slab(hour,hHeadLume,lume,.04,.13,.01)
 coin(hour,darkMat,1.02,0,.18)

 // Minute hand (CW ~61 deg -> -61 deg CCW): black base stalk + long luminous lance blade.
 const minute=handAt(p,'minute',1.08,-61*pi/180)
 slab(minute,mirror([[.38,-2.55],[.42,2.75]]),darkMat,.01,.11,.015)
 const mHeadOut=mirror([[0,2.40],[.88,2.80],[.98,10.50],[.20,13.45],[0,13.65]])
 const mHeadLume=mirror([[0,2.62],[.70,2.95],[.80,10.38],[.11,13.18],[0,13.34]])
 put(minute,shapeWithHoles(mHeadOut,[mHeadLume],.15,.025),hand,0,0,.02)
 slab(minute,mHeadLume,lume,.04,.13,.01)
 coin(minute,darkMat,.92,0,.17)

 // Seconds hand (CW 32.5 deg -> -32.5 deg CCW): crisp thin white needle + white center cap.
 const second=handAt(p,'seconds',1.44,-32.5*pi/180)
 slab(second,mirror([[.15,-4.65],[.14,.45],[.075,13.88]]),whitePaint,.02,.08,.01)
 coin(second,whitePaint,.68,0,.14)
 coin(second,hand,.24,.12,.06)
}

/* ---------- Pilot Bracelet & Clasp ---------- */

const citizenLockMark=once(()=>engraving(12.5,3.2,c=>{
 c.fillStyle='#45484c'
 signature(c,'CITIZEN',0,0,11.6,1.95,10)
}))

/** Citizen Promaster folding clasp: brushed cover, twin push buttons, flip-over safety lock stamped CITIZEN. */
export const nighthawkClasp:ClaspStyle={half:16.8,build(space){
 const w=space.width/2+.45,{top}=space,low=space.low+.35,joint=4.5,end=17.6
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-w,w],s:[-end,end-.5],top:top+.58,low,face:satin,edge:polish,bevel:.24})
 cover.pushers(8.2,(top+low)/2+.05,w+.12,[.85,4.6,1.5],polish)
 cover.done()
 const lock=space.piece('clasp-lock',6,end,top+.60,-1.9)
 lock.tile({x:[-w-.06,w+.06],s:[x=>joint+1.4*smoothstep(abs(x),w*.5,w),end],top:top+1.34,low:top+.60,face:satin,edge:polish,bevel:.24})
 lock.decal(citizenLockMark(),12.5,3.2,11.4,top+1.34)
 lock.done()
 fold(space,[end*.42,1.25],[-end*.88,.85],[end*.88,.5])
}}

function nighthawk(a:number,b:number){
 const root=new T.Group()
 housing(root)
 bezelAndCrystal(root)
 dial(root)
 fitBand(root,a,b,(band,a,b)=>{
  const side={width:5.3,face:satin,edge:polish,bevel:.20}
  buildBracelet(band,{
   path:new BandPath(wristCurve(a,b,23.25,3.05,1.9)),
   pitch:8.4,thick:3.45,arch:.42,roll:.90,taper:20/22,core:5.6,
   columns:[
    {...side,x:-8.35},
    {x:0,width:11.1,face:satin,edge:polish,phase:.26,lift:.05,bevel:.20},
    {...side,x:8.35}
   ],
   endLink:{from:16.5,bend:20.4,top:y=>deck(y)-.20,joint:21.6},
   clasp:nighthawkClasp
  })
 })
 return root
}

export const models:Models={
 'citizen-nighthawk':nighthawk
}
