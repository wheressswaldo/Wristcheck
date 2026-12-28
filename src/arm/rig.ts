import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {defaultWristCm,radii} from '../fit.ts'
import {once,unpack} from './parts.ts'

/**
 * The arm is one left arm, upper arm to fingertips, in millimetres. The forearm
 * lies along X with the fingers at +X and the back of the hand up (+Z). The
 * bracelet sits at X = 0, on an exact ellipse around the X axis. Every joint has
 * X along its bone and Z out of the back of the hand, so a positive turn about Y
 * bends a finger into the palm and one about Z moves it toward the little finger.
 */
interface Model {skin:T.BufferGeometry;bones:T.Bone[];rest:Map<string,T.Matrix4>}
const MODEL_WRIST=29.5
// The forearm bones: the first turns the elbow a little, the last carries the wrist.
const TWIST={bones:9,from:-226,step:25}
const {smoothstep,degToRad:rad}=T.MathUtils

type ArmName='arm'|'arm-female'
const models=new Map<ArmName,Model>()
const armName=(female:boolean):ArmName=>female?'arm-female':'arm'
const parse=async(name:string)=>(await new GLTFLoader().parseAsync(await unpack(name),'')).scene
const fetchModel=once(async(name:ArmName)=>{
 const scene=await parse(name)
 scene.updateMatrixWorld(true)
 const skin=scene.getObjectByName('skin') as T.SkinnedMesh
 const rest=new Map<string,T.Matrix4>()
 scene.traverse(o=>{rest.set(o.name,o.matrixWorld.clone())})
 // The file packs these tightly. `Fit.apply` wants plain numbers.
 for(const name of ['position','normal']){
  const packed=skin.geometry.attributes[name],plain=new T.Float32BufferAttribute(packed.count*3,3)
  for(let i=0;i<packed.count;i++)plain.setXYZ(i,packed.getX(i),packed.getY(i),packed.getZ(i))
  skin.geometry.setAttribute(name,plain)
 }
 models.set(name,{skin:skin.geometry,bones:skin.skeleton.bones,rest})
})
/** Few people choose hair, and it is as large as the rest of the arm. */
export const loadHair=once(async(name:'hair')=>((await parse(name)).getObjectByName('hair') as T.LineSegments).geometry)
export const loadModel=(female=false)=>fetchModel(armName(female))
export const armModel=(female:boolean)=>models.get(armName(female))!

/** Preserve the watch seat and blend into the hand beyond the bracelet. */
export class Fit {
 readonly a:number
 readonly b:number
 private arm:number
 private hand:number
 private stretch:number
 constructor(cm:number,female:boolean){
  const {a,b}=radii(cm)
  this.a=a
  this.b=b
  this.arm=this.a/MODEL_WRIST
  const base=defaultWristCm(female),delta=cm/base-1
  // Keep each default sculpt. Larger wrists need more palm width to avoid a pinch.
  const palm=1+(radii(base).a/MODEL_WRIST-1)*.35
  this.hand=palm*(1+delta*(delta>0 ? .88:.58))
  this.stretch=delta*.43
 }
 at(x:number){
  return this.arm+(this.hand-this.arm)*smoothstep(x,14,72)
 }
 // Ramp the length change in over 24 mm, then scale the palm and fingers evenly.
 private along(x:number){
  const d=Math.max(0,x-14)
  return x+this.stretch*(d<24?d*d/48:d-12)
 }
 point(p:T.Vector3){
  const s=this.at(p.x)
  p.x=this.along(p.x)
  p.y*=s; p.z*=s
  return p
 }
 /** Fit the points of a model to this wrist. `to` shares everything else with `from`. */
 apply(from:T.BufferGeometry,to:T.BufferGeometry){
  const p=from.attributes.position.array,n=from.attributes.normal.array,{anchor,fibres}=from.userData as Shape
  const P=to.attributes.position,N=to.attributes.normal,point=P.array,normal=N.array
  for(let i=0;i<p.length;i+=3){
   const x=p[i],y=p[i+1],z=p[i+2],s=this.at(anchor?anchor.x:x)
   point[i]=anchor?x+this.along(anchor.x)-anchor.x:this.along(x)
   point[i+1]=anchor?y+(s-1)*anchor.y:y*s
   point[i+2]=anchor?z+(s-1)*anchor.z:z*s
   if(anchor||fibres)continue
   const slope=this.at(x+.5)-this.at(x-.5),ny=n[i+1]/s,nz=n[i+2]/s
   const nx=(n[i]-slope*(y*ny+z*nz))/(this.along(x+.5)-this.along(x-.5))
   const l=Math.hypot(nx,ny,nz)
   normal[i]=nx/l
   normal[i+1]=ny/l
   normal[i+2]=nz/l
  }
  P.needsUpdate=N.needsUpdate=true
 }
}
export interface Shape {
 /** The part keeps its size and moves with this point. */
 anchor?:T.Vector3
 /** The normals run along the fibres. */
 fibres?:boolean
 /** How many indices come before the elbow. The upper arm is always last. */
 forearm?:number
}

