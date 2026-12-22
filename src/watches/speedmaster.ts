import {inscription} from './dial-print.ts'
import * as T from 'three'
import {MAT,tau,canvasTex,grid,polar,put,groupAt,box,coin,slab,wristCurve,sharedStd} from './watch-kit.ts'

const {sin,cos,PI:pi,min,max,abs,atan2,sqrt,pow}=Math

function omega(c:CanvasRenderingContext2D,x:number,y:number,w:number){
 c.save();c.translate(x-w/2,y-w*.44);c.scale(w/100,w/100)
 c.fill(new Path2D('M0 70H10V77H29C-16 54 2 0 50 0S116 54 71 77H90V70H100L96 88H58V74C93 53 82 10 50 10S7 53 42 74V88H4Z'))
 c.restore()
}
const logo=canvasTex(256,256,c=>{
 c.fillStyle='#44474b'
 omega(c,128,128,158)
})
const crownMark=new T.MeshBasicMaterial({map:logo,transparent:true})
crownMark.userData.shared=true
const whiteLacquer=sharedStd({color:0xf4f6f8,roughness:.36,metalness:.06,envMapIntensity:.45})

// Photo-calibrated 3861 Moonwatch stepped matte-black dial (matches speedy-1.jpg & speedy-4.jpg)
const subR=4.22, subDist=7.45
const registers=[[-subDist,0,.45],[subDist,0,0],[0,-subDist,0]] as const
const speedyDialTex=canvasTex(2048,2048,c=>{
 const R=16.5, half=1024, sc=half/(R*1.04)
 c.translate(half,half); c.scale(sc,sc)

 // Deep matte black dial
 const bg=c.createRadialGradient(-3,-4,0,0,0,R*1.06)
 bg.addColorStop(0,'#18191d'); bg.addColorStop(.78,'#111216'); bg.addColorStop(1,'#090a0d')
 c.fillStyle=bg; c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)

 // Signature 3861 stepped dial drop-off ring at r = 13.7 mm
 c.strokeStyle='rgba(0,0,0,.80)'; c.lineWidth=.26
 c.beginPath(); c.arc(0,0,R*.845,0,tau); c.stroke()
 c.strokeStyle='rgba(255,255,255,.11)'; c.lineWidth=.14
 c.beginPath(); c.arc(0,0,R*.832,0,tau); c.stroke()

 // Outer 1/3-second chronograph/minute track (180 crisp long ticks, matching speedy-4.jpg)
 c.fillStyle='#eef1f5'
 for(let i=0;i<180;i++){
  // Leave clean small gap at very bottom (i=88..92) for SWISS MADE
  if(i>=88&&i<=92) continue
  c.save(); c.rotate(i*tau/180)
  const major=i%15===0, sec=i%3===0
  if(major) c.fillRect(-.10,-R*.978,.20,1.65)
  else if(sec) c.fillRect(-.065,-R*.978,.13,1.25)
  else c.fillRect(-.038,-R*.978,.076,.82)
  c.restore()
 }

 // Bold painted white/luminous hour batons + iconic twin dots flanking 12 o'clock
 for(let i=0;i<12;i++){
  c.save(); c.rotate(i*pi/6)
  const isSub=(i===3||i===6||i===9)
  const len=isSub?1.55:2.75
  const yStart=-R*.885
  c.fillStyle='#eef2e6'
  c.fillRect(-.32,yStart,.64,len)
  if(i===0){
   // Signature Speedmaster twin dots near the inner end of the 12 o'clock baton
   c.beginPath(); c.arc(-.82,yStart+len-.32,.34,0,tau); c.fill()
   c.beginPath(); c.arc(.82,yStart+len-.32,.34,0,tau); c.fill()
  }
  c.restore()
 }

 // 3 LARGE recessed snailed subdials (calibrated directly to speedy-4.jpg: subR=4.22, dist=7.45)
 const subs:[number,number,string[],number,number][]=[
  [-subDist,0,['60','20','40'],60,5],     // 9h running seconds
  [subDist,0,['30','10','20'],30,5],      // 3h 30-min recorder
  [0,subDist,['12','3','6','9'],24,2]     // 6h 12-hour recorder
 ]
 for(const [sx,sy,labels,ticks,majorStep] of subs){
  c.save(); c.translate(sx,sy)
  // Recessed dark bowl with outer shadow bevel
  const sg=c.createRadialGradient(-.5,-.6,0,0,0,subR)
  sg.addColorStop(0,'#0e0f13'); sg.addColorStop(.84,'#16181e'); sg.addColorStop(.96,'#08090c'); sg.addColorStop(1,'#040406')
  c.fillStyle=sg; c.beginPath(); c.arc(0,0,subR,0,tau); c.fill()
  // Fine concentric snailed grooves
  c.strokeStyle='rgba(255,255,255,.075)'; c.lineWidth=.035
  for(let r=.75;r<subR-.18;r+=.125){c.beginPath(); c.arc(0,0,r,0,tau); c.stroke()}
  // Subtle bright lip on bottom-right edge of recess
  c.strokeStyle='rgba(255,255,255,.13)'; c.lineWidth=.10
  c.beginPath(); c.arc(0,0,subR+.04,.15*pi,.85*pi); c.stroke()

  // Crisp subdial ticks
  c.fillStyle='#edf1f5'
  for(let i=0;i<ticks;i++){
   c.save(); c.rotate(i*tau/ticks)
   const big=i%majorStep===0
   const isLabeled=(ticks===30)?(i%10===0):(i%(ticks/labels.length)===0)
   const tLen=isLabeled?.85:(big?.77:.39)
   const tW=big?.13:.065
   c.fillRect(-tW/2,-subR+.12,tW,tLen)
   c.restore()
  }
  // Large, crisp upright subdial numerals (matching speedy-4.jpg)
  c.fillStyle='#f3f6fa'
  labels.forEach((lbl,idx)=>{
   const a=idx*tau/labels.length-pi/2
   const nr=subR-1.45
   c.save(); c.translate(cos(a)*nr,sin(a)*nr)
   inscription(c,lbl,0,.58*lbl.length,.77,13); c.restore()
  })
  c.restore()
 }

 // Crisp OMEGA Speedmaster PROFESSIONAL text below 12 o'clock (exact hierarchy from speedy-4.jpg)
 c.fillStyle='#f3f6fa'; c.textAlign='center'; c.textBaseline='middle'
 omega(c,0,-9.01,1.88)
 inscription(c,'OMEGA',-7.40,5.18,.95,16)
 // Connected italic Speedmaster lettering in a 300-unit writing space.
 c.save(); c.translate(-3.86,-6.49); c.transform(.026,0,-.008,.026,0,0)
 c.strokeStyle=c.fillStyle;c.lineWidth=3.5;c.lineJoin='round';c.lineCap='round'
 c.stroke(new Path2D('M35 12C39 -3 7 0 7 12S39 20 33 33S-3 44 4 29M38 56L42 20L40 33C56 3 67 42 43 39L60 35Q85 25 72 20C61 17 54 49 79 36Q104 24 91 20C80 17 73 48 99 35C111 8 126 22 113 34Q94 49 100 30M121 4L115 39L128 22L127 39Q141 8 139 39Q157 8 151 39L161 33C171 7 187 24 173 35Q155 48 162 29M179 21L176 39L194 19Q209 43 185 39L210 32L216 8L209 39L225 30M202 20H225M221 34Q246 23 234 20C221 16 212 51 242 34L247 21L244 39Q258 13 264 23L261 29L279 18'))
 c.restore()
 inscription(c,'PROFESSIONAL',-4.55,6.22,.55,13)
 for(const sign of [-1,1]){
  c.save(); c.rotate(-sign*.085)
  inscription(c,sign<0?'SWISS':'MADE',15.44,1.85,.41,14)
  c.restore()
 }
})
const speedyDialMat=sharedStd({side:T.DoubleSide,map:speedyDialTex,roughness:.74,metalness:.06,envMapIntensity:.24})

