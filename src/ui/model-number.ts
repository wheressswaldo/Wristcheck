import {el} from './dom.ts'
import type {WatchEntry} from '../catalog.ts'

/** Space between the bubble and the picture, its tail included, and between the bubble and the window's edges. */
const GAP=10,EDGE=8

/**
 * A speech bubble with the maker's reference, by the picture of the watch being worn.
 * It hangs on the window, not on the tile, because the strip would clip it.
 */
export function setupModelNumber(){
 const bubble=el('div','','bubble')
 // Screen readers read out what appears in it.
 bubble.setAttribute('role','status')
 document.body.append(bubble)
 let at:HTMLElement|null=null

 function hide(){
  if(!at)return
  at=null
  bubble.classList.remove('shown')
  bubble.replaceChildren()
 }
 /** Show it by the tile, or take it away if it is there already. */
 function toggle(tile:HTMLElement,watch:WatchEntry){
  if(at===tile)return hide()
  at=tile
  bubble.replaceChildren(el('span','Model number'),el('b',watch.reference))
  const picture=(tile.querySelector('img')??tile).getBoundingClientRect()
  const {offsetWidth:width,offsetHeight:height}=bubble,middle=picture.left+picture.width/2
  const left=Math.max(EDGE,Math.min(middle-width/2,document.documentElement.clientWidth-width-EDGE))
  // Above the picture, or below it where the window ends first.
  const below=picture.top-GAP-height<EDGE
  bubble.classList.toggle('below',below)
  bubble.style.left=left+'px'
  bubble.style.top=(below?picture.bottom+GAP:picture.top-GAP-height)+'px'
  // The tail points at the picture, even when an edge pushed the bubble aside.
  bubble.style.setProperty('--tail',middle-left+'px')
  bubble.classList.add('shown')
 }

 // Anything else the viewer does puts it away. A tap on its own tile is left to toggle().
 addEventListener('pointerdown',e=>{
  const target=e.target as Node
  if(at&&!at.contains(target)&&!bubble.contains(target))hide()
 },true)
 addEventListener('keydown',e=>{if(e.key==='Escape')hide()})
 addEventListener('scroll',hide,{capture:true,passive:true})
 addEventListener('wheel',hide,{passive:true})
 addEventListener('resize',hide)
 return {toggle,hide}
}
