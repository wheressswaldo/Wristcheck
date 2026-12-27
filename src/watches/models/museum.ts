import * as T from 'three'
import {buildLugs,traced} from '../case.ts'
import {engraving} from '../clasp.ts'
import {coin,facets,grid,groupAt,handAt,polar,put,tau} from '../geometry.ts'
import type {Point} from '../geometry.ts'
import type {Models} from '../index.ts'
import {BandPath} from '../links.ts'
import {MAT,canvasTex,once,seeded,sharedStd} from '../materials.ts'
import {buildStrap} from '../strap.ts'
import {fitBand,wristCurve} from '../wrist.ts'

const {steel,steelSatin}=MAT
const {PI:pi}=Math
const dialZ=5.17

// Museum Classic 0606502. Short, tapered lugs with the outside corners cut back.
function shell(root:T.Group){
 put(root,polar([[0,0],[14.68,0],[15.38,.06],[16.24,.47],[17.4,.74],[17.58,1.09],[17.6,1.28]]),steelSatin)
 // Flat seats between the lugs clear the rolled leather under the bezel.
 const waist=(profile:[number,number][],finish:T.Material)=>{
  const g=polar(profile),v=g.attributes.position
  for(let i=0;i<v.count;i++)v.setY(i,T.MathUtils.clamp(v.getY(i),-18.68,18.68))
  g.computeVertexNormals()
  put(root,g,finish)
 }
 waist([[17.6,1.26],[19.31,1.31],[19.73,1.56],[19.93,1.99]],steel)
 waist([[19.93,1.99],[20,2.31],[20,5.44],[19.95,5.63]],steelSatin)
 for(const side of [-1,1]){
  const half=Math.sqrt(19.95**2-18.68**2)
  put(root,grid(48,1,(u,v)=>{
   const x=side*half*(1-2*u)
   return [x,side*(v?Math.sqrt(19.95**2-x*x):18.68),5.63]
  }),steel)
 }
 put(root,polar([[19.95,5.63],[20,5.75],[19.98,6.11],[19.87,6.42],[19.5,6.79],[18.81,7.14],[18.14,7.36],[17.95,7.37],[17.72,7.21],[17.56,7.02],[17.46,dialZ]]),steel)
 buildLugs(root,{
  inner:11.04,length:22.75,clip:19.25,rake:.91,tip:.48,
  edge:traced([[0,18.9],[9,16.9],[13,15.58],[17,14.73],[22.75,13.52]]),
  top:traced([[0,5.48],[12,5.52],[17,5.08],[20.5,4.22],[22.75,3.13]]),
  bottom:traced([[0,1.94],[14,1.79],[18,1.41],[22.75,.54]]),
  face:steelSatin,flank:steel,fall:.12,bevel:.15
 })
 const crown=groupAt(root,0,0,3.76)
 crown.rotation.y=pi/2
 put(crown,polar([[1.62,19.68],[1.66,20.07],[2.04,20.16],[2.12,20.28],[2.12,21.46],[2.06,21.64],[1.93,21.72],[0,21.74]]),steel)
 put(root,polar([[17.76,7.06],[17.76,7.57],[17.53,7.78],[17.44,7.8],[0,7.8]]),MAT.crystal).renderOrder=1
}

const centre=sharedStd({color:0x1b1b1d,roughness:.69,envMapIntensity:.38})
const outer=once(()=>sharedStd({roughness:.32,envMapIntensity:.07,map:canvasTex(2048,2048,c=>{
 c.fillStyle='#030304';c.fillRect(0,0,2048,2048)
 c.translate(1024,1024);c.scale(1024/17.5,1024/17.5)
 c.fillStyle='#e1e1de';c.textAlign='center';c.textBaseline='middle'
 const line=(text:string,at:number,pitch:number,size:number)=>{
  c.font='500 '+size+'px Arial'
  for(const [i,l] of [...text].entries()){
   c.save();c.rotate(-at-(i-(text.length-1)/2)*pitch)
   c.fillText(l,0,15.92);c.restore()
  }
 }
 line('MOVADO',0,.068,1.12)
 line('SWISS',-.359,.034,.62);line('MADE',.359,.041,.62)
})}))

function dial(root:T.Group){
 const p=groupAt(root,0,0,dialZ)
 put(p,new T.CircleGeometry(17.5,192),outer())
 coin(p,centre,13.26,.004,.022)
 // A polished bowl, with its lower edge casting a short shadow on the centre disc.
 put(p,polar([[1.93,.02],[2.02,.11],[2.04,.29],[1.98,.43],[1.89,.49],[1.78,.46],[1.49,.33],[1.16,.233],[.76,.166],[.37,.089],[0,.068]]),steel,0,13.41)
 for(const [name,degrees,length,half,z] of [['hour',59.9,10.28,.99,.58],['minute',-54.95,15.38,.76,.97]] as const){
  const h=handAt(p,name,z,degrees*pi/180)
  const tip:Point=[0,length,.055],heel:Point=[0,-2.44,.04],ridge:Point=[0,0,.25]
  for(const side of [-1,1]){
   const edge:Point=[side*half,.09,.064],foot:Point=[side*half,.09,0]
   const faces:Point[][]=[[heel,edge,ridge],[ridge,edge,tip],[edge,foot,[0,length,0],tip],[heel,[0,-2.44,0],foot,edge]]
   facets(h,side>0?faces:faces.map(f=>f.reverse()),MAT.steelHand)
  }
 }
 put(p,polar([[.315,.38],[.315,1.21],[.26,1.29],[.16,1.34],[0,1.35]]),steel)
}

const grain=once(()=>{
 const map=canvasTex(512,512,c=>{
  const random=seeded(6502)
  const data=c.createImageData(512,512)
  for(let i=0;i<data.data.length;i+=4){
   const level=65+random()*130
   data.data.set([level,level,level,255],i)
  }
  c.putImageData(data,0,0)
 })
 map.colorSpace=T.NoColorSpace;map.wrapT=T.RepeatWrapping;map.repeat.y=6
 return sharedStd({color:0x18181b,roughness:.51,bumpMap:map,bumpScale:.23,envMapIntensity:.6})
})
const lining=sharedStd({color:0xb49774,roughness:.79})
const stamp=once(()=>engraving(3,2,c=>{
 c.beginPath();c.arc(0,0,.72,0,tau);c.stroke()
}))

export const models:Models={
 'movado-museum-classic':(a,b)=>{
  const watch=new T.Group()
  shell(watch);dial(watch)
  fitBand(watch,a,b,(band,a,b)=>buildStrap(band,{
   path:new BandPath(wristCurve(a,b,20.17,2.23,1.64)),width:22,buckleWidth:18,thick:2.74,padding:.61,
   round:.34,rolled:true,taper:55,material:grain(),lining,loops:[13,21],
   buckle:{metal:steel,bow:x=>.74*(1-x*x),bar:2.42,depth:1.86,mark:{material:stamp(),w:3,h:2}}
  }))
  return watch
 }
}
