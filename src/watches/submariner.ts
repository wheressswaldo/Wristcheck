import {inscription,signature} from './dial-print.ts'
import * as T from 'three'
import {SVGLoader} from 'three/addons/loaders/SVGLoader.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const {sin,cos,PI:pi,sqrt,pow,abs}=Math
const tau=pi*2
type Pair=[number,number]
type Point=[number,number,number]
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

// Rectangular strip lights and dark flags reflected in camera space.
// The camera is fixed. Rotating the forearm changes the reflected direction.
function finish(kind:number,day=0,night=0,metal=0xffffff){
 return new T.ShaderMaterial({
  uniforms:{angle:studioAngle,tint:lightColor,photo:reflection,locationMix,
   day:{value:new T.Color(day)},night:{value:new T.Color(night)},metal:{value:new T.Color(metal)}},
  defines:{FINISH:kind},
  side:T.DoubleSide, transparent:kind===3,depthWrite:kind!==3,
  vertexShader:`
  centroid varying vec3 N;
  varying vec3 P,L;
  void main(){
    #if FINISH == 6
      N=normalMatrix*normalize(normal+vec3(position.x*.18,position.y*.032,0.));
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
  uniform vec3 tint,day,night,metal;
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
    #if FINISH == 1
      float g=fract(sin(dot(floor(L.xy*vec2(120.,2.)),vec2(.357,51.13)))*4321.);
      // Broad satin reflections on the link faces, sharper at the shoulders.
      float b=.058+.62*band(y,.42,.33,.32)+.34*band(y,-.56,.27,.26)
        +.16*band(x,-.38,.48,.45)+.085*smoothstep(-.9,.4,r.z);
      float face=abs(normalize(cross(dFdx(L),dFdy(L))).z);
      l=mix(l,b*(1.+.34*(g-.5)/(1.+18.*fwidth(L.x))),.94*smoothstep(.05,.64,face));
    #elif FINISH == 2 || FINISH == 5
      l=.004+.15*band(x,-.71,.21,.088)+.045*band(y,.84,.22,.11)+.004*band(y,-.3,.35,.26);
    #elif FINISH == 3
      float glare=band(y+.32*x,.625,.235,.082)*smoothstep(-.2,.55,r.z);
      a=.009+.088*glare+.24*pow(max(0.,1.-abs(dot(n,v))),3.);
      l=.83;
    #elif FINISH == 4
      l=.06+.69*band(y,.34,.30,.24)+.31*band(x,-.62,.22,.18)+.47*band(y,-.59,.23,.19)+.16*l;
    #elif FINISH == 6
      l=min(l,1.25);
    #endif
    vec2 uv=vec2(atan(r.z,r.x)/6.283185+.5,asin(clamp(r.y,-1.,1.))/3.141593+.5);
    vec3 env=textureLod(photo,uv,FINISH==1?6.:3.7).rgb;
    env=mix(vec3(dot(env,vec3(.2126,.7152,.0722))),env,.38);
    vec3 color=vec3(.96,.98,1.)*l;
    #if FINISH == 2 || FINISH == 5
      color=mix(color,color*.26+.002+env*.057,locationMix);
      #if FINISH == 5
        // The ceramic colour boundary passes through 6 and 18 in bezel space.
        float split=smoothstep(-fwidth(L.y),fwidth(L.y),L.y);
        color+=mix(day,night,split)*(.74+1.8*l);
      #endif
    #elif FINISH == 3
      color=mix(color,.08+env*.7,locationMix);
      a+=locationMix*.021;
    #else
      color=vec3(.014)+color*.68;
      color=mix(color,color*(FINISH==1?.72:.53)+env*.34,locationMix);
    #endif
    gl_FragColor=vec4(color*metal*tint,a);
    #include <colorspace_fragment>
  }`
 })
}
const mirror=finish(0), satin=finish(1), ceramic=finish(2), crystal=finish(3)
const machined=finish(4), steelHand=finish(6)
const roseMirror=finish(0,0,0,0xffc1a2),roseEdge=finish(4,0,0,0xffbf9d)
const roseHand=finish(6,0,0,0xffbb91)
const rosePrint=new T.MeshStandardMaterial({color:0xffd1b8,metalness:.31,roughness:.42,emissive:0x6b3825})
function arrow(color:number,emissive:number){
 return new T.MeshStandardMaterial({color,metalness:.38,roughness:.23,emissive})
}
// The lower half of the 24-hour insert covers daylight hours, 06 to 18.
const gmtFinishes={
 blnr:{insert:finish(5,0x11419e),arrow:arrow(0x0057cf,0x001763),text:'#f6f6f6'},
 blro:{insert:finish(5,0xac2036,0x242b65),arrow:arrow(0xe31228,0x630409),text:'#f6f6f6'},
 chnr:{insert:finish(5,0x884822),arrow:rosePrint,text:'#f2b793'},
 grnr:{insert:finish(5,0x78797a),arrow:arrow(0x00934b,0x003718),text:'#00aa58'}
}
type GMT=keyof typeof gmtFinishes
const dark=new T.MeshBasicMaterial({color:0x08090c})
export const snow=new T.MeshStandardMaterial({color:0xcbd3d3,emissive:0x474c4d,roughness:.68,envMapIntensity:.35})
const print=new T.MeshStandardMaterial({color:0xc3c6c8,metalness:.27,roughness:.49,envMapIntensity:.93,emissive:0x474b50})

