import {inscription} from './dial-print.ts'
import {wordmark,coronet,inner} from './submariner.ts'
import * as T from 'three'
import {MAT,tau,canvasTex,grid,polar,put,groupAt,box,coin,slab,buildThreeLinkBracelet,sharedStd} from './watch-kit.ts'

const {sin,cos,PI:pi,pow,min,max,sqrt}=Math

// Calibrated Rolex Cosmograph Daytona "Panda" Ref. 126500LN (2023+ generation):
// - 40 mm nominal (39.6 mm case / 39.0 mm bezel OD with thin Oystersteel outer lip around black Cerachrom)
// - 47.6 mm lug-to-lug, 11.9 mm thickness, 30.2 mm dial/crystal opening, 20 -> 16 mm PCL Oyster bracelet
// - Calibre 4131 (28,800 vph / 8 Hz), running seconds at 6 o'clock, Chromalight blue lume
const R=15.0
const subR=3.92, subX=6.78, subY=.78, subY6=6.55

const daytonaDialTex=canvasTex(2048,2048,c=>{
 const half=1024, sc=half/(R*1.04)
 c.translate(half,half); c.scale(sc,sc)

 // Glossy crisp white lacquer Panda dial
 const bg=c.createRadialGradient(-3,-4,0,0,0,R*1.06)
 bg.addColorStop(0,'#fbfcfa'); bg.addColorStop(.72,'#f2f4f3'); bg.addColorStop(1,'#e2e5e6')
 c.fillStyle=bg; c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)

 // Fine 1/5-second chronograph minute track (300 ticks around perimeter)
 c.fillStyle='#14161a'
 for(let i=0;i<300;i++){
  if(i>=142&&i<=158)continue // gap for SWISS [coronet] MADE at 6
  c.save(); c.rotate(i*tau/300)
  const maj=i%25===0, sec=i%5===0
  if(maj) c.fillRect(-.09,-R*.966,.18,.98)
  else if(sec) c.fillRect(-.055,-R*.966,.11,.74)
  else c.fillRect(-.028,-R*.966,.056,.46)
  c.restore()
 }

 // 3 Panda subdials: refined 126500LN black chapter rings + white snailed inner discs
 // Note: canvas Y is downward, so 3h/9h sit at y = -subY (above center) and 6h at y = +subY6!
 const subs:[number,number,string[],number,number][]=[
  [subX,-subY,['30','10','20'],30,5],      // 3h 30-min recorder
  [-subX,-subY,['12','3','6','9'],12,1],   // 9h 12-hour recorder
  [0,subY6,['60','20','40'],60,5]          // 6h running seconds
 ]
 for(const [sx,sy,labels,ticks,majorStep] of subs){
  c.save(); c.translate(sx,sy)
  // Crisp thin metallic outer hairline + jet-black Panda chapter ring
  c.fillStyle='#101115'
  c.beginPath(); c.arc(0,0,subR,0,tau); c.fill()
  // Bright silver-white concentric snailed inner bowl
  const innerR=subR*.665
  const sg=c.createRadialGradient(-.4,-.5,0,0,0,innerR)
  sg.addColorStop(0,'#f8f9fa'); sg.addColorStop(.82,'#e8ebee'); sg.addColorStop(1,'#cfd4da')
  c.fillStyle=sg
  c.beginPath(); c.arc(0,0,innerR,0,tau); c.fill()
  c.strokeStyle='rgba(20,24,30,.12)'; c.lineWidth=.04
  for(let r=.45;r<innerR-.1;r+=.16){c.beginPath(); c.arc(0,0,r,0,tau); c.stroke()}
  // Crisp white ticks & numerals on the black Panda ring
  c.fillStyle='#f4f6f9'
  const rMid=(subR+innerR)*.5
  for(let i=0;i<ticks;i++){
   const isLabeled=(ticks===30)?(i%10===0):(ticks===60?(i%20===0):(i%3===0))
   if(isLabeled)continue
   c.save(); c.rotate(i*tau/ticks)
   const big=i%majorStep===0
   const tW=big?.11:.058
   const tLen=big?.72:.46
   c.fillRect(-tW/2,-subR+.24,tW,tLen)
   c.restore()
  }
  labels.forEach((lbl,idx)=>{
   const a=idx*tau/labels.length-pi/2
   c.save(); c.translate(cos(a)*rMid,sin(a)*rMid)
   inscription(c,lbl,0,.46*lbl.length,.68,12)
   c.restore()
  })
  c.restore()
 }

 // Rolex 5-line Daytona dial typography under 12 o'clock
 c.fillStyle='#111317'
 c.save()
 c.translate(0,-R*.495); c.scale(R*.35/6.96,R*.064/1.04); c.translate(0,4.47)
 wordmark(c); c.restore()
 inscription(c,'OYSTER PERPETUAL',-R*.405,R*.58,R*.036,14)
 inscription(c,'SUPERLATIVE CHRONOMETER',-R*.342,R*.58,R*.030,15)
 inscription(c,'OFFICIALLY CERTIFIED',-R*.286,R*.49,R*.030,15)
 inscription(c,'COSMOGRAPH',-R*.226,R*.34,R*.034,15)

 // Iconic curved crimson-red DAYTONA hugging the top of the 6 o'clock subdial
 c.fillStyle='#c41822'
 const word='DAYTONA'
 const arcR=subR+1.06
 for(let i=0;i<word.length;i++){
  const a=-pi/2+(i-(word.length-1)/2)*.175
  c.save()
  c.translate(cos(a)*arcR,subY6+sin(a)*arcR)
  c.rotate(a+pi/2)
  inscription(c,word[i],0,.52,.76,13)
  c.restore()
 }

 // SWISS [coronet] MADE at 6 o'clock
 c.fillStyle='#14161a'
 coronet(c,0,R*.938,R*.023)
 for(const sign of [-1,1]){
  c.save(); c.rotate(-sign*.12)
  inscription(c,sign<0?'SWISS':'MADE',R*.938,R*.145,R*.028,15)
  c.restore()
 }
})
const daytonaDialMat=sharedStd({map:daytonaDialTex,roughness:.36,metalness:.04,envMapIntensity:.42})

