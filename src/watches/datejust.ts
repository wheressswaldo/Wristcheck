import {inscription} from './dial-print.ts'
import {calendar,dayDateMarker,dayDates,ridgedStroke} from './day-date.ts'
import {wordmark,coronet,inner,studioAngle,lightColor} from './submariner.ts'
import * as T from 'three'
import {MAT,braceletLink,tau,canvasTex,grid,polar,put,groupAt,box,coin,wristCurve} from './watch-kit.ts'

const {sin,cos,PI:pi,pow,abs,min,atan2}=Math

export interface DatejustSpec {
 size: 36|40|41
 width: number
 lugToLug: number
 thickness: number
 bezelOD: number
 dialRadius: number
 lugW: number
 claspW: number
 hasFiveMinNums: boolean
}

// Photo-calibrated Rolex Datejust 36 (126234) & 41 (126334)
// Model names are nominal. Use the bezel and dial opening as independent dimensions.
export const DATEJUST_SPECS:Record<'36'|'41',DatejustSpec>={
 '36':{size:36,width:36.0,lugToLug:43.3,thickness:11.7,bezelOD:35.6,dialRadius:14.70,lugW:20.0,claspW:15.5,hasFiveMinNums:false},
 '41':{size:41,width:39.6,lugToLug:47.5,thickness:11.7,bezelOD:39.5,dialRadius:16.30,lugW:21.0,claspW:16.0,hasFiveMinNums:true}
}

type DressSpec=DatejustSpec & {metal?:typeof dayDates['36']['metal']}
// Linear sunray endpoints, print colour and matching Cyclops surround for each dial.
function finish(low:number[],high:number[],ink:number,surround:number){
 return {shade:new T.Vector3(...low),highlight:new T.Vector3(...high),lettering:new T.Color(ink),lens:cyclops(surround)}
}
const djDialCache=new Map<ReturnType<typeof finish>,T.Material>()
function getDjDial(spec:DressSpec,dial:ReturnType<typeof finish>){
 const day=!!spec.metal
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
   else if(i%5===0&&spec.hasFiveMinNums){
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
  uniforms:{printMap:{value:tex},angle:studioAngle,tint:lightColor,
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
    float ink=texture2D(printMap,coord).a;
    gl_FragColor=vec4(mix(base,lettering,ink)*tint,1.);
    #include <colorspace_fragment>
   }`
 })
 m.userData.shared=true
 djDialCache.set(dial,m)
 return m
}

// Parallax 2.5x magnifying Cyclops date lens with Rolex wide open-aperture '28' and recessed aperture border
const djDateTex=canvasTex(512,384,c=>{
 const g=c.createLinearGradient(0,0,0,384)
 g.addColorStop(0,'#7e828e'); g.addColorStop(.16,'#e8eaee'); g.addColorStop(1,'#ffffff')
 c.fillStyle=g; c.fillRect(0,0,512,384)
 c.strokeStyle='#1b2e4c'; c.lineWidth=14; c.strokeRect(7,7,498,370)
 c.fillStyle='#0b0c0f'
 inscription(c,'28',199,355,188,11,256)
})
function cyclops(surround:number){
 const material=new T.ShaderMaterial({
 uniforms:{stamp:{value:djDateTex},tint:lightColor,surround:{value:new T.Color(surround)}},
 vertexShader:`
  varying vec2 coord;
  varying vec3 eye;
  void main(){
   coord=position.xy;
   eye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
 fragmentShader:`
  varying vec2 coord;
  varying vec3 eye;
  uniform sampler2D stamp;
  uniform vec3 tint,surround;
  void main(){
   vec2 p=coord*(1.+.009*dot(coord,coord))-eye.xy/max(.23*length(eye),eye.z)*1.15;
   vec2 q=p/vec2(4.8,3.36)+.5;
   float edge=max(abs(q.x-.5),abs(q.y-.5));
   vec3 col=mix(texture2D(stamp,q).rgb,surround*(.74+.44*smoothstep(-1.,1.,p.y)),smoothstep(.482,.50,edge));
   gl_FragColor=vec4(col*tint,1.);
   #include <colorspace_fragment>
  }`
})
 material.userData.shared=true
 return material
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
 put(parent,polar([[r-.18,z],[r,z+.12],...contour,[d+.14,z+2.44],[d,z+2.41],[d,z+.28]]),MAT.flatMirror)
}

