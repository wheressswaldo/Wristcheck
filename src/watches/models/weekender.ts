import * as T from 'three'
import {ClaspSpace,engraving} from '../clasp.ts'
import {along,spaced} from '../dial-print.ts'
import {coin,flutes,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {overBar,webbing} from '../nato.ts'
import {buildBuckle} from '../strap.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI:pi,abs,max,min,pow,sign,sqrt,hypot,atan2}=Math
const {lerp,clamp,smoothstep}=T.MathUtils

// Plan, dial, and typography measured on Timex's 1000x1200 front photo (T2N651) at 15.865 px/mm.
// Profile heights, lug arch, and single-pass slip-thru strap hardware come from T2N651_B and T2N651_C.

const satin=metal('steel','satin')
const blackHand=sharedStd({color:0x141517,roughness:.46,metalness:.06,envMapIntensity:.20})
const redHand=sharedStd({color:0xde0c22,roughness:.34,metalness:.05,envMapIntensity:.35})
const oliveThread=sharedStd({color:0x4a4326,roughness:.85,metalness:0,envMapIntensity:.22})

const DIAL_R=15.62,DIAL_Z=6.85
const THICK=1.3,LIFT=1.5
const BAR={y:20.4,z:.76,r:.58}

// Geometric sans-serif numeral skeletons in a 1x1 box (matching Weekender T2N651 Futura/Century-style numerals).
const FIGURES:Record<number,string>={
 0:'M.5 0C.12 0 0 .2 0 .5S.12 1 .5 1 1 .8 1 .5.88 0 .5 0Z',
 1:'M.5 0V1',
 2:'M.06 .28C.11 .06 .29 0 .53 0C.82 0 .96 .13 .96 .31C.96 .47 .82 .58 .5 .76L.04 1H1',
 3:'M.12 .17C.21 .04 .36 0 .53 0C.82 0 .94 .12 .94 .26C.94 .41 .8 .48 .53 .48H.4M.53 .48C.84 .48 1 .58 1 .74C1 .9 .82 1 .52 1C.28 1 .13 .93 .03 .8',
 4:'M.71 1V0H.65L.02 .74H1',
 5:'M.9 0H.2L.1 .43C.23 .36 .38 .34 .52 .34C.82 .34 1 .48 1 .68C1 .89 .81 1 .5 1C.26 1 .1 .93 .02 .81',
 6:'M.62 0L.16 .45C.04 .56 0 .64 0 .71C0 .89 .2 1 .5 1S1 .89 1 .69C1 .48 .8 .37 .5 .37C.27 .37 .12 .45 .05 .56',
 7:'M0 0H1L.35 1',
 8:'M.5 .46C.22 .46 .1 .36 .1 .23C.1 .08 .24 0 .5 0S.9 .08 .9 .23C.9 .36 .78 .46 .5 .46C.18 .46 .02 .57 .02 .74C.02 .91 .2 1 .5 1S.98 .91 .98 .74C.98 .57 .82 .46 .5 .46Z',
 9:'M.38 1L.84 .55C.96 .44 1 .36 1 .29C1 .11 .8 0 .5 0S0 .11 0 .31C0 .52 .2 .63 .5 .63C.73 .63 .88 .55 .95 .44'
}

type Figure=[digit:number,from:number,to:number]
// Measured outer bounding boxes in mm (Y up from pinion): [figures, topY, bottomY].
const LARGE:[Figure[],number,number][]=[
 [[[1,-1.22,-.73],[2,-.45,1.38]],13.52,10.80],
 [[[1,5.92,6.41]],11.92,9.02],
 [[[2,9.48,11.48]],7.55,4.62],
 [[[3,11.30,13.44]],1.52,-1.44],
 [[[4,8.92,11.24]],-4.52,-7.42],
 [[[5,5.25,7.29]],-8.86,-11.76],
 [[[6,-1.14,1.04]],-10.50,-13.48],
 [[[7,-7.15,-5.13]],-8.86,-11.80],
 [[[8,-11.30,-9.16]],-4.52,-7.46],
 [[[9,-13.14,-11.00]],1.56,-1.42],
 [[[1,-11.56,-11.07],[0,-10.62,-8.38]],7.46,4.54],
 [[[1,-6.68,-6.19],[1,-5.52,-5.03]],12.06,9.16]
]

const SMALL:[Figure[],number,number][]=[
 [[[2,-1.08,-.10],[4,.04,1.12]],9.62,8.22],
 [[[1,3.55,3.78],[3,4.00,4.96]],8.35,6.97],
 [[[1,6.82,7.05],[4,7.26,8.32]],5.10,3.72],
 [[[1,8.12,8.35],[5,8.58,9.48]],.79,-.55],
 [[[1,6.96,7.19],[6,7.38,8.36]],-3.43,-4.82],
 [[[1,4.05,4.28],[7,4.46,5.39]],-6.78,-8.12],
 [[[1,-.64,-.41],[8,-.20,.72]],-8.16,-9.49],
 [[[1,-5.15,-4.92],[9,-4.72,-3.76]],-6.76,-8.12],
 [[[2,-8.28,-7.30],[0,-7.12,-6.14]],-3.50,-4.88],
 [[[2,-9.35,-8.38],[1,-8.18,-7.95]],.79,-.55],
 [[[2,-8.28,-7.30],[2,-7.12,-6.14]],5.06,3.68],
 [[[2,-5.19,-4.22],[3,-4.04,-3.10]],8.16,6.78]
]

function drawNumerals(c:CanvasRenderingContext2D,list:typeof LARGE,pen:number){
 c.lineWidth=pen;c.lineCap='butt';c.lineJoin='miter';c.miterLimit=2.2
 for(const [figs,top,bot] of list)for(const [d,l,r] of figs){
  const w=max(.001,r-l-pen),h=top-bot-pen,p=new Path2D()
  const x=d===1?(l+r)/2-w/2:l+pen/2
  p.addPath(new Path2D(FIGURES[d]),new DOMMatrix([w,0,0,h,x,-top+pen/2]))
  c.stroke(p)
 }
}

let cached:{dial:T.Material;back:T.Material;web:T.Material}|undefined

function materials(){
 if(cached)return cached

 const dialMap=canvasTex(2048,2048,c=>{
  c.translate(1024,1024);c.scale(1024/DIAL_R,1024/DIAL_R)
  // Warm cream matte dial matching T2N651.
  c.fillStyle='#dbd1b4';c.fillRect(-DIAL_R,-DIAL_R,2*DIAL_R,2*DIAL_R)

  // Subtle shading gradient across the stepped outer chapter ring (r=13.78..15.62).
  const ring=c.createRadialGradient(0,0,13.68,0,0,14.15)
  ring.addColorStop(0,'rgba(72,62,40,0)')
  ring.addColorStop(.32,'rgba(72,62,40,.18)')
  ring.addColorStop(.55,'rgba(72,62,40,.08)')
  ring.addColorStop(1,'rgba(72,62,40,0)')
  c.fillStyle=ring
  c.beginPath();c.arc(0,0,14.2,0,tau);c.fill()

  // Crisp charcoal-black ticks and 5-minute radial rectangles on the chapter ring.
  c.fillStyle=c.strokeStyle='#1f1f1d'
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*tau/60)
   if(i%5===0){
    // Small radial rectangle centered at r=14.87 (0.42 mm wide x 0.64 mm long).
    c.fillRect(-.21,-15.19,.42,.64)
   }else{
    c.lineWidth=.185;c.lineCap='butt'
    c.beginPath();c.moveTo(0,-14.12);c.lineTo(0,-15.19);c.stroke()
   }
   c.restore()
  }

  // Outer 1-12 bold numerals and inner 13-24 military numerals.
  c.strokeStyle='#1f1f1d'
  drawNumerals(c,LARGE,.49)
  drawNumerals(c,SMALL,.225)

  // TIMEX wordmark at y=5.96 mm (canvas y = -5.96 mm).
  c.strokeStyle='#1f1f1d'
  spaced(c,[
   ['T',-2.22,-1.24],['I',-1.04,-.82],['M',-.66,.42],
   ['E',.60,1.40],['X',1.53,2.36]
  ],-5.96,.89,.215)

  // INDIGLO wordmark at y=-6.24 mm (canvas y = +6.24 mm), lighter grey-charcoal and thinner pen.
  c.strokeStyle='#4f4c44'
  spaced(c,[
   ['I',-2.04,-1.92],['N',-1.80,-1.16],['D',-1.00,-.36],
   ['I',-.24,-.12],['G',.04,.64],['L',.80,1.28],['O',1.40,2.10]
  ],6.24,.69,.115)
 })

 // Snap-on stainless steel caseback engraving (Timex Weekender T2N651).
 const back=engraving(26,26,c=>{
  c.strokeStyle=c.fillStyle='#3a3c3e'
  // Subtle concentric brushed border groove.
  c.lineWidth=.12
  c.beginPath();c.arc(0,0,11.6,0,tau);c.stroke()
  // Top arc: TIMEX
  along(c,'TIMEX',-24,24,8.6,'700 1.45px Arial, Helvetica, sans-serif')
  // Upper-mid straight line: WATER RESISTANT 30M
  c.font='600 .86px Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText('WATER RESISTANT 30M',0,-4.5)
  // Center prominent battery spec: CR2016 CELL
  c.font='700 1.55px Arial, Helvetica, sans-serif'
  c.fillText('CR2016 CELL',0,-.3)
  c.font='600 .78px Arial, Helvetica, sans-serif'
  c.fillText('INDIGLO®',0,2.4)
  // Bottom arc (reading left-to-right and upright along lower rim): STAINLESS STEEL BACK
  const bottom='STAINLESS STEEL BACK'
  c.font='600 .78px Arial, Helvetica, sans-serif'
  ;[...bottom].forEach((ch,i)=>{
   const ang=(-52+104*(i+.5)/bottom.length)*pi/180
   c.save();c.translate(8.9*sin(ang),8.9*cos(ang));c.rotate(-ang);c.fillText(ch,0,0);c.restore()
  })
  // Small battery pry-open arrow indicator at 6 o'clock edge.
  c.beginPath();c.moveTo(0,11.1);c.lineTo(-.45,10.35);c.lineTo(.45,10.35);c.closePath();c.fill()
 },0x4e5154)

 cached={
  dial:sharedStd({map:dialMap,roughness:.84,metalness:0,envMapIntensity:.16}),
  back,
  web:webbing(19.9,'#5b522e','#1d1a0d')
 }
 return cached
}

