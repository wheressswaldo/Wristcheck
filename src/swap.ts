import * as T from 'three'
import {PosableHand,mixBends,mixPose} from './grip.ts'
import type {Bends,Contact,HandPose} from './grip.ts'
import type {WatchEntry} from './catalog.ts'
import {buildArm} from './arm/index.ts'
import type {Arm,Outfit} from './arm/index.ts'
import type {Drive,Viewer} from './viewer.ts'
import {PALM_UP} from './rotation.ts'
import {BandRig} from './watches/rig.ts'
import {Wall} from './watches/drape.ts'

// Changing watches the way people do it. The wrist turns over, the other hand
// opens the clasp, takes the watch by its case and draws it off over the
// fingers. The next watch goes on by the same moves in reverse, so a single
// clock that runs forward and back describes everything.

export interface Look {tone:string;hair:number;outfit:Outfit;cm:number}
export interface Loaded {watch:T.Object3D;entry:WatchEntry}
export type Load=()=>Promise<Loaded>

const {smootherstep,lerp,clamp}=T.MathUtils
const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
const span=(t:number,from:number,to:number)=>smootherstep(t,from,to)

/** Seconds from a closed clasp to a watch out of the frame. */
const OFF=3.3
/** A strap has a tail to undo, but then it lifts straight off. */
const LIFTED=3.6
/** Extra time for a safety catch. */
const CATCH=.27
/** The wearer looks down at the wrist at an angle. In mm/s². */
const GRAVITY=V(0,-.7,-.71).multiplyScalar(9810)
/** Palm up, stopping a little short so the clasp leans toward the wearer. */
const TURNED=PALM_UP+.3
const ZOOM=.74
/** Watch up, tipped a little so both sides of the case are in reach. */
const levelled=(viewer:Viewer)=>viewer.preset.roll-.12
/** From the right hand toward its elbow: down and to the right of the wearer's view. */
const ELBOW=V(.62,-.78,.05)

const RELAXED:Bends={thumb:[.25,.1,.15,.15],index:[0,.3,.4,.2],middle:[0,.38,.5,.25],ring:[0,.45,.55,.3],pinky:[.05,.5,.55,.3]}
const CURLED:Bends={thumb:[.3,.1,.2,.2],index:[0,.6,.6,.35],middle:[0,.68,.65,.4],ring:[0,.85,.85,.45],pinky:[0,.95,.9,.45]}
const PINCH:Bends={thumb:[-.05,.3,.05,.1],index:[.25,-.15,1.4,.8],middle:[.05,.35,1.2,.6],ring:[0,.75,.95,.5],pinky:[0,.9,.95,.5]}
/** A hand made narrow: straight fingers held together and the thumb laid across the palm. */
const NARROW:Bends={thumb:[.02,.5,.4,.3],index:[.22,.14,.14,.08],middle:[.09,.12,.14,.08],ring:[-.01,.14,.16,.08],pinky:[-.42,.18,.18,.1]}

/** Outline of the hand at one place along the arm, around a middle. */
interface Slice {y:number;z:number;top:number;reach:number[]}
const RAYS=48
const STEP=4

const seat=(hand:PosableHand,forward:T.Vector3,back:T.Vector3,palm:T.Vector3)=>{
 const quaternion=hand.facing(forward,back)
 return {quaternion,position:hand.around(palm,quaternion)}
}

/** The left hand between its own pose and a narrow one. */
interface Tuck {arm:Arm;hand:PosableHand;own:T.Quaternion[];narrow:T.Quaternion[]}
function tuck(arm:Arm):Tuck{
 const kept=[...arm.joints.values()].map(b=>b.quaternion.clone())
 const hand=new PosableHand(arm)
 hand.bend(NARROW)
 const narrow=hand.joints()
 ;[...arm.joints.values()].forEach((b,i)=>b.quaternion.copy(kept[i]))
 return {arm,hand,own:hand.joints(),narrow}
}

