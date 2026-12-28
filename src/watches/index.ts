import type {Group} from 'three'
import {byId} from '../catalog.ts'
import {mergeWatch} from './merge.ts'

/** The watches that one file of `models/` can build, by catalogue id. */
export type Models=Record<string,(a:number,b:number)=>Group>
/** What a file does before it builds one of its watches, such as slow patterns in the background. */
export type Prepare=(id:string)=>Promise<void>|undefined

// Each file loads when one of its watches is first worn. The catalogue names the file in `model`
// (either flat like 'murph' or brand-nested like 'hamilton/murph').
const files=import.meta.glob<{models:Models;prepare?:Prepare}>('./models/**/*.ts')

/** Fit a watch to another wrist. Only the band is rebuilt. */
export function refit(watch:Group,a:number,b:number){
 (watch.userData.refit as (a:number,b:number)=>void)(a,b)
}

const fetched=async(id:string)=>{
 const {models,prepare}=await files[`./models/${byId(id)!.model}.ts`]()
 await prepare?.(id)
 return models[id]
}
/** Download what a watch needs ahead of time. Building it reports what goes wrong. */
export const fetchWatch=(id:string)=>void fetched(id).catch(()=>{})

/** Build a watch for a wrist whose cross section has half axes a and b. */
export async function buildWatch(id:string,a:number,b:number){
 const watch=(await fetched(id))(a,b)
 watch.name='watch'
 mergeWatch(watch)
 return watch
}
