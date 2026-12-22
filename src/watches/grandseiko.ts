import {inscription} from './dial-print.ts'
import * as T from 'three'
import {MAT,tau,canvasTex,grid,polar,put,groupAt,box,coin,slab,wristCurve,sharedStd} from './watch-kit.ts'

const {sin,cos,PI:pi,pow,abs,min,atan2}=Math

export interface GrandSeikoSpec {
 variant: 'snowflake'|'shunbun'
 width: number
 lugToLug: number
 thickness: number
 dialRadius: number
 lugW: number
 claspW: number
 bezelLess: boolean // 62GS Shunbun has bezel-less box-sapphire architecture
}

// Official Grand Seiko Heritage Snowflake (SBGA211, 41mm) & Shunbun (SBGA413, 40mm 62GS)
export const GS_SPECS:Record<'snowflake'|'shunbun',GrandSeikoSpec>={
 snowflake:{variant:'snowflake',width:41.0,lugToLug:49.0,thickness:12.5,dialRadius:16.8,lugW:20.0,claspW:18.0,bezelLess:false},
 shunbun:{variant:'shunbun',width:40.0,lugToLug:47.0,thickness:12.8,dialRadius:17.2,lugW:21.0,claspW:18.0,bezelLess:true}
}

// Deterministic 2D value noise + fBm for organic Snowflake snow-drift & Shunbun sakura-hammered dial textures
function hash2(x:number,y:number){
 const n=sin(x*127.1+y*311.7)*43758.5453
 return n-Math.floor(n)
}
function noise2(x:number,y:number){
 const ix=Math.floor(x), iy=Math.floor(y), fx=x-ix, fy=y-iy
 const ux=fx*fx*(3-2*fx), uy=fy*fy*(3-2*fy)
 const a=hash2(ix,iy), b=hash2(ix+1,iy), c=hash2(ix,iy+1), d=hash2(ix+1,iy+1)
 return a+(b-a)*ux+(c-a)*uy+(a-b-c+d)*ux*uy
}
function fbm(x:number,y:number){
 let v=0, amp=.5
 for(let i=0;i<5;i++){v+=amp*noise2(x,y); x*=2.05; y*=2.05; amp*=.5}
 return v
}

const gsDialCache=new Map<string,T.Material>()
// Broad-nib cuts, pointed joins and diamond terminals on the GS signatures.
function drawSignature(c:CanvasRenderingContext2D,text:string,y:number,w:number,h:number){
 const paths:Record<string,string>={
  G:'M83 7L69 22L42 9L31 18V79L46 88L54 84V45L42 46L53 33H87L76 44V86L42 100L9 85V30L44 0ZM27 26L18 34V71L27 77Z',
  S:'M78 2L62 20L37 11L25 22V33L75 54V78L43 100L8 91L0 97L14 78L48 90L57 80V68L7 47V24L37 0L67 9Z',
  r:'M1 42L16 30L27 40L39 29L54 39L42 53L28 45V85L36 91L22 100L7 91V48Z',
  a:'M3 49L30 29L58 40V85L65 90L52 100L40 92L25 100L3 90ZM23 43V83L37 90V49Z',
  n:'M0 42L14 30L26 39L43 29L61 41V85L69 90L55 100L41 90V48L27 42V86L33 90L20 100L7 91V49Z',
  d:'M12 5L28 0L63 37V85L67 89L39 100L5 89V50L34 31L45 36ZM25 41V83L43 92V50Z',
  e:'M5 47L35 29L61 51L26 72V83L44 90L57 80L60 84L40 100L5 89ZM26 41V65L43 55Z',
  i:'M7 12L20 1L34 12L20 24ZM0 43L17 30L29 40V83L37 89L21 100L8 91V50Z',
  k:'M6 9L28 0V64L49 29L67 40L40 60L61 86L68 85L56 100L44 94L28 69V86L34 90L19 100L6 91Z',
  o:'M5 46L34 29L62 40V85L34 100L5 89ZM26 40V82L42 91V49Z'
 }
 const advance=(ch:string)=>ch==='G'?88:ch==='S'?79:ch==='i'||ch===' '?38:ch==='r'?55:68
 const span=[...text].reduce((sum,ch)=>sum+advance(ch),0)
 c.save(); c.translate(-w/2,y-h/2); c.scale(w/span,h/100)
 for(const ch of text){
  if(ch!==' ')c.fill(new Path2D(paths[ch]),'evenodd')
  c.translate(advance(ch),0)
 }
 c.restore()
}

