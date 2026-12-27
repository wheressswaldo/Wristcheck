import {HAIR,NAILS,OUTFITS,TONES} from '../arm/outfits.ts'
import {FIRST_WATCH,knownWatch} from '../catalog.ts'
import {presets} from '../environments.ts'

const KEY='wristcheck-choices'
/** How many times as fast as in life a watch change plays. */
export const SPEEDS=[1,2,3]
export const MIN_CM=13,MAX_CM=22

/** Everything someone has chosen. Kept on their device between visits. */
export const settings={
 watch:FIRST_WATCH as string,
 cm:6.75*2.54,
 unit:'in' as 'cm'|'in',
 tone:2,
 female:false,
 nails:0,
 hair:0,
 outfit:1,
 color:0,
 scene:0,
 // Off to begin with for people who ask their device for less motion.
 animateSwap:!matchMedia('(prefers-reduced-motion: reduce)').matches,
 swapSpeed:1,
 localTime:false,
 folded:false
}
export type Settings=typeof settings

function restore(){
 let saved:Partial<Settings>
 try{saved=JSON.parse(localStorage.getItem(KEY)??'{}')}catch{return}
 if(!saved||typeof saved!=='object')return
 const index=(value:unknown,list:unknown[],usual:number)=>Number.isInteger(value)&&list[value as number]!==undefined?value as number:usual
 settings.watch=knownWatch(saved.watch)??settings.watch
 if(typeof saved.cm==='number'&&saved.cm>=MIN_CM&&saved.cm<=MAX_CM)settings.cm=saved.cm
 if(saved.unit==='cm')settings.unit='cm'
 settings.tone=index(saved.tone,TONES,settings.tone)
 settings.female=saved.female===true
 settings.nails=index(saved.nails,NAILS,settings.nails)
 settings.hair=index(saved.hair,HAIR,settings.hair)
 settings.outfit=index(saved.outfit,OUTFITS,settings.outfit)
 settings.color=index(saved.color,OUTFITS[settings.outfit].cloth,0)
 settings.scene=index(saved.scene,presets,settings.scene)
 if(typeof saved.animateSwap==='boolean')settings.animateSwap=saved.animateSwap
 if(SPEEDS.includes(saved.swapSpeed!))settings.swapSpeed=saved.swapSpeed!
 if(saved.localTime===true)settings.localTime=true
 if(saved.folded===true)settings.folded=true
}
restore()
// A link to one watch wins over the last one worn.
settings.watch=knownWatch(location.hash.slice(1))??settings.watch

export function save(changes:Partial<Settings>){
 Object.assign(settings,changes)
 try{localStorage.setItem(KEY,JSON.stringify(settings))}catch{/* Private windows may refuse. */}
 if(changes.watch)history.replaceState(null,'','#'+changes.watch)
}
