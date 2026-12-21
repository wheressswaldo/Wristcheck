import * as T from 'three'
import {MAT,tau,canvasTex,grid,polar,put,groupAt,box,coin,wire,wristCurve} from './watch-kit.ts'

const {sin,cos,PI:pi,pow,abs,min,atan2}=Math

export interface DatejustSpec {
 size: 36|41
 width: number       // caliper diameter
 lugToLug: number
 thickness: number
 bezelOD: number
 dialRadius: number
 lugW: number
 claspW: number
 hasFiveMinNums: boolean // DJ 41 has 5,10,15..55 along outer track; DJ 36 has plain baton ticks
}

// Official/caliper Rolex Datejust 36 (126234) & 41 (126334) specs:
export const DATEJUST_SPECS:Record<'36'|'41',DatejustSpec>={
 '36':{size:36,width:36.0,lugToLug:43.4,thickness:11.7,bezelOD:35.2,dialRadius:14.1,lugW:20.0,claspW:15.5,hasFiveMinNums:false},
 '41':{size:41,width:39.6,lugToLug:47.5,thickness:11.8,bezelOD:38.8,dialRadius:15.8,lugW:21.0,claspW:16.0,hasFiveMinNums:true}
}

const djDialCache=new Map<number,T.Material>()
function getDjDial(spec:DatejustSpec){
 if(djDialCache.has(spec.size))return djDialCache.get(spec.size)!
 const R=spec.dialRadius, S=2048, half=S/2, sc=half/(R*1.03)
 const tex=canvasTex(S,S,c=>{
  c.translate(half,half); c.scale(sc,sc)
  // Bright blue metallic sunburst dial
  const grad=c.createRadialGradient(0,0,0,0,0,R*1.04)
  grad.addColorStop(0,'#2456a8')
  grad.addColorStop(.45,'#153b7c')
  grad.addColorStop(1,'#0a1f47')
  c.fillStyle=grad; c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)

  // Subtle sunburst light cone rays
  for(let i=0;i<180;i++){
   const ang=(i/180)*tau
   const sheen=pow(abs(cos(ang*2-.9)),4)*.20
   c.strokeStyle=`rgba(145,195,255,${.03+sheen})`
   c.lineWidth=.22
   c.beginPath(); c.moveTo(0,0); c.lineTo(cos(ang)*R*1.04,sin(ang)*R*1.04); c.stroke()
  }

  // Outer minute track
  c.fillStyle='#eef3fa'
  for(let i=0;i<60;i++){
   if(i>=28&&i<=32)continue
   c.save(); c.rotate(i*pi/30)
   const major=i%5===0
   if(major&&spec.hasFiveMinNums&&i!==0&&i!==30){
    c.font='600 100px Arial,sans-serif'; c.textAlign='center'; c.textBaseline='middle'
    c.save(); c.translate(0,-R*.925); c.scale(.0055,.0055); c.fillText(String(i),0,0); c.restore()
   }else{
    c.fillRect(major?-.055:-.035,-R*.965,major?.11:.07,major?.58:.42)
   }
   c.restore()
  }

  // Crisp Rolex dial typography
  c.fillStyle='#f3f6fb'; c.textAlign='center'; c.textBaseline='middle'
  function txt(str:string,y:number,w:number,h:number,font:string,x=0){
   c.save(); c.font=font; c.translate(x,y)
   c.scale(w/c.measureText(str).width,h/72); c.fillText(str,0,0); c.restore()
  }
  txt('ROLEX',-R*.44,R*.44,R*.095,'700 100px Georgia,serif')
  txt('OYSTER PERPETUAL',-R*.33,R*.62,R*.042,'600 100px Arial,sans-serif')
  txt('DATEJUST',-R*.245,R*.34,R*.048,'600 100px Arial,sans-serif')
  txt('SUPERLATIVE CHRONOMETER',R*.41,R*.68,R*.036,'600 100px Arial,sans-serif')
  txt('OFFICIALLY CERTIFIED',R*.475,R*.53,R*.036,'600 100px Arial,sans-serif')
  for(const sign of [-1,1]){
   c.save(); c.rotate(-sign*.115)
   txt(sign<0?'SWISS':'MADE',R*.93,R*.13,R*.032,'700 100px Arial,sans-serif')
   c.restore()
  }
 })
 const m=new T.MeshStandardMaterial({map:tex,roughness:.38,metalness:.35,envMapIntensity:.65})
 m.userData.shared=true
 djDialCache.set(spec.size,m)
 return m
}

