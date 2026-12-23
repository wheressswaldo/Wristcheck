import {DIAL_COLORS,WATCHES,brands,dialsOf,findWatches,sizesOf} from '../catalog.ts'
import {$,el,press} from './dom.ts'
import {choices} from './choices.ts'
import {fitText} from './fit.ts'
import {settings} from './settings.ts'
import type {WatchEntry} from '../catalog.ts'

export const currentWatch=()=>WATCHES.find(w=>w.id===settings.watch)??WATCHES[0]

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
/** Name, description and fit of the watch being worn, with its other sizes and dials. */
export function describe(choose:(watch:WatchEntry)=>void){
 const watch=currentWatch(),sizes=sizesOf(watch),dials=dialsOf(watch)
 $('#name').textContent=watch.title
 // The kind drops out where the window is too narrow for it.
 $('#details').replaceChildren(watch.size+' '+watch.metal,el('span',' '+KINDS[watch.type],'kind'))
 $('#wears').textContent=fitText(watch,settings.cm)
 choices('#sizes',sizes.map(w=>({name:w.variant!})),sizes.indexOf(watch),i=>choose(sizes[i]))
 choices('#dials',dials.map(w=>({name:w.dial!,swatch:DIAL_COLORS[w.dial!]})),dials.indexOf(watch),i=>choose(dials[i]))
 fitName()
}

/** The strip and grid of watches, search and brand filter. Returns a function that marks the current watch. */
export function setupWatches(choose:(watch:WatchEntry)=>void){
 const list=$('#models'),query=$<HTMLInputElement>('#query')
 const names=['All',...brands()]
 let brand=''

 function tile(watch:WatchEntry){
  const button=el('button'),image=new Image(),[name,detail]=watch.caption
  button.dataset.model=watch.id
  image.alt=''
  image.loading='lazy'
  image.decoding='async'
  image.width=image.height=180
  image.src='./watches/'+watch.id+'.webp'
  button.append(image,el('b',name),el('span',detail))
  button.title=watch.brand+' '+watch.name+', '+watch.reference
  button.onclick=()=>choose(watch)
  return button
 }
 function mark(){
  for(const button of list.querySelectorAll<HTMLElement>('[data-model]'))press(button,button.dataset.model===settings.watch)
 }
 function refresh(){
  const found=findWatches(query.value,brand,'')
  list.replaceChildren(...brands().flatMap(name=>{
   const watches=found.filter(w=>w.brand===name)
   if(!watches.length)return []
   const group=el('div')
   group.append(el('h3',name),...watches.map(tile))
   return [group]
  }))
  if(!found.length){
   const none=el('p','No watch matches that search. ','none'),all=el('button','Show all watches')
   all.onclick=clear
   none.append(el('br'),all)
   list.append(none)
  }
  list.scrollTop=0
  mark()
 }
 const showBrand=choices('#brands',names.map(name=>({name})),0,i=>{
  brand=i?names[i]:''
  refresh()
 })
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
  const tile=list.querySelector<HTMLElement>('[aria-pressed=true]')
  if(!tile)return
  const behavior=smooth?'smooth':'instant'
  const box=tile.getBoundingClientRect(),frame=list.getBoundingClientRect()
  if(list.scrollWidth>list.clientWidth){
   // The strip: centre the tile in what the button at its start leaves free.
   if(box.left<frame.left+92||box.right>frame.right)list.scrollBy({left:box.left+box.width/2-frame.left-frame.width/2-46,behavior})
   return
  }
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