const open=(mesh:T.Mesh)=>{mesh.geometry.setAttribute('outward',mesh.geometry.attributes.normal.clone())}

/**
 * Slender curved Weekender lugs matching T2N651 & T2N651_B:
 * parallel from x=10.0 to x=12.08, smoothly arching down from the midcase with full
 * side thickness down to a flat horizontal bottom tip and rounded plan end.
 */
function buildWeekenderLugs(root:T.Object3D){
 const y0=13.8,y1=22.54,rTip=.92,xMid=11.04,halfW=1.04
 // Side profile heights read from T2N651_B: full curved arch down to a crisp flat tip bottom.
 const zTop=(y:number)=>{
  const t=clamp((y-y0)/(y1-y0),0,1)
  return 6.30-3.75*pow(t,2.05)
 }
 const zBot=(y:number)=>{
  const t=clamp((y-y0)/(y1-y0),0,1)
  // Stays near midcase bottom until y~18, then arches cleanly down to flat tip bottom at z=0.65.
  return 2.30-1.65*smoothstep(t,.22,.82)
 }
 const nu=28,nv=36,tipV=.84

 for(const sx of [-1,1])for(const sy of [-1,1]){
  const flip=sx*sy<0
  const g=grid(nu,nv,(uRaw,v)=>{
   const u=flip?1-uRaw:uRaw
   let y:number,wScale=1,zCap=1
   if(v<=tipV){
    y=lerp(y0,y1-rTip,v/tipV)
   }else{
    const a=((v-tipV)/(1-tipV))*pi/2
    y=(y1-rTip)+rTip*sin(a)
    // Round smoothly in plan (X) while keeping full vertical lug end face height (matching profile T2N651_B)!
    wScale=max(.03,cos(a))
    zCap=.78+.22*cos(a)
   }
   const zt=zTop(y),zb=zBot(y)
   const zm=(zt+zb)/2,hz=((zt-zb)/2)*zCap
   const ang=u*tau,ca=cos(ang),sa=sin(ang)
   const rx=sign(ca)*pow(abs(ca),.48)*halfW*wScale
   const rz=sa>=0?pow(sa,.72)*hz:-pow(-sa,.34)*hz
   return [sx*(xMid+rx),sy*y,zm+rz]
  })
  // Weld seam normals at u=0 and u=1 so polished lugs have zero vertical creases.
  const n=g.attributes.normal
  for(let j=0;j<=nv;j++){
   const a=j*(nu+1),b=a+nu
   const x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=hypot(x,y,z)||1
   n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l)
  }
  put(root,g,MAT.steel)
  // Small lower spring-bar boss nested cleanly inside the lug width (visible in profile T2N651_B).
  put(root,new T.CylinderGeometry(.56,.56,1.50,20).rotateZ(pi/2),MAT.steel,sx*xMid,sy*BAR.y,BAR.z-.12)
 }
}

