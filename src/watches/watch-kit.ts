import {signature} from './dial-print.ts'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const {sin,cos,PI:pi,pow,abs,min,hypot,atan2}=Math
export const tau=pi*2
export type Pair=[number,number]
export type Point=[number,number,number]

export const studioAngle={value:0}
export const reflection={value:null as T.Texture|null}
export const locationMix={value:0}
export const lightColor={value:new T.Color()}

// Integrate narrow highlights across the pixel footprint on curved metal.
export const studioBands=`
 float band(float x,float center,float width,float blur){
   float footprint=min(fwidth(x),2.);
   float soft=sqrt(blur*blur+.36*footprint*footprint);
   float d=x-center;
   return smoothstep(-width-soft,-width+soft,d)-smoothstep(width-soft,width+soft,d);
 }
`

// Canonical brand alloys so solid-gold and two-tone references match.
export const ALLOYS={
 ROLEX_YELLOW_GOLD:0xffd58b,
 ROLEX_EVEROSE:0xffc6a4,
 PATEK_ROSE_GOLD:17
} as const

// Shared studio + panorama reflection shader for all watch families.
// kind:
//  0 = high-contrast mirror steel (fluted bezels, curved lugs, Jubilee, Zaratsu)
//  1 = vertical brushed steel (along Y)
//  2 = horizontal brushed steel (along X)
//  3 = mirror titanium (warm bright grey)
//  4 = vertical brushed titanium
//  5 = satin/matte titanium
//  6 = blued steel (heat-blued hands)
//  7 = mirror yellow/rose gold (gilt accents / indices)
//  8 = sapphire crystal (flat/domed)
//  9 = matte black ceramic / aluminum bezel
// 10 = dark navy/black anodized PVD
// 11 = soft-fill flat mirror steel
// 12 = polished Cartier frames with broad reflected softboxes
export function metalShader(kind:number,alloy=0xffffff){
 const m=new T.ShaderMaterial({
  uniforms:{angle:studioAngle,tint:lightColor,photo:reflection,locationMix,alloy:{value:new T.Color(alloy)}},
  defines:{MK:kind},
  side:T.DoubleSide,
  transparent:kind===8,
  depthWrite:kind!==8,
  vertexShader:`
   centroid varying vec3 N;
  varying vec3 P,L;
   void main(){
    #if MK == 13 || MK == 14 || MK == 15
     N=normalMatrix*normalize(normal+vec3(position.x*.18,position.y*.042,0.));
    #else
     N=normalMatrix*normal;
    #endif
    L=position;
    P=(modelViewMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*vec4(P,1.);
   }`,
  fragmentShader:`
   centroid varying vec3 N;
  varying vec3 P,L;
   uniform float angle;
   uniform vec3 tint,alloy;
   uniform sampler2D photo;
   uniform float locationMix;
   ${studioBands}
  void main(){
    vec3 v=normalize(-P), n=normalize(N);
    vec3 r=reflect(-v,n);
    r.xz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*r.xz;
    float x=r.x+.18*r.y;
    float y=r.y-.51*r.x;
    float a=1.;
    float l=.006+.82*band(x,-.54,.23,.035)+.9*band(y,.66,.16,.024)
      +.68*band(y,-.55,.085,.025)+.96*band(x,.27,.046,.012)
      +.32*band(x,.62,.19,.08)+.9*band(y,.38,.065,.02);
    float back=.045+.58*band(y,.1,.25,.12)+.64*band(x,.73,.12,.04)+.29*band(x,-.32,.2,.17);
    l=mix(back,l+.045+.07*r.y,smoothstep(-.16,.16,r.z));
    vec2 uv=vec2(atan(r.z,r.x)/6.283185+.5,asin(clamp(r.y,-1.,1.))/3.141593+.5);
    vec3 env=textureLod(photo,uv,(MK==1||MK==2||MK==4||MK==5||MK==16)?5.8:3.6).rgb;
    env=mix(vec3(dot(env,vec3(.2126,.7152,.0722))),env,.36);

    #if MK == 1 || MK == 4
     float g=fract(sin(dot(floor(L.xy*vec2(140.,1.8)),vec2(.357,51.13)))*4321.);
     // Rich opaque metallic brushed steel: solid mid-dark steel shadows + broad softbox sweep (no chalky white, no glassy dark outlines).
     float br=.105+.58*band(y,.32,.30,.28)+.38*band(x,-.36,.32,.30)+.22*band(y,-.54,.34,.32)+.06*smoothstep(-.5,.9,r.y);
     float face=smoothstep(.08,.55,abs(normalize(cross(dFdx(L),dFdy(L))).z));
     l=mix(l,br*(1.+.20*(g-.5)/(1.+30.*fwidth(L.x))),.90*face);
     vec3 base=MK==4?vec3(.84,.82,.79):vec3(.96,.98,1.);
     vec3 color=vec3(.02)+base*l*(MK==4?.64:.70);
     color=mix(color,color*(MK==4?.72:.74)+env*(MK==4?.26:.30),locationMix);
    #elif MK == 16
     // Crisp brushed stainless steel matching Santos/PRX (MK == 2) metallic contrast, with longitudinal grain & zero mirror-edge snap.
     float grain=fract(sin(dot(floor(L.xy*vec2(120.,2.)),vec2(.357,51.13)))*4321.);
     float satin=.028+.74*band(y,.36,.18,.16)+.68*band(x,-.46,.22,.18)
       +.56*band(y,-.42,.18,.16)+.38*band(x,.34,.16,.14);
     satin*=1.+.22*(grain-.5)/(1.+30.*fwidth(L.x));
     vec3 color=vec3(.014)+vec3(.96,.98,1.)*satin*.68;
     color=mix(color,color*.72+env*.34,locationMix);
    #elif MK == 2 || MK == 18
     float g=fract(sin(dot(floor(L.xy*vec2(2.,120.)),vec2(51.13,.357)))*4321.);
     float br=.026+.74*band(x,.34,.17,.16)+.70*band(x,-.48,.22,.19)
       +.58*band(y,.42,.18,.16)+.44*band(y,-.38,.14,.12);
     l=mix(l,br*(1.+.23*(g-.5)/(1.+35.*fwidth(L.y))),.84*smoothstep(.15,.8,abs(normalize(cross(dFdx(L),dFdy(L))).z)));
     vec3 baseH=MK==18?vec3(.84,.82,.79):vec3(.96,.98,1.);
     vec3 color=vec3(.014)+baseH*l*(MK==18?.62:.68);
     color=mix(color,color*(MK==18?.70:.72)+env*(MK==18?.28:.34),locationMix);
    #elif MK == 3
     vec3 color=vec3(.018,.017,.016)+vec3(.88,.86,.83)*l*.64;
     color=mix(color,color*.55+env*.30,locationMix);
    #elif MK == 5
     float br=.05+.62*band(y,.30,.26,.24)+.54*band(x,-.35,.32,.28)+.40*band(y,-.42,.24,.22);
     vec3 color=vec3(.024,.023,.022)+vec3(.80,.78,.76)*br*.56;
     color=mix(color,color*.74+env*.25,locationMix);
    #elif MK == 6 || MK == 15
     // Heat-blued steel (Cartier Tank, Santos, Grand Seiko Snowflake seconds hand)
     float bl=MK==15?min(l,1.25):l;
     vec3 color=vec3(.004,.016,.065)+vec3(.04,.15,.54)*bl*.65;
     color=mix(color,color*.65+env*vec3(.08,.18,.35),locationMix);
    #elif MK == 7 || MK == 14
     // Warm 18k gold / gilt polish
     float gl=MK==14?min(l,1.25):l;
     vec3 color=vec3(.04,.028,.008)+vec3(1.,.84,.48)*gl*.74;
     color=mix(color,color*.58+env*vec3(.42,.34,.18),locationMix);
    #elif MK == 17
     // Rose gold with a broad warm bounce between the sharp strip reflections.
     vec3 gold=vec3(1.,.565,.31);
     vec3 color=gold*(.065+.76*l+.22*smoothstep(-.6,.8,r.y));
     color=mix(color,color*.55+env*gold*.62,locationMix);
    #elif MK == 8
     float glare=band(y+.30*x,.60,.22,.085)*smoothstep(-.2,.55,r.z);
     float fres=pow(max(0.,1.-abs(dot(n,v))),3.2);
     a=.002+.085*glare+.26*fres;
     vec3 color=mix(vec3(.82,.87,.95),vec3(.08,.10,.13)+env*.68,locationMix);
     a+=locationMix*.018;
    #elif MK == 9
     float cl=.003+.10*band(x,-.68,.22,.10)+.055*band(y,.80,.24,.12)+.008*band(y,-.3,.35,.26);
     vec3 color=vec3(.012,.013,.016)+vec3(.92,.94,.98)*cl;
     color=mix(color,color*.45+env*.065,locationMix);
    #elif MK == 10
     vec3 color=vec3(.010,.012,.016)+vec3(.18,.20,.24)*l*.55;
     color=mix(color,color*.60+env*.10,locationMix);
    #elif MK == 12
     float strip=.22+.49*band(y+.42*x,.24,.17,.22)+.34*band(x,-.31,.21,.28);
     float ml=mix(l,strip,.69);
     vec3 color=vec3(.014)+vec3(.97,.98,1.)*ml*.78;
     color=mix(color,color*.53+env*.38,locationMix);
    #elif MK == 19
     // Crisp liquid mirror chrome matching the case & bezel (MK == 0) high-contrast reflections, clean on small curved beads/plots.
     float pl=.010+.92*band(y,.48,.14,.045)+.86*band(x,-.50,.20,.055)
       +.74*band(y,-.46,.12,.045)+.64*band(x,.46,.16,.06);
     float pback=.035+.62*band(y,.12,.22,.09)+.58*band(x,.66,.14,.05)+.28*band(x,-.34,.18,.12);
     pl=mix(pback,pl+.035+.06*r.y,smoothstep(-.16,.16,r.z));
     vec3 color=vec3(.014)+vec3(.96,.98,1.)*pl*.74;
     color=mix(color,color*.53+env*.34,locationMix);
    #elif MK == 11
     // Flat mirror-polished steel with subtle room bounce so flat bezels (Santos, Tank) stay metallic silver without turning black or chalky.
     float roomFill=.13+.16*smoothstep(-.4,.8,r.y)+.08*band(x,.0,.65,.45);
     float ml=mix(roomFill,l,.56)+.25*band(x-.48*y,-.12,.28,.36);
     vec3 color=vec3(.016)+vec3(.96,.98,1.)*ml*.72;
     color=mix(color,color*.56+env*.34,locationMix);
    #else
     // High-contrast liquid mirror steel (for curved lugs, 72-facet fluted bezels, Jubilee links, crowned dial furniture).
     float ml=MK==13?min(l,1.25):l;
     vec3 color=vec3(.014)+vec3(.96,.98,1.)*ml*.72;
     color=mix(color,color*.53+env*.34,locationMix);
    #endif
    // Keep rich warmth in precious-metal midtones and shadows; only peak specular strips and grazing edges desaturate.
    float chroma=clamp((alloy.r-min(alloy.g,alloy.b))*3.,0.,1.);
    vec3 metal=color*(1.+.16*chroma)+vec3(.035+.10*smoothstep(-.5,.85,r.y))*chroma;
    float glint=.52*smoothstep(.76,1.30,metal.r)+.24*pow(1.-min(abs(dot(n,v)),1.),5.);
    gl_FragColor=vec4(metal*mix(alloy,vec3(1.),glint)*tint,a);
    #include <colorspace_fragment>
   }`
 })
 m.userData.shared=true
 if(kind===8)m.userData.noShadow=true
 return m
}

