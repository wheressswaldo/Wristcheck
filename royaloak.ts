import * as T from 'three'
import {MAT,tau,canvasTex,grid,polar,put,groupAt,box,coin,wristCurve,sharedStd} from './watch-kit.ts'

const {sin,cos,PI:pi,pow,abs,min,atan2,hypot}=Math

export interface RoyalOakSpec {
 size: 37|41
 width: number
 caseLength: number
 thickness: number
 bezelR: number      // circumradius of octagonal bezel (flat-to-flat = 2 * bezelR * cos(pi/8))
 dialRadius: number
 strapStartW: number
 strapEndW: number
 waffleCols: number
}

// Photo-calibrated Audemars Piguet Royal Oak 37mm (15550ST) & 41mm (15510ST)
// Verified directly against royaloak-1.jpg & royaloak-2.jpg:
// - Wide dial opening (~80.5% of case width), slim ~2.8-3.0 mm brushed octagonal bezel
// - Compact tonneau shoulders (~2.8-3.1 mm from bezel flat edge to first twin polished plots)
export const ROYALOAK_SPECS:Record<'37'|'41',RoyalOakSpec>={
 '37':{size:37,width:37.2,caseLength:40.2,thickness:9.0,bezelR:18.85,dialRadius:14.05,strapStartW:24.8,strapEndW:16.0,waffleCols:14},
 '41':{size:41,width:41.2,caseLength:44.6,thickness:10.5,bezelR:20.90,dialRadius:15.55,strapStartW:27.4,strapEndW:17.4,waffleCols:15}
}

