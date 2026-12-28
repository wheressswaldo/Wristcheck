import * as T from 'three'
import {FINGERS,PosableHand,mixBends,mixPose} from './grip.ts'
import type {Bend,Bends,Contact,FingerName,HandPose} from './grip.ts'
import type {Arm} from './arm/index.ts'
import type {Viewer} from './viewer.ts'
import {PALM_UP} from './rotation.ts'
import {BandRig} from './watches/rig.ts'
import type {Clasp,Grip} from './watches/rig.ts'
import {Ride,outline} from './ride.ts'
import type {Ring} from './ride.ts'
import type {Wall} from './watches/drape.ts'
import {Group,Skin} from './touch.ts'

// What both hands do between a watch that is worn and one that is out of the
// frame. Times run in the order of taking it off.

const {smootherstep,smoothstep,lerp,clamp}=T.MathUtils
const {sin,atan2,max,min,exp,PI:pi}=Math
const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
const AXIS_X=V(1,0,0)
const span=(t:number,from:number,to:number)=>smootherstep(t,from,to)

/** Extra seconds for a safety catch or buttons. */
const CATCH=.48
/** Seconds to draw the tail of a deployant strap out of its keepers, and to move on to the buckle. */
const UNTUCK=.85,REGRIP=.4
/** Extra seconds to peel off a strap that sticks to itself. */
const RIP=.65
/** The wearer looks down at the wrist at an angle. In mm/s². */
const GRAVITY=V(0,-.7,-.71).multiplyScalar(9810)
/** Palm up, stopping a little short so the clasp leans toward the wearer. */
const TURNED=PALM_UP+.3
/** The right hand comes from the lower right of the wearer's view, across the wrist: toward its elbow, along its palm, and out of its back. */
const ELBOW=V(.6,-.8,.06),ALONG=V(-.3,.93,-.2),BACK=V(.58,.22,.79)
/** Zoom during the change. */
export const ZOOM=.74
/** Angle of the forearm in the picture while the clasp faces the wearer. People raise the hand to look at it. In a tall window it stays lower, or the elbow would come into the picture. */
const RAISED=.8,LOWER=.6
/** How far below the wrist the elbow is when the forearm is raised, in mm. */
const DROP=150
/** Watch up, tipped a little so both sides of the case are in reach. */
const levelled=(viewer:Viewer)=>viewer.preset.roll-.12

/** On its way to something: a wide C between thumb and index finger, the others softly behind. */
const READY:Bends={thumb:[.3,.05,.12,.12],index:[0,.42,.62,.32],middle:[0,.55,.7,.38],ring:[0,.7,.78,.4],pinky:[0,.8,.8,.42]}
/** Thumb and index finger around a case, both well bent. */
const ARCH:Bends={thumb:[.4,.1,.2,.25],index:[0,.55,.8,.5],middle:[0,.85,.95,.55],ring:[0,1,1.05,.6],pinky:[0,1.1,1.05,.6]}
const PINCH:Bends={thumb:[.42,.24,.26,.3],index:[0,.52,.85,.52],middle:[0,1,1.15,.65],ring:[0,.98,1.1,.64],pinky:[0,1.08,1.1,.65]}
/** A hand made narrow: straight fingers held together and the thumb laid across the palm. */
const NARROW:Bends={thumb:[.25,.56,.41,.9],index:[.52,.42,.03,.02],middle:[.24,.35,.17,.1],ring:[.06,.03,.04,.02],pinky:[-.4,.03,.03,.02]}

/**
 * The palm folds a little too, the more so toward the little finger. For each knuckle,
 * the angle toward the middle one and the angle into the palm.
 */
const FOLD:Partial<Record<FingerName,[number,number]>>={index:[.08,.08],ring:[.06,.12],pinky:[.12,.16]}

/** Thumb and index finger on both sides of something flat: the thumb next to the cuff, the finger next to the hand. */
const edges=({width,normal,point}:Grip,shift=V(0,0,0)):Contact[]=>(['thumb','index'] as const).map((finger,i)=>{
 const side=i?1:-1
 return {finger,tip:.55,normal:V(side*.85,0,0).addScaledVector(normal,.52).normalize(),
  point:point.clone().add(shift).addScaledVector(AXIS_X,side*width/2).addScaledVector(normal,.6)}
})
/** The place on a convex outline in some direction, and the way out of it there. */
function rim(outline:T.Vector2[],angle:number){
 const way=new T.Vector2(Math.cos(angle),sin(angle))
 let best={far:0,normal:way}
 outline.forEach((a,i)=>{
  const b=outline[(i+1)%outline.length],along=b.clone().sub(a),turn=way.x*along.y-way.y*along.x
  if(Math.abs(turn)<1e-9)return
  const far=(a.x*along.y-a.y*along.x)/turn,on=(a.x*way.y-a.y*way.x)/turn
  if(far>best.far&&on>=-1e-6&&on<=1+1e-6)best={far,normal:new T.Vector2(along.y,-along.x).multiplyScalar(Math.sign(turn)).normalize()}
 })
 return {point:way.clone().multiplyScalar(best.far),normal:best.normal}
}

/** Radius of a loop that is held open, in mm. */
const OPEN=20
/** Height of its middle under the dial, and the room that a small band needs above it. */
const HANG=-28,ABOVE=8
/** How fast a hand pushes the band aside, in mm/s. */
const ASIDE=400
/** How far the skin and the sleeve reach around a joint of the hand and of the forearm, in mm. */
const FLESH=14,SLEEVE=50
/** How fast the hand that wears the watch may fold or open, per second. */
const FOLDING=2.5
/** Fingers yield before the hand does. */
const FREE={move:.5,turn:1,bend:1}
/** While pinching a strap, let the wrist turn naturally with the tail while keeping spare fingers softly curled. */
const PINCHING={move:.5,turn:.45,bend:1,spare:.35}

