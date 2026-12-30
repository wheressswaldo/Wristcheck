import * as T from 'three'
import {buildBracelet} from '../../bracelet.ts'
import {powermatic80} from '../../brands/tissot.ts'
import {figures,windowTex} from '../../calendar.ts'
import {buildLugs,traced} from '../../case.ts'
import {engraving,fold} from '../../clasp.ts'
import type {ClaspStyle} from '../../clasp.ts'
import {along} from '../../dial-print.ts'
import {around,engravedInsert,pathRecess,plainRecess} from '../../engraving.ts'
import {coin,crownRib,flutes,grid,groupAt,handAt,mirror,polar,put,shapeWithHoles,slab,tau,wire} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,dialCanvas,once,seeded,sharedStd} from '../../materials.ts'
import {polishedCeramic,metal} from '../../metal.ts'
import {DEPTH,FIFTY,FORTY,TEN,THIRTY,TISSOT,TWENTY,YEAR} from '../../print/seastar-print.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

// T120.407.11.041.03, Tissot Seastar 1000 Powermatic 80 (43 mm, blue gradient dial, ceramic bezel).
// Sizes in mm, measured on official product photos (1550x1550 front, profile, clasp, exhibition back).

const {PI:pi,sin,cos,abs,min,max}=Math
const {smoothstep}=T.MathUtils
const {steel:polish,steelSatin:satin,steelHand:hand,lumeGreen:lume}=MAT
const turned=metal('steel','turned'),frosted=metal('steel','frosted')

const DIAL_Z=9.0
const FACE=16.25

/* ---------- Case ---------- */

const deck=traced([[0,8.75],[12,8.6],[16,8.15],[19,7.45],[22,6.35],[24.6,4.95]])
const edge=traced([[0,21.05],[6,20.2],[10,18.7],[12,17.7],[14,16.25],[16,14.92],[18,14.58],[20,14.22],[22,13.86],[23.2,13.52],[24.1,12.2],[24.6,11.15]])
const guard={shoulder:3.45,width:(y:number)=>{
 if(y<=3.45||y>=8.6)return 0
 const outer=y<6.05?23.12:23.12-(y-6.05)*1.28
 return max(0,outer-edge(y))*min(1,(y-3.45)*2.8)*(1-smoothstep(y,7.2,8.6))
}}

const crownMark=once(()=>engraving(4.4,4.4,c=>{
 c.lineWidth=.22
 c.beginPath();c.arc(0,0,1.95,0,tau);c.stroke()
 c.fillRect(-1.25,-1.15,2.5,.46)
 c.fillRect(-.28,-.72,.56,1.98)
}))

function housing(root:T.Group){
 put(root,polar([[15.5,8.8],[20.3,8.8],[20.85,8.5],[21.05,8.05],[21.05,3.2],[20.75,2.5],[19.5,2.05],[17.8,1.95],[14.8,1.95]]),satin)
 buildLugs(root,{
  inner:10.54,length:24.6,clip:20.2,edge,top:deck,guard,
  bottom:traced([[0,2.2],[13,2.05],[18,1.5],[22,1.25],[24.6,1.15]]),
  tip:.85,rake:.75,bevel:.24,fall:.28,belly:.05,face:satin,flank:satin,edgeFinish:polish
 })
 // Screw-down fluted crown at 3 o'clock with raised Tissot T on cap.
 const crown=groupAt(root,20.7,0,5.55)
 crown.rotation.y=pi/2
 put(crown,polar([[2.4,.5],[2.0,.4],[2.0,-.6]]),polish)
 flutes(crown,24,[crownRib(2.85,.45,.04),crownRib(3.46,.78,.42),crownRib(3.46,3.55,.42),crownRib(3.05,3.85,.04)],polish)
 put(crown,polar([[0,4.48],[2.15,4.44],[2.85,4.28],[3.22,4.08],[3.32,3.92],[3.06,3.82]]),polish)
 const cap=groupAt(crown,0,0,4.46,pi/2)
 put(cap,new T.CircleGeometry(2.1,48),frosted,0,0,.01)
 put(cap,new T.PlaneGeometry(4.4,4.4),crownMark(),0,0,.025)
}

/* ---------- Bezel ---------- */

const ceramicBlue=polishedCeramic(0x03385d)
const enamel=sharedStd({color:0xf2f6f9,roughness:.28,metalness:.22,envMapIntensity:.75})
const rehautMat=sharedStd({color:0x093554,metalness:.72,roughness:.24,envMapIntensity:.85})

