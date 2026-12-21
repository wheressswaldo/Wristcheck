import * as T from 'three'
import {MAT,tau,canvasTex,grid,polar,put,groupAt,box,coin,wire,wristCurve} from './watch-kit.ts'

const {sin,cos,PI:pi,pow,abs,min,atan2}=Math

export interface DatejustSpec {
 size: 36|41
 width: number
 lugToLug: number
 thickness: number
 bezelOD: number
 dialRadius: number
 lugW: number
 claspW: number
 hasFiveMinNums: boolean
}

// Photo-calibrated Rolex Datejust 36 (126234) & 41 (126334)
// Measured against official 126234 photo: slim ~2.15mm fluted bezel, large 30.2mm dial (R=15.1) on 36mm!
export const DATEJUST_SPECS:Record<'36'|'41',DatejustSpec>={
 '36':{size:36,width:36.0,lugToLug:43.4,thickness:11.6,bezelOD:34.9,dialRadius:15.1,lugW:20.0,claspW:15.5,hasFiveMinNums:false},
 '41':{size:41,width:39.6,lugToLug:47.5,thickness:11.7,bezelOD:38.5,dialRadius:16.8,lugW:21.0,claspW:16.0,hasFiveMinNums:true}
}

const djDialCache=new Map<number,T.Material>()
function getDjDial(spec:DatejustSpec){
 if(djDialCache.has(spec.size))return djDialCache.get(spec.size)!
 const R=spec.dialRadius, S=2048, half=S/2, sc=half/(R*1.03)
 const tex=canvasTex(S,S,c=>{
  c.translate(half,half); c.scale(sc,sc)
  // Bright metallic sunburst blue Rolex dial (rich luminous azure with conical sunburst rays)
  const grad=c.createRadialGradient(-R*.12,-R*.12,0,0,0,R*1.05)
  grad.addColorStop(0,'#4682be')
  grad.addColorStop(.48,'#20548e')
  grad.addColorStop(1,'#0f2d56')
  c.fillStyle=grad; c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)

  // Smooth conical sunburst rays
  for(let i=0;i<360;i++){
   const ang=(i/360)*tau
   const sheen=pow(abs(cos(ang*2-.82)),4.5)*.30
   c.strokeStyle=`rgba(195,230,255,${.02+sheen})`
   c.lineWidth=.14
   c.beginPath(); c.moveTo(0,0); c.lineTo(cos(ang)*R*1.04,sin(ang)*R*1.04); c.stroke()
  }

  // Outer railroad/baton minute track
  c.fillStyle='#f2f6fc'
  for(let i=0;i<60;i++){
   if(i>=28&&i<=32)continue
   c.save(); c.rotate(i*pi/30)
   const major=i%5===0
   if(major&&spec.hasFiveMinNums&&i!==0&&i!==30){
    c.font='600 100px Arial,sans-serif'; c.textAlign='center'; c.textBaseline='middle'
    c.save(); c.translate(0,-R*.928); c.scale(.0052,.0052); c.fillText(String(i),0,0); c.restore()
   }else{
    c.fillRect(major?-.055:-.030,-R*.968,major?.11:.060,major?.62:.42)
   }
   c.restore()
  }

  // Dedicated Datejust dial typography matching official 126234 / 126334 photo:
  c.fillStyle='#f4f7fc'; c.textAlign='center'; c.textBaseline='middle'
  function txt(str:string,y:number,w:number,h:number,font:string,x=0){
   c.save(); c.font=font; c.translate(x,y)
   c.scale(w/c.measureText(str).width,h/72); c.fillText(str,0,0); c.restore()
  }
  txt('R O L E X',-R*.40,R*.36,R*.064,'600 100px "Times New Roman",Georgia,serif')
  txt('OYSTER  PERPETUAL',-R*.31,R*.56,R*.034,'500 100px Arial,Helvetica,sans-serif')
  txt('D A T E J U S T',-R*.235,R*.35,R*.040,'500 100px "Times New Roman",Georgia,serif')
  txt('SUPERLATIVE CHRONOMETER',R*.445,R*.52,R*.027,'500 100px Arial,Helvetica,sans-serif')
  txt('OFFICIALLY CERTIFIED',R*.50,R*.41,R*.027,'500 100px Arial,Helvetica,sans-serif')
  for(const sign of [-1,1]){
   c.save(); c.rotate(-sign*.105)
   txt(sign<0?'SWISS':'MADE',R*.93,R*.115,R*.026,'600 100px Arial,sans-serif')
   c.restore()
  }
 })
 const m=new T.MeshStandardMaterial({map:tex,roughness:.36,metalness:.30,envMapIntensity:.68})
 m.userData.shared=true
 djDialCache.set(spec.size,m)
 return m
}

