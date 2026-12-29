import * as T from 'three'
import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js'
import {buildBracelet} from '../bracelet.ts'
import type {Column} from '../bracelet.ts'
import {cartierDial,seat} from '../brands/cartier.ts'
import type {CartierDial} from '../brands/cartier.ts'
import {traced} from '../case.ts'
import {engraving,foldTwice} from '../clasp.ts'
import type {ClaspStyle} from '../clasp.ts'
import {inscription,signature} from '../dial-print.ts'
import {box,facing,facets,grid,groupAt,handAt,polar,put,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,sharedStd} from '../materials.ts'
import {metal} from '../metal.ts'
import {fitBand,wristCurve} from '../wrist.ts'
import type {Models} from '../index.ts'

const {PI:pi,abs,sin,cos,min,max,atan,atan2,hypot}=Math
const {lerp,smoothstep}=T.MathUtils

// Cartier Panthère de Cartier Small (WSPN0006, case code 4022).
// Published 30 × 22 × 6 mm (23.3 mm across integrated crown guards), 12 mm 5-row
// mirror-polished brick-link bracelet with concealed friction-fit butterfly clasp, quartz.
// Measured directly on straight-on photo (2890×2890 px, 47.33 px/mm), profile,
// three-quarter, and caseback/clasp macro photos.

const LENGTH=30,THICKNESS=6,LUG_W=12.06,SLOT=6.04,BEZEL_HALF=9.22,BEZEL_R=3.47
const WINDOW_HALF=6.95,WINDOW_R=1.28,VISIBLE_HALF=6.52,VISIBLE_R=.95
const APRON_Y=10.95,ARCH=.0044

// Measured outer contour of one quadrant [x, y], from 9 o'clock flank to lug tip.
// Keeps exact 22.00 mm width (2 × 11.00 mm) on the 9 o'clock flank.
const OUTLINE:Pair[]=[
 [11,0],[11,3],[11,5],[10.97,6],[10.81,7],[10.46,8],[9.92,9],[9.32,10],
 [8.8,11],[8.35,12],[7.96,13],[7.57,14],[7.2,14.5],[6.75,14.85],[6.35,14.98],[SLOT,LENGTH/2]
]
// Integrated crown guards on the 3 o'clock flank: [y, extraX].
const GUARD:Pair[]=[
 [2.05,1.16],[2.5,1.28],[3,1.22],[3.5,.92],[4,.57],[4.5,.32],[5,.17],[5.5,.09],[6.2,0]
]
const NOTCH_Y=2.05,NOTCH_FLOOR=10.96

// Dial print measured at 47.33 px/mm from straight-on WSPN0006 front photo.
// Secret CARTIER micro-signature replaces the thin diagonal leg of the X at 10 o'clock.
const PRINT:CartierDial={
 lines:[[4.31,5.83],[4.24,5.82],[4.31,5.83],[4.24,5.82]],
 serif:.078,hair:.074,
 railway:{outer:[3.83,3.83],inner:[3.425,3.425],corner:.22,line:.068,five:.28},
 numerals:[
  // 12 o'clock: XI, XII, I
  [
   {bars:[[-3.28,-2.76,-4.64,-4.08],[-2.38,-1.96,-3.09,-2.65]],hairs:[[-3.9,-3.5]],inner:[[-4.04,-3.76],[-3.38,-1.86]],outer:[[-4.92,-4.02],[-3.68,-2.52]]},
   {bars:[[-.5,-.05,-1.13,-.66],[.22,.63,.22,.63],[.85,1.25,.85,1.25]],hairs:[[-1.08,-.1]],inner:[[-1.25,-.92],[-.6,1.38]],outer:[[-1.36,-.54],[-.24,1.4]]},
   {bars:[[2.54,2.98,3.28,3.72]],inner:[[2.4,3.1]],outer:[[3.15,3.92]]}
  ],
  // 3 o'clock: II, III, IIII
  [
   {bars:[[2.56,3,3.26,3.72],[1.76,2.2,2.56,3.02]],inner:[[1.6,3.12]],outer:[[2.44,3.84]]},
   {bars:[[.41,.79,.41,.79],[-.18,.19,-.18,.19],[-.78,-.4,-.78,-.4]],inner:[[-.9,.9]],outer:[[-.9,.9]]},
   {bars:[[-1.8,-1.35,-2.47,-2.01],[-2.48,-2.04,-3.15,-2.69],[-3.18,-2.73,-3.84,-3.4],[-3.86,-3.42,-4.54,-4.08]],inner:[[-3.98,-1.24]],outer:[[-4.66,-1.92]]}
  ],
  // 6 o'clock: V, VI, VII
  [
   {wedge:[2.46,2.6,3.31,3.82],inner:[],outer:[[2.45,2.78],[3.22,4.02]]},
   {bars:[[-.76,-.34,-.76,-.34]],wedge:[.46,-.05,.59,1],inner:[[-.88,-.22]],outer:[[-.88,.08],[.48,1.15]]},
   {bars:[[-4.01,-3.55,-4.71,-4.27],[-3.31,-2.84,-4.02,-3.56]],wedge:[-2.06,-3.23,-2.43,-2.05,1],inner:[[-4.12,-2.72]],outer:[[-4.9,-3.08],[-2.56,-1.92]]}
  ],
  // 9 o'clock: VIII, IX, X (thin diagonal of X painted separately with secret CARTIER)
  [
   {bars:[[-1.76,-1.33,-2.43,-1.98],[-2.47,-2.01,-3.1,-2.65],[-3.15,-2.7,-3.79,-3.35]],wedge:[-3.96,-4.15,-4.57,-5.04],inner:[[-3.25,-1.22]],outer:[[-4.22,-1.9],[-5.2,-4.5]]},
   {bars:[[.42,.83,-.17,.25],[-.88,-.48,-.88,-.48]],hairs:[[-.17,.72]],inner:[[-1,-.08],[.32,.98]],outer:[[-1,.34],[.58,.9]]},
   {bars:[[2.68,3.08,2.6,2.98]],inner:[[2.5,3.24]],outer:[[2.46,3.12]]}
  ]
 ]
}

