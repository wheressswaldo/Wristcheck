import * as T from 'three'
import {oyster} from './bracelet-styles.ts'
import {oysterlock} from './clasp.ts'
import {buildLugs,crownGuard} from './case.ts'
import {inscription} from './dial-print.ts'
import {box,coin,groupAt,polar,put,slab,tau} from './geometry.ts'
import {MAT,canvasTex,sharedStd} from './materials.ts'
import {appliedCoronet,coronet,rolexRehaut,wordmark} from './rolex.ts'
import {fitBand} from './wrist.ts'

const {sin,cos,PI:pi,pow,min}=Math

// Shared 40 mm Daytona case and 4131 register layout.
type Finish='panda'|'black'|'iceBlue'
const R=14.46
const subR=4.51, subX=6.88, subY=.87, subY6=6.94
const registers=[[subX,subY,-1.28],[-subX,subY,1.44],[0,-subY6,.42]] as const

const dials=new Map<Finish,T.MeshStandardMaterial>()
function dialMaterial(finish:Finish){
 const cached=dials.get(finish)
 if(cached)return cached
 const black=finish==='black',ice=finish==='iceBlue'
 const ink=black?'#fafafa':'#14161a'
 const texture=canvasTex(2048,2048,c=>{
  const half=1024, sc=half/(R*1.04)
  c.translate(half,half); c.scale(sc,sc)

  function field(radius:number,disc=false){
   if(ice){
    const g=c.createConicGradient(disc?-.32:.12,0,0)
    const stops=disc?['#99c1ce','#d3f2fb','#80acbf','#c3e7f1','#99c1ce']:['#a0c6d3','#d9f4ff','#a1c8d6','#c7e9f5','#a0c6d3']
    stops.forEach((color,i)=>g.addColorStop(i/4,color))
    return g
   }
   const g=c.createRadialGradient(disc?-.6:-2.5,disc?-.7:-3.5,0,0,0,radius)
   const colors=black?['#232428','#101115','#040508']:disc?['#f6f7f8','#eaedf0','#cfd4da']:['#fcfdfd','#f2f4f5','#dfe3e6']
   g.addColorStop(0,colors[0]);g.addColorStop(disc?.82:.72,colors[1]);g.addColorStop(1,colors[2])
   return g
  }
  c.fillStyle=field(R*1.06); c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)

  // Fine 1/5-second outer minute/chronograph track (300 ticks, matching 126500LN macro)
  c.fillStyle=ink
  for(let i=0;i<300;i++){
   if(i>=147&&i<=153)continue // Clean gap for SWISS [coronet] MADE at 6
   c.save(); c.rotate(i*tau/300)
   const maj=i%25===0, sec=i%5===0
   if(maj) c.fillRect(-.075,-R*.968,.15,1.06)
   else if(sec) c.fillRect(-.046,-R*.968,.092,.72)
   else c.fillRect(-.024,-R*.976,.048,.40)
   c.restore()
  }

  // Three thin-ringed subdials with concentric azurage grooves & radial numerals
  // Note: canvas Y is downward, so 3h/9h sit at y = -subY (slightly above center) and 6h at y = +subY6.
  const subs:[number,number,string[],number,number][]=[
   [subX,-subY,['30','10','20'],30,5],      // 3h 30-min recorder
   [-subX,-subY,['12','3','6','9'],12,1],   // 9h 12-hour recorder
   [0,subY6,['60','20','40'],60,5]          // 6h running seconds
  ]
  for(const [sx,sy,labels,ticks,majorStep] of subs){
   c.save(); c.translate(sx,sy)
   const innerR=subR*.774
   if(black){
    const steel=c.createLinearGradient(-subR,-subR,subR,subR)
    const stops=['#a3a6ab','#ffffff','#b2b6be','#ebeff3','#9b9fa5']
    stops.forEach((color,i)=>steel.addColorStop(i/4,color))
    c.fillStyle=steel
   }else c.fillStyle=ice?'#50251c':'#050608'
   c.beginPath(); c.arc(0,0,subR,0,tau); c.fill()
   // Fine concentric metallic snailed grooves (azurage) on the ring
   c.strokeStyle=black?'rgba(46,51,57,.22)':ice?'rgba(255,209,185,.16)':'rgba(205,212,222,.31)'; c.lineWidth=.035
   for(let r=innerR+.065;r<subR-.04;r+=.118){
    c.beginPath(); c.arc(0,0,r,0,tau); c.stroke()
   }
   // thin silver inner & outer border lines framing the ring
   c.strokeStyle='rgba(220,226,234,.35)'; c.lineWidth=.045
   c.beginPath(); c.arc(0,0,subR-.03,0,tau); c.stroke()
   c.beginPath(); c.arc(0,0,innerR+.03,0,tau); c.stroke()

   c.fillStyle=field(innerR,true)
   c.beginPath(); c.arc(0,0,innerR,0,tau); c.fill()

   c.fillStyle=black?'#050608':'#eef1f5'
   const rMid=(subR+innerR)*.5
   for(let i=0;i<ticks;i++){
    const isLabeled=(ticks===30)?(i%10===0):(ticks===60?(i%20===0):(i%3===0))
    if(isLabeled)continue
    c.save(); c.rotate(i*tau/ticks)
    const big=i%majorStep===0
    const tW=big?.082:.046
    const tLen=big?.68:.46
    c.fillRect(-tW/2,-subR+.16,tW,tLen)
    c.restore()
   }
   // Radially oriented numerals matching 126500LN macro (base facing subdial center)
   labels.forEach((lbl,idx)=>{
    const a=idx*tau/labels.length-pi/2
    c.save(); c.translate(cos(a)*rMid,sin(a)*rMid); c.rotate(a+pi/2)
    inscription(c,lbl,0,.46*lbl.length,.64,12)
    c.restore()
   })
   c.restore()
  }

  // Keep the five lines clear of the raised registers.
  c.fillStyle=black?ink:'#101216'
  c.save()
  c.translate(0,-R*.605); c.scale(R*.368/6.96,R*.062/1.04); c.translate(0,4.47)
  wordmark(c); c.restore()
  inscription(c,'OYSTER PERPETUAL',-R*.534,R*.53,R*.033,19)
  inscription(c,'SUPERLATIVE CHRONOMETER',-R*.468,R*.61,R*.032,17)
  inscription(c,'OFFICIALLY CERTIFIED',-R*.406,R*.52,R*.031,17)
  inscription(c,'COSMOGRAPH',-R*.345,R*.40,R*.034,17)

  // Curved crimson-red DAYTONA hugging tightly above the 6 o'clock subdial
  c.fillStyle=black?'#ff3238':'#c41822'
  const word='DAYTONA'
  const arcR=subR+.49
  for(let i=0;i<word.length;i++){
   const a=-pi/2+(i-(word.length-1)/2)*.147
   c.save()
   c.translate(cos(a)*arcR,subY6+sin(a)*arcR)
   c.rotate(a+pi/2)
   inscription(c,word[i],0,.51,.55,18)
   c.restore()
  }

  // SWISS [coronet] MADE at 6 o'clock
  c.fillStyle=ink
  coronet(c,0,R*.918,R*.022)
  for(const sign of [-1,1]){
   c.save(); c.rotate(-sign*.12)
   inscription(c,sign<0?'SWISS':'MADE',R*.918,R*.14,R*.026,15)
   c.restore()
  }
 })
 const material=sharedStd({map:texture,side:T.DoubleSide,roughness:ice?.39:black?.32:.54,metalness:ice?.18:.03,envMapIntensity:black?.14:.29})
 dials.set(finish,material)
 return material
}

