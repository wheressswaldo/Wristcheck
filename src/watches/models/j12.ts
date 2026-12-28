import * as T from 'three'
import {figures,windowTex} from '../calendar.ts'
import {buildBracelet} from '../bracelet.ts'
import {buildLugs,traced} from '../case.ts'
import {foldTwice} from '../clasp.ts'
import type {ClaspStyle} from '../clasp.ts'
import {coin,facets,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Point} from '../geometry.ts'
import type {Models} from '../index.ts'
import {AUTOMATIC,BEZ0,BEZ15,BEZ30,BEZ45,CHANEL,DATE8,J12,MADE,NUMERALS,SWISS} from '../print/j12-print.ts'
import {BandPath} from '../links.ts'
import {MAT,adaptLight,canvasTex,once,sharedStd} from '../materials.ts'
import {ceramic,metal,metalLight} from '../metal.ts'
import {fitBand,wristCurve} from '../wrist.ts'

const {sin,cos,PI:pi,max,min}=Math
const {smoothstep}=T.MathUtils

const {steel,steelHand:silver,lumeCyan:lume,blackLume,crystal}=MAT
const darkSteel=metal('steel','frosted')

/** Mirror-gloss obsidian black high-tech ceramic (clearcoated physical material for case & bezel). */
const blackCeramic=once(()=>{
 const m=adaptLight(new T.MeshPhysicalMaterial({
  color:0x010102,roughness:.045,metalness:.04,
  clearcoat:1,clearcoatRoughness:.035,envMapIntensity:1.15,side:T.DoubleSide
 }))
 m.userData.shared=true
 return m
})
/** Matching ultra-gloss obsidian ceramic ShaderMaterial (roughness 0.04) for bracelet links (flips flank normals automatically). */
const bandCeramic=once(()=>{
 const m=ceramic(0x010102).clone()
 m.uniforms.studio=metalLight.studio
 m.uniforms.studioLods=metalLight.studioLods
 m.uniforms.exposure=metalLight.exposure
 m.uniforms.roughness={value:.04}
 m.userData.shared=true
 return m
})
const whiteCeramic=once(()=>sharedStd({color:0xf5f5f2,roughness:.18,metalness:.02,envMapIntensity:.85}))
const dialLacquer=once(()=>sharedStd({color:0x020204,roughness:.14,metalness:.03,envMapIntensity:.65}))
const innerStepMat=once(()=>sharedStd({color:0x22252b,roughness:.055,metalness:.55,envMapIntensity:1.50}))

// Measured from straight-on 141 px/mm front photo (1916-front.jpg) and 12.6 mm profile (wos_3.jpg).
const HEIGHT=12.6
const DIAL_Z=10.15
const DIAL_R=13.82

/** Assign vertex normals as the outward attribute so steep polished slopes stay bright. */
function outwardFromNormals(g:T.BufferGeometry){
 const n=g.attributes.normal
 g.setAttribute('outward',new T.Float32BufferAttribute(new Float32Array(n.array as Float32Array),3))
 return g
}

/** Weld seam normals at u = 0 and u = 1 on a closed cylindrical grid. */
function weldSeam(g:T.BufferGeometry,nx:number,ny:number){
 const n=g.attributes.normal
 for(let j=0;j<=ny;j++){
  const a=j*(nx+1),b=a+nx
  const x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b)
  const len=Math.hypot(x,y,z)||1
  n.setXYZ(a,x/len,y/len,z/len); n.setXYZ(b,x/len,y/len,z/len)
 }
 return g
}

/** White crisp dial print painted as an alphaMap over solid off-white ink. */
const dialPrint=once(()=>{
 const R=DIAL_R+.1
 const alphaMap=canvasTex(2048,2048,c=>{
  c.fillStyle='#000'; c.fillRect(0,0,2048,2048)
  c.translate(1024,1024); c.scale(1024/R,1024/R)
  c.fillStyle=c.strokeStyle='#fff'

  // Inner concentric railway minute track: inner ring r = 7.11, outer ring r = 7.66 mm.
  c.lineWidth=.10
  for(const r of [7.11,7.66]){
   c.beginPath(); c.arc(0,0,r,0,tau); c.stroke()
  }
  for(let i=0;i<60;i++){
   c.save(); c.rotate(i*tau/60)
   if(i%5===0)c.fillRect(-.22,-7.66,.44,.55)
   else c.fillRect(-.045,-7.66,.09,.55)
   c.restore()
  }

  // Outer chapter-ring minute ticks (skip 5-min squares and SWISS MADE ticks 28,29,31,32).
  for(let i=0;i<60;i++){
   if(i%5===0||i===28||i===29||i===31||i===32)continue
   c.save(); c.rotate(i*tau/60)
   c.fillRect(-.048,-13.30,.096,.52)
   c.restore()
  }

  // Traced CHANEL, J12, AUTOMATIC, SWISS, MADE.
  for(const p of [CHANEL,J12,AUTOMATIC,SWISS,MADE])c.fill(new Path2D(p),'evenodd')
 })
 return sharedStd({color:0xf3f3f0,alphaMap,transparent:true,depthWrite:false,roughness:.45,metalness:0,envMapIntensity:.25,polygonOffset:true,polygonOffsetFactor:-2})
})