const crownSignature=sharedStd({
 map:canvasTex(256,256,c=>{
  c.translate(128,128)
  c.fillStyle='#36363a'
  drawSignature(c,'GS',0,206,120)
 }),
 transparent:true,roughness:.42,metalness:.25
})

function getGsDial(spec:GrandSeikoSpec){
 if(gsDialCache.has(spec.variant))return gsDialCache.get(spec.variant)!
 const isShunbun=spec.variant==='shunbun'
 const R=spec.dialRadius, S=1024, half=S/2, sc=half/(R*1.04)

 const colorCanvas=document.createElement('canvas')
 colorCanvas.width=S; colorCanvas.height=S
 const cc=colorCanvas.getContext('2d')!
 const bumpCanvas=document.createElement('canvas')
 bumpCanvas.width=S; bumpCanvas.height=S
 const bc=bumpCanvas.getContext('2d')!

 const cImg=cc.createImageData(S,S), bImg=bc.createImageData(S,S)
 for(let py=0;py<S;py++){
  for(let px=0;px<S;px++){
   const nx=(px-half)/115, ny=(py-half)/115
   let h:number
   if(isShunbun){
    // Shunbun: rich dappled hammered sakura-petal relief (matching shunbun.webp)
    const w1=fbm(nx*2.0+4.1,ny*2.0-1.7)
    const w2=fbm(nx*4.6+w1*2.8,ny*4.6-w1*2.2)
    h=T.MathUtils.clamp((.34*w1+.66*w2-.15)*1.38,0,1)
   }else{
    // Snowflake: wind-swept fine horizontal/diagonal snow-drift ridges (matching snowflake.jpg)
    const w1=fbm(nx*1.5,ny*4.4)
    const w2=fbm(nx*3.2+w1*1.9,ny*8.2+w1*1.3)
    h=T.MathUtils.clamp((.35*w1+.65*w2-.12)*1.28,0,1)
   }
   const rad=Math.hypot(px-half,py-half)/half
   const vig=1-.10*min(1,rad*rad)
   const idx=(py*S+px)*4
   const bv=Math.round(T.MathUtils.clamp(h*255,0,255))
   bImg.data[idx]=bv; bImg.data[idx+1]=bv; bImg.data[idx+2]=bv; bImg.data[idx+3]=255
   if(isShunbun){
    // Luminous silver-champagne-pink sakura metallic tone with crisp relief contrast
    const base=198+h*54
    cImg.data[idx]=Math.round(min(255,base*1.04*vig))
    cImg.data[idx+1]=Math.round(min(255,base*.952*vig))
    cImg.data[idx+2]=Math.round(min(255,base*.968*vig))
   }else{
    // Crisp pearlescent snow-white with soft cool-silver snow-drift shading
    const base=218+h*36
    cImg.data[idx]=Math.round(min(255,base*vig))
    cImg.data[idx+1]=Math.round(min(255,base*1.005*vig))
    cImg.data[idx+2]=Math.round(min(255,base*1.015*vig))
   }
   cImg.data[idx+3]=255
  }
 }
 cc.putImageData(cImg,0,0)
 bc.putImageData(bImg,0,0)

 cc.save()
 cc.translate(half,half); cc.scale(sc,sc)

 // Fine crisp minute track around perimeter
 cc.fillStyle='#1f2228'
 for(let i=0;i<60;i++){
  if(i>=28&&i<=32)continue
  cc.save(); cc.rotate(i*pi/30)
  const maj=i%5===0
  cc.fillRect(maj?-.055:-.030,-R*.965,maj?.11:.06,maj?.72:.45)
  cc.restore()
 }

 // Iconic recessed quarter-circle Spring Drive Power Reserve fan at 7:30-8:00 o'clock!
 // Verified directly against snowflake.jpg & shunbun.webp:
 // Pivot sits at (-R*.23, +R*.33) in canvas Y-down, fan sweeps UPWARD-LEFT from pi (left) to 1.5*pi (up)!
 const prX=-R*.23, prY=R*.33, fanR=R*.29
 cc.save(); cc.translate(prX,prY)
 // Recessed satin metallic fan bowl
 const fg=cc.createRadialGradient(0,0,0,0,0,fanR)
 fg.addColorStop(0,isShunbun?'rgba(195,172,178,.58)':'rgba(198,204,214,.62)')
 fg.addColorStop(.82,isShunbun?'rgba(170,145,152,.52)':'rgba(176,184,196,.55)')
 fg.addColorStop(1,'rgba(70,74,84,.48)')
 cc.fillStyle=fg
 cc.beginPath()
 cc.moveTo(0,0); cc.arc(0,0,fanR,pi*.98,pi*1.52); cc.closePath(); cc.fill()
 // Subtle recessed bezel border + fine power reserve arc ticks
 cc.strokeStyle='#2b2f38'; cc.lineWidth=.14
 cc.beginPath(); cc.arc(0,0,fanR*.96,pi*1.02,pi*1.48); cc.stroke()
 for(let k=0;k<=6;k++){
  const a=pi*1.02+k*(pi*.46/6)
  cc.lineWidth=(k===0||k===6)?.18:.10
  cc.beginPath(); cc.moveTo(cos(a)*fanR*.76,sin(a)*fanR*.76); cc.lineTo(cos(a)*fanR*.96,sin(a)*fanR*.96); cc.stroke()
 }
 cc.restore()

 // GS monogram, Grand Seiko gothic/serif wordmark, compact SPRING DRIVE
 cc.fillStyle=isShunbun?'#ad8031':'#424447'
 drawSignature(cc,'GS',-R*.508,R*.227,R*.132)
 cc.fillStyle='#15171c'
 drawSignature(cc,'Grand Seiko',-R*.379,R*.52,R*.085)
 cc.fillStyle=isShunbun?'#1e2128':'#1a4388'
 inscription(cc,'SPRING DRIVE',R*.456,R*.354,R*.034,16)
 cc.fillStyle='#2a2d34'
 inscription(cc,'JAPAN',R*.935,R*.13,R*.026,13,-R*.133)
 cc.restore()

 const colorTex=new T.CanvasTexture(colorCanvas)
 colorTex.colorSpace=T.SRGBColorSpace; colorTex.anisotropy=16
 const bumpTex=new T.CanvasTexture(bumpCanvas)
 bumpTex.anisotropy=16

 const mat=sharedStd({
  map:colorTex,
  bumpMap:bumpTex,
  bumpScale:isShunbun?.52:.38,
  roughness:isShunbun?.40:.48,
  metalness:isShunbun?.26:.14,
  envMapIntensity:isShunbun?.64:.50
 })
 gsDialCache.set(spec.variant,mat)
 return mat
}