const djDateMat=new T.MeshBasicMaterial({map:canvasTex(256,256,c=>{
 c.fillStyle='#f4f5f7'; c.fillRect(0,0,256,256)
 const g=c.createLinearGradient(0,0,0,65)
 g.addColorStop(0,'rgba(0,0,0,.35)'); g.addColorStop(1,'rgba(0,0,0,0)')
 c.fillStyle=g; c.fillRect(0,0,256,65)
 c.fillStyle='#111215'; c.font='600 165px Arial,sans-serif'
 c.textAlign='center'; c.textBaseline='middle'; c.fillText('28',128,136)
})})
djDateMat.userData.shared=true

// 72-facet crisp triangular-prism Rolex 18k white gold fluted bezel
function buildFlutedBezel(parent:T.Object3D,spec:DatejustSpec){
 const bOut=spec.bezelOD/2
 const bIn=spec.dialRadius*1.015
 const zBase=spec.thickness-2.95
 const zTop=spec.thickness-.35
 const flutes=72
 const nx=flutes*4 // crisp sharp valleys and ridges!
 const profile:[number,number][]=[
  [bOut+.08,zBase],[bOut,zBase+.45],[bOut-.55,zBase+1.35],[bIn+.65,zTop],[bIn,zTop-.12],[bIn,zBase+.4]
 ]
 const g=grid(nx,profile.length-1,(u,v)=>{
  const [r0,z0]=profile[Math.round(v*(profile.length-1))]
  const t=u*tau
  // Triangular sawtooth wave for crisp flat-faceted fluting
  const phase=(u*flutes)%1
  const tri=1-abs(2*phase-1)
  const fluteAmp=(v>.15&&v<.78)?.42:0
  const r=r0-fluteAmp*tri
  const z=z0+(v>.2&&v<.75?fluteAmp*.35*tri:0)
  return [sin(t)*r,cos(t)*r,z]
 })
 // Keep flat-shaded faceted reflections by recomputing normals cleanly
 g.computeVertexNormals()
 put(parent,g,MAT.steelMirror)
}

// 5-link Jubilee bracelet: 2 satin outer links + 3 narrow rounded mirror-polished center links
function buildJubilee(root:T.Group,spec:DatejustSpec,a:number,b:number){
 const halfL=spec.lugToLug/2
 for(const sign of [-1,1]){
  const p=groupAt(root); p.rotation.z=sign<0?pi:0
  const curve=wristCurve(a,b,halfL-1.2,2.2,1.65)
  const len=curve.getLength()
  const at=(s:number)=>curve.getPointAt(T.MathUtils.clamp(s/len,0,1))
  // Solid Jubilee end link fitting neatly between the lugs
  box(p,MAT.steelBrushedV,0,halfL-3.2,4.2,spec.lugW-.15,4.8,3.2,.35)
  const pitch=4.05
  const n=Math.max(8,Math.round(len/pitch)), step=len/n
  // 5 rows: outer left (-2), 3 polished center (-1, 0, +1), outer right (+2)
  for(const row of [-2,-1,0,1,2]){
   const isOuter=abs(row)===2
   const stagger=isOuter?0:(row===0?.50:.25)
   for(let i=0;i<n;i++){
    const s=i*step+stagger*step
    if(s>=len-.1)break
    const from=at(s), to=at(s+step)
    const mid=from.clone().lerp(to,.5)
    const h=from.distanceTo(to)
    const taper=min(1,s/42)
    const totalW=T.MathUtils.lerp(spec.lugW,spec.claspW,taper)
    const outerW=totalW*.26, centerW=totalW*.152
    const xPos=isOuter?(Math.sign(row)*(centerW*1.5+outerW*.5+.08)):(row*(centerW+.04))
    const w=isOuter?outerW:centerW
    const o=groupAt(p,xPos,mid.y,mid.z+(isOuter?0:.12))
    o.rotation.x=atan2(to.z-from.z,to.y-from.y)
    box(o,isOuter?MAT.steelBrushedV:MAT.steelMirror,0,0,0,w,h-.08,isOuter?2.85:3.05,isOuter?.35:.65)
   }
  }
 }
}