function seeded(seed:number){
 let s=seed>>>0
 return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}
}

function follow(points:Pair[],n:number){
 const curve=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,0)),false,'centripetal')
 curve.arcLengthDivisions=400
 return Array.from({length:n+1},(_,i)=>{
  const {x,y}=curve.getPointAt(i/n),t=curve.getTangentAt(i/n)
  return {x,y,nx:t.y,ny:-t.x}
 })
}

function roundedRect([hw,hh]:Pair,r:number){
 const s=new T.Shape(),k=r*.5523
 s.moveTo(-hw+r,-hh)
 s.lineTo(hw-r,-hh);s.bezierCurveTo(hw-r+k,-hh,hw,-hh+r-k,hw,-hh+r)
 s.lineTo(hw,hh-r);s.bezierCurveTo(hw,hh-r+k,hw-r+k,hh,hw-r,hh)
 s.lineTo(-hw+r,hh);s.bezierCurveTo(-hw+r-k,hh,-hw,hh-r+k,-hw,hh-r)
 s.lineTo(-hw,-hh+r);s.bezierCurveTo(-hw,-hh+r-k,-hw+r-k,-hh,-hw+r,-hh)
 return s
}

function arched(g:T.BufferGeometry,k:number){
 g=new TessellateModifier(1.6,12).modify(g)
 const {position,normal}=g.attributes,n=new T.Vector3()
 for(let i=0;i<position.count;i++){
  const y=position.getY(i)
  position.setZ(i,position.getZ(i)-k*y*y)
  n.fromBufferAttribute(normal,i)
  n.y+=2*k*y*n.z
  n.normalize()
  normal.setXYZ(i,n.x,n.y,n.z)
 }
 return g
}

function addOutward(g:T.BufferGeometry){
 g.setAttribute('outward',g.attributes.normal.clone())
 return g
}

/** Rounded-square loop sampled segment-by-segment so outer and inner corners stay radially matched. */
function squircleLoop(half:number,r:number,perSeg=20):Pair[]{
 const out:Pair[]=[],s=half-r
 const pushLine=(x0:number,y0:number,x1:number,y1:number)=>{
  for(let i=0;i<perSeg;i++){const t=i/perSeg;out.push([lerp(x0,x1,t),lerp(y0,y1,t)])}
 }
 const pushArc=(cx:number,cy:number,a0:number,a1:number)=>{
  for(let i=0;i<perSeg;i++){const a=lerp(a0,a1,i/perSeg);out.push([cx+r*cos(a),cy+r*sin(a)])}
 }
 pushLine(half,-s,half,s)
 pushArc(s,s,0,pi/2)
 pushLine(s,half,-s,half)
 pushArc(-s,s,pi/2,pi)
 pushLine(-half,s,-half,-s)
 pushArc(-s,-s,pi,1.5*pi)
 pushLine(-s,-half,s,-half)
 pushArc(s,-s,1.5*pi,2*pi)
 return out
}

// Head dimensions use the Small's 22 mm plan as local coordinates. Both cases are 6 mm deep.
const small={scale:1,window:WINDOW_HALF,visible:VISIBLE_HALF,slot:SLOT,apron:APRON_Y,width:LUG_W,pitch:6.35}
const medium={scale:27/22,window:7.3,visible:6.98,slot:6.13,apron:11.1,width:15,pitch:8.3}
type Size=typeof small

