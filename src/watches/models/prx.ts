import * as T from 'three'
import {interlocking} from '../bracelet-styles.ts'
import {forgedCarbon} from '../carbon.ts'
import {engraving} from '../clasp.ts'
import {inscription} from '../dial-print.ts'
import {box,coin,facets,facing,grid,groupAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {BandPath} from '../links.ts'
import {buildStrap} from '../strap.ts'
import {fitBand,integratedCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {sin,cos,PI:pi,pow,abs,min,atan2,hypot}=Math

type PrxMaterialKind='steel'|'titanium'|'carbon'
/** Height, width and cap height of a printed line, in mm from the centre. */
type Line=[y:number,width:number,cap:number]
interface PrxSpec {
 thickness: number
 dialRadius: number
 /** Outline: half the width, slope of the straight flanks and radius of the curve between them. */
 flank: [half:number,slope:number,radius:number]
 /** Distance from the centre to the crease at 12, to the end of the case, and to the floor of the notch. */
 crease: number
 end: number
 floor: number
 notchW: number
 /** Height of the flat top and of the tip where the sloped end stops. */
 deck: number
 tip: number
 /** Radii of the bezel: foot, two creases and opening. */
 bezel: [number,number,number,number]
 strapEndW: number
 linkPitch: number
 firstLinkLen: number
 crownR: number
 crownZ: number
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

// Measured on Tissot's 1680 px straight-on and profile photos of each size, at 21.3 px per mm (38 mm and Carbon: 19.4).
// The squares, date window and hub are the same parts in every size. Markers, hands and print are not.
const PRX_SPECS:Record<'35'|'38'|'40'|'carbon',PrxSpec>={
 '35':{
  thickness:10.93, dialRadius:14.77, flank:[17.5,.333,16.5], crease:17.05, end:19.58, floor:17.55, notchW:11,
  deck:7.25, tip:4.85, bezel:[16.55,15.85,15.35,15.02],
  strapEndW:16, linkPitch:3.15, firstLinkLen:3.1, crownR:2.3, crownZ:4.6, material:'steel',
  rim:13.45, edge:13.2, markerLen:3.6, hour:[7.95,3.95,1.45], minute:[12.1,4.1,1.3], seconds:12.85,
  tissot:[6.55,7,1.22], year:[5.05,2.9,.9], prx:[-5.4,3.7,1.02], movement:[-6.8,9.2,.64], swiss:[-12.9,2.4,.5]
 },
 '38':{
  thickness:10.98, dialRadius:15.60, flank:[19,.362,19.5], crease:18.6, end:21.2, floor:19.06, notchW:11.1,
  deck:7.3, tip:4.6, bezel:[17.82,17.05,16.45,15.9],
  strapEndW:17, linkPitch:3.4, firstLinkLen:3.4, crownR:2.45, crownZ:4.75, material:'titanium',
  rim:14.65, edge:14.25, markerLen:3.8, hour:[9.2,4.6,1.5], minute:[13.75,4.7,1.38], seconds:14.2,
  tissot:[7.05,6.15,1.08], year:[5.75,2.5,.84], prx:[-5.7,3.75,1.06], movement:[-7.1,9,.63], swiss:[-13.85,2.9,.54]
 },
 '40':{
  thickness:10.93, dialRadius:16.56, flank:[20,.332,16], crease:19.4, end:21.7, floor:19.9, notchW:12,
  deck:7.25, tip:4.85, bezel:[18.8,18.05,17.43,16.8],
  strapEndW:18, linkPitch:3.55, firstLinkLen:3.55, crownR:2.5, crownZ:4.6, material:'steel',
  rim:15.65, edge:15.2, markerLen:4.15, hour:[9.55,4.9,1.55], minute:[14.1,4.9,1.45], seconds:14.85,
  tissot:[7.6,7.05,1.18], year:[6.05,2.9,.9], prx:[-6.25,3.7,1], movement:[-7.68,8.8,.6], swiss:[-14.95,2.75,.52]
 },
 'carbon':{
  thickness:11.23, dialRadius:16.55, flank:[20.25,.352,19.1], crease:19.55, end:22.4, floor:20.1, notchW:11.7,
  deck:7.8, tip:5.3, bezel:[19.3,18.58,17.67,16.8],
  strapEndW:20, linkPitch:3.6, firstLinkLen:2.2, crownR:2.5, crownZ:5.05, material:'carbon',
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
const seamDark=MAT.darkVoid

/** Half the width of the case. A wide curve at 3 and 9 runs into straight flanks. */
function halfWidth({flank:[half,slope,radius]}:PrxSpec,y:number){
 const secant=hypot(1,slope),turn=radius*slope/secant
 return abs(y)<turn?half-radius+Math.sqrt(radius*radius-y*y):half+radius*(secant-1)-slope*abs(y)
}
const endSlope=(spec:PrxSpec)=>(spec.deck-spec.tip)/(spec.end-spec.crease)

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
function printDial(c:CanvasRenderingContext2D,spec:PrxSpec,color:string,pad=0,name=color){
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
 c.fillStyle=c.strokeStyle=name
 c.save(); c.translate(-w/2,-y-h/2); c.scale(w/5.97,h)
 c.lineWidth=pad*2/h; c.lineJoin='round'
 for(const letter of TISSOT){
  c.fill(letter,'evenodd')
  if(pad)c.stroke(letter)
 }
 c.restore()
 line('1853',spec.year,.14)
 line('PRX',spec.prx,.26,.24)
 c.fillStyle=c.strokeStyle=color
 line('POWERMATIC 80',spec.movement,.12)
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

/** Chopped tape of carbon: flat chips that lie every way in black resin, each with its own fibres. */
function paintCarbon(c:CanvasRenderingContext2D,R:number){
 c.fillStyle='#17171a'
 c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)
 let seed=907
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const spot=()=>(rand()*2-1)*R*1.05
 // Loose fibres show between the chips.
 c.lineWidth=.03
 for(let i=0;i<5200;i++){
  const x=spot(),y=spot(),turn=rand()*tau,length=.3+rand()*.9,tone=Math.round(30+rand()*60)
  c.strokeStyle=`rgba(${tone},${tone},${tone+2},.55)`
  c.beginPath(); c.moveTo(x,y); c.lineTo(x+length*cos(turn),y+length*sin(turn)); c.stroke()
 }
 for(let i=0;i<900;i++){
  const w=1.3+rand()*rand()*4.4,h=.5+rand()*1.15,tone=Math.round(34+rand()*rand()*62)
  c.save(); c.translate(spot(),spot()); c.rotate((rand()+rand()-1)*1.9)
  c.beginPath()
  for(let k=0;k<7;k++){
   const a=k/7*tau,r=.72+rand()*.5
   const x=Math.sign(cos(a))*pow(abs(cos(a)),.55)*w/2*r,y=Math.sign(sin(a))*pow(abs(sin(a)),.55)*h/2*r
   if(k)c.lineTo(x,y); else c.moveTo(x,y)
  }
  c.closePath()
  c.fillStyle=`rgba(${tone},${tone},${tone+2},.93)`; c.fill()
  c.lineWidth=.05; c.strokeStyle='rgba(8,8,9,.75)'; c.stroke()
  c.clip(); c.lineWidth=.022
  for(let y=-h/2;y<h/2;y+=.075){
   c.strokeStyle=rand()<.5?'rgba(0,0,0,.32)':'rgba(200,202,206,.12)'
   c.beginPath(); c.moveTo(-w,y-.06+rand()*.12); c.lineTo(w,y-.06+rand()*.12); c.stroke()
  }
  c.restore()
 }
 const shade=c.createRadialGradient(0,0,R*.82,0,0,R)
 shade.addColorStop(0,'rgba(0,0,0,0)'); shade.addColorStop(1,'rgba(0,0,0,.6)')
 c.fillStyle=shade; c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)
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
 if(dial==='white')paintPearl(c,R,spec.flank[0]<19?.9:.4)
}

const dialCache=new Map<string,T.Material>()
function getDialMaterial(spec:PrxSpec,dial:PrxDial){
 const isCarbon=spec.material==='carbon',R=spec.dialRadius
 const key=isCarbon?'carbon':spec.flank[0]+dial
 if(dialCache.has(key))return dialCache.get(key)!
 const draw=(paint:(c:CanvasRenderingContext2D)=>void)=>canvasTex(2048,2048,c=>{
  c.translate(1024,1024)
  c.scale(1024/(R*1.03),1024/(R*1.03))
  paint(c)
 })
 const map=draw(c=>{
  if(isCarbon)paintCarbon(c,R)
  else paintSquares(c,spec,dial)
  printDial(c,spec,isCarbon?'#eff1f5':DIALS[dial].print,0,isCarbon?'#a4a6a9':undefined)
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
  roughness:isCarbon?.6:pale?.42:.50,
  metalness:isCarbon?.06:pale?.12:.24,
  envMapIntensity:isCarbon?.5:pale?.85:.58
 })
 dialCache.set(key,mat)
 return mat
}

const ringCache=new Map<string,T.Material>()
/** The polished ring between dial and crystal mirrors the dial and its minute marks. */
function getRingMaterial(dial:PrxDial|'carbon'){
 const known=ringCache.get(dial)
 if(known)return known
 const dark=dial==='blue'||dial==='carbon'
 const map=canvasTex(3600,8,c=>{
  c.fillStyle=dark?'#8a8d92':'#e6e6e6'; c.fillRect(0,0,3600,8)
  c.fillStyle='#ffffff'
  for(let i=0;i<60;i++){const w=i%5?7:i?26:52;for(const x of [i*60,i?NaN:3600])c.fillRect(x-w/2,0,w,8)}
 })
 const color=dial==='carbon'?0x3a3b3e:DIALS[dial].ring
 const ring=sharedStd(dark?{color,map,roughness:.24,metalness:.72,envMapIntensity:.95}:{color,map,roughness:.3,metalness:.4,envMapIntensity:.95})
 ringCache.set(dial,ring)
 return ring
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
 put(p,polar([[rim,.01],[rim+.9,1.9]]),getRingMaterial(isCarbon?'carbon':dial))
 put(p,polar([[rim+.9,1.9],[spec.bezel[3]+.05,1.92]]),blackPvd)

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

 // Flat sapphire with a chamfer, just proud of the bezel
 const glass=spec.bezel[3]-.06
 put(p,polar([[glass,1.7],[glass,2.06],[glass-.14,2.2],[0,2.2]]),sapphire).renderOrder=1
}

function buildCase(parent:T.Object3D,spec:PrxSpec){
 const isCarbon=spec.material==='carbon',titanium=spec.material==='titanium'
 const mirror=isCarbon?forgedCarbon:titanium?tiMirror:steelMirror
 const brushed=isCarbon?forgedCarbon:titanium?tiBrushedV:steelBrushedV
 const {thickness,deck,tip,crease,end,floor,bezel:[foot,flank,lip,opening]}=spec
 const {lerp}=T.MathUtils,notch=spec.notchW/2,chamfer=.6,drop=.36,back=1.95
 const fall=endSlope(spec),outside=crease+drop/fall,heel=end-1
 const across=(y:number)=>halfWidth(spec,y)
 // Heights of the sloped end, of the underside and of the lower edge, which climbs to the tip.
 const slope=(y:number)=>deck-(y-crease)*fall
 const under=(y:number)=>2.6-pow(y/heel,3)
 const lower=(y:number)=>y<heel?under(y):lerp(under(heel),tip,y-heel)
 const edge=(y:number)=>across(y)-chamfer/drop*Math.max(0,min(deck,slope(y))-(deck-drop))

 // One quarter of the case, mirrored four ways. The rows stand at the given heights along the case.
 const sheet=(nx:number,rows:number[],[dx,dy,dz]:Point,material:T.Material,point:(u:number,y:number,v:number)=>Point)=>{
  for(const sx of [-1,1])for(const sy of [-1,1])put(parent,facing(grid(nx,rows.length-1,(u,v)=>{
   const [x,y,z]=point(u,rows[Math.round(v*(rows.length-1))],v)
   return [sx*x,sy*y,z]
  }),[sx*dx,sy*dy,dz]),material)
 }
 const steps=(from:number,to:number,count:number)=>Array.from({length:count+1},(_,i)=>lerp(from,to,i/count))
 const along=steps(0,crease,40),ends=[crease,min(outside,floor),floor],arms=[floor,Math.max(outside,floor)+.001,end]

 // The flat top runs from the bezel to the flanks and, past the corner, to the crease.
 const hole=foot-.4,split=.8
 sheet(6,steps(0,1,120),[0,0,1],brushed,(u,_,v)=>{
  const s=min(1,v/split),y=crease*s,x=(across(y)-chamfer)*(1-Math.max(0,(v-split)/(1-split)))
  const turn=atan2(y,x)
  return [lerp(hole*cos(turn),x,u),lerp(hole*sin(turn),y,u),deck]
 })
 sheet(1,[...along,outside],[1,0,1],mirror,(u,y)=>[lerp(edge(y),across(y),u),y,lerp(min(deck,slope(y)),deck-drop,u)])
 sheet(1,[...along,outside,...steps(outside,heel,4).slice(1),end],[1,0,0],brushed,(u,y)=>[across(y),y,lerp(min(deck-drop,slope(y)),lower(y),u)])
 sheet(1,ends,[0,1,1],brushed,(u,y)=>[u*edge(y),y,slope(y)])
 sheet(1,arms,[0,1,1],brushed,(u,y)=>[lerp(notch,edge(y),u),y,slope(y)])
 sheet(1,[end,heel],[0,1,-.3],brushed,(u,y)=>[lerp(notch,across(y),u),y,lower(y)])
 sheet(1,[floor,heel,end],[-1,0,0],brushed,(u,y)=>[notch,y,lerp(slope(y),lower(y),u)])
 sheet(1,[0,1],[0,1,0],brushed,(u,v)=>[u*notch,floor,lerp(slope(floor),lower(floor),v)])
 sheet(1,steps(0,floor,20),[0,0,-1],brushed,(u,y)=>[u*across(y),y,lower(y)])
 sheet(1,steps(floor,heel,2),[0,0,-1],brushed,(u,y)=>[lerp(notch,across(y),u),y,lower(y)])

 // A tall bezel: steep flank, chamfer and narrow flat top. The sapphire stands above it.
 const top=thickness-.36
 for(const [a,b] of [[[foot,deck-.1],[foot,deck+.28]],[[foot,deck+.28],[flank,top-.42]],[[flank,top-.42],[lip,top-.1]],[[lip,top-.1],[opening+.04,top]],[[opening+.04,top],[opening,top-.05]],[[opening,top-.05],[opening,top-1]]] as Pair[][])
  put(parent,polar([a,b]),mirror)
 put(parent,polar([[foot+.02,deck+.005],[foot+.14,deck+.005]]),seamDark)

 // Screwed back with a window on the rotor.
 const seat=foot-1.3,pane=seat*.66,g=groupAt(parent)
 g.rotation.y=pi
 put(g,polar([[seat-.5,-3],[seat-.5,-back],[seat,-back],[seat,-.5],[seat-.55,0],[pane+.5,0],[pane,-.3]]),isCarbon?blackPvd:steelMirror)
 put(g,new T.CircleGeometry(pane,96),movement(),0,0,-.3)

 // Fluted crown with a domed cap and a raised T.
 const {crownR:r}=spec,crownMat=isCarbon?blackPvd:titanium?tiMirror:steelMirror,length=2.3
 const crown=groupAt(parent,across(0)-.05,0,spec.crownZ)
 crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[r*.84,0],[r,.4],[r,length-.35],[r*.86,length]],20,.2),crownMat)
 put(crown,polar([[r*.9,length-.12],[r*.86,length],[r*.6,length+.34],[r*.3,length+.5],[0,length+.55]]),isCarbon?blackPvd:titanium?tiBrushedV:steelBrushedV)
 box(crown,crownMat,0,r*.3,length+.5,r*.9,r*.2,.3,.03)
 box(crown,crownMat,0,-r*.12,length+.5,r*.2,r*.72,.3,.03)
}
let powermatic:T.Material|undefined
/** Powermatic 80: grey bridges, a gilt balance and a rotor with waves around the wordmark. */
const movement=()=>powermatic??=sharedStd({map:canvasTex(1024,1024,c=>{
 c.translate(512,512); c.scale(512,512)
 const disc=(x:number,y:number,r:number,fill:string)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill()}
 disc(0,0,1.01,'#a3a5a7')
 disc(0,-.12,.8,'#b7b9ba'); disc(-.62,-.1,.2,'#8e9092'); disc(.55,-.22,.22,'#c39a45'); disc(.55,-.22,.15,'#a9abac')
 c.lineWidth=.035; c.strokeStyle='#d3a23f'
 c.beginPath(); c.arc(0,-.52,.36,0,tau); c.stroke()
 c.beginPath(); c.moveTo(-.36,-.52); c.lineTo(.36,-.52); c.stroke()
 disc(0,-.52,.13,'#cfd0d1'); disc(0,-.52,.05,'#a51640')
 for(const [x,y] of [[-.6,-.5],[-.38,-.28],[.62,-.48],[.72,-.05],[-.84,-.28],[.36,-.75]]){
  disc(x,y,.055,'#d8d9da'); c.fillStyle='#55575a'; c.save(); c.translate(x,y); c.rotate(x*4); c.fillRect(-.05,-.008,.1,.016); c.restore()
 }
 // The rotor covers the lower half.
 c.save(); c.beginPath(); c.arc(0,0,.98,0,pi); c.closePath(); c.clip()
 disc(0,0,1,'#77797b'); disc(0,0,.8,'#c2c4c5')
 c.lineWidth=.007; c.strokeStyle='rgba(70,72,74,.7)'
 for(let k=0;k<70;k++){
  const t=k/69*pi
  c.beginPath()
  for(let i=0;i<=30;i++){const r=.2+.6*i/30,a=t+.05*sin(i*.55+k*.35);c.lineTo(r*cos(a),r*sin(a))}
  c.stroke()
 }
 c.fillStyle='#c9cbcc'; c.fillRect(-.33,.33,.66,.17)
 inscription(c,'TISSOT',.415,.54,.1,16); inscription(c,'1853',.58,.22,.075,12)
 c.restore()
 disc(0,0,.2,'#cfd1d2'); disc(0,0,.13,'#d08b52'); disc(0,0,.08,'#dfe0e1')
}),roughness:.34,metalness:.45,envMapIntensity:.8})

