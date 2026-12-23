import * as T from 'three'
import {jubilee,oyster,president} from './bracelet-styles.ts'
import {oysterclasp} from './clasp.ts'
import {buildLugs} from './case.ts'
import {calendar,dayDateMarker,ridgedStroke} from './day-date.ts'
import {inscription} from './dial-print.ts'
import {box,coin,facets,groupAt,polar,put,tau} from './geometry.ts'
import type {Point} from './geometry.ts'
import {MAT,canvasTex,sceneLight} from './materials.ts'
import {ALLOYS,metal} from './metal.ts'
import type {Alloy} from './metal.ts'
import {appliedCoronet,coronet,cyclops,cyclopsLens,rolexRehaut,wordmark} from './rolex.ts'
import {fitBand} from './wrist.ts'

const {sin,cos,PI:pi,pow,min}=Math

interface DatejustSpec {
 size:36|40|41
 width:number
 lugToLug:number
 thickness:number
 bezelOD:number
 dialRadius:number
 lugW:number
 claspW:number
 /** The Day-Date is solid gold and shows the weekday. */
 gold?:Alloy
}

// Datejust 36 (126234) and 41 (126334), Day-Date 36 (128238) and 40 (228235).
// Model names are nominal. Use the bezel and dial opening as independent dimensions.
const DATEJUST:Record<'36'|'41',DatejustSpec>={
 '36':{size:36,width:36,lugToLug:43.3,thickness:11.7,bezelOD:35.6,dialRadius:14.7,lugW:20,claspW:15.5},
 '41':{size:41,width:39.6,lugToLug:47.5,thickness:11.7,bezelOD:39.5,dialRadius:16.3,lugW:21,claspW:16}
}
const DAY_DATE:Record<'36'|'40',DatejustSpec>={
 '36':{size:36,width:36,lugToLug:43.4,thickness:12,bezelOD:35.6,dialRadius:14.7,lugW:20,claspW:16,gold:'yellowGold'},
 '40':{size:40,width:40,lugToLug:47.4,thickness:12,bezelOD:39.5,dialRadius:16.3,lugW:21,claspW:16,gold:'everose'}
}