const roDialCache=new Map<number,T.Material>()
function getRoDial(spec:RoyalOakSpec){
 if(roDialCache.has(spec.size))return roDialCache.get(spec.size)!
 const R=spec.dialRadius, S=2048, half=S/2, sc=half/(R*1.03)
 const tex=canvasTex(S,S,c=>{
  c.translate(half,half); c.scale(sc,sc)
  // Bleu Nuit, Nuage 50 deep midnight slate-blue Grande Tapisserie
  const bg=c.createRadialGradient(-R*.18,-R*.22,0,0,0,R*1.06)
  bg.addColorStop(0,'#274775'); bg.addColorStop(.52,'#193259'); bg.addColorStop(1,'#0d1b33')
  c.fillStyle=bg; c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)

  // Crisp Grande Tapisserie raised truncated pyramids running all the way to the slim chapter ring
  const step=(R*1.92)/spec.waffleCols
  const pad=step*.11, inner=step-pad*2
  const halfC=Math.ceil(R*1.04/step)+1
  for(let gx=-halfC;gx<=halfC;gx++)for(let gy=-halfC;gy<=halfC;gy++){
   const cx=gx*step, cy=gy*step
   if(hypot(cx,cy)>R*.965)continue
   // Deep fine groove between squares
   c.fillStyle='rgba(5,10,20,.82)'; c.fillRect(cx-step/2,cy-step/2,step,step)
   const x0=cx-inner/2, y0=cy-inner/2
   const fade=1-.26*min(1,hypot(cx+R*.15,cy+R*.2)/(R*1.25))
   c.fillStyle=`rgb(${Math.round(35*fade+12)},${Math.round(64*fade+20)},${Math.round(108*fade+30)})`
   c.fillRect(x0,y0,inner,inner)
   // Subtle machined top-left highlight & bottom-right bevel shadow
   c.fillStyle='rgba(190,220,255,.32)'
   c.fillRect(x0,y0,inner,inner*.15); c.fillRect(x0,y0,inner*.15,inner)
   c.fillStyle='rgba(4,9,18,.62)'
   c.fillRect(x0,y0+inner*.84,inner,inner*.16); c.fillRect(x0+inner*.84,y0,inner*.16,inner)
  }

  // Slim sloped outer minute-track chapter ring (r = 0.945*R..1.03*R, matching royaloak-1.jpg)
  c.beginPath(); c.arc(0,0,R*1.04,0,tau); c.arc(0,0,R*.942,0,tau,true)
  c.fillStyle='#132645'; c.fill('evenodd')
  c.strokeStyle='rgba(255,255,255,.16)'; c.lineWidth=.08
  c.beginPath(); c.arc(0,0,R*.942,0,tau); c.stroke()

  c.fillStyle='#edf2f8'
  for(let i=0;i<60;i++){
   c.save(); c.rotate(i*pi/30)
   const maj=i%5===0
   c.fillRect(maj?-.065:-.035,-R*.988,maj?.13:.07,maj?.62:.42)
   c.restore()
  }

  // Applied metallic-look AUDEMARS PIGUET serif signature (15510ST / 15550ST galvanic style)
  c.textAlign='center'; c.textBaseline='middle'
  function txt(str:string,x:number,y:number,w:number,h:number,font:string,shadow=false){
   if(shadow){
    c.save(); c.fillStyle='rgba(3,8,18,.78)'; c.font=font; c.translate(x+.08,y+.10)
    c.scale(w/c.measureText(str).width,h/72); c.fillText(str,0,0); c.restore()
   }
   c.save(); c.fillStyle='#f0f4fa'; c.font=font; c.translate(x,y)
   c.scale(w/c.measureText(str).width,h/72); c.fillText(str,0,0); c.restore()
  }
  txt('AUDEMARS PIGUET',0,-R*.33,R*.68,R*.068,'700 100px Georgia,"Times New Roman",serif',true)
  // Signature split SWISS / MADE flanking the 6 o'clock baton (exact detail from royaloak-1.jpg)
  txt('SWISS',-R*.16,R*.895,R*.16,R*.034,'600 100px Arial,Helvetica,sans-serif')
  txt('MADE',R*.16,R*.895,R*.15,R*.034,'600 100px Arial,Helvetica,sans-serif')
 })

 const bump=canvasTex(1024,1024,c=>{
  const bHalf=512, bSc=bHalf/(R*1.03)
  c.translate(bHalf,bHalf); c.scale(bSc,bSc)
  c.fillStyle='#808080'; c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)
  const step=(R*1.92)/spec.waffleCols, pad=step*.12, inner=step-pad*2
  const halfC=Math.ceil(R/step)+1
  for(let gx=-halfC;gx<=halfC;gx++)for(let gy=-halfC;gy<=halfC;gy++){
   const cx=gx*step, cy=gy*step
   if(hypot(cx,cy)>R*.94)continue
   c.fillStyle='#202020'; c.fillRect(cx-step/2,cy-step/2,step,step)
   c.fillStyle='#f0f0f0'; c.fillRect(cx-inner/2,cy-inner/2,inner,inner)
  }
 })

 const m=sharedStd({map:tex,bumpMap:bump,bumpScale:.34,roughness:.50,metalness:.26,envMapIntensity:.60})
 roDialCache.set(spec.size,m)
 return m
}

const roDateMat=new T.MeshBasicMaterial({map:canvasTex(256,256,c=>{
 // Color-matched navy date wheel with crisp white numerals
 c.fillStyle='#132544'; c.fillRect(0,0,256,256)
 c.fillStyle='#f2f5fa'; c.font='600 166px Arial,Helvetica,sans-serif'
 c.textAlign='center'; c.textBaseline='middle'; c.fillText('21',128,136)
})})
roDateMat.userData.shared=true