const gsDateMat=sharedStd({map:canvasTex(256,256,c=>{
 c.fillStyle='#f3f4f6'; c.fillRect(0,0,256,256)
 const g=c.createLinearGradient(0,0,0,65)
 g.addColorStop(0,'rgba(0,0,0,.32)'); g.addColorStop(1,'rgba(0,0,0,0)')
 c.fillStyle=g; c.fillRect(0,0,256,65)
 c.fillStyle='#14161a'
 inscription(c,'6',134,152,138,11,128)
}),roughness:.75,metalness:0,envMapIntensity:.25})

// True 3D ridged Zaratsu Dauphine hand
function buildDauphineHand(parent:T.Object3D,len:number,baseW:number,tailLen:number,zHeight:number){
 const p=[
  0,-tailLen,zHeight,  -baseW/2,0,0,  0,len,.04,
  0,-tailLen,zHeight,  0,-tailLen,0,  -baseW/2,0,0,
  0,-tailLen,zHeight,  0,len,.04,     baseW/2,0,0,
  0,-tailLen,zHeight,  baseW/2,0,0,   0,-tailLen,0
 ]
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.computeVertexNormals()
 put(parent,g,MAT.handMetal)
}

// Authentic 5-piece Grand Seiko High-Intensity Titanium bracelet (matches snowflake.jpg & shunbun.webp):
// Wide brushed outer links + 2 thin mirror-polished accent strips flanking a wide brushed center link!
function buildGsFivePieceBracelet(root:T.Group,spec:GrandSeikoSpec,a:number,b:number){
 const halfL=spec.lugToLug/2
 for(const sign of [-1,1]){
  const p=groupAt(root); p.rotation.z=sign<0?pi:0
  const curve=wristCurve(a,b,halfL-1.1,2.2,1.6)
  const len=curve.getLength()
  const at=(s:number)=>curve.getPointAt(T.MathUtils.clamp(s/len,0,1))

  // 5-piece curved solid end-link starting deep under the bezel (zero skin gaps)
  const ow0=spec.lugW*.29-.04, tw0=spec.lugW*.065, cw0=spec.lugW*.29
  for(const row of [-2,-1,0,1,2]){
   const isThin=abs(row)===1
   const w=abs(row)===2?ow0:(isThin?tw0:cw0)
   const xPos=row===0?0:(Math.sign(row)*(isThin?(cw0*.5+tw0*.5+.02):(cw0*.5+tw0+ow0*.5+.04)))
   const elG=grid(6,22,(u,v)=>{
    const y=T.MathUtils.lerp(spec.dialRadius*.94,halfL-.6,v)
    const zTop=T.MathUtils.lerp(7.65,3.68,pow(v,1.58))+(row===0?.12:0)-.11*pow(2*u-1,6)
    return [xPos+(u-.5)*w,y,zTop]
   })
   put(p,elG,isThin?MAT.tiMirror:MAT.tiBrushedV)
   box(p,isThin?MAT.tiMirror:MAT.tiBrushedV,xPos,(spec.dialRadius*.98+halfL-.6)/2,2.44,w,(halfL-.6)-spec.dialRadius*.98,2.45,.18)
  }

  const pitch=5.6
  const n=Math.max(8,Math.round(len/pitch)), step=len/n
  for(const row of [-2,-1,0,1,2]){
   const isThin=abs(row)===1
   const stagger=row===0?.45:0
   for(let i=-1;i<n;i++){
    const s0=Math.max(0,(i+stagger)*step), s1=min(len,(i+1+stagger)*step)
    if(s1-s0<.25)continue
    const from=at(s0), to=at(s1)
    const mid=from.clone().lerp(to,.5)
    const h=from.distanceTo(to)
    const taper=min(1,s0/45)
    const totalW=T.MathUtils.lerp(spec.lugW,spec.claspW,taper)
    const outerW=totalW*.29-.06, thinW=totalW*.065, centerW=totalW*.29
    const w=abs(row)===2?outerW:(isThin?thinW:centerW)
    const xPos=row===0?0:(Math.sign(row)*(isThin?(centerW*.5+thinW*.5+.03):(centerW*.5+thinW+outerW*.5+.06)))
    const o=groupAt(p,xPos,mid.y,mid.z+(row===0?.08:0))
    o.rotation.x=atan2(to.z-from.z,to.y-from.y)
    box(o,isThin?MAT.tiMirror:MAT.tiBrushedV,0,0,0,w,Math.max(.4,h-.06),2.85,.38)
   }
  }
 }
}

