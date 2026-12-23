import * as T from 'three'
import {interlocking} from './bracelet-styles.ts'
import {forgedCarbon} from './carbon.ts'
import {engraving} from './clasp.ts'
import {inscription} from './dial-print.ts'
import {box,coin,facets,grid,groupAt,polar,put,slab} from './geometry.ts'
import type {Pair,Point} from './geometry.ts'
import {MAT,canvasTex,sharedStd} from './materials.ts'
import {BandPath} from './links.ts'
import {buildStrap} from './strap.ts'
import {fitBand,integratedCurve} from './wrist.ts'

const {sin,cos,PI:pi,pow,abs,min,atan2,hypot}=Math

type PrxMaterialKind='steel'|'titanium'|'carbon'
/** Height, width and cap height of a printed line, in mm from the centre. */
type Line=[y:number,width:number,cap:number]
interface PrxSpec {
 width: number
 caseLength: number
 thickness: number
 bezelOD: number
 dialRadius: number
 strapStartW: number
 strapEndW: number
 notchW: number
 linkPitch: number
 firstLinkLen: number
 crownR: number
 crownH: number
 material: PrxMaterialKind
 /** Where the flat dial meets the sloped ring. */
 rim: number
 /** Outer end and length of the hour markers. */
 edge: number
 markerLen: number
 /** Hands: tip, start of the lume and width. */
 hour: [tip:number,lume:number,width:number]
 minute: [tip:number,lume:number,width:number]
 seconds: number
 tissot: Line
 year: Line
 prx: Line
 movement: Line
 swiss: Line
}

// Measured on Tissot's 1680 px straight-on photos of each size, at 21.3 px per mm (38 mm: 19.4).
// The squares, date window and hub are the same parts in every size. Markers, hands and print are not.
const PRX_SPECS:Record<'35'|'38'|'40'|'carbon',PrxSpec>={
 '35':{
  width:35.0, caseLength:35.0, thickness:10.93,
  bezelOD:32.3, dialRadius:14.77, strapStartW:24.1, strapEndW:16.0,
  notchW:11.0, linkPitch:3.15, firstLinkLen:3.1, crownR:2.4, crownH:2.55, material:'steel',
  rim:13.45, edge:13.2, markerLen:3.6, hour:[7.95,3.95,1.45], minute:[12.1,4.1,1.3], seconds:12.85,
  tissot:[6.55,7,1.22], year:[5.05,2.9,.9], prx:[-5.4,3.7,1.02], movement:[-6.8,9.2,.64], swiss:[-12.9,2.4,.5]
 },
 '38':{
  width:38.0, caseLength:37.5, thickness:10.98,
  bezelOD:34.6, dialRadius:15.60, strapStartW:26.2, strapEndW:17.0,
  notchW:11.0, linkPitch:3.40, firstLinkLen:3.4, crownR:2.55, crownH:2.65, material:'titanium',
  rim:14.65, edge:14.25, markerLen:3.8, hour:[9.2,4.6,1.5], minute:[13.75,4.7,1.38], seconds:14.2,
  tissot:[7.05,6.15,1.08], year:[5.75,2.5,.84], prx:[-5.7,3.75,1.06], movement:[-7.1,9,.63], swiss:[-13.85,2.9,.54]
 },
 '40':{
  width:40.0, caseLength:39.5, thickness:10.93,
  bezelOD:36.4, dialRadius:16.56, strapStartW:27.6, strapEndW:18.0,
  notchW:12.0, linkPitch:3.55, firstLinkLen:3.6, crownR:2.7, crownH:2.75, material:'steel',
  rim:15.65, edge:15.2, markerLen:4.15, hour:[9.55,4.9,1.55], minute:[14.1,4.9,1.45], seconds:14.85,
  tissot:[7.6,7.05,1.18], year:[6.05,2.9,.9], prx:[-6.25,3.7,1], movement:[-7.68,8.8,.6], swiss:[-14.95,2.75,.52]
 },
 'carbon':{
  width:40.5, caseLength:40.0, thickness:11.23,
  bezelOD:37.3, dialRadius:16.55, strapStartW:28.0, strapEndW:20.0,
  notchW:12.0, linkPitch:3.6, firstLinkLen:2.2, crownR:2.7, crownH:2.75, material:'carbon',
  rim:15.65, edge:15.2, markerLen:4.15, hour:[9.55,4.9,1.55], minute:[14.1,4.9,1.45], seconds:14.85,
  tissot:[7.6,7.05,1.18], year:[6.05,2.9,.9], prx:[-6.25,3.7,1], movement:[-7.68,8.8,.6], swiss:[-14.95,2.75,.52]
 }
}

