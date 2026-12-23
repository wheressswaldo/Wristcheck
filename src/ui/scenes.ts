import {presets} from '../environments.ts'
import {$,centerInStrip,el,press} from './dom.ts'

/** The strip and grid of scenes. Pictures load as they come near the visible part. */
export function setupScenes(active:number,choose:(index:number)=>void){
 const list=$('#scenes')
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
 let current=active
 function mark(index:number){
  current=index
  tiles.forEach((tile,i)=>press(tile,i===index))
 }
 list.replaceChildren(...tiles)
 $('#browse-scenes span').textContent=`All ${presets.length}`
 mark(active)
 /** Bring the current scene into view. */
 function reveal(){
  if(!centerInStrip(list,tiles[current]))tiles[current].scrollIntoView({block:'nearest'})
 }
 return {mark,reveal}
}
