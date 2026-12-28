import {HAIR,NAILS,outfitsFor,TONES} from '../arm/outfits.ts'
import {FIRST_WATCH,knownWatch} from '../catalog.ts'
import {defaultWristCm} from '../fit.ts'
import {presets} from '../environments.ts'

const KEY='wristcheck-choices'
/** How many times as fast as in life a watch change plays. */
export const SPEEDS=[1,2,3]
export const wristRange=(female:boolean)=>female?{min:12,max:20}:{min:13,max:22}
const defaults=(female:boolean)=>female
 ?{cm:defaultWristCm(true),outfit:0,color:3}
 :{cm:defaultWristCm(false),outfit:1,color:0}

/** Everything someone has chosen. Kept on their device between visits. */
export const settings={
 watch:FIRST_WATCH as string,
 ...defaults(false),
 otherArm:defaults(true),
 sleeveVersion:2,
 unit:'in' as 'cm'|'in',
 tone:2,
 female:false,
 nails:0,
 hair:0,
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
 if(saved.unit==='cm')settings.unit='cm'
 settings.tone=index(saved.tone,TONES,settings.tone)
 settings.female=saved.female===true
 settings.nails=index(saved.nails,NAILS,settings.nails)
 settings.hair=index(saved.hair,HAIR,settings.hair)
 function profile(values:Partial<Settings>,female:boolean){
  const list=outfitsFor(female),fallback=defaults(female),{min,max}=wristRange(female)
  const cm=typeof values.cm==='number'?Math.min(max,Math.max(min,values.cm)):fallback.cm
  // The previous female list stored rib knit at 1 and bare arm at 3.
  if(female&&saved.sleeveVersion!==2){
   if(values.outfit===3)return {cm,outfit:1,color:0}
   if(values.outfit===2)return {...fallback,cm}
   return {cm,outfit:0,color:index(values.color,list[0].cloth,fallback.color)}
  }
  const outfit=index(values.outfit,list,fallback.outfit)
  return {cm,outfit,color:index(values.color,list[outfit].cloth,0)}
 }
 // Older versions shared one tape and sleeve between arms.
 if(!saved.otherArm&&settings.female){
  settings.otherArm=profile(saved,false)
  const female=defaults(true)
  if(saved.cm!==defaults(false).cm)female.cm=profile(saved,true).cm
  if(saved.outfit===0||saved.outfit===3)Object.assign(female,{outfit:saved.outfit===3?1:0,color:settings.otherArm.color})
  Object.assign(settings,female)
 }else{
  Object.assign(settings,profile(saved,settings.female))
  settings.otherArm=profile(saved.otherArm??defaults(!settings.female),!settings.female)
 }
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
 if(changes.female!==undefined&&changes.female!==settings.female){
  const {cm,outfit,color}=settings
  Object.assign(settings,settings.otherArm,{otherArm:{cm,outfit,color}})
 }
 Object.assign(settings,changes)
 try{localStorage.setItem(KEY,JSON.stringify(settings))}catch{/* Private windows may refuse. */}
 if(changes.watch)history.replaceState(null,'','#'+changes.watch)
}