export function datejust(a:number,b:number,size:'36'|'41'){
 const spec=DATEJUST_SPECS[size]
 const root=new T.Group()
 const R=spec.dialRadius, halfW=spec.width/2, halfL=spec.lugToLug/2

 // 1. Curved Oyster case body & polished rounded lugs (no crown guards)
 put(root,polar([
  [.01,0],[halfW*.68,0],[halfW*.84,1.2],[halfW*.96,2.4],[halfW,5.0],[halfW*.98,spec.thickness-2.9],[.01,spec.thickness-2.9]
 ]),MAT.steelMirror)

 // Sleek curved mirror-polished dress lugs
 for(const sy of [-1,1])for(const sx of [-1,1]){
  const lug=groupAt(root)
  const xIn=spec.lugW/2
  const edge=(y:number)=>halfW-.016*y*y+.00012*y*y*y
  const top=(y:number)=>(spec.thickness-3.0)-.0095*Math.max(0,y-4)**2
  const bot=(y:number)=>2.6-.0085*Math.max(0,y-3)**2
  put(lug,grid(18,48,(u,v)=>{
   const y=halfL*v
   const x=T.MathUtils.lerp(xIn,edge(y),u)
   return [sx*x,sy*y,top(y)-.22*u*u]
  }),MAT.steelMirror)
  put(lug,grid(12,48,(u,v)=>{
   const y=halfL*v
   return [sx*(edge(y)+.15*sin(pi*u)),sy*y,T.MathUtils.lerp(top(y)-.22,bot(y),u)]
  }),MAT.steelMirror)
 }

 // Twinlock fluted crown at 3 o'clock (no crown guards)
 const crown=groupAt(root,halfW-.3,0,spec.thickness*.48)
 crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.3,0],[2.6,.5],[2.6,2.3],[2.2,2.75],[.01,2.85]],24,.22),MAT.steelMirror)

 // 2. 72-facet white gold fluted bezel
 buildFlutedBezel(root,spec)

 // 3. Sunburst blue dial, applied coronet, Chromalight batons, hands, Cyclops lens
 const dialZ=spec.thickness-2.65
 const p=groupAt(root,0,0,dialZ)
 put(p,new T.CircleGeometry(R*1.03,256),getDjDial(spec)).receiveShadow=true
 put(p,polar([[R*.98,.01],[R*1.02,2.25]]),MAT.steelMirror)

 // Applied Chromalight baton hour indices (coronet at 12, date at 3)
 for(let i=0;i<12;i++){
  if(i===3)continue
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i===0){
   // Applied 5-point Rolex coronet at 12 o'clock
   for(let j=-2;j<=2;j++){
    const a2=-j*.26
    box(holder,MAT.steelMirror,j*.26,R*.77,.24,.16,1.35,.22,.03).rotation.z=a2
    coin(holder,MAT.steelMirror,.15,.22,.22,j*.44,R*.825-abs(j)*.08)
   }
   wire(holder,MAT.steelMirror,.48,.11,.24,0,R*.715)
   continue
  }
  const len=i===6?R*.16:R*.21
  const w=R*.060
  box(holder,MAT.steelMirror,0,R*.75,.20,w,len,.38,.05)
  box(holder,MAT.lume,0,R*.75,.39,w*.56,len*.78,.05,.015)
 }

 // 3 o'clock date window + domed Cyclops crystal magnifier
 const dateX=R*.68
 put(p,new T.PlaneGeometry(R*.24,R*.18),djDateMat,dateX,0,.05)
 // Date aperture border shadow
 box(p,MAT.darkVoid,dateX,0,.02,R*.255,R*.195,.03,.01)

 // Slender polished baton hands (~10:10)
 const hour=groupAt(p,0,0,.74,58*pi/180)
 box(hour,MAT.steelMirror,0,R*.23,.08,R*.068,R*.54,.16,.035)
 box(hour,MAT.lume,0,R*.27,.165,R*.034,R*.38,.04,.01)

 const minute=groupAt(p,0,0,1.16,-60*pi/180)
 box(minute,MAT.steelMirror,0,R*.38,.08,R*.054,R*.86,.15,.03)
 box(minute,MAT.lume,0,R*.42,.16,R*.026,R*.66,.04,.01)

 const seconds=groupAt(p,0,0,1.58,2.45)
 box(seconds,MAT.steelMirror,0,R*.32,.05,R*.013,R*1.08,.08,.015)
 coin(p,MAT.steelMirror,R*.058,.46,1.20)

 // Flat sapphire crystal + Cyclops dome over 3 o'clock
 put(p,new T.CircleGeometry(R*1.02,256),MAT.crystal,0,0,2.58).renderOrder=1
 const cyc=put(p,new T.SphereGeometry(1,32,20),MAT.crystal,dateX,0,2.62)
 cyc.scale.set(R*.19,R*.15,.72)
 cyc.renderOrder=2

 // 4. 5-link Jubilee bracelet
 buildJubilee(root,spec,a,b)

 return root
}