/** One watch with everything needed to put it on or take it off. */
class Wearing {
 readonly rig:BandRig
 readonly strap:boolean
 readonly length:number
 private viewer:Viewer
 private clasp:HandPose
 private hold:HandPose
 private away:HandPose
 private lift:T.Vector3
 private slices:Slice[]
 private hand:PosableHand
 private left:Tuck
 /** Seconds that everything after the catch comes later. */
 private late:number
 private time=0
 private frame:T.Matrix4|null=null

 constructor(viewer:Viewer,watch:T.Object3D,hand:PosableHand,left:Tuck,slices:Slice[]){
  this.viewer=viewer
  this.hand=hand
  this.left=left
  this.slices=slices
  this.rig=new BandRig(watch)
  this.strap=this.rig.kind==='buckle'
  this.late=this.rig.latched?CATCH:0
  this.length=this.strap?LIFTED:OFF+this.late
  const {start}=this.rig,{point,width}=this.rig.grip
  const pinch=(side:number):Contact=>({finger:side<0?'thumb':'index',point:point.clone().add(V(side*width/2,0,0)),normal:V(side,0,-.3).normalize()})
  // Palm up, 12 o'clock is nearest to the wearer. The hand waits there and only its fingertips cover the wrist.
  this.clasp=hand.reach([pinch(-1),pinch(1)],{
   position:point.clone().add(V(68,116,-54)),quaternion:new T.Quaternion(-.66,.56,-.49,.08).normalize(),bends:PINCH
  },{loose:.2})
  const y=start.y+2.5,z=start.z+1.2
  this.hold=hand.reach([
   {finger:'thumb',point:V(4,-y,z),normal:V(0,-1,.1)},
   {finger:'index',point:V(9,y,z),normal:V(0,1,.1)},
   {finger:'middle',point:V(-9,y,z),normal:V(0,1,.1)}
  ],{...seat(hand,V(-.88,.28,-.32),V(-.2,-.1,1),V(85,-20,45)),bends:CURLED})
  this.away={...seat(hand,V(-.7,.65,-.2),V(-.1,-.1,1),V(300,-270,70)),bends:RELAXED}
  this.lift=V(0,0,0)
 }

