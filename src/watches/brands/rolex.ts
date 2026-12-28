import * as T from 'three'
import {inscription,signature} from '../dial-print.ts'
import {grid,groupAt,put,tau} from '../geometry.ts'
import type {Pair} from '../geometry.ts'
import {MAT,adaptLight,canvasTex,sceneLight,sharedStd} from '../materials.ts'

const {sin,cos,PI:pi,pow,abs,min,max}=Math

// Traced from the maker's pictures, in mm at the size of a Datejust dial. The origin
// is the middle pearl. The right half is listed and mirrored.
const PEARLS:Pair[]=[[0,0],[.757,-.24],[1.37,-.8]]
const RAYS:Pair[]=[[.07,-.16],[.27,-2.05],[.33,-2.09],[.68,-.42],[.82,-.39],[.61,-2.25],[.67,-2.29],[1.24,-.95],[1.38,-.93],[.88,-2.02],[.78,-2.55]]
const CORONET=3.44,PEARL=.2
function coronetOutline(){
 const foot=Array.from({length:25},(_,i):Pair=>[.78*cos(i*pi/24),-2.6-.62*sin(i*pi/24)])
 const outline:Pair[]=[...RAYS,...foot,...RAYS.map(([x,y]):Pair=>[-x,y]).reverse()]
 const opening=Array.from({length:32},(_,i):Pair=>[.54*cos(i*tau/32),-2.78+.25*sin(i*tau/32)])
 return {outline,opening}
}

/** Printed coronet, 2.04 times as high as `s`. */
export function coronet(c:CanvasRenderingContext2D,x:number,y:number,s:number){
 const {outline,opening}=coronetOutline(),k=2.04*s/CORONET
 c.save();c.translate(x,y-1.06*s+PEARL*k);c.scale(k,-k)
 c.beginPath()
 for(const ring of [outline,opening]){
  ring.forEach(([px,py],i)=>i?c.lineTo(px,py):c.moveTo(px,py))
  c.closePath()
 }
 c.fill('evenodd')
 for(const [px,py] of PEARLS)for(const side of [-1,1]){c.beginPath();c.arc(side*px,py,PEARL,0,tau);c.fill()}
 c.restore()
}

/** The wordmark, centred on a line. */
export function wordmarkAt(c:CanvasRenderingContext2D,y:number,w:number,h:number){
 c.save();c.translate(0,y);c.scale(w/6.96,h/1.04);c.translate(0,4.47)
 wordmark(c);c.restore()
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
  base=sharedStd({
   side:T.DoubleSide,metalness:.3,roughness:.36,envMapIntensity:.85,
   map:canvasTex(8192,192,c=>{
    const g=c.createLinearGradient(0,0,0,192)
    g.addColorStop(0,'#b9bbbe');g.addColorStop(.2,'#84868a');g.addColorStop(.9,'#5d5f64');g.addColorStop(1,'#2c2d30')
    c.fillStyle=g;c.fillRect(0,0,8192,192)
    c.fillStyle='#dcdfe2'
    for(let i=0;i<60;i++){
     if(!i){coronet(c,0,92,48);coronet(c,8192,92,48)}
     else signature(c,'ROLEX'[(i+4)%5],8192*i/60,94,53,62)
    }
   })
  })
  rehautCache.set(0xffffff,base)
 }
 if(alloy===0xffffff)return base
 mat=adaptLight(base.clone())
 mat.color.setHex(alloy)
 mat.userData.shared=true
 rehautCache.set(alloy,mat)
 return mat
}

/**
 * The magnified date window. Only the window is drawn, so the dial stays visible
 * through the rest of the lens. The white disc lies below the bevel and shifts
 * against it when the watch turns. The colour is that of the bevel around it. Another
 * brand passes its own print and half the width and height of the bevel and the disc.
 */