function buildFlutedBezel(parent:T.Object3D,spec:DressSpec){
 const outer=spec.bezelOD/2, innerR=spec.dialRadius*1.012
 const rimW=spec.bezelOD*.014, fluteIn=innerR+rimW
 const base=spec.thickness-2.92, top=spec.thickness-.48
 put(parent,polar([[outer-.18,base],[outer,base+.12],[outer,base+.42],
  [outer-.14,base+.50],[fluteIn+.02,top-.42],[fluteIn+.02,top-.06],
  [innerR+.14,top],[innerR,top],[innerR,base+.28]]),spec.metal?.rim??MAT.flatMirror)
 const count=spec.size===36?72:80
 const facets=grid(count*2,3,(u,v)=>{
  const t=u*tau, peak=Math.round(u*count*2)%2
  const r=[outer,outer-.11,fluteIn+.10,fluteIn][Math.round(v*3)]
  const z=[base+.39,base+.53+peak*.36,top-.24+peak*.22,top-.06][Math.round(v*3)]
  return [sin(t)*r,cos(t)*r,z]
 }).toNonIndexed()
 facets.computeVertexNormals()
 put(parent,facets,spec.metal?.polish??MAT.steelMirror)
}

// Gap-free 5-link Rolex Jubilee bracelet:
// The end-link starts under the bezel and spans the gap between the lugs.
type JubileeFit=Pick<DatejustSpec,'lugToLug'|'bezelOD'|'thickness'|'lugW'|'claspW'>
export function gmtJubilee(root:T.Group,a:number,b:number){
 buildBracelet(root,{lugToLug:47.56,bezelOD:40,thickness:12,lugW:20,claspW:16},a,b)
}
function buildBracelet(root:T.Group,spec:JubileeFit & Pick<DressSpec,'metal'>,a:number,b:number,style:'jubilee'|'oyster'|'president'='jubilee'){
 const jubilee=style==='jubilee',president=style==='president'
 const rows=jubilee?[-2,-1,0,1,2]:[-1,0,1]
 const edge=jubilee?2:1, centerShare=jubilee?.166:.434
 const satin=spec.metal?.satin??MAT.steelBrushedV
 const polish=spec.metal?.rim??MAT.flatMirror
 const halfL=spec.lugToLug/2
 const bOut=spec.bezelOD/2
 const capZ=spec.thickness-2.85
 for(const sign of [-1,1]){
  const p=groupAt(root); p.rotation.z=sign<0?pi:0
  const curve=wristCurve(a,b,halfL-2.25,3.75,1.65)
  const len=curve.getLength()
  const at=(s:number)=>curve.getPointAt(T.MathUtils.clamp(s/len,0,1))

  // Match the end piece to the number of rows and their individual widths.
  const elStartY=bOut-3.5
  const elEndY=halfL-1.92
  const totalW0=spec.lugW
  const cw0=totalW0*centerShare, ow0=(totalW0-(rows.length-2)*cw0-.04)/2
  for(const row of rows){
   const isOuter=abs(row)===edge
   const xPos=isOuter?(Math.sign(row)*(cw0*(edge-.5)+ow0*.5+.02)):(row*(cw0+.02))
   const w=isOuter?ow0:cw0
   // Smoothly curved top surface from lug deck height down to first articulating link
   const topSurf=grid(8,24,(u,v)=>{
    const y=T.MathUtils.lerp(elStartY,elEndY,v)
    const z=T.MathUtils.lerp(capZ-.36,4.85,pow(v,1.65))+(isOuter?0:.16)-.28*pow(abs(u*2-1),4)-.25*pow(v,9)
    return [xPos+(u-.5)*w,y,z]
   })
   put(p,topSurf,isOuter?satin:polish)
   // Solid 3D end-link core filling completely down to wrist clearance (zero see-through gaps!)
   box(p,isOuter?satin:spec.metal?.polish??MAT.steelMirror,xPos,(elStartY+elEndY)*.5,2.78,w,elEndY-elStartY,3.35,isOuter?.35:.65)
  }

  const pitch=jubilee?3.45:president?4.28:6.28
  const n=Math.max(10,Math.round(len/pitch)), step=len/n
  for(const row of rows){
   const isOuter=abs(row)===edge
   const stagger=isOuter||jubilee&&row===0?0:.50
   for(let i=-1;i<n;i++){
    const s0=Math.max(0,(i+stagger)*step), s1=min(len,(i+1+stagger)*step)
    if(s1-s0<.25)continue
    const from=at(s0), to=at(s1)
    const mid=from.clone().lerp(to,.5)
    const h=from.distanceTo(to)
    const taper=min(1,s0/42)
    const totalW=T.MathUtils.lerp(spec.lugW,spec.claspW,taper)
    const centerW=totalW*centerShare, outerW=(totalW-(rows.length-2)*centerW-.08)/2
    const xPos=isOuter?(Math.sign(row)*(centerW*(edge-.5)+outerW*.5+.04)):(row*(centerW+.03))
    const w=isOuter?outerW:centerW
    const o=groupAt(p,xPos,mid.y,mid.z+(isOuter?0:.14))
    o.rotation.x=atan2(to.z-from.z,to.y-from.y)
    if(jubilee)braceletLink(o,isOuter?satin:polish,w,h-(isOuter?.06:.04),isOuter?2.76:2.92,isOuter?.82:.96,isOuter?.34:.2)
    else braceletLink(o,isOuter?satin:polish,w,h-.06,president?3.03:3.18,president?.94:.68,president?.24:.35)
   }
  }
 }
}