// Rubber with sunken squares, each holding a small stud. One tile is eleven squares wide and sixteen long.
const wafflePitch=1.35
const waffle=(relief:boolean)=>{
 const texture=canvasTex(704,1024,c=>{
  c.fillStyle=relief?'#c4c4c4':'#26272a'; c.fillRect(0,0,704,1024)
  for(let y=0;y<1024;y+=64)for(let x=0;x<704;x+=64){
   for(let i=0;i<5;i++){
    const inset=8+i*2,v=relief?170-i*32:26-i*5
    c.fillStyle=`rgb(${v},${v},${v+(relief?0:2)})`; c.fillRect(x+inset,y+inset,64-2*inset,64-2*inset)
   }
   for(let i=0;i<6;i++){
    const inset=19+i*1.6,v=relief?70+i*26:9+i*5
    c.fillStyle=`rgb(${v},${v},${v+(relief?0:2)})`; c.fillRect(x+inset,y+inset,64-2*inset,64-2*inset)
   }
  }
 })
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 if(relief)texture.colorSpace=T.NoColorSpace
 return texture
}
const waffleMat=sharedStd({map:waffle(false),bumpMap:waffle(true),bumpScale:3.2,roughness:.62,metalness:.05,envMapIntensity:.42})

const tissotPlate=()=>buckleMark??=engraving(11,2.4,c=>inscription(c,'TISSOT',0,8.4,1.4,18),0xf2f2f0)
let buckleMark:T.Material|undefined
function buildCarbonRubberStrap(root:T.Group,spec:PrxSpec,a:number,b:number){
 const thick=2.6,fall=endSlope(spec),length=hypot(1,fall),{end,tip}=spec
 // The middle of the strap leaves the end of the case square to its slope.
 const middle=(y:number,z:number,deep:number):Pair=>[y-fall/length*deep,z-deep/length]
 const [y,z]=middle(end,tip,thick/2)
 buildStrap(root,{
  path:new BandPath(integratedCurve(a,b,y,z,thick*.5,min(.72,fall-.1))),
  width:halfWidth(spec,end)*2,buckleWidth:spec.strapEndW,taper:20,thick,round:.4,material:rubberMat,
  panel:{material:waffleMat,inset:2.9,start:2.2,repeat:16*wafflePitch},
  buckle:{metal:blackPvd,bow:()=>0,bar:3.4,depth:2,square:true,loop:rubberMat,mark:{material:tissotPlate(),w:11,h:2.4}}
 })
 for(const angle of [0,pi]){
  // A rubber tongue fills the notch of the case, flush with its slope.
  const from=spec.floor+.06,to=end+.7,p=groupAt(root,0,0,0,angle),[my,mz]=middle((from+to)/2,spec.deck-((from+to)/2-spec.crease)*fall,1.25)
  const tongue=groupAt(p,0,my,mz)
  tongue.rotation.x=-Math.atan(fall)
  box(tongue,rubberMat,0,0,0,spec.notchW-.12,(to-from)*length,2.44,.1)
 }
}

export function prx(a:number,b:number,variant:'35'|'38'|'40'|'carbon',dial:PrxDial='blue'){
 const spec=PRX_SPECS[variant]
 const root=new T.Group()
 buildCase(root,spec)
 buildDial(root,spec,dial)
 const {end,tip}=spec
 fitBand(root,a,b,(band,a,b)=>spec.material==='carbon'?buildCarbonRubberStrap(band,spec,a,b):interlocking(band,a,b,{
  y:end+.02,z:tip,slope:endSlope(spec),width:halfWidth(spec,end)*2,claspWidth:spec.strapEndW,
  pitch:spec.linkPitch,first:spec.firstLinkLen,alloy:spec.material as 'steel'|'titanium'
 },spec.notchW,end-spec.floor))
 return root
}

export const models:Models={
 'tissot-prx-35-ice-blue':(a,b)=>prx(a,b,'35','iceBlue'),
 'tissot-prx-38':(a,b)=>prx(a,b,'38'),
 'tissot-prx-40-white':(a,b)=>prx(a,b,'40','white'),
 'tissot-prx-carbon':(a,b)=>prx(a,b,'carbon')
}