/** Subtle silver-grey crosshair inside the inner railway circle, stopping cleanly 0.30 mm short of the inner ring. */
const crosshairMat=once(()=>{
 const R=7.2
 const alphaMap=canvasTex(1024,1024,c=>{
  c.fillStyle='#000'; c.fillRect(0,0,1024,1024)
  c.translate(512,512); c.scale(512/R,512/R)
  c.fillStyle='#fff'
  const w=.085
  // Horizontal hairline from 9 to 3 (stops at r = 6.78, leaving ~0.30 mm gap to r = 7.11).
  c.fillRect(-6.78,-w/2,13.56,w)
  // Vertical hairline segments avoiding CHANEL, J12, AUTOMATIC and stopping cleanly at ±6.78.
  // top: y_watch +4.92..+6.78 -> canvas -6.78..-4.92
  c.fillRect(-w/2,-6.78,w,1.86)
  // upper-mid: y_watch +1.08..+3.36 -> canvas -3.36..-1.08
  c.fillRect(-w/2,-3.36,w,2.28)
  // lower-mid: y_watch -2.20..-1.08 -> canvas +1.08..+2.20
  c.fillRect(-w/2,1.08,w,1.12)
  // bottom: y_watch -6.78..-5.04 -> canvas +5.04..+6.78
  c.fillRect(-w/2,5.04,w,1.74)
 })
 return sharedStd({color:0xb8bcc2,alphaMap,transparent:true,depthWrite:false,roughness:.42,metalness:.1,envMapIntensity:.3,polygonOffset:true,polygonOffsetFactor:-2})
})

/** Recessed deep black date disc matching the lacquer dial, with crisp white J12 numeral '8' at 4:30. */
const dateMat=once(()=>{
 const map=windowTex(3.6,3.6,{date:8},(c,roll)=>{
  c.fillStyle='#010102'; c.fillRect(-2,-2,4,4)
  c.fillStyle=c.strokeStyle='#f4f5f2'
  c.rotate(pi/4)
  roll('date',[-1.26,-.96,2.52,1.92],(value,posed)=>{
   if(posed){c.rotate(-pi/4);c.translate(-6.99,-6.99);c.fill(new Path2D(DATE8),'evenodd')}
   else figures(c,value,{x:0,y:0,height:1.5,pen:.26,one:1.05,two:2,gap:.2})
  })
 })
 return sharedStd({map,roughness:.18,metalness:.02,envMapIntensity:.12})
})

/** Metallic-silver bezel markings (0, 15, 30, 45 and 8 radial batons 2.50 mm long) flush on the black ceramic ring. */
const bezelPrint=once(()=>{
 const R=18.2
 const alphaMap=canvasTex(2048,2048,c=>{
  c.fillStyle='#000'; c.fillRect(0,0,2048,2048)
  c.translate(1024,1024); c.scale(1024/R,1024/R)
  c.fillStyle='#fff'
  for(const p of [BEZ0,BEZ15,BEZ30,BEZ45])c.fill(new Path2D(p),'evenodd')
  for(const h of [1,2,4,5,7,8,10,11]){
   c.save(); c.rotate(h*tau/12)
   c.fillRect(-.15,-17.45,.30,2.50)
   c.restore()
  }
 })
 return sharedStd({color:0xa4a9ae,alphaMap,transparent:true,depthWrite:false,roughness:.26,metalness:.46,envMapIntensity:.95,polygonOffset:true,polygonOffsetFactor:-2})
})

