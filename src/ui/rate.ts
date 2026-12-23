import {el} from './dom.ts'
import type {Viewer} from '../viewer.ts'

/** What the test plays, by the name it shows. Each resolves once the movement is over. */
export type Moves=Record<string,()=>Promise<unknown>>
const pause=(ms:number)=>new Promise(done=>setTimeout(done,ms))

/**
 * Shows how many pictures a second really reach the screen, for checking a phone
 * or PC. Only loads when the address ends in ?fps.
 */
export function showRate(viewer:Viewer,moves:Moves){
 const box=el('div'),now=el('b','–'),test=el('button','Test'),results=el('pre')
 box.style.cssText='position:fixed;z-index:2;left:8px;top:60px;padding:8px 10px;border-radius:10px;background:#17181a;color:#fff;font-size:13px;line-height:1.5'
 now.style.cssText='display:inline-block;min-width:62px;font-size:17px'
 test.style.cssText='padding:4px 10px;border-radius:6px;background:#fff;color:#17181a;font-weight:600'
 results.style.cssText='margin:0;font:inherit;white-space:pre'
 box.append(now,test,results)
 document.body.append(box)

 /** When every moving picture was drawn, in ms. */
 let times:number[]=[],seen=viewer.pictures
 const rate=(from:number,to:number)=>times.filter(t=>t>from&&t<=to).length/(to-from)*1000
 const watch=(at:number)=>{
  requestAnimationFrame(watch)
  if(viewer.pictures!==seen)times.push(at)
  seen=viewer.pictures
 }
 requestAnimationFrame(watch)
 setInterval(()=>{
  const at=performance.now()
  if(!test.disabled)times=times.filter(t=>t>at-1500)
  const recent=times.filter(t=>t>at-1000)
  // Pictures only follow each other closely while something moves.
  now.textContent=recent.length>12?Math.round(rate(at-1000,at))+' fps':'still'
 },250)

 test.onclick=async()=>{
  test.disabled=true
  results.textContent=''
  for(const [name,move] of Object.entries(moves)){
   times=[]
   await move()
   if(times.length<2)continue
   const from=times[0],to=times[times.length-1]
   let slowest=0
   times.forEach((t,i)=>{if(i)slowest=Math.max(slowest,t-times[i-1])})
   results.textContent+=`${name}: ${Math.round((times.length-1)/(to-from)*1000)} fps, longest wait ${Math.round(slowest)} ms\n`
   await pause(700)
  }
  const {width,height}=viewer.renderer.domElement
  results.textContent+=`Still ${width} x ${height}, moving at ${Math.round(viewer.movingShare*100)}%`
  test.disabled=false
 }
}
