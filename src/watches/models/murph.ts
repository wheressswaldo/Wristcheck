import * as T from 'three'
import {buildLugs,traced} from '../case.ts'
import {box,coin,flutes,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {MAT,canvasTex,once,seeded,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {BandPath} from '../links.ts'
import * as P42 from '../print/murph-print.ts'
import * as P38 from '../print/murph38-print.ts'
import {buildStrap} from '../strap.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {PI:pi,sin,cos}=Math
const satin=metal('steel','satin'),polish=metal('steel','polish'),soft=metal('steel','soft')

interface MurphSpec {
 id:string
 seed:number
 halfW:number
 halfL:number
 lugInner:number
 lugClip:number
 height:number
 dialZ:number
 discR:number
 trackOuter:number
 tick5:number
 tick1:number
 tick3:number
 swissR:number
 swissFont:number
 midcase:Pair[]
 edge:Pair[]
 top:Pair[]
 bottom:Pair[]
 springY:number
 springLen:number
 bezel:Pair[]
 rehaut:Pair[]
 crystalR:number
 crystalDrop:number
 crown:{x:number;z:number;r:number;len:number;cap:number;hScale:number}
 back:{winR:number;outR:number;rimR:number;ringR:number;notchR:number;code:string;codeR:number;rotorR:number;moveScale:number;water?:string;slots?:boolean;emblem?:Pair[]}
 hands:{
  hrAngle:number;mnAngle:number;scAngle:number
  hrScale:number;mnScale:number;scScale:number
  morse:boolean
 }
 strap:{width:number;buckle:number;thick:number;padding:number;bar:number;markW:number}
 print:{NAME:string;KHAKI:string;MINS:string;HOURS:{outer:Pair[];holes:Pair[][]}[]}
}

const MURPH:Record<'42'|'38',MurphSpec>={
 '42':{
  id:'42',seed:70605,halfW:21.0,halfL:26.0,lugInner:11.04,lugClip:20.22,
  height:11.0,dialZ:8.35,discR:16.48,trackOuter:15.86,tick5:.64,tick1:1.63,tick3:.64,
  swissR:16.02,swissFont:.51,
  midcase:[[19.70,8.46],[20.68,8.46],[20.92,8.36],[21.00,8.18],[21.00,3.55],[20.72,3.18],[18.60,1.85],[16.60,1.65]],
  edge:[
   [-4,20.55],[0,21.00],[3,20.80],[6,20.05],[9,18.95],[12,17.58],
   [14,16.75],[16,16.02],[18,15.40],[20,14.92],[22,14.55],[24,14.22],[24.75,13.68],[25.35,12.60],[26.0,11.48]
  ],
  top:[[-4,8.42],[0,8.48],[6,8.32],[12,7.86],[17,6.92],[22,5.32],[26.0,3.88]],
  bottom:[[-4,3.36],[0,3.40],[6,3.26],[12,2.78],[17,1.95],[22,1.02],[26.0,.46]],
  springY:21.75,springLen:22.4,
  bezel:[
   [17.75,9.66],[17.77,9.92],[17.88,10.02],[18.08,10.04],
   [18.60,9.88],[19.22,9.58],[19.82,9.22],[20.06,9.05],
   [20.16,8.92],[20.16,8.54],[19.85,8.42]
  ],
  rehaut:[[16.35,8.35],[17.52,9.70],[17.76,9.88]],
  crystalR:17.92,crystalDrop:1.02,
  crown:{x:20.92,z:5.83,r:3.46,len:3.96,cap:4.52,hScale:1.0},
  back:{winR:12.22,outR:18.50,rimR:19.85,ringR:14.85,notchR:17.25,code:'H706050',codeR:15.05,rotorR:11.75,moveScale:1.0},
  hands:{hrAngle:56.9,mnAngle:-52.9,scAngle:138.5,hrScale:1.0,mnScale:1.0,scScale:1.0,morse:true},
  strap:{width:21.96,buckle:20,thick:3.1,padding:.65,bar:4.6,markW:14.2},
  print:P42
 },
 '38':{
  id:'38',seed:70405,halfW:19.0,halfL:22.35,lugInner:10.04,lugClip:18.18,
  height:11.1,dialZ:8.42,discR:15.02,trackOuter:14.64,tick5:.66,tick1:1.62,tick3:.66,
  swissR:14.66,swissFont:.46,
  midcase:[[17.80,8.54],[18.68,8.54],[18.92,8.44],[19.00,8.26],[19.00,3.55],[18.72,3.18],[16.80,1.85],[15.00,1.65]],
  edge:[
   [-4,18.60],[0,19.00],[3,18.78],[6,17.93],[9,16.65],[12,15.27],
   [14,14.45],[16,13.80],[18,13.23],[20,12.77],[21.0,12.15],[21.7,11.35],[22.35,10.48]
  ],
  top:[[-4,8.50],[0,8.56],[5,8.40],[10,7.92],[14.5,6.96],[18.8,5.38],[22.35,3.92]],
  bottom:[[-4,3.36],[0,3.40],[5,3.26],[10,2.78],[14.5,1.95],[18.8,1.02],[22.35,.46]],
  springY:19.68,springLen:20.4,
  bezel:[
   [16.06,9.72],[16.08,9.98],[16.18,10.08],[16.38,10.10],
   [16.84,9.94],[17.36,9.64],[17.88,9.28],[18.10,9.10],
   [18.18,8.96],[18.18,8.60],[17.90,8.48]
  ],
  rehaut:[[14.86,8.42],[15.88,9.76],[16.08,9.94]],
  crystalR:16.22,crystalDrop:1.06,
  crown:{x:18.92,z:5.88,r:3.28,len:3.40,cap:3.92,hScale:.93},
  back:{winR:11.05,outR:16.70,rimR:17.95,ringR:13.65,notchR:15.65,code:'H704050',codeR:13.85,rotorR:10.65,moveScale:.90},
  hands:{hrAngle:57.6,mnAngle:-54.6,scAngle:138.0,hrScale:.895,mnScale:.925,scScale:.925,morse:false},
  strap:{width:19.96,buckle:18,thick:3.0,padding:.60,bar:4.3,markW:12.8},
  print:P38
 }
}

const dialCache=new Map<string,T.MeshStandardMaterial>()
function dialMat(spec:MurphSpec){
 let m=dialCache.get(spec.id)
 if(m)return m
 m=sharedStd({roughness:.84,metalness:0,envMapIntensity:.06,map:canvasTex(2048,2048,c=>{
  const S=1024/spec.discR
  c.translate(1024,1024);c.scale(S,S)
  // Deep velvety matte black dial with subtle fine grain.
  c.fillStyle='#040507';c.beginPath();c.arc(0,0,spec.discR+.12,0,tau);c.fill()
  const rand=seeded(spec.seed)
  for(let i=0;i<26000;i++){
   const a=rand()*tau,r=Math.sqrt(rand())*spec.discR
   c.fillStyle=i%2?'rgba(255,255,255,.014)':'rgba(0,0,0,.25)'
   c.fillRect(cos(a)*r,sin(a)*r,.08,.08)
  }
  // 180-division minute track (1/3-second ticks) in vintage beige.
  // Bold short 5-minute ticks sit outside the 5-min numerals; 1-minute ticks are long.
  c.fillStyle='#c8baa0'
  for(let i=0;i<180;i++){
   c.save();c.rotate(i*tau/180)
   const trim=i>=86&&i<=94?.18:0
   if(i%15===0){
    c.fillRect(-.115,-spec.trackOuter+trim,.23,spec.tick5-trim)
   }else if(i%3===0){
    c.fillRect(-.07,-spec.trackOuter+trim,.14,spec.tick1-trim)
   }else{
    c.fillRect(-.065,-spec.trackOuter+trim,.13,spec.tick3-trim)
   }
   c.restore()
  }
  // Curved SWISS MADE below 30 at 6 o'clock.
  c.fillStyle='#cbbba0';c.textAlign='center';c.textBaseline='middle'
  for(const [ch,at] of [['S',-6.9],['W',-5.25],['I',-3.95],['S',-2.95],['S',-1.6],['M',1.75],['A',3.45],['D',5.0],['E',6.45]] as const){
   c.save();c.rotate(-at*pi/180);c.font=`600 ${spec.swissFont}px Arial`;c.fillText(ch,0,spec.swissR);c.restore()
  }
  // Traced 5-minute numerals, HAMILTON wordmark, and KHAKI AUTOMATIC.
  c.fillStyle='#cbbba0';c.fill(new Path2D(spec.print.MINS),'evenodd')
  c.fillStyle='#d1c0a6';c.fill(new Path2D(spec.print.NAME),'evenodd')
  c.fillStyle='#c9bca4';c.fill(new Path2D(spec.print.KHAKI),'evenodd')
 })})
 dialCache.set(spec.id,m)
 return m
}

// Raised luminous vintage-beige 1-12 Arabic numerals (glow green in Night scene, matching real Super-LumiNova).
function numerals(dial:T.Group,spec:MurphSpec){
 const g=groupAt(dial,0,0,.008)
 for(const {outer,holes} of spec.print.HOURS){
  const shape=new T.Shape(outer.map(([x,y])=>new T.Vector2(x,y)))
  for(const hole of holes)shape.holes.push(new T.Path(hole.map(([x,y])=>new T.Vector2(x,y))))
  put(g,new T.ExtrudeGeometry(shape,{depth:.032,bevelEnabled:false}),MAT.sandLume).castShadow=false
 }
}

const mirror=(points:Pair[]):Pair[]=>[...points,...[...points].reverse().map(([x,y]):Pair=>[-x,y])]
const scalePts=(points:Pair[],sx:number,sy=sx):Pair[]=>points.map(([x,y]):Pair=>[x*sx,y*sy])
const morseMat=sharedStd({color:0xd8c9a8,roughness:.44,metalness:.06,envMapIntensity:.3})

function shapeWithHoles(outer:Pair[],holes:Pair[][],depth:number,bevel=.02){
 const s=new T.Shape(outer.map(([x,y])=>new T.Vector2(x,y)))
 for(const h of holes)s.holes.push(new T.Path(h.map(([x,y])=>new T.Vector2(x,y))))
 return new T.ExtrudeGeometry(s,{depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3})
}

function hands(dial:T.Group,spec:MurphSpec){
 const lume=MAT.sandLume
 const {hrAngle,mnAngle,scAngle,hrScale:hs,mnScale:ms,scScale:ss,morse:hasMorse}=spec.hands

 // Cathedral hour hand: slim nickel outer frame, delicate 3-pane gothic ribs, sharp lance tip (zero lume under metal).
 const hr=handAt(dial,'hour',.36,hrAngle*pi/180)
 const hrOuter=scalePts(mirror([
  [.46,1.15],[.48,4.55],[.88,5.12],[1.32,5.76],[1.42,6.36],[1.30,6.98],
  [.96,7.46],[.50,7.92],[.22,8.42],[.12,9.32],[.045,10.42]
 ]),hs)
 const hrShaft=scalePts([[-.31,1.62],[.31,1.62],[.33,4.64],[-.33,4.64]],hs)
 const hrTopPane=scalePts([[0,6.04],[.62,6.62],[.68,7.12],[.34,7.62],[0,8.02],[-.34,7.62],[-.68,7.12],[-.62,6.62]],hs)
 const hrSide=(s:1|-1):Pair[]=>{
  const pts:Pair[]=[[s*.06,4.78],[s*.72,5.14],[s*1.16,5.78],[s*1.22,6.40],[s*.96,6.92],[s*.72,6.58],[s*.06,5.88]]
  return scalePts(s>0?pts:[...pts].reverse(),hs)
 }
 put(hr,shapeWithHoles(hrOuter,[hrShaft,hrTopPane,hrSide(1),hrSide(-1)],.12,.015),MAT.steelHand)
 for(const pane of [hrShaft,hrTopPane,hrSide(1),hrSide(-1)]){
  slab(hr,pane,lume,.02,.105,.008)
 }
 put(hr,polar([[0,.18],[1.14*hs,.18],[1.22*hs,.10],[1.22*hs,0]],0,0,80),polish)

 // Syringe minute hand: two slim-framed lume windows split near mid-shaft, sharp needle tip reaching minute track.
 const mn=handAt(dial,'minute',.68,mnAngle*pi/180)
 const mnOuter=scalePts(mirror([
  [.46,1.0],[.54,4.0],[.63,6.4],[.71,8.4],[.74,10.22],[.38,10.82],[.19,11.24],[.12,13.65],[.045,15.22]
 ]),ms)
 const mnWin1=scalePts([[-.31,1.68],[.31,1.68],[.42,5.70],[-.42,5.70]],ms)
 const mnWin2=scalePts([[-.43,5.96],[.43,5.96],[.55,10.12],[.20,10.68],[-.20,10.68],[-.55,10.12]],ms)
 put(mn,shapeWithHoles(mnOuter,[mnWin1,mnWin2],.12,.015),MAT.steelHand)
 for(const pane of [mnWin1,mnWin2])slab(mn,pane,lume,.02,.105,.008)
 put(mn,polar([[0,.18],[.96*ms,.18],[1.04*ms,.10],[1.04*ms,0]],0,0,80),polish)

 // Seconds hand: slender silver needle with diamond-spear counterweight (42 mm also has Morse "EUREKA").
 const sc=handAt(dial,'seconds',1.00,scAngle*pi/180)
 const scOutline=scalePts(mirror([
  [.04,-4.58],[.44,-3.76],[.17,-2.95],[.19,-.85],[.19,.85],[.175,2.0],[.155,7.0],[.11,12.5],[.052,15.44]
 ]),ss)
 slab(sc,scOutline,MAT.steelHand,0,.068,.012)
 if(hasMorse){
  // Morse code "EUREKA" (·  ··-  ·-·  ·  -·-  ·-) lacquered along the shaft from r=2.05 to r=9.85 mm.
  const morse:[number,number][]=[
   [2.12,2.30],
   [2.82,3.00],[3.18,3.36],[3.54,4.04],
   [4.54,4.72],[4.90,5.40],[5.58,5.76],
   [6.26,6.44],
   [6.94,7.44],[7.62,7.80],[7.98,8.48],
   [8.98,9.16],[9.34,9.84]
  ]
  for(const [r0,r1] of morse){
   box(sc,morseMat,0,(r0+r1)/2,.084,.12,r1-r0,.018,.006)
  }
 }
 put(sc,polar([[0,.21],[.28,.20],[.40,.14],[.60,.15],[.82,.165],[.94,.12],[.94,-.02]],0,0,96),polish)
 coin(sc,MAT.darkVoid,.15,.21,.012)
}

function housing(root:T.Group,spec:MurphSpec){
 // Brushed steel midcase (outward-facing polar profile: top deck -> outer flank -> underside tuck).
 put(root,polar(spec.midcase),satin)
 buildLugs(root,{
  inner:spec.lugInner,length:spec.halfL,clip:spec.lugClip,
  edge:traced(spec.edge),top:traced(spec.top),bottom:traced(spec.bottom),
  fall:.12,belly:.035,bevel:.16,tip:.30,rake:1.06,
  face:satin,flank:satin,edgeFinish:soft
 })
 // Spring bars recessed cleanly between the lugs.
 for(const sy of [-1,1])put(root,new T.CylinderGeometry(.68,.68,spec.springLen,32).rotateZ(pi/2),soft,0,sy*spec.springY,3.15)

 // Smooth mirror-polished stepped bezel (gentle ~29-deg top slope catches bright silver studio highlights).
 put(root,polar(spec.bezel),polish)
 // Steep brushed steel inner rehaut sloping down to dialZ.
 put(root,polar(spec.rehaut),satin)
 // Gently domed sapphire crystal.
 put(root,grid(256,28,(u,v)=>[sin(u*tau)*spec.crystalR*v,cos(u*tau)*spec.crystalR*v,spec.height-spec.crystalDrop*v*v]),MAT.crystal).renderOrder=1

 // Fluted un-guarded 3 o'clock crown with embossed Hamilton "H" emblem.
 const {x,z,r,len,cap,hScale}=spec.crown
 const crown=groupAt(root,x,0,z)
 crown.rotation.y=pi/2
 put(crown,polar([[r*.815,.38],[r*.601,.35],[r*.601,0]]),polish)
 const rib=(rad:number,zz:number,cut:number)=>({valley:[rad-cut,zz] as Pair,ridge:[rad,zz] as Pair})
 flutes(crown,36,[rib(r*.855,.36,.02),rib(r,.62,.24),rib(r,len-.24,.24),rib(r*.913,len,.02)],polish)
 put(crown,polar([[0,cap],[r*.786,cap-.06],[r*.873,cap-.22],[r*.919,len-.02]]),soft)
 // Raised geometric Hamilton H on the crown face.
 const hMark=scalePts([
  [.44,-.30],[.44,-1.42],[1.42,-1.42],[1.42,-1.04],[1.14,-1.04],[1.14,1.04],[1.42,1.04],[1.42,1.42],
  [.44,1.42],[.44,.30]
 ],hScale)
 slab(crown,mirror(hMark),polish,cap-.04,.16,.024)
}

// Exhibition sapphire caseback with H-10 caliber and per-reference engraving (H706050 / H704050).
type BackSpec=Pick<MurphSpec,'id'|'back'>
const backEngravingCache=new Map<string,T.MeshStandardMaterial>()
function engraving(spec:BackSpec){
 let m=backEngravingCache.get(spec.id)
 if(m)return m
 const {ringR,code,codeR,outR}=spec.back
 const span=outR*2
 m=sharedStd({transparent:true,depthWrite:false,map:canvasTex(1536,1536,c=>{
  c.translate(768,768);c.scale(1536/span,1536/span);c.fillStyle='#403f3c'
  c.font=`${(outR/18.5*1.02).toFixed(3)}px Arial`;c.textAlign='center';c.textBaseline='middle'
  const writeArc=(text:string,angle:number,step:number,radius:number,bottom=false)=>{
   for(let i=0;i<text.length;i++){
    c.save()
    c.rotate(angle+(i-(text.length-1)/2)*(bottom?-step:step))
    c.fillText(text[i],0,bottom?radius:-radius)
    c.restore()
   }
  }
  writeArc(spec.back.water??'WATER RESISTANT 10 bar/145 psi',.22,.054,ringR,false)
  writeArc(code,-.78,.062,codeR,true)
  writeArc('SWISS MADE',.68,.062,codeR,true)
 })})
 backEngravingCache.set(spec.id,m)
 return m
}

const paintRotor=(emblem?:Pair[])=>sharedStd({transparent:true,depthWrite:false,map:canvasTex(1024,512,c=>{
 c.translate(512,128);c.scale(32,32);c.fillStyle='#403e37';c.font='bold 1.56px Arial';c.textAlign='center'
 Array.from('HAMILTON').forEach((ch,i)=>{c.save();c.rotate((3.5-i)*.186);c.fillText(ch,0,10.65);c.restore()})
 c.font='.58px Arial'
 const stamp='TWENTY-FIVE 25 JEWELS · SWISS'
 Array.from(stamp).forEach((ch,i)=>{c.save();c.rotate((i-14)*.167);c.fillText(ch,0,-2.34);c.restore()})
 c.beginPath()
 if(emblem){
  emblem.forEach(([x,y],i)=>i?c.lineTo(x*1.5,5-y*1.5):c.moveTo(x*1.5,5-y*1.5))
  c.closePath()
 }else for(const x of [-.74,.74]){
  c.moveTo(x,3.70);c.lineTo(x+.21,4.76);c.lineTo(x+1.03,5.00);c.lineTo(x+.21,5.24)
  c.lineTo(x,6.25);c.lineTo(x-.21,5.24);c.lineTo(x-1.03,5.00);c.lineTo(x-.21,4.76);c.closePath()
 }
 c.fill()
})})

const rotorMark=once(()=>paintRotor())
const marks=new Map<string,T.MeshStandardMaterial>()

const ruby=sharedStd({color:0x8f183f,roughness:.23})
export function exhibition(root:T.Group,spec:BackSpec){
 const {winR,outR,rimR,notchR,rotorR,moveScale:s}=spec.back
 const back=groupAt(root);back.rotation.y=pi
 // Wide brushed steel screwback surround with 6 recessed wrench notches.
 put(back,polar([[winR,-1.20],[winR,-.34],[winR+.28,0],[outR,0],[rimR,-1.56],[rimR,-2.05]]),soft)
 put(back,new T.RingGeometry(winR+.26,outR-.5,160),engraving(spec),0,0,.008)
 const notchMat=sharedStd({color:0x64676d,metalness:.85,roughness:.38,envMapIntensity:.45})
 for(let i=0;i<6;i++){
  const at=groupAt(back,0,0,0,i*pi/3)
  // A square recess, or a steel slot that runs out through the rim.
  if(spec.back.slots)box(at,soft,0,(notchR+outR)/2+.3,-.1,1.5,outR-notchR+1.1,.26,.06)
  else box(at,notchMat,0,notchR,-.06,1.65*s+.1,1.85*s+.1,.26,.06)
 }
 // Caliber H-10 movement inside exhibition opening.
 coin(back,satin,winR+.28,-2.6,.52)
 const gold=metal('yellowGold','soft')
 coin(back,gold,3.95*s,-2.04,.22,-5.8*s,1.8*s)
 for(const [x,y,r] of [[-4.8,4.6,4.55],[4.2,3.3,5.05],[6.2,-2.4,3.65],[-4.2,-4.2,4.8]]){
  coin(back,polish,r*s,-2.08,.18,x*s,y*s);coin(back,satin,(r-.18)*s,-1.9,.12,x*s,y*s)
  for(let j=0;j<8;j++)put(back,new T.RingGeometry((j*.37+.32)*s,(j*.37+.38)*s,64),soft,x*s,y*s,-1.77)
  coin(back,gold,.82*s,-1.77,.08,x*s,y*s);coin(back,ruby,.44*s,-1.69,.07,x*s,y*s)
 }
 const balance=groupAt(back,5.6*s,4.4*s,-1.61)
 put(balance,new T.RingGeometry(3.45*s,3.85*s,96),gold)
 for(let i=0;i<3;i++)box(groupAt(balance,0,0,0,i*tau/3),gold,0,1.85*s,0,.24*s,3.65*s,.1)
 for(const [x,y] of [[-6.2,5.1],[0,8.7],[9.0,2.5],[-9.2,-.3],[3.9,7.1]]){
  coin(back,polish,.74*s,-2.12,.69,x*s,y*s);box(back,MAT.darkVoid,x*s,y*s,-1.42,1.16*s,.14,.04).rotation.z=x
 }
 // Pierced H-10 half-moon brushed rotor.
 const rotor=new T.Shape()
 rotor.absarc(0,0,rotorR,pi,2*pi,false);rotor.lineTo(3.0*s,0);rotor.absarc(0,0,3.0*s,0,pi,false);rotor.closePath()
 for(const side of [-1,1]){
  const slot=new T.Path()
  slot.moveTo(side*2.1*s,-4.2*s);slot.lineTo(side*4.7*s,-1.35*s);slot.lineTo(side*8.35*s,-1.35*s)
  slot.quadraticCurveTo(side*7.3*s,-5.85*s,side*3.15*s,-7.4*s);slot.closePath()
  rotor.holes.push(slot)
 }
 put(back,new T.ExtrudeGeometry(rotor,{depth:.42,bevelThickness:.055,bevelSize:.055,bevelSegments:3,curveSegments:60}),satin,0,0,-1.24)
 let mark=spec.back.emblem?marks.get(spec.id):rotorMark()
 if(!mark)marks.set(spec.id,mark=paintRotor(spec.back.emblem))
 put(back,new T.PlaneGeometry(32*s,16*s),mark,0,-4*s,-.75)
 coin(back,polish,2.20*s,-.78,.09);coin(back,gold,1.72*s,-.69,.06);coin(back,soft,1.40*s,-.63,.05)
 for(let i=0;i<10;i++)coin(back,polish,.20*s,-.64,.07,1.62*s*sin(i*tau/10),1.62*s*cos(i*tau/10))
 put(back,new T.CircleGeometry(winR+.03,128),MAT.crystal,0,0,-.31).renderOrder=1
}

// Glossy black alligator-embossed calfskin with cream contrast side stitching and ivory lining.
const leather=once(()=>{
 const paint=(c:CanvasRenderingContext2D,stitched:boolean,bumpOnly=false)=>{
  const rand=seeded(706057)
  if(bumpOnly){
   c.fillStyle='#101010';c.fillRect(0,0,512,2048)
  }else{
   const shade=c.createLinearGradient(0,0,512,0)
   for(const [at,col] of [[0,'#060708'],[.08,'#111316'],[.5,'#191c20'],[.92,'#111316'],[1,'#060708']] as const)shade.addColorStop(at,col)
   c.fillStyle=shade;c.fillRect(0,0,512,2048)
  }

  // Deeply embossed glossy rectangular alligator belly scales down center + smaller flank tiles.
  const rows=16,rowH=2048/rows
  for(let r=0;r<rows;r++){
   const y0=r*rowH+(rand()-.5)*14,y1=(r+1)*rowH+(rand()-.5)*14
   const splits=[0,88+(rand()-.5)*14,256+(rand()-.5)*22,424+(rand()-.5)*14,512]
   for(let k=0;k<splits.length-1;k++){
    const x0=splits[k],x1=splits[k+1],pad=8+rand()*4
    const cx=(x0+x1)/2,cy=(y0+y1)/2,rad=Math.max(x1-x0,y1-y0)*.62
    const grad=c.createRadialGradient(cx,cy,6,cx,cy,rad)
    if(bumpOnly){
     grad.addColorStop(0,'#f2f2f2');grad.addColorStop(.72,'#b8b8b8');grad.addColorStop(1,'#181818')
    }else{
     grad.addColorStop(0,'#24272c');grad.addColorStop(.75,'#16181c');grad.addColorStop(1,'#050608')
    }
    c.fillStyle=grad
    c.beginPath();c.roundRect(x0+pad,y0+pad,Math.max(6,x1-x0-2*pad),Math.max(6,y1-y0-2*pad),14);c.fill()
    c.strokeStyle=bumpOnly?'rgba(25,25,25,.65)':'rgba(4,5,7,.65)';c.lineWidth=3
    for(let v=0;v<3;v++){
     const vy=y0+pad+(y1-y0-2*pad)*(.2+rand()*.6)
     c.beginPath();c.moveTo(x0+pad+4,vy);c.quadraticCurveTo(cx,vy+(rand()-.5)*14,x1-pad-4,vy+(rand()-.5)*10);c.stroke()
    }
   }
  }
  for(let i=0;i<18000;i++){
   c.fillStyle=bumpOnly?(i%2?'rgba(0,0,0,.22)':'rgba(255,255,255,.16)'):(i%2?'rgba(0,0,0,.35)':'rgba(255,255,255,.04)')
   c.fillRect(rand()*512,rand()*2048,rand()*3+.6,rand()*2+.5)
  }
  if(stitched){
   for(const x of [58,454]){
    c.beginPath();c.moveTo(x,2048-82);c.lineTo(x,0)
    c.lineCap='round'
    c.strokeStyle=bumpOnly?'#202020':'#040507';c.lineWidth=18;c.stroke()
    c.setLineDash([72,24]);c.strokeStyle=bumpOnly?'#e5e5e5':'#cfc4ad';c.lineWidth=12;c.stroke()
    c.strokeStyle=bumpOnly?'#ffffff':'#efe6d2';c.lineWidth=6;c.stroke();c.setLineDash([])
   }
  }
 }
 const grain=canvasTex(512,2048,c=>paint(c,false,false))
 const grainBump=canvasTex(512,2048,c=>paint(c,false,true))
 grain.wrapT=grainBump.wrapT=T.RepeatWrapping;grainBump.colorSpace=T.NoColorSpace
 const stitched=canvasTex(512,2048,c=>paint(c,true,false))
 const stitchedBump=canvasTex(512,2048,c=>paint(c,true,true))
 stitchedBump.colorSpace=T.NoColorSpace
 const material=sharedStd({map:stitched,bumpMap:stitchedBump,bumpScale:1.15,roughness:.42,metalness:.03,envMapIntensity:.72})
 const loop=sharedStd({map:grain,bumpMap:grainBump,bumpScale:.75,roughness:.32,metalness:.02,envMapIntensity:.65})
 const lining=sharedStd({color:0xdad2c3,roughness:.78})
 // Engraved HAMILTON wordmark across the wide flat brushed steel buckle bar (unobstructed by prong).
 const mark=sharedStd({transparent:true,map:canvasTex(1024,192,c=>{
  c.translate(512,96);c.scale(76,76);c.translate(0,5.92)
  c.fillStyle='#3b3c3f';c.fill(new Path2D(P42.NAME),'evenodd')
 })})
 return {material,loop,lining,mark}
})

function buildMurph(a:number,b:number,spec:MurphSpec){
 const root=new T.Group()
 housing(root,spec);exhibition(root,spec)
 const dial=groupAt(root,0,0,spec.dialZ)
 put(dial,new T.CircleGeometry(spec.discR,192),dialMat(spec)).castShadow=false
 numerals(dial,spec);hands(dial,spec)
 const {material,lining,loop,mark}=leather()
 const st=spec.strap
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,spec.springY,3.15,1.65)),
  width:st.width,buckleWidth:st.buckle,thick:st.thick,padding:st.padding,rolled:true,tail:34,material,lining,
  holes:{pitch:6.8,before:4,after:2,shape:()=>new T.CircleGeometry(.95,24)},
  buckle:{metal:satin,bow:()=>0,bar:st.bar,depth:1.85,square:true,prong:2.65,loop,mark:{material:mark,w:st.markW,h:2.1,y:5.2+st.bar*.58}}
 }))
 return root
}

export const models:Models={
 'hamilton-khaki-field-murph-42':(a,b)=>buildMurph(a,b,MURPH['42']),
 'hamilton-khaki-field-murph-38':(a,b)=>buildMurph(a,b,MURPH['38'])
}
