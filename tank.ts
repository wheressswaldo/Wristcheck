import {signature,inscription} from './dial-print.ts'
import * as T from 'three'
import {MAT,grid,cartierRomans,canvasTex,put,groupAt,box,coin,polar,slab,buildLeatherStrap} from './watch-kit.ts'

const {PI:pi}=Math

export interface TankSpec {
 variant: 'small'|'large'
 length: number   // lug-to-lug (brancard length)
 width: number    // total case width
 thickness: number
 lugW: number     // strap width between brancards
 strapEndW: number
 dialW: number
 dialH: number
}

// Official Cartier Tank Must specs:
// Small WSTA0042: 29.5 x 22.0 x 6.6 mm, 16 mm strap
// Large WSTA0041: 33.7 x 25.5 x 6.6 mm, 19 mm strap
export const TANK_SPECS:Record<'small'|'large',TankSpec>={
 small:{variant:'small',length:29.5,width:22.0,thickness:6.6,lugW:16.0,strapEndW:14.0,dialW:15.8,dialH:21.2},
 large:{variant:'large',length:33.7,width:25.5,thickness:6.6,lugW:19.0,strapEndW:16.0,dialW:18.8,dialH:24.8}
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
 const m=new T.MeshStandardMaterial({map:tex,roughness:.58,metalness:.06,envMapIntensity:.38})
 m.userData.shared=true
 tankDialCache.set(spec.variant,m)
 return m
}

export function tank(a:number,b:number,variant:'small'|'large'){
 const spec=TANK_SPECS[variant]
 const root=new T.Group()
 const brancardW=(spec.width-spec.lugW)/2
 const halfW=spec.width/2, halfL=spec.length/2
 const zTop=spec.thickness

 // Elliptical shoulders roll continuously into the end caps.
 for(const sx of [-1,1]){
  const x=sx*(halfW-brancardW/2)
  const rail=grid(80,80,(u,v)=>{
   const theta=u*2*pi, t=v*2-1
   const end=Math.max(0,(Math.abs(t)-.75)*4)*pi/2
   const y=Math.sign(t)*((halfL-2.1)*Math.min(1,Math.abs(t)/.75)+2.1*Math.sin(end))
   const radius=Math.cos(end)
   const z=3.15-.85*t*t+radius*(Math.sin(theta)>0?3.45:2.65)*Math.sin(theta)
   return [x+brancardW*.5*Math.cos(theta)*radius,y,z]
  })
  put(root,rail,MAT.flatMirror)
 }

 // 2. Slim horizontal top & bottom frame bars between the brancards
 const barH=(spec.length-spec.dialH)/2-2.2
 const barY=spec.dialH/2+barH/2
 for(const sy of [-1,1]){
  box(root,MAT.flatMirror,0,sy*barY,3.45,spec.lugW+.5,barH,4.95,.68)
 }

 // 3. Slim flat caseback resting on the wrist at z = 0
 box(root,MAT.steelBrushedV,0,0,1.1,spec.lugW+1.3,spec.dialH+barH*2,2.2,.35)

 // 4. Silvered opaline rectangular dial + heat-blued sword hands
 const dialZ=zTop-1.73
 const dGroup=groupAt(root,0,0,dialZ)
 put(dGroup,new T.PlaneGeometry(spec.dialW+.55,spec.dialH+.25),getTankDial(spec)).receiveShadow=true

 // Heat-blued steel sword hands (~10:10)
 const hLen=spec.dialW*.36
 const hour=groupAt(dGroup,0,0,.45,56*pi/180)
 slab(hour,[[-.22,-.4],[-.42,hLen*.42],[0,hLen],[.42,hLen*.42],[.22,-.4]],MAT.bluedSteel,0,.10,.02)

 const mLen=spec.dialH*.37
 const minute=groupAt(dGroup,0,0,.72,-54*pi/180)
 slab(minute,[[-.18,-.5],[-.34,mLen*.45],[0,mLen],[.34,mLen*.45],[.18,-.5]],MAT.bluedSteel,0,.10,.02)

 // Central blued pinion cap
 coin(dGroup,MAT.bluedSteel,.48,.42,.46)

 for(const side of [-1,1]){
  box(dGroup,MAT.flatMirror,side*spec.dialW/2,0,.48,.44,spec.dialH+.4,1.16,.16)
  box(dGroup,MAT.flatMirror,0,side*spec.dialH/2,.48,spec.dialW,.34,1.16,.14)
 }
 // Flat rectangular sapphire crystal sitting flush inside brancards
 put(dGroup,new T.PlaneGeometry(spec.dialW+.2,spec.dialH+.2),MAT.crystal,0,0,1.18).renderOrder=1

 // 5. Delicate beaded steel crown at 3 o'clock with pointed conical blue synthetic spinel cabochon (matches tank-1.jpg)
 const crown=groupAt(root,halfW-.1,0,zTop*.50)
 crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[1.45,0],[1.75,.40],[1.75,1.25],[1.45,1.55],[.01,1.60]],16,.14),MAT.steelMirror)
 // Pointed conical blue spinel cabochon
 put(crown,polar([[0,2.68],[.40,2.55],[.85,2.22],[1.15,1.72],[1.22,1.45]]),MAT.blueCabochon)

 // 6. Black grained calfskin leather strap fitting cleanly between the brancards
 buildLeatherStrap(root,a,b,halfL-2.65,zTop*.55,spec.lugW,spec.strapEndW,2.35)

 return root
}
