import * as T from 'three'
import type {Near,Skin} from './touch.ts'
import {Wall} from './watches/drape.ts'

// A watch on its way over the hand. Two fingers carry the case, firmly by the
// spot they hold and loosely around it, so the watch swings between them,
// leans and knocks against whatever it meets.

const {ceil,cos,sin,exp,abs}=Math

/** Where the fingers want the watch. */
export interface Aim {position:T.Vector3;quaternion:T.Quaternion}

/** Centre of gravity and the spot between the fingers, in the space of the watch. */
const HEART=new T.Vector3(0,0,-14),GRIP=new T.Vector3(0,0,4)
/** Radius of gyration, squared. */
const SPREAD=25**2
/** How fast the fingers bring the watch to its place, in 1/s, and how they hold its turn about each axis. */
const HOLD=46,TWIST=new T.Vector3(34,20,30)
/** Past this angle, in radians, the band gets in the way of the fingers and they push back harder. */
const LOOSE=.3
/** The most it can lean between the fingers. */
const REACH=.65
/** Share of the critical damping for each axis. Skin is soft and stops a swing soon. */
const CALM=new T.Vector3(.8,.38,.8)
const STEP=1/480
/** The skin gives way this far. */
const SOFT=.6

interface Touch {at:T.Vector3;plane:T.Vector3;normal:T.Vector3}

export class Ride {
 readonly position=new T.Vector3()
 readonly quaternion=new T.Quaternion()
 private heart=HEART.clone()
 private speed=new T.Vector3()
 private spin=new T.Vector3()
 private last:T.Vector3|null=null

