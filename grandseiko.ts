import * as T from 'three'
import {MAT,tau,canvasTex,grid,polar,put,groupAt,box,coin,buildThreeLinkBracelet,sharedStd} from './watch-kit.ts'

const {sin,cos,PI:pi,pow,abs,min}=Math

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
function getGsDial(spec:GrandSeikoSpec){
 if(gsDialCache.has(spec.variant))return gsDialCache.get(spec.variant)!
 const isShunbun=spec.variant==='shunbun'
 const R=spec.dialRadius, S=1024, half=S/2, sc=half/(R*1.04)

 // Build matching color + bump maps from organic multi-octave fBm relief
 const colorCanvas=document.createElement('canvas')
 colorCanvas.width=S; colorCanvas.height=S
 const cc=colorCanvas.getContext('2d')!
 const bumpCanvas=document.createElement('canvas')
 bumpCanvas.width=S; bumpCanvas.height=S
 const bc=bumpCanvas.getContext('2d')!

 const cImg=cc.createImageData(S,S), bImg=bc.createImageData(S,S)
 for(let py=0;py<S;py++){
  for(let px=0;px<S;px++){
   const nx=(px-half)/120, ny=(py-half)/120
   let h:number
   if(isShunbun){
    // Shunbun: dappled organic hammered sakura-petal relief (broader organic dimples)
    const w1=fbm(nx*2.2+4.1,ny*2.2-1.7)
    const w2=fbm(nx*4.8+w1*2.4,ny*4.8-w1*1.9)
    h=.38*w1+.62*w2
   }else{
    // Snowflake: wind-swept fine horizontal/diagonal snow-drift ridges
    const w1=fbm(nx*1.6,ny*4.2)
    const w2=fbm(nx*3.4+w1*1.8,ny*8.0+w1*1.2)
    h=.35*w1+.65*w2
   }
   const rad=Math.hypot(px-half,py-half)/half
   const vig=1-.10*min(1,rad*rad)
   const idx=(py*S+px)*4
   const bv=Math.round(T.MathUtils.clamp(h*255,0,255))
   bImg.data[idx]=bv; bImg.data[idx+1]=bv; bImg.data[idx+2]=bv; bImg.data[idx+3]=255
   if(isShunbun){
    // Delicate pale sakura rose-silver metallic tone
    const base=216+h*34
    cImg.data[idx]=Math.round(min(255,base*1.03*vig))
    cImg.data[idx+1]=Math.round(min(255,base*.955*vig))
    cImg.data[idx+2]=Math.round(min(255,base*.975*vig))
   }else{
    // Crisp pearlescent snow-white with soft cool-silver snow-drift shading
    const base=224+h*30
    cImg.data[idx]=Math.round(min(255,base*vig))
    cImg.data[idx+1]=Math.round(min(255,base*1.005*vig))
    cImg.data[idx+2]=Math.round(min(255,base*1.015*vig))
   }
   cImg.data[idx+3]=255
  }
 }
 cc.putImageData(cImg,0,0)
 bc.putImageData(bImg,0,0)

 // Overlay crisp minute track, 7:30 recessed power reserve fan, and Grand Seiko typography
 cc.save()
 cc.translate(half,half); cc.scale(sc,sc)

 // Fine dark minute track around perimeter
 cc.fillStyle='#1f2228'
 for(let i=0;i<60;i++){
  if(i>=28&&i<=32)continue
  cc.save(); cc.rotate(i*pi/30)
  const maj=i%5===0
  cc.fillRect(maj?-.055:-.030,-R*.965,maj?.11:.06,maj?.72:.45)
  cc.restore()
 }

 // Iconic recessed fan-shaped Spring Drive Power Reserve indicator at 7:30 o'clock
 const prX=-R*.41, prY=R*.32
 cc.save(); cc.translate(prX,prY)
 cc.fillStyle=isShunbun?'rgba(175,148,156,.32)':'rgba(170,176,186,.32)'
 cc.beginPath()
 cc.moveTo(0,0); cc.arc(0,0,R*.23,-pi*.82,-pi*.12); cc.closePath(); cc.fill()
 cc.strokeStyle='#2c3038'; cc.lineWidth=.12
 cc.beginPath(); cc.arc(0,0,R*.22,-pi*.80,-pi*.14); cc.stroke()
 for(let k=0;k<=6;k++){
  const a=-pi*.80+k*(pi*.66/6)
  cc.beginPath(); cc.moveTo(cos(a)*R*.16,sin(a)*R*.16); cc.lineTo(cos(a)*R*.22,sin(a)*R*.22); cc.stroke()
 }
 cc.restore()

 // GS monogram, Grand Seiko serif wordmark, SPRING DRIVE
 cc.textAlign='center'; cc.textBaseline='middle'
 function txt(str:string,y:number,w:number,h:number,font:string,color='#1b1d22'){
  cc.save(); cc.fillStyle=color; cc.font=font; cc.translate(0,y)
  cc.scale(w/cc.measureText(str).width,h/72); cc.fillText(str,0,0); cc.restore()
 }
 // Authentic Grand Seiko typography: sharp serif GS monogram, UPRIGHT classic serif Grand Seiko, wide-tracked SPRING DRIVE
 txt('GS',-R*.505,R*.24,R*.115,'700 100px "Times New Roman",Georgia,serif',isShunbun?'#b39042':'#20232a')
 txt('Grand Seiko',-R*.38,R*.54,R*.076,'700 100px "Times New Roman",Georgia,serif','#181a1f')
 txt('S P R I N G   D R I V E',R*.44,R*.46,R*.036,'500 100px Arial,sans-serif','#23262d')
 txt('JAPAN',R*.935,R*.13,R*.028,'600 100px Arial,sans-serif','#2a2d34')
 cc.restore()

 const colorTex=new T.CanvasTexture(colorCanvas)
 colorTex.colorSpace=T.SRGBColorSpace; colorTex.anisotropy=16
 const bumpTex=new T.CanvasTexture(bumpCanvas)
 bumpTex.anisotropy=16

 const mat=sharedStd({
  map:colorTex,
  bumpMap:bumpTex,
  bumpScale:isShunbun?.42:.34,
  roughness:isShunbun?.44:.52,
  metalness:isShunbun?.24:.14,
  envMapIntensity:isShunbun?.58:.48
 })
 gsDialCache.set(spec.variant,mat)
 return mat
}

