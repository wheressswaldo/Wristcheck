import {MathUtils} from 'three'
import {PALM_UP} from '../rotation.ts'
import {DEFAULT_ZOOM} from '../viewer.ts'
import {$,$$,press,setIcon} from './dom.ts'
import type {Viewer} from '../viewer.ts'

const TIME=700

/** Buttons that turn the wrist to a set view, and the slow turn. */
export function setupViews(viewer:Viewer,before:()=>Promise<void>){
 const buttons=$$<HTMLButtonElement>('#views [data-view]'),turn=$('#play')
 let frame=0,pending=0

 function pose(name:string){
  const {roll,tilt}=viewer.preset
  if(name==='close')return {roll,tilt,zoom:DEFAULT_ZOOM*1.9}
  if(name==='side')return {roll:-1.2,tilt:0,zoom:DEFAULT_ZOOM*1.25}
  if(name==='clasp')return {roll:PALM_UP,tilt:0,zoom:DEFAULT_ZOOM}
  return {roll,tilt,zoom:DEFAULT_ZOOM}
 }
 const mark=(name:string)=>buttons.forEach(b=>press(b,b.dataset.view===name))
 function play(on:boolean){
  viewer.play(on)
  press(turn,on)
  turn.title=on?'Stop turning':'Turn the wrist slowly'
  setIcon(turn,on?'pause':'play')
 }
 /** Stop moving, because someone took hold of the watch or something else moves it. */
 function release(){
  pending++
  cancelAnimationFrame(frame)
  if(viewer.playing)play(false)
  mark('')
 }
 async function show(name:string){
  const id=++pending
  await before()
  if(id!==pending)return
  release()
  mark(name)
  const from={roll:viewer.roll,tilt:viewer.tilt,zoom:viewer.zoom},to=pose(name),start=performance.now()
  const time=matchMedia('(prefers-reduced-motion: reduce)').matches?0:TIME
  const step=(now:number)=>{
   const t=time?MathUtils.clamp((now-start)/time,0,1):1,ease=MathUtils.smootherstep(t,0,1)
   viewer.roll=MathUtils.lerp(from.roll,to.roll,ease)
   viewer.tilt=MathUtils.lerp(from.tilt,to.tilt,ease)
   viewer.zoom=MathUtils.lerp(from.zoom,to.zoom,ease)
   viewer.queue()
   if(t<1)frame=requestAnimationFrame(step)
  }
  step(start)
 }
 buttons.forEach(b=>b.onclick=()=>void show(b.dataset.view!))
 turn.onclick=async()=>{
  const on=!viewer.playing,id=++pending
  await before()
  if(id!==pending)return
  release()
  play(on)
 }
 mark('front')
 return {show,release,mark}
}