// Black aluminum tachymeter bezel texture (TACHYMÈTRE + Dot Over 90, calibrated to speedy-4.jpg)
const tachyTex=canvasTex(2048,2048,c=>{
 const half=1024, bOut=19.85, sc=half/bOut
 c.translate(half,half); c.scale(sc,sc)
 c.fillStyle='#0c0d10'; c.fillRect(-20,-20,40,40)
 c.fillStyle='#eef1f6'; c.textAlign='center'; c.textBaseline='middle'

 // Fine inner & outer ring hairline
 c.strokeStyle='rgba(255,255,255,.16)'; c.lineWidth=.08
 c.beginPath(); c.arc(0,0,19.45,0,tau); c.stroke()

 // Exact 3861 tachymeter scale: 60 at 12h, TACHYMÈTRE from 12:10 to 1:10, 500 at 7.2s (43.2 deg)
 const rates=[500,400,350,300,275,250,225,200,190,180,170,160,150,140,130,120,110,100,90,85,80,75,70,65,60]
 // Intermediate tachymeter marks follow reciprocal elapsed time.
 for(let rate=61;rate<200;rate++){
  if(rate%5===0&&rate<=100 || rate>100&&rate%10===0)continue
  if(rate>130&&rate%5!==0 || rate>100&&rate<=130&&rate%2!==0)continue
  c.save(); c.rotate(tau*60/rate)
  c.fillRect(-.038,-19.22,.076,rate%5===0?.50:.29)
  c.restore()
 }
 for(const rate of rates){
  const sec=3600/rate, lbl=String(rate), isDot=rate>=65&&rate<=90
  const ang=(sec/60)*tau-pi/2
  const rTxt=18.03
  if(isDot){
   // Dot Over 90 (DON) & dots for 85..65
   const rDot=lbl==='90'?19.05:18.95
   const aDot=lbl==='90'?ang:ang+(lbl==='70'?.022:0)
   c.beginPath(); c.arc(cos(aDot)*rDot,sin(aDot)*rDot,.18,0,tau); c.fill()
  } else if(lbl!=='60'){
   // Crisp radial tick mark outside/beside numerals
   c.save(); c.rotate(ang+pi/2)
   c.fillRect(-.045,-19.25,.09,.55)
   c.restore()
  }
  c.save(); c.translate(cos(ang)*rTxt,sin(ang)*rTxt)
  // Keep the base of every number facing the dial center
  const rot=ang+pi/2
  c.rotate(rot)
  const advance=rate>=160&&rate<=200?.46:.56
  inscription(c,lbl,0,advance*lbl.length,.99,13)
  c.restore()
 }

 // TACHYMÈTRE arc cleanly between 60 (12:00) and 500 (1:26)
 const word='TACHYMÈTRE'
 for(let i=0;i<word.length;i++){
  const ang=(.018+i*.0088)*tau-pi/2
  c.save(); c.translate(cos(ang)*18.28,sin(ang)*18.28); c.rotate(ang+pi/2)
  inscription(c,i===6?'E':word[i],0,.70,.79,14)
  if(i===6){c.save();c.translate(-.06,-.55);c.rotate(-.65);c.fillRect(-.05,-.13,.10,.26);c.restore()}
  c.restore()
 }
})
const tachyMat=sharedStd({map:tachyTex,roughness:.34,metalness:.20,envMapIntensity:.52})

