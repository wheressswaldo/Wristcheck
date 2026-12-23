import * as T from 'three'
import type {Arm} from './arm/index.ts'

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
/** A fingertip on a surface. The normal points out of the surface, and it all lives in one space. */
export interface Contact {finger:FingerName;point:T.Vector3;normal:T.Vector3}

const LOW:Bend=[-.35,-.35,0,0],HIGH:Bend=[.35,1.5,1.75,1.1]
const THUMB_LOW:Bend=[-.5,-.6,-.2,-.25],THUMB_HIGH:Bend=[1,.7,.9,1.1]
/** Distance from the bone to the skin of the finger pad. */
const PAD:Record<FingerName,number>={thumb:8.5,index:7,middle:7,ring:6.8,pinky:6}

/** How far a wrist bends before the forearm has to follow, in radians. */
const MAX_WRIST=.75

interface Chain {
 bones:T.Bone[]
 /** Joints from the base to the tip, in the space of the bones. */
 joints:T.Vector3[]
 before:T.Quaternion[]
 after:T.Quaternion[]
 flex:T.Vector3[]
 swing:T.Vector3
}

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
    bones,joints,flex,swing,
    before:bones.slice(0,3).map(b=>turn(b.parent!).invert()),
    after:bones.slice(0,3).map(turn)
   }
  }
 }
 private out(v:T.Vector3){return this.mirrored?flip(v):v}
 private turns(chain:Chain,bend:Bend){
  return [0,1,2].map(i=>{
   const q=new T.Quaternion().setFromAxisAngle(chain.flex[i],bend[i+1])
   return i?q:q.premultiply(new T.Quaternion().setFromAxisAngle(chain.swing,bend[0]))
  })
 }
 /** The pad of a finger and the direction it faces, in the space of the hand. */
 pad(finger:FingerName,bend:Bend){
  const chain=this.chains[finger],{joints}=chain,q=new T.Quaternion(),p=joints[0].clone()
  this.turns(chain,bend).forEach((r,i)=>{
   q.multiply(r)
   p.addScaledVector(joints[i+1].clone().sub(joints[i]).applyQuaternion(q),i<2?1:.62)
  })
  const along=joints[3].clone().sub(joints[2]).normalize()
  const facing=chain.flex[2].clone().cross(along).applyQuaternion(q)
  p.addScaledVector(facing,PAD[finger])
  return {point:this.out(p),facing:this.out(facing)}
 }
 /**
  * Put the hand in place. The forearm comes from the direction of `elbow`, as far
  * as a wrist can bend, and the hand stays where the pose wants it.
  */
 apply({position,quaternion,bends}:HandPose,elbow:T.Vector3){
  const along=this.out(this.forward.clone()).applyQuaternion(quaternion)
  const full=new T.Quaternion().setFromUnitVectors(along,elbow.clone().negate().normalize())
  const angle=2*Math.acos(Math.min(1,Math.abs(full.w)))
  const swing=new T.Quaternion().slerp(full,Math.min(1,MAX_WRIST/Math.max(angle,1e-6)))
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
  * as possible to a natural one. Damped least squares, solved once per grip.
  */
 reach(contacts:Contact[],start:HandPose,{loose=.35}={}):HandPose{
  const used=contacts.map(c=>c.finger),n=6+4*used.length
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
   for(const {finger,point,normal} of contacts){
    const {point:p,facing}=this.pad(finger,pose.bends[finger])
    p.applyQuaternion(pose.quaternion).add(pose.position).sub(point)
    facing.applyQuaternion(pose.quaternion).add(normal)
    out.push(p.x,p.y,p.z,facing.x*3,facing.y*3,facing.z*3)
   }
   for(let i=3;i<6;i++)out.push(x[i]*2/loose)
   used.forEach((f,k)=>{
    const [low,high]=f==='thumb'?[THUMB_LOW,THUMB_HIGH]:[LOW,HIGH]
    for(let j=0;j<4;j++){
     const v=x[6+4*k+j]
     out.push((v-natural[4*k+j])*.8,20*Math.max(0,v-high[j],low[j]-v))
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
    x=next;r=error;damp=Math.max(damp*.4,1e-6)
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
