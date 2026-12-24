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
const span=(t:number,from:number,to:number)=>smootherstep(t,from,to)

/** Extra seconds for a safety catch or buttons. */
const CATCH=.5
/** Seconds to draw the tail of a deployant strap out of its keepers, and to move on to the buckle. */
const UNTUCK=.95,REGRIP=.45
/** Extra seconds to peel off a strap that sticks to itself. */
const RIP=.9
/** The wearer looks down at the wrist at an angle. In mm/s². */
const GRAVITY=V(0,-.7,-.71).multiplyScalar(9810)
/** Palm up, stopping a little short so the clasp leans toward the wearer. */
const TURNED=PALM_UP+.3
/** From the right hand toward its elbow: down and to the right of the wearer's view. */
const ELBOW=V(.62,-.78,.05)
/** Watch up, tipped a little so both sides of the case are in reach. */
const levelled=(viewer:Viewer)=>viewer.preset.roll-.12

const RELAXED:Bends={thumb:[.25,.1,.15,.15],index:[0,.3,.4,.2],middle:[0,.38,.5,.25],ring:[0,.45,.55,.3],pinky:[.05,.5,.55,.3]}
const CURLED:Bends={thumb:[.3,.1,.2,.2],index:[0,.6,.6,.35],middle:[0,.68,.65,.4],ring:[0,.85,.85,.45],pinky:[0,.95,.9,.45]}
/** Index finger hooked, with the thumb across from it. */
const HOOK:Bends={thumb:[.45,.2,.25,.3],index:[0,.55,.85,.5],middle:[0,.85,1.05,.6],ring:[0,1,1.1,.65],pinky:[0,1.1,1.1,.65]}
const PINCH:Bends={thumb:[.2,.2,.2,.25],index:[.05,.5,.8,.5],middle:[0,.8,1,.6],ring:[0,.95,1.05,.6],pinky:[0,1.05,1.05,.6]}
/** A hand made narrow: straight fingers held together and the thumb laid across the palm. */
const NARROW:Bends={thumb:[.25,.56,.41,.9],index:[.52,.42,.03,.02],middle:[.24,.35,.17,.1],ring:[.06,.03,.04,.02],pinky:[-.4,.03,.03,.02]}

/**
 * The palm folds a little too, the more so toward the little finger. For each knuckle,
 * the angle toward the middle one and the angle into the palm.
 */
const FOLD:Partial<Record<FingerName,[number,number]>>={index:[.08,.08],ring:[.06,.12],pinky:[.12,.16]}

/** The catch and the lip are thin, and close to the skin, so it takes the very end of a finger. */
const TIP={catch:.7,lip:.9,back:0}
/** Radius of a loop that is held open, in mm. */
const OPEN=20
/** Height of its middle under the dial. */
const HANG=-28
/** How fast a hand pushes the band aside, in mm/s. */
const ASIDE=400
/** How far the skin and the sleeve reach around a joint of the hand and of the forearm, in mm. */
const FLESH=14,SLEEVE=50
/** How fast the hand that wears the watch may fold or open, per second. */
const FOLDING=2.5
/** Fingers yield before the hand does. */
const FREE={move:.5,turn:1,bend:1}