const dials=new Map<Size,T.Material>()
function getDial(size:Size){
 const cached=dials.get(size)
 if(cached)return cached
 const half=size.visible+.45
 const map=canvasTex(2048,2048,c=>{
  c.translate(1024,1024);c.scale(1024/half,1024/half)
  // Bright silvered opaline matte dial matching WSPN0006.
  const ground=c.createRadialGradient(-.5,-1,0,0,0,half*1.35)
  ground.addColorStop(0,'#f6f6f3');ground.addColorStop(.68,'#efefec');ground.addColorStop(1,'#e4e4e0')
  c.fillStyle=ground;c.fillRect(-half,-half,2*half,2*half)
  // Subtle seeded opaline micro-grain (never Math.random).
  const rand=seeded(40220006)
  for(let i=0;i<16000;i++){
   const gx=(rand()*2-1)*half,gy=(rand()*2-1)*half
   c.fillStyle=rand()>.5?'rgba(255,255,255,.04)':'rgba(40,42,46,.026)'
   c.fillRect(gx,gy,.03,.03)
  }

  if(size===medium)c.scale(1.08,1.08)
  cartierDial(c,PRINT)

  // Secret CARTIER micro-signature in the diagonal leg of X at 10 o'clock.
  // In canvas coords Y points down, so y = -yWatch.
  const x0=-4.24,y0=-1.48,x1=-5.82,y1=-3.92
  const dx=x1-x0,dy=y1-y0,ang=atan2(dy,dx)
  c.fillStyle='#0c0d10'
  // Crisp tiny serif wedges at both ends of the X thin diagonal.
  c.beginPath();c.moveTo(x0,y0-.18);c.lineTo(x0,y0+.16);c.lineTo(x0-.17,y0-.2);c.closePath();c.fill()
  c.beginPath();c.moveTo(x1,y1-.16);c.lineTo(x1,y1+.18);c.lineTo(x1+.17,y1+.2);c.closePath();c.fill()
  const drawMicro=(text:string,t0:number,t1:number)=>{
   const mx=lerp(x0,x1,(t0+t1)/2),my=lerp(y0,y1,(t0+t1)/2),len=hypot(dx,dy)*(t1-t0)
   c.save();c.translate(mx,my);c.rotate(ang+pi)
   inscription(c,text,0,len,.185,22)
   c.restore()
  }
  drawMicro('CAR',.62,.9)
  drawMicro('TIER',.09,.44)

  // Bold crisp CARTIER wordmark inside upper half of the inner railway square.
  c.fillStyle='#0a0b0e'
  for(const [ox,oy] of [[-.012,0],[.012,0],[0,-.012],[0,.012],[0,0]] as const)
   signature(c,'CARTIER',ox,(size===medium?-2.25:-1.94)+oy,4.16,size===medium?.49:.58,9)
  // Crisp SWISS MADE below VI.
  c.fillStyle='#0c0d10'
  inscription(c,'SWISS MADE',6.26,2.96,size===medium?.22:.29,18)
 })
 const material=sharedStd({map,roughness:.52,metalness:.04,envMapIntensity:.35})
 dials.set(size,material)
 return material
}

const backs=new Map<Size,T.Material>()
function getCaseback(size:Size){
 const cached=backs.get(size)
 if(cached)return cached
 const material=engraving(15.2,15.2,c=>{
  // Engraved markings verified from WSPN0006 caseback macro (swe-9.jpg & pt-wspn0006-backbuckle.jpg).
  const draw=(paint:(offset:number,color:string)=>void)=>{
   paint(.045,'rgba(255,255,255,.5)')
   paint(-.03,'rgba(22,25,30,.92)')
   paint(0,'rgba(44,48,54,.86)')
  }
  draw((o,col)=>{
   c.save();c.translate(o,-3.4+o)
   c.fillStyle=col;c.font=size===medium?'1.9px "Segoe Script", cursive':'italic 600 2.7px Georgia, "Times New Roman", serif'
   c.textAlign='center';c.textBaseline='middle'
   c.fillText('Cartier',0,0,size===medium?6.6:15)
   c.restore()
  })
  for(const [text,y,w,h,x] of [
   ['STAINLESS STEEL',-.65,8.8,.84,0],
   ['SWISS MADE',.85,6.0,.82,0],
   ['WATER RESISTANT',2.35,9.3,.84,0],
   [size===medium?'2159':'159088AX',4.0,size===medium?2.25:4.35,.76,-2.7],
   [size===medium?'4016':'4022',4.0,2.3,.76,3.4]
  ] as const){
   draw((o,col)=>{
    c.fillStyle=col
    inscription(c,text,y+o+(size===medium?.5:0),w,h,15,x+o)
   })
  }
 })
 backs.set(size,material)
 return material
}

