import * as T from 'three'
import {engraving} from '../../clasp.ts'
import {
 box,coin,flutes,grid,groupAt,handAt,mirror,polar,put,slab,tau
} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,once,seeded,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {NUMS_BOT,NUMS_L,NUMS_R,NUMS_TOP} from '../../print/reverso-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models} from '../../index.ts'

const {sin,cos,PI:pi}=Math
const {lerp}=T.MathUtils

const steel=metal('steel','polish')
const satin=metal('steel','satin')
const soft=metal('steel','soft')
const bluedHand=sharedStd({color:0x1f64c4,roughness:.18,metalness:.55,envMapIntensity:1.15})

// Published JLC Q2548440 dimensions: 40.1 mm lug-to-lug x 24.4 mm width x 7.56 mm thickness, 18 mm lugs -> 16 mm double folding buckle.
const HALF_W=12.20
const BODY_Y=14.65
const LUG_IN=9.00
const H_TOTAL=7.56
const CASE_TOP=7.38
const DIAL_Z=6.12
/** Top of the thin step around the dial. */
const FRAME=7.22
/** Where the gadroons begin, from the middle, and the height of the case between them. */
const RIBS=11.62,RIB_Z=6.95
const DIAL_W=8.92
const DIAL_H=10.68
const BAR_Y=17.55
const BAR_Z=2.65

function ensureFacing(g:T.BufferGeometry,dir:[number,number,number]){
 const pos=g.attributes.position,idx=g.index
 if(!idx)return
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 let dot=0
 for(let i=0;i<idx.count;i+=3){
  a.fromBufferAttribute(pos,idx.getX(i))
  b.fromBufferAttribute(pos,idx.getX(i+1))
  c.fromBufferAttribute(pos,idx.getX(i+2))
  b.sub(a);c.sub(a);b.cross(c)
  dot+=b.x*dir[0]+b.y*dir[1]+b.z*dir[2]
 }
 if(dot<0){
  for(let i=0;i<idx.count;i+=3){
   const tmp=idx.getX(i+1)
   idx.setX(i+1,idx.getX(i+2))
   idx.setX(i+2,tmp)
  }
  idx.needsUpdate=true
 }
 g.computeVertexNormals()
}

/* ---------- Silvered Two-Tone Guilloché Art Deco Dial ---------- */

