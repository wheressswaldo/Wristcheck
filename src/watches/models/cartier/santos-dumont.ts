import * as T from 'three'
import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js'
import {engraving} from '../../clasp.ts'
import {box,grid,groupAt,handAt,polar,put,slab} from '../../geometry.ts'
import type {Pair} from '../../geometry.ts'
import {BandPath} from '../../links.ts'
import {metal} from '../../metal.ts'
import {MAT,canvasTex,needsPaint,seeded,sharedStd} from '../../materials.ts'
import {layPattern,preparePattern} from '../../patterns.ts'
import {BACK,FACE,NAME} from '../../print/santos-dumont-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'
import type {Models,Prepare} from '../../index.ts'


const {PI:pi,abs,sign,sin,cos,max}=Math
const steel=metal('steel','polish'),satin=metal('steel','satin')
const DIAL_Z=5.25
let dialFace:T.Material|undefined
function getDial(){
 return dialFace??=sharedStd({roughness:.48,metalness:.15,envMapIntensity:.52,map:canvasTex(2048,2048,c=>{
  c.translate(1024,1024);c.scale(80,80)
  const silver=c.createConicGradient(0,0,0)
  for(let i=0;i<=8;i++)silver.addColorStop(i/8,i%2?'#faf9f7':'#c5c4c3')
  c.fillStyle=silver;c.fillRect(-13,-13,26,26)
  const rand=seeded(4240)
  for(let i=0;i<3600;i++){
   const a=rand()*2*pi,r=rand()*13
   c.strokeStyle=rand()<.5?'#ffffff38':'#635d5814';c.lineWidth=.014
   c.beginPath();c.moveTo(r*sin(a),r*cos(a));c.lineTo(18*sin(a),18*cos(a));c.stroke()
  }
  for(const r of [5.61,10.02]){
   c.lineWidth=.075;c.strokeStyle='#ffffffb0';c.strokeRect(-r,-r,2*r,2*r)
   c.strokeStyle='#77767555';c.strokeRect(-r-.06,-r-.06,2*r+.12,2*r+.12)
  }
  c.fillStyle='#101015'
  for(const path of [FACE,NAME])c.fill(new Path2D(path),'evenodd')
 })})
}

const rounded=([x,y]:Pair,r:number)=>{
 const s=new T.Shape()
 s.absarc(x-r,y-r,r,0,pi/2);s.absarc(r-x,y-r,r,pi/2,pi);s.absarc(r-x,r-y,r,pi,1.5*pi);s.absarc(x-r,r-y,r,1.5*pi,2*pi);s.closePath()
 return s
}


// A brushed middle with continuous shoulders. Only the ends turn down over the strap.
function shell(root:T.Group,shape:T.Shape,z:number,h:number,b:number,mat:T.Material,bend=0){
 let g:T.BufferGeometry=new T.ExtrudeGeometry(shape,{depth:h-2*b,bevelSize:b,bevelThickness:b,bevelSegments:4,curveSegments:bend===10?44:12})
 if(bend){
  g=new TessellateModifier(2.2,12).modify(g)
  const {position,normal}=g.attributes,n=new T.Vector3()
  if(bend===10){
   // Polish the bevel between the brushed deck and the flanks.
   g.clearGroups()
   let start=0,finish=0
   for(let i=0;i<position.count;i+=3){
    const nz=abs(normal.getZ(i)+normal.getZ(i+1)+normal.getZ(i+2))/3
    const next=nz>.01&&nz<.999?1:0
    if(next!==finish){
     if(i>start)g.addGroup(start,i-start,finish)
     start=i;finish=next
    }
   }
   g.addGroup(start,position.count-start,finish)
  }
  for(let i=0;i<position.count;i++){
   const y=position.getY(i),d=max(0,abs(y)-bend)
   const k=bend===10?.022:.004
   const f=bend===10?.51+.49*position.getZ(i)/(h-2*b):1
   position.setZ(i,position.getZ(i)-k*d*d*f)
   n.fromBufferAttribute(normal,i)
   n.y+=2*k*d*sign(y)*n.z*f
   n.normalize();normal.setXYZ(i,n.x,n.y,n.z)
  }
 }
 return put(root,g,bend===10?[mat,steel]:mat,0,0,z+b)
}

function screw(p:T.Object3D,x:number,y:number,z:number,angle:number){
 const head=groupAt(p,x,y,z,angle)
 if(z>0)head.rotation.x=-.008*sign(y)*max(0,abs(y)-4)
 put(head,polar([[.76,0],[.7,.025],[.67,-.015]]),MAT.darkVoid)
 put(head,polar([[0,.06],[.56,.06],[.66,.035],[.68,-.02]]),steel)
 box(head,MAT.darkVoid,0,0,.059,1.3,.115,.022,.01)
}

