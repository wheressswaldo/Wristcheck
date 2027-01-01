import * as T from 'three'
import {buildPlates} from '../../bracelet.ts'
import {base,engraving,foldTwice} from '../../clasp.ts'
import {inscription} from '../../dial-print.ts'
import {box,coin,facets,grid,groupAt,handAt,polar,put,slab} from '../../geometry.ts'
import type {Pair,Point} from '../../geometry.ts'
import type {Models} from '../../index.ts'
import {BandPath} from '../../links.ts'
import {MAT,canvasTex,once,sharedStd} from '../../materials.ts'
import {metal} from '../../metal.ts'
import {NAME} from '../../print/seduttori-print.ts'
import {fitBand,integratedCurve} from '../../wrist.ts'

const pi=Math.PI,gold=metal('roseGold','polish'),hand=metal('roseGold','hand')
const pink=sharedStd({color:0xab1039,metalness:.24,roughness:.06,envMapIntensity:1.7})

// Half contours, clockwise from the nose. The pinion sits below the case centre.
function contour(points:Pair[]){
 const other=points.slice(1,-1).reverse().map(([x,y])=>[-x,y])
 return new T.CatmullRomCurve3([...points,...other].map(([x,y])=>new T.Vector3(x,y,0)),true)
}
const face=contour([[0,14.65],[2.8,13.95],[5.45,10.55],[7.47,6.15],[8.75,1.37],[9.02,-3.7],[8.43,-7.9],[6.8,-9.58],[4.1,-10.73],[0,-11.15]])
const lip=contour([[0,15.45],[3.1,14.62],[5.97,11.17],[8.1,6.46],[9.18,1.63],[9.37,-3.96],[8.76,-8.23],[7.2,-9.85],[4.31,-11.1],[0,-11.59]])
const rim=contour([[0,17.28],[3.24,16.4],[6.6,13.47],[9.44,8.46],[11.11,2.2],[11.52,-3.17],[11.1,-7.9],[9.65,-10.82],[6.46,-13.34],[0,-14.62]])
const body=contour([[0,13.76],[5.84,13.78],[7.23,14.46],[10.38,9],[12.19,2.9],[12.69,-3.31],[12.21,-8.49],[10.46,-12.43],[6.74,-15.72],[0,-14.96]])

const dial=once(()=>sharedStd({roughness:.51,metalness:.04,map:canvasTex(2048,2048,c=>{
 c.translate(1024,1024); c.scale(64,64)
 const shade=c.createRadialGradient(0,1,3,0,-1,15)
 shade.addColorStop(0,'#fbfaf8')
 shade.addColorStop(.7,'#eeeae4')
 shade.addColorStop(1,'#d7cfc5')
 c.fillStyle=shade; c.fillRect(-16,-16,32,32)
 c.fillStyle='#241d22'
 c.fill(new Path2D(NAME),'evenodd')
 for(const sign of [-1,1]){
  c.save(); c.rotate(-sign*.19)
  inscription(c,sign<0?'SWISS':'MADE',10.78,1.24,.42,13)
  c.restore()
 }
})}))

