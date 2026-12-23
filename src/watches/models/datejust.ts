import * as T from 'three'
import {jubilee,oyster,president} from '../bracelet-styles.ts'
import {oysterclasp} from '../clasp.ts'
import {buildLugs,traced} from '../case.ts'
import {calendar,dayDateMarker,ridged} from '../day-date.ts'
import type {DayWindow} from '../day-date.ts'
import {inscription} from '../dial-print.ts'
import {box,chamfered,coin,flutes,groupAt,polar,put} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {MAT,canvasTex,sceneLight,sharedStd} from '../materials.ts'
import {ALLOYS,metal} from '../metal.ts'
import type {Alloy} from '../metal.ts'
import {appliedCoronet,coronet,cyclops,dateLens,gasket,rolexRehaut,wordmarkAt} from '../rolex.ts'
import {fitBand} from '../wrist.ts'
import type {Models} from '../index.ts'

const {PI:pi,pow,min}=Math

/** A printed line: text, middle, width and height of the letters including their stroke, and weight. */
type Line=[string,number,number,number,number]
interface Dial {
 /** Radii of the visible dial and of the top of the engraved ring around it. */
 radius:number
 ring:number
 crystal:number
 /** Top of the applied coronet and its height. */
 crown:Pair
 /** Middle, width and height of the wordmark. */
 rolex:[number,number,number]
 lines:Line[]
 /** Outer and inner end of the minute marks. */
 track:Pair
 /** Shows the minutes in fives. */
 numbered?:true
 /** SWISS MADE: radius, middle of each word and the marks beside it, as angles. */
 swiss:[number,number,number]
 marker:{radius:number;length:number;width:number}
 hands:{hour:number;minute:number;seconds:number;tail:number}
 lens:number
 day?:DayWindow
}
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
 /** The Day-Date is solid gold and shows the weekday. */
 gold?:Alloy
}
interface DatejustSpec extends Case {dial:Dial}

// Datejust 36 (126234, 126200) and 41 (126334, 126300), Day-Date 36 (128238) and 40 (228235).
// Measured in millimetres on the maker's straight-on pictures of the watches and their dials.
const SIDES_36:Pair[]=[[0,18],[2,17.9],[4,17.62],[6,17.17],[8,16.61],[10,15.93],[12,15.2],[14,14.45],[16,13.71],[18,12.98],[20,12.27]]
const DATEJUST:Record<'36'|'41',DatejustSpec>={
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
  lugToLug:43,thickness:12,sides:SIDES_36,bezel:17.75,lugW:20,claspW:16,gold:'yellowGold',
  flutes:{count:76,outer:[17.57,17.45],inner:[15.6,15.82],lip:15.45},
  dial:{
   radius:13.98,ring:14.6,crystal:15.35,crown:[9.95,3.47],rolex:[-5.41,5.15,.79],
   lines:[['OYSTER PERPETUAL',-4.48,10.07,.64,15],['DAY-DATE',-3.61,6.52,.66,15],
    ['SUPERLATIVE CHRONOMETER',6.17,7.78,.48,16],['OFFICIALLY CERTIFIED',6.86,5.99,.5,16]],
   track:[13.71,13.03],swiss:[13.29,.114,.203],marker:{radius:0,length:0,width:0},
   hands:{hour:7.91,minute:12.4,seconds:12.7,tail:4.25},lens:9.29,
   day:{inner:10.37,outer:12.62,text:11.45,width:8.35}
  }
 },
 '40':{
  lugToLug:47.4,thickness:12,bezel:19.75,lugW:21,claspW:16,gold:'everose',
  sides:[[0,19.91],[2,19.8],[4,19.52],[6,19.08],[8,18.51],[10,17.85],[12,17.14],[14,16.42],[16,15.69],[18,14.97],[20,14.23],[22,13.48]],
  flutes:{count:76,outer:[19.5,19.3],inner:[17.1,17.33],lip:16.85},
  dial:{
   radius:15.18,ring:15.95,crystal:16.72,crown:[10.24,3.44],rolex:[-5.64,5.32,.82],
   lines:[['OYSTER PERPETUAL',-4.61,10.34,.7,16],['DAY-DATE',-3.63,6.66,.72,16],
    ['SUPERLATIVE CHRONOMETER',5.33,8.82,.58,17],['OFFICIALLY CERTIFIED',6.12,6.76,.56,17]],
   track:[14.9,14.38],swiss:[14.41,.114,.2],marker:{radius:0,length:0,width:0},
   hands:{hour:8.3,minute:13.6,seconds:13.95,tail:4.3},lens:10.1,
   day:{inner:11.38,outer:13.7,text:12.5,width:9.08}
  }
 }
}

