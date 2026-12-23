import * as T from 'three'
import {riveted} from './bracelet-styles.ts'
import {buildLugs} from './case.ts'
import {inscription} from './dial-print.ts'
import {box,coin,grid,groupAt,polar,put,slab,tau} from './geometry.ts'
import {MAT,canvasTex,sharedStd} from './materials.ts'
import {fitBand} from './wrist.ts'

const {sin,cos,PI:pi}=Math

interface BlackBaySpec {
 variant: '58'|'54'
 width: number
 lugToLug: number
 thickness: number
 bezelOD: number
 dialRadius: number
 lugW: number
 claspW: number
 hasRedTriangle: boolean   // BB58 has red 12h triangle & gilt bezel; BB54 has monochrome silver bezel
 hasSnowflakeSec: boolean  // BB58 has snowflake seconds; BB54 has lollipop seconds
}

// Official Tudor Black Bay 58 (M79030N, 39mm) & Black Bay 54 (M79000N, 37mm)
const BLACKBAY_SPECS:Record<'58'|'54',BlackBaySpec>={
 '58':{variant:'58',width:39.0,lugToLug:47.75,thickness:11.9,bezelOD:39.0,dialRadius:14.7,lugW:20.0,claspW:16.0,hasRedTriangle:true,hasSnowflakeSec:true},
 '54':{variant:'54',width:37.0,lugToLug:45.8,thickness:11.2,bezelOD:37.0,dialRadius:14.0,lugW:20.0,claspW:16.0,hasRedTriangle:false,hasSnowflakeSec:false}
}

const bbDialCache=new Map<string,T.Material>()
function getBbDial(spec:BlackBaySpec){
 if(bbDialCache.has(spec.variant))return bbDialCache.get(spec.variant)!
 const R=spec.dialRadius, S=2048, half=S/2, sc=half/(R*1.04)
 const tex=canvasTex(S,S,c=>{
  c.translate(half,half); c.scale(sc,sc)
  // Matte grained vintage black dial
  const bg=c.createRadialGradient(-3,-4,0,0,0,R*1.05)
  bg.addColorStop(0,'#17171a'); bg.addColorStop(1,'#09090c')
  c.fillStyle=bg; c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)

  // Tudor closed gilt railroad minute track
  c.strokeStyle='#dfc080'; c.lineWidth=.085
  c.beginPath(); c.arc(0,0,R*.955,0,tau); c.stroke()
  c.fillStyle='#dfc080'
  for(let i=0;i<60;i++){
   if(i>=28&&i<=32)continue
   c.save(); c.rotate(i*pi/30)
   const major=i%5===0
   c.fillRect(major?-.085:-.048,-R*.955,major?.17:.096,major?1.02:.72)
   c.restore()
  }

  // gilt dial typography
  c.fillStyle='#e2c384'; c.textAlign='center'; c.textBaseline='middle'
  // Tudor shield emblem at 12
  c.save(); c.translate(0,-R*.503)
  c.beginPath(); c.moveTo(-.67,-.73); c.lineTo(0,-.64); c.lineTo(.67,-.73)
  c.bezierCurveTo(.66,.23,.6,.46,0,.78)
  c.bezierCurveTo(-.6,.46,-.66,.23,-.67,-.73)
  c.closePath(); c.lineWidth=.105; c.stroke()
  c.fillRect(-.48,-.48,.96,.14); c.fillRect(-.075,-.45,.15,.96); c.restore()
  inscription(c,'TUDOR',-R*.367,R*.338,R*.070,20)
  inscription(c,'GENEVE',-R*.290,R*.246,R*.040,14)
  inscription(c,'200m : 660ft',R*.354,R*.404,R*.052,14)
  inscription(c,'CHRONOMETER',R*.430,R*.435,R*.043,15)
  inscription(c,'OFFICIALLY CERTIFIED',R*.496,R*.636,R*.040,15)
  for(const sign of [-1,1]){
   c.save(); c.rotate(-sign*.107)
   inscription(c,sign<0?'SWISS':'MADE',R*.918,R*.15,R*.030,14)
   c.restore()
  }
 })
 const m=sharedStd({map:tex,roughness:.74,metalness:.10,envMapIntensity:.28})
 bbDialCache.set(spec.variant,m)
 return m
}

