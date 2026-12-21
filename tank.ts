import * as T from 'three'
import {MAT,canvasTex,put,groupAt,box,coin,polar,slab,buildLeatherStrap} from './watch-kit.ts'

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
 small:{variant:'small',length:29.5,width:22.0,thickness:6.6,lugW:16.0,strapEndW:14.0,dialW:15.2,dialH:20.4},
 large:{variant:'large',length:33.7,width:25.5,thickness:6.6,lugW:19.0,strapEndW:16.0,dialW:18.2,dialH:23.8}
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

  // Radially oriented classic Cartier Roman numerals (with watchmaker's IIII)
  const romans=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI']
  c.fillStyle='#141517'
  c.textAlign='center'; c.textBaseline='middle'
  const numRx=W*.39, numRy=H*.40
  for(let i=0;i<12;i++){
   const ang=(i/12)*pi*2-pi/2
   const dx=Math.cos(ang), dy=Math.sin(ang)
   const tx=dx?(numRx/Math.abs(dx)):1e9
   const ty=dy?(numRy/Math.abs(dy)):1e9
   const dist=Math.min(tx,ty)
   const x=cx+dx*dist, y=cy+dy*dist
   c.save()
   c.translate(x,y)
   let rot=ang+pi/2
   // Keep lower numerals upright-ish in classic Cartier radial style
   if(i>=5&&i<=7) rot+=pi
   c.rotate(rot)
   c.font='700 205px "Times New Roman",Bodoni,Georgia,serif'
   const sq=romans[i].length>=3?.68:.84
   c.scale(sq,1.30)
   c.fillText(romans[i],0,0)
   c.restore()
  }

  // Wide-tracked CARTIER wordmark below XII and SWISS MADE below VI
  c.font='700 60px "Times New Roman",Georgia,serif'
  c.save(); c.translate(cx,H*.325); c.scale(1.14,.86); c.fillText('C A R T I E R',0,0); c.restore()
  c.font='600 26px Arial,sans-serif'
  c.fillText('SWISS   MADE',cx,H*.965)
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

 // 1. Iconic vertical parallel brancards (left & right polished bars extending full lug-to-lug)
 for(const sx of [-1,1]){
  const x=sx*(halfW-brancardW/2)
  // Main rounded-top vertical brancard bar
  box(root,MAT.steelMirror,x,0,zTop*.54,brancardW,spec.length,zTop*.86,.55)
  // Subtle rounded top highlight ridge along each brancard
  box(root,MAT.steelMirror,x,0,zTop*.92,brancardW*.78,spec.length-.7,zTop*.18,.32)
 }

 // 2. Slim horizontal top & bottom frame bars between the brancards
 const barH=(spec.length-spec.dialH)/2-2.4
 const barY=spec.dialH/2+barH/2
 for(const sy of [-1,1]){
  box(root,MAT.steelMirror,0,sy*barY,zTop*.54,spec.lugW+.5,barH,zTop*.78,.28)
 }

 // 3. Slim flat caseback resting on the wrist at z = 0
 box(root,MAT.steelBrushedV,0,0,1.1,spec.width-.8,spec.dialH+barH*2,2.2,.35)

 // 4. Silvered opaline rectangular dial + heat-blued sword hands
 const dialZ=zTop-1.45
 const dGroup=groupAt(root,0,0,dialZ)
 put(dGroup,new T.PlaneGeometry(spec.dialW,spec.dialH),getTankDial(spec)).receiveShadow=true

 // Heat-blued steel sword hands (~10:10)
 const hLen=spec.dialW*.36
 const hour=groupAt(dGroup,0,0,.45,56*pi/180)
 slab(hour,[[-.22,-.4],[-.42,hLen*.42],[0,hLen],[.42,hLen*.42],[.22,-.4]],MAT.bluedSteel,0,.10,.02)

 const mLen=spec.dialH*.37
 const minute=groupAt(dGroup,0,0,.72,-54*pi/180)
 slab(minute,[[-.18,-.5],[-.34,mLen*.45],[0,mLen],[.34,mLen*.45],[.18,-.5]],MAT.bluedSteel,0,.10,.02)

 // Central blued pinion cap
 coin(dGroup,MAT.bluedSteel,.48,.42,.46)

 // Flat rectangular sapphire crystal sitting flush inside brancards
 put(dGroup,new T.PlaneGeometry(spec.dialW+.2,spec.dialH+.2),MAT.crystal,0,0,1.38).renderOrder=1

 // 5. Beaded steel crown at 3 o'clock with blue synthetic spinel cabochon
 const crown=groupAt(root,halfW-.1,0,zTop*.52)
 crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[1.55,0],[1.85,.45],[1.85,1.45],[1.55,1.85],[.01,1.9]],16,.14),MAT.steelMirror)
 // Blue cabochon gem dome on tip of crown
 const cab=put(crown,new T.SphereGeometry(1.18,32,20),MAT.blueCabochon,0,0,1.72)
 cab.scale.set(1,1,.78)

 // 6. Black grained calfskin leather strap fitting cleanly between the brancards
 buildLeatherStrap(root,a,b,halfL-2.6,zTop*.46,spec.lugW-.2,spec.strapEndW,2.35)

 return root
}
