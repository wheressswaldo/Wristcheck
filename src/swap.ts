import * as T from 'three'
import {PosableHand} from './grip.ts'
import type {WatchEntry} from './catalog.ts'
import {buildArm,loadArm} from './arm/index.ts'
import type {Arm,ArmSpec} from './arm/index.ts'
import {discard} from './viewer.ts'
import type {Drive,Viewer} from './viewer.ts'
import {OtherHand,Wearing,ZOOM} from './wearing.ts'

// Changing watches the way people do it. The wrist turns over, the other hand
// opens the clasp, takes the watch by its case and works it off over the
// fingers. The next watch goes on by the same moves in reverse, so a single
// clock that runs forward and back drives the hands. The watch itself follows
// the hands by its weight, so for it time only ever runs forward.

export type Look=Omit<ArmSpec,'pose'|'side'>
export interface Loaded {watch:T.Object3D;entry:WatchEntry}
export type Load=()=>Promise<Loaded>

const {smootherstep,lerp,clamp}=T.MathUtils
/** The hands stay out of the picture for at least this many seconds, as they would to put one watch down and pick up the next. */
const BEAT=.3
/** Target wall-clock seconds for each half (taking off or putting on) at 1× speed, so every watch feels equally paced. */
const HALF_TIME=4.6
/** The longest stretch, in seconds, that the watch and the hands may move in one go. */
const STEP=.025

