import * as T from 'three'
import {calendarTex,figures} from '../calendar.ts'
import {jubilee,oyster,president} from '../bracelet-styles.ts'
import {crownclasp,oysterclasp} from '../clasp.ts'
import {buildLugs,traced} from '../case.ts'
import {calendar,dayDateMarker,ridged} from '../day-date.ts'
import type {DayWindow} from '../day-date.ts'
import {inscription} from '../dial-print.ts'
import {box,chamfered,coin,flutes,grid,groupAt,handAt,polar,put,shapeWithHoles} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {Links,caseFrame} from '../links.ts'
import type {BandPath} from '../links.ts'
import {gem} from '../gem.ts'
import {MAT,canvasTex,once,sharedStd} from '../materials.ts'
import {ALLOYS,metal} from '../metal.ts'
import type {Alloy} from '../metal.ts'
import {LENS,ROLEX,appliedCoronet,coronet,cyclops,dateLens,gasket,rolexRehaut,wordmarkAt} from '../brands/rolex.ts'
import {DATE,DAY_DATE_36,DAY_DATE_40} from '../print/day-date-print.ts'
import {DATEJUST_31,ROMANS} from '../print/datejust-31-print.ts'
import {DATEJUST_28} from '../print/datejust-28-print.ts'
import {sunray} from '../sunray.ts'
import {fitBand} from '../wrist.ts'
import type {Models} from '../index.ts'

const {PI:pi,pow,min}=Math

/** A printed line: text, middle, width and height of the letters including their stroke, and weight. */
type Line=[string,number,number,number,number]
/** A hand that narrows toward its tip: angle, tail, widths at both ends, and its strip of lume. */
interface Hand {angle:number;tail:number;width:Pair;lume?:[number,number,number]}
type Dial = {
 /** Radii of the visible dial and of the top of the engraved ring around it. */
 radius:number
 ring:number
 crystal:number
 /** Top of the applied coronet and its height. */
 crown:Pair
 /** Outer and inner end of the minute marks. */
 track:Pair
 /** Shows the minutes in fives. */
 numbered?:true
 /** Marks only the hours that have no baton in front of them. */
 sparse?:true
 /** SWISS MADE: radius, middle of each word and the marks beside it, as angles. */
 swiss:[number,number,number]
 marker:null|{radius:number;length:number;width:number}
 hands:{hour:number;minute:number;seconds:number;tail:number;hub?:number;shape?:{hour:Hand;minute:Hand;angle:number}}
 lens:number
 lensScale?:number
 finish?:'pink'|'aubergine'
 day?:DayWindow
} & ({print:string} | {rolex:[number,number,number];lines:Line[]})
interface Case {
 lugToLug:number
 thickness:number
 /** Half of the width seen from above, against the distance from the middle. */
 sides:Pair[]
 bezel:number
 /** Radii of the valleys and ridges at both ends of the flutes, and of the lip around the crystal. */
 flutes:{count:number;outer:Pair;inner:Pair;lip:number}
 lugW:number
 claspW:number
 /** Distance of the first joint of a Jubilee from the end of the lugs, and its height. */
 joint?:Pair
 /** Screwed back: radii of the brushed disc, of its teeth and of the ring around them. */
 back?:[number,number,number]
 /** The Day-Date is solid gold and shows the weekday. */
 gold?:Alloy
}
interface DatejustSpec extends Case {dial:Dial}