function bezel(root:T.Group){
 // Coin-edge unidirectional bezel rim (120 crisp notches, outer R = 21.50 mm = 43.0 mm case).
 put(root,polar([[20.48,12.02],[20.58,12.12],[20.88,12.08]]),polish)
 const rows:Pair[]=[
  [20.88,12.08],[21.18,11.92],[21.42,11.68],[21.50,11.38],
  [21.50,9.32],[21.38,9.02],[20.95,8.88],[20.1,8.84]
 ]
 put(root,grid(120*10,rows.length-1,(u,v)=>{
  const [radius,z]=rows[Math.round(v*(rows.length-1))]
  const wave=.5-.5*cos(u*120*tau)
  const reach=max(min(radius,20.92),radius-.36*wave*smoothstep(radius,20.88,21.50))
  return [sin(u*tau)*reach,cos(u*tau)*reach,z]
 }),polish)

 // Glossy blue ceramic insert with recessed silver numerals and 20-minute graduation.
 const bar=(r0:number,r1:number,half:number)=>plainRecess([[-half,r0-18.6],[half,r0-18.6],[half,r1-18.6],[-half,r1-18.6]])
 const marks=[TEN,TWENTY,THIRTY,FORTY,FIFTY].flatMap(path=>pathRecess(path,1))
 for(let i=1;i<60;i++){
  if(i%10===0)continue
  if(i%5===0)marks.push(around(bar(17.45,20.22,.31),18.6,i*tau/60))
  // The 10 and the 20 stand where the marks beside them would.
  else if(i<19&&i!==9&&i!==11)marks.push(around(bar(17.65,20.02,.10),18.6,i*tau/60))
 }
 // 12h inverted triangle framing the luminous pip.
 marks.push(around(plainRecess([[0,-1.48],[1.85,1.62],[-1.85,1.62]]),18.80,0,true))
 engravedInsert(root,[[16.92,12.50],[20.52,12.06]],marks,ceramicBlue,enamel,{depth:.055,draft:.014})

 // 12h luminous pip inside polished surround.
 coin(root,polish,.94,12.22,.22,0,19.34)
 coin(root,lume,.80,12.28,.21,0,19.34)

 // Inner steel retaining lip + metallic blue rehaut down to dial.
 put(root,polar([[16.44,12.42],[16.66,12.52],[16.94,12.50]]),polish)
 put(root,polar([[16.12,DIAL_Z-.04],[16.26,10.7],[16.44,12.42]]),rehautMat)

 // Gently domed sapphire crystal peaking at 12.70 mm.
 put(root,grid(256,20,(u,v)=>[16.48*v*sin(u*tau),16.48*v*cos(u*tau),12.70-.28*v*v-.08*smoothstep(v,.94,1)]),MAT.crystal).renderOrder=1
}

/* ---------- Dial ---------- */

function drawSeastar(c:CanvasRenderingContext2D){
 // Crisp geometric stencil SEASTAR wordmark matching exact bounds (x=-4.18..4.18, y=+4.32..+5.05 in canvas +Y down).
 c.save()
 c.fillStyle='#f6faff'
 c.translate(0,4.69)
 c.font='700 1.06px Arial, Helvetica, sans-serif'
 c.textAlign='center';c.textBaseline='middle'
 const letters:[string,number][]=[['S',-3.60],['E',-2.40],['A',-1.18],['S',.06],['T',1.26],['A',2.46],['R',3.66]]
 for(const [ch,x] of letters){
  c.save();c.translate(x,0);c.scale(1.44,.78);c.fillText(ch,0,0);c.restore()
 }
 c.fillStyle='#064b74'
 c.fillRect(-4.4,-.085,8.8,.08)
 c.restore()
}

