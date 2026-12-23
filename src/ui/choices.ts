import {$,el,press} from './dom.ts'

export interface Choice {name:string;swatch?:string;photo?:string}

/** A row of buttons where one is pressed. Returns a function that presses another. */
export function choices(q:string,items:Choice[],active:number,choose:(index:number)=>void){
 const buttons=items.map(({name,swatch,photo},i)=>{
  const button=el('button',swatch?'':name)
  if(swatch){
   button.style.setProperty('--swatch',swatch)
   button.title=name
   button.setAttribute('aria-label',name)
  }
  if(photo)button.style.setProperty('--photo',photo)
  button.onclick=()=>{
   show(i)
   choose(i)
  }
  return button
 })
 const show=(index:number)=>buttons.forEach((button,i)=>press(button,i===index))
 $(q).replaceChildren(...buttons)
 show(active)
 return show
}