// Lady-Datejust 28 (279160), Datejust 31 (278274), 36 (126234, 126200) and 41 (126334, 126300), Day-Date 36 (128238) and 40 (228235).
// Measured in millimetres on the maker's straight-on pictures of the watches and their dials.
const SIDES_36:Pair[]=[[0,18],[2,17.9],[4,17.62],[6,17.17],[8,16.61],[10,15.93],[12,15.2],[14,14.45],[16,13.71],[18,12.98],[20,12.27]]
const DATEJUST:Record<'28'|'31'|'36'|'41',DatejustSpec>={
 '28':{
  lugToLug:32.8,thickness:10.5,bezel:13.55,lugW:14,claspW:11.3,joint:[1.75,3.55],back:[9.15,11.9,12.6],
  sides:[[0,14],[2,13.89],[3,13.72],[4,13.53],[5,13.21],[6,12.79],[7,12.42],[8,11.98],[10,11.08],[12,10.24],[14,9.38],[16,8.62],[16.4,8.48]],
  flutes:{count:0,outer:[0,0],inner:[0,0],lip:11.38},
  dial:{
   radius:10.07,ring:10.7,crystal:11.3,crown:[9.24,2.8],print:DATEJUST_28,sparse:true,finish:'pink',
   track:[9.73,9.23],swiss:[0,0,0],marker:{radius:8.14,length:2.72,width:1},
   hands:{hour:5.65,minute:8.82,seconds:9.37,tail:2.72,hub:.82,shape:{
    angle:174,
    hour:{angle:55.7,tail:2.39,width:[.9,.65],lume:[2.25,4.66,.36]},
    minute:{angle:-63,tail:2.3,width:[.85,.55],lume:[2.4,7.8,.3]}
   }},
   lens:7.45,lensScale:.815
  }
 },
 '31':{
  lugToLug:36,thickness:11,bezel:15,lugW:16,claspW:13,joint:[1.85,3.65],back:[10.1,13.1,13.9],
  sides:[[0,15.5],[2,15.35],[4,14.94],[6,14.33],[8,13.58],[10,12.69],[12,11.83],[14,11.05],[16,10.38],[18,9.73]],
  flutes:{count:68,outer:[14.84,14.72],inner:[13.04,13.24],lip:12.84},
  dial:{
   radius:11.38,ring:12.04,crystal:12.73,crown:[10.85,3.28],print:DATEJUST_31,finish:'aubergine',
   track:[0,0],swiss:[0,0,0],marker:null,
   hands:{hour:6.76,minute:9.96,seconds:10.65,tail:2.85,hub:.89,shape:{
    angle:174,
    hour:{angle:55.1,tail:2.52,width:[.99,.74]},
    minute:{angle:-63,tail:2.48,width:[.9,.62]}
   }},
   lens:8.94,lensScale:.803
  }
 },
 '36':{
  lugToLug:43,thickness:11.7,sides:SIDES_36,bezel:17.72,lugW:20,claspW:15.5,
  flutes:{count:76,outer:[17.57,17.45],inner:[15.62,15.84],lip:15.45},
  dial:{
   radius:13.8,ring:14.46,crystal:15.35,crown:[12.32,3.44],rolex:[-6.59,5.22,.79],
   lines:[['OYSTER PERPETUAL',-5.59,11,.74,16],['DATEJUST',-4.62,7.16,.76,16],
    ['SUPERLATIVE CHRONOMETER',5.78,8.71,.59,17],['OFFICIALLY CERTIFIED',6.55,6.72,.57,17]],
   track:[13.55,12.78],swiss:[12.94,.115,.212],marker:{radius:10.63,length:3.62,width:1.17},
   hands:{hour:7.91,minute:12.28,seconds:12.66,tail:4.25},lens:9.29
  }
 },
 '41':{
  lugToLug:47.5,thickness:11.7,bezel:19.6,lugW:21,claspW:16,
  sides:[[0,19.75],[2,19.65],[4,19.35],[6,18.89],[8,18.32],[10,17.65],[12,16.94],[14,16.18],[16,15.43],[18,14.67],[20,13.9],[22,13.12]],
  flutes:{count:74,outer:[19.32,19.15],inner:[16.75,17.02],lip:16.48},
  dial:{
   radius:14.8,ring:15.4,crystal:16.4,crown:[12.99,3.71],rolex:[-6.56,5.54,.84],
   lines:[['OYSTER PERPETUAL',-5.49,10.08,.7,17],['DATEJUST',-4.53,6.57,.7,17],
    ['SUPERLATIVE CHRONOMETER',5.78,8.62,.58,18],['OFFICIALLY CERTIFIED',6.54,6.67,.58,18]],
   track:[14.4,13.7],numbered:true,swiss:[13.98,.118,.21],marker:{radius:11.51,length:3.86,width:1.29},
   hands:{hour:8.27,minute:13.05,seconds:13.6,tail:4.3},lens:10.09
  }
 }
}
const DAY_DATE:Record<'36'|'40',DatejustSpec>={
 '36':{
  lugToLug:43.4,thickness:12.1,bezel:17.75,lugW:20,claspW:16,gold:'dayDateYellow',
  sides:[[0,18],[2,17.9],[4,17.68],[6,17.16],[8,16.58],[10,15.88],[12,15.15],[14,14.37],[16,13.63],[18,12.87],[20,12.15],[21.7,11.62]],
  flutes:{count:76,outer:[17.57,17.45],inner:[15.6,15.82],lip:15.45},
  dial:{
   radius:13.98,ring:14.6,crystal:15.35,crown:[9.95,3.47],print:DAY_DATE_36,
   track:[13.71,13.08],swiss:[13.29,.114,.203],marker:{radius:0,length:0,width:0},
   hands:{hour:7.91,minute:12.15,seconds:12.7,tail:4.25},lens:9.2,
   day:{inner:10.37,outer:12.62,text:11.45,width:8.35}
  }
 },
 '40':{
  lugToLug:47.4,thickness:12,bezel:19.75,lugW:21,claspW:16,gold:'dayDateEverose',
  sides:[[0,19.91],[2,19.8],[4,19.52],[6,19.08],[8,18.51],[10,17.85],[12,17.14],[14,16.42],[16,15.69],[18,14.97],[20,14.23],[22,13.48]],
  flutes:{count:76,outer:[19.5,19.3],inner:[17.1,17.33],lip:16.85},
  dial:{
   radius:15.18,ring:15.95,crystal:16.72,crown:[10.24,3.44],print:DAY_DATE_40,
   track:[14.9,14.38],swiss:[14.41,.114,.2],marker:{radius:0,length:0,width:0},
   hands:{hour:8.3,minute:13.6,seconds:13.95,tail:4.3},lens:10.1,
   day:{inner:11.38,outer:13.7,text:12.5,width:9.08}
  }
 }
}