function printDial(c:CanvasRenderingContext2D,{dial,gold}:DatejustSpec){
 const {track:[far,near],swiss:[base,word,mark],lines,rolex}=dial
 // Heights and widths were measured over the strokes.
 const line=([text,y,w,h,weight]:Line)=>{
  const stroke=h*weight/(100+weight)
  inscription(c,text,y,w-stroke,h-stroke,weight)
 }
  if(gold){
  c.lineWidth=gold==='everose'?.065:.09
  for(const r of [far,near]){
   c.beginPath();c.arc(0,0,r,pi/2+mark,pi*2.5-mark);c.stroke()
  }
 }
 for(let i=0;i<60;i++){
  if(i>=28&&i<=32)continue
  const hour=i%5===0
  c.save();c.rotate(i*pi/30)
  if(gold){
   const w=gold==='yellowGold'?hour?.19:.08:.065
   c.fillRect(-w/2,-far,w,far-near)
  }else if(hour&&dial.numbered)line([String(i||60),-(far+near)/2,i===5?.88:1.94,.81,16])
  else if(hour)c.fillRect(-.16,-far,.32,.85)
  else c.fillRect(-.068,-far,.136,far-near)
  c.restore()
 }
 wordmarkAt(c,...rolex)
 lines.forEach(line)
 coronet(c,0,base+.07,.29)
 for(const side of [-1,1]){
  c.save();c.rotate(-side*word)
  line([side<0?'SWISS':'MADE',base,1.93,.42,17])
  c.rotate(side*(word-mark))
  const w=gold==='everose'?.065:.12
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
 // Radial brushing follows the light in the dial plane. The print stays diffuse.
 const m=new T.ShaderMaterial({
  uniforms:{printMap:{value:print},angle:sceneLight.angle,tint:sceneLight.tint,
   shade:{value:finish.shade},highlight:{value:finish.highlight},lettering:{value:finish.lettering}},
  vertexShader:`
   varying vec2 coord,axis;
   uniform float angle;
   void main(){
    coord=uv;
    vec3 light=normalize(vec3(-.55+sin(angle),.76,1.));
    axis=(light*normalMatrix).xy;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 coord,axis;
   uniform sampler2D printMap;
   uniform vec3 tint,shade,highlight,lettering;
   float hash(float n){return fract(sin(n*127.1)*43758.5453);}
   float brushed(vec2 p){
    float a=atan(p.y,p.x)*210.,i=floor(a),f=a-i;
    return mix(hash(i),hash(i+1.),f*f*(3.-2.*f))-.5;
   }
   void main(){
    vec2 p=2.*coord-1.;
    float r=length(p);
    float shine=abs(dot(p,axis))/max(.001,r*length(axis));
    float ray=.2*shine+.8*pow(min(1.,shine),15.);
    // Fine lines of the sunray. They fade out before they are finer than a pixel.
    float fine=1.-smoothstep(.25,1.2,210./max(r,.02)*max(fwidth(p.x),fwidth(p.y)));
    ray=clamp(ray+brushed(p)*.08*fine*(.3+shine),0.,1.);
    vec3 base=mix(shade,highlight,ray);
    base*=1.10-.35*r*r;
    float ink=texture2D(printMap,coord,-1.).a;
    gl_FragColor=vec4(mix(base,lettering,ink)*tint,1.);
    #include <colorspace_fragment>
   }`
 })
 m.userData.shared=true
 dialCache.set(finish,m)
 return m
}

type Finish=ReturnType<typeof finish>
/** Sunray dial: colours across and along the light as sRGB, then the print and the bevel of the date window. */
function finish(shade:number,highlight:number,ink:number,bevel:number){
 let lens:T.ShaderMaterial|undefined,lip:T.Material|undefined
 return {
  shade:new T.Color(shade),highlight:new T.Color(highlight),lettering:new T.Color(ink),
  get lens(){return lens??=dateLens(bevel)},
  /** Sides of the day window. */
  get lip(){return lip??=sharedStd({color:bevel,metalness:.35,roughness:.35,side:T.DoubleSide})}
 }
}
const dials={
 mint:finish(0x184434,0x78a08e,0xffffff,0x2b5f4b),
 blue:finish(0x062a4c,0x4d7db0,0xf6f9ff,0x1d4a7a),
 silver:finish(0xaeaba7,0xf1eeea,0x100e0d,0xc4c1bd),
 black:finish(0x050506,0x4a4a4c,0xffffff,0x1e1e20),
 champagne:finish(0xbf9d63,0xf6dcab,0x1a1208,0xd6b67c),
 olive:finish(0x24401f,0x86a878,0xf2cdb8,0x47683c)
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
 // The 36 rolls over in a dome. The 41 has a broad straight slope.
 const contour:Pair[]=spec.lugW===20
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

const finishOf=({gold='steel'}:DatejustSpec)=>({
 polish:metal(gold,'polish'),
 hand:metal(gold,'hand'),
 rehaut:gold==='steel'?rolexRehaut():rolexRehaut(ALLOYS[gold])
})

export function datejust(a:number,b:number,size:'36'|'41',smooth=false){
 return buildDress(a,b,DATEJUST[size],smooth)
}
export function dayDate(a:number,b:number,size:'36'|'40'){
 return buildDress(a,b,DAY_DATE[size],false)
}
function buildDress(a:number,b:number,spec:DatejustSpec,smooth:boolean){
 const small=spec.lugW===20,{dial,gold}=spec
 const colour=gold?(small?dials.champagne:dials.olive):smooth?(small?dials.silver:dials.black):small?dials.mint:dials.blue
 const root=new T.Group()
 const {polish,hand:handMetal,rehaut}=finishOf(spec)
 const halfW=spec.sides[0][1],halfL=spec.lugToLug/2

 // Slim, solid Oyster case body.
 const capZ=spec.thickness-2.85
 put(root,polar([
  [.01,0],[halfW*.68,0],[halfW*.84,1.2],[halfW*.96,2.4],[halfW,4.9],[halfW*.985,capZ],[.01,capZ]
 ]),polish)

 const lugTop=(y:number)=>{
  const t=min(1,y/halfL)
  return capZ-3.3*pow(t,2.38)-.62*pow(t,16)
 }
 buildLugs(root,{
  inner:spec.lugW/2,length:halfL,clip:spec.bezel-.3,
  edge:traced(spec.sides),top:lugTop,bottom:y=>2.4-1.2*(y/halfL)**2,
  bevel:.2,fall:.24,face:polish,flank:polish
 })

 // Twinlock crown: a ring of flutes under a plain rounded cap.
 const crown=groupAt(root,halfW-.25,0,spec.thickness*.48);crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.15,0],[2.15,.34]]),polish)
 const rib=(r:number,z:number,rise=0)=>({valley:[r-.27,z+rise] as Pair,ridge:[r,z] as Pair})
 flutes(crown,24,[rib(2.34,.3,-.12),rib(2.5,.5,-.2),rib(2.5,1.8,.2),rib(2.34,1.98,.12)],polish)
 put(crown,polar([[2.2,1.86],[2.26,2.2],[2.18,2.43],[2.02,2.57],[0,2.59]]),polish)
 const stamp=groupAt(crown,0,.28,2.55)
 stamp.scale.z=.6
 appliedCoronet(stamp,1.19,polish)
 box(crown,polish,0,-1.34,2.62,1.32,.18,.13,.055)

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
 appliedCoronet(groupAt(p,0,crownTop-1.135*scale,.05),scale,polish)
 for(let i=1;i<12;i++){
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
 const blade=(parent:T.Object3D,to:number,w:number,edge:number,crest:number)=>
  ridged(parent,polish,[[-w/2,-2.55],[w/2,-2.55],[w/2,to],[-w/2,to]],edge,crest)
 const hour=groupAt(p,0,0,.74,54.8*pi/180),minute=groupAt(p,0,0,1.14,-62.7*pi/180)
 blade(hour,hands.hour,.9,.04,.29)
 blade(minute,hands.minute,.76,.04,.26)
 if(!gold){
  const lume=(hand:T.Object3D,from:number,to:number,w:number)=>box(hand,MAT.lumeBlue,0,(from+to)/2,.21,w,to-from,.12,.02)
  lume(hour,3.95,hands.hour-.98,.48)
  lume(minute,4,hands.minute-.95,.4)
 }
 coin(p,polish,1,.6,.2);coin(p,polish,.98,1.05,.17)

 const seconds=groupAt(p,0,0,1.56,2.45)
 seconds.name='seconds-hand'
 seconds.userData.baseAngle=seconds.rotation.z
 ridged(seconds,polish,[[-.3,-hands.tail],[.3,-hands.tail],[.2,0],[-.2,0]],.03,.19)
 ridged(seconds,polish,[[-.2,0],[.2,0],[.09,hands.seconds],[-.09,hands.seconds]],.03,.14)
 coin(p,polish,.8,1.5,.26)
 coin(p,handMetal,.2,1.76,.05)

 // Flat sapphire crystal with a magnifier over the date.
 const rim=dial.crystal
 put(p,polar([[rim,2],[rim,2.3],[rim-.05,2.42],[rim-.16,2.5],[0,2.5]]),MAT.crystal).renderOrder=1
 cyclops(p,dial.lens,2.51,colour.lens)

 const fit={top:lugTop,startY:halfL-(smooth?1.1:3.2),startZ:smooth?2.7:3.9,width:spec.lugW,claspWidth:spec.claspW,from:dial.crystal-1.5,alloy:gold}
 fitBand(root,a,b,(band,a,b)=>gold
  ? president(band,a,b,fit)
  : smooth?oyster(band,a,b,fit,oysterclasp,true):jubilee(band,a,b,fit,oysterclasp))
 return root
}

export const models:Models={
 'rolex-datejust-36':(a,b)=>datejust(a,b,'36'),
 'rolex-datejust-41':(a,b)=>datejust(a,b,'41'),
 'rolex-datejust-36-smooth':(a,b)=>datejust(a,b,'36',true),
 'rolex-datejust-41-smooth':(a,b)=>datejust(a,b,'41',true),
 'rolex-day-date-36':(a,b)=>dayDate(a,b,'36'),
 'rolex-day-date-40':(a,b)=>dayDate(a,b,'40')
}
