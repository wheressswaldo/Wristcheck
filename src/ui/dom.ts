import {Camera,ChevronLeft,ChevronRight,createIcons,Maximize,Minimize,Pause,Play,Search,SlidersHorizontal} from 'lucide'

export const $=<E extends HTMLElement>(q:string)=>document.querySelector<E>(q)!
export const $$=<E extends HTMLElement>(q:string)=>[...document.querySelectorAll<E>(q)]

export function el<K extends keyof HTMLElementTagNameMap>(tag:K,text='',className=''){
 return Object.assign(document.createElement(tag),{textContent:text,className})
}
export const press=(button:Element,on:boolean)=>button.setAttribute('aria-pressed',String(on))

export const drawIcons=()=>createIcons({icons:{Camera,ChevronLeft,ChevronRight,Maximize,Minimize,Pause,Play,Search,SlidersHorizontal}})
export function setIcon(button:HTMLElement,name:string){
 const icon=document.createElement('i')
 icon.dataset.lucide=name
 button.querySelector('svg,i')?.replaceWith(icon)
 drawIcons()
}

/** Let a mouse wheel move a strip that runs sideways. */
export function wheelSideways(strip:HTMLElement){
 strip.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.deltaX||strip.scrollWidth<=strip.clientWidth)return
  e.preventDefault()
  strip.scrollLeft+=e.deltaMode?e.deltaY*32:e.deltaY
 },{passive:false})
}

/** Resolves once the browser has shown what changed so far. */
export const painted=()=>new Promise<void>(done=>{
 // A hidden tab draws no frames.
 const late=setTimeout(done,100)
 requestAnimationFrame(()=>setTimeout(()=>{clearTimeout(late);done()}))
})