export type PrxDial='blue'|'white'|'iceBlue'
type Rgb=[number,number,number]
interface DialPaint {
 /** Raised squares and the floor between them, in the middle and at the rim. */
 square: [Rgb,Rgb]
 floor: [Rgb,Rgb]
 /** Light and shade on the edges of a square. */
 light: string
 shade: string
 print: string
 /** The polished ring around the dial mirrors its colour. */
 ring: number
}
const DIALS:Record<PrxDial,DialPaint>={
 blue:{square:[[23,75,108],[15,49,73]],floor:[[16,45,70],[10,29,48]],light:'rgba(175,212,255,.22)',shade:'rgba(2,7,18,.4)',print:'#f6f8fc',ring:0x3f5f7c},
 white:{square:[[246,253,253],[241,248,248]],floor:[[219,227,228],[210,218,219]],light:'rgba(255,255,255,.9)',shade:'rgba(96,98,100,.34)',print:'#0c0d10',ring:0xe6e9ec},
 iceBlue:{square:[[197,232,245],[186,222,237]],floor:[[166,212,231],[154,201,221]],light:'rgba(240,252,255,.75)',shade:'rgba(38,92,116,.38)',print:'#0c0d10',ring:0xbcdfec}
}

const {steel:steelMirror,steelSatin:steelBrushedV,titanium:tiMirror,titaniumSatin:tiBrushedV,crystal:sapphire,pvd:blackPvd}=MAT
const rubberMat=sharedStd({color:0x191a1e,roughness:.84,metalness:.04,envMapIntensity:.28})
const rubberSpineMat=sharedStd({color:0x22242a,roughness:.76,metalness:.06,envMapIntensity:.34})
const seamDark=MAT.darkVoid

// Photo-fitted angular PRX tonneau silhouette:
// Smooth tangent curve only near 3/9 o'clock (|t| < 0.22), then straight linear angled flanks
// tapering cleanly to lug corners at y = ±caseLength/2.
function tonneauHalfW(spec:PrxSpec,y:number){
 const halfL=spec.caseLength/2
 const t=min(1,abs(y)/halfL)
 const k=.22
 const s=(hypot(t,k)-k)/(hypot(1,k)-k)
 return T.MathUtils.lerp(spec.width/2,spec.strapStartW/2,s)
}

function tonneauTopZ(spec:PrxSpec,y:number){
 const deck=spec.thickness-1.40
 const t=min(1,abs(y)/(spec.caseLength/2))
 return deck-.48*pow(t,3.0)
}

function tonneauBottomZ(spec:PrxSpec,y:number){
 const t=min(1,abs(y)/(spec.caseLength/2))
 return 2.55-.65*pow(t,2.4)
}

