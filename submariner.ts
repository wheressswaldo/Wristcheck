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

// Rectangular strip lights and dark flags reflected in camera space.
// The camera is fixed. Rotating the forearm changes the reflected direction.
function finish(kind:number){
 return new T.ShaderMaterial({
  uniforms:{angle:studioAngle,tint:lightColor,photo:reflection,locationMix},
  defines:{FINISH:kind},
  side:T.DoubleSide, transparent:kind===3,depthWrite:kind!==3,
  vertexShader:`
  varying vec3 N,P,L;
  void main(){
    N=normalMatrix*normal;
    L=position;
    P=(modelViewMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*vec4(P,1.);
  }`,
  fragmentShader:`
  varying vec3 N,P,L;
  uniform float angle;
  uniform vec3 tint;
  uniform sampler2D photo;
  uniform float locationMix;
  float band(float x,float center,float width,float blur){
    return 1.-smoothstep(width-blur,width+blur,abs(x-center));
  }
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
    if(r.z<0.) l=.026+.58*band(y,.1,.25,.12)+.64*band(x,.73,.12,.04)+.29*band(x,-.32,.2,.17);
    #if FINISH == 1
      float g=fract(sin(dot(floor(L.xy*vec2(120.,2.)),vec2(.357,51.13)))*4321.);
      float b=.024+.76*band(y,.37,.16,.158)+.74*band(y,-.51,.22,.19)
        +.69*band(y,.96,.15,.13)+.069*band(x,-.38,.48,.45)
        +.5*band(y,-.06,.08,.078)+.34*band(y,-.92,.055,.05);
      l=mix(l,b*(.78+.39*g),.82*smoothstep(.15,.8,abs(normalize(cross(dFdx(L),dFdy(L))).z)));
    #elif FINISH == 2
      l=.002+.087*band(x,-.71,.21,.088)+.045*band(y,.84,.22,.11)+.004*band(y,-.3,.35,.26);
    #elif FINISH == 3
      float glare=band(y+.32*x,.625,.235,.082)*smoothstep(-.2,.55,r.z);
      a=.002+.095*glare+.31*pow(max(0.,1.-abs(dot(n,v))),3.);
      l=.83;
    #elif FINISH == 4
      l=.06+.69*band(y,.34,.30,.24)+.31*band(x,-.62,.22,.18)+.47*band(y,-.59,.23,.19)+.16*l;
    #endif
    vec2 uv=vec2(atan(r.z,r.x)/6.283185+.5,asin(clamp(r.y,-1.,1.))/3.141593+.5);
    vec3 env=textureLod(photo,uv,FINISH==1?6.:3.7).rgb;
    env=mix(vec3(dot(env,vec3(.2126,.7152,.0722))),env,.38);
    vec3 color=vec3(.96,.98,1.)*l;
    #if FINISH == 2
      color=mix(color,color*.26+.002+env*.057,locationMix);
    #elif FINISH == 3
      color=mix(color,.08+env*.7,locationMix);
      a+=locationMix*.021;
    #else
      color=vec3(.014)+color*.68;
      color=mix(color,color*(FINISH==1?.72:.53)+env*.34,locationMix);
    #endif
    gl_FragColor=vec4(color*tint,a);
    #include <colorspace_fragment>
  }`
 })
}
const mirror=finish(0), satin=finish(1), ceramic=finish(2), crystal=finish(3)
const machined=finish(4)
const dark=new T.MeshBasicMaterial({color:0x08090c})
const snow=new T.MeshStandardMaterial({color:0xcbd3d3,emissive:0x474c4d,roughness:.68,envMapIntensity:.35})
const print=new T.MeshStandardMaterial({color:0xc3c6c8,metalness:.27,roughness:.49,envMapIntensity:.93,emissive:0x474b50})