// Black Cerachrom tachymeter bezel texture (126500LN: UNITS PER HOUR + 400..60 + triangles)
const daytonaBezelTex=canvasTex(2048,2048,c=>{
 const half=1024, bOut=19.12, sc=half/bOut
 c.translate(half,half); c.scale(sc,sc)
 c.fillStyle='#0a0b0e'; c.fillRect(-20,-20,40,40)
 c.fillStyle='#eef1f6'

 // UNITS PER HOUR arc cleanly between 60 (12:00) and 400 (1:30 = 0.15 turns)
 const title='UNITS PER HOUR'
 for(let i=0;i<title.length;i++){
  const ch=title[i]
  if(ch===' ')continue
  const ang=(.021+i*.0076)*tau-pi/2
  c.save(); c.translate(cos(ang)*17.24,sin(ang)*17.24); c.rotate(ang+pi/2)
  inscription(c,ch,0,ch==='I'?.17:.50,.72,13)
  c.restore()
 }

 // Official Rolex Daytona tachymeter rates
 const rates=[400,300,240,200,180,160,150,140,130,120,110,100,90,85,80,75,70,65,60]
 for(const rate of rates){
  const sec=3600/rate
  const ang=(sec/60)*tau-pi/2
  const lbl=String(rate)
  const rTxt=17.18
  // Signature Daytona inward-pointing triangle marker at outer rim (except 60 which uses a crisp bar)
  c.save(); c.rotate(ang+pi/2)
  if(rate===60){
   c.fillRect(-.18,-18.62,.36,.72)
  }else{
   c.beginPath()
   c.moveTo(-.36,-18.56); c.lineTo(.36,-18.56); c.lineTo(0,-17.95)
   c.closePath(); c.fill()
  }
  c.restore()

  c.save(); c.translate(cos(ang)*rTxt,sin(ang)*rTxt)
  c.rotate(ang+pi/2)
  const adv=lbl.length===3?.50:.56
  inscription(c,lbl,0,adv*lbl.length,1.02,13)
  c.restore()
 }

 // Intermediate dots between 100..60
 for(const rate of [95,77.5,72.5,67.5,62.5]){
  const ang=(3600/rate/60)*tau-pi/2
  c.beginPath(); c.arc(cos(ang)*18.22,sin(ang)*18.22,.20,0,tau); c.fill()
 }
})
const daytonaBezelMat=sharedStd({map:daytonaBezelTex,roughness:.18,metalness:.26,envMapIntensity:.78})

