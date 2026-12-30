import {Camera,ChevronDown,ChevronRight,Clock,createIcons,LayoutGrid,Maximize,Minimize,Pause,Play,RotateCw,Search,SquarePlus} from 'lucide'

export const $=<E extends HTMLElement>(q:string)=>document.querySelector<E>(q)!
export const $$=<E extends HTMLElement>(q:string)=>[...document.querySelectorAll<E>(q)]

export function el<K extends keyof HTMLElementTagNameMap>(tag:K,text='',className=''){
 return Object.assign(document.createElement(tag),{textContent:text,className})
}
export const press=(button:Element,on:boolean)=>button.setAttribute('aria-pressed',String(on))

export const drawIcons=()=>createIcons({icons:{Camera,ChevronDown,ChevronRight,Clock,LayoutGrid,Maximize,Minimize,Pause,Play,RotateCw,Search,SquarePlus}})
export function setIcon(button:HTMLElement,name:string){
 const icon=document.createElement('i')
 icon.dataset.lucide=name
 button.querySelector('svg,i')?.replaceWith(icon)
 drawIcons()
}

/** Center a tile of a strip in what the button at its start leaves free. Returns false for a list that is no strip. */
export function centerInStrip(strip:HTMLElement,tile:HTMLElement,behavior:ScrollBehavior='instant'){
 if(strip.scrollWidth<=strip.clientWidth)return false
 const box=tile.getBoundingClientRect(),frame=strip.getBoundingClientRect()
 if(box.left<frame.left+92||box.right>frame.right)strip.scrollBy({left:box.left+box.width/2-frame.left-frame.width/2-46,behavior})
 return true
}

/** Let a mouse wheel move a strip that runs sideways. */
export function wheelSideways(strip:HTMLElement){
 strip.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.deltaX||document.body.classList.contains('browsing')||strip.scrollWidth<=strip.clientWidth)return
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