function map(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void){
 const sheet=document.createElement('canvas')
 sheet.width=w;sheet.height=h
 paint(sheet.getContext('2d')!)
 const tex=new T.CanvasTexture(sheet)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=16
 return tex
}
function coronet(c:CanvasRenderingContext2D,x:number,y:number,s:number){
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
// Lettering traced by proportions from the 12–14 second macro sequence.
export function inscription(c:CanvasRenderingContext2D,text:string,y:number,w:number,h:number,weight:number){
 const glyph:Record<string,string>={
 A:'M0 100L40 0H44L84 100M14 71H70',B:'M6 100V0H50C90 0 90 47 50 47H6M50 47C94 47 94 100 50 100H6',
 C:'M79 18C58 -12 3 -9 3 50S58 112 79 82',D:'M6 100V0H38C95 0 95 100 38 100Z',
 E:'M78 0H5V100H78M6 49H68',F:'M78 0H5V100M6 49H68',
 I:'M42 0V100',L:'M6 0V100H78',M:'M1 100V0L42 81L83 0V100',N:'M5 100V0L79 100V0',
 O:'M42 0C-12 0 -12 100 42 100C96 100 96 0 42 0Z',
 P:'M6 100V0H49C91 0 91 55 49 55H6',R:'M6 100V0H49C91 0 91 55 49 55H6M46 55L81 100',
 S:'M76 15C61 -7 4 -6 4 22C4 58 80 38 80 74C80 106 20 108 2 83',
 T:'M1 0H83M42 0V100',U:'M4 0V63C4 114 80 114 80 63V0',V:'M0 0L42 100L84 0',Y:'M0 0L42 53L84 0M42 53V100'
 }
 const advance=(letter:string)=>letter==='I'?42:letter===' '?59:letter==='M'?128:114
 const total=[...text].reduce((n,l)=>n+advance(l),0)-30
 c.save();c.translate(-w/2,y-h/2)
 c.scale(w/total,h/100);c.strokeStyle=c.fillStyle;c.lineWidth=weight
 c.lineJoin='round';c.lineCap='square'
 for(const letter of text){
  const step=advance(letter)
  c.translate((step-114)/2,0)
  if(glyph[letter])c.stroke(new Path2D(glyph[letter]))
  c.translate((step+114)/2,0)
 }
 c.restore()
}
// Keep specular reflections on the sapphire. The print only receives diffuse light.
function makeDial(hasDate:boolean){return new T.MeshLambertMaterial({color:0xf2fbff,map:map(3072,3072,c=>{
 c.translate(1536,1536);c.scale(100,100)
 const gradient=c.createRadialGradient(-6,-8,0,0,0,15)
 gradient.addColorStop(0,'#15161a');gradient.addColorStop(1,'#020305')
 c.fillStyle=gradient;c.fillRect(-16,-16,32,32)
 c.fillStyle='#f6f6f6'
 for(let i=0;i<60;i++){
  if(i<28||i>32)c.fillRect(i%5?-.044:-.085,-13.64,i%5?.088:.17,.7)
  c.rotate(pi/30)
 }
 c.textAlign='center';c.textBaseline='middle'
 function line(str:string,y:number,width:number,height:number,font='500 100px Arial',x=0){
  c.save();c.font=font
  c.translate(x,y);c.scale(width/c.measureText(str).width,height/72);c.fillText(str,0,0);c.restore()
 }
 coronet(c,0,-6.25,1.055)
 wordmark(c)
 inscription(c,hasDate?'OYSTER PERPETUAL DATE':'OYSTER PERPETUAL',-3.28,hasDate?9.49:8.62,hasDate?.47:.52,16)
 inscription(c,'SUBMARINER',3.87,7.46,.61,21)
 line('1000',4.98,2.38,.59,undefined,-2.23)
 line('ft',4.98,.7,.59,'italic 100px Georgia',-.54)
 line('= 300',4.98,2.32,.59,undefined,1.23)
 line('m',4.98,.91,.59,'italic 100px Arial',3.01)
 inscription(c,'SUPERLATIVE CHRONOMETER',5.94,9.44,.50,19)
 inscription(c,'OFFICIALLY CERTIFIED',6.85,7.37,.50,19)
 coronet(c,0,13.21,.32)
 for(const sign of [-1,1]){
  c.save();c.rotate(-sign*.112);line(sign<0?'SWISS':'MADE',13.2,1.95,.38,'bold 100px Arial');c.restore()
 }
})})}
const dials=new Map<boolean,T.MeshLambertMaterial>()
const dateMap=map(512,384,c=>{
 const grad=c.createLinearGradient(0,0,0,384)
 grad.addColorStop(0,'#767783');grad.addColorStop(.22,'#dddfe2');grad.addColorStop(1,'white')
 c.fillStyle=grad;c.fillRect(0,0,512,384);c.fillStyle='black'
 c.font='330px Arial';c.translate(255,300);c.scale(1.38,1);c.textAlign='center';c.fillText('6',0,0)
})
// Project the window up to the lens. As the viewer moves the date
// slides behind the aperture and disappears at grazing angles.
const lensMaterial=new T.ShaderMaterial({
 uniforms:{stamp:{value:dateMap}},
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
  vec2 p=coord*(1.+.009*dot(coord,coord))-eye.xy/max(.23*length(eye),eye.z)*1.55;
  vec2 q=p/vec2(4.65,3.16)+.5;
  float edge=max(abs(q.x-.5),abs(q.y-.5));
  vec3 col=mix(texture2D(stamp,q).rgb,vec3(.002,.004,.008),smoothstep(.482,.5,edge));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`
})
const inner=new T.MeshBasicMaterial({side:T.DoubleSide,map:map(8192,192,c=>{
 const g=c.createLinearGradient(0,0,0,192)
 g.addColorStop(0,'#aaa');g.addColorStop(.25,'#747578');g.addColorStop(.9,'#28292d');g.addColorStop(1,'#101012')
 c.fillStyle=g;c.fillRect(0,0,8192,192)
 c.fillStyle='#828386';c.font='85px Georgia';c.textAlign='center'
 for(let i=0;i<60;i++){
  if(!i){coronet(c,0,92,48);coronet(c,8192,92,48)}
  else c.fillText('ROLEX'[(i+4)%5],8192*i/60,124)
 }
})})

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
 return grid(flutes?flutes*24:320,profile.length-1,(u,v)=>{
  const [radius,z]=profile[Math.round(v*(profile.length-1))]
  const t=u*tau
  const scallop=1-T.MathUtils.smoothstep(Math.acos(cos(flutes*t))/pi,0,.86)
  const r=radius-depth*scallop
  return [sin(t)*r,cos(t)*r,z]
 })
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
function wire(p:T.Object3D,r:number,w:number,z:number,x=0,y=0){
 return put(p,new T.TorusGeometry(r,w,16,128),mirror,x,y,z)
}

function dialAssembly(parent:T.Object3D,hasDate:boolean){
 const p=groupAt(parent,0,0,8.94)
 const dial=dials.get(hasDate)??makeDial(hasDate)
 dials.set(hasDate,dial)
 put(p,new T.CircleGeometry(15.36,384),dial).receiveShadow=true
 put(p,polar([[13.82,.01],[14.44,2.34]]),inner)
 wire(p,13.8,.07,.06)
 wire(p,14.54,.105,2.4)
 for(let i=0;i<12;i++){
  if(i===3&&hasDate)continue
  const marker=groupAt(p,0,0,0,-i*pi/6)
  if(i===0){
   slab(marker,[[-1.7,12.4],[1.7,12.4],[0,8.23]],mirror,.04,.42,.07)
   slab(marker,[[-1.44,12.23],[1.44,12.23],[0,8.67]],snow,.47,.045)
  }else if(i%3===0){
   box(marker,mirror,0,10.48,.27,1.75,4.24,.52,.1)
   box(marker,snow,0,10.48,.54,1.4,3.91,.09)
  }else{
   coin(marker,mirror,1.28,.02,.46,0,11.2)
   wire(marker,1.2,.099,.47,0,11.2)
   coin(marker,snow,1.10,.47,.085,0,11.2).receiveShadow=true
  }
 }
 const hour=groupAt(p,0,0,.84,58*pi/180)
 slab(hour,[[-.55,-.4],[-.62,6.4],[-.72,6.81],[0,8.37],[.72,6.81],[.62,6.4],[.55,-.4]],mirror,0,.12,.055)
 box(hour,snow,0,2.61,.195,.83,3.46,.045,.012)
 slab(hour,[[-.36,6.77],[0,7.8],[.36,6.77]],snow,.14,.02)
 coin(hour,mirror,1.57,.03,.15,0,5.32)
 wire(hour,1.48,.09,.17,0,5.32)
 coin(hour,snow,1.34,.18,.035,0,5.32)
 for(let i=0;i<3;i++){
  const a=i*tau/3
  box(hour,mirror,.69*sin(a),5.32+.69*cos(a),.24,.17,1.45,.07).rotation.z=-a
 }
 const minute=groupAt(p,0,0,1.32,-63*pi/180)
 slab(minute,[[-.26,-.56],[-.26,1.52],[-.59,1.98],[-.59,11.18],[0,13.28],[.59,11.18],[.59,1.98],[.26,1.52],[.26,-.56]],mirror,0,.12,.055)
 box(minute,snow,0,6.63,.16,.86,9.02,.055)
 const seconds=groupAt(p,0,0,1.95,hasDate?1.39:-1.31)
 box(seconds,mirror,0,4.63,0,.135,17.5,.12)
 box(seconds,print,0,4.63,.066,.075,17.5,.019)
 coin(seconds,mirror,.51,0,.16,0,-4.52)
 coin(seconds,snow,.63,.02,.11,0,7.45)
 wire(seconds,.689,.084,.126,0,7.45)
 coin(p,mirror,1.02,.61,1.01)
 coin(p,mirror,.83,1.65,.48);wire(p,.76,.073,2.14)
 coin(p,dark,.24,2.15,.08);wire(p,.22,.05,2.24)
 put(p,new T.CircleGeometry(14.92,384),crystal,0,0,3.39).renderOrder=1
 put(p,polar([[14.95,2.65],[14.95,3.24],[14.81,3.4],[14.71,3.4]]),mirror)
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

function scallopedRim(p:T.Object3D){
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
  }),machined)
 }
}
function bezel(p:T.Object3D){
 put(p,polar([[18.3,8.13],[19.67,8.15],[19.67,8.55],[18.9,8.62]]),dark)
 scallopedRim(p)
 put(p,polar([[19.37,10.04],[19.45,10.71],[19.34,10.84],[19.21,10.86]]),mirror)
 put(p,polar([[19.29,10.8],[19.28,10.87],[15.47,11.66],[15.39,11.56]]),ceramic)
 put(p,polar([[15.46,11.62],[15.36,11.72],[15.13,11.72],[14.97,11.59],[14.91,11.19],[14.47,11.14]]),mirror)
 // Stamped numerals with radiused outer corners and smaller counters.
 const glyphs:Record<string,string>={
  '0':'M-18 -50 H18 Q30 -50 30 -38 V38 Q30 50 18 50 H-18 Q-30 50 -30 38 V-38 Q-30 -50 -18 -50 Z M-12 -35 Q-15 -35 -15 -32 V32 Q-15 35 -12 35 H12 Q15 35 15 32 V-32 Q15 -35 12 -35 Z',
  '1':'M-7 -50 H7 V50 H-7 Z',
  '2':'M-30 -22 V-38 Q-30 -50 -18 -50 H18 Q30 -50 30 -38 V-6 Q30 2 20 4 L-15 14 V35 H30 V50 H-30 V12 Q-30 3 -21 0 L15 -10 V-32 Q15 -35 12 -35 H-12 Q-15 -35 -15 -32 V-22 Z',
  '3':'M-30 -21 V-38 Q-30 -50 -18 -50 H18 Q30 -50 30 -38 V-9 Q30 -3 26 0 Q30 4 30 9 V38 Q30 50 18 50 H-18 Q-30 50 -30 38 V21 H-15 V32 Q-15 35 -12 35 H12 Q15 35 15 32 V8 H-7 V-7 H15 V-32 Q15 -35 12 -35 H-12 Q-15 -35 -15 -32 V-21 Z',
  '4':'M11 -50 H26 V10 H35 V25 H26 V50 H11 V25 H-35 V10 Z M11 -26 L-16 10 H11 Z',
  '5':'M-29 -50 H29 V-35 H-14 V-10 H18 Q30 -10 30 2 V38 Q30 50 18 50 H-18 Q-30 50 -30 38 V21 H-15 V32 Q-15 35 -12 35 H12 Q15 35 15 32 V8 Q15 5 12 5 H-29 Z'
 }
 function digit(obj:T.Group,id:string,x:number){
  const paths=new SVGLoader().parse('<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="'+glyphs[id]+'"/></svg>').paths
  const shapes=SVGLoader.createShapes(paths[0])
  const g=new T.ExtrudeGeometry(shapes,{depth:1.1,bevelSize:.65,bevelThickness:.52,bevelSegments:4,curveSegments:16})
  g.scale(.0268,-.0268,-.0268)
  g.translate(0,0,.043)
  put(obj,g,print,x)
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
function housing(p:T.Group){
 put(p,polar([[.01,0],[13,0],[15.4,1.25],[16,2.1],[18.7,2.7],[19.55,3.1],[19.8,5.3],[19.68,7.89],[19.4,8.18],[.01,8.18]]),mirror)
 for(const sy of [-1,1])for(const sx of [-1,1]){
  const lug=groupAt(p)
  lug.scale.set(sx,sy,1)
  const edge=(y:number)=>19.82-.0141*y*y+.000115*y*y*y-.18*Math.max(0,y-23.55)
  const top=(y:number)=>8.02-.0083*Math.max(0,y-4)**2-.66*pow(y/24,30)+.19*sin((y-14)*.63)
  const bottom=(y:number)=>2.92-.009*Math.max(0,y-3)**2
  put(lug,grid(40,96,(u,v)=>{
   const y=24*v,x=10.55+(edge(y)-10.55)*u
   return [x,y,top(y)-.27*u*u-.08*pow(u,17)]
  }),satin)
  put(lug,grid(36,96,(u,v)=>{
   const y=v*24
   return [edge(y)+.22*sin(pi*u),y,T.MathUtils.lerp(top(y)-.35,bottom(y),u)]
  }),mirror)
  for(const z of [0,1])put(lug,grid(2,64,(u,v)=>{
   const y=24*v
   return z?[10.55,y,T.MathUtils.lerp(bottom(y),top(y),u)]:[10.55+(edge(y)-10.55)*u,y,bottom(y)]
  }),mirror)
  put(lug,grid(24,8,(u,v)=>[10.55+(edge(24)-10.55)*u,24+.065*sin(pi*v),T.MathUtils.lerp(top(24)-.27*u*u-.08*pow(u,17),bottom(24),v)]),mirror)
 }
 for(const sign of [-1,1]){
  const guard=groupAt(p);guard.scale.y=sign
  const shape=new T.Shape()
  shape.moveTo(17.6,3.7);shape.lineTo(21.9,3.7);shape.lineTo(21.9,6.1)
  shape.bezierCurveTo(19.5,7.5,18.8,9.3,17.1,13.1)
  shape.lineTo(16,11);shape.closePath()
  const g=new T.ExtrudeGeometry(shape,{depth:4.7,bevelSegments:9,bevelSize:.26,bevelThickness:.28,curveSegments:60})
  const pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
   const f=Math.max(0,pos.getX(i)-19)
   pos.setZ(i,5.55+(pos.getZ(i)-2.35)*(1-.032*f*f))
  }
  g.computeVertexNormals();put(guard,g,mirror)
 }
 const crown=groupAt(p,19.1,0,5.48)
 crown.rotation.y=pi/2
 put(crown,polar([[.01,0],[3.13,0],[3.13,1.6],[3.46,1.9],[3.46,4.05],[3,4.47],[.01,4.55]],24,.32),machined)
 coin(crown,mirror,2.94,4.45,.16)
 for(let i=-2;i<=2;i++){
  const a=-i*.29
  box(crown,mirror,i*.38,0,4.7,.17,1.87,.17).rotation.z=a
  coin(crown,mirror,.157,4.62,.19,i*.64,1.04-abs(i)*.1)
  if(abs(i)<2)coin(crown,mirror,.155,4.62,.18,i*.64,-1.55)
 }
 wire(crown,.57,.12,4.73,0,-.81).scale.y=.46
}

// The offset centre row overlaps two outer rows. Shape each link in its
// own tangent plane, preserving the rounded roll-off into the hinge.
function oyster(root:T.Group,a:number,b:number){
 for(const sign of [-1,1]){
  const p=groupAt(root);p.rotation.z=sign<0?pi:0
  const end=new T.Vector3(0,23.4,1.73)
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
   const x=row*7.45
   const width=row?5.92:8.85
   const endY=row?23.45:25.65
   // Solid end link follows the case curvature.
   function endLink(u:number,v:number):Point{
    const y=14+(endY-14)*v
    const d=Math.max(0,y-18)
    const z=6.92-.17*d-.049*d*d-.86*pow(v,20)-.08*pow(2*u-1,14)
    return [x+width*(u-.5),y,z]
   }
   put(p,grid(24,84,endLink),satin)
   for(const side of [0,1])put(p,grid(4,84,(u,v)=>{
    const [px,y,z]=endLink(side,v)
    return [px,y,z-u*3.7]
   }),mirror)
   put(p,grid(24,32,(u,v)=>{
    const [px,y,z]=endLink(u,1)
    return [px,y+.84*sin(v*pi),z-3.7*v]
   }),machined)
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
     const d=1-.04*pow(abs(2*u-1),36)
     return [(u-.5)*(w-.32*y*(1-taper)),y*(h-.05)*.5*d,1.72*z*d]
    })
    const o=put(p,g,satin,row*(7.45-1.41*taper),mid.y,mid.z+(row?0:.09))
    o.rotation.x=Math.atan2(to.z-from.z,to.y-from.y)
    for(const side of [-1,1]){
     const plate=grid(1,88,(u,v)=>{
      const q=g.attributes.position,j=Math.round(v*88)*29+(side===1?28:0)
      return [q.getX(j),q.getY(j)*u,q.getZ(j)*u]
     })
     put(o,plate,mirror)
    }
   }
  }
 }
}
export function submariner(a:number,b:number,hasDate:boolean){
 const p=new T.Group()
 housing(p);oyster(p,a,b);bezel(p);dialAssembly(p,hasDate)
 return p
}