/** Smooth all-polished pillowed curved case, sweeping lugs, integrated crown guards, and satin caseback. */
function buildCase(root:T.Object3D,deckZ:number,size:Size){
 const {slot:SLOT,apron:APRON_Y}=size
 const edge=follow(size===small?OUTLINE:[
  [11,0],[11,6],[10.88,7.5],[10.45,8.7],[9.45,10.2],[8.48,12],[7.84,13.8],[7.25,14.84],[SLOT,18.5/size.scale]
 ],140)
 const bulge=traced(GUARD),guardAt=(y:number)=>y<GUARD.at(-1)![0]?bulge(y):0
 const topZ=(y:number)=>deckZ-ARCH*y*y
 const botZ=(y:number)=>1.1-ARCH*y*y*.92
 const innerDeckX=(y:number)=>lerp(7.6,SLOT,smoothstep(y,6.8,8.8))

 // Smooth all-polished case flanks, convex pillowed shoulders, curved lugs & integrated crown guards.
 for(const sx of [1,-1]){
  const wing=sx>0
  type Row={outer:Pair;shoulder:Pair;inner:Pair;inNotch:boolean}
  const makeRow=({x,y,nx,ny}:{x:number;y:number;nx:number;ny:number},inNotch=false):Row=>{
   const w=wing&&!inNotch?guardAt(y):0
   const ox=inNotch?NOTCH_FLOOR:x+w
   const roll=inNotch?.3:lerp(.74,.52,smoothstep(y,9,14.5))
   const ix=max(SLOT,ox-max(.45,nx)*roll)
   const iy=lerp(y-ny*roll,y,1-smoothstep(y,10.5,14.5))
   return {outer:[ox,y],shoulder:[ix,iy],inner:[min(ix,innerDeckX(iy)),iy],inNotch}
  }
  const mainRows=(wing?[{...edge[0],x:edge[0].x,y:NOTCH_Y},...edge.filter(p=>p.y>NOTCH_Y+.04)]:edge).map(p=>makeRow(p,false))
  const notchRows=[makeRow({...edge[0],x:NOTCH_FLOOR,y:0},true),makeRow({...edge[0],x:NOTCH_FLOOR,y:NOTCH_Y},true)]
  const parts=wing?[mainRows,notchRows]:[mainRows]

  for(const sy of [1,-1])for(const rows of parts){
   const n=rows.length-1,inNotch=rows===notchRows
   const strip=(cols:number,point:(r:Row,u:number)=>Point,outHint?:Point)=>{
    const g=grid(cols,n,(u,v)=>{
     const [x,y,z]=point(rows[Math.round(v*n)],sx*sy>0?u:1-u)
     return [sx*x,sy*y,z]
    })
    if(outHint)facing(g,[sx*outHint[0],sy*outHint[1],outHint[2]])
    put(root,addOutward(g),MAT.steel)
   }
   // Gently pillowed convex upper deck (slopes smoothly outward so mirror steel catches bright light instead of flat grey).
   strip(8,({inner,shoulder},u)=>{
    const x=lerp(inner[0],shoulder[0],u),y=shoulder[1]
    const crown=inNotch?.04:.18
    return [x,y,topZ(y)-crown*u*u]
   },[0,0,1])
   // Smoothly rolled polished shoulder into the flank (8 rows so highlights sweep continuously without creases).
   strip(8,({shoulder,outer},u)=>{
    const a=u*pi/2,crown=inNotch?.04:.18,drop=inNotch?.35:.85
    const x=lerp(shoulder[0],outer[0],sin(a)),y=lerp(shoulder[1],outer[1],sin(a))
    const z=lerp(topZ(shoulder[1])-crown,topZ(outer[1])-drop,1-cos(a))
    return [x,y,z]
   },[1,0,1])
   // Gently convex polished midcase flank with exact outer peak at `outer[0]` (in local coordinates).
   strip(8,({outer},u)=>{
    const drop=inNotch?.35:.85,zt=topZ(outer[1])-drop,zb=botZ(outer[1])
    const tuck=u>.62?.44*((u-.62)/.38)**1.8:0
    const swell=.07*(sin(u*pi)-1) // Peaks at 0 (outer[0]) near mid-height, rolls slightly inward at top/bottom.
    return [outer[0]+swell-tuck,outer[1],lerp(zt,zb,u)]
   },[1,0,0])
   // Underside sweep from tucked flank back inward toward caseback/slot.
   strip(4,({outer,inner},u)=>{
    const x=lerp(outer[0]-.51,inner[0],u),y=outer[1]
    return [x,y,lerp(botZ(y),y<9.2?.55:botZ(y),u)]
   },[0,0,-1])

   if(inNotch)continue
   // Clean vertical inner lug wall at x = ±SLOT (from y = APRON_Y to lug tip).
   const lugRows=rows.filter(r=>r.shoulder[1]>=APRON_Y-.25)
   if(lugRows.length>1){
    const m=lugRows.length-1
    const wall=grid(4,m,(u,v)=>{
     const y=lugRows[Math.round(v*m)].outer[1]
     return [sx*SLOT,sy*y,lerp(topZ(y),botZ(y),u)]
    })
    facing(wall,[-sx,0,0])
    put(root,addOutward(wall),MAT.steel)
   }
   // End face of each crown guard framing the crown notch.
   if(wing){
    const {outer:[xo],shoulder:[xi]}=rows[0],y=NOTCH_Y,zt=topZ(y),zb=botZ(y)
    const face:Point[]=[
     [NOTCH_FLOOR-.4,sy*y,zt],[xi,sy*y,zt-.18],[xo,sy*y,zt-.85],
     [xo-.51,sy*y,zb],[NOTCH_FLOOR-.4,sy*y,zb]
    ]
    addOutward(facets(root,[sy>0?face.reverse():face],MAT.steel).geometry)
   }
  }
 }

 // Straight polished case aprons between the lugs at 12 & 6 o'clock (gently pillowed, cleanly above end-link).
 for(const sy of [1,-1]){
  const y0=7.0,y1=APRON_Y
  const topApron=grid(10,12,(u,v)=>{
   const x=lerp(-SLOT-.15,SLOT+.15,u),y=sy*lerp(y0,y1-.22,v)
   // Keep the apron below the bezel reveal.
   const pillow=(size===medium?.035:.07)*sin(v*pi)
   return [x,y,topZ(abs(y))+pillow]
  })
  facing(topApron,[0,0,1]); put(root,addOutward(topApron),MAT.steel)
  const nose=grid(10,6,(u,v)=>{
   const x=lerp(-SLOT-.15,SLOT+.15,u),a=min(1,v*1.5)*pi/2
   const y=sy*(v<.67?y1-.22+.22*sin(a):y1)
   const z=v<.67?topZ(y1)-.22*(1-cos(a)):lerp(topZ(y1)-.22,botZ(y1),(v-.67)/.33)
   return [x,y,z]
  })
  facing(nose,[0,sy,0]); put(root,addOutward(nose),MAT.steel)
  const botApron=grid(8,6,(u,v)=>{
   const x=lerp(-SLOT-.15,SLOT+.15,u),y=sy*lerp(y0,y1,v)
   return [x,y,lerp(.55,botZ(y1),v)]
  })
  facing(botApron,[0,0,-1]); put(root,addOutward(botApron),MAT.steel)
 }

 // Solid inner core body below the dial & bezel (sits cleanly beneath deckZ to avoid any z-fighting).
 const core=roundedRect([9.1,9.1],3.3)
 put(root,new T.ExtrudeGeometry(core,{depth:3.1,bevelSize:.25,bevelThickness:.25,bevelSegments:4}),MAT.steel,0,0,.85)

 // Stepped square horizontally satin-brushed stainless steel caseback resting at Z = 0, with recessed slotted corner screws.
 const backW=15.6,backR=2.5,satinAcross=metal('steel','satinAcross')
 const backLip=roundedRect([backW/2,backW/2],backR)
 put(root,new T.ExtrudeGeometry(backLip,{depth:.62,bevelSize:.2,bevelThickness:.14,bevelSegments:4}),[satinAcross,MAT.steel],0,0,.15)
 // Crisp engraved decal overlay directly on the brushed steel back face (facing -Z, upright in head back / inside views).
 const backDecal=new T.PlaneGeometry(15.2,15.2)
 backDecal.rotateX(pi)
 put(root,backDecal,getCaseback(size),0,0,.002).castShadow=false

 // 4016 has two screws per side. 4022 has one per corner.
 const screwAngles=[.6,2.15,1.25,2.75]
 let si=0
 const screws:Pair[]=size===medium?[[6.7,4.25],[2.8,6.7]]:[[5.75,5.75]]
 for(const [x,y] of screws)for(const sx of [-1,1])for(const sy of [-1,1]){
  const sc=groupAt(root,sx*x,sy*y,.006)
  if(size===medium)sc.scale.set(.69,.69,1)
  sc.rotation.x=pi
  put(sc,polar([[.76,0],[.72,.045],[.68,0]]),MAT.darkVoid)
  put(sc,polar([[.66,.005],[.64,.055],[0,.065]]),MAT.steel)
  box(sc,MAT.darkVoid,0,0,.06,1.24,.18,.025,.006).rotation.z=screwAngles[si++%4]
 }
}