function printDial(c:CanvasRenderingContext2D,{dial,gold}:DatejustSpec){
 const {track:[far,near],swiss:[base,word,mark]}=dial
 // Heights and widths were measured over the strokes.
 const line=([text,y,w,h,weight]:Line)=>{
  const stroke=h*weight/(100+weight)
  inscription(c,text,y,w-stroke,h-stroke,weight)
 }
 if(!dial.marker&&'print' in dial)return c.fill(new Path2D(dial.print),'evenodd')
 if(gold){
  c.lineWidth=.065
  for(const r of [far,near]){
   c.beginPath();c.arc(0,0,r,pi/2+mark,pi*2.5-mark);c.stroke()
  }
 }
 for(let i=0;i<60;i++){
  if(i>=28&&i<=32||dial.sparse&&i%5===0&&i%15)continue
  const hour=i%5===0&&!dial.sparse
  c.save();c.rotate(i*pi/30)
  if(gold){
   const w=gold==='dayDateYellow'&&hour?.15:.065
   c.fillRect(-w/2,-far,w,far-near)
  }else if(hour&&dial.numbered)line([String(i||60),-(far+near)/2,i===5?.88:1.94,.81,16])
  else if(hour)c.fillRect(-.16,-far,.32,.85)
  else{const w=dial.sparse?.085:.136;c.fillRect(-w/2,-far,w,far-near)}
  c.restore()
 }
 if('print' in dial)c.fill(new Path2D(dial.print),'evenodd')
 else{
  wordmarkAt(c,...dial.rolex)
  dial.lines.forEach(line)
  coronet(c,0,base+.07,.29)
 }
 if(!dial.sparse)for(const side of [-1,1]){
  c.save()
  if(!('print' in dial)){
   c.rotate(-side*word)
   line([side<0?'SWISS':'MADE',base,1.93,.42,17])
   c.rotate(side*word)
  }
  c.rotate(-side*mark)
  const w=gold==='dayDateEverose'?.065:.12
  c.fillRect(-w/2,near-w*(gold?.5:0),w,far-near+w*(gold?1:0))
  c.restore()
 }
}

