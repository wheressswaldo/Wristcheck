import * as T from 'three'
import {calendarTex,figures,type Figures,type Opening} from '../calendar.ts'
import {signature} from '../dial-print.ts'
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
export function dateLens(bevel:number,print:T.Texture=date28(),outer:Pair=[2.98,2.15],disc:Pair=[2.49,1.54]){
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
// Traced from Rolex's 47.7 px/mm Submariner Date picture in mm, centered on the aperture.
const DATE28='M-1.170 -1.059L-1.401 -0.995L-1.548 -0.918L-1.673 -0.824L-1.853 -0.597L-1.951 -0.366L-1.946 -0.307L-1.820 -0.277L-1.610 -0.271L-1.597 -0.282L-1.592 -0.303L-1.622 -0.387L-1.613 -0.471L-1.569 -0.576L-1.506 -0.662L-1.422 -0.726L-1.317 -0.773L-1.066 -0.823L-0.814 -0.800L-0.710 -0.764L-0.611 -0.701L-0.505 -0.555L-0.481 -0.345L-0.520 -0.261L-0.584 -0.207L-1.175 0.032L-1.652 0.271L-1.839 0.409L-1.925 0.514L-1.967 0.586L-1.980 0.660L-1.982 0.933L-1.960 0.975L-1.883 0.993L-1.380 0.989L-0.249 0.986L-0.186 0.958L-0.167 0.912L-0.169 0.681L-0.175 0.660L-0.186 0.641L-0.195 0.639L-0.207 0.638L-0.267 0.723L-0.312 0.741L-1.548 0.745L-1.644 0.723L-1.651 0.639L-1.622 0.577L-1.544 0.493L-1.422 0.409L-1.108 0.260L-0.500 0.036L-0.395 -0.023L-0.267 -0.157L-0.199 -0.324L-0.183 -0.513L-0.218 -0.680L-0.291 -0.809L-0.421 -0.932L-0.579 -1.016L-0.710 -1.053L-0.940 -1.074ZM0.841 -1.059L0.610 -1.006L0.422 -0.912L0.306 -0.806L0.212 -0.655L0.183 -0.513L0.227 -0.366L0.317 -0.252L0.491 -0.115L0.257 0.032L0.111 0.199L0.053 0.346L0.060 0.535L0.103 0.660L0.175 0.765L0.275 0.856L0.411 0.933L0.547 0.979L0.778 1.019L1.197 1.025L1.448 0.989L1.699 0.891L1.867 0.744L1.954 0.597L1.995 0.388L1.951 0.200L1.888 0.102L1.816 0.032L1.583 -0.115L1.595 -0.157L1.736 -0.261L1.832 -0.387L1.869 -0.492L1.866 -0.618L1.825 -0.739L1.763 -0.831L1.643 -0.932L1.520 -0.995L1.197 -1.063ZM0.799 -0.808L0.610 -0.749L0.511 -0.660L0.480 -0.534L0.495 -0.471L0.547 -0.389L0.694 -0.291L0.820 -0.259L1.029 -0.241L1.260 -0.253L1.469 -0.314L1.554 -0.387L1.582 -0.450L1.582 -0.513L1.522 -0.660L1.427 -0.740L1.260 -0.798L1.071 -0.820ZM0.778 0.008L0.568 0.064L0.485 0.110L0.413 0.178L0.371 0.262L0.352 0.367L0.367 0.472L0.404 0.556L0.526 0.673L0.715 0.747L1.071 0.782L1.268 0.765L1.490 0.711L1.595 0.653L1.651 0.597L1.687 0.535L1.704 0.451L1.689 0.325L1.652 0.241L1.553 0.132L1.344 0.037L1.092 -0.000Z'
let print:T.CanvasTexture|undefined
/** The 28th, as on the maker's own pictures. */
function date28(){
 return print??=calendarTex(768,512,{date:28},(c,roll)=>{
  c.fillStyle='#000'
  c.translate(384,256);c.scale(384/2.49,256/1.54*.97);c.translate(-.006,.024)
  roll('date',LENS,(value,posed)=>posed?c.fill(new Path2D(DATE28),'evenodd'):figures(c,value,ROLEX))
 })
}
/** The opening under the lens, and Rolex's numerals in it, in mm. */
export const LENS:Opening=[-2.6,-1.7,5.2,3.4]
export const ROLEX:Figures={x:.01,y:-.035,height:2.08,pen:.28,one:2,two:3.97,gap:.22}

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
 return lens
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