/** Raised continuously pillowed square bezel with 8 crisp recessed domed round rivets (no slots!). */
function buildBezel(root:T.Object3D,deckZ:number,size:Size){
 const {window:WINDOW_HALF}=size
 const high=THICKNESS
 const outerLoop=squircleLoop(BEZEL_HALF,BEZEL_R,20)
 const innerLoop=squircleLoop(WINDOW_HALF,WINDOW_R,20)
 const N=outerLoop.length

 // Crisp dark shadow reveal step where the bezel meets the polished midcase deck.
 const reveal=roundedRect([BEZEL_HALF+.04,BEZEL_HALF+.04],BEZEL_R+.04)
 reveal.holes.push(roundedRect([WINDOW_HALF+.5,WINDOW_HALF+.5],WINDOW_R+.5))
 put(root,arched(new T.ExtrudeGeometry(reveal,{depth:.06,bevelEnabled:false}),ARCH),MAT.pvd,0,0,deckZ+.01)

 // One continuous pillowed profile across the bezel ring (t = 0 outer skirt -> t = 1 inner crystal rim):
 // Gentle convex dome peaks at t = 0.50 (z = 6.00) with outward +Z winding so polished steel gleams silver-white!
 const profile:[t:number,z:number][]=[
  [0,deckZ-.02],
  [0,high-.52],
  [.03,high-.34],
  [.08,high-.19],
  [.15,high-.09],
  [.26,high-.035],
  [.38,high-.01],
  [.5,high],
  [.62,high-.01],
  [.74,high-.035],
  [.85,high-.085],
  [.92,high-.18],
  [.97,high-.32],
  [1,high-.5],
  [1,high-.84]
 ]
 const rows=profile.length-1
 const g=grid(N,rows,(u,v)=>{
  const i=Math.round(u*N)%N
  const [t,zBase]=profile[Math.round(v*rows)]
  const x=lerp(outerLoop[i][0],innerLoop[i][0],t)
  const y=lerp(outerLoop[i][1],innerLoop[i][1],t)
  return [x,y,zBase-ARCH*y*y]
 })
 // Ensure outward +Z orientation BEFORE welding & setting outward attribute!
 facing(g,[0,0,1])
 const nAttr=g.attributes.normal
 for(let j=0;j<=rows;j++){
  const a=j*(N+1),b=a+N
  const nx=nAttr.getX(a)+nAttr.getX(b),ny=nAttr.getY(a)+nAttr.getY(b),nz=nAttr.getZ(a)+nAttr.getZ(b)
  const len=hypot(nx,ny,nz)||1
  nAttr.setXYZ(a,nx/len,ny/len,nz/len); nAttr.setXYZ(b,nx/len,ny/len,nz/len)
 }
 put(root,addOutward(g),MAT.steel)

 // Eight smooth round domed polished rivets/pins sunk into crisp dark circular countersinks (2 per side, NO slots!).
 const rivets:Pair[]=size===medium?[
  [-4.78,8.46],[4.78,8.46],[-4.78,-8.46],[4.78,-8.46],
  [-8.48,4.7],[-8.48,-4.7],[8.48,4.7],[8.48,-4.7]
 ]:[
  [-4.45,8.18],[4.45,8.18],[-4.45,-8.18],[4.45,-8.18],
  [-8.06,4.28],[-8.06,-4.28],[8.06,4.28],[8.06,-4.28]
 ]
 for(const [x,y] of rivets){
  const head=groupAt(root,x,y,high-.008-ARCH*y*y)
  if(size===medium)head.scale.set(.64,.64,.64)
  head.rotation.x=-atan(2*ARCH*y)
  // Crisp dark countersink groove ring around the gleaming dome pin (profile listed inside-out so normals face +Z).
  put(head,polar([[.34,.004],[.35,.022],[.45,.022],[.46,.004]]),MAT.darkVoid)
  put(head,addOutward(facing(polar([[0,.132],[.11,.128],[.21,.112],[.3,.082],[.35,.04],[.36,0]]),[0,0,1])),MAT.steel)
 }
}