const dialFace=once(()=>sharedStd({roughness:.52,metalness:.22,envMapIntensity:.45,map:dialCanvas(2048,FACE,c=>{
 // Deep oceanic fumé radial gradient (vibrant deep teal-blue center -> midnight navy edge).
 const g=c.createRadialGradient(0,0,0,0,0,FACE)
 g.addColorStop(0,'#096b9e')
 g.addColorStop(.38,'#075a88')
 g.addColorStop(.68,'#05446b')
 g.addColorStop(.88,'#042947')
 g.addColorStop(1,'#03182e')
 c.fillStyle=g;c.fillRect(-FACE,-FACE,FACE*2,FACE*2)

 // Subtle fine horizontal metallic sheen.
 const rnd=seeded(1853)
 for(let i=0;i<600;i++){
  const y=(rnd()*2-1)*FACE,a=.014+rnd()*.020
  c.fillStyle=rnd()>.5?`rgba(150,215,248,${a})`:`rgba(2,15,28,${a})`
  c.fillRect(-FACE,y,FACE*2,.05)
 }

 // 60-minute perimeter track (r = 15.05..15.82 mm).
 c.fillStyle='#e2ebf1'
 for(let i=0;i<60;i++){
  c.save();c.rotate(i*tau/60)
  if(i%15===0)c.fillRect(-.16,-15.82,.32,.78)
  else if(i%5===0)c.fillRect(-.11,-15.82,.22,.74)
  else c.fillRect(-.048,-15.78,.096,.64)
  c.restore()
 }

 // Traced TISSOT, 1853, and 30 bar (300m / 1000 ft).
 c.fillStyle='#f0f5f8'
 for(const p of [TISSOT,YEAR,DEPTH])c.fill(new Path2D(p),'evenodd')

 // Crisp unoccluded SEASTAR & POWERMATIC 80.
 drawSeastar(c)
 c.fillStyle='#eef5fa'
 c.font='600 0.88px Arial, Helvetica, sans-serif'
 c.textAlign='center';c.textBaseline='middle'
 const pm='POWERMATIC 80',pmW=8.45
 Array.from(pm).forEach((ch,i)=>{
  const x=-pmW/2+(i+.5)*(pmW/pm.length)
  c.save();c.translate(x,5.96);c.scale(1.02,1);c.fillText(ch,0,0);c.restore()
 })

 // SWISS MADE flanking 6h baton.
 c.font='500 0.72px Arial, Helvetica, sans-serif'
 for(const [word,startDeg,stepDeg] of [['SWISS',-16.5,2.15],['MADE',9.6,2.35]] as const){
  Array.from(word).forEach((ch,i)=>{
   c.save()
   c.rotate(-(startDeg+i*stepDeg)*pi/180)
   c.translate(0,13.95)
   c.fillText(ch,0,0)
   c.restore()
  })
 }
})}))

const dateMat=once(()=>sharedStd({map:windowTex(3.2,3.2,{date:8},(c,roll)=>{
 c.fillStyle='#f7f8fa';c.fillRect(-2,-2,4,4)
 c.strokeStyle=c.fillStyle='#101318'
 roll('date',[-1.6,-1.6,3.2,3.2],value=>figures(c,value,{x:0,y:.02,height:1.92,pen:.26,one:1.15,two:2.25}))
}),roughness:.62,envMapIntensity:.45}))

const dateBevelMat=sharedStd({color:0x06253c,roughness:.38,metalness:.35,envMapIntensity:.6})

function framePart(root:T.Group,outline:Pair[],holes:Pair[][],material:T.Material,depth=.26){
 put(root,shapeWithHoles(outline,holes,depth,.038),material,0,0,.02)
 for(const h of holes)slab(root,h,lume,.02,depth-.012,.012)
}

function dial(root:T.Group){
 const p=groupAt(root,0,0,DIAL_Z)
 // Dial plate with circular 6h date cutout centered at (0, -9.85), r = 1.44 mm.
 const plate=new T.Shape();plate.absarc(0,0,FACE,0,tau,false)
 const hole=new T.Path();hole.absarc(0,-9.85,1.44,0,tau,true)
 plate.holes.push(hole)
 const geo=new T.ShapeGeometry(plate,160),{position,uv}=geo.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/(2*FACE),.5+position.getY(i)/(2*FACE))
 put(p,geo,dialFace()).receiveShadow=true

 // Circular date recess + white date wheel.
 put(p,polar([[1.44,0],[1.38,-.06],[1.28,-.36]]),dateBevelMat,0,-9.85,0)
 put(p,new T.CircleGeometry(1.52,48),dateMat(),0,-9.85,-.38)

 // 12h inverted triangle marker.
 const triOut:Pair[]=[[-1.66,14.32],[1.66,14.32],[0,11.35]]
 const triIn:Pair[]=[[-1.32,14.06],[1.32,14.06],[0,11.78]]
 framePart(p,triOut,[triIn],hand,.28)

 // 3h & 9h horizontal baton markers.
 for(const s of [-1,1]){
  const x0=s>0?11.05:-14.18,x1=s>0?14.18:-11.05
  const out:Pair[]=[[x0,-.86],[x1,-.86],[x1,.86],[x0,.86]]
  const inn:Pair[]=[[x0+.24,-.62],[x1-.24,-.62],[x1-.24,.62],[x0+.24,.62]]
  framePart(p,out,[inn],hand,.28)
 }

 // 6h short vertical baton marker below date window.
 const b6Out:Pair[]=[[-.80,-14.68],[.80,-14.68],[.80,-11.92],[-.80,-11.92]]
 const b6In:Pair[]=[[-.58,-14.44],[.58,-14.44],[.58,-12.16],[-.58,-12.16]]
 framePart(p,b6Out,[b6In],hand,.28)

 // Circular dot markers at 1, 2, 4, 5, 7, 8, 10, 11h.
 for(let i=1;i<12;i++){
  if(i%3===0)continue
  const at=groupAt(p,13.80*sin(i*pi/6),13.80*cos(i*pi/6))
  put(at,polar([[.86,.30],[.96,.32],[1.06,.27],[1.14,.14],[1.14,0]],0,0,56),hand)
  coin(at,lume,.88,.04,.25)
 }

 hands(p)
}