/** Calibre 12.1 manufacture movement visible through the sapphire exhibition caseback (matches wos_2.jpg & wos_6.jpg). */
const calibre121=once(()=>{
 const R=12.5
 const map=canvasTex(1024,1024,c=>{
  c.translate(512,512); c.scale(512/R,512/R)
  // Deep dark outer movement cavity & dark stepped retaining rim
  c.fillStyle='#141619'; c.beginPath(); c.arc(0,0,R,0,tau); c.fill()
  const holder=c.createRadialGradient(0,0,10.2,0,0,12.4)
  holder.addColorStop(0,'#4f5359'); holder.addColorStop(.55,'#787c82'); holder.addColorStop(1,'#24262a')
  c.fillStyle=holder; c.beginPath(); c.arc(0,0,12.25,0,tau); c.fill()
  c.fillStyle='#24262a'; c.beginPath(); c.arc(0,0,11.35,0,tau); c.fill()

  // Brass gear wheels peeking under the rhodium train bridges
  const gear=(gx:number,gy:number,gr:number,teeth:number,col='#c4a660')=>{
   c.save(); c.translate(gx,gy); c.fillStyle=col
   c.beginPath()
   for(let i=0;i<teeth*2;i++){
    const a=i*pi/teeth,rad=i%2?gr:gr*.87
    if(i)c.lineTo(cos(a)*rad,sin(a)*rad); else c.moveTo(cos(a)*rad,sin(a)*rad)
   }
   c.closePath(); c.fill()
   c.fillStyle='#27292d'; c.beginPath(); c.arc(0,0,gr*.42,0,tau); c.fill()
   c.restore()
  }
  gear(-3.2,-6.5,3.1,28,'#c8ab66')
  gear(5.2,-2.2,3.8,32,'#b89b58')
  gear(-6.3,-1.8,2.4,22,'#a4a8ae')

  // Brushed rhodium upper & right train bridges (leaving lower-left open for the prominent balance wheel!)
  const bridge=c.createLinearGradient(-10,-10,10,10)
  bridge.addColorStop(0,'#d4d7db'); bridge.addColorStop(.5,'#b4b8be'); bridge.addColorStop(1,'#8b9097')
  c.fillStyle=bridge
  // Upper barrel & train bridge (from 8:30 clockwise around 12 to 4:30)
  c.beginPath(); c.arc(0,0,10.4,-1.10*pi,.28*pi); c.arc(0,0,3.6,.28*pi,-1.10*pi,true); c.closePath(); c.fill()
  // Inner lower-right plate carrying COSC CERTIFIED
  c.beginPath(); c.arc(0,0,7.2,.05*pi,.52*pi); c.arc(0,0,2.8,.52*pi,.05*pi,true); c.closePath(); c.fill()

  c.strokeStyle='rgba(255,255,255,.28)'; c.lineWidth=.14
  for(const r of [3.6,10.4]){c.beginPath(); c.arc(0,0,r,-1.1*pi,.28*pi); c.stroke()}

  // Ruby jewels & steel bridge screws on bridges
  for(const [jx,jy,jr] of [[2.2,-5.6,.46],[4.5,-1.8,.42],[-2.0,-4.4,.42],[3.0,2.0,.40]] as const){
   c.fillStyle='#c4c8ce'; c.beginPath(); c.arc(jx,jy,jr*1.45,0,tau); c.fill()
   c.fillStyle='#ad1858'; c.beginPath(); c.arc(jx,jy,jr,0,tau); c.fill()
  }
  const screw=(sx:number,sy:number,sr:number,ang:number)=>{
   c.save(); c.translate(sx,sy); c.rotate(ang)
   c.fillStyle='#dce0e4'; c.beginPath(); c.arc(0,0,sr,0,tau); c.fill()
   c.strokeStyle='#383b40'; c.lineWidth=.22; c.beginPath(); c.moveTo(-sr*.85,0); c.lineTo(sr*.85,0); c.stroke()
   c.restore()
  }
  for(const [sx,sy,a] of [[5.2,-7.3,.5],[-7.0,-6.4,1.1],[8.2,-1.2,.2],[5.8,3.6,-.5]] as const)
   screw(sx,sy,.82,a)

  // Prominent balance wheel, hairspring, balance cock & Incabloc ruby jewel in open lower-left window (drawn AFTER bridges!)
  c.save(); c.translate(-2.7,4.2)
  // Dark recessed balance well
  c.fillStyle='#1f2126'; c.beginPath(); c.arc(0,0,3.25,0,tau); c.fill()
  // Fine spiral hairspring rings
  c.strokeStyle='#7a828c'; c.lineWidth=.10
  for(const hr of [.95,1.28,1.60]){c.beginPath(); c.arc(0,0,hr,0,tau); c.stroke()}
  // Gold variable-inertia balance rim & 4 spokes
  c.strokeStyle='#d4b668'; c.lineWidth=.54
  c.beginPath(); c.arc(0,0,2.75,0,tau); c.stroke()
  c.lineWidth=.26
  for(let i=0;i<3;i++){
   const a=i*tau/3+.4
   c.beginPath(); c.moveTo(0,0); c.lineTo(cos(a)*2.65,sin(a)*2.65); c.stroke()
  }
  c.fillStyle='#8c7338'
  for(let i=0;i<8;i++){
   const a=i*tau/8
   c.beginPath(); c.arc(cos(a)*2.50,sin(a)*2.50,.22,0,tau); c.fill()
  }
  // Brushed rhodium balance cock + Incabloc ruby setting
  c.fillStyle='#b8bcc2'
  c.beginPath(); c.roundRect(-2.6,-.7,3.4,1.4,.55); c.fill()
  c.fillStyle='#d8ba6a'; c.beginPath(); c.arc(0,0,.88,0,tau); c.fill()
  c.fillStyle='#b01858'; c.beginPath(); c.arc(0,0,.50,0,tau); c.fill()
  c.restore()

  // Upper bridge engravings cleanly in the open upper zone (r = 7.7 mm, well clear of the eccentric rotor ring!)
  const arcText=(text:string,rad:number,startDeg:number,stepDeg:number,size:number,col='#2c2f34',bottom=false)=>{
   c.fillStyle=col; c.font=`600 ${size}px Arial, sans-serif`; c.textAlign='center'; c.textBaseline='middle'
   for(let i=0;i<text.length;i++){
    const a=(startDeg+i*stepDeg)*pi/180
    c.save(); c.rotate(a); c.translate(0,bottom?rad:-rad)
    c.fillText(text[i],0,0)
    c.restore()
   }
  }
  arcText('TWENTY EIGHT (28) JEWELS',7.7,-76,3.7,.68,'#2b2e33',false)
  arcText('CHANEL',7.7,26,4.9,.74,'#23262b',false)
  arcText('COSC CERTIFIED',5.5,-16,-6.2,.56,'#3f4349',true)

  // Signature Chanel Calibre 12.1 eccentric openwork circular tungsten rotor (shifted downward +1.55 mm toward 6h!)
  c.save()
  c.fillStyle='rgba(0,0,0,.38)'
  c.beginPath(); c.arc(.2,.2,11.55,0,pi); c.arc(.2,.2,7.6,pi,0,true); c.closePath(); c.fill()
  c.restore()

  // Heavy outer tungsten oscillating arc (lower half: angle 0..pi in canvas = 3h -> 6h -> 9h)
  const rotGrad=c.createLinearGradient(-11,0,11,11)
  rotGrad.addColorStop(0,'#e4e7eb'); rotGrad.addColorStop(.45,'#c6cad0'); rotGrad.addColorStop(.8,'#9ea3aa'); rotGrad.addColorStop(1,'#d6dade')
  c.fillStyle=rotGrad
  c.beginPath()
  c.arc(0,0,11.45,0,pi)
  c.arc(0,0,7.55,pi,0,true)
  c.closePath(); c.fill()

  // Thick eccentric circular openwork ring (centered at y = +1.55, r = 6.25 -> top clears bridge text by >1.5 mm, bottom merges into arc!)
  c.strokeStyle='#cfd3d9'; c.lineWidth=1.55
  c.beginPath(); c.arc(0,1.55,6.25,0,tau); c.stroke()
  c.strokeStyle='#5a5e65'; c.lineWidth=.18
  c.beginPath(); c.arc(0,1.55,5.48,0,tau); c.stroke()
  c.beginPath(); c.arc(0,1.55,7.02,0,tau); c.stroke()

  // Central rotor bearing hub & beveled concentric rings (outer rotor arcs only on lower semicircle 0..pi!)
  c.fillStyle='#c8ccd2'; c.beginPath(); c.arc(0,0,3.15,0,tau); c.fill()
  c.strokeStyle='#565a61'; c.lineWidth=.22
  for(const r of [1.40,2.20,3.15]){c.beginPath(); c.arc(0,0,r,0,tau); c.stroke()}
  for(const r of [7.55,11.45]){c.beginPath(); c.arc(0,0,r,0,pi); c.stroke()}
  c.strokeStyle='#3c4046'; c.lineWidth=.32
  c.beginPath(); c.moveTo(-1.05,-.5); c.lineTo(1.05,.5); c.stroke()

  // Rotor engravings: CALIBRE 12.1 (left arc), CHANEL (bottom), SWISS MADE (right arc)
  const botText=(text:string,rad:number,centerDeg:number,stepDeg:number,size:number)=>{
   c.fillStyle='#1d1f23'; c.font=`600 ${size}px Arial, sans-serif`; c.textAlign='center'; c.textBaseline='middle'
   const start=centerDeg-(text.length-1)*stepDeg/2
   for(let i=0;i<text.length;i++){
    const a=(start+i*stepDeg)*pi/180
    c.save(); c.rotate(a); c.translate(0,rad)
    c.fillText(text[i],0,0)
    c.restore()
   }
  }
  botText('CHANEL',9.65,0,-6.6,1.10)
  botText('CALIBRE 12.1',9.65,62,-4.7,.86)
  botText('SWISS MADE',9.65,-58,-5.0,.86)
 })
 return sharedStd({map,roughness:.36,metalness:.55,envMapIntensity:.75})
})

