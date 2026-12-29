import * as T from 'three'
import {engraving} from '../../clasp.ts'
import {signature} from '../../dial-print.ts'
import {box,coin,grid,groupAt,handAt,polar,put,slab,tau} from '../../geometry.ts'
import type {Models,Prepare} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,needsPaint,once,sharedStd} from '../../materials.ts'
import {layPattern,preparePattern} from '../../patterns.ts'
import {TOP,LEFT,RIGHT,LOW} from '../../print/dolcevita-print.ts'
import {buildStrap} from '../../strap.ts'
import {fitBand,wristCurve} from '../../wrist.ts'

const steel=MAT.steel,blue=MAT.bluedHand
function wings(c:CanvasRenderingContext2D,y:number){
 c.save();c.translate(0,y);c.lineWidth=.054
 for(const s of [-1,1])for(let i=0;i<3;i++){
  c.beginPath();c.moveTo(s*.21,.12*i);c.lineTo(s*(1.24-.23*i),.12*i-.12);c.stroke()
 }
 c.beginPath();c.moveTo(-.22,-.14);c.lineTo(.22,-.14);c.lineTo(-.22,.36);c.lineTo(.22,.36);c.closePath();c.stroke()
 c.restore()
}
function railway(c:CanvasRenderingContext2D,w:number,h:number,inset:number,nx:number,ny:number){
 c.lineWidth=.056
 for(const k of [0,inset])c.strokeRect(k-w,k-h,2*(w-k),2*(h-k))
 for(let i=0;i<4;i++){
  const x=i%2?h:w,y=i%2?w:h,n=i%2?ny:nx
  for(let j=1;j<n;j++){
   const t=2*j/n-1
   c.lineWidth=j%5?.05:.13
   c.beginPath();c.moveTo(t*x,-y);c.lineTo(t*(x-inset),inset-y);c.stroke()
  }
  c.rotate(tau/4)
 }
}
const dial=once(()=>sharedStd({roughness:.51,metalness:.12,envMapIntensity:.44,map:canvasTex(1536,2112,c=>{
 c.translate(768,1056);c.scale(96,96)
 c.fillStyle='#eeeae3';c.fillRect(-8,-11,16,22)
 // Flinqué waves spread from the pinion in scalloped rings.
 c.lineWidth=.057
 for(let i=1;i<77;i++){
  c.beginPath()
  for(let j=0;j<=960;j++){
   const a=j*tau/960,r=i*.204*(1+.027*Math.abs(Math.sin(10*a)))
   c.lineTo(r*Math.cos(a),r*Math.sin(a))
  }
  c.strokeStyle='#99948e';c.stroke()
 }
 c.fillStyle=c.strokeStyle='#111118'
 for(const path of [TOP,LEFT,RIGHT,LOW])c.fill(new Path2D(path),'evenodd')
 // Restore X and II where the swords and the edge of the printing meet.
 for(const [x,y,dy,width] of [[-6.43,-5.85,2.68,.115],[-6.43,-4.75,.48,.43],[4.74,-3.84,-1.55,.36],[4.74,-3.14,-1.55,.36]]){
  c.beginPath();c.moveTo(x,y);c.lineTo(x+1.74,y+dy);c.lineWidth=width;c.stroke()
  for(const [u,v] of [[x,y],[x+1.74,y+dy]])c.fillRect(u-.045,v-.32,.09,.64)
 }
 signature(c,'LONGINES',0,-4.55,4.48,.5)
 wings(c,-3.97)
 signature(c,'SWISS',-2.01,10.01,1.16,.23)
 signature(c,'MADE',2.01,10.01,1.08,.23)
 railway(c,3.83,6.14,.73,12,18)
 c.translate(0,4.52)
 c.fillStyle='#eceae6';c.fillRect(-2.07,-2.42,4.14,4.84)
 const sun=c.createConicGradient(0,0,0)
 for(let i=0;i<=8;i++)sun.addColorStop(i/8,i%2?'#c9c8c6':'#fcfaf6')
 c.fillStyle=sun;c.fillRect(-1.86,-2.2,3.72,4.4)
 railway(c,1.84,2.19,.33,4,4)
})}))
function face(root:T.Group){
 const p=groupAt(root,0,0,5.06)
 put(p,new T.PlaneGeometry(16,22),dial())
 const sec=handAt(p,'seconds',.18,112*tau/360,0,-4.52)
 slab(sec,[[-.12,0],[-.067,1.83],[.067,1.83],[.12,0]],blue,0,.07)
 coin(sec,blue,.57,0,.14);coin(sec,steel,.14,.14,.04)
 for(const [name,z,angle,w,length] of [['hour',.48,56,.43,4.42],['minute',.8,-46,.34,6.44]] as const){
  const h=handAt(p,name,z,angle*tau/360)
  slab(h,[[-.17,0],[-w,length-.92],[0,length],[w,length-.92],[.17,0]],blue,0,.1)
  coin(h,blue,name==='hour'?1:.88,-.05,.21)
 }
 coin(p,blue,.75,.91,.18);coin(p,steel,.29,1.09,.08)
 put(p,grid(12,48,(u,v)=>[(u-.5)*15.66,(v-.5)*21.98,1.84-.36*(2*v-1)**2]),MAT.crystal).renderOrder=1
}
const back=once(()=>engraving(16,22,c=>{
 c.textAlign='center';c.font='1px Arial';c.fillText('L5.255.4',0,-9)
 c.font='1.33px Georgia';c.fillText('Longines DolceVita',0,-7)
 c.font='.8px Arial';c.fillText('WATER RESISTANT',0,8)
 c.lineWidth=.075
 for(const r of [4.2,5.52]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 for(const [label,side] of [['STAINLESS STEEL',-1],['LONGINES',1]] as const){
  for(let i=0;i<label.length;i++){
   c.save();c.rotate(-side*(i-(label.length-1)/2)*.19);c.fillText(label[i],0,side*4.82+.28);c.restore()
  }
 }
 c.scale(3,3);wings(c,-.12)
}))
const leather=['alligator',768,1536] as const
let strap:T.MeshStandardMaterial|undefined
function alligator(){
 const bumpMap=canvasTex(768,1536,c=>{
  layPattern(c,leather,true)
  c.fillStyle='#dedede'
  for(const x of [56,712])for(let y=0;y<1536;y+=96)c.fillRect(x-6,y+12,12,76)
 })
 bumpMap.colorSpace=T.NoColorSpace;bumpMap.wrapT=T.RepeatWrapping;bumpMap.repeat.y=1.8
 return sharedStd({bumpMap,bumpScale:1.9,color:0x161519,roughness:.41,envMapIntensity:.48})
}
const lining=sharedStd({color:0xc6af9f,roughness:.78})
function dolcevita(a:number,b:number){
 const root=new T.Group()
 box(root,MAT.steelSatin,0,0,1.04,17.14,24.64,2.08,.76)
 put(root,new T.PlaneGeometry(16,22),back(),0,0,-.012).rotation.y=Math.PI
 box(root,steel,0,0,3.17,19.84,24.68,3.69,.79)
 for(const s of [-1,1])box(root,steel,s*9.97,0,3.32,.86,26.93,3.48,.42)
 // The rails and shoulders are one polished surface, including the four lug tips.
 const frame=new T.Shape()
 frame.moveTo(-9.18,0)
 for(const s of [1,-1]){
  frame.lineTo(-9.18*s,14.76*s)
  frame.bezierCurveTo(-9.18*s,15.48*s,-8.23*s,15.48*s,-8.23*s,14.76*s)
  frame.lineTo(-8.23*s,11.58*s);frame.lineTo(8.23*s,11.58*s)
  frame.lineTo(8.23*s,14.76*s)
  frame.bezierCurveTo(8.23*s,15.48*s,9.18*s,15.48*s,9.18*s,14.76*s)
  frame.lineTo(9.18*s,0)
 }
 const opening=new T.Path()
 opening.moveTo(-7.16,11.4)
 for(const s of [1,-1]){
  opening.quadraticCurveTo(-8.32*s,11.4*s,-8.32*s,10.24*s)
  opening.lineTo(-8.32*s,-10.24*s)
  opening.quadraticCurveTo(-8.32*s,-11.4*s,-7.16*s,-11.4*s)
  opening.lineTo(7.16*s,-11.4*s)
 }
 frame.holes.push(opening)
 const body=new T.ExtrudeGeometry(frame,{depth:4.06,bevelSize:.75,bevelThickness:.92,bevelSegments:12})
 const vertices=body.attributes.position
 for(let i=0;i<vertices.count;i++){
  const x=vertices.getX(i),y=vertices.getY(i)
  vertices.setZ(i,vertices.getZ(i)+1.86-.81*(y/16)**2-.05*(x/10)**2)
 }
 // Bend the polished surface normals with the case so long triangles stay invisible.
 const normals=body.attributes.normal
 for(let i=0;i<normals.count;i++){
  const n=new T.Vector3().fromBufferAttribute(normals,i)
  n.x+=n.z*.001*vertices.getX(i)
  n.y+=n.z*1.62*vertices.getY(i)/256
  n.normalize();normals.setXYZ(i,n.x,n.y,n.z)
 }
 put(root,body,steel)
 const crown=groupAt(root,10.25,0,3.52);crown.rotation.y=Math.PI/2
 put(crown,polar([[0,1.61],[1.61,1.56],[1.77,1.49],[1.77,1.08],[1.53,1.04],[1.53,.97],[1.98,.88],[2,.55],[1.84,.39],[1.46,.34],[1.46,-.16]]),steel)
 face(root)
 fitBand(root,a,b,(band,a,b)=>buildStrap(band,{
  path:new BandPath(wristCurve(a,b,13.36,3.64,1.48)),width:15,buckleWidth:14,thick:2.48,padding:.48,rolled:true,
  material:strap??=alligator(),lining,buckle:{metal:steel,bow:x=>.88*(1-x*x),bar:1.72,depth:1.56}
 }))
 return root
}
export const prepare:Prepare=()=>needsPaint(strap?.bumpMap)?preparePattern(leather):undefined
export const models:Models={
 'longines-dolcevita':dolcevita
}