const dialCache=new Map<Finish,T.Material>()
function dialMaterial(spec:DatejustSpec,finish:Finish){
 const cached=dialCache.get(finish)
 if(cached)return cached
 const size=3072
 const print=canvasTex(size,size,c=>{
  c.translate(size/2,size/2);c.scale(size/2/spec.dial.radius,size/2/spec.dial.radius)
  c.fillStyle=c.strokeStyle='#fff'
  printDial(c,spec)
 })
 const m=sunray(print,finish)
 dialCache.set(finish,m)
 return m
}

const dayDate28=once(()=>calendarTex(768,512,{date:28},(c,roll)=>{
 c.translate(384,256);c.scale(384/2.49,256/1.54)
 // The magnified print sits slightly below the centre of the aperture.
 c.translate(0,.23)
 roll('date',LENS,(value,posed)=>posed?c.fill(new Path2D(DATE),'evenodd'):figures(c,value,{...ROLEX,x:0,y:-.02,height:2.2,pen:.3,two:4.2}))
}))
type Finish=ReturnType<typeof finish>
/** Sunray dial: colours across and along the light as sRGB, then the print and the bevel of the date window. */
function finish(shade:number,highlight:number,ink:number,bevel:number,dayDate=false,...window:Pair[]){
 let lens:T.ShaderMaterial|undefined,lip:T.Material|undefined
 return {
  shade:new T.Color(shade),highlight:new T.Color(highlight),lettering:new T.Color(ink),
  get lens(){return lens??=dateLens(bevel,dayDate?dayDate28():undefined,...window)},
  /** Sides of the day window. */
  get lip(){return lip??=sharedStd({color:bevel,metalness:.35,roughness:.35,side:T.DoubleSide})}
 }
}
const dials={
 pink:finish(0xc99da4,0xffdfe3,0x100c0d,0xb27c85,false,[2.1,1.57],[1.65,1.125]),
 aubergine:finish(0x31253e,0x9981b9,0xffffff,0x51416d,false,[2.28,1.78],[1.98,1.44]),
 mint:finish(0x184434,0x78a08e,0xffffff,0x2b5f4b),
 blue:finish(0x062a4c,0x4d7db0,0xf6f9ff,0x1d4a7a),
 silver:finish(0xaeaba7,0xf1eeea,0x100e0d,0xc4c1bd),
 black:finish(0x050506,0x4a4a4c,0xffffff,0x1e1e20),
 champagne:finish(0xd2ad72,0xffe8bc,0x110d08,0xd6b67c,true),
 olive:finish(0x25391e,0x819d6e,0xf2cdb8,0x47683c,true)
}

/** Slope that eases from steep at the rim to nearly flat at the top. */
function dome(outer:number,inner:number,low:number,high:number){
 const n=24,steep=1.2,flat=.16,points:Pair[]=[[outer,0]]
 for(let i=1;i<=n;i++){
  const [r,z]=points[i-1],run=(outer-inner)/n
  points.push([r-run,z+run*Math.tan(steep+(flat-steep)*(i-.5)/n)])
 }
 const rise=points[n][1]
 return points.map(([r,z]):Pair=>[r,low+(high-low)*z/rise])
}
function smoothBezel(parent:T.Group,spec:DatejustSpec){
 const r=spec.bezel,z=spec.thickness-2.92,{lip}=spec.flutes
 // The 28 and 36 roll over in a dome. The 41 has a broad straight slope.
 const contour:Pair[]=spec.lugW<=20
  ? dome(r,lip+.42,z+.7,z+2.42).concat([[lip+.24,z+2.4],[lip+.18,z+2.32]])
  : [[r,z+.63],[r-.08,z+.78],[r-.22,z+.88],[lip+.32,z+2.3],[lip+.22,z+2.38],[lip+.06,z+2.3]]
 put(parent,polar([[r-.18,z],[r,z+.12],...contour,[lip,z+2.3],[lip-.06,z+2.26],[lip-.06,z+.28]]),MAT.steel)
}
function flutedBezel(parent:T.Object3D,spec:DatejustSpec){
 const {count,outer,inner,lip}=spec.flutes,polish=metal(spec.gold??'whiteGold','polish')
 const base=spec.thickness-2.92,lift=spec.thickness-.66
 // The lines of the valleys and ridges meet on the axis, which keeps every face flat.
 const steep=.7,shallow=steep-.32/outer[0],apex=lift+steep*inner[0]
 const valley=(r:number):Pair=>[r,apex-steep*r],ridge=(r:number):Pair=>[r,apex-shallow*r]
 const edge=lift-.3
 put(parent,polar([[spec.bezel-.18,base],[spec.bezel,base+.12],[spec.bezel,valley(outer[0])[1]-.3]]),polish)
 put(parent,polar([[lip,edge],[lip-.05,edge-.03],[lip-.05,base+.28]]),polish)
 const ring=(r:number,z:number)=>({valley:[r,z] as Pair,ridge:[r,z] as Pair})
 flutes(parent,count,[ring(spec.bezel,valley(outer[0])[1]-.3),
  {valley:valley(outer[0]),ridge:ridge(outer[1])},
  {valley:valley(inner[0]),ridge:ridge(inner[1])},
  ring(lip,edge)],polish)
}