const gsDateMat=new T.MeshBasicMaterial({map:canvasTex(256,256,c=>{
 c.fillStyle='#f3f4f6'; c.fillRect(0,0,256,256)
 const g=c.createLinearGradient(0,0,0,65)
 g.addColorStop(0,'rgba(0,0,0,.32)'); g.addColorStop(1,'rgba(0,0,0,0)')
 c.fillStyle=g; c.fillRect(0,0,256,65)
 c.fillStyle='#14161a'; c.font='500 154px "Trebuchet MS",Arial,sans-serif'
 c.textAlign='center'; c.textBaseline='middle'
 c.save(); c.translate(128,136); c.scale(1.12,1); c.fillText('18',0,0); c.restore()
})})
gsDateMat.userData.shared=true

// True 3D ridged Zaratsu Dauphine hand (triangular cross-section so left & right facets
// catch contrasting bright and dark studio reflections like real Grand Seiko hands!)
function buildDauphineHand(parent:T.Object3D,len:number,baseW:number,tailLen:number,zHeight:number){
 const p=[
  // Left facet (ridge -> left edge -> tip -> tail)
  0,-tailLen,zHeight,  -baseW/2,0,0,  0,len,.04,
  0,-tailLen,zHeight,  0,-tailLen,0,  -baseW/2,0,0,
  // Right facet (ridge -> tip -> right edge -> tail)
  0,-tailLen,zHeight,  0,len,.04,     baseW/2,0,0,
  0,-tailLen,zHeight,  baseW/2,0,0,   0,-tailLen,0
 ]
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.computeVertexNormals()
 put(parent,g,MAT.steelMirror)
}