/** Build the 3D profiled black-lacquered dial with crisp concentric inner bevel ring and 4:30 date cutout. */
function buildDial(p:T.Group){
 const dateCut=once(()=>{
  const R=DIAL_R+.08
  const alphaMap=canvasTex(1024,1024,c=>{
   c.fillStyle='#fff'; c.fillRect(0,0,1024,1024)
   c.translate(512,512); c.scale(512/R,512/R)
   c.save(); c.rotate(135*pi/180)
   c.fillStyle='#000'
   c.beginPath(); c.roundRect(-.96,-11.15,1.92,2.52,.18); c.fill()
   c.restore()
  })
  return sharedStd({color:0x020204,alphaMap,alphaTest:.5,roughness:.14,metalness:.03,envMapIntensity:.68})
 })

 // Profiled dial disc: recessed center (r < 7.82 at z=-0.18), stepped bevel (7.82..8.28),
 // flat outer numeral ring (8.28..12.60 at z=0), sloped chapter ring (12.60..13.52), steep rehaut wall.
 const profile:[number,number][]=[
  [.01,-.18],[7.82,-.18],[7.92,-.15],[8.12,-.03],[8.28,0],
  [12.60,0],[12.70,.05],[13.52,.42],[13.72,1.10],[13.84,1.95]
 ]
 const R=DIAL_R+.08,nx=160,ny=profile.length-1
 const g=grid(nx,ny,(u,v)=>{
  const [r,z]=profile[Math.round(v*ny)],t=u*tau
  return [sin(t)*r,cos(t)*r,z]
 })
 weldSeam(g,nx,ny)
 const pos=g.attributes.position,uv=g.attributes.uv
 for(let i=0;i<pos.count;i++)uv.setXY(i,(pos.getX(i)+R)/(2*R),(pos.getY(i)+R)/(2*R))
 put(p,g,dateCut()).receiveShadow=true

 // Crisp continuous 360° glossy concentric inner bevel ring outside the inner railway (r = 7.80..8.28).
 put(p,outwardFromNormals(polar([[7.80,-.175],[7.88,-.155],[8.06,-.028],[8.22,.010],[8.28,.004]],0,0,160)),innerStepMat())

 // Recessed 4:30 date aperture inner bevel wall & deep black date disc underneath.
 const dg=groupAt(p,0,0,0,-135*pi/180)
 const wallMat=sharedStd({color:0x262930,roughness:.12,metalness:.38,envMapIntensity:1.15})
 const w0=.96,w1=.90,y0=8.63,y1=11.15,y0i=8.70,y1i=11.08
 facets(dg,[
  [[-w0,y0,0],[w0,y0,0],[w1,y0i,-.25],[-w1,y0i,-.25]],
  [[w0,y0,0],[w0,y1,0],[w1,y1i,-.25],[w1,y0i,-.25]],
  [[w0,y1,0],[-w0,y1,0],[-w1,y1i,-.25],[w1,y1i,-.25]],
  [[-w0,y1,0],[-w0,y0,0],[-w1,y0i,-.25],[-w1,y1i,-.25]]
 ],wallMat)
 put(p,new T.PlaneGeometry(3.6,3.6),dateMat(),6.99,-6.99,-.24).receiveShadow=true
 put(p,new T.CircleGeometry(13.8,64),dialLacquer(),0,0,-.30)

 // Print overlays: follow the inner 0.18 mm recess and sloped outer chapter ring cleanly.
 const printR=DIAL_R+.1
 const printProfile:[number,number][]=[
  [.01,-.17],[7.78,-.17],[7.90,-.11],[8.26,.01],[12.60,.01],[12.70,.06],[13.52,.43]
 ]
 const pg=grid(160,printProfile.length-1,(u,v)=>{
  const [r,z]=printProfile[Math.round(v*(printProfile.length-1))],t=u*tau
  return [sin(t)*r,cos(t)*r,z]
 })
 const ppos=pg.attributes.position,puv=pg.attributes.uv
 for(let i=0;i<ppos.count;i++)puv.setXY(i,(ppos.getX(i)+printR)/(2*printR),(ppos.getY(i)+printR)/(2*printR))
 put(p,pg,dialPrint())

 // Silver-grey crosshair inside the inner railway circle (at z = -0.171)
 put(p,new T.PlaneGeometry(14.4,14.4),crosshairMat(),0,0,-.171)

 // 12 3D applied glossy white ceramic Arabic numerals traced directly from the H5697 front photo.
 const numMat=whiteCeramic()
 for(const {outer,holes} of NUMERALS){
  const shape=new T.Shape()
  for(let i=0;i<outer.length;i+=2){
   if(i)shape.lineTo(outer[i],outer[i+1]); else shape.moveTo(outer[i],outer[i+1])
  }
  shape.closePath()
  for(const hole of holes){
   const hp=new T.Path()
   for(let i=0;i<hole.length;i+=2){
    if(i)hp.lineTo(hole[i],hole[i+1]); else hp.moveTo(hole[i],hole[i+1])
   }
   hp.closePath()
   shape.holes.push(hp)
  }
  const geo=new T.ExtrudeGeometry(shape,{
   depth:.20,bevelEnabled:true,bevelThickness:.04,bevelSize:.012,bevelOffset:0,bevelSegments:2,curveSegments:4
  })
  put(p,geo,numMat,0,0,-.01)
 }

 // 12 3D luminous square indices on the outer sloped chapter ring (r = 13.06 mm).
 for(let i=0;i<12;i++){
  const g5=groupAt(p,0,0,0,-i*tau/12)
  const w=.74,z0=.14,z1=.36
  const pts:Point[][]=[
   [[-w/2,12.84,z0],[w/2,12.84,z0],[w/2,13.30,z1],[-w/2,13.30,z1]],
   [[-w/2+.04,12.87,z0+.11],[w/2-.04,12.87,z0+.11],[w/2-.04,13.27,z1+.11],[-w/2+.04,13.27,z1+.11]]
  ]
  const [b,t]=pts
  facets(g5,[t,...[0,1,2,3].map(k=>{const n=(k+1)%4;return [b[k],b[n],t[n],t[k]]})],lume)
 }
}

