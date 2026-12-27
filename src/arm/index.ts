import * as T from 'three'
import {Fit,FEMALE_POSES,HAND_POSES,armModel,bareSkin,buildSkeleton,fitSkeleton,fittable,loadHair,loadModel,poseHand} from './rig.ts'
import type {HandPose,Shape} from './rig.ts'
import {buildHair,loadSkin,skinMaterial} from './skin.ts'
import {buildSleeves,cuffEdge,loadSleeves} from './sleeves.ts'
import type {Outfit} from './sleeves.ts'

let strands:T.BufferGeometry|undefined
/** Load what an arm with this hair and outfit needs. Call it before buildArm. */
export async function loadArm({hair,outfit,female}:Pick<ArmSpec,'hair'|'outfit'|'female'>){
 const [fibres]=await Promise.all([hair?loadHair('hair'):undefined,loadModel(female),loadSkin(female??false),loadSleeves(outfit)])
 strands=fibres??strands
}
export type {HandPose,Outfit}
export interface ArmSpec {
 /** Wrist circumference in centimetres. */
 cm:number
 tone:string
 female?:boolean
 polish?:string
 /** Index into HAIR. */
 hair:number
 outfit:Outfit
 /** Index into the resting hand poses. */
 pose:number
 side?:'left'|'right'
}

const ELBOW=.5,inside=new T.Vector3()

/**
 * A rigged arm. The forearm lies along X with the fingers at +X, and the axis of
 * the wrist is the origin. The top of the wrist, where the caseback rests, is
 * `depth` above it. The right arm is the mirror image of the left.
 */
export class Arm extends T.Group {
 depth=0
 /** Every joint by its WebXR name, plus the forearm-0 to forearm-8 twist bones. */
 readonly joints:Map<string,T.Bone>
 private contact={value:1}
 private skeleton:T.Skeleton
 private parts:{source:T.BufferGeometry;fitted:T.BufferGeometry}[]=[]
 private female:boolean
 constructor({cm,tone,hair,outfit,pose,side='left',female=false,polish}:ArmSpec){
  super()
  this.female=female
  const model=armModel(female)
  const {root,bones,skeleton}=buildSkeleton(model),cuff=cuffEdge(outfit)
  this.joints=bones
  this.skeleton=skeleton
  const body=new T.Group()
  if(side==='right')body.scale.y=-1
  body.add(root)
  this.add(body)
  const attach=(source:T.BufferGeometry,material:T.Material,shadow=true)=>{
   const fitted=fittable(source),mesh=new T.SkinnedMesh(fitted,material)
   mesh.bind(skeleton,new T.Matrix4())
   mesh.frustumCulled=false
   mesh.castShadow=mesh.receiveShadow=shadow
   body.add(mesh)
   this.parts.push({source,fitted})
  }
  attach(bareSkin(model,cuff),skinMaterial(tone,this.contact,cuff,female,polish))
  if(hair){
   const {geometry,material}=buildHair(strands!,tone,hair===2,this.contact,cuff)
   attach(geometry,material,false)
  }
  for(const {geometry,material} of buildSleeves(outfit))attach(geometry,material)
  this.resize(cm)
  this.pose((female?FEMALE_POSES:HAND_POSES)[pose])
 }
 /** Change the size of the wrist, in centimetres. Takes a few milliseconds. */
 resize(cm:number){
  const fit=new Fit(cm)
  this.depth=fit.b
  for(const {source,fitted} of this.parts)fit.apply(source,fitted)
  fitSkeleton(armModel(this.female),this.skeleton,fit)
 }
 /**
  * Turn the wrist. The forearm twists along its length and the elbow stays put,
  * with the upper arm leaving toward the bottom of the frame rather than the camera.
  */
 turn(roll:number){
  const elbow=this.joints.get('forearm-0')!.userData.twist as number
  for(let i=0;i<9;i++){
   const bone=this.joints.get('forearm-'+i)!
   bone.rotation.x=T.MathUtils.mapLinear(bone.userData.twist as number,elbow,1,ELBOW,roll)
  }
 }
 /** Leave the upper arm out while the elbow is out of sight, so no loose end shows in a corner. */
 frame(camera:T.Camera){
  camera.updateMatrixWorld()
  // Just inside the crease of the elbow, with room for the folds around it.
  const {x}=inside.set(-165,-45,0).applyMatrix4(this.matrixWorld).project(camera),hidden=x<-1.16
  for(const {source,fitted} of this.parts)fitted.setDrawRange(0,hidden?(source.userData as Shape).forearm??Infinity:Infinity)
 }
 pose(pose:HandPose){poseHand(this.joints,pose)}
 /** How dark the skin under the band is: 1 with a watch on, 0 without. */
 shade(amount:number){this.contact.value=amount}
}
export const buildArm=(spec:ArmSpec)=>new Arm(spec)
