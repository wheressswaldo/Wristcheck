import {inscription} from './dial-print.ts'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {MAT} from './watch-kit.ts'
import {studioBands,studioAngle,reflection,locationMix,lightColor} from './submariner.ts'

const {sin,cos,PI:pi,pow,abs,max,min,atan2,hypot}=Math
const tau=pi*2
type Pair=[number,number]
type Point=[number,number,number]

export type PrxMaterialKind='steel'|'titanium'|'carbon'
export interface PrxSpec {
 size: 35|38|40|40.5
 width: number
 caseLength: number
 thickness: number
 bezelOD: number
 dialRadius: number
 strapStartW: number
 strapEndW: number
 notchW: number
 linkPitch: number
 firstLinkLen: number
 crownR: number
 crownH: number
 material: PrxMaterialKind
 waffleCols: number
 dateXRatio: number
 stubLenRatio: number
}

// Calibrated directly from Tissot's 1680x1680 official straight-on product photos:
// - 35mm: 29.53mm dial (84.4% of case), 17 waffle cols, date closer to edge with tiny 3h stub
// - 38mm: 31.20mm dial (82.1% of case), 19 waffle cols, medium 3h stub
// - 40mm: 33.12mm dial (82.8% of case), 21 waffle cols, full 3h stub
// - 40.5mm Carbon: ~33.1mm dial (81.7% of case), forged carbon bezel/dial, silver hands/indices/frame, waffle rubber strap
export const PRX_SPECS:Record<'35'|'38'|'40'|'carbon',PrxSpec>={
 '35':{
  size:35, width:35.0, caseLength:35.0, thickness:10.93,
  bezelOD:32.3, dialRadius:14.77, strapStartW:24.1, strapEndW:16.0,
  notchW:11.0, linkPitch:3.15, firstLinkLen:3.1, crownR:2.4, crownH:2.55,
  material:'steel', waffleCols:24, dateXRatio:.715, stubLenRatio:.055
 },
 '38':{
  size:38, width:38.0, caseLength:37.5, thickness:10.98,
  bezelOD:34.6, dialRadius:15.60, strapStartW:26.2, strapEndW:17.0,
  notchW:11.0, linkPitch:3.40, firstLinkLen:3.4, crownR:2.55, crownH:2.65,
  material:'titanium', waffleCols:26, dateXRatio:.675, stubLenRatio:.078
 },
 '40':{
  size:40, width:40.0, caseLength:39.5, thickness:10.93,
  bezelOD:36.4, dialRadius:16.56, strapStartW:27.6, strapEndW:18.0,
  notchW:12.0, linkPitch:3.55, firstLinkLen:3.6, crownR:2.7, crownH:2.75,
  material:'steel', waffleCols:28, dateXRatio:.645, stubLenRatio:.098
 },
 'carbon':{
  size:40.5, width:40.5, caseLength:40.0, thickness:11.23,
  bezelOD:37.3, dialRadius:16.55, strapStartW:28.0, strapEndW:20.0,
  notchW:12.0, linkPitch:3.6, firstLinkLen:2.2, crownR:2.7, crownH:2.75,
  material:'carbon', waffleCols:0, dateXRatio:.645, stubLenRatio:.098
 }
}

