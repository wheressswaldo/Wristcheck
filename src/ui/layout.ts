import {$,$$,press,setIcon} from './dom.ts'
import {save,settings} from './settings.ts'
import type {Viewer} from '../viewer.ts'

const wide=matchMedia('(min-aspect-ratio:1/1)')
const calm=matchMedia('(prefers-reduced-motion: reduce)')

/** Tabs, the browse view, and keeping the watch centred in the space the controls leave. */
export function setupLayout(viewer:Viewer,revealWatch:()=>void,revealScene:()=>void,clearSearch:()=>void){
 const {body}=document,dock=$('#dock'),tabs=$$<HTMLButtonElement>('#tabs button'),solo=$('#solo'),handle=$('#fold')
 let expanded=false,sliding=0

 const reveal=()=>{
  if(body.dataset.tab==='watches')revealWatch()
  else if(body.dataset.tab==='scene')revealScene()
 }
 function openTab(name:string,focus=false){
  body.dataset.tab=name
  for(const tab of tabs){
   // Wide windows show the arm's three panels under one tab.
   const on=tab.dataset.tab===name||wide.matches&&tab.dataset.tab==='wrist'&&(name==='skin'||name==='sleeve')
   tab.setAttribute('aria-selected',String(on))
   tab.tabIndex=on?0:-1
   if(on&&focus)tab.focus()
  }
  $('#panels').scrollTop=0
  reveal()
 }
 const visible=()=>tabs.filter(tab=>tab.offsetParent)
 tabs.forEach(tab=>{
  tab.onclick=()=>openTab(tab.dataset.tab!)
  tab.onkeydown=e=>{
   const step=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0,shown=visible()
   if(step)openTab(shown[(shown.indexOf(tab)+step+shown.length)%shown.length].dataset.tab!,true)
  }
 })

 function fit(slide=true){
  const hidden=body.classList.contains('solo')
  // Browsing covers the watch for a moment, so leave it where it is.
  if(expanded&&!wide.matches&&!hidden)return
  const side=wide.matches,height=dock.offsetHeight
  if(!hidden&&!side)body.style.setProperty('--dock',height+'px')
  const to={top:side||hidden?0:44,right:side&&!hidden&&!settings.folded?dock.offsetWidth:0,bottom:!side&&!hidden?(settings.folded?handle.offsetHeight:height)+40:0,left:0}
  const from={...viewer.inset},start=performance.now(),time=slide&&!calm.matches?260:0
  cancelAnimationFrame(sliding)
  const step=(now:number)=>{
   const t=time?Math.min(1,Math.max(0,(now-start)/time)):1,ease=1-(1-t)**3
   const mix=(key:keyof typeof to)=>from[key]+(to[key]-from[key])*ease
   viewer.inset={top:mix('top'),right:mix('right'),bottom:mix('bottom'),left:0}
   viewer.queue()
   if(t<1)sliding=requestAnimationFrame(step)
  }
  step(start)
 }

 function browse(on:boolean){
  expanded=on
  body.classList.toggle('browsing',on||wide.matches)
  if(!on)clearSearch()
  reveal()
  fit(false)
 }
 for(const [panel,first] of [['#watches','#query'],['#scene','.done']]){
  const open=$(panel+' .browse')
  open.onclick=()=>{
   browse(true)
   $(panel+' '+first).focus({preventScroll:true})
  }
  $(panel+' .done').onclick=()=>{
   browse(false)
   open.focus()
  }
 }

 /** Slide the controls off their edge of the window, and give their room to the watch. */
 function fold(on:boolean,persist=true){
  if(persist)save({folded:on})
  body.classList.toggle('folded',on)
  handle.setAttribute('aria-expanded',String(!on))
  handle.title=on?'Show menu':'Hide menu'
  handle.setAttribute('aria-label',handle.title)
  if(persist)fit()
 }
 handle.onclick=()=>fold(!settings.folded)

 /** Nothing but the watch, in full screen where the browser has it. */
 async function hideControls(on:boolean){
  if(on&&expanded)browse(false)
  body.classList.toggle('solo',on)
  press(solo,on)
  solo.title=on?'Show controls (H)':'Hide controls (H)'
  solo.setAttribute('aria-label',on?'Show controls':'Hide controls')
  setIcon(solo,on?'minimize':'maximize')
  fit()
  try{
   if(on)await document.documentElement.requestFullscreen?.()
   else if(document.fullscreenElement)await document.exitFullscreen()
  }catch{/* Hiding the controls is enough where full screen is refused. */}
 }
 const toggleControls=()=>hideControls(!body.classList.contains('solo'))
 solo.onclick=toggleControls
 document.addEventListener('fullscreenchange',()=>{
  if(!document.fullscreenElement&&body.classList.contains('solo'))void hideControls(false)
 })

 wide.addEventListener('change',()=>{
  browse(false)
  openTab(body.dataset.tab!)
 })
 addEventListener('resize',()=>fit(false))
 new ResizeObserver(()=>fit(false)).observe(dock)
 body.classList.toggle('browsing',wide.matches)
 openTab('watches')
 fold(settings.folded,false)
 fit(false)
 return {
  toggleControls,
  /** Step back out of whatever is open. */
  back(){
   if(body.classList.contains('solo'))void hideControls(false)
   else if(expanded)browse(false)
  },
  /** On a phone, go back to the watch once one is picked from the full list. */
  picked(){if(expanded&&!wide.matches)browse(false)}
 }
}
