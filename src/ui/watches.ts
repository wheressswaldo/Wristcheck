import {WATCHES,brands,byId,findWatches,sizesOf} from '../catalog.ts'
import {$,centerInStrip,el,press,wheelSideways} from './dom.ts'
import {choices} from './choices.ts'
import {fitText} from './fit.ts'
import {settings} from './settings.ts'
import type {WatchEntry} from '../catalog.ts'

export const currentWatch=()=>byId(settings.watch)??WATCHES[0]

/** Keep the name on one line: shrink one that is too long for the room it has. */
export function fitName(){
 const name=$('#name')
 name.style.fontSize=''
 const {clientWidth:room,scrollWidth:need}=name
 if(room&&need>room)name.style.fontSize=Math.floor(parseFloat(getComputedStyle(name).fontSize)*room/need*10)/10-.1+'px'
}
/** Catalogue types as people who don't collect watches would say them. */
const KINDS:Record<string,string>={
 Diver:'dive watch',Dress:'dress watch',GMT:'travel watch',Chronograph:'chronograph',Sport:'sports watch'
}
/** Name, description and fit of the watch being worn, with its other sizes. */
export function describe(choose:(watch:WatchEntry)=>void){
 const watch=currentWatch(),sizes=sizesOf(watch)
 $('#name').textContent=watch.title
 // The kind drops out where the window is too narrow for it.
 $('#details').replaceChildren(watch.size+' '+watch.metal,el('span',' '+KINDS[watch.type],'kind'))
 $('#wears').textContent=fitText(watch,settings.cm)
 choices('#sizes',sizes.map(w=>({name:w.variant!})),sizes.indexOf(watch),i=>choose(sizes[i]))
 fitName()
}

/** How far outside the visible part of the list tiles are filled, in pixels. */
const AHEAD=600

/** The strip and grid of watches, search and brand filter. Returns a function that marks the current watch. */
export function setupWatches(choose:(watch:WatchEntry)=>void){
 const list=$('#models'),query=$<HTMLInputElement>('#query'),notes=$('#models footer')
 const names=['All',...brands()],tiles=new Map<string,HTMLButtonElement>()
 let brand='',marked:HTMLButtonElement|undefined

 // Thousands of pictures and captions would slow every scroll. Only tiles near the visible part have any.
 const near=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)target.replaceChildren(...isIntersecting?content(byId((target as HTMLElement).dataset.model!)!):[])
 },{root:list,rootMargin:AHEAD+'px'})
 function content(watch:WatchEntry){
  const image=new Image()
  image.alt=''
  image.decoding='async'
  image.width=image.height=180
  image.src='./watches/'+watch.id+'.webp'
  // A long name gets narrower letters where tiles are small. A rectangular watch goes by its width, as in shops.
  return [image,el('b',watch.caption,watch.caption.length>13?'long':''),el('span',watch.size.split(' × ').at(-1)),el('span','$'+watch.price.toLocaleString('en-US'))]
 }
 function tile(watch:WatchEntry){
  let button=tiles.get(watch.id)
  if(!button){
   button=el('button')
   button.dataset.model=watch.id
   button.title=watch.brand+' '+watch.name+', '+watch.reference
   button.onclick=()=>choose(watch)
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
 }
 function refresh(){
  const found=findWatches(query.value,brand,''),groups=new Map<string,HTMLElement>()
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
   const none=el('p','No watch matches that search. ','none'),all=el('button','Show all watches')
   all.onclick=clear
   none.append(el('br'),all)
   list.append(none)
  }
  list.append(notes)
  list.scrollTop=0
  mark()
 }
 const showBrand=choices('#brands',names.map(name=>({name})),0,i=>{
  brand=i?names[i]:''
  refresh()
 })
 // A few rows of brands at most. More of them run sideways in one.
 $('#brands').classList.toggle('many',names.length>12)
 wheelSideways($('#brands'))
 function clear(){
  query.value=brand=''
  showBrand(0)
  refresh()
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
