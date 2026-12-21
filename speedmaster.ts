import * as T from 'three'
import {MAT,tau,canvasTex,grid,polar,put,groupAt,box,coin,slab,wristCurve,sharedStd} from './watch-kit.ts'

const {sin,cos,PI:pi,min,abs,atan2}=Math

const whiteLacquer=sharedStd({color:0xf4f6f8,roughness:.38,metalness:.05,envMapIntensity:.45})

const speedyDialTex=canvasTex(2048,2048,c=>{
 const R=16.4, half=1024, sc=half/(R*1.04)
 c.translate(half,half); c.scale(sc,sc)
 // Deep matte black stepped Moonwatch dial
 const bg=c.createRadialGradient(-4,-5,0,0,0,R*1.05)
 bg.addColorStop(0,'#17181c'); bg.addColorStop(1,'#090a0d')
 c.fillStyle=bg; c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)

 // Stepped outer track crease (classic 3861 stepped dial)
 c.strokeStyle='rgba(255,255,255,.10)'; c.lineWidth=.14
 c.beginPath(); c.arc(0,0,R*.82,0,tau); c.stroke()
 c.strokeStyle='rgba(0,0,0,.75)'; c.lineWidth=.22
 c.beginPath(); c.arc(0,0,R*.835,0,tau); c.stroke()

 // 1/3-second fine minute/chrono track (180 divisions around outer edge)
 c.fillStyle='#e9edf2'
 for(let i=0;i<180;i++){
  c.save(); c.rotate(i*tau/180)
  const major=i%15===0, sec=i%3===0
  if(major) c.fillRect(-.09,-R*.965,.18,1.05)
  else if(sec) c.fillRect(-.05,-R*.965,.10,.68)
  else c.fillRect(-.028,-R*.965,.056,.38)
  c.restore()
 }

 // Iconic painted luminous hour batons + twin dots flanking 12 o'clock
 for(let i=0;i<12;i++){
  c.save(); c.rotate(i*pi/6)
  const isSub=(i===3||i===6||i===9)
  const len=isSub?1.15:2.25
  const yStart=isSub?-R*.86:-R*.87
  c.fillStyle='#e5ebd9'
  c.fillRect(-.24,yStart,.48,len)
  if(i===0){
   // Signature Speedmaster twin dots at 12 o'clock
   c.beginPath(); c.arc(-.75,-R*.855,.26,0,tau); c.fill()
   c.beginPath(); c.arc(.75,-R*.855,.26,0,tau); c.fill()
  }
  c.restore()
 }

 // 3 recessed snailed subdials (9h running seconds, 3h 30-min, 6h 12-hour)
 const subR=3.55, subDist=7.25
 const subs:[number,number,string[],number][]=[
  [-subDist,0,['60','20','40'],12],
  [subDist,0,['30','10','20'],30],
  [0,subDist,['12','3','6','9'],12]
 ]
 for(const [sx,sy,labels,ticks] of subs){
  c.save(); c.translate(sx,sy)
  // Recessed dark bowl + subtle concentric snailed rings
  const sg=c.createRadialGradient(-.4,-.5,0,0,0,subR)
  sg.addColorStop(0,'#0d0e11'); sg.addColorStop(.82,'#14161b'); sg.addColorStop(1,'#050608')
  c.fillStyle=sg; c.beginPath(); c.arc(0,0,subR,0,tau); c.fill()
  c.strokeStyle='rgba(255,255,255,.07)'; c.lineWidth=.08
  for(let r=.8;r<subR-.2;r+=.42){c.beginPath(); c.arc(0,0,r,0,tau); c.stroke()}
  // Subdial ticks
  c.fillStyle='#e6eaef'
  for(let i=0;i<ticks;i++){
   c.save(); c.rotate(i*tau/ticks)
   const big=i%(ticks/labels.length)===0
   c.fillRect(big?-.06:-.035,-subR+.12,big?.12:.07,big?.65:.40)
   c.restore()
  }
  // Subdial numerals
  c.fillStyle='#edf1f5'; c.font='600 100px Arial,sans-serif'; c.textAlign='center'; c.textBaseline='middle'
  labels.forEach((lbl,idx)=>{
   const a=idx*tau/labels.length-pi/2
   c.save(); c.translate(cos(a)*(subR-1.22),sin(a)*(subR-1.22))
   c.scale(.0072,.0072); c.fillText(lbl,0,0); c.restore()
  })
  c.restore()
 }

 // Crisp OMEGA Speedmaster PROFESSIONAL text below 12 o'clock
 c.fillStyle='#f2f5f9'; c.textAlign='center'; c.textBaseline='middle'
 function txt(str:string,y:number,w:number,h:number,font:string){
  c.save(); c.font=font; c.translate(0,y)
  c.scale(w/c.measureText(str).width,h/72); c.fillText(str,0,0); c.restore()
 }
 txt('Ω',-7.35,1.25,1.15,'700 100px "Times New Roman",Georgia,serif')
 txt('O M E G A',-5.95,5.1,.96,'700 100px Arial,sans-serif')
 txt('Speedmaster',-4.65,6.4,.96,'italic 600 100px "Times New Roman",Georgia,serif')
 txt('P R O F E S S I O N A L',-3.55,5.6,.46,'500 100px Arial,sans-serif')
 txt('SWISS   MADE',14.55,3.2,.40,'600 100px Arial,sans-serif')
})
const speedyDialMat=sharedStd({map:speedyDialTex,roughness:.72,metalness:.08,envMapIntensity:.28})

