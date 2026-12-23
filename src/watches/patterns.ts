import {PATTERNS} from './pattern-math.ts'
import type {Pattern,PatternName} from './pattern-math.ts'

/** A pattern and its two sizes. */
type Order=readonly [name:PatternName,a:number,b:number]
/** Patterns that are made but not on a canvas yet. */
const ready=new Map<string,Partial<Pattern>>()

/** Patterns on their way. */
const making=new Map<string,Promise<void>>()

/** Make a pattern in the background, so the page keeps moving. Await it before the watch is built. */
export async function preparePattern(order:Order){
 const key=order.join()
 if(ready.has(key)||typeof Worker==='undefined')return
 if(!making.has(key))making.set(key,make(order,key).finally(()=>making.delete(key)))
 await making.get(key)
}
async function make(order:Order,key:string){
 const worker=new Worker(new URL('./pattern-worker.ts',import.meta.url),{type:'module'})
 try{
  const pattern=await new Promise<Pattern>((done,fail)=>{
   worker.onmessage=({data})=>done(data as Pattern)
   worker.onerror=fail
   worker.postMessage(order)
  })
  // One takes 32 MB. Whatever an overtaken watch left behind goes.
  ready.clear()
  ready.set(key,pattern)
 }catch{
  // layPattern makes it on the spot instead.
 }finally{
  worker.terminate()
 }
}

/** Cover a canvas with the colour or the relief of a pattern. Once both are used, the pattern is let go. */
export function layPattern(c:CanvasRenderingContext2D,order:Order,relief:boolean){
 const key=order.join(),layer=relief?'relief':'colour'
 let pattern=ready.get(key)
 if(!pattern?.[layer])ready.set(key,pattern=PATTERNS[order[0]](order[1],order[2]))
 const {width,height}=c.canvas
 c.putImageData(new ImageData(pattern[layer]!,width,height),0,0)
 delete pattern[layer]
 if(!pattern.colour&&!pattern.relief)ready.delete(key)
}