export function dateLens(bevel:number,print:T.Texture=date28(),outer:Pair=[2.92,2.17],disc:Pair=[2.36,1.57]){
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{print:{value:print},bevel:{value:new T.Color(bevel)},tint:sceneLight.tint},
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
   uniform sampler2D print;
   uniform vec3 bevel,tint;
   const vec2 outer=vec2(${outer.map(n=>n.toFixed(3))}),disc=vec2(${disc.map(n=>n.toFixed(3))});
   void main(){
    vec2 look=eye.xy/max(.23*length(eye),eye.z);
    vec2 p=coord*(1.+.0065*dot(coord,coord))-look*1.1;
    // The lower edge of the bevel, which also frames the disc.
    vec2 q=p-look*.45,d=abs(q)-disc;
    float blur=fwidth(p.x)+fwidth(p.y);
    vec2 rim=outer-abs(p);
    float inside=smoothstep(-blur*.5,blur*.5,min(rim.x,rim.y));
    float open=smoothstep(blur*.5,-blur*.5,max(d.x,d.y));
    // Four slopes that meet in mitred corners.
    bool side=d.x>d.y;
    float slope=side?(q.x<0.?.55:.85):(q.y>0.?.45:1.35);
    vec3 paper=vec3(.86)*mix(.42,1.,smoothstep(0.,.5,disc.y-q.y))*mix(.8,1.,smoothstep(0.,.35,disc.x+q.x));
    vec4 ink=texture2D(print,q/disc*.5+.5,-1.);
    paper=mix(paper,vec3(.006),ink.a);
    gl_FragColor=vec4(mix(bevel*slope,paper,open)*tint,inside);
    #include <colorspace_fragment>
   }`
 })
 material.userData.shared=true
 material.userData.noShadow=true
 return material
}
let print:T.CanvasTexture|undefined
/** The 28th, as on the maker's own pictures. */
function date28(){
 return print??=canvasTex(768,512,c=>{
  c.fillStyle='#000'
  inscription(c,'28',244,574,286,18,384)
 })
}

/** What shows of the crystal's seat around the engraved ring. */
export const gasket=sharedStd({color:0xaab3b9,metalness:.1,roughness:.42,envMapIntensity:.7})

const lensEdge=sharedStd({color:0xf4f8fa,roughness:.2,transparent:true,opacity:.5,depthWrite:false})
lensEdge.userData.noShadow=true
/** Domed magnifier over the date: a disc whose upper and lower edges are cut straight. */
export function cyclops(parent:T.Object3D,x:number,z:number,date:T.Material,scale=1){
 const lens=groupAt(parent,x,0,z)
 const radius=3.63*scale,half=2.91*scale,edge=.22,height=.72
 const columns=120,rows=20
 const outline=(t:number):Pair=>{
  // A soft minimum rounds the corners.
  const s=abs(sin(t))/half,r=pow(pow(1/radius,28)+pow(s,28),-1/28)
  return [r*cos(t),r*sin(t)]
 }
 put(lens,grid(columns,rows,(u,v)=>{
  const [px,py]=outline(u*tau)
  // Dome, then a polished edge down to the crystal.
  const k=min(1,v*1.25),w=max(0,v*1.25-1)/.25
  const lip=w*pi/2,inset=.09*(1-sin(lip))
  const f=k*(1-inset/radius)
  return [px*f,py*f,w?edge*pow(max(0,cos(lip)),.6):edge+(height-edge)*(1-k*k)]
 }),MAT.crystal).renderOrder=3
 put(lens,grid(columns,1,(u,v)=>{
  const [px,py]=outline(u*tau),f=1-.1*v/radius
  return [px*f,py*f,edge*(.3+.7*v)]
 }),lensEdge).renderOrder=4
 const flat=new T.Shape(Array.from({length:columns},(_,i)=>new T.Vector2(...outline(i*tau/columns))))
 put(lens,new T.ShapeGeometry(flat),date,0,0,.01).renderOrder=2
}

/** Raised five-point coronet used on dials, crowns and clasps, 2.07 times as high as `scale`. */
export function appliedCoronet(parent:T.Object3D,scale:number,material:T.Material){
 const {outline,opening}=coronetOutline(),k=2.075*scale/CORONET,top=1.135*scale-PEARL*k
 const place=(points:Pair[])=>points.map(([x,y])=>new T.Vector2(x*k,top+y*k))
 const shape=new T.Shape(place(outline))
 shape.holes.push(new T.Path(place(opening)))
 put(parent,new T.ExtrudeGeometry(shape,{depth:.16,bevelThickness:.09,bevelSize:.05*k,bevelOffset:-.04*k,bevelSegments:3}),material)
 for(const [x,y] of PEARLS)for(const side of x?[-1,1]:[1]){
  const pearl=put(parent,new T.SphereGeometry(PEARL*k,24,16),material,side*x*k,top+y*k,.17)
  pearl.scale.z=min(1.4,.17/(PEARL*k))
 }
}