// Shared studio/environment reflection shader tuned for PRX finishes.
// kind: 0 = mirror steel, 1 = vertical brushed steel (case), 2 = mirror titanium,
//       3 = vertical brushed titanium (case), 4 = sapphire crystal,
//       5 = forged carbon, 6 = black PVD,
//       7 = horizontal brushed steel (bracelet links), 8 = horizontal brushed titanium (bracelet links)
function prxFinish(kind:number){
 const m=new T.ShaderMaterial({
  uniforms:{angle:studioAngle,tint:lightColor,photo:reflection,locationMix},
  defines:{KIND:kind},
  side:T.DoubleSide,
  transparent:kind===4,
  depthWrite:kind!==4,
  vertexShader:`
   centroid varying vec3 N;
  varying vec3 P,L;
   void main(){
    N=normalMatrix*normal;
    L=position;
    P=(modelViewMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*vec4(P,1.);
   }`,
  fragmentShader:`
   centroid varying vec3 N;
  varying vec3 P,L;
   uniform float angle;
   uniform vec3 tint;
   uniform sampler2D photo;
   uniform float locationMix;
   ${studioBands}
   vec3 hash33(vec3 p){
    p=fract(p*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yxz+33.33);
    return fract((p.xxy+p.yxx)*p.zyx);
   }
   float noise3(vec3 p){
    vec3 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(
     mix(mix(hash33(i).x,hash33(i+vec3(1,0,0)).x,f.x),mix(hash33(i+vec3(0,1,0)).x,hash33(i+vec3(1,1,0)).x,f.x),f.y),
     mix(mix(hash33(i+vec3(0,0,1)).x,hash33(i+vec3(1,0,1)).x,f.x),mix(hash33(i+vec3(0,1,1)).x,hash33(i+vec3(1,1,1)).x,f.x),f.y),
     f.z
    );
   }
   vec2 voronoiCarbon(vec3 p){
    vec3 i=floor(p), f=fract(p);
    float d1=8.;
    vec3 bestId=vec3(0.);
    for(int z=-1;z<=1;z++)
     for(int y=-1;y<=1;y++)
      for(int x=-1;x<=1;x++){
       vec3 o=vec3(float(x),float(y),float(z));
       vec3 h=hash33(i+o);
       vec3 r=o+h-f;
       float d=dot(r,r);
       if(d<d1){d1=d;bestId=i+o;}
      }
    vec3 cellH=hash33(bestId);
    return vec2(cellH.x,cellH.y);
   }
   void main(){
    vec3 v=normalize(-P), n=normalize(N);
    vec3 r=reflect(-v,n);
    r.xz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*r.xz;
    float x=r.x+.18*r.y;
    float y=r.y-.51*r.x;
    float a=1.;
    float dome=.20+.16*smoothstep(-.9,.9,r.y)+.10*smoothstep(-.9,.9,-r.x);
    float keyBox=.48*exp(-3.2*(x+.34)*(x+.34)-1.6*(y-.46)*(y-.46));
    float fillBox=.26*exp(-2.2*(x-.52)*(x-.52)-1.4*(y+.24)*(y+.24));
    float rimStrip=.22*band(y-.25*x,.58,.14,.18);
    float darkFlag=1.-.52*exp(-4.5*(x-.12)*(x-.12)-2.4*(y+.42)*(y+.42));
    float l=(dome+keyBox+fillBox+rimStrip)*darkFlag;
    float back=.14+.18*smoothstep(-.8,.8,r.y)+.22*exp(-2.8*(x-.45)*(x-.45)-2.0*y*y);
    l=mix(back,l,smoothstep(-.22,.22,r.z));
    l=l/(1.+.45*l)*1.08;
    vec2 uv=vec2(atan(r.z,r.x)/6.283185+.5,asin(clamp(r.y,-1.,1.))/3.141593+.5);

    #if KIND == 1 || KIND == 3 || KIND == 7 || KIND == 8
     #if KIND == 7 || KIND == 8
      // Horizontal satin brushing along X (bracelet links)
      float grain=fract(sin(dot(floor(L.xy*vec2(1.8,140.)),vec2(51.13,.357)))*4321.);
      float br=.22+.36*exp(-2.4*(x-.30)*(x-.30))+.22*exp(-2.2*(x+.45)*(x+.45))
        +.14*exp(-2.0*(y-.38)*(y-.38))+.08*smoothstep(-.9,.5,r.z);
      br=br/(1.+.35*br)*1.06;
     #else
      // Vertical satin brushing along Y (tonneau case top & flanks)
      float grain=fract(sin(dot(floor(L.xy*vec2(140.,1.8)),vec2(.357,51.13)))*4321.);
      float br=.22+.36*exp(-2.4*(y-.34)*(y-.34))+.22*exp(-2.2*(y+.48)*(y+.48))
        +.14*exp(-2.0*(x+.35)*(x+.35))+.08*smoothstep(-.9,.5,r.z);
      br=br/(1.+.35*br)*1.06;
     #endif
     l=br*(.80+.34*grain);
     vec3 env=textureLod(photo,uv,5.8).rgb;
     env=mix(vec3(dot(env,vec3(.2126,.7152,.0722))),env,.35);
     #if KIND == 3 || KIND == 8
      // Grade 2 Titanium: warmer, subtly darker satin grey
      vec3 baseTint=vec3(.82,.80,.77);
      vec3 color=vec3(.022,.021,.020)+baseTint*l*.58;
     #else
      vec3 baseTint=vec3(.96,.98,1.);
      vec3 color=vec3(.018)+baseTint*l*.69;
     #endif
     color=mix(color,color*.72+env*((KIND==3||KIND==8)?.28:.34),locationMix);
    #elif KIND == 2
     vec3 env=textureLod(photo,uv,3.6).rgb;
     env=mix(vec3(dot(env,vec3(.2126,.7152,.0722))),env,.35);
     vec3 color=vec3(.018,.017,.016)+vec3(.86,.84,.81)*l*.62;
     color=mix(color,color*.55+env*.30,locationMix);
    #elif KIND == 4
     float glare=band(y+.30*x,.60,.22,.085)*smoothstep(-.2,.55,r.z);
     float fres=pow(max(0.,1.-abs(dot(n,v))),3.2);
     a=.002+.082*glare+.25*fres;
     vec3 env=textureLod(photo,uv,3.5).rgb;
     vec3 color=mix(vec3(.80,.85,.94),vec3(.08,.10,.13)+env*.68,locationMix);
     a+=locationMix*.018;
    #elif KIND == 5
     vec3 sp=L+vec3(17.3,-9.1,4.7);
     vec3 warp=vec3(noise3(sp*.28),noise3(sp*.28+vec3(7.1,2.3,5.9)),noise3(sp*.28+vec3(3.4,9.2,1.7)))*2.4-1.2;
     vec3 wp=sp+warp;
     vec2 c1=voronoiCarbon(wp*vec3(.36,.58,.45));
     vec2 c2=voronoiCarbon(wp*vec3(.74,.42,.55)+vec3(4.2,8.1,1.9));
     float wMix=smoothstep(.30,.70,noise3(wp*.48+vec3(2.1,6.4,3.3)));
     float tone=mix(c1.x,c2.y,wMix);
     float phi=mix(c1.y,c2.x,wMix)*6.28318;
     vec2 fDir=vec2(cos(phi),sin(phi));
     float fiber=sin(dot(wp.xy,fDir)*14.+tone*10.)*.5+.5;
     float aniso=abs(dot(fDir,normalize(r.xy+vec2(.001))));
     float sheen=pow(aniso,2.8)*(.03+.08*band(y,.28,.45,.40));
     float edgeRim=pow(max(0.,1.-abs(dot(n,v))),2.6)*.048;
     float baseLum=mix(.013,.039,tone)*(.86+.24*fiber)+sheen*(.35+.65*tone)+edgeRim;
     vec3 env=textureLod(photo,uv,6.2).rgb;
     float envL=dot(env,vec3(.2126,.7152,.0722));
     vec3 color=vec3(baseLum,baseLum*1.01,baseLum*1.04);
     color=mix(color,color*.84+vec3(envL*.05),locationMix);
    #elif KIND == 6
     vec3 env=textureLod(photo,uv,4.4).rgb;
     env=mix(vec3(dot(env,vec3(.2126,.7152,.0722))),env,.25);
     vec3 color=vec3(.010,.011,.013)+vec3(.16,.17,.19)*l*.58;
     color=mix(color,color*.6+env*.10,locationMix);
    #else
     vec3 env=textureLod(photo,uv,3.7).rgb;
     env=mix(vec3(dot(env,vec3(.2126,.7152,.0722))),env,.38);
     vec3 color=vec3(.014)+vec3(.96,.98,1.)*l*.68;
     color=mix(color,color*.53+env*.34,locationMix);
    #endif
    gl_FragColor=vec4(color*tint,a);
    #include <colorspace_fragment>
   }`
 })
 m.userData.shared=true
 return m
}