const dialMat=once(()=>sharedStd({
 roughness:.46,metalness:.10,envMapIntensity:.46,
 map:canvasTex(1600,1920,c=>{
  const W=DIAL_W+.2,H=DIAL_H+.2
  c.translate(800,960);c.scale(800/W,960/H)

  // Soft silvered opaline vertical-brushed outer frame
  const bg=c.createLinearGradient(-W,-H,W,H)
  bg.addColorStop(0,'#f2f3f5');bg.addColorStop(.5,'#e8eaed');bg.addColorStop(1,'#dfe2e6')
  c.fillStyle=bg;c.fillRect(-W,-H,W*2,H*2)

  // Fine vertical satin brushing on outer perimeter
  const rand=seeded(254844)
  for(let x=-W;x<=W;x+=.07){
   const v=rand()
   c.fillStyle=v>.5?'rgba(255,255,255,0.12)':'rgba(130,136,146,0.08)'
   c.fillRect(x,-H,.035,H*2)
  }

  // Inner sunburst guilloché rectangular field (|x| < 4.10, |y| < 5.95)
  const iw=4.12,ih=5.95
  c.save()
  c.beginPath();c.rect(-iw,-ih,iw*2,ih*2);c.clip()
  c.fillStyle='#eff1f3';c.fillRect(-iw,-ih,iw*2,ih*2)
  const rays=64
  for(let i=0;i<rays;i++){
   const a0=i*tau/rays,a1=(i+.5)*tau/rays,a2=(i+1)*tau/rays
   const R=10.5
   c.fillStyle='rgba(255,255,255,0.45)'
   c.beginPath();c.moveTo(0,0);c.lineTo(cos(a0)*R,sin(a0)*R);c.lineTo(cos(a1)*R,sin(a1)*R);c.closePath();c.fill()
   c.fillStyle='rgba(155,162,172,0.16)'
   c.beginPath();c.moveTo(0,0);c.lineTo(cos(a1)*R,sin(a1)*R);c.lineTo(cos(a2)*R,sin(a2)*R);c.closePath();c.fill()
  }
  const rg=c.createRadialGradient(0,0,.3,0,0,7.2)
  rg.addColorStop(0,'rgba(244,245,247,0.55)')
  rg.addColorStop(.25,'rgba(244,245,247,0)')
  rg.addColorStop(1,'rgba(180,186,195,0.10)')
  c.fillStyle=rg;c.fillRect(-iw,-ih,iw*2,ih*2)
  c.restore()

  // Rectangular railway minute track (delicate fine hairline frame + 60 crisp radial ticks)
  const ow=4.72,oh=6.54
  c.strokeStyle='rgba(24,26,31,0.34)';c.lineWidth=.055
  c.strokeRect(-ow,-oh,ow*2,oh*2)
  c.strokeRect(-iw,-ih,iw*2,ih*2)

  // 60 radial minute ticks clipped neatly between inner and outer rectangles!
  c.save()
  c.beginPath()
  c.rect(-ow,-oh,ow*2,oh*2)
  c.rect(iw,-ih,-iw*2,ih*2)
  c.clip('evenodd')
  for(let i=0;i<60;i++){
   const a=i*tau/60-pi/2
   const bold=i%5===0
   c.strokeStyle='#14161a'
   c.lineWidth=bold?.24:.11
   c.beginPath()
   c.moveTo(cos(a)*3.5,sin(a)*3.5)
   c.lineTo(cos(a)*9.5,sin(a)*9.5)
   c.stroke()
  }
  c.restore()

  // Subtle fine outer border framing the silvered dial edge
  c.strokeStyle='rgba(120,126,136,0.38)';c.lineWidth=.12
  c.strokeRect(-8.78,-10.52,17.56,21.04)

  // Traced Art Deco Arabic numerals 1..12 from official Q2548440 front photo
  c.fillStyle='#101216'
  for(const path of [NUMS_TOP,NUMS_BOT,NUMS_L,NUMS_R]){
   c.fill(new Path2D(path),'evenodd')
  }

  // JLC JL anchor emblem + JAEGER-LECOULTRE signature above center (canvas y negative = 12h)
  c.save()
  c.strokeStyle='#181a1f';c.fillStyle='#181a1f'
  // JL emblem, clear of the name below it
  c.save();c.translate(0,-.42)
  c.lineWidth=.08
  c.beginPath();c.moveTo(-.48,-4.15);c.lineTo(.48,-4.15);c.stroke()
  c.beginPath();c.moveTo(-.14,-4.15);c.lineTo(-.14,-3.72);c.arc(-.34,-3.72,.20,0,pi*.8);c.stroke()
  c.beginPath();c.moveTo(.14,-4.15);c.lineTo(.14,-3.72);c.lineTo(.44,-3.72);c.stroke()
  c.restore()
  // JAEGER-LECOULTRE serif wordmark + underline rule
  c.textAlign='center';c.textBaseline='middle'
  c.font='600 .66px Georgia,"Times New Roman",serif'
  c.fillText('JAEGER-LECOULTRE',0,-3.38)
  c.fillRect(-3.05,-3.04,6.10,.055)
  c.restore()

  // SWISS MADE flanking 6 at bottom
  c.fillStyle='#181a1f';c.textAlign='center';c.textBaseline='middle'
  c.font='600 .38px Arial,sans-serif'
  c.fillText('SWISS',-1.58,9.68)
  c.fillText('MADE',1.58,9.68)
 })
}))

/* ---------- Reversible Rectangular Art Deco Case with 3 Gadroons ---------- */

/** Points of a crowned edge from the dial outward, each with the slope it is lit by: over the top, then rolled down by `round`. */
function crown(from:number,to:number,round=.7){
 const lean=-8*pi/180,turn=24*pi/180,wide=(to-from-round*(1-sin(turn)))/(sin(turn)-sin(lean)),out:[number,number,number][]=[]
 // A crown this low mirrors the dark room behind the camera. Light it as if it were steeper, like the `hand` finish does.
 for(let i=0;i<=20;i++){
  const a=lerp(lean,turn,i/20)
  out.push([from+wide*(sin(a)-sin(lean)),CASE_TOP-wide*(1-cos(a)),lerp(28,41,i/20)*pi/180])
 }
 const [x,z]=out[20]
 for(let i=1;i<=10;i++){
  const a=lerp(turn,pi/2,i/10)
  out.push([x+round*(sin(a)-sin(turn)),z-round*(cos(turn)-cos(a)),lerp(41,90,i/10)*pi/180])
 }
 return out
}
/** Light a sheet by the slopes of its profile, leaning along `x` or `y`. */
function lean(g:T.BufferGeometry,along:'x'|'y',sign:number,slope:(at:number)=>number){
 const {position,normal}=g.attributes
 for(let i=0;i<position.count;i++){
  const a=slope(i),s=sign*sin(a)
  normal.setXYZ(i,along==='x'?s:0,along==='y'?s:0,cos(a))
 }
}