// Longer links than on the larger watches. The beads keep their width while the outer links taper.
const JUBILEE_31={pitch:4.8,thick:2.7,arch:.4,core:3.2,joint:15.5,shares:[.286,.144,.14,.144,.286]}
const LADY={pitch:4.6,thick:2.5,arch:.38,core:2.97,joint:13.9,shares:[.286,.144,.14,.144,.286]}

const finishOf=({gold='steel'}:DatejustSpec)=>({
 polish:metal(gold,'polish'),
 hand:metal(gold,'hand'),
 rehaut:gold==='steel'?rolexRehaut():rolexRehaut(ALLOYS[gold])
})

export function datejust(a:number,b:number,size:'28'|'31'|'36'|'41',smooth=false){
 return buildDress(a,b,DATEJUST[size],smooth)
}
export function dayDate(a:number,b:number,size:'36'|'40'){
 return buildDress(a,b,DAY_DATE[size],false)
}

// Rear lug stamps as seen from the back. The two assay punches are simplified.
const lugStamps=once(()=>[
 (c:CanvasRenderingContext2D)=>inscription(c,'750',0,1.9,.74,13),
 (c:CanvasRenderingContext2D)=>{c.strokeRect(-.42,-.34,.84,.68);coronet(c,0,0,.24)},
 (c:CanvasRenderingContext2D)=>{c.beginPath();c.roundRect(-.8,-.4,1.6,.8,.35);c.stroke();inscription(c,'750',0,1,.36,13)},
 (c:CanvasRenderingContext2D)=>{c.beginPath();c.arc(0,0,.64,0,2*pi);c.stroke();coronet(c,0,0,.45)}
].map((paint,i)=>sharedStd({
 transparent:true,depthWrite:false,roughness:.55,
 map:canvasTex(256,256,c=>{
  c.translate(128,128);c.scale(100,100);c.rotate([.72,-.7,-.7,-2.4][i])
  c.fillStyle=c.strokeStyle='#674115';c.lineWidth=.09;paint(c)
 })
})))

/** The brushed centre stops at the polished bevel, inside the tool teeth. */
function dayDateBack(root:T.Group,gold:Alloy,polish:T.Material,bottom:(y:number)=>number,small:boolean){
 const rim=small?17.38:19.28
 const radius=small?10.95:11.25
 const centre=put(root,new T.CircleGeometry(radius,288),metal(gold,'satin'))
 centre.rotation.set(0,pi,small?.38:1.36)
 put(root,polar([[13.83,1.06],[13.76,.97],[radius+.08,.02],[radius,0]]),polish)
 flutes(root,144,[
  {valley:[13.83,1.06],ridge:[13.83,1.06]},
  {valley:[14.48,1.43],ridge:[15.01,1.43]},
  {valley:[14.48,1.93],ridge:[15.01,1.93]}
 ],polish)
 put(root,polar([[rim,2.4],[rim-.23,2.16],[rim-.42,2.08],[15.51,1.92],[15.45,1.89],[14.4,1.89]]),polish)
 lugStamps().forEach((m,i)=>put(root,grid(1,6,(u,v)=>{
  const y=(i<2?1:-1)*(small?14.1:15.6)+(v-.5)*2.56
  return [(i%2?1:-1)*(small?12.05:13.1)+(.5-u)*2.56,y,bottom(Math.abs(y))-.012]
 }),m))
 return rim
}