const steelMirror=prxFinish(0)
const steelBrushedV=prxFinish(1)
const tiMirror=prxFinish(2)
const tiBrushedV=prxFinish(3)
const sapphire=prxFinish(4)
const forgedCarbon=prxFinish(5)
const blackPvd=prxFinish(6)
const steelBrushedH=prxFinish(7)
const tiBrushedH=prxFinish(8)

function sharedStd(opts:T.MeshStandardMaterialParameters){
 const m=new T.MeshStandardMaterial(opts)
 m.userData.shared=true
 return m
}
const lumeMat=MAT.lumeCyan
const rubberMat=sharedStd({color:0x191a1e,roughness:.84,metalness:.04,envMapIntensity:.28})
const rubberSpineMat=sharedStd({color:0x22242a,roughness:.76,metalness:.06,envMapIntensity:.34})
const seamDark=new T.MeshBasicMaterial({color:0x0b0c0e}); seamDark.userData.shared=true

function canvasTex(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void){
 const el=document.createElement('canvas')
 el.width=w; el.height=h
 paint(el.getContext('2d')!)
 const tex=new T.CanvasTexture(el)
 tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=16
 return tex
}

function grid(nx:number,ny:number,point:(u:number,v:number)=>Point){
 const p:number[]=[],uv:number[]=[],idx:number[]=[]
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const u=i/nx,v=j/ny
  p.push(...point(u,v)); uv.push(u,v)
  const k=j*(nx+1)+i
  if(i*j)idx.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx); g.computeVertexNormals()
 return g
}

function polar(profile:Pair[],flutes=0,depth=0){
 const nx=flutes?flutes*20:256, ny=profile.length-1
 const g=grid(nx,ny,(u,v)=>{
  const [radius,z]=profile[Math.round(v*ny)]
  const t=u*tau
  const cut=flutes?(1-T.MathUtils.smoothstep(Math.acos(cos(flutes*t))/pi,0,.82)):0
  const r=radius-min(radius,depth)*cut
  return [sin(t)*r,cos(t)*r,z]
 })
 const n=g.attributes.normal
 for(let j=0;j<=ny;j++){
  const a=j*(nx+1), b=a+nx
  const x=n.getX(a)+n.getX(b), y=n.getY(a)+n.getY(b), z=n.getZ(a)+n.getZ(b)
  const len=hypot(x,y,z)||1
  n.setXYZ(a,x/len,y/len,z/len); n.setXYZ(b,x/len,y/len,z/len)
 }
 return g
}

function put(parent:T.Object3D,g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){
 const mesh=new T.Mesh(g,m); mesh.position.set(x,y,z); parent.add(mesh)
 mesh.castShadow=m!==sapphire
 return mesh
}

function groupAt(parent:T.Object3D,x=0,y=0,z=0,angle=0){
 const g=new T.Group(); g.position.set(x,y,z); g.rotation.z=angle; parent.add(g); return g
}

function box(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,b=.04){
 return put(p,new RoundedBoxGeometry(w,h,d,4,b),m,x,y,z)
}

function coin(p:T.Object3D,m:T.Material,r:number,z:number,h:number,x=0,y=0){
 return put(p,new T.CylinderGeometry(r,r,h,96).rotateX(pi/2),m,x,y,z+h/2)
}

// Photo-fitted angular PRX tonneau silhouette:
// Smooth tangent curve only near 3/9 o'clock (|t| < 0.22), then straight linear angled flanks
// tapering cleanly to crisp lug corners at y = ±caseLength/2.
function tonneauHalfW(spec:PrxSpec,y:number){
 const halfL=spec.caseLength/2
 const t=min(1,abs(y)/halfL)
 const k=.22
 const s=(hypot(t,k)-k)/(hypot(1,k)-k)
 return T.MathUtils.lerp(spec.width/2,spec.strapStartW/2,s)
}

function tonneauTopZ(spec:PrxSpec,y:number){
 const deck=spec.thickness-1.40
 const t=min(1,abs(y)/(spec.caseLength/2))
 return deck-.48*pow(t,3.0)
}

function tonneauBottomZ(spec:PrxSpec,y:number){
 const t=min(1,abs(y)/(spec.caseLength/2))
 return 2.55-.65*pow(t,2.4)
}