function display(root:T.Group){
 const p=groupAt(root,0,0,4.94)
 const disc=grid(200,1,(u,v)=>{
  const {x,y}=face.getPoint(u)
  return [x*v,y*v,0]
 })
 const {position,uv}=disc.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/32+.5,position.getY(i)/32+.5)
 put(p,disc,dial())
 for(const s of [-1,1]){
  for(const [deg,start,end,w] of [[30,5.79,10.1,.45],[61,4.44,7.78,.4],[90.5,4.15,7.61,.32],[120,4.79,8.94,.47],[150,5.51,10.65,.5]]){
   const g=groupAt(p,0,0,0,s*deg*pi/180)
   const shift=deg===30?s*.17:0
   slab(g,[[shift-.16,start],[shift+.16,start],[w,end],[-w,end]],hand,.04,.16,.04)
  }
 }
 // The inner tips of XII follow a shallow arch.
 const figures:Pair[][]=[
  [[-1.98,7.06],[-1.4,10.94],[-1.9,13.21],[-1.34,13.46],[-1.08,12.5],[-.76,13.65],[-.13,13.71],[-.75,11.05],[-.39,8.63],[-.96,8.39],[-1.11,9.33],[-1.23,8.14]],
  [[.29,8.64],[.87,8.44],[.87,13.54],[.29,13.68]],
  [[1.33,8.05],[1.93,7.25],[1.93,13.14],[1.33,13.42]],
  [[-1.59,-5.06],[-1.01,-5.12],[-.79,-7.23],[-.56,-5.13],[-.02,-5.13],[-.5,-10.33],[-1.11,-10.33]],
  [[.68,-5.13],[1.28,-5.08],[1.27,-10.33],[.68,-10.33]]
 ]
 for(const pts of figures)slab(p,pts,hand,.04,.17,.036)
 for(const name of ['hour','minute'] as const){
  const h=name==='hour',g=handAt(p,name,h ? .52:.86,(h?56:-51)*pi/180)
  const tip=h?4.23:6.38,w=h ? .57:.38
  for(const s of [-1,1]){
   const edge:Point=[s*w,tip-1.22,0],heel:Point=[s*.21,0,0],ridge:Point=[0,tip-1.22,.17]
   const planes:Point[][]=[[[0,0,.09],heel,edge,ridge],[edge,[0,tip,0],ridge]]
   facets(g,s>0?planes:planes.map(f=>f.reverse()),hand)
  }
  coin(g,gold,.94,-.1,.22)
 }
 put(p,polar([[.91,.91],[.91,1.05],[.8,1.16],[.39,1.16],[.36,1.11]]),hand)
 coin(p,gold,.34,1.1,.21)
}

const mark=once(()=>engraving(9,2,c=>inscription(c,'BVLGARI',0,8,1.02,18)))
const backText=once(()=>engraving(14,11,c=>{
 inscription(c,'BVLGARI',-2.9,9,1.35,18)
 inscription(c,'SPP 33 G',0,5,.74,12)
 inscription(c,'MADE IN SWITZERLAND',3.32,10,.64,12)
}))
function shell(root:T.Group){
 // Each section runs from the outer underside up the flank and across the top.
 function strip(a:T.CatmullRomCurve3,b:T.CatmullRomCurve3,levels:Point[],mat:T.Material){
  put(root,grid(200,levels.length-1,(u,v)=>{
   const [t,k,z]=levels[Math.round(v*(levels.length-1))]
   const {x,y}=a.getPoint(u).lerp(b.getPoint(u),t).multiplyScalar(k)
   // The six o'clock scales slide under the bezel between two short horns.
   const notch=b===body&&z>2.2&&y<0?Math.max(0,-13.3-y)*(1-T.MathUtils.smoothstep(Math.abs(x),6.42,6.8)):0
   return [x,y+notch,z]
  }),mat)
 }
 strip(rim,body,[[1,.96,1.35],[1,.99,1.58],[1,1,2.12],[1,1,3.52],[1,.99,3.95],[0,.97,4.44]],gold)
 strip(rim,body,[[1,.96,1.35],[0,.96,.48],[0,.91,.04],[0,0,.04]],metal('roseGold','satin'))
 strip(lip,rim,[[1,.97,4.02],[1,.997,4.48],[1,1,4.94],[1,.975,5.42],[.55,1,5.97],[.2,1,6.26],[0,1,6.31],[0,.996,6.08]],gold)
 strip(face,lip,[[1,.996,6.08],[.33,1,5.58],[0,1,4.92]],metal('roseGold','soft'))
 put(root,grid(200,15,(u,v)=>{
  const {x,y}=lip.getPoint(u).multiplyScalar(v)
  return [x,y,6.95-.72*v*v]
 }),MAT.crystal).renderOrder=1
 const crown=groupAt(root,11.47,1,3.44)
 crown.rotation.y=pi/2
 // The lower prongs cradle the stone. Scoop the lip between them to expose the cabochon.
 const setting=polar([[1.6,0],[1.82,.35],[2.25,.58],[2.17,1.54],[1.68,2.55],[1.38,2.64],[1.24,2.38]],6,.28)
 const vertices=setting.attributes.position
 for(let i=0;i<vertices.count;i++){
  const x=vertices.getX(i),z=vertices.getZ(i)
  vertices.setZ(i,z-.67*T.MathUtils.smoothstep(z,1.45,2.38)*(1-T.MathUtils.smoothstep(x,.3,1.08)))
 }
 setting.computeVertexNormals()
 put(crown,setting,gold)
 put(crown,new T.SphereGeometry(1.39,40,24).scale(1,1,.87),pink,0,0,2.01)
 const back=groupAt(root,0,.56,.03)
 back.rotation.y=pi
 put(back,new T.PlaneGeometry(14,11),backText())
 for(const s of [-1,1])for(const y of [-8,8]){
  const screw=groupAt(back,s*(y<0?4.3:6),y,0,s*y*.28)
  coin(screw,gold,.57,-.05,.08)
  box(screw,MAT.darkVoid,0,0,.031,.8,.07,.01,.004)
 }
}