/** The TISSOT wordmark in units of its cap height, 5.97 wide: heavy stems, thin bars and round letters with stress. */
const TISSOT=[
 'M0 0H1.19V.17H.7V1H.44V.17H0Z',
 'M1.36 0H1.58V1H1.36Z',
 'M2.63 .1Q2.45 -.02 2.2 -.02C1.6 -.02 1.62 .5 2.08 .56C2.5 .62 2.46 .86 2.2 .86Q1.95 .86 1.76 .72L1.72 .9Q1.95 1.02 2.2 1.02C2.9 1.02 2.86 .48 2.4 .41C1.98 .35 1.98 .13 2.2 .13Q2.42 .13 2.6 .26Z',
 'M3.64 .1Q3.46 -.02 3.21 -.02C2.61 -.02 2.63 .5 3.09 .56C3.51 .62 3.47 .86 3.21 .86Q2.96 .86 2.77 .72L2.73 .9Q2.96 1.02 3.21 1.02C3.91 1.02 3.87 .48 3.41 .41C2.99 .35 2.99 .13 3.21 .13Q3.43 .13 3.61 .26Z',
 'M4.27 -.02C3.53 -.02 3.53 1.02 4.27 1.02S5.01 -.02 4.27 -.02ZM4.27 .11C4.63 .11 4.63 .89 4.27 .89S3.91 .11 4.27 .11Z',
 'M4.78 0H5.97V.17H5.53V1H5.27V.17H4.78Z'
].map(path=>new Path2D(path))

/** Print a dial. `pad` widens every stroke, for the flat ground that Tissot leaves around the print. */
function printDial(c:CanvasRenderingContext2D,spec:PrxSpec,color:string,pad=0){
 c.fillStyle=c.strokeStyle=color
 const line=(text:string,[y,w,h]:Line,stroke:number,slant=0)=>inscription(c,text,-y,w,h,(stroke+pad*2)/h*100,0,slant)
 // One mark a minute. The hour markers replace every fifth, and the print the ones beside six.
 for(let i=0;i<60;i++){
  if(i%5===0||i>=28&&i<=32)continue
  c.save(); c.rotate(i*pi/30)
  c.fillRect(-.09-pad,-spec.edge+.15-pad,.18+pad*2,.62+pad*2)
  c.restore()
 }
 const [y,w,h]=spec.tissot
 c.save(); c.translate(-w/2,-y-h/2); c.scale(w/5.97,h)
 c.lineWidth=pad*2/h; c.lineJoin='round'
 for(const letter of TISSOT){
  c.fill(letter,'evenodd')
  if(pad)c.stroke(letter)
 }
 c.restore()
 line('1853',spec.year,.13)
 line('PRX',spec.prx,.22,.24)
 line('POWERMATIC 80',spec.movement,.1)
 const [r,sw,sh]=spec.swiss
 for(const sign of [-1,1]){
  c.save(); c.rotate(-sign*2.15/-r)
  line(sign<0?'SWISS':'MADE',[r,sw,sh],.085)
  c.restore()
 }
}

// Raised squares on a flat ground, the same in every size. A groove runs through the centre.
const PITCH=1.215,SQUARE=.76
function eachRaised(limit:number,visit:(x:number,y:number)=>void){
 const reach=Math.ceil(limit/PITCH)
 for(let i=-reach;i<reach;i++)for(let j=-reach;j<reach;j++){
  const x=(i+.5)*PITCH,y=(j+.5)*PITCH
  if(hypot(x,y)<=limit)visit(x,y)
 }
}

/** Fine blotches of pink, green and gold, as in a slice of shell. */
function paintPearl(c:CanvasRenderingContext2D,R:number,strength:number){
 let seed=4211
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const tints=['252,218,230','200,242,228','242,240,216','204,226,255']
 for(let i=0;i<170;i++){
  const x=(rand()*2-1)*R,y=(rand()*2-1)*R,r=1+rand()*3.6,tint=tints[i%4]
  c.save(); c.translate(x,y); c.rotate(-.7+rand()*.5); c.scale(1,.42)
  const g=c.createRadialGradient(0,0,0,0,0,r)
  g.addColorStop(0,`rgba(${tint},${(.16+rand()*.16)*strength})`); g.addColorStop(1,`rgba(${tint},0)`)
  c.fillStyle=g; c.fillRect(-r,-r,r*2,r*2)
  c.restore()
 }
}