const seat=(hand:PosableHand,forward:T.Vector3,back:T.Vector3,palm:T.Vector3)=>{
 const quaternion=hand.facing(forward,back)
 return {quaternion,position:hand.around(palm,quaternion)}
}

/** How far a hand is from its planned pose: a shift, a turn as an axis times its angle, and every bend. */
interface Offset {position:T.Vector3;turn:T.Vector3;bends:number[]}
interface Late extends Offset {speed:Offset|null}
/** How quickly the hand gives in to what it meets, per second, with free fingers and while it holds something. */
const FREELY=13,FIRMLY=24

const turnOf=(q:T.Quaternion)=>{
 if(q.w<0)q.set(-q.x,-q.y,-q.z,-q.w)
 const s=Math.hypot(q.x,q.y,q.z)
 return V(q.x,q.y,q.z).multiplyScalar(s>1e-9?2*atan2(s,q.w)/s:0)
}
/** Move a value toward its goal without overshoot or a jump in speed. Returns where it is and how fast it goes. */
const step=(x:number,v:number,to:number,rate:number,seconds:number)=>{
 const fade=exp(-rate*seconds),off=x-to,push=v+rate*off
 return [to+(off+push*seconds)*fade,(v-rate*push*seconds)*fade]
}
/** A point that is drawn along by another one. */
class Towed {
 private at:T.Vector3|null=null
 private speed=V(0,0,0)
 private goal=V(0,0,0)
 /** Without a goal it stays with the last one. */
 to(next:T.Vector3|null,seconds:number){
  const goal=next?this.goal.copy(next):this.goal
  if(!this.at)return this.at=goal.clone()
  const s=(['x','y','z'] as const).map(k=>step(this.at![k],this.speed[k],goal[k],TOW,seconds))
  this.speed.set(s[0][1],s[1][1],s[2][1])
  return this.at=V(s[0][0],s[1][0],s[2][0])
 }
}
/** How far the hand turns to the side while it peels off a long strap, in radians. */
const ASKEW=.6
/** How closely a hand follows the part it has hold of, per second. The fingers make up the rest. */
const TOW=20
const towed=()=>({catch:new Towed(),lip:new Towed(),tail:new Towed(),buckle:new Towed(),tailTurn:new Towed(),buckleTurn:new Towed()})
/** Move an offset toward its goal. */
function catchUp(from:Late,goal:Offset,rate:number,seconds:number):Late{
 const was=from.speed??{position:V(0,0,0),turn:V(0,0,0),bends:goal.bends.map(()=>0)}
 const vector=(x:T.Vector3,v:T.Vector3,to:T.Vector3)=>{
  const s=[step(x.x,v.x,to.x,rate,seconds),step(x.y,v.y,to.y,rate,seconds),step(x.z,v.z,to.z,rate,seconds)]
  return [V(s[0][0],s[1][0],s[2][0]),V(s[0][1],s[1][1],s[2][1])]
 }
 const [position,moving]=vector(from.position,was.position,goal.position),[turn,turning]=vector(from.turn,was.turn,goal.turn)
 const bends=from.bends.map((x,i)=>step(x,was.bends[i],goal.bends[i],rate,seconds))
 return {position,turn,bends:bends.map(b=>b[0]),speed:{position:moving,turn:turning,bends:bends.map(b=>b[1])}}
}

function corrected(pose:HandPose,{position,turn,bends}:Offset,facing:T.Quaternion):HandPose{
 const back=facing.clone().invert(),axis=turn.clone().applyQuaternion(back),angle=axis.length()
 return {
  position:position.clone().applyQuaternion(back).add(pose.position),
  quaternion:angle>1e-9?new T.Quaternion().setFromAxisAngle(axis.divideScalar(angle),angle).multiply(pose.quaternion):pose.quaternion.clone(),
  bends:Object.fromEntries(FINGERS.map((f,k)=>[f,pose.bends[f].map((v,i)=>v+bends[4*k+i]) as Bend])) as Bends
 }
}

/** The narrow hand at one place along the arm: heights, and how far its middle is off to a side. */
interface Slice {top:number;middle:number;side:number}
interface Edges {top:number;under:number;left:number;right:number}
const STEP=4
/** Steps in time to look for the moment a watch comes into the picture, in seconds. */
const STRIDE=.025
/** How many of them it is under way before that. */
const RUN=20
/** The last bones of the fingers point away from the rest, over this length. */
const BENT=32

/** The hand that wears the watch: at rest, or narrow to let a bracelet pass. */
export class OtherHand {
 readonly arm:Arm
 readonly skin:Skin
 /** Height of the narrow hand along the arm. */
 readonly track:Slice[]
 private hand:PosableHand
 private space:T.Object3D
 private own:T.Quaternion[]
 private squeeze=0
 private narrow=0
 private palm:{bone:T.Bone;open:T.Quaternion;folded:T.Quaternion}[]=[]