 /** Pose everything but the band at a moment between worn (0) and gone (`length`). Returns the turn of the wrist. */
 pose(t:number){
  const {rig,lift:mount,late,length:end}=this
  this.time=t
  if(this.strap){
   const up=span(t,2.55,3.1),out=span(t,2.75,end)
   mount.set(300*out,-190*out,62*up+30*out)
  }else{
   const {slices}=this,x=(slices.length-1)*STEP*span(t,2.2+late,3.15+late),out=span(t,2.8+late,end),on=span(x,0,26)*(1-out*.6)
   const [a,b,f]=this.slice(x)
   mount.set(x+140*out,lerp(a.y,b.y,f)*on-210*out,lerp(a.top,b.top,f)*on+25*out)
  }
  rig.watch.position.copy(mount)
  const {arm,hand:left,own,narrow}=this.left
  left.blend(own,narrow,span(t,1.6,2.2)*(1-span(t,3,end)))
  arm.shade(1-(this.strap?span(t,1.8,2.8):Math.max(.35*span(t,1.1+late,1.6+late),span(t,2.15+late,2.45+late))))
  return span(t,0,.75)-(this.strap?span(t,1.75,2.4):span(t,1.6+late,2.2+late))
 }
 private slice(x:number):[Slice,Slice,number]{
  const {slices}=this,at=clamp(x/STEP,0,slices.length-1.001),i=Math.floor(at)
  return [slices[i],slices[i+1],at-i]
 }
 /** Work the clasp and let the band swing for some time, on a wrist that has just turned. */
 swing(seconds:number,roll:number,arriving:boolean){
  const {rig,viewer,time:t,late}=this,{mount,pivot}=viewer,{x,y,z}=rig.watch.position
  const frame=new T.Matrix4().makeRotationX(roll).multiply(mount.matrix).multiply(new T.Matrix4().makeTranslation(x,y,z))
  const moved=frame.clone().invert().multiply(this.frame??frame)
  this.frame=frame
  const room=new T.Quaternion().setFromRotationMatrix(frame).premultiply(pivot.quaternion).invert()
  const [a,b,f]=this.slice(x),far=(this.slices.length-1)*STEP
  const wall=x<far-.5?new Wall(lerp(a.y,b.y,f)-y,lerp(a.z,b.z,f)-z,a.reach.map((r,i)=>lerp(r,b.reach[i],f))):null
  const from=.98+late,none={press:0,catch:0,lift:0,hold:0,tail:0,peel:0,pin:0,draw:0,brace:0}
  rig.update(this.strap?{
   ...none,tail:span(t,.88,1.3),peel:span(t,1.25,1.5),pin:span(t,1.48,1.64),draw:span(t,1.6,1.95),closed:1-span(t,1.95,2.35),brace:arriving?span(t,2.3,2.7):0
  }:{
   ...none,
   press:span(t,.86,.96)*(1-span(t,from+.2,from+.35)),
   catch:span(t,.88,1.2),
   lift:span(t,from,from+.6),
   // Fingers take a loose band gently, and let it go as they leave.
   hold:span(t,from-.02,from+.04)*(1-span(t,from+.6,from+.95))**3,
   closed:1-span(t,from,from+.25)
  },{seconds,moved,wall,fall:GRAVITY.clone().applyQuaternion(room)})
 }
 /** Put the right hand where it belongs. Runs once the wrist has its final place. */
 reach(t:number){
  const {hand,rig,viewer}=this,{mount,pivot}=viewer
  const inWorld=(pose:HandPose,space:T.Matrix4):HandPose=>({
   position:pose.position.clone().applyMatrix4(space),
   quaternion:pose.quaternion.clone().premultiply(new T.Quaternion().setFromRotationMatrix(space)),
   bends:pose.bends
  })
  // The hand heads for where the wrist is going to be, not for where it is while it turns.
  const turnedTo=(roll:number)=>pivot.matrixWorld.clone().multiply(new T.Matrix4().makeRotationX(roll)).multiply(mount.matrix)
  const away=inWorld(this.away,pivot.matrixWorld)
  const {late}=this,pull=rig.pulled(span(t,.95+late,1.25+late))
  const clasp=inWorld({...this.clasp,position:this.clasp.position.clone().add(pull)},turnedTo(TURNED))
  const hold=inWorld(this.hold,turnedTo(levelled(viewer)).multiply(rig.watch.matrix))
  const come=span(t,.12,.85),change=this.strap?span(t,2.02,2.6):span(t,1.68+late,2.28+late)
  const pose=mixPose(mixPose(away,clasp,come),hold,change)
  // Swing clear of the wrist between the clasp and the case.
  const arc=Math.sin(Math.PI*change)
  pose.position.add(V(40,-45,60).multiplyScalar(arc))
  // Fingers stay open until they arrive.
  const open=Math.max(Math.sin(Math.PI*come)*.8,arc*.8)
  pose.bends=mixBends(pose.bends,RELAXED,open)
  hand.apply(pose,ELBOW.clone().transformDirection(pivot.matrixWorld))
 }
 dispose(){
  this.rig.watch.position.set(0,0,0)
  this.rig.dispose()
 }
}