// Black aluminum tachymeter bezel texture (TACHYMÈTRE + Dot Over 90)
const tachyTex=canvasTex(2048,2048,c=>{
 const half=1024, bOut=19.85, sc=half/bOut
 c.translate(half,half); c.scale(sc,sc)
 c.fillStyle='#0d0e11'; c.fillRect(-20,-20,40,40)
 c.fillStyle='#eaedf2'; c.textAlign='center'; c.textBaseline='middle'
 // Outer ring border
 c.strokeStyle='rgba(255,255,255,.15)'; c.lineWidth=.08
 c.beginPath(); c.arc(0,0,19.4,0,tau); c.stroke()

 const marks:[number,string][]=[
  [7.2,'500'],[9.0,'400'],[10.3,'350'],[12.0,'300'],[13.1,'275'],[14.4,'250'],
  [16.0,'225'],[18.0,'200'],[19.0,'190'],[20.0,'180'],[21.2,'170'],[22.5,'160'],
  [24.0,'150'],[25.7,'140'],[27.7,'130'],[30.0,'120'],[32.7,'110'],[36.0,'100'],
  [40.0,'90'],[42.4,'85'],[45.0,'80'],[48.0,'75'],[51.4,'70'],[55.4,'65'],[60.0,'60']
 ]
 for(const [sec,lbl] of marks){
  const ang=(sec/60)*tau-pi/2
  const rDot=18.25, rTxt=17.45
  c.beginPath(); c.arc(cos(ang)*rDot,sin(ang)*rDot,.18,0,tau); c.fill()
  c.save(); c.translate(cos(ang)*rTxt,sin(ang)*rTxt); c.rotate(ang+pi/2)
  c.font='700 100px Arial,sans-serif'; c.scale(.0076,.0076); c.fillText(lbl,0,0); c.restore()
 }
 // TACHYMÈTRE around 1 o'clock
 const word='TACHYMÈTRE'
 for(let i=0;i<word.length;i++){
  const ang=(.018+i*.011)*tau-pi/2
  c.save(); c.translate(cos(ang)*17.85,sin(ang)*17.85); c.rotate(ang+pi/2)
  c.font='700 100px Arial,sans-serif'; c.scale(.0065,.0065); c.fillText(word[i],0,0); c.restore()
 }
})
const tachyMat=sharedStd({map:tachyTex,roughness:.36,metalness:.22,envMapIntensity:.55})