// Linear sunray endpoints, print colour and matching Cyclops surround for each dial.
const djDialCache=new Map<ReturnType<typeof finish>,T.Material>()
function getDjDial(spec:DatejustSpec,dial:ReturnType<typeof finish>){
 const day=!!spec.gold
 if(djDialCache.has(dial))return djDialCache.get(dial)!
 const R=spec.dialRadius, S=3072, half=S/2, sc=half/(R*1.03)
 const tex=canvasTex(S,S,c=>{
  c.translate(half,half); c.scale(sc,sc)
  c.fillStyle='#f2f6fc'
  if(day){
   c.strokeStyle='#fff';c.lineWidth=.064
   for(const r of [.921,.968]){
    c.beginPath();c.arc(0,0,R*r,pi/2+.225,pi*2.5-.225);c.stroke()
   }
  }
  for(let i=0;i<60;i++){
   if(i>=28&&i<=32)continue
   c.save(); c.rotate(i*pi/30)
   if(day)c.fillRect(-.035,-R*.968,.07,R*.047)
   else if(i%5===0&&spec.size===41){
    inscription(c,String(i||60).padStart(2,'0'),-R*.936,R*.116,R*.046,12)
   }else{
    const major=i%5===0
    c.fillRect(major?-.085:-.044,-R*.964,major?.17:.088,major?.80:.54)
   }
   c.restore()
  }
  c.save()
  c.translate(0,-R*(day?.376:.438)); c.scale(R*.365/6.96,R*.066/1.04); c.translate(0,4.47)
  wordmark(c); c.restore()
  inscription(c,'OYSTER PERPETUAL',-R*(day?.307:.35),R*.67,R*.041,14)
  inscription(c,day?'DAY-DATE':'DATEJUST',-R*(day?.244:.283),R*(day?.437:.37),R*.045,15)
  inscription(c,'SUPERLATIVE CHRONOMETER',R*.406,R*.60,R*.034,15)
  inscription(c,'OFFICIALLY CERTIFIED',R*.466,R*.50,R*.034,15)
  coronet(c,0,R*(day?.946:.932),R*.024)
  for(const sign of [-1,1]){
   c.save(); c.rotate(-sign*.225)
   c.fillRect(-.035,R*.921,.07,R*.047)
   c.rotate(sign*.099)
   inscription(c,sign<0?'SWISS':'MADE',R*(day?.946:.932),R*.146,R*.029,16)
   c.restore()
  }
 })
 // Radial brushing follows the light in the dial plane. The print stays diffuse.
 const m=new T.ShaderMaterial({
  uniforms:{printMap:{value:tex},angle:sceneLight.angle,tint:sceneLight.tint,
   shade:{value:dial.shade},highlight:{value:dial.highlight},lettering:{value:dial.lettering}},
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
   void main(){
    vec2 p=2.*coord-1.;
    float r=length(p);
    float shine=abs(dot(p,axis))/max(.001,r*length(axis));
    float ray=.22*shine+.78*pow(min(1.,shine),9.);
    vec3 base=mix(shade,highlight,ray);
    base*=1.10-.35*r*r;
    float ink=texture2D(printMap,coord,-1.).a;
    gl_FragColor=vec4(mix(base,lettering,ink)*tint,1.);
    #include <colorspace_fragment>
   }`
 })
 m.userData.shared=true
 djDialCache.set(dial,m)
 return m
}

// Parallax 2.5x magnifying Cyclops date lens with Rolex wide open-aperture '28' and recessed aperture border
let djDateTex:T.CanvasTexture|undefined
function getDjDateTex(){
 return djDateTex??=canvasTex(512,384,c=>{
  const g=c.createLinearGradient(0,0,0,384)
  g.addColorStop(0,'#7e828e'); g.addColorStop(.16,'#e8eaee'); g.addColorStop(1,'#ffffff')
  c.fillStyle=g; c.fillRect(0,0,512,384)
  c.strokeStyle='#1b2e4c'; c.lineWidth=14; c.strokeRect(7,7,498,370)
  c.fillStyle='#0b0c0f'
  inscription(c,'28',199,355,188,11,256)
 })
}
function finish(low:number[],high:number[],ink:number,surround:number){
 let lens:T.ShaderMaterial|undefined
 return {shade:new T.Vector3(...low),highlight:new T.Vector3(...high),lettering:new T.Color(ink),get lens(){return lens??=cyclopsLens(getDjDateTex(),surround)}}
}
const dials={
 mint:finish([.009,.064,.042],[.195,.341,.265],0xffffff,0x235342),
 blue:finish([.003,.013,.046],[.04,.145,.335],0xf6f9ff,0x0a1d34),
 silver:finish([.425,.394,.376],[.974,.937,.88],0x100e0d,0xbab3ac),
 black:finish([.001,.001,.002],[.065,.063,.067],0xffffff,0x161619),
 champagne:finish([.47,.316,.153],[1,.86,.59],0x1a1208,0xc2a479),
 olive:finish([.029,.054,.032],[.215,.282,.191],0xf2d9bc,0x3c513e)
}

// A continuous skirt and wider smooth inner rim close the ends of each white-gold flute.
function polishedBezel(parent:T.Group,spec:DatejustSpec){
 const r=spec.bezelOD/2,d=spec.dialRadius*1.012,z=spec.thickness-2.92
 // The 36 rolls over a convex dome. The 41 retains a broad straight bevel.
 const contour:[number,number][]=spec.size===36
  ? [[r,z+.66],[r-.055,z+.97],[r-.20,z+1.35],[r-.44,z+1.7],[r-.78,z+1.99],
     [r-1.18,z+2.22],[r-1.68,z+2.37],[d+.52,z+2.43]]
  : [[r,z+.63],[r-.045,z+.77],[r-.12,z+.86],[d+.44,z+2.36],[d+.29,z+2.425]]
 put(parent,polar([[r-.18,z],[r,z+.12],...contour,[d+.14,z+2.44],[d,z+2.41],[d,z+.28]]),MAT.steel)
}

function buildFlutedBezel(parent:T.Object3D,spec:DatejustSpec){
 const outer=spec.bezelOD/2, innerR=spec.dialRadius*1.012
 const rimW=spec.bezelOD*.014, fluteIn=innerR+rimW
 const base=spec.thickness-2.92, top=spec.thickness-.48
 put(parent,polar([[outer-.18,base],[outer,base+.12],[outer,base+.42],
  [outer-.14,base+.50],[fluteIn+.02,top-.42],[fluteIn+.02,top-.06],
  [innerR+.14,top],[innerR,top],[innerR,base+.28]]),metal(spec.gold??'whiteGold','polish'))
 const count=spec.size===36?72:80
 const ring=(row:number,i:number):Point=>{
  const t=i/(count*2)*tau,peak=i%2
  const r=[outer,outer-.11,fluteIn+.1,fluteIn][row]
  return [sin(t)*r,cos(t)*r,[base+.39,base+.53+peak*.36,top-.24+peak*.22,top-.06][row]]
 }
 const cuts:Point[][]=[]
 for(let i=0;i<count*2;i++)for(let row=0;row<3;row++)
  cuts.push([ring(row,i),ring(row,i+1),ring(row+1,i+1),ring(row+1,i)])
 facets(parent,cuts,metal(spec.gold??'whiteGold','polish'))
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
 const dial=spec.gold?(spec.size===36?dials.champagne:dials.olive)
  :smooth?(spec.size===36?dials.silver:dials.black)
  :spec.size===36?dials.mint:dials.blue
 const root=new T.Group()
 const {polish,hand:handMetal,rehaut}=finishOf(spec)
 const R=spec.dialRadius, halfW=spec.width/2, halfL=spec.lugToLug/2

 // Slim, solid Oyster case body & slender mirror-polished lugs WITH solid inner walls
 const capZ=spec.thickness-2.85
 put(root,polar([
  [.01,0],[halfW*.68,0],[halfW*.84,1.2],[halfW*.96,2.4],[halfW,4.9],[halfW*.985,capZ],[.01,capZ]
 ]),polish)

 const lugTop=(y:number)=>{
  const t=min(1,y/halfL)
  return capZ-3.3*pow(t,2.38)-.62*pow(t,16)
 }
 buildLugs(root,{
  inner:spec.lugW/2,length:halfL,clip:spec.bezelOD/2-.3,
  edge:y=>T.MathUtils.lerp(halfW-.12,spec.lugW/2+1.95,pow(min(1,y/halfL),1.94)),
  top:lugTop,bottom:y=>2.4-1.2*(y/halfL)**2,
  bevel:.2,fall:.24,face:polish,flank:polish
 })

 // Twinlock fluted crown at 3 o'clock
 const crown=groupAt(root,halfW-.25,0,spec.thickness*.48); crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.15,0],[2.45,.45],[2.45,2.2],[2.18,2.49]],28,.15),polish)
 put(crown,polar([[2.18,2.45],[2.09,2.54],[1.94,2.59],[0,2.59]]),polish)
 const stamp=groupAt(crown,0,.28,2.6)
 stamp.scale.z=.44
 appliedCoronet(stamp,1.19,polish)
 box(crown,polish,0,-1.34,2.66,1.32,.18,.13,.055)

 if(smooth)polishedBezel(root,spec)
 else buildFlutedBezel(root,spec)

 // Keep the calendar disc behind a physical opening.
 const dialZ=spec.thickness-2.50
 const p=groupAt(root,0,0,dialZ)
 if(spec.gold)calendar(p,R,getDjDial(spec,dial),polish)
 else put(p,new T.CircleGeometry(R*1.03,256),getDjDial(spec,dial)).receiveShadow=true
 put(p,polar([[R*.985,.01],[R*1.012,2.05]]),rehaut)

 for(let i=0;i<12;i++){
  if(i===3)continue
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i===0){
   // Sculpted 3D applied white-gold Rolex Coronet at 12 o'clock (solid tapered rays + pearls + oval base)
   const cr=groupAt(holder,0,R*(spec.gold?.57:.751),.06)
   const sc=R*.109
   appliedCoronet(cr,sc,polish)
   continue
  }
  if(spec.gold){
   dayDateMarker(holder,i,R,handMetal,spec.size===36)
   continue
  }
  const len=i===6?R*.218:R*.251
  const w=R*.080
  box(holder,handMetal,0,R*.743,.22,w,len,.42,.06)
  box(holder,MAT.lumeBlue,0,R*.743,.43,w*.60,len*.86,.06,.02)
 }

 // The precious-metal references have solid, pitched hands without lume.
 const hour=groupAt(p,0,0,.74,(spec.gold||smooth?55.5:58)*pi/180)
 const minute=groupAt(p,0,0,spec.gold?1.20:1.16,-(spec.gold||smooth?54:60)*pi/180)
 if(spec.gold){
  ridgedStroke(hour,polish,0,R*.224,R*.775,R*.076)
  ridgedStroke(minute,polish,0,R*.377,R*1.02,R*.056)
 }else{
  box(hour,handMetal,0,R*.24,.08,R*.078,R*.62,.16,.035)
  box(hour,MAT.lumeBlue,0,R*.28,.165,R*.042,R*.40,.045,.012)
  box(minute,handMetal,0,R*.39,.08,R*.062,R*.97,.15,.03)
  box(minute,MAT.lumeBlue,0,R*.43,.16,R*.034,R*.66,.045,.012)
 }

 const seconds=groupAt(p,0,0,spec.gold?1.71:1.56,2.45)
 seconds.name='seconds-hand'
 seconds.userData.baseAngle=seconds.rotation.z
 box(seconds,handMetal,0,R*.295,.05,R*.018,R*1.29,.08,.015)
 coin(p,handMetal,R*.050,.46,1.22)

 coin(p,handMetal,R*.033,spec.gold?1.81:1.68,.075)
 coin(p,MAT.darkVoid,R*.013,spec.gold?1.885:1.755,.025)

 // Flat sapphire crystal
 put(p,polar([[R*1.012,2],[R*1.012,2.34],[R*1.004,2.49],[R,2.50],[0,2.50]]),MAT.crystal).renderOrder=1

 // 2.5x parallax Cyclops lens dome at 3 o'clock with subtle bright optical rim
 const dateX=R*(spec.gold?.683:.665)
 cyclops(p,dateX,2.51,[R*.198,R*.153,1.05],dial.lens)

 const fit={top:lugTop,startY:halfL-1.1,startZ:2.7,width:spec.lugW,claspWidth:spec.claspW,from:R*.9,alloy:spec.gold}
 fitBand(root,a,b,(band,a,b)=>spec.gold
  ? president(band,a,b,fit)
  : smooth?oyster(band,a,b,fit,oysterclasp,true):jubilee(band,a,b,fit,oysterclasp))
 return root
}