function casework(root:T.Object3D){
 const {back}=materials()

 // Brushed stainless steel snap-on caseback (top-outside -> bottom-inside so normals point outward & down).
 put(root,polar([
  [17.55,1.82],[17.42,1.64],[17.48,1.48],[16.65,1.08],[15.35,.16],[14.8,0],[.01,0]
 ]),satin)

 // Caseback engraving directly over the brushed steel back (reads right-side up in head back).
 const backPlate=new T.PlaneGeometry(26,26)
 backPlate.rotateX(pi)
 put(root,backPlate,back,0,0,-.015).castShadow=false

 // Mirror-polished silver-tone brass midcase + smoothly domed bezel (inside-top -> outside -> bottom).
 const bezelCase:Pair[]=[
  [15.56,7.12],[15.58,8.58],[15.66,8.70],[15.95,8.74],[16.50,8.65],
  [17.15,8.44],[17.80,8.10],[18.35,7.66],[18.75,7.15],[18.95,6.65],
  [19.00,6.20],[19.00,2.65],[18.88,2.32],[18.45,2.04],[17.55,1.82]
 ]
 open(put(root,polar(bezelCase),MAT.steel))

 // Slender arched polished lugs + spring bars (bars end cleanly inside lugs).
 buildWeekenderLugs(root)
 for(const sy of [-1,1])put(root,new T.CylinderGeometry(.50,.50,20.1,24).rotateZ(pi/2),MAT.steel,0,sy*BAR.y,BAR.z)

 // Subtle polished inner bezel rehaut wall from crystal seat down to chapter ring (inside-out -> front-facing).
 put(root,polar([[15.54,DIAL_Z+.26],[15.58,DIAL_Z+.34],[15.58,8.58]]),MAT.steel).receiveShadow=false

 // Flat-to-gently-domed mineral glass crystal (top at z = 9.00 mm).
 put(root,grid(192,20,(u,v)=>[sin(u*tau)*15.62*v,cos(u*tau)*15.62*v,9.0-.28*v*v]),MAT.crystal).renderOrder=1

 // Finely fluted Indiglo push-crown at 3 o'clock with stepped smooth polished circular cap (T2N651 & T2N651_B).
 const crown=groupAt(root,18.30,0,4.25)
 crown.rotation.y=pi/2
 put(crown,polar([[1.25,0],[1.25,.42],[2.25,.45]]),MAT.steel)
 const rib=(r:number,z:number,cut:number)=>({valley:[r-cut,z] as Pair,ridge:[r,z] as Pair})
 flutes(crown,36,[
  rib(2.28,.44,.02),rib(2.47,.58,.18),rib(2.47,1.12,.18),rib(2.26,1.24,.02)
 ],MAT.steel)
 // Stepped narrower smooth polished circular crown cap.
 put(crown,polar([
  [.01,1.65],[1.78,1.63],[1.96,1.57],[2.06,1.45],[2.08,1.24],[2.26,1.23]
 ]),MAT.steel)
}