// Modern 3861 5-row tapered Moonwatch bracelet
function buildSpeedyBracelet(root:T.Group,a:number,b:number){
 for(const sign of [-1,1]){
  const p=groupAt(root); p.rotation.z=sign<0?pi:0
  const curve=wristCurve(a,b,22.8,2.1,1.7)
  const len=curve.getLength()
  const at=(s:number)=>curve.getPointAt(T.MathUtils.clamp(s/len,0,1))
  // Full-depth 5-row Moonwatch solid end-link starting deep under the bezel (zero skin gaps!)
  const ow0=20.4*.28, tw0=20.4*.07, cw0=20.4*.29
  for(const row of [-2,-1,0,1,2]){
   const isThin=abs(row)===1
   const w=abs(row)===2?ow0:(isThin?tw0:cw0)
   const xPos=row===0?0:(Math.sign(row)*(isThin?(cw0*.5+tw0*.5+.02):(cw0*.5+tw0+ow0*.5+.04)))
   const elG=grid(6,24,(u,v)=>{
    const y=T.MathUtils.lerp(16.2,row===0?25.2:23.4,v)
    const zTop=T.MathUtils.lerp(7.6,3.5,Math.pow(v,1.4))+(row===0?.15:0)
    return [xPos+(u-.5)*w,y,zTop]
   })
   put(p,elG,isThin?MAT.steelMirror:MAT.steelBrushedV)
   box(p,isThin?MAT.steelMirror:MAT.steelBrushedV,xPos,row===0?20.8:20.0,3.8,w,row===0?8.4:6.8,3.4,.22)
  }
  const pitch=4.65
  const n=Math.max(8,Math.round(len/pitch)), step=len/n
  for(const row of [-2,-1,0,1,2]){
   const isThin=abs(row)===1
   const stagger=row===0?.45:0
   for(let i=0;i<n;i++){
    const s=i*step+stagger*step
    if(s>=len-.1)break
    const from=at(s), to=at(s+step)
    const mid=from.clone().lerp(to,.5)
    const h=from.distanceTo(to)
    const taper=min(1,s/42)
    const totalW=T.MathUtils.lerp(20.0,15.0,taper)
    const outerW=totalW*.28, thinW=totalW*.07, centerW=totalW*.29
    const w=abs(row)===2?outerW:(isThin?thinW:centerW)
    const xPos=row===0?0:(Math.sign(row)*(isThin?(centerW*.5+thinW*.5+.04):(centerW*.5+thinW+outerW*.5+.08)))
    const o=groupAt(p,xPos,mid.y,mid.z+(row===0?.08:0))
    o.rotation.x=atan2(to.z-from.z,to.y-from.y)
    box(o,isThin?MAT.steelMirror:MAT.steelBrushedV,0,0,0,w,h-.04,2.85,.24)
   }
  }
 }
}