/* ---------- Hands ---------- */

const circle=(r:number)=>Array.from({length:40},(_,i):Pair=>[r*cos(i*tau/40),r*sin(i*tau/40)])

function hands(p:T.Group){
 // Hour hand (CW ~305.5 deg -> +54.5 deg CCW): bright beveled silver base + bold blunt-pointed lume blade + tapered tail.
 const hour=handAt(p,'hour',.66,54.5*pi/180)
 const hOut=mirror([
  [0,-2.95],[.84,-2.95],[1.06,-2.45],[1.18,-1.0],[1.26,1.10],[1.24,7.75],[.48,8.95],[0,9.12]
 ])
 const hLume=mirror([[0,2.45],[.90,2.55],[.90,7.62],[.30,8.58],[0,8.74]])
 put(hour,shapeWithHoles(hOut,[hLume],.18,.04),hand,0,0,.02)
 slab(hour,hLume,lume,.04,.16,.012)
 coin(hour,hand,1.22,0,.24)

 // Minute hand (CW ~49.5 deg -> -49.5 deg CCW): matching beveled silver base + long pointed lume blade + tapered tail.
 const minute=handAt(p,'minute',1.12,-49.5*pi/180)
 const mOut=mirror([
  [0,-2.90],[.78,-2.90],[.98,-2.45],[1.08,-.95],[1.14,1.15],[1.12,13.05],[.40,14.08],[0,14.24]
 ])
 const mLume=mirror([[0,2.75],[.78,2.85],[.78,12.90],[.24,13.74],[0,13.90]])
 put(minute,shapeWithHoles(mOut,[mLume],.17,.035),hand,0,0,.02)
 slab(minute,mLume,lume,.04,.15,.012)
 coin(minute,hand,1.10,0,.22)

 // Seconds hand (CW 216 deg -> -216 deg CCW): needle + circular lume lollipop + bold Tissot 'T' counterweight.
 const second=handAt(p,'seconds',1.54,-216*pi/180)
 slab(second,mirror([[.16,.75],[.08,15.15]]),hand,.02,.08,.012)
 // Circular lume dot near tip (r = 12.68 mm).
 put(second,shapeWithHoles(circle(.66),[circle(.46).reverse()],.11,.02),hand,0,12.68,.015)
 coin(second,lume,.48,.02,.10,0,12.68)
 // Bold Tissot 'T' counterweight extending to y = -4.65 mm.
 const tShape=mirror([
  [0,-.65],[.44,-.75],[.48,-3.55],[2.05,-3.55],[2.05,-4.65],[0,-4.65]
 ])
 slab(second,tShape,hand,.01,.11,.015)
 coin(second,hand,.78,0,.17)
 wire(second,polish,.24,.04,.18)
 coin(second,MAT.darkVoid,.18,.12,.06)
 coin(second,hand,.08,.12,.09)
}

/* ---------- Exhibition Caseback ---------- */

const backRingText=once(()=>engraving(38,38,c=>{
 const sans='Arial, Helvetica, sans-serif'
 c.fillStyle='#55585c'
 along(c,'TISSOT',-16,16,14.95,'700 1.40px '+sans)
 along(c,'T120407 A',28,60,14.95,'600 0.98px '+sans)
 along(c,'987 BLV 123',76,114,14.95,'600 0.98px '+sans)
 along(c,'WATER-RESISTANT 30 bar (300m / 1000ft)',132,222,14.95,'600 0.92px '+sans)
 along(c,'SAPPHIRE CRYSTAL',236,282,14.95,'600 0.94px '+sans)
 along(c,'STAINLESS STEEL',296,336,14.95,'600 0.94px '+sans)
}))