let mark:T.Material|undefined
function buildCase(root:T.Group){
 const s=new T.Shape()
 s.moveTo(8.98,16.05)
 for(const a of [1,-1]){
  s.lineTo(8.98*a,21.48*a)
  s.quadraticCurveTo(10.17*a,21.48*a,10.38*a,20.91*a)
  s.bezierCurveTo(12.4*a,14.05*a,15.44*a,13.6*a,15.44*a,10*a)
  s.lineTo(15.44*a,-10*a)
  s.bezierCurveTo(15.44*a,-13.6*a,12.4*a,-14.05*a,10.38*a,-20.91*a)
  s.quadraticCurveTo(10.17*a,-21.48*a,8.98*a,-21.48*a)
  s.lineTo(8.98*a,-16.05*a);s.lineTo(-8.98*a,-16.05*a)
 }
 s.holes.push(rounded([12,12.1],2.2))
 shell(root,s,1.74,3.95,.26,satin,10)
 shell(root,rounded([14.35,14.65],3.35),.04,1.94,.41,satin)
 const back=groupAt(root,0,0,.04);back.rotation.y=pi
 mark??=engraving(13,18,c=>{
  c.fillStyle='#464646';c.fill(new Path2D(BACK),'evenodd')
  c.scale(.01,.01);c.font='136px Arial';c.textAlign='center';c.textBaseline='middle'
  for(const [i,line] of ['STAINLESS STEEL','SWISS MADE','WATER RESISTANT','000000XX   4240'].entries()){
   c.fillText(line,0,164+188*i,[935,660,990,1040][i])
  }
 })
 put(back,new T.PlaneGeometry(13,18),mark,0,0,.012)
 for(const x of [-12.3,12.3])for(const y of [-12.4,12.4])screw(back,x,y,-.04,.72*sign(x*y))

 const bezel=rounded([14.14,14.04],4.24)
 bezel.holes.push(rounded([12.35,12.45],2.41))
 shell(root,bezel,4.96,1.55,.32,steel,4)
 // Roll the edges into the broad polished face.
 const outer=rounded([14.46,14.36],4.56).getPoints(24)
 const inner=rounded([12.03,12.13],2.09).getPoints(24)
 put(root,grid(outer.length-1,36,(u,v)=>{
  const i=Math.round(u*(outer.length-1)),q=outer[i].clone().lerp(inner[i],v)
  const t=2*v-1
  return [q.x,q.y,6.93-.13*t*t-.57*t**12-.004*max(0,abs(q.y)-4)**2]
 }),MAT.steel)
 for(const a of [-1,1])for(const b of [-1,1]){
  screw(root,a*7.64,b*13.27,6.59,-a*b*.55)
  screw(root,a*13.33,b*7.58,6.88,a<0&&b>0?1.47:-a*b*.55)
 }
 const rim=rounded([12.11,12.21],2.2)
 rim.holes.push(rounded([11.74,11.84],1.9))
 shell(root,rim,5.16,1.53,.05,satin,4)
 // The shallow camber continues across the sapphire.
 const outline=rounded([11.79,11.89],1.94).getPoints(20)
 put(root,grid(outline.length-1,32,(u,v)=>{
  const q=outline[Math.round(u*(outline.length-1))],y=q.y*v
  return [q.x*v,y,7.3-.004*y*y]
 }),MAT.crystal).renderOrder=1
}

function buildCrown(root:T.Group){
 const p=groupAt(root,15.45,0,3.83);p.rotation.y=pi/2
 put(p,polar([[0,2.38],[1.47,2.38],[1.69,2.25],[1.9,1.72],[2.14,1.43],[2.16,.78],[1.83,.47],[1.73,0]]),steel)
 const bead=new T.SphereGeometry(.4,16,12)
 for(let i=0;i<18;i++)put(p,bead,steel,2.1*cos(i*pi/9),2.1*sin(i*pi/9),1.12)
 put(p,polar([[0,4.24],[.4,4.16],[.82,3.86],[1.17,3.36],[1.42,2.74],[1.5,2.34]]),MAT.blueCabochon)
}