/** Build the Chanel J12 Calibre 12.1 equal-width baton hands with black Super-LumiNova inlays and arrow seconds hand. */
function buildHands(p:T.Group){
 // Hour & minute hands: equal 0.76 mm width rhodium-plated frames with smooth level transition across the lume channel.
 for(const [name,z,angle,tip,inStart,inEnd,hubR] of [
  ['hour',.60,54.9,7.66,4.05,7.15,1.06],
  ['minute',1.00,-52.3,12.28,5.40,11.75,.84]
 ] as const){
  const hand=handAt(p,name,z,angle*pi/180)
  const hw=.38,tw=.20,edge=.055,rTop=.138,chamf=.14
  const solidEnd=inStart
  // Solid inner stem with symmetric 29° outer chamfers meeting a level crown at rTop (bright rhodium gleam, zero mid-shaft cliff!)
  const inX=hw-chamf
  facets(hand,[
   [[-hw,0,0],[-hw,solidEnd,0],[-hw,solidEnd,edge],[-hw,0,edge]],
   [[hw,0,0],[hw,0,edge],[hw,solidEnd,edge],[hw,solidEnd,0]],
   [[-hw,0,edge],[-hw,solidEnd,edge],[-inX,solidEnd,rTop],[-inX,0,rTop]],
   [[-inX,0,rTop],[-inX,solidEnd,rTop],[inX,solidEnd,rTop],[inX,0,rTop]],
   [[inX,0,rTop],[inX,solidEnd,rTop],[hw,solidEnd,edge],[hw,0,edge]],
   [[-hw,0,0],[hw,0,0],[hw,solidEnd,0],[-hw,solidEnd,0]]
  ],silver)
  // Bevelled outer frame rails around the black Super-LumiNova channel (~30° rail slopes catching front light)
  for(const s of [-1,1]){
   const xIn=s*tw,xOut=s*hw,xMid=(xIn+xOut)*.5
   const a=min(xIn,xOut),b=max(xIn,xOut)
   facets(hand,[
    [[a,solidEnd,edge],[xMid,solidEnd,rTop],[xMid,inEnd,rTop],[a,inEnd,edge]],
    [[xMid,solidEnd,rTop],[b,solidEnd,edge],[b,inEnd,edge],[xMid,inEnd,rTop]],
    [[a,solidEnd,0],[a,inEnd,0],[a,inEnd,edge],[a,solidEnd,edge]],
    [[b,solidEnd,0],[b,solidEnd,edge],[b,inEnd,edge],[b,inEnd,0]],
    [[a,solidEnd,0],[b,solidEnd,0],[b,inEnd,0],[a,inEnd,0]]
   ],silver)
  }
  // Bevelled tip cap closing the end of the hand
  const tMid=(inEnd+tip)*.5
  facets(hand,[
   [[-hw,inEnd,edge],[hw,inEnd,edge],[hw*.88,tMid,rTop],[-hw*.88,tMid,rTop]],
   [[-hw*.88,tMid,rTop],[hw*.88,tMid,rTop],[hw*.92,tip,edge],[-hw*.92,tip,edge]],
   [[-hw,inEnd,0],[-hw*.92,tip,0],[-hw*.92,tip,edge],[-hw,inEnd,edge]],
   [[hw,inEnd,0],[hw,inEnd,edge],[hw*.92,tip,edge],[hw*.92,tip,0]],
   [[-hw*.92,tip,0],[hw*.92,tip,0],[hw*.92,tip,edge],[-hw*.92,tip,edge]],
   [[-hw,inEnd,0],[hw,inEnd,0],[hw*.92,tip,0],[-hw*.92,tip,0]]
  ],silver)
  // Solid backing floor under the black lume inlay
  facets(hand,[[[-tw,solidEnd,0],[tw,solidEnd,0],[tw,inEnd,0],[-tw,inEnd,0]]],silver)
  // Black Super-LumiNova inlay (dark matte charcoal in daylight, legible soft glow in Night scene!)
  slab(hand,[[-tw+.01,solidEnd+.02],[tw-.01,solidEnd+.02],[tw-.01,inEnd-.02],[-tw+.01,inEnd-.02]],blackLume,.02,.085,.006)
  // Stepped bevelled circular polished hub
  put(hand,polar([[0,.22],[hubR*.58,.22],[hubR*.88,.14],[hubR,.04],[hubR,-.06]],0,0,64),silver)
 }

 // Seconds hand: rhodium needle, solid-tipped triangular arrowhead with black lume center, flat-topped counterweight disc.
 const sec=handAt(p,'seconds',1.40,-231*pi/180)
 const nw=.095,ne=.03,nr=.092
 facets(sec,[
  [[-nw,-4.95,ne],[-nw,10.12,ne],[0,10.12,nr],[0,-4.95,nr]],
  [[0,-4.95,nr],[0,10.12,nr],[nw,10.12,ne],[nw,-4.95,ne]],
  [[-nw,-4.95,0],[-nw,10.12,0],[-nw,10.12,ne],[-nw,-4.95,ne]],
  [[nw,-4.95,0],[nw,-4.95,ne],[nw,10.12,ne],[nw,10.12,0]],
  [[-nw,-4.95,0],[nw,-4.95,0],[nw,10.12,0],[-nw,10.12,0]]
 ],silver)
 // Bright flat-topped bevelled circular counterweight disc at y = -4.95 mm
 put(sec,polar([[0,.105],[.38,.105],[.50,.045],[.50,-.02]],0,0,48),silver,0,-4.95,0)
 // Triangular arrowhead (y = 10.05..12.40 mm) with solid bright triangular nose (11.40..12.40) and lume pocket (10.30..11.40)
 const ay0=10.05,ay1=12.40,aw=.47,iy0=10.30,iy1=11.40,iw=.25,sh=.04,sr=.092
 const bar=(ax:number,ay:number,bx:number,by:number,cx:number,cy:number,dx:number,dy:number)=>{
  const m1x=(ax+dx)*.5,m1y=(ay+dy)*.5,m2x=(bx+cx)*.5,m2y=(by+cy)*.5
  facets(sec,[
   [[ax,ay,sh],[bx,by,sh],[m2x,m2y,sr],[m1x,m1y,sr]],
   [[m1x,m1y,sr],[m2x,m2y,sr],[cx,cy,sh],[dx,dy,sh]],
   [[ax,ay,0],[dx,dy,0],[cx,cy,0],[bx,by,0]],
   [[ax,ay,0],[bx,by,0],[bx,by,sh],[ax,ay,sh]],
   [[dx,dy,0],[dx,dy,sh],[cx,cy,sh],[cx,cy,0]]
  ],silver)
 }
 bar(-aw,ay0,aw,ay0,iw,iy0,-iw,iy0)
 bar(-aw,ay0,0,ay1,0,iy1,-iw,iy0)
 bar(iw,iy0,0,iy1,0,ay1,aw,ay0)
 // Solid bright triangular tip closing the nose (y = 11.38..12.40)
 facets(sec,[
  [[0,iy1,sr],[-.16,iy1+.02,sh],[0,ay1,sh]],
  [[0,iy1,sr],[0,ay1,sh],[.16,iy1+.02,sh]]
 ],silver)
 // Black Super-LumiNova triangular inlay inside arrowhead pocket
 slab(sec,[[-iw+.01,iy0+.01],[iw-.01,iy0+.01],[0,iy1-.02]],blackLume,.01,.052,.005)
 // Stepped bevelled center hub, pinion cap, and center pin dimple
 put(sec,polar([[0,.18],[.28,.18],[.48,.10],[.56,.02],[.56,-.08]],0,0,64),silver)
 put(sec,polar([[0,.22],[.14,.22],[.22,.16],[.22,.10]],0,0,48),steel)
 coin(sec,MAT.darkVoid,.095,.215,.012)
}