const sym=(pts:Pair[]):Pair[]=>[...pts,...[...pts].reverse().map(([x,y]):Pair=>[-x,y])]

function dialwork(root:T.Object3D){
 const {dial:face}=materials(),dial=groupAt(root,0,0,DIAL_Z)

 // Continuous stepped dial surface: flat inner cream plate (r=0..13.75) + slightly raised outer minute chapter ring.
 const rings:Pair[]=[
  [.01,0],[4,0],[9,0],[13.74,0],[13.86,.14],[13.98,.24],[14.7,.26],[DIAL_R,.28]
 ]
 const dialGeo=polar(rings,0,0,256)
 const {position,uv}=dialGeo.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/(2*DIAL_R),.5+position.getY(i)/(2*DIAL_R))
 put(dial,dialGeo,face).castShadow=false

 // Matte black baton hour hand (posed at 10:09:36 -> 303.3° CW = +56.7° CCW).
 const hour=handAt(dial,'hour',.50,56.7*pi/180)
 slab(hour,sym([[.45,.5],[.45,8.30],[.25,8.88],[.08,9.05]]),blackHand,0,.11,.015)
 coin(hour,blackHand,1.40,0,.16)

 // Matte black baton minute hand (posed at 10:09:36 -> 57.05° CW = -57.05° CCW).
 const minute=handAt(dial,'minute',.80,-57.05*pi/180)
 slab(minute,sym([[.45,.5],[.45,12.88],[.32,13.32],[.14,13.52]]),blackHand,0,.11,.015)
 coin(minute,blackHand,1.14,0,.15)

 // Signature red seconds hand with flaring wedge counterpoise tail (posed at 36s -> 216.25° CW = +143.75° CCW).
 const seconds=handAt(dial,'seconds',1.08,143.75*pi/180)
 // Long slim red needle reaching cleanly to the chapter ring.
 slab(seconds,sym([[.105,0],[.095,13.85]]),redHand,0,.07,.01)
 // Crisp flaring wedge counterbalance tail ending square at -5.52 mm.
 slab(seconds,sym([[.16,-.4],[.58,-5.52]]),redHand,0,.07,.01)
 coin(seconds,redHand,.75,-.04,.16)

 // Tiny polished steel center pinion cap inside red hub.
 coin(dial,MAT.steel,.25,1.20,.05)
 coin(dial,MAT.darkVoid,.09,1.25,.01)
}