 constructor(arm:Arm,space:T.Object3D){
  this.arm=arm
  this.space=space
  const bones=[...arm.joints.values()],kept=bones.map(b=>b.quaternion.clone())
  this.hand=new PosableHand(arm)
  this.skin=new Skin(arm,space)
  const joint=(name:string)=>arm.joints.get(name)!,knuckle=(f:FingerName)=>joint(f+'-finger-phalanx-proximal'),place=(f:FingerName)=>knuckle(f).position.clone().applyQuaternion(knuckle(f).parent!.quaternion).add(knuckle(f).parent!.position)
  const back=place('index').sub(place('pinky')).cross(place('middle')).normalize()
  for(const [f,[close,into]] of Object.entries(FOLD) as [FingerName,[number,number]][]){
   const bone=knuckle(f).parent as T.Bone,open=bone.quaternion.clone(),along=place(f).sub(bone.position).normalize(),swing=along.clone().cross(place('middle').sub(place(f))).normalize(),flex=along.clone().cross(back).normalize()
   this.palm.push({bone,open,folded:new T.Quaternion().setFromAxisAngle(flex,-into).multiply(new T.Quaternion().setFromAxisAngle(swing,close)).multiply(open)})
  }
  this.hand.bend(NARROW)
  this.fold(1)
  this.refresh()
  this.track=this.measure()
  bones.forEach((b,i)=>b.quaternion.copy(kept[i]))
  this.own=this.hand.joints()
 }
 private fold(amount:number){for(const {bone,open,folded} of this.palm)bone.quaternion.slerpQuaternions(open,folded,amount)}
 private refresh(){
  let root=this.space
  while(root.parent)root=root.parent
  root.updateMatrixWorld()
  this.skin.refresh()
 }
 private measure(){
  const {points,count}=this.skin,out:Edges[]=[]
  for(let i=0;i<count;i++){
   const x=points[i*3],y=points[i*3+1],z=points[i*3+2]
   if(x<-10)continue
   const k=Math.round(x/STEP)
   for(let j=max(0,k-2);j<=k+2;j++){
    const s=out[j]??={top:-Infinity,under:Infinity,left:-Infinity,right:Infinity}
    s.top=max(s.top,z);s.under=min(s.under,z);s.left=max(s.left,y);s.right=min(s.right,y)
   }
  }
  return out.map((_,i)=>{
   const near=out.slice(max(0,i-2),i+3),mean=(of:(q:Edges)=>number)=>near.reduce((sum,q)=>sum+of(q),0)/near.length
   return {top:mean(q=>q.top),middle:mean(q=>(q.top+q.under)/2),side:mean(q=>(q.left+q.right)/2)}
  })
 }
 get reach(){return (this.track.length-1)*STEP}
 /** Past the last knuckles it goes straight on, since a watch leaves along the fingers. */
 at(x:number):Slice{
  const {track}=this,last=this.reach-BENT
  if(x>last){
   const a=this.at(last),b=this.at(last-BENT),on=(x-last)/BENT
   return {top:lerp(a.top,2*a.top-b.top,on),middle:lerp(a.middle,2*a.middle-b.middle,on),side:a.side}
  }
  const at=max(0,x/STEP),i=Math.floor(at),a=track[i],b=track[i+1]
  return {top:lerp(a.top,b.top,at-i),middle:lerp(a.middle,b.middle,at-i),side:lerp(a.side,b.side,at-i)}
 }
 /** Keep the fingers together until the bracelet clears them. A tight loop presses the thumb in. */
 pose(wanted:number,snug:number,seconds:number){
  const {hand,own}=this,most=FOLDING*seconds,narrow=this.narrow=clamp(wanted,this.narrow-most,this.narrow+most)
  if(narrow>0){
   const [swing,base,middle,end]=NARROW.thumb,dip=this.squeeze=lerp(this.squeeze,.08*snug,1-exp(-seconds*9))
   hand.bend({...NARROW,thumb:[swing,base+dip,middle+dip*.7,end+dip*.4]})
   hand.blend(own,hand.joints(),narrow)
  }else hand.blend(own,own,0)
  this.fold(narrow)
  this.refresh()
 }
 /** Work with the hand at rest, and put it back the way it was. */
 aside(work:()=>void){
  const {squeeze,narrow}=this,bones=[...this.arm.joints.values()],kept=bones.map(b=>b.quaternion.clone())
  this.rest()
  this.refresh()
  work()
  bones.forEach((b,i)=>b.quaternion.copy(kept[i]))
  this.squeeze=squeeze
  this.narrow=narrow
  this.refresh()
 }
 private rest(){
  this.hand.blend(this.own,this.own,0)
  this.fold(0)
  this.narrow=0
 }
 restore(){
  this.rest()
  this.arm.shade(1)
 }
}

/** Times of every move, in seconds from a watch that is worn. */
interface Score {turn:[number,number];come:[number,number];over:[number,number];back:[number,number];take:[number,number];slide:[number,number];out:[number,number];end:number}

/** One watch with everything needed to put it on or take it off. */
export class Wearing {
 readonly rig:BandRig
 readonly length:number
 /** Opens flat, with a tail that comes out of its buckle. Everything else stays a loop that has to pass the hand. */
 private strap:boolean
 /** Extra time that the strap takes to open. */
 private rip:number
 /** A loop too, but its tail has to come out of the keepers before the clasp opens. */
 private threaded:boolean
 private viewer:Viewer
 private hand:PosableHand
 private other:OtherHand
 private score:Score
 /** When the clasp starts to open. */
 private from:number
 private first:{pose:HandPose;contacts:Contact[]}
 private second:{pose:HandPose;contacts:Contact[]}
 private hold:{pose:HandPose;contacts:Contact[]}
 /** Where the lip of the cover was when the fingers were fitted to it. */
 private lip=V(0,0,0)
 private away:HandPose
 private feet:T.Vector3[]
 private radius:number
 private ride=new Ride()
 private tilt=new T.Quaternion()
 private frame:T.Matrix4|null=null
 private wall:Wall|null=null
 /** How snugly the band goes around the hand: 0 is loose, 1 leaves no room. */
 private snug=0
 /** How fast the clock may run. Hands slow down when the watch gets stuck. */
 pace=1
 /** Where the fingers let go of a strap that they pulled across the wrist. */
 private parted:T.Matrix4|null=null
 private partedTurn=0
 private late:Late|null=null
 private towed=towed()