const seat=(hand:PosableHand,forward:T.Vector3,back:T.Vector3,palm:T.Vector3)=>{
 const quaternion=hand.facing(forward,back)
 return {quaternion,position:hand.around(palm,quaternion)}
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
 private eased:Bends=NARROW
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
 /**
  * Make the hand narrow by some amount while a watch passes at `x`. The thumb stays
  * folded until the band is over the knuckles. The fingers dip one after the other as
  * it slides along them, and all of them press together in a `snug` band.
  */
 pose(wanted:number,x:number,snug:number,seconds:number){
  const {hand,own}=this,most=FOLDING*seconds,narrow=this.narrow=clamp(wanted,this.narrow-most,this.narrow+most)
  if(narrow>0){
   const want={} as Bends,past=span(x,115,150)
   FINGERS.forEach((f,i)=>{
    const [swing,base,middle,end]=NARROW[f],dip=f==='thumb'?-.2*past+.08*snug:.17*sin(clamp((x-75-i*8)/75,0,1)*pi)
    want[f]=[swing,base+dip,middle+dip*.7,end+dip*.4]
   })
   this.eased=mixBends(this.eased,want,1-exp(-seconds*9))
   hand.bend(this.eased)
   hand.blend(own,hand.joints(),narrow)
  }else hand.blend(own,own,0)
  this.fold(narrow)
  this.refresh()
 }
 /** Work with the hand at rest, and put it back the way it was. */
 aside(work:()=>void){
  const {eased,narrow}=this,bones=[...this.arm.joints.values()],kept=bones.map(b=>b.quaternion.clone())
  this.rest()
  this.refresh()
  work()
  bones.forEach((b,i)=>b.quaternion.copy(kept[i]))
  this.eased=eased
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
 private away:HandPose
 private feet:T.Vector3[]
 private ride=new Ride()
 private frame:T.Matrix4|null=null
 private wall:Wall|null=null
 /** How snugly the band goes around the hand: 0 is loose, 1 leaves no room. */
 private snug=0
 /** How fast the clock may run. Hands slow down when the watch gets stuck. */
 pace=1
 /** Where the fingers let go of a strap that they pulled across the wrist. */
 private parted:T.Matrix4|null=null
 private late:{position:T.Vector3;quaternion:T.Quaternion;bends:Bends}|null=null

 constructor(viewer:Viewer,watch:T.Object3D,hand:PosableHand,other:OtherHand){
  this.viewer=viewer
  this.hand=hand
  this.other=other
  const rig=this.rig=new BandRig(watch)
  this.strap=rig.opens
  const rip=this.rip=rig.kind==='velcro'?RIP:0,late=rip*1.7
  this.threaded=rig.kind==='deployant'
  const freed=1.1+UNTUCK,from=this.from=this.strap?1.2:this.threaded?freed+REGRIP+(rig.buttons?.2:.05):1.25+(rig.latched||rig.buttons?CATCH:0)
  this.score=this.strap?{turn:[0,.9],come:[.2,1.15],over:[9,9.1],back:[2.45+rip,3.3+late],take:[2.8+late,3.6+late],slide:[3.65+late,4.5+late],out:[4+late,4.9+late],end:5+late}
   :{turn:[0,.9],come:[.2,1.05],over:this.threaded?[freed,freed+REGRIP]:from>1.3?[1.35,from]:[-1,0],back:[from+.95,from+1.8],take:[from+.95,from+1.85],slide:[from+1.9,from+4.5],out:[from+4.1,from+4.85],end:from+4.9}
  this.length=this.score.end
  const {start}=rig,still={seconds:0,moved:new T.Matrix4(),wall:null,fall:V(0,0,0)}
  const around=new Group([other.skin,...rig.plates]),clear=(contacts:Contact[],pose:HandPose)=>({contacts,pose:hand.settle(pose,around,FREE,contacts,25)})
  const grip=(contacts:Contact[],bends:Bends,forward=V(-.8,-.5,.33),back=V(-.35,.1,-.93),palm=V(62,28,-52))=>{
   palm.add(contacts.reduce((sum,c)=>sum.addScaledVector(c.point,1/contacts.length),V(0,0,0)))
   return clear(contacts,hand.reach(contacts,{...seat(hand,forward,back,palm),bends},{loose:.5}))
  }
  const side=(on:Grip,sign:number):Contact=>({finger:sign<0?'thumb':'index',point:on.point.clone().add(V(sign*on.width/2,0,on===rig.tailGrip?-4:-2)),normal:V(sign,0,-.5).normalize(),tip:.6})
  // From the wearer's side, with a finger on each edge of the band.
  const pinch=(on=rig.grip)=>grip([side(on,-1),side(on,1)],PINCH,V(-.65,-.75,.1),V(-.1,-.15,-.98),V(50,55,-38))
  // The cover only shows its lip once the catch is up.
  rig.update(this.clasp(from,false),still)
  this.second=this.strap||this.threaded?pinch():grip([this.touch('index','lip'),this.touch('thumb','back')],HOOK)
  rig.update(this.clasp(0,false),still)
  // The hand hardly moves between the catch and the cover. The thumb does the first, the index finger the second.
  const press=[this.touch('thumb','catch')]
  this.first=this.strap?this.second:this.threaded?pinch(rig.tailGrip!):rig.buttons?pinch():clear(press,hand.reach(press,{...this.second.pose,bends:{...this.second.pose.bends,index:[.1,-.05,.75,.4]}},{loose:.08}))
  const y=start.y+2.5,z=start.z+1.2,contacts:Contact[]=[
   {finger:'thumb',point:V(-1,-y,z),normal:V(0,-1,.1).normalize()},
   {finger:'index',point:V(-3,y,z),normal:V(0,1,.1).normalize()},
   {finger:'middle',point:V(14,y,z),normal:V(0,1,.1).normalize()}
  ]
  this.hold=clear(contacts,hand.reach(contacts,{...seat(hand,V(-.6,.7,-.1),V(-.2,-.4,.9),V(60,-55,45)),bends:CURLED},{loose:.15}))
  this.away={...seat(hand,V(-.7,.65,-.2),V(-.1,-.1,1),V(300,-270,70)),bends:RELAXED}
  const {outline:edge,low}=rig.case[0],stride=max(1,Math.round(edge.length/14))
  this.feet=[
   ...edge.filter((_,i)=>i%stride===0).map(p=>V(p.x,p.y,low)),
   ...rig.roots.flatMap(({outline,low,matrix})=>outline.flatMap((p,i)=>[p,p.clone().lerp(outline[(i+1)%outline.length],.5)]).map(p=>V(p.x,p.y,low).applyMatrix4(matrix)))
  ]
 }
 private touch(finger:'thumb'|'index',spot:keyof typeof TIP):Contact{return {finger,...this.rig.spot(spot),tip:TIP[spot]}}
 /** How far along the arm the watch is, for a moment. It comes in three pulls rather than one. */
 private along(t:number){
  const {slide:[a,b]}=this.score,u=clamp((t-a)/(b-a),0,1)
  return (this.other.reach+30)*(span(u,0,1)-.028*sin(u*6*pi))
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
  const x=this.along(t),on=span(x,0,30),{top,side}=other.at(x),slope=atan2(other.at(x+20).middle-other.at(x-20).middle,40)*on
  // Over the widest part of the hand it takes some wriggling, and more to get it on.
  const wide=sin(clamp(x/150,0,1)*pi),effort=wide*(arriving?1.5:1),beat=x/150*2*pi
  return {
   position:V(x+150*out,side*on-210*out+effort*3*sin(beat*1.6),(top+2+9*wide)*on+25*out),
   quaternion:new T.Quaternion().setFromEuler(new T.Euler(effort*.13*sin(beat*1.9),-slope-effort*.05,effort*.12*sin(beat*1.6+.8),'ZYX'))
  }
 }
 /** Turn of the wrist at a moment, from the roll it `rests` at. It sways a little while the watch is worked over the hand. */
 roll(t:number,rests:number,arriving:boolean){
  const {turn,back,slide}=this.score,u=clamp((t-slide[0])/(slide[1]-slide[0]),0,1)
  const sway=this.strap?0:(arriving?.05:.035)*sin(u*4*pi)*sin(u*pi)
  return lerp(lerp(rests,levelled(this.viewer),span(t,0,.7)),TURNED,span(t,...turn)-span(t,...back))+sway
 }
 private clasp(t:number,arriving:boolean):Clasp{
  const {from,rig,rip}=this,none={press:0,catch:0,lift:0,hold:0,wing:0,tail:0,peel:0,pin:0,draw:0,brace:0}
  if(this.strap)return {
   ...none,tail:span(t,from,from+.6+rip*.6),peel:span(t,from+.55+rip*.4,from+.9+rip*.6),pin:span(t,from+.85+rip*.5,from+1.1+rip*.7),draw:span(t,from+1.05+rip*.55,from+1.5+rip*.8),
   closed:1-span(t,from+1.5+rip*.8,from+2.1+rip*1.8),brace:arriving?span(t,3.2+rip*1.7,3.7+rip*1.7):0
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
   closed:1-span(t,from,from+.32)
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
  // It is on its way when it comes into view. From a standstill the strap would swing against the hand.
  for(let k=RUN;k>=0;k--)this.act(min(length,t+k*STRIDE),STRIDE,true)
  // A narrow picture ends short of the fingertips. The band has to go over them all the same, or it gets caught beside them.
  while(this.carrying(t-STRIDE)&&stillHidden(t,t-STRIDE)){
   t-=STRIDE*this.pace
   this.act(t,STRIDE,true)
  }
  return t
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
  const {rig,viewer,other,ride,score,strap}=this,{mount,pivot}=viewer,{watch}=rig
  const clasp={...this.clasp(t,arriving),...opening&&{lift:1,hold:1}},carried=span(t,score.slide[0]-.35,score.slide[0])
  other.pose(strap?0:span(t,score.back[0],score.back[1])*(1-span(t,score.out[0]+.3,score.end)),strap?0:watch.position.x,this.snug,seconds)
  other.arm.shade(1-(strap?span(t,2.5,3.6):max(.35*span(t,this.from,this.from+.6),span(t,score.slide[0],score.slide[0]+.4))))
  const space=new T.Quaternion().setFromRotationMatrix(mount.matrixWorld).invert(),fall=GRAVITY.clone().applyQuaternion(space)
  // The watch rests on the wrist until the fingers have it.
  let around:Wall|null=null,ring:Ring|undefined
  if(carried>0){
   const aim=this.aim(t,arriving)
   if(!this.frame)ride.place(aim)
   // Fingers hold a loop open for the fingertips to go in, and let go of it bit by bit. On the way off it just falls from the hand.
   const spread=strap||!arriving?0:smoothstep(ride.position.x,other.reach-70,other.reach-5),[y,z]=rig.tug
   ride.move(seconds,aim,fall,other.skin,this.feet,[y*(1-spread),z*(1-spread)],this.snug)
   if(!strap&&clasp.closed<=0)({wall:around,snug:this.snug}=ride.thread(other.skin,rig.girth,seconds))
   if(spread>0)ring={y:lerp(around?.y??0,0,spread),z:lerp(around?.z??HANG,HANG,spread),radius:OPEN*spread,ahead:spread}
   this.pace=clamp(1.4-aim.position.distanceTo(ride.position)/14,.15,1)
  }else{
   this.pace=1
   ride.place({position:V(0,0,0),quaternion:new T.Quaternion()})
  }
  watch.position.copy(ride.position).multiplyScalar(carried)
  watch.quaternion.identity().slerp(ride.quaternion,carried)
  watch.updateMatrix()
  const frame=mount.matrixWorld.clone().multiply(watch.matrix),moved=frame.clone().invert().multiply(this.frame??frame)
  this.frame=frame
  const wall=this.wall=clasp.closed<1?outline(other.skin,watch.matrix,ring,this.wall,ASIDE*seconds):null
  rig.update(clasp,{seconds,moved,wall,fall:fall.clone().applyQuaternion(watch.quaternion.clone().invert())})
  this.reach(t,seconds,pivot,mount,arriving)
 }
 /** Put the right hand where it belongs, clear of everything it does not hold. */
 private reach(t:number,seconds:number,pivot:T.Object3D,mount:T.Object3D,arriving:boolean){
  const {hand,rig,viewer,score,other}=this,{watch}=rig
  const into=(pose:HandPose,space:T.Matrix4):HandPose=>({
   position:pose.position.clone().applyMatrix4(space),
   quaternion:pose.quaternion.clone().premultiply(new T.Quaternion().setFromRotationMatrix(space)),
   bends:pose.bends
  })
  // The hand heads for where the wrist is going to be, not for where it is while it turns.
  const toMount=mount.matrixWorld.clone().invert(),turnedTo=(roll:number)=>toMount.clone().multiply(pivot.matrixWorld).multiply(new T.Matrix4().makeRotationX(roll)).multiply(mount.matrix)
  const come=span(t,...score.come),over=span(t,...score.over),take=span(t,...score.take)
  const away=into(this.away,toMount.clone().multiply(pivot.matrixWorld)),open=turnedTo(TURNED),level=turnedTo(levelled(viewer)).multiply(watch.matrix)
  // A strap that sticks to itself ends up on the far side, and falls back under the wrist from there. The hand lets it go and moves aside, or the turning wrist would catch it.
  const loosened=this.from+1.5+this.rip*.8,parts=rig.kind==='velcro'&&!arriving&&t>loosened
  if(!parts)this.parted=this.strap||this.threaded?rig.tail:null
  const tail=this.parted,buckle=this.threaded?rig.buckle:null,moved=(by:T.Matrix4,{point}:Grip)=>point.clone().applyMatrix4(by).sub(point),follow=(which:'catch'|'lip',from:Contact)=>rig.spot(which).point.sub(from.point)
  const first=into({...this.first.pose,position:this.first.pose.position.clone().add(tail?moved(tail,rig.tailGrip!):rig.latched?follow('catch',this.first.contacts[0]).clampLength(0,6):V(0,0,0))},open)
  const second=this.strap?first:into({...this.second.pose,position:this.second.pose.position.clone().add(buckle?moved(buckle,rig.grip):follow('lip',this.second.contacts[0]))},open)
  let pose=mixPose(mixPose(away,mixPose(first,second,over),come),into(this.hold.pose,level),take)
  const fromPivot=new T.Matrix4().extractRotation(toMount.clone().multiply(pivot.matrixWorld))
  if(parts)pose.position.add(V(75,-75,55).multiplyScalar(span(t,loosened,loosened+.55)*(1-take)).applyMatrix4(fromPivot))
  // On the way back it brings the strap across in a bow over the wrist, not along the skin.
  if(rig.kind==='velcro'&&arriving)pose.position.add(V(15,0,50).multiplyScalar(sin(pi*clamp((t-loosened)/.95,0,1))).applyMatrix4(fromPivot))
  // Swing clear of the wrist between the clasp and the case, and lift a little from the catch to the cover.
  const arc=sin(pi*take),up=V(0,0,-1).transformDirection(open)
  pose.position.add(V(45,-50,70).multiplyScalar(arc).applyMatrix4(fromPivot)).addScaledVector(up,(rig.buttons?18:8)*sin(pi*over)*(1-take))
  // Fingers stay open until they arrive.
  pose.bends=mixBends(pose.bends,RELAXED,max(sin(pi*come)*.8,arc*.8))
  // Start from where the last frame ended up, and let go of old detours slowly.
  const {late}=this
  let start=pose
  if(late){
   const keep=exp(-seconds*7)
   start={
    position:pose.position.clone().addScaledVector(late.position,keep),
    quaternion:new T.Quaternion().slerp(late.quaternion,keep).multiply(pose.quaternion),
    bends:Object.fromEntries(FINGERS.map(f=>[f,pose.bends[f].map((v,i)=>v+late.bends[f][i]*keep) as Bend])) as Bends
   }
  }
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
  const {from}=this,leaving=1-span(t,score.take[0]-.1,score.take[0]+.05)
  const carried=(list:Contact[],by:T.Matrix4)=>list.map(c=>({...c,point:c.point.clone().applyMatrix4(by),normal:c.normal.clone().transformDirection(by)}))
  if(tail){
   const [free]=buckle?score.over:score.back
   press(carried(this.first.contacts,tail),span(t,score.come[1]-.1,score.come[1])*(1-span(t,free-.1,free+.1)))
   if(buckle)press(carried(this.second.contacts,buckle),span(t,score.over[1]-.1,score.over[1])*leaving)
  }
  else{
   const pressing=span(t,score.come[1]-.1,score.come[1])
   if(rig.buttons)press(this.first.contacts,pressing*(1-span(t,score.over[0],score.over[0]+.12)))
   else if(rig.latched)press([this.touch('thumb','catch')],pressing*(1-span(t,score.come[1]+.12,score.come[1]+.24)))
   press([this.touch('index','lip'),this.touch('thumb','back')],span(t,from-.1,from)*leaving)
  }
  press(this.hold.contacts,span(t,score.take[1]-.1,score.take[1]))
  const done=come>.02?hand.settle(start,new Group([other.skin,...rig.plates]),FREE,contacts,4):start
  this.late={
   position:done.position.clone().sub(pose.position),
   quaternion:done.quaternion.clone().multiply(pose.quaternion.clone().invert()),
   bends:Object.fromEntries(FINGERS.map(f=>[f,done.bends[f].map((v,i)=>v-pose.bends[f][i]) as Bend])) as Bends
  }
  hand.apply(into(done,mount.matrixWorld),ELBOW.clone().transformDirection(pivot.matrixWorld))
 }
 dispose(){
  const {watch}=this.rig
  watch.position.set(0,0,0)
  watch.quaternion.identity()
  this.rig.dispose()
 }
}