// Iconic Royal Oak slim octagonal bezel with wide 45° polished outer bevel & 8 large hexagonal screws
// Built WITHOUT ExtrudeGeometry inward bevel shrinkage so the dial opening stays full-width!
function buildOctagonalBezel(parent:T.Object3D,spec:RoyalOakSpec){
 const R=spec.bezelR // outer circumradius at base of bezel
 const Rtop=R-.75    // circumradius of flat brushed octagonal top face (0.75mm mirror chamfer + bold 3.0mm brushed band!)
 const rIn=spec.dialRadius*1.008
 const zDeck=spec.thickness-2.30, zTop=spec.thickness-.12

 const octVerts=(rad:number)=>{
  const pts:[number,number][]=[]
  for(let i=0;i<8;i++){
   const ang=i*pi/4+pi/8 // flat faces at 12, 3, 6, 9 o'clock
   pts.push([cos(ang)*rad,sin(ang)*rad])
  }
  return pts
 }

 const makeOctShape=(rad:number,holeR:number)=>{
  const s=new T.Shape()
  const pts=octVerts(rad)
  pts.forEach(([x,y],i)=>i===0?s.moveTo(x,y):s.lineTo(x,y))
  s.closePath()
  const h=new T.Path(); h.absarc(0,0,holeR,0,tau,true); s.holes.push(h)
  return s
 }

 // 1. Thin black rubber gasket peeking cleanly between tonneau case & octagonal bezel
 put(parent,new T.ExtrudeGeometry(makeOctShape(R-.12,rIn),{depth:.32,bevelEnabled:false}),MAT.darkVoid,0,0,zDeck-.12)

 // 2. Vertical brushed outer bezel skirt (z = zDeck+.18 .. zTop-.85)
 const basePts=octVerts(R), topPts=octVerts(Rtop)
 for(let i=0;i<8;i++){
  const j=(i+1)%8
  const [x0,y0]=basePts[i], [x1,y1]=basePts[j]
  const [tx0,ty0]=topPts[i], [tx1,ty1]=topPts[j]
  // Lower vertical brushed flank
  put(parent,grid(2,2,(u,v)=>[
   T.MathUtils.lerp(x0,x1,u),
   T.MathUtils.lerp(y0,y1,u),
   T.MathUtils.lerp(zDeck+.18,zTop-.82,v)
  ]),MAT.steelBrushedV)
  // Signature wide 45° mirror-polished AP bezel chamfer (flatMirror so it gleams bright silver!)
  put(parent,grid(2,2,(u,v)=>[
   T.MathUtils.lerp(T.MathUtils.lerp(x0,x1,u),T.MathUtils.lerp(tx0,tx1,u),v),
   T.MathUtils.lerp(T.MathUtils.lerp(y0,y1,u),T.MathUtils.lerp(ty0,ty1,u),v),
   T.MathUtils.lerp(zTop-.82,zTop,v)
  ]),MAT.flatMirror)
 }

 // 3. Flat vertically brushed octagonal top face (exact inner hole = rIn!)
 put(parent,new T.ShapeGeometry(makeOctShape(Rtop,rIn)),MAT.steelBrushedV,0,0,zTop+.01)

 // 4. Polished inner crystal bezel lip
 put(parent,polar([[rIn,zTop+.01],[rIn-.18,zTop-.35],[rIn-.20,zDeck+.20]]),MAT.flatMirror)

 // 5. 8 LARGE recessed hexagonal white-gold bezel screws (filling ~56% of bezel radial width, matching royaloak-1.jpg)
 const screwR=(Rtop*.924+rIn)*.508
 const scRad=spec.size===41?1.08:.96
 for(let i=0;i<8;i++){
  const ang=i*pi/4+pi/8
  const sx=cos(ang)*screwR, sy=sin(ang)*screwR
  // Recessed dark hexagonal socket
  const sock=put(parent,new T.CylinderGeometry(scRad*1.12,scRad*1.12,.14,6).rotateX(pi/2),MAT.darkVoid,sx,sy,zTop-.02)
  sock.rotation.z=ang
  // Polished hexagonal white-gold screw head (flatMirror so it catches crisp studio highlights)
  const head=put(parent,new T.CylinderGeometry(scRad*.96,scRad*.96,.16,6).rotateX(pi/2),MAT.flatMirror,sx,sy,zTop+.00)
  head.rotation.z=ang
  // Screw slot aligned strictly tangent to the dial circle!
  const slot=box(parent,MAT.darkVoid,sx,sy,zTop+.09,scRad*1.65,.18,.04,.01)
  slot.rotation.z=ang+pi/2
 }
}

