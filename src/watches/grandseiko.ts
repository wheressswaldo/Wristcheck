import {inscription} from './dial-print.ts'
import * as T from 'three'
import {MAT,braceletLink,tau,canvasTex,grid,polar,put,groupAt,box,coin,slab,wristCurve,sharedStd} from './watch-kit.ts'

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

 // Reserve the lower arc for the manufacturing print.
 cc.fillStyle='#1f2228'
 for(let i=0;i<60;i++){
  if(i===30)continue
  cc.save(); cc.rotate(i*pi/30)
  const maj=i%5===0
  if(i===15)cc.fillRect(-.22,-R*.952,.44,.82)
  else cc.fillRect(maj?-.075:-.055,-R*.952,maj?.15:.11,maj?.57:.47)
  cc.restore()
 }

 // Iconic recessed quarter-circle Spring Drive Power Reserve fan at 7:30-8:00 o'clock!
 // Verified directly against snowflake.jpg & shunbun.webp:
 // Pivot sits at (-R*.23, +R*.33) in canvas Y-down, fan sweeps UPWARD-LEFT from pi (left) to 1.5*pi (up)!
 const prX=-R*.205, prY=R*.37, fanR=R*.325
 cc.save(); cc.translate(prX,prY)
 // Recessed satin metallic fan bowl
 const fg=cc.createRadialGradient(0,0,0,0,0,fanR)
 fg.addColorStop(0,isShunbun?'rgba(195,172,178,.58)':'rgba(198,204,214,.62)')
 fg.addColorStop(.82,isShunbun?'rgba(170,145,152,.52)':'rgba(176,184,196,.55)')
 fg.addColorStop(1,'rgba(70,74,84,.48)')
 cc.fillStyle=fg
 cc.beginPath()
 cc.moveTo(0,0); cc.arc(0,0,fanR,pi*.98,pi*1.52); cc.closePath(); cc.fill()
 // A fluted recess catches light along the arc. Cut the grooves into
 // the height map and leave the centre unprinted.
 bc.save()
 bc.translate(half,half); bc.scale(sc,sc); bc.translate(prX,prY)
 for(let k=0;k<29;k++){
  const a=pi*(.99+.53*k/28)
  for(const ctx of [bc,cc]){
   ctx.save(); ctx.rotate(a)
   ctx.fillStyle=ctx===bc?'#555':'rgba(70,67,65,.19)'
   ctx.fillRect(fanR*.72,-.057,fanR*.265,.057)
   ctx.fillStyle=ctx===bc?'#ddd':'rgba(255,255,255,.72)'
   ctx.fillRect(fanR*.72,0,fanR*.265,.057)
   ctx.restore()
  }
 }
 bc.restore()
 cc.restore()

 // GS monogram, Grand Seiko gothic/serif wordmark, compact SPRING DRIVE
 cc.fillStyle=isShunbun?'#ad8031':'#424447'
 drawSignature(cc,'GS',-R*.508,R*.183,R*.127)
 cc.fillStyle='#15171c'
 drawSignature(cc,'Grand Seiko',-R*.373,R*.566,R*.078)
 cc.fillStyle=isShunbun?'#1e2128':'#222632'
 inscription(cc,'SPRING DRIVE',R*.515,R*(isShunbun?.324:.372),R*.037,17)
 cc.fillStyle='#2a2d34'
 // Keep the baseline concentric with the minute track. Positive angles
 // move left on the lower arc because canvas Y points down.
 function lowerArc(text:string,first:number,step:number,width:number,height:number){
  for(let i=0;i<text.length;i++){
   cc.save()
   cc.rotate(first-i*step)
   inscription(cc,text[i],R*(.981-height/2),R*width,R*height,15)
   cc.restore()
  }
 }
 if(isShunbun){
  lowerArc('JAPAN',.166,.023,.0175,.021)
  lowerArc('9R65',-.08,.023,.0175,.021)
 }else{
  // SBGA211 dial print starts beneath the left bevel of the six.
  lowerArc('JAPAN',.233,.035,.023,.02)
  lowerArc('9R65-0BL0',.043,.024,.016,.014)
  lowerArc('T 2',-.19,.024,.016,.014)
 }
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