/** Screwed steel back: a brushed disc, a polished slope up to the teeth for the tool, and a plain ring. */
function screwBack(root:T.Group,[disc,teeth,ring]:[number,number,number],polish:T.Material){
 put(root,new T.CircleGeometry(disc,192),metal('steel','satin')).rotation.set(0,pi,.6)
 put(root,polar([[teeth-1,.86],[teeth-1.06,.78],[disc+.08,.02],[disc,0]]),polish)
 flutes(root,132,[
  {valley:[teeth-1,.86],ridge:[teeth-1,.86]},
  {valley:[teeth-.45,1.2],ridge:[teeth,1.2]},
  {valley:[teeth-.45,1.65],ridge:[teeth,1.65]}
 ],polish)
 put(root,polar([[ring,1.62],[teeth-.5,1.62]]),metal('steel','satin'))
}

/** Spring-bar access slots under the two fixed outer links. */
function dayDatePins(band:T.Group,from:number,width:number,polish:T.Material){
 const links=new Links()
 const path:BandPath=band.getObjectByName('band-12')!.userData.path
 const end=path.above(0,-1.55)
 const angle=Math.atan2(-2,end.y-from)
 for(const side of [-1,1]){
  const x=side*(width/2-1.46),y=end.y-1.05,z=end.z-1.05*Math.tan(angle)
  const slot=new T.CapsuleGeometry(.56,1.52,4,16).rotateZ(pi/2).scale(1,1,.09)
  links.part(caseFrame,slot.rotateX(angle).translate(x,y,z),MAT.darkVoid)
  for(const [dx,r,w] of [[0,.3,2.37],[.56,.42,.36],[1.04,.42,.25]]){
   const pin=new T.CylinderGeometry(r,r,w,24).rotateZ(pi/2)
   links.part(caseFrame,pin.translate(x+side*dx,y,z+.14),polish)
  }
 }
 for(const half of band.children)if(half.name.startsWith('band-'))links.build(half)
}

/** White gold numerals with a pavé VI. */
function aubergineHours(p:T.Group,m:T.Material){
 // The hand finish crowns each numeral about its own centre under the softbox.
 for(const {outer,holes} of ROMANS){
  const g=shapeWithHoles(outer,holes,.26,.055)
  g.computeBoundingBox()
  const {x,y}=g.boundingBox!.getCenter(new T.Vector3())
  put(p,g.translate(-x,8-y,0),m,x,y-8,.06)
 }
 // Each stroke's stones, measured on the maker's front picture and set into the traced numeral.
 // Claws stand between a stone and its neighbours.
 const strokes:Pair[][]=[
  [[-1.28,-7.62],[-1.35,-8.39],[-1.39,-9.16],[-1.45,-9.94]],
  [[.68,-7.82],[.30,-8.59],[-.09,-9.29],[-.44,-10.00]],
  [[1.07,-8.53],[1.38,-9.27],[1.70,-9.97]]
 ]
 const diamond=metal('diamond','polish')
 const claw=new T.SphereGeometry(.09,12,8)
 // Dark wedges are the cuts in the gold around each stone.
 const cut=new T.CircleGeometry(.09,3)
 strokes.forEach((stones,s)=>{
  // The direction of the stroke, from its lowest pair of stones.
  const [[x0,y0],[x1,y1]]=stones.slice(-2),lean=Math.atan2(x0-x1,y1-y0)
  stones.forEach(([x,y],i)=>{
   gem(p,.32,diamond,s*.4+i*.7).position.set(x,y,.4)
   const at=(across:number,along:number):Pair=>[x+across*Math.cos(lean)-along*Math.sin(lean),y+across*Math.sin(lean)+along*Math.cos(lean)]
   for(const side of [-1,1])for(const end of [-1,1]){
    put(p,claw,diamond,...at(side*.24,end*.3),.39)
    put(p,cut,MAT.darkVoid,...at(side*.33,end*.11),.377).rotation.z=lean+(side>0?0:pi)
   }
  })
 })
}

