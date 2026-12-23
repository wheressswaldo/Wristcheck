import * as T from 'three'
import {cartierRomans} from './cartier.ts'
import {inscription,signature} from './dial-print.ts'
import {box,coin,grid,groupAt,polar,put,slab} from './geometry.ts'
import {MAT,canvasTex,sharedStd} from './materials.ts'
import {BandPath} from './links.ts'
import {blackCalf,buildStrap} from './strap.ts'
import {fitBand,wristCurve} from './wrist.ts'

const {PI:pi}=Math

interface TankSpec {
 variant: 'small'|'large'
 length: number   // Lug-to-lug (brancard length)
 width: number    // Total case width
 thickness: number
 lugW: number     // Strap width between brancards
 strapEndW: number
 dialW: number
 dialH: number
}

// Official Cartier Tank Must specs:
// Small WSTA0042: 29.5 x 22.0 x 6.6 mm, 16 mm strap
// Large WSTA0041: 33.7 x 25.5 x 6.6 mm, 19 mm strap
const TANK_SPECS:Record<'small'|'large',TankSpec>={
 small:{variant:'small',length:29.5,width:22.0,thickness:6.6,lugW:16.0,strapEndW:14.0,dialW:15.3,dialH:18.9},
 large:{variant:'large',length:33.7,width:25.5,thickness:6.6,lugW:19.0,strapEndW:16.0,dialW:18.1,dialH:21.9}
}

const tankDialCache=new Map<string,T.Material>()
function getTankDial(spec:TankSpec){
 if(tankDialCache.has(spec.variant))return tankDialCache.get(spec.variant)!
 const W=1536, H=2048
 const tex=canvasTex(W,H,c=>{
  // Warm silvered opaline Cartier dial
  const bg=c.createRadialGradient(W*.44,H*.38,20,W*.5,H*.5,H*.65)
  bg.addColorStop(0,'#f8f7f3')
  bg.addColorStop(.65,'#eceae2')
  bg.addColorStop(1,'#dcd8ce')
  c.fillStyle=bg
  c.fillRect(0,0,W,H)

  // Inner chemin-de-fer (railroad minute track)
  const rx=W*.22, ry=H*.18, rw=W*.56, rh=H*.64
  c.strokeStyle='#151618'
  c.lineWidth=6
  c.strokeRect(rx,ry,rw,rh)
  c.strokeRect(rx+24,ry+24,rw-48,rh-48)
  // 60 minute rail divisions around the rectangle
  const cx=W/2, cy=H/2
  for(let i=0;i<60;i++){
   const ang=(i/60)*pi*2-pi/2
   const dx=Math.cos(ang), dy=Math.sin(ang)
   const tx=dx?((dx>0?rx+rw-cx:rx-cx)/dx):1e9
   const ty=dy?((dy>0?ry+rh-cy:ry-cy)/dy):1e9
   const t1=Math.min(Math.abs(tx),Math.abs(ty))
   const tx2=dx?((dx>0?rx+rw-24-cx:rx+24-cx)/dx):1e9
   const ty2=dy?((dy>0?ry+rh-24-cy:ry+24-cy)/dy):1e9
   const t2=Math.min(Math.abs(tx2),Math.abs(ty2))
   c.beginPath()
   c.moveTo(cx+dx*t2,cy+dy*t2)
   c.lineTo(cx+dx*t1,cy+dy*t1)
   c.lineWidth=i%5===0?10:5
   c.stroke()
  }

  cartierRomans(c,W,H,false)
  signature(c,'CARTIER',cx,H*.281,W*.335,H*.038,3)
  inscription(c,'SWISS MADE',H*.965,W*.196,H*.012,15,cx)
 })
 const m=sharedStd({map:tex,roughness:.58,metalness:.06,envMapIntensity:.38})
 tankDialCache.set(spec.variant,m)
 return m
}