/** Octagonal polished steel crown capped with a round collar and smooth blue synthetic spinel cabochon. */
function buildCrown(root:T.Object3D,z:number,size:Size){
 const from=10.85,to=12.74,collarEnd=13.56,tip=14.34
 const crown=groupAt(root,from,0,z)
 crown.rotation.y=pi/2
 if(size===medium)crown.scale.set(.96,.84,.79)
 const long=to-from,rad=2.0
 // Tube connecting crown into the case flank.
 put(crown,addOutward(polar([[1.12,-.3],[1.12,.35]])),MAT.steel)
 // Octagonal (8-sided) polished grip with outward normals so mirror facets gleam silver-white instead of dark grey.
 const ring=(r:number,h:number,n=8,shift=.5):Point[]=>Array.from({length:n},(_,i)=>{
  const a=(i+shift)/n*tau
  return [cos(a)*r,sin(a)*r,h]
 })
 const wall=(low:Point[],high:Point[])=>low.map((p,i)=>[p,low[(i+1)%low.length],high[(i+1)%low.length],high[i]])
 const r0=ring(rad*.84,.15),r1=ring(rad,.44),r2=ring(rad,long-.28),r3=ring(rad*.82,long)
 addOutward(facets(crown,[...wall(r0,r1),...wall(r1,r2),...wall(r2,r3),r3,r0.slice().reverse()],MAT.steel).geometry)
 // Stepped round bezel collar holding the spinel cabochon (inside-out for outward normals).
 const cEnd=collarEnd-from
 put(crown,addOutward(facing(polar([
  [.94,cEnd-.06],[.98,cEnd+.05],[1.09,cEnd],[1.2,cEnd-.12],[1.36,long+.16],[1.42,long-.05]
 ]),[0,0,1])),MAT.steel)
 // Smooth domed blue synthetic spinel cabochon.
 const cap=tip-from
 put(crown,polar([
  [0,cap],[.28,cap-.03],[.55,cap-.14],[.78,cap-.32],[.94,cap-.56],[1.01,cEnd-.04],[.99,cEnd-.2]
 ]),MAT.blueCabochon)
}