 constructor(viewer:Viewer,watch:T.Object3D,hand:PosableHand,other:OtherHand){
  this.viewer=viewer
  this.hand=hand
  this.other=other
  const rig=this.rig=new BandRig(watch)
  this.strap=rig.opens
  const rip=this.rip=rig.kind==='velcro'?RIP:0,late=rip
  this.threaded=rig.kind==='deployant'
  this.raised=max(viewer.below/ZOOM>DROP?LOWER:RAISED,viewer.angle)
  const freed=1.1+UNTUCK,from=this.from=this.strap?1.2:this.threaded?freed+REGRIP+(rig.buttons?.2:.05):1.25+(rig.latched||rig.buttons?CATCH:0)
  this.score=this.strap?{turn:[0,.9],come:[.2,1.15],over:[9,9.1],back:[2.35+rip,3.15+late],take:[2.65+late,3.45+late],slide:[3.45+late,4.65+late],out:[3.85+late,5.05+late],end:5.1+late}
   :{turn:[0,.9],come:[.2,1.05],over:this.threaded?[freed,freed+REGRIP]:from>1.3?[1.35,from]:[-1,0],back:[from+.9,from+1.75],take:[from+.9,from+1.8],slide:[from+1.85,from+3.9],out:[from+3.55,from+4.25],end:from+4.3}
  // Take the case directly and slide the spring over the hand.
  if(rig.kind==='coil')this.score={turn:[0,.9],back:[0,.9],come:[0,1],over:[-1,0],take:[.15,1.1],slide:[1.5,3.55],out:[3.2,3.9],end:3.95}
  this.length=this.score.end
  const {start}=rig,still={seconds:0,moved:new T.Matrix4(),wall:null,fall:V(0,0,0)}
  const around=new Group([other.skin,...rig.plates]),clear=(contacts:Contact[],pose:HandPose,freedom=FREE)=>({contacts,pose:hand.settle(pose,around,freedom,contacts,25)})
  // Grips are given as the wearer sees them, and worked out in the space of the watch.
  const seen=(roll:number,angle:number)=>{
   const back=new T.Quaternion().setFromEuler(new T.Euler(roll,viewer.preset.tilt,angle,'ZYX')).invert()
   return (v:T.Vector3)=>v.clone().applyQuaternion(back)
  }
  const inside=seen(TURNED,this.raised),upright=seen(levelled(viewer),viewer.angle)
  const grip=(contacts:Contact[],bends:Bends,forward=inside(ALONG),back=inside(BACK),palm=inside(V(62,-42,38)),freedom=FREE,loose=.45)=>{
   palm.add(contacts.reduce((sum,c)=>sum.addScaledVector(c.point,1/contacts.length),V(0,0,0)))
   return clear(contacts,hand.reach(contacts,{...seat(hand,forward,back,palm),bends},{loose,stay:.7}),freedom)
  }
  const pinch=(contacts:Contact[],bends=PINCH,freedom=FREE)=>grip(contacts,bends,undefined,undefined,undefined,freedom,.3)
  const [index,thumb]=[60,-120].map(degrees=>rim(rig.case[0].outline,degrees*pi/180)),z=start.z+1.2
  const contacts:Contact[]=[
   {finger:'thumb',point:V(thumb.point.x,thumb.point.y,z),normal:V(thumb.normal.x,thumb.normal.y,.1).normalize()},
   {finger:'index',point:V(index.point.x,index.point.y,z),normal:V(index.normal.x,index.normal.y,.1).normalize()}
  ]
  // From the side of the crown, so the dial stays in view.
  this.hold=clear(contacts,hand.reach(contacts,{...seat(hand,upright(ALONG),upright(BACK),upright(V(74,-34,36))),bends:ARCH},{loose:.15,stay:.4}))
  if(rig.kind==='coil')this.first=this.second=this.hold
  else{
   // The cover only shows its edges once the catch is up.
   rig.update(this.clasp(from,false),still)
   this.second=this.strap?pinch(edges(rig.tailGrip!),PINCH,PINCHING):pinch(this.threaded||rig.buttons?edges(rig.grip):this.cover)
   if(!this.strap)this.lip=rig.spot('lip').point
   rig.update(this.clasp(0,false),still)
   // The hand hardly moves between the catch and the cover. The thumb does the first, and then takes the cover with the index finger.
   this.first=this.strap?this.second:this.threaded?pinch(edges(rig.tailGrip!),PINCH,PINCHING):rig.latched?pinch(this.latch):this.second
  }
  this.away={...seat(hand,ALONG,BACK,V(330,-230,70)),bends:READY}
  const {outline:edge,low}=rig.case[0],stride=max(1,Math.round(edge.length/14))
  this.radius=max(...edge.map(p=>Math.abs(p.x)))
  this.feet=[
   ...edge.filter((_,i)=>i%stride===0).map(p=>V(p.x,p.y,low)),
   ...rig.roots.flatMap(({outline,low,matrix})=>outline.flatMap((p,i)=>[p,p.clone().lerp(outline[(i+1)%outline.length],.5)]).map(p=>V(p.x,p.y,low).applyMatrix4(matrix)))
  ]
 }
 /** Thumb and index finger on the sides of the cover, or of the last link, close to its lip. */
 private get cover(){
  const {rig}=this,lip=rig.spot('lip'),back=rig.spot('back')
  return edges({width:rig.grip.width,normal:back.normal,point:lip.point.lerp(back.point,.45)})
 }
 /** The thumb under the lip of the catch, with the index finger on the side of the clasp next to it. */
 private get latch():Contact[]{
  const {rig}=this,{point,normal}=rig.spot('catch'),[,index]=edges({...rig.grip,normal:rig.grip.normal,point})
  return [{finger:'thumb',point,normal,tip:.7},index]
 }
 /** Where the right hand wants the watch. */
 private aim(t:number,arriving:boolean){
  const {score:{slide,out:[a,b]},other}=this,out=span(t,a,b)
  if(this.strap){
   const up=span(t,slide[0],slide[1])
   // Bring a long velcro strap in from the far side so it hangs clear of the hand and drapes over the far side of the wrist.
   if(arriving&&this.rig.kind==='velcro')return {
    position:V(300*out,48*up-20*out,48*up+24*out),
    quaternion:new T.Quaternion().setFromEuler(new T.Euler(-.12*sin(up*pi),-.2*up,.1*up))
   }
   return {position:V(300*out,-190*out,62*up+30*out),quaternion:new T.Quaternion().setFromEuler(new T.Euler(-.12*sin(up*pi),-.2*up,.1*up))}
  }
  // Lift at the wrist, pass squarely over the knuckles, then follow the fingers down.
  const x=(other.reach+30)*smoothstep(t,...slide),on=span(x,0,28),{top,side}=other.at(x)
  const slope=atan2(other.at(x+25).middle-other.at(x-25).middle,50)*on
  const palm=span(x,0,55)*(1-span(x,120,185)),bank=palm*(arriving?.065:.05)
  return {
   position:V(x+150*out,side*on-210*out,(top+4+6*palm)*on+25*out),
   quaternion:new T.Quaternion().setFromEuler(new T.Euler(bank,-slope*(1-.55*palm),-bank,'ZYX'))
  }
 }
 /** Turn of the wrist at a moment, from the roll it `rests` at. It sways a little while the watch is worked over the hand. */
 roll(t:number,rests:number,arriving:boolean){
  const {turn,back,slide}=this.score,u=clamp((t-slide[0])/(slide[1]-slide[0]),0,1)
  const sway=this.strap?0:(arriving?.1:.08)*sin(u*2*pi)*sin(u*pi)
  return lerp(lerp(rests,levelled(this.viewer),span(t,0,.7)),TURNED,span(t,...turn)-span(t,...back))+sway+.06*this.give(t)
 }
 /** The wrist gives a little under the hand that works on the clasp, so neither ever stands still. */
 private give(t:number){
  if(this.rig.kind==='coil')return 0
  const {come,back}=this.score,{from}=this
  return span(t,come[1]-.2,from+.5)-span(t,back[0]-.1,back[1])+.7*sin(pi*clamp((t-from+.1)/1.1,0,1))
 }
 /** Angle of the raised forearm in the picture. */
 private raised:number
 /** Turn of the wrist and angle of the forearm in the picture now. */
 private get stance(){
  const {pivot,mount}=this.viewer
  return {roll:mount.parent!.rotation.x,raised:pivot.rotation.z}
 }
 /** How far the forearm is raised at a moment. It goes up with the turn, and comes down a little after it. */
 swing(t:number){
  if(this.rig.kind==='coil')return 0
  const {turn:[a,b],back:[c,d]}=this.score
  return (this.raised-this.viewer.angle)*(span(t,a,b+.1)-span(t,c+.12,d+.12))-.05*this.give(t)
 }
 private clasp(t:number,arriving:boolean):Clasp{
  const {from,rig,rip}=this,none={press:0,catch:0,lift:0,hold:0,wing:0,tail:0,peel:0,pin:0,draw:0,brace:0}
  if(rig.kind==='coil')return {...none,closed:1-span(t,1.1,1.5)}
  if(this.strap)return {
   ...none,
   tail:span(t,from,from+.6+rip*.85),
   peel:span(t,from+.5+rip*.35,from+1+rip*.8),
   pin:span(t,from+.85+rip*.45,from+1.2+rip*.85),
   draw:span(t,from+1.05+rip*.5,from+1.55+rip*.95),
   closed:1-span(t,from+1.55+rip*.95,from+2.2+rip*1.6),
   // Release the open ends during descent so long straps can fall around the wrist.
   brace:arriving?span(t,3.55+rip,4+rip):0
  }
  return {
   ...none,
   // One blade springs up with the buckle. The other one is pulled off the plate after it.
   ...this.threaded&&{tail:span(t,1.1,1.1+UNTUCK*.75),peel:span(t,1.1+UNTUCK*.6,1.1+UNTUCK),wing:span(t,from+.5,from+.8)},
   press:(this.threaded?span(t,from-.2,from-.05):span(t,1.05,1.2))*(1-span(t,from+.1,from+.3)),
   catch:rig.latched?span(t,1.08,1.08+CATCH*.75):0,
   lift:span(t,from,from+.8),
   // Fingers take a loose band gently, and let it go as they leave.
   hold:span(t,from-.02,from+.05)*(1-span(t,from+.82,from+1.2))**3,
   closed:1-span(t,from,from+(this.threaded?.48:.32))
  }
 }
 /** Get the next watch ready out of sight: clasp unfolded, and the band hanging still. Returns the last moment before it comes into the picture. */
 prepare(){
  const {length,viewer:{mount}}=this
  mount.updateWorldMatrix(true,false)
  const space=new T.Quaternion().setFromRotationMatrix(mount.matrixWorld).invert()
  this.rig.hang(GRAVITY.clone().applyQuaternion(space))
  for(let i=0;i<48;i++)this.act(length,.025,true,i<20)
  mount.updateWorldMatrix(true,false)
  const turned=mount.getWorldQuaternion(new T.Quaternion()),place=(t:number)=>this.aim(t,true).position
  const stillHidden=(from:number,to:number)=>this.hidden(place(to).sub(place(from)).applyQuaternion(turned))
  // Carry it to the fingertips without a swing. A strap has nothing to pass on its way.
  const tips=this.strap?this.score.slide[0]:this.score.out[1]
  let t=length
  while(t>tips&&stillHidden(length,t-STRIDE))t-=STRIDE
  this.frame=this.wall=this.late=null
  this.towed=towed()
  // It is on its way when it comes into view. From a standstill the strap would swing against the hand.
  for(let k=RUN;k>=0;k--)this.act(min(length,t+k*STRIDE),STRIDE,true)
  // A narrow picture ends short of the fingertips. The band has to go over them all the same, or it gets caught beside them.
  while(this.carrying(t-STRIDE)&&stillHidden(t,t-STRIDE)){
   t-=STRIDE*this.pace
   this.act(t,STRIDE,true)
  }
  return t
 }
 /** Estimate when the outgoing watch leaves the current viewport, so the swap can pace itself consistently. */
 exitTime(){
  const {length,score,viewer:{mount,camera}}=this
  mount.updateWorldMatrix(true,false)
  const turned=mount.getWorldQuaternion(new T.Quaternion()),origin=new T.Vector3().setFromMatrixPosition(mount.matrixWorld)
  const picture=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const reach=max(this.radius+18,32),ball=new T.Sphere(V(0,0,0),reach)
  let t=score.out[0]
  while(t<length){
   ball.center.copy(this.aim(t,false).position).applyQuaternion(turned).add(origin)
   if(!picture.intersectsSphere(ball))return t
   t+=STRIDE
  }
  return length
 }
 /** The ring that fingers hold a loop open with. In a small band it has to be smaller, or it pushes the loop to one side of itself. */
 private get open(){
  const low=min(this.rig.depth+6,OPEN-HANG),radius=min(OPEN,(low-ABOVE)/2)
  return {z:radius-low,radius}
 }
 /** Whether the hand has the watch at a moment. */
 carrying(t:number){return t>this.score.slide[0]}
 /** Whether the watch and the hand that carries it are out of the picture, also when moved by a `shift` in the room. */
 hidden(shift=V(0,0,0)){
  const {viewer:{camera,mount},rig,hand}=this,ball=new T.Sphere()
  const picture=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const seen=()=>{
   ball.center.add(shift)
   return picture.intersectsSphere(ball)
  }
  for(const {middle,radius} of rig.plates){
   ball.center.copy(middle).applyMatrix4(mount.matrixWorld)
   ball.radius=radius
   if(seen())return false
  }
  hand.arm.updateWorldMatrix(true,true)
  for(const [name,joint] of hand.arm.joints){
   ball.center.setFromMatrixPosition(joint.matrixWorld)
   ball.radius=name.startsWith('forearm')?SLEEVE:FLESH
   if(seen())return false
  }
  return true
 }
 /** Move everything on by some time. The wrist has its place already. */
 act(t:number,seconds:number,arriving:boolean,opening=false){
  const {rig,viewer,other,ride,score,strap}=this,{mount}=viewer,{watch}=rig
  const clasp={...this.clasp(t,arriving),...opening&&{lift:1,hold:1}},carried=span(t,score.slide[0]-.35,score.slide[0])
  other.pose(strap?0:span(t,...score.back)*(1-span(t,score.out[0]-.1,score.end)),this.snug,seconds)
  other.arm.shade(1-(strap?span(t,2.5,3.6):max(.35*span(t,this.from,this.from+.6),span(t,score.slide[0],score.slide[0]+.4))))
  const space=new T.Quaternion().setFromRotationMatrix(mount.matrixWorld).invert(),fall=GRAVITY.clone().applyQuaternion(space)
  // The watch rests on the wrist until the fingers have it.
  let around:Wall|null=null,ring:Ring|undefined
  if(carried>0){
   const aim=this.aim(t,arriving)
   if(!this.frame)ride.place(aim)
   // Fingers hold a loop open for the fingertips to go in, and let go of it bit by bit. On the way off it just falls from the hand.
   const spread=strap||!arriving?0:smoothstep(ride.position.x,other.reach-70,other.reach-5),[y,z]=rig.tug
   ride.move(seconds,aim,fall,other.skin,this.feet,[y*(1-spread),z*(1-spread)],this.snug,strap?0:this.radius)
   if(!strap&&rig.kind!=='coil'&&clasp.closed<=0)({wall:around,snug:this.snug}=ride.thread(other.skin,rig.girth,seconds))
   if(spread>0)ring={y:lerp(around?.y??0,0,spread),z:lerp(around?.z??this.open.z,this.open.z,spread),radius:this.open.radius*spread,ahead:spread}
   this.pace=clamp(1.65-aim.position.distanceTo(ride.position)/14,.22,1)
  }else{
   this.pace=1
   ride.place({position:V(0,0,0),quaternion:new T.Quaternion()})
  }
  // The grip absorbs short knocks from individual knuckles. Keep the solver
  // free to respond immediately, then move the case, band and hand together.
  const cushion=this.frame&&!strap?carried*(1-span(t,score.slide[1]-.35,score.slide[1])):0
  watch.position.lerp(ride.position.clone().multiplyScalar(carried),1-cushion*exp(-seconds*28))
  // A change in tilt also swings the far end of the hand. Ease its rate of turn too.
  const follow=1-cushion*exp(-seconds*22)
  this.tilt.slerp(new T.Quaternion().slerp(ride.quaternion,carried),follow)
  watch.quaternion.slerp(this.tilt,follow)
  watch.updateMatrix()
  const frame=mount.matrixWorld.clone().multiply(watch.matrix),moved=frame.clone().invert().multiply(this.frame??frame)
  this.frame=frame
  const wall=this.wall=clasp.closed<1?outline(other.skin,watch.matrix,ring,this.wall,ASIDE*seconds):null
  rig.update(clasp,{seconds,moved,wall,fall:fall.clone().applyQuaternion(watch.quaternion.clone().invert())})
  this.reach(t,seconds,mount,arriving)
 }
 /** Put the right hand where it belongs, clear of everything it does not hold. */
 private reach(t:number,seconds:number,mount:T.Object3D,arriving:boolean){
  const {hand,rig,viewer,score,other}=this,{watch}=rig
  const into=(pose:HandPose,space:T.Matrix4):HandPose=>({
   position:pose.position.clone().applyMatrix4(space),
   quaternion:pose.quaternion.clone().premultiply(new T.Quaternion().setFromRotationMatrix(space)),
   bends:pose.bends
  })
  // The hand heads for where the wrist is going to be, not for where it is while it turns. Once it holds the clasp it goes along with the wrist.
  const toMount=mount.matrixWorld.clone().invert(),{roll,raised}=this.stance,lift=raised-viewer.angle
  const come=span(t,...score.come),over=span(t,...score.over),take=span(t,...score.take)
  const held=span(t,score.come[1]-.25,score.come[1])*(1-span(t,score.take[0]-.2,score.take[0]+.1))
  const open=toMount.clone().multiply(viewer.seat(lerp(TURNED,roll,held),lerp(this.raised-viewer.angle,lift,held)))
  // The wrist turns the watch into the waiting fingers.
  const caught=span(t,score.take[1]-.25,score.take[1])
  const level=toMount.clone().multiply(viewer.seat(lerp(levelled(viewer),roll,caught),lift*caught)).multiply(watch.matrix)
  const away=into(this.away,toMount)
  // A strap that sticks to itself ends up on the far side, and falls back under the wrist from there. The hand lets it go and moves aside, or the turning wrist would catch it.
  const loosened=this.from+1.55+this.rip*.95,parts=rig.kind==='velcro'&&!arriving&&t>loosened
  if(!parts){
   this.parted=this.strap||this.threaded?rig.tail:null
   this.partedTurn=this.strap||this.threaded?rig.tailTurn:0
  }
  // Once let go, the open band swings by itself.
  const holds=arriving||t<score.take[0]+.05
  const tail=this.parted,buckle=this.threaded?rig.buckle:null,follow=(which:'catch'|'lip',from:T.Vector3)=>this.towed[which].to(holds?rig.spot(which).point.sub(from):null,seconds)
  // The hand turns around what it holds as a strap end peels off or a buckle swings open.
  const followPart=(part:'tail'|'buckle',base:HandPose,by:T.Matrix4,angle:number,pivot0:T.Vector3)=>{
   const turn=new T.Quaternion().setFromAxisAngle(AXIS_X,angle),pNow=this.towed[part].to(pivot0.clone().applyMatrix4(by),seconds).clone()
   return {
    pose:{position:base.position.clone().sub(pivot0).applyQuaternion(turn).add(pNow),quaternion:turn.clone().multiply(base.quaternion),bends:base.bends},
    angle
   }
  }
  const tailAngle=tail?this.towed.tailTurn.to(V(clamp(this.partedTurn*.35,-.45,0),0,0),seconds).x:0
  const buckleAngle=buckle?this.towed.buckleTurn.to(V(clamp(rig.buckleTurn*.3,-.35,.25),0,0),seconds).x:0
  const tailFollowed=tail?followPart('tail',this.first.pose,tail,tailAngle,rig.tailGrip!.point):null
  const buckleFollowed=buckle?followPart('buckle',this.second.pose,buckle,buckleAngle,rig.grip.point):null
  if(tailFollowed&&rig.kind==='velcro'){
   // The free end goes far across the wrist. The forearm swings out to the right, so the strap stays in view.
   const {pose:held}=tailFollowed,at=rig.tailGrip!.point.clone().applyMatrix4(tail!)
   const aside=new T.Quaternion().setFromAxisAngle(V(0,0,1).transformDirection(open.clone().invert().multiply(toMount)),ASKEW*span(t,this.from+.2,this.from+1.1))
   held.position.sub(at).applyQuaternion(aside).add(at)
   held.quaternion.premultiply(aside)
  }
  const first=into(tailFollowed?tailFollowed.pose:{...this.first.pose,position:this.first.pose.position.clone().add(rig.latched?follow('catch',this.first.contacts[0].point).clampLength(0,6):V(0,0,0))},open)
  const second=this.strap||rig.kind==='coil'?first:into(buckleFollowed?buckleFollowed.pose:{...this.second.pose,position:this.second.pose.position.clone().add(follow('lip',this.lip))},open)
  let pose=rig.kind==='coil'?mixPose(away,into(this.hold.pose,level),take):mixPose(mixPose(away,mixPose(first,second,over),come),into(this.hold.pose,level),take)
  const seen=new T.Matrix4().extractRotation(toMount)
  if(parts)pose.position.add(V(50,-45,30).multiplyScalar(span(t,loosened,loosened+.55)*(1-take)).applyMatrix4(seen))
  // On the way back it clears the wrist gently before taking the Velcro end.
  if(rig.kind==='velcro'&&arriving)pose.position.add(V(20,-25,28).multiplyScalar(sin(pi*clamp((t-loosened)/.95,0,1))**2).applyMatrix4(seen))
  // Draw back a little toward the wearer while the wrist turns under it, and lift from the catch to the cover.
  const arc=sin(pi*take),up=V(0,0,-1).transformDirection(open)
  pose.position.add((this.strap?V(42,-34,30):V(24,-18,26)).multiplyScalar(arc).applyMatrix4(seen)).addScaledVector(up,(rig.buttons?18:8)*sin(pi*over)*(1-take))
  // Fingers stay open while approaching, leaving a released strap, or moving over to the case.
  const releaseFree=this.strap?span(t,score.back[0]-.05,score.back[0]+.28)*(1-span(t,score.take[1]-.25,score.take[1])):0
  pose.bends=mixBends(pose.bends,READY,max(sin(pi*come)*.8,arc*.55,releaseFree*.7))
  // Start from where the last frame ended up, and let go of old detours slowly.
  // Corrections are kept as the wearer sees them, so a turn of the wrist does not swing them round.
  const facing=mount.getWorldQuaternion(new T.Quaternion()),{late}=this,start=late?corrected(pose,late,facing):pose
  const contacts:Contact[]=[]
  // Fingertips go to their spots from where they are, so nothing snaps when they take hold.
  const press=(list:Contact[],amount:number)=>{
   if(amount<=0)return
   for(const {finger,point,normal,tip} of list){
    const {point:pad}=hand.pad(finger,start.bends[finger],tip)
    pad.applyQuaternion(start.quaternion).add(start.position)
    contacts.push({finger,point:pad.lerp(point.clone().applyMatrix4(watch.matrix),amount),normal,tip})
   }
  }
  const {from}=this,leaving=1-span(t,score.take[0]-.2,score.take[0]+.12)
  // Keep the pinched point locked to the strap while turning smoothly with the wrist, avoiding keeper-exit kinks.
  const carried=(list:Contact[],by:T.Matrix4,pivot0:T.Vector3,palmAngle:number)=>{
   const turn=new T.Quaternion().setFromAxisAngle(AXIS_X,palmAngle*1.5)
   const pNow=pivot0.clone().applyMatrix4(by)
   return list.map(c=>({...c,point:c.point.clone().sub(pivot0).applyQuaternion(turn).add(pNow),normal:c.normal.clone().applyQuaternion(turn)}))
  }
  if(tail){
   const [free]=buckle?score.over:score.back
   press(carried(this.first.contacts,tail,rig.tailGrip!.point,tailFollowed!.angle),span(t,score.come[1]-.25,score.come[1])*(1-span(t,free-.25,free+.15)))
   if(buckle)press(carried(this.second.contacts,buckle,rig.grip.point,buckleFollowed!.angle),span(t,score.over[1]-.1,score.over[1])*leaving)
  }
  else if(rig.kind!=='coil'){
   const pressing=span(t,score.come[1]-.25,score.come[1])
   if(rig.buttons)press(this.first.contacts,pressing*(1-span(t,score.over[0],score.over[0]+.12)))
   else if(rig.latched)press(this.latch,pressing*(1-span(t,score.come[1]+.12,score.come[1]+.24)))
   press(rig.buttons?edges(rig.grip,rig.spot('lip').point.sub(this.lip)):this.cover,span(t,from-.2,from)*leaving)
  }
  press(this.hold.contacts,span(t,score.take[1]-.25,score.take[1]))
  // Ease into corrections from the fingertip solver without delaying the reach.
  const pinchingTail=tail?(buckle?1-over:1-releaseFree):0
  const freedom=pinchingTail>0?{...FREE,turn:lerp(1,PINCHING.turn,pinchingTail),spare:lerp(1,PINCHING.spare,pinchingTail)}:FREE
  const solved=come>.02?hand.settle(start,new Group([other.skin,...rig.plates]),freedom,contacts,4):start
  // Corrections build up and fade like the movement of a hand with some weight, firmly while it holds something.
  const grasp=max(held,caught),goal={
   position:solved.position.clone().sub(pose.position).applyQuaternion(facing),
   turn:turnOf(solved.quaternion.clone().multiply(pose.quaternion.clone().invert())).applyQuaternion(facing),
   bends:FINGERS.flatMap(f=>solved.bends[f].map((v,i)=>v-pose.bends[f][i]))
  }
  const next=this.late=late?catchUp(late,goal,lerp(FREELY,FIRMLY,grasp),seconds):{...goal,speed:null}
  hand.apply(into(corrected(pose,next,facing),mount.matrixWorld),ELBOW)
 }
 dispose(){
  const {watch}=this.rig
  watch.position.set(0,0,0)
  watch.quaternion.identity()
  this.rig.dispose()
 }
}