export const snow=sharedStd({color:0xcbd3d3,emissive:0x474c4d,roughness:.68,envMapIntensity:.35})

export const MAT={
 steelMirror: metalShader(0),
 linkSatin: metalShader(16),
 linkPolish: metalShader(19),
 handMetal: metalShader(13),
 goldHand: metalShader(14),
 bluedHand: metalShader(15),
 flatMirror: metalShader(11),
 cartierPolish: metalShader(12),
 steelBrushedV: metalShader(1),
 steelBrushedH: metalShader(2),
 tiMirror: metalShader(3),
 tiBrushedV: metalShader(4),
 tiLinkSatin: metalShader(16, 0xd8d5d0),
 tiBrushedH: metalShader(18),
 tiSatin: metalShader(5),
 bluedSteel: metalShader(6),
 goldMirror: metalShader(7),
 crystal: metalShader(8),
 blackBezel: metalShader(9),
 darkPvd: metalShader(10),
 lume: sharedStd({color:0xeaf1ec,emissive:0x525d58,roughness:.54,envMapIntensity:.35}),
 lumeBlue: sharedStd({color:0xeaf2f0,emissive:0x4b565c,roughness:.54,envMapIntensity:.35}),
 lumeCyan: sharedStd({color:0xeaf1ed,emissive:0x545f5b,roughness:.54,envMapIntensity:.35}),
 lumeGreen: sharedStd({color:0xeef2e6,emissive:0x525d54,roughness:.54,envMapIntensity:.35}),
 creamLume: sharedStd({color:0xebe3cd,emissive:0x4c4534,roughness:.58,envMapIntensity:.32}),
 blackLeather: sharedStd({color:0x151416,roughness:.62,metalness:.06,envMapIntensity:.36}),
 darkVoid: sharedBasic(0x07080a),
 blueCabochon: sharedStd({color:0x102c78,roughness:.18,metalness:.15,envMapIntensity:.95})
}