// Procedural dial texture + bump map cache per PRX spec.
const dialCache=new Map<string,T.Material>()
function getDialMaterial(spec:PrxSpec){
 const key=String(spec.size)+'-'+spec.material
 if(dialCache.has(key))return dialCache.get(key)!
 const isCarbon=spec.material==='carbon'
 const R=spec.dialRadius
 const S=2048, half=S/2
 const pxPerMm=half/(R*1.03)

 const colorTex=canvasTex(S,S,c=>{
  c.translate(half,half)
  c.scale(pxPerMm,pxPerMm)
  if(isCarbon){
   c.fillStyle='#101115'
   c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)
   let seed=907
   const rand=()=>(seed=seed*16807%2147483647)/2147483647
   for(let i=0;i<780;i++){
    const fx=(rand()*2-1)*R*1.05, fy=(rand()*2-1)*R*1.05
    const fw=.9+rand()*3.2, fh=.38+rand()*1.45
    const ang=rand()*pi
    const lum=Math.round(14+rand()*42)
    c.save()
    c.translate(fx,fy); c.rotate(ang)
    c.fillStyle=`rgba(${lum},${lum+1},${lum+4},${.38+rand()*.45})`
    c.beginPath()
    c.moveTo(-fw/2,-fh/2); c.lineTo(fw/2,-fh*.35); c.lineTo(fw*.42,fh/2); c.lineTo(-fw*.45,fh*.4)
    c.closePath(); c.fill()
    c.restore()
   }
   const vig=c.createRadialGradient(0,0,R*.2,0,0,R*1.02)
   vig.addColorStop(0,'rgba(255,255,255,.02)'); vig.addColorStop(1,'rgba(0,0,0,.45)')
   c.fillStyle=vig; c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)
  }else{
   // Deep navy-blue PRX Powermatic 80 fine waffle tapisserie extending full-dial to the rehaut
   const bg=c.createRadialGradient(-R*.22,-R*.28,0,0,0,R*1.05)
   bg.addColorStop(0,'#1d417a')
   bg.addColorStop(.55,'#112952')
   bg.addColorStop(1,'#09162e')
   c.fillStyle=bg
   c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)

   const step=(R*1.96)/spec.waffleCols
   const pad=step*.063
   const inner=step-pad*2
   const halfCount=Math.ceil(R*1.06/step)+1
   for(let gx=-halfCount;gx<=halfCount;gx++){
    for(let gy=-halfCount;gy<=halfCount;gy++){
     const cx=gx*step, cy=gy*step
     if(hypot(cx,cy)>R*1.05)continue
     c.fillStyle='rgba(3,9,22,.72)'
     c.fillRect(cx-step/2,cy-step/2,step,step)
     const x0=cx-inner/2, y0=cy-inner/2
     const distFade=1-.28*min(1,hypot(cx+R*.18,cy+R*.22)/(R*1.2))
     const rCol=Math.round(13*distFade+6), gCol=Math.round(52*distFade+12), bCol=Math.round(75*distFade+16)
     c.fillStyle=`rgb(${rCol},${gCol},${bCol})`
     c.fillRect(x0,y0,inner,inner)
     // Crisp bevel highlights on each small waffle pyramid
     c.fillStyle='rgba(175,212,255,.135)'
     c.fillRect(x0,y0,inner,inner*.16)
     c.fillRect(x0,y0,inner*.16,inner)
     c.fillStyle='rgba(2,7,18,.38)'
     c.fillRect(x0,y0+inner*.83,inner,inner*.17)
     c.fillRect(x0+inner*.83,y0,inner*.17,inner)
    }
   }
  }

  // 60 crisp minute ticks printed directly around the outer perimeter of the dial
  c.fillStyle=isCarbon?'#e6e8ec':'#f2f5fa'
  for(let i=0;i<60;i++){
   if(i>=28&&i<=32)continue
   c.save(); c.rotate(i*pi/30)
   const major=i%5===0
   const tw=major?.13:.075
   const th=major?.76:.52
   c.fillRect(-tw/2,-R*.965,tw,th)
   c.restore()
  }

  // Crisp PRX dial typography printed directly over the waffle (no solid rectangular plaques)
  c.fillStyle=isCarbon?'#eff1f5':'#f6f8fc'
  inscription(c,'TISSOT',-R*.465,R*.455,R*.067,16)
  inscription(c,'1853',-R*.377,R*.195,R*.043,14)
  inscription(c,'PRX',R*.385,R*.236,R*.055,19,0,.21)
  inscription(c,'POWERMATIC 80',R*.475,R*.54,R*.034,16)
  for(const sign of [-1,1]){
   c.save(); c.rotate(-sign*.145)
   inscription(c,sign<0?'SWISS':'MADE',R*.935,R*.14,R*.029,15)
   c.restore()
  }
 })

 let bumpTex:T.CanvasTexture|undefined
 if(!isCarbon){
  bumpTex=canvasTex(1024,1024,c=>{
   const bHalf=512, bScale=bHalf/(R*1.03)
   c.translate(bHalf,bHalf); c.scale(bScale,bScale)
   c.fillStyle='#808080'; c.fillRect(-R*1.1,-R*1.1,R*2.2,R*2.2)
   const step=(R*1.96)/spec.waffleCols
   const pad=step*.063, inner=step-pad*2
   const halfCount=Math.ceil(R*1.05/step)+1
   for(let gx=-halfCount;gx<=halfCount;gx++){
    for(let gy=-halfCount;gy<=halfCount;gy++){
     const cx=gx*step, cy=gy*step
     if(hypot(cx,cy)>R*1.04)continue
     c.fillStyle='#1e1e1e'; c.fillRect(cx-step/2,cy-step/2,step,step)
     c.fillStyle='#f0f0f0'; c.fillRect(cx-inner/2,cy-inner/2,inner,inner)
    }
   }
  })
 }

 const mat=new T.MeshStandardMaterial({
  map:colorTex,
  bumpMap:bumpTex??null,
  bumpScale:isCarbon?0:.105,
  roughness:isCarbon?.80:.50,
  metalness:isCarbon?.06:.24,
  envMapIntensity:isCarbon?.24:.58
 })
 mat.userData.shared=true
 dialCache.set(key,mat)
 return mat
}