// The bend of the elbow starts here. Nothing past it may show without the upper arm.
const ELBOW=-188,SKIN_UNDER_CUFF=32
/** The skin that shows below a cuff, forearm first. What a sleeve hides is left out, so it can never poke through. */
export function bareSkin(model:Model,cuff:number|null){
 const {skin}=model,p=skin.attributes.position,{skinIndex,skinWeight}=skin.attributes,index=skin.index!.array
 const forearm:number[]=[],upper:number[]=[]
 // The twist bones come first and stand in a row, so their weights tell how far along a point is.
 const pastElbow=(i:number)=>{
  let along=TWIST.from
  for(let k=0;k<4;k++)along+=TWIST.step*skinIndex.getComponent(i,k)*skinWeight.getComponent(i,k)
  return along<ELBOW
 }
 for(let i=0;i<index.length;i+=3){
  const corners=[index[i],index[i+1],index[i+2]]
  if(cuff!==null&&corners.every(c=>p.getX(c)<cuff-SKIN_UNDER_CUFF))continue
  ;(corners.some(pastElbow)?upper:forearm).push(...corners)
 }
 const g=fittable(skin)
 g.setIndex([...forearm,...upper])
 g.userData={forearm:forearm.length} satisfies Shape
 return g
}
/** Whether a place along a sleeve comes before the elbow. */
export const beforeElbow=(along:number)=>along>ELBOW

/** A geometry for `apply` to write to. */
export function fittable(source:T.BufferGeometry){
 const g=new T.BufferGeometry()
 g.setIndex(source.index)
 for(const [name,attribute] of Object.entries(source.attributes))
  g.setAttribute(name,name==='position'||name==='normal'?new T.BufferAttribute(new Float32Array(attribute.array),3):attribute)
 return g
}

/** Attach points to the forearm by their place along it, so they twist with the skin below. */
export function forearmWeights(g:T.BufferGeometry,along:(i:number)=>number){
 const count=g.attributes.position.count,joint=new Uint8Array(count*4),weight=new Float32Array(count*4)
 for(let i=0;i<count;i++){
  const at=T.MathUtils.clamp((along(i)-TWIST.from)/TWIST.step,0,TWIST.bones-1),first=Math.min(Math.floor(at),TWIST.bones-2)
  joint.set([first,first+1],i*4)
  weight.set([1-at+first,at-first],i*4)
 }
 g.setAttribute('skinIndex',new T.BufferAttribute(joint,4))
 g.setAttribute('skinWeight',new T.BufferAttribute(weight,4))
 return g
}