function appliedCoronet(cr:T.Group,sc:number,mat:T.Material){
 for(let j=-2;j<=2;j++){
  const tipY=(1.02-j*j*.11)*sc
  const tipX=(j*.40)*sc
  const baseL=(j*.145-.082)*sc, baseR=(j*.145+.082)*sc, baseY=-.62*sc
  const ray=new T.Shape()
  ray.moveTo(baseL,baseY); ray.lineTo(tipX,tipY); ray.lineTo(baseR,baseY); ray.closePath()
  put(cr,new T.ExtrudeGeometry(ray,{depth:.24,bevelEnabled:true,bevelThickness:.035,bevelSize:.025,bevelSegments:2}),mat)
  coin(cr,mat,.11*sc,.02,.30,tipX,tipY)
 }
 const baseOval=new T.Shape()
 baseOval.absellipse(0,-.68*sc,.43*sc,.25*sc,0,tau,false,0)
 const innerHole=new T.Path()
 innerHole.absellipse(0,-.72*sc,.26*sc,.10*sc,0,tau,true,0)
 baseOval.holes.push(innerHole)
 put(cr,new T.ExtrudeGeometry(baseOval,{depth:.24,bevelEnabled:true,bevelThickness:.035,bevelSize:.025,bevelSegments:2}),mat)
}