function back(root:T.Group){
 const p=groupAt(root)
 p.rotation.y=pi
 // Screw-down steel exhibition ring with 6 radial wrench notches placed on the outer rim clear of inner text ring.
 put(p,polar([[13.15,-.32],[13.38,-.02],[13.6,0]]),polish)
 const notches=Array.from({length:6},(_,i)=>around(plainRecess([[-.82,-.72],[-.68,-.86],[.68,-.86],[.82,-.72],[1.10,1.08],[-1.10,1.08]]),17.85,i*tau/6+pi/6,true))
 engravedInsert(p,[[13.55,0],[18.95,-.65]],notches,turned,satin,{depth:.56,draft:.14})
 put(p,polar([[18.95,-.65],[19.25,-.98],[19.45,-1.65],[19.50,-2.4]]),satin)
 // Engraved perimeter lettering on the inner portion of the ring (r = 13.7..16.2, clear of notches at r = 17.85).
 const textGeo=new T.RingGeometry(13.7,16.25,160,2),{position,uv}=textGeo.attributes
 for(let i=0;i<uv.count;i++){
  const x=position.getX(i),y=position.getY(i)
  uv.setXY(i,.5+x/38,.5+y/38)
  position.setZ(i,.015-(Math.hypot(x,y)-13.55)*.65/5.40)
 }
 put(p,textGeo,backRingText())
 // Exhibition sapphire window + Powermatic 80 movement disc inside.
 put(p,new T.CircleGeometry(13.25,96),powermatic80(),0,0,-.65)
 put(p,new T.CircleGeometry(13.25,96),MAT.crystal,0,0,-.26).renderOrder=1
}

/* ---------- Bracelet & Clasp ---------- */

const claspLogo=once(()=>engraving(5.6,5.6,c=>{
 // Textured square recess framing polished T (matching 07_exquisit.jpg).
 c.strokeStyle='#484b50';c.lineWidth=.22
 c.strokeRect(-2.15,-2.15,4.3,4.3)
 const rnd=seeded(120407)
 c.fillStyle='rgba(75,78,82,.42)'
 for(let i=0;i<420;i++)c.fillRect(-2.05+rnd()*4.1,-2.05+rnd()*4.1,.14,.14)
 c.clearRect(-1.55,-1.55,3.1,.78)
 c.clearRect(-.44,-.80,.88,2.38)
 c.strokeRect(-1.55,-1.55,3.1,.78)
 c.strokeRect(-.44,-.78,.88,2.36)
}))

/** Tissot Seastar folding diver clasp: brushed cover with textured T mark, twin pushers, curved safety flip-lock. */
const seastarClasp:ClaspStyle={half:16.8,build(space){
 const w=space.width/2+.45,{top}=space,low=space.low+.35,joint=4.2,end=17.6
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-w,w],s:[-end,end-.6],top:top+.60,low,face:satin,edge:polish,bevel:.24})
 cover.decal(claspLogo(),5.6,5.6,-6.2,top+.60)
 cover.pushers(7.6,(top+low)/2+.05,w+.12,[1.05,4.4,1.5],polish)
 cover.done()
 const lock=space.piece('clasp-lock',6,end,top+.62,-1.9)
 const curve=(x:number)=>joint+1.45*smoothstep(abs(x),w*.42,w)
 lock.tile({x:[-w-.06,w+.06],s:[curve,end],top:top+1.36,low:top+.62,face:satin,edge:polish,bevel:.24})
 // Small raised fingernail tab at the leading edge of the safety catch.
 lock.tile({x:[-2.9,2.9],s:[joint-1.9,joint+.5],top:top+1.18,low:top+.62,face:satin,edge:polish,bevel:.18})
 lock.done()
 fold(space,[end*.42,1.25],[-end*.88,.85],[end*.88,.5])
}}

function seastar1000(a:number,b:number){
 const root=new T.Group()
 housing(root)
 bezel(root)
 dial(root)
 back(root)
 fitBand(root,a,b,(band,a,b)=>{
  const side={width:5.15,face:satin,edge:satin,bevel:.18}
  buildBracelet(band,{
   path:new BandPath(wristCurve(a,b,24.6,3.1,1.9)),
   pitch:8.6,thick:3.3,arch:.45,roll:.92,taper:19/21,core:5.6,
   columns:[
    {...side,x:-7.92},
    {x:0,width:10.7,face:polish,edge:polish,phase:.25,lift:.04,bevel:.16},
    {...side,x:7.92}
   ],
   endLink:{from:17.2,bend:21.4,top:y=>deck(y)-.22,joint:22.8},
   clasp:seastarClasp
  })
 })
 return root
}

export const models:Models={
 'tissot-seastar-1000':seastar1000
}
