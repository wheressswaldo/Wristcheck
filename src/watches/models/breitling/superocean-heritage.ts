import * as T from 'three'
import {b31Movement} from '../../brands/breitling.ts'
import {calendarTex,figures} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {ClaspSpace,base,engraving,foldTwice} from '../../clasp.ts'
import {inscription} from '../../dial-print.ts'
import {around,engravedInsert,plainRecess} from '../../engraving.ts'
import type {Recess} from '../../engraving.ts'
import {box,coin,flutedCrown,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {dialCanvas,MAT,once,sharedStd} from '../../materials.ts'
import {metal,polishedCeramic} from '../../metal.ts'
import {BREITLING,MONOGRAM,SUPEROCEAN} from '../../print/superocean-heritage-print.ts'
import {sunray} from '../../sunray.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {sin,cos,ceil,hypot,sqrt,max,min,PI:pi}=Math
const {steel,steelSatin,steelHand,lumeGreen:lume,darkVoid}=MAT
const ceramicBlack=polishedCeramic(0x040406,0x101014)
const bezelFill=sharedStd({color:0xf0f1f3,metalness:.26,roughness:.30,emissive:0x24262a,envMapIntensity:.95})
const meshFloor=sharedStd({color:0x141518,metalness:.62,roughness:.58,envMapIntensity:.25})
const rehautBlack=sharedStd({color:0x040406,roughness:.46,metalness:0,envMapIntensity:.06})
const backRingSteel=metal('steel','radial')

const DIAL_Z=8.45,R_DIAL=15.05
const lugTop=traced([[-4,8.18],[0,8.18],[12,8.05],[17,7.62],[20.5,6.65],[22.8,5.42],[24.5,4.18]])
const lugBottom=traced([[-4,2.42],[0,2.42],[12,2.35],[18,2.08],[22,1.76],[24.5,1.48]])
const lugEdge=traced([[-4,20.55],[0,20.55],[4,20.52],[8,19.55],[12,17.4],[15,15.65],[17,15.25],[19,14.72],[21,14.08],[22.5,13.42],[23.5,12.92],[24.0,12.05],[24.5,11.25]])

function monogram(p:T.Group,scale=1,depth=.11){
 p.scale.setScalar(scale)
 for(const {outer,holes} of MONOGRAM)put(p,shapeWithHoles(outer,holes,depth,.012),steelHand)
}

function shell(root:T.Group){
 // Clockwise (r, z) profile for outward normals: top deck -> outer flank -> underside -> back ring -> inner opening.
 put(root,polar([
  [14.5,8.35],[19.5,8.35],[20.28,8.05],[20.52,7.55],[20.52,3.15],[20.12,2.15],[19.55,1.55],
  [18.15,.22],[17.65,.06],[13.85,.06],[13.42,.26],[13.42,1.68],[14.5,1.68]
 ]),steel)
 // Radial-brushed bright steel flat caseback ring + 15-sided polygonal screw-down bevel ring.
 put(root,polar([[18.15,.22],[17.65,.04],[14.3,.04],[13.95,.14]]),backRingSteel)
 put(root,polar([[19.55,1.55],[19.25,.62],[18.15,.22],[17.65,.06]],0,0,15),steel)
 buildLugs(root,{
  inner:11.03,length:24.5,clip:20.08,top:lugTop,bottom:lugBottom,edge:lugEdge,
  face:steel,flank:steel,edgeFinish:steel,bevel:.36,rake:.3,fall:.14,tip:.22
 })
 // Screw-locked rounded-barrel crown (~6.96 mm dia, x_max ~24.45 mm) with 22 curved flutes and centered bold B monogram.
 const crown=flutedCrown(root,{
  x:20.38,z:5.05,radius:3.48,length:4.08,neck:2.15,neckLen:.62,flutes:22,cut:.36,dome:.82,body:steel,cap:steel
 })
 monogram(groupAt(crown,0,-11.0,4.08),1.50,.17)
}

function bezel(root:T.Group){
 // Unidirectional 120-flute coin-edge steel bezel ring: inner step tucked cleanly beneath ceramic edge; smooth rounded coin notches outside.
 put(root,polar([
  [15.62,8.38],[15.62,10.52],[15.76,10.52],[15.76,10.35],[19.86,9.65],
  [19.86,10.10],[20.38,10.10],[20.46,9.92],[20.46,8.26],[20.0,8.12],[19.4,8.12],[19.4,8.35]
 ]),steel)
 put(root,polar([
  [20.42,10.02],[20.94,9.84],[21.0,9.56],[21.0,8.56],[20.90,8.30],[20.42,8.18]
 ],120,.44,120*8,.86),steel)

 // Recessed metallic markings on glossy black ceramic insert (r = 15.72..19.86 mm).
 const recesses:Recess[]=[]
 const cut=(turn:number,r:number,shapes:Recess[])=>{
  for(const shape of shapes)recesses.push(around(shape,r,turn*tau,true))
 }
 // 12h inverted triangle (4.76 mm wide, y = 16.48..19.56 mm).
 cut(0,18.02,[plainRecess([[-2.38,1.54],[2.38,1.54],[0,-1.54]])])
 // 11 remaining five-minute markers: wide bars at 3/6/9 (16.25..19.55 mm), slim bars at 1/2/4/5/7/8/10/11 (16.32..19.52 mm).
 for(let i=1;i<12;i++){
  if(i%3===0)cut(i/12,17.90,[plainRecess([[-.58,-1.65],[.58,-1.65],[.58,1.65],[-.58,1.65]])])
  else cut(i/12,17.92,[plainRecess([[-.21,-1.60],[.21,-1.60],[.21,1.60],[-.21,1.60]])])
 }
 // Gently domed/sloped black ceramic insert meeting the glossy black rehaut cleanly.
 const insertProfile:[number,number][]=[[15.72,10.82],[17.10,10.68],[18.48,10.42],[19.86,10.10]]
 engravedInsert(root,insertProfile,recesses,ceramicBlack,bezelFill,{depth:.14,draft:.035})

 // 12h luminous pearl pip framed in polished steel (~2.18 mm OD).
 const pip=groupAt(root,0,18.36,10.48)
 pip.rotation.x=-.185
 put(pip,polar([[.86,0],[.86,.18],[1.09,.18],[1.09,-.06]]),steel)
 coin(pip,lume,.85,.05,.15)
}

const dialMask=once(()=>dialCanvas(2048,R_DIAL,c=>{
 c.clearRect(-R_DIAL,-R_DIAL,2*R_DIAL,2*R_DIAL)
 c.fillStyle='#ffffff'
 // 300-tick 1/5th-second minute track (60 long minute ticks, 240 short sub-ticks).
 for(let i=0;i<300;i++){
  const deg=i*360/300
  const mod5=i%5===0,mod25=i%25===0
  if(mod25)continue
  // Skip ticks behind 12h circular marker and 6h bottom pip.
  if(deg<4.2||deg>355.8)continue
  if(deg>176.2&&deg<183.8)continue
  // Skip sub-ticks across 26m-28m (SWISS) and 32m-34m (MADE); shorten 27m & 33m long ticks cleanly above SWISS / MADE.
  const inSwissMade=(deg>156.5&&deg<167.5)||(deg>192.5&&deg<203.5)
  if(!mod5&&inSwissMade)continue
  // Skip sub-ticks directly colliding with tapered hour markers.
  const nearHour=Math.min(deg%30,30-(deg%30))
  if(nearHour<1.8)continue
  c.save()
  c.rotate(i*tau/300)
  const w=mod5?.11:.068
  const rOut=(mod5&&inSwissMade)?13.55:14.56
  const rIn=mod5?12.56:13.78
  c.fillRect(-w/2,-rOut,w,rOut-rIn)
  c.restore()
 }
 // Traced BREITLING wordmark and SuperOcean script.
 c.fill(new Path2D(BREITLING),'evenodd')
 c.fill(new Path2D(SUPEROCEAN),'evenodd')
 // 1884 below BREITLING.
 inscription(c,'1884',-4.04,2.48,.71,14)
 // 200M/660FT in light open italic below SuperOcean (spanning ~7.1 mm with smaller M and FT).
 c.save()
 c.translate(0,5.46)
 c.transform(1,0,-.22,1,0,0)
 c.textBaseline='middle';c.textAlign='left'
 const parts:[string,number,number][]=[
  ['2',.92,0],['0',.92,0],['0',.92,0],['M',.66,.08],['/',.96,0],
  ['6',.92,0],['6',.92,0],['0',.92,0],['F',.66,.08],['T',.66,.08]
 ]
 const gap=.095
 let total=-gap
 const widths=parts.map(([txt,sz])=>{
  c.font=`400 ${sz}px Arial, Helvetica, sans-serif`
  const w=c.measureText(txt).width
  total+=w+gap;return w
 })
 let cur=-total/2
 for(let i=0;i<parts.length;i++){
  const [txt,sz,dy]=parts[i]
  c.font=`400 ${sz}px Arial, Helvetica, sans-serif`
  c.fillText(txt,cur,dy)
  cur+=widths[i]+gap
 }
 c.restore()
 // SWISS and MADE cleanly at +/-18 deg (+/-0.314 rad) from 6h, below shortened 27m & 33m ticks.
 for(const side of [-1,1]){
  c.save()
  c.rotate(-side*.314)
  inscription(c,side<0?'SWISS':'MADE',14.22,side<0?2.16:2.02,.44,13)
  c.restore()
 }
}))

const dialMat=once(()=>sunray(dialMask(),{
 shade:new T.Color('#060608'),
 highlight:new T.Color('#232327'),
 lettering:new T.Color('#f0f0ec')
}))

const dateMat=once(()=>sharedStd({roughness:.62,envMapIntensity:.2,map:calendarTex(256,320,{date:8},(c,roll)=>{
 c.fillStyle='#f4f3ef';c.fillRect(0,0,256,320)
 c.strokeStyle='#141315';c.translate(128,160)
 roll('date',[-128,-160,256,320],value=>figures(c,value,{x:0,y:0,height:242,pen:24,one:126,two:198}),'left')
})}))

function markers(p:T.Group){
 // 12 o'clock: 3.24 mm OD circular rim at y = 12.26 mm split by a bold faceted spear clearly separating the two lume crescents.
 const m12=groupAt(p,0,0,0)
 const cy12=12.26
 put(m12,polar([[1.38,0],[1.38,.30],[1.62,.30],[1.62,0]]),steel,0,cy12,0)
 const spearX=(y:number)=>y<cy12?.08+.46*(y-9.40)/(cy12-9.40):.54+.10*(y-cy12)/(14.52-cy12)
 for(const side of [-1,1]){
  const pts:[number,number][]=[]
  const steps=16,rIn=1.36
  for(let k=0;k<=steps;k++){
   const y=cy12-rIn+2*rIn*k/steps
   const xEdge=sqrt(max(0,rIn*rIn-(y-cy12)**2))
   const xMin=spearX(y)+.06
   if(xEdge>xMin)pts.push([side*xEdge,y])
  }
  const inner:typeof pts=[]
  for(let k=pts.length-1;k>=0;k--){
   const y=pts[k][1]
   inner.push([side*(spearX(y)+.06),y])
  }
  const poly=side>0?[...pts,...inner]:[...inner.reverse(),...pts.reverse()]
  slab(m12,poly,lume,.06,.22,.012)
 }
 slab(m12,mirror([[.08,9.40],[.42,10.75],[.54,cy12],[.64,14.52]]),steel,.04,.40,.05)
 // 1, 2, 4, 5, 7, 8, 10, 11h bold faceted tapered wedges; 3 & 9h sleek straight faceted wedges (r = 9.85..14.32).
 for(let i=1;i<12;i++){
  if(i===6)continue
  const at=groupAt(p,0,0,0,-i*pi/6)
  const cardinal=i%3===0
  const outer=cardinal
   ?mirror([[.08,9.85],[.68,14.32]])
   :mirror([[.08,9.85],[.78,14.32]])
  const hole=cardinal
   ?mirror([[.08,10.80],[.20,13.94]])
   :mirror([[.08,10.80],[.21,13.94]])
  const lumePoly=cardinal
   ?mirror([[.06,10.85],[.17,13.90]])
   :mirror([[.06,10.85],[.18,13.90]])
  put(at,shapeWithHoles(outer,[hole],.34,.018),steel,0,0,.02)
  slab(at,lumePoly,lume,.08,.26,.01)
 }
 // 6 o'clock portrait date window frame (2.80 x 3.44 mm), recessed tall date card, and slim 6h bottom lume marker.
 const frameOuter=mirror([[1.40,-12.76],[1.40,-9.32]])
 const frameInner=mirror([[1.24,-12.60],[1.24,-9.48]])
 put(p,shapeWithHoles(frameOuter,[frameInner],.14,.02),steel,0,0,.01)
 box(p,darkVoid,0,-11.04,.02,2.44,3.08,.06,.01)
 put(p,new T.PlaneGeometry(1.96,2.62),dateMat(),0,-11.04,.065)
 // Short faceted marker below the date window at 6h with narrow lume slit.
 const botOuter=mirror([[.72,-14.52],[.58,-13.26]])
 const botHole=mirror([[.22,-14.34],[.18,-13.46]])
 const botLume=mirror([[.19,-14.31],[.15,-13.49]])
 put(p,shapeWithHoles(botOuter,[botHole],.30,.015),steel,0,0,.02)
 slab(p,botLume,lume,.08,.23,.01)
}

function hands(p:T.Group){
 // Hour hand: polished faceted broad-arrow spearhead with deep chevron-notched lume window (posed 305.4 deg CW = +54.6 deg CCW).
 const hh=handAt(p,'hour',.64,54.6*pi/180)
 const hHole=mirror([[.06,7.15],[1.04,3.82],[.08,5.15]])
 const hLume=mirror([[.04,7.06],[.98,3.92],[.05,5.20]])
 put(hh,shapeWithHoles(mirror([[.46,0],[.46,2.95],[2.06,2.95],[.08,8.58]]),[hHole],.17,.025),steel)
 slab(hh,hLume,lume,.06,.12,.01)
 coin(hh,steel,1.26,0,.18)

 // Minute hand: polished faceted sword reaching r = 13.45 mm with slim lume channel to 11.85 mm (posed 50.35 deg CW = -50.35 deg CCW).
 const mh=handAt(p,'minute',1.04,-50.35*pi/180)
 const mHole=mirror([[.18,2.20],[.22,9.25],[.06,11.90]])
 const mLume=mirror([[.15,2.26],[.19,9.20],[.04,11.82]])
 put(mh,shapeWithHoles(mirror([[.48,0],[.80,2.15],[1.02,9.15],[.08,13.45]]),[mHole],.17,.025),steel)
 slab(mh,mLume,lume,.06,.11,.01)
 coin(mh,steel,1.26,0,.17)

 // Seconds hand: slender polished needle reaching r = 13.15 mm with luminous lollipop at r = 8.40 mm (posed 224.2 deg CW = +135.8 deg CCW).
 const sh=handAt(p,'seconds',1.42,135.8*pi/180)
 slab(sh,mirror([[.13,0],[.09,7.75],[.09,9.05],[.06,13.15]]),steel,.02,.09,.01)
 put(sh,polar([[.58,0],[.58,.12],[.72,.12],[.72,0]]),steel,0,8.40,.01)
 coin(sh,lume,.57,.04,.09,0,8.40)
 // Bright raised polished hub ring around recessed dark pinion center.
 put(sh,polar([[.50,.10],[.50,.22],[1.12,.22],[1.12,-.04]]),steel)
 coin(sh,darkVoid,.50,.14,.04)
 coin(sh,steel,.24,.17,.06)
}

function dial(root:T.Group){
 const p=groupAt(root,0,0,DIAL_Z)
 // Deep glossy black rehaut ring meeting the black ceramic insert cleanly without a grey band.
 put(p,polar([[15.72,2.18],[15.56,1.65],[15.02,0]]),rehautBlack)
 const disc=put(p,new T.CircleGeometry(R_DIAL,160),dialMat())
 disc.receiveShadow=true
 monogram(groupAt(p,0,0,.02),1,.11)
 markers(p)
 hands(p)
 // Cambered sapphire crystal rising from bezel inner lip to 12.03 mm total height.
 put(root,grid(256,44,(u,v)=>{
  const r=15.72*v
  return [sin(tau*u)*r,cos(tau*u)*r,12.03-.88*v*v-.40*v**16]
 }),MAT.crystal).renderOrder=1
}

/** Text along a circle with letter tops facing inward toward the centre. */
function alongInward(c:CanvasRenderingContext2D,text:string,from:number,to:number,r:number,font:string){
 c.font=font;c.textAlign='center';c.textBaseline='middle'
 ;[...text].forEach((l,i)=>{
  c.save()
  c.rotate(-(from+(to-from)*(i+.5)/text.length)*pi/180)
  c.fillText(l,0,r)
  c.restore()
 })
}

const backText=once(()=>engraving(40,40,c=>{
 const font='600 1.42px Arial'
 c.strokeStyle='#6d6d72';c.lineWidth=.07
 c.beginPath();c.arc(0,0,14.55,0,tau);c.stroke()
 c.beginPath();c.arc(0,0,19.35,0,tau);c.stroke()
 // All ring text faces tops-inward matching Breitling's official caseback photo, with serial kept well inside the flat satin ring.
 alongInward(c,'BREITLING',156,204,16.70,'bold 1.60px Arial')
 alongInward(c,'MANUFACTURE EN SUISSE',-136,-48,16.70,font)
 alongInward(c,'CERTIFIE CHRONOMETRE',53,138,16.70,font)
 // Vector engraved anchor before CERTIFIE CHRONOMETRE.
 c.save()
 c.rotate(-47.5*pi/180);c.translate(0,16.70)
 c.strokeStyle=c.fillStyle='#4a4a50';c.lineWidth=.14;c.lineCap='round'
 c.beginPath();c.arc(0,-.48,.16,0,tau);c.stroke()
 c.beginPath();c.moveTo(0,-.32);c.lineTo(0,.52);c.moveTo(-.32,-.14);c.lineTo(.32,-.14);c.stroke()
 c.beginPath();c.arc(0,.12,.44,.18*pi,.82*pi);c.stroke()
 c.restore()
 alongInward(c,'AB3111 · 200M',-26,26,15.95,'600 1.36px Arial')
 alongInward(c,'3286269',-14,14,17.15,'500 1.00px Arial')
}))

const rotorArcText=once(()=>engraving(25,25,c=>{
 // Gold-outlined BREITLING cartouche on the satin steel oscillating weight arc.
 c.strokeStyle='#b88e42';c.lineWidth=.14
 c.beginPath()
 c.arc(0,0,11.15,pi/2-.48,pi/2+.48)
 c.arc(0,0,9.15,pi/2+.48,pi/2-.48,true)
 c.closePath();c.stroke()
 c.fillStyle='#b88e42'
 alongInward(c,'BREITLING',-26,26,10.15,'bold 1.52px Arial')
 c.fillStyle='#48484e'
 alongInward(c,'CHRONOMETRE OFFICIELLEMENT CERTIFIE',-56,56,11.75,'.64px Arial')
}))

function back(root:T.Group){
 const p=groupAt(root,0,0,1.65);p.rotation.y=pi
 put(p,new T.CircleGeometry(13.55,160),b31Movement())
 // Open-top 2-spoke skeletonized B31 rotor leaving the 12h balance wheel unobstructed, with satin steel weight arc & gold cartouche.
 const rotor=new T.Group()
 rotor.position.z=.28
 const arc=new T.Shape()
 arc.absarc(0,0,12.32,pi+.18,-.18)
 arc.absarc(0,0,8.75,-.26,pi+.26,true);arc.closePath()
 put(rotor,new T.ExtrudeGeometry(arc,{depth:.28,bevelThickness:.04,bevelSize:.04,bevelSegments:2,curveSegments:64}),steelSatin,0,0,.04)
 // Two lower sculpted steel arms connecting hub to lower oscillating weight (no top spoke over balance wheel).
 for(const ang of [-pi*.62,-pi*1.38]){
  const sp=groupAt(rotor,0,0,.08,ang)
  slab(sp,mirror([[.92,3.1],[.66,9.2]]),steel,.04,.24,.035)
 }
 put(rotor,new T.PlaneGeometry(25,25),rotorArcText(),0,0,.38)
 // Solid brushed steel central rotor hub with 3 small dark retaining pins.
 coin(rotor,steel,3.45,.08,.26)
 coin(rotor,steelSatin,2.65,.32,.10)
 coin(rotor,steel,1.05,.40,.08)
 for(let i=0;i<3;i++)coin(rotor,darkVoid,.28,.40,.06,1.85*sin(i*tau/3+.4),1.85*cos(i*tau/3+.4))
 p.add(rotor)
 // Sapphire display crystal & engraved outer caseback ring.
 put(p,new T.CircleGeometry(13.48,128),MAT.crystal,0,0,1.42).renderOrder=1
 put(p,new T.PlaneGeometry(40,40),backText(),0,0,1.635)
}

/** Collects vertices on a tapered mesh band with `station` attribute for watch-change animation. */
class MeshBuilder {
 private data:Record<'position'|'normal'|'outward'|'occlusion'|'station',number[]>={position:[],normal:[],outward:[],occlusion:[],station:[]}
 private index:number[]=[]
 count=0
 private place:(s:number)=>number[]
 constructor(place:(s:number)=>number[]){this.place=place}
 add(s:number,x:number,v:number,h:number,nx:number,nv:number,nh:number,dark=0){
  const [y,z,c,d]=this.place(s),{position,normal,outward,occlusion,station}=this.data
  position.push(x,y+c*v-d*h,z+d*v+c*h)
  normal.push(nx,c*nv-d*nh,d*nv+c*nh)
  outward.push(0,-d,c)
  occlusion.push(dark)
  station.push(max(0,s))
  return this.count++
 }
 triangle(a:number,b:number,c:number){this.index.push(a,b,c)}
 strip(outer:number,inner:number,n:number){
  for(let q=0;q<n;q++){
   const p=(q+1)%n
   this.triangle(outer+q,outer+p,inner+p)
   this.triangle(outer+q,inner+p,inner+q)
  }
 }
 fan(ring:number,n:number){for(let q=1;q<n-1;q++)this.triangle(ring,ring+q,ring+q+1)}
 build(parent:T.Object3D,material:T.Material){
  const g=new T.BufferGeometry()
  for(const [name,values] of Object.entries(this.data))g.setAttribute(name,new T.Float32BufferAttribute(values,name==='occlusion'||name==='station'?1:3))
  g.setIndex(this.index)
  const m=new T.Mesh(g,material)
  m.castShadow=m.receiveShadow=true
  parent.add(m)
 }
}

const THICK=2.75,LUG_W=21.75,CLASP_W=18.0
function buildMeshHalf(side:T.Object3D,path:BandPath){
 const {length}=path
 const halfW=(s:number)=>T.MathUtils.lerp(LUG_W/2,CLASP_W/2,T.MathUtils.smoothstep(s,2,34))
 const q0=path.above(0,0)
 const place=(s:number)=>{
  if(s<0)return [q0.y+q0.slope.y*s,q0.z+q0.slope.z*s,q0.slope.y,q0.slope.z]
  const q=path.above(min(length,s),0)
  return [q.y,q.z,q.slope.y,q.slope.z]
 }
 const skin=new MeshBuilder(place),dark=new MeshBuilder(place)
 const top=THICK/2,cols=17,pitch=2.16
 const to=length-1.35

 // Curved case-conforming mesh weave: columns run all the way into the lug corners against r = 20.35 mm.
 for(const face of [1,-1]){
  const n=face>0?12:8
  for(let j=0;j<cols;j++){
   const u=(j+.5)/cols-.5
   const xLug=u*LUG_W
   const yCase=sqrt(max(0,20.35*20.35-xLug*xLug))
   const sStart=yCase-q0.y
   const start=sStart+((j%2)*.5)*pitch
   for(let i=0;i<=ceil((to-sStart)/pitch)+1;i++){
    const s=start+i*pitch
    if(s<sStart-.1||s>to+.15)continue
    const hw=halfW(max(0,s)),step=(2*hw)/cols
    const x=u*2*hw
    const a=step*.47,b=pitch*.50
    const rings=([[.84,0,.1],[.96,.07,.75],[1.03,.30,1.35]] as const).map(([k,deep,tilt])=>{
     const first=skin.count
     for(let q=0;q<n;q++){
      const t=q/n*tau*face,p=cos(t),r=sin(t)
      const dx=k*a*p,dv=k*b*r
      const nu=p/a,nv=r/b,l=hypot(nu,nv)||1
      const clampedX=max(-hw,min(hw,x+dx))
      skin.add(s,clampedX,max(sStart-s,min(to-s,dv)),face*(top-deep),nu/l*sin(tilt),nv/l*sin(tilt),face*cos(tilt),deep>.2?.38:0)
     }
     return first
    })
    skin.strip(rings[2],rings[1],n)
    skin.strip(rings[1],rings[0],n)
    skin.fan(rings[0],n)
   }
  }
 }

 // Polished side loops along outer flanks of the tapered mesh.
 const nSide=10
 for(const edge of [-1,1])for(let i=0;i<(to+1.2)/pitch;i++){
  const s=-1.2+(i+.5)*pitch,hw=halfW(max(0,s))
  const ring=(k:number,out:number,tilt:number)=>{
   const first=skin.count
   for(let q=0;q<nSide;q++){
    const t=-edge*q/nSide*tau,h=k*(top-.14)*cos(t),v=k*pitch*.58*sin(t)
    skin.add(s,edge*(hw+out),v,h,edge*cos(tilt),sin(t)*sin(tilt),cos(t)*sin(tilt),out<0?.42:0)
   }
   return first
  }
  const foot=ring(1,-.32,1.3),rim=ring(1,.02,.8),flat=ring(.85,.09,.1)
  skin.strip(foot,rim,nSide);skin.strip(rim,flat,nSide);skin.fan(flat,nSide)
 }

 // Solid interstitial core sheet so skin never shows through between mesh beads.
 const rows=ceil((to+2.2)/(pitch/2)),depth=top-.42
 const line=(signX:number,h:number,nx:number,nh:number)=>Array.from({length:rows+1},(_,i)=>{
  const s=-2.2+(to+2.2)*i/rows,hw=halfW(max(0,s))-.12
  return dark.add(s,signX*hw,0,h,nx,0,nh,.72)
 })
 const quad=(p:number[],q:number[])=>{for(let i=0;i<rows;i++){dark.triangle(p[i],q[i],q[i+1]);dark.triangle(p[i],q[i+1],p[i+1])}}
 quad(line(-1,depth,0,1),line(1,depth,0,1))
 quad(line(1,-depth,0,-1),line(-1,-depth,0,-1))
 quad(line(1,depth,1,0),line(1,-depth,1,0))
 quad(line(-1,-depth,-1,0),line(-1,depth,-1,0))

 // Solid curved end-piece backing between the lugs (flush against midcase) and polished bevelled clasp end-bar.
 const endW=halfW(length)
 for(const [s0,s1,w0,w1,h0,h1] of [
  [-2.6,.2,LUG_W/2-.06,LUG_W/2-.06,top-.45,-top+.08],
  [to-.2,length-.06,endW,endW,top-.02,-top+.02],
  [length-.06,length+.02,endW,endW,top-.18,-top+.02]
 ]){
  const ring=(s:number,w:number):[number,number,number,number]=>[
   skin.add(s,-w,0,h0,0,0,1),skin.add(s,w,0,h0,0,0,1),
   skin.add(s,w,0,h1,0,0,-1),skin.add(s,-w,0,h1,0,0,-1)
  ]
  const a=ring(s0,w0),b=ring(s1,w1)
  skin.triangle(a[0],a[1],b[1]);skin.triangle(a[0],b[1],b[0])
  skin.triangle(a[1],a[2],b[2]);skin.triangle(a[1],b[2],b[1])
  skin.triangle(a[2],a[3],b[3]);skin.triangle(a[2],b[3],b[2])
  skin.triangle(a[3],a[0],b[0]);skin.triangle(a[3],b[0],b[3])
  skin.triangle(b[0],b[2],b[1]);skin.triangle(b[0],b[3],b[2])
  skin.triangle(a[0],a[1],a[2]);skin.triangle(a[0],a[2],a[3])
 }

 dark.build(side,meshFloor)
 skin.build(side,steel)
}

function bracelet(band:T.Group,a:number,b:number){
 // Curved end-link path starting just inside the case rim between the lugs.
 const path=new BandPath(wristCurve(a,b,20.2,3.4,THICK/2+.22))
 for(const half of [12,6]){
  const side=new T.Group()
  side.name='band-'+half
  side.userData.path=path
  side.rotation.z=half===6?pi:0
  buildMeshHalf(side,path)
  band.add(side)
 }
 // Twin push-button butterfly folding clasp sitting flush beneath the meeting mesh bars.
 const space=new ClaspSpace(path,CLASP_W,THICK/2,-THICK/2)
 band.add(space.group)
 base(space,0,space.width/2+.16,[1.12,5.1,1.85],steel)
 foldTwice(space)
}

export const models:Models={
 'breitling-superocean-heritage-42':(a,b)=>{
  const watch=new T.Group()
  shell(watch);back(watch);bezel(watch);dial(watch)
  fitBand(watch,a,b,bracelet)
  return watch
 }
}