function buildCase(root:T.Group){
 // 1. Outer cradle base & sleek side carrier walls (z = 0.06 to 1.48 so back engraving at z=0.04 stays clear!)
 box(root,steel,0,0,.77,HALF_W*2,BODY_Y*2,1.42,.16)

 // 2. Reversible inner rectangular case body (z = 1.54 to CASE_TOP) with crisp subtle parting seam at z = 1.48
 box(root,MAT.darkVoid,0,0,1.50,HALF_W*2-.18,BODY_Y*2-.18,.12,.02)

 // The front is polished and crowned, so it mirrors the room as a gradient. A flat one mirrors a single grey spot.
 // The sides run up to the gadroons, then roll over into the flanks.
 const side=crown(DIAL_W+.16,HALF_W)
 side.push([...side[side.length-1]],[HALF_W,1.54,pi/2])
 for(const sx of [-1,1]){
  const rail=grid(side.length-1,36,(u,v)=>{
   const [x,z]=side[Math.round(u*(side.length-1))]
   return [sx*x,lerp(-RIBS-.1,RIBS+.1,v),z]
  })
  ensureFacing(rail,[sx,0,1])
  lean(rail,'x',sx,i=>side[i%side.length][2])
  put(root,rail,steel)
 }

 // Above and below the dial: a crowned strip, then the three gadroons on the front and the back
 for(const sy of [-1,1]){
  const railD=BODY_Y-RIBS
  box(root,steel,0,sy*(RIBS+railD/2),(RIB_Z+1.54)/2,HALF_W*2-.08,railD,RIB_Z-1.54,.16)
  const edge=crown(DIAL_H+.16,RIBS,.12)
  const strip=grid(24,edge.length-1,(u,v)=>{
   const [y,z]=edge[Math.round(v*(edge.length-1))]
   return [lerp(-DIAL_W-.18,DIAL_W+.18,u),sy*y,z]
  })
  ensureFacing(strip,[0,0,1])
  lean(strip,'y',sy,i=>edge[Math.floor(i/25)][2])
  put(root,strip,steel)

  // Three signature horizontal gadroon ridges wrapping across front, flanks, and back!
  for(const gyOff of [12.05,12.95,13.85]){
   const y=sy*gyOff
   // Front gadroon, touching the next one, with a dark groove between them
   const barF=new T.CylinderGeometry(.43,.43,HALF_W*2-.06,28).rotateZ(pi/2)
   put(root,barF,steel,0,y,H_TOTAL-.43)
   box(root,MAT.darkVoid,0,y-sy*.45,RIB_Z,HALF_W*2-.14,.10,.14)

   // Side flank wrap of each gadroon (tucked flush with HALF_W so exact case width = 24.40 mm!)
   for(const sx of [-1,1]){
    const sideBar=new T.CylinderGeometry(.22,.22,CASE_TOP-1.60,16).rotateX(pi/2)
    put(root,sideBar,steel,sx*(HALF_W-.22),y,(CASE_TOP+1.60)/2)
   }

   // Matching gadroon ridge on the solid reverse face (visible on 07_url.png!)
   const barB=new T.CylinderGeometry(.24,.24,HALF_W*2-.26,16).rotateZ(pi/2)
   put(root,barB,steel,0,y,.26)
  }
 }

 // Inner stepped rectangular bezel bevel framing the dial opening (±DIAL_W x ±DIAL_H)
 for(const sx of [-1,1]){
  box(root,steel,sx*(DIAL_W+.16),0,(FRAME+DIAL_Z)/2,.36,DIAL_H*2+.68,FRAME-DIAL_Z,.04)
 }
 for(const sy of [-1,1]){
  box(root,steel,0,sy*(DIAL_H+.16),(FRAME+DIAL_Z)/2,DIAL_W*2+.68,.36,FRAME-DIAL_Z,.04)
 }

 // 3. Tapered Art Deco Lugs (y = ±BODY_Y to ±HALF_L = ±20.05 mm, inner strap opening = 18.0 mm!)
 for(const sy of [-1,1]){
  // Inner crossbar between the lugs at y = ±15.55
  box(root,steel,0,sy*15.55,2.75,LUG_IN*2+.2,1.8,4.6,.18)
  for(const sx of [-1,1]){
   const lugStations:[number,number,number,number,number][]=[
    // [y, xIn, xOut, zTop, zBot]
    [14.55,LUG_IN,12.20,7.12,.30],
    [15.80,LUG_IN,11.95,6.40,.35],
    [17.40,LUG_IN,11.45,5.30,.45],
    [19.00,LUG_IN,10.90,4.15,.60],
    [20.05,LUG_IN,10.52,3.35,.85]
   ]
   const ny=lugStations.length-1
   const topG=grid(6,ny,(u,v)=>{
    const [y,xi,xo,zt]=lugStations[Math.round(v*ny)]
    return [sx*lerp(xi,xo,u),sy*y,zt-u*.18]
   })
   ensureFacing(topG,[0,sy*.3,1])
   put(root,topG,steel)

   const flkG=grid(4,ny,(u,v)=>{
    const [y,,xo,zt,zb]=lugStations[Math.round(v*ny)]
    return [sx*xo,sy*y,lerp(zt-.18,zb,u)]
   })
   ensureFacing(flkG,[sx,sy*.2,0])
   put(root,flkG,steel)

   const inG=grid(4,ny,(u,v)=>{
    const [y,xi,,zt,zb]=lugStations[Math.round(v*ny)]
    return [sx*xi,sy*y,lerp(zt,zb,u)]
   })
   ensureFacing(inG,[-sx,0,0])
   put(root,inG,steel)

   const botG=grid(6,ny,(u,v)=>{
    const [y,xi,xo,,zb]=lugStations[Math.round(v*ny)]
    return [sx*lerp(xi,xo,u),sy*y,zb]
   })
   ensureFacing(botG,[0,0,-1])
   put(root,botG,soft)

   const [,xi,xo,zt,zb]=lugStations[ny]
   const tipG=grid(6,4,(u,v)=>[sx*lerp(xi,xo,u),sy*20.05,lerp(zt-.18,zb,v)])
   ensureFacing(tipG,[0,sy,0])
   put(root,tipG,steel)
  }
  // Spring bar inside the 18 mm lug opening
  put(root,new T.CylinderGeometry(.68,.68,LUG_IN*2+.3,20).rotateZ(pi/2),steel,0,sy*BAR_Y,BAR_Z)
 }

 // 4. Fluted Stainless Steel Crown at 3 o'clock (matches jlc_profile_hd.jpg!)
 const knob=groupAt(root,HALF_W-.12,0,4.28)
 knob.rotation.y=pi/2
 put(knob,polar([[0,0],[1.75,0],[1.75,.35]],0,0,40),steel)
 const crib=(r:number,z:number,cut:number)=>({valley:[r-cut,z] as Pair,ridge:[r,z] as Pair})
 flutes(knob,24,[crib(2.22,.32,.14),crib(2.40,.58,.18),crib(2.40,1.82,.18),crib(2.22,2.08,.14)],steel)
 put(knob,polar([[2.22,2.08],[1.98,2.24],[0,2.28]],0,0,48),steel)
 // Raised JL monogram on crown end cap
 box(knob,steel,-.34,0,2.29,.18,1.15,.07,.01)
 box(knob,steel,.34,0,2.29,.18,1.15,.07,.01)
 box(knob,steel,0,.52,2.29,1.10,.16,.07,.01)
 box(knob,steel,-.62,-.50,2.29,.52,.16,.07,.01)
 box(knob,steel,.62,-.50,2.29,.52,.16,.07,.01)
}

