import * as T from 'three'
import {oyster} from '../../bracelet-styles.ts'
import {engraving,fold} from '../../clasp.ts'
import type {ClaspStyle} from '../../clasp.ts'
import {buildLugs,traced} from '../../case.ts'
import {ridged} from '../../day-date.ts'
import {inscription,signature} from '../../dial-print.ts'
import {box,chamfered,coin,flutes,grid,groupAt,handAt,polar,put} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import {MAT,adaptLight,canvasTex,dialCanvas,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {appliedCoronet,coronet,gasket,wordmarkAt} from '../../brands/rolex.ts'
import {fitBand} from '../../wrist.ts'
import type {Models} from '../../index.ts'

const {PI:pi,pow,min,tan}=Math
const {lerp}=T.MathUtils
const polish=metal('steel','polish'),satin=metal('steel','satin'),handMetal=metal('steel','hand')

type Line=[string,number,number,number,number]
interface OPSpec {
 id:string
 lugToLug:number
 thickness:number
 sides:Pair[]
 bezel:number
 lip:number
 lugW:number
 claspW:number
 crown:{r:number;len:number;cap:number;coronet:number}
 dial:{
  radius:number
  ring:number
  crystal:number
  bg:[string,string,string]
  ink:string
  crown:Pair
  rolex:[number,number,number]
  lines:Line[]
  track:Pair
  square:number
  swiss:[number,number,number,number,number]
  single:{radius:number;length:number;width:number}
  dbl:{radius:number;length:number;width:number;gap:number}
  hands:{hour:number;minute:number;seconds:number;tail:number;hrTail:number;mnTail:number;hrW:Pair;mnW:Pair;lumeFrom:number;lumeW:Pair;hrA:number;mnA:number;scA:number}
 }
}

// Rolex Oyster Perpetual 36 (126000-0006, Turquoise blue lacquer) & 41 (134300-0004, Green lacquer).
// Measured in mm on Rolex's upright-c (3969x5906) and raw-dial (1500x1500) photos.
const OP:Record<'36'|'41',OPSpec>={
 '36':{
  id:'36',lugToLug:43.2,thickness:11.6,bezel:17.65,lip:15.54,lugW:20,claspW:15.5,
  sides:[
   [0,18.00],[2,17.90],[4,17.63],[6,17.18],[8,16.62],[10,15.95],
   [12,15.20],[14,14.46],[16,13.73],[18,13.02],[20,12.35],[21.2,11.88],[21.6,11.35]
  ],
  crown:{r:2.98,len:1.65,cap:2.65,coronet:1.25},
  dial:{
   radius:13.88,ring:14.58,crystal:15.48,
   bg:['#abe3ea','#9edbe2','#8fd3dc'],ink:'#141819',
   crown:[12.35,3.55],rolex:[-6.87,5.15,.78],
   lines:[
    ['OYSTER PERPETUAL',-5.76,9.28,.59,17],
    ['SUPERLATIVE CHRONOMETER',5.63,9.49,.59,17],
    ['OFFICIALLY CERTIFIED',6.53,7.29,.59,17]
   ],
   track:[13.48,12.76],square:.65,swiss:[13.12,.118,1.72,.38,.35],
   single:{radius:10.87,length:3.06,width:1.04},
   dbl:{radius:10.68,length:3.60,width:1.00,gap:.08},
   hands:{hour:8.08,minute:12.36,seconds:12.64,tail:4.08,hrTail:2.44,mnTail:2.46,hrW:[1.24,.96],mnW:[1.18,.88],lumeFrom:4.10,lumeW:[.46,.40],hrA:54.3,mnA:-62.22,scA:173.75}
  }
 },
 '41':{
  id:'41',lugToLug:46.5,thickness:11.7,bezel:19.52,lip:16.98,lugW:21,claspW:16,
  sides:[
   [0,19.73],[2,19.64],[4,19.32],[6,18.83],[8,18.23],[10,17.56],
   [12,16.84],[14,16.11],[16,15.34],[18,14.59],[20,13.83],[22,13.08],[23.25,12.48]
  ],
  crown:{r:3.50,len:2.05,cap:3.24,coronet:1.48},
  dial:{
   radius:15.28,ring:15.94,crystal:16.92,
   bg:['#007442','#00673a','#005630'],ink:'#f8faf9',
   crown:[13.45,3.63],rolex:[-6.71,5.66,.87],
   lines:[
    ['OYSTER PERPETUAL',-5.55,10.16,.62,18],
    ['SUPERLATIVE CHRONOMETER',5.44,9.58,.59,17],
    ['OFFICIALLY CERTIFIED',6.35,7.38,.59,17]
   ],
   track:[14.88,14.07],square:.80,swiss:[14.44,.116,1.90,.44,.35],
   single:{radius:11.48,length:3.91,width:1.28},
   dbl:{radius:11.45,length:4.36,width:1.26,gap:-.02},
   hands:{hour:9.21,minute:14.25,seconds:14.50,tail:4.00,hrTail:2.78,mnTail:2.68,hrW:[1.56,1.04],mnW:[1.48,.95],lumeFrom:4.90,lumeW:[.50,.44],hrA:53.6,mnA:-63.6,scA:173.6}
  }
 }
}

// Keep specular reflections exclusively on the sapphire crystal so the green lacquer stays deeply saturated.
const dialCache=new Map<string,T.MeshLambertMaterial>()
function dialMaterial(spec:OPSpec){
 let m=dialCache.get(spec.id)
 if(m)return m
 const {dial}=spec
 const [far,near]=dial.track,mid=(far+near)/2
 m=adaptLight(new T.MeshLambertMaterial({color:0xffffff,map:dialCanvas(3072,dial.radius,c=>{
  const g=c.createRadialGradient(-4,-5,0,0,0,dial.radius*1.08)
  g.addColorStop(0,dial.bg[0]);g.addColorStop(.55,dial.bg[1]);g.addColorStop(1,dial.bg[2])
  c.fillStyle=g;c.fillRect(-dial.radius,-dial.radius,dial.radius*2,dial.radius*2)

  c.fillStyle=c.strokeStyle=dial.ink
  const line=([text,y,w,h,weight]:Line)=>{
   const stroke=h*weight/(100+weight)
   inscription(c,text,y,w-stroke,h-stroke,weight)
  }
  // 60-minute track: crisp white squares at 5-minute marks (except 6h), slim ticks at 1-minute marks (omitting 29..31 for SWISS MADE).
  for(let i=0;i<60;i++){
   if(i>=29&&i<=31)continue
   c.save();c.rotate(i*pi/30)
   if(i%5===0)c.fillRect(-dial.square/2,-mid-dial.square/2,dial.square,dial.square)
   else c.fillRect(-.0775,-far,.155,far-near)
   c.restore()
  }
  wordmarkAt(c,...dial.rolex)
  dial.lines.forEach(line)
  // 6 o'clock SWISS [coronet] MADE centered cleanly between the 28- and 32-minute ticks.
  const [swR,swAng,swW,swH,swC]=dial.swiss
  coronet(c,0,swR,swC)
  for(const side of [-1,1]){
   c.save();c.rotate(-side*swAng)
   line([side<0?'SWISS':'MADE',swR,swW,swH,18])
   c.restore()
  }
 })}))
 m.userData.shared=true
 dialCache.set(spec.id,m)
 return m
}

// Brighter polished-silver engraved ROLEX rehaut matching the OP 41 upright studio photos.
const opRehaut=once(()=>sharedStd({
 side:T.DoubleSide,metalness:.22,roughness:.34,envMapIntensity:.78,
 map:canvasTex(8192,192,c=>{
  const g=c.createLinearGradient(0,0,0,192)
  g.addColorStop(0,'#e0e3e6');g.addColorStop(.2,'#bec1c6');g.addColorStop(.85,'#989ba1');g.addColorStop(1,'#6a6d73')
  c.fillStyle=g;c.fillRect(0,0,8192,192)
  c.fillStyle='#f0f2f4'
  for(let i=0;i<60;i++){
   if(!i){coronet(c,0,92,48);coronet(c,8192,92,48)}
   else signature(c,'ROLEX'[(i+4)%5],8192*i/60,94,53,62)
  }
 })
}))

// All-brushed Oysterclasp matching the OP 41 Oyster bracelet (wide satin center panel + stamped coronet).
const opClaspStamp=once(()=>engraving(4.6,4.6,c=>{
 c.fillStyle='#4b4d51'
 coronet(c,0,.06,1.58)
}))
const opClasp:ClaspStyle={half:14.3,build(space){
 const w=space.width/2+.4,c=w*.72,{top}=space,low=space.low+.5
 const joint=8,end=15.2,arch=(x:number)=>joint+1.15*(1-(x/c)**2)
 const cover=space.piece('clasp-cover',12,-end,top,-1.5)
 cover.tile({x:[-w+.3,w-.3],s:[joint-.4,joint+1.4],top:top+.18,low:low+.04,face:satin,edge:polish,bevel:.1})
 for(const side of [-1,1]){
  cover.tile({x:side<0?[-w,-c]:[c,w],s:[-end,joint-.06],top:top+.5,low,face:satin,edge:polish})
  cover.tile({x:side<0?[-w,-c]:[c,w],s:[joint+.06,end],top:top+.5,low,face:satin,edge:polish})
 }
 cover.tile({x:[-c,c],s:[-end,x=>arch(x)-.06],top:top+.9,low,face:satin,edge:polish,bevel:.28})
 cover.tile({x:[-c,c],s:[x=>arch(x)+.08,end],top:top+.9,low,face:satin,edge:polish,bevel:.28})
 cover.decal(opClaspStamp(),4.6,4.6,4.9,top+.9)
 cover.done()
 fold(space,[end*.4,1.3],[-end*.88,.9],[end*.88,.5])
}}

/** Smooth convex dome easing from steep at outer bezel rim to nearly flat at crystal lip. */
function dome(outer:number,inner:number,low:number,high:number){
 const n=24,steep=1.18,flat=.16,points:Pair[]=[[outer,0]]
 for(let i=1;i<=n;i++){
  const [r,z]=points[i-1],run=(outer-inner)/n
  points.push([r-run,z+run*tan(steep+(flat-steep)*(i-.5)/n)])
 }
 const rise=points[n][1]
 return points.map(([r,z]):Pair=>[r,low+(high-low)*z/rise])
}

/** Solid Oystersteel fluted screw-down Rolex caseback with satin outer flange and circular brushed center. */
function oysterBack(root:T.Group,halfW:number){
 const s=halfW/19.73,rim=halfW-.45,centerR=11.4*s
 const centre=put(root,new T.CircleGeometry(centerR,288),satin)
 centre.rotation.set(0,pi,.4)
 // Outward/downward-facing polished taper from tool teeth down to brushed flat center.
 put(root,polar([[14.35*s,1.06],[14.28*s,.97],[centerR+.08,.02],[centerR,0]]),polish)
 flutes(root,144,[
  {valley:[14.35*s,1.06],ridge:[14.35*s,1.06]},
  {valley:[15.00*s,1.43],ridge:[15.52*s,1.43]},
  {valley:[15.00*s,1.93],ridge:[15.52*s,1.93]}
 ],polish)
 // Polished outer case rim transition + satin-brushed flat ring outside the fluted teeth.
 put(root,polar([[rim,2.4],[rim-.25,2.16],[rim-.45,2.08]]),polish)
 put(root,polar([[rim-.45,2.08],[15.95*s,1.92],[15.88*s,1.89],[14.90*s,1.89]]),satin)
 return rim
}

function buildOP(a:number,b:number,spec:OPSpec){
 const {dial}=spec
 const root=new T.Group()
 const halfW=spec.sides[0][1],halfL=spec.lugToLug/2,capZ=spec.thickness-2.85
 const edge=traced(spec.sides)
 const lugBot=(y:number)=>2.4-1.2*(y/halfL)**2

 // Solid Oystersteel case body with fluted screw-down back, polished flanks, and brushed lug tops & undersides.
 const rim=oysterBack(root,halfW)
 put(root,polar([[dial.crystal-.52,capZ],[halfW*.985,capZ],[halfW,4.9],[rim,2.4]]),polish)

 const lugTop=(y:number)=>{
  const t=min(1,y/halfL)
  return capZ-3.3*pow(t,2.38)-.62*pow(t,16)
 }
 buildLugs(root,{
  inner:spec.lugW/2,length:halfL,clip:spec.bezel-.3,
  edge,top:lugTop,bottom:lugBot,
  bevel:.18,fall:.24,face:satin,flank:polish
 })
 // Satin-brushed lug undersides facing the wrist (matching Rolex caseback photos).
 const y0=Math.sqrt(Math.max(0,rim*rim-(spec.lugW/2)**2))-.3
 for(const sx of [-1,1])for(const sy of [-1,1]){
  put(root,grid(6,14,(u,v)=>{
   const uu=sx*sy>0?1-u:u
   const y=lerp(y0,halfL-.12,v)
   const inner=Math.max(spec.lugW/2+.04,y<rim?Math.sqrt(Math.max(0,rim*rim-y*y)):spec.lugW/2+.04)
   const outer=Math.max(inner+.02,edge(y)-.18)
   return [sx*lerp(inner,outer,uu),sy*y,lugBot(y)-.015]
  }),satin)
 }

 // Twinlock crown with coronet & Oystersteel dash.
 const {r:cr,len:clen,cap:ccap,coronet:csize}=spec.crown,cs=cr/3.50
 const crown=groupAt(root,halfW-.25,0,spec.thickness*.48);crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[cr*.82,0],[cr*.82,.36]]),polish)
 const rib=(rad:number,z:number,rise=0)=>({valley:[rad-.34*cs,z+rise] as Pair,ridge:[rad,z] as Pair})
 flutes(crown,24,[rib(cr*.95,.34,-.12),rib(cr,.56,-.2),rib(cr,clen,.2),rib(cr*.95,clen+.18,.12)],polish)
 put(crown,polar([[cr*.88,clen+.06],[cr*.92,clen+.38],[cr*.89,clen+.68],[cr*.80,ccap-.18],[cr*.64,ccap-.04],[0,ccap]]),polish)
 const stamp=groupAt(crown,0,.32*cs,ccap-.04)
 stamp.scale.z=.6
 appliedCoronet(stamp,csize,polish)
 box(crown,polish,0,-1.42*cs,ccap+.04,1.72*cs,.28*cs,.15,.08)

 // Smooth mirror-polished domed bezel (inside-out winding so normals face outward/upward).
 const bz=spec.thickness-2.92,{lip,bezel}=spec
 const domePts=dome(bezel,lip+.34,bz+.68,bz+2.42).reverse()
 put(root,polar([
  [lip-.06,bz+.28],[lip-.06,bz+2.28],[lip,bz+2.34],[lip+.16,bz+2.40],
  ...domePts,[bezel,bz+.12],[bezel-.18,bz]
 ]),polish)

 // Glossy green lacquer dial, engraved ROLEX rehaut, gasket, and Chromalight markers.
 const dialZ=spec.thickness-2.5
 const p=groupAt(root,0,0,dialZ)
 put(p,new T.CircleGeometry(dial.radius+.04,256),dialMaterial(spec)).receiveShadow=true
 put(p,polar([[dial.radius-.02,-.02],[dial.ring,1.80]]),opRehaut())
 put(p,polar([[dial.ring,1.80],[dial.ring+.06,1.94],[dial.ring+.34,1.98],[dial.ring+.40,1.86],[dial.crystal,1.90]]),gasket)

 // Applied 12 o'clock 18k white gold Rolex coronet (translate geometry in Y so handMetal's normal tilt catches the softbox).
 const [crownTop,crownHeight]=dial.crown,cScale=crownHeight/2.075,crownY=crownTop-1.135*cScale
 const crownGroup=groupAt(p,0,0,.05)
 appliedCoronet(crownGroup,cScale,handMetal)
 crownGroup.traverse(o=>{if(o instanceof T.Mesh)o.geometry.translate(0,crownY,0)})

 // Applied 18k white gold hour markers: double batons at 3, 6, 9; single batons at 1, 2, 4, 5, 7, 8, 10, 11.
 const {single,dbl}=dial
 for(let i=1;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i%3===0){
   const off=(dbl.width+dbl.gap)/2
   for(const sx of [-1,1]){
    const bar=groupAt(holder,sx*off,0,0)
    chamfered(bar,handMetal,dbl.radius,dbl.width,dbl.length,.44,.10)
    box(bar,MAT.lumeBlue,0,dbl.radius,.42,dbl.width-.30,dbl.length-.24,.07,.025)
   }
   // Flush metal bridge joining the twin bars so no dark V-groove forms down the seam.
   box(holder,handMetal,0,dbl.radius,dbl.gap>.04?.15:.21,dbl.gap>.04?.16:.24,dbl.length-.06,dbl.gap>.04?.30:.42,.02)
  }else{
   chamfered(holder,handMetal,single.radius,single.width,single.length,.44,.10)
   box(holder,MAT.lumeBlue,0,single.radius,.42,single.width-.24,single.length-.24,.07,.025)
  }
 }

 // Tapered 18k white gold baton hands with central ridge and recessed Chromalight lume strips.
 const {hands}=dial
 const blade=(parent:T.Object3D,from:number,to:number,[wTail,wTip]:Pair,edge:number,crest:number)=>
  ridged(parent,handMetal,[[-wTail/2,from],[wTail/2,from],[wTip/2,to],[-wTip/2,to]],edge,crest)
 const hour=handAt(p,'hour',.74,hands.hrA*pi/180)
 const minute=handAt(p,'minute',1.14,hands.mnA*pi/180)
 blade(hour,-hands.hrTail,hands.hour,hands.hrW,.04,.29)
 blade(minute,-hands.mnTail,hands.minute,hands.mnW,.04,.26)
 const lume=(hand:T.Object3D,from:number,to:number,w:number)=>box(hand,MAT.lumeBlue,0,(from+to)/2,.21,w,to-from,.12,.02)
 lume(hour,hands.lumeFrom,hands.hour-.95,hands.lumeW[0])
 lume(minute,hands.lumeFrom,hands.minute-1.00,hands.lumeW[1])
 coin(p,handMetal,.94,.60,.20);coin(p,handMetal,.90,1.05,.17)

 const seconds=handAt(p,'seconds',1.56,hands.scA*pi/180)
 ridged(seconds,handMetal,[[-.38,-hands.tail],[.38,-hands.tail],[.27,0],[-.27,0]],.03,.19)
 ridged(seconds,handMetal,[[-.27,0],[.27,0],[.11,hands.seconds],[-.11,hands.seconds]],.03,.14)
 put(p,polar([[0,1.81],[.30,1.80],[.62,1.76],[.72,1.70],[.72,1.50]]),handMetal)
 coin(p,polish,.22,1.80,.04)

 // Flat sapphire crystal (no Cyclops; top at z = 11.70 mm).
 const rimC=dial.crystal
 put(p,polar([[rimC,2.0],[rimC,2.30],[rimC-.05,2.42],[rimC-.16,2.50],[0,2.50]]),MAT.crystal).renderOrder=1

 // All-brushed Oystersteel Oyster bracelet (21 mm tapering to 16 mm) with brushed folding Oysterclasp.
 const fit={top:lugTop,startY:halfL-1.1,startZ:2.7,width:spec.lugW,claspWidth:spec.claspW,from:dial.crystal-1.5}
 fitBand(root,a,b,(band,a,b)=>oyster(band,a,b,fit,opClasp,false))
 return root
}

export const models:Models={
 'rolex-oyster-perpetual-36':(a,b)=>buildOP(a,b,OP['36']),
 'rolex-oyster-perpetual-41':(a,b)=>buildOP(a,b,OP['41'])
}
