import * as T from 'three'
import type {Arm} from './arm/index.ts'
import {flesh} from './touch.ts'
import type {Ball,Surface} from './touch.ts'

// Poses a rigged hand by where its fingertips touch. Everything is worked out
// from the positions of the joints in the open hand, for a wrist of any size.
// A right arm is a mirrored left one, so its bones keep turning in the left
// hand's space, and positions and directions are mirrored on the way out.

export const FINGERS=['thumb','index','middle','ring','pinky'] as const
export type FingerName=typeof FINGERS[number]
/** Sideways swing and the bend of each joint, in radians. For the thumb the swing is opposition. */
export type Bend=[swing:number,base:number,middle:number,end:number]
export type Bends=Record<FingerName,Bend>
export interface HandPose {position:T.Vector3;quaternion:T.Quaternion;bends:Bends}
/**
 * A fingertip on a surface. The normal points out of the surface, and it all lives
 * in one space. `tip` is how far it touches beyond the pad, up to 1 at the nail.
 * `along` is where the end of the finger should point, if that matters.
 */
export interface Contact {finger:FingerName;point:T.Vector3;normal:T.Vector3;tip?:number;along?:T.Vector3}

const LOW:Bend=[-.28,-.15,0,0],HIGH:Bend=[.35,1.48,1.68,1.05]
const THUMB_LOW:Bend=[-.15,-.15,-.2,-.25],THUMB_HIGH:Bend=[.95,.75,.85,1.05]
const limits=(f:FingerName)=>f==='thumb'?[THUMB_LOW,THUMB_HIGH]:[LOW,HIGH]
/** Middle of the finger pad, from the last joint to the tip. */
const PAD=.55
/** Places on the skin that are looked up from the pad to the nail, and how far around the end the last one is, in radians. */
const TIPS=8,ROUND=1.15
const {max,min,sqrt}=Math,{clamp}=T.MathUtils

/** How far a wrist bends before the forearm has to follow, in radians: into the palm or back, and to a side, where a wrist gives much less. */
export const WRIST={bend:.75,side:.35}

interface Chain {
 bones:T.Bone[]
 /** Joints from the base to the tip, in the space of the bones. */
 joints:T.Vector3[]
 before:T.Quaternion[]
 after:T.Quaternion[]
 flex:T.Vector3[]
 swing:T.Vector3
 /** The skin from the pad to the nail, with the way out of it, in the open hand. */
 pad:{point:T.Vector3;normal:T.Vector3}[]
 /** Where the last part of the finger points in the open hand. */
 axis:T.Vector3
}

/** A ball of flesh with the joints that move it: `link` of them along `finger`, or none in the palm. */
interface Bulk {finger:FingerName|null;link:number;at:T.Vector3;radius:number}
/** What a hand may do to get out of the way. Zero is not at all. */
export interface Freedom {
 move:number
 turn:number
 bend:number
 /** How far the three fingers outside a thumb and index grip may follow a correction. */
 spare?:number
 /** Whether joints that are bent as far as they go leave the rest of the way to the hand. */
 stops?:boolean
}
/** How much steel or skin sinks into a fingertip, in mm. */
const GIVE=.5
/** Joints that `settle` moves: a shift, a turn and three for each finger. */
const FREE=6+3*FINGERS.length
/** The last joint of a finger follows the middle one. */
const TENDON=.6

const flip=(v:T.Vector3)=>v.setY(-v.y)

export class PosableHand {
 readonly arm:Arm
 private mirrored:boolean
 /** Where the fingers point and where the back of the hand faces, in the space of the arm. */
 private forward=new T.Vector3()
 private back=new T.Vector3()
 private wrist=new T.Vector3()
 private palm=new T.Vector3()
 private chains={} as Record<FingerName,Chain>
 private bulk:Bulk[]
 private carpus:{bone:T.Bone;before:T.Quaternion;after:T.Quaternion}