export function grandseiko(a:number,b:number,variant:'snowflake'|'shunbun'){
 const spec=GS_SPECS[variant]
 const root=new T.Group()
 const R=spec.dialRadius, halfW=spec.width/2, halfL=spec.lugToLug/2

 // 1. High-Intensity Titanium case (Zaratsu mirror flanks/chamfers + brushed tops, capped cleanly below dialZ)
 const deckZ=spec.thickness-(spec.bezelLess?2.45:3.1)
 const capZ=deckZ-.55
 put(root,polar([
  [.01,0],[halfW*.68,0],[halfW*.84,1.3],[halfW*.96,2.6],[halfW,5.2],[halfW*.98,capZ],[.01,capZ]
 ]),MAT.tiMirror)

 // Slim sculpted Grand Seiko Zaratsu lugs (calibrated tip width lugW/2 + 2.35mm)
 const tipOut=spec.lugW/2+2.35
 for(const sy of [-1,1])for(const sx of [-1,1]){
  const lug=groupAt(root)
  const xIn=spec.lugW/2
  const edge=(y:number)=>T.MathUtils.lerp(halfW,tipOut,pow(min(1,y/halfL),1.5))
  const top=(y:number)=>{const t=min(1,y/halfL); return deckZ-4.2*pow(t,2.1)-.5*pow(t,14)}
  const bot=(y:number)=>{const t=min(1,y/halfL); return 2.5-1.2*pow(t,2.0)}
  const cham=spec.bezelLess?.95:.75
  put(lug,grid(14,48,(u,v)=>{
   const y=halfL*v
   const rClip=R*1.03
   const xMin=y<rClip?Math.max(xIn,Math.sqrt(rClip*rClip-y*y)):xIn
   const xOut=Math.max(xMin,edge(y)-cham)
   const x=T.MathUtils.lerp(xMin,xOut,u)
   return [sx*x,sy*y,top(y)]
  }),MAT.tiBrushedV)
  // Razor-crisp Zaratsu mirror bevel running down every lug
  put(lug,grid(8,48,(u,v)=>{
   const y=halfL*v, out=edge(y)
   return [sx*(out-cham*(1-u)),sy*y,top(y)-cham*.9*u]
  }),MAT.tiMirror)
  put(lug,grid(8,48,(u,v)=>{
   const y=halfL*v
   return [sx*edge(y),sy*y,T.MathUtils.lerp(top(y)-cham*.9,bot(y),u)]
  }),MAT.tiMirror)
  // Solid inner lug wall at x = ±lugW/2 (zero skin gaps!)
  put(lug,grid(4,48,(u,v)=>{const y=halfL*v; return [sx*xIn,sy*y,T.MathUtils.lerp(bot(y),top(y),u)]}),MAT.tiMirror)
  put(lug,grid(8,6,(u,v)=>[sx*T.MathUtils.lerp(xIn,tipOut,u),sy*halfL,T.MathUtils.lerp(top(halfL)-cham*.9,bot(halfL),v)]),MAT.tiMirror)
 }

 // Signed titanium crown at 3 o'clock
 const crown=groupAt(root,halfW-.3,0,deckZ*.56); crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.3,0],[2.7,.5],[2.7,2.4],[2.3,2.8],[.01,2.9]],24,.20),MAT.tiMirror)

 // Slim Zaratsu polished bezel (only thin outer rim on bezel-less 62GS Shunbun!)
 if(spec.bezelLess){
  put(root,polar([[R*1.06,deckZ-.2],[R*1.05,deckZ+.55],[R*1.015,deckZ+.62],[R*1.01,deckZ-.1]]),MAT.tiMirror)
 }else{
  put(root,polar([[halfW*.96,deckZ-.1],[halfW*.94,deckZ+.7],[R*1.04,spec.thickness-.85],[R*1.01,spec.thickness-.72],[R*1.01,deckZ]]),MAT.tiMirror)
 }

 // 2. Snowflake / Shunbun organic textured dial + diamond-cut Zaratsu indices + Dauphine hands
 const dialZ=deckZ-.15
 const p=groupAt(root,0,0,dialZ)
 put(p,new T.CircleGeometry(R*1.03,256),getGsDial(spec)).receiveShadow=true
 put(p,polar([[R*.985,.01],[R*1.015,2.1]]),MAT.tiMirror)

 // Diamond-cut Zaratsu hour indices (wide double grooved baton at 12, faceted batons, short stub at 3)
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i===3){
   box(holder,MAT.steelMirror,0,R*.87,.22,R*.048,R*.075,.38,.04)
   continue
  }
  const len=i===6?R*.16:R*.21
  if(i===0){
   // Wide double-faceted Grand Seiko 12 o'clock marker
   for(const sx of [-1,1]) box(holder,MAT.steelMirror,sx*R*.046,R*.77,.24,R*.058,len,.44,.06)
  }else{
   box(holder,MAT.steelMirror,0,R*.77,.22,R*.056,len,.42,.06)
  }
 }

 // Beveled metallic 3 o'clock date frame + date disc
 const dateX=R*.67, dw=R*.18, dh=R*.155
 put(p,new T.PlaneGeometry(dw,dh),gsDateMat,dateX,0,.05)
 const ft=R*.024
 box(p,MAT.steelMirror,dateX,dh/2+ft/2,.14,dw+ft*2,ft,.26,.03)
 box(p,MAT.steelMirror,dateX,-dh/2-ft/2,.14,dw+ft*2,ft,.26,.03)
 box(p,MAT.steelMirror,dateX-dw/2-ft/2,0,.14,ft,dh,.26,.03)
 box(p,MAT.steelMirror,dateX+dw/2+ft/2,0,.14,ft,dh,.26,.03)

 // Tiny Zaratsu power-reserve indicator hand at 7:30 o'clock
 const prHand=groupAt(p,-R*.41,-R*.32,.25,-pi*.25)
 box(prHand,MAT.steelMirror,0,R*.09,.05,.24,R*.20,.08,.02)
 coin(p,MAT.steelMirror,.48,.22,.16,-R*.41,-R*.32)

 // True 3D central-ridge Zaratsu Dauphine hour & minute hands (~10:10)
 const hour=groupAt(p,0,0,.68,58*pi/180)
 buildDauphineHand(hour,R*.58,2.1,2.6,.42)

 const minute=groupAt(p,0,0,1.18,-56*pi/180)
 buildDauphineHand(minute,R*.88,1.75,3.2,.38)

 // Needle seconds hand (heat-blued steel on Snowflake, silver mirror on Shunbun!)
 const secMat=spec.variant==='snowflake'?MAT.bluedSteel:MAT.steelMirror
 const seconds=groupAt(p,0,0,1.66,2.42)
 box(seconds,secMat,0,R*.32,.05,.18,R*1.12,.08,.015)
 coin(p,MAT.steelMirror,.82,.46,1.32)

 // Box-shaped sapphire crystal on 62GS Shunbun, gently domed sapphire on Snowflake
 const crystalTop=spec.thickness-dialZ
 const crysGeo=grid(128,20,(u,v)=>{
  const t=u*tau, r=R*1.015*v
  const z=spec.bezelLess?(crystalTop-.55*pow(v,6)):(crystalTop-.85*pow(v,2.6))
  return [sin(t)*r,cos(t)*r,z]
 })
 put(p,crysGeo,MAT.crystal).renderOrder=1

 // 3. High-Intensity Titanium bracelet (brushed outer links with polished accents)
 buildThreeLinkBracelet(root,a,b,halfL-1.2,2.2,spec.lugW,spec.claspW,MAT.tiBrushedV,MAT.tiBrushedV,MAT.tiMirror,6.0,3.1,false)

 return root
}