function buildDress(a:number,b:number,spec:DatejustSpec,smooth:boolean){
 const small=spec.lugW<=20,{dial,gold}=spec
 const colour=dial.finish?dials[dial.finish]:gold?(small?dials.champagne:dials.olive):smooth?(small?dials.silver:dials.black):small?dials.mint:dials.blue
 const root=new T.Group()
 const {polish,hand:handMetal,rehaut}=finishOf(spec)
 const halfW=spec.sides[0][1],halfL=spec.lugToLug/2

 // Slim, solid Oyster case body.
 const capZ=spec.thickness-2.85
 const bottom=(y:number)=>2.4-1.2*(y/halfL)**2
 const base:Pair[]=gold?[[dayDateBack(root,gold,polish,bottom,small),2.4]]
  :spec.back?[[spec.back[2],1.62],[spec.back[2]+.25,1.78],[halfW*.96,2.4]]
  :[[.01,0],[halfW*.68,0],[halfW*.84,1.2],[halfW*.96,2.4]]
 if(spec.back)screwBack(root,spec.back,polish)
 put(root,polar([...base,[halfW,4.9],[halfW*.985,capZ],[.01,capZ]]),polish)

 // The small case falls less over its shorter lugs.
 const drop=min(1,halfL/20.5)
 const lugTop=(y:number)=>{
  const t=min(1,y/halfL)
  return capZ-drop*(3.3*pow(t,2.38)+.62*pow(t,16))
 }
 buildLugs(root,{
  inner:spec.lugW/2,length:halfL,clip:spec.bezel-.3,
  edge:traced(spec.sides),top:lugTop,bottom,
  bevel:.2,fall:.24,face:polish,flank:polish,rake:gold?.38:0
 })

 // Twinlock crown: a ring of flutes under a plain rounded cap.
 const crown=groupAt(root,halfW-.25,0,spec.thickness*.48);crown.rotation.y=pi/2
 if(gold)crown.scale.set(1.2,1.2,1)
 put(crown,polar([[.01,0],[2.15,0],[2.15,.34]]),polish)
 const rib=(r:number,z:number,rise=0)=>({valley:[r-.27,z+rise] as Pair,ridge:[r,z] as Pair})
 flutes(crown,24,[rib(2.34,.3,-.12),rib(2.5,.5,-.2),rib(2.5,1.8,.2),rib(2.34,1.98,.12)],polish)
 put(crown,polar([[2.2,1.86],[2.26,2.2],[2.18,2.43],[2.02,2.57],[0,2.59]]),polish)
 const stamp=groupAt(crown,0,.28,2.55)
 stamp.scale.z=.6
 appliedCoronet(stamp,1.19,polish)
 if(gold)for(const x of [-.43,.43])coin(crown,polish,.15,2.53,.14,x,-1.36)
 else box(crown,polish,0,-1.34,2.62,1.32,.18,.13,.055)

 if(smooth)smoothBezel(root,spec)
 else flutedBezel(root,spec)

 // The calendar disc lies behind a real opening.
 const p=groupAt(root,0,0,spec.thickness-2.5)
 if(dial.day)calendar(p,dial.radius,dial.day,dialMaterial(spec,colour),colour.lip)
 else put(p,new T.CircleGeometry(dial.radius,256),dialMaterial(spec,colour)).receiveShadow=true
 put(p,polar([[dial.radius-.02,-.02],[dial.ring,1.9]]),rehaut)
 put(p,polar([[dial.ring,1.9],[dial.ring+.05,1.96],[dial.ring+.3,1.98],[dial.ring+.34,1.86],[dial.crystal,1.9]]),gasket)

 const {crown:[crownTop,crownHeight],marker}=dial
 const scale=crownHeight/2.075
 const crownY=crownTop-1.135*scale
 const emblem=groupAt(p,0,marker?crownY:0,.05)
 appliedCoronet(emblem,scale,dial.finish?handMetal:polish)
 if(!marker)emblem.traverse(o=>{if(o instanceof T.Mesh)o.geometry.translate(0,crownY,0)})
 if(!marker)aubergineHours(p,handMetal)
 else for(let i=1;i<12;i++){
  if(i===3)continue
  if(gold){
   dayDateMarker(p,i,polish,small)
   continue
  }
  const holder=groupAt(p,0,0,0,-i*pi/6)
  chamfered(holder,handMetal,marker.radius,marker.width,marker.length,.44,.15)
  box(holder,MAT.lumeBlue,0,marker.radius,.42,marker.width-.44,marker.length-.44,.07,.03)
 }

 // Every hand has a ridge along the middle. The light catches one side at a time.
 const {hands}=dial
 const blade=(parent:T.Object3D,to:number,[tail,tip]:Pair,edge:number,crest:number,from=2.55)=>
  ridged(parent,polish,[[-tail/2,-from],[tail/2,-from],[tip/2,to],[-tip/2,to]],edge,crest)
 const {shape,hub=1}=hands
 const hour=handAt(p,'hour',.74,(shape?.hour.angle??(gold?55.4:54.8))*pi/180),minute=handAt(p,'minute',1.14,(shape?.minute.angle??(gold?-63.5:-62.7))*pi/180)
 blade(hour,hands.hour,shape?.hour.width??(gold?[1.02,1.02]:[.9,.9]),.04,.29,shape?.hour.tail)
 blade(minute,hands.minute,shape?.minute.width??(gold?[.92,.92]:[.76,.76]),.04,.26,shape?.minute.tail)
 if(!gold&&marker){
  const lume=(hand:T.Object3D,from:number,to:number,w:number)=>box(hand,MAT.lumeBlue,0,(from+to)/2,.21,w,to-from,.12,.02)
  lume(hour,...shape?.hour.lume??[3.95,hands.hour-.98,.48] as const)
  lume(minute,...shape?.minute.lume??[4,hands.minute-.95,.4] as const)
 }
 coin(p,polish,hub,.6,.2);coin(p,polish,.98*hub,1.05,.17)

 const seconds=handAt(p,'seconds',1.56,shape?shape.angle*pi/180:gold?174*pi/180:2.45)
 const wide=shape?.21:.3,neck=shape?.13:.2,point=shape?.06:.09
 ridged(seconds,polish,[[-wide,-hands.tail],[wide,-hands.tail],[neck,0],[-neck,0]],.03,.19)
 ridged(seconds,polish,[[-neck,0],[neck,0],[point,hands.seconds],[-point,hands.seconds]],.03,.14)
 coin(p,polish,shape?.54:.8,1.5,.26)
 coin(p,handMetal,.2*hub,1.76,.05)

 // Flat sapphire crystal with a magnifier over the date.
 const rim=dial.crystal
 put(p,polar([[rim,2],[rim,2.3],[rim-.05,2.42],[rim-.16,2.5],[0,2.5]]),MAT.crystal).renderOrder=1
 cyclops(dial.finish==='aubergine'?groupAt(p,0,-.26,0):p,dial.lens,2.51,colour.lens,dial.lensScale)

 const fit={top:lugTop,startY:halfL-(smooth?1.1:3.2),startZ:smooth?2.7:3.9,width:spec.lugW,claspWidth:spec.claspW,from:dial.crystal-1.5,alloy:gold}
 fitBand(root,a,b,(band,a,b)=>{
  if(gold){
   president(band,a,b,{...fit,startY:halfL-1.45,startZ:3.45})
   dayDatePins(band,fit.from,fit.width,polish)
  }else if(spec.joint)jubilee(band,a,b,{...fit,startY:halfL-spec.joint[0],startZ:spec.joint[1]},crownclasp('steel'),spec.lugW===16?JUBILEE_31:LADY)
  else if(smooth)oyster(band,a,b,fit,oysterclasp,true)
  else jubilee(band,a,b,fit,oysterclasp)
 })
 return root
}

export const models:Models={
 'rolex-lady-datejust-28':(a,b)=>datejust(a,b,'28',true),
 'rolex-datejust-31':(a,b)=>datejust(a,b,'31'),
 'rolex-datejust-36':(a,b)=>datejust(a,b,'36'),
 'rolex-datejust-41':(a,b)=>datejust(a,b,'41'),
 'rolex-datejust-36-smooth':(a,b)=>datejust(a,b,'36',true),
 'rolex-datejust-41-smooth':(a,b)=>datejust(a,b,'41',true),
 'rolex-day-date-36':(a,b)=>dayDate(a,b,'36'),
 'rolex-day-date-40':(a,b)=>dayDate(a,b,'40')
}