/** 5-row all-polished rounded brick-link Panthère bracelet with concealed buttonless butterfly clasp. */
function buildBand(root:T.Group,a:number,b:number,size:Size){
 const {width:LUG_W,scale,pitch}=size
 const APRON_Y=size.apron*scale,SLOT=size.slot*scale
 const thick=2.25,gap=.11,arch=.34,roll=.85,bevel=.22,crown=.11
 const polish=metal('steel','polish')
 // Five equal-width mirror-polished brick rows across the bracelet.
 const w=LUG_W/5
 const cols:Column[]=[-2,-1,0,1,2].map(i=>({
  x:i*w,width:w,face:polish,edge:polish,side:polish,
  phase:i%2===0?.5:0,bevel,crown
 }))
 // Tiny flush slotted link screws on the outer flanks (verified on swe-5 & pt-wspn0006-backbuckle).
 const screwRing=new T.CylinderGeometry(.42,.42,.05,16).rotateZ(pi/2)
 const screwSlot=new T.BoxGeometry(.06,.72,.11)
 // Concealed friction-fit double-folding butterfly clasp: no push-buttons, zero overlap.
 // Setting half = 0.04 lets buildBracelet bring all 5 brick rows cleanly to one razor-sharp
 // transverse meeting seam at s = 0, while the concealed inner butterfly plates sit tucked underneath.
 const clasp:ClaspStyle={
  half:.04,
  build(space){
   const sLow=space.low
   for(const [name,halfSide,s0,s1] of [
    ['clasp-link',12,-4.6,-.08],
    ['clasp-cover',6,.08,4.6]
   ] as const){
    const piece=space.piece(name,halfSide,0,0,0)
    piece.tile({
     x:[-LUG_W/2+.6,LUG_W/2-.6],s:[s0,s1],
     top:sLow+.14,low:sLow-.18,face:polish,edge:polish,bevel:.06
    })
    piece.done()
   }
   // Four folding pins for a double-folding butterfly clasp (buttons: false).
   foldTwice(space,0)
  }
 }

 const lugTop=(y:number)=>THICKNESS-1.14-ARCH*(y/scale)**2
 const path=new BandPath(wristCurve(a,b,APRON_Y+.06,lugTop(APRON_Y)-thick/2+.02,thick/2+.42))
 buildBracelet(root,{
  path,pitch,thick,arch,roll,gap,taper:1,
  columns:cols,
  endLink:{from:8.5*scale,top:y=>lugTop(y)-.24,bend:APRON_Y-.2,thick:2.4,half:SLOT,joint:APRON_Y+.04},
  clasp,
  detail(links,frame,{column,index,x,width}){
   if(column!==0&&column!==4)return
   const side=column?1:-1,at=x+side*(width/2+.02)
   links.part(frame,screwRing.clone(),polish,at)
   links.part(frame,screwSlot.clone().rotateX(.4+(index%3)*.55),MAT.darkVoid,at+side*.025)
  }
 })
}

