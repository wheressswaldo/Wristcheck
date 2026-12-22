import {inscription} from './dial-print.ts'
import {oyster,wordmark,coronet,inner,studioBands,studioAngle,reflection,locationMix,lightColor} from './submariner.ts'
import * as T from 'three'
import {MAT,tau,canvasTex,grid,polar,put,groupAt,box,coin,slab,sharedStd} from './watch-kit.ts'

const {sin,cos,PI:pi,pow,min,max,sqrt}=Math

// Photo-calibrated Rolex Cosmograph Daytona "Panda" Ref. 126500LN:
// - 40 mm nominal (~39.6 mm case / 39.0 mm bezel OD with thin Oystersteel outer rim around glossy black Cerachrom)
// - 47.6 mm lug-to-lug, 11.9 mm thickness, sleek slender tapered Oyster lugs, 20 -> 16 mm PCL Oyster bracelet
// - Glossy white lacquer dial, pointed obelisk white-gold indices + short batons at 3/6/9
// - Large thin-ringed black Panda subdials with concentric snailed grooves & radially oriented numerals
// - 2-line UNITS PER / HOUR + depressed platinum-filled tachymeter numerals on high-gloss black ceramic bezel
// - Calibre 4131 (28,800 vph / 8 Hz), running seconds at 6 o'clock, Chromalight blue lume
const R=14.46
const subR=4.51, subX=6.88, subY=.87, subY6=6.94
const registers=[[subX,subY,-1.28],[-subX,subY,1.44],[0,-subY6,.42]] as const

const daytonaDialTex=canvasTex(2048,2048,c=>{
 const half=1024, sc=half/(R*1.04)
 c.translate(half,half); c.scale(sc,sc)

 // Crisp glossy porcelain-white Panda dial
 const bg=c.createRadialGradient(-2.5,-3.5,0,0,0,R*1.06)
 bg.addColorStop(0,'#fcfdfd'); bg.addColorStop(.72,'#f2f4f5'); bg.addColorStop(1,'#dfe3e6')
 c.fillStyle=bg; c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)

 // Fine 1/5-second outer minute/chronograph track (300 ticks, matching 126500LN macro)
 c.fillStyle='#14161a'
 for(let i=0;i<300;i++){
  if(i>=147&&i<=153)continue // clean gap for SWISS [coronet] MADE at 6
  c.save(); c.rotate(i*tau/300)
  const maj=i%25===0, sec=i%5===0
  if(maj) c.fillRect(-.075,-R*.968,.15,1.06)
  else if(sec) c.fillRect(-.046,-R*.968,.092,.72)
  else c.fillRect(-.024,-R*.976,.048,.40)
  c.restore()
 }

 // 3 Large thin-ringed 126500LN Panda subdials with concentric azurage grooves & radial numerals
 // Note: canvas Y is downward, so 3h/9h sit at y = -subY (slightly above center) and 6h at y = +subY6.
 const subs:[number,number,string[],number,number][]=[
  [subX,-subY,['30','10','20'],30,5],      // 3h 30-min recorder
  [-subX,-subY,['12','3','6','9'],12,1],   // 9h 12-hour recorder
  [0,subY6,['60','20','40'],60,5]          // 6h running seconds
 ]
 for(const [sx,sy,labels,ticks,majorStep] of subs){
  c.save(); c.translate(sx,sy)
  // Thin jet-black Panda chapter ring (126500LN has noticeably slimmer rings than 116500LN)
  const innerR=subR*.774
  c.fillStyle='#050608'
  c.beginPath(); c.arc(0,0,subR,0,tau); c.fill()
  // Fine concentric metallic snailed grooves (azurage) etched into the black ring itself!
  c.strokeStyle='rgba(205,212,222,.31)'; c.lineWidth=.035
  for(let r=innerR+.065;r<subR-.04;r+=.118){
   c.beginPath(); c.arc(0,0,r,0,tau); c.stroke()
  }
  // Crisp thin silver inner & outer border lines framing the black ring
  c.strokeStyle='rgba(220,226,234,.35)'; c.lineWidth=.045
  c.beginPath(); c.arc(0,0,subR-.03,0,tau); c.stroke()
  c.beginPath(); c.arc(0,0,innerR+.03,0,tau); c.stroke()

  // Silky pearlescent-white slightly recessed inner disc
  const sg=c.createRadialGradient(-.6,-.7,0,0,0,innerR)
  sg.addColorStop(0,'#f6f7f8'); sg.addColorStop(.82,'#eaedf0'); sg.addColorStop(1,'#cfd4da')
  c.fillStyle=sg
  c.beginPath(); c.arc(0,0,innerR,0,tau); c.fill()

  // Crisp silver-white radial ticks on the black ring
  c.fillStyle='#eef1f5'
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
  // Radially oriented silver-white numerals matching 126500LN macro (base facing subdial center)
  labels.forEach((lbl,idx)=>{
   const a=idx*tau/labels.length-pi/2
   c.save(); c.translate(cos(a)*rMid,sin(a)*rMid); c.rotate(a+pi/2)
   inscription(c,lbl,0,.46*lbl.length,.64,12)
   c.restore()
  })
  c.restore()
 }

 // Keep the five lines clear of the raised registers.
 c.fillStyle='#101216'
 c.save()
 c.translate(0,-R*.605); c.scale(R*.368/6.96,R*.062/1.04); c.translate(0,4.47)
 wordmark(c); c.restore()
 inscription(c,'OYSTER PERPETUAL',-R*.534,R*.53,R*.033,19)
 inscription(c,'SUPERLATIVE CHRONOMETER',-R*.468,R*.61,R*.032,17)
 inscription(c,'OFFICIALLY CERTIFIED',-R*.406,R*.52,R*.031,17)
 inscription(c,'COSMOGRAPH',-R*.345,R*.40,R*.034,17)

 // Iconic curved crimson-red DAYTONA hugging tightly above the 6 o'clock subdial
 c.fillStyle='#c41822'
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
 c.fillStyle='#14161a'
 coronet(c,0,R*.918,R*.022)
 for(const sign of [-1,1]){
  c.save(); c.rotate(-sign*.12)
  inscription(c,sign<0?'SWISS':'MADE',R*.918,R*.14,R*.026,15)
  c.restore()
 }
})
const daytonaDialMat=sharedStd({map:daytonaDialTex,side:T.DoubleSide,roughness:.54,metalness:.03,envMapIntensity:.29})