/** The bones, in the order the meshes refer to them. */
export function buildSkeleton(model:Model){
 const root=new T.Group(),bones=new Map<string,T.Bone>()
 const add=(source:T.Object3D,parent:T.Object3D)=>{
  const bone=new T.Bone()
  bone.name=source.name
  bone.position.copy(source.position)
  bone.quaternion.copy(source.quaternion)
  bone.userData={twist:source.userData.twist,rest:bone.quaternion.clone()}
  bones.set(bone.name,bone)
  parent.add(bone)
  source.children.forEach(child=>add(child,bone))
 }
 model.bones.filter(b=>b.name.startsWith('forearm')).forEach(b=>add(b,root))
 return {root,bones,skeleton:new T.Skeleton(model.bones.map(b=>bones.get(b.name)!))}
}
/** Move the joints to where they are in an arm of this size. */
export function fitSkeleton(model:Model,{bones,boneInverses}:T.Skeleton,fit:Fit){
 const placed=new Map(bones.map(({name})=>{
  const matrix=model.rest.get(name)!.clone()
  return [name,matrix.setPosition(fit.point(new T.Vector3().setFromMatrixPosition(matrix)))]
 }))
 bones.forEach((bone,i)=>{
  boneInverses[i].copy(placed.get(bone.name)!).invert()
  bone.position.setFromMatrixPosition(placed.get(bone.name)!)
  const above=placed.get(bone.parent!.name)
  if(above)bone.position.applyMatrix4(above.clone().invert())
 })
}

/** Bend into the palm and turn toward the little finger, in degrees, from the sculpted open hand. */
export type HandPose=Record<string,[bend:number,turn?:number,roll?:number]>
const fingers=(bends:[number,number,number][],turns:number[]):HandPose=>Object.fromEntries(
 ['index','middle','ring','pinky'].flatMap((name,i)=>[
  [`${name}-finger-phalanx-proximal`,[bends[i][0],turns[i]]],
  [`${name}-finger-phalanx-intermediate`,[bends[i][1]]],
  [`${name}-finger-phalanx-distal`,[bends[i][2]]]
 ] as [string,[number,number?]][])
)
/** Resting hands, in the order of the scenes' `pose` number. */
export const HAND_POSES:HandPose[]=[
 {...fingers([[48,70,34],[54,76,38],[58,76,38],[58,70,34]],[4,1,-3,-13]),wrist:[-4],'thumb-metacarpal':[-3,13],'thumb-phalanx-proximal':[14],'thumb-phalanx-distal':[24]},
 {...fingers([[62,78,40],[66,82,42],[68,82,42],[68,78,40]],[4,1,-2,-10]),wrist:[-4],'thumb-metacarpal':[-6,9],'thumb-phalanx-proximal':[22],'thumb-phalanx-distal':[41]},
 {...fingers([[38,60,28],[45,66,32],[50,67,32],[51,62,30]],[5,1,-3,-13]),wrist:[-4],'thumb-metacarpal':[-3,16],'thumb-phalanx-proximal':[11],'thumb-phalanx-distal':[19]}
]
// Stagger the resting curl and leave room for the free edges of the nails.
export const FEMALE_POSES:HandPose[]=[
 {...fingers([[41,59,27],[47,65,31],[51,67,33],[54,67,33]],[14,6,-3,-15]),wrist:[-9,0],'thumb-metacarpal':[-2,15],'thumb-phalanx-proximal':[13],'thumb-phalanx-distal':[21]},
 {...fingers([[49,68,33],[54,73,36],[58,75,37],[60,72,35]],[14,6,-3,-15]),wrist:[-13,0],'thumb-metacarpal':[-3,13],'thumb-phalanx-proximal':[17],'thumb-phalanx-distal':[27]},
 {...fingers([[31,47,22],[36,54,25],[41,58,28],[45,60,30]],[14,6,-3,-15]),wrist:[-3],'thumb-metacarpal':[-2,11],'thumb-phalanx-proximal':[11],'thumb-phalanx-distal':[17]}
]
export function poseHand(bones:Map<string,T.Bone>,pose:HandPose){
 const turn=new T.Quaternion(),euler=new T.Euler()
 for(const [name,bone] of bones){
  const [bend,side=0,roll=0]=pose[name]??[0]
  bone.quaternion.copy(bone.userData.rest as T.Quaternion).multiply(turn.setFromEuler(euler.set(rad(roll),rad(bend),rad(side),'ZYX')))
 }
}