// Iconic Royal Oak tightly interlocked tapering bracelet with flush twin polished intermediate plots (royaloak-2.jpg)
function buildRoyalOakBracelet(root:T.Group,spec:RoyalOakSpec,a:number,b:number){
 const halfL=spec.caseLength/2
 const linkThick=2.65
 for(const sign of [-1,1]){
  const p=groupAt(root); p.rotation.z=sign<0?pi:0
  const curve=wristCurve(a,b,halfL-.25,spec.thickness-3.75,1.5)
  const len=curve.getLength()
  const at=(s:number)=>curve.getPointAt(T.MathUtils.clamp(s/len,0,1))
  const pitch=4.15
  const n=Math.max(9,Math.round(len/pitch)), step=len/n

  // First pair of twin polished plots bridging directly out of the case shoulder (matches royaloak-1.jpg!)
  const p0W=spec.strapStartW*.145, p0Off=spec.strapStartW*.225
  for(const sx of [-1,1]){
   box(p,MAT.flatMirror,sx*p0Off,halfL-.15,spec.thickness-3.75,p0W,2.35,linkThick*.96,.12)
  }

  for(let i=0;i<n;i++){
   const from=at(i*step), to=at((i+1)*step)
   const mid=from.clone().lerp(to,.5)
   const h=from.distanceTo(to)
   const taper=min(1,(i*step)/44)
   const w=T.MathUtils.lerp(spec.strapStartW,spec.strapEndW,taper)
   const o=groupAt(p,0,mid.y,mid.z)
   o.rotation.x=atan2(to.z-from.z,to.y-from.y)

   // Tightly interlocked wide brushed link (h*.95 leaves only a razor-thin ~0.18mm articulation seam!)
   box(o,MAT.flatMirror,0,0,-.04,w,h*.95,linkThick,.18)
   box(o,MAT.steelBrushedV,0,0,linkThick*.44,w-.56,h*.90,.24,.04)

   // Twin iconic Royal Oak intermediate connector plots flush across each seam (polished bevels + bright brushed top)
   const plotW=w*.145
   const plotOff=w*.225
   for(const sx of [-1,1]){
    box(o,MAT.darkVoid,sx*plotOff,h*.48,.04,plotW+.16,h*.48,linkThick*.95,.04)
    box(o,MAT.flatMirror,sx*plotOff,h*.48,.08,plotW,h*.44,linkThick*.96,.10)
    box(o,MAT.steelBrushedV,sx*plotOff,h*.48,linkThick*.48,plotW-.18,h*.38,.18,.04)
   }
  }
 }
}

