import {presets,type SceneLight} from '../environments.ts'
import {$,centerInStrip,el,press} from './dom.ts'

type Filter='all'|SceneLight
const FILTERS:[Filter,string][]=[['all','All'],['day','Day'],['evening','Evening'],['night','Night']]

/** The strip and grid of scenes. Pictures load as they come near the visible part. */
export function setupScenes(active:number,choose:(index:number)=>void){
 const list=$('#scenes'),bar=$('#scene-light'),count=$('#browse-scenes span')
 const tiles=presets.map(({title,image},index)=>{
  const button=el('button'),picture=image?new Image():el('i')
  if(picture instanceof HTMLImageElement){
   picture.alt=''
   picture.loading='lazy'
   picture.decoding='async'
   picture.width=300
   picture.height=200
   // A scene added without a thumbnail shows its photo. scripts/scene-thumbnails.mjs makes the missing ones.
   picture.onerror=()=>{
    picture.onerror=null
    picture.src='./'+image
   }
   picture.src='./scenes/'+image!.replace(/\.\w+$/,'')+'.webp'
  }
  button.append(picture,el('span',title))
  button.onclick=()=>{
   mark(index)
   choose(index)
  }
  return button
 })
 let current=active,filter:Filter='all'
 const buttons=FILTERS.map(([key,label])=>{
  const button=el('button',label)
  button.dataset.light=key
  button.onclick=()=>show(key)
  return button
 })
 function show(next:Filter){
  filter=next
  let shown=0
  tiles.forEach((tile,i)=>{
   const hidden=filter!=='all'&&presets[i].light!==filter
   tile.hidden=hidden
   if(!hidden)shown++
  })
  buttons.forEach(b=>press(b,b.dataset.light===filter))
  count.textContent=`All ${shown}`
  list.scrollTop=0
  list.scrollLeft=0
 }
 function mark(index:number){
  current=index
  tiles.forEach((tile,i)=>press(tile,i===index))
 }
 bar.replaceChildren(...buttons)
 list.replaceChildren(...tiles)
 show('all')
 mark(active)
 /** Bring the current scene into view. */
 function reveal(){
  if(tiles[current].hidden)return
  if(!centerInStrip(list,tiles[current]))tiles[current].scrollIntoView({block:'nearest'})
 }
 return {mark,reveal}
}