/* ---------- Solid Polished Reverse Caseback ---------- */

const backPlateMat=once(()=>engraving(22.0,22.0,c=>{
 // Clean classic solid polished Reverso reverse canvas with subtle outer carrier text
 c.fillStyle='#969ca6';c.textAlign='center';c.textBaseline='middle'
 c.font='600 .88px Georgia,serif'
 c.fillText('JAEGER-LECOULTRE',0,-8.6)
 c.font='500 .72px Arial,sans-serif'
 c.fillText('REVERSO',0,8.1)
 c.font='500 .56px Arial,sans-serif'
 c.fillText('SWISS MADE  ·  3 BAR',0,9.1)
},0xe6e9ee))

function buildBack(root:T.Group){
 const back=groupAt(root,0,0,.04)
 back.rotation.y=pi
 put(back,new T.PlaneGeometry(21.6,21.6),backPlateMat(),0,0,.01)
}

/* ---------- Heat-Blued Steel Baton Hands ---------- */

function buildHands(dial:T.Group){
 // Hour hand (matches 01_chp.jpg: +55.1° CCW, length 5.45 mm)
 const hr=handAt(dial,'hour',.30,55.1*pi/180)
 slab(hr,mirror([[.28,-.85],[.33,1.1],[.25,4.45],[.06,5.48]]),bluedHand,.02,.12,.02)
 put(hr,polar([[0,.18],[.84,.18],[.92,.10],[.92,0]],0,0,48),bluedHand)

 // Minute hand (matches 01_chp.jpg: -56.8° CW, length 8.45 mm)
 const mn=handAt(dial,'minute',.58,-56.8*pi/180)
 slab(mn,mirror([[.24,-1.05],[.29,1.1],[.20,7.35],[.05,8.52]]),bluedHand,.02,.12,.02)
 put(mn,polar([[0,.18],[.70,.18],[.78,.10],[.78,0]],0,0,48),bluedHand)
 coin(dial,steel,.26,.74,.06)
}