const lumeSpecs:[T.MeshStandardMaterial,number,number,number,number,number][]=[
 // [material, dayColor, dayEmissive, nightColor, nightEmissive, maxBoost]
 [snow,0xcbd3d3,0x474c4d,0x94f3ff,0x1cd4ff,1.65],          // Rolex Submariner / GMT Chromalight (icy blue)
 [MAT.lumeBlue,0xeaf2f0,0x4b565c,0x94f3ff,0x1cd4ff,1.55],  // Rolex Datejust Chromalight (icy blue)
 [MAT.lumeCyan,0xeaf1ed,0x545f5b,0x9cf8ff,0x2ce6f0,1.25],  // Tissot PRX BGW9 (cool cyan-blue)
 [MAT.lumeGreen,0xeef2e6,0x525d54,0xc8ffc4,0x46ff52,1.55], // Speedmaster & Royal Oak Super-LumiNova (green)
 [MAT.lume,0xeaf1ec,0x525d58,0xc8ffc4,0x46ff52,1.55],
 [MAT.creamLume,0xebe3cd,0x4c4534,0xc2ffc6,0x48ff62,1.65]  // Tudor Black Bay 58/54 Super-LumiNova (green)
]
const tmpDayC=new T.Color(), tmpNightC=new T.Color(), tmpDayE=new T.Color(), tmpNightE=new T.Color()
export function setLumePower(power:number){
 const p=T.MathUtils.clamp(power,0,1)
 for(const [mat,dayC,dayE,nightC,nightE,boost] of lumeSpecs){
  mat.color.copy(tmpDayC.setHex(dayC)).lerp(tmpNightC.setHex(nightC),p)
  mat.emissive.copy(tmpDayE.setHex(dayE)).lerp(tmpNightE.setHex(nightE),p)
  mat.emissiveIntensity=1+p*boost
 }
}

