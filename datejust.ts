import * as T from 'three'
import {MAT,tau,canvasTex,grid,polar,put,groupAt,box,coin,wire,wristCurve} from './watch-kit.ts'

const {sin,cos,PI:pi,pow,abs,min,atan2}=Math

export interface DatejustSpec {
 size: 36|41
 width: number       // caliper diameter
 lugToLug: number
 thickness: number
 bezelOD: number
 dialRadius: number
 lugW: number
 claspW: number
 hasFiveMinNums: boolean
}

// Photo-calibrated Rolex Datejust 36 (126234) & 41 (126334)
export const DATEJUST_SPECS:Record<'36'|'41',DatejustSpec>={
 '36':{size:36,width:36.0,lugToLug:43.4,thickness:11.6,bezelOD:35.4,dialRadius:14.2,lugW:20.0,claspW:15.5,hasFiveMinNums:false},
 '41':{size:41,width:39.6,lugToLug:47.5,thickness:11.7,bezelOD:39.0,dialRadius:15.9,lugW:21.0,claspW:16.0,hasFiveMinNums:true}
}

const djDialCache=new Map<number,T.Material>()
function getDjDial(spec:DatejustSpec){
 if(djDialCache.has(spec.size))return djDialCache.get(spec.size)!
 const R=spec.dialRadius, S=2048, half=S/2, sc=half/(R*1.03)
 const tex=canvasTex(S,S,c=>{
  c.translate(half,half); c.scale(sc,sc)
  // Bright metallic azure/royal blue Rolex sunburst dial (matching official 126234 photo!)
  const grad=c.createRadialGradient(-R*.15,-R*.15,0,0,0,R*1.05)
  grad.addColorStop(0,'#3b78b8')
  grad.addColorStop(.45,'#1d508c')
  grad.addColorStop(1,'#0d2a52')
  c.fillStyle=grad; c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)

  // Fine sunburst conical light sheen
  for(let i=0;i<360;i++){
   const ang=(i/360)*tau
   const sheen=pow(abs(cos(ang*2-.85)),5)*.28
   c.strokeStyle=`rgba(185,222,255,${.025+sheen})`
   c.lineWidth=.14
   c.beginPath(); c.moveTo(0,0); c.lineTo(cos(ang)*R*1.04,sin(ang)*R*1.04); c.stroke()
  }

  // Outer minute track (plain fine ticks on DJ 36, 5-minute numerals on DJ 41)
  c.fillStyle='#f2f6fc'
  for(let i=0;i<60;i++){
   if(i>=28&&i<=32)continue
   c.save(); c.rotate(i*pi/30)
   const major=i%5===0
   if(major&&spec.hasFiveMinNums&&i!==0&&i!==30){
    c.font='600 100px Arial,sans-serif'; c.textAlign='center'; c.textBaseline='middle'
    c.save(); c.translate(0,-R*.925); c.scale(.0052,.0052); c.fillText(String(i),0,0); c.restore()
   }else{
    c.fillRect(major?-.055:-.032,-R*.965,major?.11:.064,major?.62:.42)
   }
   c.restore()
  }

  // Dedicated Datejust dial typography matching official 126234 / 126334 photo:
  // - Delicate wide-tracked serif ROLEX under the applied coronet
  // - Airy light-weight wide-tracked sans-serif OYSTER PERPETUAL (wider than ROLEX)
  // - Classic fine SERIF DATEJUST (distinct from Submariner's sans-serif)
  // - Compact, fine-stroke SUPERLATIVE CHRONOMETER / OFFICIALLY CERTIFIED
  c.fillStyle='#f4f7fc'; c.textAlign='center'; c.textBaseline='middle'
  function txt(str:string,y:number,w:number,h:number,font:string,x=0){
   c.save(); c.font=font; c.translate(x,y)
   c.scale(w/c.measureText(str).width,h/72); c.fillText(str,0,0); c.restore()
  }
  txt('R O L E X',-R*.40,R*.36,R*.066,'600 100px "Times New Roman",Georgia,serif')
  txt('OYSTER  PERPETUAL',-R*.31,R*.56,R*.034,'500 100px Arial,Helvetica,sans-serif')
  txt('D A T E J U S T',-R*.235,R*.35,R*.040,'500 100px "Times New Roman",Georgia,serif')
  txt('SUPERLATIVE CHRONOMETER',R*.445,R*.54,R*.028,'500 100px Arial,Helvetica,sans-serif')
  txt('OFFICIALLY CERTIFIED',R*.50,R*.42,R*.028,'500 100px Arial,Helvetica,sans-serif')
  for(const sign of [-1,1]){
   c.save(); c.rotate(-sign*.105)
   txt(sign<0?'SWISS':'MADE',R*.93,R*.115,R*.026,'600 100px Arial,sans-serif')
   c.restore()
  }
 })
 const m=new T.MeshStandardMaterial({map:tex,roughness:.36,metalness:.32,envMapIntensity:.68})
 m.userData.shared=true
 djDialCache.set(spec.size,m)
 return m
}

