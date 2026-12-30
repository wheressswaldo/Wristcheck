import * as T from 'three'
import {WEEKDAYS,calendarTex,fitted} from '../calendar.ts'
import {buildLugs,traced} from '../case.ts'
import {along,mask} from '../dial-print.ts'
import {coin,flutes,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,once,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {movementPlate} from '../brands/seiko-back.ts'
import {dialCode,seikoMark} from '../brands/seiko-diver.ts'
import {buildStrap} from '../strap.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI:pi}=Math
const {lerp}=T.MathUtils

// Seiko 5 Automatic Field SNK809K2 (7S26-02J0).
// Plan and dial measured on WatchNation's 2000 px front photo (28.92 px/mm) and macro (40.14 px/mm).
const matt=metal('steel','blasted')
const DIAL_Z=8.4,DIAL=14.65,TOP=11.0
const BAR={y:18.45,z:2.2}

/* ---------- Case & 4 o'clock crown ---------- */

const edge=traced([
 [0,18.5],[3,18.28],[6,17.57],[8,16.74],[10,15.72],[12,14.4],
 [14,13.36],[15,12.97],[16,12.64],[17,12.34],[18,12.04],[19,11.72],
 [20,11.24],[20.8,10.65],[21.5,10.05]
])
const top=traced([[0,7.7],[5,7.65],[10,7.25],[14,6.45],[18,5.1],[21.5,3.7]])
const bottom=traced([[0,2.35],[6,2.3],[12,1.95],[16,1.35],[19.5,.78],[21.5,.5]])

const rehaut=sharedStd({color:0x1b1c1f,roughness:.42,metalness:.25,envMapIntensity:.45})

export function snkCase(root:T.Object3D,brushed=false){
 const flank=brushed?metal('steel','satinAcross'):matt, rim=brushed?MAT.steel:matt
 // Shared 7S26-02J0 case. The 793 has a polished bezel and brushed flanks.
 const radius=brushed?18.25:18.5 // Keep the cylinder under the brushed lug flanks.
 put(root,polar([
  [16.1,1.7],[17.1,2.05],[17.95,2.4],[radius-.1,2.85],[radius,3.45],
  [radius,7.35],[radius-.08,7.58],[18.2,7.7],[17.85,7.72]
 ]),flank)
 put(root,polar([[17.85,7.72],[17.78,8.35],
  [17.65,8.62],[17.1,9.22],[16.2,9.92],[15.28,10.48],[14.98,10.56],
  [14.8,10.52],[14.76,10.2]
 ]),rim)
 buildLugs(root,{inner:9.05,length:21.5,clip:17.7,edge,top,bottom,fall:.14,belly:.03,bevel:.16,tip:.38,face:brushed?metal('steel','satin'):matt,flank})
 for(const sy of [-1,1])put(root,new T.CylinderGeometry(.5,.5,18.3,24).rotateZ(pi/2),MAT.steel,0,sy*BAR.y,BAR.z)

 // Matte dark sloped inner rehaut down to the dial.
 put(root,polar([[14.76,10.2],[14.7,9.9],[14.64,8.55],[14.58,8.4]]),rehaut).receiveShadow=false

 // Flat Hardlex crystal sitting slightly proud of the bezel rim with a clean chamfer.
 put(root,polar([[14.78,10.25],[14.78,TOP-.24],[14.56,TOP-.02],[14.42,TOP],[0,TOP]]),MAT.crystal).renderOrder=1

 // Tucked 4 o'clock crown (23° below 3 o'clock), with 24 fine flutes.
 const ang=23*pi/180
 const crown=groupAt(root,0,0,5.0)
 crown.rotation.order='ZYX';crown.rotation.set(0,pi/2,-ang)
 put(crown,polar([[1.35,16.8],[1.35,18.1],[1.85,18.15]]),rim)
 const rib=(r:number,z:number,cut:number)=>({valley:[r-cut,z] as Pair,ridge:[r,z] as Pair})
 flutes(crown,24,[rib(1.85,18.12,.02),rib(2.04,18.34,.16),rib(2.04,19.48,.16),rib(1.88,19.7,.02)],rim)
 put(crown,polar([[1.88,19.68],[1.74,19.78],[1.25,19.83],[0,19.86]]),rim)

 seeThrough(root,brushed)
 return top
}

/* ---------- Exhibition caseback (7S26-02J0) ---------- */

const GLASS=12.4
const rotorMat=sharedStd({color:0x9b9da0,metalness:.55,roughness:.42,envMapIntensity:.7})
let movement:Record<'plate'|'rotor'|'glass',T.Material>|undefined
const paintMovement=()=>({
 plate:sharedStd({roughness:.42,metalness:.55,envMapIntensity:.8,map:canvasTex(1024,1024,c=>{
  c.translate(512,512);c.scale(512/13.4,512/13.4)
  movementPlate(c)
 })}),
 rotor:sharedStd({color:0x2a2b2d,transparent:true,roughness:.6,alphaMap:mask(1024,2*GLASS,c=>{
  along(c,'TWENTY-ONE JEWELS',-66,66,6.35,'600 .84px Arial, Helvetica, sans-serif')
  along(c,'SEIKO TIME CORP  7S26C',-72,72,8.0,'600 .88px Arial, Helvetica, sans-serif')
 })}),
 glass:sharedStd({color:0x1b1c1e,transparent:true,roughness:.6,alphaMap:mask(1024,2*GLASS,c=>{
  along(c,'SEIKO',-26,26,10.35,'700 1.85px "Times New Roman", Tinos, serif')
  const font='600 .82px Arial, Helvetica, sans-serif'
  along(c,'WATER RESISTANT',48,118,10.55,font)
  along(c,'STAINLESS STEEL',140,210,10.55,font)
  along(c,'7S26-02J0',245,305,10.55,font)
 })})
})

function seeThrough(root:T.Object3D,slots:boolean){
 // Polished stainless steel screw-down caseback ring (contrasting with the bead-blasted case).
 put(root,polar(([[16.4,1.95],[16.1,1.72],[15.2,1.5],[14.25,.25],[13.95,.03],[12.85,0],[GLASS+.1,.12],[GLASS+.1,1.4]] as Pair[]).reverse()),MAT.steel)
 movement??=paintMovement()
 const back=groupAt(root,0,0,1.4);back.rotation.y=pi
 for(let i=0;i<6;i++){
  const at=groupAt(back,0,0,0,(i+.5)*pi/3)
  put(at,new T.PlaneGeometry(2.15,.58).rotateX(-1.05),MAT.darkVoid,0,14.55,.88)
 }
 put(back,new T.CircleGeometry(GLASS+.12,96),movement.plate)
 const half=new T.Shape();half.absarc(0,0,10.8,pi*1.02,-pi*.02);half.lineTo(3.7,.8);half.absarc(0,0,3.75,.22,pi-.22);half.closePath()
 if(slots)for(const side of [-1,1]){
  const slot=new T.Path()
  slot.absarc(0,0,5.5,-pi/2+side*.43-.32,-pi/2+side*.43+.32)
  slot.absarc(0,0,4.6,-pi/2+side*.43+.32,-pi/2+side*.43-.32,true)
  slot.closePath();half.holes.push(slot)
 }
 put(back,new T.ExtrudeGeometry(half,{depth:.28,bevelThickness:.05,bevelSize:.05,bevelSegments:2,curveSegments:64}),rotorMat,0,0,.12)
 put(back,new T.PlaneGeometry(2*GLASS,2*GLASS).rotateZ(pi),movement.rotor,0,0,.46).castShadow=false
 coin(back,MAT.steel,1.35,.44,.12);coin(back,MAT.darkVoid,.98,.56,.01);coin(back,MAT.steel,.68,.56,.06)
 put(back,new T.CircleGeometry(GLASS+.1,96),MAT.crystal,0,0,1.26).renderOrder=1
 put(back,new T.PlaneGeometry(2*GLASS,2*GLASS).rotateZ(pi),movement.glass,0,0,1.24).castShadow=false
}

/* ---------- Dial, applied Seiko 5 shield & hands ---------- */

const WIN={x:[4.6,11.7] as Pair,y:[-1.08,1.08] as Pair,lip:.2,split:8.65}
const silver=sharedStd({color:0xe2e5e8,metalness:.35,roughness:.34,envMapIntensity:.78})
const whiteHand=sharedStd({color:0xf2f4f2,roughness:.44,metalness:0,envMapIntensity:.45})
const redTip=sharedStd({color:0xa82224,roughness:.44,metalness:0,envMapIntensity:.35})

// Geometric skeletons of Seiko SNK809's field numerals (1x1 box, straight bar '1', wide rounded bowls).
const DIGITS:Record<string,string>={
 0:'M.5 0C.14 0 0 .2 0 .5S.14 1 .5 1 1 .8 1 .5.86 0 .5 0Z',
 1:'M.5 0V1',
 2:'M.04 .26C.08 .08 .25 0 .48 0C.78 0 .95 .12 .95 .28C.95 .52 .12 .68 .02 1H1',
 3:'M.08 .14C.16 .04 .32 0 .5 0C.78 0 .94 .1 .94 .26C.94 .4 .78 .48 .46 .48C.8 .48 1 .58 1 .74C1 .91 .8 1 .5 1C.26 1 .1 .93 .02 .82',
 4:'M.74 1V0H.7L0 .7H1',
 5:'M.9 0H.18L.1 .46C.24 .38 .38 .35 .52 .35C.82 .35 1 .48 1 .68C1 .88 .8 1 .5 1C.24 1 .08 .93 0 .82',
 6:'M.9 .16C.82 .05 .68 0 .52 0C.16 0 0 .26 0 .6C0 .86 .2 1 .5 1S1 .86 1 .68 .8 .38 .52 .38C.24 .38 .06 .49 .02 .65',
 7:'M0 0H1L.38 1',
 8:'M.5 .46C.2 .46 .06 .36 .06 .22C.06 .08 .22 0 .5 0S.94 .08 .94 .22C.94 .36 .8 .46 .5 .46C.18 .46 0 .57 0 .74C0 .91 .2 1 .5 1S1 .91 1 .74C1 .57 .82 .46 .5 .46Z',
 9:'M.1 .84C.18 .95 .32 1 .48 1C.84 1 1 .74 1 .4C1 .14 .8 0 .5 0S0 .14 0 .32 .2 .62 .48 .62C.76 .62 .94 .51 .98 .35'
}
function drawNumber(c:CanvasRenderingContext2D,txt:string,cx:number,cy:number,h:number,wDigit:number,gap:number,pen:number){
 const chars=[...txt]
 const widths=chars.map(ch=>ch==='1'?pen*1.2:wDigit)
 const total=widths.reduce((a,b)=>a+b,0)+gap*(chars.length-1)
 let x=cx-total/2
 c.lineWidth=pen;c.lineCap=c.lineJoin='round'
 for(let i=0;i<chars.length;i++){
  const ch=chars[i],w=widths[i]
  const path=new Path2D()
  const sx=ch==='1'?.001:Math.max(.001,w-pen)
  const ox=ch==='1'?x+w/2:x+pen/2
  path.addPath(new Path2D(DIGITS[ch]),new DOMMatrix([sx,0,0,h-pen,ox,cy-h/2+pen/2]))
  c.stroke(path)
  x+=w+gap
 }
}
function drawTracked(c:CanvasRenderingContext2D,txt:string,cx:number,cy:number,totalW:number){
 const chars=[...txt]
 const ws=chars.map(ch=>c.measureText(ch).width)
 const sum=ws.reduce((a,b)=>a+b,0)
 const extra=chars.length>1?(totalW-sum)/(chars.length-1):0
 let x=cx-totalW/2
 for(let i=0;i<chars.length;i++){
  c.fillText(chars[i],x+ws[i]/2,cy)
  x+=ws[i]+extra
 }
}

let dialFaces:{dial:T.Material;mark:T.Material[];shield5:T.Material;buckleMark:T.Material}|undefined
function finishes(){
 const map=canvasTex(2048,2048,c=>{
  c.translate(1024,1024);c.scale(1024/DIAL,1024/DIAL)
  c.fillStyle='#141517';c.fillRect(-DIAL,-DIAL,2*DIAL,2*DIAL)
  c.fillStyle=c.strokeStyle='#eef0ee'

  // Outer 60-minute track (r = 13.32..14.4; 28,29,31,32 slightly shorter to clear the 6 o'clock dial code).
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*tau/60)
   const w=i%5?.075:.115,len=(i===28||i===29||i===31||i===32)?.76:1.08
   c.fillRect(-w,-14.4,2*w,len)
   c.restore()
  }

  // 12 o'clock triangle (base y=10.05, tip y=12.45, base width 2.45).
  c.beginPath();c.moveTo(0,-12.45);c.lineTo(1.22,-10.05);c.lineTo(-1.22,-10.05);c.closePath();c.fill()

  // Outer 5-minute numerals (5..55, omitting 15 for day/date and 60 for triangle).
  const outer:Array<[number,string,number]>=[
   [1,'5',11.3],[2,'10',11.15],[4,'20',11.15],[5,'25',11.25],[6,'30',11.35],
   [7,'35',11.25],[8,'40',10.95],[9,'45',10.85],[10,'50',10.65],[11,'55',11.10]
  ]
  for(const [h,txt,r] of outer){
   const a=h*pi/6
   drawNumber(c,txt,r*sin(a),-r*cos(a),1.84,1.26,.34,.27)
  }

  // Inner hour ring at r = 9.05, interrupted at 3 o'clock for the day/date window.
  c.lineWidth=.14
  c.beginPath();c.arc(0,0,9.05,14.2*pi/180,(360-14.2)*pi/180);c.stroke()

  // Inner 1-12 hour numerals (omitting 3), seated close inside the ring.
  for(let h=1;h<=12;h++){
   if(h===3)continue
   const a=h*pi/6,r=7.78
   drawNumber(c,String(h),r*sin(a),-r*cos(a),1.32,.92,.26,.20)
  }

  // AUTOMATIC / 21 JEWELS below pinion with measured size and tracking.
  c.textAlign='center';c.textBaseline='middle'
  c.font='500 .86px Arial, Helvetica, sans-serif'
  drawTracked(c,'AUTOMATIC',0,4.92,5.15)
  c.font='500 .84px Arial, Helvetica, sans-serif'
  drawTracked(c,'21 JEWELS',0,5.90,4.85)

  // Thin grey border around the day/date window.
  c.strokeStyle='#6e7276';c.lineWidth=.11
  c.strokeRect(WIN.x[0]-WIN.lip-.06,WIN.y[0]-WIN.lip-.06,WIN.x[1]-WIN.x[0]+2*WIN.lip+.12,WIN.y[1]-WIN.y[0]+2*WIN.lip+.12)

  // 6 o'clock micro-print: 7S26-   06G4 R 2 tucked neatly inside the minute ticks.
  c.fillStyle='#dfe3e5'
  const code=(text:string,from:number,to:number)=>dialCode(c,[...text].map((l,i):[string,number]=>[l,from+(to-from)*i/(text.length-1)]),13.28)
  code('7S26-',-2.75,-1.45);code('06G4 R 2',1.35,3.45)
 })

 const mark=[.38,.65,1].map(tone=>sharedStd({
  color:new T.Color(0xd8dbde).multiplyScalar(tone),metalness:.35,roughness:.36,envMapIntensity:.75,
  transparent:true,depthWrite:false,
  alphaMap:mask(1024,7,c=>{c.scale(1,.95);seikoMark(c,0,0,6.05)})
 }))

 // Classic Seiko 5 shield face: recessed dark charcoal-grey ground with a crisp raised bright silver '5' inside the bright silver rim.
 const shieldTex=canvasTex(512,512,c=>{
  c.translate(256,256);c.scale(512/3.6,512/3.6)
  // Recessed matte dark metallic-grey shield interior matching the real SNK809 dial.
  const g=c.createLinearGradient(-1.6,-1,1.6,1)
  g.addColorStop(0,'#4e5258');g.addColorStop(.5,'#64686f');g.addColorStop(1,'#464a50')
  c.fillStyle=g;c.fillRect(-2,-2,4,4)
  // Crisp centered bright silver '5' inside the shield.
  c.fillStyle='#eef1f5'
  c.font='700 1.48px Arial, Helvetica, sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  c.save();c.translate(0,.05);c.scale(1.12,1);c.fillText('5',0,0);c.restore()
 })
 const shield5=sharedStd({map:shieldTex,metalness:.30,roughness:.38,envMapIntensity:.72})

 const buckleTex=canvasTex(512,128,c=>{
  c.translate(256,64);c.scale(512/8,512/8)
  c.fillStyle=c.strokeStyle='#35373a';seikoMark(c,0,0,5.6)
 })
 const buckleMark=new T.MeshBasicMaterial({map:buckleTex,transparent:true,depthWrite:false})
 Object.assign(buckleMark.userData,{shared:true,noShadow:true})

 return {dial:sharedStd({map,roughness:.82,metalness:0,envMapIntensity:.22}),mark,shield5,buckleMark}
}