// Modern 3861 5-row tapered Moonwatch bracelet with rounded arched pill-shaped links (matches speedy-1.jpg)
function buildSpeedyBracelet(root:T.Group,a:number,b:number){
 // Helper to build a single arched pill-shaped link (semi-cylindrical domed top + flat underside)
 function archedLink(parent:T.Group,mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
  const g=grid(8,14,(u,v)=>{
   const lx=x+(u-.5)*w
   const ly=y+(v-.5)*h
   const arch=sin(v*pi)
   const bevel=1-.14*pow(abs(u*2-1),4)
   const lz=z+d*.5*(.35+.65*arch)*bevel
   return [lx,ly,lz]
  })
  put(parent,g,mat)
  // Solid lower body & side closure
  box(parent,mat,x,y,z-.15*d,w,h*.94,d*.70,.16)
 }

 for(const sign of [-1,1]){
  const p=groupAt(root); p.rotation.z=sign<0?pi:0
  const curve=wristCurve(a,b,22.8,2.1,1.6)
  const len=curve.getLength()
  const at=(s:number)=>curve.getPointAt(T.MathUtils.clamp(s/len,0,1))

  // Female 5-row solid end-link curving smoothly from under the bezel (y=16.8 -> 23.2) with zero skin gaps
  const ow0=20.0*.29-.04, tw0=20.0*.065, cw0=20.0*.29
  for(const row of [-2,-1,0,1,2]){
   const isThin=abs(row)===1
   const w=abs(row)===2?ow0:(isThin?tw0:cw0)
   const xPos=row===0?0:(Math.sign(row)*(isThin?(cw0*.5+tw0*.5+.02):(cw0*.5+tw0+ow0*.5+.04)))
   const elG=grid(6,22,(u,v)=>{
    const y=T.MathUtils.lerp(16.8,23.2,v)
    const zTop=T.MathUtils.lerp(7.6,3.55,pow(v,1.45))+(row===0?.18:0)+.18*sin(v*pi)-.12*pow(2*u-1,6)
    return [xPos+(u-.5)*w,y,zTop]
   })
   put(p,elG,MAT.steelBrushedV)
   box(p,MAT.steelBrushedV,xPos,19.85,2.12,w,6.1,2.8,.18)
  }

  const pitch=4.35
  const n=Math.max(9,Math.round(len/pitch)), step=len/n
  for(const row of [-2,-1,0,1,2]){
   const isThin=abs(row)===1
   const stagger=row===0?.48:0
   for(let i=-1;i<n;i++){
    const s0=max(0,(i+stagger)*step), s1=min(len,(i+1+stagger)*step)
    if(s1-s0<.25)continue
    const from=at(s0), to=at(s1)
    const mid=from.clone().lerp(to,.5)
    const h=from.distanceTo(to)
    const taper=min(1,s0/42)
    const totalW=T.MathUtils.lerp(20.0,15.0,taper)
    const outerW=totalW*.29-.08, thinW=totalW*.065, centerW=totalW*.29
    const w=abs(row)===2?outerW:(isThin?thinW:centerW)
    const xPos=row===0?0:(Math.sign(row)*(isThin?(centerW*.5+thinW*.5+.04):(centerW*.5+thinW+outerW*.5+.08)))
    const o=groupAt(p,xPos,mid.y,mid.z+(row===0?.10:0))
    o.rotation.x=atan2(to.z-from.z,to.y-from.y)
    archedLink(o,MAT.steelBrushedV,0,0,0,w,max(.4,h-.05),2.85)
   }
  }
 }
}

