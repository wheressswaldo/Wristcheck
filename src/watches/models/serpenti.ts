import * as T from 'three'
import {engraving} from '../clasp.ts'
import {inscription} from '../dial-print.ts'
import {box,coin,facets,grid,groupAt,handAt,polar,put,slab,tau} from '../geometry.ts'
import type {Pair,Point} from '../geometry.ts'
import type {Models} from '../index.ts'
import {BandPath,Links,linkProfile} from '../links.ts'
import {MAT,canvasTex,once,sharedStd} from '../materials.ts'
import {fitBand,integratedCurve} from '../wrist.ts'

const {sin,cos,PI:pi}=Math
const {steel,steelHand:silver}=MAT
const {lerp,smoothstep}=T.MathUtils

// Clockwise half contours from the centre of the pointed nose to the base.
const contour=(points:Pair[])=>new T.CatmullRomCurve3([...points,...points.slice(1,-1).reverse().map(([x,y])=>[-x,y])].map(([x,y])=>new T.Vector3(x,y,0)),true)
const opening=contour([[0,14.05],[2.3,13.58],[4.47,11.3],[6.5,7.5],[8.05,2.9],[8.66,-2],[8.43,-7],[7.16,-9.32],[4.3,-10.65],[0,-11]])
const rim=contour([[0,16.65],[3.4,15.9],[6.5,13.35],[9.27,8.54],[11.09,3.04],[11.82,-2.2],[11.4,-7.55],[9.8,-10.32],[5.48,-12.83],[0,-13.6]])
const body=contour([[0,16.7],[3.5,15.89],[6.79,13.42],[9.55,8.6],[11.54,3.1],[12.18,-2.25],[11.89,-8],[8.64,-14.43],[7.76,-18.02],[0,-18.02]])

function wordmark(c:CanvasRenderingContext2D,y:number,width:number){
 c.save()
 c.translate(-width/2,y)
 c.font='bold 100px "Times New Roman",serif'
 const letters=[...'BVLGARI'],advance=letters.map(ch=>c.measureText(ch).width)
 const scale=width/(advance.reduce((a,b)=>a+b)+6*19)
 c.scale(scale,scale*.78)
 for(const [i,ch] of letters.entries()){
  c.fillText(ch,0,33)
  c.translate(advance[i]+19,0)
 }
 c.restore()
}

// The flutes alternate light and shade around the pinion, stopping at the nameplate.
const opaline=once(()=>sharedStd({roughness:.45,metalness:.02,envMapIntensity:1.45,map:canvasTex(2048,2048,c=>{
 c.translate(1024,1024); c.scale(64,64)
 c.fillStyle='#ebe9e7'; c.fillRect(-16,-16,32,32)
 c.save()
 c.translate(.18,0); c.scale(1,.993); c.rotate(-.016)
 for(let i=0;i<120;i++){
  c.rotate(tau/120)
  for(const [w,tone] of [[.84,'#fbfbfb'],[.41,'#cac9c9'],[.075,'#afadae']] as const){
   c.fillStyle=tone; c.beginPath(); c.moveTo(0,0); c.lineTo(0,-16); c.lineTo(w,-16); c.fill()
  }
 }
 c.restore()
 const shade=c.createRadialGradient(1,1,5,1.1,1,15.3)
 shade.addColorStop(0,'rgba(35,29,22,0)')
 shade.addColorStop(.52,'rgba(35,29,22,.045)')
 shade.addColorStop(1,'rgba(35,29,22,.52)')
 c.fillStyle=shade; c.fillRect(-16,-16,32,32)
 // The raised inner lip casts a narrow shadow onto the guilloché.
 c.save(); c.beginPath()
 for(let i=0;i<=240;i++){
  const {x,y}=opening.getPoint(i/240)
  c.lineTo(x,-y)
 }
 c.clip()
 const lip=c.createLinearGradient(-9,-7,4,8)
 lip.addColorStop(0,'rgba(34,31,29,.068)')
 lip.addColorStop(1,'rgba(34,31,29,.009)')
 c.strokeStyle=lip
 for(let i=1;i<=12;i++){
  c.lineWidth=i*.22
  c.stroke()
 }
 c.restore()
 c.fillStyle='#f7f6f5'; c.fillRect(-3.86,-4.28,7.72,1.1)
 c.fillStyle='#131217'
 wordmark(c,-3.75,7.08)
 for(const side of [-1,1]){
  c.save(); c.rotate(-side*.24)
  inscription(c,side<0?'SWISS':'MADE',10.66,1.91,.42,16)
  c.restore()
 }
})}))