const mirror=(points:Pair[]):Pair[]=>[...points,...[...points].reverse().filter(([x])=>x).map(([x,y]):Pair=>[-x,y])]

const calendarWall=sharedStd({color:0x1b1c1f,roughness:.65,envMapIntensity:.25})
const calendarPaper=once(()=>{
 const {x:[x0,x1],y:[y0,y1],split}=WIN,w=x1-x0+.3,h=y1-y0+.3
 return sharedStd({map:calendarTex(1024,Math.round(1024*h/w),{weekday:6,date:20},(c,roll)=>{
  const k=1024/w
  c.scale(k,k);c.translate(.15-x0,y1+.15)
  c.fillStyle='#191a1c';c.fillRect(0,-5,20,10)
  c.fillStyle='#3c3f42';c.fillRect(split-.04,-5,.08,10)
  const font='600 200px Arial, Helvetica, sans-serif'
  roll('weekday',[x0-.15,-y1-.15,split-x0+.11,h],value=>{
   c.fillStyle=value?'#c8cdd2':'#d23a3c'
   fitted(c,WEEKDAYS[value],[4.95,8.3],.76,1.48,font,'SAT')
  })
  c.fillStyle='#c8cdd2'
  roll('date',[split+.04,-y1-.15,x1-split+.11,h],value=>fitted(c,String(value),value>9?[9.05,11.42]:[9.5,10.97],.76,1.48,font,value>9?'20':'8'))
 }),roughness:.72,metalness:0,envMapIntensity:.25})
})
function calendar(p:T.Object3D){
 const {x:[x0,x1],y:[y0,y1],lip}=WIN,deep=.28,w=x1-x0+.3,h=y1-y0+.3
 const rect=(k:number):Pair[]=>[[x0-k,y0-k],[x1+k,y0-k],[x1+k,y1+k],[x0-k,y1+k]],a=rect(lip),b=rect(0)
 for(let i=0;i<4;i++){
  const j=(i+1)%4
  put(p,grid(1,1,(u,v):Point=>{const from=(v?b:a)[i],to=(v?b:a)[j];return [lerp(from[0],to[0],u),lerp(from[1],to[1],u),-deep*v]}),calendarWall)
 }
 put(p,new T.PlaneGeometry(w,h),calendarPaper(),(x0+x1)/2,(y0+y1)/2,-deep)
}

