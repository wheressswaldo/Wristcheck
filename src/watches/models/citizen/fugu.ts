import * as T from 'three'
import {WEEKDAYS,calendarTex,fitted} from '../../calendar.ts'
import {traced} from '../../case.ts'
import {engraving} from '../../clasp.ts'
import {along,spaced} from '../../dial-print.ts'
import {box,coin,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,dialCanvas,once,sharedStd} from '../../materials.ts'
import {caseSkin,curve,dialCode} from '../../brands/seiko-diver.ts'
import {AUTOMATIC,CITIZEN,DIVERS,FIFTY,FORTY,M200,TEN,THIRTY,TWENTY} from '../../print/fugu-print.ts'
import {blackResin,buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const {PI:pi,cos,sin,abs,max,min,floor}=Math
const {clamp,smoothstep}=T.MathUtils

const DIAL_Z=8.9
const DIAL_R=14.62
const GROUND='#050607'
const RED='#c9403c'
const CROWN_ANG=pi/6 // 30 deg below 9 o'clock = 8 o'clock

const dark=sharedStd({color:0x141518,roughness:.58,envMapIntensity:.32})
const rehautMat=sharedStd({color:0x191a1d,roughness:.5,envMapIntensity:.35})

// Helper: point along/across the 8 o'clock crown axis (in +x half-plane before side=-1 mirror).
const beside=(t:number,n:number):Pair=>[t*cos(CROWN_ANG)+n*sin(CROWN_ANG),-t*sin(CROWN_ANG)+n*cos(CROWN_ANG)]

const backPrint=once(()=>engraving(28,28,c=>{
 c.lineWidth=.14
 for(const r of [5.35,8.7]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 // Citizen Promaster double-arrow / mountain emblem in center.
 c.save();c.scale(1.18,1.18)
 c.fill(new Path2D('M-3.1 1.6L-1.4 -1.6L-.25 .6L-.9 1.6H-1.9L-1.4 .65L-2.1 1.6ZM3.1 1.6L1.4 -1.6L.25 .6L.9 1.6H1.9L1.4 .65L2.1 1.6ZM0 -2.1L1.35 .45H.45L0 -.4L-.45 .45H-1.35Z'))
 c.restore()
 along(c,'PROMASTER',-68,68,7.05,'700 2.05px Arial, Helvetica, sans-serif')
 along(c,'CITIZEN',132,228,7.05,'700 2.1px Georgia, serif')
 along(c,'CITIZEN WATCH CO.',-42,42,11.65,'600 1.08px Arial, Helvetica, sans-serif')
 along(c,'WATER RESIST 200M',62,148,11.65,'600 1.05px Arial, Helvetica, sans-serif')
 along(c,'GN-4-S',164,196,11.65,'600 1.05px Arial, Helvetica, sans-serif')
 along(c,'8204-S124906 HST   STAINLESS',208,308,11.65,'600 1.0px Arial, Helvetica, sans-serif')
 c.font='600 1.02px Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='middle'
 c.fillText('980491',0,9.85)
}))

function body(root:T.Group){
 const L=23.7,INNER=10.04
 const flank=traced([[0,20.98],[2,20.88],[4,20.6],[6,20.08],[8,19.35],[10,18.42],[12,17.22],[14,16.05],[16,15.2],[18,14.52],[20,14.08],[22,13.72],[23,13.38],[L,12.55]])
 const deck=traced([[0,8.42],[10,8.28],[16,7.72],[19,6.65],[22,4.85],[L,3.25]])
 const foot=traced([[0,1.95],[14,1.95],[19,1.62],[22,1.12],[L,.9]])
 const tip:Pair[]=[[INNER,L],[10.9,L-.08],[12.15,L-.38],[12.95,L-.72],[13.38,L-1.05]]
 const edge=(from:number,to:number,n:number)=>Array.from({length:n},(_,i):Pair=>{
  const y=from+(to-from)*i/n
  return [flank(abs(y)),y]
 })
 // Crown guards on the 8 o'clock side (side = -1 mirrors +x to -x).
 const guard=[
  ...curve([[flank(4.2),-4.2],[20.68,-5.7],[20.92,-7.1],[21.02,-8.0],beside(21.6,3.3),beside(21.3,3.15)],22),
  ...[20.6,19.8,19.0].map(t=>beside(t,3.10)),
  ...[2.0,0,-2.0].map(n=>beside(18.5,n)),
  ...[19.0,19.8,20.6].map(t=>beside(t,-3.10)),
  ...curve([beside(21.3,-3.15),beside(21.4,-3.2),[16.6,-14.4],[15.8,-15.5],[flank(17.5),-17.5]],22)
 ]
 for(const side of [-1,1] as const){
  const outline=[
   ...tip,
   ...(side===-1?[...edge(L-1.2,-4.0,64),...guard,...edge(-17.7,-(L-1.2),18)]:edge(L-1.2,-(L-1.2),96)),
   ...tip.map(([x,y]):Pair=>[x,-y]).reverse()
  ]
  caseSkin(root,side,outline,{
   inner:INNER,length:L,clip:18.0,flank,
   deck:y=>deck(abs(y)),foot:y=>foot(abs(y)),
   steep:(x,y)=>abs(x*sin(CROWN_ANG)+y*cos(CROWN_ANG))<4.1,
   facet:.16,crownSide:-1
  })
 }
 // Barrel under the bezel closing the case between lugs.
 put(root,polar([[17.4,1.65],[17.95,2.0],[18.65,2.2],[18.65,8.35],[20.1,8.45],[20.2,8.62],[14.2,8.62]]),MAT.steelSatin)
 // Solid screw-down steel caseback with 6 rectangular wrench notches seated flush on the 21 deg bevel.
 put(root,polar([[0,0],[13.5,0],[14.0,.08],[14.4,.26]]),MAT.steelSatin)
 put(root,polar([[14.4,.26],[16.85,1.2],[17.45,1.62],[17.5,1.72]]),MAT.steel)
 const back=groupAt(root)
 back.rotation.y=pi
 put(back,new T.PlaneGeometry(28,28),backPrint(),0,0,.016)
 for(let i=0;i<6;i++){
  const at=groupAt(back,0,0,0,(i+.5)*pi/3)
  const notch=groupAt(at,0,15.55,-.701)
  notch.rotation.x=-.3663
  box(notch,MAT.steel,0,0,-.01,2.0,1.15,.07,.02)
  box(notch,dark,0,0,.02,1.72,.88,.05,.01)
 }
 // 8 o'clock screw-down crown (16 bold flutes, plain polished domed cap).
 // Grouped under 'buttons' because mesh.ts measures case width from -X assuming a 3h/4h crown.
 const buttons=groupAt(root);buttons.name='buttons'
 const arm=groupAt(buttons,0,0,5.2,pi+CROWN_ANG)
 const cr=groupAt(arm)
 cr.rotation.y=pi/2
 put(cr,polar([[1.80,17.8],[1.80,19.8],[2.54,19.95],[2.86,20.15],[2.86,23.25],[2.72,23.48]],16,.25,256,.72),MAT.steel)
 put(cr,polar([[2.72,23.42],[2.66,23.56],[2.34,23.68],[2.16,23.68],[1.90,23.85],[1.15,23.91],[0,23.93]],0,0,72),MAT.steel)
 // Spring bars.
 for(const s of [-1,1])put(root,new T.CylinderGeometry(.78,.78,20.2,24).rotateZ(pi/2),MAT.steel,0,s*21.3,3.1)
}

const insertMat=once(()=>sharedStd({roughness:.46,metalness:.10,envMapIntensity:.30,map:canvasTex(2048,2048,c=>{
 const outer=18.5
 c.translate(1024,1024);c.scale(1024/outer,1024/outer)
 c.fillStyle='#08090b';c.fillRect(-outer,-outer,outer*2,outer*2)
 c.fillStyle='#f4f5f5'
 for(const digits of [TEN,TWENTY,THIRTY,FORTY,FIFTY])c.fill(new Path2D(digits),'evenodd')
 // 12 o'clock inverted triangle with circular recess for lume pip.
 c.beginPath();c.moveTo(-2.30,-18.25);c.lineTo(2.30,-18.25);c.lineTo(0,-15.26);c.closePath();c.fill()
 c.fillStyle='#101114';c.beginPath();c.arc(0,-16.70,.93,0,tau);c.fill()
 c.fillStyle='#f4f5f5'
 for(let i=1;i<60;i++){
  c.save();c.rotate(i*tau/60)
  if(i%5){
   // 4 dots beside 12h triangle, 3 dots between 5-minute bars and numerals.
   if(i<5||i>55||(i+1)%10>2){
    c.beginPath();c.arc(0,-16.05,.40,0,tau);c.fill()
   }
  }else if(i%10){
   // Rounded pill bar at 5, 15, 25, 35, 45, 55.
   const w=.39
   c.beginPath()
   c.arc(0,-17.85,w,pi,0)
   c.arc(0,-15.72,w,0,pi)
   c.closePath();c.fill()
  }
  c.restore()
 }
})}))

function bezel(root:T.Group){
 // Signature "Fugu" bezel: 6 wide smooth lands (12, 2, 4, 6, 8, 10h) alternating with 6 sectors of 4 wide scallops (24 total).
 // Keep upper bevel slope gentle (< 30 deg) so polished/satin steel gleams bright silver.
 const rows:Pair[]=[
  [19.2,8.48],[20.22,8.54],[20.5,8.7],[20.55,8.98],[20.55,10.65],
  [20.48,11.02],[20.22,11.34],[19.82,11.58],[19.35,11.78],[18.85,11.90],[18.42,11.96],[18.30,11.84]
 ]
 const rim=grid(1440,rows.length-1,(u,v)=>{
  const [r,z]=rows[Math.round(v*(rows.length-1))],deg=(360*u)%60,t=u*tau
  const d=abs(deg-30)
  // 4 scallops per sector at d = 4.4 and 13.2 deg, placing a raised tooth at 1, 3, 5, 7, 9, 11h.
  const delta=min(abs(d-4.4),abs(d-13.2))
  const cut=Math.sqrt(max(0,1-(delta/3.15)**2))*1.25*smoothstep(z,8.56,9.45)
  const radius=r-cut*smoothstep(r,19.15,20.54)
  return [sin(t)*radius,cos(t)*radius,z-.38*cut*smoothstep(r,18.9,20.0)*v]
 })
 put(root,rim,MAT.steelSatin)
 // Matte black aluminum insert ring (r = 15.22..18.34 mm).
 const ring=polar([[15.22,11.94],[18.34,11.86]]),{position,uv}=ring.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/37,.5+position.getY(i)/37)
 put(root,ring,insertMat())
 // Thin bright polished steel inner retaining ring around crystal (r = 15.02..15.22 mm) + dark rehaut down to dial.
 put(root,polar([[15.22,11.95],[15.12,11.97],[15.05,11.93],[15.00,11.82]]),MAT.steel)
 put(root,polar([[15.00,11.82],[14.84,11.52],[14.58,DIAL_Z-.02]]),rehautMat)
 // 12 o'clock lume pip inside the bezel triangle.
 coin(root,MAT.mintLume,.86,11.84,.12,0,16.70)
 // Flat mineral crystal.
 put(root,polar([[15.02,11.55],[15.02,11.86],[14.86,11.98],[0,12.0]]),MAT.crystal).renderOrder=1
}

const dialFace=once(()=>sharedStd({roughness:.8,envMapIntensity:.12,map:dialCanvas(2048,DIAL_R,c=>{
 c.fillStyle=GROUND;c.fillRect(-DIAL_R,-DIAL_R,DIAL_R*2,DIAL_R*2)
 // 60-minute perimeter track (r = 13.70..14.32 mm): thin radial ticks + bold rectangular blocks every 5 minutes.
 c.fillStyle='#eef1f0'
 for(let i=0;i<60;i++){
  c.save();c.rotate(i*tau/60)
  if(i%5===0)c.fillRect(-.22,-14.32,.44,.70)
  else c.fillRect(-.065,-14.30,.13,.58)
  c.restore()
 }
 // Traced white dial text.
 c.fillStyle=c.strokeStyle='#f3f4f2'
 for(const p of [CITIZEN,AUTOMATIC,DIVERS])c.fill(new Path2D(p),'evenodd')
 // Crisp WATER RESIST below DIVER'S (avoids seconds-hand occlusion in trace).
 spaced(c,([
  ['W',-3.68,-2.88],['A',-2.85,-2.22],['T',-2.20,-1.65],['E',-1.60,-1.05],['R',-1.00,-.40],
  ['R',.10,.70],['E',.75,1.30],['S',1.35,1.92],['I',2.00,2.22],['S',2.28,2.85],['T',2.92,3.48]
 ] as const).map(([l,a,b])=>[l,a,b]),5.76,.68,.155)
 // Crisp filled red Promaster upward double-chevron emblem below AUTOMATIC.
 c.fillStyle=RED
 c.save();c.translate(0,-4.52);c.scale(.24,.24)
 c.fill(new Path2D('M-3.1 1.6L-1.4 -1.6L-.25 .6L-.9 1.6H-1.9L-1.4 .65L-2.1 1.6ZM3.1 1.6L1.4 -1.6L.25 .6L.9 1.6H1.9L1.4 .65L2.1 1.6ZM0 -2.1L1.35 .45H.45L0 -.4L-.45 .45H-1.35Z'))
 c.restore()
 // Red 200M.
 c.fillStyle=RED
 c.fill(new Path2D(M200),'evenodd')
 // Tiny Japan dial code at 6 o'clock (tucked cleanly outside the 6h marker).
 c.fillStyle='#dce0df'
 dialCode(c,[...'N-JAPAN-N 8200-S11156 Y'].map((ch,i)=>[ch,(i-11)*.235]),13.56)
})}))

const calendarMat=once(()=>sharedStd({roughness:.78,envMapIntensity:.14,map:calendarTex(1024,Math.round(1024*2.3/7.1),{weekday:0,date:7},(c,roll)=>{
 const x0=4.68,x1=11.78,y1=1.15,w=x1-x0,h=2*y1,split=8.62
 const k=1024/w
 c.scale(k,k);c.translate(-x0,y1)
 c.fillStyle='#08090b';c.fillRect(0,-5,20,10)
 c.fillStyle='#3c3f44';c.fillRect(split-.035,-5,.07,10)
 const drawText=(s:string,edges:Pair,color:string,like:string,weight='600')=>{
  c.fillStyle=c.strokeStyle=color
  fitted(c,s,edges,.74,1.46,`${weight} 200px Arial, Helvetica, sans-serif`,like,.06)
 }
 roll('weekday',[x0,-y1,split-x0-.035,h],value=>{
  const col=value===0?'#d6423a':value===6?'#3d92e8':'#f2f4f4'
  drawText(WEEKDAYS[value],[5.16,8.32],col,'SUN','600')
 })
 roll('date',[split+.035,-y1,x1-split-.035,h],value=>{
  const mid=10.28,half=value>9?1.08:.72
  drawText(String(value),[mid-half,mid+half],'#f4f6f6',value>9?'28':'7','700')
 })
})}))

function framePart(root:T.Group,outline:Pair[],holes:Pair[][],material:T.Material,depth=.26){
 put(root,shapeWithHoles(outline,holes,depth,.035),material,0,0,.02)
 for(const h of holes)slab(root,h,MAT.mintLume,.02,depth-.01,.012)
}

function markers(p:T.Group){
 const rim=MAT.steelHand,lume=MAT.mintLume
 // 12 o'clock: iconic "underpants" / shield marker with gently arched top, top-center U-notch, and tapered bottom.
 const topOuter:Pair[]=[
  [0,11.42],[.30,11.46],[.34,12.60],[1.45,12.56],[2.12,12.42],[2.14,10.75],[.68,8.42],[.54,8.28],
  [-.54,8.28],[-.68,8.42],[-2.14,10.75],[-2.12,12.42],[-1.45,12.56],[-.34,12.60],[-.30,11.46]
 ]
 const uHole:Pair[]=[
  [0,11.18],[.48,11.24],[.54,12.34],[1.38,12.32],[1.90,12.22],[1.90,10.86],[.52,8.58],
  [-.52,8.58],[-1.90,10.86],[-1.90,12.22],[-1.38,12.32],[-.54,12.34],[-.48,11.24]
 ]
 framePart(p,topOuter,[uHole],rim,.26)

 // Circular dots at 1, 2, 4, 5, 7, 8, 10, 11 o'clock.
 for(let i=1;i<12;i++){
  if(i%3===0)continue
  const m=groupAt(p,0,0,0,-i*pi/6)
  const ring=new T.Shape();ring.absarc(0,11.37,1.38,0,tau,false)
  const hole=new T.Path();hole.absarc(0,11.37,1.12,0,tau,true)
  ring.holes.push(hole)
  put(m,new T.ExtrudeGeometry(ring,{depth:.26,bevelThickness:.035,bevelSize:.035,bevelOffset:-.035,bevelSegments:3}),rim,0,0,.02)
  coin(m,lume,1.13,.02,.24,0,11.37)
 }

 // 6 and 9 o'clock: extended tapered trapezoid lume plot + separate inward satin-steel triangle.
 for(const i of [6,9]){
  const m=groupAt(p,0,0,0,-i*pi/6)
  const trapOut=mirror([[0,10.05],[1.05,10.05],[1.36,13.02],[0,13.02]])
  const trapIn=mirror([[0,10.25],[.85,10.25],[1.14,12.80],[0,12.80]])
  framePart(m,trapOut,[trapIn],rim,.26)
  // Inward-pointing satin-steel triangle with bright steel border.
  const triOut=mirror([[0,8.42],[.22,8.42],[.78,9.68],[0,9.68]])
  const triIn=mirror([[0,8.64],[.12,8.64],[.54,9.48],[0,9.48]])
  put(m,shapeWithHoles(triOut,[triIn],.22,.025),rim,0,0,.02)
  slab(m,triIn,MAT.steelSatin,.02,.18,.005)
 }
}

function dayDate(p:T.Group){
 // Unified crisp thin polished steel surround framing Day | Date | 3h lume bar.
 const outer:Pair[]=[[4.60,-1.24],[13.18,-1.24],[13.18,1.24],[4.60,1.24]]
 const calHole:Pair[]=[[4.82,-1.02],[11.60,-1.02],[11.60,1.02],[4.82,1.02]]
 const lumeHole:Pair[]=[[11.82,-1.02],[12.96,-1.02],[12.96,1.02],[11.82,1.02]]
 put(p,shapeWithHoles(outer,[calHole,lumeHole],.24,.03),MAT.steelHand,0,0,.02)
 slab(p,lumeHole,MAT.mintLume,.02,.23,.012)
 // Dark inner walls stepping down to calendar wheels.
 const wallOuter:Pair[]=[[4.78,-1.06],[11.62,-1.06],[11.62,1.06],[4.78,1.06]]
 const wallInner:Pair[]=[[4.86,-.98],[11.54,-.98],[11.54,.98],[4.86,.98]]
 put(p,shapeWithHoles(wallOuter,[wallInner],.32,0),dark,0,0,-.32)
 put(p,new T.PlaneGeometry(7.1,2.3),calendarMat(),8.23,0,-.31)
}

function hands(p:T.Group){
 // Hour hand (307 deg CW -> +53 deg CCW): broad hub, neck lume trapezoid, bold kite head with crisp tip.
 const h=handAt(p,'hour',.62,53*pi/180)
 const hOut=mirror([
  [0,-1.65],[.98,-1.45],[1.36,-.72],[1.26,.9],[.70,1.95],[.66,2.85],
  [1.56,3.42],[1.72,5.15],[1.05,6.25],[.14,7.85],[0,8.08]
 ])
 const hLumeNeck=mirror([[0,1.85],[.48,2.02],[.44,2.86],[0,2.95]])
 const hLumeHead=mirror([[0,3.22],[1.26,3.58],[1.44,5.10],[.86,6.08],[0,7.48]])
 framePart(h,hOut,[hLumeNeck,hLumeHead],MAT.steelHand,.13)

 // Minute hand (59.5 deg CW -> -59.5 deg CCW): straight slotted stem + broad arrow head with crisp tip.
 const m=handAt(p,'minute',1.06,-59.5*pi/180)
 const mOut=mirror([
  [0,-2.05],[1.05,-1.85],[1.38,-.85],[1.24,1.15],[.74,1.65],[.70,6.92],
  [1.78,7.38],[1.74,7.78],[.14,11.78],[0,12.12]
 ])
 const mStemHole=mirror([[0,2.25],[.48,2.32],[.46,6.86],[0,6.94]])
 const mHeadHole=mirror([[0,7.26],[1.46,7.62],[0,11.50]])
 framePart(m,mOut,[mStemHole,mHeadHole],MAT.steelHand,.13)

 // Seconds hand (pointer at 213.5 deg CW -> -213.5 deg CCW; lume lollipop on counterweight).
 const s=handAt(p,'seconds',1.50,-213.5*pi/180)
 slab(s,mirror([[.15,.5],[.085,12.6]]),MAT.steel,.02,.07,.012)
 slab(s,mirror([[.22,-3.20],[.26,-.35]]),MAT.steel,.02,.07,.012)
 const ring=new T.Shape();ring.absarc(0,-4.25,1.08,0,tau,false)
 const hole=new T.Path();hole.absarc(0,-4.25,.90,0,tau,true)
 ring.holes.push(hole)
 put(s,new T.ExtrudeGeometry(ring,{depth:.11,bevelThickness:.02,bevelSize:.02,bevelOffset:-.02,bevelSegments:2}),MAT.steelHand,0,0,.01)
 coin(s,MAT.mintLume,.91,.01,.10,0,-4.25)
 // Compact central pinion stack exposing sculpted minute-hand hub.
 coin(p,MAT.steelHand,.46,.55,.95)
 coin(s,MAT.steelHand,.34,0,.14)
 coin(s,MAT.steel,.22,.13,.06)
 coin(s,dark,.11,.18,.02)
}

function dial(root:T.Group){
 const p=groupAt(root,0,0,DIAL_Z)
 const plate=new T.Shape();plate.absarc(0,0,DIAL_R,0,tau)
 const cut=new T.Path()
 cut.moveTo(4.78,-1.02);cut.lineTo(11.54,-1.02);cut.lineTo(11.54,1.02);cut.lineTo(4.78,1.02);cut.closePath()
 plate.holes.push(cut)
 const g=new T.ShapeGeometry(plate,144),{position,uv}=g.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/(2*DIAL_R),.5+position.getY(i)/(2*DIAL_R))
 put(p,g,dialFace()).receiveShadow=true
 dayDate(p)
 markers(p)
 hands(p)
}