function dial(root:T.Group){
 const p=groupAt(root,0,0,6.22)
 const face=grid(240,1,(u,v)=>{
  const {x,y}=opening.getPoint(u)
  return [x*v,y*v,0]
 })
 const {position,uv}=face.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/32+.5,position.getY(i)/32+.5)
 put(p,face,opaline())
 for(const sign of [-1,1]){
  for(const [angle,lo,hi] of [[30,5.7,9.93],[60,4.72,7.71],[90,4.24,7.52],[120,4.48,8.88],[150,5.6,11.45]]){
   const g=groupAt(p,0,0,0,angle*sign*pi/180)
   slab(g,[[-.2,lo],[.2,lo],[.38,hi],[-.38,hi]],silver,.07,.16,.07)
  }
 }
 // Long splayed Roman numerals follow the two different curvatures.
 slab(p,[[-2.06,7],[-1.64,10.76],[-2,12.72],[-1.4,13.03],[-1.15,12.11],[-.88,13.2],[-.26,13.35],[-.78,10.88],[-.39,8.54],[-1.04,8.37],[-1.16,9.05],[-1.28,7.94]],silver,.045,.21,.04)
 slab(p,[[.23,8.5],[.92,8.25],[.82,13.33],[.19,13.4]],silver,.045,.21,.04)
 slab(p,[[1.3,7.93],[2.02,7.1],[1.92,12.7],[1.26,13.13]],silver,.045,.21,.04)
 slab(p,[[-1.54,-5.18],[-.89,-5.18],[-.73,-7.36],[-.51,-5.18],[.05,-5.18],[-.32,-10.78],[-1.04,-10.78]],silver,.045,.21,.04)
 slab(p,[[.73,-10.65],[1.41,-10.65],[1.45,-5.26],[.77,-5.26]],silver,.045,.21,.035)
 for(const name of ['hour','minute'] as const){
  const h=name==='hour',g=handAt(p,name,h ? .52:.89,(h?49:-50)*pi/180)
  const tip=h?4.66:6.9,w=h ? .77:.54
  const a:Point=[0,0,.06],b:Point=[0,tip,0],c:Point=[0,tip-1,.22]
  for(const s of [-1,1]){
   const side:Point=[s*w,tip-1.33,0],foot:Point=[s*.25,0,0]
   for(const f of [[a,foot,side,c],[side,b,c]])facets(g,[s>0?f:f.reverse()],silver)
  }
  coin(g,silver,.87,-.08,.26)
 }
 coin(p,channel,.95,1.06,.09)
 put(p,polar([[.87,1.14],[.87,1.18],[.76,1.26],[.34,1.26]]),silver)
 coin(p,stone,.29,1.26,.08)
 put(p,polar([[.36,1.25],[.34,1.3],[.3,1.32]]),steel)
}

const stone=sharedStd({color:0xffffff,metalness:.25,roughness:.055,envMapIntensity:1.6,flatShading:true})
const ruby=sharedStd({color:0xb10458,roughness:.13,metalness:.28})
const channel=sharedStd({color:0x858388,roughness:.31,metalness:.81})
const arc=new T.CatmullRomCurve3([[2.95,15],[5.77,12.35],[8.43,7.44],[9.9,2.85],[10.1,-1.75],[9.77,-6.51],[8.72,-9.31],[6.67,-10.94]].map(([x,y])=>new T.Vector3(x,y,0)))
function jewels(root:T.Group,sign:number){
 const at=(t:number)=>arc.getPointAt(t)
 const width=(t:number)=>.79*Math.min(1,.36+8*t,.36+8*(1-t))
 put(root,grid(130,4,(t,u)=>{
  const {x,y}=at(t),dir=arc.getTangentAt(t),d=sign*(2*u-1)*width(t)
  return [sign*(x-d*dir.y),y+d*dir.x,7.53]
 }),channel)
 for(let i=0;i<19;i++){
  const t=(i+.5)/19,{x,y}=at(t),r=Math.min(.75,width(t)*.97)
  const g=groupAt(root,sign*x,y,7.54,i*.83)
  const ring=(size:number,z:number,shift=0)=>Array.from({length:12},(_,k):Point=>{
   const a=(k+shift)*tau/12
   return [size*cos(a),size*sin(a),z]
  })
  const outer=ring(r,0),mid=ring(.78*r,.18,.5),table=ring(.41*r,.31)
  const cuts=[table]
  for(let k=0;k<12;k++){
   const j=(k+1)%12
   cuts.push([outer[k],outer[j],mid[k]],[mid[k],outer[j],mid[j]],[mid[k],mid[j],table[j]],[mid[k],table[j],table[k]])
  }
  facets(g,cuts.filter((_,j)=>j%3!==2),stone)
  facets(g,cuts.filter((_,j)=>j%3===2),steel)
  const dir=arc.getTangentAt(t)
  for(const s of [-1,1])coin(root,steel,.14,7.54,.14,sign*(x-s*dir.y*r*.82),y+s*dir.x*r*.82)
 }
}