/** Outline of the hand along the arm, measured from the watch's seat. */
function measure(arm:Arm,seat:T.Object3D):Slice[]{
 const p=new T.Vector3(),rings:T.Vector2[][]=[]
 // A skinned mesh only refreshes its binding in a full update from the root.
 let root:T.Object3D=seat
 while(root.parent)root=root.parent
 root.updateMatrixWorld(true)
 const inverse=seat.matrixWorld.clone().invert(),skin=arm.getObjectByProperty('isSkinnedMesh',true) as T.SkinnedMesh
 const {position}=skin.geometry.attributes
 for(let i=0;i<position.count;i++){
  p.fromBufferAttribute(position,i)
  if(p.x<-20)continue
  skin.applyBoneTransform(i,p)
  p.applyMatrix4(skin.matrixWorld).applyMatrix4(inverse)
  const k=Math.round(p.x/STEP)
  // A band is as wide as five slices.
  for(let j=Math.max(0,k-2);j<=k+2;j++)(rings[j]??=[]).push(new T.Vector2(p.y,p.z))
 }
 const slices=rings.map((ring):Slice=>{
  const box=new T.Box2().setFromPoints(ring),{x:y,y:z}=box.getCenter(new T.Vector2())
  // A band lies on the outline as a string would, so only the outermost points count.
  const angle=(i:number)=>i/RAYS*2*Math.PI
  const far=Array.from({length:RAYS},(_,i)=>{
   const c=Math.cos(angle(i)),s=Math.sin(angle(i))
   return ring.reduce((most,q)=>Math.max(most,(q.x-y)*c+(q.y-z)*s),0)
  })
  const reach=far.map((_,i)=>{
   let least=Infinity
   for(let k=-RAYS/4+1;k<RAYS/4;k++)least=Math.min(least,far[(i+k+RAYS)%RAYS]/Math.cos(angle(k)))
   return least
  })
  return {y,z,top:box.max.y+1.2,reach}
 })
 slices[0]={...slices[0],top:0}
 // The hand tapers off at the fingertips, and beyond them the loop is free.
 const tip=slices[slices.length-1]
 for(const size of [.8,.55,.3,.05])slices.push({...tip,reach:tip.reach.map(r=>r*size)})
 return slices
}

interface Hands {right:Arm;posable:PosableHand;key:string}
let hands:Hands|null=null
let running:Swap|null=null

class Swap implements Drive {
 readonly done:Promise<void>
 load:Load
 look:Look
 private viewer:Viewer
 private wearing:Wearing|null=null
 private from:{roll:number;tilt:number;zoom:number}
 private time=0
 private last=0
 private direction=1
 private hurry=1
 private loading=false
 private finish!:()=>void
 private pinionFrom:number
 private stopped=false
 private slices:Slice[]=[]
 private left:Tuck|null=null
 private wasPlaying:boolean