// Platinum-filled tachymeter engravings, taken from macros of the 126500LN.
function paintTachymeter(c:CanvasRenderingContext2D,ground:string,ink:string){
 const half=1024, bOut=19.12, sc=half/bOut
 c.translate(half,half); c.scale(sc,sc)
 c.fillStyle=ground; c.fillRect(-20,-20,40,40)
 c.fillStyle=c.strokeStyle=ink
 const drawBoldArc=(txt:string,rTxt:number,startTurn:number,stepTurn:number)=>{
  for(let i=0;i<txt.length;i++){
   const ch=txt[i]
   if(ch===' ')continue
   const ang=(startTurn+i*stepTurn)*tau-pi/2
   c.save(); c.translate(cos(ang)*rTxt,sin(ang)*rTxt); c.rotate(ang+pi/2)
   inscription(c,ch,0,ch==='I'?.14:.54,.83,20)
   c.restore()
  }
 }
 // 2-line stacked UNITS PER / HOUR cleanly between 60 (12:00) and 400 (1:30 = 0.15 turns)
 drawBoldArc('UNITS PER',18.18,.043,.0084)
 drawBoldArc('HOUR',16.99,.061,.0098)

 // The track ends at the outer corners of the 100 and 60 triangles.
 const rates=[400,300,240,200,180,160,140,130,120,110,100,90,85,80,75,70,65,60]
 const angle=(rate:number)=>60/rate*tau
 const base=15.59,stroke=.14,halfSpan=Math.asin(.48/base)
 c.lineWidth=stroke
 c.beginPath()
 c.arc(0,0,base+stroke/2,angle(100)-pi/2-halfSpan,angle(60)-pi/2+halfSpan)
 c.stroke()
 for(let rate=61;rate<100;rate++){
  if(rates.includes(rate))continue
  c.save(); c.rotate(angle(rate))
  c.fillRect(-.075,-16.36,.15,16.36-base)
  c.restore()
 }

 for(const rate of rates){
  const lbl=String(rate)
  // Share the track's inner radius across the full width of each marker.
  c.save(); c.rotate(angle(rate))
  c.beginPath()
  c.arc(0,0,base,-pi/2-halfSpan,-pi/2+halfSpan)
  c.lineTo(0,-16.64)
  c.closePath(); c.fill()

  // Large bold wide Daytona numeral on the outer track
  inscription(c,lbl,-17.96,lbl.length===3?2.97:2.26,.87,17)
  c.restore()
 }

 // Bold rectangular bars at 190, 170, 150 (matching 126500LN photos)
 for(const rate of [190,170,150]){
  const ang=(3600/rate/60)*tau-pi/2
  c.save(); c.rotate(ang+pi/2)
  c.fillRect(-.13,-18.28,.26,.96)
  c.restore()
 }
}