function paintCarbon(c:CanvasRenderingContext2D,R:number){
 c.fillStyle='#101115'
 c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)
 let seed=907
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 for(let i=0;i<780;i++){
  const fx=(rand()*2-1)*R*1.05, fy=(rand()*2-1)*R*1.05
  const fw=.9+rand()*3.2, fh=.38+rand()*1.45
  const ang=rand()*pi
  const lum=Math.round(14+rand()*42)
  c.save()
  c.translate(fx,fy); c.rotate(ang)
  c.fillStyle=`rgba(${lum},${lum+1},${lum+4},${.38+rand()*.45})`
  c.beginPath()
  c.moveTo(-fw/2,-fh/2); c.lineTo(fw/2,-fh*.35); c.lineTo(fw*.42,fh/2); c.lineTo(-fw*.45,fh*.4)
  c.closePath(); c.fill()
  c.restore()
 }
 const vig=c.createRadialGradient(0,0,R*.2,0,0,R*1.02)
 vig.addColorStop(0,'rgba(255,255,255,.02)'); vig.addColorStop(1,'rgba(0,0,0,.45)')
 c.fillStyle=vig; c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)
}

function paintSquares(c:CanvasRenderingContext2D,spec:PrxSpec,dial:PrxDial){
 const R=spec.dialRadius,{square,floor,light,shade}=DIALS[dial]
 const css=(color:number[])=>`rgb(${color.map(Math.round)})`
 const blend=([middle,rim]:[Rgb,Rgb])=>{
  const g=c.createRadialGradient(-R*.18,-R*.22,0,0,0,R*1.05)
  g.addColorStop(0,css(middle)); g.addColorStop(1,css(rim))
  return g
 }
 c.fillStyle=blend(floor)
 c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)
 const raised=blend(square),h=SQUARE/2,edge=.06
 eachRaised(spec.rim-.25,(x,y)=>{
  // The step down is lit on the upper left and shaded on the lower right.
  c.fillStyle=light
  c.fillRect(x-h-edge*.6,y-h-edge*.6,SQUARE,SQUARE)
  c.fillStyle=shade
  c.fillRect(x-h+edge,y-h+edge,SQUARE,SQUARE)
  c.fillStyle=raised
  c.fillRect(x-h,y-h,SQUARE,SQUARE)
 })
 // The ground around the print stands as high as the squares.
 printDial(c,spec,css(square[0]),.1)
 // The shell of the 35 mm dial shimmers, and that of the 40 mm dial is almost plain.
 if(dial==='white')paintPearl(c,R,spec.width<38?.9:.4)
}

const dialCache=new Map<string,T.Material>()
function getDialMaterial(spec:PrxSpec,dial:PrxDial){
 const isCarbon=spec.material==='carbon',R=spec.dialRadius
 const key=isCarbon?'carbon':spec.width+dial
 if(dialCache.has(key))return dialCache.get(key)!
 const draw=(paint:(c:CanvasRenderingContext2D)=>void)=>canvasTex(2048,2048,c=>{
  c.translate(1024,1024)
  c.scale(1024/(R*1.03),1024/(R*1.03))
  paint(c)
 })
 const map=draw(c=>{
  if(isCarbon)paintCarbon(c,R)
  else paintSquares(c,spec,dial)
  printDial(c,spec,isCarbon?'#eff1f5':DIALS[dial].print)
 })
 const bumpMap=isCarbon?null:draw(c=>{
  c.fillStyle='#303030'; c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)
  c.fillStyle='#e0e0e0'
  eachRaised(spec.rim-.25,(x,y)=>c.fillRect(x-SQUARE/2,y-SQUARE/2,SQUARE,SQUARE))
  printDial(c,spec,'#e0e0e0',.1)
 })
 const pale=dial!=='blue'
 const mat=sharedStd({
  map,bumpMap,
  bumpScale:isCarbon?0:pale?.5:.3,
  roughness:isCarbon?.80:pale?.42:.50,
  metalness:isCarbon?.06:pale?.12:.24,
  envMapIntensity:isCarbon?.24:pale?.85:.58
 })
 dialCache.set(key,mat)
 return mat
}