const dateTextures=new Map<boolean,T.MeshStandardMaterial>()
function getDateMaterial(darkDisc:boolean){
 if(dateTextures.has(darkDisc))return dateTextures.get(darkDisc)!
 const tex=canvasTex(256,256,c=>{
  c.fillStyle=darkDisc?'#101216':'#f2f3f5'
  c.fillRect(0,0,256,256)
  const g=c.createLinearGradient(0,0,0,70)
  g.addColorStop(0,'rgba(0,0,0,.42)'); g.addColorStop(1,'rgba(0,0,0,0)')
  c.fillStyle=g; c.fillRect(0,0,256,70)
  c.fillStyle=darkDisc?'#f3f5f8':'#14161a'
  inscription(c,'8',132,120,137,12,128)
 })
 const m=sharedStd({map:tex,roughness:.75,metalness:0,envMapIntensity:.25})
 dateTextures.set(darkDisc,m)
 return m
}

function buildDial(parent:T.Object3D,spec:PrxSpec){
 const isCarbon=spec.material==='carbon'
 const mirror=spec.material==='titanium'?tiMirror:steelMirror
 const brushed=spec.material==='titanium'?tiBrushedV:steelBrushedV
 // Official Tissot PRX Carbon (T137.907.97.201.00) uses polished silver hands, indices, and date frame
 // against the dark forged carbon dial and black date wheel.
 const handMetal=mirror
 const R=spec.dialRadius
 const dialZ=spec.thickness-2.20
 const p=groupAt(parent,0,0,dialZ)

 // Dial plate
 put(p,new T.CircleGeometry(R*1.03,256),getDialMaterial(spec)).receiveShadow=true

 // Narrow sloped metallic rehaut ring
 put(p,polar([[R*.985,.01],[R*1.02,2.14]]),isCarbon?blackPvd:brushed)
 put(p,new T.TorusGeometry(R*1.01,.055,12,384),isCarbon?blackPvd:mirror,0,0,2.145)

 // Applied slender faceted baton hour indices (double baton at 12, size-accurate stub at 3 beside date)
 for(let i=0;i<12;i++){
  const holder=groupAt(p,0,0,0,-i*pi/6)
  if(i===3){
   const stubLen=R*spec.stubLenRatio
   const stubCenter=R*.905-stubLen*.5
   box(holder,handMetal,0,stubCenter,.18,R*.032,stubLen,.32,.03)
   box(holder,lumeMat,0,stubCenter,.34,R*.016,stubLen*.74,.04,.01)
   continue
  }
  const isSix=i===6
  const len=isSix?R*.155:R*.195
  const centerR=isSix?R*.78:R*.80
  const w=R*.034
  if(i===0){
   for(const sx of [-1,1]){
    box(holder,handMetal,sx*R*.032,centerR,.19,w,len,.34,.035)
    box(holder,lumeMat,sx*R*.032,centerR,.36,w*.48,len*.80,.045,.012)
   }
  }else{
   box(holder,handMetal,0,centerR,.19,w,len,.34,.035)
   box(holder,lumeMat,0,centerR,.36,w*.48,len*.80,.045,.012)
  }
 }

 // 3 o'clock framed date window (radial position calibrated per case size around fixed Powermatic 80 date ring)
 const dateX=R*spec.dateXRatio
 const dw=R*.180, dh=R*.152
 put(p,new T.PlaneGeometry(dw,dh),getDateMaterial(isCarbon),dateX,0,.05)
 const frameMat=mirror
 const ft=R*.022, fh=.24
 box(p,frameMat,dateX,dh/2+ft/2,.12,dw+ft*2,ft,fh,.025)
 box(p,frameMat,dateX,-dh/2-ft/2,.12,dw+ft*2,ft,fh,.025)
 box(p,frameMat,dateX-dw/2-ft/2,0,.12,ft,dh,fh,.025)
 box(p,frameMat,dateX+dw/2+ft/2,0,.12,ft,dh,fh,.025)

 // Slender faceted baton hour hand (~10:10)
 const hour=groupAt(p,0,0,.74,58*pi/180)
 const hLen=R*.56, hW=R*.073
 box(hour,handMetal,0,hLen*.42,.08,hW,hLen,.15,.03)
 box(hour,lumeMat,0,hLen*.45,.155,hW*.42,hLen*.74,.035,.01)

 // Slender faceted baton minute hand (~10:10)
 const minute=groupAt(p,0,0,1.14,-56*pi/180)
 const mLen=R*.86, mW=R*.059
 box(minute,handMetal,0,mLen*.45,.08,mW,mLen,.14,.028)
 box(minute,lumeMat,0,mLen*.48,.15,mW*.42,mLen*.78,.035,.01)

 // Needle seconds hand with slender rear tail
 const seconds=groupAt(p,0,0,1.56,2.48)
 seconds.name='seconds-hand'
 seconds.userData.baseAngle=seconds.rotation.z
 box(seconds,isCarbon?steelMirror:mirror,0,R*.34,.05,R*.012,R*1.12,.07,.012)
 box(seconds,isCarbon?steelMirror:mirror,0,-R*.22,.055,R*.026,R*.16,.09,.015)

 // Central pinion stack
 coin(p,handMetal,R*.052,.46,1.18)
 coin(p,isCarbon?steelMirror:mirror,R*.032,1.62,.16)

 // Flat sapphire crystal
 put(p,new T.CircleGeometry(R*1.025,256),sapphire,0,0,2.18).renderOrder=1
}