/** Square polished stainless steel Weekender pin buckle with centered flat-prong notch (measured on T2N651_C). */
const weekenderFrame=(inner:number)=>{
 const near=-5.6,far=5.0,bar=4.5,arm=1.70,out=inner+arm,rOut=1.35,rIn=1.15
 const nw=1.28,nd=1.45 // centered prong notch
 const s=new T.Shape()
 s.moveTo(-out+.3,near)
 s.lineTo(-out,near+2.5)
 s.lineTo(-out,far+bar-rOut);s.absarc(-out+rOut,far+bar-rOut,rOut,pi,pi/2,true)
 s.lineTo(out-rOut,far+bar);s.absarc(out-rOut,far+bar-rOut,rOut,pi/2,0,true)
 s.lineTo(out,near+2.5)
 s.lineTo(out-.3,near)
 s.lineTo(inner,near)
 s.lineTo(inner,far-rIn);s.absarc(inner-rIn,far-rIn,rIn,0,pi/2,false)
 s.lineTo(nw,far);s.lineTo(nw,far+nd);s.lineTo(-nw,far+nd);s.lineTo(-nw,far)
 s.lineTo(-inner+rIn,far);s.absarc(-inner+rIn,far-rIn,rIn,pi/2,pi,false)
 s.lineTo(-inner,near);s.closePath()
 return s
}