const ringCache=new Map<PrxDial,T.Material>()
/** The polished ring between dial and crystal, which mirrors the dial. */
function getRingMaterial(dial:PrxDial){
 if(!ringCache.has(dial))ringCache.set(dial,sharedStd(dial==='blue'
  ?{color:DIALS.blue.ring,roughness:.24,metalness:.72,envMapIntensity:.95}
  :{color:DIALS[dial].ring,roughness:.3,metalness:.4,envMapIntensity:.95}))
 return ringCache.get(dial)!
}

const dateTextures=new Map<boolean,T.MeshStandardMaterial>()
function getDateMaterial(darkDisc:boolean){
 if(dateTextures.has(darkDisc))return dateTextures.get(darkDisc)!
 const tex=canvasTex(352,256,c=>{
  c.fillStyle=darkDisc?'#101216':'#f2f3f5'
  c.fillRect(0,0,352,256)
  const g=c.createLinearGradient(0,0,0,40)
  g.addColorStop(0,'rgba(0,0,0,.34)'); g.addColorStop(1,'rgba(0,0,0,0)')
  c.fillStyle=g; c.fillRect(0,0,352,40)
  c.fillStyle=darkDisc?'#f3f5f8':'#14161a'
  inscription(c,'8',134,142,184,11,176)
 })
 const m=sharedStd({map:tex,roughness:.75,metalness:0,envMapIntensity:.25})
 dateTextures.set(darkDisc,m)
 return m
}

/** The date in a frame whose four polished sides slope down to the disc. */
function buildDate(parent:T.Object3D,darkDisc:boolean){
 const p=groupAt(parent,10.28,0),top=.34,outer:Pair=[1.88,1.52],lip:Pair=[1.77,1.41],inner:Pair=[1.38,1.02]
 put(p,new T.PlaneGeometry(inner[0]*2,inner[1]*2),getDateMaterial(darkDisc),0,0,.05)
 const corner=([x,y]:Pair,z:number,i:number):Point=>[[1,1,-1,-1][i%4]*x,[1,-1,-1,1][i%4]*y,z]
 const ring=(a:Pair,az:number,b:Pair,bz:number)=>[0,1,2,3].map(i=>[corner(a,az,i),corner(a,az,i+1),corner(b,bz,i+1),corner(b,bz,i)])
 facets(p,[...ring(outer,0,outer,top),...ring(outer,top,lip,top),...ring(lip,top,inner,.05)],steelMirror)
}

/** An applied marker from radius r0 to r1: two polished rails, with lume in the outer part of the channel between them. */
function buildMarker(holder:T.Object3D,r0:number,r1:number,width:number,x=0){
 const len=r1-r0,mid=(r0+r1)/2,rail=width*.33,glow=len*.73
 for(const side of [-1,1])box(holder,MAT.steelHand,x+side*(width-rail)/2,mid,.17,rail,len,.34,.035)
 box(holder,steelBrushedV,x,mid,.12,width-rail,len-.04,.22,.01)
 box(holder,MAT.lumeCyan,x,r1-.05-glow/2,.2,width-rail*2,glow,.24,.01)
}

/** The disc of a hand around the pinion, with a chamfered edge that catches the light. */
function buildHub(p:T.Object3D,r:number,h:number){
 put(p,polar([[r,0],[r,h-.05],[r-.09,h],[.01,h]],0,0,96),MAT.steelHand)
}

/** A baton hand with chamfered ends, raised rails and a channel that holds the lume. */
function buildHand(p:T.Object3D,[tip,lume,width]:[number,number,number],hub:number,tail:number){
 const w=width/2,groove=.27,nose=w*.52,chamfer=.48
 const outline=(s:number):Pair[]=>[[s*nose,tip],[s*w,tip-chamfer],[s*w,-tail+chamfer],[s*nose,-tail]]
 slab(p,[...outline(1),...outline(-1).reverse()],steelBrushedV,0,.05,.012)
 for(const s of [-1,1])slab(p,[[s*groove,tip],...outline(s),[s*groove,-tail]],MAT.steelHand,.05,.07,.02)
 box(p,MAT.lumeCyan,0,(lume+tip-.6)/2,.09,.46,tip-.6-lume,.08,.02)
 buildHub(p,hub,.15)
}