function buildCase(parent:T.Object3D,spec:PrxSpec){
 const isCarbon=spec.material==='carbon'
 const mirror=isCarbon?forgedCarbon:(spec.material==='titanium'?tiMirror:steelMirror)
 const brushed=isCarbon?forgedCarbon:(spec.material==='titanium'?tiBrushedV:steelBrushedV)
 const halfL=spec.caseLength/2
 const chamferW=.72, chamferH=.78
 const rHole=spec.bezelOD*.488

 // Perimeter of one quadrant of the angular tonneau top deck:
 // s in [0, 0.72] traces the crisp angled flank from 3 o'clock to the sharp lug corner;
 // s in [0.72, 1] traces the flat straight horizontal lug edge to 12 o'clock.
 function deckEdge(s:number):Pair{
  const split=.72
  if(s<=split){
   const v=s/split
   const y=halfL*v
   return [tonneauHalfW(spec,y)-chamferW,y]
  }
  const v=(s-split)/(1-split)
  return [(spec.strapStartW/2-chamferW)*(1-v),halfL]
 }

 for(const sy of [-1,1])for(const sx of [-1,1]){
  // 1. Flat vertically brushed angular tonneau top deck with circular dial opening
  put(parent,grid(18,96,(u,v)=>{
   const [bx,by]=deckEdge(v)
   const theta=atan2(by,bx)
   const ix=rHole*cos(theta), iy=rHole*sin(theta)
   const x=T.MathUtils.lerp(ix,bx,u)
   const y=T.MathUtils.lerp(iy,by,u)
   return [sx*x,sy*y,tonneauTopZ(spec,y)]
  }),brushed)

  // 2. Crisp 45-degree mirror-polished outer chamfer along the straight-tapered flank
  put(parent,grid(10,72,(u,v)=>{
   const y=halfL*v
   const outer=tonneauHalfW(spec,y)
   const zTop=tonneauTopZ(spec,y)
   return [sx*(outer-chamferW*(1-u)),sy*y,zTop-chamferH*u]
  }),mirror)

  // 3. Vertical brushed mid-case flank
  put(parent,grid(8,72,(u,v)=>{
   const y=halfL*v
   const outer=tonneauHalfW(spec,y)
   const zTop=tonneauTopZ(spec,y)-chamferH
   const zBot=tonneauBottomZ(spec,y)
   return [sx*(outer-.58*pow(u,7)),sy*y,T.MathUtils.lerp(zTop,zBot,u)]
  }),brushed)

  // 4. Underside bevel
  put(parent,grid(8,72,(u,v)=>{
   const y=halfL*v
   const outer=tonneauHalfW(spec,y)
   const zBot=tonneauBottomZ(spec,y)
   return [sx*T.MathUtils.lerp(outer-.58,0,u),sy*y,zBot-.35*u]
  }),isCarbon?blackPvd:mirror)

  // 5. Crisp flat lug end cap at y = ±halfL
  put(parent,grid(12,6,(u,v)=>{
   const endW=spec.strapStartW/2
   const x=(endW-.58*pow(v,7))*u
   const zTop=tonneauTopZ(spec,halfL)
   const zBot=tonneauBottomZ(spec,halfL)
   return [sx*x,sy*halfL,T.MathUtils.lerp(zTop,zBot,v)]
  }),isCarbon?blackPvd:mirror)
 }

 // Stepped exhibition caseback resting on the wrist at z = 0
 const cbR=spec.bezelOD*.47
 put(parent,polar([
  [.01,0],[cbR*.86,0],[cbR*.96,.65],[cbR,1.45],[cbR*1.03,2.50],[.01,2.50]
 ]),isCarbon?blackPvd:brushed)

 // Razor-slim circular raised bezel (~1.6 mm radial width, matching official PRX photo!)
 const bOut=spec.bezelOD/2
 const bIn=spec.dialRadius*1.02
 const deckZ=spec.thickness-1.42
 const topZ=spec.thickness
 put(parent,polar([
  [bOut+.06,deckZ-.12],
  [bOut,deckZ+.25],
  [bOut-.18,deckZ+.88],
  [bIn+.32,topZ-.10],
  [bIn+.10,topZ],
  [bIn,topZ-.04],
  [bIn,topZ-.38]
 ]),mirror)

 // Fluted cylindrical crown at 3 o'clock with raised 'T'
 const crownMat=isCarbon?blackPvd:(spec.material==='titanium'?tiMirror:steelMirror)
 const crown=groupAt(parent,spec.width/2-.32,0,deckZ*.58)
 crown.rotation.y=pi/2
 put(crown,polar([
  [.01,0],[spec.crownR*.88,0],[spec.crownR*.88,.48],
  [spec.crownR,.72],[spec.crownR,spec.crownH-.35],
  [spec.crownR*.88,spec.crownH-.08]
 ],24,.145),crownMat)
 put(crown,polar([[spec.crownR*.88,spec.crownH-.13],[spec.crownR*.81,spec.crownH],[0,spec.crownH]]),isCarbon?blackPvd:brushed)
 box(crown,crownMat,0,spec.crownR*.26,spec.crownH+.08,spec.crownR*.92,spec.crownR*.20,.14,.03)
 box(crown,crownMat,0,-spec.crownR*.06,spec.crownH+.08,spec.crownR*.22,spec.crownR*.76,.14,.03)
}