function appliedCoronet(cr:T.Group,sc:number,mat:T.Material=MAT.flatMirror){
 for(let j=-2;j<=2;j++){
  const tipY=(1.02-j*j*.11)*sc
  const tipX=(j*.40)*sc
  const baseL=(j*.145-.082)*sc, baseR=(j*.145+.082)*sc, baseY=-.62*sc
  const ray=new T.Shape()
  ray.moveTo(baseL,baseY); ray.lineTo(tipX,tipY); ray.lineTo(baseR,baseY); ray.closePath()
  put(cr,new T.ExtrudeGeometry(ray,{depth:.26,bevelEnabled:true,bevelThickness:.04,bevelSize:.03,bevelSegments:2}),mat)
  coin(cr,mat,.115*sc,.02,.32,tipX,tipY)
 }
 // Solid sculpted oval crown base with dark recessed inner oval
 const baseOval=new T.Shape()
 baseOval.absellipse(0,-.68*sc,.44*sc,.26*sc,0,tau,false,0)
 const innerHole=new T.Path()
 innerHole.absellipse(0,-.72*sc,.27*sc,.10*sc,0,tau,true,0)
 baseOval.holes.push(innerHole)
 put(cr,new T.ExtrudeGeometry(baseOval,{depth:.26,bevelEnabled:true,bevelThickness:.04,bevelSize:.03,bevelSegments:2}),mat)
}