 constructor(viewer:Viewer,load:Load,look:Look){
  this.viewer=viewer
  this.load=load
  this.look=look
  this.done=new Promise(resolve=>{this.finish=resolve})
  this.wasPlaying=viewer.playing
  if(viewer.playing)viewer.play(false)
  this.from={roll:viewer.roll,tilt:viewer.tilt,zoom:viewer.zoom}
  this.pinionFrom=viewer.pinion
 }
 async start(){
  const key=JSON.stringify(this.look)
  if(hands?.key!==key){
   const right=buildArm({...this.look,pose:0,side:'right'})
   right.shade(0)
   hands?.right.removeFromParent()
   hands={right,posable:new PosableHand(right),key}
  }
  if(this.stopped)return
  const {viewer}=this,{right,posable}=hands!
  viewer.scene.add(right)
  right.visible=true
  const arm=viewer.armModel!,left=tuck(arm)
  this.left=left
  left.hand.blend(left.own,left.narrow,1)
  this.slices=measure(arm,viewer.mount)
  left.hand.blend(left.own,left.narrow,0)
  this.wearing=new Wearing(viewer,viewer.watchModel!,posable,left,this.slices)
  // Skinned links and the second hand need shaders of their own. Have them ready before anything moves.
  await viewer.renderer.compileAsync(viewer.scene,viewer.camera)
  if(this.stopped)return
  this.last=performance.now()
  viewer.drive=this
  viewer.queue()
 }
 /** Aim for another watch, without finishing the one that was on its way. */
 redirect(load:Load,look:Look){
  this.load=load
  this.look=look
  this.hurry=1.7
  if(this.direction<0)this.direction=1
 }
 pose(now:number){
  // A slow frame should not make the hands jump.
  const seconds=Math.min((now-this.last)/1000,.05)*this.hurry
  this.advance(seconds)
  this.last=now
  return this.view(seconds)
 }
 private advance(seconds:number){
  const {wearing}=this
  if(!wearing||this.loading)return
  this.time=clamp(this.time+seconds*this.direction,0,wearing.length)
  if(this.direction>0&&this.time>=wearing.length)void this.change()
  if(this.direction<0&&this.time<=0)this.end()
 }
 private view(seconds:number){
  const {from,wearing,viewer,time}=this
  if(!wearing)return {...from,pinion:viewer.pinion}
  const turn=wearing.pose(time),away=span(time,0,.7)
  const rest=lerp(from.roll,levelled(viewer),away)
  const roll=lerp(rest,TURNED,turn)
  wearing.swing(seconds,roll,this.direction<0)
  return {
   roll,
   tilt:lerp(from.tilt,viewer.preset.tilt,away),
   zoom:lerp(from.zoom,ZOOM,away),
   // The frame settles on the height of the next dial while the hand is away.
   pinion:lerp(viewer.pinion,this.direction<0||this.loading?this.pinionFrom:viewer.pinion,span(time,wearing.length*.55,wearing.length))
  }
 }
 settle(){this.wearing?.reach(this.time)}
 private async change(){
  const {viewer}=this
  this.loading=true
  let load:Load,next:Loaded
  do next=await (load=this.load)()
  while(load!==this.load&&!this.stopped)
  if(this.stopped)return
  this.wearing!.dispose()
  this.pinionFrom=viewer.pinion
  viewer.show(next)
  // Compile the finished watch as well as the bending one, so nothing stalls when the clasp closes.
  await viewer.renderer.compileAsync(next.watch,viewer.camera,viewer.scene)
  if(this.stopped)return
  this.wearing=new Wearing(viewer,next.watch,hands!.posable,this.left!,this.slices)
  this.time=this.wearing.length
  this.wearing.pose(this.time)
  // The band hangs still by the time it comes into view.
  for(let i=0;i<40;i++)this.wearing.swing(.025,levelled(viewer),true)
  await viewer.renderer.compileAsync(next.watch,viewer.camera,viewer.scene)
  if(this.stopped)return
  this.last=performance.now()
  this.loading=false
  this.direction=load===this.load?-1:1
 }
 private end(){
  this.stop()
  this.finish()
 }
 private stop(){
  const {viewer}=this
  this.stopped=true
  this.wearing?.dispose()
  this.wearing=null
  viewer.drive=null
  if(this.left){
   this.left.hand.blend(this.left.own,this.left.narrow,0)
   this.left.arm.shade(1)
  }
  if(hands)hands.right.visible=false
  if(running===this)running=null
  if(this.wasPlaying)viewer.play(true)
  viewer.queue()
 }
 /** Go straight to the end. */
 async skip(){
  const {load}=this,fresh=this.direction<0
  this.stop()
  if(!fresh)this.viewer.show(await load())
  this.finish()
 }
}

export const swapping=()=>!!running
export async function skipSwap(){await running?.skip()}
/** Take the watch off and put the next one on. Resolves when it is worn. */
export async function swapWatch(viewer:Viewer,load:Load,look:Look){
 if(running){
  running.redirect(load,look)
  return running.done
 }
 const swap=running=new Swap(viewer,load,look)
 try{
  await swap.start()
 }catch(error){
  // Without a hand to show, the watch still has to change.
  console.error(error)
  await swap.skip()
 }
 return swap.done
}