const ndLimitsMat=once(()=>sharedStd({roughness:.55,envMapIntensity:.2,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,map:canvasTex(512,128,c=>{
 c.clearRect(0,0,512,128)
 c.fillStyle='#dcdfe0'
 c.font='600 66px Arial, Helvetica, sans-serif'
 c.textAlign='center';c.textBaseline='middle'
 c.fillText('N.D.LIMITS',256,64)
})}))

function strap(band:T.Object3D,a:number,b:number){
 const path=new BandPath(new T.CatmullRomCurve3([
  new T.Vector3(0,18.2,3.1),new T.Vector3(0,20.1,3.1),
  ...wristCurve(a,b,21.3,3.1,1.8).points
 ]))
 const {length}=path
 const wave=(s:number)=>max(0,1-((s-14.0)/4.6)**2)**2+max(0,1-((s-23.6)/4.6)**2)**2
 buildStrap(band,{
  path,width:20,buckleWidth:18,thick:2.8,material:blackResin(),tail:clamp(length-25,27,45),
  resin:{
   half:s=>s<5.4?9.96:9+2.3*(1-smoothstep(s,5.8,42)),
   relief:(_,s)=>.62*(1-smoothstep(s,8.4,9.8))+3.7*wave(s),
   hollow:(_,s)=>3.3*wave(s),
   steps:[5.4],edge:.5
  },
  holes:{pitch:7,before:max(1,min(5,floor((length-24)/7))),after:3,shape:()=>new T.CircleGeometry(1.18,36)},
  keepers:[{at:12,length:6,thick:1.6},{at:21.5,length:6,thick:1.6}],
  buckle:{metal:MAT.steelSatin,bow:x=>.65*x*x,bar:3.8,depth:2.1,prong:2.6}
 })
 // Crisp N.D.LIMITS print on the flat rib between 6 o'clock lugs and first accordion wave.
 // Inside band-6 (already rotated pi around Z), +y goes toward 6 o'clock and -x is viewer right.
 // Reversing v in s flips grid() normal to +Z (outward) and orients the lettering upright.
 const b6=band.getObjectByName('band-6')
 if(b6){
  const sMid=7.1,w=12.4,h=2.5
  const decal=grid(16,4,(u,v)=>{
   const s=sMid+(.5-v)*h
   const {y,z}=path.above(s,2.8/2+.62*(1-smoothstep(s,8.4,9.8))+.035)
   return [-(u-.5)*w,y,z]
  })
  const st=new Float32Array(decal.attributes.position.count).fill(sMid)
  decal.setAttribute('station',new T.BufferAttribute(st,1))
  put(b6,decal,ndLimitsMat())
 }
}

function fugu(a:number,b:number){
 const root=new T.Group()
 body(root);bezel(root);dial(root)
 fitBand(root,a,b,strap)
 return root
}

export const models:Models={
 'citizen-ny0040':fugu
}