// Authentic PRX interlocking wide single-link integrated bracelet:
// Horizontally brushed wide flat bars with a prominent wide (~46%) central interlocking tongue
// stepping cleanly into the U-recess of each adjacent link, separated by razor-crisp seams.
function buildIntegratedBracelet(root:T.Group,spec:PrxSpec,a:number,b:number){
 const mirror=spec.material==='titanium'?tiMirror:steelMirror
 const brushedH=spec.material==='titanium'?tiBrushedH:steelBrushedH
 const halfL=spec.caseLength/2
 const linkThick=2.30

 // Helper: creates one interlocking PRX link shape in local XY (centered at 0,0)
 // Main bar spans full width [wTop -> wBot], with a wide central tongue protruding -Y
 // and a matching wide central notch recessed on +Y.
 function makeLinkMesh(parent:T.Object3D,wTop:number,wBot:number,len:number,tongueW:number,tongueDepth:number,hasTopNotch:boolean){
  const hwT=wTop/2-.13, hwB=wBot/2-.13, hTw=tongueW/2-.12
  const y0=-len/2, y1=len/2
  const shape=new T.Shape()
  if(hasTopNotch){
   // Bottom edge (-Y) has the wide protruding central tongue
   shape.moveTo(-hwT,y0)
   shape.lineTo(-hTw,y0)
   shape.lineTo(-hTw,y0-tongueDepth)
   shape.lineTo(hTw,y0-tongueDepth)
   shape.lineTo(hTw,y0)
   shape.lineTo(hwT,y0)
  }else{
   // First link starts flush against the straight flat case edge at y0
   shape.moveTo(-hwT,y0)
   shape.lineTo(hwT,y0)
  }
  // Right tapered edge up to +Y
  shape.lineTo(hwB,y1)
  // Top edge (+Y) has the matching wide central U-cutout for the next link's tongue
  shape.lineTo(hTw+.09,y1)
  shape.lineTo(hTw+.09,y1-tongueDepth-.06)
  shape.lineTo(-hTw-.09,y1-tongueDepth-.06)
  shape.lineTo(-hTw-.09,y1)
  shape.lineTo(-hwB,y1)
  shape.closePath()

  // Extruded body with crisp polished chamfered bevels
  const bodyGeo=new T.ExtrudeGeometry(shape,{
   depth:linkThick-.28,
   bevelEnabled:true,
   bevelThickness:.14,
   bevelSize:.12,
   bevelSegments:2
  })
  bodyGeo.translate(0,0,-(linkThick-.28)/2)
  put(parent,bodyGeo,mirror)

  // Flat horizontally brushed top cap sitting flush on the link face
  const capGeo=new T.ShapeGeometry(shape)
  capGeo.translate(0,0,linkThick/2+.015)
  put(parent,capGeo,brushedH)
 }

 for(const sign of [-1,1]){
  const p=groupAt(root); p.rotation.z=sign<0?pi:0
  const dropAngle=.40
  const startY=halfL+.08-linkThick*.5*sin(dropAngle)
  const topZ=tonneauTopZ(spec,halfL)-.18
  const firstLen=spec.firstLinkLen
  const w0=spec.strapStartW, w1=spec.strapStartW-1.3
  const firstEnd=new T.Vector3(0,startY+firstLen*cos(dropAngle),topZ-linkThick*.5-firstLen*sin(dropAngle))

  // Crisp dark hairline seam between case flat end and first link
  box(p,seamDark,0,halfL+.03,topZ-linkThick*.5,w0-.2,.16,linkThick*.96,.02)

  // Rigid integrated first link flush against the straight tonneau lug end
  const firstObj=groupAt(p,0,startY+firstLen*.5*cos(dropAngle),topZ-linkThick*.5-firstLen*.5*sin(dropAngle))
  firstObj.rotation.x=-dropAngle
  makeLinkMesh(firstObj,w0,w1,firstLen-.12,spec.notchW,firstLen*.34,false)

  // Smooth curve wrapping around the wrist ellipse from first link end to underside clasp
  const ry=a+1.45, rz=b+1.45
  const startTheta=atan2(firstEnd.y/ry,(firstEnd.z+b)/rz)
  const join=startTheta+Math.acos(min(1,1/hypot(firstEnd.y/ry,(firstEnd.z+b)/rz)))
  const pts=[firstEnd]
  for(let j=0;j<=100;j++){
   const t=join+(pi-join)*j/100
   pts.push(new T.Vector3(0,ry*sin(t),rz*cos(t)-b))
  }
  const curve=new T.CatmullRomCurve3(pts)
  const totalLen=curve.getLength()
  const at=(s:number)=>curve.getPointAt(T.MathUtils.clamp(s/totalLen,0,1))

  const nLinks=max(8,Math.round(totalLen/spec.linkPitch))
  const pitch=totalLen/nLinks
  for(let i=0;i<nLinks;i++){
   const s0=i*pitch, s1=(i+1)*pitch
   const from=at(s0), to=at(s1)
   const mid=from.clone().lerp(to,.5)
   const h=from.distanceTo(to)
   const t0=min(1,(s0+firstLen)/46)
   const t1=min(1,(s1+firstLen)/46)
   const wt=T.MathUtils.lerp(w1,spec.strapEndW,t0)
   const wb=T.MathUtils.lerp(w1,spec.strapEndW,t1)
   const tongueW=T.MathUtils.lerp(spec.notchW,spec.strapEndW*.46,t0)
   const linkGroup=groupAt(p,0,mid.y,mid.z)
   linkGroup.rotation.x=atan2(to.z-from.z,to.y-from.y)
   // Align the visible lip to the notch as the bracelet turns around the wrist.
   linkGroup.position.y-=linkThick*.5*(sin(-linkGroup.rotation.x)-sin(dropAngle))*(1-t0)

   makeLinkMesh(linkGroup,wt,wb,h-.24,tongueW,h*.34,true)
  }
 }
}

