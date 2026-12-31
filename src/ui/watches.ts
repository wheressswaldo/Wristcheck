import {FIRST_WATCH,WATCHES,WIDTHS,brands,byId,findWatches,sizesOf} from '../catalog.ts'
import {$,centerInStrip,el,press} from './dom.ts'
import {choices} from './choices.ts'
import {fitText} from './fit.ts'
import {setupModelNumber} from './model-number.ts'
import {setupRange} from './range.ts'
import {settings} from './settings.ts'
import type {WatchEntry} from '../catalog.ts'

export const currentWatch=()=>byId(settings.watch)??byId(FIRST_WATCH)!

/** Keep the name on one line: shrink one that is too long for the room it has. */
export function fitName(){
 const name=$('#name')
 name.style.fontSize=''
 const {clientWidth:room,scrollWidth:need}=name
 if(room&&need>room)name.style.fontSize=Math.floor(parseFloat(getComputedStyle(name).fontSize)*room/need*10)/10-.1+'px'
}
/** Catalogue types as people who don't collect watches would say them. */
const KINDS:Record<string,string>={
 Diver:'dive watch',Dress:'dress watch',GMT:'travel watch',Chronograph:'chronograph',Sport:'sports watch',Digital:'digital watch',Smartwatch:'smartwatch',Field:'field watch',Everyday:'everyday watch',Pilot:"pilot's watch"
}
/** Name, description and fit of the watch being worn, with its other sizes. */
export function describe(choose:(watch:WatchEntry)=>void){
 const watch=currentWatch(),sizes=sizesOf(watch)
 $('#name').textContent=watch.title
 // The kind drops out where the window is too narrow for it.
 $('#details').replaceChildren(watch.size+' '+watch.metal,el('span',' '+(KINDS[watch.type]??watch.type.toLowerCase()),'kind'))
 $('#wears').textContent=fitText(watch,settings.cm)
 choices('#sizes',sizes.map(w=>({name:w.variant!})),sizes.indexOf(watch),i=>choose(sizes[i]))
 fitName()
}

/** How far outside the visible part of the list tiles are filled, in pixels. */
const AHEAD=600

/** The strip and grid of watches, search, and filters by brand and size. Returns a function that marks the current watch. */
export function setupWatches(choose:(watch:WatchEntry)=>void){
 const list=$('#models'),query=$<HTMLInputElement>('#query'),notes=$('#models footer')
 const brand=$<HTMLSelectElement>('#brand'),reset=$('#clear'),tiles=new Map<string,HTMLButtonElement>()
 let marked:HTMLButtonElement|undefined
 const number=setupModelNumber()

 // Thousands of pictures and captions would slow every scroll. Only tiles near the visible part have any.
 const near=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(isIntersecting){
    if(!target.childElementCount)target.replaceChildren(...content(byId((target as HTMLElement).dataset.model!)!))
   }else if(target.childElementCount)target.replaceChildren()
  }
 },{root:list,rootMargin:AHEAD+'px'})
 function content(watch:WatchEntry){
  const image=new Image()
  image.alt=''
  image.decoding='async'
  image.width=image.height=180
  image.src='./watches/'+watch.id+'.webp'
  // A rectangular watch goes by its width, as in shops.
  return [image,el('b',watch.caption),el('span',watch.size.split(' × ').at(-1)),el('span','$'+watch.price.toLocaleString('en-US'))]
 }
 function tile(watch:WatchEntry){
  let button=tiles.get(watch.id)
  if(!button){
   button=el('button')
   button.dataset.model=watch.id
   button.title=watch.brand+' '+watch.name+', '+watch.reference
   // A second tap, on the watch already worn, asks for its model number.
   button.onclick=e=>{
    if(watch.id===settings.watch)return number.toggle(e.currentTarget as HTMLElement,watch)
    number.hide()
    choose(watch)
   }
   press(button,false)
   tiles.set(watch.id,button)
   near.observe(button)
  }
  return button
 }
 function mark(){
  if(marked)press(marked,false)
  marked=tiles.get(settings.watch)
  if(marked)press(marked,true)
  // The watch may have changed without a tap: a size button, or one that failed to load.
  number.hide()
 }
 function refresh(){
  const found=findWatches(query.value,brand.value,size.value()),groups=new Map<string,HTMLElement>()
  for(const watch of found){
   let group=groups.get(watch.brand)
   if(!group){
    group=el('div')
    group.append(el('h3',watch.brand))
    groups.set(watch.brand,group)
   }
   group.append(tile(watch))
  }
  list.replaceChildren(...groups.values())
  if(!found.length){
   const none=el('p','No watches match. ','none'),all=el('button','Show all watches')
   all.onclick=clear
   none.append(el('br'),all)
   list.append(none)
  }
  list.append(notes)
  reset.hidden=!brand.value&&!size.narrowed()
  list.scrollTop=0
  mark()
 }
 brand.append(new Option('All brands',''),...brands().map(name=>new Option(name)))
 brand.onchange=refresh
 let waiting=0
 // One refresh a frame, however fast the ends move.
 const size=setupRange(WIDTHS,()=>{waiting||=requestAnimationFrame(()=>{waiting=0;refresh()})})
 function clearFilters(){
  brand.value=''
  size.reset()
  refresh()
 }
 function clear(){
  query.value=''
  clearFilters()
 }
 reset.onclick=()=>{
  clearFilters()
  // The button is gone now, so keep the keyboard close by.
  brand.focus({preventScroll:true})
 }
 query.oninput=refresh
 $('#browse span').textContent=`All ${WATCHES.length}`
 refresh()

 /** Bring the current watch into view without moving anything but the list. */
 function reveal(smooth=false){
  const tile=marked?.isConnected&&marked
  if(!tile)return
  const behavior=smooth?'smooth':'instant'
  if(centerInStrip(list,tile,behavior))return
  const box=tile.getBoundingClientRect(),frame=list.getBoundingClientRect()
  const heading=tile.parentElement!.querySelector('h3')!.offsetHeight+2
  if(box.top>=frame.top+heading&&box.bottom<=frame.bottom)return
  // The grid: start at the brand, or at the tile's row when the brand is taller than the list.
  const group=tile.parentElement!.getBoundingClientRect().top,top=box.bottom-group<=frame.height?group:box.top-heading
  list.scrollBy({top:top-frame.top,behavior})
 }
 return {mark,reveal,clear}
}

/** The watch a number of places along in the catalogue, going round at the ends. */
export function neighbour(steps:number){
 const at=WATCHES.indexOf(currentWatch())
 return WATCHES[(at+steps+WATCHES.length)%WATCHES.length]
}
