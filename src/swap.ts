import * as T from 'three'
import {PosableHand} from './grip.ts'
import type {WatchEntry} from './catalog.ts'
import {buildArm,loadArm} from './arm/index.ts'
import type {Arm,Outfit} from './arm/index.ts'
import type {Drive,Viewer} from './viewer.ts'
import {OtherHand,Wearing} from './wearing.ts'

// Changing watches the way people do it. The wrist turns over, the other hand
// opens the clasp, takes the watch by its case and works it off over the
// fingers. The next watch goes on by the same moves in reverse, so a single
// clock that runs forward and back drives the hands. The watch itself follows
// the hands by its weight, so for it time only ever runs forward.

export interface Look {tone:string;hair:number;outfit:Outfit;cm:number}
export interface Loaded {watch:T.Object3D;entry:WatchEntry}
export type Load=()=>Promise<Loaded>

const {smootherstep,lerp,clamp}=T.MathUtils
const ZOOM=.74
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
 private pinionFrom:number
 private stopped=false
 private other:OtherHand|null=null
 /** Time that the last step of the frame being drawn has to catch up on. */
 private passed=0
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
   await loadArm(this.look)
   if(this.stopped)return
   const right=buildArm({...this.look,pose:0,side:'right'})
   right.shade(0)
   hands?.right.removeFromParent()
   hands={right,posable:new PosableHand(right),key}
  }
  if(this.stopped)return
  const {viewer}=this,{right,posable}=hands!
  viewer.scene.add(right)
  right.visible=true
  this.other=new OtherHand(viewer.armModel!,viewer.mount)
  this.wearing=new Wearing(viewer,viewer.watchModel!,posable,this.other)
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
  const seconds=Math.min((now-this.last)/1000,.05)*Math.max(this.hurry,speed),steps=Math.ceil(seconds/STEP)||1
  this.last=now
  this.passed=seconds/steps
  this.advance(this.passed)
  // At a higher speed everything still takes the small steps it takes at normal speed. Only the last one is drawn.
  for(let i=1;i<steps&&!this.loading&&!this.stopped;i++){
   const {roll,tilt,pinion}=this.view()
   this.viewer.place(roll,tilt,pinion)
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
  this.time=clamp(this.time+seconds*wearing.pace*this.direction,0,wearing.length)
  if(this.direction>0&&this.time>=wearing.length)void this.change()
  if(this.arriving&&this.time<=0)this.end()
 }
 private view(){
  const {from,wearing,viewer,time}=this
  if(!wearing)return {...from,pinion:viewer.pinion}
  const away=smootherstep(time,0,.7)
  return {
   roll:wearing.roll(time,from.roll,this.arriving),
   tilt:lerp(from.tilt,viewer.preset.tilt,away),
   zoom:lerp(from.zoom,ZOOM,away),
   // The frame settles on the height of the next dial while the hand is away.
   pinion:lerp(viewer.pinion,this.arriving||this.loading?this.pinionFrom:viewer.pinion,smootherstep(time,wearing.length*.55,wearing.length))
  }
 }
 settle(){if(!this.loading)this.wearing?.act(this.time,this.passed,this.arriving)}
 private async change(){
  const {viewer}=this
  this.loading=true
  let load:Load,next:Loaded
  do next=await (load=this.load)()
  while(load!==this.load&&!this.stopped)
  if(this.stopped)return
  this.wearing!.dispose()
  this.pinionFrom=viewer.pinion
  // It stays out of sight until the hand has it. Pictures are drawn all the while.
  next.watch.visible=false
  viewer.show(next)
  // Compile the finished watch as well as the bending one, so nothing stalls when the clasp closes.
  await viewer.renderer.compileAsync(next.watch,viewer.camera,viewer.scene)
  if(this.stopped)return
  this.wearing=new Wearing(viewer,next.watch,hands!.posable,this.other!)
  this.time=this.wearing.length
  // The band hangs still by the time it comes into view.
  this.wearing.prepare()
  await viewer.renderer.compileAsync(next.watch,viewer.camera,viewer.scene)
  if(this.stopped)return
  next.watch.visible=true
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
  this.other?.restore()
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

/** How many times faster than life watches change. A change that is under way follows at once. */
export const setSwapSpeed=(times:number)=>{speed=times}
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