export function datejust(a:number,b:number,size:'36'|'41',smooth=false){
 return buildDress(a,b,DATEJUST_SPECS[size],smooth)
}
export function dayDate(a:number,b:number,size:'36'|'40'){
 return buildDress(a,b,dayDates[size],false)
}
function buildDress(a:number,b:number,spec:DressSpec,smooth:boolean){
 const dial=spec.metal?(spec.size===36?dials.champagne:dials.olive)
  :smooth?(spec.size===36?dials.silver:dials.black)
  :spec.size===36?dials.mint:dials.blue
 const root=new T.Group()
 const polish=spec.metal?.polish??MAT.steelMirror
 const rim=spec.metal?.rim??MAT.flatMirror
 const handMetal=spec.metal?.hand??MAT.handMetal
 const R=spec.dialRadius, halfW=spec.width/2, halfL=spec.lugToLug/2

 // 1. Slim, solid Oyster case body & slender mirror-polished lugs WITH solid inner walls
 const capZ=spec.thickness-2.85
 put(root,polar([
  [.01,0],[halfW*.68,0],[halfW*.84,1.2],[halfW*.96,2.4],[halfW,4.9],[halfW*.985,capZ],[.01,capZ]
 ]),polish)

 const tipOuter=spec.lugW/2+1.95
 for(const sy of [-1,1])for(const sx of [-1,1]){
  const lug=groupAt(root)
  const xIn=spec.lugW/2
  const edge=(y:number)=>T.MathUtils.lerp(halfW-.12,tipOuter,pow(min(1,y/halfL),1.94))
  const top=(y:number)=>{
   const t=min(1,y/halfL)
   return capZ-3.3*pow(t,2.38)-.62*pow(t,16)
  }
  const bot=(y:number)=>{
   const t=min(1,y/halfL)
   return 2.4-1.2*pow(t,2.0)
  }
  // Top lug surface clipped cleanly outside bezel
  put(lug,grid(14,48,(u,v)=>{
   const y=halfL*v
   const rClip=spec.bezelOD/2-.3
   const xMin=y<rClip?Math.max(xIn,Math.sqrt(rClip*rClip-y*y)):xIn
   const xOut=Math.max(xMin,edge(y))
   return [sx*T.MathUtils.lerp(xMin,xOut,u),sy*y,top(y)-.18*u*u-.26*pow(u,9)]
  }),polish)
  // Outer lug flank
  put(lug,grid(10,48,(u,v)=>{
   const y=halfL*v
   return [sx*(edge(y)+.12*sin(pi*u)),sy*y,T.MathUtils.lerp(top(y)-.44,bot(y),u)]
  }),polish)
  // SOLID inner lug wall at x = ±lugW/2 (eliminates all see-through gaps beside the end-link!)
  put(lug,grid(4,48,(u,v)=>{
   const y=halfL*v
   return [sx*xIn,sy*y,T.MathUtils.lerp(bot(y),top(y),u)]
  }),polish)
  // Underside of lug
  put(lug,grid(8,48,(u,v)=>{
   const y=halfL*v
   return [sx*T.MathUtils.lerp(xIn,edge(y),u),sy*y,bot(y)]
  }),polish)
  // Lug tip cap
  put(lug,grid(8,6,(u,v)=>[sx*T.MathUtils.lerp(xIn,tipOuter,u),sy*halfL,T.MathUtils.lerp(top(halfL)-.18*u*u-.26*pow(u,9),bot(halfL),v)]),polish)
 }

 // Twinlock fluted crown at 3 o'clock
 const crown=groupAt(root,halfW-.25,0,spec.thickness*.48); crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.15,0],[2.45,.45],[2.45,2.2],[2.18,2.49]],28,.15),polish)
 put(crown,polar([[2.18,2.45],[2.09,2.54],[1.94,2.59],[0,2.59]]),rim)
 const stamp=groupAt(crown,0,.28,2.6)
 stamp.scale.z=.44
 appliedCoronet(stamp,1.19,rim)
 box(crown,polish,0,-1.34,2.66,1.32,.18,.13,.055)

 if(smooth)polishedBezel(root,spec)
 else buildFlutedBezel(root,spec)

 // Keep the calendar disc behind a physical opening.
 const dialZ=spec.thickness-2.50
 const p=groupAt(root,0,0,dialZ)
 if(spec.metal)calendar(p,R,getDjDial(spec,dial),rim)
 else put(p,new T.CircleGeometry(R*1.03,256),getDjDial(spec,dial)).receiveShadow=true
 put(p,polar([[R*.985,.01],[R*1.012,2.05]]),spec.metal?.rehaut??inner)

 for(let i=0;i<12;i++){
  if(i===3)continue
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i===0){
   // Sculpted 3D applied white-gold Rolex Coronet at 12 o'clock (solid tapered rays + pearls + oval base)
   const cr=groupAt(holder,0,R*(spec.metal?.57:.751),.06)
   const sc=R*.109
   appliedCoronet(cr,sc,rim)
   continue
  }
  if(spec.metal){
   dayDateMarker(holder,i,R,handMetal,spec.size===36)
   continue
  }
  const len=i===6?R*.218:R*.251
  const w=R*.080
  box(holder,handMetal,0,R*.743,.22,w,len,.42,.06)
  box(holder,MAT.lumeBlue,0,R*.743,.43,w*.60,len*.86,.06,.02)
 }

 // The precious-metal references have solid, pitched hands without lume.
 const hour=groupAt(p,0,0,.74,(spec.metal||smooth?55.5:58)*pi/180)
 const minute=groupAt(p,0,0,spec.metal?1.20:1.16,-(spec.metal||smooth?54:60)*pi/180)
 if(spec.metal){
  ridgedStroke(hour,polish,0,R*.224,R*.775,R*.076)
  ridgedStroke(minute,polish,0,R*.377,R*1.02,R*.056)
 }else{
  box(hour,handMetal,0,R*.24,.08,R*.078,R*.62,.16,.035)
  box(hour,MAT.lumeBlue,0,R*.28,.165,R*.042,R*.40,.045,.012)
  box(minute,handMetal,0,R*.39,.08,R*.062,R*.97,.15,.03)
  box(minute,MAT.lumeBlue,0,R*.43,.16,R*.034,R*.66,.045,.012)
 }

 const seconds=groupAt(p,0,0,spec.metal?1.71:1.56,2.45)
 seconds.name='seconds-hand'
 seconds.userData.baseAngle=seconds.rotation.z
 box(seconds,handMetal,0,R*.295,.05,R*.018,R*1.29,.08,.015)
 coin(p,handMetal,R*.050,.46,1.22)

 coin(p,handMetal,R*.033,spec.metal?1.81:1.68,.075)
 coin(p,MAT.darkVoid,R*.013,spec.metal?1.885:1.755,.025)

 // Flat sapphire crystal
 put(p,polar([[R*1.012,2],[R*1.012,2.34],[R*1.004,2.49],[R,2.50],[0,2.50]]),MAT.crystal).renderOrder=1

 // 2.5x parallax Cyclops lens dome at 3 o'clock with subtle bright optical rim
 const dateX=R*(spec.metal?.683:.665)
 const lens=groupAt(p,dateX,0,2.51)
 const lw=R*.198, lh=R*.153
 const dome=grid(96,28,(u,v)=>{
  const t=u*tau, k=sin(v*pi/2)
  return [lw*k*Math.sign(cos(t))*pow(abs(cos(t)),.64),lh*k*Math.sign(sin(t))*pow(abs(sin(t)),.64),1.05*cos(v*pi/2)]
 })
 const ap=new T.Shape()
 for(let i=0;i<96;i++){
  const j=28*97+i
  const x=dome.attributes.position.getX(j), y=dome.attributes.position.getY(j)
  if(i===0)ap.moveTo(x,y); else ap.lineTo(x,y)
 }
 put(lens,new T.ShapeGeometry(ap),dial.lens)
 put(lens,dome,MAT.crystal).renderOrder=2

 buildBracelet(root,spec,a,b,spec.metal?'president':smooth?'oyster':'jubilee')

 return root
}