/** Build the 40-notch scalloped polished steel bezel, mirror-gloss black ceramic insert, narrow steel lip, and flat crystal. */
function buildBezel(root:T.Object3D){
 // 1. 40-notch scalloped polished steel carrier (r = 18.02..19.00, Z = 7.98..10.38).
 // Unbroken continuous polished steel upper crest (scoopWeight = 0 on top rows) with crisp, shallower teardrop flutes on the lower flank.
 const prof:[number,number,number][]=[
  [17.98,10.35,0],
  [18.18,10.38,0],
  [18.42,10.34,0],
  [18.62,10.22,.16],
  [18.78,10.02,.52],
  [18.92,9.76,.85],
  [18.99,9.44,1.00],
  [19.00,9.10,.96],
  [18.98,8.76,.76],
  [18.93,8.46,.42],
  [18.85,8.24,.10],
  [18.66,8.06,0],
  [18.30,7.98,0],
  [17.70,7.98,0]
 ]
 const nx=40*16,ny=prof.length-1
 const bezelGeo=grid(nx,ny,(u,v)=>{
  const [r0,z0,w]=prof[Math.round(v*ny)]
  const t=u*tau
  const phase=(cos(40*t)+1)*.5
  const scoop=(smoothstep(phase,.38,1)**1.75)*w
  const r=r0-.29*scoop
  const z=z0-.025*scoop
  return [sin(t)*r,cos(t)*r,z]
 })
 weldSeam(bezelGeo,nx,ny)
 outwardFromNormals(bezelGeo)
 put(root,bezelGeo,steel)

 // 2. Mirror-gloss black ceramic/varnished-sapphire bezel insert (r = 14.12..18.08, Z = 12.48 sloping cleanly to 10.35).
 const insProfile:[number,number][]=[
  [14.12,12.44],[14.20,12.49],[14.75,12.30],[15.50,11.96],
  [16.30,11.54],[17.10,11.06],[17.75,10.62],[18.08,10.36],[18.12,10.24]
 ]
 put(root,outwardFromNormals(polar(insProfile,0,0,192)),blackCeramic())

 // 3. Metallic-silver bezel markings (0, 15, 30, 45 and 8 radial bars) conformal over the sloped bezel insert.
 const markProf:[number,number][]=[
  [14.30,12.46],[15.00,12.19],[15.80,11.80],[16.60,11.36],[17.40,10.86],[18.00,10.44]
 ]
 const MR=18.2
 const mg=grid(192,markProf.length-1,(u,v)=>{
  const [r,z]=markProf[Math.round(v*(markProf.length-1))],t=u*tau
  return [sin(t)*r,cos(t)*r,z+.018]
 })
 const mpos=mg.attributes.position,muv=mg.attributes.uv
 for(let i=0;i<mpos.count;i++)muv.setXY(i,(mpos.getX(i)+MR)/(2*MR),(mpos.getY(i)+MR)/(2*MR))
 put(root,mg,bezelPrint())

 // 4. Narrow polished stainless-steel inner bezel thread framing the crystal & dial opening (r = 13.82..14.16).
 const lipProfile:[number,number][]=[
  [13.78,11.95],[13.84,12.38],[13.94,12.50],[14.08,12.51],[14.16,12.47],[14.18,12.35]
 ]
 put(root,outwardFromNormals(polar(lipProfile,0,0,160)),steel)

 // 5. Flat sapphire crystal at Z = 12.60 mm.
 const crys=polar([[0,HEIGHT],[13.82,HEIGHT],[14.00,12.58],[14.10,12.50]],0,0,128)
 put(root,crys,crystal).renderOrder=1
}