/* ---------- Black Alligator Leather Strap & Double Folding Clasp ---------- */

const blackAlligator=once(()=>{
 const size=512
 const bump=canvasTex(size,size,c=>{
  c.fillStyle='#888888';c.fillRect(0,0,size,size)
  const rand=seeded(8222)
  // Large rectangular alligator belly scales down the center, smaller rounded flank scales
  const rows=7,rowH=size/rows
  for(let r=0;r<rows;r++){
   const y0=r*rowH
   // 3 central rectangular scales + narrow flank scales
   const cols=[24,95,212,300,417,488]
   for(let k=0;k<cols.length-1;k++){
    const x0=cols[k]+5,w=cols[k+1]-cols[k]-10
    const h=rowH-10+(rand()-.5)*6
    const g=c.createRadialGradient(x0+w/2,y0+h/2,4,x0+w/2,y0+h/2,Math.max(w,h)*.65)
    g.addColorStop(0,'#ebebeb');g.addColorStop(.78,'#c8c8c8');g.addColorStop(1,'#323232')
    c.fillStyle=g
    c.beginPath();c.roundRect(x0,y0+5,w,h,10);c.fill()
   }
  }
  // Fine monotone edge stitching
  for(const sx of [32,480]){
   c.fillStyle='#242424';c.fillRect(sx-4,0,8,size)
   for(let i=0;i<9;i++){
    c.fillStyle='#d4d4d4'
    c.beginPath();c.roundRect(sx-3,(i+.18)*size/9,6,size/9*.62,3);c.fill()
   }
  }
 })
 bump.wrapT=T.RepeatWrapping
 bump.repeat.set(1,5.2)
 bump.colorSpace=T.NoColorSpace
 return sharedStd({
  color:0x111215,bumpMap:bump,bumpScale:1.55,
  roughness:.36,metalness:0,envMapIntensity:.72
 })
})

const tanLining=once(()=>sharedStd({color:0xb89c7c,roughness:.76,metalness:0,envMapIntensity:.28}))

/* ---------- Main Model ---------- */

export function reversoMediumThin(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 buildBack(root)

 const dial=groupAt(root,0,0,DIAL_Z)
 put(dial,new T.PlaneGeometry(DIAL_W*2+.16,DIAL_H*2+.16),dialMat()).receiveShadow=true
 buildHands(dial)

 // Flat sapphire crystal sitting cleanly inside the rectangular bezel opening
 box(root,MAT.crystal,0,0,H_TOTAL-.18,DIAL_W*2+.06,DIAL_H*2+.06,.36,.04).renderOrder=1

 // Black alligator leather strap (18 mm -> 16 mm) with JLC stainless steel double folding clasp
 fitBand(root,a,b,(band,a,b)=>{
  buildStrap(band,{
   path:new BandPath(wristCurve(a,b,BAR_Y,BAR_Z,1.3)),
   width:18.0,buckleWidth:16.0,thick:2.55,padding:.45,round:.42,rolled:true,taper:52,
   material:blackAlligator(),lining:tanLining(),
   buckle:{metal:steel,bow:x=>.45*(1-x*x),bar:2.4,depth:1.25},
   deployant:{metal:steel,matt:satin,folds:2,length:30,buttons:false}
  })
 })

 return root
}

export const models:Models={
 'jlc-reverso-medium-thin':reversoMediumThin
}