// Gloss ceramic with recessed satin metal. The masks carry roughness in green
// and metalness in blue, as the standard material expects.
function engravedCeramic(color:string){
 const surface=canvasTex(2048,2048,c=>paintTachymeter(c,'#002400','#0068e0'))
 const depth=canvasTex(2048,2048,c=>paintTachymeter(c,'#fff','#000'))
 surface.colorSpace=depth.colorSpace=T.NoColorSpace
 return sharedStd({
  map:canvasTex(2048,2048,c=>paintTachymeter(c,color,'#d6d9dd')),
  roughnessMap:surface,metalnessMap:surface,bumpMap:depth,
  roughness:1,metalness:1,bumpScale:.5,side:T.DoubleSide
 })
}
const inserts=new Map<Finish,T.Material>()
function insertMaterial(finish:Finish){
 let material=inserts.get(finish)
 if(!material)inserts.set(finish,material=engravedCeramic(finish==='iceBlue'?'#4c2a18':'#050506'))
 return material
}

// Keep the narrow white-gold hands legible against the black lacquer in shadow.
const satinSilver=sharedStd({color:0xe9edf1,metalness:.66,roughness:.22,envMapIntensity:.8,side:T.DoubleSide})
export function daytona(a:number,b:number,finish:Finish){
 const handFinish=finish==='black'?satinSilver:MAT.steelHand
 const daytonaDialMat=dialMaterial(finish)
 const root=new T.Group()
 const width=39.6, halfW=width/2, halfL=23.8, thickness=11.9
 const lugW=20.0
 const capZ=thickness-2.95 // 8.95 mm

 // mirror-polished 126500LN Oyster case body & slender curved symmetric lugs
 put(root,polar([
  [.01,0],[halfW*.68,0],[halfW*.84,1.2],[halfW*.96,2.4],[halfW,5.0],[halfW*.985,capZ],[.01,capZ]
 ]),MAT.steel)

 const lugTop=(y:number)=>{
  const t=min(1,y/halfL)
  return capZ-3.55*pow(t,2.15)-.52*pow(t,14)
 }
 buildLugs(root,{
  inner:lugW/2,length:halfL,clip:19.2,
  // The inward taper keeps the lugs close to the bezel.
  edge:y=>T.MathUtils.lerp(halfW-.25,lugW/2+2.25,pow(min(1,y/halfL),1.64)),
  top:lugTop,bottom:y=>2.45-1.2*(y/halfL)**2,
  guard:crownGuard(3.12,1.5,4.3,9.2),
  bevel:.2,fall:.24,face:MAT.steel,flank:MAT.steel
 })

 // Triplock fluted crown at 3 o'clock
 const crown=groupAt(root,halfW-.35,0,thickness*.47); crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.65,0],[2.65,1.15],[2.98,1.45],[2.98,3.25],[2.62,3.62]],24,.21),MAT.steel)
 put(crown,polar([[2.62,3.58],[2.48,3.68],[2.32,3.72],[0,3.72]]),MAT.steel)
 const stamp=groupAt(crown,0,.22,3.74)
 stamp.scale.z=.42
 appliedCoronet(stamp,1.12,MAT.steel)

 // Screw-down chronograph pushers at ±28° with knurled locking collars (ZYX rotation order)
 for(const ang of [28*pi/180,-28*pi/180]){
  const pusher=groupAt(root,18.75*cos(ang),18.75*sin(ang),thickness*.47)
  pusher.rotation.order='ZYX'
  pusher.rotation.z=ang; pusher.rotation.y=pi/2
  // Knurled screw-down locking collar
  put(pusher,polar([[.01,0],[2.02,0],[2.37,.26],[2.37,2.07],[2.18,2.29],[1.52,2.29]],28,.16),MAT.steel)
  // Smooth stem + polished cylindrical pusher cap
  put(pusher,polar([[1.64,2.19],[1.64,2.55],[2.05,2.63],[2.13,2.78],[2.13,3.96],[2.05,4.09],[1.93,4.16],[0,4.16]]),MAT.steel)
 }

 // 126500LN High-Gloss Black Cerachrom bezel with thin Oystersteel outer retaining rim & depressed engravings
 const zBez=capZ-.08
 // Thin Oystersteel outer ring framing the glossy black Cerachrom insert
 put(root,polar([
  [19.50,zBez],[19.55,zBez+.65],[19.45,zBez+1.78],[19.16,zBez+2.08],
  [19.04,zBez+2.08],[19.04,zBez+1.82],[15.26,zBez+2.54],[15.20,zBez+2.42],[15.20,zBez+.8]
 ]),MAT.steel)
 // Sloped high-gloss black Cerachrom ceramic insert with bump-depressed platinum tachymeter scale
 const insert=polar([[15.26,zBez+2.56],[19.05,zBez+2.07]])
 const iPos=insert.attributes.position, iUv=insert.attributes.uv
 const rScale=19.12
 for(let i=0;i<iPos.count;i++){
  iUv.setXY(i,iPos.getX(i)/(rScale*2)+.5,iPos.getY(i)/(rScale*2)+.5)
 }
 put(root,insert,insertMaterial(finish))

 // Dial, engraved rehaut, pointed obelisk white-gold indices, Chromalight lume, hands, flat sapphire
 const dialZ=thickness-2.62 // 9.28 mm
 const p=groupAt(root,0,0,dialZ)
 // Project one print over the lacquer, recessed chapter rings and bowls.
 const plate=new T.Shape()
 plate.absarc(0,0,R,0,tau,false)
 function printed(g:T.BufferGeometry,x=0,y=0){
  const {position,uv}=g.attributes
  for(let i=0;i<position.count;i++){
   uv.setXY(i,.5+(position.getX(i)+x)/(R*2.08),.5+(position.getY(i)+y)/(R*2.08))
  }
  put(p,g,daytonaDialMat,x,y).receiveShadow=true
 }
 for(const [x,y] of registers){
  const hole=new T.Path()
  hole.absarc(x,y,subR,0,tau,true)
  plate.holes.push(hole)
  printed(polar([[0,-.18],[subR*.75,-.18],[subR*.78,-.07],[subR-.08,-.07],[subR,0]]),x,y)
 }
 printed(new T.ShapeGeometry(plate,128))
 put(p,polar([[R*.985,.01],[15.24,2.14]]),rolexRehaut())

 // Applied 126500LN white-gold hour indices:
 // - 3D sculpted Rolex Coronet at 12
 // - Short markers at 3, 6 and 9 outside the subdials
 // - PENTAGONAL OBELISK batons (flat outer end, POINTED inner chevron tip) at 1,2,4,5,7,8,10,11
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i===0){
   const cr=groupAt(holder,0,R*.80,.06)
   appliedCoronet(cr,R*.108,handFinish)
   continue
  }
  if(i===3||i===6||i===9){
   // Short white-gold marker at 3, 6, 9
   const s=R*.057, rMid=R*.852
   box(holder,handFinish,0,rMid,.20,s,s*1.78,.38,.055)
   box(holder,MAT.lumeBlue,0,rMid,.39,s*.58,s*1.39,.055,.018)
   continue
  }
  // Pentagonal obelisk index (outer edge at rOut, straight sides, pointed tip at rTip)
  const rOut=R*.898, len=R*.191, hw=R*.031
  const rShoulder=rOut-len*.79, rTip=rOut-len
  slab(holder,[
   [-hw,rOut],[hw,rOut],[hw,rShoulder],[0,rTip],[-hw,rShoulder]
  ],handFinish,.04,.34,.055)
  // Matching pointed Chromalight blue lume inlay inside the white-gold bezel frame
  const lw=hw*.60, lo=rOut-.18, ls=rShoulder+.10, lt=rTip+.26
  slab(holder,[
   [-lw,lo],[lw,lo],[lw,ls],[0,lt],[-lw,ls]
  ],MAT.lumeBlue,.39,.05,.015)
 }

 // The six o'clock register alone drives running seconds.
 for(const [sx,sy,ang] of registers){
  const sh=groupAt(p,sx,sy,.32,ang)
  if(sx===0){
   sh.name='seconds-hand'
   sh.userData.baseAngle=ang
  }
  slab(sh,[[-.12,-.2],[.12,-.2],[.06,3.38],[0,3.62],[-.06,3.38]],handFinish,.02,.10,.015)
  coin(p,MAT.steel,.37,-.18,.65,sx,sy)
  coin(p,MAT.darkVoid,.106,.47,.04,sx,sy)
 }

 // Polished white-gold Daytona baton hour & minute hands with rectangular counterweight tails & Chromalight lume (~10:10)
 const hour=groupAt(p,0,0,.74,56*pi/180)
 const minute=groupAt(p,0,0,1.14,-51*pi/180)
 for(const hand of [hour,minute]){
  const length=hand===hour?8.65:13.2, half=hand===hour?.47:.39
  const split=hand===hour?3.95:6.55
  slab(hand,[[-half,-2.53],[half,-2.53],[half,length-.24],[0,length],[-half,length-.24]],handFinish,0,.14,.043)
  box(hand,MAT.steel,0,(split-2.53)/2,.16,half*.62,split+2.45,.05,.012)
  box(hand,MAT.lumeBlue,0,(length+split-.24)/2,.164,half*1.08,length-split-.32,.042,.01)
 }

 // Park the chronograph clear of the dial signatures.
 const chrono=groupAt(p,0,0,1.54,2.18)
 box(chrono,handFinish,0,R*.28,.05,R*.009,R*1.24,.075,.012)
 slab(chrono,[[-.17,R*.76],[0,R*.93],[.17,R*.76],[0,R*.71]],handFinish,.02,.08,.012)
 slab(chrono,[[-.22,-R*.18],[-.25,-R*.30],[0,-R*.38],[.25,-R*.30],[.22,-R*.18]],handFinish,.02,.09,.015)
 coin(p,handFinish,R*.054,.46,1.18)
 coin(p,handFinish,R*.032,1.64,.07)
 coin(p,MAT.darkVoid,R*.012,1.71,.025)

 // Flat sapphire crystal (no Cyclops)
 put(p,polar([[15.24,2.10],[15.24,2.46],[15.14,2.60],[15.08,2.62],[0,2.62]]),MAT.crystal).renderOrder=1

 // Oyster 3-link bracelet with mirror-polished center links (PCL) & brushed outer links
 fitBand(root,a,b,(band,a,b)=>oyster(band,a,b,{top:lugTop,startY:halfL-1.1,startZ:2.3,width:lugW,claspWidth:16},oysterlock(true),true))

 return root
}