function dialwork(root:T.Object3D){
 const {dial:face,mark,shield5}=dialFaces??=finishes(),p=groupAt(root,0,0,DIAL_Z)
 const {x:[x0,x1],y:[y0,y1],lip}=WIN
 const plate=new T.Shape();plate.absarc(0,0,DIAL,0,tau)
 const cut=new T.Path();cut.moveTo(x0-lip,y0-lip);cut.lineTo(x0-lip,y1+lip);cut.lineTo(x1+lip,y1+lip);cut.lineTo(x1+lip,y0-lip);cut.closePath();plate.holes.push(cut)
 const g=new T.ShapeGeometry(plate,128),{position:q,uv}=g.attributes
 for(let i=0;i<q.count;i++)uv.setXY(i,.5+q.getX(i)/(2*DIAL),.5+q.getY(i)/(2*DIAL))
 put(p,g,face).castShadow=false
 calendar(p)

 // 12 round 3D lume dots at the inner end of every 5-minute tick.
 for(let i=0;i<12;i++){
  const at=groupAt(p,0,0,0,-i*pi/6)
  put(at,new T.SphereGeometry(.45,24,10,0,tau,0,pi/2).rotateX(pi/2).scale(1,1,.18),MAT.lumeGreen,0,13.15,.01)
 }

 // Applied silver SEIKO wordmark and classic Seiko 5 shield emblem (wide flat-top shield, 3.24 x 1.74 mm).
 mark.forEach((m,i)=>{put(p,new T.PlaneGeometry(7,7),m,0,5.76,.03+i*.04).castShadow=false})
 const shieldOuter:Pair[]=[[-1.5,4.48],[1.5,4.48],[1.62,3.46],[1.42,3.16],[0,2.74],[-1.42,3.16],[-1.62,3.46]]
 const shieldInner:Pair[]=[[-1.32,4.34],[1.32,4.34],[1.42,3.52],[1.26,3.28],[0,2.9],[-1.26,3.28],[-1.42,3.52]]
 const rim=new T.Shape(shieldOuter.map(([x,y])=>new T.Vector2(x,y)))
 rim.holes.push(new T.Path(shieldInner.map(([x,y])=>new T.Vector2(x,y))))
 put(p,new T.ExtrudeGeometry(rim,{depth:.11,bevelThickness:.04,bevelSize:.04,bevelOffset:-.04,bevelSegments:3}),silver,0,0,.02)
 const faceShape=new T.Shape(shieldInner.map(([x,y])=>new T.Vector2(x,y)))
 const faceGeo=new T.ShapeGeometry(faceShape)
 const fp=faceGeo.attributes.position,fu=faceGeo.attributes.uv
 for(let i=0;i<fp.count;i++)fu.setXY(i,.5+fp.getX(i)/3.6,.5+(fp.getY(i)-3.66)/3.6)
 put(p,faceGeo,shield5,0,0,.095).castShadow=false

 // Seiko SNK809 syringe hour hand: straight-sided faceted blade tapering sharply into a distinct fine needle tip.
 const hour=handAt(p,'hour',.55,56.5*pi/180)
 const hOut=mirror([[.26,.7],[.26,1.35],[.90,3.05],[.80,5.65],[.20,7.35],[.07,8.70]])
 const hLume=mirror([[.10,1.85],[.64,3.20],[.54,5.55],[.08,6.95]])
 const hShape=new T.Shape(hOut.map(([x,y])=>new T.Vector2(x,y)))
 hShape.holes.push(new T.Path(hLume.map(([x,y])=>new T.Vector2(x,y))))
 put(hour,new T.ExtrudeGeometry(hShape,{depth:.1,bevelThickness:.025,bevelSize:.025,bevelOffset:-.025,bevelSegments:2}),whiteHand,0,0,.02)
 slab(hour,hLume,MAT.lumeGreen,.02,.075,.012)
 coin(hour,whiteHand,1.12,0,.13)

 // Seiko SNK809 syringe minute hand: long gently tapering blade with crisp syringe shoulder into a slender needle tip.
 const minute=handAt(p,'minute',.95,-56.0*pi/180)
 const mOut=mirror([[.22,.65],[.22,1.35],[.76,3.35],[.60,9.05],[.18,10.75],[.05,13.45]])
 const mLume=mirror([[.08,1.85],[.50,3.55],[.38,8.90],[.06,10.25]])
 const mShape=new T.Shape(mOut.map(([x,y])=>new T.Vector2(x,y)))
 mShape.holes.push(new T.Path(mLume.map(([x,y])=>new T.Vector2(x,y))))
 put(minute,new T.ExtrudeGeometry(mShape,{depth:.1,bevelThickness:.025,bevelSize:.025,bevelOffset:-.025,bevelSegments:2}),whiteHand,0,0,.02)
 slab(minute,mLume,MAT.lumeGreen,.02,.075,.012)
 coin(minute,whiteHand,.98,0,.13)

 // Seconds hand: white needle, red painted tip (from r = 7.8 to 12.65), and lume lollipop on the counterpoise tail.
 const seconds=handAt(p,'seconds',1.35,133.0*pi/180)
 slab(seconds,mirror([[.15,-4.7],[.12,7.8]]),whiteHand,0,.065,.012)
 slab(seconds,mirror([[.11,7.8],[.055,12.65]]),redTip,0,.065,.012)
 coin(seconds,whiteHand,1.02,0,.11,0,-5.5)
 coin(seconds,MAT.lumeGreen,.78,.11,.035,0,-5.5)
 coin(seconds,whiteHand,.86,-.02,.18)
 coin(p,MAT.steelHand,.26,1.51,.08);coin(p,MAT.darkVoid,.09,1.59,.01)
}