// Independent triangles keep the mirror cuts sharp across a rotating light.
type Vertex=[number,number,number]
function facets(parent:T.Object3D,faces:Vertex[][],mat:T.Material){
 const positions:number[]=[]
 for(const face of faces)for(let i=2;i<face.length;i++)
  positions.push(...face[0],...face[i-1],...face[i])
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.computeVertexNormals()
 put(parent,g,mat)
}

function baton(holder:T.Group,start:number,end:number,innerW:number,outerW:number){
 const outline=(z:number,inset:number):Vertex[]=>[
  [-innerW/2+inset,start+inset,z],[innerW/2-inset,start+inset,z],
  [outerW/2-inset,end-inset,z],[-outerW/2+inset,end-inset,z]
 ]
 const foot=outline(.02,0), shoulder=outline(.31,0)
 const table=outline(.49,min(innerW*.22,.29))
 const cuts:Vertex[][]=[]
 for(let i=0;i<4;i++){
  const j=(i+1)%4
  cuts.push([foot[i],foot[j],shoulder[j],shoulder[i]],[shoulder[i],shoulder[j],table[j],table[i]])
 }
 facets(holder,cuts,MAT.steelMirror)
 // The tiny marker beyond the date has a pitched top to catch a light strip.
 if(end-start<1){
  table[0][2]-=.115
  table[3][2]-=.115
 }
 facets(holder,[table],MAT.flatMirror)
}