function buildDial(parent:T.Object3D,spec:PrxSpec,dial:PrxDial){
 const isCarbon=spec.material==='carbon'
 const {dialRadius:R,rim,edge,markerLen}=spec
 const p=groupAt(parent,0,0,spec.thickness-2.20)

 put(p,new T.CircleGeometry(R*1.03,256),getDialMaterial(spec,dial)).receiveShadow=true

 // Sloped ring up to the crystal, and the dark gasket around it
 put(p,polar([[rim,.01],[rim+.9,2.1]]),isCarbon?blackPvd:getRingMaterial(dial))
 put(p,polar([[rim+.9,2.1],[R*1.025,2.12]]),blackPvd)

 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i===0)for(const s of [-1,1])buildMarker(holder,edge-markerLen,edge,.6,s*.315)
  else buildMarker(holder,i===3?12.5:edge-markerLen,edge,.66)
 }
 buildDate(p,isCarbon)

 // Hands at 10:08, as in Tissot's photos
 buildHand(groupAt(p,0,0,.74,55.9*pi/180),spec.hour,1.25,2.25)
 buildHand(groupAt(p,0,0,1.14,-48.4*pi/180),spec.minute,1.05,2.2)
 const seconds=groupAt(p,0,0,1.54,2.48)
 seconds.name='seconds-hand'
 seconds.userData.baseAngle=seconds.rotation.z
 slab(seconds,[[-.05,spec.seconds],[.05,spec.seconds],[.1,0],[-.1,0]],MAT.steelHand,0,.05,.01)
 slab(seconds,[[-.12,0],[.12,0],[.2,-2.9],[-.2,-2.9]],MAT.steelHand,0,.06,.015)
 buildHub(seconds,.6,.14)

 // Pinion, seen in the hole of the seconds hand
 coin(p,MAT.steelHand,.17,.3,1.42)
 put(p,new T.RingGeometry(.17,.24,48),seamDark,0,0,1.69)

 // Flat sapphire crystal
 put(p,new T.CircleGeometry(R*1.025,256),sapphire,0,0,2.18).renderOrder=1
}