 constructor(arm:Arm){
  this.arm=arm
  arm.pose({})
  const joint=(name:string)=>{
   const found=arm.joints.get(name)
   if(!found)throw Error('The hand has no joint called '+name)
   return found
  }
  const base=joint('forearm-0').parent!
  this.mirrored=base.parent!.scale.y<0
  const inBase=(o:T.Object3D)=>{
   const m=new T.Matrix4()
   for(let p:T.Object3D=o;p!==base;p=p.parent!){p.updateMatrix();m.premultiply(p.matrix)}
   return m
  }
  const at=(o:T.Object3D)=>new T.Vector3().setFromMatrixPosition(inBase(o))
  const turn=(o:T.Object3D)=>o===base?new T.Quaternion():new T.Quaternion().setFromRotationMatrix(inBase(o))
  const names=(f:FingerName)=>f==='thumb'
   ? ['thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip']
   : ['proximal','intermediate','distal'].map(j=>`${f}-finger-phalanx-${j}`).concat(`${f}-finger-tip`)
  const knuckle=(f:FingerName)=>at(joint(f+'-finger-phalanx-proximal'))
  const carpus=joint('wrist')
  this.carpus={bone:carpus,before:turn(carpus.parent!).invert(),after:turn(carpus)}
  this.wrist.copy(at(carpus))
  this.palm.copy(knuckle('middle')).lerp(this.wrist,.5)
  const index=knuckle('index'),pinky=knuckle('pinky')
  this.forward.copy(knuckle('middle')).sub(this.wrist).normalize()
  this.back.crossVectors(this.forward,index.clone().sub(pinky)).normalize()
  if(this.back.z<0)this.back.negate()
  const inward=index.clone().add(pinky).multiplyScalar(.5).addScaledVector(this.back,-22)
  for(const f of FINGERS){
   const bones=names(f).map(joint),joints=bones.map(at),flex:T.Vector3[]=[]
   for(let i=0;i<3;i++){
    const along=joints[i+1].clone().sub(joints[i]).normalize()
    const toward=f==='thumb'?inward.clone().sub(joints[i]):this.back.clone().negate()
    flex.push(along.cross(toward).normalize())
   }
   const swing=f==='thumb'
    ? joints[1].clone().sub(joints[0]).cross(this.back.clone().negate()).normalize()
    : this.back.clone()
   this.chains[f]={
    bones,joints,flex,swing,pad:[],axis:new T.Vector3(),
    before:bones.slice(0,3).map(b=>turn(b.parent!).invert()),
    after:bones.slice(0,3).map(turn)
   }
  }
  const links=new Map(FINGERS.flatMap(f=>this.chains[f].bones.slice(0,3).map((b,i)=>[b.name,{finger:f,link:i}] as const)))
  this.bulk=flesh(arm).map(({bone,at,radius}:Ball)=>({...links.get(bone)??{finger:null,link:-1},at,radius}))
  const {geometry:{attributes:{position,normal,skinIndex,skinWeight}},skeleton}=arm.getObjectByProperty('isSkinnedMesh',true) as T.SkinnedMesh
  const heaviest=(i:number)=>[0,1,2,3].reduce((a,b)=>skinWeight.getComponent(i,b)>skinWeight.getComponent(i,a)?b:a)
  const ends=FINGERS.map(f=>this.chains[f].bones.slice(2) as T.Object3D[]),skin=FINGERS.map(():{at:T.Vector3;out:T.Vector3}[]=>[])
  for(let i=0;i<position.count;i++){
   const bone=skeleton.bones[skinIndex.getComponent(i,heaviest(i))],k=ends.findIndex(list=>list.includes(bone))
   if(k>=0)skin[k].push({at:new T.Vector3().fromBufferAttribute(position,i),out:new T.Vector3().fromBufferAttribute(normal,i)})
  }
  FINGERS.forEach((f,j)=>{
   const {joints:[,,from],flex,pad,axis}=this.chains[f],off=new T.Vector3()
   for(const {at} of skin[j])axis.add(off.copy(at).sub(from).divideScalar(skin[j].length))
   axis.normalize()
   const down=flex[2].clone().cross(axis).normalize(),length=skin[j].reduce((most,{at})=>max(most,off.copy(at).sub(from).dot(axis)),0)
   for(let k=0;k<=TIPS;k++){
    // The skin in one direction from the middle of the fingertip, averaged over a few points.
    const tip=k/TIPS,turn=tip*ROUND,way=down.clone().multiplyScalar(Math.cos(turn)).addScaledVector(axis,Math.sin(turn)),root=from.clone().addScaledVector(axis,length*PAD+max(0,length*(1-PAD)-6)*tip)
    let sum=0,far=0
    const mean=new T.Vector3()
    for(const {at,out} of skin[j]){
     const on=off.copy(at).sub(root).dot(way),aside=sqrt(max(0,off.lengthSq()-on*on))
     if(on<=0||aside>4||out.dot(way)<.2)continue
     const w=Math.exp(-aside*aside)
     sum+=w;far+=w*on;mean.addScaledVector(out,w)
    }
    if(!sum)throw Error('A finger without skin: '+f)
    pad.push({point:root.addScaledVector(way,far/sum),normal:mean.normalize()})
   }
  })
 }
 /** Where the joints of a finger are and how far each has turned, in the space of the bones. */
 private bent(finger:FingerName,bend:Bend){
  const {joints,swing,flex}=this.chains[finger],q=new T.Quaternion(),turns:T.Quaternion[]=[],places=[joints[0].clone()],axes=[swing.clone()]
  this.turns(this.chains[finger],bend).forEach((r,i)=>{
   axes.push(flex[i].clone().applyQuaternion(i?q:new T.Quaternion().setFromAxisAngle(swing,bend[0])))
   turns.push(q.multiply(r).clone())
   places.push(joints[i+1].clone().sub(joints[i]).applyQuaternion(q).add(places[i]))
  })
  return {turns,places,axes}
 }
 private out(v:T.Vector3){return this.mirrored?flip(v):v}
 private turns(chain:Chain,bend:Bend){
  return [0,1,2].map(i=>{
   const q=new T.Quaternion().setFromAxisAngle(chain.flex[i],bend[i+1])
   return i?q:q.premultiply(new T.Quaternion().setFromAxisAngle(chain.swing,bend[0]))
  })
 }
 /** A place on the skin of a fingertip, the way out of it and where the finger points, in the space of the hand. */
 pad(finger:FingerName,bend:Bend,tip=0){
  const {joints,pad,axis}=this.chains[finger],{turns:[,,q],places}=this.bent(finger,bend),at=clamp(tip,0,1)*TIPS,i=min(Math.floor(at),TIPS-1)
  const point=pad[i].point.clone().lerp(pad[i+1].point,at-i).sub(joints[2]).applyQuaternion(q).add(places[2])
  const facing=pad[i].normal.clone().lerp(pad[i+1].normal,at-i).normalize().applyQuaternion(q)
  return {point:this.out(point),facing:this.out(facing),along:this.out(axis.clone().applyQuaternion(q))}
 }
 /**
  * Put the hand in place. The forearm comes from the direction of `elbow`, as far
  * as a wrist can bend, and the hand stays where the pose wants it.
  */
 apply({position,quaternion,bends}:HandPose,elbow:T.Vector3){
  const along=this.out(this.forward.clone()).applyQuaternion(quaternion),back=this.out(this.back.clone()).applyQuaternion(quaternion),side=along.clone().cross(back)
  const wanted=elbow.clone().negate().normalize(),pitch=clamp(Math.asin(clamp(wanted.dot(back),-1,1)),-WRIST.bend,WRIST.bend)
  const yaw=clamp(Math.atan2(wanted.dot(side),wanted.dot(along)),-WRIST.side,WRIST.side)
  const toward=along.clone().multiplyScalar(Math.cos(yaw)).addScaledVector(side,Math.sin(yaw)).multiplyScalar(Math.cos(pitch)).addScaledVector(back,Math.sin(pitch))
  const swing=new T.Quaternion().setFromUnitVectors(along,toward)
  const wrist=this.out(this.wrist.clone())
  const {arm,carpus}=this,held=wrist.clone().applyQuaternion(quaternion).add(position)
  arm.quaternion.copy(swing).multiply(quaternion)
  arm.position.copy(held).sub(wrist.applyQuaternion(arm.quaternion))
  const bend=arm.quaternion.clone().invert().multiply(quaternion)
  if(this.mirrored)bend.set(-bend.x,bend.y,-bend.z,bend.w)
  carpus.bone.quaternion.copy(carpus.before).multiply(bend).multiply(carpus.after)
  this.bend(bends)
 }
 /** Every finger joint as it is now, to blend between poses. */
 joints(){return FINGERS.flatMap(f=>this.chains[f].bones.slice(0,3)).concat(this.carpus.bone).map(b=>b.quaternion.clone())}
 blend(a:T.Quaternion[],b:T.Quaternion[],t:number){
  FINGERS.flatMap(f=>this.chains[f].bones.slice(0,3)).concat(this.carpus.bone).forEach((bone,i)=>bone.quaternion.slerpQuaternions(a[i],b[i],t))
 }
 bend(bends:Bends){
  for(const f of FINGERS){
   const chain=this.chains[f]
   this.turns(chain,bends[f]).forEach((r,i)=>
    chain.bones[i].quaternion.copy(chain.before[i]).multiply(r).multiply(chain.after[i]))
  }
 }
 /** Every ball of flesh for a pose, in the space of the pose. */
 private filled(pose:HandPose){
  const fingers=Object.fromEntries(FINGERS.map(f=>[f,this.bent(f,pose.bends[f])])) as Record<FingerName,ReturnType<PosableHand['bent']>>
  return this.bulk.map(({finger,link,at,radius})=>{
   const inside=at.clone()
   if(finger){
    const {turns,places}=fingers[finger]
    inside.sub(this.chains[finger].joints[link]).applyQuaternion(turns[link]).add(places[link])
   }
   return {finger,link,inside,radius,center:this.out(inside.clone()).applyQuaternion(pose.quaternion).add(pose.position),bent:finger&&fingers[finger]}
  })
 }
 /** The deepest overlap with a surface, for checks. */
 overlap(pose:HandPose,surface:Surface){
  return this.filled(pose).reduce((most,{center,radius,finger,link})=>{
   const found=surface.near(center,radius+1),deep=found?radius-found.distance:-1
   return deep>most.deep?{deep,part:finger?finger+link:'palm',at:center}:most
  },{deep:-1,part:'',at:new T.Vector3()})
 }
 /**
  * Move a hand out of whatever it overlaps, by as little as it takes, while the
  * fingertips in `contacts` stay on their spots. Fingers yield before the hand does.
  */
 settle(pose:HandPose,surface:Surface,{move,turn,bend,spare=1,stops=false}:Freedom,contacts:Contact[]=[],rounds=3):HandPose{
  const ease=[...Array(3).fill(move),...Array(3).fill(turn/3000),...Array(FREE-6).fill(bend/500)] as number[]
  let now=pose
  for(let round=0;round<rounds;round++){
   const rows:{slope:number[];miss:number;both:boolean;push:number;size:number}[]=[],{position,quaternion,bends}=now
   const back=quaternion.clone().invert(),pivot=this.out(this.palm.clone()).applyQuaternion(quaternion).add(position)
   const row=(at:T.Vector3,inside:T.Vector3,finger:FingerName|null,link:number,way:T.Vector3,miss:number,both:boolean)=>{
    const slope=Array<number>(FREE).fill(0)
    way.toArray(slope,0)
    at.clone().sub(pivot).cross(way).toArray(slope,3)
    if(finger){
     const {places,axes}=this.bent(finger,bends[finger]),from=6+3*FINGERS.indexOf(finger),local=this.out(way.clone().applyQuaternion(back))
     const lever=(axis:number,joint:number)=>axes[axis].dot(inside.clone().sub(places[joint]).cross(local))
     slope[from]=lever(0,0)
     slope[from+1]=lever(1,0)
     if(link>0)slope[from+2]=lever(2,1)+(link>1?TENDON*lever(3,2):0)
    }
    const size=slope.reduce((sum,v,i)=>sum+v*v*ease[i],0)
    if(size>1e-9)rows.push({slope,miss,both,push:0,size})
   }
   // What it overlaps comes last, and so has the last word.
   for(const {finger,point,tip} of contacts){
    const at=this.pad(finger,bends[finger],tip).point,inside=this.out(at.clone())
    at.applyQuaternion(quaternion).add(position)
    for(const way of [new T.Vector3(1,0,0),new T.Vector3(0,1,0),new T.Vector3(0,0,1)])
     row(at,inside,finger,2,way,point.clone().sub(at).dot(way),true)
   }
   for(const {finger,link,inside,radius,center} of this.filled(now)){
    const found=surface.near(center,radius+4)
    if(found)row(center,inside,finger,link,found.normal,radius-GIVE-found.distance,false)
   }
   if(!rows.some(r=>r.both||r.miss>0))break
   const step=Array<number>(FREE).fill(0)
   // How far each joint can still bend. What a joint at its stop can't do is left to the hand and the other joints.
   const room=stops?FINGERS.flatMap(f=>{
    const [low,high]=limits(f),was=bends[f]
    return [0,1,2].map(i=>[min(0,max(-.3,low[i]-was[i])),max(0,min(.3,high[i]-was[i]))])
   }):null
   for(let sweep=0;sweep<16;sweep++)for(const r of rows){
    const left=r.miss-r.slope.reduce((sum,v,i)=>sum+v*step[i],0)
    const push=r.both?r.push+left/r.size*.7:max(0,r.push+left/r.size)
    const more=push-r.push
    r.push=push
    if(more)for(let i=0;i<FREE;i++){
     step[i]+=r.slope[i]*ease[i]*more
     if(room&&i>5)step[i]=clamp(step[i],...room[i-6] as [number,number])
    }
   }
   // Keep the last three fingers curled together while the pads work the strap.
   if(spare<1)for(let i=6+3*FINGERS.indexOf('middle');i<FREE;i++)step[i]*=spare
   now=this.moved(now,step)
  }
  return now
 }
 private moved({position,quaternion,bends}:HandPose,step:number[]):HandPose{
  const shift=new T.Vector3().fromArray(step,0).clampLength(0,12),spin=new T.Vector3().fromArray(step,3).clampLength(0,.25),angle=spin.length()
  const palm=this.out(this.palm.clone()),q=quaternion.clone()
  const pivot=palm.clone().applyQuaternion(q).add(position).add(shift)
  if(angle>1e-9)q.premultiply(new T.Quaternion().setFromAxisAngle(spin.divideScalar(angle),angle))
  const next={} as Bends
  FINGERS.forEach((f,k)=>{
   const [a,b,c]=step.slice(6+3*k).map(v=>clamp(v,-.3,.3)),[low,high]=limits(f),was=bends[f]
   next[f]=[a,b,c,c*TENDON].map((v,i)=>clamp(was[i]+v,min(low[i],was[i]),max(high[i],was[i]))) as Bend
  })
  return {position:pivot.sub(palm.applyQuaternion(q)),quaternion:q,bends:next}
 }
 /** Hold the middle of the palm at a point. */
 around(palm:T.Vector3,quaternion:T.Quaternion){
  return palm.clone().sub(this.out(this.palm.clone()).applyQuaternion(quaternion))
 }
 /** A turn that points the fingers along `forward` with the back of the hand toward `back`. */
 facing(forward:T.Vector3,back:T.Vector3){
  const frame=(f:T.Vector3,b:T.Vector3)=>{
   const x=f.clone().normalize(),y=b.clone().addScaledVector(x,-b.dot(x)).normalize()
   return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,x.clone().cross(y)))
  }
  return frame(forward,back).multiply(frame(this.out(this.forward.clone()),this.out(this.back.clone())).invert())
 }
 /**
  * Find the pose that puts fingertips on their contacts while staying as close
  * as possible to a natural one. `stay` holds the hand to where it starts, and `flat` turns the pads square to what they touch. Damped least squares, solved once per grip.
  */
 reach(contacts:Contact[],start:HandPose,{loose=.35,stay=0,flat=3}={}):HandPose{
  const used=contacts.map(c=>c.finger),n=6+4*used.length
  const placed=start.position.toArray().map(v=>v/10)
  const natural=used.flatMap(f=>start.bends[f])
  const read=(x:number[])=>{
   const spin=new T.Vector3(x[3],x[4],x[5]),angle=spin.length()
   const quaternion=start.quaternion.clone()
   if(angle>1e-9)quaternion.premultiply(new T.Quaternion().setFromAxisAngle(spin.divideScalar(angle),angle))
   const bends={...start.bends}
   used.forEach((f,i)=>{bends[f]=x.slice(6+4*i,10+4*i) as Bend})
   return {position:new T.Vector3(x[0],x[1],x[2]).multiplyScalar(10),quaternion,bends}
  }
  const miss=(x:number[])=>{
   const pose=read(x),out:number[]=[]
   for(const {finger,point,normal,tip,along:way} of contacts){
    const {point:p,facing,along}=this.pad(finger,pose.bends[finger],tip)
    p.applyQuaternion(pose.quaternion).add(pose.position).sub(point)
    facing.applyQuaternion(pose.quaternion).add(normal)
    out.push(p.x,p.y,p.z,facing.x*flat,facing.y*flat,facing.z*flat)
    if(way)out.push((1-along.applyQuaternion(pose.quaternion).dot(way))*3)
   }
   for(let i=0;i<3;i++)out.push((x[i]-placed[i])*stay,x[i+3]*2/loose)
   used.forEach((f,k)=>{
    const [low,high]=limits(f)
    for(let j=0;j<4;j++){
     const v=x[6+4*k+j]
     out.push((v-natural[4*k+j])*.8,20*max(0,v-high[j],low[j]-v))
    }
    // The last two joints of a finger share a tendon.
    if(f!=='thumb')out.push((x[9+4*k]-x[8+4*k]*.62)*4)
   })
   return out
  }
  let x=[...start.position.clone().multiplyScalar(.1).toArray(),0,0,0,...natural],r=miss(x),damp=.1
  const cost=(v:number[])=>v.reduce((s,a)=>s+a*a,0)
  for(let step=0;step<80;step++){
   const J=x.map((_,i)=>{
    const y=[...x]; y[i]+=1e-4
    return miss(y).map((v,k)=>(v-r[k])/1e-4)
   })
   const A=J.map((a,i)=>J.map((b,j)=>a.reduce((s,v,k)=>s+v*b[k],0)+(i===j?damp:0)))
   const move=solve(A,J.map(a=>-a.reduce((s,v,k)=>s+v*r[k],0)))
   const next=x.map((v,i)=>v+move[i]),error=miss(next)
   if(cost(error)<cost(r)){
    const done=cost(r)-cost(error)<1e-6
    x=next;r=error;damp=max(damp*.4,1e-6)
    if(done)break
   }else if((damp*=4)>1e8)break
  }
  if(x.length!==n)throw Error('Lost a joint')
  return read(x)
 }
}