 /** Start again from a place, at rest. */
 place({position,quaternion}:Aim){
  this.position.copy(position)
  this.quaternion.copy(quaternion)
  this.heart.copy(HEART).applyQuaternion(quaternion).add(position)
  this.speed.set(0,0,0)
  this.spin.set(0,0,0)
  this.last=null
 }
 /**
  * `feet` are points under the case, in the space of the watch. The band bends out
  * of the way in its own plane and pulls at the lugs by `tug` millimetres. A `snug`
  * band drags, and straightens itself across the hand.
  */
 move(seconds:number,aim:Aim,fall:T.Vector3,skin:Skin,feet:T.Vector3[],tug:readonly [number,number],snug:number,radius:number){
  const n=ceil(seconds/STEP)
  if(!n)return
  const h=seconds/n,goal=GRIP.clone().applyQuaternion(aim.quaternion).add(aim.position),drive=this.last?goal.clone().sub(this.last).divideScalar(seconds):new T.Vector3()
  const from=this.last??goal,{quaternion:q,heart,speed,spin}=this
  // Skin hardly changes within a frame, so every point meets a plane.
  const touches=feet.flatMap((at):Touch[]=>{
   const p=at.clone().applyQuaternion(q).add(this.position),near:Near|null=skin.near(p,12)
   return near?[{at:at.clone().sub(HEART),normal:near.normal,plane:p.addScaledVector(near.normal,-near.distance)}]:[]
  })
  // A fingertip can slip between rim samples. Support the whole back on the
  // highest point beneath it, easing into contact just outside the rim.
  // At the wrist the rim alone sets the fit. Beyond it the cuff is clear.
  if(radius&&this.position.x>25){
   const {points,count}=skin,back=q.clone().invert(),p=new T.Vector3(),at=new T.Vector3()
   let height=-12
   for(let i=0;i<count;i++){
    p.fromArray(points,3*i).sub(this.position).applyQuaternion(back)
    if(p.z<=height)continue
    const z=p.z-Math.max(0,p.x*p.x+p.y*p.y-radius*radius)/(2*radius)
    if(z>height){height=z;at.set(p.x,p.y,feet[0].z)}
   }
   // Limit the correction to half a millimetre beyond skin compression per frame.
   height=Math.min(height,feet[0].z+SOFT+.5)
   if(height>-12)touches.push({at:at.clone().sub(HEART),normal:Z.clone().applyQuaternion(q),plane:at.setZ(height).applyQuaternion(q).add(this.position)})
  }
  const arm=new T.Vector3(),force=new T.Vector3(),turn=new T.Vector3(),off=new T.Quaternion()
  // The band pulls continuously. A fixed displacement per frame traps the case on fast displays.
  const pull=new T.Vector3(0,tug[0],tug[1]).clampLength(0,3).applyQuaternion(q).multiplyScalar(30*h)
  for(let i=1;i<=n;i++){
   arm.copy(GRIP).sub(HEART).applyQuaternion(q)
   const want=from.clone().lerp(goal,i/n),velocity=spin.clone().cross(arm).add(speed)
   force.copy(want).sub(heart).sub(arm).multiplyScalar(HOLD*HOLD).addScaledVector(drive.clone().sub(velocity),2*HOLD)
   turn.copy(arm).cross(force).divideScalar(SPREAD)
   // Fingers twist the case back toward where they want it.
   off.copy(q).conjugate().multiply(aim.quaternion)
   if(off.w<0)off.set(-off.x,-off.y,-off.z,-off.w)
   const lean=new T.Vector3(off.x,off.y,off.z).multiplyScalar(2),rate=spin.clone().applyQuaternion(q.clone().conjugate())
   turn.add(new T.Vector3(
    lean.x*TWIST.x**2-2*CALM.x*TWIST.x*rate.x,
    lean.y*TWIST.y**2*(1+(lean.y/LOOSE)**2+2*snug)-2*CALM.y*TWIST.y*rate.y,
    lean.z*TWIST.z**2-2*CALM.z*TWIST.z*rate.z
   ).applyQuaternion(q))
   speed.addScaledVector(force,h).addScaledVector(fall,h)
   spin.addScaledVector(turn,h)
   const before=heart.clone(),was=q.clone()
   heart.addScaledVector(speed,h).add(pull)
   rotate(q,spin.clone().multiplyScalar(h))
   for(let k=0;k<3;k++)for(const {at,plane,normal} of touches){
    const r=at.clone().applyQuaternion(q),deep=-SOFT-r.clone().add(heart).sub(plane).dot(normal)
    if(deep<=0)continue
    const lever=r.cross(normal),push=deep/(1+lever.lengthSq()/SPREAD)
    heart.addScaledVector(normal,push)
    rotate(q,lever.multiplyScalar(push/SPREAD))
   }
   // Fingers only let it lean so far.
   const far=q.angleTo(aim.quaternion)
   if(far>REACH)q.slerp(aim.quaternion,1-REACH/far)
   speed.copy(heart).sub(before).divideScalar(h).multiplyScalar(exp(-(1.5+20*snug)*h)).clampLength(0,2500)
   const done=was.invert().premultiply(q)
   spin.set(done.x,done.y,done.z).multiplyScalar(2*Math.sign(done.w||1)/h).clampLength(0,8)
  }
  this.last=goal
  this.position.copy(heart).sub(arm.copy(HEART).applyQuaternion(q))
 }
 /**
  * Keep a closed loop of band, `girth` long, where the hand fits through it. A
  * loop that is too tight for its place slides back or straightens itself.
  * Returns the hand as the band sees it.
  */
 thread(skin:Skin,girth:number,seconds:number):{wall:Wall|null;snug:number}{
  const {position,quaternion}=this,slip=SLIP*seconds/ROUNDS,tilt=TILT*seconds/ROUNDS
  const turned=(axis:T.Vector3,angle:number)=>new T.Quaternion().setFromAxisAngle(axis,angle).premultiply(quaternion)
  const around=(p:T.Vector3,q:T.Quaternion)=>outline(skin,new T.Matrix4().compose(p,q,ONE))
  let wall=around(position,quaternion),snug=0
  for(let k=0;k<ROUNDS&&wall;k++){
   const need=wall.girth,over=need-girth*FILL
   if(!k)snug=T.MathUtils.smoothstep(need/girth,.84,FILL)
   if(over<=0)break
   const along=new T.Vector3(1,0,0).applyQuaternion(quaternion),slope=(p:T.Vector3,q:T.Quaternion)=>(around(p,q)?.girth??need)-need
   const move=(slope(position.clone().addScaledVector(along,3),quaternion)-slope(position.clone().addScaledVector(along,-3),quaternion))/6
   const [pitch,yaw]=[Y,Z].map(axis=>(slope(position,turned(axis,.1))-slope(position,turned(axis,-.1)))/.2)
   const size=move**2+(pitch**2+yaw**2)/SPREAD
   if(size<1e-4)break
   const push=-Math.min(over,8)/size,shift=along.multiplyScalar(T.MathUtils.clamp(move*push,-slip,slip))
   const lean=T.MathUtils.clamp(pitch*push/SPREAD,-tilt,tilt),swing=T.MathUtils.clamp(yaw*push/SPREAD,-tilt,tilt)
   // Friction slows the slide. Cancelling all forward speed at every contact
   // pins short bracelets to the same knuckle for several seconds.
   const way=shift.clone().normalize(),into=this.speed.dot(way)
   if(into<0)this.speed.addScaledVector(way,-into*(1-exp(-12*seconds/ROUNDS)))
   this.spin.multiplyScalar(.5)
   position.add(shift)
   quaternion.multiply(new T.Quaternion().setFromAxisAngle(Y,lean)).multiply(new T.Quaternion().setFromAxisAngle(Z,swing))
   this.heart.copy(HEART).applyQuaternion(quaternion).add(position)
   wall=around(position,quaternion)
  }
  return {wall,snug}
 }
}
function rotate(q:T.Quaternion,by:T.Vector3){
 const angle=by.length()
 if(angle>1e-9)q.premultiply(new T.Quaternion().setFromAxisAngle(by.clone().divideScalar(angle),angle)).normalize()
}