export function grandseiko(a:number,b:number,variant:'snowflake'|'shunbun'){
 const spec=GS_SPECS[variant]
 const root=new T.Group()
 const R=spec.dialRadius, halfW=spec.width/2, halfL=spec.lugToLug/2

 // 1. High-Intensity Titanium case (Zaratsu mirror flanks/chamfers + brushed tops)
 const deckZ=spec.thickness-(spec.bezelLess?2.65:3.1)
 const capZ=deckZ-.55
 put(root,polar([
  [.01,0],[halfW*.68,0],[halfW*.79,1.2],[halfW*.81,2.05],
  [halfW*.91,2.65],[halfW*.955,3.8],[halfW*.97,5.4],[halfW*.965,capZ-.45],
  [halfW*.95,capZ],[R,capZ],[.01,capZ]
 ]),MAT.tiMirror)

 // Sculpted Grand Seiko Zaratsu lugs
 const tipOut=spec.lugW/2+(spec.bezelLess?2.25:1.95)
 for(const sy of [-1,1])for(const sx of [-1,1]){
  const lug=groupAt(root)
  const xIn=spec.lugW/2
  const edge=(y:number)=>T.MathUtils.lerp(halfW,tipOut,pow(min(1,y/halfL),spec.bezelLess?1.64:1.92))
  const top=(y:number)=>{const t=min(1,y/halfL); return deckZ-5.05*pow(t,2.45)-.42*pow(t,16)}
  const bot=(y:number)=>{const t=min(1,y/halfL); return 3.65-2.65*pow(t,1.85)}
  const cham=spec.bezelLess?1.32:.68
  put(lug,grid(14,48,(u,v)=>{
   const y=halfL*v
   const rClip=R*(spec.bezelLess?1.075:1.09)
   const xMin=y<rClip?Math.max(xIn,Math.sqrt(rClip*rClip-y*y)):xIn
   const xOut=Math.max(xMin,edge(y)-cham)
   const x=T.MathUtils.lerp(xMin,xOut,u)
   return [sx*x,sy*y,top(y)]
  }),MAT.tiBrushedV)
  // Razor-crisp Zaratsu mirror bevel running down every lug
  put(lug,grid(8,48,(u,v)=>{
   const y=halfL*v, out=edge(y)
   return [sx*(out-cham*(1-u)+.12*sin(pi*u)),sy*y,top(y)-cham*.9*u+.09*sin(pi*u)]
  }),MAT.tiMirror)
  put(lug,grid(8,48,(u,v)=>{
   const y=halfL*v
   return [sx*(edge(y)-.68*u*u),sy*y,T.MathUtils.lerp(top(y)-cham*.9,bot(y),u)]
  }),MAT.tiMirror)
  const yWallStart=Math.sqrt(Math.max(0,(R*1.02)**2-xIn*xIn))
  put(lug,grid(4,48,(u,v)=>{const y=T.MathUtils.lerp(yWallStart,halfL,v); return [sx*xIn,sy*y,T.MathUtils.lerp(bot(y),top(y),u)]}),MAT.tiMirror)
  put(lug,grid(8,6,(u,v)=>[sx*T.MathUtils.lerp(xIn,tipOut-.68*v*v,u),sy*halfL,T.MathUtils.lerp(top(halfL)-.9*Math.max(0,cham-(1-u)*(tipOut-xIn)),bot(halfL),v)]),MAT.tiMirror)
 }

 // Signed titanium crown at 3 o'clock
 const crown=groupAt(root,halfW-.3,0,deckZ*.56); crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.3,0],[2.7,.5],[2.7,2.4],[2.32,2.71]],28,.16),MAT.tiMirror)
 put(crown,polar([[2.32,2.68],[2.22,2.79],[2.02,2.83],[0,2.83]]),MAT.flatMirror)

 put(crown,new T.PlaneGeometry(3.9,3.9),crownSignature,0,0,2.85).castShadow=false

 // Slim Zaratsu polished bezel (only thin outer rim on bezel-less 62GS Shunbun!)
 if(spec.bezelLess){
  put(root,polar([[R*1.09,capZ-.08],[R*1.09,deckZ-.12],[R*1.085,deckZ+.01],[R*1.035,deckZ+.42],[R*1.025,deckZ+.45],[R*1.015,deckZ+.45],[R*1.015,deckZ-.1]]),MAT.tiMirror)
 }else{
  put(root,polar([[halfW*.95,capZ-.1],[halfW*.95,deckZ+.18],[halfW*.94,deckZ+.4],[R*1.04,spec.thickness-.92],[R*1.03,spec.thickness-.84],[R*1.01,spec.thickness-.72],[R*1.01,deckZ]]),MAT.tiMirror)
 }

 // 2. Snowflake / Shunbun organic textured dial + diamond-cut Zaratsu indices + Dauphine hands
 const dialZ=deckZ-.15
 const p=groupAt(root,0,0,dialZ)
 put(p,new T.CircleGeometry(R*1.003,320),getGsDial(spec)).receiveShadow=true
 put(p,polar([[R*.985,.01],[R*1.015,spec.bezelLess?1.04:2.1]]),MAT.tiMirror)

 // Diamond-cut Zaratsu hour indices (calibrated directly to snowflake.jpg & shunbun.webp!)
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i===3){
   // Short stub outside 3 o'clock date window
   box(holder,MAT.handMetal,0,R*.87,.22,R*.048,R*.075,.38,.04)
   continue
  }
  if(variant==='snowflake'){
   // Snowflake SBGA211: tapered diamond-cut trapezoids — SINGLE WIDE trapezoid at 12, medium at 6 & 9, sleek at others!
   const is12=i===0, is69=(i===6||i===9)
   const len=is12?R*.24:(is69?R*.22:R*.21)
   const wOut=is12?R*.115:(is69?R*.088:R*.060)
   const wIn=is12?R*.068:(is69?R*.050:R*.034)
   const rOuter=R*.905, rInner=rOuter-len
   // Separate planes keep the diamond-cut edges bright when the top reflects a flag.
   for(const side of [-1,1]){
    put(holder,grid(1,1,(u,v)=>{
     const w=T.MathUtils.lerp(wIn,wOut,v)
     return [side*u*w*.5,T.MathUtils.lerp(rInner,rOuter,v),.53-.17*u]
    }),MAT.handMetal)
   }
   slab(holder,[[-wOut/2,rOuter],[wOut/2,rOuter],[wIn/2,rInner],[-wIn/2,rInner]],MAT.tiMirror,.04,.30,.02)
  }else{
   // Shunbun SBGA413: double grooved baton at 12, crisp narrow faceted batons at others
   const len=i===6?R*.19:R*.22
   for(const x of i===0?[-R*.036,R*.036]:[0]){
    const w=R*.053
    box(holder,MAT.tiMirror,x,R*.78,.20,w,len,.38,.034)
    for(const side of [-1,1]){
     put(holder,grid(1,1,(u,v)=>[x+side*u*w*.5,R*.78+(v-.5)*len,.51-.12*u]),MAT.handMetal)
    }
   }
  }
 }

 // Beveled metallic 3 o'clock date frame + date disc
 const dateX=R*.69, dw=R*.20, dh=R*.164
 put(p,new T.PlaneGeometry(dw,dh),gsDateMat,dateX,0,.05)
 const ft=R*.024
 box(p,MAT.steelMirror,dateX,dh/2+ft/2,.14,dw+ft*2,ft,.26,.03)
 box(p,MAT.steelMirror,dateX,-dh/2-ft/2,.14,dw+ft*2,ft,.26,.03)
 box(p,MAT.steelMirror,dateX-dw/2-ft/2,0,.14,ft,dh,.26,.03)
 box(p,MAT.steelMirror,dateX+dw/2+ft/2,0,.14,ft,dh,.26,.03)

 // Tiny Zaratsu power-reserve indicator hand at 7:30-8:00 o'clock (pivots at (-R*.23, -R*.33), pointing UP-LEFT into the fan!)
 const prHand=groupAt(p,-R*.23,-R*.33,.25,pi*.36)
 slab(prHand,[[-.18,-.35],[.18,-.35],[.06,R*.25],[-.06,R*.25]],MAT.handMetal,.02,.10,.015)
 coin(p,MAT.handMetal,.48,.22,.16,-R*.23,-R*.33)

 // True 3D central-ridge Zaratsu Dauphine hour & minute hands (~10:10)
 const hour=groupAt(p,0,0,.68,58*pi/180)
 buildDauphineHand(hour,R*.58,2.28,2.6,.42)

 const minute=groupAt(p,0,0,1.18,-56*pi/180)
 buildDauphineHand(minute,R*.88,1.88,3.2,.38)

 // Needle seconds hand (heat-blued steel on Snowflake, silver mirror on Shunbun!)
 const secMat=spec.variant==='snowflake'?MAT.bluedHand:MAT.handMetal
 const seconds=groupAt(p,0,0,1.66,2.42)
 seconds.name='seconds-hand'
 seconds.userData.baseAngle=seconds.rotation.z
 box(seconds,secMat,0,R*.32,.05,.18,R*1.12,.08,.015)
 coin(p,MAT.handMetal,.82,.46,1.32)

 // Box-shaped sapphire crystal on 62GS Shunbun, gently domed sapphire on Snowflake
 const crystalTop=spec.thickness-dialZ
 const crysGeo=grid(320,20,(u,v)=>{
  const t=u*tau, r=R*1.015*v
  const z=spec.bezelLess?(crystalTop-.42*pow(v,6)-.28*pow(v,32)):(crystalTop-.85*pow(v,2.6))
  return [sin(t)*r,cos(t)*r,z]
 })
 put(p,crysGeo,MAT.crystal).renderOrder=1
 if(spec.bezelLess)put(p,polar([[R*1.015,.6],[R*1.015,crystalTop-.7]]),MAT.crystal).renderOrder=1

 // 3. Authentic 5-piece Grand Seiko High-Intensity Titanium bracelet
 buildGsFivePieceBracelet(root,spec,a,b)

 return root
}