/** Single-pass slip-thru olive nylon strap with polished stainless steel rectangular keepers and pin buckle. */
function buildSlipThru(root:T.Object3D,a:number,b:number,web:T.Material){
 const bar={...BAR,z:BAR.z+LIFT},width=19.8,half=width/2,RIB=1.14
 const path=new BandPath(wristCurve(a,b,...overBar(bar,THICK),1.15))
 const length=path.length,tail=min(length*.58,38)

 const place=(s:number,h:number)=>{
  const over=h+THICK*.98*smoothstep(s,length-4,length+5)
  if(s<=length)return path.above(max(0,s),over)
  const p=path.above(max(0,2*length-s),over)
  return {y:-p.y,z:p.z}
 }

 const rides=(g:T.BufferGeometry,s:number)=>{
  g.setAttribute('station',new T.Float32BufferAttribute(new Array(g.attributes.position.count).fill(s),1))
  return g
 }

 const ribbon=(at:(s:number)=>{y:number;z:number},from:number,to:number,halfW:(s:number)=>number,ribs:number,pitch:number,shut=false)=>{
  const across=40,rows=Math.ceil((to-from)/(ribs?ribs/6:.5)),station:number[]=[],alongS:number[]=[]
  const g=grid(across,rows,(u,v)=>{
   const s=lerp(from,to,v),p=at(s),q=at(s+.05),o=at(s-.05),l=hypot(q.y-o.y,q.z-o.z)
   const ang=-u*tau,ca=cos(ang),sa=sin(ang),end=shut?sqrt(clamp(min(s-from,to-s)/.4,0,1)):1
   const x=sign(ca)*pow(abs(ca),.22)*halfW(s)
   const h=sign(sa)*pow(abs(sa),.5)*(THICK/2+(ribs?.09*cos(s/ribs*tau)-.05:0))*end
   station.push(s);alongS.push(s/pitch)
   return [x,p.y-(q.z-o.z)/l*h,p.z+(q.y-o.y)/l*h]
  })
  const {uv,position}=g.attributes
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/(width+.3),alongS[i])
  g.setAttribute('station',new T.Float32BufferAttribute(station,1))
  return g
 }

 // Polished stainless steel rectangular flat-bar keeper loop (T2N651_C).
 const metalKeeper=(s0:number)=>{
  const high=THICK*1.6+.55,low=-THICK/2-.22,wireW=1.75
  const g=grid(72,16,(u,v)=>{
   const t=-u*tau,ca=cos(t),sa=sin(t),e=v*tau,wall=sa<-.3?.32:.58
   const x=sign(ca)*pow(abs(ca),.22)*(half+1.25)
   const h=(high+low)/2+sign(sa)*pow(abs(sa),.28)*(high-low)/2
   const n=hypot(ca,sa*1.6),out=sign(cos(e))*pow(abs(cos(e)),.35)*wall,side=sign(sin(e))*pow(abs(sin(e)),.3)*wireW
   const p=path.above(s0+side,h+sa*1.6/n*out)
   return [x+ca/n*out,p.y,p.z]
  })
  return rides(g,s0)
 }

 for(const twelve of [true,false]){
  const side=groupAt(root,0,0,0,twelve?0:pi)
  side.name=twelve?'band-12':'band-6'
  side.userData.path=path
  const end=twelve?length-5:length+tail
  const halfAt=(s:number)=>{
   if(twelve)return half
   const tip=clamp((s-(length+tail-6))/6,0,1)
   return half*(1-.62*tip*tip)
  }
  put(side,ribbon(s=>place(s,0),0,end,halfAt,RIB,2*RIB,!twelve),web)

  if(twelve){
   const k1=length-12.0,k2=max(11,length-25.0)
   put(side,metalKeeper(k1),MAT.steel)
   put(side,metalKeeper(k2),MAT.steel)
   // Two horizontal olive-green stitch rows holding buckle and second keeper (T2N651_C).
   for(const s of [length-7.8,min(k2+3.6,k1-3.4)]){
    const n=8
    for(let i=0;i<n;i++){
     const p=place(s+(i%2?.1:-.1),THICK/2+.05)
     put(side,rides(new T.CapsuleGeometry(.16,width/n*.72,4,8).rotateZ(pi/2-.1).translate((i+.5-n/2)*width/n,p.y,p.z),s),oliveThread)
    }
   }
   continue
  }

  // Direct heat-sealed round holes in the olive nylon webbing (no leather strip on T2N651).
  for(let at=-28;at<=21;at+=7){
   const s=length+at,h=THICK/2+.05,p=place(s,h),q=place(s+.4,h),o=place(s-.4,h)
   if(s<10||s>length+tail-10)continue
   const hole=new T.CircleGeometry(1.05,24).rotateX(atan2(q.z-o.z,q.y-o.y)).translate(0,p.y,p.z)
   put(side,rides(hole,s),MAT.darkVoid)
  }
 }

 // Single-pass webbing behind the caseback: loops cleanly around both spring bars and lies flat beneath z=LIFT.
 const first=path.at(0),round=hypot(first.y-bar.y,first.z-bar.z),line:T.Vector3[]=[]
 const start=atan2(first.z-bar.z,first.y-bar.y),flat=LIFT-THICK/2-.08
 for(let i=0;i<=8;i++){const t=lerp(start,1.16*pi,i/8);line.push(new T.Vector3(0,bar.y+round*cos(t),bar.z+round*sin(t)))}
 line.push(new T.Vector3(0,16.0,flat),new T.Vector3(0,11.0,flat),new T.Vector3(0,5.0,flat))
 const back=new T.CatmullRomCurve3([...line.map(p=>new T.Vector3(0,-p.y,p.z)),...[...line].reverse()],false,'centripetal')
 const run=back.getLength()
 const spot=(s:number)=>{
  if(s<0||s>run){const e=s<0?0:1,p=back.getPointAt(e),t=back.getTangentAt(e);return {y:p.y+t.y*(s-e*run),z:p.z+t.z*(s-e*run)}}
  return back.getPointAt(s/run)
 }
 const ribs=run/(2*Math.round(run/RIB/2))
 put(root,ribbon(spot,-.4,run+.4,()=>half,ribs,2*ribs,false),web)

 // Polished stainless steel pin buckle with flat rectangular tongue.
 buildBuckle(root,new ClaspSpace(path,width,THICK/2,-THICK/2),{
  metal:MAT.steel,bow:()=>0,bar:4.5,depth:2.0,square:true,prong:2.3,
  frame:{shape:weekenderFrame,reach:6.3}
 },12)
}

export function weekender(a:number,b:number){
 const root=new T.Group(),watch=groupAt(root,0,0,LIFT)
 casework(watch)
 dialwork(watch)
 const {web}=materials()
 fitBand(root,a,b,(band,a,b)=>buildSlipThru(band,a,b,web))
 return root
}

export const models:Models={
 'timex-weekender':weekender
}