const LEATHER=['alligator',768,1536] as const
let strapMat:T.MeshStandardMaterial|undefined,liningMat:T.Material|undefined
/** Navy alligator, sewn in the same colour. */
function strapFinish(){
 const paint=(relief:boolean)=>canvasTex(768,1536,c=>{
  layPattern(c,LEATHER,true)
  if(!relief){c.globalCompositeOperation='multiply';c.fillStyle='#254569';c.fillRect(0,0,768,1536);c.globalCompositeOperation='source-over';c.fillStyle='rgba(20,56,84,.42)';c.fillRect(0,0,768,1536)}
  for(const x of [62,706])for(let y=96;y<1536;y+=96){
   c.fillStyle=relief?'rgba(0,0,0,.45)':'rgba(16,10,7,.6)';c.fillRect(x-7,y,14,96)
   c.fillStyle=relief?'#d0d0d0':'#344f69';c.beginPath();c.roundRect(x-5,y+12,10,72,5);c.fill()
  }
 })
 const map=paint(false),bumpMap=paint(true)
 bumpMap.colorSpace=T.NoColorSpace
 for(const t of [map,bumpMap]){t.wrapT=T.RepeatWrapping;t.repeat.set(1,1.35)}
 return sharedStd({map,bumpMap,bumpScale:1.5,roughness:.39,envMapIntensity:.52,side:T.DoubleSide})
}
/** Tan calf on the inside. */
function liningFinish(){
 const map=canvasTex(512,320,c=>{
  c.fillStyle='#bb9e80';c.fillRect(0,0,512,320)
  for(const x of [30,482]){
   c.fillStyle='#6f665e';c.fillRect(x-5,0,10,320);c.fillStyle='#bdb5ac'
   for(let y=0;y<320;y+=64){c.beginPath();c.roundRect(x-5,y+8,10,46,5);c.fill()}
  }
 })
 map.wrapT=T.RepeatWrapping
 return sharedStd({map,roughness:.75,envMapIntensity:.4,side:T.DoubleSide})
}

function buckleFrame(w:number){
 const s=new T.Shape()
 s.moveTo(-w,-5);s.lineTo(-w-1.3,-5);s.lineTo(-w-1.3,4)
 s.bezierCurveTo(-w-1.3,7.8,-3,6.6,0,9.55)
 s.bezierCurveTo(3,6.6,w+1.3,7.8,w+1.3,4)
 s.lineTo(w+1.3,-5);s.lineTo(w,-5);s.lineTo(w,4)
 s.bezierCurveTo(w,6,3,5.3,0,7.55)
 s.bezierCurveTo(-3,5.3,-w,6,-w,4)
 s.closePath()
 return s
}

export function santosDumont(a:number,b:number){
 const root=new T.Group()
 buildCase(root)
 const p=groupAt(root,0,0,DIAL_Z)
 put(p,new T.PlaneGeometry(25.6,25.6),getDial()).receiveShadow=true

 // Blued sword hands, set at 10:09 as in the photo.
 for(const [name,z,angle,reach,wide,half,neck,hub] of [['hour',.3,56,6.6,6.08,.36,.23,1.05],['minute',.52,-56.5,10.16,9.53,.29,.17,.94]] as const){
  const hand=handAt(p,name,z,angle*pi/180)
  slab(hand,([[-neck,0],[-half,wide],[0,reach],[half,wide],[neck,0]] as Pair[]).map(([x,y]):Pair=>[x-sign(x)*.02,y]),MAT.bluedHand,0,.08,.02)
  put(hand,polar([[hub,0],[hub,.1],[hub-.05,.13],[0,.13]]),MAT.bluedHand)
 }
 put(p,polar([[.25,.6],[.25,.72],[.2,.76],[0,.78]]),MAT.steel)

 buildCrown(root)
 const thick=2.8,material=strapMat??=strapFinish(),lining=liningMat??=liningFinish()
 fitBand(root,a,b,(band,a,b)=>{
  buildStrap(band,{
   path:new BandPath(wristCurve(a,b,17.65,2.87,1.5)),width:17.6,buckleWidth:16,thick,padding:.55,rolled:true,material,lining,
   holes:{pitch:6.5,from:5.7,before:4,after:0,shape:()=>new T.CircleGeometry(.78,24)},
   // The far bar of Cartier's ardillon buckle swells into an arrowhead.
   buckle:{metal:steel,bow:()=>0,frame:{shape:buckleFrame,reach:8.55},bar:1.6,depth:1.7}
  })
  // The tongue passes under the tail and comes through the last hole beside the point.
  band.getObjectByName('buckle-pin')?.traverse(mesh=>{
   if(!(mesh instanceof T.Mesh&&mesh.geometry instanceof T.TubeGeometry))return
   mesh.geometry.dispose()
   const line=new T.CatmullRomCurve3([[-1.2,-1.05],[2,-1.05],[4.55,-.93],[5.45,1.92],[6.5,2.1],[7.9,1.69],[8.55,.95]].map(([y,z])=>new T.Vector3(0,y,z)))
   mesh.geometry=new T.TubeGeometry(line,32,.49,16)
  })
  for(const name of ['band-6','band-12']){
   const half=band.getObjectByName(name)!
   const tab=box(half,steel,1.6,17.7,1.36,2.7,1.1,.54,.22)
   tab.geometry.translate(tab.position.x,tab.position.y,tab.position.z)
   tab.position.set(0,0,0)
   tab.geometry.setAttribute('station',new T.Float32BufferAttribute(new Float32Array(tab.geometry.attributes.position.count),1))
  }
 })
 return root
}

export const models:Models={
 'cartier-santos-dumont-large':santosDumont
}
export const prepare:Prepare=()=>needsPaint(strapMat?.map)?preparePattern(LEATHER):undefined