export function speedmaster(a:number,b:number){
 const root=new T.Group()
 const R=16.5, thickness=13.58

 // 1. Asymmetric Moonwatch case body with integrated smooth crescent crown-guard swell on right (+X)
 // On the real 3861 Moonwatch (speedy-1.jpg & speedy-4.jpg):
 // - Left side (x < 0): sleek 20.05 mm radius
 // - Right side (x > 0): smooth crescent swell peaking at ~21.35 mm between ±46°,
 //   with gentle semicircular scallops around the 2h & 4h pushers (±27°) and crown (0°).
 const caseR=(ang:number)=>{
  // ang = 0 at +X (3 o'clock), ±pi/2 at 12/6 o'clock
  const aAbs=abs(ang)
  let r=20.02
  if(aAbs<pi*.40){
   // Smooth bell-shaped asymmetric flank swell (+1.65 mm max)
   const swell=pow(cos((aAbs/(pi*.40))*(pi/2)),1.6)
   // Subtle concave reliefs at crown (0°) and pushers (±27°) so the guard frames them cleanly
   const pAng=27*pi/180
   const crownDip=.32*Math.exp(-pow(aAbs/.14,2))
   const pushDip=.45*Math.exp(-pow((aAbs-pAng)/.11,2))
   r+=1.65*swell-crownDip-pushDip
  }
  return r
 }

 // Swept asymmetric case flank (z = 2.4 to 9.15 mm) + caseback
 const profZ=[0,0,1.4,2.6,4.4,6.4,8.2,9.05,9.15,9.15]
 const profScale=[.001,.66,.84,.965,1.0,1.015,1.005,.992,.982,.001]
 put(root,grid(144,profZ.length-1,(u,v)=>{
  const ang=u*tau-pi // -pi to +pi, 0 at +X
  const idx=v*(profZ.length-1), i0=Math.min(profZ.length-2,Math.floor(idx)), f=idx-i0
  const z=T.MathUtils.lerp(profZ[i0],profZ[i0+1],f)
  const sc=T.MathUtils.lerp(profScale[i0],profScale[i0+1],f)
  // Asymmetric swell lives in the midcase band (z = 2.6..8.4); tapers cleanly into round caseback & bezel seat
  const midMask=T.MathUtils.clamp((z-1.8)/2.2,0,1)*T.MathUtils.clamp((9.15-z)/1.0,0,1)
  const r=(20.02+(caseR(ang)-20.02)*midMask)*sc
  return [cos(ang)*r,sin(ang)*r,z]
 }),MAT.steelBrushedV)

 // Polished upper case chamfer ring right under the bezel
 put(root,polar([[19.75,8.75],[20.08,8.95],[19.92,9.35],[19.62,9.45]]),MAT.steelMirror)

 // 2. Signature Moonwatch twisted lyre lugs (calibrated to speedy-1.jpg & speedy-4.jpg)
 // Outer brushed flank + sweeping S-curved mirror-polished inner lyre bevel
 const tipOut=12.45
 for(const sy of [-1,1])for(const sx of [-1,1]){
  const lug=groupAt(root)
  const xIn=10.0, halfL=23.75
  const edge=(y:number)=>T.MathUtils.lerp(20.02,tipOut,pow(min(1,y/halfL),1.48))
  // Graceful downward-hooking lug top profile from 9.15mm down to 4.3mm at tip
  const top=(y:number)=>{
   const t=min(1,y/halfL)
   return 9.15-4.45*pow(t,2.0)-.45*pow(t,12)
  }
  const bot=(y:number)=>{
   const t=min(1,y/halfL)
   return 2.75-1.35*pow(t,1.9)
  }
  // Signature S-twist dividing ridge between brushed outer hood and polished inner lyre bevel
  const ridgeFrac=(y:number)=>{
   const t=min(1,y/halfL)
   return T.MathUtils.lerp(.78,.36,pow(t,1.25))
  }
  // Inner polished twisted lyre bevel (from xMin to ridge)
  put(lug,grid(10,44,(u,v)=>{
   const y=halfL*v
   const rClip=19.55
   const xMin=y<rClip?max(xIn,sqrt(rClip*rClip-y*y)):xIn
   const xOut=max(xMin,edge(y))
   const xMid=T.MathUtils.lerp(xMin,xOut,ridgeFrac(y))
   const x=T.MathUtils.lerp(xMin,xMid,u)
   // Inner bevel slopes slightly down toward the lug opening to catch crisp light
   const z=top(y)-.35*(1-u)
   return [sx*x,sy*y,z]
  }),MAT.steelMirror)
  // Outer brushed lug hood (from ridge to outer edge)
  put(lug,grid(8,44,(u,v)=>{
   const y=halfL*v
   const rClip=19.55
   const xMin=y<rClip?max(xIn,sqrt(rClip*rClip-y*y)):xIn
   const xOut=max(xMin,edge(y))
   const xMid=T.MathUtils.lerp(xMin,xOut,ridgeFrac(y))
   const x=T.MathUtils.lerp(xMid,xOut,u)
   const z=top(y)-.20*u*u
   return [sx*x,sy*y,z]
  }),MAT.steelBrushedV)
  // Brushed outer lug flank
  put(lug,grid(10,44,(u,v)=>{
   const y=halfL*v
   return [sx*(edge(y)+.12*sin(pi*u)),sy*y,T.MathUtils.lerp(top(y)-.20,bot(y),u)]
  }),MAT.steelBrushedV)
  // Solid inner lug wall at x = ±10.0 mm (zero see-through gaps)
  put(lug,grid(4,44,(u,v)=>{const y=halfL*v; return [sx*xIn,sy*y,T.MathUtils.lerp(bot(y),top(y)-.35,u)]}),MAT.steelMirror)
  // Lug tip cap
  put(lug,grid(25,6,(u,v)=>[sx*T.MathUtils.lerp(xIn,tipOut,u),sy*halfL,T.MathUtils.lerp(top(halfL)-(u<.36?.35*(1-u/.36):.20*pow((u-.36)/.64,2)),bot(halfL),v)]),MAT.steelMirror)
 }

 // 3. Fluted crown at 3 o'clock + iconic mushroom-capped pump chronograph pushers at ±27°
 // Crown recessed neatly into the right-side crescent guard (protruding ~2.2 mm past guard)
 const crown=groupAt(root,20.45,0,5.75); crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.85,0],[3.10,.45],[3.10,2.35],[2.65,2.75]],24,.17),MAT.steelMirror)
 put(crown,polar([[2.65,2.71],[2.52,2.80],[2.36,2.84],[0,2.84]]),MAT.flatMirror)

 put(crown,new T.PlaneGeometry(3.9,3.9),crownMark,0,0,2.87).castShadow=false

 // Two cylindrical pump pushers angled radially outward at ±27° (2h start/stop & 4h reset)
 // NOTE: rotation.order='ZYX' ensures Ry(pi/2) aligns +Z->+X FIRST, then Rz(ang) angles them radially at ±27°!
 for(const ang of [27*pi/180,-27*pi/180]){
  const pusher=groupAt(root,19.35*cos(ang),19.35*sin(ang),5.85)
  pusher.rotation.order='ZYX'
  pusher.rotation.z=ang; pusher.rotation.y=pi/2
  // Narrow cylindrical collar/stem (r=1.35, len=2.35mm) + wide mushroom cap (r=2.32, len=1.65mm)
  put(pusher,polar([
   [.01,0],[1.55,0],[1.55,.90],[1.32,.95],[1.32,2.35],
   [2.30,2.40],[2.34,3.85],[2.08,4.10],[.01,4.14]
  ]),MAT.flatMirror)
 }

 // 4. Black aluminum tachymeter bezel (39.7 mm OD) with thin polished steel outer rim
 put(root,polar([[19.85,9.35],[19.95,10.25],[19.62,10.95],[19.45,11.08],[16.65,11.12],[16.55,10.75]]),MAT.steelMirror)
 const bezelRing=new T.RingGeometry(16.65,19.52,192)
 const bPos=bezelRing.attributes.position, bUv=bezelRing.attributes.uv
 for(let i=0;i<bPos.count;i++){
  bUv.setXY(i,bPos.getX(i)/(19.85*2)+.5,bPos.getY(i)/(19.85*2)+.5)
 }
 put(root,bezelRing,tachyMat,0,0,11.14)

 // 5. Stepped matte black dial, 3 subdial hands, tapered baton hands, spear chrono seconds, domed crystal
 const dialZ=9.45
 const p=groupAt(root,0,0,dialZ)
 // Project the same print across the stepped chapter and recessed bowls.
 function printed(g:T.BufferGeometry,x=0,y=0){
  const {position,uv}=g.attributes
  for(let i=0;i<position.count;i++)
   uv.setXY(i,.5+(position.getX(i)+x)/(R*2.08),.5+(position.getY(i)+y)/(R*2.08))
  put(p,g,speedyDialMat,x,y).receiveShadow=true
 }
 const dial=new T.Shape()
 dial.absarc(0,0,13.75,0,tau,false)
 for(const [x,y] of registers){
  const hole=new T.Path()
  hole.absarc(x,y,subR,0,tau,true)
  dial.holes.push(hole)
 }
 printed(new T.ShapeGeometry(dial,128))
 printed(polar([[13.75,0],[13.85,-.13],[R,-.13]]))
 put(p,polar([[R*.985,-.13],[16.62,1.69]]),MAT.darkPvd)
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  const len=i%3===0&&i!==0?1.55:2.75
  box(holder,MAT.lumeGreen,0,R*.885-len/2,.035,.58,len,.08,.035)
  if(i===0){
   coin(holder,MAT.lumeGreen,.34,.02,.07,-.82,R*.885-len+.32)
   coin(holder,MAT.lumeGreen,.34,.02,.07,.82,R*.885-len+.32)
  }
 }
 for(const [sx,sy,ang] of registers){
  printed(polar([[0,-.22],[subR-.32,-.22],[subR-.16,-.18],[subR,0]]),sx,sy)
  const sh=groupAt(p,sx,sy,.24,ang)
  if(sx<0){
   sh.name='seconds-hand'
   sh.userData.baseAngle=ang
  }
  slab(sh,[[-.18,-.55],[.18,-.55],[.07,3.35],[-.07,3.35]],whiteLacquer,.02,.10,.015)
  coin(p,whiteLacquer,.34,-.22,.60,sx,sy)
  coin(p,MAT.steelMirror,.13,.38,.04,sx,sy)
 }

 // Slender tapered white-lacquered baton hour & minute hands with pointed tips (~10:10, matches speedy-4.jpg)
 const hour=groupAt(p,0,0,.68,58*pi/180)
 slab(hour,[[-.52,-1.6],[.52,-1.6],[.48,8.1],[0,9.5],[-.48,8.1]],whiteLacquer,.02,.16,.02)
 box(hour,MAT.lumeGreen,0,4.2,.18,.44,6.4,.04,.01)

 const minute=groupAt(p,0,0,1.12,-58*pi/180)
 slab(minute,[[-.44,-2.0],[.44,-2.0],[.36,13.0],[0,14.8],[-.36,13.0]],whiteLacquer,.02,.15,.02)
 box(minute,MAT.lumeGreen,0,6.6,.17,.36,10.2,.04,.01)

 // Iconic spear-tipped central chronograph seconds hand with teardrop counterweight (parked at 12 o'clock)
 const chrono=groupAt(p,0,0,1.58,0)
 slab(chrono,[[-.13,-4.4],[.13,-4.4],[.09,15.0],[-.09,15.0]],whiteLacquer,.02,.09,.015)
 slab(chrono,[[-.58,10.8],[0,13.6],[.58,10.8],[0,9.9]],whiteLacquer,.02,.10,.015)
 slab(chrono,[[-.36,10.9],[0,12.85],[.36,10.9],[0,10.25]],MAT.lumeGreen,.11,.035,.01)
 slab(chrono,[[-.42,-3.6],[0,-4.9],[.42,-3.6],[0,-2.6]],whiteLacquer,.02,.09,.015)
 coin(p,whiteLacquer,.73,.44,1.29)
 coin(p,MAT.steelMirror,.23,1.73,.05)

 // Domed Hesalite box crystal rising to 13.58 mm total thickness
 const dome=grid(320,40,(u,v)=>{
  const t=u*tau, r=16.63*v
  const z=(thickness-dialZ)-1.04*v*v-1.41*pow(v,18)
  return [sin(t)*r,cos(t)*r,z]
 })
 put(p,dome,MAT.crystal).renderOrder=1

 // 6. Tapered 3861 5-row Moonwatch bracelet
 buildSpeedyBracelet(root,a,b)

 return root
}