function buildCase(parent:T.Object3D,spec:PrxSpec){
 const isCarbon=spec.material==='carbon'
 const mirror=isCarbon?forgedCarbon:(spec.material==='titanium'?tiMirror:steelMirror)
 const brushed=isCarbon?forgedCarbon:(spec.material==='titanium'?tiBrushedV:steelBrushedV)
 const halfL=spec.caseLength/2
 const chamferW=.72, chamferH=.78
 const rHole=spec.bezelOD*.488

 // Perimeter of one quadrant of the angular tonneau top deck:
 // s in [0, 0.72] traces the angled flank from 3 o'clock to the sharp lug corner;
 // s in [0.72, 1] traces the flat straight horizontal lug edge to 12 o'clock.
 function deckEdge(s:number):Pair{
  const split=.72
  if(s<=split){
   const v=s/split
   const y=halfL*v
   return [tonneauHalfW(spec,y)-chamferW,y]
  }
  const v=(s-split)/(1-split)
  return [(spec.strapStartW/2-chamferW)*(1-v),halfL]
 }

 for(const sy of [-1,1])for(const sx of [-1,1]){
  // Flat vertically brushed angular tonneau top deck with circular dial opening
  put(parent,grid(18,96,(u,v)=>{
   const [bx,by]=deckEdge(v)
   const theta=atan2(by,bx)
   const ix=rHole*cos(theta), iy=rHole*sin(theta)
   const x=T.MathUtils.lerp(ix,bx,u)
   const y=T.MathUtils.lerp(iy,by,u)
   return [sx*x,sy*y,tonneauTopZ(spec,y)]
  }),brushed)

  // 45-degree mirror-polished outer chamfer along the straight-tapered flank
  put(parent,grid(10,72,(u,v)=>{
   const y=halfL*v
   const outer=tonneauHalfW(spec,y)
   const zTop=tonneauTopZ(spec,y)
   return [sx*(outer-chamferW*(1-u)),sy*y,zTop-chamferH*u]
  }),mirror)

  // Vertical brushed mid-case flank
  put(parent,grid(8,72,(u,v)=>{
   const y=halfL*v
   const outer=tonneauHalfW(spec,y)
   const zTop=tonneauTopZ(spec,y)-chamferH
   const zBot=tonneauBottomZ(spec,y)
   return [sx*(outer-.58*pow(u,7)),sy*y,T.MathUtils.lerp(zTop,zBot,u)]
  }),brushed)

  // Underside bevel
  put(parent,grid(8,72,(u,v)=>{
   const y=halfL*v
   const outer=tonneauHalfW(spec,y)
   const zBot=tonneauBottomZ(spec,y)
   return [sx*T.MathUtils.lerp(outer-.58,0,u),sy*y,zBot-.35*u]
  }),isCarbon?blackPvd:mirror)

  // flat lug end cap at y = ±halfL
  put(parent,grid(12,6,(u,v)=>{
   const endW=spec.strapStartW/2
   const x=(endW-.58*pow(v,7))*u
   const zTop=tonneauTopZ(spec,halfL)
   const zBot=tonneauBottomZ(spec,halfL)
   return [sx*x,sy*halfL,T.MathUtils.lerp(zTop,zBot,v)]
  }),isCarbon?blackPvd:mirror)
 }

 // Stepped exhibition caseback resting on the wrist at z = 0
 const cbR=spec.bezelOD*.47
 put(parent,polar([
  [.01,0],[cbR*.86,0],[cbR*.96,.65],[cbR,1.45],[cbR*1.03,2.50],[.01,2.50]
 ]),isCarbon?blackPvd:brushed)

 // Razor-slim circular raised bezel (~1.6 mm radial width, matching official PRX photo)
 const bOut=spec.bezelOD/2
 const bIn=spec.dialRadius*1.02
 const deckZ=spec.thickness-1.42
 const topZ=spec.thickness
 put(parent,polar([
  [bOut+.06,deckZ-.12],
  [bOut,deckZ+.25],
  [bOut-.18,deckZ+.88],
  [bIn+.32,topZ-.10],
  [bIn+.10,topZ],
  [bIn,topZ-.04],
  [bIn,topZ-.38]
 ]),mirror)

 // Fluted cylindrical crown at 3 o'clock with raised 'T'
 const crownMat=isCarbon?blackPvd:(spec.material==='titanium'?tiMirror:steelMirror)
 const crown=groupAt(parent,spec.width/2-.32,0,deckZ*.58)
 crown.rotation.y=pi/2
 put(crown,polar([
  [.01,0],[spec.crownR*.88,0],[spec.crownR*.88,.48],
  [spec.crownR,.72],[spec.crownR,spec.crownH-.35],
  [spec.crownR*.88,spec.crownH-.08]
 ],24,.145),crownMat)
 put(crown,polar([[spec.crownR*.88,spec.crownH-.13],[spec.crownR*.81,spec.crownH],[0,spec.crownH]]),isCarbon?blackPvd:brushed)
 box(crown,crownMat,0,spec.crownR*.26,spec.crownH+.08,spec.crownR*.92,spec.crownR*.20,.14,.03)
 box(crown,crownMat,0,-spec.crownR*.06,spec.crownH+.08,spec.crownR*.22,spec.crownR*.76,.14,.03)
}

