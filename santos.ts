import * as T from 'three'
import {MAT,canvasTex,put,groupAt,box,coin,polar,slab,wristCurve,sharedStd} from './watch-kit.ts'

const {PI:pi,min,atan2}=Math

export interface SantosSpec {
 variant: 'medium'|'large'
 width: number
 lugToLug: number
 thickness: number
 dialSize: number
 lugW: number
 claspW: number
 hasDate: boolean
}

// Official Cartier Santos de Cartier Medium (WSSA0029, no date) & Large (WSSA0018, 6h date)
export const SANTOS_SPECS:Record<'medium'|'large',SantosSpec>={
 medium:{variant:'medium',width:35.1,lugToLug:41.9,thickness:8.83,dialSize:23.8,lugW:19.0,claspW:16.0,hasDate:false},
 large:{variant:'large',width:39.8,lugToLug:47.5,thickness:9.38,dialSize:27.4,lugW:21.0,claspW:18.0,hasDate:true}
}

const santosDialCache=new Map<string,T.Material>()
function getSantosDial(spec:SantosSpec){
 if(santosDialCache.has(spec.variant))return santosDialCache.get(spec.variant)!
 const S=2048, half=S/2
 const tex=canvasTex(S,S,c=>{
  const bg=c.createRadialGradient(S*.45,S*.4,20,half,half,S*.68)
  bg.addColorStop(0,'#f8f7f3'); bg.addColorStop(.65,'#eceae2'); bg.addColorStop(1,'#dcd8ce')
  c.fillStyle=bg; c.fillRect(0,0,S,S)

  // Square chemin-de-fer (railroad minute track)
  const pad=S*.24, rw=S-pad*2
  c.strokeStyle='#141517'; c.lineWidth=6
  c.strokeRect(pad,pad,rw,rw)
  c.strokeRect(pad+26,pad+26,rw-52,rw-52)
  for(let i=0;i<60;i++){
   const ang=(i/60)*pi*2-pi/2
   const dx=Math.cos(ang), dy=Math.sin(ang)
   const t1=min(dx?Math.abs((rw/2)/dx):1e9,dy?Math.abs((rw/2)/dy):1e9)
   const t2=min(dx?Math.abs((rw/2-26)/dx):1e9,dy?Math.abs((rw/2-26)/dy):1e9)
   c.beginPath(); c.moveTo(half+dx*t2,half+dy*t2); c.lineTo(half+dx*t1,half+dy*t1)
   c.lineWidth=i%5===0?10:5; c.stroke()
  }

  // Bold tilted Cartier Roman numerals around the square perimeter
  const romans=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI']
  c.fillStyle='#131416'; c.textAlign='center'; c.textBaseline='middle'
  const numR=S*.395
  for(let i=0;i<12;i++){
   if(i===6&&spec.hasDate)continue
   const ang=(i/12)*pi*2-pi/2
   const dx=Math.cos(ang), dy=Math.sin(ang)
   const dist=min(dx?numR/Math.abs(dx):1e9,dy?numR/Math.abs(dy):1e9)
   c.save(); c.translate(half+dx*dist,half+dy*dist)
   let rot=ang+pi/2
   if(i>=5&&i<=7) rot+=pi
   c.rotate(rot)
   c.font='700 150px Georgia,"Times New Roman",serif'
   c.scale(.78,1.12)
   c.fillText(romans[i],0,0)
   c.restore()
  }

  // 6 o'clock date aperture on Large Santos
  if(spec.hasDate){
   c.fillStyle='#f6f7f9'; c.fillRect(half-78,S*.795,156,172)
   c.strokeStyle='#222328'; c.lineWidth=8; c.strokeRect(half-78,S*.795,156,172)
   c.fillStyle='#141517'; c.font='600 128px Arial,sans-serif'; c.fillText('18',half,S*.842)
  }

  c.fillStyle='#141517'
  c.font='700 78px Georgia,"Times New Roman",serif'
  c.save(); c.translate(half,S*.355); c.scale(1.12,.92); c.fillText('CARTIER',0,0); c.restore()
  c.font='600 42px Arial,sans-serif'
  c.fillText('AUTOMATIC',half,S*.645)
  c.font='600 30px Arial,sans-serif'
  c.fillText('SWISS MADE',half,S*.965)
 })
 const m=sharedStd({map:tex,roughness:.55,metalness:.06,envMapIntensity:.40})
 santosDialCache.set(spec.variant,m)
 return m
}