// Exact 126500LN Cerachrom tachymeter engraving height/mask (2048x2048):
// - White (1.0) = depressed platinum-filled engraving, Black (0.0) = mirror-gloss black Cerachrom ceramic.
// - Verified directly against 126500LN macro & wrist photos:
//   * 2-line stacked "UNITS PER" / "HOUR" right past 12 o'clock
//   * Bold wide geometric numerals: 400, 300, 240, 200, 180, 160, 140, 130, 120, 110, 100, 90, 85, 80, 75, 70, 65, 60
//   * Bold outward-pointing triangles on the inner side of each numeral
//   * Bold radial bars at 190, 170, 150 (no dots)
//   * Continuous inner tick scale from 100 through 60
const daytonaBezelMask=canvasTex(2048,2048,c=>{
 const half=1024, bOut=19.12, sc=half/bOut
 c.translate(half,half); c.scale(sc,sc)
 c.fillStyle='#000000'; c.fillRect(-20,-20,40,40)
 c.fillStyle='#ffffff'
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

 // Continuous inner hairline + crisp radial ticks between 100 and 60
 c.strokeStyle='#ffffff'; c.lineWidth=.14
 c.beginPath(); c.arc(0,0,15.66,(3600/100/60)*tau-pi/2,tau-pi/2); c.stroke()
 for(let rate=61;rate<100;rate++){
  if(rate%5===0)continue
  const ang=(3600/rate/60)*tau-pi/2
  c.save(); c.rotate(ang+pi/2)
  c.fillRect(-.075,-16.36,.15,.68)
  c.restore()
 }

 // Official 126500LN rates (no 150 numeral — 150, 170, 190 are bold radial bars!)
 const rates=[400,300,240,200,180,160,140,130,120,110,100,90,85,80,75,70,65,60]
 for(const rate of rates){
  const sec=3600/rate
  const ang=(sec/60)*tau-pi/2
  const lbl=String(rate)
  // Large bold outward-pointing triangle on the inner rim
  c.save(); c.rotate(ang+pi/2)
  c.beginPath()
  c.moveTo(-.48,-15.68); c.lineTo(.48,-15.68); c.lineTo(0,-16.64)
  c.closePath(); c.fill()
  c.restore()

  // Large bold wide Daytona numeral on the outer track
  c.save(); c.rotate(ang+pi/2)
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
})

// Glossy black Cerachrom ceramic shader matching submariner.ts's mirror-ceramic look,
// with 3D depressed/recessed platinum-filled tachymeter engravings from the mask gradient!
const daytonaBezelMat=new T.ShaderMaterial({
 uniforms:{mask:{value:daytonaBezelMask},angle:studioAngle,tint:lightColor,photo:reflection,locationMix},
 side:T.DoubleSide,
 vertexShader:`
  centroid varying vec3 N;
  varying vec3 P;
  varying vec2 vUv;
  void main(){
   N=normalMatrix*normal;
   P=(modelViewMatrix*vec4(position,1.)).xyz;
   vUv=uv;
   gl_Position=projectionMatrix*vec4(P,1.);
  }`,
 fragmentShader:`
  centroid varying vec3 N;
  varying vec3 P;
  varying vec2 vUv;
  uniform sampler2D mask,photo;
  uniform float angle,locationMix;
  uniform vec3 tint;
  ${studioBands}
  void main(){
   float m=texture2D(mask,vUv).r;
   // Sample mask gradient to create a true depressed/recessed engraved bevel lip around every numeral & triangle
   float eps=.0009;
   float gx=texture2D(mask,vUv+vec2(eps,0.)).r-texture2D(mask,vUv-vec2(eps,0.)).r;
   float gy=texture2D(mask,vUv+vec2(0.,eps)).r-texture2D(mask,vUv-vec2(0.,eps)).r;
   vec3 n=normalize(N+vec3(gx*.55,gy*.55,0.));
   vec3 v=normalize(-P);
   vec3 r=reflect(-v,n);
   r.xz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*r.xz;
   float x=r.x+.18*r.y, y=r.y-.51*r.x;
   // Mirror-gloss black Cerachrom ceramic reflection (crisp softbox glints + dark obsidian depth)
   float cl=.002+.15*band(x,-.66,.22,.075)+.085*band(y,.78,.22,.09)+.031*band(x,.34,.14,.07)+.02*band(y,-.3,.35,.22);
   vec2 euv=vec2(atan(r.z,r.x)/6.283185+.5,asin(clamp(r.y,-1.,1.))/3.141593+.5);
   vec3 env=textureLod(photo,euv,2.6).rgb;
   env=mix(vec3(dot(env,vec3(.2126,.7152,.0722))),env,.34);
   vec3 ceramic=vec3(.002,.002,.003)+vec3(.94,.96,1.)*cl;
   ceramic=mix(ceramic,ceramic*.45+env*.11,locationMix);
   // Satin platinum-filled recessed engraving with subtle inner wall shadow
   float recessShadow=clamp(1.-.38*(gx-gy),0.62,1.18);
   float platLight=.46+.30*band(x,-.4,.45,.35)+.24*band(y,.4,.45,.35);
   vec3 platinum=vec3(.78,.80,.83)*platLight*recessShadow;
   platinum=mix(platinum,platinum*.72+env*.22,locationMix);
   vec3 col=mix(ceramic,platinum,smoothstep(.09,.64,m));
   gl_FragColor=vec4(col*tint,1.);
   #include <colorspace_fragment>
  }`
})
daytonaBezelMat.userData.shared=true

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
 const lugW=20.0
 const capZ=thickness-2.95 // 8.95 mm

 // 1. Sleek mirror-polished 126500LN Oyster case body & slender curved symmetric lugs
 put(root,polar([
  [.01,0],[halfW*.68,0],[halfW*.84,1.2],[halfW*.96,2.4],[halfW,5.0],[halfW*.985,capZ],[.01,capZ]
 ]),MAT.steelMirror)

 // Slender, tightly tapered Daytona lugs (matching reference wrist shots!)
 const tipOut=lugW/2+2.25
 for(const sy of [-1,1])for(const sx of [-1,1]){
  const lug=groupAt(root)
  const xIn=lugW/2
  // Concave-sleek inward taper so lugs hug the bezel tightly instead of flaring bulky
  const edge=(y:number)=>{
   const t=min(1,y/halfL)
   return T.MathUtils.lerp(halfW-.25,tipOut,pow(t,1.64))
  }
  const top=(y:number)=>{
   const t=min(1,y/halfL)
   return capZ-3.55*pow(t,2.15)-.52*pow(t,14)
  }
  const bot=(y:number)=>{
   const t=min(1,y/halfL)
   return 2.45-1.2*pow(t,2.0)
  }
  // Top mirror-polished lug surface clipped cleanly outside bezel
  put(lug,grid(14,48,(u,v)=>{
   const y=halfL*v
   const rClip=19.22
   const xMin=y<rClip?max(xIn,sqrt(rClip*rClip-y*y)):xIn
   const xOut=max(xMin,edge(y))
   return [sx*T.MathUtils.lerp(xMin,xOut,u),sy*y,top(y)-.18*u*u-.24*pow(u,9)]
  }),MAT.steelMirror)
  // Outer lug flank
  put(lug,grid(10,48,(u,v)=>{
   const y=halfL*v
   return [sx*(edge(y)+.10*sin(pi*u)),sy*y,T.MathUtils.lerp(top(y)-.42,bot(y),u)]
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

 // 2. Integrated sleek crown guards + Triplock crown + screw-down chronograph pushers (±28°)
 for(const sign of [-1,1]){
  const guard=groupAt(root); guard.scale.y=sign
  const shape=new T.Shape()
  shape.moveTo(17.6,2.8); shape.lineTo(20.65,2.8)
  shape.quadraticCurveTo(21.05,2.8,21.05,3.25)
  shape.lineTo(21.05,4.25)
  shape.quadraticCurveTo(21.05,4.78,20.58,5.05)
  shape.bezierCurveTo(19.3,5.8,18.4,7.0,17.2,9.2)
  shape.lineTo(16.2,7.9); shape.closePath()
  put(guard,new T.ExtrudeGeometry(shape,{depth:3.9,bevelSegments:6,bevelSize:.22,bevelThickness:.22,curveSegments:32}),MAT.steelMirror,0,0,3.45)
 }

 // Triplock fluted crown at 3 o'clock
 const crown=groupAt(root,halfW-.35,0,thickness*.47); crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.65,0],[2.65,1.15],[2.98,1.45],[2.98,3.25],[2.62,3.62]],24,.21),MAT.steelMirror)
 put(crown,polar([[2.62,3.58],[2.48,3.68],[2.32,3.72],[0,3.72]]),MAT.flatMirror)
 const stamp=groupAt(crown,0,.22,3.74)
 stamp.scale.z=.42
 appliedCoronet(stamp,1.12,MAT.flatMirror)

 // Screw-down chronograph pushers at ±28° with knurled locking collars (ZYX rotation order!)
 for(const ang of [28*pi/180,-28*pi/180]){
  const pusher=groupAt(root,18.75*cos(ang),18.75*sin(ang),thickness*.47)
  pusher.rotation.order='ZYX'
  pusher.rotation.z=ang; pusher.rotation.y=pi/2
  // Knurled screw-down locking collar
  put(pusher,polar([[.01,0],[2.02,0],[2.37,.26],[2.37,2.07],[2.18,2.29],[1.52,2.29]],28,.16),MAT.steelMirror)
  // Smooth stem + polished cylindrical pusher cap
  put(pusher,polar([[1.64,2.19],[1.64,2.55],[2.05,2.63],[2.13,2.78],[2.13,3.96],[2.05,4.09],[1.93,4.16],[0,4.16]]),MAT.steelMirror)
 }

 // 3. 126500LN High-Gloss Black Cerachrom bezel with thin Oystersteel outer retaining rim & depressed engravings
 const zBez=capZ-.08
 // Thin Oystersteel outer ring framing the glossy black Cerachrom insert
 put(root,polar([
  [19.50,zBez],[19.55,zBez+.65],[19.45,zBez+1.78],[19.16,zBez+2.08],
  [19.04,zBez+2.08],[19.04,zBez+1.82],[15.26,zBez+2.54],[15.20,zBez+2.42],[15.20,zBez+.8]
 ]),MAT.steelMirror)
 // Sloped high-gloss black Cerachrom ceramic insert with bump-depressed platinum tachymeter scale
 const insert=polar([[15.26,zBez+2.56],[19.05,zBez+2.07]])
 const iPos=insert.attributes.position, iUv=insert.attributes.uv
 const rScale=19.12
 for(let i=0;i<iPos.count;i++){
  iUv.setXY(i,iPos.getX(i)/(rScale*2)+.5,iPos.getY(i)/(rScale*2)+.5)
 }
 put(root,insert,daytonaBezelMat)

 // 4. Panda white dial, engraved rehaut, pointed obelisk white-gold indices, Chromalight lume, hands, flat sapphire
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
 put(p,polar([[R*.985,.01],[15.24,2.14]]),inner)

 // Applied 126500LN white-gold hour indices:
 // - 3D sculpted Rolex Coronet at 12
 // - Short markers at 3, 6 and 9 outside the subdials
 // - Signature PENTAGONAL OBELISK batons (flat outer end, POINTED inner chevron tip!) at 1,2,4,5,7,8,10,11!
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i===0){
   const cr=groupAt(holder,0,R*.80,.06)
   appliedCoronet(cr,R*.108,MAT.handMetal)
   continue
  }
  if(i===3||i===6||i===9){
   // Short white-gold marker at 3, 6, 9
   const s=R*.057, rMid=R*.852
   box(holder,MAT.handMetal,0,rMid,.20,s,s*1.78,.38,.055)
   box(holder,MAT.lumeBlue,0,rMid,.39,s*.58,s*1.39,.055,.018)
   continue
  }
  // Pentagonal obelisk index (outer edge at rOut, straight sides, pointed tip at rTip)
  const rOut=R*.898, len=R*.191, hw=R*.031
  const rShoulder=rOut-len*.79, rTip=rOut-len
  slab(holder,[
   [-hw,rOut],[hw,rOut],[hw,rShoulder],[0,rTip],[-hw,rShoulder]
  ],MAT.handMetal,.04,.34,.055)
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
  slab(sh,[[-.12,-.2],[.12,-.2],[.06,3.38],[0,3.62],[-.06,3.38]],MAT.handMetal,.02,.10,.015)
  coin(p,MAT.flatMirror,.37,-.18,.65,sx,sy)
  coin(p,MAT.darkVoid,.106,.47,.04,sx,sy)
 }

 // Polished white-gold Daytona baton hour & minute hands with rectangular counterweight tails & Chromalight lume (~10:10)
 const hour=groupAt(p,0,0,.74,56*pi/180)
 const minute=groupAt(p,0,0,1.14,-51*pi/180)
 for(const hand of [hour,minute]){
  const length=hand===hour?8.65:13.2, half=hand===hour?.47:.39
  const split=hand===hour?3.95:6.55
  slab(hand,[[-half,-2.53],[half,-2.53],[half,length-.24],[0,length],[-half,length-.24]],MAT.handMetal,0,.14,.043)
  box(hand,MAT.steelMirror,0,(split-2.53)/2,.16,half*.62,split+2.45,.05,.012)
  box(hand,MAT.lumeBlue,0,(length+split-.24)/2,.164,half*1.08,length-split-.32,.042,.01)
 }

 // Park the chronograph clear of the dial signatures.
 const chrono=groupAt(p,0,0,1.54,2.18)
 box(chrono,MAT.handMetal,0,R*.28,.05,R*.009,R*1.24,.075,.012)
 slab(chrono,[[-.17,R*.76],[0,R*.93],[.17,R*.76],[0,R*.71]],MAT.handMetal,.02,.08,.012)
 slab(chrono,[[-.22,-R*.18],[-.25,-R*.30],[0,-R*.38],[.25,-R*.30],[.22,-R*.18]],MAT.handMetal,.02,.09,.015)
 coin(p,MAT.handMetal,R*.054,.46,1.18)
 coin(p,MAT.handMetal,R*.032,1.64,.07)
 coin(p,MAT.darkVoid,R*.012,1.71,.025)

 // Flat sapphire crystal (no Cyclops)
 put(p,polar([[15.24,2.10],[15.24,2.46],[15.14,2.60],[15.08,2.62],[0,2.62]]),MAT.crystal).renderOrder=1

 // 5. Oyster 3-link bracelet with mirror-polished center links (PCL) & brushed outer links
 const bracelet=groupAt(root)
 bracelet.scale.x=lugW/20.91
 oyster(bracelet,a,b,true,halfL-.75,2.12)

 return root
}