// Integrated Clous de Paris / waffle-textured black FKM rubber strap for the 40.5mm Forged Carbon PRX
const carbonStrapTex=canvasTex(512,1024,c=>{
 c.fillStyle='#18191d'
 c.fillRect(0,0,512,1024)
 // Smooth matte outer borders + recessed Clous de Paris waffle grid in the center panel
 const xStart=84, xEnd=428, cols=11, rows=32
 const cw=(xEnd-xStart)/cols, ch=1024/rows
 c.fillStyle='#111215'
 c.fillRect(xStart-4,0,(xEnd-xStart)+8,1024)
 for(let r=0;r<rows;r++)for(let col=0;col<cols;col++){
  const x=xStart+col*cw+2, y=r*ch+2, w=cw-4, h=ch-4
  c.fillStyle='#24262c'
  c.fillRect(x,y,w,h)
  c.fillStyle='#41454d'
  c.fillRect(x,y,w,h*.22)
  c.fillRect(x,y,w*.22,h)
  c.fillStyle='#0d0e11'
  c.fillRect(x,y+h*.78,w,h*.22)
  c.fillRect(x+w*.78,y,w*.22,h)
 }
})
carbonStrapTex.wrapS=carbonStrapTex.wrapT=T.RepeatWrapping
const carbonStrapBump=canvasTex(512,1024,c=>{
 c.fillStyle='#787878'; c.fillRect(0,0,512,1024)
 const xStart=84, xEnd=428, cols=11, rows=32
 const cw=(xEnd-xStart)/cols, ch=1024/rows
 c.fillStyle='#202020'; c.fillRect(xStart-4,0,(xEnd-xStart)+8,1024)
 for(let r=0;r<rows;r++)for(let col=0;col<cols;col++){
  c.fillStyle='#efefef'
  c.fillRect(xStart+col*cw+3,r*ch+3,cw-6,ch-6)
 }
})
carbonStrapBump.wrapS=carbonStrapBump.wrapT=T.RepeatWrapping
const carbonRubberWaffleMat=sharedStd({
 map:carbonStrapTex,
 bumpMap:carbonStrapBump,
 bumpScale:.45,
 roughness:.82,
 metalness:.05,
 envMapIntensity:.30
})

const tissotPlate=()=>buckleMark??=engraving(11,2.4,c=>inscription(c,'TISSOT',0,8.4,1.4,18),0xf2f2f0)
let buckleMark:T.Material|undefined
function buildCarbonRubberStrap(root:T.Group,spec:PrxSpec,a:number,b:number){
 const halfL=spec.caseLength/2,thick=2.7,topZ=tonneauTopZ(spec,halfL)-.2
 buildStrap(root,{
  path:new BandPath(integratedCurve(a,b,halfL-.28,topZ-thick*.5,thick*.5,.18)),
  width:spec.strapStartW,buckleWidth:spec.strapEndW,thick,round:.56,material:rubberMat,
  panel:{material:carbonRubberWaffleMat,inset:.9,repeat:38},
  buckle:{metal:blackPvd,bow:()=>0,bar:3.4,depth:2,square:true,loop:rubberMat,mark:{material:tissotPlate(),w:11,h:2.4}}
 })
 for(const angle of [0,pi]){
  // A rubber tongue locks the strap into the slot of the carbon case.
  const p=groupAt(root,0,0,0,angle)
  box(p,seamDark,0,halfL+.02,topZ-thick*.5,spec.strapStartW-.3,.16,thick*.95,.02)
  box(p,rubberSpineMat,0,halfL-.55,topZ-thick*.5,spec.notchW,1.35,thick*.96,.08)
 }
}

export function prx(a:number,b:number,variant:'35'|'38'|'40'|'carbon',dial:PrxDial='blue'){
 const spec=PRX_SPECS[variant]
 const root=new T.Group()
 buildCase(root,spec)
 buildDial(root,spec,dial)
 fitBand(root,a,b,(band,a,b)=>spec.material==='carbon'?buildCarbonRubberStrap(band,spec,a,b):interlocking(band,a,b,{
  y:spec.caseLength/2+.04,z:tonneauTopZ(spec,spec.caseLength/2)-.1,slope:.16,
  width:spec.strapStartW,claspWidth:spec.strapEndW,pitch:spec.linkPitch,first:spec.firstLinkLen,alloy:spec.material as 'steel'|'titanium'
 },spec.notchW))
 return root
}