const ONE=new T.Vector3(1,1,1),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1)
/** Half the width of a band. */
const HALF=9
/** The band climbs what comes up beside it from this far, slowly at first. */
const RAMP=20
/** Fingers make room for what is this far away. */
const AHEAD=45
/** How soon a fingertip counts for less, in mm. */
const RISE=12
/** Share of a loop that a hand can fill before it sticks. */
const FILL=.955
const RAYS=48
/** How fast a tight loop works itself free, in mm/s and rad/s. */
const SLIP=55,TILT=7,ROUNDS=3
/** A ring that fingers keep open, in the plane of the band. They widen it by `ahead`, up to 1, for what is about to come in. */
export interface Ring {y:number;z:number;radius:number;ahead:number}
/** Outline of the hand where the band goes around it, as a string would lie on it. `matrix` places the watch. A `ring` counts as part of the hand. It grows no more than `most` from what it was `before`, as fingers push a band aside rather than hit it. */
export function outline(skin:Skin,matrix:T.Matrix4,ring?:Ring,before?:Wall|null,most=0):Wall|null{
 const e=matrix.clone().invert().elements,{points,count}=skin,near:number[]=[],ahead=ring?.ahead??0
 let y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity
 for(let i=0;i<count;i++){
  const x=points[i*3],y=points[i*3+1],z=points[i*3+2],beside=abs(e[0]*x+e[4]*y+e[8]*z+e[12])-HALF
  if(beside>(ahead?AHEAD:RAMP))continue
  const v=e[1]*x+e[5]*y+e[9]*z+e[13],w=e[2]*x+e[6]*y+e[10]*z+e[14]
  near.push(v,w,beside>0?beside*(1+beside/RISE*(1-ahead)):0)
  if(beside>0)continue
  y0=Math.min(y0,v);y1=Math.max(y1,v);z0=Math.min(z0,w);z1=Math.max(z1,w)
 }
 const empty=!(y1-y0>4)
 if(empty){
  if(!ring)return null
  near.length=0
 }
 const y=empty?ring!.y:(y0+y1)/2,z=empty?ring!.z:(z0+z1)/2,far=Array.from({length:RAYS},(_,i)=>{
  const c=cos(i/RAYS*2*Math.PI),s=sin(i/RAYS*2*Math.PI)
  let far=ring?Math.max(0,(ring.y-y)*c+(ring.z-z)*s+ring.radius):0
  for(let k=0;k<near.length;k+=3)far=Math.max(far,(near[k]-y)*c+(near[k+1]-z)*s-near[k+2])
  return before?Math.max(1,Math.min(far,before.support(c,s)-y*c-z*s+most)):far
 })
 return new Wall(y,z,far.map((_,i)=>{
  let least=Infinity
  for(let k=1-RAYS/4;k<RAYS/4;k++)least=Math.min(least,far[(i+k+RAYS)%RAYS]/cos(k/RAYS*2*Math.PI))
  return least
 }))
}