// Ceramic case deck height & outer plan curve (zero tangent at y = 0 eliminates 9 o'clock flank pinch!).
const lugTop=traced([[0,8.02],[12,7.96],[16.5,7.66],[18.5,7.02],[20.0,6.02],[21.2,4.90],[22.0,4.25]])
const lugBot=traced([[0,2.30],[14,2.25],[17.5,2.05],[19.8,1.72],[21.2,1.50],[22.0,1.42]])
const lugEdge=traced([
 [0,18.50],[.8,18.498],[2.5,18.33],[5.0,17.81],[7.0,17.12],[9.5,15.95],
 [12,14.95],[14,14.18],[16,13.38],[18,12.58],[19,12.16],[20,11.70],
 [20.6,11.35],[21.2,10.78],[21.7,9.95],[22.0,9.15]
])

/** Sculpted integrated ceramic crown guards rising sharply at y = 3.38 mm with a tight ~0.22 mm crown gap. */
const crownGuard={
 shoulder:3.38,
 width:(y:number)=>{
  if(y<=3.38||y>=6.35)return 0
  const rise=smoothstep(y,3.38,3.66)
  const back=1-smoothstep(y,4.22,6.35)
  return max(0,(20.42-lugEdge(y))*rise*back)
 }
}

/** Build the monobloc black ceramic case, integrated lugs, crown guards, 16-flute crown + cabochon, and exhibition back. */
function buildCase(root:T.Object3D){
 const cer=blackCeramic()

 // 1. Round ceramic midcase core recessed slightly inside lugEdge (r_max = 18.08 mm under bezel)
 // so buildLugs alone forms one seamless 9 o'clock flank with zero mesh collision,
 // plus a flat ceramic caseback deck across r = 14.2..16.6 mm at Z = 1.05 mm for flush countersunk screws.
 const bodyProfile:[number,number][]=[
  [13.75,11.95],[13.75,8.02],[17.95,8.02],[18.08,7.40],
  [18.08,3.80],[17.70,2.25],[16.65,1.15],[15.20,1.05],[14.30,1.02],
  [14.10,.28],[13.80,0],[12.55,0],[12.42,.22]
 ]
 put(root,outwardFromNormals(polar(bodyProfile,0,0,160)),cer)

 // 2. Integrated black ceramic lugs + right-side sculpted crown guards (hull-tapered bevel & raised lug undersides).
 buildLugs(root,{
  inner:9.05,length:22.00,clip:17.50,
  top:lugTop,bottom:lugBot,edge:lugEdge,
  guard:crownGuard,
  bevel:.48,fall:.55,belly:.18,tip:1.05,rake:.55,
  face:cer,flank:cer,edgeFinish:cer
 })

 // 3. Exhibition sapphire caseback oriented with back.rotation.y = pi (12 o'clock up, crown left, matching wos_2.jpg!).
 const back=groupAt(root,0,0,0)
 back.rotation.y=pi
 // Subtle recessed dark-steel inner lip around the clear 12.40 mm sapphire exhibition aperture
 put(back,polar([[12.22,-.34],[12.40,-.08],[12.54,-.08],[12.60,-.34]],0,0,128),darkSteel)
 // Calibre 12.1 movement face sitting at Z = 0.34 mm (local z = -0.34 in y-flipped back group)
 put(back,new T.CircleGeometry(12.42,128),calibre121(),0,0,-.34)
 // Exhibition sapphire glass at Z = 0.08 mm (local z = -0.08)
 put(back,new T.CircleGeometry(12.46,128),crystal,0,0,-.08).renderOrder=1

 // 4 flush countersunk slotted steel caseback screws at (±11.2, ±11.0) on the flat Z = 1.05 mm ceramic back flange.
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const sg=groupAt(back,sx*11.2,sy*11.0,-1.08)
  // Dark recessed countersink bore + flush domed slotted steel screw head (dia = 1.80 mm)
  put(sg,polar([[.98,-.30],[.98,.01],[.92,.01],[.92,-.26]],0,0,32),MAT.darkVoid)
  put(sg,polar([[0,.015],[.76,0],[.90,-.07],[.90,-.24]],0,0,32),steel)
  const slot=new T.BoxGeometry(1.58,.19,.14)
  put(sg,slot,MAT.darkVoid,0,0,-.025).rotation.z=(sx*sy>0?.55:-.55)
 }

 // 5. Screw-down polished steel crown (6.48 mm OD, centered at Z = 4.98 mm) with 16 smooth rounded ribs + 5.04 mm domed cabochon.
 const crown=groupAt(root,18.45,0,4.98)
 crown.rotation.y=pi/2
 // Solid crown tube & inner collar sealing directly into the ceramic flank (zero floating gap)
 put(crown,polar([[0,0],[2.10,0],[2.10,.68],[2.95,.68],[2.95,.85],[1.80,.85]],0,0,48),steel)
 // Smooth rounded 16-flute glossy steel barrel (r = 3.24 mm -> 6.48 mm OD, x = 19.10..21.60 mm)
 const crownGrip=polar([
  [2.72,.65],[3.02,.76],[3.20,.96],[3.24,1.25],
  [3.24,2.65],[3.20,2.92],[3.00,3.10],[2.72,3.16]
 ],16,.30,16*16,.62)
 put(crown,outwardFromNormals(crownGrip),steel)
 // Smooth polished steel bezel rim framing the domed ceramic cabochon
 put(crown,outwardFromNormals(polar([
  [2.46,3.20],[2.64,3.23],[2.84,3.12],[2.84,2.96],[2.46,2.96]
 ],0,0,64)),steel)
 // Domed mirror-gloss black ceramic cabochon (5.04 mm OD, reaching x = 18.45 + 3.81 = 22.26 mm)
 put(crown,outwardFromNormals(polar([
  [0,3.81],[.70,3.77],[1.40,3.64],[1.98,3.44],[2.42,3.21],[2.52,3.04]
 ],0,0,64)),cer)
}