const bbBezelCache=new Map<string,T.Material>()
function getBbBezel(spec:BlackBaySpec){
 if(bbBezelCache.has(spec.variant))return bbBezelCache.get(spec.variant)!
 const bOut=spec.bezelOD/2-.55
 const tex=canvasTex(2048,2048,c=>{
  const half=1024, sc=half/bOut
  c.translate(half,half); c.scale(sc,sc)
  c.fillStyle='#101114'; c.fillRect(-20,-20,40,40)
  const ink=spec.hasRedTriangle?'#dfc07e':'#e6eaef'
  const rMid=(bOut+spec.dialRadius*1.02)*.5
  // Compact sharp 12 o'clock inverted triangle
  c.fillStyle=spec.hasRedTriangle?'#a31c24':'#e6eaef'
  c.beginPath(); c.moveTo(-1.66,-bOut+.25); c.lineTo(1.66,-bOut+.25); c.lineTo(0,-spec.dialRadius*1.04); c.closePath(); c.fill()

  c.fillStyle=ink; c.textAlign='center'; c.textBaseline='middle'
  for(let i=1;i<60;i++){
   if(!spec.hasRedTriangle && i%5!==0)continue // BB54 omits 1-15 minute hash marks
   if(i>15 && i%5!==0)continue
   const ang=(i/60)*tau-pi/2
   c.save(); c.translate(cos(ang)*rMid,sin(ang)*rMid); c.rotate(ang+pi/2)
   if(i%10===0){
    inscription(c,String(i),0,2.61,2.31,10)
   }else if(i%5===0){
    c.fillRect(-.39,-1.31,.78,2.62)
   }else{
    c.fillRect(-.14,-.70,.28,1.40)
   }
   c.restore()
  }
 })
 const m=sharedStd({map:tex,roughness:.38,metalness:.20,envMapIntensity:.48})
 bbBezelCache.set(spec.variant,m)
 return m
}