export function daytona(a:number,b:number){
 const root=new T.Group()
 const width=39.6, halfW=width/2, halfL=23.8, thickness=11.9
 const lugW=20.0, claspW=16.0
 const capZ=thickness-2.95 // 8.95 mm

 // 1. Sleek mirror-polished 126500LN Oyster case body & symmetric curved lugs
 put(root,polar([
  [.01,0],[halfW*.68,0],[halfW*.84,1.2],[halfW*.96,2.4],[halfW,5.0],[halfW*.985,capZ],[.01,capZ]
 ]),MAT.steelMirror)

 const tipOut=lugW/2+2.15
 for(const sy of [-1,1])for(const sx of [-1,1]){
  const lug=groupAt(root)
  const xIn=lugW/2
  const edge=(y:number)=>T.MathUtils.lerp(halfW-.1,tipOut,pow(min(1,y/halfL),1.82))
  const top=(y:number)=>{
   const t=min(1,y/halfL)
   return capZ-3.45*pow(t,2.25)-.55*pow(t,14)
  }
  const bot=(y:number)=>{
   const t=min(1,y/halfL)
   return 2.45-1.2*pow(t,2.0)
  }
  // Top mirror-polished lug surface clipped cleanly outside bezel
  put(lug,grid(14,48,(u,v)=>{
   const y=halfL*v
   const rClip=19.25
   const xMin=y<rClip?max(xIn,sqrt(rClip*rClip-y*y)):xIn
   const xOut=max(xMin,edge(y))
   return [sx*T.MathUtils.lerp(xMin,xOut,u),sy*y,top(y)-.18*u*u-.24*pow(u,9)]
  }),MAT.steelMirror)
  // Outer lug flank
  put(lug,grid(10,48,(u,v)=>{
   const y=halfL*v
   return [sx*(edge(y)+.12*sin(pi*u)),sy*y,T.MathUtils.lerp(top(y)-.42,bot(y),u)]
  }),MAT.steelMirror)
  // Solid inner lug wall starting strictly outside the dial opening
  const yWallStart=sqrt(max(0,(R*1.02)**2-xIn*xIn))
  put(lug,grid(4,48,(u,v)=>{
   const y=T.MathUtils.lerp(yWallStart,halfL,v)
   return [sx*xIn,sy*y,T.MathUtils.lerp(bot(y),top(y),u)]
  }),MAT.steelMirror)
  // Underside of lug
  put(lug,grid(8,48,(u,v)=>{
   const y=halfL*v
   return [sx*T.MathUtils.lerp(xIn,edge(y),u),sy*y,bot(y)]
  }),MAT.steelMirror)
  // Lug tip cap
  put(lug,grid(8,6,(u,v)=>[sx*T.MathUtils.lerp(xIn,tipOut,u),sy*halfL,T.MathUtils.lerp(top(halfL)-.18*u*u-.24*pow(u,9),bot(halfL),v)]),MAT.steelMirror)
 }

 // 2. Integrated symmetric crown guards + Triplock crown + screw-down chronograph pushers (±28°)
 for(const sign of [-1,1]){
  const guard=groupAt(root); guard.scale.y=sign
  const shape=new T.Shape()
  shape.moveTo(17.5,2.9); shape.lineTo(20.95,2.9)
  shape.quadraticCurveTo(21.35,2.9,21.35,3.35)
  shape.lineTo(21.35,4.45)
  shape.quadraticCurveTo(21.35,5.0,20.85,5.28)
  shape.bezierCurveTo(19.5,6.1,18.6,7.4,17.2,9.8)
  shape.lineTo(16.2,8.4); shape.closePath()
  put(guard,new T.ExtrudeGeometry(shape,{depth:4.1,bevelSegments:6,bevelSize:.24,bevelThickness:.24,curveSegments:32}),MAT.steelMirror,0,0,3.35)
 }

 // Triplock fluted crown at 3 o'clock
 const crown=groupAt(root,halfW-.3,0,thickness*.47); crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.7,0],[2.7,1.2],[3.05,1.5],[3.05,3.4],[2.68,3.78]],24,.22),MAT.steelMirror)
 put(crown,polar([[2.68,3.74],[2.54,3.84],[2.38,3.88],[0,3.88]]),MAT.flatMirror)
 const stamp=groupAt(crown,0,.22,3.90)
 stamp.scale.z=.42
 appliedCoronet(stamp,1.15,MAT.flatMirror)

 // Screw-down chronograph pushers at ±28° with knurled locking collars (ZYX rotation order!)
 for(const ang of [28*pi/180,-28*pi/180]){
  const pusher=groupAt(root,18.9*cos(ang),18.9*sin(ang),thickness*.47)
  pusher.rotation.order='ZYX'
  pusher.rotation.z=ang; pusher.rotation.y=pi/2
  // Knurled screw-down locking collar
  put(pusher,polar([[.01,0],[1.75,0],[2.05,.25],[2.05,1.55],[1.82,1.80],[1.42,1.80]],24,.10),MAT.steelMirror)
  // Smooth stem + polished cylindrical pusher cap
  put(pusher,polar([[1.42,1.75],[1.42,2.55],[2.28,2.62],[2.32,4.15],[2.08,4.38],[.01,4.42]]),MAT.flatMirror)
 }

 // 3. 126500LN Black Cerachrom bezel with signature thin Oystersteel outer retaining rim
 const zBez=capZ-.08
 // Thin Oystersteel outer ring framing the black ceramic insert
 put(root,polar([
  [19.50,zBez],[19.55,zBez+.65],[19.45,zBez+1.78],[19.16,zBez+2.06],
  [19.04,zBez+2.06],[19.04,zBez+1.82],[15.22,zBez+2.54],[15.16,zBez+2.42],[15.16,zBez+.8]
 ]),MAT.steelMirror)
 // Sloped black Cerachrom tachymeter insert sitting inside the steel outer lip
 const insert=polar([[15.22,zBez+2.55],[19.05,zBez+2.06]])
 const iPos=insert.attributes.position, iUv=insert.attributes.uv
 const rScale=19.12
 for(let i=0;i<iPos.count;i++){
  iUv.setXY(i,iPos.getX(i)/(rScale*2)+.5,iPos.getY(i)/(rScale*2)+.5)
 }
 put(root,insert,daytonaBezelMat)

 // 4. Panda white dial, engraved rehaut, applied white-gold indices, Chromalight lume, hands, flat sapphire
 const dialZ=thickness-2.62 // 9.28 mm
 const p=groupAt(root,0,0,dialZ)
 put(p,new T.CircleGeometry(R*1.03,256),daytonaDialMat).receiveShadow=true
 put(p,polar([[R*.985,.01],[15.20,2.14]]),inner)

 // Applied 126500LN white-gold baton hour indices + 3D Coronet at 12 + Chromalight blue lume
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i===0){
   const cr=groupAt(holder,0,R*.78,.06)
   appliedCoronet(cr,R*.102,MAT.handMetal)
   continue
  }
  const isSub=(i===3||i===6||i===9)
  const len=isSub?R*.105:R*.215
  const rMid=isSub?R*.855:R*.785
  const w=R*.066
  box(holder,MAT.handMetal,0,rMid,.20,w,len,.38,.055)
  box(holder,MAT.lumeBlue,0,rMid,.39,w*.56,len*.80,.055,.018)
 }

 // 3 Panda subdial hands (in Three.js Y-up: 3h/9h sit at +subY, 6h running seconds at -subY6)
 const subHands:[number,number,number,boolean][]=[
  [subX,subY,0,false],      // 3h 30-min recorder (parked at 30)
  [-subX,subY,0,false],     // 9h 12-hour recorder (parked at 12)
  [0,-subY6,.42,true]       // 6h running seconds (animated at 28,800 vph / 8 Hz!)
 ]
 for(const [sx,sy,ang,isSec] of subHands){
  const sh=groupAt(p,sx,sy,.32,ang)
  if(isSec){
   sh.name='seconds-hand'
   sh.userData.baseAngle=ang
  }
  slab(sh,[[-.16,-.65],[.16,-.65],[.07,2.65],[-.07,2.65]],MAT.handMetal,.02,.10,.015)
  coin(p,MAT.handMetal,.36,.08,.36,sx,sy)
 }

 // Polished white-gold Daytona baton hour & minute hands with Chromalight blue lume (~10:10)
 const hour=groupAt(p,0,0,.74,58*pi/180)
 box(hour,MAT.handMetal,0,R*.23,.08,R*.072,R*.58,.15,.03)
 box(hour,MAT.lumeBlue,0,R*.27,.16,R*.038,R*.36,.04,.01)

 const minute=groupAt(p,0,0,1.14,-60*pi/180)
 box(minute,MAT.handMetal,0,R*.38,.08,R*.058,R*.92,.14,.028)
 box(minute,MAT.lumeBlue,0,R*.42,.155,R*.032,R*.60,.04,.01)

 // Central chronograph seconds hand parked at 12 o'clock with slim pointer & counterweight
 const chrono=groupAt(p,0,0,1.54,0)
 box(chrono,MAT.handMetal,0,R*.26,.05,R*.016,R*1.26,.075,.012)
 slab(chrono,[[-.38,R*.74],[0,R*.92],[.38,R*.74],[0,R*.68]],MAT.handMetal,.02,.08,.012)
 coin(chrono,MAT.handMetal,.42,.01,.11,0,-R*.28)
 coin(p,MAT.handMetal,R*.054,.46,1.18)
 coin(p,MAT.handMetal,R*.032,1.64,.07)
 coin(p,MAT.darkVoid,R*.012,1.71,.025)

 // Flat sapphire crystal (no Cyclops)
 put(p,polar([[15.20,2.10],[15.20,2.46],[15.10,2.60],[15.04,2.62],[0,2.62]]),MAT.crystal).renderOrder=1

 // 5. Oyster 3-link bracelet with mirror-polished center links (PCL) & brushed outer links
 buildThreeLinkBracelet(root,a,b,halfL-1.2,2.15,lugW,claspW,MAT.steelBrushedV,MAT.steelMirror,MAT.steelMirror,6.2,2.95,false)

 return root
}