export function speedmaster(a:number,b:number){
 const root=new T.Group()
 const R=16.4, thickness=13.2

 // 1. Asymmetric Moonwatch case body + twisted lyre lugs (capped below dialZ = 9.45)
 put(root,polar([
  [.01,0],[13.5,0],[16.8,1.5],[19.5,2.8],[20.3,5.2],[20.1,9.0],[19.8,9.15],[.01,9.15]
 ]),MAT.steelBrushedV)

 // Slim twisted lyre lugs (calibrated to real 42mm Moonwatch: lug tip at lugW/2 + 2.35mm)
 const tipOut=10.0+2.35
 for(const sy of [-1,1])for(const sx of [-1,1]){
  const lug=groupAt(root)
  const xIn=10.0, halfL=23.75
  const edge=(y:number)=>T.MathUtils.lerp(20.1,tipOut,Math.pow(min(1,y/halfL),1.5))
  // Downward-hooking twisted lyre lug profile sweeping smoothly from 9.1mm down to 4.0mm at the lug tip
  const top=(y:number)=>{
   const t=min(1,y/halfL)
   return 9.1-4.5*Math.pow(t,2.05)-.55*Math.pow(t,14)
  }
  const bot=(y:number)=>{
   const t=min(1,y/halfL)
   return 2.9-1.5*Math.pow(t,2.0)
  }
  put(lug,grid(14,48,(u,v)=>{
   const y=halfL*v
   const rClip=19.6
   const xMin=y<rClip?Math.max(xIn,Math.sqrt(rClip*rClip-y*y)):xIn
   const xOut=Math.max(xMin,edge(y))
   return [sx*T.MathUtils.lerp(xMin,xOut,u),sy*y,top(y)-.22*u*u]
  }),MAT.steelMirror)
  put(lug,grid(10,48,(u,v)=>{
   const y=halfL*v
   return [sx*(edge(y)+.14*sin(pi*u)),sy*y,T.MathUtils.lerp(top(y)-.22,bot(y),u)]
  }),MAT.steelBrushedV)
  // Solid inner lug wall at x = ±10.0mm (zero see-through gaps!)
  put(lug,grid(4,48,(u,v)=>{const y=halfL*v; return [sx*xIn,sy*y,T.MathUtils.lerp(bot(y),top(y),u)]}),MAT.steelMirror)
  put(lug,grid(8,6,(u,v)=>[sx*T.MathUtils.lerp(xIn,tipOut,u),sy*halfL,T.MathUtils.lerp(top(halfL)-.22,bot(halfL),v)]),MAT.steelMirror)
 }

 // Asymmetric right-side crown/pusher guard bulge (signature 42mm Moonwatch case)
 box(root,MAT.steelBrushedV,19.4,0,5.8,3.6,17.2,4.8,.85)

 // Fluted crown at 3 o'clock + 2 cylindrical pump chronograph pushers at 2 & 4 o'clock
 const crown=groupAt(root,20.2,0,5.7); crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.7,0],[3.0,.5],[3.0,2.5],[2.5,2.9],[.01,3.0]],24,.24),MAT.steelMirror)
 for(const ang of [30*pi/180,-30*pi/180]){
  const pusher=groupAt(root,20.1*cos(ang),20.1*sin(ang),5.8)
  pusher.rotation.z=ang; pusher.rotation.y=pi/2
  put(pusher,polar([[.01,0],[1.5,0],[1.5,1.4],[2.25,1.5],[2.25,2.8],[2.05,3.05],[.01,3.1]]),MAT.steelMirror)
 }

 // 2. Black aluminum tachymeter bezel (39.7 mm OD)
 put(root,polar([[19.85,9.4],[19.9,10.35],[19.55,10.85],[16.75,11.15],[16.65,10.75]]),MAT.steelMirror)
 const bezelRing=new T.RingGeometry(16.75,19.65,192)
 // Map RingGeometry UVs to [0,1] across [-19.85, 19.85]
 const bPos=bezelRing.attributes.position, bUv=bezelRing.attributes.uv
 for(let i=0;i<bPos.count;i++){
  bUv.setXY(i,bPos.getX(i)/(19.85*2)+.5,bPos.getY(i)/(19.85*2)+.5)
 }
 put(root,bezelRing,tachyMat,0,0,11.18)

 // 3. Stepped matte black dial, 3 subdial hands, baton hands, spear chrono seconds, domed crystal
 const dialZ=9.45
 const p=groupAt(root,0,0,dialZ)
 put(p,new T.CircleGeometry(R*1.03,256),speedyDialMat).receiveShadow=true
 put(p,polar([[R*.985,.01],[R*1.02,1.65]]),MAT.darkPvd)

 // Small white hands in the 3 subdials
 for(const [sx,sy,ang] of [[-7.25,0,.4],[7.25,0,0],[0,-7.25,0]] as const){
  const sh=groupAt(p,sx,sy,.24,ang)
  box(sh,whiteLacquer,0,1.25,.05,.24,2.8,.08,.02)
  coin(p,whiteLacquer,.42,.22,.16,sx,sy)
 }

 // White-lacquered baton hour & minute hands (~10:10)
 const hour=groupAt(p,0,0,.68,58*pi/180)
 box(hour,whiteLacquer,0,4.2,.08,1.15,9.6,.14,.03)
 box(hour,MAT.lume,0,4.5,.155,.58,6.8,.04,.01)

 const minute=groupAt(p,0,0,1.12,-58*pi/180)
 box(minute,whiteLacquer,0,6.6,.08,.92,14.6,.13,.025)
 box(minute,MAT.lume,0,7.0,.15,.46,10.6,.04,.01)

 // Iconic spear-tipped central chronograph seconds hand parked at 12 o'clock
 const chrono=groupAt(p,0,0,1.58,0)
 box(chrono,whiteLacquer,0,5.2,.05,.24,19.4,.08,.015)
 slab(chrono,[[-.72,11.2],[0,13.9],[.72,11.2]],whiteLacquer,.02,.09,.015)
 coin(p,whiteLacquer,.92,.44,1.26)

 // Domed Hesalite/sapphire box crystal rising to 13.2 mm total thickness
 const dome=grid(128,24,(u,v)=>{
  const t=u*tau, r=R*1.02*v
  const z=(thickness-dialZ)-1.45*Math.pow(v,2.8)
  return [sin(t)*r,cos(t)*r,z]
 })
 put(p,dome,MAT.crystal).renderOrder=1

 // 4. Tapered 3861 5-row Moonwatch bracelet
 buildSpeedyBracelet(root,a,b)

 return root
}
