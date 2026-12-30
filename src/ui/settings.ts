import {HAIR,NAILS,outfitsFor,TONES} from '../arm/outfits.ts'
import {FIRST_WATCH,knownWatch} from '../catalog.ts'
import {defaultWristCm} from '../fit.ts'
import {presets} from '../environments.ts'

const KEY='wristchecker-choices'
/** How many times as fast as in life a watch change plays. */
export const SPEEDS=[1,2,3]
export const wristRange=(female:boolean)=>female?{min:12,max:20}:{min:13,max:22}
const defaults=(female:boolean)=>female
 ?{cm:defaultWristCm(true),outfit:4,color:3,tone:1}
 :{cm:defaultWristCm(false),outfit:1,color:0,tone:2}

/** Everything someone has chosen. Kept on their device between visits. */
export const settings={
 watch:FIRST_WATCH as string,
 ...defaults(false),
 otherArm:defaults(true),
 sleeveVersion:4,
 unit:'in' as 'cm'|'in',
 female:false,
 nails:3,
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
 try{
  const raw=localStorage.getItem(KEY)
  if(!raw)return
  saved=JSON.parse(raw)
 }catch{return}
 if(!saved||typeof saved!=='object')return
 const index=(value:unknown,list:unknown[],usual:number)=>Number.isInteger(value)&&list[value as number]!==undefined?value as number:usual
 settings.watch=knownWatch(saved.watch)??settings.watch
 if(saved.unit==='cm')settings.unit='cm'
 settings.female=saved.female===true
 const version=typeof saved.sleeveVersion==='number'?saved.sleeveVersion:0
 const pre3=version<3,pre4=version<4
 if(!pre3||saved.nails!==0)settings.nails=index(saved.nails,NAILS,settings.nails)
 settings.hair=index(saved.hair,HAIR,settings.hair)
 function profile(values:Partial<Settings>,female:boolean){
  const list=outfitsFor(female),fallback=defaults(female),{min,max}=wristRange(female)
  const cm=typeof values.cm==='number'?Math.min(max,Math.max(min,values.cm)):fallback.cm
  // The old tone was shared. Keep custom colours and replace the inherited default.
  const previous=pre3?saved.tone:values.tone
  const tone=pre3&&female&&previous===2?fallback.tone:index(previous,TONES,fallback.tone)
  const bare=female&&version===2?1:3
  if(pre3&&values.outfit===bare)return {cm,tone,outfit:list.length-1,color:0}
  if(female&&pre3){
   if(values.outfit===2||values.outfit===0&&(values.color===undefined||values.color===3))return {...fallback,cm,tone}
   return {cm,tone,outfit:0,color:index(values.color,list[0].cloth,fallback.color)}
  }
  if(female&&pre4&&values.outfit===0&&values.color===3)return {...fallback,cm,tone}
  const outfit=index(values.outfit,list,fallback.outfit)
  return {cm,tone,outfit,color:index(values.color,list[outfit].cloth,0)}
 }
 // Older versions shared one tape and sleeve between arms.
 if(!saved.otherArm&&settings.female){
  settings.otherArm=profile(saved,false)
  const female={...defaults(true),tone:profile(saved,true).tone}
  if(saved.cm!==defaults(false).cm)female.cm=profile(saved,true).cm
  if(saved.outfit===0||saved.outfit===3)Object.assign(female,{outfit:settings.otherArm.outfit,color:settings.otherArm.color})
  Object.assign(settings,female)
 }else{
  Object.assign(settings,profile(saved,settings.female))
  settings.otherArm=saved.otherArm?profile(saved.otherArm,!settings.female):defaults(!settings.female)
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
  const {cm,outfit,color,tone}=settings
  Object.assign(settings,settings.otherArm,{otherArm:{cm,outfit,color,tone}})
 }
 Object.assign(settings,changes)
 try{localStorage.setItem(KEY,JSON.stringify(settings))}catch{/* Private windows may refuse. */}
 if(changes.watch)history.replaceState(null,'','#'+changes.watch)
}
