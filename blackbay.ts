import * as T from 'three'
import {MAT,tau,canvasTex,grid,polar,put,groupAt,box,coin,slab,buildThreeLinkBracelet,sharedStd} from './watch-kit.ts'

const {sin,cos,PI:pi}=Math

export interface BlackBaySpec {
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
export const BLACKBAY_SPECS:Record<'58'|'54',BlackBaySpec>={
 '58':{variant:'58',width:39.0,lugToLug:47.5,thickness:11.9,bezelOD:39.2,dialRadius:14.7,lugW:20.0,claspW:16.0,hasRedTriangle:true,hasSnowflakeSec:true},
 '54':{variant:'54',width:37.0,lugToLug:46.0,thickness:11.2,bezelOD:37.2,dialRadius:14.0,lugW:20.0,claspW:16.0,hasRedTriangle:false,hasSnowflakeSec:false}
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

  // Warm gilt outer minute track (signature BB58 & BB54 detail)
  c.fillStyle='#d8b878'
  for(let i=0;i<60;i++){
   if(i>=28&&i<=32)continue
   c.save(); c.rotate(i*pi/30)
   const major=i%5===0
   c.fillRect(major?-.075:-.042,-R*.965,major?.15:.084,major?.72:.52)
   c.restore()
  }

  // Gilt dial typography
  c.fillStyle='#dfc080'; c.textAlign='center'; c.textBaseline='middle'
  function txt(str:string,y:number,w:number,h:number,font:string){
   c.save(); c.font=font; c.translate(0,y)
   c.scale(w/c.measureText(str).width,h/72); c.fillText(str,0,0); c.restore()
  }
  // Tudor shield emblem at 12
  c.beginPath(); c.moveTo(-.68,-R*.58); c.lineTo(.68,-R*.58); c.lineTo(.60,-R*.50); c.lineTo(0,-R*.45); c.lineTo(-.60,-R*.50); c.closePath(); c.fill()
  txt('T U D O R',-R*.38,R*.44,R*.086,'700 100px Arial,sans-serif')
  txt('G E N E V E',-R*.295,R*.28,R*.042,'500 100px Arial,sans-serif')
  txt('200m : 660ft',R*.34,R*.42,R*.052,'600 100px Arial,sans-serif')
  txt('CHRONOMETER',R*.43,R*.52,R*.040,'600 100px Arial,sans-serif')
  txt('OFFICIALLY CERTIFIED',R*.50,R*.62,R*.038,'600 100px Arial,sans-serif')
  txt('SWISS   MADE',R*.93,R*.24,R*.034,'600 100px Arial,sans-serif')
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
  // 12 o'clock inverted triangle (crimson red on BB58, silver on BB54)
  c.fillStyle=spec.hasRedTriangle?'#9c1b22':'#e4e8ee'
  c.beginPath(); c.moveTo(-1.8,-bOut+.3); c.lineTo(1.8,-bOut+.3); c.lineTo(0,-spec.dialRadius*1.04); c.closePath(); c.fill()

  c.fillStyle=ink; c.textAlign='center'; c.textBaseline='middle'
  for(let i=1;i<60;i++){
   if(!spec.hasRedTriangle && i%5!==0)continue // BB54 omits 1-15 minute hash marks
   if(i>15 && i%5!==0)continue
   const ang=(i/60)*tau-pi/2
   c.save(); c.translate(cos(ang)*rMid,sin(ang)*rMid); c.rotate(ang+pi/2)
   if(i%10===0){
    c.font='700 100px Arial,sans-serif'; c.scale(.0165,.0165); c.fillText(String(i),0,0)
   }else if(i%5===0){
    c.fillRect(-.22,-1.1,.44,2.2)
   }else{
    c.fillRect(-.14,-.65,.28,1.3)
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

 // 1. Vintage slab-sided Tudor case (brushed tops, mirror flanks & beveled chamfers, NO crown guards)
 put(root,polar([
  [.01,0],[halfW*.68,0],[halfW*.84,1.2],[halfW*.96,2.4],[halfW,4.8],[halfW*.98,spec.thickness-3.3],[.01,spec.thickness-3.3]
 ]),MAT.steelMirror)

 const tipOut=spec.lugW/2+2.3
 for(const sy of [-1,1])for(const sx of [-1,1]){
  const lug=groupAt(root)
  const xIn=spec.lugW/2
  const edge=(y:number)=>T.MathUtils.lerp(halfW,tipOut,Math.pow(Math.min(1,y/halfL),1.55))
  const top=(y:number)=>{const t=Math.min(1,y/halfL); return (spec.thickness-3.4)-3.8*Math.pow(t,2.1)-.45*Math.pow(t,14)}
  const bot=(y:number)=>{const t=Math.min(1,y/halfL); return 2.5-1.2*Math.pow(t,2.0)}
  put(lug,grid(14,48,(u,v)=>{
   const y=halfL*v
   const rClip=spec.bezelOD/2-.4
   const xMin=y<rClip?Math.max(xIn,Math.sqrt(rClip*rClip-y*y)):xIn
   const xOut=Math.max(xMin,edge(y)-.55)
   return [sx*T.MathUtils.lerp(xMin,xOut,u),sy*y,top(y)]
  }),MAT.steelBrushedV)
  // Polished Tudor lug bevel chamfer
  put(lug,grid(8,48,(u,v)=>{
   const y=halfL*v, out=edge(y)
   return [sx*(out-.55*(1-u)),sy*y,top(y)-.55*u]
  }),MAT.steelMirror)
  put(lug,grid(8,48,(u,v)=>{
   const y=halfL*v
   return [sx*edge(y),sy*y,T.MathUtils.lerp(top(y)-.55,bot(y),u)]
  }),MAT.steelMirror)
  // Solid inner lug wall at x = ±lugW/2 (eliminates all end-link skin gaps!)
  put(lug,grid(4,48,(u,v)=>{const y=halfL*v; return [sx*xIn,sy*y,T.MathUtils.lerp(bot(y),top(y),u)]}),MAT.steelMirror)
  put(lug,grid(8,6,(u,v)=>[sx*T.MathUtils.lerp(xIn,tipOut,u),sy*halfL,T.MathUtils.lerp(top(halfL)-.55,bot(halfL),v)]),MAT.steelMirror)
 }

 // Big unprotected coin-edge crown at 3 o'clock
 const crown=groupAt(root,halfW-.2,0,spec.thickness*.48); crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.6,0],[2.6,.9],[3.15,1.1],[3.15,3.4],[2.7,3.8],[.01,3.9]],30,.18),MAT.steelMirror)

 // 2. Coin-edge dive bezel with matte aluminum insert & luminous pip at 12
 const bOut=spec.bezelOD/2
 const zBez=spec.thickness-3.3
 put(root,polar([
  [bOut-.5,zBez],[bOut,zBez+.25],[bOut,zBez+1.95],[bOut-.55,zBez+2.45],[R*1.02,zBez+2.65],[R*1.01,zBez+1.9]
 ],60,.24),MAT.steelMirror)

 const insertRing=new T.RingGeometry(R*1.02,bOut-.55,192)
 const iPos=insertRing.attributes.position, iUv=insertRing.attributes.uv
 const rScale=bOut-.55
 for(let i=0;i<iPos.count;i++) iUv.setXY(i,iPos.getX(i)/(rScale*2)+.5,iPos.getY(i)/(rScale*2)+.5)
 put(root,insertRing,getBbBezel(spec),0,0,zBez+2.67)
 // 12 o'clock luminous pip
 coin(root,spec.hasRedTriangle?MAT.goldMirror:MAT.steelMirror,.78,zBez+2.65,.32,0,(bOut-.55+R*1.02)*.5)
 coin(root,MAT.creamLume,.58,zBez+2.95,.12,0,(bOut-.55+R*1.02)*.5)

 // 3. Matte black gilt dial + applied gilt-rimmed markers + Snowflake hands + domed sapphire
 const dialZ=spec.thickness-3.0
 const p=groupAt(root,0,0,dialZ)
 put(p,new T.CircleGeometry(R*1.03,256),getBbDial(spec)).receiveShadow=true
 put(p,polar([[R*.985,.01],[R*1.02,2.1]]),MAT.steelBrushedV)

 // Applied gilt-rimmed hour indices (triangle at 12, batons at 3/6/9, circles elsewhere)
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i===0){
   slab(holder,[[-1.45,R*.83],[1.45,R*.83],[0,R*.58]],MAT.goldMirror,.04,.34,.05)
   slab(holder,[[-1.12,R*.81],[1.12,R*.81],[0,R*.62]],MAT.creamLume,.39,.05,.02)
  }else if(i%3===0){
   box(holder,MAT.goldMirror,0,R*.72,.20,1.25,3.2,.38,.08)
   box(holder,MAT.creamLume,0,R*.72,.40,.92,2.85,.06,.02)
  }else{
   coin(holder,MAT.goldMirror,1.08,.04,.34,0,R*.75)
   coin(holder,MAT.creamLume,.88,.38,.07,0,R*.75)
  }
 }

 // Iconic gilt Tudor Snowflake hour hand (~10:10)
 const hour=groupAt(p,0,0,.72,58*pi/180)
 slab(hour,[[-.42,-.5],[-.45,4.2],[-1.75,5.9],[0,7.7],[1.75,5.9],[.45,4.2],[.42,-.5]],MAT.goldMirror,0,.14,.04)
 slab(hour,[[-.22,.8],[-.24,4.2],[-1.28,5.9],[0,7.15],[1.28,5.9],[.24,4.2],[.22,.8]],MAT.creamLume,.15,.04,.01)

 // Gilt baton minute hand (~10:10)
 const minute=groupAt(p,0,0,1.16,-58*pi/180)
 box(minute,MAT.goldMirror,0,R*.38,.08,.96,R*.84,.14,.03)
 box(minute,MAT.creamLume,0,R*.42,.155,.52,R*.64,.04,.01)

 // Seconds hand: Snowflake diamond on BB58, vintage lollipop circle on BB54
 const seconds=groupAt(p,0,0,1.60,2.42)
 box(seconds,MAT.goldMirror,0,R*.30,.05,.16,R*1.08,.08,.015)
 if(spec.hasSnowflakeSec){
  const sq=box(seconds,MAT.goldMirror,0,R*.52,.07,1.45,1.45,.12,.03); sq.rotation.z=pi/4
  const sqL=box(seconds,MAT.creamLume,0,R*.52,.13,1.0,1.0,.05,.01); sqL.rotation.z=pi/4
 }else{
  coin(seconds,MAT.goldMirror,.72,.02,.12,0,R*.52)
  coin(seconds,MAT.creamLume,.52,.14,.04,0,R*.52)
 }
 coin(p,MAT.goldMirror,.88,.44,1.24)

 // Domed vintage sapphire crystal
 const dome=grid(128,20,(u,v)=>{
  const t=u*tau, r=R*1.02*v
  const z=(spec.thickness-dialZ)-.75*Math.pow(v,2.6)
  return [sin(t)*r,cos(t)*r,z]
 })
 put(p,dome,MAT.crystal).renderOrder=1

 // 4. Riveted 3-link Oyster bracelet
 buildThreeLinkBracelet(root,a,b,halfL-1.0,2.2,spec.lugW,spec.claspW,MAT.steelBrushedV,MAT.steelBrushedV,MAT.steelMirror,6.1,3.0,true)

 return root
}