export function blackbay(a:number,b:number,variant:'58'|'54'){
 const spec=BLACKBAY_SPECS[variant]
 const root=new T.Group()
 const R=spec.dialRadius, halfW=spec.width/2, halfL=spec.lugToLug/2

 // Vintage slab-sided Tudor case (brushed tops, mirror flanks & beveled chamfers, NO crown guards)
 put(root,polar([
  [.01,0],[halfW*.68,0],[halfW*.84,1.2],[halfW*.96,2.4],[halfW,4.8],[halfW*.98,spec.thickness-3.3],[.01,spec.thickness-3.3]
 ]),MAT.steel)

 const lugTop=(y:number)=>{
  const t=Math.min(1,y/halfL)
  return spec.thickness-3.4-3.8*t**2.1-.45*t**14
 }
 buildLugs(root,{
  inner:spec.lugW/2,length:halfL,clip:spec.bezelOD/2-.4,
  edge:y=>T.MathUtils.lerp(halfW,spec.lugW/2+2.3,Math.min(1,y/halfL)**1.55),
  top:lugTop,bottom:y=>2.5-1.2*(y/halfL)**2,
  bevel:.55,fall:0,belly:.05,face:MAT.steelSatin,flank:MAT.steel
 })

 // Big unprotected coin-edge crown at 3 o'clock
 const crown=groupAt(root,halfW-.2,0,spec.thickness*.48); crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.6,0],[2.6,.9],[3.15,1.1],[3.15,3.4],[2.7,3.8]],30,.15),MAT.steel)

 if(variant==='54')crown.scale.set(.85,.85,.83)
 put(crown,polar([[2.7,3.75],[2.55,3.87],[2.43,3.9],[2.36,3.85],[0,3.85]]),MAT.steel)
 // Embossed Tudor rose on the crown end.
 for(let i=0;i<5;i++){
  const petal=groupAt(crown,0,0,3.92,i*tau/5)
  const loop=put(petal,new T.TorusGeometry(.61,.085,8,32),MAT.steel,0,1.04)
  loop.scale.y=1.23
 }
 coin(crown,MAT.steel,.48,3.89,.12)

 // Coin-edge dive bezel with matte aluminum insert & luminous pip at 12
 const bOut=spec.bezelOD/2
 const zBez=spec.thickness-3.3
 put(root,polar([[bOut-.42,zBez],[bOut-.08,zBez+.20],[bOut,zBez+.36],[bOut,zBez+1.78],[bOut-.08,zBez+1.96],[bOut-.32,zBez+2.16]],120,.105),MAT.steel)
 const seat=R*1.02
 put(root,polar([[bOut-.38,zBez+2.04],[bOut-.32,zBez+2.21],[bOut-.5,zBez+2.32],
  [bOut-.55,zBez+2.32],[bOut-.55,zBez+2.26],[seat,zBez+2.58],
  [seat,zBez+2.69],[seat-.12,zBez+2.71],[seat-.22,zBez+2.61],[seat-.22,zBez+2.23]]),MAT.steel)
 const insertRing=polar([[seat,zBez+2.62],[bOut-.55,zBez+2.30]])
 const iPos=insertRing.attributes.position, iUv=insertRing.attributes.uv
 const rScale=bOut-.55
 for(let i=0;i<iPos.count;i++) iUv.setXY(i,iPos.getX(i)/(rScale*2)+.5,iPos.getY(i)/(rScale*2)+.5)
 put(root,insertRing,getBbBezel(spec))
 // 12 o'clock luminous pip
 coin(root,spec.hasRedTriangle?MAT.gilt:MAT.steel,.81,zBez+2.35,.39,0,(bOut-.55+R*1.02)*.5)
 coin(root,MAT.creamLume,.58,zBez+2.74,.14,0,(bOut-.55+R*1.02)*.5)

 // Matte black gilt dial + applied gilt-rimmed markers + Snowflake hands + domed sapphire
 const dialZ=spec.thickness-3.0
 const p=groupAt(root,0,0,dialZ)
 put(p,new T.CircleGeometry(R*1.03,256),getBbDial(spec)).receiveShadow=true
 put(p,polar([[R*.985,.01],[seat-.22,2.1]]),MAT.steelSatin)

 // Applied gilt-rimmed hour indices (triangle at 12, batons at 3/6/9, circles elsewhere)
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i===0){
   slab(holder,[[-1.45,R*.83],[1.45,R*.83],[0,R*.58]],MAT.giltHand,.04,.34,.05)
   slab(holder,[[-1.12,R*.81],[1.12,R*.81],[0,R*.62]],MAT.creamLume,.39,.05,.02)
  }else if(i%3===0){
   box(holder,MAT.giltHand,0,R*.72,.20,1.45,3.85,.38,.08)
   box(holder,MAT.creamLume,0,R*.72,.40,1.09,3.51,.06,.02)
  }else{
   coin(holder,MAT.giltHand,1.22,.04,.34,0,R*.75)
   coin(holder,MAT.creamLume,1.03,.38,.07,0,R*.75)
  }
 }

 // Gilt Tudor Snowflake hour hand (~10:10)
 const hour=groupAt(p,0,0,.72,58*pi/180)
 slab(hour,[[-.42,-.5],[-.45,4.2],[-1.75,5.9],[0,7.7],[1.75,5.9],[.45,4.2],[.42,-.5]],MAT.giltHand,0,.14,.04)
 slab(hour,[[-.22,.8],[-.24,4.2],[-1.28,5.9],[0,7.15],[1.28,5.9],[.24,4.2],[.22,.8]],MAT.creamLume,.15,.04,.01)

 // Gilt baton minute hand (~10:10)
 const minute=groupAt(p,0,0,1.16,-58*pi/180)
 box(minute,MAT.giltHand,0,R*.427,.08,1.04,R*.94,.14,.03)
 box(minute,MAT.creamLume,0,R*.48,.155,.62,R*.72,.04,.01)

 // Seconds hand: Snowflake diamond on BB58, vintage lollipop circle on BB54
 const seconds=groupAt(p,0,0,1.60,2.42)
 seconds.name='seconds-hand'
 seconds.userData.baseAngle=seconds.rotation.z
 box(seconds,MAT.giltHand,0,R*.28,.05,.235,R*1.31,.08,.015)
 if(spec.hasSnowflakeSec){
  const sq=box(seconds,MAT.giltHand,0,R*.52,.07,1.45,1.45,.12,.03); sq.rotation.z=pi/4
  const sqL=box(seconds,MAT.creamLume,0,R*.52,.13,1.0,1.0,.05,.01); sqL.rotation.z=pi/4
 }else{
  coin(seconds,MAT.giltHand,.72,.02,.12,0,R*.52)
  coin(seconds,MAT.creamLume,.52,.14,.04,0,R*.52)
 }
 box(seconds,MAT.giltHand,0,-R*.29,.06,.42,R*.17,.11,.045)
 coin(p,MAT.giltHand,.88,.44,1.24)
 coin(p,MAT.giltHand,.58,1.68,.095)
 coin(p,MAT.darkVoid,.16,1.775,.028)

 // Domed vintage sapphire crystal
 const dome=grid(320,32,(u,v)=>{
  const t=u*tau, r=(seat-.2)*v
  const z=(spec.thickness-dialZ)-.42*v*v-.24*Math.pow(v,14)
  return [sin(t)*r,cos(t)*r,z]
 })
 put(p,dome,MAT.crystal).renderOrder=1

 // Riveted 3-link Oyster bracelet
 fitBand(root,a,b,(band,a,b)=>riveted(band,a,b,{top:lugTop,startY:halfL-1.1,startZ:2.3,width:spec.lugW,claspWidth:spec.claspW},
  ()=>new T.SphereGeometry(.62,20,8,0,tau,0,pi/2).rotateX(pi/2).scale(1,1,.42)))

 return root
}