// Iconic Santos SmartLink bracelet: flat brushed single links with 2 exposed screws per link
function buildSantosBracelet(root:T.Group,spec:SantosSpec,a:number,b:number){
 const halfL=spec.lugToLug/2
 for(const sign of [-1,1]){
  const p=groupAt(root); p.rotation.z=sign<0?pi:0
  const curve=wristCurve(a,b,halfL-1.4,spec.thickness*.42,1.55)
  const len=curve.getLength()
  const at=(s:number)=>curve.getPointAt(T.MathUtils.clamp(s/len,0,1))
  const pitch=4.9
  const n=Math.max(7,Math.round(len/pitch)), step=len/n
  for(let i=0;i<n;i++){
   const from=at(i*step), to=at((i+1)*step)
   const mid=from.clone().lerp(to,.5)
   const h=from.distanceTo(to)
   const taper=min(1,(i*step)/45)
   const w=T.MathUtils.lerp(spec.lugW,spec.claspW,taper)
   const o=groupAt(p,0,mid.y,mid.z)
   o.rotation.x=atan2(to.z-from.z,to.y-from.y)
   box(o,MAT.steelBrushedH,0,0,0,w,h-.16,2.45,.26)
   // Signature pair of exposed polished screws on every Santos bracelet link
   if(i<8){
    for(const sx of [-1,1]){
     coin(o,MAT.steelMirror,.58,1.22,.10,sx*(w*.34),0)
     box(o,MAT.darkVoid,sx*(w*.34),0,1.33,.78,.11,.03,.01)
    }
   }
  }
 }
}

export function santos(a:number,b:number,variant:'medium'|'large'){
 const spec=SANTOS_SPECS[variant]
 const root=new T.Group()
 const halfW=spec.width/2, halfL=spec.lugToLug/2
 const zTop=spec.thickness

 // 1. Curved rounded-square satin case body + sculpted integrated lugs (kept cleanly below dialZ)
 const dialZ=zTop-1.65
 box(root,MAT.steelBrushedV,0,0,dialZ*.46,spec.width,spec.width*.96,dialZ*.86,3.4)
 // Sculpted tapered lugs extending to ±halfL
 box(root,MAT.steelBrushedV,0,0,dialZ*.42,spec.lugW+5.8,spec.lugToLug,dialZ*.76,2.2)
 // Polished outer case bevels sitting just under the dial plane
 box(root,MAT.steelMirror,0,0,dialZ-.38,spec.width-.6,spec.width*.94,.52,3.1)

 // Sleek curved crown guards + 7-sided crown with blue cabochon
 box(root,MAT.steelMirror,halfW-.2,0,zTop*.46,2.6,10.5,zTop*.54,.75)
 const crown=groupAt(root,halfW+.3,0,zTop*.46); crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.1,0],[2.3,.4],[2.3,1.8],[1.9,2.2],[.01,2.3]],7,.22),MAT.steelMirror)
 const cab=put(crown,new T.SphereGeometry(1.15,24,16),MAT.blueCabochon,0,0,2.15)
 cab.scale.set(1,1,.75)

 // 2. Signature mirror-polished square Santos bezel (with swooping top/bottom lips) + 8 screws!
 const bezW=spec.dialSize+5.8
 const barT=(bezW-spec.dialSize)/2
 // 4 bezel frame sides forming a crisp hollow square around the dial
 for(const sy of [-1,1]) box(root,MAT.steelMirror,0,sy*(spec.dialSize/2+barT/2+.2),zTop-.72,bezW,barT+.7,1.45,.45)
 for(const sx of [-1,1]) box(root,MAT.steelMirror,sx*(spec.dialSize/2+barT/2),0,zTop-.72,barT,bezW,1.45,.45)
 // 8 exposed bezel screws (2 per side!)
 const screwOff=spec.dialSize/2+barT*.52
 const screwSpan=spec.dialSize*.26
 const screwCoords:[number,number][]=[
  [-screwSpan,screwOff],[screwSpan,screwOff],[-screwSpan,-screwOff],[screwSpan,-screwOff],
  [screwOff,screwSpan],[screwOff,-screwSpan],[-screwOff,screwSpan],[-screwOff,-screwSpan]
 ]
 for(const [sx,sy] of screwCoords){
  coin(root,MAT.steelMirror,.62,zTop-.02,.10,sx,sy)
  box(root,MAT.darkVoid,sx,sy,zTop+.09,.82,.12,.03,.01)
 }

 // 3. Square opaline dial + blued steel sword hands + slim blued seconds + sapphire
 const dGroup=groupAt(root,0,0,dialZ)
 put(dGroup,new T.PlaneGeometry(spec.dialSize+.4,spec.dialSize+.4),getSantosDial(spec)).receiveShadow=true

 const hLen=spec.dialSize*.30
 const hour=groupAt(dGroup,0,0,.48,58*pi/180)
 slab(hour,[[-.26,-.5],[-.52,hLen*.42],[0,hLen],[.52,hLen*.42],[.26,-.5]],MAT.bluedSteel,0,.11,.025)

 const mLen=spec.dialSize*.44
 const minute=groupAt(dGroup,0,0,.78,-56*pi/180)
 slab(minute,[[-.22,-.6],[-.42,mLen*.45],[0,mLen],[.42,mLen*.45],[.22,-.6]],MAT.bluedSteel,0,.11,.025)

 const seconds=groupAt(dGroup,0,0,1.08,2.45)
 box(seconds,MAT.bluedSteel,0,spec.dialSize*.14,.04,.16,spec.dialSize*.56,.07,.015)
 coin(dGroup,MAT.bluedSteel,.58,.44,.76)

 put(dGroup,new T.PlaneGeometry(spec.dialSize+.2,spec.dialSize+.2),MAT.crystal,0,0,1.62).renderOrder=1

 // 4. SmartLink exposed-screw bracelet
 buildSantosBracelet(root,spec,a,b)

 return root
}