/** Gaussian elimination with pivoting. */
function solve(A:number[][],b:number[]){
 const n=b.length,M=A.map((row,i)=>[...row,b[i]])
 for(let i=0;i<n;i++){
  let p=i
  for(let j=i+1;j<n;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j
  ;[M[i],M[p]]=[M[p],M[i]]
  for(let j=i+1;j<n;j++){
   const f=M[j][i]/(M[i][i]||1e-12)
   for(let k=i;k<=n;k++)M[j][k]-=f*M[i][k]
  }
 }
 const x=Array<number>(n).fill(0)
 for(let i=n-1;i>=0;i--){
  let s=M[i][n]
  for(let k=i+1;k<n;k++)s-=M[i][k]*x[k]
  x[i]=s/(M[i][i]||1e-12)
 }
 return x
}

export function mixBends(a:Bends,b:Bends,t:number):Bends{
 const out={} as Bends
 for(const f of FINGERS)out[f]=a[f].map((v,i)=>v+(b[f][i]-v)*t) as Bend
 return out
}
export function mixPose(a:HandPose,b:HandPose,t:number):HandPose{
 return {
  position:a.position.clone().lerp(b.position,t),
  quaternion:a.quaternion.clone().slerp(b.quaternion,t),
  bends:mixBends(a.bends,b.bends,t)
 }
}