function map(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void){
 const sheet=document.createElement('canvas')
 sheet.width=w;sheet.height=h
 paint(sheet.getContext('2d')!)
 const tex=new T.CanvasTexture(sheet)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=16
 return tex
}
export function coronet(c:CanvasRenderingContext2D,x:number,y:number,s:number){
 c.save();c.translate(x,y);c.scale(s,s)
 for(let j=-2;j<=2;j++){
  const h=-.96+j*j*.11
  c.beginPath();c.moveTo(j*.147-.085,.71);c.lineTo(j*.4,h);c.lineTo(j*.147+.085,.71);c.fill()
  c.beginPath();c.arc(j*.4,h,.104,0,tau);c.fill()
 }
 c.beginPath();c.ellipse(0,.71,.411,.263,0,0,tau);c.fill()
 c.fillStyle='#060609';c.beginPath();c.ellipse(0,.77,.30,.092,0,0,tau);c.fill()
 c.restore()
}
export function wordmark(c:CanvasRenderingContext2D){
 c.save()
 c.translate(-3.48,-4.99);c.scale(.0109,.01065)
 const letters=[
 'M0 0H77C126 0 126 48 88 52L108 84H120V98H85L60 57H37V84H51V98H0V84H13V14H0Z M37 14V43H72C95 43 95 14 72 14Z',
 'M192 -2C268 -2 268 100 192 100C116 100 116 -2 192 -2Z M192 12C151 12 151 86 192 86C233 86 233 12 192 12Z',
 'M273 0H325V14H311V84H350Q360 84 363 64H374L371 98H273V84H287V14H273Z',
 'M394 0H498L501 26H490Q488 14 479 14H431V42H460V34H471V64H460V56H431V84H479Q490 84 492 70H503L500 98H394V84H407V14H394Z',
 'M519 0H568V14H559L580 37L602 14H593V0H636V14H624L591 48L625 84H638V98H587V84H597L574 59L551 84H561V98H517V84H528L563 48L530 14H519Z'
 ]
 for(const letter of letters)c.fill(new Path2D(letter),'evenodd')
 c.restore()
}
// Keep specular reflections on the sapphire. The print only receives diffuse light.
type Dial='date'|'noDate'|GMT
function makeDial(kind:Dial){
 const hasDate=kind!=='noDate'
 return new T.MeshLambertMaterial({color:0xf2fbff,map:map(3072,3072,c=>{
 c.translate(1536,1536);c.scale(100,100)
 const gradient=c.createRadialGradient(-6,-8,0,0,0,15)
 gradient.addColorStop(0,'#15161a');gradient.addColorStop(1,'#020305')
 c.fillStyle=gradient;c.fillRect(-16,-16,32,32)
 c.fillStyle='#f6f6f6'
 for(let i=0;i<60;i++){
  if(i<28||i>32)c.fillRect(i%5?-.044:-.085,-13.64,i%5?.088:.17,.7)
  c.rotate(pi/30)
 }
 coronet(c,0,-6.25,1.055)
 wordmark(c)
 inscription(c,hasDate?'OYSTER PERPETUAL DATE':'OYSTER PERPETUAL',-3.28,hasDate?9.49:8.62,hasDate?.47:.52,16)
 if(kind!=='date'&&kind!=='noDate'){
  c.fillStyle=gmtFinishes[kind].text
  inscription(c,'GMT-MASTER II',4.78,7.46,.58,18)
  c.fillStyle='#f6f6f6'
 }else{
  inscription(c,'SUBMARINER',3.87,7.46,.61,21)
  inscription(c,'1000',4.98,2.38,.59,16,-2.23)
  inscription(c,'ft',4.98,.72,.59,15,-.54,.22)
  inscription(c,'= 300',4.98,2.32,.59,15,1.23)
  inscription(c,'m',4.89,.85,.72,13,3.01,.20)
 }
 inscription(c,'SUPERLATIVE CHRONOMETER',5.94,9.44,.50,19)
 inscription(c,'OFFICIALLY CERTIFIED',6.85,7.37,.50,19)
 coronet(c,0,13.21,.32)
 for(const sign of [-1,1]){
  c.save();c.rotate(-sign*.112);inscription(c,sign<0?'SWISS':'MADE',13.2,1.95,.38,19);c.restore()
 }
})})}
const dials=new Map<Dial,T.MeshLambertMaterial>()
const dateMap=map(512,384,c=>{
 const grad=c.createLinearGradient(0,0,0,384)
 grad.addColorStop(0,'#767783');grad.addColorStop(.22,'#dddfe2');grad.addColorStop(1,'white')
 c.fillStyle=grad;c.fillRect(0,0,512,384);c.fillStyle='black'
 inscription(c,'6',194,245,221,11,256)
})
// Project the window up to the lens. As the viewer moves the date
// slides behind the aperture and disappears at grazing angles.
const lensMaterial=new T.ShaderMaterial({
 uniforms:{stamp:{value:dateMap},tint:lightColor},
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
 uniform vec3 tint;
 void main(){
  vec2 p=coord*(1.+.009*dot(coord,coord))-eye.xy/max(.23*length(eye),eye.z)*1.55;
  vec2 q=p/vec2(4.65,3.16)+.5;
  float edge=max(abs(q.x-.5),abs(q.y-.5));
  vec3 col=mix(texture2D(stamp,q).rgb,vec3(.002,.004,.008),smoothstep(.482,.5,edge));
  gl_FragColor=vec4(col*tint,1.);
  #include <colorspace_fragment>
 }`
})
export const inner=new T.MeshStandardMaterial({side:T.DoubleSide,metalness:.72,roughness:.28,envMapIntensity:.85,map:map(8192,192,c=>{
 const g=c.createLinearGradient(0,0,0,192)
 g.addColorStop(0,'#d8dadc');g.addColorStop(.25,'#a6a8ac');g.addColorStop(.9,'#46484e');g.addColorStop(1,'#1c1d20')
 c.fillStyle=g;c.fillRect(0,0,8192,192)
 c.fillStyle='#bfc2c6'
 for(let i=0;i<60;i++){
  if(!i){coronet(c,0,92,48);coronet(c,8192,92,48)}
  else signature(c,'ROLEX'[(i+4)%5],8192*i/60,94,53,62)
 }
})})

inner.userData.shared=true

// Parametric surfaces. Dimensions in millimetres, dial normal along +Z.
function grid(nx:number,ny:number,point:(u:number,v:number)=>Point){
 const p=[],uv=[],idx=[]
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const u=i/nx,v=j/ny
  p.push(...point(u,v));uv.push(u,v)
  const k=j*(nx+1)+i
  if(i*j)idx.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}
function polar(profile:Pair[],flutes=0,depth=0){
 const segments=flutes?flutes*24:512
 const g=grid(segments,profile.length-1,(u,v)=>{
  const [radius,z]=profile[Math.round(v*(profile.length-1))]
  const t=u*tau
  const scallop=1-T.MathUtils.smoothstep(Math.acos(cos(flutes*t))/pi,0,.86)
  const r=radius-Math.min(depth,radius)*scallop
  return [sin(t)*r,cos(t)*r,z]
 })
 const n=g.attributes.normal
 for(let j=0;j<profile.length;j++){
  const a=j*(segments+1), b=a+segments
  const avg=new T.Vector3().fromBufferAttribute(n,a).add(new T.Vector3().fromBufferAttribute(n,b)).normalize()
  n.setXYZ(a,avg.x,avg.y,avg.z); n.setXYZ(b,avg.x,avg.y,avg.z)
 }
 return g
}
function put(group:T.Object3D,g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){
 const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);group.add(mesh)
 mesh.castShadow=m!==crystal && m!==inner
 return mesh
}
function groupAt(parent:T.Object3D,x=0,y=0,z=0,angle=0){
 const obj=new T.Group();obj.position.set(x,y,z);obj.rotation.z=angle;parent.add(obj);return obj
}
function slab(parent:T.Object3D,points:Pair[],mat:T.Material,z:number,h:number,bevel=.025){
 const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
 return put(parent,new T.ExtrudeGeometry(path,{depth:h,bevelThickness:bevel,bevelSize:bevel,bevelSegments:5}),mat,0,0,z)
}
function box(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,b=.04){
 return put(p,new RoundedBoxGeometry(w,h,d,5,b),m,x,y,z)
}
function coin(p:T.Object3D,mat:T.Material,r:number,z:number,h:number,x=0,y=0){
 const g=new T.CylinderGeometry(r,r,h,96).rotateX(pi/2)
 return put(p,g,mat,x,y,z+h/2)
}
function wire(p:T.Object3D,r:number,w:number,z:number,x=0,y=0,mat:T.Material=mirror){
 return put(p,new T.TorusGeometry(r,w,16,r>10?512:96),mat,x,y,z)
}

function dialAssembly(parent:T.Object3D,kind:Dial){
 const hasDate=kind!=='noDate'
 const p=groupAt(parent,0,0,8.94)
 const handMetal=kind==='chnr'?roseHand:steelHand
 const dial=dials.get(kind)??makeDial(kind)
 dials.set(kind,dial)
 put(p,new T.CircleGeometry(15.36,384),dial).receiveShadow=true
 put(p,polar([[13.82,.01],[14.44,2.34]]),inner)
 wire(p,13.8,.07,.06)
 put(p,polar([[14.44,2.34],[14.54,2.42],[14.94,2.44],[14.94,2.73]]),machined)
 for(let i=0;i<12;i++){
  if(i===3&&hasDate)continue
  const marker=groupAt(p,0,0,0,-i*pi/6)
  if(i===0){
   slab(marker,[[-1.7,12.4],[1.7,12.4],[0,8.23]],handMetal,.04,.42,.07)
   slab(marker,[[-1.44,12.23],[1.44,12.23],[0,8.67]],snow,.47,.045)
  }else if(i%3===0){
   box(marker,handMetal,0,10.48,.27,1.75,4.24,.52,.1)
   box(marker,snow,0,10.48,.54,1.4,3.91,.09)
  }else{
   coin(marker,handMetal,1.28,.02,.46,0,11.2)
   wire(marker,1.2,.099,.47,0,11.2,handMetal)
   coin(marker,snow,1.10,.47,.085,0,11.2).receiveShadow=true
  }
 }
 const hour=groupAt(p,0,0,.84,58*pi/180)
 slab(hour,[[-.55,-.4],[-.62,6.4],[-.72,6.81],[0,8.37],[.72,6.81],[.62,6.4],[.55,-.4]],handMetal,0,.12,.055)
 box(hour,snow,0,2.61,.195,.83,3.46,.045,.012)
 slab(hour,[[-.36,6.77],[0,7.8],[.36,6.77]],snow,.14,.02)
 coin(hour,handMetal,1.57,.03,.15,0,5.32)
 wire(hour,1.48,.09,.17,0,5.32,handMetal)
 coin(hour,snow,1.34,.18,.035,0,5.32)
 for(let i=0;i<3;i++){
  const a=i*tau/3
  box(hour,handMetal,.69*sin(a),5.32+.69*cos(a),.24,.17,1.45,.07).rotation.z=-a
 }
 // Home time 09:10 on the 24-hour scale, local time 10:10.
 const gmt=kind!=='noDate'&&kind!=='date'
 if(gmt){
  const arrow=gmtFinishes[kind].arrow
  const hand=groupAt(p,0,0,1.21,-(9+10/60)*tau/24)
  box(hand,arrow,0,5.16,.04,.32,10.42,.08,.02)
  slab(hand,[[-1.49,10.04],[1.49,10.04],[0,13.58]],arrow,0,.08,.026)
  slab(hand,[[-1.05,10.35],[1.05,10.35],[0,12.88]],snow,.09,.025,.009)
 }
 const minute=groupAt(p,0,0,gmt?1.49:1.32,-(gmt?60:63)*pi/180)
 slab(minute,[[-.26,-.56],[-.26,1.52],[-.59,1.98],[-.59,11.18],[0,13.28],[.59,11.18],[.59,1.98],[.26,1.52],[.26,-.56]],handMetal,0,.12,.055)
 box(minute,snow,0,6.63,.16,.86,9.02,.055)
 const seconds=groupAt(p,0,0,1.95,gmt?2.30:hasDate?1.39:-1.31)
 seconds.name='seconds-hand'
 seconds.userData.baseAngle=seconds.rotation.z
 box(seconds,handMetal,0,4.63,0,.135,17.5,.12)
 box(seconds,kind==='chnr'?rosePrint:print,0,4.63,.066,.075,17.5,.019)
 coin(seconds,handMetal,.51,0,.16,0,-4.52)
 coin(seconds,snow,.63,.02,.11,0,7.45)
 wire(seconds,.689,.084,.126,0,7.45,handMetal)
 coin(p,handMetal,1.02,.61,1.01)
 coin(p,handMetal,.83,1.65,.48);wire(p,.76,.073,2.14,0,0,handMetal)
 coin(p,dark,.24,2.15,.08);wire(p,.22,.05,2.24)
 // One continuous sapphire edge, with a narrow dark seat below the bevel.
 put(p,polar([[14.91,2.56],[14.91,3.19],[14.90,3.24],[14.78,3.37],[14.73,3.39],[14.65,3.39],[0,3.39]]),crystal).renderOrder=1
 if(!hasDate)return
 // Enlarged date under a domed sapphire surface. Optical distortion is approximate.
 const lens=groupAt(p,10.23,0,3.41)
 const dome=grid(192,48,(u,v)=>{
  const t=u*tau,k=sin(v*pi/2)
  return [3.06*k*Math.sign(cos(t))*pow(abs(cos(t)),.64),2.48*k*Math.sign(sin(t))*pow(abs(sin(t)),.64),1.22*cos(v*pi/2)]
 })
 const aperture=new T.Shape()
 for(let i=0;i<192;i++){
  const j=48*193+i
  const x=dome.attributes.position.getX(j),y=dome.attributes.position.getY(j)
  if(i===0)aperture.moveTo(x,y)
  else aperture.lineTo(x,y)
 }
 put(lens,new T.ShapeGeometry(aperture),lensMaterial)
 put(lens,dome,crystal).renderOrder=2
}

function scallopedRim(p:T.Object3D,edge:T.Material){
 // Intersect a turned shoulder with vertical cylindrical cutter profiles.
 // Split the ruled surfaces to keep the edges of the cuts crisp.
 const profile:Pair[]=[[19.28,8.49],[20.19,8.76],[20.24,8.85],[20.24,9.86],[20.20,9.98],[19.46,10.73],[19.31,10.78]]
 for(let j=1;j<profile.length;j++){
  const [r0,z0]=profile[j-1],[r1,z1]=profile[j]
  put(p,grid(60*72,Math.abs(r0-r1)>.2?28:2,(u,v)=>{
   const t=tau*u,phi=(u*60-Math.round(u*60))*tau/60
   const outer=r0+(r1-r0)*v
   const z=z0+(z1-z0)*v
   const axis=20.41+.54*Math.max(0,9.95-z),bit=.831
   const cut=axis*cos(phi)-sqrt(Math.max(0,bit**2-(axis*sin(phi))**2))
   const r=Math.min(outer,cut)
   return [r*sin(t),r*cos(t),z]
  }),edge)
 }
}
function bezel(p:T.Object3D,gmt?:GMT){
 const rose=gmt==='chnr'
 const engraving=rose?rosePrint:print
 put(p,polar([[18.3,8.13],[19.67,8.15],[19.67,8.55],[18.9,8.62]]),dark)
 scallopedRim(p,rose?roseEdge:machined)
 put(p,polar([[19.37,10.04],[19.45,10.71],[19.34,10.84],[19.21,10.86]]),rose?roseMirror:mirror)
 put(p,polar([[19.29,10.8],[19.28,10.87],[15.47,11.66],[15.39,11.56]]),gmt?gmtFinishes[gmt].insert:ceramic)
 put(p,polar([[15.44,11.62],[15.36,11.70],[15.31,11.71],[15.14,11.71],[15.09,11.70],[14.96,11.57],[14.96,11.32],[14.89,11.30]]),machined)
 // Stamped numerals with radiused outer corners and smaller counters.
 const glyphs:Record<string,string>={
  '0':'M-18 -50 H18 Q30 -50 30 -38 V38 Q30 50 18 50 H-18 Q-30 50 -30 38 V-38 Q-30 -50 -18 -50 Z M-12 -35 Q-15 -35 -15 -32 V32 Q-15 35 -12 35 H12 Q15 35 15 32 V-32 Q15 -35 12 -35 Z',
  '1':'M-7 -50 H7 V50 H-7 Z',
  '2':'M-30 -22 V-38 Q-30 -50 -18 -50 H18 Q30 -50 30 -38 V-6 Q30 2 20 4 L-15 14 V35 H30 V50 H-30 V12 Q-30 3 -21 0 L15 -10 V-32 Q15 -35 12 -35 H-12 Q-15 -35 -15 -32 V-22 Z',
  '3':'M-30 -21 V-38 Q-30 -50 -18 -50 H18 Q30 -50 30 -38 V-9 Q30 -3 26 0 Q30 4 30 9 V38 Q30 50 18 50 H-18 Q-30 50 -30 38 V21 H-15 V32 Q-15 35 -12 35 H12 Q15 35 15 32 V8 H-7 V-7 H15 V-32 Q15 -35 12 -35 H-12 Q-15 -35 -15 -32 V-21 Z',
  '4':'M11 -50 H26 V10 H35 V25 H26 V50 H11 V25 H-35 V10 Z M11 -26 L-16 10 H11 Z',
  '6':'M30 -21H15V-35H-15V-9H18Q30 -9 30 3V38Q30 50 18 50H-18Q-30 50 -30 38V-38Q-30 -50 -18 -50H18Q30 -50 30 -38Z M-15 6V35H15V6Z',
  '8':'M-18 -50H18Q30 -50 30 -38V-10Q30 -3 24 0Q30 3 30 10V38Q30 50 18 50H-18Q-30 50 -30 38V10Q-30 3 -24 0Q-30 -3 -30 -10V-38Q-30 -50 -18 -50Z M-15 -35V-7H15V-35Z M-15 7V35H15V7Z',
  '5':'M-29 -50 H29 V-35 H-14 V-10 H18 Q30 -10 30 2 V38 Q30 50 18 50 H-18 Q-30 50 -30 38 V21 H-15 V32 Q-15 35 -12 35 H12 Q15 35 15 32 V8 Q15 5 12 5 H-29 Z'
 }
 function digit(obj:T.Group,id:string,x:number){
  const paths=new SVGLoader().parse('<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="'+glyphs[id]+'"/></svg>').paths
  const shapes=paths[0].toShapes()
  const g=new T.ExtrudeGeometry(shapes,{depth:1.1,bevelSize:.65,bevelThickness:.52,bevelSegments:4,curveSegments:16})
  g.scale(.0268,-.0268,-.0268)
  g.translate(0,0,.043)
  put(obj,g,engraving,x)
 }
 if(gmt){
  for(let hour=0;hour<24;hour++){
   const holder=groupAt(p,0,0,0,-hour*tau/24)
   const mark=groupAt(holder,0,17.37,11.30)
   mark.rotation.x=-.204
   if(!hour)slab(mark,[[-2.18,1.34],[2.18,1.34],[0,-1.51]],engraving,0,.035)
   else if(hour%2)coin(mark,engraving,.45,0,.055)
   else if(hour<10)digit(mark,String(hour),0)
   else{
    const [left,right]=String(hour)
    digit(mark,left,-.97)
    digit(mark,right,left==='1'?.37:.97)
   }
  }
  return
 }
 for(let i=0;i<60;i++){
  if(i>15&&i%5!==0)continue
  const holder=groupAt(p,0,0,0,-i*pi/30)
  const mark=groupAt(holder,0,17.37,11.30)
  mark.rotation.x=-.204
  if(i===0){
   slab(mark,[[-2.13,1.28],[2.13,1.28],[0,-1.53]],print,0,.03)
   coin(mark,mirror,1.14,.055,.27,0,.38)
   wire(mark,1.025,.097,.34,0,.38)
   put(mark,new T.SphereGeometry(.936,64,32),snow,0,.38,.33).scale.z=.24
  }else if(i%10===0){
   digit(mark,String(i/10),i===10?-.88:-.946);digit(mark,'0',i===10?.41:.946)
  }else{
   const small=i%5!==0
   box(mark,print,0,small?-.77:0,0,small?.36:1,small?1.12:2.7,.065,.028)
  }
 }
}

// Broad, convex lug tops taper to the spring bar. Separate polished flanks.
function housing(p:T.Group,lugInner=10.55,rose=false){
 put(p,polar([[.01,0],[13,0],[15.4,1.25],[16,2.1],[18.7,2.7],[19.55,3.1],[19.8,5.3],[19.68,7.89],[19.4,8.18],[.01,8.18]]),mirror)
 for(const sy of [-1,1])for(const sx of [-1,1]){
  const lug=groupAt(p)
  lug.scale.set(sx,sy,1)
  const edge=(y:number)=>19.82-.0141*y*y+.000115*y*y*y-.18*Math.max(0,y-23.55)
  const top=(y:number)=>8.02-.0083*Math.max(0,y-4)**2-.66*pow(y/24,30)+.085*sin((y-14)*.63)
  const bottom=(y:number)=>2.92-.009*Math.max(0,y-3)**2
  put(lug,grid(40,96,(u,v)=>{
   const y=24*v,x=lugInner+(edge(y)-lugInner)*u
   return [x,y,top(y)-.27*u*u-.08*pow(u,17)]
  }),satin)
  put(lug,grid(36,96,(u,v)=>{
   const y=v*24
   return [edge(y)+.22*sin(pi*u),y,T.MathUtils.lerp(top(y)-.35,bottom(y),u)]
  }),mirror)
  for(const z of [0,1])put(lug,grid(2,64,(u,v)=>{
   const y=24*v
   return z?[lugInner,y,T.MathUtils.lerp(bottom(y),top(y),u)]:[lugInner+(edge(y)-lugInner)*u,y,bottom(y)]
  }),mirror)
  put(lug,grid(24,8,(u,v)=>[lugInner+(edge(24)-lugInner)*u,24+.065*sin(pi*v),T.MathUtils.lerp(top(24)-.27*u*u-.08*pow(u,17),bottom(24),v)]),mirror)
 }
 for(const sign of [-1,1]){
  const guard=groupAt(p);guard.scale.y=sign
  const shape=new T.Shape()
  shape.moveTo(17.6,3.7);shape.lineTo(21.56,3.7)
  shape.quadraticCurveTo(21.9,3.7,21.9,4.05)
  shape.lineTo(21.9,5.55)
  shape.quadraticCurveTo(21.9,6.1,21.45,6.37)
  shape.bezierCurveTo(19.72,7.42,18.8,9.3,17.1,13.1)
  shape.lineTo(16,11);shape.closePath()
  const g=new T.ExtrudeGeometry(shape,{depth:4.7,bevelSegments:9,bevelSize:.26,bevelThickness:.28,curveSegments:60})
  const pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
   const f=Math.max(0,pos.getX(i)-19)
   pos.setZ(i,5.55+(pos.getZ(i)-2.35)*(1-.032*f*f))
  }
  g.computeVertexNormals();put(guard,g,mirror)
 }
 const crownMetal=rose?roseMirror:mirror
 const crown=groupAt(p,19.1,0,5.48)
 crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[3.13,0],[3.13,1.6],[3.46,1.9],[3.46,4.05],[3,4.47],[.01,4.55]],24,.32),rose?roseEdge:machined)
 coin(crown,crownMetal,2.94,4.45,.16)
 for(let i=-2;i<=2;i++){
  const a=-i*.29
  box(crown,crownMetal,i*.38,0,4.7,.17,1.87,.17).rotation.z=a
  coin(crown,crownMetal,.157,4.62,.19,i*.64,1.04-abs(i)*.1)
  if(abs(i)<2)coin(crown,crownMetal,.155,4.62,.18,i*.64,-1.55)
 }
 wire(crown,.57,.12,4.73,0,-.81,crownMetal).scale.y=.46
}

// The offset centre row overlaps two outer rows. Shape each link in its
// own tangent plane, preserving the rounded roll-off into the hinge.
export function oyster(root:T.Group,a:number,b:number,polishedCenter=false,startY=23.4,startZ=1.73,rose=false){
 for(const sign of [-1,1]){
  const p=groupAt(root);p.rotation.z=sign<0?pi:0
  const end=new T.Vector3(0,startY,startZ)
  const ry=a+1.95,rz=b+1.95
  const start=Math.atan2(end.y/ry,(end.z+b)/rz)
  const join=start+Math.acos(Math.min(1,1/Math.hypot(end.y/ry,(end.z+b)/rz)))
  const points=[end]
  for(let j=0;j<=100;j++){
   const t=join+(pi-join)*j/100
   points.push(new T.Vector3(0,ry*sin(t),rz*cos(t)-b))
  }
  const path=new T.CatmullRomCurve3(points)
  const len=path.getLength()
  const at=(s:number)=>path.getPointAt(T.MathUtils.clamp(s/len,0,1))
  for(const row of [-1,0,1]){
   const sideMetal=rose&&!row?roseMirror:mirror
   const face=polishedCenter&&!row?sideMetal:satin
   const x=row*7.45
   const width=row?5.92:8.85
   const endY=startY+(row?.05:2.25)
   // Solid end link follows the case curvature.
   function endLink(u:number,v:number):Point{
    const y=14+(endY-14)*v
    const d=Math.max(0,y-startY+5.4)
    const z=startZ+5.19-.12*d-.054*d*d-.68*pow(v,14)-.23*pow(2*u-1,4)
    return [x+width*(u-.5),y,z]
   }
   put(p,grid(24,84,endLink),face)
   for(const side of [0,1])put(p,grid(4,84,(u,v)=>{
    const [px,y,z]=endLink(side,v)
    return [px,y,z-u*3.7]
   }),sideMetal)
   put(p,grid(24,32,(u,v)=>{
    const [px,y,z]=endLink(u,1)
    return [px,y+.84*sin(v*pi),z-3.7*v]
   }),rose&&!row?roseEdge:machined)
   const n=Math.max(4,Math.round(len/6.35)),pitch=len/n
   for(let i=0;i<n;i++){
    const s=i*pitch+(row?0:pitch*.49)
    if(s>=len-.1)break
    const from=at(s),to=at(s+pitch)
    const mid=from.clone().lerp(to,.5)
    const taper=Math.min(1,s/33)
    const w=row?width-1.18*taper:width-1.64*taper
    const h=from.distanceTo(to)
    const g=grid(28,88,(u,v)=>{
     const t=v*tau, y=Math.sign(sin(t))*pow(abs(sin(t)),.68)
     const z=Math.sign(cos(t))*pow(abs(cos(t)),.68)
     const d=1-.055*pow(2*u-1,2)-.072*pow(2*u-1,10)
     return [(u-.5)*(w-.18*y*(1-taper)),y*(h-.05)*.5*d,1.66*z*d]
    })
    const o=put(p,g,face,row*(7.45-1.41*taper),mid.y,mid.z+(row?0:.09))
    o.rotation.x=Math.atan2(to.z-from.z,to.y-from.y)
    for(const side of [-1,1]){
     const plate=grid(1,88,(u,v)=>{
      const q=g.attributes.position,j=Math.round(v*88)*29+(side===1?28:0)
      return [q.getX(j),q.getY(j)*u,q.getZ(j)*u]
     })
     put(o,plate,sideMetal)
    }
   }
  }
 }
}
export function submariner(a:number,b:number,hasDate:boolean){
 const p=new T.Group()
 housing(p);oyster(p,a,b);bezel(p);dialAssembly(p,hasDate?'date':'noDate')
 return p
}

// Keep the 40 mm head independent of the bracelet and its wrist curve.
export function gmtMaster(a:number,b:number,kind:GMT,jubilee?:(root:T.Group,a:number,b:number)=>void){
 const root=new T.Group()
 const head=groupAt(root)
 const scale=40/40.48
 head.scale.set(scale,scale,12/12.33)
 housing(head,10.05/scale,kind==='chnr')
 bezel(head,kind)
 dialAssembly(head,kind)
 if(jubilee)jubilee(root,a,b)
 else{
  const band=groupAt(root)
  band.scale.x=20/20.91
  oyster(band,a,b,true,23.4,1.73,kind==='chnr')
 }
 return root
}