/* ---------- Two-piece black woven canvas strap ---------- */

let canvasMat:T.MeshStandardMaterial|undefined
let liningMat:T.MeshStandardMaterial|undefined
function blackCanvas(){
 if(canvasMat)return {canvas:canvasMat,lining:liningMat!}
 const size=512
 const map=canvasTex(size,size,c=>{
  c.fillStyle='#191a1c';c.fillRect(0,0,size,size)
  let seed=809
  const rand=()=>(seed=seed*16807%2147483647)/2147483647
  // Heavy woven canvas texture (warp & weft ribs).
  const step=16
  for(let y=0;y<size;y+=step)for(let x=0;x<size;x+=step){
   const alt=((x/step+y/step)&1)===0
   const v=Math.round((alt?26:16)+(rand()-.5)*10)
   c.fillStyle=`rgb(${v},${v},${v+2})`
   c.fillRect(x,y,step-1,step-1)
  }
  // Black stitching along both edges.
  for(const x of [36,size-36]){
   c.fillStyle='#0d0e0f';c.fillRect(x-5,0,10,size)
   for(let i=0;i<10;i++){
    c.fillStyle='#2a2c2f'
    c.beginPath();c.roundRect(x-3.5,(i+.15)*size/10,7,size/10*.7,3);c.fill()
   }
  }
 })
 const bump=canvasTex(size,size,c=>{
  c.fillStyle='#808080';c.fillRect(0,0,size,size)
  const step=16
  for(let y=0;y<size;y+=step)for(let x=0;x<size;x+=step){
   const alt=((x/step+y/step)&1)===0
   c.fillStyle=alt?'#c8c8c8':'#424242'
   c.fillRect(x+1,y+1,step-2,step-2)
  }
 })
 map.wrapT=bump.wrapT=T.RepeatWrapping
 map.repeat.set(1,5);bump.repeat.set(1,5)
 bump.colorSpace=T.NoColorSpace
 canvasMat=sharedStd({map,bumpMap:bump,bumpScale:.75,roughness:.9,metalness:0,envMapIntensity:.18})
 liningMat=sharedStd({color:0x1b1c1e,roughness:.75,metalness:0,envMapIntensity:.22})
 return {canvas:canvasMat,lining:liningMat}
}

export function snk809(a:number,b:number){
 const watch=new T.Group()
 snkCase(watch)
 dialwork(watch)
 const {canvas,lining}=blackCanvas()
 const {buckleMark}=dialFaces!
 fitBand(watch,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,BAR.y,BAR.z,1.38)),
  width:18.1,buckleWidth:16,thick:2.5,round:.32,rolled:true,
  material:canvas,lining,
  loops:[12.5,19.5],
  buckle:{
   metal:matt,loop:matt,bar:2.5,depth:1.5,
   bow:x=>1.1*(1-x*x),
   mark:{material:buckleMark,w:5.2,h:1.15,y:7.85}
  }
 }))
 return watch
}

export const models:Models={
 'seiko-snk809':snk809
}