export function sharedStd(opts:T.MeshStandardMaterialParameters){
 const m=new T.MeshStandardMaterial(opts)
 m.userData.shared=true
 return m
}
export function sharedBasic(color:number){
 const m=new T.MeshBasicMaterial({color})
 m.userData.shared=true
 return m
}

export function canvasTex(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void){
 const el=document.createElement('canvas')
 el.width=w; el.height=h
 paint(el.getContext('2d')!)
 const tex=new T.CanvasTexture(el)
 tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=16
 return tex
}

export function grid(nx:number,ny:number,point:(u:number,v:number)=>Point){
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

export function polar(profile:Pair[],flutes=0,depth=0,segments?:number,sharpness=.82){
 const nx=segments??(flutes?flutes*20:256), ny=profile.length-1
 const g=grid(nx,ny,(u,v)=>{
  const [radius,z]=profile[Math.round(v*ny)]
  const t=u*tau
  const cut=flutes?(1-T.MathUtils.smoothstep(Math.acos(cos(flutes*t))/pi,0,sharpness)):0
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

export function put(parent:T.Object3D,g:T.BufferGeometry,m:T.Material|T.Material[],x=0,y=0,z=0){
 const mesh=new T.Mesh(g,m); mesh.position.set(x,y,z); parent.add(mesh)
 mesh.castShadow=Array.isArray(m)?true:!m.userData.noShadow
 return mesh
}

export function groupAt(parent:T.Object3D,x=0,y=0,z=0,angle=0){
 const g=new T.Group(); g.position.set(x,y,z); g.rotation.z=angle; parent.add(g); return g
}

export function box(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,b=.04){
 return put(p,new RoundedBoxGeometry(w,h,d,4,b),m,x,y,z)
}

export function coin(p:T.Object3D,m:T.Material,r:number,z:number,h:number,x=0,y=0){
 return put(p,new T.CylinderGeometry(r,r,h,96).rotateX(pi/2),m,x,y,z+h/2)
}

export function wire(p:T.Object3D,m:T.Material,r:number,w:number,z:number,x=0,y=0){
 return put(p,new T.TorusGeometry(r,w,16,128),m,x,y,z)
}

export function slab(parent:T.Object3D,points:Pair[],mat:T.Material,z:number,h:number,bevel=.025){
 const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
 return put(parent,new T.ExtrudeGeometry(path,{depth:h,bevelThickness:bevel,bevelSize:bevel,bevelSegments:4}),mat,0,0,z)
}

// Fits a single pure convex oval from the lug attachment point (0, startY, startZ)
// smoothly around the wrist (a, b) to the underside clasp, with no straight ramp or inward pinch.
export function wristCurve(a:number,b:number,startY:number,startZ:number,clearance=1.5){
 const ry=a+clearance, rz=b+clearance
 const Ry=Math.max(ry,startY+2.5)
 const c=Math.sqrt(Math.max(.04,1-(startY/Ry)**2))
 const dz=Math.max(0,(startZ+b-rz*c)/(1+c))
 const cz=-b+dz, Rz=rz+dz
 const theta0=atan2(startY/Ry,(startZ-cz)/Rz)
 const pts:T.Vector3[]=[]
 const steps=120
 for(let j=0;j<=steps;j++){
  const t=theta0+(pi-theta0)*j/steps
  pts.push(new T.Vector3(0,Ry*sin(t),cz+Rz*cos(t)))
 }
 return new T.CatmullRomCurve3(pts)
}

// Follow the visible top of an integrated bracelet. A short lead follows
// the case slope, then the curve meets the wrist ellipse at its tangent.
export function integratedCurve(a:number,b:number,y:number,z:number,depth:number,slope:number){
 const ry=a+depth+.18, rz=b+depth+.18
 const start=new T.Vector3(0,y,z)
 // A shorter lead keeps the first few links closer to a small wrist.
 const lead=T.MathUtils.clamp((ry-y)*.36,3.5,6.5)
 const control=new T.Vector3(0,y+lead,z-lead*(slope+.14*T.MathUtils.smoothstep(y/ry,.5,.84)))
 const x=control.y/ry, h=(control.z+b)/rz
 const join=atan2(x,h)+Math.acos(min(1,1/hypot(x,h)))
 const point=(t:number)=>new T.Vector3(0,ry*sin(t),rz*cos(t)-b)
 const bend=new T.QuadraticBezierCurve3(start,control,point(join))
 const points=bend.getPoints(30)
 for(let i=1;i<=90;i++)points.push(point(join+(pi-join)*i/90))
 return new T.CatmullRomCurve3(points)
}

// Sweep a rounded section along the hinge pin. The last rings roll into
// closed end faces. A lower exponent gives a flatter, wider brushed table.
export function braceletLink(parent:T.Group,material:T.Material,w:number,h:number,d:number,exponent:number,bevel:number){
 const b=min(bevel,w*.2,h*.2,d*.2)
 const section=(n:number)=>Math.sign(n)*pow(abs(n),exponent)
 // Quarter-round shoulders meet a slightly arched face across the pin.
 const edge=[ [w/2-b,0,1],[w/2-.5*b,.134,1],[w/2-.134*b,.5,1],[w/2,1,1],[w/2,1,0] ]
 const rings=[...edge.map(([x,c,k])=>[-x,c,k]).reverse(),[-w*.28,0,1],[0,0,1],[w*.28,0,1],...edge]
 const g=grid(48,rings.length-1,(u,v)=>{
  const [x,cut,k]=rings[Math.round(v*(rings.length-1))]
  const t=u*tau
  const across=2*x/w
  const roll=min(w*.032,.18)*across*across
  return [x,k*(h/2-b*cut-min(h*.04,.14)*pow(across,4))*section(cos(t)),k*(d/2-b*cut-roll)*section(sin(t))]
 })
 const normals=g.attributes.normal
 for(let i=0;i<rings.length;i++){
  const j=i*49
  if(i<2||i>=rings.length-2){
   for(let k=j;k<=j+48;k++)normals.setXYZ(k,i<2?-1:1,0,0)
   continue
  }
  const n=new T.Vector3().fromBufferAttribute(normals,j).add(new T.Vector3().fromBufferAttribute(normals,j+48)).normalize()
  for(const k of [j,j+48])normals.setXYZ(k,n.x,n.y,n.z)
 }
 put(parent,g,material)
}

// Builds a realistic padded stitched leather strap wrapping around the wrist ellipse.
let cachedLeatherMat:T.MeshStandardMaterial|undefined
function getLeatherMat(){
 if(cachedLeatherMat)return cachedLeatherMat
 const leatherGrainTex=canvasTex(512,512,c=>{
  c.fillStyle='#1b1a1a'; c.fillRect(0,0,512,512)
  let seed=401
  const rand=()=>(seed=seed*16807%2147483647)/2147483647
  for(let i=0;i<7800;i++){
   const x=rand()*512, y=rand()*512, r=1+rand()*4
   const v=Math.round(10+rand()*35)
   c.fillStyle=`rgb(${v},${v},${v+1})`
   c.beginPath(); c.ellipse(x,y,r*1.6,r,rand()*pi,0,tau); c.fill()
  }
  for(const x of [29,483]){
   c.fillStyle='#0e0c0d'; c.fillRect(x-6,0,12,512)
   for(let y=0;y<512;y+=32){
    c.fillStyle='#494646'; c.fillRect(x-2,y+3,4,24)
   }
  }
 })
 leatherGrainTex.wrapT=T.RepeatWrapping
 leatherGrainTex.repeat.set(1,6)
 cachedLeatherMat=sharedStd({
  map:leatherGrainTex,bumpMap:leatherGrainTex,bumpScale:.48,
  roughness:.49,metalness:0,envMapIntensity:.58
 })
 return cachedLeatherMat
}

export function buildLeatherStrap(root:T.Group,a:number,b:number,startY:number,startZ:number,wStart:number,wEnd:number,thick=2.6,material?:T.Material,rolled=false){
 const mat=material??getLeatherMat()
 for(const sign of [-1,1]){
  const p=groupAt(root); p.rotation.z=sign<0?pi:0
  const curve=wristCurve(a,b,startY,startZ,thick*.5+.12)
  const len=curve.getLength()
  // Sweep the same leather around the spring bar, preserving grain and tangency.
  const extra=rolled?18:0
  const g=grid(96,100+extra,(u,row)=>{
   const step=Math.round(row*(100+extra))-extra
   const v=Math.max(0,step)/100
   const turn=step<0?-step*pi/(2*extra):0
   const pt=curve.getPointAt(v)
   const tan=curve.getTangentAt(v)
   const taper=T.MathUtils.smoothstep(v*len,5,55)
   const w=T.MathUtils.lerp(wStart,wEnd,taper)
   const ang=-u*tau
   const x=Math.sign(cos(ang))*pow(abs(cos(ang)),.36)
   const pad=sin(ang)>0?.52*(1-x*x)*T.MathUtils.smoothstep(v*len,1,5):0
   const z=Math.sign(sin(ang))*pow(abs(sin(ang)),.48)*thick*.5*cos(turn)+pad
   const along=-thick*.5*sin(turn)
   return [x*w*.5,pt.y-tan.z*z+tan.y*along,pt.z+tan.y*z+tan.z*along]
  })
  const {position,uv}=g.attributes
  for(let i=0;i<uv.count;i++){
   const step=Math.round(uv.getY(i)*(100+extra))-extra
   const v=Math.max(0,step)/100
   const w=T.MathUtils.lerp(wStart,wEnd,T.MathUtils.smoothstep(v*len,5,55))
   uv.setXY(i,.5+position.getX(i)/w,step<0?step*pi*thick/(4*extra*len):v)
  }
  put(p,g,mat)
 }
}

// Reusable 3-link Oyster-style bracelet (used by Black Bay, Speedmaster, etc. with custom finishes)
export function buildThreeLinkBracelet(
 root:T.Group,a:number,b:number,
 startY:number,startZ:number,
 wStart:number,wEnd:number,
 outerMat:T.Material,centerMat:T.Material,sideMat:T.Material,
 linkPitch=6.2,linkThick=3.1,riveted=false
){
 for(const sign of [-1,1]){
  const p=groupAt(root); p.rotation.z=sign<0?pi:0
  const curve=wristCurve(a,b,startY,startZ,1.75)
  const len=curve.getLength()
  const at=(s:number)=>curve.getPointAt(T.MathUtils.clamp(s/len,0,1))
  // Full-depth curved 3-link solid end-link starting deep under the bezel (y = startY - 6.5)
  // Keep its outside edges flush with the lug walls.
  const cw0=wStart*.42, ow0=wStart*.29
  for(const row of [-1,0,1]){
   const xPos=row?(row*(cw0*.5+ow0*.5)):0
   const w=row?ow0:cw0
   const elG=grid(8,24,(u,v)=>{
    const y=T.MathUtils.lerp(startY-6.5,startY+.84,v)
    const zTop=T.MathUtils.lerp(startZ+4.3,startZ+linkThick*.48,Math.pow(v,1.6))+(row?0:.18)-.24*pow(2*u-1,4)-.34*pow(v,9)
    return [xPos+(u-.5)*w,y,zTop]
   })
   put(p,elG,row?outerMat:centerMat)
   // Solid backing block filling the underside of the end link
   box(p,row?outerMat:centerMat,xPos,startY-3.05,startZ-.12,w,7.2,linkThick*.9,.52)
  }
  const n=Math.max(5,Math.round(len/linkPitch)), pitch=len/n
  for(const row of [-1,0,1]){
   const stagger=row?0:.48
   for(let i=-1;i<n;i++){
    const s0=Math.max(0,(i+stagger)*pitch), s1=Math.min(len,(i+1+stagger)*pitch)
    if(s1-s0<.25)continue
    const from=at(s0), to=at(s1)
    const mid=from.clone().lerp(to,.5)
    const h=from.distanceTo(to)
    const taper=min(1,s0/42)
    const totalW=T.MathUtils.lerp(wStart,wEnd,taper)
    const cw=totalW*.42, ow=totalW*.285
    const xPos=row?(row*(cw*.5+ow*.5+.05)):0
    const w=row?ow:cw
    const o=groupAt(p,xPos,mid.y,mid.z+(row?0:.08))
    o.rotation.x=atan2(to.z-from.z,to.y-from.y)
    braceletLink(o,row?outerMat:centerMat,w,Math.max(.4,h-.06),linkThick,.26,.28)
    // Optional vintage rivet pin heads on outer link flanks (Black Bay 58)
    if(riveted&&row!==0&&i>=0&&i<5){
     coin(o,sideMat,.52,-.175,.35,row*(w*.5+.04),0).rotation.y=pi/2
    }
   }
  }
 }
}

// Each side of the Cartier dial has a shared baseline. Shear the corner
// numerals toward the pinion while keeping their serifs on that baseline.
export function cartierRomans(c:CanvasRenderingContext2D,w:number,h:number,santos:boolean,date=false){
 // The Santos has a larger railway and shorter, wider strokes than the Tank.
 const santosWidths=[.18,.052,.105,.15,.192,.111,.146,.174,.214,.142,.105,.16]
 const labels=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI']
 c.fillStyle='#121317'

 for(let i=0;i<12;i++){
  if(date&&i===6)continue
  const side=Math.round(i/3)%4, offset=(i+1)%3-1
  const span=side%2?h:w, depth=side%2?w:h
  const inner=santos?.328:side%2?.306:.335
  const outer=santos?(side===2?.442:.448):side===2?.445:.464
  const glyph=labels[i]
  const height=depth*(outer-inner)
  const width=span*(santos?santosWidths[i]:glyph.length===1?.075:glyph.length===2?.145:.182)
  c.save()
  c.translate(w/2,h/2); c.rotate(side*pi/2)
  signature(c,glyph,offset*span*(santos?.222:.239),-depth*inner-height/2,width,height,santos?-3:1,-offset*span*(santos?.068:.081))
  c.restore()
 }
}