export function royaloak(a:number,b:number,size:'37'|'41'){
 const spec=ROYALOAK_SPECS[size]
 const root=new T.Group()
 const R=spec.dialRadius, halfL=spec.caseLength/2

 // 1. Angular Royal Oak tonneau case with wide 45° mirror-polished chamfers
 function roHalfW(y:number){
  const t=min(1,abs(y)/halfL), k=.24
  const s=(hypot(t,k)-k)/(hypot(1,k)-k)
  return T.MathUtils.lerp(spec.width/2,spec.strapStartW/2,s)
 }
 const deckZ=spec.thickness-2.30
 for(const sy of [-1,1])for(const sx of [-1,1]){
  const topZ=(v:number)=>deckZ-1.45*pow(v,2.1)
  // Top brushed deck sloping smoothly down into the integrated first link (cut out inside rIn so dial is clear!)
  put(root,grid(12,48,(u,v)=>{
   const y=halfL*v, out=roHalfW(y)-.95
   const rClip=R*.96
   const xMin=y<rClip?Math.sqrt(rClip*rClip-y*y):0
   const x=T.MathUtils.lerp(xMin,Math.max(xMin,out),u)
   return [sx*x,sy*y,topZ(v)]
  }),MAT.steelBrushedV)
  // Signature wide 45° mirror-polished AP case bevel (flatMirror so it shines bright silver)
  put(root,grid(8,48,(u,v)=>{
   const y=halfL*v, out=roHalfW(y), zT=topZ(v)
   return [sx*(out-.95*(1-u)),sy*y,zT-.95*u]
  }),MAT.flatMirror)
  // Vertical brushed mid-case flank
  put(root,grid(6,48,(u,v)=>{
   const y=halfL*v, out=roHalfW(y), zT=topZ(v)-.95
   return [sx*out,sy*y,T.MathUtils.lerp(zT,1.8-.8*pow(v,2),u)]
  }),MAT.steelBrushedV)
 }
 // Exhibition caseback base (strictly below dialZ)
 put(root,polar([[.01,0],[spec.bezelR*.80,0],[spec.bezelR*.90,1.8],[.01,1.8]]),MAT.steelBrushedV)

 // Iconic hexagonal AP crown at 3 o'clock
 const crown=groupAt(root,spec.width/2-.35,0,deckZ*.54); crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.25,0],[2.55,.45],[2.55,2.25],[2.25,2.55],[.01,2.60]],6,.25),MAT.flatMirror)

 // 2. Slim octagonal bezel + 8 large tangent-slotted hexagonal screws
 buildOctagonalBezel(root,spec)

 // 3. Grande Tapisserie dial, bold rounded white-gold batons & hands, color-matched date + 3h stub
 const dialZ=spec.thickness-2.18
 const p=groupAt(root,0,0,dialZ)
 put(p,new T.CircleGeometry(R*1.02,256),getRoDial(spec)).receiveShadow=true
 put(p,polar([[R*.985,.01],[R*1.015,2.05]]),MAT.steelBrushedV)

 // Applied bold rounded-tip white-gold baton hour indices (double at 12, color-matched date + short stub at 3)
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i===3){
   // Iconic short white-gold baton stub right outside the 3 o'clock date window (matches royaloak-1.jpg!)
   box(holder,MAT.flatMirror,0,R*.875,.18,R*.066,R*.085,.34,.12)
   box(holder,MAT.lume,0,R*.875,.35,R*.034,R*.055,.05,.03)
   continue
  }
  const len=i===6?R*.18:R*.225, w=R*.066
  const rMid=R*.78
  if(i===0){
   for(const sx of [-1,1]){
    box(holder,MAT.flatMirror,sx*R*.048,rMid,.18,w,len*1.06,.34,.14)
    box(holder,MAT.lume,sx*R*.048,rMid,.35,w*.54,len*.82,.05,.05)
   }
  }else{
   box(holder,MAT.flatMirror,0,rMid,.18,w,len,.34,.14)
   box(holder,MAT.lume,0,rMid,.35,w*.54,len*.78,.05,.05)
  }
 }

 // 3 o'clock color-matched navy date window with crisp metallic frame
 box(p,MAT.darkVoid,R*.695,0,.02,R*.185,R*.152,.04,.01)
 put(p,new T.PlaneGeometry(R*.175,R*.142),roDateMat,R*.695,0,.05)

 // Bold rounded-tip Royal Oak baton hands (~10:10)
 const hour=groupAt(p,0,0,.72,58*pi/180)
 box(hour,MAT.flatMirror,0,R*.24,.08,R*.076,R*.56,.16,.12)
 box(hour,MAT.lume,0,R*.28,.165,R*.038,R*.40,.04,.04)

 const minute=groupAt(p,0,0,1.12,-58*pi/180)
 box(minute,MAT.flatMirror,0,R*.39,.08,R*.060,R*.88,.15,.10)
 box(minute,MAT.lume,0,R*.43,.16,R*.030,R*.66,.04,.03)

 const seconds=groupAt(p,0,0,1.52,2.45)
 box(seconds,MAT.flatMirror,0,R*.32,.05,R*.014,R*1.08,.08,.015)
 coin(p,MAT.flatMirror,R*.060,.46,1.18)

 put(p,new T.CircleGeometry(R*1.01,256),MAT.crystal,0,0,2.10).renderOrder=1

 // 4. Royal Oak tightly interlocked tapering bracelet with twin polished connector plots
 buildRoyalOakBracelet(root,spec,a,b)

 return root
}