const signature=once(()=>engraving(13,8,c=>{
 wordmark(c,-1,10)
 inscription(c,'SP 35 S',1.4,5,.75,10)
}))
function shell(root:T.Group){
 // Shoulder curves down to the first wrap at six. The back rests on the wrist.
 const drop=(y:number)=>2.3*smoothstep(-y,11,18.25)
 const strip=(a:T.CatmullRomCurve3,b:T.CatmullRomCurve3,levels:Point[],mat:T.Material)=>{
  put(root,grid(240,levels.length-1,(u,v)=>{
   const [t,s,z]=levels[Math.round(v*(levels.length-1))]
   const {x,y}=a.getPoint(u).lerp(b.getPoint(u),t).multiplyScalar(s)
   return [x,y,z-(b===body?t*drop(y):0)]
  }),mat)
 }
 strip(rim,body,[[1,.95,2.6],[1,.995,2.85],[1,1,3.22],[1,1,5.43],[1,.99,5.7],[0,.98,5.94]],steel)
 strip(rim,body,[[1,.95,2.6],[0,.85,.35],[0,.8,0],[0,0,0]],MAT.steelSatin)
 strip(opening,rim,[[1,.983,5.75],[1,1,6.18],[1,1,7.21],[1,.993,7.46],[1,.975,7.52],[0,1.045,7.52],[0,1.01,7.41],[0,1,7.21],[0,1,6.17]],steel)
 for(const s of [-1,1])jewels(root,s)
 put(root,grid(240,15,(u,v)=>{
  const {x,y}=opening.getPoint(u).multiplyScalar(v*1.013)
  return [x,y,8.2-.76*v*v]
 }),MAT.crystal).renderOrder=1
 const crown=groupAt(root,11.48,.18,4.46)
 crown.rotation.y=pi/2
 put(crown,polar([[1.78,0],[1.94,.49],[2.34,.65],[2.28,1.61],[1.86,2.53],[1.58,2.66],[1.3,2.48]],6,.24),steel)
 put(crown,new T.SphereGeometry(1.46,40,24).scale(1,1,.92),ruby,0,0,2.37)
 const back=groupAt(root,0,.8,-.01)
 back.rotation.x=pi
 put(back,new T.PlaneGeometry(13,8),signature())
 for(const x of [-5.5,5.5])for(const y of [-6,6]){
  const screw=groupAt(back,x,y,0,(x+y)*.37)
  coin(screw,steel,.56,-.03,.06)
  box(screw,channel,0,0,.035,.89,.09,.014,.006)
 }
}

// One tapered spring from the base of the case to the rounded tip on its left.
// The strip runs underneath the wrist before climbing past twelve o'clock.
function tubogas(band:T.Group,a:number,b:number){
 const coil=groupAt(band,0,0,0,pi)
 coil.name='band-coil'
 const points=integratedCurve(a,b,17.74,1.54,1.68,.46).getPoints(100)
 const ry=a+1.86,rz=b+1.86
 for(let i=1;i<=140;i++){
  const angle=pi+(pi+Math.asin(10/ry))*i/140
  points.push(new T.Vector3(0,ry*sin(angle),rz*cos(angle)-b))
 }
 const path=new BandPath(new T.CatmullRomCurve3(points)),links=new Links()
 coil.userData.path=path
 const count=Math.round(path.length/2.32)
 const edge=(u:number,sign:number)=>17.97*smoothstep(u,0,.89)+sign*(lerp(7.83,4.85,u)-.78*smoothstep(u,1-8/count,1-2/count))
 for(let i=0;i<count-2;i++){
  const u=i/count,v=(i+1)/count,s=u*path.length,t=v*path.length
  const frame=path.frame(s,t)
  const profile=linkProfile(t-s+.06,{thick:3.15,roll:.4,arch:.16})
  // The steel spring is visible in the grooves between successive turns.
  const half=(t-s)/2+.12
  links.bar(frame,[{y:-half,z:-1,t:0},{y:-half,z:.62,t:0},{y:half,z:.62,t:1},{y:half,z:-1,t:1}],{
   left:[edge(u,-1)+.34,edge(v,-1)+.34],right:[edge(u,1)-.34,edge(v,1)-.34],face:channel
  })
  links.bar(frame,profile,{left:[edge(u,-1),edge(v,-1)],right:[edge(u,1),edge(v,1)],face:steel,bevel:.28,crown:.21})
 }
 // The last two pitches form one polished cap with a rounded nose.
 const start=path.length*(1-2/count),length=path.length-start
 const cap=new T.SphereGeometry(1,32,24)
 const p=cap.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  p.setXYZ(i,4.15*x,(y>0?length-.2:.36)*y-length/2+.2,1.56*z)
 }
 cap.computeVertexNormals()
 links.part(path.frame(start,path.length),cap,steel,17.97)
 links.build(coil)
}

export const models:Models={
 'bulgari-serpenti':(a,b)=>{
  const watch=new T.Group()
  shell(watch)
  dial(watch)
  fitBand(watch,a,b,tubogas)
  return watch
 }
}