function buildDauphineHand(parent:T.Object3D,len:number,baseW:number,tailLen:number,height:number){
 const ridge:Vertex=[0,0,height], tip:Vertex=[0,len,.045], tail:Vertex=[0,-tailLen,.04]
 const cuts:Vertex[][]=[], edges:Vertex[][]=[]
 for(const side of [-1,1]){
  const corner:Vertex=[side*baseW*.5,0,0], shoulder:Vertex=[side*baseW*.41,0,.115]
  cuts.push([tail,shoulder,ridge],[ridge,shoulder,tip])
  edges.push([tail,corner,shoulder],[shoulder,corner,tip])
 }
 facets(parent,cuts,MAT.steelMirror)
 facets(parent,edges,MAT.flatMirror)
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
  const ow0=spec.lugW*.255-.04, tw0=spec.lugW*.07, cw0=spec.lugW*.35
  for(const row of [-2,-1,0,1,2]){
   const isThin=abs(row)===1
   const w=abs(row)===2?ow0:(isThin?tw0:cw0)
   const xPos=row===0?0:(Math.sign(row)*(isThin?(cw0*.5+tw0*.5+.02):(cw0*.5+tw0+ow0*.5+.04)))
   const elG=grid(14,28,(u,v)=>{
    const y=T.MathUtils.lerp(spec.dialRadius*.94,halfL+.33,v)
    const zTop=T.MathUtils.lerp(7.65,3.68,pow(v,1.58))+(row===0?.12:0)-.21*pow(2*u-1,4)-.56*pow(v,10)
    return [xPos+(u-.5)*w,y,zTop]
   })
   put(p,elG,isThin?MAT.linkPolish:MAT.tiLinkSatin)
   box(p,isThin?MAT.linkPolish:MAT.tiLinkSatin,xPos,(spec.dialRadius*.98+halfL+.15)/2,2.16,w,(halfL+.35)-spec.dialRadius*.98,2.45,.44)
  }

  const pitch=5.6
  const n=Math.max(8,Math.round(len/pitch)), step=len/n
  for(const row of [-2,-1,0,1,2]){
   const isThin=abs(row)===1
   const stagger=isThin?.50:0
   for(let i=-1;i<n;i++){
    const s0=Math.max(0,(i+stagger)*step), s1=min(len,(i+1+stagger)*step)
    if(s1-s0<.25)continue
    const from=at(s0), to=at(s1)
    const mid=from.clone().lerp(to,.5)
    const h=from.distanceTo(to)
    const taper=min(1,s0/45)
    const totalW=T.MathUtils.lerp(spec.lugW,spec.claspW,taper)
    const outerW=totalW*.255-.06, thinW=totalW*.07, centerW=totalW*.35
    const w=abs(row)===2?outerW:(isThin?thinW:centerW)
    const xPos=row===0?0:(Math.sign(row)*(isThin?(centerW*.5+thinW*.5+.03):(centerW*.5+thinW+outerW*.5+.06)))
    const o=groupAt(p,xPos,mid.y,mid.z+(row===0?.08:0))
    o.rotation.x=atan2(to.z-from.z,to.y-from.y)
    braceletLink(o,isThin?MAT.linkPolish:MAT.tiLinkSatin,w,Math.max(.4,h-.06),2.85,.28,isThin?.14:.30)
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

 // Snowflake has three broad keystones. Shunbun uses twin batons at noon.
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i===3){
   baton(holder,R*.845,R*.893,R*.038,R*.038)
  }else if(variant==='snowflake'&&i%3===0){
   baton(holder,R*.638,R*.91,R*(i===0?.086:.062),R*(i===0?.145:.114))
  }else if(i===0){
   for(const x of [-.033,.033])baton(groupAt(holder,x*R),R*.65,R*.902,R*.05,R*.05)
  }else{
   const w=R*(variant==='snowflake'?.053:.049)
   baton(holder,R*.647,R*.907,w,w)
  }
 }

 // Beveled metallic 3 o'clock date frame + date disc
 const dateX=R*.714, dw=R*.212, dh=R*.154
 put(p,new T.PlaneGeometry(dw,dh),gsDateMat,dateX,0,.05)
 const frame=(margin:number,z:number):Vertex[]=>[
  [dateX-dw/2-margin,-dh/2-margin,z],[dateX+dw/2+margin,-dh/2-margin,z],
  [dateX+dw/2+margin,dh/2+margin,z],[dateX-dw/2-margin,dh/2+margin,z]
 ]
 const borders=[frame(0,.04),frame(.15,.27),frame(.26,.27),frame(.34,.02)]
 for(let k=1;k<borders.length;k++){
  const a=borders[k-1],b=borders[k]
  const sides:Vertex[][]=[]
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   sides.push([a[i],a[j],b[j],b[i]])
  }
  facets(p,sides,k===2?MAT.flatMirror:MAT.steelMirror)
 }

 const prHand=groupAt(p,-R*.205,-R*.37,.20,pi*.485)
 slab(prHand,[[-.17,-.27],[.17,-.27],[.08,R*.31],[-.08,R*.31]],MAT.flatMirror,.02,.10,.015)
 coin(prHand,MAT.steelMirror,.64,0,.16)
 coin(prHand,MAT.flatMirror,.46,.16,.055)

 // True 3D central-ridge Zaratsu Dauphine hour & minute hands (~10:10)
 const hour=groupAt(p,0,0,.68,58*pi/180)
 buildDauphineHand(hour,R*.65,2.39,3.2,.44)

 const minute=groupAt(p,0,0,1.18,-56*pi/180)
 buildDauphineHand(minute,R*.893,1.98,3.2,.40)

 // Needle seconds hand (heat-blued steel on Snowflake, silver mirror on Shunbun!)
 const secMat=spec.variant==='snowflake'?MAT.bluedHand:MAT.handMetal
 const seconds=groupAt(p,0,0,1.66,2.42)
 seconds.name='seconds-hand'
 seconds.userData.baseAngle=seconds.rotation.z
 slab(seconds,[[-.27,-R*.32],[.27,-R*.32],[.055,R*.93],[-.055,R*.93]],secMat,.02,.065,.009)
 coin(p,MAT.steelMirror,.68,.46,1.32)
 coin(p,secMat,.60,1.78,.055)
 coin(p,MAT.flatMirror,.43,1.835,.05)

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
