import * as T from 'three'
import {signature} from './dial-print.ts'
import {coin,grid,groupAt,put,tau} from './geometry.ts'
import type {Point} from './geometry.ts'
import {MAT,canvasTex,sceneLight} from './materials.ts'

const {sin,cos,PI:pi,pow,abs}=Math

// Rolex 2D dial coronet and wordmark paths (shared by Submariner, GMT, Datejust, Day-Date, Daytona).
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

// Shared lighting-reactive engraved ROLEX rehaut (lazy-initialized and cached per alloy).
const rehautCache=new Map<number,T.MeshStandardMaterial>()
export function rolexRehaut(alloy=0xffffff){
 let mat=rehautCache.get(alloy)
 if(mat)return mat
 let base=rehautCache.get(0xffffff)
 if(!base){
  base=new T.MeshStandardMaterial({
   side:T.DoubleSide,metalness:.72,roughness:.28,envMapIntensity:.85,
   map:canvasTex(8192,192,c=>{
    const g=c.createLinearGradient(0,0,0,192)
    g.addColorStop(0,'#d8dadc');g.addColorStop(.25,'#a6a8ac');g.addColorStop(.9,'#46484e');g.addColorStop(1,'#1c1d20')
    c.fillStyle=g;c.fillRect(0,0,8192,192)
    c.fillStyle='#bfc2c6'
    for(let i=0;i<60;i++){
     if(!i){coronet(c,0,92,48);coronet(c,8192,92,48)}
     else signature(c,'ROLEX'[(i+4)%5],8192*i/60,94,53,62)
    }
   })
  })
  base.userData.shared=true
  rehautCache.set(0xffffff,base)
 }
 if(alloy===0xffffff)return base
 mat=base.clone()
 mat.color.setHex(alloy)
 mat.userData.shared=true
 rehautCache.set(alloy,mat)
 return mat
}

// Shared parallax Cyclops date-lens shader (used by Submariner, GMT, Datejust, Day-Date).
export function cyclopsLens(stamp:T.Texture,surround=0x05080d,scale:[number,number]=[4.8,3.36],parallax=1.15,shadedSurround=true){
 const material=new T.ShaderMaterial({
  uniforms:{
   stamp:{value:stamp},
   tint:sceneLight.tint,
   surround:{value:new T.Color(surround)},
   scale:{value:new T.Vector2(scale[0],scale[1])},
   parallax:{value:parallax},
   shaded:{value:shadedSurround?1:0}
  },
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
   uniform vec3 tint,surround;
   uniform vec2 scale;
   uniform float parallax,shaded;
   void main(){
    vec2 p=coord*(1.+.009*dot(coord,coord))-eye.xy/max(.23*length(eye),eye.z)*parallax;
    vec2 q=p/scale+.5;
    float edge=max(abs(q.x-.5),abs(q.y-.5));
    vec3 rim=mix(surround,surround*(.74+.44*smoothstep(-1.,1.,p.y)),shaded);
    vec3 col=mix(texture2D(stamp,q,-1.).rgb,rim,smoothstep(.482,.50,edge));
    gl_FragColor=vec4(col*tint,1.);
    #include <colorspace_fragment>
   }`
 })
 material.userData.shared=true
 return material
}


/** Domed magnifier over the date, with the printed disc below it. */
export function cyclops(parent:T.Object3D,x:number,z:number,[w,h,height]:Point,date:T.Material){
 const lens=groupAt(parent,x,0,z)
 const columns=128,rows=32
 const dome=grid(columns,rows,(u,v)=>{
  const t=u*tau,k=sin(v*pi/2)
  return [w*k*Math.sign(cos(t))*pow(abs(cos(t)),.64),h*k*Math.sign(sin(t))*pow(abs(sin(t)),.64),height*cos(v*pi/2)]
 })
 const {position}=dome.attributes
 const rim=Array.from({length:columns},(_,i)=>{
  const j=rows*(columns+1)+i
  return new T.Vector2(position.getX(j),position.getY(j))
 })
 put(lens,new T.ShapeGeometry(new T.Shape(rim)),date)
 put(lens,dome,MAT.crystal).renderOrder=2
}

/** Raised five-point coronet used on dials and crowns. */
export function appliedCoronet(parent:T.Object3D,scale:number,material:T.Material){
 const extrude=(shape:T.Shape)=>put(parent,new T.ExtrudeGeometry(shape,{depth:.26,bevelThickness:.04,bevelSize:.03,bevelSegments:2}),material)
 for(let j=-2;j<=2;j++){
  const x=j*.4*scale,y=(1.02-j*j*.11)*scale,foot=j*.145*scale,half=.082*scale
  extrude(new T.Shape([new T.Vector2(foot-half,-.62*scale),new T.Vector2(foot+half,-.62*scale),new T.Vector2(x,y)]))
  coin(parent,material,.115*scale,.02,.32,x,y)
 }
 const base=new T.Shape()
 base.absellipse(0,-.68*scale,.44*scale,.26*scale,0,tau,false,0)
 const opening=new T.Path()
 opening.absellipse(0,-.72*scale,.27*scale,.1*scale,0,tau,true,0)
 base.holes.push(opening)
 extrude(base)
}