// Integrated Clous de Paris / waffle-textured black FKM rubber strap for the 40.5mm Forged Carbon PRX
const carbonStrapTex=canvasTex(512,1024,c=>{
 c.fillStyle='#18191d'
 c.fillRect(0,0,512,1024)
 // Smooth matte outer borders + recessed Clous de Paris waffle grid in the center panel
 const xStart=84, xEnd=428, cols=11, rows=32
 const cw=(xEnd-xStart)/cols, ch=1024/rows
 c.fillStyle='#111215'
 c.fillRect(xStart-4,0,(xEnd-xStart)+8,1024)
 for(let r=0;r<rows;r++)for(let col=0;col<cols;col++){
  const x=xStart+col*cw+2, y=r*ch+2, w=cw-4, h=ch-4
  c.fillStyle='#24262c'
  c.fillRect(x,y,w,h)
  c.fillStyle='#41454d'
  c.fillRect(x,y,w,h*.22)
  c.fillRect(x,y,w*.22,h)
  c.fillStyle='#0d0e11'
  c.fillRect(x,y+h*.78,w,h*.22)
  c.fillRect(x+w*.78,y,w*.22,h)
 }
})
carbonStrapTex.wrapS=carbonStrapTex.wrapT=T.RepeatWrapping
const carbonStrapBump=canvasTex(512,1024,c=>{
 c.fillStyle='#787878'; c.fillRect(0,0,512,1024)
 const xStart=84, xEnd=428, cols=11, rows=32
 const cw=(xEnd-xStart)/cols, ch=1024/rows
 c.fillStyle='#202020'; c.fillRect(xStart-4,0,(xEnd-xStart)+8,1024)
 for(let r=0;r<rows;r++)for(let col=0;col<cols;col++){
  c.fillStyle='#efefef'
  c.fillRect(xStart+col*cw+3,r*ch+3,cw-6,ch-6)
 }
})
carbonStrapBump.wrapS=carbonStrapBump.wrapT=T.RepeatWrapping
const carbonRubberWaffleMat=sharedStd({
 map:carbonStrapTex,
 bumpMap:carbonStrapBump,
 bumpScale:.45,
 roughness:.82,
 metalness:.05,
 envMapIntensity:.30
})

function buildCarbonRubberStrap(root:T.Group,spec:PrxSpec,a:number,b:number){
 const halfL=spec.caseLength/2
 const strapThick=2.70
 const topZ=tonneauTopZ(spec,halfL)-.20

 for(const sign of [-1,1]){
  const p=groupAt(root); p.rotation.z=sign<0?pi:0
  const startPt=new T.Vector3(0,halfL-.84,topZ-strapThick*.5)
  const ry=a+1.5, rz=b+1.5
  const startTheta=atan2(startPt.y/ry,(startPt.z+b)/rz)
  const join=startTheta+Math.acos(min(1,1/hypot(startPt.y/ry,(startPt.z+b)/rz)))
  const pts=[startPt]
  for(let j=0;j<=110;j++){
   const t=join+(pi-join)*j/110
   pts.push(new T.Vector3(0,ry*sin(t),rz*cos(t)-b))
  }
  const curve=new T.CatmullRomCurve3(pts)
  const totalLen=curve.getLength()
  const segs=88

  // Contoured FKM rubber strap body
  const band=grid(24,segs,(u,v)=>{
   const pt=curve.getPointAt(v)
   const tan=curve.getTangentAt(v)
   const norm=new T.Vector3(0,-tan.z,tan.y).normalize()
   const taper=min(1,(v*totalLen)/42)
   const w=T.MathUtils.lerp(spec.strapStartW,spec.strapEndW,taper)
   const ang=u*tau
   const cx=cos(ang), cz=sin(ang)
   const sx=Math.sign(cx)*pow(abs(cx),.52)*(w*.5)
   const sz=Math.sign(cz)*pow(abs(cz),.62)*(strapThick*.5)
   return [sx,pt.y+norm.y*sz,pt.z+norm.z*sz]
  })
  put(p,band,rubberMat)

  // Waffle-textured top surface overlay following the strap curve seamlessly
  const waffleTop=grid(24,segs,(u,v)=>{
   const pt=curve.getPointAt(v)
   const tan=curve.getTangentAt(v)
   const norm=new T.Vector3(0,-tan.z,tan.y).normalize()
   const taper=min(1,(v*totalLen)/42)
   const w=T.MathUtils.lerp(spec.strapStartW,spec.strapEndW,taper)
   const sx=(u-.5)*(w-1.8)
   const sz=strapThick*.505-.22*pow(2*u-1,8)
   return [sx,pt.y+norm.y*sz,pt.z+norm.z*sz]
  })
  // Scale V UVs proportionally to strap arc length for crisp square waffle pyramids
  const wUv=waffleTop.attributes.uv
  for(let i=0;i<wUv.count;i++) wUv.setY(i,wUv.getY(i)*(totalLen/38))
  put(p,waffleTop,carbonRubberWaffleMat)

  // Crisp interlocking wide central rubber tongue slotting into the forged carbon case end
  box(p,seamDark,0,halfL+.02,topZ-strapThick*.5,spec.strapStartW-.3,.16,strapThick*.95,.02)
  box(p,rubberSpineMat,0,halfL-.55,topZ-strapThick*.5,spec.notchW,1.35,strapThick*.96,.08)
 }
}

export function prx(a:number,b:number,variant:'35'|'38'|'40'|'carbon'){
 const spec=PRX_SPECS[variant]
 const root=new T.Group()
 buildCase(root,spec)
 buildDial(root,spec)
 if(spec.material==='carbon') buildCarbonRubberStrap(root,spec,a,b)
 else buildIntegratedBracelet(root,spec,a,b)
 return root
}