/** Diamond-faceted ridged sword hand catching luminous blue reflections from any angle. */
function buildSwordHand(parent:T.Object3D,reach:number,wide:number,half:number,foot:number,thick:number){
 const ridge=thick,edge=thick*.32
 const base=[0,0,ridge] as Point,mid=[0,wide,ridge] as Point,tip=[0,reach,edge] as Point
 const fL=[-foot,0,edge] as Point,fR=[foot,0,edge] as Point
 const wL=[-half,wide,edge] as Point,wR=[half,wide,edge] as Point
 const bL=[-foot,0,0] as Point,bR=[foot,0,0] as Point
 const bwL=[-half,wide,0] as Point,bwR=[half,wide,0] as Point
 const bTip=[0,reach,0] as Point
 facets(parent,[
  // Upper faceted sword faces (left & right ~22° slopes catch bright blued-steel highlights).
  [base,wL,mid],[base,fL,wL],[base,mid,wR],[base,wR,fR],
  [mid,wL,tip],[mid,tip,wR],
  // Side flanks.
  [bL,bwL,wL,fL],[bwL,bTip,tip,wL],[bR,fR,wR,bwR],[bwR,wR,tip,bTip],[bL,fL,fR,bR],
  // Underside.
  [bL,bR,bwR,bwL],[bwL,bwR,bTip]
 ],MAT.bluedHand)
}

export function panthere(a:number,b:number,size=small){
 const {window:WINDOW_HALF,visible:VISIBLE_HALF,scale}=size
 const watch=new T.Group(),root=size===small?watch:groupAt(watch,0,0,0)
 root.scale.set(scale,scale,1)
 const deckZ=THICKNESS-1.14,dialZ=THICKNESS-1.32

 buildCase(root,deckZ,size)
 buildBezel(size===medium?groupAt(root,.21,0,0):root,deckZ,size)
 buildCrown(root,THICKNESS*.5,size)

 // Dial, sloping silver seat, crystal seal, blued-steel sword hands & flat sapphire crystal.
 const p=groupAt(root,0,0,dialZ)
 put(p,new T.PlaneGeometry(2*(VISIBLE_HALF+.45),2*(VISIBLE_HALF+.45)),getDial(size)).receiveShadow=true

 // Sloping silvered inner frame (seat) from crystal seal down to the dial edge.
 const slope=(outer:number,inner:number,high:number,low:number,material:T.Material)=>{
  const contours=[outer,inner].map(t=>roundedRect([lerp(WINDOW_HALF,VISIBLE_HALF,t),lerp(WINDOW_HALF,VISIBLE_HALF,t)],lerp(WINDOW_R,VISIBLE_R,t)).getPoints(24))
  const n=contours[0].length-1
  put(p,grid(n,1,(u,v)=>{
   const {x,y}=contours[v][Math.round(u*n)]
   return [x,y,(v?low:high)-.0018*y*y]
  }),material)
 }
 slope(-.04,.1,1.02,.96,MAT.pvd)
 slope(.1,.92,.96,.52,seat)
 slope(.92,1,.52,.01,seat)

 // Heat-blued diamond-faceted sword-shaped hour & minute hands (2-hand quartz, no seconds hand).
 // Posed at 56.6° and -66.7° (matching straight-on WSPN0006 front photo).
 for(const [name,z,angle,reach,wide,half,foot] of [
  ['hour',.3,56.6,4.04,3.22,.34,.2],
  ['minute',.54,-66.7,5.82,5.08,.27,.17]
 ] as const){
  const hand=handAt(p,name,z,(size===medium?(name==='hour'?57:-65.4):angle)*pi/180)
  if(size===medium)hand.scale.set(.94,name==='hour'?1.16:1.14,1)
  buildSwordHand(hand,reach,wide,half,foot,.1)
 }
 // Stepped bevelled blued hub catching a bright ring highlight around the silver center pinion cap.
 const hub=size===medium?groupAt(p,0,0,0):p
 if(size===medium)hub.scale.set(.84,.84,1)
 put(hub,polar([[1.05,.26],[1.05,.38],[.92,.48],[.74,.5],[.74,.65],[.58,.73],[.27,.73],[0,.73]]),MAT.bluedHand)
 put(hub,polar([[.26,.68],[.26,.76],[.18,.8],[0,.8]]),MAT.steel)

 // Flat sapphire crystal recessed slightly below the 6.0 mm bezel rim.
 put(p,arched(new T.ShapeGeometry(roundedRect([WINDOW_HALF-.06,WINDOW_HALF-.06],WINDOW_R),24),.0018),MAT.crystal,0,0,1.12).renderOrder=1

 fitBand(watch,a,b,(band,a,b)=>buildBand(band,a,b,size))
 return watch
}

export const models:Models={
 'cartier-panthere-small':(a,b)=>panthere(a,b),
 'cartier-panthere-medium':(a,b)=>panthere(a,b,medium)
}