// Parallax 2.5x magnifying Cyclops date lens with Rolex's wide open-aperture date wheel font
const djDateTex=canvasTex(512,384,c=>{
 const g=c.createLinearGradient(0,0,0,384)
 g.addColorStop(0,'#82848e'); g.addColorStop(.18,'#e6e8ec'); g.addColorStop(1,'#ffffff')
 c.fillStyle=g; c.fillRect(0,0,512,384)
 c.fillStyle='#0b0c0f'; c.font='500 250px "Trebuchet MS",Arial,sans-serif'
 c.textAlign='center'; c.textBaseline='middle'
 c.save(); c.translate(256,204); c.scale(1.26,1.02); c.fillText('28',0,0); c.restore()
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
   vec2 p=coord*(1.+.009*dot(coord,coord))-eye.xy/max(.23*length(eye),eye.z)*1.2;
   vec2 q=p/vec2(4.4,3.1)+.5;
   float edge=max(abs(q.x-.5),abs(q.y-.5));
   vec3 col=mix(texture2D(stamp,q).rgb,vec3(.04,.10,.22),smoothstep(.47,.50,edge));
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`
})
djCyclopsMat.userData.shared=true

// 72-facet crisp straight radial Rolex white-gold fluted bezel (flat faceted wedges, NOT wavy!)
function buildFlutedBezel(parent:T.Object3D,spec:DatejustSpec){
 const bOut=spec.bezelOD/2
 const bIn=spec.dialRadius*1.01
 const zBase=spec.thickness-2.75
 const zTop=spec.thickness-.32
 const flutes=72
 const positions:number[]=[], normals:number[]=[]
 function tri(a:[number,number,number],b:[number,number,number],c:[number,number,number]){
  const va=new T.Vector3(...a), vb=new T.Vector3(...b), vc=new T.Vector3(...c)
  const n=vb.clone().sub(va).cross(vc.clone().sub(va)).normalize()
  positions.push(...a,...b,...c)
  normals.push(n.x,n.y,n.z,n.x,n.y,n.z,n.x,n.y,n.z)
 }
 // Build 72 crisp flat-faceted triangular roof prisms radiating cleanly around the bezel
 for(let i=0;i<flutes;i++){
  const a0=(i/flutes)*tau
  const aMid=((i+.5)/flutes)*tau
  const a1=((i+1)/flutes)*tau
  const zValley=zTop-.55
  const zPeak=zTop+.05
  // Outer edge at base & inner edge at crystal
  const o0:[number,number,number]=[sin(a0)*bOut,cos(a0)*bOut,zBase+.35]
  const oM:[number,number,number]=[sin(aMid)*bOut,cos(aMid)*bOut,zBase+.78]
  const o1:[number,number,number]=[sin(a1)*bOut,cos(a1)*bOut,zBase+.35]
  const i0:[number,number,number]=[sin(a0)*bIn,cos(a0)*bIn,zValley]
  const iM:[number,number,number]=[sin(aMid)*bIn,cos(aMid)*bIn,zPeak]
  const i1:[number,number,number]=[sin(a1)*bIn,cos(a1)*bIn,zValley]
  // Left wedge facet (flat normal!)
  tri(o0,oM,iM); tri(o0,iM,i0)
  // Right wedge facet (opposing flat normal -> alternating bright/dark Rolex flute sparkle!)
  tri(oM,o1,i1); tri(oM,i1,iM)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 put(parent,g,MAT.steelMirror)
 // Clean outer bezel seating ring & inner crystal retaining lip
 put(parent,polar([[bOut+.06,zBase],[bOut+.06,zBase+.40],[bOut-.05,zBase+.45]]),MAT.steelMirror)
 put(parent,polar([[bIn+.10,zTop-.15],[bIn,zTop-.12],[bIn,zBase+.3]]),MAT.steelMirror)
}

// Authentic 5-link Rolex Jubilee bracelet:
// Starts RIGHT AT THE BEZEL with a curved 5-link Jubilee end-link (NO slab block!),
// using rounded D-shaped semi-circular links (2 satin outer + 3 mirror-polished center links).
function buildJubilee(root:T.Group,spec:DatejustSpec,a:number,b:number){
 const halfL=spec.lugToLug/2
 const bOut=spec.bezelOD/2
 for(const sign of [-1,1]){
  const p=groupAt(root); p.rotation.z=sign<0?pi:0
  // Start Jubilee right under the bezel edge so the 5-link end-link hugs the case!
  const startY=bOut-.4
  const curve=wristCurve(a,b,halfL-.5,2.4,1.65)
  const len=curve.getLength()
  const at=(s:number)=>curve.getPointAt(T.MathUtils.clamp(s/len,0,1))

  // Curved 5-piece Jubilee solid end-link bridging from the bezel edge to the lug tips
  const elLen=halfL-startY+.2
  const elMidY=(startY+halfL)*.5
  const totalW0=spec.lugW-.15
  const ow0=totalW0*.26, cw0=totalW0*.155
  for(const row of [-2,-1,0,1,2]){
   const isOuter=abs(row)===2
   const xPos=isOuter?(Math.sign(row)*(cw0*1.5+ow0*.5+.05)):(row*(cw0+.03))
   const w=isOuter?ow0:cw0
   const zOff=isOuter?4.6:4.85
   // Split end link into 2 tight semi-circular rows so it matches the Jubilee pattern seamlessly
   for(let k=0;k<2;k++){
    const ly=startY+(k+.5)*(elLen/2)
    box(p,isOuter?MAT.steelBrushedV:MAT.steelMirror,xPos,ly,zOff-k*.75,w,elLen/2-.12,2.7,isOuter?.45:.85)
   }
  }

  // Articulating semi-circular 5-link Jubilee rows around the wrist
  const pitch=3.35
  const n=Math.max(10,Math.round(len/pitch)), step=len/n
  for(const row of [-2,-1,0,1,2]){
   const isOuter=abs(row)===2
   const stagger=isOuter?0:(row===0?.50:.25)
   for(let i=0;i<n;i++){
    const s=i*step+stagger*step
    if(s>=len-.1)break
    const from=at(s), to=at(s+step)
    const mid=from.clone().lerp(to,.5)
    const h=from.distanceTo(to)
    const taper=min(1,s/42)
    const totalW=T.MathUtils.lerp(spec.lugW,spec.claspW,taper)
    const outerW=totalW*.26, centerW=totalW*.155
    const xPos=isOuter?(Math.sign(row)*(centerW*1.5+outerW*.5+.05)):(row*(centerW+.03))
    const w=isOuter?outerW:centerW
    const o=groupAt(p,xPos,mid.y,mid.z+(isOuter?0:.14))
    o.rotation.x=atan2(to.z-from.z,to.y-from.y)
    // Rounded semi-circular link profile!
    box(o,isOuter?MAT.steelBrushedV:MAT.steelMirror,0,0,0,w,h-.08,isOuter?2.6:2.85,isOuter?.55:1.05)
   }
  }
 }
}

export function datejust(a:number,b:number,size:'36'|'41'){
 const spec=DATEJUST_SPECS[size]
 const root=new T.Group()
 const R=spec.dialRadius, halfW=spec.width/2, halfL=spec.lugToLug/2

 // 1. Slim, graceful photo-fitted Oyster case body & slender mirror-polished lugs
 // Measured from official 126234 photo: lug tip sits at halfW = lugW/2 + 2.2mm (NOT bloated!)
 const capZ=spec.thickness-2.95
 put(root,polar([
  [.01,0],[halfW*.68,0],[halfW*.84,1.2],[halfW*.96,2.4],[halfW,4.9],[halfW*.985,capZ],[.01,capZ]
 ]),MAT.steelMirror)

 // Slender curved polished Oyster dress lugs (fitted directly to measured 126234 profile!)
 const tipOuter=spec.lugW/2+2.15
 for(const sy of [-1,1])for(const sx of [-1,1]){
  const lug=groupAt(root)
  const xIn=spec.lugW/2
  // Smooth convex curve from (y=0, x=halfW) tapering cleanly to (y=halfL, x=tipOuter)
  const edge=(y:number)=>{
   const t=min(1,y/halfL)
   return T.MathUtils.lerp(halfW,tipOuter,pow(t,1.55))
  }
  const top=(y:number)=>capZ-.011*Math.max(0,y-5)**2
  const bot=(y:number)=>2.6-.0085*Math.max(0,y-4)**2
  // Clip inner edge outside the circular bezel so lugs never intrude under the dial
  put(lug,grid(14,48,(u,v)=>{
   const y=halfL*v
   const rClip=spec.bezelOD/2-.3
   const xMin=y<rClip?Math.max(xIn,Math.sqrt(rClip*rClip-y*y)):xIn
   const xOut=Math.max(xMin,edge(y))
   const x=T.MathUtils.lerp(xMin,xOut,u)
   return [sx*x,sy*y,top(y)-.18*u*u]
  }),MAT.steelMirror)
  put(lug,grid(10,48,(u,v)=>{
   const y=halfL*v
   return [sx*(edge(y)+.12*sin(pi*u)),sy*y,T.MathUtils.lerp(top(y)-.18,bot(y),u)]
  }),MAT.steelMirror)
  // Clean lug tip cap
  put(lug,grid(8,6,(u,v)=>[sx*T.MathUtils.lerp(xIn,tipOuter,u),sy*halfL,T.MathUtils.lerp(top(halfL)-.18,bot(halfL),v)]),MAT.steelMirror)
 }

 // Twinlock fluted crown at 3 o'clock
 const crown=groupAt(root,halfW-.25,0,spec.thickness*.48); crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[2.15,0],[2.45,.45],[2.45,2.2],[2.1,2.6],[.01,2.7]],24,.20),MAT.steelMirror)

 // 2. 72-facet straight radial white-gold fluted bezel
 buildFlutedBezel(root,spec)

 // 3. Bright blue sunburst dial, applied coronet, Chromalight batons, hands, 2.5x Cyclops
 const dialZ=spec.thickness-2.55
 const p=groupAt(root,0,0,dialZ)
 put(p,new T.CircleGeometry(R*1.03,256),getDjDial(spec)).receiveShadow=true
 put(p,polar([[R*.985,.01],[R*1.015,2.2]]),MAT.steelMirror)

 // Applied Chromalight baton hour indices (coronet at 12, Cyclops date at 3)
 for(let i=0;i<12;i++){
  if(i===3)continue
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i===0){
   for(let j=-2;j<=2;j++){
    const a2=-j*.26
    box(holder,MAT.steelMirror,j*.25,R*.77,.24,.15,1.32,.22,.03).rotation.z=a2
    coin(holder,MAT.steelMirror,.14,.22,.22,j*.42,R*.825-abs(j)*.07)
   }
   wire(holder,MAT.steelMirror,.46,.10,.24,0,R*.715)
   continue
  }
  const len=i===6?R*.16:R*.215
  const w=R*.058
  box(holder,MAT.steelMirror,0,R*.76,.20,w,len,.36,.045)
  box(holder,MAT.lume,0,R*.76,.38,w*.56,len*.78,.05,.015)
 }

 // Slender polished baton hands (~10:10)
 const hour=groupAt(p,0,0,.72,58*pi/180)
 box(hour,MAT.steelMirror,0,R*.23,.08,R*.064,R*.54,.15,.03)
 box(hour,MAT.lume,0,R*.27,.16,R*.032,R*.38,.04,.01)

 const minute=groupAt(p,0,0,1.14,-60*pi/180)
 box(minute,MAT.steelMirror,0,R*.38,.08,R*.050,R*.86,.14,.028)
 box(minute,MAT.lume,0,R*.42,.155,R*.024,R*.66,.04,.01)

 const seconds=groupAt(p,0,0,1.54,2.45)
 box(seconds,MAT.steelMirror,0,R*.32,.05,R*.013,R*1.08,.07,.015)
 coin(p,MAT.steelMirror,R*.056,.46,1.18)

 // Flat sapphire crystal
 put(p,new T.CircleGeometry(R*1.015,256),MAT.crystal,0,0,2.48).renderOrder=1

 // Real 2.5x parallax-magnifying Cyclops lens dome at 3 o'clock (like submariner.ts!)
 const dateX=R*.67
 const lens=groupAt(p,dateX,0,2.50)
 const lw=R*.195, lh=R*.155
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

 // 4. Curved 5-link Jubilee bracelet starting flush at the bezel
 buildJubilee(root,spec,a,b)

 return root
}