// Three whole scales alternate with two and a half-scale at each edge.
function bracelet(band:T.Group,a:number,b:number){
 const thick=2.65,path=new BandPath(integratedCurve(a,b,13.65,4.47,thick,.56))
 buildPlates(band,{
  path,width:13.4,claspWidth:13.4,thick,pitch:4.72,
  plate(links,frame,{index,length,last}){
   const half=length/2
   links.part(frame,new T.CylinderGeometry(.58,.58,index?13.41:12.83,24).rotateZ(pi/2).translate(0,-half+.28,-.23),gold)
   // The inner web closes the triangular spaces around the hinge.
   links.part(frame,new T.BoxGeometry(12.54,length+.22,.68).translate(0,0,-.66),gold)
   if(index%2)for(const side of [-1,1]){
    const plate=new T.SphereGeometry(1,24,16).scale(.31,half+.88,1.18)
    links.part(frame,plate,gold,side*6.46)
    for(const y of [-half+.37,half-.37]){
     const pin=(r:number,d:number)=>new T.CylinderGeometry(r,r,d,20).rotateZ(pi/2).translate(0,y,0)
     links.part(frame,pin(.48,.19),MAT.darkVoid,side*6.65)
     links.part(frame,pin(.34,.2),gold,side*6.67)
    }
   }
   for(let i=index%2?-3:-2;i<=3;i+=2){
    const edge=Math.abs(i)===3
    const mid=i*(index?2.22:2.14)
    const low=-half-(index ? .94:0),high=half+(last?0:.94)
    const shape:Pair[]=[[-1.98,low+1.96],[-1.81,low+1.52],[-.58,low+.13],[0,low],[.58,low+.13],[1.81,low+1.52],[1.98,low+1.96],[1.98,high-1.96],[1.8,high-1.5],[.58,high-.13],[0,high],[-.58,high-.13],[-1.8,high-1.5],[-1.98,high-1.96]]
    const outline=shape.filter(([x])=>!edge||x*i<=0).reverse()
    const centre=edge?-Math.sign(i):0
    const section:Pair[]=[[0,1.36],[.48,1.31],[.87,1.16],[.97,.99],[1,.82],[1,-.81],[.95,-1.06],[.76,-1.24],[0,-1.29]]
    const scale=grid(outline.length,section.length-1,(u,v)=>{
     const [x,y]=outline[Math.round(u*outline.length)%outline.length]
     const [k,z]=section[Math.round(v*(section.length-1))]
     return [centre+(x-centre)*k,y*k,z]
    })
    links.part(frame,scale,gold,mid)
   }
  },
  clasp:{half:3.04,build(space){
   for(const [name,side,from,to] of [['clasp-link',12,-3.15,-.04],['clasp-cover',6,.04,3.15]] as const){
    const piece=space.piece(name,side)
    piece.tile({x:[-6.7,6.7],s:[from,to],top:.08,low:space.low,face:gold,bevel:.2})
    if(side===6)piece.decal(mark(),9,2,1.55,.1)
    piece.done()
   }
   base(space,-1.66,6.83,[1.02,5.36,1.55],gold)
   foldTwice(space)
  }}
 })
}

export const models:Models={
 'bulgari-seduttori':(a,b)=>{
  const root=new T.Group()
  shell(root)
  display(root)
  fitBand(root,a,b,bracelet)
  return root
 }
}