interface Hands {right:Arm;posable:PosableHand;key:string}
let hands:Hands|null=null
let running:Swap|null=null
let speed=1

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
 private fail!:(error:unknown)=>void
 private pinionFrom:number
 /** When the watch on its way in started, on the clock of its moves, and how far its wrist was off then. */
 private top=1
 private drift=0
 /** Clock span of the current half, elapsed time in it, and smoothly regulated tempo multiplier. */
 private span=4.35
 private elapsed=0
 private rate=1
 /** The view while the next watch loads. */
 private still:ReturnType<Drive['pose']>|null=null
 /** The watch that came off has left the picture. */
 private gone=false
 private stopped=false
 private other:OtherHand|null=null
 /** Time that the last step of the frame being drawn has to catch up on. */
 private passed=0
 private wasPlaying:boolean

 constructor(viewer:Viewer,load:Load,look:Look){
  this.viewer=viewer
  this.load=load
  this.look=look
  this.done=new Promise((resolve,reject)=>{this.finish=resolve;this.fail=reject})
  this.wasPlaying=viewer.playing
  if(viewer.playing)viewer.play(false)
  this.from={roll:viewer.roll,tilt:viewer.tilt,zoom:viewer.zoom}
  this.pinionFrom=viewer.pinion
 }
 async start(){
  const key=JSON.stringify(this.look)
  if(hands?.key!==key){
   await loadArm(this.look)
   if(this.stopped)return
   const right=buildArm({...this.look,pose:0,side:'right'})
   right.shade(0)
   if(hands){
    hands.right.removeFromParent()
    discard(hands.right)
   }
   hands={right,posable:new PosableHand(right),key}
  }
  if(this.stopped)return
  const {viewer}=this,{right,posable}=hands!
  viewer.scene.add(right)
  right.visible=true
  this.other=new OtherHand(viewer.armModel!,viewer.mount)
  this.wearing=new Wearing(viewer,viewer.watchModel!,posable,this.other)
  this.span=this.wearing.exitTime()
  this.elapsed=0
  this.rate=clamp(this.span/HALF_TIME,.85,1.48)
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
  if(this.direction<0){
   this.direction=1
   if(this.wearing){
    this.span=this.wearing.exitTime()
    this.elapsed=HALF_TIME*clamp(this.time/Math.max(this.span,.1),0,1)
   }
  }
 }
 pose(now:number){
  // A slow frame should not make the hands jump.
  const seconds=Math.min((now-this.last)/1000,.05)*Math.max(this.hurry,speed),steps=Math.ceil(seconds/STEP)||1
  this.last=now
  this.passed=seconds/steps
  this.advance(this.passed)
  // At a higher speed everything still takes the small steps it takes at normal speed. Only the last one is drawn.
  for(let i=1;i<steps&&!this.loading&&!this.stopped;i++){
   const {roll,tilt,pinion,swing}=this.view()
   this.viewer.place(roll,tilt,pinion,swing)
   this.viewer.scene.updateMatrixWorld()
   this.settle()
   this.advance(this.passed)
  }
  return this.view()
 }
 private get arriving(){return this.direction<0}
 private advance(seconds:number){
  const {wearing}=this
  if(!wearing||this.loading)return
  this.elapsed+=seconds
  // Pace every watch to HALF_TIME while letting `wearing.pace` still yield during tight knuckle collisions.
  const base=clamp(this.span/HALF_TIME,.85,1.48)
  const left=this.arriving?this.time:Math.max(0,this.span-this.time),budget=HALF_TIME-this.elapsed
  const needed=budget>.25?left/budget:base*1.18
  const want=clamp(needed,base*.9,Math.min(base*1.2,1.52))
  this.rate=lerp(this.rate,want,1-Math.exp(-seconds*4))
  this.time=clamp(this.time+seconds*this.rate*wearing.pace*this.direction,0,wearing.length)
  if(this.direction>0&&(this.gone||this.time>=wearing.length))this.change().catch(error=>this.giveUp(error))
  if(this.arriving&&this.time<=0)this.end()
 }
 private view():ReturnType<Drive['pose']>{
  if(this.loading)return this.still!
  const {from,wearing,viewer,time}=this
  if(!wearing)return {...from,pinion:viewer.pinion}
  const away=smootherstep(time,0,.7),{top}=this
  return {
   swing:wearing.swing(time),
   roll:wearing.roll(time,from.roll,this.arriving)+(this.arriving?this.drift*smootherstep(time,top-.6,top):0),
   tilt:lerp(from.tilt,viewer.preset.tilt,away),
   zoom:lerp(from.zoom,ZOOM,away),
   // The frame settles on the height of the next dial while the hand is away.
   pinion:this.arriving?lerp(viewer.pinion,this.pinionFrom,smootherstep(time,top*.55,top)):viewer.pinion
  }
 }
 settle(){
  const {wearing}=this
  if(!wearing||this.loading)return
  wearing.act(this.time,this.passed,this.arriving)
  // Nobody has to wait for the rest of the way out.
  this.gone=!this.arriving&&wearing.carrying(this.time)&&wearing.hidden()
 }
 private async change(){
  const {viewer}=this,{roll,pinion}=this.still=this.view()
  this.loading=true
  this.gone=false
  this.pinionFrom=pinion
  // However long the wait, and whatever the window does meanwhile, nothing stands around in it.
  hands!.right.visible=viewer.watchModel!.visible=false
  const beat=new Promise(done=>setTimeout(done,BEAT*1000/Math.max(this.hurry,speed)))
  let load:Load,next:Loaded
  do next=await (load=this.load)()
  while(load!==this.load&&!this.stopped)
  if(this.stopped)return
  this.wearing!.dispose()
  // It stays out of sight until the hand has it. Pictures are drawn all the while.
  next.watch.visible=false
  viewer.show(next)
  // Compile the finished watch as well as the bending one, so nothing stalls when the clasp closes.
  await viewer.renderer.compileAsync(next.watch,viewer.camera,viewer.scene)
  if(this.stopped)return
  this.other!.aside(()=>{
   const wearing=this.wearing=new Wearing(viewer,next.watch,hands!.posable,this.other!)
   // The band hangs still by the time it comes into view.
   this.time=this.top=wearing.prepare()
   this.span=this.top
   this.elapsed=0
   this.rate=clamp(this.span/HALF_TIME,.85,1.48)
   this.drift=roll-wearing.roll(this.time,this.from.roll,true)
  })
  await Promise.all([viewer.renderer.compileAsync(next.watch,viewer.camera,viewer.scene),beat])
  if(this.stopped)return
  hands!.right.visible=next.watch.visible=true
  this.last=performance.now()
  this.loading=false
  this.direction=load===this.load?-1:1
 }
 /** The next watch won't come, so the last one goes back on. */
 private giveUp(error:unknown){
  if(this.stopped)return
  this.viewer.watchModel!.visible=true
  this.stop()
  this.fail(error)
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
  this.other?.restore()
  if(hands)hands.right.visible=false
  if(running===this)running=null
  if(this.wasPlaying)viewer.play(true)
  viewer.queue()
 }
 /** Go straight to the end. */
 async skip(){
  if(this.stopped)return
  const {load}=this,fresh=this.direction<0,previous=this.viewer.watchModel
  this.stop()
  if(!fresh){
   try{
    this.viewer.show(await load())
   }catch(error){
    if(previous)previous.visible=true
    this.fail(error)
    return
   }
  }
  this.finish()
 }
}

/** How many times faster than life watches change. A change that is under way follows at once. */
export const setSwapSpeed=(times:number)=>{speed=times}
export const swapping=()=>!!running
export async function skipSwap(){await running?.skip()}
/** Take the watch off and put the next one on. Resolves when it is worn, and fails when it can't be loaded. */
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