export function tank(a:number,b:number,variant:'small'|'large'){
 const spec=TANK_SPECS[variant]
 const root=new T.Group()
 const brancardW=(spec.width-spec.lugW)/2
 const halfW=spec.width/2, halfL=spec.length/2
 const zTop=spec.thickness

 // The strap wall stays straight. Only the outside rolls around the lug tip.
 const inner=spec.lugW/2
 const strapY=spec.dialH/2+brancardW*.56
 for(const sx of [-1,1]){
  const rail=grid(96,96,(u,v)=>{
   const t=2*v-1
   const end=Math.max(0,(Math.abs(t)-.68)/.32)*pi/2
   const y=Math.sign(t)*((halfL-brancardW)*Math.min(1,Math.abs(t)/.68)+brancardW*Math.sin(end))
   // A broad polished shoulder meets a nearly vertical inner face.
   const angle=u*2*pi
   const x=.5+.5*Math.sign(Math.cos(angle))*Math.pow(Math.abs(Math.cos(angle)),.53)
   const top=Math.sin(angle)>0
   const lift=top?3.13-.49*x*x:2.96
   const z=3.53-.39*t*t+lift*Math.sign(Math.sin(angle))*Math.pow(Math.abs(Math.sin(angle)),.40)*Math.pow(Math.cos(end),.38)
   return [sx*(inner+x*brancardW*Math.cos(end)),y,z]
  })
  put(root,rail,MAT.steel)
 }

 // One recessed frame with a continuous opening and narrow end bridges.
 const frame=new T.Shape()
 frame.moveTo(-inner-.48,-strapY+.25)
 frame.lineTo(inner+.48,-strapY+.25)
 frame.lineTo(inner+.48,strapY-.25)
 frame.lineTo(-inner-.48,strapY-.25)
 frame.closePath()
 const hole=new T.Path()
 const dx=spec.dialW/2+.23,dy=spec.dialH/2+.23
 hole.moveTo(-dx,-dy);hole.lineTo(-dx,dy);hole.lineTo(dx,dy);hole.lineTo(dx,-dy);hole.closePath()
 frame.holes.push(hole)
 put(root,new T.ExtrudeGeometry(frame,{depth:4.75,bevelSize:.25,bevelThickness:.32,bevelSegments:8}),MAT.steel,0,0,1.06)
 box(root,MAT.steelSatin,0,0,1.1,spec.lugW+1.3,strapY*2-.25,2.2,.35)

 // Silvered opaline rectangular dial + heat-blued sword hands
 const dialZ=zTop-1.73
 const dGroup=groupAt(root,0,0,dialZ)
 put(dGroup,new T.PlaneGeometry(spec.dialW+.55,spec.dialH+.25),getTankDial(spec)).receiveShadow=true

 // Heat-blued steel sword hands (~10:10)
 const hLen=spec.dialW*.36
 const hour=groupAt(dGroup,0,0,.45,56*pi/180)
 slab(hour,[[-.22,-.4],[-.42,hLen*.42],[0,hLen],[.42,hLen*.42],[.22,-.4]],MAT.bluedHand,0,.10,.02)

 const mLen=spec.dialH*.37
 const minute=groupAt(dGroup,0,0,.72,-54*pi/180)
 slab(minute,[[-.18,-.5],[-.34,mLen*.45],[0,mLen],[.34,mLen*.45],[.18,-.5]],MAT.bluedHand,0,.10,.02)

 // Central blued pinion cap
 coin(dGroup,MAT.bluedHand,.48,.42,.46)

 // Flat rectangular sapphire crystal sitting flush inside brancards
 put(dGroup,new T.PlaneGeometry(spec.dialW+.2,spec.dialH+.2),MAT.crystal,0,0,1.18).renderOrder=1

 // Delicate beaded steel crown at 3 o'clock with pointed conical blue synthetic spinel cabochon
 const crown=groupAt(root,halfW-.1,0,zTop*.50)
 crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[1.45,0],[1.75,.40],[1.75,1.25],[1.45,1.55],[.01,1.60]],16,.14),MAT.steel)
 // Pointed conical blue spinel cabochon
 put(crown,polar([[0,2.68],[.40,2.55],[.85,2.22],[1.15,1.72],[1.22,1.45]]),MAT.blueCabochon)

 // The folded leather wraps around a straight bar before following the wrist.
 for(const sign of [-1,1]){
  box(root,MAT.blackLeather,0,sign*(strapY+.36),4.09,spec.lugW,1.82,3.1,.68)
 }
 // Black grained calfskin leather strap fitting cleanly between the brancards
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,strapY-.86,4.38,1.5)),width:spec.lugW,buckleWidth:spec.strapEndW,thick:2.75,padding:.52,material:blackCalf(),
  // The far bar of Cartier's ardillon buckle swells into an arrowhead.
  buckle:{metal:MAT.steel,bow:x=>3.1*Math.max(0,1-x*2.2)**1.4+.9*(1-x**3),bar:1.6,depth:1.7}
 }))

 return root
}