/** Build the 3-row mirror-gloss black ceramic bracelet with pillowed links, pin back-dots, and seamless butterfly clasp. */
function buildBand(root:T.Object3D,a:number,b:number){
 const cer=bandCeramic()
 const width=18.1,claspWidth=16.5,thick=3.2,pitch=8.15
 const startY=21.65,startZ=2.85
 const backPin=new T.CylinderGeometry(.52,.52,.04,16).rotateX(pi/2)

 // Seamless hidden buttonless triple-folding steel butterfly clasp (half = 0).
 // bracelet.ts bridges the center ceramic link at s = 0; rig.ts draws the folding blades from foldTwice.
 const clasp:ClaspStyle={half:0,build(space){
  const w=space.width/2-.8,{top,low}=space
  // Subtle recessed hairline split groove across the outer butterfly closure at s = 0 (matching wos_5.jpg)
  for(const [name,half,s0,s1] of [['clasp-lock',6,.12,12.0],['clasp-link',12,-12.0,-.12]] as const){
   const leaf=space.piece(name,half)
   leaf.tile({x:[-w+.3,w-.3],s:[s0,s1],top:low+.28,low:low-.06,face:steel,edge:steel,bevel:.05})
   leaf.done()
  }
  // Subtle dark closure notch across the center link at s = 0
  const seam=space.piece('clasp-lock',6)
  seam.tile({x:[-space.width*.18,space.width*.18],s:[-.12,.12],top:top+.26,low:top+.16,face:MAT.darkVoid,edge:MAT.darkVoid,bevel:.02})
  seam.done()
  foldTwice(space,0)
 }}

 buildBracelet(root,{
  path:new BandPath(wristCurve(a,b,startY,startZ,thick/2+.52)),
  pitch,thick,arch:.62,roll:1.15,gap:.08,
  taper:claspWidth/width,taperLength:32,
  columns:[
   {x:-width*.35,width:width*.30,face:cer,edge:cer,side:cer,bevel:.26,crown:.14},
   {x:0,width:width*.40,face:cer,edge:cer,phase:.5,lift:.24,bevel:.28,crown:.26},
   {x:width*.35,width:width*.30,face:cer,edge:cer,side:cer,bevel:.26,crown:.14}
  ],
  endLink:{from:14.5,top:y=>lugTop(y)-.18,bend:19.2},
  clasp,
  detail(links,frame,{column,x}){
   // Subtle recessed circular pin holes on the underside of each outer ceramic link (verified on wos_2.jpg & wos_6.jpg).
   if(column===1)return
   links.part(frame,backPin.clone().translate(0,0,-thick/2+.015),MAT.darkVoid,x)
  }
 })

 // Seal the end-link column seams inside both band halves (station = 0 so head-only views stay clean & swap animation treats them as end links).
 for(const half of ['band-12','band-6'] as const){
  const grp=root.getObjectByName(half)
  if(!grp)continue
  const floor=grid(1,6,(u,v)=>{
   const x=(u*2-1)*8.85,y=15.6+v*6.20,z=3.05-v*.75
   return [x,y,z]
  })
  const count=floor.attributes.position.count
  floor.setAttribute('station',new T.Float32BufferAttribute(new Float32Array(count),1))
  put(grp,floor,MAT.darkVoid)
 }
}

function j12(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildBezel(root)
 const p=groupAt(root,0,0,DIAL_Z)
 buildDial(p)
 buildHands(p)
 fitBand(root,a,b,(band,a,b)=>buildBand(band,a,b))
 return root
}

export const models:Models={
 'chanel-j12-38':(a,b)=>j12(a,b)
}