// Parallax 2.5x magnifying Cyclops date lens with Rolex wide open-aperture '28' and recessed aperture border
const djDateTex=canvasTex(512,384,c=>{
 const g=c.createLinearGradient(0,0,0,384)
 g.addColorStop(0,'#7e828e'); g.addColorStop(.16,'#e8eaee'); g.addColorStop(1,'#ffffff')
 c.fillStyle=g; c.fillRect(0,0,512,384)
 c.strokeStyle='#1b2e4c'; c.lineWidth=14; c.strokeRect(7,7,498,370)
 c.fillStyle='#0b0c0f'; c.font='500 245px "Trebuchet MS",Arial,sans-serif'
 c.textAlign='center'; c.textBaseline='middle'
 c.save(); c.translate(256,204); c.scale(1.24,1.02); c.fillText('28',0,0); c.restore()
})
const djCyclopsMat=new T.ShaderMaterial({
 uniforms:{stamp:{value:djDateTex}},
 vertexShader:`
  varying vec2 coord;
  varying vec3 eye;
  void main(){
   coord=position.xy;
   eye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
 fragmentShader:`
  varying vec2 coord;
  varying vec3 eye;
  uniform sampler2D stamp;
  void main(){
   vec2 p=coord*(1.+.009*dot(coord,coord))-eye.xy/max(.23*length(eye),eye.z)*1.15;
   vec2 q=p/vec2(4.2,2.95)+.5;
   float edge=max(abs(q.x-.5),abs(q.y-.5));
   vec3 col=mix(texture2D(stamp,q).rgb,vec3(.08,.22,.42),smoothstep(.482,.50,edge));
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`
})
djCyclopsMat.userData.shared=true

// Slim, crisp 72-facet radial Rolex white-gold fluted bezel (~2.15mm radial width, matching official photo!)
function buildFlutedBezel(parent:T.Object3D,spec:DatejustSpec){
 const bOut=spec.bezelOD/2
 const bIn=spec.dialRadius*1.01
 const zBase=spec.thickness-2.65
 const zTop=spec.thickness-.32
 const flutes=72
 const positions:number[]=[], normals:number[]=[]
 function tri(a:[number,number,number],b:[number,number,number],c:[number,number,number]){
  const va=new T.Vector3(...a), vb=new T.Vector3(...b), vc=new T.Vector3(...c)
  const n=vb.clone().sub(va).cross(vc.clone().sub(va)).normalize()
  positions.push(...a,...b,...c)
  normals.push(n.x,n.y,n.z,n.x,n.y,n.z,n.x,n.y,n.z)
 }
 for(let i=0;i<flutes;i++){
  const a0=(i/flutes)*tau
  const aMid=((i+.5)/flutes)*tau
  const a1=((i+1)/flutes)*tau
  const zValley=zTop-.42
  const zPeak=zTop+.04
  const o0:[number,number,number]=[sin(a0)*bOut,cos(a0)*bOut,zBase+.30]
  const oM:[number,number,number]=[sin(aMid)*bOut,cos(aMid)*bOut,zBase+.68]
  const o1:[number,number,number]=[sin(a1)*bOut,cos(a1)*bOut,zBase+.30]
  const i0:[number,number,number]=[sin(a0)*bIn,cos(a0)*bIn,zValley]
  const iM:[number,number,number]=[sin(aMid)*bIn,cos(aMid)*bIn,zPeak]
  const i1:[number,number,number]=[sin(a1)*bIn,cos(a1)*bIn,zValley]
  tri(o0,oM,iM); tri(o0,iM,i0)
  tri(oM,o1,i1); tri(oM,i1,iM)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 put(parent,g,MAT.steelMirror)
 // Clean outer bezel seating ring & inner crystal retaining lip
 put(parent,polar([[bOut+.08,zBase],[bOut+.08,zBase+.38],[bOut-.04,zBase+.44]]),MAT.steelMirror)
 put(parent,polar([[bIn+.12,zTop-.10],[bIn,zTop-.08],[bIn,zBase+.25]]),MAT.steelMirror)
}

// Gap-free 5-link Rolex Jubilee bracelet:
// Curved solid 5-link end-link starts deep under the bezel (y = bezelR - 3.5) and spans lugW + 0.4mm
// flush into the solid inner lug walls so ZERO skin gap ever appears from any angle!
function buildJubilee(root:T.Group,spec:DatejustSpec,a:number,b:number){
 const halfL=spec.lugToLug/2
 const bOut=spec.bezelOD/2
 const capZ=spec.thickness-2.85
 for(const sign of [-1,1]){
  const p=groupAt(root); p.rotation.z=sign<0?pi:0
  const curve=wristCurve(a,b,halfL-.2,2.8,1.65)
  const len=curve.getLength()
  const at=(s:number)=>curve.getPointAt(T.MathUtils.clamp(s/len,0,1))

  // Solid 5-link curved Jubilee end-link starting deep under the bezel and hugging flush between lugs!
  const elStartY=bOut-3.5
  const elEndY=halfL+.25
  const totalW0=spec.lugW+.35
  const ow0=totalW0*.26, cw0=totalW0*.158
  for(const row of [-2,-1,0,1,2]){
   const isOuter=abs(row)===2
   const xPos=isOuter?(Math.sign(row)*(cw0*1.5+ow0*.5+.02)):(row*(cw0+.02))
   const w=isOuter?ow0:cw0
   // Smoothly curved top surface from lug deck height down to first articulating link
   const topSurf=grid(8,24,(u,v)=>{
    const y=T.MathUtils.lerp(elStartY,elEndY,v)
    const z=T.MathUtils.lerp(capZ-.55,4.15,pow(v,1.45))+(isOuter?0:.22)
    return [xPos+(u-.5)*w,y,z]
   })
   put(p,topSurf,isOuter?MAT.steelBrushedV:MAT.steelMirror)
   // Solid 3D end-link core filling completely down to wrist clearance (zero see-through gaps!)
   box(p,isOuter?MAT.steelBrushedV:MAT.steelMirror,xPos,(elStartY+elEndY)*.5,3.5,w,elEndY-elStartY,3.4,isOuter?.35:.65)
  }

  // Articulating semi-circular 5-link Jubilee rows around the wrist (gap-free staggered half-links)
  const pitch=3.35
  const n=Math.max(10,Math.round(len/pitch)), step=len/n
  for(const row of [-2,-1,0,1,2]){
   const isOuter=abs(row)===2
   const stagger=isOuter?0:(row===0?.50:.25)
   for(let i=-1;i<n;i++){
    const s0=Math.max(0,(i+stagger)*step), s1=min(len,(i+1+stagger)*step)
    if(s1-s0<.25)continue
    const from=at(s0), to=at(s1)
    const mid=from.clone().lerp(to,.5)
    const h=from.distanceTo(to)
    const taper=min(1,s0/42)
    const totalW=T.MathUtils.lerp(spec.lugW,spec.claspW,taper)
    const outerW=totalW*.26, centerW=totalW*.156
    const xPos=isOuter?(Math.sign(row)*(centerW*1.5+outerW*.5+.04)):(row*(centerW+.03))
    const w=isOuter?outerW:centerW
    const o=groupAt(p,xPos,mid.y,mid.z+(isOuter?0:.14))
    o.rotation.x=atan2(to.z-from.z,to.y-from.y)
    box(o,isOuter?MAT.steelBrushedV:MAT.steelMirror,0,0,0,w,Math.max(.35,h-.06),isOuter?2.6:2.85,isOuter?.50:Math.min(1.0,h*.35))
   }
  }
 }
}

export function datejust(a:number,b:number,size:'36'|'41'){
 const spec=DATEJUST_SPECS[size]
 const root=new T.Group()
 const R=spec.dialRadius, halfW=spec.width/2, halfL=spec.lugToLug/2

 // 1. Slim, solid Oyster case body & slender mirror-polished lugs WITH solid inner walls
 const capZ=spec.thickness-2.85
 put(root,polar([
  [.01,0],[halfW*.68,0],[halfW*.84,1.2],[halfW*.96,2.4],[halfW,4.9],[halfW*.985,capZ],[.01,capZ]
 ]),MAT.steelMirror)

 const tipOuter=spec.lugW/2+2.10
 for(const sy of [-1,1])for(const sx of [-1,1]){
  const lug=groupAt(root)
  const xIn=spec.lugW/2
  const edge=(y:number)=>T.MathUtils.lerp(halfW,tipOuter,pow(min(1,y/halfL),1.55))
  const top=(y:number)=>{
   const t=min(1,y/halfL)
   return capZ-4.2*pow(t,2.1)-.55*pow(t,14)
  }
  const bot=(y:number)=>{
   const t=min(1,y/halfL)
   return 2.4-1.2*pow(t,2.0)
  }
  // Top lug surface clipped cleanly outside bezel
  put(lug,grid(14,48,(u,v)=>{
   const y=halfL*v
   const rClip=spec.bezelOD/2-.3
   const xMin=y<rClip?Math.max(xIn,Math.sqrt(rClip*rClip-y*y)):xIn
   const xOut=Math.max(xMin,edge(y))
   return [sx*T.MathUtils.lerp(xMin,xOut,u),sy*y,top(y)-.18*u*u]
  }),MAT.steelMirror)
  // Outer lug flank
  put(lug,grid(10,48,(u,v)=>{
   const y=halfL*v
   return [sx*(edge(y)+.12*sin(pi*u)),sy*y,T.MathUtils.lerp(top(y)-.18,bot(y),u)]
  }),MAT.steelMirror)
  // SOLID inner lug wall at x = ±lugW/2 (eliminates all see-through gaps beside the end-link!)
  put(lug,grid(4,48,(u,v)=>{
   const y=halfL*v
   return [sx*xIn,sy*y,T.MathUtils.lerp(bot(y),top(y),u)]
  }),MAT.steelMirror)
  // Underside of lug
  put(lug,grid(8,48,(u,v)=>{
   const y=halfL*v
   return [sx*T.MathUtils.lerp(xIn,edge(y),u),sy*y,bot(y)]
  }),MAT.steelMirror)
  // Lug tip cap
  put(lug,grid(8,6,(u,v)=>[sx*T.MathUtils.lerp(xIn,tipOuter,u),sy*halfL,T.MathUtils.lerp(top(halfL)-.18,bot(halfL),v)]),MAT.steelMirror)
 }

 // Twinlock fluted crown at 3 o'clock
 const crown=groupAt(root,halfW-.25,0,spec.thickness*.48); crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.15,0],[2.45,.45],[2.45,2.2],[2.1,2.6],[.01,2.7]],24,.20),MAT.steelMirror)

 // 2. Slim 72-facet straight radial white-gold fluted bezel
 buildFlutedBezel(root,spec)

 // 3. Bright blue sunburst dial, bold applied coronet & Chromalight batons, hands, 2.5x Cyclops
 const dialZ=spec.thickness-2.50
 const p=groupAt(root,0,0,dialZ)
 put(p,new T.CircleGeometry(R*1.03,256),getDjDial(spec)).receiveShadow=true
 put(p,polar([[R*.985,.01],[R*1.012,2.18]]),MAT.steelMirror)

 // Bold applied white-gold Chromalight baton hour indices (matching official 126234 proportions!)
 for(let i=0;i<12;i++){
  if(i===3)continue
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i===0){
   // Sculpted 3D applied white-gold Rolex Coronet at 12 o'clock (solid tapered rays + pearls + oval base)
   const cr=groupAt(holder,0,R*.765,.06)
   const sc=R*.082
   for(let j=-2;j<=2;j++){
    const tipY=(1.02-j*j*.11)*sc
    const tipX=(j*.40)*sc
    const baseL=(j*.145-.082)*sc, baseR=(j*.145+.082)*sc, baseY=-.62*sc
    const ray=new T.Shape()
    ray.moveTo(baseL,baseY); ray.lineTo(tipX,tipY); ray.lineTo(baseR,baseY); ray.closePath()
    put(cr,new T.ExtrudeGeometry(ray,{depth:.26,bevelEnabled:true,bevelThickness:.04,bevelSize:.03,bevelSegments:2}),MAT.steelMirror)
    coin(cr,MAT.steelMirror,.115*sc,.02,.32,tipX,tipY)
   }
   // Solid sculpted oval crown base with dark recessed inner oval
   const baseOval=new T.Shape()
   baseOval.absellipse(0,-.68*sc,.44*sc,.26*sc,0,tau,false,0)
   const innerHole=new T.Path()
   innerHole.absellipse(0,-.72*sc,.27*sc,.10*sc,0,tau,true,0)
   baseOval.holes.push(innerHole)
   put(cr,new T.ExtrudeGeometry(baseOval,{depth:.26,bevelEnabled:true,bevelThickness:.04,bevelSize:.03,bevelSegments:2}),MAT.steelMirror)
   continue
  }
  const len=i===6?R*.185:R*.235
  const w=R*.086
  box(holder,MAT.steelMirror,0,R*.755,.22,w,len,.42,.06)
  box(holder,MAT.lume,0,R*.755,.43,w*.60,len*.80,.06,.02)
 }

 // Bold polished Rolex baton hands (~10:10)
 const hour=groupAt(p,0,0,.74,58*pi/180)
 box(hour,MAT.steelMirror,0,R*.24,.08,R*.078,R*.56,.16,.035)
 box(hour,MAT.lume,0,R*.28,.165,R*.042,R*.40,.045,.012)

 const minute=groupAt(p,0,0,1.16,-60*pi/180)
 box(minute,MAT.steelMirror,0,R*.39,.08,R*.062,R*.87,.15,.03)
 box(minute,MAT.lume,0,R*.43,.16,R*.034,R*.66,.045,.012)

 const seconds=groupAt(p,0,0,1.56,2.45)
 box(seconds,MAT.steelMirror,0,R*.32,.05,R*.015,R*1.08,.08,.015)
 coin(p,MAT.steelMirror,R*.062,.46,1.20)

 // Flat sapphire crystal
 put(p,new T.CircleGeometry(R*1.012,256),MAT.crystal,0,0,2.45).renderOrder=1

 // 2.5x parallax Cyclops lens dome at 3 o'clock with subtle bright optical rim
 const dateX=R*.685
 const lens=groupAt(p,dateX,0,2.47)
 const lw=R*.205, lh=R*.162
 const dome=grid(96,28,(u,v)=>{
  const t=u*tau, k=sin(v*pi/2)
  return [lw*k*Math.sign(cos(t))*pow(abs(cos(t)),.64),lh*k*Math.sign(sin(t))*pow(abs(sin(t)),.64),1.05*cos(v*pi/2)]
 })
 const ap=new T.Shape()
 for(let i=0;i<96;i++){
  const j=28*97+i
  const x=dome.attributes.position.getX(j), y=dome.attributes.position.getY(j)
  if(i===0)ap.moveTo(x,y); else ap.lineTo(x,y)
 }
 put(lens,new T.ShapeGeometry(ap),djCyclopsMat)
 put(lens,dome,MAT.crystal).renderOrder=2

 // 4. Gap-free 5-link Jubilee bracelet
 buildJubilee(root,spec,a,b)

 return root
}
